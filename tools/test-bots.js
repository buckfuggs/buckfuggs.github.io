// Tests for the Deathmatch's exterminators as bodies (js/bots.js, js/models-buck.js): each one moves with the player's own
// movement code (updPlayer, through Bots.move) along the bots' map, comes back on the map after a fall, is drawn without errors
// in every pose; only a Pin Rifle shot in the head kills one at once (Greg 12-18: "a good headshot with the pin rifle"), and a
// dead one leaves no ichor or shell.
// Run:  node tools/test-bots.js
'use strict';
const { test, done } = require('./harness');
const DM = '?mode=deathmatch&god&all';
const clean = v => v.err && !v.err.length;

// helpers that run inside the page: hold the three still where they are put, him facing one of them
const PRE = `
Rifle.tune.spread = 0; BRAINS.still = () => {};
var bots = () => enemies.filter(e => e.bot && !e.dead);
var hold = (e, x, z) => { e.brain = 'still'; Object.assign(e, body(x, 0, z, 0)); e.body = true; e.weapon = 'scatter'; e.ph = 0; return e; };
var face = (e, x, z) => { for (const o of bots()) if (o !== e) hold(o, 30 + o.bot.name.length, 30); hold(e, x, z); p.x = x; p.y = 0; p.z = z + 50; p.vx = p.vy = p.vz = 0; p.inv = 99; st(2); };
var aimAt = (e, h) => { const dx = e.x - p.x, dy = e.y + h - (p.y + EYE), dz = e.z - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
var rifle = () => { p.wi = p.weapons.indexOf('rifle'); st(1); };
var shot = () => { K.fire = true; st(1); K.fire = false; st(Math.ceil(Rifle.tune.cd * 60) + 1); };
// the brain tests: only the bots named stay (the others are taken out, and not back: their rows keep a body), each set afresh
// where it is put, facing yaw; him at (x, z), his hearts many; G the match
var G = () => MODES.deathmatch.game, row = n => G().rows.find(r => r.name === n), sec = n => { for (var i = 0; i < n * 60; i++) st(1); };
var only = (...ns) => { enemies = enemies.filter(e => !e.bot || ns.includes(e.bot.name)); return ns.map(n => { var e = enemies.find(e => e.bot && e.bot.name === n); e.bot.style = 'rusher'; return e; }); };      // (each a rusher: no post to go to, unless the test gives it a style)
var set = (e, x, z, yaw) => { e.body = false; e.x = x; e.y = 0; e.z = z; e.yaw = yaw || 0; e.vx = e.vy = e.vz = 0; e.hp = e.maxhp; Bots.brain(e, 1 / 60); return e; };
var him = (x, z) => { p.x = x; p.y = 0; p.z = z; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp = 99; p.inv = 0; };
var away = () => { him(30, 30); G().you.down = true; };
var noItems = () => { for (var k of pickups) k.taken = true; G().slots.forEach(s => { s.wait = 1e9; }); };
`;

const T = (name, q, body, ok, opts) => test(name, q, PRE + '(() => {' + body + '})()', ok, opts);

for (const lv of ['den', 'kingdom', 'workshop', 'kitchen', 'worksite'])
T('a minute of play in the ' + lv + ': each exterminator is a body with the player\'s movement fields, walks the bots\' map with updPlayer (gets about, never stuck for long: they fight too), no errors',
  DM + '&level=' + lv, `
  var last = new Map(), went = new Map(), still = new Map(), most = 0, who = '';
  for (var f = 0; f < 3600; f++) {
    st(1);
    for (var e of bots()) {
      var l = last.get(e) || [e.x, e.z], d = Math.hypot(e.x - l[0], e.z - l[1]);
      went.set(e.bot.name, (went.get(e.bot.name) || 0) + Math.min(d, 5)); last.set(e, [e.x, e.z]);     // (by name: one that dies comes back a new body)
      var s = d < 0.05 && !e.cling && !e.holding && !(e.still > 0) && !(e.bot.style === 'camper' && e.target) && !(e.bot.style === 'sniper' && e.target && e.perch) ? (still.get(e) || 0) + 1 : 0; still.set(e, s); if (s > most) { most = s; who = e.bot.style + (e.target ? ' fighting' : '') + (e.perch ? ' posted' : '') + (e.cover ? ' in cover' : ''); }      // (one on a wall climbs straight up; a sniper or camper holding its post, one standing to shoot the rifle, or a camper or a sniper fighting from its post stands still on purpose)
    }
  }
  var bs = bots();
  return { n: went.size, body: bs.every(e => e.body && e.r === 1.5 && e.h === 6 && 'cling' in e && 'mantle' in e && e.gloves), went: [...went.values()].map(Math.round),
    still: (most / 60).toFixed(1), who, err: ERRORS };`,
  v => clean(v) && v.n === 3 && v.body && Math.max(...v.went) > 600 && v.went.every(d => d > 150) && v.still < 8);

T('one that falls out of the world comes back at a place on the map, standing',
  DM, `st(30); var e = bots()[0]; e.y = -500; e.vy = -50; st(5);
  var n = Ways.near(e.x, e.y, e.z), at = Ways.nodes[n];
  return { y: Math.round(e.y), near: Math.round(Math.hypot(at[0] - e.x, at[2] - e.z)), fell: !!e.fell, err: ERRORS };`,
  v => clean(v) && v.y > -20 && v.near < 30 && !v.fell);

T('the Pin Rifle in the head kills at once (HEADSHOT over the crosshair, no points: the Deathmatch keeps none; his frag); in the body it takes 12 of 24; a rocket\'s blast beside one does not kill it (a poisoned punch does)',
  DM, `var e = bots()[0]; face(e, 150, 250); rifle();
  aimAt(e, 3.4); shot(); var body = { hp: e.hp, dead: !!e.dead };
  aimAt(e, 5.5); shot(); var head = { dead: !!e.dead, tags: Shots.last ? Shots.last.tags.join(' + ') : '', pts: Shots.last && Shots.last.pts, frag: Shots.last && String(Shots.last.frag), name: e.bot.name, frags: GAME.game.you.frags };
  return { body, head, rocket: tuned('rocket', 'dmg', 99), punch: Hands.tune.poison.dmg, hp: MODES.deathmatch.tune.hp, err: ERRORS };`,
  v => clean(v) && v.body.hp === 12 && !v.body.dead && v.head.dead && /HEADSHOT/.test(v.head.tags) && v.head.pts === false && v.head.frag === v.head.name && v.head.frags === 1
    && v.hp === 24 && v.rocket < v.hp && v.punch >= v.hp);

T('a dead exterminator leaves no ichor splat or shell chips, and is not pinned to the wall',
  DM, `var e = bots()[0]; face(e, 150, 250); rifle(); var s0 = Kills.splats.length, c0 = Kills.chips.length;
  aimAt(e, 5.5); shot();
  return { dead: !!e.dead, splats: Kills.splats.length - s0, chips: Kills.chips.length - c0, pinned: !!e.pinned, stay: e.stay, err: ERRORS };`,
  v => clean(v) && v.dead && v.splats === 0 && v.chips === 0 && !v.pinned && v.stay === 0);

T('the model draws without errors in every pose (standing, walking, running, crouched, in the air, climbing, dead), for each of the three',
  DM, `var e = bots()[0]; face(e, 150, 250);
  var poses = [o => {}, o => { o.moving = true; o.speed = 40; }, o => { o.moving = true; o.speed = 90; o.run = true; }, o => { o.creep = true; o.moving = true; o.speed = 20; },
    o => { o.ground = false; o.onGround = false; }, o => { o.cling = { nx: 0, nz: 1 }; }];
  var n = 0;
  for (var o of bots()) for (var set of poses) { hold(o, o.x, o.z); set(o); o.ph = 0.3; stDraw(3); n++; }
  rifle(); aimAt(e, 5.5); shot(); stDraw(60);
  return { n, model: typeof MODELS.exterminator, err: ERRORS };`,
  v => clean(v) && v.model === 'object' && v.n === 18);

const DMN = '?mode=deathmatch';
T('one that sees him in front turns on him and fires (Normal: after about half a second), his hearts go, the hits are its: his death is its frag',
  DMN, `noItems(); var [e] = only('Rusty'); set(e, 150, 250, 0); him(150, 190); var t0 = time;
  while (!e.shotT && time - t0 < 5) st(1);
  var first = e.shotT ? +(e.shotT - t0).toFixed(2) : null, target = e.target === p; sec(4); var lost = 99 - p.hp, by = G().by && G().by.name;
  p.hp = 1; p.inv = 0; for (var i = 0; i < 1200 && !G().you.deaths; i++) st(1);
  return { first, target, lost, by, deaths: G().you.deaths, frags: row('Rusty').frags, err: ERRORS };`,
  v => clean(v) && v.first >= 0.4 && v.first < 1.5 && v.target && v.lost >= 1 && v.by === 'Rusty' && v.deaths === 1 && v.frags === 1);      // (lost: its Salt Shaker, wilder since Greg 12-20)

T('its aim settles to half its error at best however long it tracks him (Greg: nailed by the Salt Rifle)',
  DMN + '&level=workshop', `noItems(); var [e] = only('Rusty'); set(e, 340, 300, 0); e.weapons = ['hands', 'saltrifle']; e.ammo.scatter = 999; him(340, 120);
  var off = [], t0 = time;
  Bots.hurtHim = () => {};      // (no hurt: a hit would knock him off and lose it its aim)
  while (time - t0 < 20) { st(1); if (e.target === p && e.track > 2) off.push(Math.abs(Math.atan2(Math.sin(e.handYaw - Math.atan2(p.x - e.x, -(p.z - e.z))), Math.cos(e.handYaw - Math.atan2(p.x - e.x, -(p.z - e.z)))))); }
  var mean = off.reduce((a, b) => a + b, 0) / Math.max(1, off.length);
  return { n: off.length, mean: +mean.toFixed(4), err: ERRORS };`,
  v => clean(v) && v.n > 60 && v.mean > 0.012);

T('its look stays on him in a fight (Greg 12-23, of the killcam: "They sort of shake a lot"), with every gun that wandered and on every difficulty: only its hand, where the shots go, swings to each new error',
  DMN, `noItems(); var [e] = only('Rusty'), out = {}, real = Bots.hurtHim, w = a => Math.atan2(Math.sin(a), Math.cos(a)); Bots.hurtHim = () => {};
  for (var diff of ['easy', 'normal', 'hard']) for (var [gun, d] of [['scatter', 40], ['blaster', 100], ['saltrifle', 100]]) {
    setDifficulty(diff); set(e, 150, 300, 0); e.weapons = ['hands', gun]; e.weapon = gun; e.ammo[ammoOf(gun)] = 999; var look = 0, hand = 0, sg = 0, back = 0, n = 0, was = null, shots = 0, last = e.shotT, t0 = time;
    while (time - t0 < 12) { him(150, 300 - d); e.x = 150; e.z = 300; e.vx = e.vz = 0; e.hp = e.maxhp; st(1); if (e.shotT !== last) { shots++; last = e.shotT; }
      if (time - t0 < 3 || e.target !== p) continue; n++;
      var at = Math.atan2(p.x - e.x, -(p.z - e.z)); look = Math.max(look, Math.abs(w(e.aimYaw - at))); hand = Math.max(hand, Math.abs(w(e.handYaw - at)));
      if (was !== null) { var t = w(e.aimYaw - was); if (Math.abs(t) > 0.02) { if (sg && Math.sign(t) !== sg) back++; sg = Math.sign(t); } } was = e.aimYaw; }
    out[diff + ' ' + gun] = [+look.toFixed(3), +hand.toFixed(3), back, shots, n]; }
  Bots.hurtHim = real; setDifficulty('normal'); return { out, err: ERRORS };`,
  v => clean(v) && Object.values(v.out).every(([look, hand, back, shots, n]) => look < 0.03 && hand > 0.04 && hand > look * 3 && !back && shots > 3 && n > 300));

T('the salt guns (Greg 12-20, "pelted far too accurately with salt-based weapons"): on Normal, against him strafing close in, its grains land well under what a dead-on shot lands',
  DMN, `var out = {};
  var run = (gun, d, dead) => {
    reset(); state = 'play'; var sk = Bots.tune.skill.normal, keep = [sk.aim, sk.lead, Bots.tune.settle, Bots.GUN[gun].off]; if (dead) { sk.aim = 0; Bots.GUN[gun].off = 0; sk.lead = 1; Bots.tune.settle = 0; }
    var [e] = only('Rusty'); set(e, 150, 300, 0); e.weapons = ['hands', gun]; e.weapon = gun; e.ammo[ammoOf(gun)] = 999;
    var hits = 0, shots = 0, last = e.shotT, real = Bots.hurtHim, t0 = time; Bots.hurtHim = by => { if (by === e) hits++; };
    while (time - t0 < 20) { var ph = (time - t0) % 1.2; p.x = 125 + (ph < 0.6 ? ph : 1.2 - ph) * 82; p.y = 0; p.z = 300 - d; p.vx = ph < 0.6 ? 82 : -82; p.vy = p.vz = 0; p.hp = p.maxhp; G().you.down = false;
      e.x = 150; e.z = 300; e.vx = e.vz = 0; st(1); if (e.shotT !== last) { shots++; last = e.shotT; } }
    Bots.hurtHim = real; [sk.aim, sk.lead, Bots.tune.settle, Bots.GUN[gun].off] = keep;
    return shots ? +(hits / (shots * (gun === 'scatter' ? 8 : SaltRifle.tune.grains))).toFixed(2) : null;
  };
  out.rifle = [run('saltrifle', 50), run('saltrifle', 50, true)]; out.shaker = [run('scatter', 25), run('scatter', 25, true)];
  return { out, wild: [Bots.GUN.scatter.wild, Bots.GUN.saltrifle.wild, Bots.GUN.rifle.wild], err: ERRORS };`,
  v => clean(v) && v.out.rifle[0] < 0.4 && v.out.rifle[1] > 0.8 && v.out.shaker[0] < 0.75 * v.out.shaker[1] && !v.wild[2]);

T('its feet up close (Greg 12-22: "running around in circles trying to shoot them with salt"): with the Salt Shaker, him 45 cm off, it stands for a moment about nearly every shot and goes about between them, longer on Easy than on Normal than on Hard; with the Salt Rifle, or him further off than its gun\'s own ground, it does not',
  DMN, `var run = (d, gun, off) => {
    setDifficulty(d); reset(); state = 'play'; noItems(); var [e] = only('Rusty'); set(e, 150, 250, 0); e.weapons = ['hands', gun]; e.weapon = gun; var still = 0, n = 0, at = 0, shots = 0, last = e.shotT, t0 = time;
    while (time - t0 < 25) { p.x = e.x; p.z = e.z - off; p.y = 0; if (p.z < 20) { e.z += 60; p.z += 60; } p.vx = p.vy = p.vz = 0; p.hp = p.maxhp = 99; p.inv = 0; e.hp = e.maxhp; e.ammo.scatter = 99; e.y = Math.min(e.y, 8);
      st(1); if (e.target !== p) continue; n++; if (e.speed < 3) still++; if (e.shotT !== last) { last = e.shotT; shots++; if (e.speed < 3) at++; } }
    return { still: +(still / n).toFixed(2), at: +(at / Math.max(1, shots)).toFixed(2), shots };
  }, out = { easy: run('easy', 'scatter', 45), normal: run('normal', 'scatter', 45), hard: run('hard', 'scatter', 45), far: run('normal', 'scatter', 64), rifle: run('normal', 'saltrifle', 45) };
  setDifficulty('normal'); out.plant = ['easy', 'normal', 'hard'].map(d => Bots.tune.skill[d].plant); out.err = ERRORS; return out;`,
  v => clean(v) && v.normal.shots > 20 && v.normal.at > 0.8 && v.normal.still < 0.75 && v.easy.still > v.normal.still && v.normal.still > v.hard.still && v.far.at < 0.4 && v.rifle.at < 0.4 && v.plant[0] > v.plant[1] && v.plant[1] > v.plant[2]);

T('the difficulty: Easy is slower to fire and less true than Normal, Hard quicker and truer',
  DMN, `var out = {};
  for (var d of ['easy', 'normal', 'hard']) {
    setDifficulty(d); reset(); state = 'play'; noItems(); var [e] = only('Rusty'); set(e, 150, 250, 0); e.gunCd = 0; e.lookT = 0; him(150, 190); var t0 = time;      // (gunCd: its first shot waits on its eyes, not on the gun; lookT: it looks at once, before it has turned to walk off: else a matter of luck)
    while (!e.shotT && time - t0 < 5) st(1);
    var first = e.shotT ? e.shotT - t0 : 9; sec(6); out[d] = { first: +first.toFixed(2), lost: 99 - p.hp };
  }
  setDifficulty('normal');
  return { out, err: ERRORS };`,
  v => clean(v) && v.out.easy.first > v.out.normal.first && v.out.normal.first > v.out.hard.first && v.out.easy.lost <= v.out.hard.lost && v.out.hard.lost > 0);

T('what it sees (Greg: "nerf bot view"): him standing 60 cm off, 50 degrees off its look it sees on Normal, 62 off it does not; on Easy 40 off it sees, 50 off it does not; on Hard 62 off it sees',
  DMN, `noItems(); var [e] = only('Rusty'), out = {};
  var at = a => { a *= Math.PI / 180; set(e, 150, 250, 0); e.aimYaw = 0; e.seen.clear(); e.lookT = 0; him(150 + 60 * Math.sin(a), 250 - 60 * Math.cos(a)); Bots.brain(e, 1 / 60); return e.seen.has(p); };
  for (var d of ['normal', 'easy', 'hard']) { setDifficulty(d); out[d] = [40, 50, 62].map(at); }
  return { out, err: ERRORS };`,
  v => clean(v) && v.out.normal.join() === 'true,true,false' && v.out.easy.join() === 'true,false,false' && v.out.hard.join() === 'true,true,true');

T('it hears: a shot behind it, it turns and finds him; his running steps coming up behind it, the same (walking: closer, creeping: hardly)',
  DMN, `noItems(); var [e] = only('Rusty'); set(e, 150, 250, 0); him(150, 330); sec(1); var before = e.target === p;
  fire('noise', p.x, p.y + 5, p.z, 0.6); var t0 = time; while (e.target !== p && time - t0 < 4) st(1);
  var shot = e.target === p ? +(time - t0).toFixed(2) : null;
  reset(); state = 'play'; noItems(); [e] = only('Rusty'); set(e, 150, 250, 0); him(150, 345); p.yaw = 0; sec(1);
  t0 = time; K.w = true; K.run = true; while (e.target !== p && time - t0 < 3) st(1); K.w = K.run = false;
  return { before, shot, steps: e.target === p ? +(time - t0).toFixed(2) : null, err: ERRORS };`,
  v => clean(v) && !v.before && v.shot !== null && v.shot < 3 && v.steps !== null);

T('the exterminators fight each other: with him out of it, two face to face, one kills the other, and it is its frag',
  DMN, `noItems(); away(); var [a, b] = only('Rusty', 'Mags'); set(a, 150, 250, 0); set(b, 150, 190, Math.PI); a.ammo.scatter = b.ammo.scatter = 99; var t0 = time, t1 = time;      // (not dry: with fists only, both hurt, cover and life back can keep it going past the time)
  while (!a.dead && !b.dead && time - t0 < 300) { st(1); if (a.dead || b.dead) break; if (time - t1 > 30) { t1 = time; set(a, 150, 250, 0); set(b, 150, 190, Math.PI); } }      // (they can lose each other, wander and heal for minutes: face to face again every 30 s)
  var won = a.dead ? 'Mags' : b.dead ? 'Rusty' : null;
  return { won, frags: won && row(won).frags, feed: G().feed.map(f => f.text).join('|'), sweet: Shots.last, secs: +(time - t0).toFixed(1), err: ERRORS };`,
  v => clean(v) && v.won && v.frags === 1 && /fragged/.test(v.feed) && !v.sweet);

T('its own shots pass through its own body; the Pin Rifle in its hands takes his hearts at his numbers (12 damage: 3 hearts, on every difficulty)',
  DMN + '&level=workshop', `noItems(); var [e] = only('Rusty'); set(e, 340, 300, 0); him(340, 100); Bots.tune.skill.normal.aim = 0;
  e.weapons.push('rifle'); e.ammo.rifle = 5; var t0 = time; while (!e.shotT && time - t0 < 5) st(1);
  var gun = e.weapon, lost = 99 - p.hp, own = e.hp === e.maxhp;
  return { gun, lost, own, pins: e.ammo.rifle, err: ERRORS };`,
  v => clean(v) && v.gun === 'rifle' && v.lost === 3 && v.own && v.pins === 4);

// the Pin Rifle's nerf (Greg 12-19: "nailed with the sniper rifle from the hip a few too many times")
T('the Pin Rifle at range: it stands still, and fires only once it has stood `scope` s (through the scope: the glint); moving, it never fires it; up close it takes another gun',
  DMN + '&level=workshop', `noItems(); var [e] = only('Rusty'); set(e, 340, 300, 0); him(340, 100); e.weapons.push('rifle'); e.ammo.rifle = 30;
  var moving = 0, t0 = time, first = null, scopedAt = null;
  var stood = true;
  while (time - t0 < 6) { var sT = e.shotT; st(1); if (e.shotT !== sT && e.weapon === 'rifle') { if (e.speed > 1) moving++; if (first === null) { first = +(time - t0).toFixed(2); scopedAt = e.scoped; stood = e.still >= Bots.tune.scope; } } }
  set(e, 340, 300, 0); him(340, 250); e.shotT = 0; sec(2); var close = e.weapon;
  return { first, scopedAt, moving, stood, close, err: ERRORS };`,
  v => clean(v) && v.first !== null && v.first >= 0.6 && v.scopedAt === true && v.moving === 0 && v.stood && v.close !== 'rifle');

T('snipers: each arena has perches, on something to stand on, apart; one with the Pin Rifle goes to a perch and holds it, then goes to another',
  DMN + '&level=workshop', `noItems(); away(); var [e] = only('Rusty'); e.bot.style = 'sniper'; set(e, 340, 300, 0); var P = Bots.perches(); e.weapons.push('rifle'); e.ammo.rifle = 30;
  var standing = P.every(r => { var v = Ways.nodes[r.i]; return !!raycast(v[0], v[1] + 1, v[2], 0, -1, 0, 2.5); });
  var apart = P.every((a, i) => P.every((b, j) => i === j || Math.hypot(...[0, 1, 2].map(k => Ways.nodes[a.i][k] - Ways.nodes[b.i][k])) >= Bots.tune.perch.apart));
  var held = [], t0 = time;
  while (time - t0 < 300 && held.length < 2) { st(1); var v = e.perch && Ways.nodes[e.perch.i]; if (v && Math.hypot(v[0] - e.x, v[1] - e.y, v[2] - e.z) < 5 && held[held.length - 1] !== e.perch.i) held.push(e.perch.i); }
  return { n: P.length, standing, apart, held, err: ERRORS };`,
  v => clean(v) && v.n === 6 && v.standing && v.apart && v.held.length >= 2 && v.held[0] !== v.held[1]);

for (const lv of ['den', 'kingdom'])
T('snipers hold their perch in the ' + lv + ' (Greg 12-20, "not camping or sniping much"): on it, it stays, looking out along it; out of pins it keeps it; with him in sight it fights from it, back on it after each move',
  DMN + '&level=' + lv, `noItems(); away(); var [e] = only('Rusty'); e.bot.style = 'sniper';
  var P = Bots.perches(), v0 = Ways.nodes[P[0].i]; set(e, v0[0], v0[2], 0); e.y = v0[1]; e.weapons.push('rifle'); e.ammo.rifle = 30;
  var onP = () => e.perch && Math.hypot(...[0, 1, 2].map(k => Ways.nodes[e.perch.i][k] - [e.x, e.y, e.z][k])) < 15;
  var t0 = time; while (!(e.holding && onP()) && time - t0 < 60) st(1);
  var got = e.holding && onP(), q = e.perch, on = 0, look = 0, N = 0; e.holdT = time + 99;      // (its hold not over in the test)
  for (var i = 0; i < 600; i++) { st(1); N++; if (e.perch === q && onP()) on++; if (Math.abs(Math.atan2(Math.sin(e.yaw - q.yaw), Math.cos(e.yaw - q.yaw))) < 0.9) look++; }
  e.ammo.rifle = 30; var v = Ways.nodes[q.i], spot = null;
  for (var n of Ways.nodes) { var dx = n[0] - v[0], dy = n[1] + 3 - (v[1] + 5.2), dz = n[2] - v[2], l = Math.hypot(dx, dy, dz), w = Math.atan2(dx, -dz) - q.yaw;
    if (l > 170 && l < 450 && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < 0.5 && !raycast(v[0], v[1] + 5.2, v[2], dx / l, dy / l, dz / l, l - 1)) { spot = n; break; } }
  G().you.down = false; var fought = 0, onF = 0; t0 = time;
  while (time - t0 < 12) { if (spot) { p.x = spot[0]; p.y = spot[1]; p.z = spot[2]; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp = 99; p.inv = 0; } st(1); if (e.target === p) { fought++; if (onP()) onF++; } }
  var end = onP(), back = null, nb = null;
  for (var a = 0; a < 6.3 && !nb; a += 0.4) { var x = v[0] - Math.sin(q.yaw + a) * 18, z = v[2] + Math.cos(q.yaw + a) * 18, f = raycast(x, v[1] + 2, z, 0, -1, 0, 4);
    if (f && !raycast(v[0], v[1] + 3, v[2], (x - v[0]) / 18, 0, (z - v[2]) / 18, 18)) nb = [x, v[1], z]; }      // (a spot 18 cm off it on the same floor: a push)
  if (nb) { e.x = nb[0]; e.y = nb[1]; e.z = nb[2]; e.vx = e.vz = 0; e.dest = q.i; e.there = true; e.hurtBy = null; t0 = time;      // (pushed off it, its route still saying it is there)
    while (time - t0 < 6 && !onP()) { p.x = spot[0]; p.y = spot[1]; p.z = spot[2]; p.vx = p.vy = p.vz = 0; p.inv = 0; st(1); } back = e.perch === q && onP(); }
  G().you.down = true; away(); sec(4);
  e.ammo.rifle = 0; sec(3); var dry = [e.perch === q, onP(), e.holding, e.dest, e.perch && +(e.holdT - time).toFixed(1), e.item && e.item.kind, e.flee];
  return { got, on: +(on / N).toFixed(2), look: +(look / N).toFixed(2), dry, spot: !!spot, fought, onF: fought ? +(onF / fought).toFixed(2) : null, end, nb: !!nb, back, err: ERRORS };`,
  v => clean(v) && v.got && v.on > 0.95 && v.look > 0.95 && v.dry[0] && (v.dry[1] || v.dry[5] === 'ammo-rifle') && v.spot && v.fought > 120 && v.onF > 0.6 && v.end && (!v.nb || v.back));      // (back: pushed off it, it goes back; dry: its perch kept; on it, or off fetching pins)

T('with Health pickups on: badly hurt, it backs off to hearts and takes them',
  DMN, `S.dmHearts = true; reset(); state = 'play'; away(); var [e] = only('Rusty'); set(e, 150, 250, 0); for (var s of G().slots) s.wait = 1e9;
  for (var k of pickups) if (k.kind !== 'health') k.taken = true;
  e.hp = 8; var t0 = time; while (e.hp <= 8 && time - t0 < 40) st(1);
  return { healed: e.hp > 8, secs: +(time - t0).toFixed(1), err: ERRORS };`,
  v => clean(v) && v.healed);

T('styles: given out in turn (three: one of each; seven: all three); a camper holds a spot near a gun or tool (no hearts: Greg 12-20), looking at it, then another; a rusher never pauses or holds a post',
  DMN + '&level=workshop', `var three = G().rows.map(r => r.style).sort().join();
  S.bots = 7; reset(); state = 'play'; var seven = new Set(G().rows.map(r => r.style)).size; S.bots = 3; reset(); state = 'play';
  noItems(); away(); var [c] = only('Rusty'); c.bot.style = 'camper'; set(c, 340, 300, 0);
  var C = Bots.camps(), held = [], looks = [], t0 = time;
  while (time - t0 < 100) { st(1); if (c.holding && held[held.length - 1] !== c.perch.i) { held.push(c.perch.i); var look = 9; for (var q = 0; q < 4; q++) { sec(0.5); look = Math.min(look, Math.abs(Math.atan2(Math.sin(c.aimYaw - c.perch.yaw), Math.cos(c.aimYaw - c.perch.yaw)))); } looks.push(look); } }      // (its nearest look in the first 2 s: holding, its aim goes in steps, and one sample at 1 s caught it mid-step once a thing more lay about, the Cherry Bomb, 12-20)
  var [r] = only('Rusty'); r.bot.style = 'rusher'; r.weapons.push('rifle'); r.ammo.rifle = 30; r.wait = 0; var rPost = false, rWait = 0; t0 = time;
  while (time - t0 < 30) { st(1); if (r.perch || r.holding) rPost = true; if (r.wait > 0) rWait++; }
  var near = C.every(k => MODES.deathmatch.slots.some(s => { var v = Ways.nodes[k.i], d = Math.hypot(s.at.x - v[0], s.at.z - v[2]); return ['gun', 'tool'].includes(s.sort) && d >= 40 && d <= 130; }));
  return { three, seven, camps: C.length, near, held: held.length, looks: looks.map(a => +a.toFixed(2)), rPost, rWait, err: ERRORS };`,
  v => clean(v) && v.three === 'camper,rusher,sniper' && v.seven === 3 && v.camps >= 3 && v.near && v.held >= 2 && v.looks.every(a => a < 0.5) && !v.rPost && v.rWait === 0);

for (const lv of ['den', 'kingdom', 'workshop', 'kitchen', 'worksite'])
T(lv + ': setting out from beside a wall with the nearest node behind it, it goes round, not at the wall (Greg 12-23: "getting stuck in corners and walls more than they ought to")',
  DMN + '&level=' + lv, `noItems(); away(); var [e] = only('Rusty'), N = Ways.nodes, spots = [], real = updPlayer, want = false;
  var side = (x, y, z, v) => { var dx = v[0] - x, dz = v[2] - z, d = Math.hypot(dx, dz); return d > 1 && !!raycast(x, y + 3, z, dx / d, 0, dz / d, d); };
  for (var i = 0; i < N.length; i++) for (var a = 0; a < 8; a++) { var ux = Math.sin(a * Math.PI / 4), uz = Math.cos(a * Math.PI / 4), w = raycast(N[i][0], N[i][1] + 3, N[i][2], ux, 0, uz, 60); if (!w || w.t < 8) continue;
    var x = N[i][0] + ux * (w.t - 2.5), y = N[i][1], z = N[i][2] + uz * (w.t - 2.5), f = raycast(x, y + 1, z, 0, -1, 0, 1.5), n = N[Ways.near(x, y, z)];
    if (f && Math.abs(n[1] - y) < 2 && side(x, y, z, n) && [1, 3, 5].every(h => !pointSolid(x, y + h, z))) spots.push([x, y, z, i]); }
  var step = Math.max(1, spots.length / 10), bad = 0, n = 0, worst = 0;
  updPlayer = dt => { if (p.bot) want = !!K.w; return real(dt); };
  for (var q = 0; q < spots.length; q += step) { var [x, y, z, i] = spots[Math.floor(q)], push = 0; set(e, x, z, 0); e.y = y; e.vy = 0; e.jet = false; e.miss = 0; e.item = null; e.target = null; e.wait = 0; e.dest = i; e.route = null; e.go = null; e.there = false; n++;
    for (var t = 0; t < 180; t++) { var ox = e.x, oz = e.z; want = false; st(1); if (want && e.onGround && Math.hypot(e.x - ox, e.z - oz) < 0.05) push++; }
    worst = Math.max(worst, push); if (push > 60) bad++; }
  updPlayer = real; return { spots: spots.length, n, bad, worst, err: ERRORS };`,
  v => clean(v) && v.n >= 3 && v.bad <= v.n * 0.1);

T('setting out, a node down a hole is not one it can walk straight to (review: the kingdom at 277,0,344 went for one 24 cm down, six times over)',
  DMN + '&level=kingdom', `noItems(); away(); var [e] = only('Rusty'), N = Ways.nodes, far = Ways.near(100, 0, 300); st(5); set(e, 277.3, 344.5, 0);
  Object.assign(e, { y: 0, vx: 0, vy: 0, vz: 0, jet: false, wait: 0, miss: 0, item: null, target: null, dest: far, route: null, go: null, there: false }); st(1);
  var low = e.go ? Math.round(e.y - N[e.go.n][1]) : null, y0 = Math.round(e.y); return { y0, low, err: ERRORS };`,
  v => clean(v) && v.y0 === 0 && v.low !== null && v.low <= 8);

T('stuck where the map does not reach: with no headway for `unstick` s (not fighting, not on a perch), out of his sight, it is put back on a node',
  DMN, `noItems(); away(); var [e] = only('Rusty'); set(e, 150, 250, 0); sec(1);
  e.anchor = { x: e.x, y: e.y, z: e.z, t: time - Bots.tune.unstick - 1 }; var x0 = e.x, z0 = e.z; e.target = null; sec(0.2);
  var v = Ways.nodes[Ways.near(e.x, e.y, e.z)];
  return { moved: Math.round(Math.hypot(e.x - x0, e.z - z0)), onNode: Math.hypot(v[0] - e.x, v[2] - e.z) < 10, err: ERRORS };`,
  v => clean(v) && v.onNode && v.moved > 5);

T('badly hurt, with no hearts (Health pickups off: Greg 12-20), it backs off from him once a life, for `flee[1]` s, then fights on, hurt as it is; with only the Salt Shaker, it fetches a better gun lying about',
  DMN, `noItems(); var [e] = only('Rusty'); set(e, 150, 250, 0); him(150, 160); e.hp = 8; sec(0.5);
  var fled = !!e.flee, d0 = Math.hypot(e.x - p.x, e.z - p.z); sec(3); var d1 = Math.hypot(e.x - p.x, e.z - p.z), shotT = e.shotT || 0;
  sec(Bots.tune.flee[1]); var over = !e.flee;
  him(e.x + 60 * Math.sin(e.aimYaw), e.z - 60 * Math.cos(e.aimYaw)); var again = false, t0 = time; while (time - t0 < 10) { st(1); if (e.flee) again = true; e.hp = Math.min(e.hp, 8); }
  var fought = (e.shotT || 0) > shotT;
  reset(); state = 'play'; away(); [e] = only('Rusty'); set(e, 150, 250, 0);
  t0 = time; while (e.weapons.length < 3 && time - t0 < 60) st(1);
  return { fled, d0: +d0.toFixed(0), d1: +d1.toFixed(0), over, again, fought, guns: e.weapons.join(), err: ERRORS };`,
  v => clean(v) && v.fled && v.d1 > v.d0 + 20 && v.over && !v.again && v.fought && v.guns.split(',').length >= 3);

T('the jetpack (Greg 12-20: "I don\'t see the bots use the jetpack at all"): it fetches one lying near; flies a climb on its way (up, over, onto the node); in a fight it fires it now and then, and lands',
  DMN, `noItems(); away(); var [e] = only('Rusty'); set(e, 150, 250, 0);
  var n0 = Ways.nodes[Ways.near(e.x, e.y, e.z)], j = MODES.hunt.kit.found('jet', n0[0] + 20, n0[1] + 3, n0[2]); pickups.push(j);
  var t0 = time; while (!e.jet && time - t0 < 15) st(1); var took = e.jet && j.taken;
  // a climb it can fly: from where it stands, sent along it alone
  var li = Ways.links.findIndex((k, i) => Ways.nodes[k[1]][1] - Ways.nodes[k[0]][1] > 25 && Bots.canFly(e, i, true)), k = Ways.links[li], a = Ways.nodes[k[0]], b = Ways.nodes[k[1]];
  set(e, a[0], a[2], 0); e.y = a[1]; e.jet = true; e.fuel = e.maxFuel; e.dest = k[1]; e.route = [li]; e.go = null; e.there = false;
  var flew = false, jets = 0; t0 = time;
  while (time - t0 < 6 && !(e.there && e.dest === k[1])) { st(1); if (e.go && e.go.fly) flew = true; if (e.jetting) jets++; }
  var up = { there: e.there, dy: +(e.y - b[1]).toFixed(1), d: +Math.hypot(e.x - b[0], e.z - b[2]).toFixed(1), flew, jets, noJet: e.noJet.size };
  // a fight: him in sight on the floor 100 to 160 cm off, it facing him, with the jetpack
  var N = Ways.nodes, pair = null;
  for (var i = 0; i < N.length && !pair; i += 3) { var v = N[i]; if (v[1] > 2) continue;
    for (var j = 0; j < N.length && !pair; j += 7) { var u = N[j], d = Math.hypot(u[0] - v[0], u[2] - v[2]); if (u[1] > 2 || d < 100 || d > 160) continue;
      if (!raycast(u[0], u[1] + EYE, u[2], (v[0] - u[0]) / d, (v[1] + 4 - u[1] - EYE) / d, (v[2] - u[2]) / d, d)) pair = [v, u]; } }
  var [v, u] = pair, facing = () => { set(e, v[0], v[2], Math.atan2(u[0] - v[0], -(u[2] - v[2]))); e.jet = true; e.fuel = e.maxFuel; }; facing(); G().you.down = false;
  var seenT = time, again = 0, fj = 0, bursts = 0, was = false, fought = 0; t0 = time;
  while (time - t0 < 25) { p.x = u[0]; p.y = u[1]; p.z = u[2]; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp = 99; p.inv = 0; st(1);
    if (e.target === p) { fought++; seenT = time; } else if (time - seenT > 5) { seenT = time; again++; facing(); }      // (a burst can carry it behind the sofa, and it may look for him the rest of the time: facing him again after 5 s)
    if (e.jetting) { fj++; if (!was) bursts++; } was = e.jetting; }
  G().you.down = true; away(); for (i = 0; i < 1200 && !(e.onGround && i > 60); i++) st(1);      // (it may set off on another burst as it goes about)
  return { took, li, up, fought, again, fj, bursts, landed: e.onGround, err: ERRORS };`,
  v => clean(v) && v.took && v.li >= 0 && v.up.there && Math.abs(v.up.dy) < 3 && v.up.flew && v.up.jets > 10 && !v.up.noJet && v.fought > 300 && v.bursts >= 3 && v.landed);

T('cover (Greg 12-20: "they\'re not really trying to hide"): hit in a fight off its post, it goes to a node near by he cannot see, holds it a moment, then comes out',
  DMN, `noItems(); away(); var [e] = only('Rusty'); e.bot.style = 'sniper';      // (a sniper with no gun to perch with: no post)
  var N = Ways.nodes, got = null;
  for (var i = 0; i < N.length && !got; i += 3) { var v = N[i]; if (v[1] > 2) continue;
    for (var j = 0; j < N.length && !got; j += 7) { var u = N[j], d = Math.hypot(u[0] - v[0], u[2] - v[2]); if (u[1] > 2 || d < 100 || d > 160) continue;
      if (raycast(u[0], u[1] + EYE, u[2], (v[0] - u[0]) / d, (v[1] + 4 - u[1] - EYE) / d, (v[2] - u[2]) / d, d)) continue;
      set(e, v[0], v[2], 0); him(u[0], u[2]); if (Bots.coverFrom(e, p) >= 0) got = [v, u]; } }
  if (!got) return { got: false, err: ERRORS };
  var [v, u] = got; set(e, v[0], v[2], Math.atan2(u[0] - v[0], -(u[2] - v[2]))); G().you.down = false; him(u[0], u[2]);
  var hold = () => { p.x = u[0]; p.y = u[1]; p.z = u[2]; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp = 99; p.inv = 0; };
  var t0 = time; while (e.target !== p && time - t0 < 3) { hold(); st(1); }
  var saw = e.target === p; e.hurtBy = { who: p, t: time }; hold(); st(1);
  var went = !!e.cover, hid = 0, out = false; t0 = time;
  while (time - t0 < 9) { hold(); st(1); var dx = e.x - p.x, dy = e.y + 4 - p.y - EYE, dz = e.z - p.z, l = Math.hypot(dx, dy, dz); if (e.cover && raycast(p.x, p.y + EYE, p.z, dx / l, dy / l, dz / l, l - 0.5)) hid++; if (went && !e.cover) out = true; }
  G().you.down = true; away();
  return { got: true, saw, went, hid, out, err: ERRORS };`,
  v => clean(v) && v.got && v.saw && v.went && v.hid > 20 && v.out);

T('a sniper that sees him from off its post goes to its post first and fights from there (Greg 12-20: in the open workshop they fought wherever they first saw someone)',
  DMN + '&level=workshop', `noItems(); away(); var [e] = only('Rusty'); e.bot.style = 'sniper'; set(e, 340, 300, 0); e.weapons.push('rifle'); e.ammo.rifle = 30;
  Bots.brain(e, 1 / 60); var q = e.perch, v = q && Ways.nodes[q.i];
  var onP = () => e.perch === q && Math.hypot(v[0] - e.x, v[1] - e.y, v[2] - e.z) < 15;
  // him on the floor where it sees him, 200 cm or more off, from where it stands now
  var spot = null; for (var n of Ways.nodes) { if (n[1] > 2) continue; var dx = n[0] - e.x, dz = n[2] - e.z, l = Math.hypot(dx, dz), dy = n[1] + 3 - e.y - 5.2; if (l > 200 && l < 400 && !raycast(e.x, e.y + 5.2, e.z, dx / l, dy / l, dz / l, l - 1)) { spot = n; break; } }
  G().you.down = false; var fought = 0, t0 = time, first = null;
  while (time - t0 < 60 && !onP()) { p.x = spot[0]; p.y = spot[1]; p.z = spot[2]; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp = 99; p.inv = 0; st(1); if (e.target === p) fought++; }
  var got = onP(), secs = +(time - t0).toFixed(1);
  G().you.down = true; away();
  return { perch: !!q, spot: !!spot, fought, got, secs, err: ERRORS };`,
  v => clean(v) && v.perch && v.spot && v.got);

// the dark (Greg 12-20: "can they see me better if my flashlight is on?"): a floor pair 410 to 515 cm apart in sight of each other
const PAIR = `var N = Ways.nodes, pr = null;
  for (var i = 0; i < N.length && !pr; i++) { var a = N[i]; if (a[1] > 0.5 || [[2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5]].some(o => pointSolid(a[0] + o[0], a[1] + 2, a[2] + o[1]))) continue;
    for (var j = 0; j < N.length; j++) { var b = N[j], d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (b[1] > 0.5 || d < 410 || d > 515) continue;
      var ok = [2.5, 4.5].every(h => { var dy = b[1] + h - a[1] - EYE, l = Math.hypot(d, dy); return !raycast(a[0], a[1] + EYE, a[2], (b[0] - a[0]) / l, dy / l, (b[2] - a[2]) / l, l - 0.5); });
      if (ok) { pr = [a, b, d]; break; } } }`;
T('the dark: 410 to 515 cm off in the dark it does not make him out standing still with his flashlight off; with it on it does, crouched not; in the light it does without it',
  DMN + '&level=workshop', `noItems(); var [e] = only('Rusty');` + PAIR + `
  var [a, b] = pr, yaw = Math.atan2(b[0] - a[0], -(b[2] - a[2]));
  var sees = (dark, torch, creep) => { AI.dark = dark; set(e, a[0], a[2], yaw); e.aimYaw = yaw; e.seen.clear(); e.lookT = 0;
    him(b[0], b[2]); p.y = b[1]; p.torch = torch; p.creep = creep; for (var k = 0; k < 20; k++) { time += 1 / 60; p.x = b[0]; p.z = b[2]; p.vx = p.vz = 0; Bots.brain(e, 1 / 60); }
    var r = { seen: e.seen.has(p), reach: Math.round(Bots.reach(p)) }; p.creep = false; return r; };
  var out = { off: sees(true, false, false), on: sees(true, true, false), crouched: sees(true, true, true), lit: sees(false, false, false) };
  AI.dark = null;
  return { d: Math.round(pr[2]), out, err: ERRORS };`,
  v => clean(v) && !v.out.off.seen && v.out.on.seen && !v.out.crouched.seen && v.out.lit.seen);

T('the dark, the other way: one of them with its flashlight on is made out from 410 to 515 cm off in the dark by another, with it off not; each one\'s lamp is in R.lamps for the renderer (none in the Hunt)',
  DMN + '&level=workshop', `noItems(); away(); var [e, o] = only('Rusty', 'Mags');` + PAIR + `
  var [a, b] = pr, yaw = Math.atan2(b[0] - a[0], -(b[2] - a[2]));
  var sees = torch => { AI.dark = true; set(e, a[0], a[2], yaw); e.aimYaw = yaw; e.seen.clear(); e.lookT = 0;
    o.brain = 'still'; Object.assign(o, body(b[0], b[1], b[2], 0)); o.body = true; o.torch = torch;
    for (var k = 0; k < 20; k++) { time += 1 / 60; Bots.brain(e, 1 / 60); } return e.seen.has(o); };
  var out = { on: sees(true), off: sees(false) }; AI.dark = null;
  o.torch = true; e.torch = true; st(2); var n = R.lamps.n;
  return { out, n, err: ERRORS };`,
  v => clean(v) && v.out.on && !v.out.off && v.n === 2);

test('the Hunt: no exterminators\' lamps', '?mode=hunt&god', `(() => { st(5); return { n: R.lamps.n, err: ERRORS }; })()`, v => !v.err.length && v.n === 0);

T('its own flashlight: a rusher keeps it on (but in cover or backing off); a sniper or camper holding its post puts it out',
  DMN, `noItems(); away(); var [e, c] = only('Rusty', 'Mags'); c.bot.style = 'camper';
  var q = null; for (var k = 0; k < 600 && !q; k++) { st(1); q = c.perch; }
  if (!q) return { q: false, err: ERRORS };
  var on = 0, offOn = 0, offOff = 0, rusher = 0, t0 = time;
  while (time - t0 < 60) { st(1); var cq = c.perch, v = cq && Ways.nodes[cq.i], at = cq && (cq.at || { x: v[0], y: v[1], z: v[2] });
    var d = !!cq && Math.hypot(at.x - c.x, at.y - c.y, at.z - c.z) < (cq.at ? 4 : 15);
    if (d) { on++; if (!c.torch) offOn++; } else if (!c.torch && !c.cover) offOff++; if (e.torch || e.cover || e.flee || time - e.torchT < Bots.tune.torch.flick + 0.1) rusher++; }      // (out backing off hurt, and a moment after cover: the flick time)
  return { q: true, on, offOn, offOff, rusher, frames: Math.round((time - t0) * 60), err: ERRORS };`,
  v => clean(v) && v.q && v.on > 60 && v.offOn === v.on && v.rusher >= v.frames - 1);

T('its flashlight for what it gains (Greg 12-21): a sniper or camper lights it only in a dim place, to hold someone dark and near lit or to sweep for one it lost; out backing off; not switched twice within the flick time',
  DMN, `noItems(); away(); var [e, o] = only('Rusty', 'Mags'); e.bot.style = 'camper'; set(e, 100, 100); e.brain = 'still'; o.brain = 'still';
  var Q = Bots.tune.torch, lamp = f => { AI.dark = f.dark; set(o, 100 + (f.d || 0), 100); o.brain = 'still'; o.body = true; o.torch = !!f.lit; e.x = 100; e.y = 0; e.z = 100;
    e.perch = null; e.cover = null; e.flee = f.flee ? Math.max(time, 0.01) : 0; e.target = f.t ? o : null; e.chase = null; e.clue = f.clue ? { x: 200, y: 0, z: 100, t: time } : null;
    e.bot.style = f.rusher ? 'rusher' : 'camper'; e.torch = !!f.was; e.torchT = -9; Bots.lamp(e); return e.torch; };
  var r = { bright: lamp({ dark: false, was: true }), roam: lamp({ dark: true, was: true }), sweep: lamp({ dark: true, clue: true }),
    hold: lamp({ dark: true, t: true, d: 100 }), far: lamp({ dark: true, t: true, d: Q.reach + 60, was: true }), theirs: lamp({ dark: true, t: true, d: 100, lit: true, was: true }),
    lit: lamp({ dark: false, t: true, d: 100, was: true }), flee: lamp({ dark: true, t: true, d: 100, flee: true, was: true }),
    rusher: lamp({ dark: false, rusher: true }), rusherFlee: lamp({ dark: true, rusher: true, flee: true, was: true }) };
  // the flick: just switched, it stays as it is
  AI.dark = true; e.bot.style = 'camper'; e.flee = 0; e.target = null; e.clue = { x: 200, y: 0, z: 100, t: time }; e.torch = false; e.torchT = time - Q.flick / 2; Bots.lamp(e); r.flick = e.torch;
  e.torchT = time - Q.flick - 0.1; Bots.lamp(e); r.after = e.torch; AI.dark = null;
  return { r, err: ERRORS };`,
  v => clean(v) && JSON.stringify(v.r) === JSON.stringify({ bright: false, roam: false, sweep: true, hold: true, far: false, theirs: false, lit: false, flee: false, rusher: true, rusherFlee: false, flick: false, after: true }));

done();
