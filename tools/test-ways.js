// Tests for the bots' map (js/ways.js, levels/den-ways.js made by tools/make-waypoints.js): enough nodes and in the room, one at
// every find place on foot and the start, every node reachable from every other, and every link and a long route driven with the
// player's own movement (Ways.drive into updPlayer) getting where it says.
// Run:  node tools/test-ways.js
'use strict';
const { test, done } = require('./harness');
const DEN = '?mode=campaign&level=den&noe&god';
const clean = v => v.err && !v.err.length;

// helpers that run inside the page: put him on a spot, and drive him along links with Ways.drive
const PRE = `
var DT = 1 / 60, KEYS = ['w', 'a', 's', 'd', 'jump', 'grab', 'run', 'creep'];
var clear = () => { for (const k of KEYS) K[k] = false; for (const k in J) J[k] = false; };
var put = s => { p.x = s[0]; p.y = s[1]; p.z = s[2]; p.vx = p.vy = p.vz = 0; p.mvx = p.mvz = 0; p.onGround = true; p.cling = null; p.clingCd = 0; p.coyote = 0.1; p.jbuf = 0;
  p.mantle = 0; p.leap = false; p.launchT = 0; p.run = false; p.stam = 1; p.winded = 0; p.hp = p.maxhp = 99; p.inv = 9; p.creep = false; p.h = 6; EYE = 5.2;
  clear(); for (let f = 0; f < 20; f++) updPlayer(DT); };
var drive = li => {
  const go = Ways.go(li);
  for (let f = 0; f < 60 * 30 && !go.done && !go.fail; f++) {
    const q = Ways.drive(go, p); p.yaw = q.yaw;
    K.w = q.w; K.a = q.a; K.d = q.d; K.run = q.run; K.grab = q.grab; K.jump = q.jump; J.jump = !!q.tap.jump; J.creep = !!q.tap.creep; J.grab = !!q.tap.grab;
    updPlayer(DT); for (const j in J) J[j] = false; if (p.hp < 50) p.hp = 99;
  }
  clear(); return go;
};
var setup = () => { enemies.length = 0; pickups.length = 0; p.jet = false; p.grapple = false; p.gloves = true; p.hook = null; };
var dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
`;
const page = body => PRE + '(() => {' + body + '})()';

test('the den has its map: 60 to 120 nodes, all in the room or its walls, each with a way out', DEN, page(`
  const N = Ways.nodes, out = Ways.out.map(o => o.length);
  return { on: Ways.on, n: N.length, links: Ways.links.length, inRoom: N.every(v => v[0] > -15 && v[0] < 435 && v[2] > -15 && v[2] < 475 && v[1] >= 0 && v[1] < 250),
    lonely: out.filter(o => !o).length, err: ERRORS };`),
  v => clean(v) && v.on && v.n >= 60 && v.n <= 120 && v.inRoom && v.lonely === 0);

// (two hearts are out of reach on foot, stuck-check finds no way up: on the PC tower under the desk, and on the closet's top
// shelf. The player gets them with the jetpack or the hook; the bots, which have neither, do without.)
const AIR = ['232,51,30', '400,208,435'];
test('a node at the start, at every find place on foot and at every heart a body can walk to (within 15 cm)', DEN, page(`
  const far = q => Math.min(...Ways.nodes.map(v => dist(v, q)));
  const places = [[L.spawn.x, L.spawn.y, L.spawn.z]].concat(L.finds.filter(f => f.foot).map(f => [f.x, f.y, f.z]), L.pickups.map(k => [k.x, k.y, k.z]));
  const out = places.filter(q => far(q) > 15).map(q => q.map(Math.round).join(','));
  return { out, n: places.length, err: ERRORS };`),
  v => clean(v) && v.n >= 14 && v.out.join(' ') === AIR.join(' '));

test('every node has a route to every other', DEN, page(`
  const N = Ways.nodes.length; let none = 0, longest = 0;
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (a !== b) { const r = Ways.route(a, b); if (!r) none++; else longest = Math.max(longest, r.length); }
  return { none, longest, err: ERRORS };`),
  v => clean(v) && v.none === 0 && v.longest < 40);

test('every link, driven with his own movement from its node, gets to its other node', DEN, page(`
  setup(); const bad = [], kinds = {};
  Ways.links.forEach((k, i) => { put(Ways.nodes[k[0]]); const go = drive(i); kinds[Ways.KINDS[k[2]]] = (kinds[Ways.KINDS[k[2]]] || 0) + 1;
    if (!go.done) bad.push([i, Ways.KINDS[k[2]], go.fail, Ways.nodes[k[0]].map(Math.round).join(','), Ways.nodes[k[1]].map(Math.round).join(',')]); });
  return { n: Ways.links.length, bad, kinds, err: ERRORS };`),
  v => clean(v) && v.n > 100 && v.bad.length === 0 && v.kinds.walk > 50 && (v.kinds.jump || 0) + (v.kinds.climb || 0) > 3);

test('a long route across the den (from the start to the farthest node), driven link after link, gets there', DEN, page(`
  setup(); const a = Ways.near(L.spawn.x, L.spawn.y, L.spawn.z);
  let b = 0; Ways.nodes.forEach((v, i) => { if (dist(v, Ways.nodes[a]) > dist(Ways.nodes[b], Ways.nodes[a])) b = i; });
  const r = Ways.route(a, b); put(Ways.nodes[a]); let ok = 0;
  for (const li of r) { if (drive(li).done) ok++; else break; }
  return { steps: r.length, ok, at: dist([p.x, p.y, p.z], Ways.nodes[b]), up: Ways.nodes[b][1], err: ERRORS };`),
  v => clean(v) && v.steps >= 5 && v.ok === v.steps && v.at < 4);

test('30 routes between random nodes, each driven link after link from where the last one left him: nearly every one gets there', DEN, page(`
  setup(); const N = Ways.nodes.length, rows = []; let links = 0, bad = 0;
  for (let t = 0; t < 30; t++) {
    const a = Math.floor(Math.random() * N); let b = Math.floor(Math.random() * N); if (b === a) b = (a + 1) % N;
    const r = Ways.route(a, b); put(Ways.nodes[a]); let ok = true;
    for (const li of r) { links++; const go = drive(li); if (!go.done) { ok = false; bad++; rows.push(Ways.KINDS[Ways.links[li][2]] + ' ' + li + ': ' + go.fail); break; } }
    if (ok && dist([p.x, p.y, p.z], Ways.nodes[b]) > 4) { ok = false; rows.push('off at the end'); }
  }
  return { links, bad, rows, err: ERRORS };`),
  v => clean(v) && v.links > 100 && v.bad <= 1);

test('no map, no harm: the bungalow has no ways and a route there is null', '?mode=hunt&noe&god', `({ on: Ways.on, r: Ways.route(0, 1), near: Ways.near(0, 0, 0), err: ERRORS })`,
  v => clean(v) && !v.on && v.r === null && v.near === -1);

done();
