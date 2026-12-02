// Every objective of the pack by the module that owns it. A module adds its own in its load function and removes them in its uninstall
// function, both from this one list, so a new objective can't be added without its removal.
module.exports = {
	objectives: {
		link: [
			"id", // the cart's own id
			"prev", // id of the cart it follows
			"sel", // id of the leader a player picked mid-coupling
			"len", // gap estimate to the leader
		],
		follow: [
			"strain", // ticks the gap sat at the break distance
			"lost", // ticks held for a leader in another dimension
			"lmx", // last Motion x written to the follower, replayed while it coasts through a portal hold
			"lmz", // last Motion z, same
			"wait", // ticks to wait after a relink until the follower drives clear
			"cdir", // way out of the follower's block toward the leader along the rails, 0 N to 3 W plus 1, 0 if none
			"cgap", // path along the rails to the leader
			"cdet", // 1 on a detour along the rails
			"lpx", // leader position x at the last sample
			"lpz", // leader position z at the last sample
			"lpt", // tick stamp of that sample
			"lvx", // leader velocity x cached from that sample
			"lvz", // leader velocity z cached from that sample
		],
		chain: [
			"ox", // x offset a chain display hangs at from its follower while the leader is away
			"oy", // y offset, same
			"oz", // z offset, same
		],
		head: [
			"halt", // 0 running, 1 stopped, 2 coasting to the rail center, 3 yielding to a cart ahead
			"smx", // saved Motion x, ten thousandths
			"smz", // saved Motion z, ten thousandths
			"spx", // saved push x, same scale
			"spz", // saved push z, same scale
		],
		sample: [
			"ppx", // position x
			"ppz", // position z
			"svx", // velocity x this tick
			"svz", // velocity z this tick
			"pvx", // velocity x the tick before
			"pvz", // velocity z the tick before
			"dir", // last heading, 0 N 1 E 2 S 3 W
		],
		smoke: [
			"phase", // tick 0 to 7 of the 8 tick cycle at which the cart spawns its smoke, random
		],
		avoid: [
			"gap", // path to the first foreign cart ahead
			"chk", // tick of the last trace
			"tdir", // heading that trace looked along
		],
		cross: [
			"cax", // axis a cart is locked to inside a crossing, 0 or unset none, 1 x, 2 z
			"cv", // signed speed along that axis, ten thousandths
		],
		// Held by fake players named c<dimension>_<x>_<z>, one per chunk
		chunks: [
			"cgen", // tick the claim was last touched
			"cpres", // 1 when the chunk was already forced before the pack, 0 when ours
		],
		shared: [
			"tmp", // scratch holders for the running function
			"const", // constants
			"config", // options an operator sets, kept over /reload
		],
	},
};
