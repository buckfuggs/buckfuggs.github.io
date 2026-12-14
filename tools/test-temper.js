// Tests for the Hunt's temper (js/ai.js, "the Hunt's temper"): the small bugs run from the player, the big ones notice him
// by sight in the light, his beam, noise or closeness, hunt him one at a time and give it up; guards keep their nests;
// Waves keeps the plain ways. They play in the kitchen with the lights out (AI.dark = true), as tools/test-ai.js does.
// Run:  node tools/test-temper.js
'use strict';
const { test, done } = require('./harness');
const Q = '?mode=hunt&level=kitchen&all&noe&god';

const PRE = `
NOE(); AI.dark = true; AI.brood = 0;
const F1 = v => +v.toFixed(1);
const hd = e => Math.hypot(e.x - p.x, e.z - p.z);
const at = (x, z, yaw, pitch) => { p.x = x; p.y = 0.01; p.z = z; p.vx = p.vy = p.vz = 0; if (yaw !== undefined) deg(yaw, pitch === undefined ? -8 : pitch); };
const touching = e => { const m = mid(e), r = p.r + e.r - 0.3, k = e.h / 2; return Math.abs(p.x - m[0]) < r && Math.abs(p.z - m[2]) < r && p.y < m[1] + k && p.y + p.h > m[1] - k; };
// n frames with the player held where he is (each(frame) after each); bites: frames a bug was on him
let bites = 0;
const hold = (n, each) => { const x = p.x, z = p.z, y = p.yaw, pi = p.pitch; for (let i = 0; i < n; i++) { p.x = x; p.y = 0.01; p.z = z; p.vx = p.vy = p.vz = 0; p.yaw = y; p.pitch = pi; st(1); for (const e of enemies) if (!e.dead && touching(e)) bites++; if (each) each(i); } };
const bug = (type, x, z) => AI.spawn(type, x, 0, z);
const out = v => Object.assign(v, { errors: ERRORS.slice(0, 3) });
`;
const T = (name, code, ok, query) => test(name, query || Q, '(() => {' + PRE + code + '})()', v => !v.errors.length && ok(v));

T('a roach in the beam runs for it, and does not bite', `
  at(200, 150, 90); const e = bug('roach', 260, 150), d0 = hd(e);
  hold(240);
  return out({ temper: !!GAME.temper, d0: F1(d0), d: F1(hd(e)), awake: e.ai.awake, mood: e.ai.mood, bites });`,
  v => v.temper && v.awake && v.mood === 1 && v.d > v.d0 + 40 && v.bites === 0);

T('in the dark and behind him, a roach minds its own business; walk into it and it runs', `
  at(200, 150, -90); const e = bug('roach', 270, 150);
  hold(180); const before = { awake: e.ai.awake, d: F1(hd(e)) };
  at(e.x - 12, e.z); hold(120);
  return out({ before, after: { awake: e.ai.awake, mood: e.ai.mood, d: F1(hd(e)) }, bites });`,
  v => !v.before.awake && v.before.d > 50 && v.after.awake && v.after.mood === 1 && v.after.d > 30 && v.bites === 0);

T('a roach he keeps on top of bites, once it cannot get away', `
  at(200, 150, 90); const e = bug('roach', 220, 150); let bit = 0;
  for (let i = 0; i < 360 && !bit; i++) { const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz) || 1; p.x = e.x - dx / d * 9; p.z = e.z - dz / d * 9; p.y = 0.01; p.vx = p.vz = 0; st(1); if (touching(e)) bit = i; }
  return out({ bit, mood: e.ai.mood });`,
  v => v.bit > 60);

T('a spider in the dark behind him lets him be; his beam on it, and it hunts him (once he looks away: in the beam it keeps off)', `
  at(200, 150, -90); const e = bug('spider', 300, 150);
  hold(180); const before = { awake: e.ai.awake, d: F1(hd(e)), hunting: AI.hunting };
  deg(90, -8); hold(30); deg(-90, -8); let near = 1e9; hold(420, () => { near = Math.min(near, hd(e)); });
  return out({ before, awake: e.ai.awake, ht: e.ai.ht, near: F1(near) });`,
  v => !v.before.awake && v.before.d > 95 && v.before.hunting === 0 && v.awake && v.ht && v.near < 40);

T('one big one hunts at a time: the other watches; hurt it and it comes anyway; AI.hunters lets more', `
  at(200, 150, 90); const a = bug('spider', 290, 135), b = bug('spider', 290, 165);
  hold(60); const one = { hunting: AI.hunting, moods: [a.ai.mood, b.ai.mood].sort().join() };
  const w = a.ai.ht ? b : a; dmgEnemy(w, 1); hold(30); const hurt = { hunting: AI.hunting, ht: w.ai.ht };
  return out({ one, hurt });`,
  v => v.one.hunting === 1 && v.one.moods === '0,2' && v.hurt.hunting === 2 && v.hurt.ht);
T('with AI.hunters at 2, two hunt at once', `
  AI.hunters = 2; at(200, 150, 90); const a = bug('spider', 290, 135), b = bug('spider', 290, 165);
  hold(60); return out({ hunting: AI.hunting, ht: [a.ai.ht, b.ai.ht].join() });`,
  v => v.hunting === 2 && v.ht === 'true,true');

T('a hunter that loses sight of him gives up, and then pays him no heed for a while unless he walks into it', `
  AI.tune.lose = 1; at(200, 150, 90); const e = bug('spider', 300, 150);
  hold(60); const hunting = e.ai.ht;
  at(540, 180); hold(150); const gaveUp = { awake: e.ai.awake, ht: e.ai.ht, count: AI.hunting };
  at(e.x - 100, e.z, 90); hold(120); const rested = e.ai.awake;
  at(e.x - 20, e.z, 90); hold(30);
  return out({ hunting, gaveUp, rested, felt: e.ai.awake });`,
  v => v.hunting && !v.gaveUp.awake && !v.gaveUp.ht && v.gaveUp.count === 0 && !v.rested && v.felt);

T('a noise: the roaches near him run, a spider comes to look', `
  at(200, 150, -90); const r = bug('roach', 270, 150), s = bug('spider', 330, 60), s0 = Math.hypot(s.x - 200, s.z - 150);
  hold(30); const quiet = r.ai.awake || s.ai.awake;
  fire('noise', p.x, p.y + 3, p.z, 0.6); hold(120);
  return out({ quiet, roach: { awake: r.ai.awake, mood: r.ai.mood }, spider: { gone: F1(s0 - Math.hypot(s.x - 200, s.z - 150)) } });`,
  v => !v.quiet && v.roach.awake && v.roach.mood === 1 && v.spider.gone > 20);

T('a guard fights him near its nest, and goes back to it when he leaves', `
  at(400 - 20, 150); const n = bug('nest', 300, 150), g = bug('ant', 312, 150); g.home = n;
  at(380, 150, -90); let bit = 0; hold(360, () => { if (!bit && touching(g)) bit = 1; });
  at(100, 150, 90); hold(600);
  return out({ bit, home: F1(Math.hypot(g.x - n.x, g.z - n.z)), awake: g.ai.awake });`,
  v => v.bit && v.home < 30 && !v.awake);

T("out of a vent in the Hunt a bug comes minding its own business; a nest's own brood keeps the nest", `
  at(100, 150, -90); const e = AI.emerge('roach', 300, 0, 150); hold(150);
  AI.brood = 4; const n = bug('nest', 330, 60); at(330, 120, 0); hold(60 * 12);
  const kids = enemies.filter(k => k.home === n);
  return out({ awake: e.ai.awake, keen: e.ai.keen, emerging: e.emerging, kids: kids.length });`,
  v => !v.awake && !v.keen && !(v.emerging > 0) && v.kids >= 1);

T('Waves keeps the plain ways: a roach behind him in the dark comes for him', `
  at(200, 150, -90); const e = bug('roach', 330, 150), d0 = hd(e); let near = 1e9;
  hold(300, () => { near = Math.min(near, hd(e)); });
  return out({ temper: !!GAME.temper, awake: e.ai.awake, d0: F1(d0), near: F1(near) });`,
  v => !v.temper && v.awake && v.near < 25, '?mode=waves&level=kitchen&all&noe&god');

test('in the house, every nest has its guards', '?mode=hunt&god', `(() => {
  const nests = enemies.filter(e => e.type === 'nest'), g = enemies.filter(e => e.home);
  return { nests: nests.length, guards: g.length, near: g.every(e => Math.hypot(e.x - e.home.x, e.z - e.home.z) < 70), each: nests.every(n => g.some(e => e.home === n)), errors: ERRORS.slice(0, 3) };
})()`, v => !v.errors.length && v.nests >= 4 && v.guards >= v.nests * 2 && v.near && v.each);

done();
