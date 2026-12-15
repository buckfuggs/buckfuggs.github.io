// Tests for how the campaign's bugs come at the player (js/bugs.js, LEGACY: a bug notices him first, then only a few come at once,
// and they give up). Greg 12-14: "in the campaign, I get mobbed by bugs immediately, they shouldn't be quite so aggressive".
// Run:  node tools/test-calm.js
'use strict';
const { test, done } = require('./harness');
const C = '?mode=campaign&noe&god&at=150,0,180';

// helpers that run inside the page: hold the player still at (150, 0, 180); a roach (or any kind) `r` cm off at angle `a` (degrees)
const PRE = `
var hold = () => { p.x = 150; p.y = 0; p.z = 180; p.vx = p.vy = p.vz = 0; };
var run = n => { for (let i = 0; i < n; i++) { hold(); for (const e of enemies) if (e.pin && !e.aware) { e.x = e.hx; e.z = e.hz; } st(1); } };      // (a bug with pin set stays put until it notices him)
var at = (type, r, a, o) => spawn(type, 150 + Math.cos(a * Math.PI / 180) * r, 0, 180 + Math.sin(a * Math.PI / 180) * r, Object.assign({ pin: true }, o));
var mob = () => enemies.filter(e => !e.dead && e.chasing).reduce((s, e) => s + (LEGACY.half.includes(e.type) ? 0.5 : 1), 0);
var off = e => Math.hypot(e.x - 150, e.z - 180);
var wall = (x0, z0, x1, z1) => { const b = { x0, y0: 0, z0, x1, y1: 40, z1, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(b); return b; };
`;
const page = body => PRE + '(() => {' + body + '})()';

test('the kitchen starts quiet: nothing notices him in the first seconds, and standing at the start for half a minute no more than three come at him at once', '?mode=campaign&god', page(`
  const s = L.spawn, stay = () => { p.x = s.x; p.y = s.y; p.z = s.z; p.vx = p.vy = p.vz = 0; };
  let early = 0; for (let i = 0; i < 60 * 3.5; i++) { stay(); st(1); early = Math.max(early, enemies.filter(e => e.aware).length); }
  let most = 0, knew = 0; for (let i = 0; i < 60 * 30; i++) { stay(); st(1); most = Math.max(most, mob()); knew = Math.max(knew, enemies.filter(e => e.aware && !e.dead).length); }
  return { early, most, knew, err: ERRORS.length };`),
  v => v.early === 0 && v.most <= 3 && v.err === 0);

test('a roach has to see him: behind a wall it stays put; in the open it rears, then comes', C, page(`
  run(60 * 4.2);                                   // past the start's quiet
  const w = wall(160, 100, 165, 260), e = at('roach', 40, 0, { yaw: 0 }); e.hx = e.x; e.hz = e.z;
  run(60 * 4); const hid = { aware: !!e.aware, off: +off(e).toFixed(0) };
  removeBox(w); let woke = null; for (let i = 0; i < 60 * 3 && woke === null; i++) { run(1); if (e.aware) woke = time; }
  const t0 = time; let reached = null; for (let i = 0; i < 60 * 4 && reached === null; i++) { run(1); if (off(e) < 9) reached = time - t0; }
  return { hid, woke: woke !== null, reached, err: ERRORS.length };`),
  v => !v.hid.aware && v.woke && v.reached !== null && v.reached < 3 && v.err === 0);

test('eight roaches round him: three come at a time, the others hold where they are, facing him; kill those three and three more come', C, page(`
  run(60 * 4.2);
  const es = []; for (let i = 0; i < 8; i++) { const e = at('roach', 45, i * 45); e.hx = e.x; e.hz = e.z; es.push(e); }
  let most = 0; for (let i = 0; i < 60 * 3; i++) { run(1); most = Math.max(most, mob()); }
  const waiting = es.filter(e => e.aware && !e.chasing), still = waiting.every(e => off(e) > 25 && Math.abs(Math.atan2(150 - e.x, -(180 - e.z)) - e.yaw) < 0.05);
  const first = es.filter(e => e.chasing); for (const e of first) dmgEnemy(e, 99); run(2);
  let next = 0; for (let i = 0; i < 60 * 2; i++) { run(1); next = Math.max(next, mob()); }
  return { most, waiting: waiting.length, still, first: first.length, next, err: ERRORS.length };`),
  v => v.most === 3 && v.waiting === 5 && v.still && v.first === 3 && v.next === 3 && v.err === 0);

test('ants count half: six ants come at once', C, page(`
  run(60 * 4.2);
  const es = []; for (let i = 0; i < 10; i++) { const e = at('ant', 40, i * 36); e.hx = e.x; e.hz = e.z; es.push(e); }
  let most = 0; for (let i = 0; i < 60 * 3; i++) { run(1); most = Math.max(most, es.filter(e => e.chasing && !e.dead).length); }
  return { most, err: ERRORS.length };`),
  v => v.most === 6 && v.err === 0);

test('one he hits comes at him even when three already are', C, page(`
  run(60 * 4.2);
  const es = []; for (let i = 0; i < 5; i++) { const e = at('roach', 45, i * 72); e.hx = e.x; e.hz = e.z; es.push(e); }
  run(60 * 3); const w = es.find(e => e.aware && !e.chasing);
  const d0 = off(w); dmgEnemy(w, 0.01); run(30);
  return { full: es.filter(e => e.chasing).length, mad: !!w.mad, came: d0 - off(w) > 5, err: ERRORS.length };`),
  v => v.full === 4 && v.mad && v.came && v.err === 0);

test('it gives up: he gets well away, and after a few seconds it lets him be and goes back where it started', C, page(`
  run(60 * 4.2);
  const e = at('roach', 40, 0); e.hx = e.x; e.hz = e.z; run(60 * 2.5); const was = !!e.chasing;
  const far = () => { p.x = 150; p.y = 0; p.z = 340; p.vx = p.vy = p.vz = 0; };
  for (let i = 0; i < 60 * 4; i++) { far(); st(1); }
  const gave = { aware: !!e.aware, calm: e.calm > 0 }, h0 = Math.hypot(e.x - e.hx, e.z - e.hz);
  for (let i = 0; i < 60 * 3; i++) { far(); st(1); }
  return { was, gave, h0: +h0.toFixed(0), h1: +Math.hypot(e.x - e.hx, e.z - e.hz).toFixed(0), err: ERRORS.length };`),
  v => v.was && !v.gave.aware && v.gave.calm && (v.h1 < v.h0 - 10 || v.h1 < 15) && v.err === 0);

test('a shot is heard: a roach behind a wall, close by, knows he is there when he fires', C + '&all', page(`
  run(60 * 4.2);
  wall(160, 150, 165, 210); const e = at('roach', 30, 0); e.hx = e.x; e.hz = e.z;
  run(60 * 2); const before = !!e.aware;
  p.wi = 0; p.yaw = Math.PI; p.pitch = 0; K.fire = true; run(3); K.fire = false; run(2); const after = !!e.aware;
  run(60 * 5);                                     // it goes to where he was when it heard him (it never saw him), and in the end gives up
  return { before, after, ok: isFinite(e.x + e.y + e.z + e.yaw), later: !!e.aware, err: ERRORS.length };`),
  v => !v.before && v.after && v.ok && !v.later && v.err === 0);

test('the queen\'s brood keeps the old way: it comes at once, quiet start or not', C, page(`
  const e = at('larva', 60, 0, { brood: true, pin: false }); const d0 = off(e); run(60);
  return { d0: +d0.toFixed(0), d1: +off(e).toFixed(0), t: +time.toFixed(1), err: ERRORS.length };`),
  v => v.d1 < v.d0 - 20 && v.t < 2 && v.err === 0);

done();
