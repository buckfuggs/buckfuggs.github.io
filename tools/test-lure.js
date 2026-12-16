// Tests for js/lure.js: bottle caps to throw. A cap flies in an arc, clinks where it lands and is a noise there; the stalker
// goes to look at the cap, not at him; a huddle is not woken by it; caps are ammo, found and in packs, seldom left by kills.
// Run:  node tools/test-lure.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,ammo,rig,models-,nav,ai,kills,huddles,prowler,stealth,lure';
const { test, done } = require('./harness');
const Q = '?mode=hunt&noe&god&stalker=off&all';

const PRE = `
var heard = []; on('noise', (x, y, z, l) => heard.push([Math.round(x), Math.round(z), +l.toFixed(2)]));
var played = []; var at0 = Snd.at; Snd.at = (n, x, y, z, v, k) => { played.push(n); return at0(n, x, y, z, v, k); };
var inHand = () => { p.wi = p.weapons.indexOf('cap'); };
var start = (x, z, yaw) => { p.x = x || 576; p.y = 0; p.z = z || 252; p.vx = p.vy = p.vz = 0; p.yaw = yaw === undefined ? -Math.PI / 2 : yaw; p.pitch = 0; st(2); };
var throwOne = () => { K.fire = true; st(1); K.fire = false; return Lure.caps[Lure.caps.length - 1]; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const T = (name, q, body, ok) => test(name, q, run(body), ok);

T('a throw: one cap spent, it flies in an arc and lands about a metre off, a clink and one noise of 0.55 there, it lies 8 s and is gone', Q,
  `start(); inHand(); var had = p.ammo.cap; heard.length = 0; var c = throwOne(), top = 0, x0 = c.x, z0 = c.z; for (var i = 0; i < 180 && !c.rest; i++) { st(1); top = Math.max(top, c.y); }
   var far = Math.round(Math.hypot(c.x - x0, c.z - z0)), n = heard.filter(h => h[2] === 0.55), at = n[0] && Math.hypot(n[0][0] - c.x, n[0][1] - c.z) < 3;
   var clinks = played.filter(q => q === 'clink').length, left = had - p.ammo.cap; st(60 * 7); var still = Lure.caps.length; st(90);
   return { far, top: +top.toFixed(0), rest: c.rest, y: +c.y.toFixed(1), n: n.length, at, clinks, left, still, gone: Lure.caps.length, err: ERRORS };`,
  v => v.err.length === 0 && v.far > 70 && v.far < 170 && v.top > 8 && v.rest && v.y < 1 && v.n === 1 && v.at && v.clinks === 1 && v.left === 1 && v.still === 1 && v.gone === 0);

T('one every 0.7 s; none left: a dry click and no cap; thrown at a wall it clinks there and drops to the floor', Q,
  `start(); inHand(); K.fire = true; st(60); K.fire = false; var inSec = Lure.caps.length; p.ammo.cap = 0; st(60); var n0 = Lure.caps.length, dry0 = p.dryT; K.fire = true; st(2); K.fire = false; var dry = Lure.caps.length === n0 && p.dryT > (dry0 || -1);
   reset(); state = 'play'; start(576, 252, 0); inHand(); var h = raycast(p.x, p.y + EYE, p.z, 0, 0, -1, 400); heard.length = 0; var c = throwOne(); for (var i = 0; i < 240 && !c.rest; i++) st(1);
   return { inSec, dry, wall: h && Math.round(h.t), noiseAtWall: heard.length === 1 && Math.abs(heard[0][1] - (p.z - h.t)) < 4, rest: c.rest, y: +c.y.toFixed(1), err: ERRORS };`,
  v => v.err.length === 0 && v.inSec === 2 && v.dry && (v.wall > 110 || (v.noiseAtWall && v.rest && v.y < 2)));

T('the stalker hears the cap land and goes to look at the cap, not at him; it is told once as IT HEARD THE CAP', Q.replace('stalker=off', 'stalker=longone'),
  `var e = Prowler.bug, a = e.ai; a.hunger = 9999; AI.dark = true; p.torch = false; start(); inHand(); st(4);
   var c = throwOne(); for (var i = 0; i < 240 && !c.hit; i++) st(1); var s = Nav.nearest(c.x - 100, 2, c.z, 80, 2); e.x = s.x; e.y = s.y; e.z = s.z; e.up = s.up.slice(); e.nv = null; Nav.attach(e); st(30);
   var c2 = throwOne(), ms = [e.mood]; for (var i = 0; i < 400 && e.mood !== 'search'; i++) { st(1); if (ms[ms.length - 1] !== e.mood) ms.push(e.mood); }
   var k = a.know; return { ms, by: k && k.by, toCap: k && Math.round(Math.hypot(k.x - c2.x, k.z - c2.z)), fromHim: k && Math.round(Math.hypot(k.x - p.x, k.z - p.z)), lured: Stealth.told.lured === true, heardYou: !!Stealth.told.heard, hp: p.hp === p.maxhp, err: ERRORS };`,
  v => v.err.length === 0 && v.ms.join() === 'roam,alert,investigate,search' && v.by === 'lure' && v.toCap < 5 && v.fromHim > 60 && v.lured && !v.heardYou && v.hp);

T('a cap does not wake a huddle it lands beside; another noise as loud does', Q + '&huddles=all',
  `var hd = Huddles.list[0], w = hd.h.way, o = w[w.length - 1], m = w[0]; start(o[0], o[2]); p.y = o[1]; st(2); var awake = () => Huddles.list.filter(h => h.awake).length, a0 = awake();
   Lure.landing = true; fire('noise', m[0], m[1], m[2], Lure.tune.noise); Lure.landing = false; st(2); var cap = awake() - a0;
   fire('noise', m[0], m[1], m[2], Lure.tune.noise); st(2); var other = awake() - a0;
   return { cap, other, err: ERRORS };`,
  v => v.err.length === 0 && v.cap === 0 && v.other >= 1);

T('caps are ammo: the find comes with 6, a pack gives 4, 12 at most; out of pins the hand does not go to the caps; a kill seldom leaves caps', '?mode=hunt&noe&god&stalker=off',
  `var f = pickups.find(k => k.kind === 'cap' && k.find), tier = GAME.tune.finds.tier.cap; f.take(f); var got = p.ammo.cap, has = p.weapons.includes('cap'), hand = p.weapons[p.wi];
   var pk = Ammo.pack('cap', p.x, p.y, p.z); pk.take(pk); var more = p.ammo.cap; pk.take(pk); pk.take(pk); var top = p.ammo.cap;
   p.weapons = ['hands', 'rifle', 'cap']; p.ammo.rifle = 0; p.wi = 1; fire('dry', 'rifle'); var after = p.weapons[p.wi];
   p.weapons = ['hands', 'cap']; p.wi = 0; p.ammo.cap = 0; var r = Math.random; Math.random = () => 0.5; var n0 = pickups.length;
   for (var i = 0; i < 6; i++) { var e = AI.spawn('roach', p.x - 40, 0, p.z); dmgEnemy(e, 99); st(2); } var none = pickups.filter(k => k.ammo && k.loot).length;
   Math.random = () => 0.05; var e2 = AI.spawn('roach', p.x - 40, 0, p.z); dmgEnemy(e2, 99); st(2); var some = pickups.filter(k => k.ammo && k.loot && k.of === 'cap').length; Math.random = r;
   return { tier, got, has, hand, more, top, after, none, some, said: msg && msg.title, err: ERRORS };`,
  v => v.err.length === 0 && v.tier === 1 && v.got === 6 && v.has && v.hand === 'cap' && v.more === 10 && v.top === 12 && v.after === 'hands' && v.none === 0 && v.some === 1 && v.said === 'BOTTLE CAPS');

T('it draws: in the hand, flying, lying, as a find and as a pack', Q,
  `start(); inHand(); stDraw(2); throwOne(); stDraw(20); pickups.push(Ammo.pack('cap', p.x, p.y + 3, p.z - 30)); pickups.push({ kind: 'cap', x: p.x + 10, y: p.y + 3, z: p.z - 30, taken: false, take() {} }); stDraw(70);
   return { models: !!(PICKMODELS.cap && PICKMODELS['ammo-cap']), caps: Lure.caps.length, err: ERRORS };`,
  v => v.err.length === 0 && v.models && v.caps === 1);

done();
