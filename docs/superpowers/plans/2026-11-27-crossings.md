# Rail Crossings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A crafted pressure plate item that, placed between rails, carries carts straight across a perpendicular track at the same speed.

**Architecture:** New module `src/train/cross.mcb`. A `marker` entity tagged `train.crossing` flags each crossing plate. A tick loop validates markers, converts drops, and locks carts inside a flagged block to their entry axis and speed. The tracer in `trace.mcb` steps straight through a flagged block, so braking and follower rail checks see past it.

**Tech Stack:** mc-build 4.3.2 (mcb), data pack format 121 (26.3), Node gametest runner under `gametest/`.

**Spec:** `docs/superpowers/specs/2026-11-27-crossings-design.md`

## Global Constraints

- Plate block and item id is `minecraft:heavy_weighted_pressure_plate`. Item carries `custom_data` `{train:{crossing:1b}}` and `item_name` translate key `train.cross.item`, fallback "Rail Crossing".
- Recipe: shapeless, `minecraft:rail`, `minecraft:rail`, `minecraft:heavy_weighted_pressure_plate`, one crossing item out.
- Marker: `minecraft:marker` tagged `train.crossing`, at block center x.5 z.5, floor y.
- Flat, straight-through only. No slopes, curves or powered rails through a crossing.
- Carts tagged `global.ignore` or `global.ignore.pos` are never touched.
- Hold threshold: entry speed under 0.02 blocks per tick stores no state. Saved speed `train.cv` is in ten thousandths, so the threshold is 200 there.
- Raycast: step 0.1 blocks, 6 blocks long, stops at the first unmarked crossing-type plate or the first block that is neither air nor such a plate.
- Drop conversion: plain plate item within 1.5 blocks of a removed marker, younger than 10 ticks, no `custom_data`.
- Source rules: mcb under `src/`, never hand-written `.mcfunction`, nothing hand-written in `data/`. Constants in blocks as `<%u(n)%>`. Strings are `translate` components from `src/text/*.js`, keys in `resourcepack/assets/train/lang/en_us.json`, `npm run lang:check` clean. No tellraw or title JSON inline.
- New objectives only through `src/objectives.js`.
- Commits are signed, subject starts with a gitmoji, body ends with the `Co-Authored-By` trailer from the session. A sentinel marks edited files with a review line and blocks staging them. Stage the unflagged files, say which are held back, and wait for the user to clear the rest. Never remove a sentinel line.
- Build output: after renaming or removing a function, delete `data/` and rebuild from the project root.
- Test command, from the worktree root: `GAMETEST_JAVA="/c/Users/maskr/.jdks/temurin-25.0.4.1/bin/java.exe" GAMETEST_TESTS='train_test:<id>' node gametest/run.js`. One id per run.

## Review Focus

- A cart tagged `global.ignore` rolling onto a crossing is left alone and stalls like on a plain plate. Task 5, `t83`.
- A cart entering under 0.02 blocks per tick gets no state and no error. Task 5, `t84`.
- A cart entering with both Motion components large picks the dominant one, x on a tie, and the cross component is zeroed. Task 5, `t85`.
- Two carts in one crossing block on different axes both keep their own axis, nothing throws. Task 5, `t86`.
- A plain plate item dropped near a removed marker that is far, old, or the marker removed in creative must not be converted or created. Task 2, `t74` and `t75`.

---

### Task 1: Item, recipe, text, module skeleton

**Files:**
- Create: `src/train/cross.mcb`, `src/text/cross.js`
- Modify: `src/objectives.js`, `src/train.mcb` (root advancement rewards), `resourcepack/assets/train/lang/en_us.json`, `gametest/tests.js`, `gametest/mc/src/train_test.mcb`

**Interfaces:**
- Produces: item modifier `train:cross/crossing_item` that sets the crossing `custom_data` and `item_name` on any stack. Objectives `train.cax`, `train.cv`. Text export `crossText.itemName`. Recipe `train:cross/crossing`, check the built path under `data/train/recipe/` and use that id in the root reward.

- [ ] **Step 1: Write the failing test** `t72_crossing_item`, steps `[[1, "cross/item"]]`, region "Crossings" in `train_test.mcb`. Spawn an armor stand tagged `tt tt.x`, `item replace` a plain `heavy_weighted_pressure_plate` into its mainhand, run `item modify` with `train:cross/crossing_item`. Assert `if items entity @e[tag=tt.x,limit=1] weapon.mainhand *[minecraft:custom_data~{train:{crossing:1b}}]` and that the same stack has an `item_name`, each failing through `lib/fail {at:"cross/item#n"}` after `scoreboard players set #ok train_test 1`.
- [ ] **Step 2: Run it**, `train_test:t72_crossing_item`. Expected: FAIL, modifier unknown.
- [ ] **Step 3: Implement.** `src/text/cross.js` exports `crossText = { itemName: say("train.cross.item", "Rail Crossing") }`, same shape as `advancement.js`. Add the key to `en_us.json`. In `cross.mcb` declare `item_modifier crossing_item` as a `set_components` function, a `json recipe crossing` shapeless recipe whose result carries the same components, and the module `load` and `uninstall train:uninstall` from `objectives.cross`. Add `cross: ["cax", "cv"]` to `objectives.js`. Add `"rewards": {"recipes": [...]}` to the `root` advancement in `train.mcb`.
- [ ] **Step 4: Run** `t72_crossing_item` and `npm run lang:check`. Expected: test passes, `lang keys in sync`. Also check the build output has the recipe at the path used in the reward and that a full `node gametest/run.js` run reports no registry error.
- [ ] **Step 5: Commit** staged unflagged files, `✨ Add crossing item, recipe and module skeleton`.

### Task 2: Marker lifecycle

**Files:**
- Modify: `src/train/cross.mcb`, `src/train.mcb` (call `train:cross/tick` in `train:tick` after the `follow/tick` line), `gametest/tests.js`, `gametest/mc/src/train_test.mcb`

**Interfaces:**
- Consumes: `train:cross/crossing_item` from Task 1.
- Produces:
  - `train:cross/at`, at any point inside a block: returns 1 when that block is a heavy weighted plate with a marker in it, else 0. Aligns to the block itself before selecting.
  - `train:cross/register`, at any point inside a block: no-op unless the block is a heavy weighted plate with no marker, else summons one marker at the block center and floor.
  - `train:cross/tick`, no context: runs `train:cross/marker` as every marker.
  - `train:cross/marker`, as a marker at it: calls `train:cross/remove` when its block is no longer a heavy weighted plate.
  - `train:cross/remove`, as a marker at it: converts a qualifying dropped plain plate with `train:cross/crossing_item`, then kills the marker. This is the single hook the second pass extends.
  - Test helpers `lib/cross_stage` and `lib/cross_plain` in `train_test.mcb`: after `lib/begin` and `lib/flat`, x rails along the origin row from 0 to 20, z rails at x 10 from z -4 to 4, a plate at x 10, marked by `train:cross/register` or left plain.

- [ ] **Step 1: Write the failing tests**
  - `t73_crossing_register`, `[[1, "cross/register"]]`: register at the plate twice, assert exactly one `train.crossing` marker in the block. A plain plate in a second spot not registered stays markerless. Register at a non-plate block creates nothing.
  - `t74_crossing_break_drop`, `[[1, "cross/break_start"], [12, "cross/break_check"]]`: stage with a marker, set the plate to air, summon a plain plate item at it with `Age:0s`. Also summon a plain plate item 5 blocks away with `Age:0s` and one at the plate with `Age:200s`. Check the marker is gone, the near fresh item has `custom_data` `train.crossing`, the far and old items do not.
  - `t75_crossing_break_creative`, `[[1, "cross/creative_start"], [12, "cross/creative_check"]]`: same break with no item summoned. Check the marker is gone and no item entity exists near the origin.
- [ ] **Step 2: Run** each id. Expected: FAIL, functions undefined.
- [ ] **Step 3: Implement** the five functions with the signatures above. Selector for the marker lookup is `type=minecraft:marker,tag=train.crossing,dx=0,dy=0,dz=0` after `align xyz`. `train:cross/uninstall` kills every `train.crossing` marker, the loaded ones, in addition to removing objectives. Add the `train:cross/tick` call in `train.mcb` after the follower line.
- [ ] **Step 4: Run** `t73`, `t74`, `t75`, then `node gametest/run.js` fully. Expected: all pass.
- [ ] **Step 5: Commit** `✨ Track crossing plates with markers`.

### Task 3: Placement advancement and raycast

**Files:**
- Modify: `src/train/cross.mcb`, `gametest/tests.js`, `gametest/mc/src/train_test.mcb`

**Interfaces:**
- Consumes: `train:cross/register`, `train:cross/at` from Task 2.
- Produces: advancement `train:cross/placed`, hidden, trigger `minecraft:placed_block`, condition tool is the crossing item and block is a heavy weighted plate, reward function `train:cross/on_placed`. `train:cross/on_placed`, as the player: revokes `train:cross/placed` first, then runs `train:cross/ray`. `train:cross/ray`, as any entity: raycast from the eyes with the constants in Global Constraints, runs `train:cross/register` at the stopping plate.

- [ ] **Step 1: Write the failing test** `t76_crossing_ray`, `[[1, "cross/ray"]]`. Armor stand tagged `tt tt.x` with its eye at the origin side, rotation facing east. Three rows along z, each with a plate east of the stand:
  - Row A, a lone plate, assert a marker appears there.
  - Row B, a stone block between stand and plate, assert no marker.
  - Row C, a marked plate with an unmarked plate behind it, assert the unmarked one gets a marker and the marked one still has exactly one.
  Run `train:cross/ray` as the stand, repositioned per row.
- [ ] **Step 2: Run** `train_test:t76_crossing_ray`. Expected: FAIL, function undefined.
- [ ] **Step 3: Implement** the advancement, `on_placed` and `ray`. The ray recurses with a counter in `train.tmp` and positions `^ ^ ^0.1` per step. Confirm the `placed_block` condition syntax against the 26.x jar by loading the pack in the harness, a bad advancement shows as a registry error that fails the run.
- [ ] **Step 4: Run** `t76`, then the full run. Expected: pass, no registry error. A real placement cannot be gametested. Manual check once in a client: craft, place between rails, confirm a marker with `/execute as @e[tag=train.crossing] run say hi`.
- [ ] **Step 5: Commit** `✨ Register placed crossings with a raycast`.

### Task 4: Tracer through crossings

**Files:**
- Modify: `src/train/trace.mcb`, `gametest/tests.js`, `gametest/mc/src/train_test.mcb`

**Interfaces:**
- Consumes: `train:cross/at` from Task 2.
- Produces: `step`, `run` and `connect_go` treat a crossing block as walkable. `train:trace/cross_n`, `cross_e`, `cross_s`, `cross_w`: set `#h` and `#e` as `go_*` do, move one block straight at the same level, return `train:trace/step`.

- [ ] **Step 1: Write the failing tests**
  - `t77_trace_brake_crossing`, `[[1, "t77/start"], [501, "t77/check"]]`: fueled head on the x strip, a marked plate at x 10, parked foreign minecart `tt.x` on the rail at x 16. Check with `lib/stopped_short`.
  - `t78_trace_plain_plate`, `[[1, "t78/run"]]`: same stage with a plain plate. Head `tt.h` with `train.dir` 1, run `train:avoid/trace`. Assert `train.gap` equals `<%u(99)%>`.
  - `t79_connect_crossing`, `[[1, "t79/start"], [2, "t79/check"]]`: follower and leader coupled through the real link code on either side of a marked plate, 6 blocks of path. Assert the follower's `train.cdir` is 2 at age 2. Repeat on a plain plate stage in the same test, `train.cdir` is 0.
- [ ] **Step 2: Run** each. Expected: `t77` and `t79` FAIL, `t78` may already pass as the control, keep it as the regression.
- [ ] **Step 3: Implement.** In `step`, the first line becomes: not a rail and `train:cross/at` fails, return 0. After the shape table and inside lines, one line per heading for a crossing block dispatching to `cross_<dir>`. Both start lines of `run` and `connect_go` accept a crossing block as an alternative to a rail, and the below-rail line excludes a crossing block. The plate test must run only after the rail checks so ordinary walks do not pay for it. The existing `trace_*` tests must still pass untouched.
- [ ] **Step 4: Run** `t77`, `t78`, `t79`, then every `trace_*` and `t2` to `t9` test, then the full run. Expected: pass.
- [ ] **Step 5: Commit** `✨ Walk the tracer through crossings`.

### Task 5: Carrying carts across

**Files:**
- Modify: `src/train/cross.mcb`, `gametest/tests.js`, `gametest/mc/src/train_test.mcb`

**Interfaces:**
- Consumes: `train:cross/at`, `train:cross/tick` from Task 2, objectives `train.cax` and `train.cv` from Task 1.
- Produces: `train:cross/carry`, as a cart at it, called from `train:cross/tick` for every `#train:carts` entity without `global.ignore` or `global.ignore.pos`. `train:cross/enter`, `train:cross/hold`, `train:cross/leave` as the phases. `train.cax` 0 or unset none, 1 x axis, 2 z axis. `train.cv` signed along-axis speed in ten thousandths.

- [ ] **Step 1: Write the failing tests.** Stage `lib/cross_stage` with the plate at x 10 and the cart starting at x 6.
  - `t80_crossing_carry_x`, `[[1, "t80/start"], [40, "t80/check"]]`: minecart with `Motion:[0.4d,0.0d,0.0d]` heading east. Assert x at least 3 blocks past the plate center and z within 0.05 of the row center.
  - `t81_crossing_carry_z`, `[[1, "t81/start"], [40, "t81/check"]]`: same on the z rails, heading south from z -4.
  - `t82_plain_plate_stalls`, `[[1, "t82/start"], [40, "t82/check"]]`: `lib/cross_plain`, assert the cart is still within 1.5 blocks past the plate center.
  - `t83_crossing_ignore_tag`, `[[1, "t83/start"], [40, "t83/check"]]`: marked plate, cart tagged `global.ignore`, same assertion as `t82`.
  - `t84_crossing_slow_cart`, `[[1, "t84/start"], [10, "t84/check"]]`: cart in the plate block with Motion 0.01. Assert `train.cax` is unset on it and it is alive.
  - `t85_crossing_diagonal`, `[[1, "t85/start"], [3, "t85/check"]]`: cart in the block with Motion x 0.3, z 0.25. Assert `train.cax` is 1 and `Motion[2]` is 0. A second cart with x 0.2 and z 0.2 gets `train.cax` 1.
  - `t86_crossing_cross_traffic`, `[[1, "t86/start"], [3, "t86/check"]]`: two carts in the block, one with Motion x 0.3, one with z 0.3. Assert `train.cax` 1 and 2 respectively, both alive.
  - `t87_crossing_train`, `[[1, "t87/start"], [200, "t87/check"]]`: fueled head pushing east with two followers coupled through the real link code. Assert all three at least 3 blocks past the plate, each follower still has `train.prev`, and two `train.chain` block displays exist.
- [ ] **Step 2: Run** each. Expected: carry tests FAIL, `t82` and `t83` pass as controls, keep them.
- [ ] **Step 3: Implement.** Membership by `train:cross/at` at the cart's own position. Enter: dominant Motion component, x on a tie, signed speed to `train.cv`, nothing stored when the dominant component is under 200. Hold: zero the cross component and snap the cross-axis position to the block center in a way that keeps Motion, then write `train.cv` back as along-axis Motion unless the cart has `train.follower` or `train.halt` 3. After a position write on a furnace cart, set `train.ppx` and `train.ppz` to the new position in units, as `head/snap` does. Leave: when `train:cross/at` fails and `train.cax` is set, reset `train.cax` and `train.cv`, keep Motion. Per-cart cost outside a crossing is one failed block test.
- [ ] **Step 4: Run** `t80` to `t87`, then the full run. Expected: pass. Check the logs for a sampler teleport reading on the head, `t87` follows it.
- [ ] **Step 5: Commit** `✨ Carry carts across crossings`.

### Task 6: Docs and full verification

**Files:**
- Modify: `README.md`, `docs/ARCHITECTURE.md`

- [ ] **Step 1: Write the docs.** README: a short section on crafting, placing, flat straight-through only, plates still emit redstone. ARCHITECTURE: row in the module table, `train.cax` and `train.cv` in the per cart table, tag `train.crossing`, `cross/tick` in the tick order after follow, the tracer note, and the drop conversion in a gotcha. Style per the repo, terse, no emoji.
- [ ] **Step 2: Verify.** `npm test` from the worktree root with `GAMETEST_JAVA` set. Expected: lang check in sync, every test passes, nothing left under `data/train_test`.
- [ ] **Step 3: Commit** `📝 Document crossings`.
