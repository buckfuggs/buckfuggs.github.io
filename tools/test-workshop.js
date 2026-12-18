// Checks for the Workshop (levels/workshop.js): that the room loads and is soundly built, that its nests, vents, hearts, finds and kept
// spaces are where they can be; that a Hunt there has the wolf spider (the Mother) loose and the holes in the walls on its plan to wait
// in; that the piano's keys play; Waves there; the bugs' map; the menu.
// Run:  node tools/test-workshop.js
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./harness'), done = H.done, test = H.test;
const Q = '?mode=campaign&level=workshop&all&noe', HUNT = '?mode=hunt&level=workshop', clean = v => v && v.err && !v.err.length;

// ---- the room itself ----
test('the workshop loads', Q, `({ level: LEVELNAME, errors: ERRORS.length, boxes: L.boxes.length, nests: L.nests.length, vents: L.vents.length, hearts: L.pickups.length, finds: L.finds.length,
  keep: L.keep.length, lairs: L.lairs.length, stalker: L.stalker, huddles: L.huddles.length, keys: L.piano && L.piano.keys.length, houses: HOUSES.includes('workshop'),
  holes: ['mouseholes', 'outlets'].map(k => L.plan.rooms.shop[k].length) })`,
  v => v.level === 'workshop' && !v.errors && v.boxes > 400 && v.nests >= 8 && v.vents >= 10 && v.hearts >= 10 && v.finds >= 20 && v.lairs === 3 && v.stalker === 'mother'
    && v.huddles === 6 && v.keys === 88 && v.houses && v.holes.join() === '4,3');
test('the start is in free space, on the floor', Q, `var s = L.spawn, e = { x: s.x, y: s.y, z: s.z, r: 1.5, h: 6 }, f = !nearQ(s.x - 1.5, s.y, s.z - 1.5, s.x + 1.5, s.y + 6, s.z + 1.5).some(b => overlap(e, b)); st(30); [f, pos()]`,
  v => v[0] && v[1].g && v[1].x === 100 && v[1].y === 0 && v[1].z === 100);
test('no box is inside another', Q, `(function () {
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
var empty = k => !nearQ(k[0], k[1], k[2], k[3], k[4], k[5]).some(b => b.x0 < k[3] - 1e-6 && b.x1 > k[0] + 1e-6 && b.y0 < k[4] - 1e-6 && b.y1 > k[1] + 1e-6 && b.z0 < k[5] - 1e-6 && b.z1 > k[2] + 1e-6);
`;
test('nests, vents, hearts and finds: in free space, on something, in the room, in a named place', Q, PRE + `(function () {
  const bad = [], say = (what, i, why) => { if (why.length) bad.push(what + ' ' + i + ': ' + why.join(', ')); };
  L.nests.forEach((n, i) => say('nest', i, [!free(n.x, n.y, n.z, 4.5, 8) && 'no room', free(n.x, n.y - 1, n.z, 1, 1) && 'nothing under it', !inRoom(n.x, n.y + 4, n.z) && 'outside the rooms',
    n.zone && zoneAt(n.x, n.y + 3, n.z) !== n.zone && 'it is in ' + zoneAt(n.x, n.y + 3, n.z)].filter(Boolean)));
  L.vents.forEach((v, i) => say('vent', i, [!free(v.x, v.y, v.z, 1.5, 3) && 'no room', free(v.x, v.y - 3, v.z, 1.5, 3) && 'nothing under it', !inRoom(v.x, v.y + 1.5, v.z) && 'outside the rooms',
    !zoneAt(v.x, v.y + 3, v.z) && 'in no zone', !L.zones.some(q => q.name === v.zone) && 'its zone has no such name'].filter(Boolean)));
  L.pickups.forEach((k, i) => say('heart', i, [k.kind !== 'health' && 'not a heart', !free(k.x, k.y - 2.9, k.z, 1.5, 5.8) && 'no room', free(k.x, k.y - 4, k.z, 1.5, 1.4) && 'nothing under it', !inRoom(k.x, k.y, k.z) && 'outside the rooms',
    !zoneAt(k.x, k.y, k.z) && 'in no zone'].filter(Boolean)));
  (L.finds || []).forEach((k, i) => say('find', i, [![1, 2, 3].includes(k.tier) && 'no tier', !free(k.x, k.y - 2.9, k.z, 1.5, 5.8) && 'no room', free(k.x, k.y - 4, k.z, 1.5, 1.4) && 'nothing under it',
    !inRoom(k.x, k.y, k.z) && 'outside the rooms', !zoneAt(k.x, k.y, k.z) && 'in no zone', L.pickups.some(h => Math.hypot(h.x - k.x, h.y - k.y, h.z - k.z) < 6) && 'on a heart'].filter(Boolean)));
  (L.food || []).forEach((k, i) => say('food', i, [!L.zones.some(q => q.name === k.zone) && 'its zone has no such name', !inRoom(k.x, k.y + 1, k.z) && 'outside the rooms'].filter(Boolean)));
  return bad; })()`, v => v.length === 0);
test('the spaces kept clear (holes, doorways, the start) are empty', Q, PRE + `L.keep.filter(k => !empty(k)).map(k => k.join())`, v => v.length === 0);

// ---- the Hunt there, with the Mother loose ----
test('a Hunt in the workshop: nests, the weapons dealt, the wolf spider loose; a minute of it throws nothing', HUNT, `(function () {
  const nests = enemies.filter(e => e.type === 'nest').length, finds = pickups.filter(k => k.kind !== 'health').length;
  st(3600); return { level: LEVELNAME, mode: MODE, nests, finds, big: Prowler.bug && Prowler.bug.type, huddles: enemies.filter(e => e.huddle).length, err: ERRORS }; })()`,
  v => clean(v) && v.level === 'workshop' && v.mode === 'hunt' && v.nests >= 4 && v.finds >= 15 && v.big === 'mother');
test('the holes in the walls are on its plan: places for it to wait inside', HUNT + '&god', `(function () { st(30); return { ways: Prowler.ways ? Prowler.ways().length : -1, err: ERRORS }; })()`,
  v => clean(v) && v.ways >= 7);
test('a key of the piano, walked on, plays its note', Q + '&god', `(function () {
  const k = L.piano.keys[20].b, was = Snd.note; let n = 0; Snd.note = function () { n++; };
  p.x = (k.x0 + k.x1) / 2; p.z = (k.z0 + k.z1) / 2; p.y = k.y1 + 0.5; p.vx = p.vy = p.vz = 0;
  st(30); Snd.note = was; return { n, err: ERRORS }; })()`, v => clean(v) && v.n >= 1);

// ---- Waves, the bugs' map ----
test('Waves in the workshop: bugs come, a minute of it throws nothing', '?mode=waves&level=workshop&god', `(function () { let most = 0; for (let i = 0; i < 3600; i++) { st(1); most = Math.max(most, enemies.filter(e => !e.dead).length); } return { most, err: ERRORS }; })()`,
  v => clean(v) && v.most >= 3);
test('the bugs\' map: from every vent and every nest but the three sealed ones (the cutter\'s) a small bug knows a way to the player; every lair has standing room for a big one', HUNT + '&noe', `(function () {
  const all = L.vents.concat(L.nests), probe = () => all.map(s => { const n = Nav.nearest(s.x, s.y + 1, s.z, 16, 1); return n ? Nav.dist(n.x, n.y, n.z) : -1; });
  for (let i = 0; i < 480; i++) { st(1); if (i % 30 === 0) probe(); }
  const far = probe();
  return { n: all.length, none: all.filter((s, i) => far[i] < 0).map(s => (L.nests.includes(s) ? 'nest ' : 'vent ') + s.zone), noWay: all.filter((s, i) => far[i] === Infinity).map(s => (L.nests.includes(s) ? 'nest ' : 'vent ') + s.zone).sort(), lairs: L.lairs.map(l => !!Nav.nearest(l.x, l.y + 2, l.z, 30, 2)), err: ERRORS }; })()`,
  v => clean(v) && v.none.length === 0 && v.noWay.join() === 'nest Inside a sealed box,nest Inside the east wall,nest Inside the tone generator' && v.lairs.every(Boolean));

// ---- the menu ----
const page = fs.readFileSync(path.join(H.ROOT, 'index.html'), 'utf8');
test('the menu offers the workshop, and the page loads its level and its light', '?mode=campaign&noe', 'true', () =>
  /name="hlevel" value="workshop"/.test(page) && page.includes('src="levels/workshop.js"') && page.includes('src="lightmaps/workshop.js"'));
done();
