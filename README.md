# Furnace Train Data Pack

Recreates some aspects of the trains from the great TrainCarts as a somewhat janky datapack.

<img width="1232" height="673" alt="Riding on a train" src="https://raw.githubusercontent.com/satyrnidae/furnace-train-dp/refs/heads/main/docs/traininrain15.avif" />

*Choo choo! (The chains are missing because I /kill'd all the block displays by accident... oh well.)*


Trains stop on unpowered rails and resume when they're powered. They also refuel from attached chest minecarts if they contain some coal or charcoal.

Link train cars from head to tail (important: velocity of the train is determined solely by the head!) with any variety of chain you desire.

<img width="1232" height="673" alt="don't look too hard at the trains bouncing back and forth on the hairpin turns then breaking as they furnace head gets too far away, it's fine." src="https://raw.githubusercontent.com/satyrnidae/furnace-train-dp/refs/heads/main/docs/fixed_train_cornering_bug.avif" />

*This is fixed now but it's still funny to me.*

Trains load chunks as they pass through them, so they can run completely autonomously! To turn that off, run `/scoreboard players set #chunkload train.config 0`; any chunks the pack loaded are released within five ticks, or up to 5 seconds after a reload. Set it back to 1 to turn it on again. It defaults to on and survives `/reload`.

Moving head furnace carts give off campfire smoke. To turn that off, run `/scoreboard players set #extrasmoke train.config 0`. It defaults to on and survives `/reload`.

Also, you can do whatever this is:

<img width="1232" height="673" alt="goofy parallel minecart action; one furnace cart reciprocates while adjacent linked minecarts follow back and forth on their own rails." src="https://raw.githubusercontent.com/satyrnidae/furnace-train-dp/refs/heads/main/docs/parallel_train_chaining.avif" />

*This could maybe be useful in a mob farm or something?*

## AI Usage Disclosure

This datapack's code was developed with a big ol' plagiarism machine (Claude Code by Anthropic). No art asset files were generated using the LLM.

## Crossings

Craft two Rails in any pattern to create a Rail Crossing. Place it where two tracks meet, between the rails on all four sides, and carts roll straight through on both axes.

<img width="430" height="328" alt="Image of the recipe: two rails placed side by side in a crafting table result in one Rail Crossing." src="https://github.com/user-attachments/assets/0bdd5aa4-f81b-429c-92df-2fbaa39b8f77" />

*Rail crossings use the Heavy Weighted Pressure Plate as their base model. If you enable the texture pack, they get a custom item model too! You can see those in the inventory slot.*

- The Rail Crossing uses a Heavy Weighted Pressure Plate as its base, and still emits a redstone signal when driven over.
- A plain Heavy Weighted Pressure Plate is not a crossing. Only the crafted item makes one.
- By default a crossing draws two base game rails on the plate. If you want to use the custom textures from the resource pack, run `/scoreboard players set #resourcepack train.config 1`. You will have to replace any crossings you have already placed, as their display will not update.
- If a crossing stops carrying carts, it has lost its marker. As an operator, run `/execute positioned <x y z> run function train:cross/marker/register` on the plate's coordinates.

<img width="1232" height="673" alt="Two trains pass perpendicularly to each other using the Rail Crossing block." src="https://raw.githubusercontent.com/satyrnidae/furnace-train-dp/refs/heads/main/docs/trains_at_crossing.avif" />

*Criss-cross!*

## Uninstalling

Run `/function train:uninstall` as an operator. It breaks the chains, releases the chunks the pack forceloaded, removes its objectives, tags and storage, then disables the pack. Linked carts stay as they are. If the pack can't be disabled by name it says so, and the folder or zip can be removed from the world's datapacks folder.

Crossings stay as plain iron pressure plates. Markers in chunks that weren't loaded at the time are left behind, and they do nothing.

## Conventions

Follows the [datapack conventions](https://mc-datapacks.github.io/en/): the pack advancement sits under `global:satyrnidae/author`, forceloaded chunks carry a `global.forceload` marker, and carts tagged `global.ignore`, `global.ignore.pos` or `global.ignore.kill`, and players tagged `global.ignore.gui`, are left alone.

## Translations

Every chat, action bar and advancement string is defined in `src/text/*.js` as a `translate` component with its English as the fallback, so the data pack alone reads fine. The optional resource pack in `resourcepack/` carries the lang files. Zip its contents, add it to the client, and add a `<lang>.json` per language under `resourcepack/assets/train/lang/`. `npm run lang:check` fails when `src/text` and `en_us.json` drift apart, and `npm test` runs it first.

## License

CC0 1.0 Universal, see `LICENSE`.
