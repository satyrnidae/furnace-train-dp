# Rail crossings via pressure plates

Design for the first pass. Second pass, drawn rails on the plate, is out of scope here but the first pass leaves a hook for it.

## Intent

TrainCarts let a rail cross another rail perpendicular by putting a pressure plate between them. Vanilla has no rail crossing, so this pack has no way for two tracks to intersect on one level. Goal is that feature back: a plate placed between four rails acts as a straight-through crossing for both axes.

## Goals

- A crossing item, placed like an iron pressure plate, becomes a crossing.
- A cart rolling into a crossing from a rail leaves it on the far side, same axis, same speed.
- Heads, followers and loose carts all cross. A coupled train crosses without breaking its chains.
- Braking and rail-connection logic see through a crossing, so a head still stops short of a foreign cart beyond one.
- Same placement and breaking rules as an iron pressure plate. The redstone output of the plate stays, it is a feature.
- Breaking a crossing gives back a crossing, not a plain plate.
- Ordinary rail walks cost the same as before.

## Non-goals

- Crossings on slopes, curves or powered rails. Flat, straight-through only. Turns use vanilla rail shapes, slopes can't turn in vanilla either.
- Arbitration between two trains arriving from different axes at once. They meet in the block like any two carts. Vanilla shoves them, and furnace heads of different trains closing hard explode as `crash.mcb` does anywhere else.
- Drawn rails. Second pass.
- Plain iron plates acting as crossings. Only the crafted item does.
- A visible advancement for crafting or placing one.

## Anti-goals

- A plain plate between rails starting to hold carts. It must stay a stall, as in vanilla.
- A broken crossing leaving a marker behind, or duping a plate.
- Carts tagged `global.ignore` or `global.ignore.pos` getting touched.

## Constraints

- Datapack only, mcb sources under `src/`, new module `src/train/cross.mcb` with its own `load` and `uninstall train:uninstall`. See `docs/ARCHITECTURE.md` for layout rules.
- Distances and speeds in the 1/64 block fixed point, constants in blocks as `<%u(n)%>`.
- Strings are `translate` components built in `src/text/`, keys in `resourcepack/assets/train/lang/en_us.json`, `npm run lang:check` clean.
- Vanilla off-rail cart physics: a cart on a non-rail block keeps its Motion for the tick, then ground friction halves it. A cart on a plate block therefore stalls unless Motion is written every tick.
- Datapack functions run at the start of the tick, before entities move. A cart that rolled from a rail onto a plate last tick still has near full Motion when the functions see it.
- The plate has no collision. The cart rests on the block below, level with the rails.

## Approaches considered

- A, hold speed through the plate. A marker entity flags the plate, carts in the block are locked to their entry axis and speed. Chosen.
- B, teleport across. Breaks the velocity sampler, which reads any move over 0.45 blocks as a teleport and returns 0. Followers would stutter. Rejected.
- C, switching rail. Place a real rail and flip its shape to the arrival axis. Vanilla moves the cart, but neighbors auto-connect to a real rail into junctions and curves, and it isn't a plate, so placement, breaking and redstone differ. Rejected.

## Design

### The item

- Base `minecraft:heavy_weighted_pressure_plate` with `custom_data` `{train:{crossing:1b}}` and an `item_name` translate component, English fallback "Rail Crossing".
- Recipe: shapeless, ingredients `minecraft:rail`, `minecraft:rail`, `minecraft:heavy_weighted_pressure_plate`, result one crossing item. Rail ingredients are two separate entries, so it needs two rails in the grid.
- Recipe unlock is a hidden advancement `train:cross/unlock` with a tick trigger, revoked on uninstall. A reward on `train:root` never fires in an existing world, every player already has root. Syntax of the recipe result components is for the builder to check against the 26.x jar.

### Registering a placed crossing

- A hidden advancement, no display, trigger `placed_block` with a tool condition on the crossing item and a location condition of an iron pressure plate. Reward function `train:cross/placed`.
- The function runs as the player. It revokes the advancement first, then raycasts from the eyes to find the plate. Step 0.1 blocks, up to 6 blocks, stop at the first heavy weighted pressure plate that has no marker, or at the first block with collision. Rails and other blocks without collision are passed, a flat rail is lower than the player's aim.
- At the plate it summons a `marker` at the block center, floor level, tagged `train.crossing`.
- A raycast can pick a different unmarked plain plate that sits on the ray before the new one. Accepted, it needs a plain plate right between the player and their own placement. When the ray ends in a solid block it also checks 0.1 up for an unmarked plate. A side-face click on a solid block can then pick an older plain plate on top of that block. Accepted for the same reason.
- Placing by command or with `setblock` makes a plain plate. Tests call the register function directly at a block.

### Validity and drops

Every tick, for each marker:

1. If the block at the marker is no longer an iron pressure plate, the marker removes itself through `train:cross/remove`. That function is the one hook for the second pass to also remove its displays.
2. Before removing, look for a dropped plain `heavy_weighted_pressure_plate` item within 1.5 blocks, younger than 10 ticks, without `custom_data`. If found, convert it to the crossing item with an item modifier. If none is found, as in creative mode, nothing drops.

Markers sit in the chunk with the block, so they load and unload with it.

### Carrying a cart across

Runs after `head/rail` and `follow/tick` in `train:tick`, so it has the last word on Motion. Membership is by the cart's own position, a block test at the cart, not hitbox overlap. A cart half over the edge is still on its rail and rail physics owns it. For each cart in a block that is an iron pressure plate with a marker:

- Skip carts tagged `global.ignore` or `global.ignore.pos`.
- On entry, take the axis from the dominant Motion component and store it with the signed speed along it. Entry means the cart has no stored state yet. Under 0.02 blocks per tick there is nothing to hold, no state is stored, the cart is left alone.
- Every tick inside: zero the Motion component across the axis, and snap the cross-axis position to the block center. Unless the pack already wrote Motion on the axis this tick, write the stored speed back. The pack already wrote it for followers, and for a head yielding with `train.halt` 3. Those two keep their own speed, only the lock applies.
- When the cart is no longer in a crossing block, write the stored speed back once on the entry axis, then clear its state. Followers and halted heads keep their own Motion. Off rail the game halves Motion before the move, so leaving it as written would exit the block at half the entry speed. Found in Task 5, replaces the earlier "Motion written last stays".
- A Pos write is not a speed. Update `train.ppx` and `train.ppz` after it, the way `head/snap` does, so the sampler doesn't read it as velocity.

New per-cart objectives in `src/objectives.js` under a `cross` list, proposed `train.cax` for the axis and `train.cv` for the signed speed in ten thousandths, the saved-motion scale.

### Tracer

`trace.mcb` `step` stops at any non-rail block today, so a crossing reads as end of track to `avoid.mcb` and to `follow.mcb` `connect`. Change:

- When the block is an iron pressure plate and a marker is in it, the walk counts the block, applies the foreign cart and leader hit checks and the reach limit exactly as for a rail, then continues one block straight in the current heading at the same level only.
- The plate test runs only after the rail shape table misses, so ordinary rail walks cost nothing extra. The marker lookup runs only for a block that is already an iron plate.
- `#e`, the direction the first block was left in, is kept for `connect`.
- A follower standing in a crossing block can start a `connect` walk. The four headings go straight through, the shortest path is kept as now.

### Uninstall and conventions

- `train:uninstall` removes markers. Placed plates stay and turn into plain plates.
- Recipe and item advancement are generated from `src/`, nothing hand written in `data/`.
- README gets a short section: how to craft, place, and that crossings are flat and straight-through.

### Tests

Added to `gametest/tests.js`:

- Cart on an x rail crosses a marked plate onto the far x rail, exit speed within 5 percent of entry. Same on z.
- A head with two followers crosses with no chain broken.
- A head brakes short of a foreign cart parked on the rail beyond a crossing, and short of one parked on the plate.
- A plain plate between rails does not carry a cart, it stalls.
- Removing the plate removes the marker, and a dropped plain plate item is converted. In creative nothing is dropped.
- The register function, called at a block, creates one marker, and a second call does not stack another.
- Both axes in use at different times with carts passing each way.

## Left to the builder

- Exact advancement, recipe and predicate syntax for pack format 121.
- Loop shape for the carry step, per cart with a block test first, or per marker. Either is fine so long as a cart with no plate under it costs one failed block test.
- Which scores hold the entry state, and whether the stall case of a stopped cart on the plate needs a nudge once a head resumes. `head/yield` writes Motion on the heading, so a yielding head should leave on its own.
- Item modifier and loot details for the drop conversion.
