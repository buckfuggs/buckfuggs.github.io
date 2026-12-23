// Tests for the dark (js/dark.js): the flashlight's battery (it runs down, dims, goes out, charges itself switched off), the rooms with
// the lamp out (dark to the light he and the bugs see by; never the way in), the muzzle flash; only in the Hunt, none with ?dark=off.
// Run:  node tools/test-dark.js
'use strict';
process.env.TBH_ONLY = 'house,den,modes,audio,ammo,rig,models-,nav,ai,stealth,prowler,dark';
const { test, done } = require('./harness');
const Q = '?mode=hunt&noe&god&all&stalker=off&dark=on', clean = v => v.err && !v.err.length, run = b => `(() => { ${b} })()`;

test('three minutes of light; low, it dims; flat, it goes out and says so', Q, run(`
  p.torch = true; st(60); const a = p.batt; p.batt = 0.1; st(1); let dim = 1; for (let i = 0; i < 30; i++) { st(1); dim = Math.min(dim, p.torchK); } p.batt = 0.001; st(30); return { rate: (1 - a) * Dark.tune.batt.secs, dim, off: p.torch === false, said: msg && msg.title, err: ERRORS };`),
  v => clean(v) && Math.abs(v.rate - 1) < 0.1 && v.dim < 0.9 && v.off && /FLAT/.test(v.said));
test('switched off it charges, all of it in a minute and a half; it comes on again once it has a little in it', Q, run(`
  p.batt = 0; p.torch = false; st(2); p.torch = true; st(1); const soon = p.torch; st(60 * 9); p.torch = true; st(2); const later = p.torch; p.torch = false; st(60 * 90); return { soon, later, full: p.batt, err: ERRORS };`),
  v => clean(v) && v.soon === false && v.later === true && v.full === 1);
test('a room or two has its lamp out, never the one he comes in by; the light there is a fifth', Q, run(`
  const s = L.spawn, bad = []; let n = 9, m = 0; for (let i = 0; i < 12; i++) { reset(); n = Math.min(n, Dark.rooms.length); m = Math.max(m, Dark.rooms.length); if (Dark.at(s.x, s.y + 3, s.z) < 0.5) bad.push(Dark.rooms.map(r => r.name)); }
  const q = Dark.rooms[0]; return { n, m, bad, at: Dark.at((q.x0 + q.x1) / 2, q.y0 + 5, (q.z0 + q.z1) / 2), err: ERRORS };`), v => clean(v) && v.n >= 1 && v.m <= 2 && !v.bad.length && Math.abs(v.at - 0.2) < 0.01);
test('a shot lights him up for a moment, then not', Q, run(`
  p.torch = false; st(2); const a = Stealth.visibility(); fire('noise', p.x, p.y, p.z, 0.6, 'blaster'); st(1); const b = Stealth.visibility(), l = R.lamps.n; st(40); return { a, b, l, c: Stealth.visibility(), l2: R.lamps.n, err: ERRORS };`),
  v => clean(v) && v.b > v.a + 0.2 && v.l === 1 && Math.abs(v.c - v.a) < 0.05 && v.l2 === 0);
test('a new game starts with a full battery and other rooms; it draws', Q, run(`p.batt = 0.2; reset(); stDraw(3); return { b: p.batt, err: ERRORS };`), v => clean(v) && v.b > 0.99);
test('?dark=off: none of it', '?mode=hunt&noe&god&all&stalker=off&dark=off', run(`p.torch = true; st(60 * 5); return { on: Dark.on, n: Dark.rooms.length, k: p.torchK, b: p.batt, err: ERRORS };`), v => clean(v) && !v.on && !v.n && v.k === 1 && v.b === 1);
test('in the Deathmatch and the Campaign the flashlight never runs down', '?noe&god&dark=on', run(`p.torch = true; st(60 * 5); return { n: Dark.rooms.length, b: p.batt, err: ERRORS };`), v => clean(v) && !v.n && v.b === 1);
done();
