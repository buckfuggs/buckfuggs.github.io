// Tests for how loud he is (js/loud.js, js/stealth.js T.reach, js/prowler.js): each noise says what made it and carries its own way;
// the tracker's ring; the stalker comes for the loud ones, from across the house and out of hiding, and goes quiet when it hears;
// its footfalls; crumbs and foil crunch underfoot walking and running, not crouched; only in the Hunt.
// Run:  node tools/test-loud.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,ammo,rig,models-,nav,ai,stealth,prowler,clutter,rocket,vacuum,lure,loud';
const { test, done } = require('./harness');
const Q = '?mode=hunt&noe&god&all&stalker=longone', clean = v => v.err && !v.err.length;
const run = b => `(() => { const e = Prowler.bug; ${b} })()`;

test('a rocket\'s bang carries across the house, the vacuum and the cutter a few rooms, a punch hardly at all; a noise with no name as ever', Q, run(`
  const r = (l, w) => Stealth.reach(l, w); return { bang: r(1, 'bang'), cut: r(0.8, 'cutter'), vac: r(0.55, 'vacuum'), zap: r(0.6, 'blaster'), hands: r(0.15, 'hands'), plain: r(0.6), old: Stealth.tune.hear * 0.6 * Stealth.diff('hear'), err: ERRORS };`),
  v => clean(v) && v.bang > v.cut && v.cut > v.vac && v.vac > v.zap && v.zap > 4 * v.hands && Math.abs(v.plain - v.old) < 1e-6);
test('his shots say which gun it was', Q, run(`
  const got = []; on('noise', (x, y, z, l, w) => got.push(w)); p.wi = p.weapons.indexOf('blaster'); K.fire = true; st(3); K.fire = false; return { got, err: ERRORS };`), v => clean(v) && v.got.includes('blaster'));
test('the ring: his own noises put one on the tracker as far as they carry, anything else none; it draws and goes', Q, run(`
  Loud.rings = []; fire('noise', p.x, p.y, p.z, 1); const none = Loud.rings.length; fire('noise', p.x, p.y, p.z, 1, 'bang'); const r = Loud.rings.map(q => q.r); stDraw(5); st(60 * 8); stDraw(1); return { none, r, left: Loud.rings.length, err: ERRORS };`),
  v => clean(v) && v.none === 0 && v.r.length === 1 && v.r[0] >= 1200 && v.left === 0);
test('a bang 700 cm away brings the roaming stalker; the Zapper there does not', Q, run(`
  Prowler.tune.first = [900, 900]; st(8); const at = w => { e.mood = 'roam'; e.ai.know = null; e.ai.hn = false; e.ai.hunger = 900; e.ai.back = 0; e.ai.sees = false; fire('noise', e.x + 700, e.y, e.z, 1, w); const k = e.ai.know; return !!(k && k.by === 'noise'); };
  const zap = at('blaster'), bang = at('bang'), heard = Stealth.heardT === time; for (let i = 0; i < 150 && e.mood === 'roam'; i++) st(1); return { zap, bang, heard, mood: e.mood, dead: e.ai.deadT > 0, err: ERRORS };`),
  v => clean(v) && !v.zap && v.bang && v.heard && v.dead && v.mood !== 'roam');
test('something loud as it gives up and goes is remembered, a quiet noise is not', Q, run(`
  e.mood = 'giveup'; e.ai.late = null; fire('noise', e.x + 60, e.y, e.z, 0.6, 'blaster'); const q = !!e.ai.late; fire('noise', e.x + 60, e.y, e.z, 1, 'bang'); return { q, l: !!e.ai.late, err: ERRORS };`), v => clean(v) && !v.q && v.l);
test('the hints are vaguer than they were: 220 to 450 cm from him', Q, run(`return { h: Stealth.tune.hint, a: Prowler.tune.again, err: ERRORS };`), v => clean(v) && v.h[0] >= 200 && v.h[1] <= 460 && v.a[0] >= 40);

const L0 = '?mode=hunt&noe&god&all&stalker=off&litter=on';
const WALK = `Loud.patches = [{ x: p.x, y: p.y, z: p.z, r: 40, foil: false, bits: [] }]; let n = []; on('noise', (x, y, z, l, w) => { if (w === 'underfoot') n.push(l); }); const go = (k, s) => { n = []; Object.assign(p, { stepD: 0 }); K.f = 1; J = J || {}; for (const q in k) K[q] = k[q]; st(s); for (const q in k) K[q] = false; K.f = 0; return n.slice(); };`;
test('patches are put down in a Hunt, on floors, none by the way in; none with ?litter=off or in the Campaign', L0, run(`
  const s = L.spawn, near = Loud.patches.filter(q => Math.hypot(q.x - s.x, q.y - s.y, q.z - s.z) < 85).length, up = Loud.patches.filter(q => !pointSolid(q.x, q.y - 0.5, q.z)).length; stDraw(2);
  return { n: Loud.patches.length, near, up, bits: Math.min(...Loud.patches.map(q => q.bits.length)), err: ERRORS };`), v => clean(v) && v.n >= 6 && !v.near && !v.up && v.bits >= 3);
test('?litter=off: none', Q, run(`return { n: Loud.patches.length, err: ERRORS };`), v => clean(v) && v.n === 0);
test('a footfall on crumbs crunches: walking less than running, crouched not at all, off them not', L0, run(`
  Loud.patches = [{ x: p.x, y: p.y, z: p.z, r: 8, foil: true, bits: [] }]; const got = []; on('noise', (x, y, z, l, w) => { if (w === 'underfoot') got.push(l); });
  const step = (run, creep) => { const n = got.length; p.run = run; p.creep = creep; p.onGround = true; p.stepN = (p.stepN || 0) + 1; for (const h of HOOKS.update) h(1 / 60); return got.length > n ? got[got.length - 1] : 0; };
  st(1); const walk = step(false, false), run = step(true, false), creep = step(false, true); Loud.patches[0].x += 60; const off = step(true, false); return { walk, run, creep, off, err: ERRORS };`),
  v => clean(v) && v.walk > 0.2 && v.run > v.walk && v.creep === 0 && v.off === 0);
test('the stalker\'s feet are heard near him as it walks, by what is under it; gone quiet, hardly', Q, run(`
  const heard = []; const at0 = Snd.at, big0 = Snd.big; const log = (n, x, y, z, v) => { if (n === 'claw') heard.push(v); }; Snd.at = log; Snd.big = log;
  Prowler.tune.first = [900, 900]; for (let i = 0; i < 60 * 20; i++) { p.x = e.x + 60; p.y = e.y; p.z = e.z; p.vx = p.vy = p.vz = 0; e.mood = 'roam'; e.ai.sees = false; e.ai.know = null; st(1); if (heard.length > 4) break; }
  Snd.at = at0; Snd.big = big0; return { n: heard.length, s: [0, 1, 2].includes(Prowler.surface(p.x, p.y, p.z, [0, 1, 0])), err: ERRORS };`), v => clean(v) && v.n > 0 && v.s);
done();
