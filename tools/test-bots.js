// Tests for the Deathmatch's exterminators as bodies (js/bots.js, js/models-buck.js): each one moves with the player's own
// movement code (updPlayer, through Bots.move) along the bots' map, comes back on the map after a fall, is drawn without errors
// in every pose; only a Pin Rifle shot in the head kills one at once (Greg 12-18: "a good headshot with the pin rifle"), and a
// dead one leaves no ichor or shell.
// Run:  node tools/test-bots.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch&god&all';
const clean = v => v.err && !v.err.length;

// helpers that run inside the page: hold the three still where they are put, him facing one of them
const PRE = `
Rifle.tune.spread = 0; BRAINS.still = () => {};
var bots = () => enemies.filter(e => e.bot && !e.dead);
var hold = (e, x, z) => { e.brain = 'still'; Object.assign(e, body(x, 0, z, 0)); e.body = true; e.weapon = 'scatter'; e.ph = 0; return e; };
var face = (e, x, z) => { for (const o of bots()) if (o !== e) hold(o, 30 + o.bot.name.length, 30); hold(e, x, z); p.x = x; p.y = 0; p.z = z + 50; p.vx = p.vy = p.vz = 0; p.inv = 99; st(2); };
var aimAt = (e, h) => { const dx = e.x - p.x, dy = e.y + h - (p.y + EYE), dz = e.z - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
var rifle = () => { p.wi = p.weapons.indexOf('rifle'); st(1); };
var shot = () => { K.fire = true; st(1); K.fire = false; st(Math.ceil(Rifle.tune.cd * 60) + 1); };
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);

T('a minute of play: each exterminator is a body with the player\'s movement fields, walks the bots\' map with updPlayer (moves a good way, never stuck for long), no errors',
  DM, `
  var last = new Map(), went = new Map(), still = new Map(), most = 0;
  for (var f = 0; f < 3600; f++) {
    st(1);
    for (var e of bots()) {
      var l = last.get(e) || [e.x, e.z], d = Math.hypot(e.x - l[0], e.z - l[1]);
      went.set(e, (went.get(e) || 0) + Math.min(d, 5)); last.set(e, [e.x, e.z]);
      var s = d < 0.05 ? (still.get(e) || 0) + 1 : 0; still.set(e, s); most = Math.max(most, s);
    }
  }
  var bs = bots();
  return { n: bs.length, body: bs.every(e => e.body && e.r === 1.5 && e.h === 6 && 'cling' in e && 'mantle' in e && e.gloves), went: bs.map(e => Math.round(went.get(e) || 0)),
    still: (most / 60).toFixed(1), err: ERRORS };`,
  v => clean(v) && v.n === 3 && v.body && v.went.every(d => d > 600) && v.still < 8);

T('one that falls out of the world comes back at a place on the map, standing',
  DM, `st(30); var e = bots()[0]; e.y = -500; e.vy = -50; st(5);
  var n = Ways.near(e.x, e.y, e.z), at = Ways.nodes[n];
  return { y: Math.round(e.y), near: Math.round(Math.hypot(at[0] - e.x, at[2] - e.z)), fell: !!e.fell, err: ERRORS };`,
  v => clean(v) && v.y > -20 && v.near < 30 && !v.fell);

T('the Pin Rifle in the head kills at once (HEADSHOT over the crosshair, his frag); in the body it takes 12 of 32; nothing else kills with one hit',
  DM, `var e = bots()[0]; face(e, 150, 250); rifle();
  aimAt(e, 3.4); shot(); var body = { hp: e.hp, dead: !!e.dead };
  aimAt(e, 5.5); shot(); var head = { dead: !!e.dead, tags: Shots.last ? Shots.last.tags.join(' + ') : '', frags: GAME.game.you.frags };
  return { body, head, rocket: Rocket.tune.dmg[0], punch: Hands.tune.poison.dmg, hp: MODES.deathmatch.tune.hp, err: ERRORS };`,
  v => clean(v) && v.body.hp === 20 && !v.body.dead && v.head.dead && /HEADSHOT/.test(v.head.tags) && v.head.frags === 1
    && v.rocket < v.hp && v.punch < v.hp);

T('a dead exterminator leaves no ichor splat or shell chips, and is not pinned to the wall',
  DM, `var e = bots()[0]; face(e, 150, 250); rifle(); var s0 = Kills.splats.length, c0 = Kills.chips.length;
  aimAt(e, 5.5); shot();
  return { dead: !!e.dead, splats: Kills.splats.length - s0, chips: Kills.chips.length - c0, pinned: !!e.pinned, stay: e.stay, err: ERRORS };`,
  v => clean(v) && v.dead && v.splats === 0 && v.chips === 0 && !v.pinned && v.stay === 0);

T('the model draws without errors in every pose (standing, walking, running, crouched, in the air, climbing, dead), for each of the three',
  DM, `var e = bots()[0]; face(e, 150, 250);
  var poses = [o => {}, o => { o.moving = true; o.speed = 40; }, o => { o.moving = true; o.speed = 90; o.run = true; }, o => { o.creep = true; o.moving = true; o.speed = 20; },
    o => { o.ground = false; o.onGround = false; }, o => { o.cling = { nx: 0, nz: 1 }; }];
  var n = 0;
  for (var o of bots()) for (var set of poses) { hold(o, o.x, o.z); set(o); o.ph = 0.3; stDraw(3); n++; }
  rifle(); aimAt(e, 5.5); shot(); stDraw(60);
  return { n, model: typeof MODELS.exterminator, err: ERRORS };`,
  v => clean(v) && v.model === 'object' && v.n === 18);

done();
