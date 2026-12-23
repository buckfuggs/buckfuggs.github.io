// Buck Fuggs — models of the room's things (Greg 12-21: "there are simply some items that lose their identity when made into blocks"):
// a clock, a kettle, a shop vac, an organ, drawn in the place of the boxes they are built from. Looks only. The boxes stay for
// walking, shooting, the light baker, the bugs and the bots' map, so a model must keep to its boxes' shape (a hand's breadth of a
// cm out is not noticed; what he can stand on or walk into must be where it looks to be).
//   levels/<level>-models.js   L.models = K => { K.skin({ hide: [region, ...], parts: [...] }); ... }: read here once, as the page loads.
//   round things               in a level with a models file, every trio of boxes that a level's round() or lying() makes is drawn as a
//                              cylinder by itself (a can, where it has a can's size), unless the file has put something in its place first.
// The kit (K; also window.Props):
//   K.in(region, ...)          the level's boxes wholly inside [x0, y0, z0, x1, y1, z1]
//   K.skin({ hide, near, parts })   a model in the place of the boxes in the regions `hide` (js/render.js, "skins"); near: regions of boxes
//                              still drawn that it takes its light from too. A region with no box in it is reported (the level was changed).
//   K.p(mesh, color, pat, k)   a part: a MeshKit mesh standing where it is in the room, its color, a texture's number (K.WOOD, K.METAL,
//                              K.CLOTH, K.GLOW ...), and how much bigger the texture is
//   K.live({ at, r, draw(q) }) something that moves: draw is called each frame it may be in view. q(mesh, M, color, { pat, glow, alpha, gloss })
//                              queues one; q.lit is the light at `at`; q.yaw, q.move... : matrices by M4 (R.mat() for a spare one)
//   K.using(thing, { at, draw(q, on, t) })  the same, only in a match with that thing for the Use key in it; on: it is running
//   shapes                     K.cyl, K.cylX, K.cylZ, K.bx (a box by its corners), K.pipe, K.turned (an outline spun on an upright axis),
//                              K.keys (a run of piano keys), K.can, K.bag, K.shoe ... : each gives a mesh, or a list of parts where it
//                              says so
// Props.skins: how many were made; Props.missing: regions that held no box. tools/test-props.js
(function () {
  'use strict';
  const M = MeshKit, PI = Math.PI, list = v => !v ? [] : typeof v[0] === 'number' ? [v] : v;
  const K = window.Props = { M, PLAIN: 0, WOOD: 2, GLOW: 4, GLASS: 5, METAL: 6, CLOTH: 9, skins: [], missing: [], lives: [], rounds: 0 };
  const E = 0.02, inside = h => L.boxes.filter(b => b.x0 >= h[0] - E && b.y0 >= h[1] - E && b.z0 >= h[2] - E && b.x1 <= h[3] + E && b.y1 <= h[4] + E && b.z1 <= h[5] + E);
  K.in = (...hs) => { const out = new Set(); for (const h of hs) { const q = inside(h); if (!q.length) K.missing.push(h); for (const b of q) out.add(b); } return [...out]; };
  K.p = (v, c, pat, k) => ({ v, c, pat: pat || 0, k: k || 1 });
  K.skin = q => {
    const boxes = (q.boxes || []).concat(K.in(...list(q.hide))).filter(b => !b.skin && b.pat !== undefined), near = K.in(...list(q.near));
    const by = new Map();      // (parts of one color and texture go as one)
    for (const e of q.parts.flat(Infinity)) { if (!e) continue; const key = e.c.join() + '|' + e.pat + '|' + e.k, o = by.get(key); if (o) o.vs.push(e.v); else by.set(key, { vs: [e.v], c: e.c, pat: e.pat, k: e.k }); }
    const parts = [...by.values()].map(o => ({ v: o.vs.length > 1 ? M.join(o.vs) : o.vs[0], c: o.c, pat: o.pat, k: o.k }));
    const s = R.skin(boxes, parts, near); if (s) K.skins.push(s);
    return s;
  };
  K.live = q => { K.lives.push(q); return q; };

  // ================= shapes =================
  // a box by its corners, its edges cut by e
  K.bx = (x0, y0, z0, x1, y1, z1, e) => M.move(M.box(x1 - x0, y1 - y0, z1 - z0, e === undefined ? Math.min(0.5, 0.12 * Math.min(x1 - x0, y1 - y0, z1 - z0)) : e), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const sidesFor = r => r < 2 ? 8 : r < 5 ? 12 : r < 14 ? 16 : 22;
  // an outline [[radius, height], ...] spun round the upright line through (cx, cz), y0 up
  K.turned = (cx, y0, cz, outline, o) => M.move(M.lathe(outline, Object.assign({ sides: sidesFor(Math.max(...outline.map(q => q[0]))) }, o)), cx, y0, cz);
  // cylinders: upright, along x, along z. r1: the far end's radius; e: the edge's cut
  const rod = (r, len, r1, e, s) => { r1 = r1 === undefined ? r : r1; e = e === undefined ? Math.min(0.5, 0.1 * Math.min(r, len)) : e; return M.lathe(e ? [[r - e, 0], [r, e], [r1, len - e], [r1 - e, len]] : [[r, 0], [r1, len]], { sides: s || sidesFor(Math.max(r, r1)) }); };
  K.cyl = (cx, cz, r, y0, y1, r1, e, s) => M.move(rod(r, y1 - y0, r1, e, s), cx, y0, cz);
  K.cylZ = (z0, z1, cx, cy, r, r1, e, s) => M.move(M.turn(rod(r, z1 - z0, r1, e, s), 0, PI / 2, 0), cx, cy, z0);
  K.cylX = (x0, x1, cy, cz, r, r1, e, s) => M.move(M.turn(M.turn(rod(r, x1 - x0, r1, e, s), 0, PI / 2, 0), -PI / 2, 0, 0), x0, cy, cz);
  // (which way those lie is checked by tools/test-props.js: from z0 to z1, from x0 to x1)
  K.pipe = (path, r, o) => M.tube(path, r, Object.assign({ sides: r < 1 ? 6 : 10 }, o));
  // a ribbed hose along a path: a pipe with a swelling every `gap` cm
  K.hose = (path, r, gap, k) => {
    const P = []; for (let i = 0; i + 1 < path.length; i++) { const a = path[i], b = path[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(l / gap)); for (let j = 0; j < n; j++) P.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n, a[2] + (b[2] - a[2]) * j / n]); }
    P.push(path[path.length - 1]);
    return M.tube(P, P.map((q, i) => i & 1 ? r * (k || 0.82) : r), { sides: 10 });
  };
  // a path rounded off: n points between each two
  K.curve = (path, n) => { const out = [], N = path.length, at = i => path[Math.max(0, Math.min(N - 1, i))]; for (let i = 0; i + 1 < N; i++) for (let j = 0; j < n; j++) { const t = j / n, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); out.push([0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } out.push(path[N - 1]); return out; };
  // a lumpy cushion or a sack: a box (by its corners) with round corners, soft where `soft` says (cm), square 2 round .. 5 boxy
  K.pad = (x0, y0, z0, x1, y1, z1, o = {}) => {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2, sq = 2 / (o.square || 4), lump = o.lump || 0, seed = o.seed || 1;
    const f = v => Math.sign(v) * Math.abs(v) ** sq, S = [];
    return M.move(M.warp(M.ellipsoid(1, 1, 1, { around: o.around || 16, along: o.along || 10 }), q => {
      const l = Math.hypot(q[0], q[1], q[2]) || 1, u = Math.atan2(q[1], q[0]), w = Math.acos(Math.max(-1, Math.min(1, q[2] / l))), sw = Math.sin(w);
      const n = lump ? 1 + lump * (Math.sin(u * 3 + seed + w * 2) * Math.sin(w * 4 + seed * 2) * 0.6 + Math.sin(u * 5 - seed * 3) * Math.sin(w * 3) * 0.4) : 1;
      const a = f(Math.cos(u)) * f(sw), b = f(Math.sin(u)) * f(sw), c = f(Math.cos(w));
      q[0] = a * hx * n; q[1] = b * hy * (b < 0 ? 1 : n); q[2] = c * hz * n;
    }, 1), cx, cy, cz);
  };
  // spokes: n copies of a mesh round the upright line through its origin
  K.ring = (mesh, n, from) => { const out = []; for (let i = 0; i < n; i++) out.push(M.turn(mesh, (from || 0) + i * 2 * PI / n, 0, 0)); return M.join(out); };

  // ================= things that turn up in more than one level: each gives parts =================
  const J = (...a) => M.join(...a), TIN = [0.80, 0.81, 0.83], DARK = [0.10, 0.10, 0.11], BLK2 = [0.12, 0.12, 0.13], RUB = [0.13, 0.13, 0.14];
  // where a thing modelled standing at the origin goes: (x, y, z), turned by yaw, or laid along x or z
  const stand = (parts, x, y, z, yaw) => parts.map(q => ({ ...q, v: M.move(yaw ? M.turn(q.v, yaw, 0, 0) : q.v, x, y, z) }));
  const lay = (parts, ax, a0, cy, c) => parts.map(q => { let v = M.turn(q.v, 0, PI / 2, 0); if (ax === 'x') v = M.turn(v, -PI / 2, 0, 0); return { ...q, v: ax === 'x' ? M.move(v, a0, cy, c) : M.move(v, c, cy, a0) }; });
  K.stand = stand; K.lay = lay;
  // a drink can, h tall and r across, at the origin
  K.can = (r, h, c) => [K.p(M.lathe([[r * 0.8, 0], [r * 0.97, 0.7], [r, 1.4], [r, h - 1.7], [r * 0.8, h - 0.45]], { sides: 16, cap: false }), c, K.PLAIN), K.p(M.join(M.lathe([[r * 0.8, h - 0.5], [r * 0.84, h - 0.1], [r * 0.78, h], [r * 0.74, h - 0.35], [0, h - 0.35]], { sides: 16 }), M.move(M.box(r * 0.5, 0.12, r * 0.8, 0.04), 0, h - 0.25, -r * 0.25), M.lathe([[0, 0.3], [r * 0.7, 0.3], [r * 0.8, 0]], { sides: 16, flip: true, cap: false })), TIN, K.METAL)];
  // a run of piano keys along z (or x) with the pattern of an octave: x0..x1 deep (their fronts at x1), y their tops, from z0 to z1, n white
  // ones, the first of them note `first` of the octave (0 C .. 6 B). flip: the low end at z1. Gives [ivory, black]
  K.keys = (x0, x1, y, z0, z1, n, first, flip, h) => {
    const w = (z1 - z0) / n, iv = [], bl = [], has = [1, 1, 0, 1, 1, 1, 0]; h = h || 2;
    for (let i = 0; i < n; i++) {
      const a = flip ? z1 - (i + 1) * w : z0 + i * w; iv.push(K.bx(x0, y - h, a + 0.05, x1, y, a + w - 0.05, 0.1));
      if (has[(first + i) % 7] && i < n - 1) { const c = flip ? a : a + w; bl.push(K.bx(x0, y - 0.2, c - w * 0.28, x0 + (x1 - x0) * 0.62, y + 1, c + w * 0.28, 0.2)); }
    }
    return [K.p(M.join(iv), [0.93, 0.90, 0.80]), K.p(M.join(bl), [0.06, 0.06, 0.065])];
  };
  // a full rubbish bag filling a box and a little more (heaped ones must close on each other), its neck tied on top
  K.bag = (x0, y0, z0, x1, y1, z1, c, seed, neck) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = y1 - y0; return [K.p(K.pad(x0 - 2.5, y0 - 1, z0 - 2.5, x1 + 2.5, y1 + 0.6, z1 + 2.5, { square: 5, lump: 0.05, seed: seed || 1, around: 24, along: 16 }), c), neck !== false && K.p(K.turned(cx, y1 - 0.4, cz, [[5, -1], [1.5, 1.2], [1.2, 2.2], [2.8, 5], [0.4, 4.2]], { sides: 9 }), c), neck !== false && K.p(K.turned(cx, y1 - 0.4, cz, [[1.7, 1.2], [1.8, 1.7], [1.7, 2.2]], { sides: 9 }), [0.75, 0.62, 0.15])]; };
  // a trainer, len long, w wide, h high, its toe at -z, at the origin
  K.shoe = (len, w, h, c, sole) => {
    const s = len / 12, u = M.loft([[-len / 2, w * 0.2, h * 0.16, h * 0.1, h * 0.28], [-len * 0.42, w * 0.42, h * 0.24, h * 0.14, h * 0.3], [-len * 0.2, w * 0.48, h * 0.36, h * 0.18, h * 0.32], [len * 0.02, w * 0.44, h * 0.56, h * 0.18, h * 0.34], [len * 0.22, w * 0.38, h * 0.66, h * 0.18, h * 0.34], [len * 0.42, w * 0.38, h * 0.62, h * 0.18, h * 0.34], [len * 0.5, w * 0.22, h * 0.4, h * 0.14, h * 0.34]], { around: 14, sub: 2, square: 2.6 });
    const so = M.loft([[-len / 2 - 0.2, w * 0.26, h * 0.1, h * 0.1, h * 0.12], [-len * 0.4, w * 0.47, h * 0.1, h * 0.12, h * 0.12], [0, w * 0.46, h * 0.1, h * 0.12, h * 0.12], [len * 0.4, w * 0.44, h * 0.1, h * 0.12, h * 0.12], [len / 2 + 0.2, w * 0.28, h * 0.1, h * 0.1, h * 0.12]], { around: 12, sub: 2, square: 5 });
    const lace = []; for (let i = 0; i < 4; i++) { const z = -len * 0.2 + i * len * 0.09, y = h * (0.62 + i * 0.075); lace.push(M.move(M.box(w * 0.5, 0.35 * s, 0.5 * s, 0.1), 0, y, z)); }
    return [K.p(u, c, K.CLOTH), K.p(so, sole || [0.86, 0.86, 0.83]), K.p(M.join(lace), sole || [0.86, 0.86, 0.83]), K.p(M.move(M.scale(M.ellipsoid(1, 1, 1, { around: 12, along: 6 }), w * 0.28, h * 0.05, len * 0.2), 0, h * 0.985, len * 0.24), DARK)];
  };
  // a computer mouse, nose at -z
  K.mouse = (w, h, len, c) => [K.p(M.loft([[-len / 2, w * 0.3, h * 0.35, h * 0.3, h * 0.3], [-len * 0.35, w * 0.47, h * 0.5, h * 0.4, h * 0.4], [len * 0.1, w * 0.45, h * 0.6, h * 0.4, h * 0.4], [len * 0.38, w * 0.47, h * 0.4, h * 0.4, h * 0.4], [len / 2, w * 0.25, h * 0.2, h * 0.3, h * 0.35]], { around: 14, sub: 3, square: 2.5 }), c), K.p(M.join(M.move(M.turn(M.lathe([[0.55, -0.35], [0.65, 0], [0.55, 0.35]], { sides: 10 }), 0, 0, PI / 2), 0, h * 0.9, -len * 0.26), M.move(M.box(0.14, 0.2, len * 0.36, 0), 0, h * 0.93, -len * 0.33)), [0.35, 0.35, 0.38])];
  // a computer keyboard's keys: rows of caps over its case, x0..x1, z0..z1, tops at y
  K.caps = (x0, x1, z0, z1, y, c) => { const out = [], n = Math.round((x1 - x0) / 2.6), m = 5, w = (x1 - x0) / n, d = (z1 - z0) / m; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if (j === m - 1 && i > n * 0.25 && i < n * 0.55) { if (i === Math.ceil(n * 0.25 + 0.01)) out.push(K.bx(x0 + i * w + 0.15, y - 0.7, z0 + j * d + 0.2, x0 + Math.floor(n * 0.55) * w + w - 0.15, y, z0 + (j + 1) * d - 0.2, 0.2)); continue; } out.push(K.bx(x0 + i * w + 0.18, y - 0.7, z0 + j * d + 0.2, x0 + (i + 1) * w - 0.18, y, z0 + (j + 1) * d - 0.2, 0.2)); } return K.p(M.join(out), c); };
  // a shop vac's drum and head: round (cx, cz), r, standing on `y0`, the drum to y1, the head to y2; the port on the side (dir: the way out, a yaw)
  K.vac = (cx, cz, r, y0, y1, y2, body, head) => {
    const h = y1 - y0, cast = K.ring(M.join(M.move(M.box(3, 1.6, 7, 0.4), 0, y0 + 0.4, -r * 0.92), M.move(M.turn(M.lathe([[0.9, -0.8], [y0 * 0.55 + 0.4, -0.7], [y0 * 0.55 + 0.4, 0.7], [0.9, 0.8]], { sides: 12 }), 0, 0, PI / 2), 0, y0 * 0.55 + 0.4, -r * 1.02)), 4, PI / 4);
    return [K.p(K.turned(cx, y0, cz, [[r * 0.86, 0], [r * 0.95, 0.8], [r, h * 0.2], [r, h * 0.22], [r * 0.97, h * 0.25], [r * 0.97, h * 0.75], [r, h * 0.78], [r * 1.02, h - 2], [r * 1.02, h - 0.4], [r * 0.98, h]], { sides: 24 }), body), K.p(M.move(cast, cx, 0, cz), RUB),
      K.p(K.turned(cx, y1, cz, [[r * 1.05, -1.4], [r * 1.07, -0.4], [r * 1.05, 0.8], [r * 0.9, (y2 - y1) * 0.45], [r * 0.62, (y2 - y1) * 0.72], [r * 0.55, y2 - y1]], { sides: 24 }), head),
      K.p(M.join(M.move(M.tube([[-r * 0.4, 0, 0], [-r * 0.36, 2.6, 0], [r * 0.36, 2.6, 0], [r * 0.4, 0, 0]], 0.9, { sides: 8 }), cx, y2 - 0.4, cz), ...[0, 1].map(i => K.bx(cx + (i ? r * 0.98 : -r * 0.98 - 1.6), y1 - 3.4, cz - 2, cx + (i ? r * 0.98 + 1.6 : -r * 0.98), y1 + 1.6, cz + 2, 0.4))), DARK)];
  };

  K.ell = (x, y, z, rx, ry, rz, o) => M.move(M.ellipsoid(rx, ry === undefined ? rx : ry, rz === undefined ? rx : rz, o), x, y, z);
  // a pail standing at (x, y0, z): r at its rim, h high, with what is in it (a color) or empty; its handle hangs down at the back
  K.pail = (x, y0, z, r, h, c, fill) => [K.p(J(K.turned(x, y0, z, [[r * 0.72, 0.4], [r * 0.76, 0], [r * 0.77, 0.6], [r * 0.86, h * 0.45], [r * 0.89, h * 0.47], [r * 0.87, h * 0.5], [r * 0.98, h - 0.8], [r * 1.02, h - 0.5], [r, h], [r * 0.94, h - 0.4], [r * 0.9, h * 0.6]], { sides: 24, cap: false }), M.tube(Array.from({ length: 11 }, (_, i) => { const a = PI * i / 10; return [x + Math.cos(a) * r * 1.03, y0 + h - 1.4 - Math.sin(a) * r * 0.85, z - Math.sin(a) * r * 0.62 - 0.4]; }), 0.35, { sides: 6 })), c, K.METAL), K.p(K.turned(x, y0, z, [[r * 0.93, h * 0.7], [0, h * 0.7]], { sides: 20, cap: false }), fill || [c[0] * 0.5, c[1] * 0.5, c[2] * 0.5])];
  // a jug: r at its belly, h high; its lip the way `yaw` looks, the handle behind
  K.jug = (x, y0, z, r, h, c, yaw) => stand([K.p(J(M.warp(M.lathe([[r * 0.62, 0], [r * 0.7, h * 0.04], [r, h * 0.3], [r * 0.95, h * 0.45], [r * 0.6, h * 0.72], [r * 0.62, h * 0.86], [r * 0.8, h], [r * 0.7, h * 0.99], [r * 0.5, h * 0.8]], { sides: 20 }), q => { const t = Math.max(0, (q[1] / h - 0.8) / 0.2); if (q[2] < 0) q[2] -= t * r * 0.45 * Math.max(0, -q[2] / r - Math.abs(q[0]) / r * 0.6); }), M.tube([[0, h * 0.9, r * 0.62], [0, h * 0.95, r * 1.1], [0, h * 0.8, r * 1.5], [0, h * 0.55, r * 1.45], [0, h * 0.36, r * 0.96]], r * 0.12, { sides: 8 })), c)], x, y0, z, yaw || 0);
  // a cask along the upright from y0 to y1, r at its belly: its staves bulge, four hoops; ax 'x': lying from y0 to y1 along x, its middle at (x: height, z)
  K.cask = (x, z, r, y0, y1, wood, ax) => {
    const h = y1 - y0, at = u => r * (0.86 + 0.15 * Math.sin(PI * u)), hoop = u => M.lathe([[at(u) + 0.1, h * u - 1.3], [at(u) + 0.5, h * u - 1.2], [at(u) + 0.5, h * u + 1.2], [at(u) + 0.1, h * u + 1.3]], { sides: 24, cap: false }), n = 7;
    const body = M.lathe([[0, 1.6], [at(0) - 1, 1.6], [at(0) - 1, 0], ...Array.from({ length: n }, (_, i) => [at(i / (n - 1)), h * i / (n - 1)]), [at(1) - 1, h], [at(1) - 1, h - 1.6], [0, h - 1.6]], { sides: 24 });
    const put = v => ax === 'x' ? M.move(M.turn(v, 0, 0, PI / 2), y0, x, z) : M.move(v, x, y0, z);
    return [K.p(put(body), wood, K.WOOD, 2), K.p(put(J(...[0.05, 0.26, 0.74, 0.95].map(hoop))), [0.24, 0.24, 0.25], K.METAL)];
  };
  // a rubber boot at the origin: foot l long from its heel (z l/2) to its toe (z -l/2), w wide, h high
  K.boot = (l, w, h, c) => [K.p(J(M.loft([[-l / 2, w * 0.3, h * 0.05, h * 0.07, h * 0.09], [-l * 0.42, w * 0.46, h * 0.1, h * 0.08, h * 0.09], [-l * 0.15, w * 0.48, h * 0.17, h * 0.08, h * 0.09], [l * 0.1, w * 0.42, h * 0.22, h * 0.08, h * 0.09], [l * 0.36, w * 0.42, h * 0.2, h * 0.08, h * 0.09], [l * 0.5, w * 0.3, h * 0.12, h * 0.08, h * 0.09]], { around: 16, sub: 2, square: 2.4 }), M.move(M.warp(M.lathe([[w * 0.42, h * 0.1], [w * 0.42, h * 0.3], [w * 0.5, h * 0.6], [w * 0.52, h * 0.97], [w * 0.55, h * 0.975], [w * 0.55, h], [w * 0.46, h], [w * 0.42, h * 0.8]], { sides: 18, cap: false }), q => { q[2] *= 1.12; }), 0, 0, l * 0.24), M.move(M.lathe([[w * 0.44, 0], [0, 0.01]], { sides: 14, cap: false }), 0, h * 0.82, l * 0.24)), c), K.p(J(M.loft([[-l / 2 - 0.2, w * 0.34, h * 0.03, h * 0.03, h * 0.03], [-l * 0.4, w * 0.5, h * 0.03, h * 0.03, h * 0.03], [-l * 0.05, w * 0.42, h * 0.03, h * 0.03, h * 0.03], [l * 0.4, w * 0.45, h * 0.03, h * 0.03, h * 0.03], [l * 0.52, w * 0.3, h * 0.03, h * 0.03, h * 0.03]], { around: 12, square: 5 }), M.move(M.warp(M.lathe([[w * 0.555, h * 0.9], [w * 0.555, h * 0.93]], { sides: 18, cap: false }), q => { q[2] *= 1.12; }), 0, 0, l * 0.24)), [c[0] * 0.5 + 0.25, c[1] * 0.4 + 0.16, c[2] * 0.3 + 0.08])];
  // a mug of coffee standing at (x, y0, z): r, h, its handle the way `yaw` looks
  K.mug = (x, y0, z, r, h, c, yaw) => { const hr = h * 0.3; return stand([
    K.p(M.join(M.lathe([[r * 0.86, 0], [r * 0.98, h * 0.07], [r, h * 0.2], [r, h - 0.3], [r * 0.96, h], [r * 0.9, h - 0.2], [r * 0.88, h * 0.78]], { sides: 18 }), M.tube(Array.from({ length: 8 }, (_, i) => { const a = -PI / 2 + PI * i / 7; return [0, h * 0.52 + Math.sin(a) * hr, -r * 0.94 - Math.cos(a) * hr * 1.1]; }), r * 0.15, { sides: 8 })), c), K.p(M.lathe([[r * 0.9, h * 0.8], [0, h * 0.8]], { sides: 16, cap: false }), [0.16, 0.08, 0.04])], x, y0, z, yaw || 0); };
  // a spray can standing at (x, y0, z), its cap in the color c
  K.spray = (x, y0, z, r, h, c) => [K.p(K.turned(x, y0, z, [[r * 0.94, 0], [r, 0.5], [r, h * 0.78], [r * 0.97, h * 0.79], [r * 0.6, h * 0.86]], { sides: 18 }), c), K.p(M.join(K.turned(x, y0, z, [[r * 1.02, h * 0.02], [r * 1.02, h * 0.05]], { sides: 18 }), K.turned(x, y0, z, [[r * 1.02, h * 0.765], [r * 1.02, h * 0.79]], { sides: 18 })), TIN, K.METAL), K.p(K.turned(x, y0, z, [[r * 0.72, h * 0.83], [r * 0.72, h * 0.97], [r * 0.6, h]], { sides: 16 }), c), K.p(K.turned(x, y0, z, [[r * 1.015, h * 0.3], [r * 1.015, h * 0.58]], { sides: 18, cap: false }), [0.94, 0.93, 0.88])];
  // a power strip along x, its sockets from x = s0 to s1, the top at y1
  K.strip = (x0, z0, x1, z1, y1, s0, s1) => { const out = [], n = Math.max(1, Math.round((s1 - s0) / 5)), zc = (z0 + z1) / 2; for (let i = 0; i < n; i++) { const x = s0 + (i + 0.5) * (s1 - s0) / n; out.push(K.bx(x - 0.9, y1 - 0.1, zc - 1.1, x - 0.6, y1 + 0.06, zc - 0.1, 0), K.bx(x + 0.6, y1 - 0.1, zc - 1.1, x + 0.9, y1 + 0.06, zc - 0.1, 0), K.cyl(x, zc + 0.8, 0.35, y1 - 0.1, y1 + 0.06, 0.35, 0)); } return [K.p(K.bx(x0, 0, z0, x1, y1, z1, 0.7), [0.88, 0.88, 0.86]), K.p(M.join(...out), DARK)]; };
  // the color of the first box in a region
  K.col = h => { const b = inside(h)[0]; if (!b) K.missing.push(h); return b ? b.color : [0.5, 0.5, 0.5]; };
  // figures of lit bars, 0 to 9 and ':', w wide and h high each, in the plane z, read from the side -z (s -1: from +z), the first at x
  K.figures = (text, x, y, z, w, h, s) => { const S7 = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], t = w * 0.2, at = { a: [0, 1, 1], g: [0, 0.5, 1], d: [0, 0, 1], f: [0, 0.75, 0], b: [1, 0.75, 0], e: [0, 0.25, 0], c: [1, 0.25, 0] }, out = [], d = s === -1 ? 1 : -1;
    for (const ch of text) { if (ch === ':') { for (const v of [0.3, 0.7]) out.push(K.bx(x - t / 2, y + h * v - t / 2, z - 0.1, x + t / 2, y + h * v + t / 2, z + 0.1, 0)); x += d * w * 0.7; continue; }
      for (const k of S7[+ch]) { const [u, v, flat] = at[k], cx = flat ? x + d * w / 2 : x + d * w * u, cy = y + h * v, a = flat ? w * 0.42 : t / 2, b = flat ? t / 2 : h * 0.21; out.push(K.bx(cx - a, cy - b, z - 0.1, cx + a, cy + b, z + 0.1, 0)); } x += d * w * 1.5; }
    return M.join(out); };
  const n = (k, f) => Array.from({ length: k }, (_, i) => f(i));
  // a bowl standing at (x, y, z), a band of color inside its rim, full of `fill`; a plate, likewise
  K.bowl = (x, y, z, r, h, c, band, fill) => [K.p(K.turned(x, y, z, [[r * 0.5, 0], [r * 0.52, h * 0.1], [r * 0.8, h * 0.4], [r, h * 0.92], [r * 1.03, h], [r * 0.94, h], [r * 0.74, h * 0.45], [0, h * 0.2]], { sides: 26 }), c), band && K.p(K.turned(x, y, z, [[r * 0.935, h * 0.7], [r * 0.985, h * 0.82]], { sides: 26, cap: false }), band), fill && K.p(K.turned(x, y, z, [[r * 0.88, h * 0.72], [0, h * 0.74]], { sides: 22, cap: false }), fill)];
  K.dish = (x, y, z, r, c, band) => [K.p(K.turned(x, y, z, [[r * 0.62, 0], [r, 1], [r * 0.99, 1.2], [r * 0.62, 0.35], [0, 0.35]], { sides: 26 }), c), band && K.p(K.turned(x, y + 0.06, z, [[r * 0.93, 1.02], [r * 0.82, 0.82]], { sides: 26, cap: false, flip: true }), band)];
  // a round can or bucket on its side, its bottom at x0 with a wedge gone low from it, its mouth at x1; r inside, its middle at (cy, cz)
  K.tipped = (x0, x1, cy, cz, r, c) => {
    const w = r - 0.4, l = x1 - x0, bot = n(14, i => { const a = -PI / 2 + 0.68 + i / 14 * (2 * PI - 1.36), b = -PI / 2 + 0.68 + (i + 1) / 14 * (2 * PI - 1.36); return M.move(M.turn(M.turn(M.extrude([[0, 0], [Math.cos(a) * w, Math.sin(a) * w], [Math.cos(b) * w, Math.sin(b) * w]], 0.9), 0, -PI / 2, 0), PI / 2, 0, 0), x0 + 0.6, cy, cz); });
    return [K.p(J(M.move(M.turn(M.lathe([[w - 0.4, 0], [w + 0.2, l * 0.7], [r + 0.8, l * 0.71], [r + 0.8, l * 0.76], [r, l * 0.765], [r + 0.2, l - 1], [r + 0.9, l - 0.8], [r + 0.9, l], [w, l], [w - 1, 0.4]], { sides: 26, cap: false }), 0, 0, PI / 2), x0, cy, cz), ...bot), c)];
  };
  // a closed pizza box in the place of the box b: the lid over its sides, the tab at the front, the print on top
  K.pizza = b => { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, y = b.y1; return K.skin({ boxes: [b], parts: [K.p(J(K.bx(b.x0 + 0.4, b.y0, b.z0 + 0.4, b.x1 - 0.4, y - 0.5, b.z1 - 0.4, 0.3), K.bx(b.x0, y - 2.4, b.z0, b.x1, y, b.z1, 0.35), K.bx(x - 4, y - 3.2, b.z0 - 0.2, x + 4, y - 1.4, b.z0 + 0.6, 0.1)), [0.86, 0.78, 0.62]), K.p(J(K.turned(x, y - 0.05, z, [[13, 0], [13, 0.12], [11.6, 0.12], [11.6, 0]], { sides: 26, cap: false }), K.bx(x - 8, y, z - 2.4, x + 8, y + 0.1, z + 2.4, 0), K.turned(x, y, z + 6, [[2.6, 0], [2.6, 0.1]], { sides: 14 }), K.turned(x - 5, y, z - 6, [[1.8, 0], [1.8, 0.1]], { sides: 12 }), K.turned(x + 4.6, y, z - 6.6, [[2, 0], [2, 0.1]], { sides: 12 })), [0.74, 0.12, 0.08])] }); };
  // a gamer's chair, facing -z: (x, z) its column; its boxes are the den's (and the kingdom's, moved), the hoodie hung over its front stays
  K.gamer = (x, z) => {
    const at = (x0, y0, z0, x1, y1, z1) => [x0 + x - 150, y0, z0 + z - 125, x1 + x - 150, y1, z1 + z - 125], BLK = [0.09, 0.09, 0.10], RED = [0.80, 0.10, 0.09], GR = [0.20, 0.20, 0.22];
    const leg = J(M.warp(M.move(M.box(5.6, 3.4, 27, 0.8), 0, 5.4, -15), q => { if (q[2] < -14) { q[0] *= 0.7; q[1] -= (-14 - q[2]) * 0.07; } })), cast = J(...[-1, 1].map(s => M.move(M.turn(M.lathe([[1, -0.7], [2, -0.5], [2, 0.5], [1, 0.7]], { sides: 12 }), 0, 0, PI / 2), s * 1.2, 2, -26)), M.move(M.box(1.4, 3, 1.4, 0.3), 0, 3.4, -26)), T = v => M.move(v, x, 0, z);
    K.skin({ hide: [at(122, 0, 97, 178, 7, 153), at(146, 7, 121, 154, 44, 129), at(120, 44, 96, 180, 56, 152), at(122, 50, 152, 178, 150, 162), at(128, 70, 151, 172, 148, 152), at(136, 126, 147.4, 164, 140, 151), at(120, 56, 120, 124, 70, 128), at(176, 56, 120, 180, 70, 128), at(118, 70, 104, 126, 74, 140), at(174, 70, 104, 182, 74, 140)], parts: [
      K.p(J(T(K.ring(leg, 5, 0)), T(K.turned(0, 0, 0, [[5, 3], [5, 7], [3.6, 9], [3.6, 24], [3.9, 24.6], [3.9, 26], [2.6, 26.4]], { sides: 16 })), T(K.bx(-13, 40, -13, 13, 44.4, 13, 1))), GR), K.p(T(K.ring(cast, 5, 0)), BLK), K.p(T(K.cyl(0, 0, 2.2, 26, 41)), [0.80, 0.82, 0.84], K.METAL),
      // the seat with its raised sides, the back with its wings and shoulder holes, the pillows
      K.p(T(J(K.pad(-21, 44, -29, 21, 55.6, 27, { square: 6, around: 20 }), ...[-1, 1].map(s => K.pad(s < 0 ? -30 : 19, 44, -28, s < 0 ? -19 : 30, 58.4, 27, { square: 5 })), M.move(M.turn(M.warp(K.pad(-20, 0, -4.6, 20, 97, 4.6, { square: 6, around: 20, along: 12 }), q => { const t = q[1] / 97; q[0] *= t > 0.8 ? 1 - (t - 0.8) * 1.7 : 1; }), 0, -0.04, 0), 0, 53, 31), ...[-1, 1].map(s => M.move(M.turn(M.warp(K.pad(-5, 0, -5, 5, 74, 5, { square: 4 }), q => { const t = q[1] / 74; q[0] += s * (t < 0.55 ? 0 : -6 * (t - 0.55)) + s * 4 * Math.sin(PI * Math.min(1, t * 1.1)); q[2] -= 3; }), 0, -0.04, 0), s * 21, 60, 31)))), BLK, K.CLOTH),
      K.p(T(J(...[-1, 1].map(s => K.bx(s < 0 ? -13 : 10, 70, 24.8, s < 0 ? -10 : 13, 142, 27.4, 0.6)), ...[-1, 1].map(s => K.bx(s < 0 ? -15 : 12.4, 55, -27, s < 0 ? -12.4 : 15, 56, 24, 0.4)), K.pad(-14, 126, 21, 14, 140, 28, { square: 4 }), K.pad(-15, 62, 20, 15, 78, 29, { square: 4 }))), RED, K.CLOTH),
      // the arms, and the lift's lever under the seat on his right
      K.p(T(J(...[-1, 1].map(s => J(K.bx(s * 28 - 2, 46, -4, s * 28 + 2, 70.4, 4, 0.7), K.pad(s * 28 - 4.2, 69.6, -21, s * 28 + 4.2, 74.4, 15, { square: 5 }))))), GR), K.p(T(J(K.pipe([[8, 42, -4], [26, 41.4, -8], [33, 40.6, -9]], 0.7))), [0.80, 0.82, 0.84], K.METAL), K.p(T(K.bx(31.4, 39.6, -12, 39, 41.6, -6, 0.8)), RED)] });
  };
  // an upright vacuum cleaner standing with its head to +z: (x, z) its handle, w wide, the head from z to z1, the bag from y0 to y1, H to the grip
  K.upright = (x, z, w, z1, y0, y1, H, c, bag) => { const h = w / 2; return [
    K.p(J(M.warp(K.bx(x - h, 1, z - 5, x + h, 8.4, z1, 1.6), q => { if (q[2] > z1 - 5 && q[1] > 5) q[1] -= (q[2] - z1 + 5) * 0.6; }), K.pad(x - h * 0.66, 6, z - 7, x + h * 0.66, y0 + 3, z + 7, { square: 4 }), K.bx(x - h * 0.4, y1 - 2, z - 4, x + h * 0.4, y1 + 5, z + 5, 1.2)), c), K.p(J(K.bx(x - h * 0.8, 3, z1 - 1, x + h * 0.8, 5, z1 + 0.5, 0.4), ...[-1, 1].map(s => M.move(M.turn(M.lathe([[3.4, -0.9], [3.8, 0], [3.4, 0.9]], { sides: 14 }), 0, 0, PI / 2), x + s * h * 0.9, 3.8, z - 3)), K.pipe(K.curve([[x, H - 12, z], [x, H - 4, z], [x, H, z + 3], [x, H - 1, z + 7], [x, H - 7, z + 5], [x, H - 11, z]], 4), 1.2), K.bx(x + 1, H - 22, z - 1, x + 2.6, H - 18, z + 1, 0.3)), BLK2), K.p(K.cyl(x, z, 1.2, y1, H - 10), TIN, K.METAL), K.p(M.warp(K.pad(x - h * 0.62, y0, z - 6, x + h * 0.62, y1, z + 9, { square: 3, lump: 0.03, around: 18, along: 12 }), q => { const t = (q[1] - y0) / (y1 - y0); if (t > 0.6) q[0] = x + (q[0] - x) * (1 - (t - 0.6) * 0.7); }), bag, K.CLOTH), K.p(M.move(M.ellipsoid(2.2, 1.2, 0.8), x, 6.4, z1 - 1.4), [1.0, 0.9, 0.6])]; };
  // a bottle standing at the origin: r, h to its cap
  K.bottle = (r, h, c, cap, label) => [K.p(M.lathe([[r * 0.8, 0], [r, h * 0.03], [r, h * 0.62], [r * 0.9, h * 0.7], [r * 0.4, h * 0.87], [r * 0.36, h * 0.92]], { sides: 18 }), c), K.p(M.lathe([[r * 0.44, h * 0.92], [r * 0.44, h], [r * 0.38, h]], { sides: 12 }), cap), label && K.p(M.lathe([[r * 1.02, h * 0.28], [r * 1.02, h * 0.5]], { sides: 18, cap: false }), label)];
  // shared by the rooms with the rubbish: a burrito in its foil along x or z, the bitten end at a1; a bag of crisps; a jumper dropped in a heap
  K.burrito = (ax, a0, a1, cy, c, bite) => { const l = a1 - a0, e = bite ? l - 1 : l, FO = [0.76, 0.77, 0.80], TO = [0.88, 0.76, 0.54]; return K.lay([K.p(M.lathe([[0.6, 0.2], [2.3, 0], [3.3, 1.6], [3.55, 4], [3.4, 7], [3.6, e * 0.6], [3.4, e - 3], [bite ? 3.7 : 2.6, e - (bite ? 0.4 : 0.6)], [bite ? 3.3 : 0.6, e]], { sides: 11 }), FO, K.METAL), K.p(J(...[0.3, 0.55].map(t => M.lathe([[3.52, l * t], [3.72, l * t + 0.5], [3.5, l * t + 1]], { sides: 11, cap: false }))), [0.66, 0.67, 0.70], K.METAL), bite && K.p(M.lathe([[3.1, l - 2], [3.25, l + 1.6], [2.9, l + 3.4], [2.6, l + 2.8]], { sides: 14, cap: false }), TO), bite && K.p(M.move(M.ellipsoid(2.8, 0.9, 2.8), 0, l + 2.5, 0), [0.45, 0.24, 0.12])].filter(Boolean), ax, a0, cy, c); };
  K.heap = (x0, y0, z0, x1, y1, z1, c, seed) => K.p(M.warp(K.pad(x0, y0, z0, x1, y1 + 0.5, z1, { square: 3.6, lump: 0.07, seed: seed || 1, around: 26, along: 18 }), q => { if (q[1] > y0 + (y1 - y0) * 0.5) q[1] += 0.5 * Math.sin(q[0] * 0.7 + q[2] * 0.4) + 0.4 * Math.sin(q[2] * 0.9 - q[0] * 0.3); }), c, K.CLOTH);
  // a chair's gas lift lever and a button's like: parts seen only in a match with things for the Use key, while the thing `name` is there
  K.using = (name, q0) => K.live({ at: q0.at, r: q0.r || 14, far: q0.far || 500, draw(q) { if (window.Use && Use.active && Use.thing(name)) q0.draw(q, Use.on(name) > 0, Use.thing(name)); } });
  K.HERE = () => M4.basis(R.mat(), 0, 0, 0, [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  // a hose's mouth that draws things in while the thing `name` runs (js/usables.js): at, its middle; d [x, z], the way it faces; rim, a mesh
  // round it at the origin facing that way, that glows; far, how far off the dust comes from; floor, the floor's height
  K.suction = q0 => {
    const [ax, ay, az] = q0.at, [dx, dz] = q0.d, far = q0.far || 38, fl = q0.floor || 0, RC = [0, 0, 0], D = [0.85, 0.82, 0.74], C1 = [0, 0, 0], LL = [0, 0, 0];
    K.live({ at: [ax + dx * far * 0.4, ay, az + dz * far * 0.4], r: far * 0.7, far: 400, draw(q) {
      if (!window.Use || !Use.active || !Use.thing(q0.name)) return;
      const on = Use.on(q0.name) > 0, n = on ? 44 : 6, reach = on ? far : far * 0.4, sp = on ? 1.9 : 0.22, len = on ? 1.5 : 0.14, k = on ? 0.75 + 0.25 * Math.sin(time * 12) : 0.4 + 0.2 * Math.sin(time * 2.5);
      if (q0.rim) { RC[0] = k; RC[1] = 0.55 * k; RC[2] = 0.1 * k; q(q0.rim, M4.basis(R.mat(), ax, ay, az, [1, 0, 0], [0, 1, 0], [0, 0, 1]), RC, { glow: true }); }
      for (let i = 0; i < 3; i++) LL[i] = Math.max(0.5, q.lit[i]);
      for (let i = 0; i < n; i++) {      // (each mote comes from its own place in front of the mouth, faster the nearer it is)
        const u = (time * sp + i * 0.618) % 1, a = ((i * 2.399) % 2.2) - 1.1, s = reach * (1 - u) ** 1.7, c = Math.cos(a), w = Math.sin(a), ux = dx * c - dz * w, uz = dz * c + dx * w, b = Math.min(1, u * 5);
        for (let j = 0; j < 3; j++) C1[j] = D[j] * b;
        R.box(ax + ux * (s + 0.5), fl + (ay - fl) * (0.3 + 0.7 * u) + ((i * 0.37) % 1) * (1 - u) * 4.8, az + uz * (s + 0.5), len * (0.3 + u), 0.09, 0.09, ux, uz, C1, 0, LL);
      }
    } });
  };

  // ================= the level's own file, then the round things it has not seen to =================
  // three boxes in a row that make a round thing: the same height (or length), one color, their shares of the square round them those
  // of a level's round()
  const dim = (b, a) => a === 0 ? [b.x0, b.x1] : a === 1 ? [b.y0, b.y1] : [b.z0, b.z1];
  // one round thing in the place of boxes q: along the axis a (0 x, 1 y, 2 z) from l[0] to l[1], its middle at (cu, cv) on the next two axes
  function put(q, a, l, cu, cv, r) {
    const A = q[0], len = l[1] - l[0], can = r > 3 && r < 3.6 && len > 10 && len < 13, R1 = r * 1.04; let parts;
    if (can) parts = a === 1 ? stand(K.can(R1, len, A.color), cv, l[0], cu) : a === 0 ? lay(K.can(R1, len, A.color), 'x', l[0], cu, cv) : lay(K.can(R1, len, A.color), 'z', l[0], cv, cu);
    else parts = [K.p(a === 1 ? K.cyl(cv, cu, R1, l[0], l[1]) : a === 0 ? K.cylX(l[0], l[1], cu, cv, R1) : K.cylZ(l[0], l[1], cu, cv, R1), A.color, A.pat)];
    K.skin({ boxes: q, parts }); K.rounds++;
  }
  // slabs side by side across a circle, each as deep as the circle is there: how many from box i on (0: none)
  function slabs(B, i) {
    const A = B[i], ok = b => b && b.color === A.color && b.pat === A.pat && !b.skin && !b.planes, near = (p, q) => Math.abs(p - q) < 1e-6; if (!ok(A) || A.pat === 4 || A.pat === 5) return 0;
    for (const [u, v, a] of [[0, 2, 1], [2, 1, 0], [0, 1, 2]]) {      // (u: across the slabs, v: their depth, a: along the thing)
      const l = dim(A, a), m = dim(A, v), c = (m[0] + m[1]) / 2; let k = 1;
      while (k < 9 && ok(B[i + k]) && near(dim(B[i + k], u)[0], dim(B[i + k - 1], u)[1]) && near(dim(B[i + k], a)[0], l[0]) && near(dim(B[i + k], a)[1], l[1]) && Math.abs((dim(B[i + k], v)[0] + dim(B[i + k], v)[1]) / 2 - c) < 0.3) k++;
      if (k < 3 || !(k & 1)) continue;
      const q = B.slice(i, i + k), w = q.map(b => dim(b, v)[1] - dim(b, v)[0]), W = dim(q[k - 1], u)[1] - dim(q[0], u)[0], mid = (k - 1) / 2, D = w[mid], r = W / 2, cu = dim(q[0], u)[0] + r;
      if (Math.abs(W - D) > Math.max(1, W * 0.08) || q.some((b, j) => Math.abs(w[j] - w[k - 1 - j]) > 0.6 || (j < mid && w[j] >= w[j + 1]) || Math.abs(w[j] / 2 - Math.sqrt(Math.max(0, r * r - ((dim(b, u)[0] + dim(b, u)[1]) / 2 - cu) ** 2))) > 0.14 * r + 0.3)) continue;
      const mids = [0, 0, 0]; mids[u] = cu; mids[v] = c; put(q, a, l, mids[(a + 1) % 3], mids[(a + 2) % 3], r); return k;
    }
    return 0;
  }
  function rounds() {
    const B = L.boxes;
    for (let i = 0; i + 2 < B.length; i++) {
      const k = slabs(B, i); if (k) { i += k - 1; continue; }
      const q = [B[i], B[i + 1], B[i + 2]], A = q[0]; if (A.planes || A.skin || q.some(b => b.color !== A.color || b.pat !== A.pat || b.skin || b.planes) || A.pat === 4 || A.pat === 5) continue;
      for (const a of [1, 0, 2]) {
        const u = (a + 1) % 3, v = (a + 2) % 3, l = dim(A, a); if (q.some(b => Math.abs(dim(b, a)[0] - l[0]) > 1e-6 || Math.abs(dim(b, a)[1] - l[1]) > 1e-6)) continue;
        const lo = [Math.min(...q.map(b => dim(b, u)[0])), Math.min(...q.map(b => dim(b, v)[0]))], hi = [Math.max(...q.map(b => dim(b, u)[1])), Math.max(...q.map(b => dim(b, v)[1]))], W = hi[0] - lo[0], H = hi[1] - lo[1];
        if (Math.abs(W - H) > 0.02 * W) continue;
        const area = q.reduce((s, b) => s + (dim(b, u)[1] - dim(b, u)[0]) * (dim(b, v)[1] - dim(b, v)[0]), 0) / (W * H); if (Math.abs(area - 0.84) > 0.015) continue;
        put(q, a, l, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, W / 2); i += 2; break;
      }
    }
  }
  if (!L.models || params.has('noprops')) return;      // (?noprops: the boxes as they are, for a before and after)
  try { L.models(K); } catch (e) { oops('models of ' + LEVELNAME, e); }
  rounds();
  if (K.missing.length) console.warn('props: no box in', JSON.stringify(K.missing));
  R.rebuildWorld(true);

  // ================= what moves =================
  const ids = new Map(), O = { tex: 0, tint: null, lit: null, gloss: 0, glow: false, alpha: 1 };
  function q(mesh, m, c, o = {}) {
    let id = ids.get(mesh); if (id === undefined) ids.set(mesh, id = R.addMesh(mesh));
    O.tex = o.pat || 0; O.tint = c; O.lit = o.lit || q.lit; O.gloss = o.gloss || 0; O.glow = !!o.glow; O.alpha = o.alpha === undefined ? 1 : o.alpha; R.mesh(id, m, O);
  }
  on('draw', () => { for (const v of K.lives) if (R.visible(v.at[0], v.at[1], v.at[2], v.r || 20, v.far || 900) || R.casts(v.at[0], v.at[1], v.at[2], v.r || 20)) { q.lit = R.lightAt(v.at[0], v.at[1], v.at[2]); v.draw(q); } });
})();
