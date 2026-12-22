// Tests for the Deathmatch (js/deathmatch.js): you against three exterminators in the den, first to 10 frags or 5 minutes
// (the menu's own limits: S.frags and S.mins).
// The rules: the start, the things lying about and coming back, frags each way, the death beat and coming back
// where they cannot see him, his short safe time after a hit, the end of the match, the roaches; and that Waves is gone.
// Run:  node tools/test-deathmatch.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch', GOD = DM + '&god';
const PRE = `
var G = () => GAME.game, T = MODES.deathmatch.tune, sec = n => st(Math.round(n * 60));
var bots = () => enemies.filter(e => e.type === 'exterminator' && !e.dead);
var row = name => G().rows.find(r => r.name === name);
var shoot = (e, by) => { Hit.by = by || 'scatter'; dmgEnemy(e, 999); st(1); };
var hitBy = (r, d) => { p.inv = 0; MODES.deathmatch.blame(r); hurt(d || 1, p.x + 1, p.z); };
var standAt = k => { p.x = k.x; p.y = k.y - 3; p.z = k.z; p.vx = p.vy = p.vz = 0; p.onGround = true; st(3); };
`;
const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);
const clean = v => v.err && !v.err.length;

T('the start: the den; three exterminators, each at a place reached on foot and apart; fists and the Salt Shaker in hand, the gloves, no hook, jetpack or glue; a few roaches; no nest, no big bug, no huddle',
  DM, `var bs = bots(), foot = L.finds.filter(f => f.foot);
  var placed = bs.every(b => foot.some(f => Math.hypot(f.x - b.x, f.z - b.z) < 1) || Math.hypot(b.x - L.spawn.x, b.z - L.spawn.z) < 1);
  st(30);
  var apart = bs.every((a, i) => bs.every((b, j) => i === j || Math.hypot(a.x - b.x, a.z - b.z) >= T.near));
  return { level: LEVELNAME, n: bs.length, names: bs.map(b => b.bot.name).join(), placed, apart,
    w: p.weapons.join(), wi: p.weapons[p.wi], salt: p.ammo.scatter, gloves: p.gloves, hook: p.grapple, jet: p.jet, glue: p.glue,
    roaches: enemies.filter(e => e.type === 'roach' && !e.dead).length, others: enemies.filter(e => !e.dead && e.type !== 'roach' && e.type !== 'exterminator').map(e => e.type).join(), err: ERRORS };`,
  v => clean(v) && v.level === 'den' && v.n === 3 && v.names === 'Rusty,Mags,Nails' && v.placed && v.apart && v.w === 'hands,scatter' && v.wi === 'scatter' && v.salt > 0 && v.salt < 40
    && v.gloves && !v.hook && !v.jet && v.glue === 0 && v.roaches === 5 && v.others === '');

T('the things lying about: each gun, the hook and the jetpack once, at places on foot; ammo packs and no hearts (Health pickups off at first: Greg 12-20); the jar only after 30 s, at the place on foot farthest from where he came in',
  GOD + '&noe', `
  var foot = L.finds.filter(f => f.foot), on = k => foot.some(f => f.x === k.x && f.z === k.z);
  var kinds = pickups.filter(k => !k.taken).map(k => k.kind), guns = T.guns.concat(T.tools);
  var once = guns.every(g => pickups.filter(k => k.kind === g).length === 1 && on(pickups.find(k => k.kind === g)));
  var jar0 = kinds.includes('poison'); sec(31); var jar = pickups.find(k => k.kind === 'poison');
  var far = foot.reduce((a, f) => Math.hypot(f.x - L.spawn.x, f.z - L.spawn.z) > Math.hypot(a.x - L.spawn.x, a.z - L.spawn.z) ? f : a);
  return { once, ammo: kinds.filter(k => /^ammo-/.test(k)).length, hearts: kinds.filter(k => k === 'health').length, jar0, jar: !!jar && jar.x === far.x && jar.z === far.z, err: ERRORS };`,
  v => clean(v) && v.once && v.ammo >= 9 && v.hearts === 0 && !v.jar0 && v.jar);

T('a thing taken comes back where it was: a gun after 20 s (taken, it comes to hand with some ammo; the rocket and the Pin Rifle are slower: tools/test-dm-fair.js)',
  GOD + '&noe', `
  var gun = pickups.find(k => k.kind === 'blaster'), at = { x: gun.x, z: gun.z }; standAt(gun);
  var took = { has: p.weapons.includes('blaster'), inHand: p.weapons[p.wi], pins: p.ammo[ammoOf("blaster")], gone: !pickups.some(k => k.kind === 'blaster' && !k.taken) };
  p.x = L.spawn.x; p.z = L.spawn.z; p.y = L.spawn.y; st(5);
  sec(18); var early = pickups.some(k => k.kind === 'blaster' && !k.taken);
  sec(3); var back = pickups.find(k => k.kind === 'blaster' && !k.taken);
  return { took, early, back: !!back && back.x === at.x && back.z === at.z, err: ERRORS };`,
  v => clean(v) && v.took.has && v.took.inHand === 'blaster' && v.took.pins > 0 && v.took.gone && !v.early && v.back);

for (const lv of ['den', 'kingdom', 'workshop', 'kitchen', 'worksite'])
  T('no hearts in the ' + lv + ' with Health pickups off (Greg 12-20: "do away with health pickups in deathmatch", "maybe make it an option"): none at the start, none after a minute, none from roaches killed',
    DM + '&god&level=' + lv, `var h = () => pickups.filter(k => k.kind === 'health' && !k.taken).length, start = h(); sec(60);
    var later = h(), n = 0; for (var i = 0; i < 30; i++) { var e = enemies.find(e => e.type === 'roach' && !e.dead); if (!e) { sec(2); continue; } Hit.by = 'scatter'; dmgEnemy(e, 999); st(1); n++; }
    return { start, later, killed: n, after: h(), err: ERRORS };`,
    v => clean(v) && v.start === 0 && v.later === 0 && v.killed > 5 && v.after === 0);
T('Health pickups on (S.dmHearts): the level\'s heart places hold hearts; taken, one heals him and is back after 20 s; bugs killed drop them',
  GOD + '&noe', `S.dmHearts = true; reset(); state = 'play'; st(10); var start = pickups.filter(k => k.kind === 'health' && !k.taken).length;
  p.hp = 1; var h = pickups.find(k => k.kind === 'health' && !k.taken && k.y < 10); standAt(h); var healed = p.hp > 1, hgone = !pickups.some(k => k.kind === 'health' && !k.taken && k.x === h.x && k.z === h.z);
  p.x = L.spawn.x; p.z = L.spawn.z; p.y = L.spawn.y; sec(21); var hback = pickups.some(k => k.kind === 'health' && !k.taken && k.x === h.x && k.z === h.z);
  var n0 = pickups.filter(k => k.kind === 'health').length; for (var j = 0; j < 40; j++) { var b = spawn('roach', p.x + 50, p.y, p.z); Hit.by = 'scatter'; dmgEnemy(b, 999); }
  return { start, healed, hgone, hback, dropped: pickups.filter(k => k.kind === 'health').length - n0, err: ERRORS };`,
  v => clean(v) && v.start === 13 && v.healed && v.hgone && v.hback && v.dropped > 0);
test('the Hunt still has hearts: bugs killed drop them', '?mode=hunt&god', `(() => { st(3); var h0 = pickups.filter(k => k.kind === 'health').length;
  for (var j = 0; j < 40; j++) { var b = spawn('roach', p.x + 50, p.y, p.z); Hit.by = 'scatter'; dmgEnemy(b, 999); }
  return { dropped: pickups.filter(k => k.kind === 'health').length - h0, err: ERRORS }; })()`, v => !v.err.length && v.dropped > 0);

T('his kill is his frag: the exterminator goes, is said in the frag list, and is back in 2.5 s at a place away from him and the others',
  GOD, `st(10);
  var r = row('Mags'), e = r.body; shoot(e);
  var after = { frags: G().you.frags, deaths: r.deaths, body: !!r.body, feed: G().feed.map(f => f.text).join('|') };
  sec(2); var early = !!r.body; sec(1);
  var b = r.body, others = bots().filter(o => o !== b);
  return { after, early, back: !!b && !b.dead, away: b && Math.hypot(b.x - p.x, b.z - p.z) >= T.near && others.every(o => Math.hypot(o.x - b.x, o.z - b.z) >= T.near), err: ERRORS };`,
  v => clean(v) && v.after.frags === 1 && v.after.deaths === 1 && !v.after.body && v.after.feed === 'You fragged Mags' && !v.early && v.back && v.away);

T('a kill by an exterminator (js/bots.js tags it) is its frag; a kill by a live wire is one off the one killed',
  GOD, `st(10);
  var a = row('Rusty'), b = row('Nails'), e = b.body; e.lastBy = a; shoot(e, 'bot');
  var one = { rusty: a.frags, nails: b.frags, you: G().you.frags };
  sec(3); shoot(b.body, 'wire');
  return { one, nails: b.frags, deaths: b.deaths, feed: G().feed.map(f => f.text).join('|'), err: ERRORS };`,
  v => clean(v) && v.one.rusty === 1 && v.one.nails === 0 && v.one.you === 0 && v.nails === -1 && v.deaths === 2 && v.feed === 'Rusty fragged Nails|Nails fragged itself');

T('his death: after a hit by an exterminator it is its frag; the death beat, then back with full hearts and only his kit (and a gun if he comes back on one), at a place none of them can see',
  DM + '&death=on', `st(10);
  p.weapons.push('rifle'); p.grapple = true; p.hp = 1;
  var r = row('Rusty'); hitBy(r, 2);
  var at = { beat: Death.on, rusty: r.frags, deaths: G().you.deaths, down: G().you.down };
  sec(2.5);
  var seen = bots().some(b => { var dx = p.x - b.x, dy = p.y - b.y, dz = p.z - b.z, d = Math.hypot(dx, dy, dz); return !raycast(b.x, b.y + 5, b.z, dx / d, (dy) / d, dz / d, d - 1); });
  return { at, beat: Death.on, hp: p.hp === p.maxhp, kit: p.weapons.join(), hook: p.grapple, safe: p.inv > 0, down: G().you.down, seen, err: ERRORS };`,
  v => clean(v) && v.at.beat && v.at.rusty === 1 && v.at.deaths === 1 && v.at.down && !v.beat && v.hp && /^hands,scatter(,\w+)?$/.test(v.kit) && !v.kit.split(',').includes('rifle') && !v.hook && v.safe && !v.down && !v.seen);

T('his death with nobody to blame (a fall, a bug, his own rocket) is one off his own; a hit by an exterminator counts only for 4 s',
  DM, `st(10);
  die(); var fall = G().you.frags;
  var r = row('Mags'); p.inv = 0; MODES.deathmatch.blame(r); sec(5); p.inv = 0; p.hp = 1; hurt(1, p.x + 1, p.z);
  return { fall, late: G().you.frags, mags: r.frags, deaths: G().you.deaths, err: ERRORS };`,
  v => clean(v) && v.fall === -1 && v.late === -2 && v.mags === 0 && v.deaths === 2);

T('after a hit he is safe for a quarter second only (in the Hunt still D.inv)',
  DM, `st(10); p.hp = 6; p.inv = 0;
  hurt(1, p.x + 1, p.z); var inv = +p.inv.toFixed(2); sec(0.3); hurt(1, p.x + 1, p.z);
  return { inv, hp: p.hp, err: ERRORS };`,
  v => clean(v) && v.inv === 0.25 && v.hp === 4);
test('  (the Hunt)', '?mode=hunt&noe', `st(3); p.inv = 0; hurt(1, p.x + 1, p.z); ({ inv: p.inv, d: D.inv })`, v => v.inv === v.d && v.d >= 1);

T('the end: his 10th frag wins it; the 10th of an exterminator loses it; time up, the most frags (alone) wins',
  GOD, `st(10);
  G().you.frags = 9; shoot(row('Rusty').body); var win = { state, text: GAME.text('win')[0] }; reset(); state = 'play'; st(10);
  row('Mags').frags = 9; row('Mags').body.dead = true; var e = row('Nails').body; e.lastBy = row('Mags'); shoot(e, 'bot'); var lose = { state, text: GAME.text('over')[0] };
  reset(); state = 'play'; st(10); G().you.frags = 2; row('Rusty').frags = 1; time = MODES.deathmatch.limits().time - 0.05; st(10);
  var timeUp = state; reset(); state = 'play'; st(10); G().you.frags = 2; row('Rusty').frags = 2; time = MODES.deathmatch.limits().time - 0.05; st(10);
  return { win, lose, timeUp, tie: state, err: ERRORS };`,
  v => clean(v) && v.win.state === 'win' && /^YOU WIN, 10 frags/.test(v.win.text) && v.lose.state === 'over' && /Mags takes it with 10/.test(v.lose.text) && v.timeUp === 'win' && v.tie === 'over');

T('the roaches: killed, more come out of the vents in time, never more than the number for the difficulty',
  GOD, `st(10);
  for (const e of enemies) if (e.type === 'roach') { Hit.by = 'scatter'; dmgEnemy(e, 99); }
  st(2); var none = enemies.filter(e => e.type === 'roach' && !e.dead).length; sec(45); var later = enemies.filter(e => e.type === 'roach' && !e.dead).length;
  sec(60); return { none, later, most: enemies.filter(e => e.type === 'roach' && !e.dead).length, frags: G().you.frags, err: ERRORS };`,
  v => clean(v) && v.none === 0 && v.later >= 3 && v.most <= 5 && v.frags === 0);

T('a minute of it drawn throws nothing; the HUD shows the frags, the time and the leader', GOD,
  `stDraw(60 * 5); var hud = []; var c = new Proxy({}, { get: (t, k) => k === 'fillText' ? s => hud.push(String(s)) : () => {}, set: () => true }); fire('hud', c, 960, 540);
   return { hud: hud.filter(s => /FRAGS|LEADER|LEAD BY|TIED|:/.test(s)).join('|'), err: ERRORS };`,
  v => clean(v) && /FRAGS 0 \/ 10/.test(v.hud) && /4:5\d/.test(v.hud) && /TIED WITH|LEADER/.test(v.hud));

T('Tab held shows the scoreboard over the game (everyone, by frags, his row too) and the game goes on; let go, it is gone; the menu lists Tab',
  GOD, `sec(2); row('Mags').frags = 3; row('Mags').deaths = 1; G().you.frags = 2; row('Nails').body.hp = 0; row('Nails').body.dead = true; row('Nails').body = null; row('Nails').wait = 99;
  var texts = () => { var hud = []; var c = new Proxy({}, { get: (t, k) => k === 'fillText' ? s => hud.push(String(s)) : () => {}, set: () => true }); fire('hud', c, 960, 540); return hud; };
  var off = texts().includes('DEATHMATCH'); K.scores = true; var t0 = time; sec(1); var on = texts(), goes = time > t0; K.scores = false; var gone = !texts().includes('DEATHMATCH');
  var names = on.filter(s => /^(You|Rusty|Mags|Nails)/.test(s));
  return { key: KEYMAP.Tab, off, board: on.includes('DEATHMATCH'), names: names.join('|'), first: on[on.indexOf('Mags') - 1], goes, gone,
    listed: Controls.rows().some(r => r.act === 'scores' && r.keys === 'Tab'), err: ERRORS };`,
  v => clean(v) && v.key === 'scores' && !v.off && v.board && /^Mags\|You\|Rusty\|Nails  \(down\)$/.test(v.names) && v.first === '1.' && v.goes && v.gone && v.listed);

T('a wire\'s hit on an exterminator is nobody\'s: it does not turn on him, and its death there is one off its own; a bot\'s rocket does not shove him while he is down',
  GOD, `var e = bots()[0], r = e.bot; e.hurtBy = null; Hit.by = 'wire'; dmgEnemy(e, 1); var turned = !!e.hurtBy; Hit.by = 'wire'; dmgEnemy(e, 999); st(1);
  var b = bots()[0]; G().you.down = true; p.vx = p.vy = p.vz = 0; Rocket.blast(p.x + 4, p.y + 3, p.z, b); var shoved = Math.hypot(p.vx, p.vy, p.vz) > 0; G().you.down = false;
  return { turned, frags: r.frags, mine: G().you.frags, shoved, err: ERRORS };`,
  v => clean(v) && !v.turned && v.frags === -1 && v.mine === 0 && !v.shoved);

T('a frag of his is called out over the crosshair as the sweet shots are: +1 FRAG and who; two at once +2 FRAGS; an exterminator\'s frag is not; it fades',
  GOD, `var texts = () => { var hud = []; var c = new Proxy({}, { get: (t, k) => k === 'fillText' ? s => hud.push(String(s)) : () => {}, set: () => true }); fire('hud', c, 960, 540); return hud.join('|'); };
  var none = texts(); var bs = bots(); shoot(bs[0]); st(2); var one = texts(), who = (Shots.last.frag || []).join();
  sec(3); var gone = texts(); bs = bots(); Hit.by = 'rocket'; dmgEnemy(bs[0], 999); Hit.by = 'rocket'; dmgEnemy(bs[1], 999); st(2); var two = texts();
  sec(3); var b = bots()[0], o = bots()[1]; Bots.blame(o, b); dmgEnemy(o, 999); st(2); var theirs = texts();
  return { none: none.includes(' FRAG'), one, who, gone: gone.includes('+1 FRAG'), two, theirs: /[+][0-9] FRAG/.test(theirs), err: ERRORS };`,
  v => clean(v) && !v.none && /\+1 FRAG\|/.test(v.one + '|') && /FRAGGED [A-Z]+/.test(v.one) && v.who.length > 0 && !v.gone && /\+2 FRAGS/.test(v.two) && / \+ /.test(v.two) && !v.theirs);

T('a sweet shot on a roach a moment before a frag is not joined to it: the frag gets its own callout; Shots.frag called for the same body joins',
  GOD, `var roach = { type: 'roach' }; Shots.last = { n: 25, tags: ['LONG SHOT 11 FT'], pts: false, tier: 0, at: time, joinT: time, frag: null, bodies: [roach] };
  var b = bots()[0]; shoot(b); var own = { tags: Shots.last.tags.join(), frag: String(Shots.last.frag) };
  Shots.last = { n: 25, tags: ['HEADSHOT'], pts: false, tier: 0, at: time, joinT: time, frag: null, bodies: [roach] }; Shots.frag('Test', roach);
  return { own, name: b.bot.name, joined: Shots.last.tags.join() + '/' + Shots.last.frag, err: ERRORS };`,
  v => clean(v) && v.own.tags === '' && v.own.frag === v.name && v.joined === 'HEADSHOT/Test');

// the arenas: every house with a bots' map; each plays the match with its own map (the den is the first, and kept when S.arena names none)
const TESTED = ['den', 'kingdom', 'workshop', 'kitchen', 'worksite'];      // every arena (a new one fails the first check until it is added here, in test-bots.js and test-ways.js)
for (const lv of TESTED)
  T('the ' + lv + ' is an arena: ?mode=deathmatch&level=' + lv + ' plays it with its map, three exterminators on it, the guns and tools dealt, all where the map goes',
    DM + '&level=' + lv, `var guns = T.guns.concat(T.tools).every(g => pickups.filter(k => k.kind === g).length === 1), ammo = pickups.filter(k => /^ammo-/.test(k.kind)).length,
      dealt = pickups.filter(k => T.guns.concat(T.tools).includes(k.kind)).every(k => { var v = Ways.nodes[Ways.near(k.x, k.y - 3, k.z)]; return Math.hypot(v[0] - k.x, v[2] - k.z) < 15 && Math.abs(v[1] - k.y + 3) < 10; }); st(30);
    return { arenas: ARENAS.join(), lv: LEVELNAME, ways: Ways.on && L.ways === LEVELS['${lv}'].ways, bots: bots().length, mapped: bots().every(e => { var v = Ways.nodes[Ways.near(e.x, e.y, e.z)]; return Math.hypot(v[0] - e.x, v[2] - e.z) < 40 && (Math.abs(v[1] - e.y) < 5 || !e.onGround && e.y > v[1] && e.y - v[1] < 20); }),      // (one mid-jump is above its node)
      guns, ammo, dealt, roachesOnly: enemies.every(e => e.bot || e.type === 'roach'), dm: MODE_LEVEL.deathmatch, err: ERRORS };`,
    v => clean(v) && v.arenas === TESTED.join() && v.lv === lv && v.ways && v.bots === 3 && v.mapped && v.guns && v.ammo > 0 && v.dealt && v.roachesOnly && v.dm === 'den');

T('his own limits: the menu\'s S.frags and S.mins (10 and 5 at first); 5 frags wins at 5; no frag limit plays on to the time; no time limit plays on to the frags; never neither (then 5 minutes); the texts say so',
  GOD, `var L0 = MODES.deathmatch.limits(), first = { f: L0.frags, t: L0.time, title: GAME.text('title')[0].match(/First to.*wins\\./)[0] };
  S.frags = 5; reset(); state = 'play'; st(10); G().you.frags = 4; shoot(row('Rusty').body); var five = state;
  S.frags = 0; S.mins = 3; reset(); state = 'play'; st(10); G().you.frags = 50; shoot(row('Rusty').body); var noFrags = { s: state, title: GAME.text('title')[0].match(/The most.*wins\\./)[0] };
  time = 180 - 0.05; st(10); noFrags.end = state;
  S.frags = 10; S.mins = 0; reset(); state = 'play'; st(10); time = 5000; st(10); var noTime = { s: state, title: GAME.text('title')[0].match(/First to.*wins\\./)[0], pause: GAME.text('pause')[0].slice(0, 22) };
  G().you.frags = 9; shoot(row('Rusty').body); noTime.end = state;
  S.frags = 0; S.mins = 0; var nl = MODES.deathmatch.limits(), neither = { none: nl.frags === Infinity, time: nl.time };
  return { first, five, noFrags, noTime, neither, err: ERRORS };`,
  v => clean(v) && v.first.f === 10 && v.first.t === 300 && v.first.title === 'First to 10 frags in 5:00 wins.' && v.five === 'win'
    && v.noFrags.s === 'play' && v.noFrags.title === 'The most frags in 3:00 wins.' && v.noFrags.end === 'win'
    && v.noTime.s === 'play' && v.noTime.title === 'First to 10 frags wins.' && /^Paused\. 83:\d\d played/.test(v.noTime.pause) && v.noTime.end === 'win'
    && v.neither.none && v.neither.time === 300);

T('how many exterminators: the menu\'s S.bots, 1 to 7 (3 at first; out of range or junk kept to it), each its own name and colour, apart; the texts say how many',
  DM, `var out = {}, first = bots().length;
  for (var n of [1, 7, 99, 'x']) { S.bots = n; reset(); state = 'play'; var bs = bots();
    out[n] = { n: bs.length, rows: G().rows.length, names: new Set(bs.map(e => e.bot.name)).size, title: MODES.deathmatch.text('title')[0].match(/tonight ([a-z]+) other exterminators? (is|are)/).slice(1).join(' ') }; }
  S.bots = 3;
  return { first, out, colours: T.names.every(n => BuckModel.COLORS[n]) && new Set(T.names.map(n => String(BuckModel.COLORS[n]))).size === T.names.length, err: ERRORS };`,
  v => clean(v) && v.first === 3 && v.out[1].n === 1 && v.out[1].title === 'one is' && v.out[7].n === 7 && v.out[7].rows === 7 && v.out[7].names === 7 && v.out[7].title === 'seven are'
    && v.out[99].n === 7 && v.out.x.n === 3 && v.colours);

test('Waves is gone: no MODES.waves, no twists; ?mode=waves plays the Campaign; the menu offers the Deathmatch', '?mode=waves',
  `({ waves: typeof MODES.waves, mode: MODE, twist: typeof Tonight.twist, dm: MODE_LEVEL.deathmatch })`,
  v => v.waves === 'undefined' && v.mode === 'campaign' && v.twist === 'undefined' && v.dm === 'den');

done();
