// Every raycast the pack casts, by name. ray.mcb writes a cast and a step function for each, with the target and the
// hit function spliced in at build time, so a cast costs no macro at run time. A module that wants one adds its entry
// here and calls train:ray/<name>/cast. target: the block or #tag the walk looks for. hit: the function run at a
// target, see ray.mcb. steps: the most 0.1 block steps a walk takes.
module.exports = {
	casts: {
		place_xing: { target: 'minecraft:heavy_weighted_pressure_plate', hit: 'train:cross/place/hit', steps: 60 },
	},
};
