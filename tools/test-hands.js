// Tests for bare hands and the bug poison (js/hands.js), and for finding the weapons in the sandbox (arm() in js/modes.js).
// Run:  node tools/test-hands.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&god';

// helpers that run inside the page, in front of each test's own code
const PRE = `
var lying = () => pickups.filter(k => k.kind !== 'health' && !k.taken);
// stand on a pickup: on its spot, or the nearest spot round it with room for the player (one lying against a wall)
var to = k => {
  p.vx = p.vy = p.vz = 0; p.y = k.y - 3;
  for (let r = 0; r <= 4; r += 0.5) for (let a = 0; a < 8; a++) { p.x = k.x + Math.cos(a * 0.785) * r; p.z = k.z + Math.sin(a * 0.785) * r; if (!nearQ(p.x - 2, p.y + 0.01, p.z - 2, p.x + 2, p.y + 6, p.z + 2).some(b => overlap({ x: p.x, y: p.y + 0.01, z: p.z, r: p.r, h: p.h }, b))) { st(2); return; } }
  st(2);
};
// stand in the hall facing west, looking down at the floor ahead; a bug that stands still, its feet that far ahead
var stand = (pitch) => { enemies.length = 0; p.x = 576; p.y = 0; p.z = 252; p.vx = p.vy = p.vz = 0; deg(-90, pitch === undefined ? -40 : pitch); st(2); };
var bug = (type, ahead) => spawn(type, 576 - ahead, 0, 252, { brain: 'pose', yaw: 0 });
// one punch, then wait until the next may come
var punch = () => { K.fire = true; st(1); K.fire = false; st(Math.ceil((Hands.poison > 0 ? Hands.tune.poison.cd : Hands.tune.cd) * 60) + 1); };
// punches until it dies (put back each time: a punch shoves it): how many, or -1 if that many did not do it
var punches = (e, most) => { const x = e.x, z = e.z; let n = 0; while (!e.dead && n < most) { e.x = x; e.z = z; punch(); n++; } return e.dead ? n : -1; };
var texts = () => { const out = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'fillText' ? (s => out.push(s)) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540); return out; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('hunt in the house: fists only; the weapons, the hook and the jetpack lie at places of their tiers, two jars of poison at others, dealt afresh each game', HUNT, run(`
  const T = GAME.tune.finds, deals = new Set(), first = { weapons: p.weapons.join(), wi: p.wi };
  let wrong = 0, jars = 0, places = true, kinds = '';
  for (let i = 0; i < 8; i++) {
    reset();
    const l = lying(), at = k => L.finds.find(s => s.x === k.x && s.y === k.y && s.z === k.z);
    kinds = l.filter(k => k.kind !== 'poison').map(k => k.kind).sort().join(); jars = l.filter(k => k.kind === 'poison').length;
    places = places && l.every(at) && new Set(l.map(at)).size === l.length;
    wrong += l.filter(k => T.tier[k.kind] && at(k).tier !== T.tier[k.kind]).length;
    deals.add(l.map(k => k.kind + at(k).x + at(k).z).sort().join());
  }
  return { first, finds: L.finds.length, tiers: [1, 2, 3].map(t => L.finds.filter(s => s.tier === t).length), kinds, jars, places, wrong, deals: deals.size, err: ERRORS };`),
  v => clean(v) && v.first.weapons === 'hands' && v.first.wi === 0 && v.finds >= 10 && v.tiers[0] >= 2 && v.tiers[1] >= 3 && v.tiers[2] >= 3
    && v.kinds === 'blaster,grapple,jet,plasma,scatter,spray' && v.jars === 2 && v.places && v.wrong === 0 && v.deals >= 6);

test('walking onto a weapon puts it in hand and says its key; the hearts and the place you come back to stay as they were', HUNT, run(`
  const cp = { ...p.cp }; p.hp = 3;
  to(lying().find(k => k.kind === 'scatter')); const a = { weapons: p.weapons.join(), wi: p.wi, hp: p.hp, cp: p.cp.x === cp.x && p.cp.z === cp.z, says: msg && msg.title + ' / ' + msg.sub };
  to(lying().find(k => k.kind === 'blaster')); const b = { weapons: p.weapons.join(), wi: p.wi, says: msg && msg.sub };
  J.w1 = true; st(1); const c = p.weapons[p.wi];
  return { a, b, c, left: lying().filter(k => k.kind !== 'poison').map(k => k.kind).sort().join(), err: ERRORS };`),
  v => clean(v) && v.a.weapons === 'hands,scatter' && v.a.wi === 1 && v.a.hp === 3 && v.a.cp && v.a.says === 'SALT SHAKER / Short range, a wide spray of salt. Key 2.'
    && v.b.weapons === 'hands,scatter,blaster' && v.b.wi === 2 && v.b.says.endsWith('Key 3.') && v.c === 'hands' && v.left === 'grapple,jet,plasma,spray');

test('a punch: an ant in one, a roach in two, a stag beetle in eight; left and right in turn', HUNT, run(`
  stand(); const sides = []; const ant = punches(bug('ant', 5), 5);
  stand(); const roach = bug('roach', 6.5); punch(); sides.push(Hands.punch.side); const half = roach.hp; punch(); sides.push(Hands.punch.side); const r = roach.dead;
  stand(-25); const brute = punches(bug('brute', 10.5), 20);
  return { ant, roach: [roach.maxhp, half, r], brute, sides, err: ERRORS };`),
  v => clean(v) && v.ant === 1 && v.roach.join() === '4,2,true' && v.brute === 8 && v.sides[0] === -v.sides[1]);

test('a punch does not land through a wall, nor past its reach, nor when the trigger is not pressed', HUNT, run(`
  stand(0); const wall = { x0: 573, y0: 0, z0: 246, x1: 574, y1: 12, z1: 258, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 };
  let e = bug('roach', 10); const open = e.maxhp; punch(); const hitOpen = open - e.hp;
  stand(0); addBox(wall); e = bug('roach', 10); punch(); const hitWall = e.maxhp - e.hp; removeBox(wall);
  stand(); e = bug('ant', 16); punch(); punch(); const far = !!e.dead;
  stand(); e = bug('ant', 5); st(60); const idle = !!e.dead;
  return { hitOpen, hitWall, far, idle, err: ERRORS };`),
  v => clean(v) && v.hitOpen === 2 && v.hitWall === 0 && v.far === false && v.idle === false);

test('a punch shoves a roach back, a stag beetle less, and never into a wall', HUNT, run(`
  stand(); let e = bug('roach', 6.5); const x0 = e.x; punch(); const roach = x0 - e.x;
  stand(-25); e = bug('brute', 10.5); const x1 = e.x; punch(); const brute = x1 - e.x;
  stand(); const wall = { x0: 563, y0: 0, z0: 240, x1: 564, y1: 12, z1: 264, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(wall);
  e = bug('roach', 6.5); punch(); const stop = e.x - e.r; removeBox(wall);
  return { roach: +roach.toFixed(2), brute: +brute.toFixed(2), stop, err: ERRORS };`),
  v => clean(v) && v.roach >= 4 && v.brute > 0 && v.brute < v.roach && v.stop >= 564);

test('bug poison: full hearts, fists in hand, one punch kills a stag beetle, a black widow and an egg sac; over after 30 seconds; its bar meanwhile', HUNT, run(`
  to(lying().find(k => k.kind === 'scatter')); p.hp = 2;
  to(lying().find(k => k.kind === 'poison'));
  const got = { hp: p.hp === p.maxhp, hand: p.weapons[p.wi], poison: Math.round(Hands.poison), says: msg.title, bar: texts().filter(s => /^BUG POISON [0-9]/.test(s)).length };
  stand(-25); const brute = punches(bug('brute', 10.5), 3);
  stand(-25); const widow = punches(bug('widow', 8), 3);
  stand(-10); const nest = punches(spawn('nest', 566, 0, 252, { brain: 'nest' }), 3); state = 'play';      // (the only nest in a game with none: killing it won)
  st(60 * 31); const after = { poison: Hands.poison, bar: texts().filter(s => /^BUG POISON [0-9]/.test(s)).length };
  stand(-25); const plain = punches(bug('brute', 10.5), 3);
  return { got, brute, widow, nest, after, plain, err: ERRORS };`),
  v => clean(v) && v.got.hp && v.got.hand === 'hands' && v.got.poison === 30 && v.got.says === 'BUG POISON' && v.got.bar === 1
    && v.brute === 1 && v.widow === 1 && v.nest === 1 && v.after.poison === 0 && v.after.bar === 0 && v.plain === -1);

test('hearts dropped by bugs piling up never sweep away the weapons and jars still lying about, nor the level\'s own', HUNT, run(`
  const before = lying().length; const level = pickups.filter(k => !k.litter).length; for (let i = 0; i < 90; i++) pickups.push({ kind: 'health', x: 100 + i, y: 3, z: 260, taken: false, litter: true });
  st(5); return { before, after: lying().length, all: pickups.filter(k => k.litter).length, level, still: pickups.filter(k => !k.litter).length, limit: GAME.tune.litter, err: ERRORS };`),
  v => clean(v) && v.before === 8 && v.after === 8 && v.all <= v.limit && v.still === v.level);

test('waves: each supply drop brings the first weapon or tool not yet found (taken from where it lay), and before round 5 a jar of poison', '?mode=waves&god', run(`
  const out = { start: p.weapons.join(), drops: [] };
  const clear = r => { for (let i = 0; i < 60 * 200 && !(G().round === r && G().rest > 0); i++) { st(1); for (const e of enemies) if (e.type !== 'nest' && !e.dead) dmgEnemy(e, 1e6); } };
  var G = () => GAME.game;
  for (let r = 1; r <= 4; r++) {
    clear(r);
    const d = pickups.filter(k => k.drop && !k.taken), w = d.find(k => k.kind !== 'health' && k.kind !== 'poison');
    out.drops.push({ round: G().round, weapon: w && w.kind, elsewhere: w ? lying().filter(k => k.kind === w.kind && !k.drop).length : -1, jar: d.some(k => k.kind === 'poison'), says: msg && msg.sub });
    if (w) to(w);
  }
  out.end = p.weapons.join(); out.tools = [p.grapple, p.jet].join(); out.err = ERRORS; return out;`),
  v => clean(v) && v.start === 'hands' && v.drops.map(d => d.weapon).join() === 'blaster,grapple,scatter,jet' && v.drops.every(d => d.elsewhere === 0)
    && v.drops.map(d => d.jar).join() === 'false,false,false,true' && v.drops[0].says.startsWith('Supplies have dropped, with Zapper:') && v.drops[1].says.includes('with the grapple hook:')
    && v.drops[3].says.includes('the jetpack and bug poison') && v.end === 'hands,blaster,scatter' && v.tools === 'true,true');

test('no places to find them (the kitchen), or ?all: every weapon from the start, the Zapper in hand, fists on key 1', '?mode=hunt&level=kitchen&noe&god', run(`
  const a = { weapons: p.weapons.join(), hand: p.weapons[p.wi], lying: lying().length, title: GAME.text('title')[0] };
  return { a, err: ERRORS };`),
  v => clean(v) && v.a.weapons === 'hands,blaster,scatter,plasma,spray' && v.a.hand === 'blaster' && v.a.lying === 0 && v.a.title.includes('You have every tool'));
test('?all in the house', HUNT + '&all', run(`return { weapons: p.weapons.join(), hand: p.weapons[p.wi], lying: lying().length, title: GAME.text('title')[0], err: ERRORS };`),
  v => clean(v) && v.weapons === 'hands,blaster,scatter,plasma,spray' && v.hand === 'blaster' && v.lying === 0 && v.title.includes('You have every tool'));
test('the hunt in the house tells you the hook, the jetpack and the weapons are to be found', HUNT.replace('&noe', ''), run(`return { title: GAME.text('title')[0], says: msg && msg.sub, err: ERRORS };`),
  v => clean(v) && v.title.includes('your gloves and your fists. The grapple hook, the jetpack and the weapons lie about the house') && v.says.endsWith('Your fists will not get you far: the hook, the jetpack and the weapons are lying about the house.'));

test('the campaign is as it was: the Zapper, and no fists', '?noe', run(`return { weapons: p.weapons.join(), lying: pickups.filter(k => k.kind === 'poison').length, err: ERRORS };`),
  v => clean(v) && v.weapons === 'blaster' && v.lying === 0);

test('the fists and the jar are drawn without trouble: at rest, punching, poisoned', HUNT, run(`
  stand(); stDraw(3); K.fire = true; stDraw(4); K.fire = false; stDraw(20);
  to(lying().find(k => k.kind === 'poison')); pickups.push(Hands.jar(p.x - 12, p.y + 3, p.z)); stand(); K.fire = true; stDraw(4); K.fire = false; stDraw(10);
  return { hands: !!VIEWMODELS.hands && !VIEWMODELS.hands.broken, jar: !!PICKMODELS.poison && !PICKMODELS.poison.broken, err: ERRORS };`),
  v => clean(v) && v.hands && v.jar, { only: 'house,modes,audio,models-,rig' });

done();
