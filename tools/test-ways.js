// Tests for the bots' maps (js/ways.js, levels/<arena>-ways.js made by tools/make-waypoints.js), for each Deathmatch arena: enough nodes and in the room, one at
// every find place on foot and the start, every node reachable from every other, and every link and a long route driven with the
// player's own movement (Ways.drive into updPlayer) getting where it says.
// Run:  node tools/test-ways.js [arena]
'use strict';
const { test, done } = require('./harness');

// Each arena: how many nodes its map should have, the box they sit in (x, y, z: the room and its walls), and the places a body
// can't walk to (stuck-check finds no way up), which the player reaches with the jetpack or the hook and the bots do without.
const ARENAS = {
  // the den's two: the heart on the PC tower under the desk, and the one on the closet's top shelf
  den: { n: [60, 120], box: [[-15, 435], [0, 250], [-15, 475]], air: ['232,51,30', '400,208,435'] },
  workshop: { n: [150, 300], box: [[-15, 700], [0, 300], [-15, 670]], air: [] },
  // the Kingdom's map goes under its floor and down the pit too; off it: three hearts up high with no way up on foot, and the find
  // place in the hoodie heap's hollow, whose way back the map could not drive (js/deathmatch.js deals nothing there)
  kingdom: { n: [150, 300], box: [[-120, 520], [-210, 320], [-20, 500]], air: ['86,8,420', '192,51,46', '370,79,385', '200,239,260'] },
  // the kitchen's one: the heart on the glass cabinet's top (the hook or the jetpack, as in the Campaign; the bots do without it)
  kitchen: { n: [80, 160], box: [[-5, 560], [0, 240], [-5, 305]], air: ['140,203,10'] },
  // the worksite's one: the prize room in the north wall (he hops up the shaft's ledges, too small to hold nodes; the bots do without the jar)
  worksite: { n: [150, 320], box: [[-15, 575], [0, 600], [-15, 435]], air: ['140,399,-5'] },
};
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

for (const lv of Object.keys(ARENAS).filter(k => !process.argv[2] || k === process.argv[2])) {
  const A = ARENAS[lv], Q = '?mode=campaign&level=' + lv + '&noe&god';

  test(lv + ' has its map: ' + A.n.join(' to ') + ' nodes, all in the room or its walls, each with a way out', Q, page(`
    const N = Ways.nodes, out = Ways.out.map(o => o.length), B = ${JSON.stringify(A.box)};
    return { on: Ways.on, n: N.length, links: Ways.links.length, inRoom: N.every(v => [0, 1, 2].every(i => v[i] >= B[i][0] && v[i] < B[i][1])),
      lonely: out.filter(o => !o).length, err: ERRORS };`),
    v => clean(v) && v.on && v.n >= A.n[0] && v.n <= A.n[1] && v.inRoom && v.lonely === 0);

  test(lv + ': a node at the start, at every find place on foot and at every heart a body can walk to (within 15 cm)', Q, page(`
    const far = q => Math.min(...Ways.nodes.map(v => dist(v, q)));
    const places = [[L.spawn.x, L.spawn.y, L.spawn.z]].concat(((L.arena && L.arena.finds) || L.finds).filter(f => f.foot).map(f => [f.x, f.y, f.z]), L.pickups.filter(k => !L.arena || k.kind === "health").map(k => [k.x, k.y, k.z]));
    const out = places.filter(q => far(q) > 15).map(q => q.map(Math.round).join(','));
    return { out, n: places.length, err: ERRORS };`),
    v => clean(v) && v.n >= 14 && v.out.sort().join(' ') === A.air.slice().sort().join(' '));

  test(lv + ': every node has a route to every other', Q, page(`
    const N = Ways.nodes.length; let none = 0, longest = 0;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) if (a !== b) { const r = Ways.route(a, b); if (!r) none++; else longest = Math.max(longest, r.length); }
    return { none, longest, err: ERRORS };`),
    v => clean(v) && v.none === 0 && v.longest < 40);

  test(lv + ': every link, driven with his own movement from its node, gets to its other node', Q, page(`
    setup(); const bad = [], kinds = {};
    Ways.links.forEach((k, i) => { put(Ways.nodes[k[0]]); const go = drive(i); kinds[Ways.KINDS[k[2]]] = (kinds[Ways.KINDS[k[2]]] || 0) + 1;
      if (!go.done) bad.push([i, Ways.KINDS[k[2]], go.fail, Ways.nodes[k[0]].map(Math.round).join(','), Ways.nodes[k[1]].map(Math.round).join(',')]); });
    return { n: Ways.links.length, bad, kinds, err: ERRORS };`),
    v => clean(v) && v.n > 100 && v.bad.length === 0 && v.kinds.walk > 50 && (v.kinds.jump || 0) + (v.kinds.climb || 0) > 3);

  test(lv + ': a long route across the room (from the start to the farthest node), driven link after link, gets there', Q, page(`
    setup(); const a = Ways.near(L.spawn.x, L.spawn.y, L.spawn.z);
    let b = 0; Ways.nodes.forEach((v, i) => { if (dist(v, Ways.nodes[a]) > dist(Ways.nodes[b], Ways.nodes[a])) b = i; });
    const r = Ways.route(a, b); put(Ways.nodes[a]); let ok = 0;
    for (const li of r) { if (drive(li).done) ok++; else break; }
    return { steps: r.length, ok, at: dist([p.x, p.y, p.z], Ways.nodes[b]), up: Ways.nodes[b][1], err: ERRORS };`),
    v => clean(v) && v.steps >= 5 && v.ok === v.steps && v.at < 4);

  test(lv + ': 30 routes between random nodes, each driven link after link from where the last one left him: nearly every one gets there', Q, page(`
    setup(); const N = Ways.nodes.length, rows = []; let links = 0, bad = 0;
    for (let t = 0; t < 30; t++) {
      const a = Math.floor(Math.random() * N); let b = Math.floor(Math.random() * N); if (b === a) b = (a + 1) % N;
      const r = Ways.route(a, b); put(Ways.nodes[a]); let ok = true;
      for (const li of r) { links++; const go = drive(li); if (!go.done) { ok = false; bad++; rows.push(Ways.KINDS[Ways.links[li][2]] + ' ' + li + ': ' + go.fail); break; } }
      if (ok && dist([p.x, p.y, p.z], Ways.nodes[b]) > 4) { ok = false; rows.push('off at the end'); }
    }
    return { links, bad, rows, err: ERRORS };`),
    v => clean(v) && v.links > 100 && v.bad <= 1);
}

test('no map, no harm: the bungalow has no ways and a route there is null', '?mode=hunt&noe&god', `({ on: Ways.on, r: Ways.route(0, 1), near: Ways.near(0, 0, 0), err: ERRORS })`,
  v => clean(v) && !v.on && v.r === null && v.near === -1);

done();
