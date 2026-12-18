// Checks for the farmhouse (levels/farmhouse.js), the sandbox's second house: that it loads and is soundly built, that its nests, vents, hearts,
// places for weapons (finds) and the spaces kept clear are where they can be, its ready-made ways (walked with the player's own keys), a few
// cuts with the cutter, its secrets and live wires, and the two floods of tools/test-house.js (what is reached without the cutter and with it;
// what is reached on foot).
// Run:  node tools/test-farmhouse.js
'use strict';
process.env.TBH_ONLY = 'farmhouse';
const H = require('./harness'), done = H.done;
const Q = '?mode=campaign&level=farmhouse&all&noe';
// Which of the optional files a test loads (see harness.js): everything of the farmhouse; the shell alone (the walks: where they start, a part
// may have stood something); the shell and the cutter.
const ALL = undefined, SHELL = { only: 'levels/farmhouse.js' }, CARVE = { only: 'levels/farmhouse.js,carve' };
let load = ALL;
const test = (name, query, code, ok, o) => H.test(name, query, code, ok, o || load);

// ---- the level itself ----
test('the farmhouse loads', Q, `({ level: LEVELNAME, errors: ERRORS.length, boxes: L.boxes.length, shell: L.shell, solid: solids.length, textures: L.textures.length, zones: L.zones.length, nests: L.nests.length, vents: L.vents.length, hearts: L.pickups.length, finds: L.finds.length, keep: L.keep.length })`,
  v => v.level === 'farmhouse' && !v.errors && v.shell >= 400 && v.boxes >= v.shell && v.nests >= 10 && v.vents >= 20 && v.hearts >= 12 && v.finds >= 9);
test('the start is in free space, on a floor', Q, `var s = L.spawn, e = { x: s.x, y: s.y, z: s.z, r: 1.5, h: 6 }, f = !nearQ(s.x - 1.5, s.y, s.z - 1.5, s.x + 1.5, s.y + 6, s.z + 1.5).some(b => overlap(e, b)); st(30); [f, pos()]`,
  v => v[0] && v[1].g && v[1].x === 540 && v[1].y === 0 && v[1].z === 372);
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
test('the plan: every room is there, and its mouse holes, outlets and registers are open', Q, PRE + `(function () {
  const bad = [], P = L.plan.rooms; let n = 0;
  for (const key of ['kitchen', 'parlour', 'hall', 'kids', 'bedroom', 'landing', 'linen', 'cellar', 'shelf', 'between']) {
    const r = P[key]; if (!r) { bad.push('no ' + key); continue; }
    if (!L.zones.some(q => q.name === r.name)) bad.push(key + ' has no zone');
    for (const kind of ['mouseholes', 'outlets', 'vents', 'holes']) for (const o of r[kind] || []) { n++; if (!empty(o.box)) bad.push(key + ' ' + kind + ' ' + o.box.join()); }
  }
  return [n, bad]; })()`, v => v[0] >= 10 && v[1].length === 0);

// ---- the ready-made ways, walked ----
load = SHELL;
const CLIMB = (y, n) => `var top = null; K.w = true; K.grab = true; for (let i = 0; i < ${n || 900} && !top; i++) { st(1); if (p.onGround && p.y >= ${y}) top = pos(); } K.w = false; K.grab = false; top`;
test('through the gap of the kitchen door', Q + '&at=111,0,290', `NOE(); deg(0); K.w = true; st(70); K.w = false; pos()`, v => v.z < 244 && v.x > 106 && v.x < 116 && v.y === 0);
test('under the door between kitchen and parlour', Q + '&at=290,0,138', `NOE(); deg(90); K.w = true; st(60); K.w = false; pos()`, v => v.x > 322 && v.y === 0);
test('up the stairs by the sloping top of the wall on their open side', Q + '&at=512,0,326', `NOE(); deg(-90); K.w = true; var air = 0, top = null; for (let i = 0; i < 700 && !top; i++) { st(1); if (!p.onGround) air++; if (p.onGround && p.y === 264 && p.x < 184) top = pos(); } K.w = false; [top, air]`,
  v => v[0] && v[0].y === 264 && v[1] < 20);
test('up the stairs riser by riser, climbing', Q + '&at=480,0,290', `NOE(); deg(-90); ${CLIMB(264, 2400)}`, v => v && v.y === 264 && v.x < 186);
test('through the cellar door and down the cellar stairs', Q + '&at=160,0,293', `NOE(); deg(90); K.w = true; var low = null; for (let i = 0; i < 500 && !low; i++) { st(1); if (p.onGround && p.y === -160) low = pos(); } K.w = false; low`, v => v && v.x > 356 && v.z > 264 && v.z < 312);
test('back up them by the plank', Q + '&at=392,-160,317', `NOE(); deg(-90); K.w = true; var top = null; for (let i = 0; i < 500 && !top; i++) { st(1); if (p.onGround && p.x < 198) top = pos(); } K.w = false; top`, v => v && v.y === 0 && v.z > 312 && v.z < 322);
test('by the hall mouse hole into the wall, up a stud into the joists, along the bay and out by the floorboard that is up on the landing', Q + '&at=140,0,280',
  `NOE(); deg(0); K.w = true; K.grab = true; st(50); var a = pos(); deg(90); for (let i = 0; i < 1200 && p.y < 246; i++) st(1); var b = pos(); K.w = false; K.d = true; for (let i = 0; i < 200 && p.z < 263; i++) st(1); K.d = false; K.s = true; for (let i = 0; i < 60 && p.x > 141; i++) st(1); K.s = false; K.grab = false; st(20); var c = pos();
  deg(180); K.w = true; var out = null; for (let i = 0; i < 400 && !out; i++) { if (p.onGround && p.y < 262) J.jump = true; st(1); if (p.onGround && p.y === 264) out = pos(); } K.w = false; [a, b, c, out]`,
  v => v[0].z < 258 && v[0].y === 1 && v[1].y >= 246 && v[1].cl && v[2].y === 242 && v[2].g && v[2].z > 260 && v[3] && v[3].z > 300);
test('by the kitchen mouse hole into the west wall, and down into the cellar', Q + '&at=20,0,92', `NOE(); deg(-90); K.w = true; for (let i = 0; i < 80 && p.x > -4; i++) st(1); K.w = false; st(120); pos()`, v => v.x < -2 && v.y === -160 && v.g);
test('by the hall mouse hole into the east wall, and down onto the dirt under the parlour', Q + '&at=620,0,300', `NOE(); deg(90); K.w = true; for (let i = 0; i < 80 && p.x < 644; i++) st(1); K.w = false; st(90); pos()`, v => v.x > 642 && v.y === -50 && v.g);
test('walking into the parlour register drops you onto the furnace', Q + '&at=390,0,162', `NOE(); deg(90); K.w = true; st(30); K.w = false; st(90); pos()`, v => v.y === -60 && v.g);
test('the floorboard up in the kids\' room: down its two blocks into the joists, and out again by them', Q + '&at=220,264,205', `NOE(); deg(0); K.w = true; for (let i = 0; i < 60 && p.z > 185; i++) st(1); K.w = false; st(60); var low = pos(); K.w = true; var a = null; for (let i = 0; i < 200 && !a; i++) { st(1); if (p.onGround && p.y === 242) a = pos(); } st(20); deg(180); var out = null; for (let i = 0; i < 400 && !out; i++) { if (p.onGround && p.y < 262) J.jump = true; st(1); if (p.onGround && p.y === 264) out = pos(); } K.w = false; [low, a, out]`,
  v => v[0].y === 252 && v[1] && v[1].z < 162 && v[2] && v[2].z > 194);
test('the hook from the stairs into the joist bay that is open to the stairwell', Q + '&at=300,154,280', `NOE(); deg(180, 62); J.hook = true; K.hook = true; st(80); var a = pos(); K.hook = false; st(40); [a, pos()]`,
  v => v[0].y > 250 && v[0].z > 331 && v[1].y === 242 && v[1].g && v[1].z > 329 && v[1].x > 282 && v[1].x < 318);

// ---- the furniture ----
load = ALL;
test('the mousetrap in the kitchen throws you onto the table', Q + '&at=29,0,214', `NOE(); deg(0); K.w = true; st(14); K.w = false; var up = !p.onGround && p.vy > 100; st(200); [up, pos()]`, v => v[0] && v[1].y >= 76 && v[1].y < 95 && v[1].x > 110 && v[1].x < 230 && v[1].z > 112 && v[1].z < 188);
test('a table leg, climbed with the gloves, and on over the edge onto the table', Q + '&at=100,0,115', `NOE(); deg(90); ${CLIMB(76, 400)}`, v => v && v.y === 76 && v.x > 110);
test('under the settee, under a bed', Q, `var out = []; for (const [x, y, z] of [[500, 0, 80], [80, 264, 140]]) { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; NOE(); deg(0); K.w = true; st(60); K.w = false; out.push(pos()); } out`, v => v[0].z < 50 && v[0].y < 3 && v[1].z < 112 && v[1].y === 264);
test('the block stair up into the doll\'s house', Q + '&at=150,264,191', `NOE(); deg(-90); K.w = true; var top = null; for (let i = 0; i < 400 && !top; i++) { if (p.onGround && p.x > 101) J.jump = true; st(1); if (p.onGround && p.y === 306 && p.x < 98) top = pos(); } K.w = false; top`, v => v && v.z > 181 && v.z < 208);
test('into the wardrobe by its open door, into the wireless by its back, into the clock by climbing its plinth', Q, `var out = []; for (const [x, y, z, yaw, inside] of [[390, 264, 94, -90, () => p.x < 360 && p.onGround], [634, 0, 45, -90, () => p.x < 626 && p.onGround], [455, 0, 205, 180, () => p.z > 223 && p.onGround]]) {
    p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; NOE(); deg(yaw); K.w = true; K.grab = yaw > 0; var got = null; for (let i = 0; i < 300 && !got; i++) { if (p.onGround && yaw < 0) J.jump = true; st(1); if (inside()) got = pos(); } K.w = false; K.grab = false; st(10); out.push(got); } out`,
  v => v[0] && v[0].y === 270 && v[1] && v[1].y === 10 && v[2] && v[2].y === 40);

// ---- played: the sandbox modes, the bugs' map, the big one loose, the blueprint (every part loaded) ----
const FULL = { only: 'house,modes,audio,ammo,traps,rig,models-,nav,ai,kills,prowler,secrets,blueprint,carve,signs,rifle,rocket' };
const HUNT = '?mode=hunt&level=farmhouse', clean = v => v.err && !v.err.length;
test('a Hunt in the farmhouse: nests, the weapons dealt to their places, bugs at the old food; a minute of it throws nothing', HUNT, `(function () {
  const nests = enemies.filter(e => e.type === 'nest').length, finds = pickups.filter(k => k.kind !== 'health').length, bugs0 = enemies.filter(e => e.type !== 'nest').length;
  st(3600); return { level: LEVELNAME, mode: MODE, nests, finds, bugs0, bugs: enemies.filter(e => e.type !== 'nest' && !e.dead).length, gloves: p.gloves, weapons: p.weapons.join(), err: ERRORS }; })()`,
  v => clean(v) && v.level === 'farmhouse' && v.mode === 'hunt' && v.nests >= 3 && v.finds >= 9 && v.gloves, FULL);
test('Waves in the farmhouse: bugs come, a minute of it throws nothing', '?mode=waves&level=farmhouse&god', `(function () { let most = 0; for (let i = 0; i < 3600; i++) { st(1); most = Math.max(most, enemies.filter(e => !e.dead).length); } return { most, err: ERRORS }; })()`,
  v => clean(v) && v.most >= 3, FULL);
test('the bugs\' map: from every nest and vent that needs no cutter a small bug knows a way to the player; every lair has standing room for a big one', HUNT + '&noe', `(function () {
  const all = L.vents.concat(L.nests), probe = () => all.map(s => { const n = Nav.nearest(s.x, s.y + 1, s.z, 16, 1); return n ? Nav.dist(n.x, n.y, n.z) : -1; });
  for (let i = 0; i < 480; i++) { st(1); if (i % 30 === 0) probe(); }      // (the map of ways spreads from the player over some seconds, while it is asked for)
  const far = probe();
  return { n: all.length, none: far.filter(d => d < 0).length, noWay: far.filter(d => d === Infinity).length, most: Math.max(...far.filter(isFinite)), lairs: L.lairs.map(l => !!Nav.nearest(l.x, l.y + 2, l.z, 30, 2)), err: ERRORS }; })()`,
  v => clean(v) && v.none === 0 && v.noWay <= 6 && v.most > 800 && v.lairs.every(Boolean), FULL);
for (const kind of ['longone', 'mother', 'jumper', 'megaroach'])
  test('something loose in the farmhouse (' + kind + '): it has a lair there, comes for the player and bites him', HUNT + '&noe&stalker=' + kind + ',now', `(function () {
    const e = Prowler.bug, hp = p.hp; let t = 0; for (; t < 90 * 60 && p.hp === hp; t++) st(1);
    return { type: e && e.type, lair: Prowler.lair && Prowler.lair.zone, bit: p.hp < hp, secs: t / 60, err: ERRORS }; })()`,
    v => clean(v) && v.type && /Cellar|Bedroom/.test(v.lair) && v.bit, FULL);
test('the blueprint draws the farmhouse\'s three floors', HUNT + '&noe', `(function () {
  const hx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ width: 10 }), set: (t, k, v) => { t[k] = v; return true; } });
  J.map = true; st(1); const open = Blueprint.open, fl = [];
  for (const y of [-100, 0, 300]) { p.y = y; fl.push(Blueprint.floor()); fire('hud', hx, 960, 540); }
  p.y = 0; J.map = true; st(1);
  return { open, shut: !Blueprint.open, floors: fl.join(''), cuts: [0, 1, 2].map(i => Blueprint.sheet(i).cut.length), err: ERRORS }; })()`,
  v => clean(v) && v.open && v.shut && v.floors === '012' && v.cuts[0] > 8 && v.cuts[1] > 100 && v.cuts[2] > 100, FULL);

// ---- the secrets and the live wires (levels/farmhouse-secrets.js and -wiring.js; js/secrets.js, js/traps.js) ----
const SEC = HUNT + '&noe&god', SPRE = `
var put = (x, y, z, yaw, pitch) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.cling = null; p.hook = null; p.mantle = 0; p.yaw = (yaw || 0) * Math.PI / 180; p.pitch = (pitch || 0) * Math.PI / 180; st(3); };
var use = () => { J.use = true; st(1); };
var walk = (n, jump) => { K.w = true; for (let i = 0; i < n; i++) { if (jump && i === 2) J.jump = true; update(1 / 60); } K.w = false; st(2); };
var mv = n => Secrets.mover(n);
var box0 = (n, q) => { const b = L.movers.find(m => m.name === n).parts[q || 0].boxes[0]; return [+b.x0.toFixed(2), +b.y0.toFixed(2), +b.z0.toFixed(2)]; };
var found = n => Secrets.found.includes(n);
var wait = m => { let f = 0; while (mv(m.name).state !== 2 && f++ < 400) st(1); st(5); };
var open = m => { const c = m.check; put(c.use[0], c.use[1], c.use[2], c.use[3], c.use[4]); use(); wait(m); };
var enter = m => { const c = m.check; put(c.enter[0], c.enter[1], c.enter[2], c.enter[3]); walk(c.frames, c.jump); st(20); };
var lootNear = m => Secrets.list.find(q => q.name === m.secret).loot.map(() => 1e9);
var lootGo = (m, d, yaw, n, stop) => { const s = Secrets.list.find(q => q.name === m.secret); p.yaw = yaw * Math.PI / 180; K.w = true;      // walk that way, noting how near each loot place is come to (4.5 takes a pickup)
  for (let i = 0; i < n && !(stop && stop()); i++) { update(1 / 60); s.loot.forEach((q, j) => { d[j] = Math.min(d[j], Math.hypot(p.x - q.x, p.z - q.z) + (Math.abs(q.y - (p.y + 3)) > 6 ? 99 : 0)); }); } K.w = false; st(2); return d; };
var boxClash = m => { let n = 0; for (const q of m.parts) for (const b of q.boxes) if (b.mat !== 'D') for (const o of solids) if (o.mover !== m.name && o.x0 < b.x1 - 0.02 && o.x1 > b.x0 + 0.02 && o.y0 < b.y1 - 0.02 && o.y1 > b.y0 + 0.02 && o.z0 < b.z1 - 0.02 && o.z1 > b.z0 + 0.02) n++; return n; };
var inABox = () => solids.some(o => o.x0 < p.x + 1.48 && o.x1 > p.x - 1.48 && o.y0 < p.y + 5.98 && o.y1 > p.y + 0.02 && o.z0 < p.z + 1.48 && o.z1 > p.z - 1.48);
`, run = body => SPRE + '(() => {' + body + '})()';

test('the farmhouse has three secrets, one on each floor: each a space with its loot lying in it, in the clear, and a way in that moves and that the cutter cannot cut', SEC, run(`
  const loot = Secrets.list.map(s => s.stock.length + ':' + s.stock.every(k => pickups.includes(k) && k.x > s.box[0] && k.x < s.box[3] && k.z > s.box[2] && k.z < s.box[5] && k.y > s.box[1] && k.y < s.box[4] && !pointSolid(k.x, k.y, k.z)));
  const movers = L.movers.map(m => m.parts.every(q => q.boxes.every(b => b.mover === m.name && !b.cut && L.boxes.includes(b))) && Secrets.list.some(s => s.name === m.secret));
  return { n: Secrets.total, names: Secrets.list.map(s => s.name).join(), loot: loot.join(' '), movers, zones: Secrets.list.map(s => { const b = s.box; return zoneAt((b[0] + b[3]) / 2, b[1] + 3, (b[2] + b[5]) / 2); }).join(), trails: L.trails.length, err: ERRORS };`).replace('(() => {', 'var zoneAt = (x, y, z) => { for (const q of L.zones) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name; return null; }; (() => {'),
  v => clean(v) && v.n === 3 && v.names === 'Behind a loose stone,Behind the clock,At the back of the wardrobe' && v.loot === '3:true 3:true 3:true' && v.movers.length === 3 && v.movers.every(Boolean) && v.zones === v.names && v.trails === 1, FULL);

test('every mover: while it is shut the same walk does not get into its secret; it opens from where its check says, and the player gets from there into the secret; shut or open, no box of it stands in another', SEC, run(`
  const out = [];
  for (const m of L.movers) {
    reset(); st(3); p.gloves = true; enter(m); const shut = found(m.secret), c0 = boxClash(m);
    open(m); const c1 = boxClash(m); enter(m); out.push(m.name + ':' + shut + ':' + c0 + ':' + c1 + ':' + mv(m.name).state + ':' + found(m.secret));
  }
  return { out: out.join(', '), err: ERRORS };`),
  v => clean(v) && v.out.split(', ').length === 3 && v.out.split(', ').every(s => /:false:0:0:2:true$/.test(s)), FULL);

test('the loose stone: a knock on the cellar wall beside it sounds hollow, further along dull; pushed, it grinds 18 back into the hollow, and from the opening the player walks round it to every place its loot lies', SEC, run(`
  const CE = L.CELLAR, m = L.movers[0];
  put(471, CE, 248, 90); const a = Secrets.use(), said = msg && msg.sub; put(471, CE, 330, 90); const b = Secrets.use();
  const x0 = box0(m.name)[0]; put(471, CE, 234, 90); use(); const moving = mv(m.name).state; wait(m); const dx = +(box0(m.name)[0] - x0).toFixed(2);
  enter(m); const f = found(m.secret), zone = GAME.zone(), title = msg && msg.title;
  const d = lootNear(m); lootGo(m, d, 0, 20); lootGo(m, d, 90, 40, () => p.x >= 513.5); lootGo(m, d, 180, 28);      // from the opening: along the wall, past the stone's end, and down its far side
  return { a, said, b, moving, dx, f, zone, title, round: +p.x.toFixed(1), loot: d.map(v => +v.toFixed(1)), err: ERRORS };`),
  v => clean(v) && v.a === 'hollow' && v.said === 'Hollow. Something in there rattles.' && v.b === 'dull' && v.moving === 1 && v.dx === 18 && v.f && v.zone === 'Behind a loose stone' && v.title === 'SECRET FOUND' && v.round > 511 && v.loot.every(k => k <= 4.5), FULL);

test('the clock: its low weight pulled, the weight runs down 9 and the panel behind the trunk goes up clear of the square in its back; through it is the shelf in the hall wall. The panel itself answers too', SEC, run(`
  const m = L.movers[1], w0 = box0(m.name, 0), q0 = box0(m.name, 1); open(m); const w1 = box0(m.name, 0), q1 = box0(m.name, 1);
  enter(m); const f = found(m.secret), zone = GAME.zone(), at = pos(), d = lootNear(m); lootGo(m, d, 90, 15); lootGo(m, d, -90, 22);
  reset(); st(3); put(455, 40, 236, 180, 10); use(); wait(m);
  return { down: +(w0[1] - w1[1]).toFixed(2), up: +(q1[1] - q0[1]).toFixed(2), f, zone, at, loot: d.map(v => +v.toFixed(1)), byPanel: mv(m.name).state, err: ERRORS };`),
  v => clean(v) && v.down === 9 && v.up === 14.6 && v.f && v.zone === 'Behind the clock' && v.at.y === 40 && v.at.z > 250 && v.loot.every(k => k <= 4.5) && v.byPanel === 2, FULL);

test('the wardrobe: a jump onto the shoe box, and from it the board in the back slides out and along and leaves him in no box, even used from right against it; through it is the shelf in the wall, and along it every place its loot lies', SEC, run(`
  const U = L.UP, m = L.movers[2]; p.gloves = true;
  put(353, U + 6, 31, -90); K.w = true; for (let i = 0; i < 240 && !(p.onGround && p.y > U + 15.9 && p.x < 331); i++) { if (i === 2) J.jump = true; st(1); } K.w = false; st(4);      // (let go of W at the back, or the gloves climb it)
  const on = pos(); use(); wait(m); const b = box0(m.name), stuck = inABox();
  walk(60); st(20); const f = found(m.secret), zone = GAME.zone(), at = pos(), d = lootNear(m); lootGo(m, d, 0, 25);
  reset(); st(3); put(326.9, U + 16, 31, -90); use(); wait(m); const shoved = +(p.x - 326.9).toFixed(1), stuck2 = inABox(); walk(60); st(20);      // used from right against it: it moves him out of its way
  return { on, b, stuck, f, zone, at, loot: d.map(v => +v.toFixed(1)), shoved, stuck2, again: found(m.secret), err: ERRORS };`),
  v => clean(v) && v.on.y === 280 && v.on.x < 331 && v.on.g && String(v.b) === '325.4,280.1,37.7' && !v.stuck && v.f && v.zone === 'At the back of the wardrobe' && v.at.x < 312 && v.at.y === 280
    && v.loot.every(k => k <= 4.5) && v.shoved > 2 && !v.stuck2 && v.again, FULL);

test('knocks at the other two: the use key on the hall wall from the stairs\' second tread, over the shelf behind the clock, and on the bedroom wall beside the wardrobe, sounds hollow; so do the back of the clock\'s trunk and the kids\' room side of the wardrobe\'s wall; further along each wall it is dull', SEC, run(`
  const U = L.UP;
  put(440, 44, 264, 0); const a = Secrets.use(), ay = p.y; put(324, U, 12, -90); const c = Secrets.use(), cx = +p.x.toFixed(1);
  return { a, ay, c, cx, more: [Secrets.knock(455, 60, 241), Secrets.knock(306, U + 20, 20), Secrets.knock(330, 137, 260), Secrets.knock(320, U + 5, 180)].join(), shut: L.movers.map(m => mv(m.name).state).join(''), err: ERRORS };`),
  v => clean(v) && v.a === 'hollow' && v.ay === 44 && v.c === 'hollow' && v.more === 'hollow,hollow,dull,dull' && v.shut === '000', FULL);

test('an open secret sounds no more (Greg 12-18): with the stone, the clock and the wardrobe opened and each gone into, the knocks that sounded hollow at them are dull', SEC, run(`
  const CE = L.CELLAR, U = L.UP, hit = (x, y, z, yaw) => { put(x, y, z, yaw); const d = [Math.sin(p.yaw), 0, -Math.cos(p.yaw)], f = raycast(p.x, p.y + EYE, p.z, d[0], d[1], d[2], 12); return f && [p.x + d[0] * f.t, p.y + EYE, p.z + d[2] * f.t]; };
  const stone = hit(471, CE, 248, 90), pts = [stone, [455, 60, 241], [306, U + 20, 20]], before = pts.map(q => Secrets.knock(...q)).join();
  for (const m of L.movers) { open(m); enter(m); }
  return { before, after: pts.map(q => Secrets.knock(...q)).join(), found: Secrets.found.length, err: ERRORS };`),
  v => clean(v) && v.before === 'hollow,hollow,hollow' && v.after === 'dull,dull,dull' && v.found === 3, FULL);

test('starting over puts the stone, the weight and its panel, and the board back, takes the found ones off the list and stocks the three afresh', SEC, run(`
  const where = () => L.movers.map(m => m.parts.map((q, i) => box0(m.name, i)).join()).join(';'), b0 = where();
  for (const m of L.movers) { open(m); enter(m); } const f = Secrets.found.length, open3 = where() !== b0;
  for (const k of Secrets.list[0].stock) k.taken = true; reset(); st(3);
  return { f, open3, back: where() === b0, states: L.movers.map(m => mv(m.name).state).join(''), inWorld: L.movers.every(m => m.parts.every(q => q.boxes.every(b => L.boxes.includes(b) && (b.mat === 'D') !== solids.includes(b)))),
    found: Secrets.found.length, stocked: Secrets.list.every(s => s.stock.length === 3 && s.stock.every(k => !k.taken && pickups.includes(k))), dupes: L.boxes.length - new Set(L.boxes).size, err: ERRORS };`),
  v => clean(v) && v.f === 3 && v.open3 && v.back && v.states === '000' && v.inWorld && v.found === 0 && v.stocked && v.dupes === 0, FULL);

test('the ant trail in the cellar: twenty ants walk from the broken jar to the foot of the loose stone and back, keeping to the path; the wire on the post, sparking, does not reach them', HUNT + '&god', run(`
  const ants = Secrets.ants, A = ants.map(e => [e.x, e.z]), w = L.wires[2];
  if (!Traps.sparks.some(s => s.x === w.x && s.z === w.z)) Traps.sparks.push({ x: w.x, y: w.y, z: w.z, t: 0.2 });
  st(1500);
  const moved = ants.filter((e, i) => Math.hypot(e.x - A[i][0], e.z - A[i][1]) > 3).length;
  const P = L.trails[0].path, off = e => { let d = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], ux = b[0] - a[0], uz = b[2] - a[2], t = Math.max(0, Math.min(1, ((e.x - a[0]) * ux + (e.z - a[2]) * uz) / (ux * ux + uz * uz))); d = Math.min(d, Math.hypot(a[0] + ux * t - e.x, a[2] + uz * t - e.z)); } return d; };
  const clear = P.every((a, i) => { if (!i) return true; const b = P[i - 1]; for (let t = 0; t <= 1; t += 0.02) if (pointSolid(b[0] + (a[0] - b[0]) * t, a[1] + 0.5, b[2] + (a[2] - b[2]) * t)) return false; return true; });
  return { n: ants.length, moved, off: +Math.max(...ants.map(off)).toFixed(2), alive: ants.filter(e => !e.dead && enemies.includes(e)).length, scenery: ants.every(e => e.maggot && e.type === 'ant'), clear, err: ERRORS };`),
  v => clean(v) && v.n === 20 && v.moved >= 18 && v.off < 0.2 && v.alive === 20 && v.scenery && v.clear, FULL);

test('the Hunt in the farmhouse says how many of its three secrets were found', SEC, run(`
  const a = GAME.text('pause')[0], m = L.movers[0]; open(m); enter(m);
  return { a, b: GAME.text('pause')[0], win: GAME.text('win')[0], err: ERRORS };`),
  v => clean(v) && /Secrets found: 0 of 3\.( |$)/.test(v.a) && /Secrets found: 1 of 3\.( |$)/.test(v.b) && /Secrets found: 1 of 3\.( |$)/.test(v.win), FULL);

test('the wiring: three frayed ends (behind the kitchen outlet, behind the kids\' room\'s, on the cellar post), each in the clear, two of them live each game and not always the same two; a roach at one dies, a spark at the player costs him a heart', HUNT + '&noe', run(`
  const w = L.wires, n = Traps.sparks.length, s = Traps.sparks[0], noises = []; on('noise', (x, y, z, l) => noises.push(l));
  const at = w.map(q => [Math.round(q.x), Math.round(q.y), Math.round(q.z)].join()).join(' '), free = w.every(q => !pointSolid(q.x, q.y, q.z));
  const r = spawn('roach', s.x, s.y - 2.5, s.z - 1, { brain: 'pose' }); s.t = 0.1; st(30); const dead = r.dead;
  const pairs = new Set(); for (let g = 0; g < 12; g++) { reset(); st(3); pairs.add(Traps.sparks.map(k => w.findIndex(q => q.x === k.x && q.z === k.z)).sort().join('')); }
  put(500, 0, 300, 0); p.inv = 0; const hp = p.hp; Traps.sparks.push({ x: p.x + 2, y: p.y + 3, z: p.z, t: 0.05 }); st(18);
  return { wires: w.length, cables: L.cables.length, at, free, n, dead, pairs: [...pairs].join(' '), lost: hp - p.hp, noise: noises.length > 0, err: ERRORS };`),
  v => clean(v) && v.wires === 3 && v.cables === 3 && v.at === '310,36,220 310,300,64 267,-154,200' && v.free && v.n === 2 && v.dead && v.pairs.split(' ').length > 1 && v.pairs.split(' ').every(s => s.length === 2) && v.lost >= 1 && v.noise, FULL);

test('the cutter through the kitchen wall where the cable runs leaves its two cut ends sparking', SEC, run(`
  const c = L.cables[0], z = (c.z0 + c.z1) / 2, n = Traps.sparks.length;
  const h = Carve.holeAt(306, 100, z, 0, -1, 8, 9, 14), cut = h ? Carve.cut(h, { quiet: true }) : 0; st(6);
  const add = Traps.sparks.slice(n).map(s => [Math.round(s.x), Math.round(s.y), Math.round(s.z)].join());
  return { h, cut, add, err: ERRORS };`),
  v => clean(v) && v.cut >= 2 && v.add.length === 2 && v.add.every(s => s.startsWith('313,') && s.endsWith(',220')) && +v.add[0].split(',')[1] < 100 && +v.add[1].split(',')[1] > 100, FULL);

// ---- with the cutter (js/carve.js): the farmhouse lets itself be cut, and lets nobody out ----
test('cut from the hall through a closed bay of the wall, and walk into the parlour', Q + '&at=620,0,280',
  `NOE(); var h = Carve.holeAt(620, 4.5, 260, 2, 1, 8, 9, 14), n = h ? Carve.cut(h, { quiet: true }) : 0; deg(0); K.w = true; st(60); K.w = false; [h, n, pos()]`,
  v => String(v[0]) === '616,0,246,624,9,260' && v[1] >= 3 && v[2].z < 244 && v[2].y === 0, CARVE);
test('cut the hall floor and drop into the cellar', Q + '&at=100,0,370', `NOE(); var h = Carve.holeAt(100, 0, 370, 1, 1, 8, 8, 14), n = h ? Carve.cut(h, { quiet: true }) : 0; st(90); [h, n, pos()]`,
  v => v[0] && v[1] >= 2 && v[2].y === -160 && v[2].g, CARVE);
test('cut the kitchen ceiling into a joist bay; cut the floor of the kids\' room', Q, `var h = Carve.holeAt(60, 240, 100, 1, -1, 8, 8, 14), n = h ? Carve.cut(h, { quiet: true }) : 0, h2 = Carve.holeAt(60, 264, 140, 1, 1, 8, 8, 14), n2 = h2 ? Carve.cut(h2, { quiet: true }) : 0; [h, n, !!pointSolid(60, 241, 100), h2, n2, !!pointSolid(60, 262, 140)]`,
  v => v[0] && v[1] >= 1 && !v[2] && v[3] && v[4] >= 2 && !v[5], CARVE);
test('stone, the dirt, iron and the top ceiling do not cut', Q, `[Carve.holeAt(100, -160, 100, 1, 1, 8, 8, 14), Carve.holeAt(-12, -100, 200, 0, 1, 8, 9, 14), Carve.holeAt(100, 504, 100, 1, -1, 8, 8, 14), Carve.holeAt(414, -60, 162, 1, 1, 8, 8, 14)]`,
  v => v.length === 4 && v.every(h => h === null), CARVE);

// ---- what can be reached ----
load = ALL;
// Places a player fits in, 4 cm apart (2 in height), flooded from the start through moves that are clear all the way.
// Pass 1: the house as it stands. Pass 2: everything the cutter can cut taken away. The lattice is checked against the game's own box queries.
test('flood from the start: what is reached without cutting, and with it', Q, PRE + `(function () {
  const R = 1.5, H = 6, RB = L.rooms[0], X0 = RB[0] - 12, Y0 = RB[1] - 12, Z0 = RB[2] - 12, NX = Math.ceil((RB[3] - RB[0] + 24) / 4) + 1, NY = Math.ceil((RB[4] - RB[1] + 24) / 2) + 1, NZ = Math.ceil((RB[5] - RB[2] + 24) / 4) + 1, SL = NX * NZ, N = SL * NY, F = new Uint8Array(N), Qu = new Int32Array(N), rooms = L.rooms;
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
    for (const b of nearQ(x - R, L.rooms[0][1] - 20, z - R, x + R, L.rooms[0][4] + 20, z + R)) if (b.x0 < x + R && b.x1 > x - R && b.z0 < z + R && b.z1 > z - R) tops.add(b.y1);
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
  v => v.places > 20000 && v.missed.length === 0 && v.notMarked.every(s => !s.includes('reached')) && v.tiers[0] >= 2 && v.tiers[1] >= 2);

done();
