// Tests for where bugs can go (js/nav.js) and how the sandbox bugs think (js/ai.js).
// They play in the kitchen with the lights out (AI.dark = true: the harness has no lightmap; one test turns them on), one
// in a house-sized level built on the spot. The player is held in place or walked by the test; with &god nothing hurts him.
// Run:  node tools/test-ai.js
'use strict';
process.env.TBH_ONLY = 'nav,ai';
const { boot, test, done } = require('./harness');
const Q = '?mode=hunt&level=kitchen&all&noe&god';

// What every test's code starts with. A test runs inside one function, so its names clash with none of the game's.
const PRE = `
NOE(); AI.dark = true; AI.temper = false;      // (the plain ways: the Hunt's temper is in tools/test-temper.js)
const F1 = v => +v.toFixed(1), F2 = v => +v.toFixed(2);
const hd = e => Math.hypot(e.x - p.x, e.z - p.z);       // how far a bug is from the player, across the floor
const at = (x, y, z, yaw) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; if (yaw !== undefined) deg(yaw); };
// is a bug's body on the player (the engine's own test for a bite)
const touching = e => { const m = mid(e), r = p.r + e.r - 0.3, k = e.h / 2; return Math.abs(p.x - m[0]) < r && Math.abs(p.z - m[2]) < r && p.y < m[1] + k && p.y + p.h > m[1] - k; };
let heard = {}; Snd.at = name => { heard[name] = (heard[name] || 0) + 1; };      // the sounds the bugs ask for, counted by name
// what is wrong with a bug: 1 its feet are inside a box, 2 its middle is, 4 a bad number or an up that is no unit vector, 8 it is out of the level
let BOX = [-5, -5, -5, 560, 245, 305];
const wrong = e => {
  if (e.emerging > 0) return 0;       // (sunk in its surface on purpose)
  const u = e.up || [0, 1, 0], m = mid(e);
  return (pointSolid(e.x, e.y, e.z) ? 1 : 0) | (pointSolid(m[0], m[1], m[2]) ? 2 : 0) | (isFinite(e.x + e.y + e.z + u[0] + u[1] + u[2]) && Math.abs(Math.hypot(u[0], u[1], u[2]) - 1) < 1e-3 ? 0 : 4)
    | (e.x < BOX[0] || e.y < BOX[1] || e.z < BOX[2] || e.x > BOX[3] || e.y > BOX[4] || e.z > BOX[5] ? 8 : 0);
};
let bad = 0;                          // bug-frames with something wrong, over the whole test
const chk = () => { for (const e of enemies) if (wrong(e)) bad++; };
// n frames with the player held in one place; after each one every bug is checked and each(frame) is called
const hold = (n, x, y, z, each) => { for (let i = 0; i < n; i++) { at(x, y, z); st(1); chk(); if (each) each(i); } };
const out = v => Object.assign(v, { bad, errors: ERRORS.slice(0, 3) });
// How many ms a job takes. The clock also counts whatever else the machine is doing, so a go that takes longer than slow
// is taken again: the best of three counts.
const took = (job, slow) => { let best = 1e9; for (let i = 0; i < 3 && best > slow; i++) { const t0 = Date.now(); job(); best = Math.min(best, Date.now() - t0); } return best; };
`;
const wrap = code => '(() => {' + PRE + code + '})()';
// every test also fails on a bug that was ever in a box, lost or not a number, and on anything the game caught in ERRORS
const T = (name, code, ok, query) => test(name, query || Q, wrap(code), v => !v.bad && !v.errors.length && ok(v));

// A level the size of a house, made with addBox: 1000 x 500 x 700 cm, two storeys of eight rooms under an attic, hollow
// walls with doors that leave 7 cm under them, and furniture until there are 2000 boxes. The player stands in a corner room.
const HOUSE = `
const HOUSE = () => {
  for (const b of L.boxes.slice()) removeBox(b);
  L.rooms = [[0, 0, 0, 1000, 500, 700]];
  const B = (x, y, z, w, h, d, cut) => addBox({ x0: x, y0: y, z0: z, x1: x + w, y1: y + h, z1: z + d, mat: 'S', color: [0.5, 0.5, 0.5], pat: 0, cut: cut || 0 });
  B(-20, -10, -20, 1040, 10, 740); B(-20, 500, -20, 1040, 10, 740);
  B(-20, 0, -20, 1040, 500, 20); B(-20, 0, 700, 1040, 500, 20); B(-20, 0, 0, 20, 500, 700); B(1000, 0, 0, 20, 500, 700);
  for (const fy of [240, 480]) { B(0, fy, 0, 1000, 10, 330); B(0, fy, 370, 1000, 10, 330); B(0, fy, 330, 480, 10, 40); B(520, fy, 330, 480, 10, 40); }       // floors, with a hole for the stairs
  for (const fy of [0, 250]) {
    for (const wx of [250, 500, 750]) for (const z of [0, 360]) {             // two skins 4 thick and 10 apart, a doorway, a door 7 off the floor
      for (const x of [wx, wx + 14]) { B(x, fy, z, 4, 230, 150, 1); B(x, fy, z + 190, 4, 230, 150, 1); }
      B(wx, fy + 200, z + 150, 18, 30, 40, 1); B(wx + 6, fy + 7, z + 150, 6, 193, 40, 2);
    }
    for (const x of [0, 270, 520, 770]) { for (const z of [340, 354]) { B(x, fy, z, 100, 230, 4, 1); B(x + 130, fy, z, 100, 230, 4, 1); } B(x + 100, fy + 7, 346, 30, 223, 6, 2); }
  }
  for (let n = 0; solids.length < 2000; n++) {      // tables, crates, shelves
    const fy = [0, 250][n % 2], x = 20 + Math.random() * 900, z = 20 + Math.random() * 600, w = 20 + Math.random() * 70, d = 20 + Math.random() * 60, h = 10 + Math.random() * 90;
    if (x < 170 && z < 170) continue;               // (the corner where the player stands stays clear)
    if (n % 3 === 0) { B(x, fy + h, z, w, 4, d, 2); for (const [lx, lz] of [[0, 0], [w - 4, 0], [0, d - 4], [w - 4, d - 4]]) B(x + lx, fy, z + lz, 4, h, 4, 2); }
    else if (n % 3 === 1) B(x, fy, z, w * 0.6, h * 0.6, d * 0.6, 1);
    else { B(x, fy, z, 3, h + 60, d, 2); B(x + w, fy, z, 3, h + 60, d, 2); for (let s = 20; s < h + 60; s += 30) B(x + 3, fy + s, z, w - 3, 2, d, 2); }
  }
  BOX = [-25, -15, -25, 1025, 515, 725];
  return solids.length;
};`;

// ---- the map ----
T('map: spots on the floor, a wall, the ceiling, in the wall cavity; the big ones kept out of cracks', `
  const sp = (x, y, z, k) => { const s = Nav.nearest(x, y, z, 24, k); return s && [F1(s.x), F1(s.y), F1(s.z)].concat(s.up); };
  return out({ floor: sp(200, 0, 150), wall: sp(0, 100, 150), ceiling: sp(100, 240, 100), cavity: sp(409, 0, 100), cavityM: sp(409, 0, 100, 2), cavityL: sp(409, 0, 100, 3),
    hole: sp(402, 0, 125), holeL: sp(402, 0, 125, 3), doorGap: sp(407, 0, 230, 2), doorGapL: sp(407, 0, 230, 3), air: sp(200, 120, 150), spots: Nav.stats.spots });`,
  v => v.floor.join() === [v.floor[0], 0.1, v.floor[2], 0, 1, 0].join() && v.wall.join() === [0.1, v.wall[1], v.wall[2], 1, 0, 0].join() && v.ceiling[1] > 235 && v.ceiling.slice(3).join() === '0,-1,0'
    && v.cavity[0] > 404 && v.cavity[0] < 414 && v.cavity[4] === 1 && v.cavityM[0] > 404 && (!v.cavityL || v.cavityL[0] < 400) && v.hole[0] > 400 && v.hole[0] < 404 && (!v.holeL || v.holeL[0] < 400)
    && v.doorGap[0] > 404 && v.doorGap[0] < 410 && (!v.doorGapL || v.doorGapL[0] > 410) && !v.air && v.spots > 40000);
T('Nav.spotsNear: scattered spots of the side and size asked for, no two close together', `
  const apart = a => { let m = 1e9; for (let i = 0; i < a.length; i++) for (let j = 0; j < i; j++) m = Math.min(m, Math.hypot(a[i].x - a[j].x, a[i].y - a[j].y, a[i].z - a[j].z)); return F1(m); };
  const fl = Nav.spotsNear(200, 0, 150, 60, 6, { size: 3, side: 'floor', apart: 10 }), wa = Nav.spotsNear(10, 60, 150, 50, 5, { size: 2, side: 'wall' }), any = Nav.spotsNear(30, 220, 150, 40, 8);
  return out({ floor: [fl.length, fl.every(s => s.up[1] === 1 && Math.hypot(s.x - 200, s.y, s.z - 150) <= 60), apart(fl)], wall: [wa.length, wa.every(s => s.up[1] === 0), apart(wa)],
    any: [any.length, any.filter(s => s.up[1] === -1).length, any.filter(s => s.up[1] === 0).length], none: Nav.spotsNear(200, 120, 150, 30, 4).length });`,
  v => v.floor[0] === 6 && v.floor[1] && v.floor[2] >= 10 && v.wall[0] === 5 && v.wall[1] && v.any[0] === 8 && v.any[1] > 0 && v.any[2] > 0 && v.none === 0);
T('Nav.dist: from the pantry round by the gap under the door, longer than the straight line', `
  hold(150, 350, 0.01, 60);
  return out({ dist: F1(Nav.dist(540, 0, 180)), line: F1(Math.hypot(540 - 350, 180 - 60)), beside: F1(Nav.dist(350, 0, 80)), cavity: F1(Nav.dist(409, 0, 100)), midAir: String(Nav.dist(200, 120, 150)) });`,
  v => v.dist > v.line * 1.15 && v.dist < v.line * 1.8 && v.beside > 15 && v.beside < 30 && v.cavity > 80 && v.cavity < 200 && v.midAir === 'Infinity');
T('the kitchen map: built in a moment, in a few megabytes', `
  const ms = took(() => Nav.build(), 300);
  return out({ ms, spots: Nav.stats.spots, MB: F1(Nav.bytes() / 1e6), ready: Nav.ready });`,
  v => v.ready && v.ms < 1000 && v.spots > 40000 && v.MB < 10);
T('Nav.shun: a walk waits rather than step onto a spot the caller forbids, and goes on when it may', `
  BRAINS.still = () => {};
  const e = spawn('roach', 320, 0, 150, { brain: 'still' }); Nav.attach(e);
  const walk = (n, shun) => { let last = 0; hold(n, 200, 0.01, 150, () => { Nav.shun = shun; last = Nav.chase(e, 40, 1 / 60); Nav.shun = null; }); return [F1(e.x), last, e.moving]; };
  return out({ barred: walk(240, x => x < 270), free: walk(240, null) });`,
  v => v.barred[0] >= 270 && v.barred[0] < 276 && v.barred[1] === 1 && v.barred[2] === false && v.free[0] < 215 && v.free[1] === 2);
test('the Campaign never builds the map, and its bugs think as they did', '?mode=campaign&level=kitchen',
  `st(120); ({ ready: Nav.ready, bugs: enemies.length, withBrain: enemies.filter(e => e.brain || e.ai).length, errors: ERRORS.slice(0, 3) })`,
  v => v.ready === false && v.bugs > 0 && !v.withBrain && !v.errors.length);
T('a house-sized level of 2000 boxes: the map is built in under 1.5 s, and bugs find the way from room to room', HOUSE + `
  const boxes = HOUSE(); at(100, 0.01, 100, 0);
  const ms = took(() => Nav.build(), 500);
  const es = [['centipede', 400, 0, 250], ['roach', 350, 0, 100], ['brute', 400, 0, 100]].map(q => AI.emerge(q[0], q[1], q[2], q[3], { emerging: 0.05 })), reach = es.map(() => -1);
  let far = -1;                       // the frame at which the way from the far corner of the ground floor is known
  hold(720, 100, 0.01, 100, f => { es.forEach((e, i) => { if (reach[i] < 0 && hd(e) < 14 && Math.abs(e.y - p.y) < 12) reach[i] = f; }); if (far < 0 && isFinite(Nav.dist(900, 0, 600))) far = f; });
  return out({ boxes, ms, spots: Nav.stats.spots, MB: F1(Nav.bytes() / 1e6), reach, far, farDist: F1(Nav.dist(900, 0, 600)), line: F1(Math.hypot(800, 500)) });`,
  v => v.boxes >= 2000 && v.ms < 1500 && v.spots > 500000 && v.MB < 80 && v.reach[0] > 0 && v.reach[1] > 0 && v.reach[2] < 0 && v.far >= 0 && v.farDist > v.line);

// ---- the kinds ----
T('a centipede in the pantry comes under the door to the player in the kitchen', `
  at(300, 0.01, 215, 90);
  const e = AI.spawn('centipede', 480, 0, 230); let reach = -1, under = 0;
  hold(400, 300, 0.01, 215, f => { if (e.x > 404 && e.x < 410 && e.y < 2) under++; if (reach < 0 && touching(e)) reach = f; });
  return out({ reach, under, skitter: heard.skitter || 0 });`,
  v => v.reach > 60 && v.reach < 360 && v.under > 0 && v.skitter > 0);
T('a stalker comes on while the player looks away and holds off while he stares at it', `
  let e;
  const nearest = (turn, n) => { let m = 1e9; hold(n, 200, 0.01, 150, () => { p.yaw = Math.atan2(e.x - p.x, -(e.z - p.z)) + turn; m = Math.min(m, hd(e)); }); return F1(m); };
  at(200, 0.01, 150, 0); e = AI.spawn('roach', 200, 0, 270);
  const away = nearest(Math.PI, 300);                           // his back to it all the time
  NOE(); at(200, 0.01, 150, 180); e = AI.spawn('roach', 200, 0, 270);
  const stare = nearest(0, 360), then = nearest(Math.PI, 300);  // the beam on it for six seconds; then he turns his back
  return out({ away, stare, then });`,
  v => v.away < 12 && v.stare > 100 && v.then < 12);
T('the beam sweeps onto a huddle of roaches behind the player: they scatter', `
  at(200, 0.01, 150, 0);
  const es = []; for (let i = 0; i < 6; i++) es.push(AI.spawn('roach', 185 + (i % 3) * 15, 0, 235 + (i / 3 | 0) * 14));
  const mean = () => F1(es.reduce((s, e) => s + hd(e), 0) / es.length);
  hold(45, 200, 0.01, 150); const before = mean(); deg(180); heard = {};
  let ran = 0; hold(90, 200, 0.01, 150, () => { ran = Math.max(ran, es.filter(e => e.ai.back > 0).length); });
  return out({ before, after: mean(), ran, skitter: heard.skitter || 0 });`,
  v => v.ran >= 5 && v.after > v.before + 20 && v.skitter > 0);
T('a hurt stalker backs off, and comes again', `
  at(200, 0.01, 150, 0);
  const e = AI.spawn('roach', 200, 0, 230); let hit = -1, d0 = 0, far = 0, again = -1;
  hold(900, 200, 0.01, 150, f => { p.yaw = Math.atan2(e.x - p.x, -(e.z - p.z)) + Math.PI;
    if (hit < 0) { if (hd(e) < 30) { hit = f; d0 = hd(e); dmgEnemy(e, 1); } }
    else if (f < hit + 200) far = Math.max(far, hd(e));
    else if (again < 0 && hd(e) < 12) again = f; });
  return out({ hit, from: F1(d0), far: F1(far), again });`,
  v => v.hit > 0 && v.far > v.from + 30 && v.again > v.hit + 200);
T('roaches stared at in a lit room get out of his sight, behind things, and stay out: no dancing at the edge of it', `
  AI.dark = false; at(200, 0.01, 150, 110);
  const es = []; for (let i = 0; i < 10; i++) { const an = (20 + i * 20) * Math.PI / 180, r = 90 + (i % 3) * 20; es.push(AI.spawn('roach', 200 + Math.sin(an) * r, 0, 150 - Math.cos(an) * r)); }
  const prev = es.map(e => [e.x, e.y, e.z, 0, 0, 0, 0]); let turns = 0, first = 0, later = 0, n = 0, hidden = 0;
  hold(1800, 200, 0.01, 150, f => es.forEach((e, i) => {
    const q = prev[i], dx = e.x - q[0], dy = e.y - q[1], dz = e.z - q[2], s = Math.hypot(dx, dy, dz);
    if (f === 30 && e.ai.seen) first++;
    if (f >= 600) { n++; if (e.ai.seen) later++; else if (e.ai.view) hidden++; }
    if (s < 0.01) return;
    if (q[6] > 0.01 && (dx * q[3] + dy * q[4] + dz * q[5]) / (s * q[6]) < -0.5) turns++;       // (it has turned right round since its last step, however long ago that was)
    prev[i] = [e.x, e.y, e.z, dx, dy, dz, s]; }));
  return out({ seenAtFirst: first, seenLater: F2(later / n), behindThings: F2(hidden / n), turnsASecondEach: F2(turns / 10 / 30) });`,
  v => v.seenAtFirst >= 3 && v.seenLater < 0.3 && v.behindThings > 0.1 && v.turnsASecondEach < 0.4);
T('a widow on the ceiling comes down on the player as he walks under her, and climbs back up', `
  at(150, 0.01, 270, 0);
  const e = AI.spawn('widow', 150, 0, 100), start = [F1(e.y), e.up[1]]; let drop = -1, low = 1e9, bit = -1, back = -1;
  K.w = true;
  for (let f = 0; f < 700; f++) { p.yaw = 0; st(1); chk();
    if (e.thread) { if (drop < 0) drop = f; low = Math.min(low, e.y); if (bit < 0 && touching(e)) bit = f; }
    else if (drop >= 0 && back < 0 && e.up[1] < -0.99 && e.nv) back = f; }
  K.w = false;
  return out({ start, drop, low: F1(low), bit, back, hiss: heard.hiss || 0 });`,
  v => v.start[0] > 230 && v.start[1] < -0.99 && v.drop > 0 && v.low > 8 && v.low < 12 && v.bit > v.drop && v.back > v.bit && v.hiss > 0);
T('a spider climbs the wall by the player, leaps at him and lands on its feet', `
  at(60, 0.01, 150, 90);
  const e = AI.spawn('spider', 160, 0, 230), leaps = []; let up = -1, from = null;
  hold(1800, 60, 0.01, 150, f => {
    if (up < 0 && e.leap > 0 && !e.ground) up = f;
    else if (up >= 0 && e.ground) { leaps.push({ wall: Math.abs(from[0]) < 0.05, y: from[1], frames: f - up, d: F1(hd(e)), onMap: !!e.nv }); up = -1; }
    if (up < 0) from = [e.up[1], F1(e.y)]; });
  return out({ leaps, hiss: heard.hiss || 0 });`,
  v => v.leaps.length >= 2 && v.leaps.some(l => l.wall && l.y > 20) && v.leaps.every(l => l.frames > 15 && l.frames < 70 && l.d < 12 && l.onMap) && v.hiss >= v.leaps.length);
T('a spitter climbs to a perch, winds up and spits from it, then moves on', `
  at(60, 0.01, 150, 90);
  const e = AI.spawn('spitter', 160, 0, 230), from = []; let n = 0, wound = 0, high = 0, aim = 0;
  hold(1800, 60, 0.01, 150, () => {
    if ((heard.spit || 0) > n) { n++; if (aim > 0.9 && spits.length) wound++; if (e.y > 12) high++; if (!from.some(q => Math.hypot(q[0] - e.x, q[1] - e.y, q[2] - e.z) < 20)) from.push([F1(e.x), F1(e.y), F1(e.z)]); }
    aim = e.aim || 0; });
  return out({ spits: n, wound, high, from });`,
  v => v.spits >= 4 && v.wound === v.spits && v.high >= 2 && v.from.length >= 2);
T('a brute charges but cannot follow the player into the mouse hole; an ant can', `
  at(409, 0.01, 125, -90);
  const e = AI.spawn('brute', 330, 0, 125), ant = AI.spawn('ant', 330, 0, 140); let maxX = 0, brute = 0, antBit = -1;
  hold(900, 409, 0.01, 125, f => { maxX = Math.max(maxX, e.x); if (touching(e)) brute++; if (antBit < 0 && touching(ant)) antBit = f; });
  return out({ maxX: F1(maxX), brute, antBit, thump: heard.thump || 0, screech: heard.screech || 0, bigSpotInside: !!Nav.nearest(409, 0, 125, 8, 3) });`,
  v => v.maxX > 380 && v.maxX < 396 && !v.brute && v.antBit > 0 && v.thump > 0 && v.screech > 0 && !v.bigSpotInside);
T('a brute standing against a table leg steps clear of it as it winds up, and does not snap out of it in a frame as it sets off', `
  at(152, 0.01, 227, 0);
  const e = AI.rouse(AI.spawn('brute', 219, 0, 194)), x0 = e.x, z0 = e.z; e.cd = 0; let most = 0, wind = 0, clear = 0, ran = false, q = [e.x, e.y, e.z];
  hold(90, 152, 0.01, 227, () => {
    const s = Math.hypot(e.x - q[0], e.y - q[1], e.z - q[2]); q = [e.x, e.y, e.z];
    if (ran) return; if (e.ai.st === 1) wind++; most = Math.max(most, s); if (e.ai.st === 2) { ran = true; clear = Math.hypot(e.x - x0, e.z - z0); } });
  return out({ wind, ran, stepped: F1(clear), most: F2(most) });`,
  v => v.wind > 30 && v.ran && v.stepped > 5 && v.most < 1);      // (8.6 cm clear of it, 7.4 of them in one frame, before 12-23)
T('a brute driven off in the middle of its wind-up (its brain swapped, as the bug bomb\'s fog does) goes on from where it is, not back where it began', `
  at(152, 0.01, 227, 0);
  const e = AI.rouse(AI.spawn('brute', 219, 0, 194)), own = e.brain; e.cd = 0; let wind = 0, most = 0, q = null;
  BRAINS.driven = (e, dt) => { Nav.goTo(e, 290, 0, 215, 40, dt); };
  for (let i = 0; i < 60 && wind < 12; i++) hold(1, 152, 0.01, 227, () => { if (e.ai.st === 1) wind++; });
  const x0 = e.x, z0 = e.z; e.brain = 'driven'; hold(90, 152, 0.01, 227); const off = Math.hypot(e.x - x0, e.z - z0), was = e.ai.st; e.brain = own; q = [e.x, e.z];
  hold(60, 152, 0.01, 227, () => { most = Math.max(most, Math.hypot(e.x - q[0], e.z - q[1])); q = [e.x, e.z]; });
  return out({ wind, was, off: F1(off), most: F1(most) });`,
  v => v.wind === 12 && v.was === 1 && v.off > 30 && v.most < 4);      // (its run is 1.4 a frame)
// (the one test that loads js/carve.js as well: the hole is that file's work. Where it offers no cut and holeAt, there is nothing to test.)
test('a brute that runs into a soft wall with the player behind it goes through, once its one chance in three comes up', Q, '(() => {' + PRE + `
  if (!Carve.cut || !Carve.holeAt) return out({ skipped: 'js/carve.js offers no cut and holeAt' });
  at(409, 0.01, 125, -90);
  const e = AI.spawn('brute', 330, 0, 125), rnd = Math.random, n0 = Carve.holes.length; let cut = -1, reach = -1;
  Math.random = () => 0.2;
  hold(600, 409, 0.01, 125, f => { if (cut < 0 && Carve.holes.length > n0) cut = f; if (reach < 0 && touching(e)) reach = f; });
  Math.random = rnd;
  return out({ cut, hole: Carve.holes[n0], reach, thump: heard.thump || 0 });` + '})()',
  v => !v.bad && !v.errors.length && (v.skipped || (v.cut > 0 && v.reach > v.cut && v.thump > 0)), { only: 'nav,ai,carve' });
T('a fly dives at the player and a moth flutters in his face', `
  at(200, 0.01, 150, 0);
  const fly = AI.spawn('fly', 320, 40, 215), moth = AI.spawn('moth', 100, 30, 80); let dives = 0, was = false, face = 0, n = 0;
  hold(900, 200, 0.01, 150, f => { const t = touching(fly); if (t && !was) dives++; was = t; if (f >= 300) { n++; if (Math.hypot(moth.x - p.x, moth.y - p.y - EYE, moth.z - p.z) < 35) face++; } });
  return out({ dives, inFace: F2(face / n) });`,
  v => v.dives >= 2 && v.inFace > 0.6);
T('a silverfish does no harm: it darts past and keeps its distance', `
  at(200, 0.01, 150, 0);
  const e = AI.spawn('silverfish', 260, 0, 200); let nearest = 1e9, ran = 0, x = e.x, z = e.z;
  hold(1200, 200, 0.01, 150, () => { nearest = Math.min(nearest, hd(e)); ran += Math.hypot(e.x - x, e.z - z); x = e.x; z = e.z; });
  return out({ nearest: F1(nearest), ran: F1(ran), noTouch: e.noTouch, skitter: heard.skitter || 0 });`,
  v => v.nearest > 25 && v.ran > 150 && v.noTouch === true && v.skitter > 0);
T('the queen walks the floor after the player and lays grubs as she goes, never more than six', `
  at(200, 0.01, 150, 0);
  const e = AI.spawn('queen', 320, 0, 110), d0 = hd(e); let most = 0, floor = true, d1 = 0;
  hold(1500, 200, 0.01, 150, f => { most = Math.max(most, enemies.filter(k => k.type === 'larva').length); if (e.up[1] < 0.99) floor = false; if (f === 299) d1 = hd(e); });
  return out({ from: F1(d0), after5s: F1(d1), grubs: most, floor, squelch: heard.squelch || 0, screech: heard.screech || 0 });`,
  v => v.after5s < v.from - 25 && v.after5s > v.from - 80 && v.grubs >= 2 && v.grubs <= 6 && v.floor && v.squelch > 0);
T('a nest hatches while the player is near (sooner when hurt, never more than its brood) and bursts into grubs when killed', `
  const born = (hp, px, pz, n) => { NOE(); at(px, 0.01, pz, 0); const e = AI.spawn('nest', 260, 0, 150), n0 = enemies.length; e.hp = e.maxhp * hp; let most = 0;
    hold(n, px, 0.01, pz, () => { most = Math.max(most, enemies.length - n0); }); return most; };
  const healthy = born(1, 200, 150, 900), sore = born(0.2, 200, 150, 900), brood = born(0.2, 200, 150, 2400), far = born(1, 520, 230, 900);
  NOE(); at(200, 0.01, 150, 0); const e = AI.spawn('nest', 260, 0, 150); hold(30, 200, 0.01, 150); heard = {};
  dmgEnemy(e, 999); hold(2, 200, 0.01, 150);
  const grubs = enemies.filter(k => k.type === 'larva');
  return out({ healthy, sore, brood, far, noTouch: e.noTouch, gone: !enemies.includes(e), grubs: grubs.length, awake: grubs.every(k => k.ai.awake), round: grubs.every(k => Math.hypot(k.x - 260, k.z - 150) < 20), heard });`,
  v => v.healthy >= 1 && v.sore > v.healthy && v.brood === 4 && v.far === 0 && v.noTouch === true && v.gone && v.grubs >= 3 && v.grubs <= 4 && v.awake && v.round && v.heard.burst === 1 && !v.heard.squelch);

// ---- the world changes, noises, coming out of a surface ----
T('a hole cut through a wall becomes a way: Nav.dist drops and a centipede takes it', `
  const trip = () => { const e = AI.spawn('centipede', 350, 0, 60); let reach = -1, inGap = 0;
    hold(240, 409, 0.01, 80, f => { if (e.x > 400 && e.x < 404 && e.z > 76 && e.z < 84) inGap++; if (reach < 0 && touching(e)) reach = f; }); NOE(); return [reach, inGap]; };
  hold(30, 409, 0.01, 80);            // the player stands inside the wall
  const d0 = Nav.dist(390, 0, 80), before = trip(), wall = solids.find(b => b.x0 === 400 && b.x1 === 404 && b.z0 === 70 && b.z1 === 120);
  removeBox(wall);                    // the wall again, but for an opening 8 wide and 8 high
  for (const q of [[wall.y0, 70, wall.y1, 76], [wall.y0, 84, wall.y1, 120], [8, 76, wall.y1, 84]]) addBox({ x0: 400, y0: q[0], z0: q[1], x1: 404, y1: q[2], z1: q[3], mat: wall.mat, color: wall.color, pat: wall.pat, cut: wall.cut });
  const ms = took(() => fire('world', [400, 0, 76, 404, 8, 84]), 30);
  hold(30, 409, 0.01, 80);
  return out({ d0: F1(d0), d1: F1(Nav.dist(390, 0, 80)), before, after: trip(), ms });`,
  v => v.d0 > 60 && v.d1 < 30 && v.before[0] > 0 && v.before[1] === 0 && v.after[0] > 0 && v.after[0] < v.before[0] && v.after[1] > 0 && v.ms < 100);
T('hearing: a noise draws the bugs near it that have not noticed the player', `
  const a = AI.spawn('roach', 110, 0, 255), b = AI.spawn('ant', 125, 0, 262), off = e => Math.hypot(e.x - 100, e.z - 100);
  hold(60, 520, 0.01, 230); const was = [F1(off(a)), F1(off(b))];
  fire('noise', 100, 5, 100, 0.05); hold(180, 520, 0.01, 230); const faint = [F1(off(a)), F1(off(b))];        // too faint to carry that far
  fire('noise', 100, 5, 100, 0.5); const came = [1e9, 1e9];
  hold(600, 520, 0.01, 230, () => { came[0] = Math.min(came[0], off(a)); came[1] = Math.min(came[1], off(b)); });
  return out({ was, faint, came: came.map(F1), asleep: !a.ai.awake && !b.ai.awake });`,
  v => v.faint[0] > 120 && v.faint[1] > 120 && v.came[0] < 30 && v.came[1] < 30 && v.asleep);
T('AI.emerge: scratching and dust with the bug sunk in its surface and harmless, then it is out and awake', `
  at(200, 0.01, 150, 0);
  const e = AI.emerge('roach', 260, 0, 150), w = AI.emerge('centipede', 0, 60, 150), s = AI.emerge('silverfish', 150, 0, 220), f = AI.emerge('fly', 250, 30, 150), all = [e, w, s, f];
  const first = { y: F1(e.y), wallX: F1(w.x), left: F1(e.emerging), noTouch: all.map(k => k.noTouch) }; let dust = 0;
  hold(45, 200, 0.01, 150, () => { dust = Math.max(dust, parts.length); });
  const during = { y: F1(e.y), noTouch: e.noTouch, scratch: heard.scratch || 0, dust };
  hold(75, 200, 0.01, 150);
  return out({ first, during, after: { y: F1(e.y), wallX: F1(w.x), left: all.map(k => k.emerging), noTouch: all.map(k => k.noTouch), awake: all.every(k => k.ai.awake) } });`,
  v => v.first.y < -3 && v.first.wallX < -2 && v.first.left > 1 && v.first.noTouch.every(k => k) && v.during.y < -3 && v.during.noTouch && v.during.scratch > 0 && v.during.dust > 0
    && v.after.y > 0 && v.after.y < 0.5 && v.after.left.every(k => k === 0) && v.after.noTouch.join() === 'false,false,true,false' && v.after.awake);

// ---- many at once ----
T('the director: 20 stalkers in the dark and the player turning for a minute, never more than two at his feet', `
  at(200, 0.01, 150, 0);
  const es = []; for (let i = 0; i < 20; i++) { const an = i / 20 * 6.283, r = 90 + (i % 4) * 15; es.push(AI.spawn('roach', 200 + Math.cos(an) * r, 0, 150 + Math.sin(an) * r)); }
  const was = es.map(() => false); let most = 0, press = 0, bites = 0;
  hold(3600, 200, 0.01, 150, () => { p.yaw += 0.02; let n = 0;
    es.forEach((e, k) => { if (Math.abs(e.x - p.x) < 9.5 && Math.abs(e.z - p.z) < 9.5 && Math.abs(e.y - p.y) < 8) n++; const t = touching(e); if (t && !was[k]) bites++; was[k] = t; });
    most = Math.max(most, n); press = Math.max(press, AI.pressing); });
  return out({ atHisFeet: most, pressing: press, bites, alive: enemies.length });`,
  v => v.atHisFeet <= 2 && v.pressing === 2 && v.bites >= 8 && v.alive === 20);
T('difficulty: faster on hard and slower on easy, and on hard three may press instead of two', `
  const go = name => { setDifficulty(name); NOE(); at(300, 0.01, 215, 0); const e = AI.spawn('centipede', 480, 0, 230); let reach = -1;
    hold(400, 300, 0.01, 215, f => { if (reach < 0 && touching(e)) reach = f; });
    NOE(); at(200, 0.01, 150, 0); for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; AI.spawn('roach', 200 + Math.cos(an) * 100, 0, 150 + Math.sin(an) * 100); }
    let press = 0; hold(900, 200, 0.01, 150, () => { p.yaw += 0.02; press = Math.max(press, AI.pressing); });
    return [reach, press]; };
  return out({ easy: go('easy'), normal: go('normal'), hard: go('hard') });`,
  v => v.hard[0] > 0 && v.hard[0] < v.normal[0] && v.normal[0] < v.easy[0] && v.easy[1] === 2 && v.normal[1] === 2 && v.hard[1] === 3);
// The time is taken with a clock of whole milliseconds round every call of a brain and of the two files' update hooks:
// right on average over the 200,000 calls of a minute. About 3 ms a frame is the most the bugs should cost in the browser;
// the limit here is wider because the clock also counts whatever else the machine is doing. For the same reason a minute
// that comes out over the limit is played again on a fresh page, up to twice, and the lowest cost counts (`again`): the
// bugs do the same each time, only the clock differs.
const SOAK = `
  const cost = { brains: 0, hooks: 0 }, clock = (f, k) => function () { const t = Date.now(), v = f.apply(this, arguments); cost[k] += Date.now() - t; return v; };
  for (const k in BRAINS) BRAINS[k] = clock(BRAINS[k], 'brains');
  for (let i = 0; i < HOOKS.update.length; i++) HOOKS.update[i] = clock(HOOKS.update[i], 'hooks');
  const mix = { roach: 12, spider: 6, widow: 3, centipede: 4, ant: 12, larva: 6, spitter: 4, brute: 2, fly: 4, moth: 2, silverfish: 3, queen: 1, nest: 1 }; let n = 0;
  for (const k in mix) for (let i = 0; i < mix[k]; i++) { const a = n++ * 2.4, r = 70 + (n * 37 % 120); AI.spawn(k, clamp(200 + Math.cos(a) * r, 20, 380), k === 'fly' || k === 'moth' ? 30 : 0, clamp(150 + Math.sin(a) * r, 20, 280)); }
  const first = enemies.slice(), way = [[300, 215], [120, 230], [80, 80], [300, 60], [370, 150], [200, 150]], prev = new Map(), N = 3600;
  let wi = 0, most = 0, steps = 0, turns = 0, jumps = 0, drops = 0;
  at(200, 0.01, 150);
  for (let f = 0; f < N; f++) {
    const w = way[wi]; if (Math.hypot(w[0] - p.x, w[1] - p.z) < 12) wi = (wi + 1) % way.length;
    K.w = f % 600 < 450;              // (he stands for a few seconds in every ten)
    p.yaw = Math.atan2(w[0] - p.x, -(w[1] - p.z)); st(1); chk(); most = Math.max(most, enemies.length);
    for (const e of enemies) {        // a step straight back the way it came counts as a turn; more than 6 cm in a frame on foot as a jump
      const q = prev.get(e), dx = q ? e.x - q[0] : 0, dy = q ? e.y - q[1] : 0, dz = q ? e.z - q[2] : 0, s = Math.hypot(dx, dy, dz);
      if (q && s > 0.01 && q[6] > 0.01) { steps++; if ((dx * q[3] + dy * q[4] + dz * q[5]) / (s * q[6]) < -0.5) turns++; }
      if (q && s > 6 && !e.ai.air && !e.thread && !(e.emerging > 0)) jumps++;
      if (e.thread && !(q && q[7])) drops++;
      prev.set(e, [e.x, e.y, e.z, dx, dy, dz, s, !!e.thread]);
    }
  }
  K.w = false;
  return out({ bugs: first.length, gone: first.filter(e => e.dead || !enemies.includes(e)).length, most, awake: enemies.filter(e => e.ai.awake).length, widowDrops: drops,
    turns: F2(turns / steps * 100) + '%', jumps, msPerFrame: { brains: F2(cost.brains / N), hooks: F2(cost.hooks / N) }, MB: F1(Nav.bytes() / 1e6) });`;
T('soak: 60 mixed bugs for a minute with the player walking about; none lost or stuck, no twitching, and what a frame costs', SOAK, v => {
  let ms = v.msPerFrame.brains + v.msPerFrame.hooks;
  for (let i = 0; i < 2 && ms >= 5; i++) { const m = boot(Q).run(wrap(SOAK)).msPerFrame; v.again = ms = Math.min(ms, +(m.brains + m.hooks).toFixed(2)); }
  return v.bugs === 60 && !v.gone && v.most <= 72 && v.awake > 40 && parseFloat(v.turns) < 1 && !v.jumps && ms < 5;
});

done();
