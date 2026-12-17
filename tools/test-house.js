// Checks for the house (levels/house.js): that it loads and is soundly built, that its nests, vents, hearts, places for weapons (finds) and the spaces
// kept clear are where they can be, the ready-made ways through it (walked with the player's own keys), a few cuts with
// the cutter, and a flood of player-sized space from the start that tells what can be reached without the cutter, and with it.
// Run:  node tools/test-house.js
'use strict';
process.env.TBH_ONLY = 'house';
const H = require('./harness'), done = H.done;
const Q = '?mode=campaign&level=house&all&noe';
// Which of the optional files a test loads (see harness.js). What the house holds is checked with all of it: the shell and,
// once the page lists them, the part files that furnish it. The walks and the cuts are made in the shell alone (where they
// start, a part may have stood something); the cuts load js/carve.js too.
const ALL = undefined, SHELL = { only: 'levels/house.js' }, CARVE = { only: 'levels/house.js,carve' };
let load = ALL;
const test = (name, query, code, ok, o) => H.test(name, query, code, ok, o || load);

// ---- the level itself ----
test('the house loads', Q, `({ level: LEVELNAME, errors: ERRORS.length, boxes: L.boxes.length, shell: L.shell, solid: solids.length, textures: L.textures.length, zones: L.zones.length, nests: L.nests.length, vents: L.vents.length, hearts: L.pickups.length, keep: L.keep.length })`,
  v => v.level === 'house' && !v.errors && v.shell >= 500 && v.shell <= 900 && v.boxes >= v.shell && v.nests >= 10 && v.vents >= 20 && v.hearts >= 12);
test('the start is in free space, on a floor', Q, `var s = L.spawn, e = { x: s.x, y: s.y, z: s.z, r: 1.5, h: 6 }, f = !nearQ(s.x - 1.5, s.y, s.z - 1.5, s.x + 1.5, s.y + 6, s.z + 1.5).some(b => overlap(e, b)); st(30); [f, pos()]`,
  v => v[0] && v[1].g && v[1].x === 576 && v[1].y === 0 && v[1].z === 252);
// two faces flicker when they lie in one plane, face the same way and overlap: then their boxes overlap too
test('no shell box is inside another', Q, `(function () {
  const bs = L.boxes.slice(0, L.shell), E = 1e-6, out = [];
  // with a slope (planes) the boxes may overlap where its solid is not: is a point inside both, 8 a way over where the boxes overlap?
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

// helpers that run inside the page, in front of a test's own code
const PRE = `
var inRoom = (x, y, z) => L.rooms.some(r => x > r[0] && y > r[1] && z > r[2] && x < r[3] && y < r[4] && z < r[5]);
var zoneAt = (x, y, z) => { for (const q of L.zones) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name; return null; };
var free = (x, y, z, r, h) => { const e = { x, y, z, r, h }, q = nearQ(x - r, y, z - r, x + r, y + h, z + r); for (let i = 0; i < q.length; i++) if (overlap(e, q[i])) return false; return true; };
var empty = k => !nearQ(k[0], k[1], k[2], k[3], k[4], k[5]).some(b => b.x0 < k[3] - 1e-6 && b.x1 > k[0] + 1e-6 && b.y0 < k[4] - 1e-6 && b.y1 > k[1] + 1e-6 && b.z0 < k[5] - 1e-6 && b.z1 > k[2] + 1e-6);
`;
// a nest needs room for an egg sac (9 wide, 8 high) standing on something; a vent room for a small bug; a heart floats 3 over a surface
test('nests, vents and hearts: in free space, on something, in a room, in a named place', Q, PRE + `(function () {
  const bad = [], say = (what, i, why) => { if (why.length) bad.push(what + ' ' + i + ': ' + why.join(', ')); };
  L.nests.forEach((n, i) => say('nest', i, [!free(n.x, n.y, n.z, 4.5, 8) && 'no room', free(n.x, n.y - 1, n.z, 1, 1) && 'nothing under it', !inRoom(n.x, n.y + 4, n.z) && 'outside the rooms',
    zoneAt(n.x, n.y + 3, n.z) !== n.zone && 'it is in ' + zoneAt(n.x, n.y + 3, n.z)].filter(Boolean)));
  L.vents.forEach((v, i) => say('vent', i, [!free(v.x, v.y, v.z, 1.5, 3) && 'no room', free(v.x, v.y - 3, v.z, 1.5, 3) && 'nothing under it', !inRoom(v.x, v.y + 1.5, v.z) && 'outside the rooms',
    !zoneAt(v.x, v.y + 3, v.z) && 'in no zone', !L.zones.some(q => q.name === v.zone) && 'its zone has no such name'].filter(Boolean)));
  L.pickups.forEach((k, i) => say('heart', i, [k.kind !== 'health' && 'not a heart', !free(k.x, k.y - 2.9, k.z, 1.5, 5.8) && 'no room', free(k.x, k.y - 4, k.z, 1.5, 1.4) && 'nothing under it', !inRoom(k.x, k.y, k.z) && 'outside the rooms',
    !zoneAt(k.x, k.y, k.z) && 'in no zone'].filter(Boolean)));
  // a place a weapon or a jar may lie (js/modes.js deals them): like a heart, and of a tier 1 to 3
  (L.finds || []).forEach((k, i) => say('find', i, [![1, 2, 3].includes(k.tier) && 'no tier', !free(k.x, k.y - 2.9, k.z, 1.5, 5.8) && 'no room', free(k.x, k.y - 4, k.z, 1.5, 1.4) && 'nothing under it',
    !inRoom(k.x, k.y, k.z) && 'outside the rooms', !zoneAt(k.x, k.y, k.z) && 'in no zone', L.pickups.some(h => Math.hypot(h.x - k.x, h.y - k.y, h.z - k.z) < 6) && 'on a heart'].filter(Boolean)));
  return bad; })()`, v => v.length === 0);
test('the spaces kept clear (doorways, openings, the start) are empty', Q, PRE + `L.keep.filter(k => !empty(k)).map(k => k.join())`, v => v.length === 0);
test('the plan: every room is there, and its mouse holes, outlets, registers and holes into the walls (levels/house-walls.js) are open', Q, PRE + `(function () {
  const bad = [], P = L.plan.rooms; let n = 0;
  for (const key of ['bedroom', 'closet', 'bathroom', 'utility', 'hall', 'living', 'workshop', 'attic', 'crawl']) {
    const r = P[key]; if (!r) { bad.push('no ' + key); continue; }
    if (!L.zones.some(q => q.name === r.name)) bad.push(key + ' has no zone');
    for (const kind of ['mouseholes', 'outlets', 'vents', 'holes']) for (const o of r[kind] || []) { n++; if (!empty(o.box)) bad.push(key + ' ' + kind + ' ' + o.box.join()); }
  }
  return [n, bad]; })()`, v => v[0] >= 20 && v[1].length === 0);

// ---- the ready-made ways, walked ----
load = SHELL;
test('through the gap of the bedroom door', Q + '&at=354,0,250', `NOE(); deg(0); K.w = true; st(60); K.w = false; pos()`, v => v.z < 210 && v.x > 350 && v.x < 358 && v.y === 0);
test('under the utility room door', Q + '&at=840,0,240', `NOE(); deg(0); K.w = true; st(60); K.w = false; pos()`, v => v.z < 210 && v.y === 0);
test('through the gnawed corner of the workshop door', Q + '&at=646,0,280', `NOE(); deg(180); K.w = true; st(60); K.w = false; pos()`, v => v.z > 310 && v.y === 0);
test('by the hall mouse hole into the wall, and along inside it to the west wall', Q + '&at=174,0,240', `NOE(); deg(0); K.w = true; st(40); var a = pos(), b = null; deg(-90); for (let i = 0; i < 300 && !b; i++) { st(1); if (p.x < -9) b = pos(); } K.w = false; [a, b]`,
  v => v[0].z < 218 && v[0].y === 1 && v[1] && v[1].z > 216 && v[1].z < 224 && v[1].y === 1);
test('from the bedroom into the wall and out into the hall', Q + '&at=94,0,200', `NOE(); deg(180); K.w = true; st(30); var a = pos(); deg(90); for (let i = 0; i < 200 && p.x < 174; i++) st(1); deg(180); st(60); K.w = false; [a, pos()]`,
  v => v[0].z > 215 && v[0].z < 225 && v[0].y === 1 && v[1].z > 230 && v[1].x > 170 && v[1].x < 178 && v[1].y === 0);
test('down the bedroom register, along the duct, up into the bay under the furnace', Q + '&at=140,0,170', `NOE(); deg(180); K.w = true; st(120); var a = pos(); deg(90); for (let i = 0; i < 800 && p.x < 740; i++) st(1); var b = pos();
  deg(0); st(30); J.jump = true; st(40); var c = pos(); for (let i = 0; i < 200 && p.z > 170; i++) st(1); K.w = false; [a, b, c, pos()]`,
  v => v[0].y === -25 && v[0].z > 255 && v[1].y === -25 && v[1].x >= 740 && v[2].y === -13 && v[3].y === -13 && v[3].z <= 170 && v[3].x > 722 && v[3].x < 758);
test('walking into the hall register drops you into the duct', Q + '&at=270,0,250', `NOE(); deg(90); K.w = true; st(80); K.w = false; pos()`, v => v.y === -25 && v.g && v.x > 282);
test('out of a register with a running jump', Q + '&at=140,-13,183', `NOE(); deg(180); K.w = true; st(4); J.jump = true; var out = null; for (let i = 0; i < 60 && !out; i++) { st(1); if (p.onGround && p.y >= 0) out = pos(); } K.w = false; out`,
  v => v && v.y === 0 && v.z > 202);
test('out of a register with the jetpack', Q + '&at=140,-13,192', `NOE(); deg(180); st(5); J.jump = true; K.jump = true; st(2); K.jump = false; st(3); K.jump = true; K.w = true; var out = null; for (let i = 0; i < 120 && !out; i++) { st(1); if (p.y > 2) K.jump = false; if (p.onGround && p.y >= 0) out = pos(); } K.w = false; out`,
  v => v && v.y === 0 && v.z > 202);
test('into the outlet in the hall with the jetpack', Q + '&at=610,0,236', `NOE(); deg(0); K.w = true; st(10); J.jump = true; K.jump = true; st(2); K.jump = false; st(3); K.jump = true; var hi = 0; for (let i = 0; i < 60 && p.z > 226; i++) { st(1); hi = Math.max(hi, p.y); } K.jump = false; st(60); K.w = false; pos()`,
  v => v.z < 225 && v.z > 215 && v.y === 30 && v.g);
test('up the chimney from the firebox and out into the attic', Q + '&at=240,4,640', `NOE(); deg(180); K.w = true; K.grab = true; var up = null; for (let i = 0; i < 700 && !up; i++) { st(1); if (p.y >= 257) up = pos(); } K.grab = false; deg(0); st(60); K.w = false; [up, pos()]`,
  v => v[0] && v[0].cl && v[1].z < 622 && v[1].y >= 250 && v[1].y <= 254 && v[1].g);
test('the hook to the attic ladder, and up it onto the boards', Q + '&at=376,0,262', `NOE(); deg(180, 78); J.hook = true; K.hook = true; st(70); var a = pos(); K.w = true; K.grab = true; J.grab = true; var top = null; for (let i = 0; i < 600 && !top; i++) { st(1); if (p.onGround && p.y >= 250) top = pos(); } K.w = false; K.grab = false; [a, top]`,
  v => v[0].y > 60 && v[1] && v[1].y === 254 && v[1].z > 284);
test('where the attic boards are missing, down under the boards', Q + '&at=380,254,300', `NOE(); deg(180); K.w = true; st(80); K.w = false; pos()`, v => v.y === 242 && v.g && v.z > 352);
test('down the closet hatch to the crawl space', Q + '&at=378,0,10', `NOE(); deg(180); K.w = true; st(120); K.w = false; pos()`, v => v.y === -68 && v.g && v.x > 365 && v.x < 391);
test('up the closet ladder again', Q + '&at=376,-68,26', `NOE(); deg(0); K.w = true; K.grab = true; var top = null; for (let i = 0; i < 400 && !top; i++) { st(1); if (p.onGround && p.y >= 0) top = pos(); } K.w = false; K.grab = false; top`, v => v && v.y >= 0 && v.z < 20);
test('into the hole round the sink drain, down to the crawl space', Q + '&at=596,0,184', `NOE(); deg(90); K.w = true; st(40); K.w = false; st(60); pos()`, v => v.y === -68 && v.g && v.x > 606);
test('into the hole round the tub drain from the other side', Q + '&at=615,0,22', `NOE(); deg(180); K.w = true; st(40); K.w = false; st(60); pos()`, v => v.y === -68 && v.g && v.z > 32);
test('the board in the plumbing chase, from the crawl space to the attic', Q + '&at=640,-68,136', `NOE(); deg(-90); K.w = true; K.grab = true; var top = null; for (let i = 0; i < 900 && !top; i++) { st(1); if (p.onGround && p.y >= 242) top = pos(); } K.w = false; K.grab = false; top`,
  v => v && v.y >= 250 && v.x < 633);

// ---- with the cutter (js/carve.js): the house lets itself be cut, and lets nobody out ----
test('cut from the hall through a closed bay of the wall, and walk into the utility room', Q + '&at=700,0,240',
  `NOE(); var h = Carve.holeAt(700, 4.5, 227, 2, 1, 8, 9, 14), n = h ? Carve.cut(h, { quiet: true }) : 0; deg(0); K.w = true; st(50); K.w = false; [h, n, pos()]`,
  v => String(v[0]) === '696,0,213,704,9,227' && v[1] >= 3 && v[2].z < 211 && v[2].y === 0, CARVE);
test('cut the west wall of the living room: skin and insulation go, the outer layer stays', Q + '&at=20,0,420',
  `NOE(); var h = Carve.holeAt(0, 4.5, 420, 0, 1, 8, 9, 14), n = h ? Carve.cut(h, { quiet: true }) : 0; deg(-90); K.w = true; st(40); K.w = false; [h, n, pos(), Carve.holeAt(-12, 4.5, 420, 0, 1, 8, 9, 14)]`,
  v => v[0] && v[0][0] === -12 && v[0][3] === 0 && v[1] >= 2 && v[2].x < -9 && v[3] === null, CARVE);
test('cut the hall floor and drop into the crawl space', Q + '&at=600,0,270', `NOE(); var h = Carve.holeAt(600, 0, 270, 1, 1, 8, 8, 14), n = h ? Carve.cut(h, { quiet: true }) : 0; st(60); [h, n, pos()]`,
  v => v[0] && v[1] >= 2 && v[2].y === -68 && v[2].g, CARVE);
test('cut the hall ceiling: through the drywall, a joist and the attic boards', Q, `var h = Carve.holeAt(600, 240, 270, 1, -1, 8, 8, 14), n = h ? Carve.cut(h, { quiet: true }) : 0; [h, n, !!pointSolid(600, 241, 270), !!pointSolid(600, 253, 270)]`,
  v => String(v[0]) === '596,240,266,604,254,274' && v[1] >= 3 && !v[2] && !v[3], CARVE);
test('tile, brick, the dirt and the roof do not cut', Q, `[Carve.holeAt(500, 0, 100, 1, 1, 8, 8, 14), Carve.holeAt(240, 120, 624, 2, -1, 8, 9, 14), Carve.holeAt(300, -68, 300, 1, 1, 8, 8, 14), Carve.holeAt(300, 268, 10, 1, -1, 8, 8, 14)]`,
  v => v.length === 4 && v.every(h => h === null), CARVE);

// ---- what can be reached ----
load = ALL;
// Places a player fits in, 4 cm apart (2 in height), flooded from the start through moves that are clear all the way.
// Pass 1: the house as it stands. Pass 2: everything the cutter can cut taken away. The lattice is checked against the game's own box queries.
test('flood from the start: what is reached without cutting, and with it', Q, PRE + `(function () {
  const R = 1.5, H = 6, X0 = -24, Y0 = -84, Z0 = -24, NX = 253, NY = 245, NZ = 173, SL = NX * NZ, N = SL * NY, F = new Uint8Array(N), Qu = new Int32Array(N), rooms = L.rooms;
  // bits of a place: 1 no room for a player, 2 nor on the way to the next place along x, 4 along z; 16, 32, 64 the same with only what cannot be cut; 8 and 128 reached in pass 1 and 2
  for (const b of solids) {
    const way = b.cut || b.mover, pm = way ? 1 : 17, xm = way ? 2 : 34, zm = way ? 4 : 68;      // (a mover, js/secrets.js, opens without the cutter)
    const i0 = Math.floor((b.x0 - R - X0) / 4) + 1, i1 = Math.min(NX - 1, Math.ceil((b.x1 + R - X0) / 4) - 1), j0 = Math.max(0, Math.floor((b.y0 - H - Y0) / 2) + 1), j1 = Math.min(NY - 1, Math.ceil((b.y1 - Y0) / 2) - 1);
    const k0 = Math.floor((b.z0 - R - Z0) / 4) + 1, k1 = Math.min(NZ - 1, Math.ceil((b.z1 + R - Z0) / 4) - 1);
    for (let j = j0; j <= j1; j++) for (let k = Math.max(0, k0 - 1); k <= k1; k++) for (let i = Math.max(0, i0 - 1), c = (j * NZ + k) * NX + i; i <= i1; i++, c++)
      F[c] |= i >= i0 ? (k >= k0 ? pm | xm | zm : zm) : k >= k0 ? xm : 0;
  }
  const at = c => { const i = c % NX, k = ((c - i) / NX) % NZ; return [X0 + 4 * i, Y0 + 2 * ((c - i - k * NX) / SL), Z0 + 4 * k]; };
  const cell = (x, y, z) => (((y - Y0) / 2) * NZ + (z - Z0) / 4) * NX + (x - X0) / 4;
  const inside = c => { const a = at(c); return inRoom(a[0], a[1] + 3, a[2]); };
  // the lattice against the game: a sample of places and of moves, asked of nearQ and overlap
  let wrong = 0;
  const hit = (x0, y0, z0, x1, y1, z1, hard) => { const q = nearQ(x0, y0, z0, x1, y1, z1); for (let n = 0; n < q.length; n++) { const b = q[n]; if (!(hard && (b.cut || b.mover)) && b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0 && b.z0 < z1 && b.z1 > z0) return true; } return false; };
  for (let n = 0; n < 30000; n++) {
    const c = Math.random() * N | 0, a = at(c), x = a[0], y = a[1], z = a[2], i = c % NX, k = ((c - i) / NX) % NZ;
    if (hit(x - R, y, z - R, x + R, y + H, z + R) !== !!(F[c] & 1) || hit(x - R, y, z - R, x + R, y + H, z + R, true) !== !!(F[c] & 16)) wrong++;
    if (i + 1 < NX && hit(x - R, y, z - R, x + 4 + R, y + H, z + R) !== !!(F[c] & 2)) wrong++;
    if (k + 1 < NZ && hit(x - R, y, z - R, x + R, y + H, z + 4 + R, true) !== !!(F[c] & 64)) wrong++;
  }
  function flood(start, pm, xm, zm, vm, each) {
    let head = 0, tail = 0, d;
    if (F[start] & (pm | vm)) return 0;
    F[start] |= vm; Qu[tail++] = start;
    while (head < tail) {
      const c = Qu[head++], i = c % NX, k = ((c - i) / NX) % NZ, f = F[c];
      if (each) each(c);
      if (i + 1 < NX && !(f & xm) && !(F[d = c + 1] & vm)) { F[d] |= vm; Qu[tail++] = d; }
      if (i > 0 && !(F[d = c - 1] & (xm | vm))) { F[d] |= vm; Qu[tail++] = d; }
      if (k + 1 < NZ && !(f & zm) && !(F[d = c + NX] & vm)) { F[d] |= vm; Qu[tail++] = d; }
      if (k > 0 && !(F[d = c - NX] & (zm | vm))) { F[d] |= vm; Qu[tail++] = d; }
      if ((d = c + SL) < N && !(F[d] & (pm | vm))) { F[d] |= vm; Qu[tail++] = d; }
      if ((d = c - SL) >= 0 && !(F[d] & (pm | vm))) { F[d] |= vm; Qu[tail++] = d; }
    }
    return tail;
  }
  // is the player-sized place at a point joined by a clear straight move to a lattice place that was reached
  const joined = (P, vm, hard) => {
    for (const x of [Math.floor(P.x / 4) * 4, Math.ceil(P.x / 4) * 4]) for (const z of [Math.floor(P.z / 4) * 4, Math.ceil(P.z / 4) * 4]) for (const y of [Math.ceil(P.y / 2) * 2, Math.ceil(P.y / 2) * 2 + 2])
      if ((F[cell(x, y, z)] & vm) && !hit(Math.min(x, P.x) - R, P.y, Math.min(z, P.z) - R, Math.max(x, P.x) + R, y + H, Math.max(z, P.z) + R, hard)) return true;
    return false;
  };
  const not = (list, vm, hard) => list.map((P, i) => joined(P, vm, hard) ? -1 : i).filter(i => i >= 0);
  const s = L.spawn, start = cell(s.x, s.y, s.z), hearts = L.pickups.map(k => ({ x: k.x, y: k.y - 3, z: k.z })), finds = (L.finds || []).map(k => ({ x: k.x, y: k.y - 3, z: k.z }));
  let leak1 = 0, leak2 = 0;
  const n1 = flood(start, 1, 2, 4, 8, c => { if (!inside(c)) leak1++; });
  const out = { wrong, reached: n1, leak: leak1, nestsCut: not(L.nests, 8), ventsCut: not(L.vents, 8), heartsCut: not(hearts, 8), findsCut: not(finds, 8) };
  out.reached2 = flood(start, 16, 32, 64, 128, c => { if (!inside(c)) leak2++; });
  out.leak2 = leak2; out.nestsNever = not(L.nests, 128, true); out.ventsNever = not(L.vents, 128, true); out.heartsNever = not(hearts, 128, true);
  // what pass 1 left: pockets nobody gets into without cutting, by the name of the place; and room for a player that not even the cutter opens
  const pockets = {}; let never = 0, sealed = 0, count = 0;
  for (let c = 0; c < N; c++) {
    if (!(F[c] & 144) && inside(c)) never++;
    if ((F[c] & 9) || !inside(c)) continue;
    const a = at(c), name = zoneAt(a[0], a[1] + 3, a[2]) || 'no zone', n = flood(c, 1, 2, 4, 8);
    sealed += n; count++; pockets[name] = (pockets[name] || 0) + 1;
  }
  out.sealedPlaces = sealed; out.pockets = count; out.pocketsBy = pockets; out.never = never; out.nests = L.nests.length;
  return out; })()`,
  // the lattice agrees with the game; nothing gets out of the rooms; every vent is in the open, and every place a weapon may lie
  // (the cutter is one of them); at least half of the nests can be found without cutting and at least three cannot; with the
  // cutter everything is reached, and no room for a player is left over
  v => v.wrong === 0 && v.leak === 0 && v.leak2 === 0 && v.ventsCut.length === 0 && v.findsCut.length === 0 && v.nestsCut.length >= 3 && v.nestsCut.length * 2 <= v.nests
    && v.nestsNever.length === 0 && v.ventsNever.length === 0 && v.heartsNever.length === 0 && v.never === 0);

// Standing places, 4 cm apart, flooded from the start on foot: walking, stepping or jumping up at most 12 cm, and walking off
// an edge to land on whatever is under it. No hook, jetpack, climbing or cutting. Every place marked foot (the hook and the
// jetpack are dealt only to those) must be among them; the places not marked are listed, so a new one that could be is seen.
test('on foot from the start, without the hook, the jetpack, climbing or cutting, every find place marked foot is reached', Q, `(function () {
  const R = 1.5, H = 6, UP = 12, G = 4;
  const clear = (x, y, z) => { const q = nearQ(x - R, y + 0.01, z - R, x + R, y + H, z + R); for (const b of q) if (b.x0 < x + R && b.x1 > x - R && b.y0 < y + H && b.y1 > y + 0.01 && b.z0 < z + R && b.z1 > z - R) return false; return true; };
  const col = new Map();
  // the heights a player can stand at over (x, z): the tops of what is under its feet, with room above
  const stands = (x, z) => { const k = x + ',' + z; let s = col.get(k); if (s) return s; s = []; const tops = new Set();
    for (const b of nearQ(x - R, -90, z - R, x + R, 300, z + R)) if (b.x0 < x + R && b.x1 > x - R && b.z0 < z + R && b.z1 > z - R) tops.add(b.y1);
    for (const y of tops) if (clear(x, y, z)) s.push(y);
    col.set(k, s); return s; };
  const s = L.spawn, sx = Math.round(s.x / G) * G, sz = Math.round(s.z / G) * G, seen = new Set(), Q = [[sx, s.y, sz]];
  seen.add(sx + ',' + s.y + ',' + sz);
  const go = (x, y, z) => { const k = x + ',' + y + ',' + z; if (!seen.has(k)) { seen.add(k); Q.push([x, y, z]); } };
  while (Q.length) {
    const [x, y, z] = Q.pop();
    for (const [dx, dz] of [[G, 0], [-G, 0], [0, G], [0, -G]]) {
      const nx = x + dx, nz = z + dz; let fall = -Infinity;
      for (const y2 of stands(nx, nz)) {
        if (y2 >= y && y2 <= y + UP) { if (y2 === y || clear(x, y2, z)) go(nx, y2, nz); }
        else if (y2 < y && y2 > fall) fall = y2;
      }
      if (fall > -Infinity && clear(nx, y, nz)) go(nx, fall, nz);
    }
  }
  const reached = P => { for (let x = Math.floor(P.x / G) * G - G; x <= P.x + G; x += G) for (let z = Math.floor(P.z / G) * G - G; z <= P.z + G; z += G) for (const y of stands(x, z)) if (Math.abs(y - (P.y - 3)) <= 2 && seen.has(x + ',' + y + ',' + z)) return true; return false; };
  return { places: seen.size, missed: L.finds.filter(f => f.foot && !reached(f)).map(f => [f.x, f.y, f.z].join()), notMarked: L.finds.filter(f => !f.foot).map(f => [f.x, f.y, f.z].join() + (reached(f) ? ' (reached)' : '')),
    tiers: [1, 2, 3].map(t => L.finds.filter(f => f.foot && f.tier === t).length) }; })()`,
  v => v.places > 50000 && v.missed.length === 0 && v.notMarked.every(s => !s.includes('reached')) && v.tiers[0] >= 2 && v.tiers[1] >= 2);

done();
