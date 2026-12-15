// Tests for the world's chunks (js/render.js: chunkFor, makeChunk, placeChunk, layoutWorld, rebuildWorld, worldRuns; core.js's
// boxChanged): the chunks together draw the very triangles the whole world built in one go does, in every level; after cuts and a
// mover's move, re-making only the chunks that changed gives what re-making all of them gives; a small cut re-makes few chunks.
// Nothing is really drawn under the harness: the triangles are read from world.a, the copy of the vertex buffer, over the runs a frame
// would draw (worldRuns) with every chunk in view.
// Run:  node tools/test-chunks.js
'use strict';
process.env.TBH_ONLY = 'house,carve,secrets';
const { test, done } = require('./harness');

const PRE = `
// the triangles drawn of each texture with every chunk in view: { pat: sorted list of their numbers } (a triangle of zeros draws nothing)
var drawn = () => {
  for (const c of chunks.values()) c.vis = true;
  const ru = worldRuns([]), a = world.a, per = {};
  for (let i = 0; i < ru.length; i += 3) {
    const l = per[ru[i]] || (per[ru[i]] = []);
    for (let v = ru[i + 1]; v < ru[i + 1] + ru[i + 2]; v += 3) { const t = a.subarray(v * STRIDE, (v + 3) * STRIDE); if (t.some(x => x !== 0)) l.push(Array.from(t).join()); }
  }
  for (const k in per) per[k].sort();
  return per;
};
// the same from one chunk that holds every box: the whole world built in one go, as it was before there were chunks
var whole = () => {
  const t = makeChunk({ boxes: new Set(L.boxes), bb: [0, 0, 0, 0, 0, 0] }), per = {};
  for (const [pat, q] of t.parts) { const l = per[pat] = []; for (let v = q.from; v < q.from + q.n; v += 3) l.push(Array.from(t.a.subarray(v * STRIDE, (v + 3) * STRIDE)).join()); l.sort(); }
  return per;
};
// true, or what differs
var same = (A, B) => {
  const ka = Object.keys(A).filter(k => A[k].length).sort(), kb = Object.keys(B).filter(k => B[k].length).sort();
  if (ka.join() !== kb.join()) return 'textures ' + ka + ' / ' + kb;
  for (const k of ka) {
    if (A[k].length !== B[k].length) return 'texture ' + k + ': ' + A[k].length + ' / ' + B[k].length + ' triangles';
    for (let i = 0; i < A[k].length; i++) if (A[k][i] !== B[k][i]) return 'texture ' + k + ': triangle ' + i + ' differs';
  }
  return true;
};
var tris = P => Object.values(P).reduce((n, l) => n + l.length, 0);
// every box in L.boxes is in the chunk of its centre, and nothing else is in a chunk
var filed = () => { let n = 0; for (const c of chunks.values()) n += c.boxes.size; return n === L.boxes.length && L.boxes.every(b => b.chunk === chunkFor(b) && b.chunk.boxes.has(b)); };
// a hole 8 across round the middle of a box
var hole = b => { const x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2, z = (b.z0 + b.z1) / 2; return [x - 4, y - 4, z - 4, x + 4, y + 4, z + 4]; };
var big = () => L.boxes.filter(b => b.cut > 0 && b.x1 - b.x0 >= 40 && b.y1 - b.y0 >= 40 && b.z1 - b.z0 >= 3);
// incremental, then everything again: both against the world built in one go
var check = () => { const inc = drawn(), one = whole(); R.rebuildWorld(true); const all = drawn(); return { inc: same(inc, one), all: same(all, inc), filed: filed(), tris: tris(inc) }; };
var put = (x, y, z, yaw, pitch) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.yaw = yaw * Math.PI / 180; p.pitch = pitch * Math.PI / 180; st(3); };
`;
const run = body => PRE + '(() => {' + body + '})()';

for (const [name, q] of [['kitchen', '?mode=campaign&level=kitchen&play&noe'], ['garage', '?mode=campaign&level=garage&play&noe'], ['bungalow', '?mode=hunt&level=house&play&noe'], ['farmhouse', '?mode=hunt&level=farmhouse&play&noe']]) {
  test(`${name}: the chunks together draw the same triangles as the world built in one go, each box in the chunk of its centre, and with every chunk in view one draw call a texture, as before (chunks, triangles, textures, draw calls)`, q, run(`
    const d = drawn(), runs = worldRuns([]).length / 3;
    return { chunks: [...chunks.values()].filter(c => c.boxes.size).length, same: same(d, whole()), filed: filed(), tris: tris(d), pats: world.pats.length, runs, err: ERRORS.length };`),
    v => v.same === true && v.filed && v.tris > 3000 && v.runs === v.pats && v.chunks >= (name === 'kitchen' ? 6 : 15) && v.err === 0);
}

test('bungalow: a small cut re-makes only the chunks of the boxes it changed, and they draw what re-making the whole world draws (chunks made by each of three cuts, of how many)', '?mode=hunt&level=house&play&noe', run(`
  const out = [];
  for (const b of big().slice(0, 3)) { world.stat.made = 0; const n = Carve.cut(hole(b), { force: true, quiet: true }); out.push({ n, made: world.stat.made, full: world.stat.full, ...check() }); }
  return { cuts: out.map(o => o.n + ':' + o.made).join(' '), of: [...chunks.values()].filter(c => c.boxes.size).length, full: out.some(o => o.full), ok: out.every(o => o.inc === true && o.all === true && o.filed) || out, err: ERRORS.length };`),
  v => v.ok === true && !v.full && v.cuts.split(' ').every(s => +s.split(':')[0] >= 1 && +s.split(':')[1] >= 1 && +s.split(':')[1] <= 4) && v.of > 40 && v.err === 0);

test('bungalow: the bookcase rolls out (out of the world while it moves, then back where it stops): its chunk alone is made again each time, and the world draws as made afresh', '?mode=hunt&level=house&play&noe&god', run(`
  const m = L.movers.find(m => m.name === 'the bookcase'), boxes = m.parts.flatMap(q => q.boxes), was = new Set(boxes.map(b => b.chunk));
  world.stat.made = 0; put(364, 0, 344, 0, 10); J.use = true; st(1); const out = world.stat.made, gone = boxes.every(b => !b.chunk), mid = check();
  world.stat.made = 0; st(80); const back = world.stat.made, now = new Set(boxes.map(b => b.chunk));
  return { state: Secrets.mover('the bookcase').state, chunks: was.size + '/' + now.size, out, back, gone, mid: mid.inc === true && mid.all === true, end: check(), err: ERRORS.length };`),
  v => v.state === 2 && v.gone && v.out >= 1 && v.out <= 2 && v.back >= 1 && v.back <= 2 && v.mid && v.end.inc === true && v.end.all === true && v.end.filed && v.err === 0);

test('bungalow: cuts all over the walls and floors fill the room the slots have and the free room at the end, and the buffer is laid out afresh; it still draws the world as made afresh, and again once the cuts are put back (cuts, slots moved, layouts, boxes)', '?mode=hunt&level=house&play&noe', run(`
  const lay = world.stat.layouts, moved0 = world.stat.moved, list = L.boxes.filter(b => b.cut > 0 && [b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0].filter(d => d >= 30).length >= 2);
  let n = 0, i = 0;
  for (; i < 400 && world.stat.layouts === lay; i++) {
    const b = list[(i * 13) % list.length], f = 0.1 + (i * 0.37) % 0.8, at = (lo, hi) => hi - lo >= 30 ? lo + (hi - lo) * f : (lo + hi) / 2;
    const x = at(b.x0, b.x1), y = at(b.y0, b.y1), z = at(b.z0, b.z1);
    n += Carve.cut([x - 4, y - 4, z - 4, x + 4, y + 4, z + 4], { force: true, quiet: true }) ? 1 : 0;
  }
  const moved = world.stat.moved - moved0, layouts = world.stat.layouts - lay, after = check(), boxes = L.boxes.length;
  Carve.restore();
  return { cuts: n + '/' + i, moved, layouts, boxes: boxes + '>' + L.boxes.length, after, restored: check(), err: ERRORS.length };`),
  v => +v.cuts.split('/')[0] >= 20 && v.moved > 10 && v.layouts === 1 && v.after.inc === true && v.after.all === true && v.restored.inc === true && v.restored.all === true && v.restored.filed && v.err === 0);

test('boxes added and taken out by hand (as some tests do): only their chunks are made again; rebuildWorld() with nothing noted makes them all', '?mode=campaign&level=kitchen&play&noe', run(`
  const b = { x0: 100, y0: 0, z0: 100, x1: 110, y1: 10, z1: 110, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }, b2 = { ...b, x0: 300, x1: 310 };
  world.stat.made = 0; addBox(b); addBox(b2); removeBox(b2); R.rebuildWorld(); const one = world.stat.made, inc = check();
  world.stat.made = 0; R.rebuildWorld(); const all = world.stat.made;
  removeBox(b); R.rebuildWorld(); const gone = check();
  return { one, all, of: chunks.size, inc: inc.inc === true && inc.all === true, gone: gone.inc === true && gone.filed && !b.chunk, err: ERRORS.length };`),
  v => v.one === 1 && v.all === v.of && v.inc && v.gone && v.err === 0);

// ---- culling: a chunk wholly out of view is not drawn ----
// A camera pose is drawn (into the stand-in), then every chunk left out is checked against the view worked out a second way, from
// R.cam (the eye, its three directions, the view's half widths; near 0.25, far 1600): none of its box's corners, nor any point of a
// 6 x 6 x 6 grid through it, may be in view.
const CULL = `
var inView = (x, y, z) => { const c = R.cam, dx = x - c.E[0], dy = y - c.E[1], dz = z - c.E[2], f = dx * c.F[0] + dy * c.F[1] + dz * c.F[2];
  return f >= 0.25 && f <= 1600 && Math.abs(dx * c.R[0] + dy * c.R[1] + dz * c.R[2]) <= f * c.tanX && Math.abs(dx * c.U[0] + dy * c.U[1] + dz * c.U[2]) <= f * c.tanY; };
var pose = (x, y, z, yaw, pitch) => {
  p.x = x; p.y = y; p.z = z; p.yaw = yaw * Math.PI / 180; p.pitch = pitch * Math.PI / 180; draw();
  const all = [...chunks.values()].filter(c => c.boxes.size), shown = all.filter(c => c.vis);
  let wrong = 0;
  for (const c of all) if (!c.vis) {
    const b = c.bb; let seen = false;
    for (let i = 0; i <= 5 && !seen; i++) for (let j = 0; j <= 5 && !seen; j++) for (let k = 0; k <= 5 && !seen; k++) seen = inView(b[0] + (b[3] - b[0]) * i / 5, b[1] + (b[4] - b[1]) * j / 5, b[2] + (b[5] - b[2]) * k / 5);
    if (seen) wrong++;
  }
  const look = lookDir(), hit = raycast(R.cam.E[0], R.cam.E[1], R.cam.E[2], look[0], look[1], look[2], 2000);
  return { shown: shown.length, of: all.length, wrong, runs: worldRuns([]).length / 3, wall: hit ? +hit.t.toFixed(1) : null };
};
`;
test('bungalow: the chunks wholly out of view are not drawn, and none of them could be seen; facing an outer wall from close up, most are left out (chunks drawn of how many and draw calls: at the spawn, facing the west wall, looking down at the living room floor, up the attic, in the crawl space)', '?mode=hunt&level=house&play&noe', PRE + CULL + `(() => {
  const s = L.spawn, out = {
    spawn: pose(s.x, s.y, s.z, s.yaw * 180 / Math.PI, 0), wall: pose(4, 0, 450, -90, 0), floor: pose(300, 0, 300, 30, -80),
    attic: pose(500, 290, 330, 90, 10), crawl: pose(500, -38, 300, 180, 0) };
  return { ...Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.shown + '/' + v.of + ' ' + v.runs + (k === 'wall' ? ' at ' + v.wall : '')])), wrong: Object.values(out).reduce((n, v) => n + v.wrong, 0), out, err: ERRORS.length };
})()`, v => v.wrong === 0 && v.out.wall.wall > 0 && v.out.wall.wall < 10 && v.out.wall.shown < v.out.wall.of / 3 && v.out.spawn.shown < v.out.spawn.of && v.out.floor.shown < v.out.floor.of / 2 && v.err === 0 && (delete v.out, true));

done();
