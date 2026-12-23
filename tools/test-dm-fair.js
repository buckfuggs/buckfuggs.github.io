// Tests for the Deathmatch's fair rules (js/deathmatch.js, Greg 12-20: what live players would complain about):
// one life scale (his 6 hearts are an exterminator's 24, a hit its real cost on every difficulty), no knockback but from a
// punch or a rocket, the gun in hand dropped where one fell, the rocket and the Pin Rifle back slower, life coming back with
// Health pickups off, the safe time after coming back ending on his first shot, running without getting winded.
// And that the Hunt and the Campaign are as they were.
// Run:  node tools/test-dm-fair.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch';
// in the page: the three held still and apart (BRAINS.still), him out in the open away from them
const PRE = `
BRAINS.still = () => {};
var G = () => GAME.game, T = MODES.deathmatch.tune, sec = n => st(Math.round(n * 60));
var bots = () => enemies.filter(e => e.bot && !e.dead);
var still = () => { enemies = enemies.filter(e => e.bot); bots().forEach((e, i) => { if (!e.body) Bots.brain(e, 1 / 60); e.brain = 'still'; e.weapons = ['hands', 'scatter']; e.weapon = 'scatter';      // (its kit only: one may have come in on a gun's place)
  e.x = 60 + i * 60; e.y = 0; e.z = 60; e.vx = e.vy = e.vz = 0; }); return bots(); };
var him = (x, z) => { p.x = x; p.y = 0; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true; p.inv = 0; };
var noItems = () => { for (var k of pickups) k.taken = true; G().slots.forEach(s => { s.wait = 1e9; }); };
var kill = by => { p.inv = 0; MODES.deathmatch.blame(by.bot); hurt(99, p.x + 1, p.z); };
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);
const clean = v => v.err && !v.err.length;
const near = (a, b, e) => Math.abs(a - b) <= (e || 0.05);

T('one life scale: on Easy, Normal and Hard he has 6 hearts and an exterminator 24 life; 6 damage from one costs him a heart and a half on each, 24 kills him and is its frag; a difficulty picked mid-match leaves his hearts',
  DM, `var out = {};
  for (var d of ['easy', 'normal', 'hard']) {
    setDifficulty(d); reset(); state = 'play'; var [e] = still(); him(150, 250);
    var o = { max: p.maxhp, hp: p.hp, bot: e.maxhp };
    Bots.hurtHim(e, 6, e.x, e.z); o.six = o.hp - p.hp; sec(0.5);
    Bots.hurtHim(e, 2, e.x, e.z); o.two = o.hp - o.six - p.hp; sec(0.5);      // (a small one: nothing is rounded away)
    Bots.hurtHim(e, 15.9, e.x, e.z); o.alive = G().you.deaths === 0 && p.hp > 0; sec(0.5);
    Bots.hurtHim(e, 0.1, e.x, e.z); sec(0.1); o.deaths = G().you.deaths; o.frag = e.bot.frags;
    out[d] = o;
  }
  setDifficulty('easy'); var mid = p.maxhp; setDifficulty('normal');
  return { out, mid, err: ERRORS };`,
  v => clean(v) && v.mid === 6 && ['easy', 'normal', 'hard'].every(d => { const o = v.out[d]; return o.max === 6 && o.hp === 6 && o.bot === 24 && near(o.six, 1.5) && near(o.two, 0.5) && o.alive && o.deaths === 1 && o.frag === 1; }));

for (const mode of ['hunt', 'campaign'])
  test('the ' + mode + ' is as it was: Easy 12 hearts and any hit one heart, Normal 8, Hard 6; a hit throws him', '?mode=' + mode, `(() => { var out = {};
    for (var d of ['easy', 'normal', 'hard']) { setDifficulty(d); reset(); state = 'play'; st(2); p.inv = 0; p.vx = p.vy = p.vz = 0; var h = p.hp; hurt(3, p.x + 1, p.z); out[d] = { max: p.maxhp, lost: h - p.hp, vy: p.vy, vx: p.vx }; }
    setDifficulty('normal');
    return { out, err: ERRORS }; })()`,
    v => !v.err.length && v.out.easy.max === 12 && v.out.easy.lost === 1 && v.out.normal.max === 8 && v.out.normal.lost === 3 && v.out.hard.max === 6 && v.out.hard.lost === 3
      && ['easy', 'normal', 'hard'].every(d => v.out[d].vy === 35 && v.out[d].vx === -45));

T('knockback: a shot and a roach\'s bite cost him life but do not move him or break his hook; an exterminator\'s punch throws him and breaks it; so does a rocket\'s blast; a hot floor still throws him',
  DM, `var [e] = still(); noItems(); him(150, 250); st(5); p.vx = p.vy = p.vz = 0;
  var hook = { fake: true }, v = () => [p.vx, p.vy, p.vz].join();
  p.hook = hook; var h0 = p.hp; Bots.hurtHim(e, 4, e.x, e.z); var shot = { lost: h0 - p.hp, v: v(), hook: p.hook === hook, ground: p.onGround };
  p.inv = 0; h0 = p.hp; hurt(1, p.x + 1, p.z); var bite = { lost: h0 - p.hp, v: v(), hook: p.hook === hook };
  // a punch: the exterminator beside him, its fists in hand, looking at him
  p.inv = 0; p.hook = hook; e.x = p.x; e.z = p.z + 4; e.y = p.y; e.weapon = 'hands'; e.aimYaw = 0; h0 = p.hp;
  Bots.shoot(e, [0, -0.2, -1], 4); var punch = { lost: h0 - p.hp, vy: p.vy, vz: p.vz, hook: p.hook };
  // a rocket of its bursting at his feet
  him(150, 250); p.hook = hook; e.x = 60; e.z = 60; p.inv = 0; p.hp = h0 = 6; Rocket.blast(p.x + 25, p.y + 3, p.z, e);
  var rocket = { lost: h0 - p.hp, up: p.vy > 0, away: p.vx < 0, hook: p.hook };
  him(150, 250); p.inv = 0; p.hook = hook; hurt(1, p.x + 1, p.z, false); var hot = { vy: p.vy, hook: p.hook };
  p.hook = null;
  return { shot, bite, punch, rocket, hot, err: ERRORS };`,
  v => clean(v) && v.shot.lost === 1 && v.shot.v === '0,0,0' && v.shot.hook && v.shot.ground && v.bite.lost === 1 && v.bite.v === '0,0,0' && v.bite.hook
    && v.punch.lost > 0 && v.punch.vy === 35 && v.punch.vz < 0 && v.punch.hook === null && v.rocket.lost > 1 && v.rocket.lost < 6 && v.rocket.up && v.rocket.away && v.rocket.hook === null
    && v.hot.vy === 35 && v.hot.hook === null);

T('a death drops the gun in hand where he fell, for 25 s: his rocket launcher lies there when he is back with his kit, and he can take it again; then it goes; the Salt Shaker or the fists in hand: nothing',
  DM + '&noe', `noItems(); him(150, 250); st(5);
  var drops = () => pickups.filter(k => k.drop && !k.taken);
  p.weapons.push('rocket'); p.wi = p.weapons.indexOf('rocket'); var at = { x: p.x, z: p.z };
  hurt(99, p.x + 1, p.z); st(2);
  var d = drops()[0], one = { n: drops().length, kind: d && d.kind, at: !!d && d.x === at.x && d.z === at.z, y: d && d.y, kit: p.weapons.join(), moved: Math.hypot(p.x - at.x, p.z - at.z) > 1 };
  him(at.x, at.z); st(5); var took = { has: p.weapons.includes('rocket'), inHand: p.weapons[p.wi], ammo: p.ammo[ammoOf('rocket')], left: drops().length };
  p.inv = 0; hurt(99, p.x + 1, p.z); st(2); var again = drops().length; him(30, 30); sec(T.drop - 1); var late = drops().length; sec(1.2); var gone = drops().length;
  p.wi = p.weapons.indexOf('scatter'); p.inv = 0; hurt(99, p.x + 1, p.z); st(2); var kitGun = drops().length;
  return { one, took, again, late, gone, kitGun, life: T.drop, err: ERRORS };`,
  v => clean(v) && v.life === 25 && v.one.n === 1 && v.one.kind === 'rocket' && v.one.at && near(v.one.y, 3, 0.2) && v.one.kit === 'hands,scatter' && v.one.moved
    && v.took.has && v.took.inHand === 'rocket' && v.took.ammo > 0 && v.took.left === 0 && v.again === 1 && v.late === 1 && v.gone === 0 && v.kitGun === 0);

T('an exterminator killed drops the gun it had in hand where it fell; another walking over it takes it (with the pins left in it: tools/test-bot-drops.js); one with the Salt Shaker in hand drops nothing; one killed in the air: its gun lies on the floor under it',
  DM + '&god', `var [a, b, c] = still(); noItems(); him(300, 300);
  var drops = () => pickups.filter(k => k.drop && !k.taken);
  a.weapons.push('rifle'); a.ammo.rifle = 5; a.weapon = 'rifle'; var at = { x: a.x, z: a.z };
  Hit.by = 'scatter'; dmgEnemy(a, 999); st(1);
  var d = drops()[0], one = { n: drops().length, kind: d && d.kind, at: !!d && d.x === at.x && d.z === at.z };
  b.ammo.rifle = 0; b.x = at.x; b.z = at.z; b.brain = 'exterminator'; st(2); b.brain = 'still';
  var took = { has: b.weapons.includes('rifle'), pins: b.ammo.rifle, left: drops().length };
  c.y = 40; c.weapon = 'blaster'; c.weapons.push('blaster'); c.ammo.blaster = 9; var cx = c.x, cz = c.z; Hit.by = 'scatter'; dmgEnemy(c, 999); st(1);
  var air = drops().find(k => k.kind === 'blaster'), up = { kind: air && air.kind, y: air && air.y, at: !!air && air.x === cx && air.z === cz };
  b.weapon = 'scatter'; Hit.by = 'scatter'; dmgEnemy(b, 999); st(1);
  return { one, took, up, after: drops().length, err: ERRORS };`,
  v => clean(v) && v.one.n === 1 && v.one.kind === 'rifle' && v.one.at && v.took.has && v.took.pins === 5 && v.took.left === 0 && v.up.kind === 'blaster' && v.up.at && near(v.up.y, 3, 0.2) && v.after === 1);

T('the rocket launcher is back 45 s after it is taken and the Pin Rifle 35 s, the other guns 20 s',
  DM + '&god&noe', `var out = {}, slot = g => G().slots.find(s => s.kind === g);
  for (var g of ['rocket', 'rifle', 'blaster', 'plasma']) { var k = slot(g).k; k.taken = true; st(1); out[g] = Math.round(slot(g).wait); }
  sec(21); var at21 = ['rocket', 'rifle', 'blaster', 'plasma'].filter(g => slot(g).k).join();
  sec(15); var at36 = ['rocket', 'rifle'].filter(g => slot(g).k).join(); sec(10); var at46 = !!slot('rocket').k;
  return { out, at21, at36, at46, err: ERRORS };`,
  v => clean(v) && v.out.rocket === 45 && v.out.rifle === 35 && v.out.blaster === 20 && v.out.plasma === 20 && v.at21 === 'blaster,plasma' && v.at36 === 'rifle' && v.at46);

T('Health pickups off: not hit for 5 s, his life and an exterminator\'s come back at the same slow rate (one life a second: a heart in 4 s), up to full; a hit stops it for another 5 s',
  DM, `var [e] = still(); noItems(); him(300, 300); st(5);
  p.hp = 2; p.hitAt = time; e.hp = 8; Hit.by = 'scatter'; dmgEnemy(e, 1);
  sec(4.9); var wait = { him: p.hp, bot: e.hp };
  sec(4.1); var four = { him: p.hp, bot: e.hp };
  p.inv = 0; hurt(1, p.x + 1, p.z); Hit.by = 'scatter'; dmgEnemy(e, 1); var h1 = p.hp, b1 = e.hp; sec(4.5); var hit = { him: p.hp - h1, bot: e.hp - b1 };
  p.hp = 5.9; e.hp = 23.5; sec(8); var full = { him: p.hp, bot: e.hp };
  return { wait, four, hit, full, err: ERRORS };`,
  v => clean(v) && v.wait.him === 2 && v.wait.bot === 7 && near(v.four.him, 3, 0.06) && near(v.four.bot, 11, 0.2) && near((v.four.him - 2) * 4, v.four.bot - 7, 0.01)
    && v.hit.him === 0 && v.hit.bot === 0 && v.full.him === 6 && v.full.bot === 24);

T('Health pickups on: no life comes back by itself, his or an exterminator\'s',
  DM, `S.dmHearts = true; reset(); state = 'play'; var [e] = still(); noItems(); him(300, 300); st(5);
  p.hp = 4; e.hp = 16; sec(12); var out = { him: p.hp, bot: e.hp }; S.dmHearts = false;
  return { out, err: ERRORS };`,
  v => clean(v) && v.out.him === 4 && v.out.bot === 16);

T('safe after coming back: for 2 s an exterminator\'s hits cost nothing, then or later (nothing is owed); his gun is held 0.4 s, then his first shot ends the safe time, and its next hit counts',
  DM, `var [e] = still(); noItems(); him(300, 300); st(5);
  kill(e); st(2); var back = { inv: p.inv, safe: MODES.deathmatch.safe, hp: p.hp, cd: p.fireCd };
  Bots.hurtHim(e, 20, e.x, e.z); sec(1); Bots.hurtHim(e, 20, e.x, e.z); sec(1.5);
  var waited = { hp: p.hp, safe: MODES.deathmatch.safe };
  Bots.hurtHim(e, 4, e.x, e.z); var after = p.hp; sec(1);
  // again, firing this time: the button held as he comes back
  kill(e); K.fire = true; st(2); var n0 = shots.length, t0 = time; while (shots.length === n0 && time - t0 < 2) st(1);
  var first = time - t0; st(1); K.fire = false;
  var fired = { first: +first.toFixed(2), safe: MODES.deathmatch.safe, inv: p.inv <= 0, hp: p.hp };
  Bots.hurtHim(e, 4, e.x, e.z); fired.lost = fired.hp - p.hp;
  // a dry click is no shot
  sec(1); kill(e); st(2); p.ammo.scatter = 0; p.fireCd = 0; K.fire = true; st(3); K.fire = false; var dry = { safe: MODES.deathmatch.safe, wi: p.weapons[p.wi] };
  return { back, waited, after, fired, dry, deaths: G().you.deaths, err: ERRORS };`,
  v => clean(v) && v.back.inv > 1.9 && v.back.safe && v.back.hp === 6 && v.back.cd > 0.3 && v.waited.hp === 6 && !v.waited.safe && v.after === 5
    && v.fired.first >= 0.35 && v.fired.first < 0.6 && !v.fired.safe && v.fired.inv && v.fired.lost === 1 && v.dry.safe && v.deaths === 3);

T('running costs nothing in the Deathmatch: 8 s at a run and he is not winded, his stamina full; an exterminator\'s body the same (the same code)',
  DM + '&noe', `him(150, 250); st(5); var winded = false, ran = 0;
  K.run = true; for (var i = 0; i < 480; i++) { p.yaw += 0.02; K.w = true; st(1); if (p.winded > 0) winded = true; if (p.run) ran++; }
  K.w = K.run = false;
  var e = spawn('exterminator', 150, 0, 250, { brain: 'still', bot: { name: 'Test' }, noTouch: true }); Object.assign(e, body(150, 0, 250, 0)); e.body = true; e.ph = 0;
  var bw = false, yaw = 0; for (var i = 0; i < 480; i++) { yaw += 0.02; Bots.move(e, { yaw, w: true, run: true, tap: {} }, 1 / 60); if (e.winded > 0) bw = true; }
  return { winded, ran, stam: p.stam, bw, bstam: e.stam, err: ERRORS };`,
  v => clean(v) && !v.winded && v.ran > 400 && v.stam === 1 && !v.bw && v.bstam === 1);

test('the Hunt: running still wears him out (3.5 s, then winded)', '?mode=hunt&god', `(() => { st(2); var winded = 0;
  K.run = true; for (var i = 0; i < 480; i++) { p.yaw += 0.02; K.w = true; st(1); if (p.winded > 0) winded++; }
  K.w = K.run = false;
  return { winded, err: ERRORS }; })()`, v => !v.err.length && v.winded > 60);

T('a fall with less than a heart left (Normal: a fall never kills) leaves what he had, and gives none back',
  DM + '&noe', `him(150, 250); st(5); p.hp = 0.5; p.hitAt = time; fall(160); var half = p.hp; p.hp = 3; fall(160); var three = p.hp; p.hp = 2; fall(230);
  return { half, three, two: p.hp, deaths: G().you.deaths, err: ERRORS };`,
  v => clean(v) && v.half === 0.5 && v.three === 1 && v.two === 1 && v.deaths === 0);

T('the menu\'s line under the difficulty: in the Deathmatch it speaks of the exterminators, not of more hearts or one heart a hit',
  DM + '&noe', `var out = {};
  for (var d of ['easy', 'normal', 'hard']) { setDifficulty(d); out[d] = diffNote(); }
  setDifficulty('normal');
  return { out, err: ERRORS };`,
  v => clean(v) && ['easy', 'normal', 'hard'].every(d => /exterminators/.test(v.out[d]) && !/heart/.test(v.out[d])) && new Set(Object.values(v.out)).size === 3);
test('the Hunt\'s line under the difficulty is as it was', '?mode=hunt', `(() => { setDifficulty('easy'); var easy = diffNote(); setDifficulty('normal'); return { easy, same: easy === DIFF.easy.note, err: ERRORS }; })()`,
  v => !v.err.length && v.same && /one heart/.test(v.easy));

T('falls are the same on every difficulty (Normal\'s: 160 cm costs 2 hearts, 230 cm 3, never his last; safe a quarter second after)',
  DM + '&noe', `var out = {};
  for (var d of ['easy', 'normal', 'hard']) { setDifficulty(d); reset(); state = 'play'; him(150, 250); st(5); p.inv = 0; fall(160); var a = p.hp, inv = p.inv; p.inv = 0; fall(230); var b = p.hp; p.hp = 2; fall(230); out[d] = { a, b, c: p.hp, inv, deaths: G().you.deaths }; }
  setDifficulty('normal');
  return { out, err: ERRORS };`,
  v => clean(v) && ['easy', 'normal', 'hard'].every(d => { const o = v.out[d]; return o.a === 4 && o.b === 1 && o.c === 1 && o.inv === 0.25 && o.deaths === 0; }));
test('the Hunt\'s falls are as they were: none on Easy, never his last heart on Normal, a long one kills on Hard', '?mode=hunt', `(() => { var out = {};
  for (var d of ['easy', 'normal', 'hard']) { setDifficulty(d); reset(); state = 'play'; st(2); p.inv = 0; var h = p.hp; fall(160); var lost = h - p.hp, inv = p.inv; p.hp = 2; p.inv = 0; fall(160); out[d] = { lost, inv, low: p.hp }; }
  setDifficulty('normal');
  return { out, err: ERRORS }; })()`,
  v => !v.err.length && v.out.easy.lost === 0 && v.out.easy.low === 2 && v.out.normal.lost === 2 && v.out.normal.inv === 1 && v.out.normal.low === 1 && v.out.hard.lost === 2 && v.out.hard.inv === 0.7 && v.out.hard.low !== 1);

done();
