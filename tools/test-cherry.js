// Tests for the Cherry Bomb (js/cherry.js): the Deathmatch's thrown explosive. The throw and its arc, the bounces, the fuse,
// the blast's falloff, walls shielding, what it does to whoever threw it, whose frag a kill is, where it lies (every arena, and
// not the Hunt), and that the exterminators leave it alone.
// Run:  node tools/test-cherry.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch&level=den', NOE = DM + '&noe';
// A stage of its own, high over the room, so nothing of the den is in the way: a floor 200 square at y 500, him in the middle
// facing -z. dummy(): an exterminator's body standing still (24 life). wall(z): a wall across the stage there.
const PRE = `
var G = () => GAME.game, T = MODES.deathmatch.tune, C = Cherry, sec = n => st(Math.round(n * 60));
var stage = () => { addBox({ x0: 0, y0: 496, z0: 0, x1: 200, y1: 500, z1: 200, mat: 'S', color: [0.5, 0.5, 0.5], pat: 0 });
  p.x = 100; p.y = 500; p.z = 150; p.vx = p.vy = p.vz = 0; p.inv = 0; deg(0, 0); st(3); };
var wall = (z, x0, x1) => { const b = { x0: x0 === undefined ? 0 : x0, y0: 500, z0: z - 2, x1: x1 === undefined ? 200 : x1, y1: 560, z1: z + 2, mat: 'S', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(b); return b; };
var dummy = (x, z, o) => { const e = spawn('exterminator', x, 500, z, Object.assign({ brain: 'pose', noTouch: true }, o)); e.hp = e.maxhp = T.hp; return e; };
var gun = n => { if (!p.weapons.includes('cherry')) p.weapons.push('cherry'); p.ammo.cherry = n; p.wi = p.weapons.indexOf('cherry'); p.fireCd = 0; };
var throwIt = () => { K.fire = true; st(1); K.fire = false; return C.bombs[C.bombs.length - 1]; };
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);
const clean = v => v.err && !v.err.length;

T('the throw: one off the count, a bomb out ahead of him going up and away, then down; no second one till the reload is over; nothing goes off before the fuse is out, and it does at 1.5 s',
  NOE, `stage(); gun(2); var b = throwIt(), n1 = p.ammo.cherry, vy0 = b.vy, z0 = b.z, y0 = b.y;
  K.fire = true; st(6); var held = C.bombs.length; K.fire = false;
  var top = b.y; st(24); var up = top > y0, away = b.z < z0 - 30;
  var hp0 = p.hp; sec(0.9); var before = C.bombs.length, tb = b.t; st(8); var after = C.bombs.length;
  return { n1, vy0, held, up, away, before, tb, after, cd: WEAPONS.cherry.cd, key: keyOf('cherry'), err: ERRORS };`,
  v => clean(v) && v.n1 === 1 && v.vy0 > 20 && v.held === 1 && v.up && v.away && v.before === 1 && v.tb < 1.5 && v.after === 0 && v.key === 8);

T('bounces: off a wall it comes back slower; off the floor it hops lower each time and ends rolling on it, its side on the floor; round a corner: thrown at a side wall it ends up behind the wall that hides it from him',
  NOE, `stage(); C.tune.fuse = 99; var w0 = wall(100);
  var a = C.lob(100, 510, 140, 0, 0, -150), vz0 = a.vz; st(20); var back = a.vz > 0 && a.z > 102, slower = Math.abs(a.vz) < 150 * 0.6;
  C.bombs.length = 0;
  var b = C.lob(40, 560, 150, 20, 0, 0), tops = [], last = -1, peak = 0;
  for (var i = 0; i < 240; i++) { st(1); if (b.vy > 0) peak = Math.max(peak, b.y); else if (peak) { tops.push(+peak.toFixed(1)); peak = 0; } }
  var rest = b.rest, onFloor = Math.abs(b.y - 500 - C.tune.r) < 0.05, lower = tops.length >= 2 && tops.every((t, i) => !i || t < tops[i - 1]);
  // round a corner: a wall across the stage from x 60 to 200 at z 100, a side wall at x 20..24; from (100, 150) nothing behind the wall is seen
  C.bombs.length = 0; addBox({ x0: 20, y0: 500, z0: 40, x1: 24, y1: 560, z1: 130, mat: 'S', color: [0.5, 0.5, 0.5], pat: 0 });
  removeBox(w0); wall(100, 60, 200);
  var c = C.lob(70, 506, 125, -130, 40, -110); sec(1.4);
  var behind = c.z < 98 && c.x > 24, dx = c.x - 100, dy = c.y - 505, dz = c.z - 150, d = Math.hypot(dx, dy, dz), unseen = !!raycast(100, 505, 150, dx / d, dy / d, dz / d, d - 1);
  // dropped onto an exterminator's head it does not hang there: it comes off to one side and down to the floor
  C.bombs.length = 0; var e = dummy(150, 170), t = C.lob(150.3, 520, 170, 0, 0, 0); sec(1.3); var off = t.y < 502 && Math.hypot(t.x - 150, t.z - 170) > 1.5;
  return { back, slower, tops, lower, rest, onFloor, behind, unseen, off, c: [c.x, c.y, c.z].map(Math.round), err: ERRORS };`,
  v => clean(v) && v.back && v.slower && v.lower && v.rest && v.onFloor && v.behind && v.off);

T('the blast falls off with distance: 20 at the middle to 4 at 30 cm, nothing past that; each exterminator loses by how near it stood, and none dies of one from full life',
  NOE, `stage(); p.z = 190; var ds = [0, 10, 20, 28, 36], es = ds.map(d => dummy(100 + d + (d ? 1.5 : 0), 80));      // (measured to its side: its half width is 1.5)
  C.blast(100, 503, 80);
  var lost = es.map(e => +(T.hp - e.hp).toFixed(1));
  return { lost, at: [C.dmg(0), C.dmg(15), C.dmg(30)], alive: es.every(e => !e.dead), hp: p.hp, max: p.maxhp, err: ERRORS };`,
  v => clean(v) && v.at[0] === 20 && v.at[1] === 12 && v.at[2] === 4 && v.lost[0] === 20 && v.lost[1] > v.lost[2] && v.lost[2] > v.lost[3] && v.lost[3] >= 4 && v.lost[3] < 6 && v.lost[4] === 0 && v.alive && v.hp === v.max);

T('walls shield: an exterminator and he himself behind a wall take nothing from a blast on its other side; with no wall both do',
  NOE, `stage(); p.z = 115; var e = dummy(120, 115); wall(105);
  C.blast(105, 503, 96); var e1 = T.hp - e.hp, h1 = p.maxhp - p.hp;
  C.blast(105, 503, 111); var e2 = T.hp - e.hp, h2 = p.maxhp - p.hp;
  return { e1, h1, e2, h2, err: ERRORS };`,
  v => clean(v) && v.e1 === 0 && v.h1 === 0 && v.e2 > 4 && v.h2 >= 1);

T('it hurts whoever threw it: at his feet 5 of his 6 hearts (20 of 24 life) and a shove away, less further off, nothing past its reach; never his last heart from full',
  NOE, `stage(); C.blast(100, 500.9, 150); var at0 = p.maxhp - p.hp, up = p.vy > 0;
  stage(); p.hp = p.maxhp; p.inv = 0; C.blast(100, 500.9, 150 - 16.5); var at15 = p.maxhp - p.hp, shoved = p.vz > 5;
  stage(); p.hp = p.maxhp; p.inv = 0; C.blast(100, 500.9, 150 - 40); var far = p.maxhp - p.hp;
  // and thrown at a wall right in front of him, it is back at him when it goes off
  stage(); p.hp = p.maxhp; p.inv = 0; wall(140); gun(1); deg(0, -20); throwIt(); sec(1.7);
  return { at0, up, at15, shoved, far, own: p.maxhp - p.hp, max: p.maxhp, err: ERRORS };`,
  v => clean(v) && v.max === 6 && v.at0 === 5 && v.at15 === 3 && v.at15 < v.at0 && v.shoved && v.far === 0 && v.own >= 1 && v.own < 6);

T('the frag is the thrower\'s: an exterminator already hurt, killed by his cherry bomb, is his frag (and tagged cherry); one at full life is left alive by one and killed by the second; his own bomb taking his last heart is one off his own',
  DM, `stage(); var bs = enemies.filter(e => e.type === 'exterminator'), a = bs[0], b = bs[1];
  for (var e of [a, b]) { e.brain = 'pose'; e.y = 500; e.vx = e.vy = e.vz = 0; } a.x = 60; a.z = 60; b.x = 140; b.z = 60; a.hp = 12;
  var src = null; on('hit', e => { if (e === a) src = Hit.src; });
  C.blast(60, 503, 62); st(1); var f1 = G().you.frags, aDead = a.dead, feed = G().feed.map(f => f.text).join('|');
  C.blast(140, 503, 62); st(1); var bLeft = b.dead ? -1 : b.hp; C.blast(140, 503, 62); st(1); var f2 = G().you.frags;
  p.hp = 1; p.inv = 0; C.blast(p.x, p.y + 0.9, p.z); st(1);
  return { src, f1, aDead, feed, bLeft, f2, f3: G().you.frags, deaths: G().you.deaths, err: ERRORS };`,
  v => clean(v) && v.src === 'cherry' && v.f1 === 1 && v.aDead && /You fragged Rusty/.test(v.feed) && v.bLeft > 0 && v.bLeft <= 13 && v.f2 === 2 && v.f3 === 1 && v.deaths === 1);

T('a bomb an exterminator threw (by): its kill of him is that one\'s frag, its hits on the others are that one\'s, and it hurts the one that threw it too',
  DM, `stage(); var bs = enemies.filter(e => e.type === 'exterminator'), a = bs[0], b = bs[1];
  for (var e of [a, b]) { e.brain = 'pose'; e.y = 500; e.vx = e.vy = e.vz = 0; } a.x = 60; a.z = 60; b.x = 70; b.z = 60; b.hp = 5;
  C.lob(64, 501, 60, 0, 0, 0, a); sec(1.6);
  var own = T.hp - a.hp, bDead = b.dead, fa = a.bot.frags;
  p.hp = 1; p.inv = 0; C.blast(p.x, p.y + 0.9, p.z + 10, a); st(2);
  return { own, bDead, fa, fa2: a.bot.frags, you: G().you.frags, deaths: G().you.deaths, err: ERRORS };`,
  v => clean(v) && v.own > 10 && v.bDead && v.fa === 1 && v.fa2 === 2 && v.you === 0 && v.deaths === 1);

for (const arena of ['den', 'kingdom', 'workshop', 'kitchen'])
  T('in the ' + arena + ': one lies at a place on foot (or a node of the bots\' map); walked over it is in hand with 2, on key 8; a pack gives 1 and 4 is the most; back 20 s after it is taken',
    '?mode=deathmatch&level=' + arena + '&noe&god', `
    var ks = pickups.filter(k => k.kind === 'cherry'), k = ks[0], foot = ((L.arena && L.arena.finds) || L.finds).filter(f => f.foot), on = !!k && (foot.some(f => f.x === k.x && f.z === k.z) || Ways.nodes.some(v => v[0] === k.x && v[2] === k.z && v[1] + 3 === k.y));      // (a place on foot, or where those are few, a node of the bots' map)
    if (!k) return { n: 0, err: ERRORS };
    p.x = k.x; p.y = k.y - 3; p.z = k.z; p.vx = p.vy = p.vz = 0; st(3);
    var held = p.weapons[p.wi], n = p.ammo.cherry, gone = !pickups.includes(k) || k.taken;
    for (var i = 0; i < 4; i++) { var a = Ammo.pack('cherry', p.x, p.y + 3, p.z); pickups.push(a); st(2); }
    var most = p.ammo.cherry; p.x = L.spawn.x; p.y = L.spawn.y; p.z = L.spawn.z; sec(T.again.gun + 0.5);
    return { n: ks.length, on, held, got: n, gone, most, back: pickups.filter(q => q.kind === 'cherry' && !q.taken).length, key: keyOf('cherry'), packs: pickups.filter(q => q.kind === 'ammo-cherry').length, err: ERRORS };`,
    v => clean(v) && v.n === 1 && v.on && v.held === 'cherry' && v.got === 2 && v.gone && v.most === 4 && v.back === 1 && v.key === 8);

T('not in the Hunt: no cherry bomb to find and none of its packs lying about, with the guns found or handed out; out of ammo for another gun never puts it in hand',
  '?mode=hunt&noe&god', `
  var find = pickups.filter(k => k.kind === 'cherry').length, packs = pickups.filter(k => k.kind === 'ammo-cherry').length, has = p.weapons.includes('cherry');
  p.weapons = ['hands', 'blaster', 'cherry']; p.ammo.blaster = 0; p.ammo.cherry = 2; p.wi = 1; fire('dry', 'blaster');
  return { find, packs, has, dry: p.weapons[p.wi], err: ERRORS };`,
  v => clean(v) && v.find === 0 && v.packs === 0 && !v.has && v.dry === 'hands');
T('not in the Hunt with every weapon handed out either', '?mode=hunt&noe&god&all', `return { has: p.weapons.includes('cherry'), packs: pickups.filter(k => k.kind === 'ammo-cherry').length, err: ERRORS };`,
  v => clean(v) && !v.has && v.packs === 0);

// ---- the exterminators (js/bots.js) ----
// (the helpers of tools/test-bots.js: only the one named stays, set afresh where it is put; him standing at a place with hearts to spare)
const BOT = `
var only = (...ns) => { enemies = enemies.filter(e => !e.bot || ns.includes(e.bot.name)); return ns.map(n => { var e = enemies.find(e => e.bot && e.bot.name === n); e.bot.style = 'rusher'; return e; }); };
var set = (e, x, z, yaw) => { e.body = false; e.x = x; e.y = 0; e.z = z; e.yaw = yaw || 0; e.vx = e.vy = e.vz = 0; e.hp = e.maxhp; Bots.brain(e, 1 / 60); return e; };
var him = (x, z) => { p.x = x; p.y = 0; p.z = z; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp = 99; p.inv = 0; };
var away = () => { him(30, 30); G().you.down = true; };
var noItems = () => { for (var k of pickups) k.taken = true; G().slots.forEach(s => { s.wait = 1e9; }); };
// run till the next bomb is out (at most n s), then till it has gone off: { b: the bomb, at: where it went off } or null
var thrown = n => { var t0 = time; while (!C.bombs.length && time - t0 < n) st(1); var b = C.bombs[0]; if (!b) return null; var at = null; while (C.bombs.includes(b)) { at = [b.x, b.y, b.z]; st(1); } return { b, at }; };
`;
const TB = (name, q, body, ok) => T(name, q, BOT + body, ok);
const DMB = '?mode=deathmatch&level=den';

TB('an exterminator takes the cherry bomb lying about (2 of them; not a gun in its hand), and wants no more once it has 4',
  DMB, `away(); var [e] = only('Rusty'), k = pickups.find(q => q.kind === 'cherry'); for (var q of pickups) if (q !== k) q.taken = true;
  var v = Ways.nodes[Ways.near(k.x, k.y - 3, k.z)]; e.body = false; e.x = v[0]; e.y = v[1]; e.z = v[2]; e.vx = e.vy = e.vz = 0; Bots.brain(e, 1 / 60);
  var t0 = time; while (!k.taken && time - t0 < 30) st(1);
  var n = e.ammo.cherry, hand = e.weapons.join(); e.ammo.cherry = 4; var k2 = { kind: 'cherry', x: e.x, y: e.y + 3, z: e.z, taken: false }; pickups.push(k2); sec(1);
  return { took: k.taken, n, hand, left: !k2.taken, err: ERRORS };`,
  v => clean(v) && v.took && v.n === 2 && v.hand === 'hands,scatter' && v.left);

// (these on the stage: the exterminator at (100, 180) facing him, he at (100, z))
TB('with one, and him standing about 110 cm off in sight, it throws: the bomb is its own, goes off by him and not by it, he is hurt and the hit is its; right on top of him it does not throw',
  DMB, `noItems(); stage(); var [e] = only('Rusty'); var put = z => { set(e, 100, 180, 0); e.y = 500; e.ammo.cherry = 2; e.ammo.scatter = 0; him(100, z); p.y = 500; C.bombs.length = 0; }; put(70);
  var t0 = time; while (!C.bombs.length && time - t0 < 6) st(1); var b = C.bombs[0], at = null; e.brain = 'pose';      // (thrown: it stands, so that the bomb's is the only hit)
  while (b && C.bombs.includes(b)) { at = [b.x, b.y, b.z]; st(1); } st(2);
  var d = at && Math.hypot(at[0] - p.x, at[2] - p.z), own = at && Math.hypot(at[0] - e.x, at[2] - e.z), lost = 99 - p.hp, by = G().by && G().by.name, left = e.ammo.cherry;
  e.brain = 'exterminator'; put(145); sec(4);
  return { threw: !!b, mine: b && b.by === e, d: d && +d.toFixed(0), own: own && +own.toFixed(0), lost, by, left, close: C.bombs.length, err: ERRORS };`,
  v => clean(v) && v.threw && v.mine && v.d < 25 && v.own > 45 && v.lost >= 1 && v.by === 'Rusty' && v.left === 1 && v.close === 0);

TB('him up on a perch with a wall at his back, in its sight: it throws one up there, and it goes off by him',
  DMB, `noItems(); stage(); var [e] = only('Rusty'); set(e, 100, 180, 0); e.y = 500; e.ammo.scatter = 0; e.ammo.cherry = 1;
  addBox({ x0: 70, y0: 500, z0: 40, x1: 130, y1: 512, z1: 90, mat: 'S', color: [0.5, 0.5, 0.5], pat: 0 }); wall(40); him(100, 56); p.y = 512;
  var r = thrown(5), d = r && Math.hypot(r.at[0] - p.x, r.at[1] - p.y, r.at[2] - p.z); st(2);
  return { threw: !!r, d: d && +d.toFixed(0), up: r && r.at[1] > 511, lost: 99 - p.hp, err: ERRORS };`,
  v => clean(v) && v.threw && v.up && v.d < 16 && v.lost >= 1);

TB('a lit one at its feet: it runs, and is out of its reach when it goes off (one held still there is hurt); its own too; and with a wall behind it, along the wall',
  DMB, `noItems(); stage(); away(); var [e] = only('Rusty'); var put = () => { set(e, 100, 100, 0); e.y = 500; st(20); };
  put(); C.lob(e.x + 6, 501, e.z, 0, 0, 0); var r = thrown(1), far = Math.hypot(r.at[0] - e.x, r.at[2] - e.z), hp = e.hp;
  e.brain = 'pose'; put(); C.lob(e.x + 6, 501, e.z, 0, 0, 0); thrown(1); var held = e.maxhp - e.hp;
  e.brain = 'exterminator'; put(); C.lob(e.x + 6, 501, e.z, 0, 0, 0, e); var r2 = thrown(1), far2 = Math.hypot(r2.at[0] - e.x, r2.at[2] - e.z);
  addBox({ x0: 90, y0: 500, z0: 40, x1: 94, y1: 560, z1: 160, mat: 'S', color: [0.5, 0.5, 0.5], pat: 0 });
  put(); C.lob(e.x + 6, 501, e.z, 0, 0, 0); var r3 = thrown(1), far3 = Math.hypot(r3.at[0] - e.x, r3.at[2] - e.z);
  return { far: +far.toFixed(0), unhurt: hp === e.maxhp, held, far2: +far2.toFixed(0), far3: +far3.toFixed(0), err: ERRORS };`,
  v => clean(v) && v.far > 30 && v.unhurt && v.held >= 12 && v.far2 > 30 && v.far3 > 30);

TB('three minutes of the exterminators fighting each other (him out of it): no fault, and they have thrown some',
  DMB, `away(); var n = 0, seen = new Set(); for (var go = 0; go < 4 && !n; go++) { if (go) { reset(); state = 'play'; away(); } for (var i = 0; i < 180 * 60; i++) { st(1); for (var b of C.bombs) if (b.by && !seen.has(b)) { seen.add(b); n++; } } }      // (some matches see none thrown: up to four of them)
  return { n, err: ERRORS };`,
  v => clean(v) && v.n >= 1);

T('drawn without a fault: in the hand, lying about, in the air, blinking, and going off', DM + '&noe&god', `
  stage(); gun(3); stDraw(3); throwIt(); stDraw(20); Cherry.lob(100, 520, 120, 10, 0, 0); stDraw(100);
  var k = pickups.find(q => q.kind === 'cherry'), a = Ammo.pack('cherry', 100, 503, 140); pickups.push(a); p.y = 520; stDraw(3);
  return { models: !!(VIEWMODELS.cherry && PICKMODELS.cherry && PICKMODELS['ammo-cherry']), left: Cherry.bombs.length, snd: !Snd.names || (Snd.names.includes('fizz') && Snd.names.includes('crack')), err: ERRORS };`,
  v => clean(v) && v.models && v.left === 0 && v.snd);

for (const arena of ['den', 'kingdom', 'workshop', 'kitchen'])
  T('in the ' + arena + ' it does not always lie in the same place (Greg 12-20): a match deals it at one of several places, never by where he starts; taken, it comes back somewhere else, trading places with an ammo pack',
    '?mode=deathmatch&level=' + arena + '&noe&god', `
    var at = () => { var k = pickups.find(q => q.kind === 'cherry' && !q.taken); return k ? Math.round(k.x) + ',' + Math.round(k.z) : null; };
    var deals = [], nearStart = 0;
    for (var m = 0; m < 8; m++) { if (m) { reset(); state = 'play'; st(3); } var k = pickups.find(q => q.kind === 'cherry'); if (!k) continue;
      deals.push(at()); if (Math.hypot(k.x - L.spawn.x, k.z - L.spawn.z) < T.toss.start) nearStart++; }
    var backs = [at()], moved = 0, packsBefore = pickups.filter(q => q.kind && q.kind.startsWith('ammo')).length;
    for (var r = 0; r < 5; r++) {
      var k = pickups.find(q => q.kind === 'cherry' && !q.taken); p.x = k.x; p.y = k.y - 3; p.z = k.z; p.vx = p.vy = p.vz = 0; st(3);
      p.x = L.spawn.x; p.y = L.spawn.y; p.z = L.spawn.z; sec(T.again.thrown - 1.5);
      for (var q of pickups) if (q.kind && q.kind.startsWith('ammo')) q.taken = true;      // (packs gone: places for it to go to)
      sec(2); backs.push(at()); if (backs[r + 1] && backs[r + 1] !== backs[r]) moved++;
    }
    sec(T.again.ammo + 1);
    return { deals: new Set(deals).size, n: deals.length, nearStart, backs, moved, packs: [packsBefore, pickups.filter(q => q.kind && q.kind.startsWith('ammo')).length], err: ERRORS };`,
    v => clean(v) && v.n === 8 && v.deals >= 2 && v.nearStart === 0 && v.moved >= 4 && v.packs[0] === v.packs[1]);

done();
