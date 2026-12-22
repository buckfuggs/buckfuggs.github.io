// The Roach Kingdom's things for the Use key in the Deathmatch (js/usables.js: how a table is written). Read only there: the Hunt and the
// Campaign in the same room are as they were. Boxes are found by region, so nothing here changes the level as built or baked.
//   the towel       over the window: pulled right across, by its clip from the sill or by its cord from the floor, the sun goes for
//                   `secs` s, for everyone. The monitors still glow, but light nothing.
//   the board       leaning down the hole to the room below: kicked off its edge from above, or its foot kicked out from below, it falls
//                   flat on the floor down there, with whoever is on it. It is the only way back up on foot, so the key stands it up
//                   again at once from anywhere along it, an exterminator down there does too, and it is put back after `back` s.
//   the rat         dead, and cooking in the sun: kicked, it bursts, and the cloud hurts whoever stays in it, but not the one who kicked it.
//   the alarm clock on the desk: set off, it rings, and the exterminators go to look.
//   the gas lift    the desk chair's lever, by the seat (its west arm) and at the foot of its post: the seat shoots up and throws whoever is on it over
//                   the monitors onto the window sill. It jolts them (a heart); it is a way up there too, at that price.
//   the pizza boxes the top three of the tower, shoved north off it onto the floor.
//   the blanket     the ramp up the bed's side: pulled down, it is a heap on the floor and takes whoever is on it down with it; the key
//                   throws it back up, or it is put back after `back` s. The bed is still climbed (the gloves) meanwhile.
// All numbers are first guesses for Greg to tune. Checks: node tools/test-use-kingdom.js
(function () {
  'use strict';
  const L = window.LEVELS && window.LEVELS.kingdom; if (!L) return;
  const TOWEL = [0.42, 0.20, 0.18], CORD = [0.86, 0.80, 0.66], WOODEN = [0.85, 0.55, 0.22], STEEL = [0.66, 0.68, 0.70], RED = [0.80, 0.12, 0.10];
  // the towel's cord, down the wall from the sill to a wooden pull a little over the floor (in short lengths: a mark is drawn by its middle)
  const cord = []; for (let y = 12; y < 116; y += 13) cord.push([239.4, y, 0.1, 240.6, y + 13, 1, CORD]);

  // ---- the exterminators ----
  // One goes for a thing (name) when someone it knows of is where it would get them (hit(body)), or, with `block`, when it backs off from
  // someone further from the thing's spot than it is. Not from the crawl under the floor: every spot is over it, and the way round is long.
  const gap = (b, q) => Math.hypot(q[0] - b.x, q[1] - b.y, q[2] - b.z);
  const want = (name, hit, block) => (e, s) => {
    if (e.y < -12 || Use.state(name) || Use.on(name) > 0) return -1;
    if (block && e.flee) {
      const a = e.hurtBy && time - e.hurtBy.t < 6 ? e.hurtBy.who : e.target, w = Use.nearest(e, s);
      if (a && w >= 0 && gap(a, s[w]) > gap(e, s[w]) + 20 && gap(a, s[w]) < 260) return w;
    }
    return Use.prey(e, s, hit);
  };
  const within = (...h) => b => h.some(q => Use.inBox(b, q));

  // the board: lying flat below, and who is on its slope (only on it: the floor of the loft is over its low end)
  const FLAT = [13, -206, 350, 306, -204, 362];
  const onSlope = b => { const y = (Math.min(b.x + b.r, 214) - 214) * 204 / 208; return b.x + b.r > 6 && b.x - b.r < 214 && b.z + b.r > 350 && b.z - b.r < 362 && b.y > y - 1.5 && b.y < y + 4; };
  const kick = want('board', b => onSlope(b) || Use.inBox(b, FLAT), true);
  // (its first spot is up by the hole, to kick it from; its second down below, where one with no one to fight stands it up again)
  const boardJob = (e, s) => Use.state('board') === 2 ? (e.y < -150 && !e.target && gap(e, s[1]) < 160 ? 1 : -1) : kick(e, [s[0]]);

  const CLOUD = [215, 0, 205, 280, 30, 260], SEAT = [68, 55, 85, 132, 76, 143], RAMP = [230, 0, 110, 290, 55, 190];
  L.use = { things: [
    { name: 'towel', kind: 'dark', text: 'pull the towel across', spot: [[166, 130, -1, 198, 145, 3], [236, 4, -1, 244, 18, 3]], at: [200, 160, 4], secs: 10, cd: 30, dim: 0.08, zap: false,
      title: 'FIVE MORE MINUTES', sub: 'The towel is over the window for # seconds.', did: 'pulled the towel across', over: 'The towel slips. Morning again.', soon: 'It only just fell down. Give it a moment.',
      cover: [[195.6, 119.8, 0.9, 230.4, 200.4, 1.2, TOWEL], [169.6, 119.8, 0.9, 195.6, 132.4, 1.2, TOWEL]],
      marks: [[191, 131, 0.8, 195, 134.5, 2, STEEL], [238, 4.6, 0, 242, 12, 3, WOODEN, false, true]].concat(cord),
      bots: { spots: [[240, 0, 7], [178, 120, 9]] } },
    // (the zone: the slope, a little to each side of it, and the place beside it below that they climb onto it from)
    { name: 'board', kind: 'swap', text: ['kick the board down', 'stand the board up'], up: [[6, -206, 350, 214, 0, 362]], down: [FLAT], toggle: true, back: 20, crush: 10,
      // (who was at its very foot is hurt by the fall already, and lies on it now)
      onTip: t => { for (const b of Use.bodies()) if (onSlope(b) && b.y > -203.5) Use.hurt(b, t.crush, 214, 356, t.by); },
      marks: [[213.6, 0, 351, 218, 0.6, 352.6, STEEL], [213.6, 0, 359.4, 218, 0.6, 361, STEEL]],      // (two hooks on the floor's edge that hold its top end)
      zone: [[6, -206, 346, 214, 3, 366], [32, -206, 380, 36, -198, 384]],
      bots: { spots: [[217, 0, 356], [226, -206, 345]], want: boardJob } },
    { name: 'rat', kind: 'burn', text: 'kick the dead rat', spot: [235, -1, 224, 259, 9, 232], at: [246, 3, 228], secs: 5, cd: 20, dmg: 2, every: 0.5, zones: CLOUD, fx: 'gas', spare: true, sound: 'burst',
      bots: { spots: [[246, 0, 238]], want: want('rat', within(CLOUD)) } },
    { name: 'alarm', kind: 'lure', text: 'set off the alarm clock', spot: [171, 76, 49, 191, 87, 59], button: { at: [181, 86.2, 54], n: [0, 1, 0], r: 1.8, c: [1, 0.3, 0.1] }, at: [181, 82, 54], secs: 5, every: 0.5, cd: 20, loud: 0.9, pitch: 1.6,
      bots: { spots: [[168, 76, 57]] } },
    { name: 'gaslift', kind: 'toss', text: 'pull the gas lift lever', spot: [[94, 6, 109, 109.5, 18, 121], [69, 56, 108, 78, 71, 120]], at: [100, 50, 115], zones: SEAT, v: [54, 182, -76], dmg: 4, cd: 6,
      marks: [[95.4, 9, 110.4, 104.6, 11, 119.6, STEEL], [104, 9.5, 114.5, 109, 10.5, 115.5, STEEL], [107.2, 8.2, 113.2, 110.8, 11.8, 116.8, RED, true, true], [74, 61.3, 113.5, 77, 62.3, 114.5, STEEL], [75.6, 60, 112.2, 79.2, 63.6, 115.8, RED, true, true]],
      near: true,
      bots: { spots: [[108, 0, 122]], want: want('gaslift', within(SEAT)) } },
    // (the zone: where they land, and the tower's old top)
    { name: 'pizza', kind: 'move', text: 'shove the pizza boxes over', spot: [249, 0, 295, 289, 28.5, 334], boxes: [[249, 16, 295, 289, 28, 334]], steps: [[0, 0, -40, 0.35], [0, -16, 0, 0.35, 'fall']], back: 40, crush: 14,
      zone: [[248, 0, 254, 290, 13, 294], [249, 20, 295, 289, 50, 334]],
      bots: { spots: [[246, 0, 316]], want: want('pizza', within([248, 0, 254, 290, 14, 294])) } },
    { name: 'ramp', kind: 'swap', text: ['pull the blanket down', 'throw the blanket back up'], up: [[230, 0, 110, 290, 52, 190]], down: [[236, 0, 112, 290, 2, 188], [258, 2, 116, 290, 5, 182], [274, 5, 124, 290, 9, 176]], toggle: true, back: 30, crush: 4, falls: true, sound: 'swish',
      zone: [230, 0, 109, 291, 75, 193],
      bots: { spots: [[296, 53, 188], [226, 0, 150]], want: want('ramp', within(RAMP), true) } }
  ],
    // the board's top end from above: the floor's edge it leans on does too (the board itself drops away from the eye there)
    target: (f, x, y, z) => Use.state('board') === 0 && x > 206 && x < 221 && y > -5 && y < 1 && z > 349 && z < 363 ? { name: 'board', text: 'kick the board down' } : null };
})();
