// Tests for the damage tilt (js/tilt.js, and the "who made this hit" tag `Hit` in js/core.js): in the Hunt the right tool does x1.5, the
// wrong one x0.5, the rest x1; untagged damage, the big ones, the Deathmatch and the Campaign are not touched; the Pest Guide is made from the table.
// Run:  node tools/test-tilt.js
'use strict';
process.env.TBH_ONLY = 'house,modes,tilt,kills,rig,models-,hands,saltrifle,swatter,rocket,ammo,audio';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&god&all', DM = '?mode=deathmatch&level=house&noe&god&all', CAMP = '?mode=campaign&noe&god';

const PRE = `
var stand = () => { enemies.length = 0; corpses.length = 0; p.x = 576; p.y = 0; p.z = 252; p.vx = p.vy = p.vz = 0; deg(-90, 0); st(2); };
var bug = (type, ahead) => { const e = spawn(type, 576 - (ahead || 100), 0, 252, { brain: 'pose', yaw: 0 }); e.hp = e.maxhp = 100; return e; };
var aimAt = q => { const m = mid(q), dx = m[0] - p.x, dy = m[1] - (p.y + EYE), dz = m[2] - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
// the damage a hit tagged "by" of "d" does to a bug of this type: hp lost
var lose = (type, by, d) => { const e = bug(type); if (by) Hit.by = by; dmgEnemy(e, d === undefined ? 1 : d); const l = 100 - e.hp; e.dead = true; return +l.toFixed(4); };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

// the table, written out again here so a slip in js/tilt.js shows: [type, soft classes, tough classes]
const ROWS = [
  ['ant', ['chem'], ['blast']], ['larva', ['chem'], ['blast']], ['silverfish', ['chem'], ['blast']],
  ['roach', ['salt'], ['shock']], ['fly', ['shock', 'swat'], ['salt']], ['moth', ['shock', 'swat'], ['salt']],
  ['spider', ['pin'], ['chem']], ['centipede', ['pin'], ['chem']], ['spitter', ['crush'], ['chem']],
  ['brute', ['blast'], ['salt', 'shock']], ['queen', ['pin'], ['chem']], ['widow', ['pin'], ['chem']]
];
// a class's weapon tags, as the weapons set them
const TAGS = { shock: ['blaster'], salt: ['scatter', 'saltrifle'], chem: ['spray', 'bomb'], pin: ['rifle'], blast: ['rocket'], swat: ['swatter'], crush: ['hands', 'stomp'] };

test('every bug family x every class in the table: the right tool x1.5, the wrong x0.5, anything else x1 (all weapon tags)', HUNT, run(`
  const rows = ${JSON.stringify(ROWS)}, tags = ${JSON.stringify(TAGS)}, bad = []; let n = 0;
  for (const [type, soft, tough] of rows) for (const cls in tags) for (const by of tags[cls]) {
    const want = soft.includes(cls) ? 1.5 : tough.includes(cls) ? 0.5 : 1, got = lose(type, by); n++;
    if (Math.abs(got - want) > 1e-6) bad.push(type + '/' + by + ' ' + got + ' want ' + want);
  }
  return { n, bad: bad.slice(0, 8), err: ERRORS };`),
  v => clean(v) && v.n === 12 * 10 && v.bad.length === 0);

test('untagged damage is x1; a tag with no class (cutter, wire, glue, lamp, vacuum, plasma, an unknown one) is x1; a bug with no row (nest) is x1', HUNT, run(`
  const plain = ['ant', 'roach', 'fly', 'spider', 'brute', 'spitter'].map(t => lose(t, null)).join();
  const none = ['cutter', 'wire', 'glue', 'lamp', 'vacuum', 'plasma', 'script', 'nonsense'].map(by => lose('roach', by) + '/' + lose('spider', by)).join();
  return { plain, none, nest: [lose('nest', 'saltrifle'), lose('nest', 'bomb'), lose('nest', 'rocket')].join(), err: ERRORS };`),
  v => clean(v) && v.plain === '1,1,1,1,1,1' && v.none === Array(8).fill('1/1').join() && v.nest === '1,1,1');

test('the tag is taken by the very next hit and is gone: a second, untagged hit is x1; a hit on a dead bug does not keep it; Hit.src is set while the hit is dealt and cleared after', HUNT, run(`
  const e = bug('roach'); Hit.by = 'saltrifle'; const seenL = []; on('hit', () => { seenL.push(Hit.src); });
  dmgEnemy(e, 1); const a = 100 - e.hp, afterBy = Hit.by, afterSrc = Hit.src;
  dmgEnemy(e, 1); const b = 100 - e.hp - a;
  e.dead = true; Hit.by = 'saltrifle'; dmgEnemy(e, 1); const stale = Hit.by;
  const seen = seenL.join('|');
  return { a, b, seen, afterBy, afterSrc, stale, err: ERRORS };`),
  v => clean(v) && v.a === 1.5 && v.b === 1 && v.seen === 'saltrifle|' && v.afterBy === null && v.afterSrc === null && v.stale === null);

test('the bigger numbers read from Tilt.tune: change right and wrong and the damage follows; Tilt.tune.on = false turns it off', HUNT, run(`
  const T = Tilt.tune, r0 = T.right, w0 = T.wrong;
  T.right = 2; T.wrong = 0.25; const a = [lose('roach', 'saltrifle'), lose('roach', 'blaster'), lose('roach', 'spray')].join();
  T.right = r0; T.wrong = w0; T.on = false; const off = lose('roach', 'saltrifle'); T.on = true; const on = lose('roach', 'saltrifle');
  return { a, off, on, err: ERRORS };`),
  v => clean(v) && v.a === '2,0.25,1' && v.off === 1 && v.on === 1.5);

test('the big ones loose in the house and their end fights are outside the table (a bug marked prowler or mr takes x1 whatever hits it)', HUNT, run(`
  const out = [];
  for (const flag of ['prowler', 'mr']) { const e = bug('roach'); e[flag] = true; Hit.by = 'blaster'; dmgEnemy(e, 1); out.push(100 - e.hp); e.dead = true; }
  const e = bug('roach'); e.prowler = true; e.onDmg = (b, d) => d * 0.2; Hit.by = 'saltrifle'; dmgEnemy(e, 1); out.push(+(100 - e.hp).toFixed(3));
  return { out: out.join(), err: ERRORS };`),
  v => clean(v) && v.out === '1,1,0.2');

test('the stalker\'s own armour (e.onDmg) still applies on top of the tilt: a bug with onDmg gets its damage tilted first, then cut', HUNT, run(`
  const e = bug('roach'); e.onDmg = (b, d) => d - 0.25; Hit.by = 'saltrifle'; dmgEnemy(e, 1);
  return { lost: +(100 - e.hp).toFixed(3), err: ERRORS };`),
  v => clean(v) && v.lost === 1.25);

test('the Deathmatch: nothing is tilted', DM, run(`
  const out = [];
  for (const [type, by] of [['roach', 'saltrifle'], ['roach', 'blaster'], ['ant', 'spray'], ['spider', 'rifle'], ['brute', 'rocket']]) out.push(lose(type, by));
  return { out: out.join(), err: ERRORS };`),
  v => clean(v) && v.out === '1,1,1,1,1');

test('the Campaign: nothing is tilted', CAMP, run(`
  const out = [];
  for (const [type, by] of [['roach', 'saltrifle'], ['roach', 'blaster'], ['ant', 'spray'], ['spider', 'rifle'], ['brute', 'rocket']]) out.push(lose(type, by));
  return { out: out.join(), tilt: !!window.Tilt, err: ERRORS };`),
  v => clean(v) && v.out === '1,1,1,1,1');

// ---- the real weapons set their tags: a hit by the thing itself, not by hand ----
test('the real weapons set their tags: the Zapper\'s shot at a roach does half, the Salt Rifle\'s grains at a roach half as much again, a fist on a spitter half as much again (each against the same hit with the tilt off)', HUNT, run(`
  const out = {};
  const shoot = (w, type, ahead, frames) => {
    stand(); const e = bug(type, ahead); aimAt(e); p.wi = p.weapons.indexOf(w); p.fireCd = 0; K.fire = true; st(1); K.fire = false; st(frames);
    return +(100 - e.hp).toFixed(4);
  };
  SaltRifle.tune.spread = 0;
  for (const [w, type, ahead, frames] of [['blaster', 'roach', 80, 30], ['saltrifle', 'roach', 80, 30], ['hands', 'spitter', 8, 12]]) {
    Tilt.tune.on = true; const on = shoot(w, type, ahead, frames); Tilt.tune.on = false; const off = shoot(w, type, ahead, frames); Tilt.tune.on = true;
    out[w] = { on, off, ratio: off ? +(on / off).toFixed(3) : null };
  }
  return { out, err: ERRORS };`),
  v => clean(v) && v.out.blaster.off > 0 && v.out.blaster.ratio === 0.5 && v.out.saltrifle.off > 0 && v.out.saltrifle.ratio === 1.5 && v.out.hands.off > 0 && v.out.hands.ratio === 1.5);

test('the Bug Bomb\'s fog, which hurts by hand, is tilted too: chem is x1.5 on an ant, x1 on a roach, x0.5 on a spider', HUNT, run(`
  const a = bug('ant'), r = bug('roach'), s = bug('spider');
  const t = e => Tilt.apply(e, 1, 'bomb');
  return { ant: t(a), roach: t(r), spider: t(s), err: ERRORS };`),
  v => clean(v) && v.ant === 1.5 && v.roach === 1 && v.spider === 0.5);

test('the Pest Guide: one line per family from the table; every type of the table is named on exactly one line, with its good and poor tools', HUNT, run(`
  const g = Tilt.guide(), names = g.map(x => x.kinds).join(', ').split(', ');
  const types = Object.keys(Tilt.tune.bugs).map(t => BUGNAME[t]);
  return { lines: g.length, names: names.slice().sort().join() === types.slice().sort().join(), roach: g.find(x => x.kinds === 'Roach'), brute: g.find(x => x.kinds === 'Stag beetle'), err: ERRORS };`),
  v => clean(v) && v.lines === 6 && v.names && v.roach.good === 'salt' && v.roach.poor === 'the Zapper' && v.brute.good === 'rockets' && v.brute.poor === 'salt, the Zapper');

done();
