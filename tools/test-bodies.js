// Tests for the use key on a dead bug (js/hands.js, Greg 12-18): a leg pulled off one with legs, to swing in place of the fists
// for Hands.tune.leg.swings swings or .time seconds; a body squished flat (Kills.squish, js/kills.js); the use key not knocking as well.
// Run:  node tools/test-bodies.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,kills,rig,models-,secrets,tilt';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&god';

// helpers that run inside the page, in front of each test's own code
const PRE = `
// stand in the hall facing west, looking down at the floor ahead
var stand = (pitch) => { enemies.length = 0; corpses.length = 0; p.x = 576; p.y = 0; p.z = 252; p.vx = p.vy = p.vz = 0; deg(-90, pitch === undefined ? -40 : pitch); st(2); };
var bug = (type, ahead) => spawn(type, 576 - ahead, 0, 252, { brain: 'pose', yaw: 0 });
// a body of that kind lying that far ahead of him (killed, left to land, put there)
var body = (type, ahead) => { const e = bug(type, ahead); Hit.by = 'test'; dmgEnemy(e, 999); st(90); e.x = 576 - ahead; e.z = 252; e.y = 0; e.vx = e.vy = e.vz = 0; e.fling = null; st(1); return e; };
// one press of the use key, and the sounds it made
var SN = []; for (const k of ['at', 'ui']) { const f = Snd[k]; Snd[k] = (n, ...r) => { SN.push(n); return f(n, ...r); }; }
var use = () => { SN.length = 0; J.use = true; st(1); return SN.slice(); };
// one swing (the fire key), then wait until the next may come
var swing = () => { K.fire = true; st(1); K.fire = false; st(Math.ceil(Hands.tune.leg.cd * 60) + 1); };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('a dead roach: the use key pulls a leg off it (the fists come to hand, holding it), then squishes it flat; then it only knocks', HUNT, run(`
  stand(); p.wi = p.weapons.length - 1; const c = body('roach', 6), was = p.weapons[p.wi];
  const s1 = use(), leg = Hands.leg && Object.assign({}, Hands.leg), hands = p.weapons[p.wi];
  const n0 = Kills.splats.length, s2 = use(), flat = !!c.squashed, splat = Kills.splats.length - n0, legAfter = Hands.leg && Hands.leg.n;
  const s3 = use();
  return { was, lying: corpses.includes(c), s1, leg: leg && { type: leg.type, n: leg.n, dmg: leg.dmg, reach: Math.round(leg.reach), t: leg.t }, hands, legless: !!c.legless, s2, flat, splat, legAfter, s3, err: ERRORS };`),
  v => clean(v) && v.lying && v.s1.includes('prise') && !v.s1.includes('knock') && v.leg && v.leg.type === 'roach' && v.leg.n === 8 && v.leg.dmg === 4 && v.leg.reach === 12 && v.leg.t > 29.9
    && v.hands === 'hands' && v.legless && v.s2.includes('squelch') && !v.s2.includes('knock') && v.flat && v.splat === 1 && v.legAfter === 8 && v.s3.some(n => n === 'knock' || n === 'hollow'));

test('the roach leg: one swing kills a roach 11 cm off (out of a punch\'s reach); it snaps on its 8th swing, hit or miss', HUNT, run(`
  stand(); body('roach', 6); use(); deg(-90, 0); st(15);      // (the pull takes a moment)
  const far = bug('roach', 11); swing(); const killed = far.dead, n1 = Hands.leg && Hands.leg.n;
  enemies.length = 0; for (let i = 0; i < 6; i++) swing(); const n7 = Hands.leg && Hands.leg.n;
  swing(); const gone = Hands.leg === null;
  const punchReach = Hands.tune.reach;
  return { killed, n1, n7, gone, punchReach, err: ERRORS };`),
  v => clean(v) && v.killed && v.punchReach < 11 && v.n1 === 7 && v.n7 === 1 && v.gone);

test('the leg goes after 30 seconds unswung; a reset takes it', HUNT, run(`
  stand(); body('roach', 6); use(); const had = !!Hands.leg;
  st(29 * 60); const still = !!Hands.leg; st(61); const gone = Hands.leg === null;
  body('roach', 6); stand(); body('roach', 6); use(); const again = !!Hands.leg; fire('reset'); const reset = Hands.leg === null;
  return { had, still, gone, again, reset, err: ERRORS };`),
  v => clean(v) && v.had && v.still && v.gone && v.again && v.reset);

test('any bug with legs gives one, a bigger bug a longer, harder one; a grub has none: the use key squishes it at once', HUNT, run(`
  const out = {};
  for (const t of ['ant', 'spider', 'brute', 'larva']) { stand(); Hands.leg = null; body(t, t === 'brute' ? 10 : 6); use(); const g = Hands.leg; out[t] = g ? { dmg: g.dmg, reach: +g.reach.toFixed(1) } : { flat: !!corpses[0] && !!corpses[0].squashed }; }
  return { out, err: ERRORS };`),
  v => clean(v) && v.out.ant.dmg < 4 && v.out.ant.reach < 12 && v.out.spider.dmg === 4 && v.out.brute.dmg > 4 && v.out.brute.reach > 12 && v.out.larva.flat === true);

test('nothing to use: a body out of reach, behind him, or past a wall is left alone (the use key knocks as ever)', HUNT, run(`
  stand(); const c = body('roach', 30); const s1 = use(); const far = !Hands.leg && !c.squashed;
  stand(); const b = body('roach', 6); deg(90, -40); st(1); const s2 = use(); const behind = !Hands.leg && !b.squashed;
  stand(); const w = { x0: 568, y0: 0, z0: 230, x1: 570, y1: 60, z1: 275, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(w); const d = body('roach', 14); deg(-90, -20); st(1); const s3 = use(); const walled = !Hands.leg && !d.squashed;      // (a thin wall 6 cm ahead, the body just past it)
  return { far, behind, walled, s1, s3, err: ERRORS };`),
  v => clean(v) && v.far && v.behind && v.walled);

test('a flat body with no leg left does not stand in the way of a fresh one behind it; a leg run out while another weapon is in hand goes without a word', HUNT + '&all', run(`
  stand(); const a = body('roach', 5); use(); use(); const spent = a.squashed && a.legless; Hands.leg = null;
  const b = body('roach', 9); deg(-90, -30); st(1); const s1 = use(); const fresh = !!Hands.leg && b.legless;
  const other = p.weapons.find(k => k !== 'hands' && WEAPONS[k]); p.wi = p.weapons.indexOf(other); st(2); const said = []; const sy = window.say; window.say = (...r) => { said.push(r.join('|')); return sy(...r); };
  SN.length = 0; Hands.leg.t = 0.1; st(12); const gone = Hands.leg === null, quiet = !SN.includes('crunch') && !said.some(t => /snaps/.test(t));
  return { spent, fresh, s1, gone, quiet, other, held: p.weapons[p.wi], err: ERRORS };`),
  v => clean(v) && v.spent && v.fresh && v.other && v.held === v.other && v.gone && v.quiet);

test('a leg\'s hit counts as a crush, as a punch does (js/tilt.js)', HUNT, run(`
  stand(); const e = bug('roach', 50);
  return { leg: Tilt.mult(e, 'leg'), hands: Tilt.mult(e, 'hands'), err: ERRORS };`),
  v => clean(v) && v.leg === v.hands);

done();
