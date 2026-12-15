// Tests for slopes (a box with planes, js/core.js): standing and walking on them, rays and points, the bugs' map over them,
// the house's sloped roof and the two leaning boards, and their baked light.
// Run:  node tools/test-slopes.js
'use strict';
const { test, done } = require('./harness');
const H = '?mode=hunt&noe&all';

// ---- on a ramp put down in the kitchen: 20 high over 40 along x ----
const RAMP = `const rb = addBox({ x0: 320, y0: 0, z0: 200, x1: 360, y1: 20, z1: 230, mat: 'W', color: [0.5, 0.4, 0.3], pat: 2, planes: [slopePlane(0, 320, 0, 360, 20, true)] }); R.rebuildWorld();`;
test('a ramp: rays meet its slope, points under it are solid and over it not, and a ray along the floor meets it where it rises',
  '?mode=campaign&at=300,0,215', `${RAMP} const d = raycast(340, 50, 215, 0, -1, 0, 100), s = raycast(300, 5, 215, 1, 0, 0, 100);
  ({ down: d.t, n: d.n.map(v => +v.toFixed(3)), ax: d.ax, under: !!pointSolid(340, 9.9, 215), over: !!pointSolid(340, 10.1, 215), side: s.t, top: topAt(rb, 340, 215) })`,
  v => Math.abs(v.down - 40) < 1e-6 && v.ax === 1 && v.n[1] > 0.89 && v.n[0] < -0.44 && v.under && !v.over && Math.abs(v.side - 30) < 1e-6 && Math.abs(v.top - 10) < 1e-9);
test('a ramp: walked up it the feet stay on it the whole way; walked back down, never off it',
  '?mode=campaign&at=300,0,215', `NOE(); ${RAMP} deg(90); K.w = true; let air = 0, off = 0;
  for (let i = 0; i < 62; i++) { st(1); if (!p.onGround) air++; if (p.x > 322 && p.x < 358 && Math.abs(p.y - Math.min(20, topAt(rb, p.x + p.r, p.z))) > 0.3) off++; }
  const up = pos(); K.w = false; st(10); deg(-90); K.w = true;
  for (let i = 0; i < 60; i++) { st(1); if (!p.onGround) air++; if (p.x > 322 && p.x < 358 && Math.abs(p.y - Math.min(20, topAt(rb, p.x + p.r, p.z))) > 0.3) off++; }
  K.w = false; ({ up, down: pos(), air, off })`,
  v => v.up.y >= 17 && v.down.y === 0 && v.air <= 3 && v.off <= 2);

// ---- the house's leaning boards ----
const walk = (yaw, n, until) => `NOE(); p.yaw = ${yaw}; K.w = true; let top = null; for (let i = 0; i < ${n} && !top; i++) { st(1); if (${until}) top = pos(); } K.w = false; top`;
test('workshop: up the plank leaning on the repair bench onto its top', H + '&at=599,0,450', walk('Math.PI', 300, 'p.onGround && p.y >= 75.9 && p.z > 572'), v => !!v && !v.cl);       // (the bench top starts at z 572)
test('living room: up the yardstick leaning on the coffee table onto its top', H + '&at=195,0,467.75', walk('Math.PI / 2', 300, 'p.onGround && p.y >= 41.9 && p.x > 290'), v => !!v);

// ---- the roof ----
test('the roof: from the attic deck a ray up meets its underside on the slope, both sides of the ridge; the hidden room\'s walls go right up to it',
  H + '&at=480,254,300', `const u = [100, 250, 400, 560].map(z => { const h = raycast(400, 260, z, 0, 1, 0, 200); return h && +(260 + h.t - L.roofUnder(z)).toFixed(4); });
  const walls = [[-5, 247], [60, 377], [121, 260], [121, 320], [121, 360]].map(([x, z]) => !!pointSolid(x, L.roofUnder(z) - 0.3, z));
  ({ u, walls, strips: L.boxes.filter(b => b.color === L.C.roof && b.planes).length })`,
  v => v.u.every(d => d === 0) && v.walls.every(Boolean) && v.strips === 18);
test('the roof: walked towards the eaves and up the wall there with grab held, the player stops where it gets too low, under the slope',
  H + '&at=480,254,120', 'K.grab = true; ' + walk('0', 300, 'false') + '; K.grab = false' + `; ({ z: p.z, head: p.y + p.h, under: L.roofUnder(p.z - p.r) })`, v => v.head <= v.under + 0.01 && v.under - v.head < 3);

// ---- the bugs' map ----
test('the bugs\' map: a spot to stand on halfway up the plank and on the roof\'s underside, each facing off its slope',
  H + '&at=650,0,500', `const pl = Nav.nearest(599, 40, 517, 8, 1), ro = Nav.nearest(480, 300, 100, 10, 1);
  const n1 = [0, 0.823, -0.568], n2 = [0, -0.951, 0.309], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  ({ plank: pl && [+pl.y.toFixed(1), +dot(pl.up, n1).toFixed(2)], roof: ro && [+ro.y.toFixed(1), +dot(ro.up, n2).toFixed(2)] })`,
  v => v.plank && v.plank[1] > 0.5 && Math.abs(v.plank[0] - 38) < 4 && v.roof && v.roof[1] > 0.3 && Math.abs(v.roof[0] - 304.4) < 4);

test('the bugs\' map: under the yardstick there is no wall, only the stick itself (a small bug walks under it)',
  H + '&at=650,0,500', `const s = Nav.nearest(230, 0, 467.75, 3, 1), over = Nav.nearest(230, 18, 467.75, 4, 1);
  ({ floor: s && [+s.y.toFixed(1), s.up[1]], over: over && +over.y.toFixed(1) })`,
  v => v.floor && v.floor[0] < 1 && v.floor[1] > 0.9);
test('the cutter: a hole in the hidden room\'s sloped wall leaves pieces that keep its slope',
  H + '&at=132,254,320', `const w = L.boxes.find(b => b.planes && b.x0 === 120 && b.z0 === 308), n0 = L.boxes.length;
  Carve.cut([119, 340, 312, 123, 350, 318], { force: true, quiet: true });
  const ps = L.boxes.filter(b => b.src === w);
  ({ pieces: ps.length, all: ps.every(b => b.planes === w.planes), poke: ps.some(b => pointSolid(121, b.y1 - 0.2, b.z0 + 0.1) === b && b.y1 > L.roofUnder(b.z0) + 0.5) })`,
  v => v.pieces > 0 && v.all && !v.poke);

// ---- light ----
test('light: the house\'s lightmap was baked with these slopes, and the plank and the roof take light from their own charts',
  H + '&at=650,0,500', `const n = L.boxes.reduce((k, b) => k + (b.planes ? b.planes.length : 0), 0);
  ({ planes: (LIGHTMAPS.house || {}).planes, n, plok: typeof PLOK !== 'undefined' && PLOK })`,
  v => v.planes === v.n && v.plok === true);
done();
