// Makes a level's bot map (L.ways, js/ways.js) from tools/stuck-check.js's reach data: every spot he can stand on with the gloves,
// and every try (walk, jump, running jump, crouch, climb, each of 8 ways) that gets from one spot to another.
//   1. Only the spots he can get to from the start and back again (no traps).
//   2. Surfaces: spots joined by level walking. Nodes are picked on each surface of at least `least` spots, at least R apart
//      (the find places, the hearts and the start first); R is the one that gives about `want` nodes.
//   3. Every spot belongs to its surface's nearest node. A try from a spot of node A's to one of node B's is a way from A to B:
//      a level walk is a walk link; anything else is a move link (walk to the spot, do the try, walk on to B).
//   4. Each link is driven in the game with js/ways.js's own Ways.drive and kept only if it gets there; for a move, up to `tries`
//      of the tries are driven, the cheapest kind and the one starting nearest A first.
//   5. Only the nodes every other node can be got to from and back to are kept.
// Run:  node tools/make-waypoints.js den [--graph=g.json] [--want=100]     (writes levels/den-ways.js; no --graph: runs stuck-check,
//       a few minutes)          Check:  node tools/test-ways.js
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { boot } = require('./harness');
const args = process.argv.slice(2), opt = (k, d) => { const a = args.find(s => s.startsWith('--' + k + '=')); return a ? a.split('=')[1] : d; };
const level = args.find(a => !a.startsWith('--')) || 'den';
const want = +opt('want', 110), least = +opt('least', 40), tries = 4, FLAT = 1.5;
const KINDS = ['walk', 'jump', 'runjump', 'creep', 'climb', 'climbA', 'climbD'];

const gfile = opt('graph');
const G = JSON.parse(gfile ? fs.readFileSync(gfile, 'utf8')
  : execFileSync('node', [path.join(__dirname, 'stuck-check.js'), level, '--gloves', '--graph'], { maxBuffer: 1 << 30 }).toString());
const S = G.spots, n = S.length, E = G.edges;
console.log(`${level}: ${n} spots, ${E.length} tries`);

// 1. from the start and back
const fwd = S.map(() => []), rev = S.map(() => []);
for (const [i, j] of E) { fwd[i].push(j); rev[j].push(i); }
const reach = (adj) => { const r = new Uint8Array(n), q = [G.start]; r[G.start] = 1; while (q.length) { const i = q.pop(); for (const j of adj[i]) if (!r[j]) { r[j] = 1; q.push(j); } } return r; };
const rf = reach(fwd), rb = reach(rev), ok = i => rf[i] && rb[i];

// 2. surfaces (union-find over level walks), and the walks within each (both ways, for the distance walked)
const up = Int32Array.from({ length: n }, (_, i) => i), root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
const flat = (i, j) => Math.abs(S[i][1] - S[j][1]) <= FLAT, nb = S.map(() => []);
for (const [i, j, , kind] of E) if (kind === 'walk' && ok(i) && ok(j) && flat(i, j)) { up[root(i)] = root(j); nb[i].push(j); nb[j].push(i); }
const surf = new Map(); for (let i = 0; i < n; i++) if (ok(i)) { const r = root(i); if (!surf.has(r)) surf.set(r, []); surf.get(r).push(i); }
const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 2, a[2] - b[2]);

// the places that must have a node: the find places on foot, the hearts, the start (a surface with one is kept, however small)
const g = boot('?mode=campaign&level=' + level + '&noe&god', {});
if (g.errors.length) throw new Error(g.errors.join('; '));
const must = g.run(`[[L.spawn.x, L.spawn.y, L.spawn.z]].concat(((L.arena && L.arena.finds) || L.finds || []).filter(f => f.foot).map(f => [f.x, f.y, f.z]), (L.pickups || []).filter(k => !L.arena || k.kind === "health").map(k => [k.x, k.y, k.z]))`);
const all = [...surf.values()];
const nearestSpot = q => { let b = -1, bd = 1e9; for (const s of all) for (const i of s) { const d = dist(S[i], q); if (d < bd) { bd = d; b = i; } } return bd < 30 ? b : -1; };
// a place on a small top (a ledge in the hoodie heap) is fetched from the floor beside it when that is within reach: 10 across, 10 up
const reachSpot = q => { let b = -1, bd = 1e9; for (const s of all) if (s.length >= least) for (const i of s) { const a = S[i], h = Math.hypot(a[0] - q[0], a[2] - q[2]);
  if (h <= 10 && q[1] - a[1] <= 10 && a[1] - q[1] <= 3 && h < bd) { bd = h; b = i; } } return b >= 0 ? b : nearestSpot(q); };
const mustSpots = [...new Set(must.map(reachSpot).filter(i => i >= 0))];
const surfaces = all.filter(s => s.length >= least || mustSpots.some(i => root(i) === root(s[0])));
const missing = must.filter(q => nearestSpot(q) < 0);
if (missing.length) console.log(`no spot he reaches on foot within 30 of: ${missing.map(q => q.map(Math.round).join(',')).join('  ')}`);

// nodes spread by the distance walked (so a corridor, the cavity behind a wall, gets its own), at least R apart; each spot's
// node is the nearest by that distance (owner)
const heap = () => { const a = []; return { a, push(d, i) { a.push([d, i]); let k = a.length - 1; while (k) { const p = (k - 1) >> 1; if (a[p][0] <= a[k][0]) break; [a[p], a[k]] = [a[k], a[p]]; k = p; } },
  pop() { const t = a[0], e = a.pop(); if (a.length) { a[0] = e; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === k) break; [a[m], a[k]] = [a[k], a[m]]; k = m; } } return t; } }; };
function pick(R) {
  const nodes = [], comp = [], d = new Float64Array(n).fill(Infinity), owner = new Int32Array(n).fill(-1);
  surfaces.forEach((s, si) => {
    const add = i => {
      const me = nodes.length; nodes.push(i); comp.push(si); const h = heap(); d[i] = 0; owner[i] = me; h.push(0, i);
      while (h.a.length) { const [di, u] = h.pop(); if (di > d[u]) continue; for (const v of nb[u]) { const e = di + dist(S[u], S[v]); if (e < d[v]) { d[v] = e; owner[v] = me; h.push(e, v); } } }
    };
    const mine = mustSpots.filter(i => root(i) === root(s[0]));
    if (!mine.length) mine.push(s[0]);
    for (const i of mine) add(i);
    for (;;) { let b = s[0]; for (const i of s) if (d[i] > d[b]) b = i; if (d[b] < R) break; add(b); }
  });
  return { nodes, comp, owner };
}
let best = null;
for (let R = 40; R <= 120; R += 4) { const r = pick(R); r.R = R; if (!best || Math.abs(r.nodes.length - want) < Math.abs(best.nodes.length - want)) best = r; }
const { nodes, comp, R, owner: cell } = best;
console.log(`${surfaces.length} surfaces (${least}+ spots, or with a place on them); ${nodes.length} nodes, ${R} walked apart`);

// 3. the links to drive: a try from a spot of node a's to one of node b's. A level walk gives a straight walk [a, b, 0] and the walk
// from that spot [a, b, 0, yaw, spot] (round a corner); anything else the move from that spot
const cand = new Map();      // 'a,b' -> [ [a, b, kind, yaw, vx, vy, vz, score] ]
for (const [i, j, yaw, kind] of E) {
  const a = cell[i], b = cell[j]; if (a < 0 || b < 0 || a === b) continue;
  const key = a + ',' + b; if (!cand.has(key)) cand.set(key, []);
  const list = cand.get(key), k = KINDS.indexOf(kind);
  if (kind === 'walk' && comp[a] === comp[b] && flat(i, j) && !list.some(c => c.length === 4)) list.push([a, b, 0, -1]);
  list.push([a, b, k, yaw, ...S[i], k * 1000 + dist(S[i], S[nodes[a]])]);
}
const todo = [];
for (const list of cand.values()) {
  list.sort((x, y) => x[x.length - 1] - y[y.length - 1]);
  const seen = new Set(), keep = [];
  for (const c of list) { const key = c[2] + ',' + c[3] + ',' + c.slice(4, 7); if (!seen.has(key) && keep.length < tries + 1) { seen.add(key); keep.push(c.slice(0, c.length - 1)); } }
  todo.push(keep);
}
const NODES = nodes.map(i => S[i]);
console.log(`${todo.length} pairs of nodes to try, ${todo.reduce((t, l) => t + l.length, 0)} links`);

// 4. drive them, in the game, with Ways.drive; a pair is done at its first link that gets there
const DRIVE = list => `(() => {
  enemies.length = 0; pickups.length = 0; p.jet = false; p.grapple = false; p.gloves = true; p.hook = null;
  Ways.nodes = ${JSON.stringify(NODES)}; const C = ${JSON.stringify(list)}; Ways.links = C.flat();
  const DT = 1 / 60, keys = ['w', 'a', 's', 'd', 'jump', 'grab', 'run', 'creep'];
  const clear = () => { for (const k of keys) K[k] = false; for (const k in J) J[k] = false; };
  const put = s => { p.x = s[0]; p.y = s[1]; p.z = s[2]; p.vx = p.vy = p.vz = 0; p.mvx = p.mvz = 0; p.onGround = true; p.cling = null; p.clingCd = 0; p.coyote = 0.1; p.jbuf = 0;
    p.mantle = 0; p.leap = false; p.launchT = 0; p.run = false; p.stam = 1; p.winded = 0; p.hp = p.maxhp = 99; p.inv = 9; p.creep = false; p.h = 6; EYE = 5.2; };
  let li = 0; const got = [], why = [];
  for (const pair of C) {
    let won = -1;
    for (let c = 0; c < pair.length && won < 0; c++, li++) {
      const k = pair[c]; put(Ways.nodes[k[0]]); clear(); for (let f = 0; f < 20; f++) updPlayer(DT);
      const go = Ways.go(li);
      for (let f = 0; f < 60 * 30 && !go.done && !go.fail; f++) {
        const q = Ways.drive(go, p); p.yaw = q.yaw;
        K.w = q.w; K.a = q.a; K.d = q.d; K.run = q.run; K.grab = q.grab; K.jump = q.jump; J.jump = !!q.tap.jump; J.creep = !!q.tap.creep; J.grab = !!q.tap.grab;
        updPlayer(DT); for (const j in J) J[j] = false; if (p.hp < 50) p.hp = 99;
      }
      if (go.done) won = c; else why.push([li, go.fail || 'time', Math.round(p.x), Math.round(p.y), Math.round(p.z)]);
    }
    got.push(won);
    // (the ones after a winner were not driven: skip their indices)
    if (won >= 0) li += pair.length - won - 1;
  }
  return { got, why };
})()`;
const t0 = Date.now(), dr = g.run(DRIVE(todo)), won = dr.got;
// --why=x,y,z: the tries to and from the node nearest there, and how each failed
const whyAt = opt('why'); if (whyAt) { const q = whyAt.split(',').map(Number); let w = 0; NODES.forEach((v, i) => { if (dist(v, q) < dist(NODES[w], q)) w = i; });
  const flatL = todo.flat(); for (const [li, f, x, y, z] of dr.why) { const l = flatL[li]; if (l[0] === w || l[1] === w) console.log(`  ${NODES[l[0]].map(Math.round)} -> ${NODES[l[1]].map(Math.round)} ${KINDS[l[2]]}${l.length > 4 ? ' from ' + l.slice(4).map(Math.round) + ' facing ' + l[3] : ''}: ${f}, ended at ${x},${y},${z}`); } }
let links = [];
todo.forEach((pair, i) => { if (won[i] >= 0) links.push(pair[won[i]]); });
console.log(`${links.length} of ${todo.length} pairs driven through (${Math.round((Date.now() - t0) / 1000)} s): ` +
  KINDS.map((k, i) => k + ' ' + links.filter(l => l[2] === i).length).join(', '));

// 5. only the nodes all the others can be got to from and back to (the biggest such group)
const N = nodes.length, out = NODES.map(() => []), inn = NODES.map(() => []);
for (const l of links) { out[l[0]].push(l[1]); inn[l[1]].push(l[0]); }
const from = (adj, s) => { const r = new Uint8Array(N), q = [s]; r[s] = 1; while (q.length) { const i = q.pop(); for (const j of adj[i]) if (!r[j]) { r[j] = 1; q.push(j); } } return r; };
let group = null;
for (let s = 0; s < N; s++) { if (group && group.has(s)) continue; const a = from(out, s), b = from(inn, s), gr = new Set(); for (let i = 0; i < N; i++) if (a[i] && b[i]) gr.add(i); if (!group || gr.size > group.size) group = gr; }
const re = new Map([...group].sort((a, b) => a - b).map((v, i) => [v, i]));
const dropped = NODES.filter((v, i) => !group.has(i));
links = links.filter(l => group.has(l[0]) && group.has(l[1])).map(l => [re.get(l[0]), re.get(l[1]), ...l.slice(2)]);
const keepN = NODES.filter((v, i) => group.has(i));
if (dropped.length) console.log(`dropped ${dropped.length} nodes not two ways joined to the rest: ` + dropped.map(v => v.map(Math.round).join(',')).join('  '));

const r1 = v => Math.round(v * 10) / 10;
const file = path.join(__dirname, '..', 'levels', level + '-ways.js');
fs.writeFileSync(file, `// The bots' map of the ${level} (js/ways.js): ${keepN.length} nodes, ${links.length} links. Made by tools/make-waypoints.js from
// tools/stuck-check.js's reach data. Do not edit: after changing the level's boxes, re-run  node tools/make-waypoints.js ${level}
// and check with  node tools/test-ways.js
LEVELS.${level}.ways = {
  nodes: ${JSON.stringify(keepN.map(v => v.map(r1)))},
  links: ${JSON.stringify(links.map(l => l.map((v, i) => i < 4 ? v : r1(v))))}
};
`);
console.log(`wrote ${path.relative(process.cwd(), file)}: ${keepN.length} nodes, ${links.length} links`);
