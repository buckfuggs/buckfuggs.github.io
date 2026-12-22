// The kitchen's things for the Use key in the Deathmatch (js/usables.js: how a table is written). Read only there: the Hunt and the
// Campaign in the same room are as they were. Boxes are found by region, so nothing here changes the level as built or baked.
//   lights   the wall switch on the backsplash, between the book and the cutting board: the ceiling light, the hood's lamp and the
//            pantry's bulb go out (it is still day outside: the window's light stays, so the room is dim, not black)
//   stove    the knobs on the stove's front rim: all four burners flare. Whoever turns them stands on the rim, out of the flames
//   tap      the faucet: the water washes whoever is in the sink or on its edge down the drain and out through the crack between
//            the doors of the cupboard under it, onto the rug
//   plank    the bridge from the counter to the table kicked off its end: it falls flat on the floor, with whoever is on it. The
//            other ways across: the cookbooks on the chair, the baker's rack, the jump
//   pot      the pot on top of the baker's rack shoved off its front edge: it lands on the floor between the rack and the table
//   board    the cutting board on end by the stove tipped over the gap: a bridge from the counter to the burners. While it lies
//            there the climb up it to the wall cabinet is gone
//   door     the pantry door dropped off its hinge pins: it comes down on whoever is in the gap under it and shuts the gap. The mouse
//            hole and the passage in the wall still lead round it; the key heaves it up again
// Every number is a guess for Greg to tune (dmg and crush: an exterminator's life is 32, his 8 hearts count 4 each). tools/test-use-kitchen.js
(function () {
  'use strict';
  const L = window.LEVELS && window.LEVELS.kitchen; if (!L) return;
  const IVORY = [1.6, 1.56, 1.42], IVORY2 = [1.2, 1.16, 1.02], NEON = [1, 0.5, 0.15], BLACK = [0.12, 0.12, 0.13], RED = [0.85, 0.16, 0.10], BRASS = [0.78, 0.62, 0.28], WATER = [0.85, 1.1, 1.3];
  // four knobs on the stove's front rim, each with a red line across it
  const knobs = [306, 318, 338, 350].flatMap(x => [[x, 88, 55.2, x + 4, 89.4, 59.2, BLACK], [x + 1.7, 89.4, 55.6, x + 2.3, 89.6, 58.8, RED]]);
  // the flames while they burn: a ring of blue tongues with orange tips on each burner, never still
  const BLUE = [0.30, 0.50, 1], ORANGE = [1, 0.55, 0.12], RING = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6) * 6.5, Math.sin(i * Math.PI / 6) * 6.5]);
  const flames = () => [[315, 17], [345, 17], [315, 43], [345, 43]].flatMap(([x, z], n) => RING.flatMap(([a, b], i) => {
    const h = 5 + 2 * Math.sin(time * 23 + i * 2.4 + n * 1.7) + 1.5 * Math.sin(time * 41 + i * 5.1 + n), X = x + a, Z = z + b;
    return [[X - 0.6, 88.6, Z - 0.6, X + 0.6, 88.6 + h, Z + 0.6, BLUE, true], [X - 0.35, 88.6 + h, Z - 0.35, X + 0.35, 88.6 + h * 1.8, Z + 0.35, ORANGE, true]];
  }));
  // the tap's handle, and the water while it runs (in lengths: a mark is left out when its middle is out of view)
  const handle = [[184.5, 114, 4.6, 193.5, 115.2, 6.4, RED]], water = handle.concat([66, 77, 88, 99].map(y => [188.1, y, 27.2, 189.9, y + 11, 29, WATER]));
  // the plank lying on the floor: nothing to take hold of (else one running along the floor with the grip held clings to its edge)
  const slick = t => { for (const b of t.down) b.mat = 'S'; };
  // the door: dropped on one coming through the gap, or behind it by one backing off (from the side away from the one after it); heaved
  // up by one standing about by it
  function doorJob(e, s) {
    const st = Use.state('door');
    if (st === 0 && e.flee) { const a = e.hurtBy && time - e.hurtBy.t < 6 ? e.hurtBy.who : e.target; if (a && a.y < 60 && Math.hypot(a.x - 407, a.z - 230) < 260) return a.x > 407 ? 0 : 1; }
    if (st === 0) return Use.prey(e, s, b => Use.inBox(b, [404, 0, 190, 410, 7, 270], 5));
    if (st === 2 && !e.flee && !e.target) { const w = Use.nearest(e, s); return Math.hypot(s[w][0] - e.x, s[w][1] - e.y, s[w][2] - e.z) < Use.tune.bots.open ? w : -1; }
    return -1;
  }
  L.use = { things: [
    { name: 'lights', kind: 'dark', text: 'flip the light switch', spot: [260, 92, 0, 270, 106, 2], at: [265, 98, 2], secs: 10, cd: 30, dim: 0.22, zap: false,
      did: 'switched off the lights', sub: 'Only the window\'s light for # seconds.', soon: 'The switch sticks. Give it a moment.',
      hide: [[170, 236, 120, 230, 240, 180], [322, 149.4, 18, 338, 150, 32], [483, 234, 228, 487, 240, 232]],
      marks: [[261.5, 93, 0.5, 268.5, 104, 0.9, IVORY], [264, 97, 0.9, 266, 100.4, 1.9, IVORY2], [264.5, 101.8, 0.9, 265.5, 102.6, 1.1, NEON, true]],
      bots: { spots: [[272, 90, 6]] } },
    { name: 'stove', kind: 'burn', text: 'turn up the burners', spot: [300, 84, 53, 360, 90, 61], at: [330, 89, 57], secs: 3, fuse: 0.4, dmg: 5, every: 0.3, cd: 10, loud: 0.4, fx: 'flame', hum: [0.4, 0.5],
      zones: [[300, 88, 0, 360, 116, 53]],
      get marks() { const s = window.Use ? Use.on('stove') : 0; return s > 0 && s <= this.secs ? knobs.concat(flames()) : knobs; },
      bots: { spots: [[330, 88, 57], [303, 88, 57]] } },
    { name: 'tap', kind: 'pull', text: 'turn on the tap', spot: [184, 90, 3, 194, 116, 30], at: [189, 90, 28], secs: 6, cd: 12, pull: 35, tall: 24, speed: 80, mouth: [189, 70, 30], take: 7, through: true, out: [189, 14, 63.5], throw: [0, 45, 85], pitch: 0.4,
      get marks() { return window.Use && Use.on('tap') > 0 ? water : handle; },
      puffs() { if (Math.random() < 0.5) puff(189, 68, 28, 2, WATER, 26, 0.35, 120, 0.4); if (Math.random() < 0.25) puff(189, 13, 61, 2, WATER, 16, 0.5, 120, 0.5); },
      bots: { spots: [[202, 90, 5], [176, 90, 5]] } },
    { name: 'plank', kind: 'swap', text: 'kick the plank off', up: [[262, 74, 56, 274, 94, 178]], down: [[262, 0, 64, 274, 1.5, 186]], back: 30, crush: 10, falls: true, zone: [262, 74, 58, 274, 100, 172],
      onTip: slick,
      bots: { spots: [[265, 90, 50], [268, 76, 182]], want: 'block', prey: [[262, 75, 58, 274, 97, 176], [262, 0, 64, 274, 6, 186]] } },
    { name: 'pot', kind: 'move', text: 'shove the pot off', boxes: [[236, 116, 280, 256, 130, 296]], steps: [[0, 0, -30, 0.4], [0, -116, 0, 0.55, 'fall']], back: 40, crush: 16, lands: 'clank', zone: [232, 0, 246, 260, 16, 270],
      bots: { spots: [[262, 116, 288]], pad: 3 } },
    { name: 'board', kind: 'swap', text: 'tip the board over', up: [[286, 90, 4, 290, 142, 16]], down: [[285, 90, 4, 290, 93.5, 16], [290, 88.6, 4, 337, 93.5, 16]], back: 40, crush: 6, zone: [[284, 86, 3.5, 338, 98, 24], [276, 15, 3, 291, 86, 19], [290, 15, 3, 300, 86, 26], [285, 97, 3, 306, 142, 42]],
      bots: { spots: [[280, 90, 10]], pad: 1 } },
    { name: 'door', kind: 'move', text: ['drop the pantry door', 'heave the door up'], boxes: [[404, 7, 190, 410, 200, 270]], steps: [[0, -7, 0, 0.3, 'fall']], toggle: true, back: 20, crush: 12, zone: [[394, -1, 163, 404.5, 207, 272], [404, -1, 183, 411, 207, 272]],
      marks: [[403.2, 10, 262, 404, 16, 268, BRASS], [410, 10, 262, 410.8, 16, 268, BRASS], [402.6, 9.5, 268, 404, 16.5, 269.4, BRASS], [410, 9.5, 268, 411.4, 16.5, 269.4, BRASS]],
      bots: { spots: [[398, 0, 230], [416, 0, 230]], want: doorJob } }
  ] };
})();
