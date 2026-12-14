// Tests for the traps and the live wires (js/traps.js, levels/house-wiring.js): glue boards laid with T catch crawlers and kill
// them slowly, the big ones tear free, fresh boards draw small crawlers; the zapper draws flyers in and kills them; the frayed
// wires spark, killing small bugs and hurting the player; a cable cut by the cutter sparks at its ends; the Hunt lays packs.
// Run:  node tools/test-traps.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,ammo,carve,traps';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&god', HURT = '?mode=hunt&noe';

const PRE = `
var put = (x, y, z, yaw, pitch) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.cling = null; p.hook = null; p.yaw = (yaw || 0) * Math.PI / 180; p.pitch = (pitch || 0) * Math.PI / 180; st(3); };
var lay = () => { J.trap = true; st(1); return Traps.boards[Traps.boards.length - 1]; };
var still = (type, x, y, z) => spawn(type, x, y, z, { brain: 'pose' });
var secs = s => st(Math.round(s * 60));
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('T lays a glue board on the floor in front of the player, one of the two he starts with; none left, or no floor, and nothing is laid', HUNT, run(`
  put(500, 0, 260, -90); const start = p.glue, b = lay(), one = { n: Traps.boards.length, x: Math.round(b.x), y: b.y, z: Math.round(b.z), left: p.glue };
  put(470, 0, 260, -90); lay(); const none = { n: Traps.boards.length, left: p.glue }; lay(); const after = Traps.boards.length;
  p.glue = 1; put(5, 0, 260, -90); lay(); const wall = { n: Traps.boards.length, left: p.glue };
  return { start, one, none, after, wall, err: ERRORS };`),
  v => clean(v) && v.start === 2 && v.one.n === 1 && v.one.x === 486 && v.one.y === 0 && v.one.z === 260 && v.one.left === 1 && v.none.n === 2 && v.none.left === 0 && v.after === 2
    && v.wall.n === 2 && v.wall.left === 1);

test('a roach on a board is stuck fast, struggles and dies; a brute tears free and the board does not take it again; a fly is not caught', HUNT, run(`
  put(500, 0, 260, -90); const b = lay();
  const r = still('roach', b.x - 3, 0, b.z); secs(0.2); const caught = r.brain === 'glued' && r.glued === b; r.x += 20; secs(1); const held = Math.hypot(r.x - (b.x - 3), r.z - b.z) < 0.01;
  const hp = r.hp; secs(5); const weaker = r.hp < hp && !r.dead; secs(10); const dead = r.dead;
  const br = still('brute', b.x + 3, 0, b.z); secs(0.2); const bc = br.brain === 'glued'; secs(5); const free = br.brain === 'pose' && !br.dead && !br.glued; secs(1); const again = br.brain === 'glued';
  const f = still('fly', b.x, 0.5, b.z); secs(1);
  return { caught, held, weaker, dead, bc, free, again, fly: f.brain, err: ERRORS };`),
  v => clean(v) && v.caught && v.held && v.weaker && v.dead && v.bc && v.free && !v.again && v.fly === 'pose');

test('a board holds three, then it is spent and catches no more', HUNT, run(`
  put(500, 0, 260, -90); const b = lay(); const bugs = [-6, -2, 2, 6].map(dz => still('ant', b.x, 0, b.z + dz)); secs(0.3);
  return { held: bugs.map(e => e.glued === b ? 1 : 0).join(''), spent: b.spent, err: ERRORS };`),
  v => clean(v) && v.held === '1110' && v.spent);

test('a fresh board draws a small crawler on its floor that can see it; one behind something, or a spider, stays where it is', HUNT, run(`
  put(500, 0, 260, -90); const b = lay();
  const ant = still('ant', b.x - 40, 0, b.z), sp = still('spider', b.x + 30, 0, b.z + 5), up = still('ant', b.x, 30, b.z);
  secs(4);
  return { ant: ant.glued === b, spider: sp.brain, up: up.brain, err: ERRORS };`),
  v => clean(v) && v.ant && v.spider === 'pose' && v.up === 'pose');

test('the zapper draws a fly that can see it, which flies in and dies in a crackle; one that cannot see it is left alone', HUNT, run(`
  const z = L.zappers[0], heard = [], at = Snd.at; Snd.at = (n, x, y, z) => { heard.push(n); return at(n, x, y, z); };
  put(900, 0, 520, 0); const f = still('fly', z.x - 120, z.y - 10, z.z + 30), g = still('fly', 880, 120, 280);      // the second is in the hall, behind the wall
  secs(1); const lured = f.brain === 'lured', other = g.brain; secs(9); Snd.at = at;
  return { lured, dead: f.dead, other, still: !g.dead, zap: heard.includes('zap'), err: ERRORS };`),
  v => clean(v) && v.lured && v.dead && v.other === 'pose' && v.still && v.zap);

test('two of the frayed wires at the three open outlets spark, a new pair each game: a roach at one dies; a spark at the player costs him a heart', HURT, run(`
  const w = L.wires, n = Traps.sparks.length, s = Traps.sparks[0], noises = []; on('noise', (x, y, z, l) => noises.push(l));
  const r = still('roach', s.x, s.y - 2.5, s.z - 1); s.t = 0.1; secs(0.5); const dead = r.dead;
  put(500, 0, 260, 0); p.inv = 0; const hp = p.hp; Traps.sparks.push({ x: p.x + 2, y: p.y + 3, z: p.z, t: 0.05 }); secs(0.3);
  return { wires: w.length, n, dead, lost: hp - p.hp, noise: noises.length > 0, err: ERRORS };`),
  v => clean(v) && v.wires === 3 && v.n === 2 && v.dead && v.lost >= 1 && v.noise);

test('the cutter through a cable in a wall leaves its two cut ends sparking', HUNT, run(`
  const c = L.cables[0], x = (c.x0 + c.x1) / 2, z = (c.z0 + c.z1) / 2, n = Traps.sparks.length;
  const h = Carve.holeAt(x, 100, 227, 2, 1, 8, 9, 14), cut = h ? Carve.cut(h, { quiet: true }) : 0; secs(0.1);
  const add = Traps.sparks.slice(n).map(s => [Math.round(s.x), Math.round(s.y), Math.round(s.z)].join());
  return { h, cut, add, err: ERRORS };`),
  v => clean(v) && v.cut >= 2 && v.add.length === 2 && v.add.every(s => s.startsWith('610,') && s.endsWith(',220')) && +v.add[0].split(',')[1] < 100 && +v.add[1].split(',')[1] > 100);

test('the Hunt lays packs of glue boards about the house; one taken gives two more', HUNT, run(`
  const packs = pickups.filter(k => k.kind === 'glue'), k = packs[0], had = p.glue; put(k.x, k.y - 3, k.z); secs(0.2);
  return { n: packs.length, taken: k.taken, got: p.glue - had, err: ERRORS };`),
  v => clean(v) && v.n >= 3 && v.taken && v.got === 2);

test('in the Campaign there are no traps: T does nothing', '?mode=campaign&noe&god', run(`
  J.trap = true; st(2); return { boards: Traps.boards.length, glue: p.glue || 0, sparks: Traps.sparks.length, err: ERRORS };`),
  v => clean(v) && v.boards === 0 && v.glue === 0 && v.sparks === 0);

done();
