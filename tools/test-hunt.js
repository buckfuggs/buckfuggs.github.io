// Tests for how the Big Ones hunt (js/prowler.js with js/stealth.js; Greg 12-18: "scarier ... the way that it hunts"): quiet when
// close (tune.hush: no sound, off the tracker), round behind him through the walls (tune.flank), waiting at a way in (tune.lurk),
// and coming back on the quiet after giving up (tune.double). Each test sets its chance to 1.
// Run:  node tools/test-hunt.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,ammo,rig,models-,nav,ai,kills,huddles,prowler,stealth';
const { test, done } = require('./harness');
const Q = '?mode=hunt&noe&god&stalker=longone';

const PRE = `
var e = Prowler.bug, a = e && e.ai, PT = Prowler.tune;
var putB = (x, y, z, r) => { const s = Nav.nearest(x, y + 2, z, r || 80, 2); e.x = s.x; e.y = s.y; e.z = s.z; e.up = s.up.slice(); e.nv = null; e.trail = null; Nav.attach(e); return s; };
var putP = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true; };
var hold = () => { a.hunger = 9999; };
var dist = q => Math.hypot(e.x - q.x, e.y - q.y, e.z - q.z);
// its own sounds, counted as they play (the scratching and drumming of its legs, the ticking as it searches, its hiss)
var OWN = { scratch: 1, legs: 1, tick: 1, hiss: 1 }, heard = [];
var count = () => { for (const k of ['big', 'at']) { const f = Snd[k]; Snd[k] = (n, ...r) => { if (OWN[n]) heard.push(n); return f(n, ...r); }; } };
// the way he looks, as 1 dead ahead .. -1 right behind
var ahead = q => { const l = lookDir(), h = Math.hypot(l[0], l[2]), dx = q.x - p.x, dz = q.z - p.z; return (dx * l[0] + dz * l[2]) / h / Math.hypot(dx, dz); };
// he walks to (x, z) at a steady walk (a jump of 60 cm in one frame reads as his being sent back to the start); stop(): when to stop
var walk = (x, z, sp, stop) => { for (let i = 0; i < 1200 && Math.hypot(x - p.x, z - p.z) > 1; i++) { const d = Math.hypot(x - p.x, z - p.z), k = Math.min(1, sp / 60 / d); p.x += (x - p.x) * k; p.z += (z - p.z) * k; p.vx = p.vz = 0; st(1); if (stop && stop()) break; } };
var hunting = () => { Stealth.know(a, p.x, p.y, p.z, true, 'sight'); a.aware = 1; e.mood = 'stalk'; a.pt = time; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('quiet when close: creeping up on him 150 cm off it makes no sound and is never on his tracker; 240 cm off it scratches, and he sees it on the tracker', Q, run(`
  hold(); putP(576, 0, 262); st(2); count();
  const watch = (x) => { putB(x, 0, 262); e.brain = 'pose'; e.mood = 'stalk'; heard.length = 0; let on = 0, hushed = 0;      // (it creeps 6 cm/s: the tracker sees it move)
    for (let i = 0; i < 6 * 60; i++) { e.x += (i % 240 < 120 ? 0.1 : -0.1); a.d = Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z); st(1); if (e.hush) hushed++; if (GAME.tracker.list.includes(e)) on++; }
    return { d: Math.round(a.d), sounds: heard.length, on, hushed }; };
  const close = watch(426), far = watch(340);
  return { close, far, err: ERRORS };`),
  v => clean(v) && v.close.d < 200 && v.close.sounds === 0 && v.close.on === 0 && v.close.hushed === 360 && v.far.d > 220 && v.far.sounds >= 1 && v.far.on > 0 && v.far.hushed === 0);

test('round behind him: in the hall wall ahead of him as he looks its way, it goes through the walls and comes out behind his back, 150 to 260 cm off', Q, run(`
  PT.flank[0] = 1; hold(); putP(700, 0, 262); deg(-90, 0); st(2);
  putB(619, 30, 219, 12); hunting(); e.unseen = true; e.sqT = PT.hide; a.flT = 0;
  const was = { x: e.x, y: e.y, z: e.z }, f0 = ahead(was);
  let jumped = null;
  for (let i = 0; i < 60 && !jumped; i++) { const q = { x: e.x, y: e.y, z: e.z }; st(1); if (Math.hypot(e.x - q.x, e.z - q.z) > 50) jumped = { x: e.x, y: e.y, z: e.z }; }
  return { f0: +f0.toFixed(2), jumped: !!jumped, behind: jumped && +ahead(jumped).toFixed(2), d: jumped && Math.round(Math.hypot(jumped.x - p.x, jumped.y - p.y, jumped.z - p.z)), mood: e.mood, err: ERRORS };`),
  v => clean(v) && v.f0 > 0.6 && v.jumped && v.behind < -0.3 && v.d >= 140 && v.d <= 270);

test('waiting at a way in: stalking him from behind, it goes to a hole into the walls near where he is, waits just inside out of sight and without a sound; he walks up to the hole: it bursts out at him and gets to him', Q, run(`
  PT.lurk[0] = 1; hold(); AI.dark = false; p.torch = true; putP(720, 0, 470); deg(-90, 0); st(2);
  const ways = Prowler.ways(), one = ways.filter(w => Math.round(w.x) === 774 && Math.round(w.z) === 641); ways.length = 0; ways.push(...one);      // (the mouse hole in the front wall alone, and it starts near it: its way there keeps off him)
  putB(840, 0, 630); hunting(); a.lkT = 0;
  let waiting = null;
  for (let i = 0; i < 15 * 60 && !waiting; i++) { st(1); if (a.lk && a.lkW) waiting = { x: e.x, y: e.y, z: e.z }; }
  if (!waiting) return { waiting: false, mood: e.mood, err: ERRORS };
  heard.length = 0; count(); st(40);
  const hole = a.lkM && Math.round(Math.hypot(a.lkM.x - e.x, a.lkM.y - e.y, a.lkM.z - e.z)), holeAny = Math.min(...Object.values(L.plan.rooms).flatMap(r => [...r.mouseholes, ...r.outlets, ...r.pipeholes, ...r.vents]).map(h => { const b = h.box; return Math.round(Math.hypot((b[0] + b[3]) / 2 - e.x, Math.max(b[1], b[4] - 9) - e.y, (b[2] + b[5]) / 2 - e.z)); }));
  const still = { mood: e.mood, lk: !!a.lk, hush: !!e.hush, unseen: !!e.unseen, sounds: heard.length, hole, holeAny, mouth: a.lkM && [a.lkM.x, a.lkM.y, a.lkM.z].map(Math.round).join(), moved: Math.round(dist(waiting)), at: [e.x, e.y, e.z].map(Math.round).join() };
  const moods = [e.mood], m = a.lkM; let near = Infinity;
  walk(m.x + (m.x > 950 ? -20 : m.x < 10 ? 20 : 0), m.z + (m.z > 630 ? -20 : m.z < 10 ? 20 : 0), 100, () => { near = Math.min(near, Math.hypot(p.x - e.x, p.z - e.z)); if (moods[moods.length - 1] !== e.mood) moods.push(e.mood); return e.mood === 'strike'; });
  let out = false, close = Infinity;      // and out of the wall at him
  for (let i = 0; i < 4 * 60; i++) { st(1); if (!e.unseen) out = true; close = Math.min(close, a.d); if (moods[moods.length - 1] !== e.mood) moods.push(e.mood); }
  return { waiting: true, still, near: Math.round(near), moods: moods.join(), out, close: Math.round(close), err: ERRORS };`),
  v => clean(v) && v.waiting && v.still.mood === 'stalk' && v.still.lk && v.still.hush && v.still.unseen && v.still.sounds === 0 && v.still.hole <= 26 && v.still.holeAny === v.still.hole && v.still.mouth === '774,0,641' && v.still.moved < 5 && /^stalk,strike/.test(v.moods) && v.near > 40 && v.out && v.close < 15);

test('doubling back: giving up after a hunt in which it had him, it goes off (heard going), then comes back on the quiet to where it lost him', Q, run(`
  PT.double[0] = 1; PT.double[1] = [7, 7]; hold(); putP(576, 0, 252); p.torch = false; AI.dark = true; st(4);
  putB(426, 0, 262); st(2); const at = { x: p.x, y: p.y, z: p.z };
  e.mood = 'search'; Stealth.know(a, at.x, at.y, at.z, true, 'sight'); a.menace = 0; a.aware = 0; a.places = []; a.srT = time; st(1);
  const gave = e.mood, dbl = a.dbl > time, patrol = a.patrol > time;
  count(); heard.length = 0; let away = 0, sly = false, back = Infinity, slyMoods = new Set(), going = 0, slyHeard = [], end = '';
  for (let i = 0; i < 30 * 60; i++) {
    const h0 = heard.length; st(1);
    if (!sly && a.sly) sly = true;
    if (!sly) { away = Math.max(away, dist(at)); going += heard.length - h0; continue; }
    if (!a.sly) { end = e.mood; break; }                  // (it found him, or gave up: what it does then is not on the quiet)
    slyMoods.add(e.mood); slyHeard.push(...heard.slice(h0)); back = Math.min(back, dist(at));
  }
  return { gave, dbl, patrol, away: Math.round(away), going, sly, slyMoods: [...slyMoods].join(), slyHeard, back: Math.round(back), end, err: ERRORS };`),
  v => clean(v) && v.gave === 'giveup' && v.dbl && !v.patrol && v.away > 200 && v.going >= 1 && v.sly && /investigate/.test(v.slyMoods) && v.slyHeard.length === 0 && v.back < 90);

test('the Megaroach never waits in a hole: it does not fit in a wall', '?mode=hunt&noe&god&stalker=megaroach', run(`
  PT.lurk[0] = 1; hold(); AI.dark = false; p.torch = true; putP(720, 0, 470); deg(-90, 0); st(2);
  putB(840, 0, 630); hunting(); a.lkT = 0; let lk = 0;
  for (let i = 0; i < 10 * 60; i++) { st(1); if (a.lk) lk++; }
  return { lk, ways: Prowler.ways().length, err: ERRORS };`),
  v => clean(v) && v.lk === 0);

done();
