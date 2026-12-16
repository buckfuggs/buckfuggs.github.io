// Checks for the Roach Kingdom (levels/kingdom.js): that the attic bedroom loads and is soundly built under its sloping roof; that its
// nests, vents, hearts, finds and kept spaces are where they can be; its lore (the dead rat baking in the patch of sun on the floor, five burritos, the flag on
// the slope, the L-shaped desk, the holes in the ceiling and the floor); that a player who falls through the floor walks back up the
// broken board; that the Hunt there has the Megaroach loose, undying until the last nest, and then the end fight, which does not
// charge it down the hole; Waves there; the bugs' map; the menu.
// Run:  node tools/test-kingdom.js
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./harness'), done = H.done, test = H.test;
const Q = '?mode=campaign&level=kingdom&all&noe', HUNT = '?mode=hunt&level=kingdom', clean = v => v && v.err && !v.err.length;

// ---- the room itself ----
test('the kingdom loads', Q, `({ level: LEVELNAME, errors: ERRORS.length, boxes: L.boxes.length, nests: L.nests.length, vents: L.vents.length, hearts: L.pickups.length, finds: L.finds.length,
  keep: L.keep.length, lairs: L.lairs.length, huddles: L.huddles.length, stalker: L.stalker, from: !!(L.megaroach && L.megaroach.from), houses: HOUSES.includes('kingdom'), slopes: L.boxes.filter(b => b.planes).length })`,
  v => v.level === 'kingdom' && !v.errors && v.boxes > 250 && v.nests >= 10 && v.vents >= 10 && v.hearts >= 8 && v.finds >= 10 && v.lairs === 3 && v.huddles === 6 && v.stalker === 'megaroach' && v.from && v.houses && v.slopes > 40);
test('the start is in free space, on the floor', Q, `var s = L.spawn, e = { x: s.x, y: s.y, z: s.z, r: 1.5, h: 6 }, f = !nearQ(s.x - 1.5, s.y, s.z - 1.5, s.x + 1.5, s.y + 6, s.z + 1.5).some(b => overlap(e, b)); st(30); [f, pos()]`,
  v => v[0] && v[1].g && v[1].x === 196 && v[1].y === 0 && v[1].z === 466);
test('no box is inside another (slopes by their planes)', Q, `(function () {
  const bs = L.boxes, E = 1e-6, out = [];
  const both = (a, b) => { const lo = [Math.max(a.x0, b.x0), Math.max(a.y0, b.y0), Math.max(a.z0, b.z0)], hi = [Math.min(a.x1, b.x1), Math.min(a.y1, b.y1), Math.min(a.z1, b.z1)];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) for (let k = 0; k < 8; k++) {
      const x = lo[0] + (hi[0] - lo[0]) * (i + 0.5) / 8, y = lo[1] + (hi[1] - lo[1]) * (j + 0.5) / 8, z = lo[2] + (hi[2] - lo[2]) * (k + 0.5) / 8;
      if (inPlanes(a, x, y, z) && inPlanes(b, x, y, z)) return true;
    }
    return false; };
  for (const b of bs) if (!(b.x1 > b.x0 && b.y1 > b.y0 && b.z1 > b.z0)) out.push('flat: ' + [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1]);
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j];
    if (a.x0 < b.x1 - E && b.x0 < a.x1 - E && a.y0 < b.y1 - E && b.y0 < a.y1 - E && a.z0 < b.z1 - E && b.z0 < a.z1 - E && out.length < 12 && (!(a.planes || b.planes) || both(a, b))) out.push([a.x0, a.y0, a.z0, a.x1, a.y1, a.z1] + ' and ' + [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1]);
  }
  return out; })()`, v => v.length === 0);

const PRE = `
var inRoom = (x, y, z) => L.rooms.some(r => x > r[0] && y > r[1] && z > r[2] && x < r[3] && y < r[4] && z < r[5]);
var zoneAt = (x, y, z) => { for (const q of L.zones) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name; return null; };
var free = (x, y, z, r, h) => { const e = { x, y, z, r, h }, q = nearQ(x - r, y, z - r, x + r, y + h, z + r); for (let i = 0; i < q.length; i++) if (overlap(e, q[i])) return false; return true; };
// (a slope's box is mostly air: it counts only where its planes have it, sampled over the overlap)
var inside = (b, k) => { if (!b.planes) return true; const lo = [Math.max(b.x0, k[0]), Math.max(b.y0, k[1]), Math.max(b.z0, k[2])], hi = [Math.min(b.x1, k[3]), Math.min(b.y1, k[4]), Math.min(b.z1, k[5])];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let m = 0; m < 6; m++) if (inPlanes(b, lo[0] + (hi[0] - lo[0]) * (i + 0.5) / 6, lo[1] + (hi[1] - lo[1]) * (j + 0.5) / 6, lo[2] + (hi[2] - lo[2]) * (m + 0.5) / 6)) return true;
  return false; };
var empty = k => !nearQ(k[0], k[1], k[2], k[3], k[4], k[5]).some(b => b.x0 < k[3] - 1e-6 && b.x1 > k[0] + 1e-6 && b.y0 < k[4] - 1e-6 && b.y1 > k[1] + 1e-6 && b.z0 < k[5] - 1e-6 && b.z1 > k[2] + 1e-6 && inside(b, k));
`;
test('nests, vents, hearts and finds: in free space, on something, in the rooms, in a named place', Q, PRE + `(function () {
  const bad = [], say = (what, i, why) => { if (why.length) bad.push(what + ' ' + i + ': ' + why.join(', ')); };
  L.nests.forEach((n, i) => say('nest', i, [!free(n.x, n.y, n.z, 4.5, 8) && 'no room', free(n.x, n.y - 1, n.z, 1, 1) && 'nothing under it', !inRoom(n.x, n.y + 4, n.z) && 'outside the rooms',
    n.zone && zoneAt(n.x, n.y + 3, n.z) !== n.zone && 'it is in ' + zoneAt(n.x, n.y + 3, n.z)].filter(Boolean)));
  L.vents.forEach((v, i) => say('vent', i, [!free(v.x, v.y, v.z, 1.5, 3) && 'no room', free(v.x, v.y - 3, v.z, 1.5, 3) && 'nothing under it', !inRoom(v.x, v.y + 1.5, v.z) && 'outside the rooms',
    zoneAt(v.x, v.y + 3, v.z) !== v.zone && 'it is in ' + zoneAt(v.x, v.y + 3, v.z)].filter(Boolean)));
  L.pickups.forEach((k, i) => say('heart', i, [k.kind !== 'health' && 'not a heart', !free(k.x, k.y - 2.9, k.z, 1.5, 5.8) && 'no room', free(k.x, k.y - 4, k.z, 1.5, 1.4) && 'nothing under it', !inRoom(k.x, k.y, k.z) && 'outside the rooms',
    !zoneAt(k.x, k.y, k.z) && 'in no zone'].filter(Boolean)));
  (L.finds || []).forEach((k, i) => say('find', i, [![1, 2, 3].includes(k.tier) && 'no tier', !free(k.x, k.y - 2.9, k.z, 1.5, 5.8) && 'no room', free(k.x, k.y - 4, k.z, 1.5, 1.4) && 'nothing under it',
    !inRoom(k.x, k.y, k.z) && 'outside the rooms', !zoneAt(k.x, k.y, k.z) && 'in no zone', L.pickups.some(h => Math.hypot(h.x - k.x, h.y - k.y, h.z - k.z) < 6) && 'on a heart'].filter(Boolean)));
  (L.food || []).forEach((k, i) => say('food', i, [!L.zones.some(q => q.name === k.zone) && 'its zone has no such name', !inRoom(k.x, k.y + 1, k.z) && 'outside the rooms'].filter(Boolean)));
  return bad; })()`, v => v.length === 0);
test('the spaces kept clear (mouse holes, the hole, the start) are empty', Q, PRE + `L.keep.filter(k => !empty(k)).map(k => k.join())`, v => v.length === 0);
test('the place the Megaroach comes out, and its piles, are in the loft on its floor', Q, PRE + `(function () { const G = L.megaroach, f = G.from; return [inRoom(f.x, f.y + 4, f.z), G.piles.every(q => inRoom(q[0], q[1] + 2, q[2])), free(f.x, f.y + 0.1, f.z, 12, 14)]; })()`,
  v => v[0] && v[1] && v[2]);
test('the sloping ceiling: nothing in the loft pokes up through it, and a ray up from the floor meets it at 98 above the knee wall, 230 in the middle', Q, `(function () {
  const up = (x, z) => { const h = raycast(x, 1, z, 0, 1, 0, 400); return h ? +(1 + h.t).toFixed(1) : null; };
  return [up(1, 460), up(66, 460), up(200, 420), up(334, 320), up(399, 320)]; })()`, v => Math.abs(v[0] - 99) < 1.5 && Math.abs(v[1] - 164) < 1.5 && v[2] === 230 && Math.abs(v[3] - 164) < 1.5 && Math.abs(v[4] - 99) < 1.5);

// ---- its lore ----
test('the lore: the dead rat on the floor in the sun (a clear line from it out through the window), five burritos, a chili cup, the flag on the west slope, the L-shaped desk, the sun at dawn', Q, `(function () {
  const meals = L.food.map(f => f.what), rat = meals.filter(m => /dead rat/.test(m)).length, burritos = meals.filter(m => /burrito/.test(m)).length, chili = meals.some(m => /chili/.test(m));
  const flag = L.boxes.filter(b => b.mat === 'D' && b.planes && (b.color === L.C.flagRed || b.color === L.C.flagWhite || b.color === L.C.flagBlue));
  const desk = L.boxes.filter(b => b.color === L.C.desk);
  const sun = L.lights.find(l => l.type === 'sun'), sill = L.zones.find(z => z.name === 'The window sill');
  // the sun's ray from the window down into the room: it lands on the sill side of things, not on the far wall
  // the rat: on the floor, and the line from it back up towards the sun runs clear out through the window's uncovered half
  const R = L.food.find(f => /dead rat/.test(f.what)), d = sun.dir, o = [R.x, R.y + 8, R.z - 6]      /* (just over the rat's feet) */, t = (o[2] - 0.6) / d[2], hit = raycast(o[0], o[1], o[2], -d[0], -d[1], -d[2], t);
  const at = [o[0] - d[0] * t, o[1] - d[1] * t], w = sun.windows[0];
  return { rat, burritos, chili, flag: flag.length, flagSlope: flag.every(b => b.x0 >= 40 && b.x1 <= 105), desk: desk.map(b => [b.x1 - b.x0, b.z1 - b.z0].join('x')).join(), sun: !!sun && sun.dir[1] < 0 && sun.dir[2] > 0, sill: !!sill,
    ratFloor: R.y === 0, sunlit: !hit && at[0] > w[0] && at[0] < w[3] && at[1] > w[1] && at[1] < w[4] }; })()`,
  v => v.rat === 1 && v.burritos === 5 && v.chili && v.flag === 14 && v.flagSlope && v.desk === '220x65,65x135' && v.sun && v.sill && v.ratFloor && v.sunlit);
test('the holes: from the attic, down through the ceiling and the floor, a ray falls into the room below', Q, `(function () {
  const h = raycast(182, 260, 340, 0, -1, 0, 600);
  const h2 = raycast(240, 250, 370, 0, -1, 0, 600);
  return { y: h && +(260 - h.t).toFixed(1), y2: h2 && +(250 - h2.t).toFixed(1) }; })()`, v => v.y !== null && v.y < -150 && v.y2 === 236);
test('fallen through the floor, he walks back up the broken board into the loft', '?mode=hunt&level=kingdom&noe&at=3,-206,356', `NOE(); st(20); const low = pos(); p.yaw = Math.PI / 2; K.w = true; let top = null, air = 0;
  for (let i = 0; i < 60 * 20 && !top; i++) { st(1); if (!p.onGround) air++; if (p.onGround && p.y > -0.5 && p.x > 214) top = pos(); } K.w = false; ({ low, top, air })`,
  v => v.low.y < -200 && !!v.top && v.air < 30);
test('and walked into the hole from the loft, he drops into the room below', '?mode=hunt&level=kingdom&noe&at=182,0,300', `NOE(); st(10); p.yaw = Math.PI; K.w = true; for (let i = 0; i < 120; i++) st(1); K.w = false; st(120); pos()`,
  v => v.y < -200 && v.g);

// ---- the Hunt there, with the Megaroach loose ----
test('a Hunt in the kingdom: nests, the weapons dealt, the Megaroach loose; a minute of it throws nothing', HUNT, `(function () {
  const nests = enemies.filter(e => e.type === 'nest').length, finds = pickups.filter(k => k.kind !== 'health').length, said = msg && msg.sub, title = msg && msg.title;
  st(3600); return { level: LEVELNAME, mode: MODE, nests, finds, big: Prowler.bug && Prowler.bug.type, said, title, armed: Megaroach.armed, held: Megaroach.held(), err: ERRORS }; })()`,
  v => clean(v) && v.level === 'kingdom' && v.mode === 'hunt' && v.nests >= 4 && v.finds >= 6 && v.big === 'megaroach' && v.armed && v.held);
test('while a nest lives the Megaroach cannot be killed: brought down, it runs home and heals', HUNT + '&god', `(function () {
  const e = Prowler.bug, out = [];
  for (let i = 0; i < 6; i++) { dmgEnemy(e, 1e6); out.push(e.hp > 0); st(30); }
  for (let i = 0; i < 60 * 60 && e.mood !== 'lair'; i++) st(1);
  dmgEnemy(e, 1e6); st(30);
  return { alive: out.every(Boolean) && !e.dead && e.hp > 0, wounds: e.wounds, mood: e.mood, err: ERRORS }; })()`,
  v => clean(v) && v.alive && v.wounds <= 2);

const FIN = `var NESTS = () => { for (const e of enemies) if (e.type === 'nest' && !e.dead) dmgEnemy(e, 1e9); };
var fin = () => { st(30); NESTS(); st(200); return Megaroach.boss; };
var MS = e => Megaroach.st(e);
var MPUT = (e, x, z, yaw) => { e.x = x; e.z = z; e.y = 0; e.up = undefined; e.fwd = undefined; e.vy = 0; e.mr.fy = 0; e.mr.st = 1; e.mr.t = 99; e.yaw = yaw * Math.PI / 180; e.noTouch = false; };
var MCH = (e, x, z, yaw) => { MPUT(e, x, z, yaw); e.mr.st = 3; e.mr.t = 1.8; e.mr.run = 0; e.mr.dx = Math.sin(e.yaw); e.mr.dz = -Math.cos(e.yaw); let i = 0; for (; i < 150 && MS(e) === 'charge'; i++) st(1); return MS(e); };
var MSHOT = (e, d) => { const m = mid(e), h0 = e.hp; e.struck = [m[0], m[1], m[2], time]; dmgEnemy(e, d); return +(h0 - e.hp).toFixed(2); };
`;
test('the last nest gone: it bursts out of the trash bags; the Hunt is not won while it lives', HUNT + '&god', FIN + `(function () {
  const old = Prowler.bug; st(30); NESTS(); st(200);
  const e = Megaroach.boss, title = msg && msg.title, at = e && [Math.round(e.x), Math.round(e.z)];
  st(600);
  return { same: e === old, title, at, state, held: Megaroach.held(), st: MS(e), err: ERRORS }; })()`,
  v => clean(v) && v.same && v.title === 'THE MEGAROACH' && Math.hypot(v.at[0] - 262, v.at[1] - 362) < 60 && v.state === 'play' && v.held && v.st !== 'out');
test('on its way to him it gets round the furniture and the hole (from the trash to the desk corner)', HUNT + '&god', FIN + `(function () { const e = fin(); p.x = 120; p.z = 200; p.y = 0; let i = 0;
  for (; i < 60 * 20 && Math.hypot(e.x - p.x, e.z - p.z) > 30; i++) { p.x = 120; p.z = 200; p.y = 0; st(1); } return { secs: i / 60, d: Math.round(Math.hypot(e.x - p.x, e.z - p.z)), y: Math.round(e.y), err: ERRORS }; })()`,
  v => clean(v) && v.d <= 30 && v.secs < 20 && v.y >= 0);
test('charged at the furniture it is thrown on its back; charged at the hole it stops on the edge and does not fall in', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(30); const fl = [[192, 120, 0], [182, 220, 90], [182, 260, 270]].map(q => MCH(e, q[0], q[1], q[2]));
  const hole = MCH(e, 182, 260, 180), y = Math.round(e.y), z = Math.round(e.z); st(60);
  return { fl: fl.join(), hole, y, z, y2: Math.round(e.y), err: ERRORS }; })()`,
  v => clean(v) && v.fl.split(',').filter(s => s === 'flip').length >= 2 && v.hole !== 'flip' && v.y >= 0 && v.y2 >= 0 && v.z < 336);
test('fallen through the hole into the room below (a dive at him by the edge), it scrambles back up and comes out of the trash again', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(30); MPUT(e, 120, 300, 90); e.y = -206; e.mr.fy = -206; e.ground = true; let i = 0;
  for (; i < 60 * 5 && e.y < -20; i++) st(1);
  st(60); return { secs: i / 60, y: Math.round(e.y), d: Math.round(Math.hypot(e.x - 262, e.z - 362)), st: MS(e), err: ERRORS }; })()`,
  v => clean(v) && v.y >= 0 && v.d < 80 && v.secs < 5);
test('under half its life it rages: it flies under the sloping roof, dives at him, and calls roaches out of the piles', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(60); e.hp = e.maxhp * 0.45; const seen = {}; let high = 0;
  for (let i = 0; i < 60 * 25; i++) { st(1); seen[MS(e)] = 1; high = Math.max(high, e.y); }
  return { seen: Object.keys(seen).sort().join(), high: Math.round(high), kids: Megaroach.kids.length, err: ERRORS }; })()`,
  v => clean(v) && /fly/.test(v.seen) && /dive/.test(v.seen) && v.high >= 20 && v.high <= 230 && v.kids >= 3);
test('killed, it wins the Hunt a moment later', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(30); let n = 0;
  while (!e.dead && n++ < 60) { if (MS(e) !== 'flip') MCH(e, 182, 260, 270); MSHOT(e, 12); st(1); }
  const dead = e.dead; st(30); st(200);
  return { dead, n, s2: state, title: msg && msg.title, err: ERRORS }; })()`,
  v => clean(v) && v.dead && v.s2 === 'win');

// ---- Waves, the bugs' map ----
test('Waves in the kingdom: bugs come, a minute of it throws nothing', '?mode=waves&level=kingdom&god', `(function () { let most = 0; for (let i = 0; i < 3600; i++) { st(1); most = Math.max(most, enemies.filter(e => !e.dead).length); } return { most, err: ERRORS }; })()`,
  v => clean(v) && v.most >= 3);
test('the bugs\' map: from every vent and every nest but the shut one in the trash a small bug knows a way to the player; every lair has standing room for a big one', HUNT + '&noe', `(function () {
  const all = L.vents.concat(L.nests), probe = () => all.map(s => { const n = Nav.nearest(s.x, s.y + 1, s.z, 16, 1); return n ? Nav.dist(n.x, n.y, n.z) : -1; });
  for (let i = 0; i < 480; i++) { st(1); if (i % 30 === 0) probe(); }
  const far = probe();
  return { n: all.length, none: all.filter((s, i) => far[i] < 0).map(s => s.zone), noWay: all.filter((s, i) => far[i] === Infinity).map(s => (L.nests.includes(s) ? 'nest ' : 'vent ') + s.zone), lairs: L.lairs.map(l => !!Nav.nearest(l.x, l.y + 2, l.z, 30, 2)), err: ERRORS }; })()`,
  v => clean(v) && v.none.length === 0 && v.noWay.join() === 'nest The trash' && v.lairs.every(Boolean));

// ---- the menu ----
const page = fs.readFileSync(path.join(H.ROOT, 'index.html'), 'utf8');
test('the menu offers the kingdom, and the page loads its level and its light', '?mode=campaign&noe', 'true', () =>
  /name="hlevel" value="kingdom"/.test(page) && page.includes('src="levels/kingdom.js"') && page.includes('src="lightmaps/kingdom.js"'));
done();
