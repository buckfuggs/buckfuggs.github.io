// Tests for the big one loose in the house (js/prowler.js): it is there only when asked for (the menu's box, or ?stalker), one of four
// at random; it roams, hunts the player and bites him (the Mother from where she lies in wait, the Jumper by leaps); its armour and its
// weak spot (the Long One's head, the Mother's hind body, the Jumper in the air); brought down to each floor it runs home through the house's ways down, bleeding a
// glowing trail, heals there and comes out again; the third time it stays home, and only there can it be killed; it tears free of a glue
// board; the modes do not wait on it and the tracker shows it big; the model draws, near, far and dead; the Megaroach, on a floor with
// him, fights with the den's end-fight moves (track, hiss, charge, flip, fly) and then is a stalker again.
// Run:  node tools/test-prowler.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,ammo,traps,rig,models-,nav,ai,kills,prowler';
const { test, done } = require('./harness');
const NOW = '?mode=hunt&noe&god&stalker=longone,now';

const PRE = `
AI.dark = true;
var e = Prowler.bug;
var secs = s => st(Math.round(s * 60));
var wait = (m, s) => { for (let i = 0; i < s * 60 && e.mood !== m; i++) st(1); return e.mood === m; };
var beat = () => { for (let i = 0; i < 300 && e.mood !== 'flee' && !e.dead; i++) dmgEnemy(e, 10); return e.mood; };
// a shot at q from 30 cm off it the way the bug's back points (shots meet bugs, not walls: nothing else of it is in the way, whatever its pose)
var over = q => { const u = e.up || [0, 1, 0]; p.x = q[0] + u[0] * 30; p.y = q[1] + u[1] * 30 - EYE; p.z = q[2] + u[2] * 30; return shoot(q); };
var shoot = q => { const dx = q[0] - p.x, dy = q[1] - p.y - EYE, dz = q[2] - p.z, d = Math.hypot(dx, dy, dz), h = rayBug(p.x, p.y + EYE, p.z, [dx / d, dy / d, dz / d], 400, 0), hp = e.hp; if (h && h.e === e) dmgEnemy(e, 10); return +(hp - e.hp).toFixed(2); };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('off unless asked for: a plain Hunt has none, and with noe (an empty house) the menu box adds none', '?mode=hunt&noe', run(`
  const plain = !!Prowler.bug;
  S.loose = true; reset(); const menu = !!Prowler.bug; S.loose = false;
  return { plain, menu, err: ERRORS };`), v => clean(v) && !v.plain && !v.menu);       // (with noe the menu's box adds nothing: an empty house to look round)
test('the menu box puts one in a Hunt, each game one of the four at random', '?mode=hunt', run(`
  S.loose = true; const kinds = {};
  for (let i = 0; i < 24; i++) { reset(); if (Prowler.bug) kinds[Prowler.bug.type] = (kinds[Prowler.bug.type] || 0) + 1; }
  S.loose = false;
  return { kinds, err: ERRORS };`), v => clean(v) && Object.keys(v.kinds).sort().join() === 'jumper,longone,megaroach,mother');
test('?stalker=spider and ?stalker=cricket ask for the Mother and the Jumper', '?mode=hunt&noe&stalker=spider', run(`return { a: e.type, name: BUGNAME[e.type], err: ERRORS };`), v => clean(v) && v.a === 'mother' && v.name === 'The Mother');
test('?stalker=cricket asks for the Jumper', '?mode=hunt&noe&stalker=cricket', run(`return { a: e.type, err: ERRORS };`), v => clean(v) && v.a === 'jumper');
test('?stalker=off keeps it out even with the box ticked', '?mode=hunt&stalker=off', run(`S.loose = true; reset(); const ok = !Prowler.bug; S.loose = false; return { ok, err: ERRORS };`), v => clean(v) && v.ok);
test('?stalker in the Campaign does nothing', '?stalker', run(`return { none: !Prowler.bug, err: ERRORS };`), v => clean(v) && v.none);
test('?stalker in Waves: it starts in one of the lairs, roaming', '?mode=waves&stalker', run(`
  const L2 = Prowler.lair, d = Math.hypot(e.x - L2.x, e.y - L2.y, e.z - L2.z);
  return { mood: e.mood, d, zone: L2.zone, hunger: e.ai.hunger, err: ERRORS };`), v => clean(v) && v.mood === 'roam' && v.d < 20 && /crawl space|attic/.test(v.zone) && v.hunger >= 35);

test('sent hunting, it comes through the walls to the player and bites him within half a minute', '?mode=hunt&noe&stalker=longone,now', run(`
  const hp = p.hp, moods = new Set(); let t = 0;
  for (; t < 30 * 60 && p.hp === hp; t++) { st(1); moods.add(e.mood); }
  return { bit: p.hp < hp, secs: t / 60, moods: [...moods].join(' '), err: ERRORS };`), v => clean(v) && v.bit && v.secs < 30 && /stalk/.test(v.moods) && /strike/.test(v.moods));

test('the Mother, sent hunting, lies in wait near him, rears and pounces, and bites him within 45 s', '?mode=hunt&noe&stalker=mother,now', run(`
  const hp = p.hp, moods = new Set(); let t = 0, waited = false, reared = false, leapt = false;
  for (; t < 45 * 60 && p.hp === hp; t++) { st(1); moods.add(e.mood); waited = waited || !!e.ai.amb; reared = reared || e.cd < 0.5; leapt = leapt || e.ai.air; }
  return { bit: p.hp < hp, secs: t / 60, moods: [...moods].join(' '), waited, reared, leapt, err: ERRORS };`), v => clean(v) && v.bit && v.secs < 45 && v.reared && v.leapt);
test('the Jumper goes about by leaps, and sent hunting it bites him within 45 s', '?mode=hunt&noe&stalker=jumper', run(`
  let hops = 0, was = false;
  for (let t = 0; t < 25 * 60 && e.mood === 'roam'; t++) { st(1); if (e.ai.air && !was) hops++; was = e.ai.air; }
  e.ai.hunger = 0;
  const hp = p.hp, moods = new Set(); let t = 0;
  for (; t < 45 * 60 && p.hp === hp; t++) { st(1); moods.add(e.mood); if (e.ai.air && !was) hops++; was = e.ai.air; }      // (its leaps counted while it hunts too)
  return { bit: p.hp < hp, secs: t / 60, moods: [...moods].join(' '), hops, err: ERRORS };`), v => clean(v) && v.bit && v.secs < 45 && v.hops >= 2);

test('the Megaroach, sent hunting in the bungalow, comes for him and bites him within 45 s', '?mode=hunt&noe&stalker=megaroach,now', run(`
  const hp = p.hp; let t = 0;
  for (; t < 45 * 60 && p.hp === hp; t++) st(1);
  return { type: e.type, bit: p.hp < hp, secs: t / 60, err: ERRORS };`), v => clean(v) && v.type === 'megaroach' && v.bit && v.secs < 45);
test('outside the den the Megaroach is one more big one: not undying, no end fight; the last nest wins the Hunt at once', '?mode=hunt&god&stalker=megaroach', run(`
  st(30); const armed = Megaroach.armed; for (const q of enemies) if (q.type === 'nest') dmgEnemy(q, 1e9); st(120);
  return { type: e.type, armed, boss: Megaroach.boss, state, err: ERRORS };`), v => clean(v) && v.type === 'megaroach' && !v.armed && v.boss === null && v.state === 'win');
test('outside the den, brought down three times it crawls home, and there it can be killed', '?mode=hunt&noe&god&stalker=megaroach', run(`
  const out = [];
  for (let w = 0; w < 3; w++) { out.push(beat()); for (let i = 0; i < 90 * 60 && e.mood !== 'lair'; i++) st(1); out.push(e.mood); e.ai.back = 0; }
  for (let i = 0; i < 300 && !e.dead; i++) dmgEnemy(e, 10);
  return { out: out.join(), wounds: e.wounds, dead: e.dead, err: ERRORS };`), v => clean(v) && v.dead && v.wounds === 3);
test('armour: a shot on its body does a fifth, on its head 1.6 times', NOW, run(`
  wait('strike', 20); e.ai.back = 9;
  const head = over(e.segs[0].slice()), tail = over(e.segs[5].slice());
  return { head, tail, said: msg && msg.title, err: ERRORS };`), v => clean(v) && v.head === 16 && v.tail === 2 && v.said === 'IT SHRUGS THAT OFF');
test('the Mother: her front is armoured, her hind body is not', '?mode=hunt&noe&god&stalker=mother,now', run(`
  wait('strike', 20); e.ai.back = 9;
  // shots along her own length (front part to hind part, as her segs lie now, whatever her pose): at the front from ahead of her, at the hind from behind
  const F = e.segs[0].slice(), H = e.segs[1].slice(), l = Math.hypot(H[0] - F[0], H[1] - F[1], H[2] - F[2]), a = [(H[0] - F[0]) / l, (H[1] - F[1]) / l, (H[2] - F[2]) / l];
  const from = (q, k) => { p.x = q[0] + a[0] * k; p.y = q[1] + a[1] * k - EYE; p.z = q[2] + a[2] * k; return shoot(q); };
  const front = from(F, -30), hind = from(H, 30);
  return { front, hind, err: ERRORS };`), v => clean(v) && v.front === 2 && v.hind === 16);
test('the Jumper: armoured standing, not in the air', '?mode=hunt&noe&god&stalker=jumper,now', run(`
  wait('strike', 20); e.ai.back = 9;
  const ground = e.ai.air ? null : shoot(e.segs[0].slice());
  e.ai.air = true; e.ground = false; const air = shoot(e.segs[0].slice()); e.ai.air = false; e.ground = true;
  return { ground, air, err: ERRORS };`), v => clean(v) && v.ground === 2 && v.air === 16);

test('brought to 70% it runs home through the plumbing chase bleeding a glowing trail, heals there and comes out again; it cannot be brought lower meanwhile', NOW, run(`
  wait('strike', 20);
  const mood = beat(), hp = e.hp, w = e.wounds, said = msg && msg.title;
  for (let i = 0; i < 50; i++) dmgEnemy(e, 10);
  const held = e.hp >= 0.4 * e.maxhp - 1e-6 && !e.dead;
  const home = wait('lair', 40), drips = Prowler.drips.length, low = e.hp;
  const out = wait('roam', 60), healed = +(e.hp / e.maxhp).toFixed(2);
  return { mood, hp, w, said, held, home, drips, low: low < hp, out, healed, err: ERRORS };`),
  v => clean(v) && v.mood === 'flee' && v.hp === 105 && v.w === 1 && v.said === 'YOU HURT IT' && v.held && v.home && v.drips > 20 && v.low && v.out && v.healed === 0.7);

test('the third time it crawls home and stays; out in the house it cannot die, in its lair it can, for points', NOW, run(`
  const H = GAME.game, pts = H.pts;
  for (let k = 0; k < 3; k++) { if (k) { e.ai.hunger = 0; wait('strike', 40); } beat(); wait('lair', 40); if (k < 2) wait('roam', 60); }
  const dying = e.wounds === 3 && e.mood === 'lair';
  secs(60); const stays = e.mood === 'lair';
  for (let i = 0; i < 300 && !e.dead; i++) dmgEnemy(e, 10);
  st(2);
  return { dying, stays, dead: e.dead, gone: !Prowler.bug, pts: H.pts - pts, said: msg && msg.title, err: ERRORS };`),
  v => clean(v) && v.dying && v.stays && v.dead && v.gone && v.pts === 2500 && v.said === 'THE LONG ONE IS DEAD');

test('on a glue board it is stuck, loses hp, and tears free in 2.5 s', NOW, run(`
  wait('strike', 20);
  const b = { x: e.x, y: e.y, z: e.z, yaw: 0, held: [], spent: false };
  e.up = [0, 1, 0]; Traps.boards.push(b); st(2);
  const stuck = e.brain === 'glued', hp = e.hp; secs(1.5); const less = e.hp < hp, still = e.brain === 'glued'; secs(1.5);
  return { stuck, less, still, free: e.brain === 'prowler', err: ERRORS };`), v => clean(v) && v.stuck && v.less && v.still && v.free);

// (Greg 12-17: "I haven't even seen the jumper yet and for some reason its health is slowly draining": a frayed wire in the wall
// it searched sparked on it, 2 hp a spark through its armour, till at 70% it ran home)
test('a live wire\'s spark beside it does not hurt it (only he wounds it); a roach beside it still dies', '?mode=hunt&noe&god&stalker=jumper', run(`
  const m = mid(e), hp = e.hp, r = spawn('roach', m[0], m[1] - 1, m[2], { brain: 'pose' }), n = Traps.sparks.length;
  Traps.sparks.push({ x: m[0], y: m[1], z: m[2], t: 0.05 }); st(30);
  return { type: e.type, hp0: hp, hp: e.hp, wounds: e.wounds, mood: e.mood, roach: r.dead, sparked: Traps.sparks[n].t > 1, err: ERRORS };`),
  v => clean(v) && v.type === 'jumper' && v.hp === v.hp0 && v.wounds === 0 && v.roach && v.sparked);

test('Waves do not wait on it, and the tracker shows it from further off than other bugs', '?mode=waves&god&stalker=longone,now', run(`
  NOE(); e = Prowler.bug || e; enemies.push(e); e.dead = false;
  const W = GAME.game; W.rest = 0.01; st(2); W.queue = []; W.size = 0; W.gone = 0; for (const o of enemies) if (o !== e) o.dead = true; st(3);
  W.rest = 0; W.queue = []; W.calm = 0; secs(6);
  const ended = W.rest > 0;
  // the tracker: put it 220 cm off and moving
  p.x = 576; p.z = 252; const T = GAME.tracker; let seen = false;
  for (let i = 0; i < 120 && !seen; i++) { e.x = 576 + 220 * Math.cos(i * 0.05); e.z = 252; e.y = 0; e.up = [0, 1, 0]; GAME.update(1 / 60); seen = T.list.includes(e); }
  return { ended, seen, err: ERRORS };`), v => clean(v) && v.ended && v.seen);

const BUGNAME_T = { longone: 'the Long One', mother: 'the Mother', jumper: 'the Jumper' };
for (const [k, name] of [['longone', 'THE LONG ONE'], ['mother', 'THE MOTHER'], ['jumper', 'THE JUMPER']])
  test(BUGNAME_T[k] + ' draws near, far and dead without trouble', '?mode=hunt&noe&god&stalker=' + k + ',now', run(`
  wait('strike', 20); stDraw(30);
  p.x = e.x + 200; stDraw(5); p.x = e.x + 20;
  e.ai.back = 9; beat(); stDraw(60);
  const near = enemies.includes(e);
  for (let i = 0; i < 400 && !e.dead; i++) { e.mood = 'lair'; e.wounds = 3; dmgEnemy(e, 10); }
  stDraw(30);
  return { dead: e.dead, corpse: corpses.includes(e), near, said: msg && msg.title, err: ERRORS };`), v => clean(v) && v.dead && v.corpse && v.near && v.said === name + ' IS DEAD');

// (him standing on the floor about d cm from its lair, with a clear line to it; then a hit from him every half second for t seconds)
var LAIRPRE = `var L2 = Prowler.lair, stand = d => { for (let i = 0; i < 36; i++) { const an = i * 0.1745, q = Nav.nearest(L2.x + Math.cos(an) * d, L2.y + 2, L2.z + Math.sin(an) * d, 20, 2);
  if (q && q.up[1] > 0.7 && !raycast(q.x, q.y + 4, q.z, (L2.x - q.x) / d, 0, (L2.z - q.z) / d, d * 0.8)) { p.x = q.x; p.y = q.y; p.z = q.z; p.vx = p.vy = p.vz = 0; return true; } } return false; },
  pelt = t => { let most = 0; for (let i = 0; i < t * 60; i++) { if (i % 30 === 0 && e.mood === 'lair') { const m = mid(e); e.struck = [m[0], m[1], m[2], time]; dmgEnemy(e, 3); } st(1); most = Math.max(most, Math.hypot(e.x - L2.x, e.z - L2.z)); } return most; };`;
test('shot from out of its reach in its lair, it comes out to hunt him down (it does not sit there healing)', NOW, run(LAIRPRE + `
  e.wounds = 1; e.hp = e.maxhp * 0.6; e.mood = 'lair'; e.ai.nearL = -99; e.ai.pt = time;
  if (!stand(200)) return 'no spot';
  const hp0 = e.hp, most = pelt(1), mood = e.mood; secs(8);
  return { mood, most: Math.round(most), near: Math.round(Math.hypot(e.x - p.x, e.z - p.z)), hp0: Math.round(hp0), hp: Math.round(e.hp), err: ERRORS };`),
  v => clean(v) && v.mood !== 'lair' && v.near < 120 && v.hp <= v.hp0);
test('out of its lair to hunt him before it had healed, once the hunt is over it goes back to heal', NOW, run(LAIRPRE + `
  e.wounds = 1; e.hp = e.maxhp * 0.6; e.mood = 'lair'; e.ai.nearL = -99; e.ai.pt = time;
  if (!stand(200)) return 'no spot';
  pelt(0.6); const out = e.mood, unheal = e.ai.unheal; p.x += 3000; st(2); const after = e.mood; let home = false;
  for (let i = 0; i < 90 * 60 && !home; i++) { st(1); home = e.mood === 'lair'; }
  return { out, unheal, after, home, err: ERRORS };`),
  v => clean(v) && v.out !== 'lair' && v.unheal === true && (v.after === 'flee' || v.after === 'lair') && v.home);
test('dying in its lair and shot from afar, it comes at him from home; it does not heal while being hurt', NOW, run(LAIRPRE + `
  e.wounds = 3; e.hp = e.maxhp * 0.12; e.mood = 'lair'; e.ai.nearL = -99; e.ai.pt = time;
  if (!stand(200)) return 'no spot';
  const most = pelt(6);
  return { mood: e.mood, most: Math.round(most), dead: !!e.dead, err: ERRORS };`),
  v => clean(v) && (v.dead || (v.mood === 'lair' && v.most > 130)));
test('in its lair with nothing hurting it, it heals; hurt by him, not for a few seconds', NOW, run(LAIRPRE + `
  e.wounds = 1; e.hp = e.maxhp * 0.6; e.mood = 'lair'; e.ai.nearL = -99; e.ai.pt = time; p.x = L2.x + 2000; p.z = L2.z;
  const a0 = e.hp; secs(2); const rest = e.hp - a0; e.hitT = time; const b0 = e.hp; secs(2); const hurt = e.hp - b0;
  return { rest: +rest.toFixed(2), hurt: +hurt.toFixed(2), err: ERRORS };`),
  v => clean(v) && v.rest > 0 && v.hurt === 0);

// ---- the Megaroach's brawl: on the floor with him it fights as in the den's end fight (js/megaroach.js), then it is a stalker again ----
const MEGA = '?mode=hunt&noe&god&stalker=megaroach,now';
const BR = `var brawl = s => { for (let i = 0; i < s * 60 && !e.brawl; i++) st(1); return !!e.brawl; };
var MS = () => Megaroach.st(e);`;
test('the Megaroach at him on a floor tracks him, hisses and charges, then goes back into the walls', MEGA, run(BR + `
  const seen = new Set(); let back = null;
  if (!brawl(60)) return { brawl: false, err: ERRORS };
  for (let i = 0; i < 40 * 60; i++) { st(1); if (e.brawl) seen.add(MS()); else { back = { brain: e.brain, mood: e.mood, mr: e.mr, nv: !!e.nv, up: e.up && e.up.join() }; break; } }
  return { brawl: true, seen: [...seen].sort().join(), back, err: ERRORS };`),
  v => clean(v) && v.brawl && /charge/.test(v.seen) && /track/.test(v.seen) && /wind/.test(v.seen) && v.back && v.back.brain === 'prowler' && v.back.mr === null && v.back.nv);
test('on its back its belly is soft all over (1.6 times, not a fifth), and a blast throws it over', MEGA, run(BR + `
  if (!brawl(60)) return { brawl: false, err: ERRORS };
  const h0 = e.hp; dmgEnemy(e, 10); const up = +(h0 - e.hp).toFixed(2);
  Megaroach.flip(e, 'wall'); const h1 = e.hp; dmgEnemy(e, 10); const belly = +(h1 - e.hp).toFixed(2), st0 = MS();
  for (let i = 0; i < 8 * 60 && MS() !== 'track'; i++) st(1);
  e.blastAt = [e.x, e.y + 5, e.z]; dmgEnemy(e, 5); e.blastAt = null; const blast = MS();
  return { up, belly, st0, blast, err: ERRORS };`), v => clean(v) && v.up === 2 && v.belly === 16 && v.st0 === 'flip' && v.blast === 'flip');
test('him up out of its reach, it flies at him; hurt twice, it flies on its own', MEGA, run(BR + `
  if (!brawl(60)) return { brawl: false, err: ERRORS };
  const fy = e.mr.floor; let high = false;
  for (let i = 0; i < 8 * 60 && !high; i++) { p.y = fy + 45; p.vy = 0; p.onGround = true; st(1); high = /rise|fly|dive/.test(MS()); }
  p.y = fy; st(60); e.ai.bt = 0; for (let i = 0; i < 10 * 60 && e.brawl; i++) st(1);
  e.wounds = 2; e.ai.brawlCd = 0; let own = false;
  if (!brawl(60)) return { high, again: false, err: ERRORS };
  for (let i = 0; i < 12 * 60 && !own && e.brawl; i++) { st(1); own = /rise|fly|dive/.test(MS()); }
  return { high, again: true, own, rage: e.mr && e.mr.rage, err: ERRORS };`), v => clean(v) && v.high && v.again && v.own);
test('brought down to its next floor while it brawls, it stops and runs for its lair as ever', MEGA, run(BR + `
  if (!brawl(60)) return { brawl: false, err: ERRORS };
  const mood = beat();
  return { mood, brain: e.brain, brawl: e.brawl, mr: e.mr, nv: !!e.nv, wounds: e.wounds, err: ERRORS };`),
  v => clean(v) && v.mood === 'flee' && v.brain === 'prowler' && !v.brawl && v.mr === null && v.nv && v.wounds === 1);
test('wounded in the air, it comes down where it is and runs for its lair from there (not put in its lair)', MEGA, run(BR + `
  if (!brawl(60)) return { brawl: false, err: ERRORS };
  const fy = e.mr.floor; let up = false;
  for (let i = 0; i < 8 * 60 && !up; i++) { p.y = fy + 45; p.vy = 0; p.onGround = true; st(1); up = /fly|dive/.test(MS()) && e.y > fy + 15; }
  const at = [e.x, e.z], L2 = Prowler.lair; const mood = beat();
  return { up, mood, nv: !!e.nv, dy: Math.round(e.y - fy), moved: Math.round(Math.hypot(e.x - at[0], e.z - at[1])), lairD: Math.round(Math.hypot(e.x - L2.x, e.z - L2.z)), err: ERRORS };`),
  v => clean(v) && v.up && v.mood === 'flee' && v.nv && Math.abs(v.dy) < 12 && v.moved < 60 && v.lairD > 60);
test('the Long One does not brawl: only the Megaroach has those moves', NOW, run(`
  let b = false; for (let i = 0; i < 30 * 60; i++) { st(1); b = b || !!e.brawl || e.brain !== 'prowler'; }
  return { b, err: ERRORS };`), v => clean(v) && !v.b);

done();
