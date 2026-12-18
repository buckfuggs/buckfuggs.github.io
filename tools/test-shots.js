// Tests for sweet shots (js/shots.js): a great kill gets its name over the crosshair, and points in the Hunt and Waves.
// Run:  node tools/test-shots.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,kills,shots,rifle,rig,models-,carve';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&god&all';

// helpers that run inside the page, in front of each test's own code: he stands in the hall facing west, as tools/test-kills.js
// stands him, at x 576, or further east (the hall is open west from x 902 to its end wall at x 269)
const PRE = `
Rifle.tune.spread = 0;
var X = 576, stand = x => { X = x || 576; enemies.length = 0; corpses.length = 0; Shots.last = null; Shots.all.length = 0; p.x = X; p.y = 0; p.z = 252; p.vx = p.vy = p.vz = 0; p.zoom = 1; K.hook = false; deg(-90, 0); st(2); };
var bug = (type, ahead, y) => { const e = spawn(type, X - ahead, y || 0, 252, { brain: 'pose', yaw: 0 }); e.aware = true; e.vx = e.vy = e.vz = 0; return e; };
var wall = x => { const b = { x0: x - 10, y0: 0, z0: 230, x1: x, y1: 60, z1: 275, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(b); return b; };
var rifle = () => { p.wi = p.weapons.indexOf('rifle'); st(1); };
var scope = () => { K.hook = true; st(40); };
var aimAt = q => { const m = q.type ? mid(q) : q, dx = m[0] - p.x, dy = m[1] - (p.y + EYE), dz = m[2] - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
var shot = () => { K.fire = true; st(1); K.fire = false; st(Math.ceil(Rifle.tune.cd * 60) + 1); };
var score0 = () => GAME.game.pts;
var sweet = () => Shots.last && { n: Shots.last.n, tags: Shots.last.tags.join(' + '), pts: Shots.last.pts, tier: Shots.last.tier };
// what the callout writes (fillText) when the HUD is drawn, on a stand-in canvas
var hudTexts = () => { const out = []; const c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'fillText' ? (s => out.push(String(s))) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 1280, 720); return out; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('a long shot through the scope: LONG SHOT with the distance in feet, worth more than a plain kill, added to the score; a close kill is just a kill', HUNT, run(`
  stand(); rifle(); let e = bug('roach', 100); st(2); aimAt(e); let p0 = score0(); shot();
  const near = { dead: !!e.dead, shot: sweet(), gain: score0() - p0 };
  stand(880); rifle(); scope(); e = bug('roach', 320); st(2); aimAt(e); p0 = score0(); shot();
  return { near, far: { dead: !!e.dead, shot: sweet(), gain: score0() - p0 }, err: ERRORS };`),
  v => clean(v) && v.near.dead && v.near.shot === null && v.near.gain > 0
    && v.far.dead && /^LONG SHOT 1[01] FT$/.test(v.far.shot.tags) && v.far.shot.n >= 35 && v.far.shot.n % 5 === 0 && v.far.gain === v.near.gain + v.far.shot.n && v.far.shot.pts);

test('the same long shot from the hip is a NO-SCOPE as well, worth half again', HUNT, run(`
  stand(880); rifle(); scope(); let e = bug('roach', 320); st(2); aimAt(e); shot(); const scoped = sweet();
  stand(880); rifle(); e = bug('roach', 320); st(2); aimAt(e); shot();
  return { scoped, hip: sweet(), err: ERRORS };`),
  v => clean(v) && v.hip && /LONG SHOT .* \+ NO-SCOPE$/.test(v.hip.tags) && Math.abs(v.hip.n - v.scoped.n * 1.5) <= 5);

test('a fly shot out of the air from 2 m: WINGSHOT; one hovering asleep (at a lamp) is not, nor a bug asleep in a huddle or held on glue', HUNT, run(`
  const one = (type, ahead, y, set) => { stand(880); rifle(); scope(); const e = bug(type, ahead, y); if (set) set(e); st(2); aimAt(e); shot(); return { dead: !!e.dead, shot: sweet() }; };
  return { wing: one('fly', 200, 4), hover: one('fly', 300, 4, e => { e.aware = false; }), hoverAi: one('moth', 300, 4, e => { e.ai = { awake: false }; }),
    huddle: one('roach', 320, 0, e => { e.huddled = true; e.run = null; }), glued: one('roach', 320, 0, e => { e.glued = {}; }), err: ERRORS };`),
  v => clean(v) && v.wing.dead && v.wing.shot && v.wing.shot.tags === 'WINGSHOT' && v.wing.shot.n === 50
    && ['hover', 'hoverAi', 'huddle', 'glued'].every(k => v[k].dead && v[k].shot === null));

test('carried onto a wall by the pin: PINNED doubles it; a bug crawling on its own wall (no carry) is no PINNED', HUNT, run(`
  stand(880); rifle(); scope(); let w = wall(880 - 320 - 25); let e = bug('roach', 320); st(2); aimAt(e); shot();
  const carried = { pinned: !!e.pinned, carried: e.carried, shot: sweet() }; removeBox(w);
  stand(); rifle(); scope(); w = wall(576 - 120 - 2); e = bug('roach', 120); st(2); aimAt(e); shot();
  const close = { pinned: !!e.pinned, carried: e.carried, shot: sweet() }; removeBox(w);
  return { carried, close, err: ERRORS };`),
  v => clean(v) && v.carried.pinned && v.carried.carried >= 10 && /^LONG SHOT .* \+ PINNED$/.test(v.carried.shot.tags)
    && v.close.pinned && v.close.carried < 10 && v.close.shot === null);

test('a bug killed in the air (leaping): MID-AIR; a shot of his own in a jump: JUMP SHOT doubles it', HUNT, run(`
  stand(); rifle(); let e = bug('spider', 80, 3); e.leap = 1; e.ground = false; st(1); aimAt(e); shot(); const air = sweet();
  stand(880); rifle(); scope(); e = bug('roach', 320); st(2); aimAt(e); const flat = (shot(), sweet());
  stand(880); rifle(); scope(); e = bug('roach', 320); st(2); p.y = 30; p.vy = 0; p.onGround = false; aimAt(e); K.fire = true; st(1); K.fire = false; st(40);
  return { air, flat, jump: sweet(), err: ERRORS };`),
  v => clean(v) && v.air && v.air.tags === 'MID-AIR' && v.air.n === 50 && v.jump && /^LONG SHOT .* \+ JUMP SHOT$/.test(v.jump.tags) && Math.abs(v.jump.n - 2 * v.flat.n) <= 5);

test('three killed by one blast: TRIPLE KILL; the same three asleep in a huddle: nothing', HUNT, run(`
  const blast = sleep => { stand(); const es = [bug('roach', 60), bug('roach', 64), bug('ant', 62)]; es[1].z += 3; es[2].z -= 3; if (sleep) for (const e of es) { e.huddled = true; e.run = null; } st(2);
    explode(576 - 62, 1.5, 252); st(3); return { dead: es.filter(e => e.dead).length, shot: sweet() }; };
  return { awake: blast(false), asleep: blast(true), err: ERRORS };`),
  v => clean(v) && v.awake.dead === 3 && v.awake.shot && v.awake.shot.tags === 'TRIPLE KILL' && v.awake.shot.n === 150 && v.asleep.dead === 3 && v.asleep.shot === null);

test('five killed by one blast: MULTI KILL x5, worth the lot times three at most (375, not 500)', HUNT, run(`
  stand(); const es = [0, 1, 2, 3, 4].map(i => { const e = bug('ant', 60 + (i % 3) * 2); e.z += (i - 2) * 2; return e; }); st(2);
  explode(576 - 62, 1, 252); st(3);
  return { dead: es.filter(e => e.dead).length, shot: sweet(), err: ERRORS };`),
  v => clean(v) && v.dead === 5 && v.shot && v.shot.tags === 'MULTI KILL x5' && v.shot.n === 375);

test('a bug frozen with Canned Air and shot from 3 m: it shatters, and that is no sweet shot (it was held)', HUNT, run(`
  stand(880); rifle(); scope(); const e = bug('roach', 320); st(2); CanAir.freeze(e); st(2); aimAt(e); shot();
  return { dead: !!e.dead, shattered: !!e.shattered, shot: sweet(), err: ERRORS };`),
  v => clean(v) && v.dead && v.shattered && v.shot === null, { only: 'house,modes,audio,kills,shots,rifle,canair,rig,models-,carve' });

test('a sweet shot in the step the game ends counts for nothing (the score is already settled)', HUNT, run(`
  stand(880); rifle(); scope(); const e = bug('roach', 320); st(2); aimAt(e); K.fire = true; st(1); K.fire = false;
  const p0 = score0(); state = 'win'; st(5);
  return { dead: !!e.dead, shot: sweet(), gain: score0() - p0, err: ERRORS };`),
  v => clean(v) && v.dead && v.shot === null && v.gain === 0);

test('a stomp after a fall of 80 cm: DEATH FROM ABOVE (no JUMP SHOT for it); a stomp from a hop is not', HUNT, run(`
  const drop = h => { stand(); const e = bug('roach', 0); st(1); p.y = h; p.vy = 0; p.onGround = false; for (let i = 0; i < 120 && !e.dead; i++) st(1); st(2); return { dead: !!e.dead, shot: sweet() }; };
  return { high: drop(80), hop: drop(12), err: ERRORS };`),
  v => clean(v) && v.high.dead && v.high.shot && v.high.shot.tags === 'DEATH FROM ABOVE' && v.high.shot.n === 50 && v.hop.shot === null);

test('the thousand-point shot: a fly pinned to the wall from 6 m, from the hip, in a jump', HUNT, run(`
  stand(880); rifle(); const w = wall(269), e = bug('fly', 595, 4);      // (16 cm off a wall)
  st(2); p.y = 30; p.vy = 0; p.onGround = false; aimAt(e); K.fire = true; st(1); K.fire = false; st(40); removeBox(w);
  return { dead: !!e.dead, pinned: !!e.pinned, shot: sweet(), err: ERRORS };`),
  v => clean(v) && v.dead && v.shot && v.shot.n >= 1000 && v.shot.tier === 3 && ['LONG SHOT', 'WINGSHOT', 'PINNED', 'NO-SCOPE', 'JUMP SHOT'].every(t => v.shot.tags.includes(t)));

test('a kill not his (a trap, the bomb: nothing struck it; or a trap finishing one he hit that step) is no sweet shot, however far', HUNT, run(`
  stand(); const e = bug('roach', 400); st(2); dmgEnemy(e, 99); st(3);
  const none = { dead: !!e.dead, shot: sweet() };
  stand(880); const w = bug('roach', 320); st(2); w.struck = [...mid(w), time]; Hit.by = 'wire'; dmgEnemy(w, 99); st(3);
  const wire = { dead: !!w.dead, shot: sweet() };
  stand(880); const r = bug('roach', 320); st(2); r.struck = [...mid(r), time]; Hit.by = 'rifle'; dmgEnemy(r, 99); st(3);
  return { none, wire, his: sweet(), err: ERRORS };`),
  v => clean(v) && v.none.dead && v.none.shot === null && v.wire.dead && v.wire.shot === null && v.his && /^LONG SHOT/.test(v.his.tags));

test('the callout: over the crosshair, the names and the points, while it holds; gone a couple of seconds on', HUNT, run(`
  stand(880); rifle(); scope(); const e = bug('roach', 320); st(2); aimAt(e); K.fire = true; st(1); K.fire = false; st(5);
  const L = Shots.last, now = hudTexts(); st(60 * 3); const later = hudTexts();
  return { name: now.some(s => /^LONG SHOT \\d+ FT$/.test(s)), num: now.includes('+' + L.n), gone: !later.includes('+' + L.n) && !later.some(s => /^LONG SHOT \\d+ FT$/.test(s)), err: ERRORS };`),
  v => clean(v) && v.name && v.num && v.gone);

test('Waves: a sweet shot adds its points to the score', '?mode=waves&noe&god&all', run(`
  stand(); rifle(); let e = bug('roach', 100); st(2); aimAt(e); let s0 = GAME.game.score; shot(); const plain = GAME.game.score - s0;
  stand(880); rifle(); scope(); e = bug('roach', 320); st(2); aimAt(e); s0 = GAME.game.score; shot();
  return { plain, gain: GAME.game.score - s0, shot: sweet(), err: ERRORS };`),
  v => clean(v) && v.shot && v.shot.pts && v.plain > 0 && v.gain === v.plain + v.shot.n);

test('the Campaign: the name, no points (it keeps no score)', '?god&all', run(`
  enemies.length = 0; Shots.last = null;
  const e = spawn('roach', p.x + 320, p.y, p.z, { brain: 'pose' }); e.aware = true; st(1);
  e.struck = [e.x, e.y + 1, e.z, time]; dmgEnemy(e, 99); st(3);
  const now = hudTexts();
  return { shot: sweet(), drawn: now.some(s => /^LONG SHOT/.test(s)), num: now.some(s => /^\\+\\d+$/.test(s)), err: ERRORS };`),
  v => clean(v) && v.shot && !v.shot.pts && /^LONG SHOT/.test(v.shot.tags) && v.drawn && !v.num);

done();
