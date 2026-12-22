// Tests for the workshop's things for the Use key in the Deathmatch (levels/workshop-use.js; the engine: js/usables.js, the checks
// every arena's table gets: tools/use-kit.js).
// Run:  node tools/test-use-workshop.js
'use strict';
const { arena } = require('./use-kit');
const K = arena('workshop', {
  count: 7,
  prey: { vac: [284, 0, 246], cart: [460, 0, 228], board: [600, 43, 386], paint: [100, 0, 37], lid: [122, 70.6, 300] },
  hear: ['paint'],
  key: { cart: [611, 0, 227.5, -90, 0], organ: [56, 0, 267, -90, 50], paint: [112, 197, 12, -90, 0] }
});
const near = (a, b, d) => Math.abs(a - b) <= d;
// free: nothing solid where a body is; walked: he can still walk off some way or other from where he is; him: put there and settled
const MINE = `
var free = b => !near(b.x - b.r, b.y, b.z - b.r, b.x + b.r, b.y + b.h, b.z + b.r).some(q => overlap({ x: b.x, y: b.y + 0.05, z: b.z, r: b.r - 0.05, h: b.h - 0.1 }, q));
var walks = () => { var o = [p.x, p.y, p.z], far = 0; for (const a of [0, 90, 180, 270]) { put(o[0], o[1], o[2]); deg(a); walk(40); far = Math.max(far, Math.hypot(p.x - o[0], p.z - o[2])); } put(o[0], o[1], o[2]); return Math.round(far); };
var him = (x, y, z) => { again(); enemies = []; put(x, y, z); };
var lands = max => { var top = p.y, f = 0; st(3); for (; f < (max || 400) && !p.onGround; f++) { st(1); top = Math.max(top, p.y); } st(10); var hp = p.hp; return { at: [p.x, p.y, p.z].map(Math.round), top: Math.round(top), free: free(p), walks: walks(), hp }; };
// an exterminator with nothing in its head, set somewhere (it falls and is thrown as ever)
BRAINS.limp = (e, dt) => Bots.move(e, { yaw: e.yaw, tap: {} }, dt);
var dummy = (x, y, z) => { reset(); state = 'play'; st(2); quiet(); MODES.deathmatch.safe = 0; var [e] = keep(1); e.brain = 'limp'; setB(e, [x, y, z]); e.onGround = true; return e; };
`;
const test = (name, body, ok) => K.test(name, MINE + body, ok);

test('the power strip: the lamp, the printer and the screens go dark for a while and come back, and it takes a rest', `
  him(316, 0, 15); var t = Use.thing('powerstrip'), lit = R.dim, did = Use.act('powerstrip'); st(2); var dim = R.dim, again2 = Use.act('powerstrip'); sec(t.secs + 1); var back = R.dim, soon = Use.act('powerstrip'); sec(t.cd - t.secs); var later = Use.act('powerstrip');
  return { lit, did, dim, again2, back, soon, later, panels: t.panels.length, err: ERRORS };`,
  v => v.lit === 1 && v.did && v.dim < 0.1 && !v.again2 && v.back === 1 && !v.soon && v.later && v.panels === 11);

test('the shop vac draws him in at the hose from all round and blows him onto the piano\'s keys, unhurt, where he can walk off, and an exterminator the same way; one who keeps clear of the hose is let be', `
  var out = []; for (const a of [[262, 0, 250], [285, 0, 262], [252, 0, 235]]) { him(a[0], a[1], a[2]); Use.act('vac'); for (var f = 0; f < 240 && p.y < 40; f++) st(1); out.push(lands()); }
  him(320, 0, 250); Use.act('vac'); sec(3); var a = pos(); var e = dummy(265, 0, 250); p.x = 600; p.z = 600; Use.act('vac'); for (var f = 0; f < 400; f++) { st(1); if (e.y > 60 && e.onGround) break; }
  return { out, a, e: [e.x, e.y, e.z].map(Math.round), free: free(e), err: ERRORS };`,
  v => v.out.every(o => o.at[0] > 115 && o.at[0] < 130 && near(o.at[1], 69.5, 2) && o.free && o.walks > 8 && o.hp === 8) && v.a.x === 320 && v.e[0] > 114 && v.e[0] < 130 && v.e[1] > 66 && v.free);

test('the cart rolls with whoever is on its top or its shelves, and what lies there, and back, and leaves who stands under it; no one is hurt by the ride', `
  var out = []; for (const a of [[540, 91, 275], [535, 15.1, 229], [560, 0, 256]]) { him(a[0], a[1], a[2]); var y = p.y; Use.act('cart'); sec(1.3); var m = pos(), f1 = free(p); Use.act('cart'); sec(1.3); out.push({ y: +y.toFixed(1), m, b: pos(), free: f1 && free(p), s: Use.state('cart') }); }
  again(); var k = { kind: 'health', x: 540, y: 94, z: 270 }; pickups.push(k); Use.act('cart'); sec(1.3); var x1 = k.x, k2 = { kind: 'health', x: 540, y: 94, z: 250 }; pickups.push(k2); st(2); var x2 = k2.x; Use.act('cart'); sec(1.3);
  return { out, x1, x2, x3: k.x, x4: k2.x, err: ERRORS };`,
  v => v.out.every((o, i) => near(o.m.y, o.y, 0.3) && near(o.b.y, o.y, 0.3) && near(o.m.x, [440, 435, 560][i], 1) && near(o.b.x, [540, 535, 560][i], 1) && o.free && o.m.hp === 8 && o.b.hp === 8 && o.s === 0) && v.x1 === 440 && v.x2 === 440 && v.x3 === 540 && v.x4 === 540);

test('its legs run into him and an exterminator and push them along; the shelves pass over; rolled, it stands in the way where it is and not where it was', `
  him(460, 0, 228); Use.act('cart'); sec(1.3); var a = pos(), fa = free(p);
  him(460, 0, 256); Use.act('cart'); sec(1.3); var u = pos();
  put(409, 0, 227.5); deg(90, 0); J.use = true; st(1); J.use = false; sec(1.3); var key = Use.state('cart');
  Use.act('cart'); sec(1.3); put(415.5, 0, 215); deg(180); walk(40); var leg = pos(); put(600, 0, 222); deg(180); walk(120); var gone2 = pos();
  var e = dummy(470, 0, 286), h0 = e.hp; p.x = 100; p.z = 600; Use.act('cart'); sec(1.3); var b = [e.x, e.y, e.z].map(Math.round), h = h0 - e.hp;
  return { a, fa, u, key, leg, gone2, b, h, fb: free(e), err: ERRORS };`,
  v => v.a.x < 415 && v.a.hp === 6 && v.fa && v.u.hp === 8 && v.key === 0 && v.leg.z < 226 && v.gone2.z > 260 && v.b[0] < 415 && v.h === 8 && v.fb);

test('a pack that comes back while the lid is down lies on the lid, and on the keys again once it is up', `
  again(); enemies = []; himAt(300, 0, 500); var lid = Use.act('lid'); st(5); var k = { kind: 'ammo', gun: 'spray', x: 122, y: 72, z: 230, taken: false }; pickups.push(k); st(3); var y = k.y, inIt = Use.inSolid(k.x, k.y + 0.5, k.z); sec(16);
  return { lid, y, inIt, s: Use.state('lid'), y2: k.y, in2: Use.inSolid(k.x, k.y + 0.5, k.z), err: ERRORS };`,
  v => v.lid && v.y > 73.9 && v.y < 78 && !v.inIt && v.s === 0 && v.y2 < 74 && !v.in2);

test('the board kicked flat: whoever is on it comes down with it, hurt and free to walk; it is no way up till it is stood up again', `
  var up = () => { put(548, 0, 386); deg(90); walk(260); return pos(); }; again(); enemies = []; var before = up();
  him(600, 43, 386); Use.act('board'); st(60); var on = pos(), f = free(p), w = walks(), hp = on.hp, t = up(); put(300, 0, 500); sec(Use.thing('board').back); var s = Use.state('board'), after = up();
  return { before, on, f, w, t, s, after, err: ERRORS };`,
  v => v.before.y > 78 && near(v.on.y, 2, 0.5) && v.on.hp === 6 && v.f && v.w > 8 && v.t.y < 5 && v.s === 0 && v.after.y > 78);

test('with the board down the shelf is still got up to and down from: the bots\' map has ways, and the drop costs a heart, no more', `
  again(); var f = Ways.near(471, 0, 330), at = [[647, 81, 224], [667, 81, 399]].map(q => Ways.near(q[0], q[1], q[2])); Use.act('board'); st(2); var r = at.map(i => [!!Ways.route(f, i), !!Ways.route(i, f)]).flat();
  put(642, 81, 386); deg(-90); walk(30); st(120); return { r, shut: Object.keys(Ways.shut).length, down: pos(), free: free(p), err: ERRORS };`,
  v => v.r.every(x => x) && v.shut > 0 && v.down.y < 3 && v.down.hp >= 7 && v.free);

test('an exterminator backing off up on the shelf kicks the board flat behind it, with him down on the floor after it', `
  var [e] = keep(1), s = job('board').spots[0], f = 0; quiet(); setB(e, s);
  for (; f < 300 && Use.state('board') === 0; f++) { himAt(560, 0, 340); e.hp = 4; e.flee = time; e.hurtBy = { who: p, t: time }; e.x = s[0]; e.z = s[2]; e.vx = e.vz = 0; st(1); }
  return { state: Use.state('board'), secs: +(f / 60).toFixed(1), err: ERRORS };`,
  v => v.state === 2);

test('the paint can hits him and an exterminator at the foot of the wall, and they can walk away; the frag is his who shoved it', `
  him(100, 0, 37); Use.act('paint'); sec(1.5); var a = pos(), fa = free(p), w = walks(), box = L.boxes.some(b => b.y0 < 0.1 && Math.abs(b.y1 - 30) < 0.1 && b.x0 > 95 && b.x1 < 105 && b.z0 > 30 && b.z1 < 42);
  var e = dummy(100, 0, 38), h0 = e.hp; himAt(112, 197, 14); Use.act('paint'); sec(1.5); var h = h0 - e.hp, fe = free(e);
  var d = dummy(100, 0, 38), n0 = G().you.frags; d.hp = 5; himAt(112, 197, 14); Use.act('paint'); sec(1.5);
  return { a, fa, w, box, h, fe, frag: G().you.frags - n0, err: ERRORS };`,
  v => v.a.y < 1 && v.a.hp > 0 && v.a.hp < 4 && v.fa && v.w > 8 && v.box && v.h === 22 && v.fe && v.frag === 1);

test('the fallboard slammed: whoever is on the keys is hurt and knocked to the floor, on the white keys or the black; the frag is his', `
  var out = []; for (const a of [[122, 70.5, 300], [117.2, 70.5, 240], [127, 68.5, 350]]) { him(a[0], a[1], a[2]); Use.act('lid'); out.push(lands()); }
  var e = dummy(122, 70.5, 300), h0 = e.hp; himAt(122, 80, 360.5); Use.act('lid'); sec(1.5); var h = h0 - e.hp, b = [e.x, e.y, e.z].map(Math.round), fe = free(e), me = pos();
  var d = dummy(122, 70.5, 300), n0 = G().you.frags; d.hp = 5; himAt(122, 80, 360.5); Use.act('lid'); sec(1.5);
  return { out, h, b, fe, me, frag: G().you.frags - n0, err: ERRORS };`,
  v => v.out.every(o => o.at[1] === 0 && o.at[0] > 130 && o.free && o.walks > 8 && o.hp > 3 && o.hp < 6) && v.h === 14 && v.b[1] === 0 && v.fe && v.me.hp === 8 && near(v.me.y, 80, 0.5) && v.frag === 1);

test('shut, the keys are silent and the lid is stood on; a low chord as it slams; opened, the keys play as before; it waits to be opened while someone stands against the piano on it', `
  var notes = [], n = Snd.note; Snd.note = (x, y, z, hz) => notes.push(hz);
  him(122, 90, 300); st(40); var played = notes.length; notes.length = 0;
  put(300, 0, 500); Use.act('lid'); var low = notes.length && Math.max(...notes) < 100 ? notes.length : 0; notes.length = 0;
  put(122, 80, 300); st(40); var on = pos(), shut = notes.length; put(300, 0, 500); sec(Use.thing('lid').back + 1); var s = Use.state('lid'); put(122, 90, 300); st(40); var b = pos(), open = notes.length; Snd.note = n;
  him(300, 0, 500); Use.act('lid'); put(116.6, 74.1, 300); sec(Use.thing('lid').back + 1); var held = Use.state('lid'), h = pos(); put(300, 0, 500); sec(4);
  return { played, low, on, shut, s, b, open, held, h, after: Use.state('lid'), err: ERRORS };`,
  v => v.played > 0 && v.low === 5 && near(v.on.y, 74, 0.3) && v.shut === 0 && v.s === 0 && v.b.y < 71 && v.open > 0 && v.held === 2 && v.h.hp === 8 && v.after === 0);

test('the treadles blow whoever is in the gap up onto the piano, unhurt, from the floor or the treadles, holding forward or not; one beside the gap, on the organ or in front of the piano, is let be', `
  var out = []; for (const a of [[56, 0, 292], [56, 0, 235], [56, 0, 348], [50, 10.6, 267], [50, 10.6, 316]]) for (const w of [false, true]) { him(a[0], a[1], a[2]); deg(90); Use.act('organ'); K.w = w; st(80); K.w = false; out.push(lands()); }
  var e = dummy(56, 0, 280); p.x = 300; p.z = 500; Use.act('organ'); for (var f = 0; f < 300; f++) { st(1); if (f > 20 && e.onGround) break; }
  var by = []; for (const a of [[130, 0, 290], [56, 0, 215], [36, 80.1, 300]]) { him(a[0], a[1], a[2]); var y = p.y; Use.act('organ'); st(20); by.push(Math.round(p.y - y)); }
  return { by, out: out.map(o => [o.at.join(), o.top, o.free, o.walks, o.hp].join(' ')), ok: out.every(o => o.at[0] > 60 && o.at[1] > 157 && o.at[1] < 182 && o.free && o.walks > 8 && o.hp === 8), e: [e.x, e.y, e.z].map(Math.round), fe: free(e), err: ERRORS };`,
  v => v.ok && v.e[1] > 157 && v.e[0] > 60 && v.fe && v.by.every(d => Math.abs(d) <= 1));

K.done();
