// Tests for more to do behind the bungalow's walls (levels/house-walls.js, Greg 12-17): the wall dwellers of js/modes.js (silverfish
// and centipedes come out of the vents inside the walls, no other kind does), and each new way walked end to end: up the wet wall
// with the gloves, over the tub, along the conduit, shelf to shelf, up the 2x4. (The slopes on their own: tools/test-slopes.js.
// The holes stay open and the finds' foot flags: tools/test-house.js.)
// Run:  node tools/test-walls.js
'use strict';
process.env.TBH_ONLY = 'nav,audio,ai,carve,modes,ammo,secrets,traps,house,tonight,huddles,signs';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&god', WAVES = '?mode=waves&level=house&god', WALK = '?mode=campaign&level=house&noe&god', BODY = { only: 'house' };

// ---- the numbers the checks below go by ----
const KINDS = { roach: 1, silverfish: 1, centipede: 1 };      // the Hunt's and Waves' kinds, forced to these three (the mix too)
const OUT = 12;                                               // seconds of bugs coming out, after the house was emptied
const DEALS = [1, 2, 3, 4];                                   // seeds of the Hunt's start looked at for where the loose ones stand
const AT_WALL = 0.55;                                         // of the loose silverfish and centipedes, at least this share inside a wall (hunt.walls: 2 in 3, by a wall site)

const PRE = `
var TUNE = GAME.tune, HT = TUNE.hunt;
var zoneAt = (x, y, z) => { for (const q of L.zones || []) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name; return ''; };
var only = () => { HT.wander = ${JSON.stringify(KINDS)}; TUNE.mix = { roach: [3, 1], silverfish: [2, 1], centipede: [2, 1] }; };
// every bug AI.emerge brings out from now on: its kind and the vent it came out of (null: not a vent: one fetched behind the player)
var outs = [], note = () => { const e0 = AI.emerge; AI.emerge = (type, x, y, z) => { const v = L.vents.find(o => o.x === x && o.y === y && o.z === z); outs.push({ type, wall: v ? !!v.wall : null }); return e0(type, x, y, z); }; };
var sum = () => { const o = {}; for (const b of outs) if (b.wall !== null) { const k = b.type + (b.wall ? ' wall' : ' room'); o[k] = (o[k] || 0) + 1; } return o; };
`;
const page = body => PRE + '(() => {' + body + '})()';
const clean = v => v && v.err && !v.err.length;
const walled = k => k === 'silverfish' || k === 'centipede';
// out of the vents: some came, the wall kinds every one from a wall vent and some of them came, no roach from one
const ok = v => clean(v) && v.walls === 12 && (v.sum['silverfish wall'] || 0) + (v.sum['centipede wall'] || 0) >= 3 && !v.sum['silverfish room'] && !v.sum['centipede room']
  && (v.sum['roach room'] || 0) >= 3 && !v.sum['roach wall'];

// ================= the wall dwellers =================
test('a Hunt: of the bugs that come out later, silverfish and centipedes come out of the vents inside the walls, and a roach never does', HUNT, page(`
  only(); note();
  for (let n = 0; n < 3; n++) { for (const e of enemies) if (e.type !== 'nest') e.dead = true; AI.brood = 0; HT.every = [0.03, 0.03, 0.03]; st(2); st(60 * ${OUT / 3}); }
  return { sum: sum(), walls: L.vents.filter(v => v.wall).length, err: ERRORS };`), ok);

test('Waves: the same, round after round', WAVES, page(`
  only(); note(); reset(); state = 'play'; const g = GAME.game;
  for (let f = 0; f < 60 * 90 && g.round < 4; f++) { st(1); if (!g.queue.length) for (const e of enemies) if (e.type !== 'nest' && !e.dead) dmgEnemy(e, 1e6); }
  return { sum: sum(), round: g.round, walls: L.vents.filter(v => v.wall).length, err: ERRORS };`), ok);

const deals = DEALS.map(seed => test('a Hunt\'s start: the loose silverfish and centipedes stand inside the walls mostly, the roaches mostly not (seed ' + seed + ')', HUNT, page(`
  only(); reset(); state = 'play';
  const ls = enemies.filter(e => !e.dead && !e.maggot && !e.prowler && !e.huddled && e.type !== 'nest' && !e.home && !e.food), wall = e => TUNE.wallZones.test(zoneAt(e.x, e.y + 1, e.z));
  return { n: ls.length, want: GAME.crowd('roamers'), kinds: ls.map(e => [e.type, wall(e), zoneAt(e.x, e.y + 1, e.z)]), err: ERRORS };`),
  v => clean(v) && v.n === v.want, { seed }));
test('  (over those deals: at least ' + AT_WALL + ' of the wall kinds inside a wall, and more of them than of the roaches)', WALK, 'null', () => {
  const all = [].concat(...deals.filter(Boolean).map(v => v.kinds)), w = all.filter(k => walled(k[0])), r = all.filter(k => !walled(k[0]));
  const share = l => l.filter(k => k[1]).length / Math.max(1, l.length);
  console.log('      inside a wall: ' + w.filter(k => k[1]).length + ' of ' + w.length + ' silverfish and centipedes, ' + r.filter(k => k[1]).length + ' of ' + r.length + ' roaches');
  return deals.every(Boolean) && w.length >= 10 && share(w) >= AT_WALL && share(w) > share(r);
}, { only: '' });

// ================= the ways, walked =================
// walk(yaw, frames, until): walk that way until `until` holds, then stop (where he comes to rest), or the frames run out (null)
const walk = (yaw, n, until) => `(function () { deg(${yaw}); K.w = true; let at = false; for (let i = 0; i < ${n} && !at; i++) { st(1); at = ${until}; } K.w = false; st(20); return at ? pos() : null; })()`;
// a jump that way: he walks on until he is on something again
const hop = (yaw, n) => `(function () { deg(${yaw}); K.w = true; J.jump = K.jump = true; st(12); K.jump = false; for (let i = 0; i < ${n || 90} && !p.onGround; i++) st(1); for (let i = 0; i < 6; i++) st(1); K.w = false; st(20); return pos(); })()`;
// up a wood face with the gloves, grab held: until he stands at least at y
const climb = (yaw, y) => `(function () { p.gloves = true; deg(${yaw}); K.w = K.grab = true; let at = null, clung = 0; for (let i = 0; i < 900 && !at; i++) { st(1); if (p.cling) clung++; if (p.onGround && p.y >= ${y}) at = pos(); } K.w = K.grab = false; st(20); return at && clung > 60 && pos(); })()`;
const on = (q, x0, y, z0, x1, z1) => !!q && Math.abs(q.y - y) < 0.05 && q.x >= x0 && q.x <= x1 && q.z >= z0 && q.z <= z1;

test('up the wet wall: from the bathroom in at the missing access panel, east through the plumber\'s cut into the chase; with the gloves up the plumber\'s board and over onto the soffit\'s floor',
  WALK + '&at=613,0,90', `NOE(); const a = ${walk(0, 200, 'p.z < 67')}, b = ${walk(90, 300, 'p.x > 639')}, c = ${walk(0, 100, 'p.z < 53')}, d = ${climb(-90, 201.9)}; [a, b, c, d]`,
  v => on(v[0], 606, 0, 60, 620, 74) && on(v[1], 636, 1, 60, 649, 74) && on(v[2], 634, 1, 47.5, 649, 56.5) && on(v[3], 600, 202, 44, 629, 76), BODY);
test('  and back down: off the soffit\'s floor through the cut, down the chase, and out by the plumber\'s cut to the bathroom (no gloves)',
  WALK + '&at=615,202,60', `NOE(); const a = ${walk(90, 200, 'p.onGround && p.y < 5')}; const c = ${walk(180, 60, 'p.z > 66')}, d = ${walk(-90, 300, 'p.x < 616')}, e = ${walk(180, 300, 'p.z > 84')}; [a, c, d, e]`,
  v => !!v[0] && v[0].x > 631 && v[0].y < 5 && !!v[2] && on(v[3], 600, 0, 84, 625, 100), BODY);
test('over the tub: off the fan\'s housing onto the foil duct, up it and up onto the insulation in the attic; back down it to the soffit\'s floor',
  WALK + '&at=590,216,46', `NOE(); const a = ${walk(-90, 400, 'p.x < 531')}, b = ${hop(180)}; const c = ${walk(0, 120, 'p.z < 47')}, d = ${walk(90, 300, 'p.x > 565')}, e = ${walk(180, 100, 'p.onGround && p.y < 202.1')}; [a, b, c, d, e]`,
  v => !!v[0] && v[0].x < 532 && v[0].y > 242 && v[1].y === 250 && v[1].z > 58 && !!v[2] && v[2].y > 236 && !!v[3] && v[3].y > 206 && on(v[4], 540, 202, 53, 576, 78), BODY);
// (a slab for the duct left room under its high end: walking south-east into it with a jump now and then, as tools/stuck-check.js
// tries, he was pushed into the floor and thrown 83 cm west through the soffit's end, down into the bathroom)
test('over the tub: walking into the foil duct\'s side and jumping, he stays over the tub, never thrown out through its end',
  WALK + '&at=541.5,202,33.5', `NOE(); (function () { p.gloves = true; deg(135); K.w = K.grab = true; let west = 1e9, low = 1e9;
  for (let f = 0; f < 150; f++) { if (f > 4) { K.jump = f % 30 < 10; J.jump = f % 30 === 0; } st(1); J.jump = false; west = Math.min(west, p.x); low = Math.min(low, p.y); }
  K.w = K.grab = K.jump = false; st(60); return { west, low, at: pos() }; })()`,
  v => v.west >= 478.5 && v.low >= 201.9 && v.at.y >= 202, BODY);
test('over the tub: north through the cut in the back wall, down into the bay over the window (the mouse\'s cache), and a jump back up',
  WALK + '&at=540,202,12', `NOE(); const a = ${walk(0, 120, 'p.onGround && p.y < 197')}; const b = ${hop(180)}; [a, b]`,
  v => !!v[0] && v[0].y === 194 && v[0].z < -2 && on(v[1], 477, 202, 0, 629, 78), BODY);
test('along the wet wall: up the sagged batt, through the cut in the hall wall onto the conduit, and west along it through both drilled studs to the bedroom door\'s header',
  WALK + '&at=615,202,150', `NOE(); const a = ${walk(180, 400, 'p.z > 216.5 && p.onGround && p.y > 215.9')}, b = ${walk(-90, 1200, 'p.x < 364 || p.y < 215.9')}; [a, b]`,
  v => on(v[0], 604, 216, 216, 626, 220) && on(v[1], 360, 216, 216, 366, 220), BODY);
test('shelf to shelf: from the bedroom\'s low shelf east through the cut onto block A, off it onto C and B, and east through the cut onto the bathroom\'s wall shelf',
  WALK + '&at=388,106,192', `NOE(); const a = ${walk(90, 200, 'p.x > 400')}, b = ${walk(0, 400, 'p.onGround && p.y < 90')}, c = ${walk(180, 200, 'p.z > 181')}, d = ${walk(90, 200, 'p.x > 411')}; [a, b, c, d]`,
  v => on(v[0], 396, 106, 187, 404, 197) && !!v[1] && v[1].y >= 83 && v[1].y <= 87 && v[1].z < 174 && on(v[2], 396, 83, 176, 404, 188) && on(v[3], 407, 83, 176, 423, 186), BODY);
test('  and back: from the bath shelf west onto B, a jump onto C, a jump onto A, and west onto the bedroom shelf',
  WALK + '&at=412,83,181', `NOE(); const a = ${walk(-90, 200, 'p.x < 401')}, b = ${walk(0, 100, 'false')}, c = ${hop(180)}, d = ${walk(0, 100, 'p.z < 178')}, e = ${hop(180)}, f = ${walk(0, 60, 'p.z < 193')}, g = ${walk(-90, 200, 'p.x < 389')}; [a, c, e, g]`,
  v => on(v[0], 396, 83, 176, 404, 186) && on(v[1], 396, 95, 174, 404, 190) && on(v[2], 396, 106, 184, 404, 198) && on(v[3], 378, 106, 187, 393, 197), BODY);
// (the bath shelf on foot puts the toilet's tank and the laundry hamper's rim on foot too: tools/stuck-check.js found him stuck in
// the laundry, 22 under the rim, until the heap of jeans went in)
test('  and the laundry hamper, now on foot from the bath shelf: out of it without the gloves, by the heap of jeans in its west end',
  WALK + '&at=434,36,27', `NOE(); const a = ${hop(-90)}, b = ${walk(180, 30, 'p.z > 31')}, c = ${hop(135)}; [a, b, c]`,
  v => on(v[0], 413.5, 50, 22, 426.5, 33.5) && !!v[1] && v[2].y < 5 && (v[2].x > 452 || v[2].z > 46), BODY);
test('up the 2x4: from the sofa\'s shelf east through the cut onto it, up it north, a jump south onto fire block 1, north onto fire block 2, and east onto the drawer cabinet',
  WALK + '&at=468,102.5,509', `NOE(); const a = ${walk(90, 200, 'p.x > 479')}, b = ${walk(0, 300, 'p.z < 484')}; const c = ${hop(180)}; const d = ${walk(180, 100, 'p.z > 508')}; const e = ${hop(0)}; const f = ${walk(180, 100, 'p.z > 492')}; const g = ${walk(90, 200, 'p.x > 492')}; [a, b, c, e, g]`,
  v => !!v[0] && v[0].x > 476 && v[0].y > 100 && v[1].y > 125 && v[1].z < 486 && v[2].y === 136 && v[3].y === 148 && on(v[4], 489, 150, 488, 520, 498), BODY);
test('  and down: from the cabinet west onto block 2, off it onto block 1, off that onto the 2x4, down it and west onto the sofa\'s shelf',
  WALK + '&at=493,150,493', `NOE(); const a = ${walk(-90, 200, 'p.x < 481')}, b = ${walk(180, 200, 'p.z > 512')}; const c = ${walk(0, 200, 'p.y < 130 && p.onGround')}; const d = ${walk(180, 300, 'p.z > 507')}, e = ${walk(-90, 200, 'p.x < 470')}; [a, b, c, e]`,
  v => v[0].y === 148 && v[1].y === 136 && !!v[2] && on(v[3], 455, 102.5, 504, 473, 514), BODY);
done();
