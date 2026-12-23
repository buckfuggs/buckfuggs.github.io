// Tests for the house cat (js/cat.js): asleep in the bungalow and the farmhouse only; woken a stage at a time by noise, sooner with nests
// gone, settling again in the quiet; she hunts, swats him across the room, bites the third time; a cap, a bang and a gap get him away;
// nothing hurts her; bored, she naps somewhere else; the way about her map; she draws in every pose.
// Run:  node tools/test-cat.js
'use strict';
process.env.TBH_ONLY = 'house,farmhouse,den,modes,audio,ammo,rig,models-,nav,ai,stealth,prowler,lure,cat';
const { test, done } = require('./harness');
const Q = '?mode=hunt&noe&all&stalker=off&cat=on', clean = v => v.err && !v.err.length;
const run = b => `(() => { for (let i = 0; i < 900 && Cat.state === 'make'; i++) st(1);
  const zap = () => { fire('noise', p.x, p.y + 5, p.z, 0.6, 'blaster'); st(35); }, by = (d, y) => { const n = Cat.near(Cat.x + Math.sin(Cat.yaw) * d, Cat.y, Cat.z - Math.cos(Cat.yaw) * d), M = Cat.map(); p.x = M.x[n]; p.y = M.y[n] + 0.1; p.z = M.z[n]; p.vx = p.vy = p.vz = 0; st(1); };
  const until = (f, s) => { for (let i = 0; i < s * 60 && !f(); i++) st(1); return f(); }; ${b} })()`;
// up on the hall floor with him in front of her
const UP = `const M = Cat.map(), put = (x, z) => { const n = Cat.near(x, 0, z); Cat.x = M.x[n]; Cat.y = M.y[n]; Cat.z = M.z[n]; }; put(400, 258); Cat.yaw = Math.PI / 2; Cat.wake = 1; Cat.sleep = 0; Cat.interest = 50; Cat.huntT = 0; Cat.caps = Cat.frights = Cat.hits = 0;
  const him = (x, z) => { p.x = x; p.y = 0.1; p.z = z; p.vx = p.vy = p.vz = 0; p.inv = 0; p.hp = p.maxhp; };`;

for (const l of ['house', 'farmhouse']) test('asleep somewhere soft, well away from the way in: ' + l, Q + '&level=' + l, run(`
  const s = L.spawn, M = Cat.map(); st(60); stDraw(1); return { st: Cat.state, d: Math.hypot(Cat.x - s.x, Cat.y - s.y, Cat.z - s.z), soft: Prowler.surface(Cat.x, Cat.y, Cat.z, [0, 1, 0]), n: M.Q.length, listed: enemies.includes(Cat), err: ERRORS };`), v => clean(v) && v.st === 'sleep' && v.d > 200 && v.soft === 0 && v.n > 1500 && !v.listed);
test('no cat in the den, in the Campaign, or with ?cat=off', Q + '&level=den', run(`return { on: Cat.on, err: ERRORS };`), v => clean(v) && !v.on);
test('?cat=off', '?mode=hunt&noe&stalker=off&cat=off&level=house', run(`return { on: Cat.on, err: ERRORS };`), v => clean(v) && !v.on);
test('the Zapper beside her wakes her: an ear, her eyes, up; in the quiet she settles again', Q + '&level=house', run(`
  by(60); const seen = []; zap(); seen.push(Cat.stage()); const w = Cat.wake; p.x = L.spawn.x; p.y = 0; p.z = L.spawn.z; st(60 * 25); const calm = Cat.wake; by(60); let n = 0; while (Cat.state === 'sleep' && n < 12) { zap(); seen.push(Cat.stage()); n++; }
  return { w, calm, n, seen, st: Cat.state, err: ERRORS };`), v => clean(v) && v.w > 0.2 && v.calm < v.w * 0.2 && v.n >= 2 && v.n <= 7 && v.seen.includes(2) && v.st !== 'sleep');
test('three rockets anywhere in the house get her up; the Zapper at the far end does not', Q + '&level=house', run(`
  p.x = L.spawn.x; for (let i = 0; i < 15; i++) zap(); const z = Cat.wake; for (let i = 0; i < 5; i++) { fire('noise', p.x, p.y, p.z, 1, 'bang'); st(40); } return { z, up: Cat.hunting(), err: ERRORS };`), v => clean(v) && v.z === 0 && v.up);
test('him in the open: she stalks, wriggles, pounces; it costs a heart and throws him', Q + '&level=house', run(UP + `
  him(500, 258); Cat.to('look'); const seen = []; const ok = until(() => { if (seen[seen.length - 1] !== Cat.state) seen.push(Cat.state); return p.hp < p.maxhp; }, 12), v = Math.hypot(p.vx, p.vz); return { ok, lost: p.maxhp - p.hp, v, seen, last: Cat.lastHit, err: ERRORS };`),
  v => clean(v) && v.ok && v.lost === 1 && v.v > 120 && v.seen.includes('wind') && v.last === 'swat');
test('still beside her after two swats, she bites: two hearts', Q + '&level=house', run(UP + `
  const cost = []; for (let i = 0; i < 3; i++) { put(400, 258); Cat.yaw = Math.PI / 2; him(420, 258); Cat.sees = true; Cat.kx = p.x; Cat.ky = p.y; Cat.kz = p.z; Cat.to('swat'); Cat.hit = 0; for (let k = 0; k < 60 && p.hp === p.maxhp; k++) { p.x = 420; p.y = 0.1; p.z = 258; st(1); } cost.push(p.maxhp - p.hp); }
  return { cost, last: Cat.lastHit, err: ERRORS };`), v => clean(v) && v.cost.join() === '1,1,2' && v.last === 'bite');
test('a bottle cap takes her off him; a second for less long', Q + '&level=house', run(UP + `
  him(560, 258); p.inv = 99; Cat.to('stalk'); st(2); fire('noise', 430, 1, 258, 0.55, 'cap'); const a = Cat.state, t1 = Cat.playT; st(120); const b = Cat.state; fire('noise', 430, 1, 258, 0.55, 'cap'); return { a, b, t1, t2: Cat.playT, err: ERRORS };`), v => clean(v) && v.a === 'play' && v.b === 'play' && v.t2 < v.t1);
test('a bang beside her sends her running, far off; then she comes back', Q + '&level=house', run(UP + `
  him(450, 258); p.inv = 99; Cat.to('stalk'); fire('noise', 440, 5, 258, 1, 'bang'); const a = Cat.state, ok = until(() => Cat.state === 'hide', 12), d = Math.hypot(Cat.x - p.x, Cat.z - p.z); const back = until(() => Cat.state === 'seek', 16); return { a, ok, d, back, err: ERRORS };`), v => clean(v) && v.a === 'fright' && v.ok && v.d > 150 && v.back);
test('shots stop at her and do nothing but annoy her; she is solid to him', Q + '&level=house', run(UP + `
  him(440, 258); p.inv = 99; Cat.to('hide'); Cat.hideT = 99; shots.push({ x: 425, y: 12, z: 258, vx: -320, vy: 0, vz: 0, life: 1, dmg: 1, kind: 'blaster', g: 0 }); st(8); const n = shots.length, s = Cat.struckT; p.x = Cat.x + 3; p.z = Cat.z + 1; p.y = Cat.y; st(20); return { n, s, on: Cat.on, in: Cat.inHer(p.x, p.y + 1, p.z, 0), err: ERRORS };`), v => clean(v) && v.n === 0 && v.s > 0 && v.on && !v.in);
test('out of sight long enough, she gets bored and naps somewhere else', Q + '&level=house', run(UP + `
  const x = Cat.x, z = Cat.z; him(L.spawn.x, L.spawn.z); p.inv = 1e9; Cat.interest = 0.01; Cat.sees = false; Cat.to('look'); st(3); const a = Cat.state, ok = until(() => Cat.state === 'sleep', 60); return { a, ok, d: Math.hypot(Cat.x - x, Cat.z - z), can: Cat.can(), err: ERRORS };`), v => clean(v) && v.a === 'home' && v.ok && v.d > 100 && !v.can);
test('a Hot Sauce shot goes off on her; woken by a bump she comes for him; a second cap thrown elsewhere takes her there', Q + '&level=house', run(UP + `
  him(470, 258); p.inv = 99; Cat.to('hide'); Cat.hideT = 99; let boom = 0; on('noise', (x, y, z, l, w) => { if (w === 'mortar') boom++; }); shots.push({ x: 425, y: 12, z: 258, vx: -150, vy: 0, vz: 0, life: 3, dmg: 0, kind: 'plasma', g: 0 }); st(12);
  Cat.to('sleep'); Cat.wake = 0.9; Cat.sleep = 1; Cat.kx = Cat.kz = 0; him(Cat.x + 9, Cat.z); p.inv = 99; for (let i = 0; i < 90 && Cat.state === 'sleep'; i++) st(1); const up = Cat.state, k = Math.hypot(Cat.kx - p.x, Cat.kz - p.z);
  him(560, 258); p.inv = 99; put(400, 258); Cat.to('look'); fire('noise', 412, 1, 258, 0.55, 'cap'); st(60); const x = Cat.x; fire('noise', 480, 1, 258, 0.55, 'cap'); st(110); return { boom, up, k, x, x2: Cat.x, err: ERRORS };`), v => clean(v) && v.boom === 1 && v.up !== 'sleep' && v.k < 40 && v.x2 > v.x + 40);
test('something big moves: her map is made again, and she goes on meanwhile', Q + '&level=house', run(`
  const m = Cat.map(); fire('world', [380, 0, 240, 390, 14, 250]); st(5); const small = Cat.map() === m; fire('world', [300, 0, 300, 400, 100, 340]); st(5); const during = Cat.map() === m; until(() => Cat.map() !== m, 20); return { small, during, now: Cat.map() !== m && Cat.map().ready, st: Cat.state, err: ERRORS };`), v => clean(v) && v.small && v.during && v.now);
test('js/pace.js can send her, not twice in a minute', Q + '&level=house', run(`st(60 * 1); const a = Cat.can(); Cat.stir(); return { a, up: Cat.hunting(), b: Cat.can(), err: ERRORS };`), v => clean(v) && v.a && v.up && !v.b);
test('she draws in every pose, and on the tracker', Q + '&level=house', run(UP + `
  him(440, 262); p.yaw = -Math.PI / 2; p.inv = 1e9; for (const s of ['sleep', 'rise', 'look', 'stalk', 'wind', 'gloat', 'watch', 'swat', 'play', 'hide', 'fright']) { Cat.to(s); Cat.paw = 0.7; Cat.speed = 30; stDraw(6); } Cat.air = { x0: 400, y0: 0, z0: 258, x: 436, y: 0, z: 258, t: 0, T: 0.3, h: 8 }; stDraw(4); return { err: ERRORS };`), clean);
done();
