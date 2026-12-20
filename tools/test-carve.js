// Tests for cutting (js/carve.js): Carve.cut and the pieces it leaves, what refuses, the plasma cutter, putting the world back.
// They play in the kitchen: its right wall is a drywall skin (x 400-404), a crawl space and filling (404-414) and a far skin
// (414-420) with nothing behind it except where the pantry is (z 170-290).
// Run:  node tools/test-carve.js
'use strict';
process.env.TBH_ONLY = 'carve';
const { test, done } = require('./harness');
const { execFileSync } = require('child_process');
const path = require('path');
const Q = '?mode=hunt&level=kitchen&all&noe&god';

// helpers that run inside the page, in front of each test's own code
const PRE = `
var vol = b => (b.x1 - b.x0) * (b.y1 - b.y0) * (b.z1 - b.z0);
var sum = a => a.reduce((s, v) => s + v, 0);
var six = b => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1];
var tool = () => { p.weapons.push('cutter'); p.wi = p.weapons.length - 1; };
var at = (x, y, z, yaw, pitch) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; deg(yaw, pitch); };
// n frames held in one spot in the air, looking one way
var hold = (x, y, z, yaw, pitch, n) => { for (let i = 0; i < n; i++) { at(x, y, z, yaw, pitch); st(1); } };
// how many pairs of these boxes overlap
var pairs = a => { let n = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const s = a[i], t = a[j]; if (s.x0 < t.x1 - 1e-9 && t.x0 < s.x1 - 1e-9 && s.y0 < t.y1 - 1e-9 && t.y0 < s.y1 - 1e-9 && s.z0 < t.z1 - 1e-9 && t.z0 < s.z1 - 1e-9) n++; } return n; };
var pieces = () => L.boxes.filter(b => b.src);
var thin = () => pieces().filter(b => Math.min(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0) < 0.25 && Math.min(b.src.x1 - b.src.x0, b.src.y1 - b.src.y0, b.src.z1 - b.src.z0) >= 0.25).length;
// pieces of one box that overlap each other
var clashes = () => { const by = new Map(); for (const b of pieces()) { if (!by.has(b.src)) by.set(b.src, []); by.get(b.src).push(b); } let n = 0, most = 0; for (const a of by.values()) { n += pairs(a); most = Math.max(most, a.length); } return [n, most]; };
// Points in and around everything that can be cut, with what stood there. After cutting, check(S) counts what went wrong:
// ghost: still something to cut inside a hole. lost: outside every hole, but what was solid is gone. grown: outside every hole, solid where it was not.
// (The outermost quarter centimetre of a hole is not judged: a box the hole only nicks is left whole.)
var sample = per => { const S = []; for (const b of L.boxes.slice()) { if (!Carve.canCut(b) || b.mat === 'D') continue; for (let i = 0; i < per; i++) { const x = b.x0 - 1 + Math.random() * (b.x1 - b.x0 + 2), y = b.y0 - 1 + Math.random() * (b.y1 - b.y0 + 2), z = b.z0 - 1 + Math.random() * (b.z1 - b.z0 + 2); S.push([x, y, z, pointSolid(x, y, z)]); } } return S; };
var check = S => { let ghost = 0, lost = 0, grown = 0, inHoles = 0; const H = Carve.holes;
  for (const [x, y, z, was] of S) { let inH = false, edge = false; for (const h of H) { if (x > h[0] + 0.25 && x < h[3] - 0.25 && y > h[1] + 0.25 && y < h[4] - 0.25 && z > h[2] + 0.25 && z < h[5] - 0.25) inH = true; else if (x > h[0] - 1e-6 && x < h[3] + 1e-6 && y > h[1] - 1e-6 && y < h[4] + 1e-6 && z > h[2] - 1e-6 && z < h[5] + 1e-6) edge = true; }
    const now = pointSolid(x, y, z);
    if (inH) { inHoles++; if (now && Carve.canCut(now)) ghost++; } else if (!edge) { if (was && !now) lost++; if (!was && now) grown++; } }
  return { points: S.length, inHoles, ghost, lost, grown }; };
// one go of the cutter from a standing point, without the rest of the game: feet at (x, fy, z), looking along yaw and pitch (degrees), fire held for secs
var burnAt = (x, fy, z, yaw, pitch, secs) => { at(x, fy, z, yaw, pitch); K.fire = true; const look = lookDir(), ex = x, ey = fy + EYE, ez = z, n0 = Carve.holes.length;
  for (let t = 0; t < secs && Carve.holes.length === n0; t += 0.25) WEAPONS.cutter.custom(0.25, { ex, ey, ez, look, Rx: Math.cos(p.yaw), Rz: Math.sin(p.yaw), aimHit: raycast(ex, ey, ez, look[0], look[1], look[2], RANGE) });
  parts.length = 0; return Carve.holes.length - n0; };
`;
const T = (name, query, code, ok) => test(name, query, PRE + code, ok);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- Carve.cut ----
T('a hole through the partition: three pieces, the right volume, the old look', Q, `
  var b = pointSolid(402, 5, 95), v0 = vol(b), n0 = L.boxes.length, n = Carve.cut([400, 0, 91, 404, 9, 99]), ps = L.boxes.filter(q => q.src === b);
  ({ n, pieces: ps.length, gone: !L.boxes.includes(b) && !solids.includes(b), holeEmpty: !pointSolid(402, 4, 95) && !pointSolid(400.1, 0.1, 91.1) && !pointSolid(403.9, 8.9, 98.9),
    restSolid: [[402, 20, 95], [402, 4, 80], [402, 4, 110], [402, 9.1, 95], [402, 4, 90.9], [402, 4, 99.1]].every(c => { const q = pointSolid(c[0], c[1], c[2]); return q && q.src === b; }),
    vol: sum(ps.map(vol)), want: v0 - 4 * 9 * 8, look: ps.every(q => q.mat === b.mat && q.color === b.color && q.pat === b.pat && q.cut === b.cut && q.bi === -1 && solids.includes(q)),
    more: L.boxes.length - n0, holes: Carve.holes, errors: ERRORS }) `,
  v => v.n === 1 && v.pieces === 3 && v.gone && v.holeEmpty && v.restSolid && v.vol === v.want && v.look && v.more === 2 && same(v.holes, [[400, 0, 91, 404, 9, 99]]) && !v.errors.length);
T('a hole inside a block (forced, steel): six pieces, none overlapping; cutting a piece again keeps the first box as src', Q, `
  var b = pointSolid(45, 90, 40), v0 = vol(b), plain = Carve.cut([40, 90, 36, 48, 99, 44]), n = Carve.cut([40, 90, 36, 48, 99, 44], { force: true }), ps = L.boxes.filter(q => q.src === b);
  var first = { n, pieces: ps.length, vol: sum(ps.map(vol)), want: v0 - 8 * 9 * 8, clash: pairs(ps), empty: !pointSolid(44, 94, 40) };
  var n2 = Carve.cut([44, 95, 40, 60, 104, 48], { force: true }), ps2 = L.boxes.filter(q => q.src === b);
  ({ plain, first, n2, pieces2: ps2.length, vol2: sum(ps2.map(vol)), want2: v0 - 8 * 9 * 8 - 16 * 9 * 8 + 4 * 4 * 4, clash2: pairs(ps2), noChain: pieces().every(q => !q.src.src), errors: ERRORS }) `,
  v => v.plain === 0 && v.first.n === 1 && v.first.pieces === 6 && v.first.vol === v.first.want && v.first.clash === 0 && v.first.empty && v.n2 >= 1 && v.vol2 === v.want2 && v.clash2 === 0 && v.noChain && !v.errors.length);
T('leftovers thinner than a quarter centimetre go with the hole; a nick that thin is not cut at all', Q, `
  var a = Carve.cut([400, 0, 70.1, 404, 9, 78]), side = !pointSolid(402, 4, 70.05), h1 = Carve.holes[0].slice();
  var c = Carve.cut([400.2, 20, 100, 403.9, 29, 108]), through = !pointSolid(400.1, 24, 104) && !pointSolid(403.95, 24, 104), h2 = Carve.holes[1].slice();
  var d = Carve.cut([400, 50, 100, 403.7, 59, 108]), kept = !!pointSolid(403.9, 54, 104);      // 0.3 is left standing
  var low = pointSolid(402, 5, 100), n0 = L.boxes.length, slot = Carve.cut([400, 100, 80, 404, 100.1, 88]), slotDid = L.boxes.length - n0;
  var e = Carve.cut([400, 8.9, 84, 404, 18, 92]), nick = pointSolid(402, 8.95, 88) === low && L.boxes.includes(low), above = !pointSolid(402, 9.05, 88);     // 0.1 into the piece below: left alone
  ({ a, side, h1, c, through, h2, d, kept, slot, slotDid, e, nick, above, thin: thin(), clash: clashes()[0], errors: ERRORS }) `,
  v => v.a === 1 && v.side && same(v.h1, [400, 0, 70, 404, 9, 78]) && v.c === 1 && v.through && same(v.h2, [400, 20, 100, 404, 29, 108]) && v.d === 1 && v.kept
    && v.slot === 0 && v.slotDid === 0 && v.e >= 1 && v.nick && v.above && v.thin === 0 && v.clash === 0 && !v.errors.length);
T('floor, ceiling, outer walls, metal, tile and glass refuse; nothing outside the rooms opens, forced or not', Q, `
  var snap = L.boxes.slice();
  var stuff = { stove: [310, 20, 46, 318, 29, 60], tile: [100, 100, 0, 108, 109, 0.5], glass: [100, 150, 21, 108, 159, 35], fridge: [40, 90, 60, 48, 99, 72], bin: [30, 20, 262, 38, 29, 270], lamp: [190, 236, 140, 198, 240, 148] };
  var out = { floor: [100, -6, 100, 108, 0, 108], ceiling: [100, 240, 100, 108, 246, 108], back: [100, 0, -14, 108, 9, 0], left: [-14, 0, 100, 0, 9, 108], front: [100, 0, 300, 108, 9, 314], pantryEnd: [550, 0, 200, 560, 9, 208],
    throughAndOut: [396, 0, 91, 424, 9, 99], intoTheFloor: [400, -1, 91, 404, 9, 99], farSkinOnNothing: [414, 0, 91, 420, 9, 99], farSkinSideways: [412, 0, 146, 420, 9, 160] };
  var r1 = {}, r2 = {}; for (const k in stuff) r1[k] = Carve.cut(stuff[k]); for (const k in out) r2[k] = [Carve.cut(out[k]), Carve.cut(out[k], { force: true })];
  var whole = L.boxes.length === snap.length && L.boxes.every((b, i) => b === snap[i]);
  ({ r1, r2, whole, holes: Carve.holes.length, canCut: [pointSolid(402, 5, 95), pointSolid(140, 40, 59), pointSolid(330, 40, 30), pointSolid(100, -5, 100), null].map(Carve.canCut),
    pantrySide: Carve.cut([414, 0, 176, 428, 9, 184]), errors: ERRORS }) `,
  v => Object.values(v.r1).every(n => n === 0) && Object.values(v.r2).every(n => n[0] === 0 && n[1] === 0) && v.whole && v.holes === 0 && same(v.canCut, [1, 2, 0, 0, 0]) && v.pantrySide === 1 && !v.errors.length);
T('holes side by side and overlapping: exact volume, no slivers, no overlaps, pieces joined where they can be', Q, `
  var b = pointSolid(402, 5, 95), v0 = vol(b);
  var two = [Carve.cut([400, 0, 91, 404, 9, 99]), Carve.cut([400, 0, 99, 404, 9, 107])], afterTwo = L.boxes.filter(q => q.src === b).length;
  var hs = [[400, 5, 95, 404, 14, 103], [400, 0, 83, 404, 9, 91], [400, 3, 84, 404, 8, 90], [400, 20, 100, 404, 29, 108], [400, 20, 109, 404, 29, 117], [400, 100, 70, 404, 109, 78], [400, 231, 112, 404, 240, 120], [400, 104, 74, 404, 113, 82], [400, 20, 92, 404, 29, 100]];
  var ns = hs.map(h => Carve.cut(h)), all = Carve.holes, ps = L.boxes.filter(q => q.src === b), left = 0;
  for (let y = 0; y < 240; y++) for (let z = 70; z < 120; z++) if (!all.some(h => y >= h[1] && y < h[4] && z >= h[2] && z < h[5])) left += 4;
  ({ two, afterTwo, ns, pieces: ps.length, vol: sum(ps.map(vol)), left, clash: pairs(ps), thin: thin(), errors: ERRORS }) `,
  v => same(v.two, [1, 1]) && v.afterTwo === 3 && v.ns[2] === 0 && v.ns.filter(n => n > 0).length === 8 && v.vol === v.left && v.clash === 0 && v.thin === 0 && v.pieces <= 24 && !v.errors.length);

// ---- Carve.holeAt ----
T('holeAt: centred on whole centimetres, as deep as it can go, sliding off what it cannot cut', Q, `
  var wall = Carve.holeAt(400, 100.4, 95.3, 0, -1, 8, 9, 14), table = Carve.holeAt(300, 76, 200, 1, 1, 8, 8, 14);
  var corner = Carve.holeAt(400, 4.5, 2, 0, -1, 8, 9, 14), top = Carve.holeAt(400, 238, 95, 0, -1, 8, 9, 14);
  var outer = Carve.holeAt(100, 5, 0, 2, 1, 8, 9, 14), steel = Carve.holeAt(330, 20, 60.5, 2, 1, 8, 9, 14), floor = Carve.holeAt(200, 0, 200, 1, 1, 8, 8, 14);
  var farSkin = Carve.holeAt(414, 4.5, 95, 0, -1, 8, 9, 14), pantry = Carve.holeAt(414, 4.5, 180, 0, -1, 8, 9, 14), byPantryWall = Carve.holeAt(414, 4.5, 162, 0, -1, 8, 9, 14);
  var book = Carve.holeAt(256, 94.5, 11, 0, 1, 8, 9, 14);
  addBox({ x0: 408, y0: 0, z0: 80, x1: 409, y1: 10, z1: 110, mat: 'S', color: [0.5, 0.5, 0.5], pat: 6, cut: 0 }); fire('world', [408, 0, 80, 409, 10, 110]);
  var plate = Carve.holeAt(400, 4.5, 95, 0, -1, 8, 9, 14);
  ({ wall, table, corner, top, outer, steel, floor, farSkin, pantry, byPantryWall, book, plate, untouched: Carve.holes.length === 0, errors: ERRORS }) `,
  v => same(v.wall, [400, 96, 91, 414, 105, 99]) && same(v.table, [296, 62, 196, 304, 76, 204]) && same(v.corner, [400, 0, 0, 414, 9, 8]) && same(v.top, [400, 231, 91, 414, 240, 99])
    && v.outer === null && v.steel === null && v.floor === null && v.farSkin === null && same(v.pantry, [414, 0, 176, 428, 9, 184]) && same(v.byPantryWall, [414, 0, 160, 420, 9, 168])
    && same(v.book, [247, 90, 7, 256, 99, 15]) && same(v.plate, [400, 0, 91, 408, 9, 99]) && v.untouched && !v.errors.length);

// ---- the plasma cutter ----
T('cutter: fire and W at the partition bores into the wall cavity; the far skin, with nothing behind it, stays shut', Q + '&at=380,0,95', `
  tool(); deg(90); K.w = true; K.fire = true;
  var inside = 0; for (let i = 0; i < 300; i++) { st(1); if (!inside && p.x > 404 && p.x < 414) inside = (i + 1) / 60; }
  ({ inside: +inside.toFixed(2), pos: pos(), holes: Carve.holes, farSkin: !!pointSolid(417, 4, 95), said: msg && msg.title, ring: Carve.ring, errors: ERRORS }) `,
  v => v.inside > 0 && v.inside < 2 && v.pos.x > 404 && v.pos.x < 414 && same(v.holes, [[400, 0, 91, 414, 9, 99]]) && v.farSkin && v.said === 'TOO TOUGH TO CUT' && v.ring === 0 && !v.errors.length);
T('cutter: where the pantry is behind, it bores through both skins and out', Q + '&at=380,0,180', `
  tool(); deg(90); K.w = true; K.fire = true;
  var inWall = 0, out = 0; for (let i = 0; i < 300 && !out; i++) { st(1); if (!inWall && p.x > 404) inWall = (i + 1) / 60; if (p.x > 421.5) out = (i + 1) / 60; }
  ({ inWall: +inWall.toFixed(2), out: +out.toFixed(2), pos: pos(), holes: Carve.holes, said: msg && msg.title, errors: ERRORS }) `,
  v => v.inWall > 0 && v.out > v.inWall && v.out < 3 && v.pos.g && same(v.holes, [[400, 0, 176, 414, 9, 184], [414, 0, 176, 428, 9, 184]]) && v.said === 'PLASMA CUTTER' && !v.errors.length);
T('cutter: in through the skin, along inside the wall through the filling, out into the pantry', Q + '&at=380,0,95', `
  tool(); deg(90); K.w = true; K.fire = true; st(90);
  var cavity = pos(); deg(180); var far = 0; for (let i = 0; i < 900 && !far; i++) { st(1); if (p.z > 178) far = (i + 1) / 60; }
  var along = pos(); deg(90); var out = 0; for (let i = 0; i < 300 && !out; i++) { st(1); if (p.x > 421.5) out = (i + 1) / 60; }
  ({ cavity, far: +far.toFixed(2), along, out: +out.toFixed(2), pos: pos(), holes: Carve.holes.length, boxes: L.boxes.length, clash: clashes(), thin: thin(), errors: ERRORS }) `,
  v => v.cavity.x > 404 && v.cavity.x < 414 && v.far > 0 && v.out > 0 && v.pos.x > 421.5 && v.clash[0] === 0 && v.thin === 0 && !v.errors.length);
T('cutter: the floor, the ceiling, an outer wall, steel and tile do not cut', Q, `
  tool(); K.fire = true; var n0 = L.boxes.length, r = {};
  var go = (name, x, y, z, yaw, pitch) => { hold(x, y, z, yaw, pitch, 100); r[name] = [aimHit ? +aimHit.t.toFixed(1) : null, aimHit ? Carve.canCut(aimHit.b) : null, +Carve.ring.toFixed(2), Carve.holes.length]; };
  go('floor', 200, 0, 200, 0, -60); var said = msg && msg.title;
  go('ceiling', 200, 225, 200, 0, 80); go('outerWall', 8, 0, 150, -90, 0); go('stove', 330, 0, 70, 0, 30); go('tile', 120, 90, 10, 0, 0); go('fridge', 45, 0, 80, 0, 40);
  ({ r, said, same: L.boxes.length === n0, errors: ERRORS }) `,
  v => Object.values(v.r).every(a => a[0] !== null && a[0] <= 16 && a[2] === 0 && a[3] === 0) && v.r.outerWall[1] === 1 && v.r.stove[1] === 0 && v.said === 'TOO TOUGH TO CUT' && v.same && !v.errors.length);
T('cutter: aimed low it cuts a doorway from the feet up (in a hop: from the floor); aimed high, or down at a table top, a hole around the spot', Q, `
  tool(); K.fire = true;
  var go = (x, y, z, yaw, pitch) => { const n = Carve.holes.length; at(x, y, z, yaw, pitch); for (let i = 0; i < 150 && Carve.holes.length === n; i++) st(1); return [Carve.holes.length > n ? Carve.holes[n] : null, pos().y]; };
  var r = { low: go(390, 0, 95, 90, 0), inCabinet: go(150, 10, 30, 90, 0), high: go(390, 0, 40, 90, 50), table: go(300, 76, 214, 0, -50) }, n = Carve.holes.length;
  for (let i = 0; i < 60 && Carve.holes.length === n; i++) hold(390, 6, 150, 90, 0, 1);       // held 6 up, as at the top of a hop
  r.hop = Carve.holes[n]; r.errors = ERRORS; r `,
  v => same(v.low, [[400, 0, 91, 414, 9, 99], 0]) && same(v.inCabinet, [[158, 10, 26, 172, 19, 34], 10]) && same(v.high, [[400, 13, 36, 414, 22, 44], 0]) && same(v.table[0], [296, 62, 206, 304, 76, 214])
    && same(v.hop, [400, 0, 146, 414, 9, 154]) && !v.errors.length);
T('cutter: wood takes about three times as long as drywall; letting go drains the ring', Q, `
  tool(); K.fire = true;
  var dry = 0; while (!Carve.holes.length && dry < 300) { hold(390, 0, 95, 90, 0, 1); dry++; }
  var wood = 0, woodAt = null; while (Carve.holes.length < 2 && wood < 300) { hold(140, 0, 72, 0, 35, 1); wood++; if (!woodAt) woodAt = [Carve.canCut(aimHit.b), +aimHit.t.toFixed(1)]; }
  hold(390, 0, 110, 90, 0, 15); var part = Carve.ring; K.fire = false; hold(390, 0, 110, 90, 0, 6); var less = Carve.ring; hold(390, 0, 110, 90, 0, 30); var none = Carve.ring;
  K.fire = true; var again = 0; while (Carve.holes.length < 3 && again < 300) { hold(390, 0, 110, 90, 0, 1); again++; }
  ({ dry, wood, woodAt, part: +part.toFixed(2), less: +less.toFixed(2), none, again, holes: Carve.holes, errors: ERRORS }) `,
  v => v.dry >= 26 && v.dry <= 29 && v.wood >= 77 && v.wood <= 80 && v.woodAt[0] === 2 && v.part > 0.5 && v.part < 0.6 && v.less > 0.2 && v.less < v.part && v.none === 0 && v.again >= 26 && v.again <= 29 && v.holes.length === 3 && !v.errors.length);
T('cutter: a bug in the flame dies; one out of reach or behind a wall is not touched until the wall is gone', Q + '&at=200,0,200', `
  tool(); deg(0);
  var close = spawn('roach', 200, 0, 190, { brain: 'pose' }), away = spawn('roach', 200, 0, 170, { brain: 'pose' }), hp0 = close.hp; st(30); var idle = close.hp;
  K.fire = true; var t = 0; while (!close.dead && t < 300) { st(1); t++; }
  var hidden = spawn('roach', 409, 0, 95, { brain: 'pose' }), h0 = hidden.hp; hold(390, 0, 95, 90, 0, 20); var behindWall = hidden.hp;
  var t2 = 0; while (!hidden.dead && t2 < 300) { hold(390, 0, 95, 90, 0, 1); t2++; }
  ({ hp0, idle, secs: +(t / 60).toFixed(2), away: [away.hp, away.maxhp], behindWall: [h0, behindWall], thenSecs: +(t2 / 60).toFixed(2), holes: Carve.holes.length, errors: ERRORS }) `,
  v => v.idle === v.hp0 && v.secs > 0.4 && v.secs < 1.2 && v.away[0] === v.away[1] && v.behindWall[0] === v.behindWall[1] && v.thenSecs > 0 && v.thenSecs < 2 && v.holes === 1 && !v.errors.length);
T('cutter: the outline, the flame and the ring draw without a hitch', Q + '&at=390,0,95', `
  tool(); deg(90); var n = 0, box = R.box; R.box = function () { n++; return box.apply(R, arguments); };
  stDraw(3); var aiming = n; n = 0; K.fire = true; stDraw(3); var burning = n; stDraw(60); deg(90, -60); stDraw(10); deg(0, 0); p.wi = 0; n = 0; stDraw(2);
  ({ aiming, burning, putAway: n, holes: Carve.holes.length, errors: ERRORS }) `,
  v => v.aiming >= 12 && v.burning > v.aiming + 30 && v.putAway === 0 && v.holes >= 1 && !v.errors.length);

// ---- many cuts ----
const MANY = (spots) => `
  var PTS = sample(150), boxes0 = L.boxes.length, tries = 0, ms = 0, worst = 0; tool();
  while (Carve.holes.length < 200 && tries < 20000) { tries++; ${spots}
    if (pointSolid(x, fy + EYE, z) || pointSolid(x, fy + 1, z)) continue;
    const t = Date.now(), n = burnAt(x, fy, z, yaw, pitch, 1.5), dt = Date.now() - t; if (n) { ms += dt; worst = Math.max(worst, dt); } }
  var c = clashes();
  ({ cuts: Carve.holes.length, tries, boxes0, boxes: L.boxes.length, pieces: pieces().length, mostFromOneBox: c[1], clash: c[0], thin: thin(), msPerCut: +(ms / Carve.holes.length).toFixed(2), worstMs: worst, check: check(PTS), errors: ERRORS }) `;
const manyOk = v => v.cuts === 200 && v.clash === 0 && v.thin === 0 && v.check.ghost === 0 && v.check.lost === 0 && v.check.grown === 0 && v.check.inHoles > 100 && v.boxes < v.boxes0 + 4 * v.cuts && v.msPerCut < 50 && !v.errors.length;
T('200 cuts from random spots all over: nothing lost, nothing overlapping, the box count, the time a cut takes', Q, MANY(`
    const r = L.rooms[(Math.random() * 3) | 0], x = r[0] + Math.random() * (r[3] - r[0]), z = r[2] + Math.random() * (r[5] - r[2]), fy = Math.random() < 0.5 ? 0 : Math.random() * 220, yaw = Math.random() * 360, pitch = Math.random() * 120 - 60;`), manyOk);
T('200 cuts crowded onto the partition, from the room and from inside the wall', Q, MANY(`
    const inWall = Math.random() < 0.3, x = inWall ? 405.6 + Math.random() * 6.8 : 384 + Math.random() * 14, z = 10 + Math.random() * 175, fy = inWall || Math.random() < 0.5 ? 0 : Math.random() * 70, yaw = inWall ? Math.random() * 360 : 60 + Math.random() * 60, pitch = Math.random() * 70 - 35;`), manyOk);

// ---- putting it back ----
T('restore, and a level reset, give back exactly the boxes the level started with', Q, `
  var snap = L.boxes.slice(), sol = solids.slice(), bounds = snap.map(b => six(b).join()), told = []; on('world', b => told.push(b.slice())); tool();
  var whole = () => L.boxes.length === snap.length && L.boxes.every((b, i) => b === snap[i] && b.bi === i && b.seq === i && !b.src && six(b).join() === bounds[i]) && solids.length === sol.length && solids.every((b, i) => b === sol[i]) && !Carve.holes.length;
  var mess = () => { for (const h of [[400, 0, 91, 414, 9, 99], [414, 0, 176, 428, 9, 184], [400, 0, 176, 414, 9, 184], [404, 10, 126, 412, 19, 140], [136, 9, 46, 144, 18, 60], [296, 62, 196, 304, 76, 204], [400, 30, 20, 404, 39, 28]]) Carve.cut(h); return [Carve.holes.length, L.boxes.length - snap.length]; };
  var m1 = mess(), open1 = !pointSolid(402, 4, 95), cutTold = told.length; told.length = 0;
  var back = Carve.restore(), whole1 = whole(), shut1 = pointSolid(402, 4, 95) === snap.find(b => b.x0 === 400 && b.z0 === 70), restoreTold = told.slice(), twice = Carve.restore();
  var m2 = mess(); at(390, 0, 110, 90, 0); K.fire = true; st(20); var ringBefore = Carve.ring; K.fire = false; reset(); state = 'play';
  var whole2 = whole(), again = Carve.cut([400, 0, 91, 404, 9, 99]);
  ({ m1, open1, cutTold, back, whole1, shut1, restoreTold, twice, m2, ringBefore: ringBefore > 0, ring: Carve.ring, whole2, again, errors: ERRORS }) `,
  v => v.m1[0] === 7 && v.m1[1] > 7 && v.open1 && v.cutTold === 7 && v.back >= 6 && v.whole1 && v.shut1 && v.restoreTold.length >= 3 && v.restoreTold.length <= 7 && v.twice === 0 && same(v.m2, v.m1) && v.ringBefore && v.ring === 0 && v.whole2 && v.again === 1 && !v.errors.length);
T('?cut= cuts its holes when the level starts, quietly, and again after a reset', Q + '&cut=400,0,91,414,9,99;414,0,176,428,9,184;1,2,3', `
  var first = [Carve.holes.length, !pointSolid(402, 4, 95), !pointSolid(417, 4, 180), parts.length, L.boxes.length]; reset(); state = 'play';
  ({ first, then: [Carve.holes.length, !pointSolid(402, 4, 95), !pointSolid(417, 4, 180), parts.length, L.boxes.length], errors: ERRORS }) `,
  v => same(v.first.slice(0, 4), [2, true, true, 0]) && same(v.then, v.first) && !v.errors.length);

// ---- the campaign has no cutter and must play exactly as it does without this file ----
const campaign = only => { try { return execFileSync(process.execPath, [path.join(__dirname, 'test-campaign.js')], { env: Object.assign({}, process.env, { TBH_ONLY: only }), encoding: 'utf8' }); } catch (e) { return 'FAILED ' + (e.stdout || e.message); } };
const withCarve = campaign('carve'), without = campaign('');
test('campaign tests: the same results with carve.js loaded as without it', '', '(' + JSON.stringify({ same: withCarve === without, last: withCarve.trim().split('\n').pop() }) + ')', v => v.same && v.last === 'all 30 passed');

done();
