// Tests for the Hunt's pace (js/pace.js): quiet, the warning, a swarm that is after him, rest; none on a man who is nearly dead, fresh
// from a death or being hunted; the late hunt's kinds, broods and bursts get nastier; ?pace=off is the Hunt as it was.
// Run:  node tools/test-pace.js
'use strict';
process.env.TBH_ONLY = 'den,modes,audio,ammo,rig,models-,nav,ai,stealth,prowler,pace';
const { test, done } = require('./harness');
const Q = '?mode=hunt&god&all&stalker=off&level=den&pace=on', clean = v => v.err && !v.err.length;
const run = b => `(() => { const nests = () => enemies.filter(e => e.type === 'nest' && !e.dead), kill = n => { for (const e of nests().slice(0, n)) dmgEnemy(e, 1e6); st(2); }, H = MODES.hunt.game; ${b} })()`;
const BIG = `const BIG = { spider: 1, spitter: 1, centipede: 1, widow: 1, brute: 1 }; const share = f => { let b = 0; const k = {}; for (let i = 0; i < 3000; i++) { const q = f(); k[q] = (k[q] || 0) + 1; if (BIG[q]) b++; } return [b / 3000, k]; };`;

test('quiet at first for 75 s at least, then the warning, a swarm all after him, then rest', Q, run(`
  const first = Pace.t; Pace.t = 0.1; Pace.sent = ''; Pace.tune.sent = 0; const seen = [], n0 = enemies.length; let keen = 0; for (let s = 0; s < 40 * 60 && Pace.mode !== 'rest'; s += 10) { p.hp = p.maxhp; Pace.stress = 0; st(10); if (seen[seen.length - 1] !== Pace.mode) seen.push(Pace.mode); keen = Math.max(keen, Pace.gangs.length); }
  return { first, seen, keen, err: ERRORS };`), v => clean(v) && v.first >= 75 && v.seen.join().endsWith('warn,swarm,rest') && v.keen >= 3);
test('no swarm on him with hardly a heart left, just after a death, or with the stress high', Q, run(`
  Pace.tune.sent = 0; const go = () => { Pace.mode = 'quiet'; Pace.t = 0.01; Pace.stress = 0; st(2); const m = Pace.mode; Pace.mode = 'quiet'; return m; };
  const ok = go(); p.hp = 1; const low = go(); p.hp = p.maxhp; st(1); H.deaths++; st(1); const died = go(); return { ok, low, died, err: ERRORS };`), v => clean(v) && v.ok === 'warn' && v.low === 'quiet' && v.died !== 'warn');
test('loud noises bring the next one on sooner', Q, run(`Pace.mode = 'quiet'; Pace.t = 60; fire('noise', p.x, p.y, p.z, 1, 'bang'); const a = Pace.t; fire('noise', p.x, p.y, p.z, 0.15, 'hands'); return { a, b: Pace.t, err: ERRORS };`), v => clean(v) && v.a === 56 && v.b === 56);
test('a swarm\'s bugs lose heart after half a minute', Q, run(`const e = { ai: { keen: true } }; Pace.gangs.push({ e, t: time + 0.2 }); st(30); return { keen: e.ai.keen, n: Pace.gangs.length, err: ERRORS };`), v => clean(v) && v.keen === false && v.n === 0);
test('the big kinds: about a third of those that come at the start, 70% with one nest left, stag beetles among them; the hunt pack grows, the brood shrinks', Q, run(BIG + `
  const w = MODES.hunt.wander(), a = share(() => Pace.kind(w)), g0 = Pace.gone(); kill(H.total - 1); p.hp = p.maxhp; st(2); const b = share(() => Pace.kind(w)), h = share(() => Pace.hatch() || 'larva');
  return { g0, g1: Pace.gone(), a: a[0], a1: a[1].brute || 0, b: b[0], brute: b[1].brute || 0, larva: (h[1].larva || 0) / 3000, hunters: AI.hunters, brood: AI.brood, err: ERRORS };`),
  v => clean(v) && v.g0 === 0 && v.g1 === 1 && Math.abs(v.a - 0.35) < 0.05 && !v.a1 && Math.abs(v.b - 0.7) < 0.05 && v.brute > 100 && v.larva < 0.4 && v.hunters === 2 && v.brood === 2);
test('what bursts out of a nest gets worse, nest by nest', Q, run(`
  const out = []; for (let i = 0; i < 3; i++) { const was = new Set(enemies); kill(1); st(40); out.push(enemies.filter(e => !was.has(e) && e.ai && e.ai.keen).map(e => e.type).sort().join()); } return { out, err: ERRORS };`), v => clean(v) && !/spider|centipede/.test(v.out[0]) && /spider|centipede|widow/.test(v.out[2]));
test('in the rest nothing new comes at all; the moth still comes, by the mix', Q, run(`
  for (const e of enemies) if (e.type !== 'nest' && !e.dead) dmgEnemy(e, 1e6); AI.brood = 0; Pace.tune.late.brood = [0, 0]; st(2); H.more = true; Pace.mode = 'rest'; Pace.t = 99; const n = enemies.filter(e => !e.maggot).length; st(60 * 12); const more = enemies.filter(e => !e.maggot).length > n;
  const w0 = MODES.hunt.wander(); kill(2); const w1 = MODES.hunt.wander(); return { more, m0: w0.moth || 0, m1: w1.moth || 0, err: ERRORS };`), v => clean(v) && !v.more && !v.m0 && v.m1 > 0);
test('?pace=off: the Hunt as it was', '?mode=hunt&god&all&stalker=off&level=den&pace=off', run(`const b = AI.brood; st(30); return { on: Pace.on, h: AI.hunters, same: AI.brood === b, err: ERRORS };`), v => clean(v) && !v.on && !v.h && v.same);
done();
