// Tests for stomping (js/player.js, STOMP): dropping onto a bug crushes it and Buck bounces off; how hard by how fast he falls; the
// big ones take only a little; only bugs standing upright; every bug under his feet at once; a squashed body (js/kills.js) is not
// thrown, its splat is wider and its body is drawn flat.
// Run:  node tools/test-stomp.js
'use strict';
process.env.TBH_ONLY = 'rig,models-,kills,audio';
const { test, done } = require('./harness');
const C = '?mode=campaign&noe&at=200,0,200';

// helpers that run inside the page, in front of each test's own code
const PRE = `
BRAINS.still = () => {};      // stands still and bites (the engine's touch() after its brain), unlike 'pose'
var bug = (type, x, z, o, y) => spawn(type, x, y || 0, z, Object.assign({ brain: 'pose', yaw: 0 }, o));
// the player still, his feet at y over (x, z), in the air
var drop = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = false; p.cling = null; p.hook = null; p.coyote = 0; p.jbuf = 0; p.inv = 0; };
// how many times a bug has been hit, from now on
var count = e => { const c = { n: 0 }; on('hit', b => { if (b === e) c.n++; }); return c; };
// frames until the bug is hit (or n frames); the frame count
var until = (c, n) => { let f = 0; while (!c.n && f < (n || 200)) { st(1); f++; } return f; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;
const near = (a, b, e) => Math.abs(a - b) < (e || 0.01);

test('a hop-height drop onto an ant kills it where it stood (not thrown), and he bounces up unhurt', C, run(`
  drop(200, 14, 200); const e = bug('ant', 200, 200, { brain: 'still' }), hp = p.hp;
  let f = 0, speed = 0, least = hp; for (; f < 60 && !e.dead; f++) { speed = -p.vy; st(1); least = Math.min(least, p.hp); }
  const vy = p.vy, y = p.y; let top = p.y; for (let i = 0; i < 40; i++) { st(1); top = Math.max(top, p.y); least = Math.min(least, p.hp); }
  return { dead: !!e.dead, squashed: !!e.squashed, flung: !!e.fling, corpse: corpses.includes(e), at: [e.x, e.z].join(), speed: +speed.toFixed(1), vy, feet: +y.toFixed(2), top: +top.toFixed(1), hurt: hp - least, err: ERRORS };`),
  v => clean(v) && v.dead && v.squashed && !v.flung && v.corpse && v.at === '200,200' && v.speed > 55 && v.speed < 66 && v.vy === 45 && v.feet === 2.55 && v.top > 7 && v.hurt === 0);

test('a 9 cm drop onto a roach hurts it a little but does not kill it, and the bounce does not stomp it again on the way down', C, run(`
  const e = bug('roach', 200, 200), c = count(e); st(2);
  drop(200, 14, 200); const f = until(c, 60); const vy = p.vy; st(90);
  return { hits: c.n, took: +(e.maxhp - e.hp).toFixed(2), dead: !!e.dead, vy, y: +p.y.toFixed(1), f, err: ERRORS };`),
  v => clean(v) && v.hits === 1 && v.took > 1.5 && v.took < 2.5 && !v.dead && v.vy === 45 && v.y === 0);

test('a 70 cm drop onto a roach kills it: squashed, not thrown, its splat 1.6 times as wide as a shot kill\'s, its body drawn at 0.4 of its height', C, run(`
  const shot = bug('roach', 240, 200); st(2); dmgEnemy(shot, 12); st(1); const shotFlung = !!shot.fling, shotSplat = Kills.splats[Kills.splats.length - 1][0].h[0];
  const e = bug('roach', 200, 200), c = count(e); st(2);
  drop(200, 75, 200); until(c, 120); st(30);
  const splat = Kills.splats[Kills.splats.length - 1][0].h[0];
  // its body drawn: every mesh matrix pressed down to 0.4 towards the floor, against the same body drawn as it would be unsquashed
  deg(0, -80); draw();
  const rec = [], mesh = R.mesh; R.mesh = (id, M) => rec.push([M[1], M[5], M[9], M[13]]);
  drawBug(e); const flat = rec.splice(0); e.squashed = false; drawBug(e); const full = rec.splice(0); e.squashed = true; R.mesh = mesh;
  const y0 = e.y, ok = flat.length > 5 && flat.length === full.length && flat.every((q, i) => [0, 1, 2].every(j => Math.abs(q[j] - 0.4 * full[i][j]) < 1e-4) && Math.abs(q[3] - y0 - 0.4 * (full[i][3] - y0)) < 1e-3);
  const high = a => Math.max(...a.map(q => q[3])) - y0;
  stDraw(10);
  return { dead: !!e.dead, squashed: !!e.squashed, flung: !!e.fling, corpse: corpses.includes(e), at: [e.x, e.y, e.z].join(), wide: +(splat / shotSplat).toFixed(2), meshes: flat.length, ok, high: [+high(flat).toFixed(2), +high(full).toFixed(2)], shotFlung, err: ERRORS };`),
  v => clean(v) && v.dead && v.squashed && !v.flung && v.corpse && v.at === '200,0,200' && v.wide === 1.6 && v.ok && v.shotFlung);

test('jump held as he lands on it bounces as high as a jump (and comes down on it again); pressed just before, too; without, lower', C, run(`
  const go = (held, press) => {
    enemies.length = 0; corpses.length = 0; const e = bug('roach', 200, 200), c = count(e); st(2);
    drop(200, 14, 200); K.jump = held; let f = 0;
    while (!c.n && f < 60) { if (press && f === press) J.jump = true; st(1); f++; }
    const vy = p.vy, at = f; let top = p.y; while (p.vy > 0 && f < 200) { st(1); f++; top = Math.max(top, p.y); }
    st(60); K.jump = false; st(30);
    return { at, vy, top: +top.toFixed(1), hits: c.n, dead: !!e.dead };
  };
  const plain = go(false), held = go(true), pressed = go(false, plain.at - 4);      // (pressed 3 frames before he lands on it)
  return { plain, held, pressed, err: ERRORS };`),
  v => clean(v) && v.plain.vy === 45 && v.held.vy === 67 && v.pressed.vy === 67 && v.held.top > v.plain.top + 5 && v.plain.hits === 1 && v.held.hits === 2 && v.held.dead && !v.plain.dead);

test('only a bug standing upright is stomped: not one on a wall or a ceiling, not one still coming out of the floor, not one under a board he lands on', C, run(`
  const tryOn = (make, y, x, vy) => { enemies.length = 0; const e = make(), c = count(e); st(2); drop(x || 202.5, y, 200); if (vy) p.vy = vy; st(90); const b = { hits: c.n, hp: e.hp === e.maxhp }; return b; };
  const wall = tryOn(() => spawn('roach', 200, 10, 200, { brain: 'pose', up: [1, 0, 0] }), 40);
  const ceiling = tryOn(() => spawn('roach', 202.5, 15, 200, { brain: 'pose', up: [0, -1, 0] }), 40);
  const upright = tryOn(() => spawn('roach', 202.5, 7.5, 200, { brain: 'pose', up: [0, 1, 0] }), 40);
  const coming = tryOn(() => bug('ant', 202.5, 200, { emerging: 1 }), 14);
  const board = { x0: 196, y0: 2, z0: 196, x1: 209, y1: 2.6, z1: 204, mat: 'S', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(board);
  const under = tryOn(() => bug('ant', 202.5, 200), 4, 202.5, -229), stood = +p.y.toFixed(2); removeBox(board);
  return { wall: wall.hits, ceiling: ceiling.hits, upright: upright.hits, coming: coming.hits, under: under.hits, stood, err: ERRORS };`),
  v => clean(v) && v.wall === 0 && v.ceiling === 0 && v.upright === 1 && v.coming === 0 && v.under === 0 && v.stood === 2.6);

test('several ants under his feet die together, with one bounce', C, run(`
  const ants = [[198.8, 200], [201.2, 200], [200, 201.5]].map(q => bug('ant', q[0], q[1])); st(2);
  drop(200, 14, 200); const when = []; let bounces = 0, was = p.vy;
  for (let f = 0; f < 60; f++) { st(1); ants.forEach((e, i) => { if (e.dead && when[i] === undefined) when[i] = f; }); if (p.vy > 0 && was <= 0) bounces++; was = p.vy; }
  return { when: when.join(), bounces, squashed: ants.every(e => e.squashed), err: ERRORS };`),
  v => clean(v) && /^(\d+),\1,\1$/.test(v.when) && v.bounces === 1 && v.squashed);

test('the queen takes no more than 3 from the longest fall; a stag beetle loses 12 of its 16, and the bounce off it does not stomp it again', C, run(`
  // falling from 220 he is at his fastest, 230 cm/s, long before he meets either
  const fall = e => { const c = count(e); st(2); drop(200, 220, 200); let speed = 0; for (let f = 0; !c.n && f < 300; f++) { speed = -p.vy; st(1); } st(120); return { speed: +speed.toFixed(1), took: +(e.maxhp - e.hp).toFixed(2), of: e.maxhp, hits: c.n, dead: !!e.dead }; };
  const queen = fall(bug('queen', 200, 200)); enemies.length = 0;
  const brute = fall(bug('brute', 200, 200));
  return { queen, brute, err: ERRORS };`),
  v => clean(v) && v.queen.speed === 230 && v.queen.took === 3 && v.queen.of === 80 && v.queen.hits === 1 && v.brute.took === 12 && v.brute.of === 16 && v.brute.hits === 1 && !v.brute.dead);

test('in the house: an ant with its own brain, standing on the floor as the map puts it, is stomped', '?mode=hunt&noe&god', run(`
  const e = AI.spawn('ant', 576, 0, 252); st(1);
  const up = e.up.join(); drop(e.x, e.y + e.h + 4, e.z); p.vy = -100; st(3);
  return { up, dead: !!e.dead, squashed: !!e.squashed, err: ERRORS };`),
  v => clean(v) && v.up === '0,1,0' && v.dead && v.squashed, { only: 'house,modes,audio,nav,ai,kills,rig,models-' });

test('the Long One: a stomp on its armour does a fifth of 3, on its head 1.6 times 3', '?mode=hunt&noe&god&stalker=longone,now', run(`
  const e = Prowler.bug; e.brain = 'pose'; e.ai.hunger = 1e9;
  const put = () => { e.x = 576; e.y = 0; e.z = 252; e.up = [0, 1, 0]; e.fwd = [1, 0, 0]; e.yaw = Math.PI / 2; e.trail = null; e.emerging = 0; e.hp = e.maxhp; st(2); };
  // dropped from 40 cm at x along it (its head is at 584.8, 8.8 ahead of its own place, the rest of it lies about 576)
  const stompAt = x => { put(); const c = count(e), hp = e.hp; drop(x, 40, 252); until(c, 120); st(90); return [+(hp - e.hp).toFixed(2), c.n]; };
  const tail = stompAt(573), front = stompAt(584.8);
  return { tail, front, head: e.segs[0].map(n => +n.toFixed(1)).join(), said: msg && msg.title, err: ERRORS };`),
  v => clean(v) && v.tail.join() === '0.6,1' && v.front.join() === '4.8,1', { only: 'house,modes,audio,ammo,traps,rig,models-,nav,ai,kills,prowler' });

done();
