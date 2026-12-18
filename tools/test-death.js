// Tests for the death beat (js/death.js): in the Hunt, bug damage that takes his last heart starts about 1.6 s of lying on the floor
// (locked, unhurtable, the camera down and tipped, the world muffled, the chewing sound), skippable, then the usual respawn; the pile
// (js/remains.js) is dropped once, at the start. The test harness turns the beat off in every other test (death=off): these name death=on.
// Run:  node tools/test-death.js
'use strict';
process.env.TBH_ONLY = 'rig,models-,nav,audio,ai,carve,modes,ammo,traps,rifle,rocket,blueprint,house,death,remains';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&stalker=off&death=on', OFF = '?mode=hunt&noe&stalker=off';
const PRE = `
var NOE0 = NOE; NOE = () => { NOE0(); for (const k of pickups) k.taken = true; };
var spots = () => L.finds.filter(f => f.foot && !pointSolid(f.x, f.y, f.z));
var put = s => { p.x = s.x; p.y = s.y - 3; p.z = s.z; p.vx = p.vy = p.vz = 0; p.onGround = true; st(2); };
var arm = () => { p.weapons.push('rifle', 'blaster'); p.ammo.rifle = 7; p.ammo.blaster = 123; p.wi = p.weapons.indexOf('rifle'); };
var kill = (fx, fz) => { p.inv = 0; p.hp = 1; hurt(5, fx === undefined ? p.x + 1 : fx, fz === undefined ? p.z : fz); };
var far = (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
var drops = 0, d0 = Remains.drop; Remains.drop = function () { drops++; return d0.apply(this, arguments); };
var muffles = []; var m0 = Snd.muffle; Snd.muffle = function (on) { muffles.push(!!on); return m0.apply(this, arguments); };
var heard = []; var u0 = Snd.ui; Snd.ui = function (name) { heard.push(name); return u0.apply(this, arguments); };
var sec = n => st(Math.round(n * 60));
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);
const clean = v => v.err && !v.err.length;

T('the beat: dying to a bite starts it; he stays put, hearts empty, locked and unhurtable; the pile is dropped once, at the start; the camera sinks and tips; the world muffled; the chewing played', HUNT,
  `NOE(); arm(); put(spots()[3]); var at = { x: p.x, z: p.z }; var eye0 = EYE; kill(p.x + 5, p.z);
   var start = { on: Death.on, hp: p.hp, drops, piles: Remains.list.length, muffle: muffles.join(), eaten: heard.includes('eaten'), state };
   p.hp = 0; K.w = true; K.fire = true; sec(0.8); K.w = false; K.fire = false;
   var mid = { on: Death.on, moved: far(p, { x: at.x, y: p.y, z: at.z }), roll: +p.roll.toFixed(2), eye: +EYE.toFixed(2), pitch: +p.pitch.toFixed(2), hp: p.hp, msg: !!msg };
   p.inv = 0; hurt(5, p.x + 1, p.z); var hurtDuring = p.hp;
   return { eye0: +eye0.toFixed(1), start, mid, hurtDuring, drops, err: ERRORS };`,
  v => clean(v) && v.start.on && v.start.hp === 0 && v.start.drops === 1 && v.start.piles === 1 && v.start.muffle === 'true' && v.start.eaten && v.start.state === 'play'
    && v.mid.on && v.mid.moved < 0.5 && Math.abs(v.mid.roll) > 0.6 && v.mid.eye < 3 && v.mid.pitch < -0.1 && v.mid.hp === 0 && !v.mid.msg && v.hurtDuring === 0 && v.drops === 1);

T('the beat ends by itself after 1.6 s: fade to black, then the usual respawn (where the Hunt sends him, full hearts, standing, the view upright, the sound back, the notice said); the pile dropped once', HUNT,
  `NOE(); arm(); put(spots()[3]); var was = { x: p.x, y: p.y, z: p.z }; kill(); sec(1.5); var before = { on: Death.on, hp: p.hp, there: Math.hypot(p.x - was.x, p.z - was.z) < 1, dy: +(p.y - was.y).toFixed(2) };
   sec(0.3);
   return { before, on: Death.on, hp: p.hp === p.maxhp, left: far(p, was) > 100, back: !p.back, roll: p.roll, pitch: p.pitch, eye: +EYE.toFixed(1), muffle: muffles.join(), says: msg && msg.title, drops, piles: Remains.list.length, inv: p.inv > 0, err: ERRORS };`,
  v => clean(v) && v.before.on && v.before.hp === 0 && v.before.there && !v.on && v.hp && v.left && v.back && v.roll === 0 && v.pitch === 0 && v.eye === 5.2 && v.muffle === 'true,false' && v.says === 'SQUISHED' && v.drops === 1 && v.piles === 1 && v.inv);

T('a press of jump or fire skips to the fade, but only after 0.6 s; a fire button held from before the death is not a press; died again within a minute, only after 0.8 s', HUNT,
  `NOE(); arm(); put(spots()[3]); K.fire = true; kill(); sec(0.2); J.jump = true; st(1); var early = Death.on;
   sec(0.5); var held = Death.on; K.fire = false; st(1); K.fire = true; st(1); K.fire = false; sec(0.05); var gone = Death.t >= 1.3 && Death.on;
   sec(1); var after1 = { on: Death.on, again: Death.again };
   put(spots()[4]); kill(); var again = Death.again; sec(0.7); J.jump = true; st(1); var tooSoon = Death.t < 1.2;
   sec(0.15); J.jump = true; st(1); var skipped = Death.t >= 1.3;
   return { early, held, gone, after1, again, tooSoon, skipped, t: +Death.t.toFixed(2), err: ERRORS };`,
  v => clean(v) && v.early && v.held && v.gone && v.after1.on === false && v.again === true && v.tooSoon && v.skipped);

T('a skip ends the beat inside 0.35 s more', HUNT,
  `NOE(); arm(); put(spots()[3]); kill(); sec(0.7); J.jump = true; st(1); sec(0.4);
   return { on: Death.on, err: ERRORS };`,
  v => clean(v) && v.on === false);

T('the switch: with Death scene off (S.deathScene = false) a death is instant as ever: respawned at once, the pile dropped; the address option death=off the same', HUNT,
  `NOE(); arm(); put(spots()[3]); S.deathScene = false; kill(); var a = { on: Death.on, hp: p.hp === p.maxhp, says: msg && msg.title, drops }; S.deathScene = true;
   Death.off = true; put(spots()[4]); kill(); var b = { on: Death.on, drops }; Death.off = false;
   return { a, b, err: ERRORS };`,
  v => clean(v) && !v.a.on && v.a.hp && v.a.says === 'SQUISHED' && v.a.drops === 1 && !v.b.on && v.b.drops === 2);

T('a fall out of the house or from a height is no beat: die() with no cause respawns at once', HUNT,
  `NOE(); arm(); put(spots()[3]); p.y = KILLY - 20; st(2); var a = { on: Death.on, says: msg && msg.title };
   put(spots()[3]); setDifficulty('hard'); p.hp = 3; p.onGround = false; p.y += 300; for (var i = 0; i < 400 && !p.onGround; i++) st(1); st(3); setDifficulty('normal');
   return { a, on: Death.on, muffles: muffles.length, err: ERRORS };`,
  v => clean(v) && !v.a.on && !v.on && v.muffles === 0);

test('Waves and the Campaign have no beat: they end or respawn as ever', '?mode=waves&noe&death=on', PRE + `(() => {
  p.inv = 0; p.hp = 1; hurt(5, p.x + 1, p.z); st(2);
  return { on: Death.on, muffles: muffles.length, over: state, err: ERRORS };
})()`, v => clean(v) && !v.on && v.muffles === 0 && v.over === 'over');

T('the red edge and the fade are drawn without error, the chewing is a sound, the world can be muffled, the view tips with p.roll', HUNT,
  `NOE(); put(spots()[3]); kill(); sec(0.5);
   var calls = 0, c = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => { calls++; return { addColorStop() {} }; }, set: (t, k, v) => { t[k] = v; return true; } });
   fire('hud', c, 960, 540); var mid = calls; sec(1.4); var late = Death.on; stDraw(2);
   return { mid: mid > 3, late, names: Snd.names.includes('eaten'), muffle: typeof Snd.muffle, err: ERRORS };`,
  v => clean(v) && v.mid && v.names && v.muffle === 'function');

done();
