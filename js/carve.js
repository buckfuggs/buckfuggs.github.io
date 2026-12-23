// Tiny Bug Hunter — cutting holes in the world, and the plasma cutter that burns them by hand.
// Carve.cut(hole) takes a box-shaped bite out of everything that can be cut (a box's `cut`: 1 soft, 2 wood): each box the hole
// meets is swapped for up to six pieces around it. A piece carries `src`, the baked box it came from, so the renderer keeps the
// old light on its old faces. Material is only ever taken away, so nobody can be walled in. DEV.md has the contract.
(function () {
  'use strict';
  const THIN = 0.25;                                    // a leftover thinner than this goes with the hole
  const EPS = 1e-6;
  const REACH = 16, WIDE = 8, HIGH = 9, DEEP = 14;      // the cutter: its reach from the eye, and its hole (WIDE x HIGH into a wall, WIDE x WIDE into a floor or ceiling)
  const SOFT = 0.45, HARD = 1.3, BURN = 1 / 6;          // seconds to burn through soft stuff and through wood; seconds between the points of harm a bug in the flame takes
  const LO = ['x0', 'y0', 'z0'], HI = ['x1', 'y1', 'z1'];
  const ORDERS = [[1, 0, 2], [1, 2, 0], [0, 1, 2], [0, 2, 1], [2, 1, 0], [2, 0, 1]], XYZ = ORDERS[2];
  const rooms = L.rooms || [];
  const holes = [];                 // every hole cut so far
  const orig = [];                  // the level's own boxes that have been cut up (out of the world until restore)
  const pieces = new Set();         // what stands in their place
  let version = 0;                  // goes up whenever boxes change: anything worked out before is stale

  const canCut = b => { const c = b ? b.cut : 0; return c >= 2 ? 2 : c > 0 ? 1 : 0; };
  const arr = b => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1];
  const hits = (b, h) => b.x0 < h[3] - EPS && h[0] < b.x1 - EPS && b.y0 < h[4] - EPS && h[1] < b.y1 - EPS && b.z0 < h[5] - EPS && h[2] < b.z1 - EPS;
  const snd = (name, x, y, z) => { try { Snd.at(name, x, y, z); } catch (e) { oops('carve sound', e); } };
  // Does the hole take a real bite out of the box: on every axis THIN of it or more, or all of it but a leftover too thin to keep?
  // A nick is not worth the pieces it would leave: that box stays whole.
  function bites(b, h) {
    for (let i = 0; i < 3; i++) {
      const lo = b[LO[i]], hi = b[HI[i]], ov = Math.min(hi, h[i + 3]) - Math.max(lo, h[i]);
      if (ov < EPS || (ov < THIN - EPS && (h[i] - lo >= THIN || hi - h[i + 3] >= THIN))) return false;
    }
    return true;
  }

  // The parts of box a around box h (both [x0,y0,z0,x1,y1,z1], overlapping): up to six slabs, sliced off axis by axis in the given
  // order. A slab thinner than `thin` is left out. Returns the area of the faces the slicing made; with out null it only measures.
  function around(a, h, order, thin, out) {
    const lo = [a[0], a[1], a[2]], hi = [a[3], a[4], a[5]];
    let area = 0;
    for (let k = 0; k < 3; k++) {
      const i = order[k], face = (hi[(i + 1) % 3] - lo[(i + 1) % 3]) * (hi[(i + 2) % 3] - lo[(i + 2) % 3]);
      if (h[i] > lo[i]) {
        if (h[i] - lo[i] >= thin) { area += face; if (out) { const q = lo.concat(hi); q[i + 3] = h[i]; out.push(q); } }
        lo[i] = h[i];
      }
      if (h[i + 3] < hi[i]) {
        if (hi[i] - h[i + 3] >= thin) { area += face; if (out) { const q = lo.concat(hi); q[i] = h[i + 3]; out.push(q); } }
        hi[i] = h[i + 3];
      }
    }
    return area;
  }
  // the parts of a box that none of the boxes in the list covers
  function outside(box, list) {
    let left = [box];
    for (let n = 0; n < list.length && left.length; n++) {
      const r = list[n], next = [];
      for (const f of left) {
        if (f[0] < r[3] - EPS && r[0] < f[3] - EPS && f[1] < r[4] - EPS && r[1] < f[4] - EPS && f[2] < r[5] - EPS && r[2] < f[5] - EPS) around(f, r, XYZ, EPS, next);
        else next.push(f);
      }
      left = next;
    }
    return left;
  }
  // Would this hole let the nothing outside the level in? It may touch the edge of the rooms only where something solid stands behind.
  // (That solid stuff stays for good: no hole reaches out of the rooms.)
  function sealed(h) {
    for (let i = 0; i < 6; i++) {
      const o = h.slice(), k = i % 3;
      if (i < 3) { o[k + 3] = h[k]; o[k] = h[k] - 0.1; } else { o[k] = h[k + 3]; o[k + 3] = h[k + 3] + 0.1; }
      const open = outside(o, rooms);
      if (!open.length) continue;
      const walls = nearQ(o[0], o[1], o[2], o[3], o[4], o[5]).map(arr);
      for (const f of open) if (outside(f, walls).length) return false;
    }
    return true;
  }
  // What a hole would cut: the boxes, or null when that is nothing or the hole may not be made (it leaves the rooms, or opens the
  // outside). Widens h, in place, over any leftover that would be too thin to keep: so no piece is ever a sliver.
  function plan(h, force) {
    const all = L.boxes;
    let list;
    for (let grew = true; grew;) {                      // a wider hole may meet more boxes: look again until it stays as it is
      list = []; grew = false;
      const q = nearQ(h[0], h[1], h[2], h[3], h[4], h[5]);
      for (let i = 0; i < q.length; i++) if ((force || canCut(q[i])) && bites(q[i], h)) list.push(q[i]);
      for (let i = 0; i < all.length; i++) { const b = all[i]; if (b.mat === 'D' && canCut(b) && bites(b, h)) list.push(b); }     // things that are only looks go too
      for (const b of list) for (let i = 0; i < 3; i++) {
        const lo = b[LO[i]], hi = b[HI[i]];
        if (lo < h[i] && h[i] - lo < THIN) { h[i] = lo; grew = true; }
        if (hi > h[i + 3] && hi - h[i + 3] < THIN) { h[i + 3] = hi; grew = true; }
      }
    }
    if (!list.length || (rooms.length && (outside(h, rooms).length || !sealed(h)))) return null;
    return list;
  }

  function piece(b, q) {
    const n = { x0: q[0], y0: q[1], z0: q[2], x1: q[3], y1: q[4], z1: q[5], mat: b.mat, color: b.color, pat: b.pat, cut: b.cut, src: b.src || b };
    if (b.launch) n.launch = b.launch;
    if (b.planes) n.planes = b.planes;          // a piece of a slope is that slope cut down (planes lie where they are, so it keeps them as they are)
    pieces.add(addBox(n));
    return n;
  }
  // Two pieces of one box that meet on a whole face make one box again: fewer boxes and no seam. Returns the joined piece, or null.
  function join(q) {
    if (q.mat === 'D') return null;
    const near = nearQ(q.x0 - 0.01, q.y0 - 0.01, q.z0 - 0.01, q.x1 + 0.01, q.y1 + 0.01, q.z1 + 0.01);
    for (let n = 0; n < near.length; n++) {
      const o = near[n];
      if (o === q || o.src !== q.src) continue;
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3, k = (i + 2) % 3;
        if (o[LO[j]] !== q[LO[j]] || o[HI[j]] !== q[HI[j]] || o[LO[k]] !== q[LO[k]] || o[HI[k]] !== q[HI[k]] || (o[LO[i]] !== q[HI[i]] && o[HI[i]] !== q[LO[i]])) continue;
        const m = arr(q); m[i] = Math.min(q[LO[i]], o[LO[i]]); m[i + 3] = Math.max(q[HI[i]], o[HI[i]]);
        removeBox(q); removeBox(o); pieces.delete(q); pieces.delete(o);
        return piece(q, m);
      }
    }
    return null;
  }

  // cut(hole, opts) -> how many boxes it changed (0: nothing there to cut, or refused). hole: [x0,y0,z0,x1,y1,z1].
  // opts.force cuts what cannot be cut (for tests); opts.quiet leaves out the debris, the sound and the noise.
  function cut(hole, opts) {
    if (!hole || hole.length < 6) return 0;
    const h = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 3; i++) { h[i] = Math.min(hole[i], hole[i + 3]); h[i + 3] = Math.max(hole[i], hole[i + 3]); }
    if (!(h[3] - h[0] > EPS && h[4] - h[1] > EPS && h[5] - h[2] > EPS)) return 0;
    const list = plan(h, !!(opts && opts.force));
    if (!list) return 0;
    const made = [];
    for (const b of list) {
      // slice in the order that leaves the least seam between the pieces
      const a = arr(b), out = [];
      let best = ORDERS[0], least = Infinity;
      for (const o of ORDERS) { const s = around(a, h, o, THIN, null); if (s < least) { least = s; best = o; } }
      around(a, h, best, THIN, out);
      removeBox(b);
      if (b.src) pieces.delete(b); else orig.push(b);
      for (const q of out) made.push(piece(b, q));
    }
    for (const q of made) if (pieces.has(q)) for (let m = join(q); m; m = join(m));
    holes.push(h); version++;
    R.rebuildWorld();
    fire('world', h);
    if (!(opts && opts.quiet)) {
      const cx = (h[0] + h[3]) / 2, cy = (h[1] + h[4]) / 2, cz = (h[2] + h[5]) / 2, n = Math.min(list.length, 5);
      for (let i = 0; i < n; i++) {                  // chips of what was cut, from where it was
        const b = list[i], at = j => { const lo = Math.max(h[j], b[LO[j]]), hi = Math.min(h[j + 3], b[HI[j]]); return lo + (hi - lo) * Math.random(); };
        for (let k = 0; k < 3; k++) puff(at(0), at(1), at(2), Math.ceil(10 / n), b.color, 24, 0.9, 140, 0.7);
      }
      puff(cx, cy, cz, 8, EMBER, 32, 0.5, 60, 0.3);
      snd('cutdone', cx, cy, cz);
      fire('noise', cx, cy, cz, 0.8, 'cutter');
    }
    return list.length;
  }

  // holes that touch or nearly touch, as one box each: fewer 'world' calls when a whole burrow is put back
  function regions(list) {
    const out = list.map(h => h.slice());
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < out.length; i++) for (let j = out.length - 1; j > i; j--) {
        const a = out[i], b = out[j];
        if (a[0] > b[3] + 8 || b[0] > a[3] + 8 || a[1] > b[4] + 8 || b[1] > a[4] + 8 || a[2] > b[5] + 8 || b[2] > a[5] + 8) continue;
        for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], b[k]); a[k + 3] = Math.max(a[k + 3], b[k + 3]); }
        out.splice(j, 1); again = true;
      }
    }
    return out;
  }
  // restore() -> how many of the level's boxes it put back. The world is whole again, in the order it was built in.
  // (It may put a wall back around whoever stands in a hole: it is meant for the moment a level starts over.)
  function restore() {
    if (!orig.length && !pieces.size) return 0;
    for (const q of pieces) removeBox(q);
    pieces.clear();
    for (const b of orig) { const seq = b.seq; addBox(b); b.seq = seq; }      // seq back as it was: it decides which box is bumped into first
    const order = (a, b) => a.seq - b.seq;
    L.boxes.sort(order); solids.sort(order);
    const n = orig.length, was = regions(holes);
    orig.length = 0; holes.length = 0; version++;
    R.rebuildWorld();
    for (const r of was) fire('world', r);
    return n;
  }

  // The hole a cut into a face would make. The face is at f on axis ax and the hole runs in from it (dir +1 or -1) through air and
  // whatever can be cut, as far as `deep`, the first thing that cannot be cut, or the edge of the rooms. Across the face it covers
  // u0..u0+w on axis ua and v0..v0+h on axis va. Null when it cannot even start.
  function bore(ax, dir, f, ua, u0, w, va, v0, h, deep) {
    const hole = [0, 0, 0, 0, 0, 0];
    hole[ua] = u0; hole[ua + 3] = u0 + w; hole[va] = v0; hole[va + 3] = v0 + h;
    let far = f + dir * deep;
    const whole = dir > 0 ? Math.floor(far + EPS) : Math.ceil(far - EPS);
    if ((whole - f) * dir > 1) far = whole;             // the far end on a whole centimetre, like the sides
    const set = () => { hole[ax] = Math.min(f, far); hole[ax + 3] = Math.max(f, far); };
    set();
    const q = nearQ(hole[0], hole[1], hole[2], hole[3], hole[4], hole[5]);
    for (let i = 0; i < q.length; i++) {
      const b = q[i];
      if (!canCut(b) && hits(b, hole)) far = dir > 0 ? Math.min(far, Math.max(b[LO[ax]], f)) : Math.max(far, Math.min(b[HI[ax]], f));
    }
    if ((far - f) * dir < EPS) return null;
    set();
    if (rooms.length && outside(hole, rooms).length) {
      const edges = [];
      for (const r of rooms) for (const e of [r[ax], r[ax + 3]]) if ((e - f) * dir > EPS && (far - e) * dir > EPS) edges.push(e);
      edges.sort((a, b) => (b - a) * dir);
      far = f;
      for (const e of edges) { far = e; set(); if (!outside(hole, rooms).length) break; far = f; }
      if (far === f) return null;
    }
    return hole;
  }
  // places to try for a hole, as shifts across the face from where it was asked for, nearest first: it slides aside rather than fail
  const shiftSets = {};
  function shifts(w, h) {
    const key = w + 'x' + h;
    if (!shiftSets[key]) {
      const a = [], mu = Math.min(4, Math.floor(w / 2)), mv = Math.min(4, Math.floor(h / 2));
      for (let du = -mu; du <= mu; du++) for (let dv = -mv; dv <= mv; dv++) a.push([du, dv]);
      shiftSets[key] = a.sort((s, t) => s[0] * s[0] + s[1] * s[1] - t[0] * t[0] - t[1] * t[1]);
    }
    return shiftSets[key];
  }
  // The hole for a cut into a face at (x,y,z): { hole, hard: wood in it, ax, dir } or null if nothing can be cut there. ax is the
  // face's axis and s the way it points; the hole is w across and h up the face (on a floor or ceiling: w along x, h along z),
  // centred on the point, its sides on whole centimetres. The last answer is kept: the cutter asks every frame.
  let memoKey = '', memo = null;
  function find(x, y, z, ax, s, w, h, deep) {
    const c = [x, y, z], ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1, dir = s > 0 ? -1 : 1;
    const f = Math.round(c[ax] * 100) / 100, u0 = Math.round(c[ua] - w / 2), v0 = Math.round(c[va] - h / 2);
    const key = [version, ax, dir, f, u0, v0, w, h, deep].join();
    if (key === memoKey) return memo;
    memoKey = key; memo = null;
    // boring on from the end of an earlier hole of the same size, nearly in line: line up with it, so a tunnel comes out straight
    let first = null;
    for (let i = holes.length - 1; i >= 0 && i >= holes.length - 24 && !first; i--) {
      const g = holes[i];
      if (Math.abs((dir > 0 ? g[ax + 3] : g[ax]) - f) < 0.3 && Math.abs(g[ua + 3] - g[ua] - w) < 0.6 && Math.abs(g[va + 3] - g[va] - h) < 0.6 && Math.abs(g[ua] - u0) < 3.4 && Math.abs(g[va] - v0) < 3.4) first = [Math.round(g[ua]) - u0, Math.round(g[va]) - v0];
    }
    const sh = shifts(w, h);
    for (let n = first ? -1 : 0; n < sh.length && !memo; n++) {
      const d = n < 0 ? first : sh[n], hole = bore(ax, dir, f, ua, u0 + d[0], w, va, v0 + d[1], h, deep), list = hole && plan(hole, false);
      if (list) memo = { hole, hard: list.some(b => canCut(b) === 2), ax, dir };
    }
    return memo;
  }

  Object.assign(Carve, {
    holes,              // the holes cut so far, [x0,y0,z0,x1,y1,z1] each
    ring: 0,            // how full the cutter's ring is, 0..1
    canCut,             // canCut(box) -> 0 no, 1 soft, 2 wood (the stuff only: where it stands may still forbid a hole)
    cut, restore,
    // holeAt(x, y, z, ax, s, w, h, depth) -> the hole for a cut into the face at that point (ax: the face's axis, s: the way it
    // points, as raycast gives them), or null if nothing can be cut there. Hand it to Carve.cut.
    holeAt(x, y, z, ax, s, w, h, depth) { const t = find(x, y, z, ax, s, w, h, depth); return t ? t.hole.slice() : null; }
  });

  // ================= the plasma cutter =================
  const HELP = ['PLASMA CUTTER', 'Hold fire on plaster, cardboard or wood. A full ring burns a hole. Keep walking to bore a tunnel.'];
  const NOPE = ['TOO TOUGH TO CUT', 'Metal, tile, glass and the outer walls will not burn. Plaster, cardboard and wood will.'];
  const SPARK = [1, 0.75, 0.3], EMBER = [1, 0.5, 0.15], DULL = [0.55, 0.55, 0.6], GLOW = [1, 0.5, 0.12], DIM = [0.5, 0.26, 0.08], CORE = [1, 0.95, 0.75];
  let ring = 0;           // how far the cut in hand has got, 0..1
  let hot = false;        // fire is held
  let aim = null;         // what the cutter would cut now (from find), or null
  let spot = null;        // where the flame lands, just off the surface, when something is in reach
  let no = 0, stuck = 0;  // the red mark's time left; how long fire has been held on something that will not cut
  let tick = 0, scorch = 0, seen = -9, told = false, toldNo = false;

  // every bug the flame reaches loses a point of health
  function burn(ctx, reach) {
    const es = enemies, d = ctx.look, o = [ctx.ex, ctx.ey, ctx.ez];
    for (let n = 0; n < es.length; n++) {
      const e = es[n];
      if (e.dead) continue;
      const m = mid(e), half = [e.r + 1, e.h / 2 + 1, e.r + 1];
      let t0 = 0, t1 = reach;
      for (let i = 0; i < 3; i++) {
        const lo = m[i] - half[i] - o[i], hi = m[i] + half[i] - o[i];
        if (Math.abs(d[i]) < 1e-9) { if (lo > 0 || hi < 0) t1 = -1; }
        else { const ta = lo / d[i], tb = hi / d[i]; t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb)); }
      }
      if (t0 <= t1) { Hit.by = 'cutter'; dmgEnemy(e, 1); }
    }
  }
  // the height a doorway starts at: the feet, or in the middle of a hop the floor they will come down on
  function sill() {
    if (p.onGround || p.jetting || p.cling || p.hook) return p.y;
    const g = raycast(p.x, p.y + 0.2, p.z, 0, -1, 0, 15);
    return g && g.ax === 1 ? p.y + 0.2 - g.t : p.y;
  }
  WEAPONS.cutter = {
    name: 'Plasma Cutter', cd: 0.2, color: [1, 0.6, 0.2],
    custom(dt, ctx) {
      if (!told) { told = true; say(HELP[0], HELP[1]); }
      if (time - seen > 0.3) ring = 0;                  // it was put away in between
      seen = time; hot = !!K.fire; no -= dt; aim = spot = null;
      const a = ctx.aimHit, d = ctx.look;
      if (a && a.ax >= 0 && a.t <= REACH) {
        const x = ctx.ex + d[0] * a.t, y = ctx.ey + d[1] * a.t, z = ctx.ez + d[2] * a.t, wall = a.ax !== 1;
        spot = [x, y, z]; spot[a.ax] += a.s * 0.3;
        // a wall, aimed at no higher than the hole is tall: a doorway from the feet up, to walk through. Anything else: a hole around the spot.
        if (canCut(a.b)) aim = find(x, wall && y > p.y - 0.01 && y <= p.y + HIGH ? Math.floor(sill() + 0.01) + HIGH / 2 : y, z, a.ax, a.s, WIDE, wall ? HIGH : WIDE, DEEP);
      }
      if (hot && (scorch += dt) >= BURN) { scorch -= BURN; burn(ctx, a && a.t < REACH ? a.t : REACH); }
      if (hot && aim) {
        stuck = 0; ring += dt / (aim.hard ? HARD : SOFT);
        puff(spot[0], spot[1], spot[2], 2, SPARK, 34, 0.3, 150, 0.22);
        if ((tick -= dt) <= 0) { tick = 0.1; snd('cut', spot[0], spot[1], spot[2]); }
        if (ring >= 1) { ring = 0; cut(aim.hole); aim = null; }
      } else {
        ring = Math.max(0, ring - dt * 2.5);
        if (hot && spot) {                              // on something that will not cut: a dull spark and the red mark
          no = 0.25;
          if ((tick -= dt) <= 0) { tick = 0.16; puff(spot[0], spot[1], spot[2], 1, DULL, 9, 0.2, 60, 0.18); sfx(95, 0.03, 'square', 0.012); }
          if ((stuck += dt) > 0.4 && !toldNo) { toldNo = true; say(NOPE[0], NOPE[1], 5); }
        } else stuck = 0;
      }
      Carve.ring = ring;
    }
  };
  PICKUP_TEXT.cutter = HELP; PICK_COLOR.cutter = WEAPONS.cutter.color;

  const inHand = () => state === 'play' && p.weapons[p.wi] === 'cutter' && time - seen < 0.1;
  // the outline of the hole to come, on the surface: dim while only aiming, glowing while it burns, white-hot as far round as the ring is full
  on('draw', () => {
    if (!inHand()) return;
    if (aim) {
      const h = aim.hole, ax = aim.ax, ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1, c = [0, 0, 0], hs = [0, 0, 0];
      const face = aim.dir > 0 ? h[ax] : h[ax + 3];
      const strip = (u0, v0, u1, v1, col, lift, wide) => {
        c[ax] = face - aim.dir * lift; c[ua] = (u0 + u1) / 2; c[va] = (v0 + v1) / 2; hs[ax] = 0.02; hs[ua] = Math.abs(u1 - u0) / 2 + wide; hs[va] = Math.abs(v1 - v0) / 2 + wide;
        R.box(c[0], c[1], c[2], hs[0], hs[1], hs[2], 1, 0, col, 4);
      };
      let run = hot ? ring * 2 * (h[ua + 3] - h[ua] + h[va + 3] - h[va]) : 0;
      for (const [u0, v0, u1, v1] of [[h[ua], h[va], h[ua + 3], h[va]], [h[ua + 3], h[va], h[ua + 3], h[va + 3]], [h[ua + 3], h[va + 3], h[ua], h[va + 3]], [h[ua], h[va + 3], h[ua], h[va]]]) {
        const len = Math.abs(u1 - u0) + Math.abs(v1 - v0), k = clamp(run / len, 0, 1);
        run -= len;
        strip(u0, v0, u1, v1, hot ? GLOW : DIM, 0.05, 0.06);
        if (k > 0) strip(u0, v0, u0 + (u1 - u0) * k, v0 + (v1 - v0) * k, CORE, 0.08, 0.09);
      }
    }
    if (hot) {                                          // the flame, from the tool to where it lands
      const cm = R.cam, E = cm.E, F = cm.F, Rt = cm.R, U = cm.U;
      for (let i = 0; i < 14; i++) {
        const k = i / 13, s = (0.11 - 0.07 * k) * (0.8 + 0.2 * Math.sin(time * 70 + i * 2.1)), q = [0, 0, 0];
        for (let j = 0; j < 3; j++) { const m = E[j] + Rt[j] * 0.75 - U[j] * 0.58 + F[j] * 2.6; q[j] = m + ((spot ? spot[j] : E[j] + F[j] * REACH) - m) * k; }
        R.box(q[0], q[1], q[2], s, s, s, 1, 0, k < 0.35 ? CORE : GLOW, 4);
      }
      if (spot) R.box(spot[0], spot[1], spot[2], 0.2, 0.2, 0.2, 1, 0, aim ? CORE : DULL, 4);
    }
  });
  // the ring round the crosshair: faint when the thing aimed at can be cut, filling while it burns, struck through in red when it cannot
  on('hud', (c, w, h) => {
    if (!inHand()) return;
    const cx = w / 2, cy = h / 2;
    c.save();
    if (aim) { c.strokeStyle = 'rgba(255,170,70,0.3)'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 20, 0, 6.2832); c.stroke(); }
    if (ring > 0) { c.strokeStyle = '#ffb347'; c.lineWidth = 4; c.beginPath(); c.arc(cx, cy, 20, -1.5708, -1.5708 + ring * 6.2832); c.stroke(); }
    if (no > 0) { c.strokeStyle = '#f33'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 20, 0, 6.2832); c.moveTo(cx - 14, cy - 14); c.lineTo(cx + 14, cy + 14); c.stroke(); }
    c.restore();
  });

  on('world', () => { version++; });
  // ?cut=x0,y0,z0,x1,y1,z1;... cuts those holes whenever the level starts (for pictures)
  const preset = (params.get('cut') || '').split(';').map(s => s.split(',').map(Number)).filter(h => h.length === 6 && h.every(isFinite));
  on('reset', () => {
    restore(); ring = Carve.ring = 0; aim = spot = null; seen = -9;
    for (const h of preset) cut(h, { quiet: true });
  });
})();
