// Tests for fall damage (FALL and fall() in js/player.js): a drop of 80 cm or more costs hearts by how far he fell; never on Easy;
// on Normal never his last heart; on Hard it can be, and a drop of 220 cm or more kills him; the jetpack braking a fall saves him.
// Run:  node tools/test-fall.js
'use strict';
process.env.TBH_ONLY = 'house,modes';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe', GOD = '?mode=hunt&noe&god';

// the hall's floor (y 0) at x 500, z 260, under its ceiling (240): drop him from h with hp hearts on a difficulty, till he lands
const PRE = `
var died = 0, d0 = die; die = function () { died++; return d0.apply(this, arguments); };
var falls = []; on('fall', (d, n) => falls.push([Math.round(d), n]));
var drop = (h, diff, hp, during) => {
  setDifficulty(diff); p.hp = hp || p.maxhp; p.inv = 0; const hp0 = p.hp, died0 = died; falls.length = 0;
  p.x = 500; p.y = h; p.z = 260; p.vx = p.vy = p.vz = 0; p.onGround = false; p.hook = null; p.cling = null;
  for (let i = 0; i < 600 && !(i > 2 && p.onGround); i++) { if (during) during(); st(1); }
  st(3);
  return { lost: hp0 - p.hp, hp: p.hp, died: died - died0, fell: falls.slice(), y: Math.round(p.y) };
};
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('on Normal: a drop under 80 cm costs nothing; over 80 one heart, over 150 two, over 220 three', HUNT, run(`
  const r = [60, 110, 190, 232].map(h => drop(h, 'normal'));
  return { lost: r.map(x => x.lost).join(), died: r.reduce((a, x) => a + x.died, 0), y: r.map(x => x.y).join(), err: ERRORS };`),
  v => clean(v) && v.lost === '0,1,2,3' && v.died === 0 && v.y === '0,0,0,0');

test('on Normal a fall never takes his last heart: on 2 hearts a long drop leaves 1, on 1 heart it leaves 1', HUNT, run(`
  const a = drop(232, 'normal', 2), b = drop(110, 'normal', 1);
  return { a: a.hp, b: b.hp, died: a.died + b.died, err: ERRORS };`),
  v => clean(v) && v.a === 1 && v.b === 1 && v.died === 0);

test('on Hard a drop of 220 cm or more kills him from full hearts; a shorter one costs hearts and can take his last', HUNT, run(`
  const a = drop(232, 'hard'), b = drop(110, 'hard'), c = drop(110, 'hard', 1);
  return { a: a.died, b: [b.lost, b.died].join(), c: c.died, err: ERRORS };`),
  v => clean(v) && v.a === 1 && v.b === '1,0' && v.c === 1);

test('on Easy no fall costs anything', HUNT, run(`
  const a = drop(232, 'easy'); setDifficulty('normal');
  return { lost: a.lost, died: a.died, err: ERRORS };`),
  v => clean(v) && v.lost === 0 && v.died === 0);
test('  nor with ?god', GOD, run(`
  const a = drop(232, 'normal');
  return { lost: a.lost, err: ERRORS };`),
  v => clean(v) && v.lost === 0);

test('the jetpack braking a long drop saves him: only the drop after he let go of it counts', HUNT, run(`
  p.jet = true; p.fuel = p.maxFuel = 2.5;
  const a = drop(232, 'normal', 0, () => { K.jump = p.y < 150 && p.y > 40 && p.vy < -5; });
  K.jump = false;
  return { lost: a.lost, fell: a.fell, err: ERRORS };`),
  v => clean(v) && v.fell.length === 1 && v.fell[0][0] < 150 && v.lost === v.fell[0][1]);

test('a jump on the floor, and being put somewhere (a respawn, ?at), is not a fall', HUNT, run(`
  setDifficulty('normal'); p.hp = p.maxhp; falls.length = 0;
  p.x = 500; p.y = 0; p.z = 260; p.vx = p.vy = p.vz = 0; st(5); J.jump = true; K.jump = true; st(1); K.jump = false; st(90);
  const hop = falls.length;
  p.y = 232; p.fallAt = 0; p.fallD = 500; st(1); const after = p.fallD;
  p.x = 500; p.y = 0.01; p.vy = 0; p.fallD = 300; die(); st(10);
  return { hop, after: Math.round(after), lost: p.maxhp - p.hp, falls: falls.length, err: ERRORS };`),
  v => clean(v) && v.hop === 0 && v.after < 10 && v.lost === 0 && v.falls === 0);

test('killed by a bug in mid-fall in a Hunt, he comes back where he came in and that fall is forgotten (even when he came in close by)', HUNT, run(`
  setDifficulty('normal'); falls.length = 0;
  p.cp = { x: 500, y: 0, z: 260 }; p.x = 500; p.y = 5; p.z = 260; p.vy = -150; p.onGround = false; p.fallD = 100; p.fallAt = 5;
  p.hp = 0; die(); st(20);
  return { hp: p.hp, max: p.maxhp, falls: falls.length, err: ERRORS };`),
  v => clean(v) && v.hp === v.max && v.falls === 0);

test('walking down a long slope is not a fall: down the 2x4 in the living room wall, then off its foot', HUNT, run(`
  setDifficulty('normal'); p.hp = p.maxhp; falls.length = 0;
  p.x = 480; p.y = 126.5; p.z = 484; p.vx = p.vy = p.vz = 0; st(10); p.yaw = Math.PI; K.w = true;
  let most = 0, n = 0; for (; n < 200 && p.z < 516; n++) { st(1); most = Math.max(most, p.fallD || 0); } K.w = false; st(30);
  return { most: Math.round(most), z: Math.round(p.z), y: Math.round(p.y), lost: p.maxhp - p.hp, err: ERRORS };`),
  v => clean(v) && v.z >= 516 && v.most < 5 && v.lost === 0);

done();
