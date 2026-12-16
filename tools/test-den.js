// Checks for the Gamer's Den (levels/den.js) and the Megaroach (js/prowler.js's kind 'megaroach'; its end fight, js/megaroach.js): that the
// room loads and is soundly built, that its nests, vents, hearts, finds and kept spaces are where they can be; that a Hunt there has the
// Megaroach loose and it cannot be killed while a nest lives; that the last nest brings the end fight and holds the win; its shell, its
// flip (a charge into something big, or a blast), its belly, its rage (flight, roaches out of the piles), its charge throwing the player;
// that its death wins; Waves in the den; the bugs' map; the models drawn; the menu.
// Run:  node tools/test-den.js
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./harness'), done = H.done, test = H.test;
const Q = '?mode=campaign&level=den&all&noe', HUNT = '?mode=hunt&level=den', clean = v => v && v.err && !v.err.length;

// ---- the room itself ----
test('the den loads', Q, `({ level: LEVELNAME, errors: ERRORS.length, boxes: L.boxes.length, nests: L.nests.length, vents: L.vents.length, hearts: L.pickups.length, finds: L.finds.length,
  keep: L.keep.length, lairs: L.lairs.length, stalker: L.stalker, from: !!(L.megaroach && L.megaroach.from), houses: HOUSES.includes('den') })`,
  v => v.level === 'den' && !v.errors && v.boxes > 250 && v.nests >= 6 && v.vents >= 4 && v.hearts >= 4 && v.finds >= 6 && v.lairs === 3 && v.stalker === 'megaroach' && v.from && v.houses);
test('the start is in free space, on the floor', Q, `var s = L.spawn, e = { x: s.x, y: s.y, z: s.z, r: 1.5, h: 6 }, f = !nearQ(s.x - 1.5, s.y, s.z - 1.5, s.x + 1.5, s.y + 6, s.z + 1.5).some(b => overlap(e, b)); st(30); [f, pos()]`,
  v => v[0] && v[1].g && v[1].x === 200 && v[1].y === 0 && v[1].z === 446);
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
test('the place the Megaroach comes out, and its piles, are in the room', Q, PRE + `(function () { const G = L.megaroach, f = G.from; return [inRoom(f.x, f.y + 4, f.z), G.piles.every(q => inRoom(q[0], q[1] + 2, q[2]))]; })()`, v => v[0] && v[1]);

// ---- the Hunt there, with the Megaroach loose ----
test('a Hunt in the den: nests, the weapons dealt, the Megaroach loose; a minute of it throws nothing', HUNT, `(function () {
  const nests = enemies.filter(e => e.type === 'nest').length, finds = pickups.filter(k => k.kind !== 'health').length, said = msg && msg.sub;
  st(3600); return { level: LEVELNAME, mode: MODE, nests, finds, big: Prowler.bug && Prowler.bug.type, said, armed: Megaroach.armed, held: Megaroach.held(), err: ERRORS }; })()`,
  v => clean(v) && v.level === 'den' && v.mode === 'hunt' && v.nests >= 4 && v.finds >= 6 && v.big === 'megaroach' && /cannot die while a nest lives/.test(v.said) && v.armed && v.held);
test('while a nest lives the Megaroach cannot be killed: brought down, it runs home and heals', HUNT + '&god', `(function () {
  const e = Prowler.bug, out = [];
  for (let i = 0; i < 6; i++) { dmgEnemy(e, 1e6); out.push(e.hp > 0); st(30); }
  for (let i = 0; i < 60 * 60 && e.mood !== 'lair'; i++) st(1);
  dmgEnemy(e, 1e6); st(30);
  return { alive: out.every(Boolean) && !e.dead && e.hp > 0, wounds: e.wounds, mood: e.mood, err: ERRORS }; })()`,
  v => clean(v) && v.alive && v.wounds <= 2);
test('in Waves the Megaroach is mortal: it is not undying there', '?mode=waves&level=den&god&stalker=megaroach', `(function () {
  st(30); const e = Prowler.bug; return { type: e && e.type, err: ERRORS, undying: e ? Prowler.tune.kinds.megaroach.undying && GAME === MODES.hunt : null }; })()`,
  v => clean(v) && v.type === 'megaroach' && !v.undying);

// the end fight: the nests killed, it comes out
const FIN = `var NESTS = () => { for (const e of enemies) if (e.type === 'nest' && !e.dead) dmgEnemy(e, 1e9); };
var fin = () => { st(30); NESTS(); st(200); return Megaroach.boss; };
var MS = e => Megaroach.st(e);
var MPUT = (e, x, z, yaw) => { e.x = x; e.z = z; e.y = 0; e.up = undefined; e.fwd = undefined; e.vy = 0; e.mr.fy = 0; e.mr.st = 1; e.mr.t = 99; e.yaw = yaw * Math.PI / 180; e.noTouch = false; };
var MCH = (e, x, z, yaw) => { MPUT(e, x, z, yaw); e.mr.st = 3; e.mr.t = 1.8; e.mr.run = 0; e.mr.dx = Math.sin(e.yaw); e.mr.dz = -Math.cos(e.yaw); let i = 0; for (; i < 150 && MS(e) === 'charge'; i++) st(1); return MS(e); };
var MSHOT = (e, d) => { const m = mid(e), h0 = e.hp; e.struck = [m[0], m[1], m[2], time]; dmgEnemy(e, d); return +(h0 - e.hp).toFixed(2); };
`;
test('the last nest gone: it bursts out of the trash, the big one of the Hunt taken over; the Hunt is not won while it lives', HUNT + '&god', FIN + `(function () {
  const old = Prowler.bug; st(30); NESTS(); st(30); const early = !!Megaroach.boss; st(170);
  const e = Megaroach.boss, title = msg && msg.title, at = e && [Math.round(e.x), Math.round(e.z)];
  st(600);
  const hx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => ({ width: 10 }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', hx, 960, 540);
  return { same: e === old, early, title, at, brain: e && e.brain, pr: Prowler.bug, state, held: Megaroach.held(), st: MS(e), full: e && e.hp === e.maxhp, err: ERRORS }; })()`,
  v => clean(v) && v.same && !v.early && v.title === 'THE MEGAROACH' && Math.hypot(v.at[0] - 104, v.at[1] - 316) < 60 && v.brain === 'megaroach' && v.pr === null && v.state === 'play' && v.held && v.st !== 'out');
test('with ?stalker=off it is not loose all game, but still comes out at the end', HUNT + '&god&stalker=off', FIN + `(function () { st(30); const loose = Prowler.bug; const e = fin(); return { loose, boss: e && e.type, armed: Megaroach.armed, err: ERRORS }; })()`,
  v => clean(v) && v.loose === null && v.boss === 'megaroach' && v.armed);
test('on its way to him it gets round the furniture (from the trash to the start, a corner away)', HUNT + '&god', FIN + `(function () { const e = fin(); let i = 0; for (; i < 60 * 20 && Math.hypot(e.x - p.x, e.z - p.z) > 30; i++) st(1); return { secs: +(i / 60).toFixed(1), d: Math.round(Math.hypot(e.x - p.x, e.z - p.z)), err: ERRORS }; })()`,
  v => clean(v) && v.d <= 30 && v.secs < 20);
test('its shell turns shots; a charge into a wall or the furniture throws it on its back, and then its belly takes more', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(30); MPUT(e, 170, 240, 0); const shell = MSHOT(e, 12), fl = [0, 90, 180, 270].map(y => { const s = MCH(e, 170, 240, y); return s; });
  const back = MS(e), belly = MSHOT(e, 12), up = e.up && e.up[1];
  for (let i = 0; i < 400 && MS(e) !== 'track'; i++) st(1);
  return { shell, fl: fl.join(), back, belly, up, again: MS(e), err: ERRORS }; })()`,
  v => clean(v) && v.shell > 0 && v.shell < 2 && v.fl.split(',').filter(s => s === 'flip').length >= 3 && v.back === 'flip' && v.belly === 18 && v.up === -1 && v.again === 'track');
test('it climbs onto what is low without going over; a charge that stops at once against a wall does not throw it over', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(30); MPUT(e, 135, 314, 0); e.mr.st = 3; e.mr.t = 1.8; e.mr.run = 0; e.mr.dx = 0; e.mr.dz = -1; let top = 0; for (let i = 0; i < 20; i++) { st(1); top = Math.max(top, e.y); }
  const a = MS(e); MPUT(e, 200, 445, 180); e.mr.st = 3; e.mr.t = 1.8; e.mr.run = 0; e.mr.dx = 0; e.mr.dz = 1; st(5);
  return { a, top: +top.toFixed(1), b: MS(e), err: ERRORS }; })()`,
  v => clean(v) && v.a !== 'flip' && v.top >= 2 && v.b === 'track');
test('a rocket blast throws it on its back', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(30); MPUT(e, 170, 240, 0); const m = mid(e); e.blastAt = [m[0] + 10, m[1], m[2]]; dmgEnemy(e, 20); e.blastAt = undefined; return { st: MS(e), err: ERRORS }; })()`,
  v => clean(v) && v.st === 'flip');
test('its charge throws the player and costs him two hearts', HUNT, FIN + `(function () {
  const e = fin(); st(30); p.x = 200; p.z = 160; p.y = 0; p.vx = p.vz = 0; p.inv = 0; const hp = p.hp; MPUT(e, 200, 240, 0); e.mr.st = 3; e.mr.t = 1.8; e.mr.run = 0; e.mr.dx = 0; e.mr.dz = -1;
  let k = null; for (let i = 0; i < 60 && !k; i++) { st(1); if (p.hp < hp) k = [p.hp, Math.round(Math.hypot(p.vx, p.vz)), Math.round(p.vy)]; }
  return { hp, k, err: ERRORS }; })()`,
  v => clean(v) && v.k && v.hp - v.k[0] === 2 && v.k[1] >= 100);
test('under half its life it rages: it flies, dives at him, and calls roaches out of the piles', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(60); e.hp = e.maxhp * 0.45; const seen = {}; let high = 0;
  for (let i = 0; i < 60 * 25; i++) { st(1); seen[MS(e)] = 1; high = Math.max(high, e.y); }
  return { seen: Object.keys(seen).sort().join(), high: Math.round(high), kids: Megaroach.kids.length, title: Megaroach.boss === e, err: ERRORS }; })()`,
  v => clean(v) && /rise/.test(v.seen) && /fly/.test(v.seen) && /dive/.test(v.seen) && v.high >= 20 && v.kids >= 3);
test('he stays up high out of its reach: before long it flies up to him, rage or not', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(60); let seen = false; for (let i = 0; i < 60 * 12 && !seen; i++) { p.x = 150; p.y = 76; p.z = 40; p.vx = p.vy = p.vz = 0; st(1); if (MS(e) === 'rise' || MS(e) === 'fly') seen = true; }
  return { seen, rage: e.mr.rage, err: ERRORS }; })()`,
  v => clean(v) && v.seen && !v.rage);
test('a blast while it flies throws it on its back and it falls to the floor; it gets up again', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(30); MPUT(e, 170, 240, 0); e.mr.rage = true; e.mr.flyCd = 0; let i = 0; for (; i < 300 && MS(e) !== 'fly'; i++) st(1);
  const high = Math.round(e.y), m = mid(e); e.blastAt = [m[0] + 10, m[1], m[2]]; dmgEnemy(e, 20); e.blastAt = undefined; const a = MS(e);
  st(120); const fy = Math.round(e.mr.fy); for (let j = 0; j < 600 && MS(e) !== 'track'; j++) st(1);
  return { high, a, fy, b: MS(e), y: Math.round(e.y), err: ERRORS }; })()`,
  v => clean(v) && v.high >= 15 && v.a === 'flip' && v.fy <= 9 && v.b === 'track' && v.y <= 9);
test('killed, it wins the Hunt a moment later', HUNT + '&god', FIN + `(function () {
  const e = fin(); st(30); let n = 0;
  while (!e.dead && n++ < 60) { if (MS(e) !== 'flip') MCH(e, 170, 240, 90); MSHOT(e, 12); st(1); }
  const dead = e.dead, title = msg && msg.title; st(30); const s1 = state; st(200);
  return { dead, n, title, s1, s2: state, err: ERRORS }; })()`,
  v => clean(v) && v.dead && v.title === 'THE MEGAROACH IS DEAD' && v.s1 === 'play' && v.s2 === 'win');
test('the models: the roach and the Megaroach drawn walking, on its back, flying and dead, throw nothing', HUNT + '&god', FIN + `(function () {
  const e = fin(); p.x = 170; p.z = 330; p.yaw = 0; stDraw(30); const s1 = e.rig && e.rig.s;
  MCH(e, 170, 240, 90); stDraw(20); const back = e.up && e.up[1]; MPUT(e, 170, 240, 0); e.hp = e.maxhp * 0.45; e.mr.rage = true; e.mr.flyCd = 0; for (let i = 0; i < 300 && !(e.wings > 0.5); i++) stDraw(1); const w = e.wings;
  dmgEnemy(e, 1e6); stDraw(40);
  return { s1, back, w, roach: MODELS.roach.corpse, mega: MODELS.megaroach.corpse, err: ERRORS }; })()`,
  v => clean(v) && v.s1 === 4 && v.back === -1 && v.w > 0.5 && v.roach === 6 && v.mega === 600);

// ---- Waves, the bugs' map ----
test('Waves in the den: bugs come, a minute of it throws nothing', '?mode=waves&level=den&god', `(function () { let most = 0; for (let i = 0; i < 3600; i++) { st(1); most = Math.max(most, enemies.filter(e => !e.dead).length); } return { most, err: ERRORS }; })()`,
  v => clean(v) && v.most >= 3);
test('the bugs\' map: from every vent and every nest but the three sealed ones (the cutter\'s) a small bug knows a way to the player; every lair has standing room for a big one', HUNT + '&noe', `(function () {
  const all = L.vents.concat(L.nests), probe = () => all.map(s => { const n = Nav.nearest(s.x, s.y + 1, s.z, 16, 1); return n ? Nav.dist(n.x, n.y, n.z) : -1; });
  for (let i = 0; i < 480; i++) { st(1); if (i % 30 === 0) probe(); }
  const far = probe();
  return { n: all.length, none: far.filter(d => d < 0).length, noWay: all.filter((s, i) => far[i] === Infinity).map(s => (L.nests.includes(s) ? 'nest ' : 'vent ') + s.zone), lairs: L.lairs.map(l => !!Nav.nearest(l.x, l.y + 2, l.z, 30, 2)), err: ERRORS }; })()`,
  v => clean(v) && v.none === 0 && v.noWay.join() === 'nest Inside a sealed box,nest The trash,nest Inside the closet wall' && v.lairs.every(Boolean));

// ---- the menu ----
const page = fs.readFileSync(path.join(H.ROOT, 'index.html'), 'utf8');
test('the menu offers the den, and the page loads its level, its light and the end fight', '?mode=campaign&noe', 'true', () =>
  /name="hlevel" value="den"/.test(page) && page.includes('src="levels/den.js"') && page.includes('src="lightmaps/den.js"') && page.indexOf('src="js/megaroach.js"') > page.indexOf('src="js/prowler.js"'));
done();
