// Tiny Bug Hunter — MeshKit: meshes built from code, for the modelled bugs, the weapons and the pickups.
// Pure maths: no drawing, no page, none of the game's globals (the lightmap baker loads this file too, in Node).
//
// A MESH is a Float32Array, 8 numbers a corner: position x y z, normal x y z, texture spot u v. Three corners make a
// triangle, counter-clockwise seen from outside. Build it once, when the file loads, hand it to R.addMesh, and draw
// it with R.mesh. Every function here returns a NEW mesh and leaves the ones it was given alone.
//
// SPACE: centimetres; x right, y up, z back. A model faces -z (nose at the low z end) and stands with its feet at
// y = 0. Angles are radians, and mean the same as in Rig.at: yaw turns the nose to the right, pitch lifts it, roll
// dips the right side. A point is [x, y, z]. o is always an optional bag of settings.
//
// DETAIL: round shapes come coarse with { lo: true } (for the far-away version of a model, and for small parts) and
// finer without. `around`, `along`, `sides`, `sub` set the counts yourself. Keep a part in the hundreds of triangles:
// MeshKit.tris(mesh) counts them.
//
// TEXTURE SPOTS (u, v), each 0..1 across the texture. For everything round, u runs round the shape and v along it:
//   shapes that lie along z (ellipsoid, loft, capsule, cone, lathe with axis 'z'):
//       u = 0 under the belly, 0.25 the right flank (+x), 0.5 the middle of the back, 0.75 the left flank;
//       v = 0 at the front end (the first section given), 1 at the back end. So a band painted at v 0.3..0.4 is a
//       ring round the body a third of the way back, and a stripe at u = 0.5 runs down the spine.
//   lathe (upright, round the y axis): u = 0 at the back (+z), 0.25 right, 0.5 front (-z); v = 0 at the start of the
//       outline, 1 at its end, by distance along it. A label painted round u = 0.5 faces forward and reads properly.
//   tube: u = 0.5 on the side that faces o.up (straight up unless told), v by distance along the path.
//   box: each face shows the texture flat on, o.rep centimetres to one copy (the biggest side unless told).
//   panel, extrude: seen from above, u across x, v across z, the outline's own box filling 0..1.
// MeshKit.cell squeezes a mesh's spots into one square of a texture that holds several pictures (an atlas);
// MeshKit.uvFlat throws the spots straight onto the mesh from above, the side or the front.
//
// SHAPES
//   ellipsoid(rx, ry, rz, o)     a ball or egg at the origin, half sizes rx (across), ry (up), rz (along z).
//                                o: { around: 12, along: 6, arc }
//   capsule(r, len, o)           a rod with round ends lying along z, len long over all, middle at the origin.
//                                o: { r1: radius of the back end, oval, around }
//   loft(sections, o)            a body along z from its cross-sections, front to back. A section is
//                                [z, half width, height above the middle, depth below it, the middle's y, the middle's x, hard]
//                                (depth, y, x and hard may be left off: depth = height). All sizes 0 at an end makes
//                                a rounded tip; otherwise the end gets a flat lid (o.cap: false leaves it open).
//                                hard: true puts a hard edge at that section.
//                                o: { around: 12, sub: 2 (rows put between sections, on a smooth curve that never
//                                bulges past the sizes given; 1 = none), square: 2 (2 an ellipse, 4 boxy), arc, cap }
//   lathe(outline, o)            an outline [[radius, height], ...] spun round the y axis. List it from the bottom
//                                up, the way the outside runs. Radius 0 at an end closes it; an open end gets a flat
//                                lid unless o.cap is false. Turns in the outline sharper than o.crease (0.5) become
//                                hard edges; gentler ones are smooth. o: { sides: 14, axis: 'z' (spin round z instead:
//                                heights are then z, low z first), sub, crease, cap, flip }
//   tube(path, radius, o)        a pipe along [[x,y,z], ...]. radius: one number, or one per path point (0 at an end
//                                makes a sharp point). o: { sides: 6, sub: 1 (more: the path is rounded off), oval
//                                (thickness towards `up` as a part of its width, 0.5 = flattened), up: [x,y,z],
//                                caps: 2 round (default), 1 flat, 0 open; or [front, back] }
//   cone(r, len, o)              round base r at the origin, point at z = -len (aiming forward). o: { r1: tip radius
//                                (a nozzle), sides: 8, cap }
//   spike(from, to, r, sides)    a thin pointed cone from one point to another: spines, hairs, teeth, claws. sides 3.
//   box(sx, sy, sz, bevel, o)    a box at the origin, full sizes, its edges cut off by bevel. The cut edges shade
//                                as if rounded; o.hard: true gives them flat faces of their own. o: { rep }
//   panel(outline, o)            a flat sheet in the ground plane (y = 0) facing up: [[x, z], ...] round its edge,
//                                dents allowed. o: { double: true (a second face underneath, lit from below), y }
//   extrude(outline, thick, o)   the same outline as a slab, thick centimetres up and down round y = 0: blades,
//                                hooks, jaws. Its rim shades round where the outline turns gently (o.crease 0.7).
// A round shape made with o.arc: [from, to] is an open shell covering only that part of the way round ([0.25, 0.75]
// is the top half, [-0.25, 0.25] the underside): no lids, and its texture runs u = 0..1 from one edge to the other.
//
// PUTTING THEM TOGETHER
//   join(a, b, ...)              one mesh out of several (lists are fine)
//   move(m, x, y, z)             scale(m, sx, sy, sz)   (sy and sz default to sx)
//   turn(m, yaw, pitch, roll)    turned about the origin: roll first, then pitch, then yaw
//   aim(m, from, to, up)         moved to `from` with its nose (-z) pointing at `to` and its top towards up (y)
//   mirror(m)                    the other side: x flipped        both(m)   the mesh and its mirror image, joined
//   transform(m, M)              through a 16-number matrix as M4 makes them
//   warp(m, fn, crease)          fn(p, u, v) may change the point p = [x, y, z] of every corner; then smooth()
//   skew(m, hip, knee, foot)     for a whole leg drawn with ONE R.mesh call: model the leg where it is on the
//                                standing body (thigh hip to knee, shin knee to foot), pass those three points, and
//                                draw the result with Rig.elbow, which bends it at the knee by slanting it.
// LIGHT AND TEXTURE
//   smooth(m, crease)            works the normals out afresh: corners that touch share their light where the
//                                surfaces meet at less than crease (1.2 rad), and get a hard edge where it is more
//   flat(m)                      every triangle flat, all edges hard
//   uv(m, u0, v0, u1, v1)        squeezes the spots into that part of the texture
//   cell(m, col, row, n, pad)    ... into square (col, row) of an n by n atlas, kept pad (0.04 of a square) clear
//                                of its edges so the neighbours do not bleed in. Row 0 is v 0..1/n.
//   uvFlat(m, axis, box)         spots thrown straight on: 'y' from above (u = x, v = z), 'x' from the side (u = z,
//                                v = y), 'z' from the front (u = x, v = y), stretched so the mesh (or box
//                                [u0, v0, u1, v1] in centimetres) fills 0..1
// LOOKING AT ONE
//   tris(m)   bounds(m) -> { min: [x,y,z], max: [x,y,z] }
//   check(m) -> { tris, volume (positive when the triangles face outwards), inward (corners whose normal looks
//                 the wrong way), bad (numbers that are not numbers) }
// FOR LEVELS
//   slope(a, u0, y0, u1, y1, below) -> [nx, ny, nz, d]: a plane for a box's planes (a slope, js/core.js). Seen from the side,
//                 along axis a (0 x, 2 z) the height goes from y0 at u0 to y1 at u1; below: true keeps what is under that
//                 line (a ramp's top), false what is over it (a roof's underside)
(function () {
  'use strict';
  const sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, abs = Math.abs, max = Math.max, min = Math.min, sign = Math.sign, F32 = Float32Array;
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], O = [0, 0, 0];
  const def = (v, d) => v === undefined ? d : v;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const unit = a => { const l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // More points along a run of points (lists of numbers, all the same length): sub - 1 new ones between each two.
  // The first `free` numbers of each (a path's x, y, z) follow a round curve that may swing wide; the rest (sizes)
  // never go past the values given, so nothing bulges or turns inside out.
  function spline(pts, sub, free) {
    const n = pts.length;
    if (sub < 2 || n < 3) return pts;
    const tan = pts.map((p, i) => p.map((v, k) => {
      const a = i ? v - pts[i - 1][k] : pts[1][k] - v, b = i < n - 1 ? pts[i + 1][k] - v : a, m = (a + b) / 2;
      if (k < free) return m;
      if (a * b <= 0) return 0;
      return sign(m) * min(abs(m), 3 * min(abs(a), abs(b)));
    })), out = [];
    for (let i = 0; i < n - 1; i++) for (let s = 0; s < sub; s++) {
      const t = s / sub, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = 3 * t2 - 2 * t3, h3 = t3 - t2;
      out.push(pts[i].map((v, k) => h0 * v + h1 * tan[i][k] + h2 * pts[i + 1][k] + h3 * tan[i + 1][k]));
    }
    out.push(pts[n - 1]);
    return out;
  }

  // ---- the skin: rows of points joined into a surface. Every round shape is made of these. ----
  // One row of m points round a cross-section: c + ex * x + ey * y, where (x, y) goes round a shape w wide each way,
  // t tall above the middle and b deep below it, starting underneath and climbing the +ex side.
  function ring(m, c, ex, ey, w, t, b, o, v, hard) {
    const P = new Float64Array(m * 3), arc = o.arc, a0 = arc ? arc[0] : 0, da = arc ? (arc[1] - a0) / (m - 1) : 1 / m, sq = 2 / (o.square || 2);
    for (let j = 0; j < m; j++) {
      const th = (a0 + da * j - 0.25) * TAU;
      let cs = cos(th), sn = sin(th);
      if (sq !== 1) { cs = sign(cs) * abs(cs) ** sq; sn = sign(sn) * abs(sn) ** sq; }
      const x = w * cs, y = (sn > 0 ? t : b) * sn;
      P[j * 3] = c[0] + ex[0] * x + ey[0] * y; P[j * 3 + 1] = c[1] + ex[1] * x + ey[1] * y; P[j * 3 + 2] = c[2] + ex[2] * x + ey[2] * y;
    }
    return { P, v, hard: !!hard, pole: w < 1e-9 && t < 1e-9 && b < 1e-9 };
  }
  const point = (c, m, v) => ring(m, c, X, Y, 0, 0, 0, {}, v);
  // close an open end with a flat lid
  function lid(rings, m, first) {
    const r = rings[first ? 0 : rings.length - 1], P = r.P, c = [0, 0, 0];
    if (r.pole) return;
    for (let j = 0; j < m * 3; j++) c[j % 3] += P[j] / m;
    r.hard = true;
    if (first) rings.unshift(point(c, m, r.v)); else rings.push(point(c, m, r.v));
  }
  // Rows must follow one another along the shape with their points going round it counter-clockwise as seen looking
  // back from further along (ring() does that when ex, ey and the way along make a right-handed set).
  // Light: a point shares its normal with its neighbours all round, and along the shape too unless its row is hard.
  // A row that is a single point (a pole) gets one normal for the whole tip, or one for each side if it is hard.
  function skin(rings, m, o) {
    const closed = !o.arc, n = rings.length, cols = closed ? m : m - 1, du = 1 / cols, lo = [], hi = [];      // an open shell's texture runs 0..1 from edge to edge
    for (let i = 0; i < n; i++) { lo.push(new Float64Array(m * 3)); hi.push(new Float64Array(m * 3)); }
    for (let i = 0; i < n - 1; i++) {
      const A = rings[i].P, B = rings[i + 1].P, H = hi[i], L = lo[i + 1];
      for (let q = 0; q < cols; q++) {
        const j0 = q * 3, j1 = (q + 1) % m * 3;
        const ex = B[j1] - A[j0], ey = B[j1 + 1] - A[j0 + 1], ez = B[j1 + 2] - A[j0 + 2], fx = B[j0] - A[j1], fy = B[j0 + 1] - A[j1 + 1], fz = B[j0 + 2] - A[j1 + 2];
        const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
        H[j0] += nx; H[j0 + 1] += ny; H[j0 + 2] += nz; H[j1] += nx; H[j1 + 1] += ny; H[j1 + 2] += nz;
        L[j0] += nx; L[j0 + 1] += ny; L[j0 + 2] += nz; L[j1] += nx; L[j1 + 1] += ny; L[j1 + 2] += nz;
      }
    }
    for (let i = 0; i < n; i++) {
      const r = rings[i], L = lo[i], H = hi[i];
      if (!r.hard) {
        for (let k = 0; k < m * 3; k++) L[k] = H[k] = L[k] + H[k];
        if (r.pole) for (let a = 0; a < 3; a++) { let s = 0; for (let j = a; j < m * 3; j += 3) s += L[j]; for (let j = a; j < m * 3; j += 3) L[j] = H[j] = s; }
      }
    }
    const out = new F32((n - 1) * cols * 48);
    let k = 0;
    // one corner: point j of row r, lit by N there (at a hard pole: by the two sides of its sliver, j and j2)
    const put = (r, N, j, u, j2) => {
      const P = r.P;
      let nx = N[j], ny = N[j + 1], nz = N[j + 2];
      if (j2 !== undefined && r.hard) { nx += N[j2]; ny += N[j2 + 1]; nz += N[j2 + 2]; }
      const l = hyp(nx, ny, nz) || 1;
      out[k++] = P[j]; out[k++] = P[j + 1]; out[k++] = P[j + 2]; out[k++] = nx / l; out[k++] = ny / l; out[k++] = nz / l; out[k++] = u; out[k++] = r.v;
    };
    for (let i = 0; i < n - 1; i++) {
      const ra = rings[i], rb = rings[i + 1], H = hi[i], L = lo[i + 1];
      for (let q = 0; q < cols; q++) {
        const j0 = q * 3, j1 = (q + 1) % m * 3, u0 = q * du, u1 = u0 + du, um = u0 + du / 2;
        if (!ra.pole) { put(ra, H, j0, u0); put(ra, H, j1, u1); if (rb.pole) put(rb, L, j1, um, j0); else put(rb, L, j1, u1); }
        if (!rb.pole) { if (ra.pole) put(ra, H, j0, um, j1); else put(ra, H, j0, u0); put(rb, L, j1, u1); put(rb, L, j0, u0); }
      }
    }
    return out.slice(0, k);
  }
  // inside out: every triangle the other way round, its normals too
  function rev(m) {
    const out = new F32(m.length);
    for (let i = 0; i < m.length; i += 8) {
      const c = i / 8 % 3, o = c === 1 ? i + 8 : c === 2 ? i - 8 : i;
      for (let k = 0; k < 8; k++) out[o + k] = k > 2 && k < 6 ? -m[i + k] : m[i + k];
    }
    return out;
  }
  // every corner through a turn-and-stretch (the columns a, b, c) and a move t; normals stay square to their surfaces
  function xf(m, a, b, c, t) {
    const out = new F32(m.length), bc = cross(b, c), ca = cross(c, a), ab = cross(a, b), flip = dot(a, bc) < 0, sg = flip ? -1 : 1;
    for (let i = 0; i < m.length; i += 8) {
      const k = i / 8 % 3, o = !flip ? i : k === 1 ? i + 8 : k === 2 ? i - 8 : i;      // a mirror image: swap two corners to keep it facing out
      const x = m[i], y = m[i + 1], z = m[i + 2], nx = m[i + 3], ny = m[i + 4], nz = m[i + 5];
      const px = (bc[0] * nx + ca[0] * ny + ab[0] * nz) * sg, py = (bc[1] * nx + ca[1] * ny + ab[1] * nz) * sg, pz = (bc[2] * nx + ca[2] * ny + ab[2] * nz) * sg, l = hyp(px, py, pz) || 1;
      out[o] = a[0] * x + b[0] * y + c[0] * z + t[0]; out[o + 1] = a[1] * x + b[1] * y + c[1] * z + t[1]; out[o + 2] = a[2] * x + b[2] * y + c[2] * z + t[2];
      out[o + 3] = px / l; out[o + 4] = py / l; out[o + 5] = pz / l; out[o + 6] = m[i + 6]; out[o + 7] = m[i + 7];
    }
    return out;
  }
  // the three axes of something turned by yaw, pitch and roll (the same turn Rig.at makes)
  function axes(yaw, pitch, roll) {
    const cy = cos(yaw || 0), sy = sin(yaw || 0), cp = cos(pitch || 0), sp = sin(pitch || 0), cr = cos(roll || 0), sr = sin(roll || 0);
    return [[cy * cr + sy * sr * sp, -sr * cp, sy * cr - cy * sr * sp], [cy * sr - sy * cr * sp, cr * cp, sy * sr + cy * cr * sp], [-sy * cp, -sp, cy * cp]];
  }

  const MK = {};

  // ================= shapes =================
  MK.ellipsoid = (rx, ry, rz, o = {}) => {
    ry = def(ry, rx); rz = def(rz, rx);
    const m = o.around || (o.lo ? 6 : 12), n = o.along || (o.lo ? 4 : 6), rings = [];
    for (let k = 0; k <= n; k++) { const s = k % n ? sin(PI * k / n) : 0, c = cos(PI * k / n); rings.push(ring(m, [0, 0, -rz * c], X, Y, rx * s, ry * s, ry * s, o, (1 - c) / 2)); }
    return skin(rings, m, o);
  };

  MK.loft = (secs, o = {}) => {
    const m = o.around || (o.lo ? 6 : 12), sb = o.sub || (o.lo ? 1 : 2);
    const S = spline(secs.map(s => { const t = def(s[2], s[1]); return [s[0], s[1], t, def(s[3], t), s[4] || 0, s[5] || 0]; }), sb, 0);
    const z0 = S[0][0], zl = S[S.length - 1][0] - z0 || 1;
    const rings = S.map((s, i) => ring(m, [s[5], s[4], s[0]], X, Y, max(0, s[1]), max(0, s[2]), max(0, s[3]), o, (s[0] - z0) / zl, i % sb === 0 && secs[i / sb][6]));
    if (!o.arc && o.cap !== false) { lid(rings, m, true); lid(rings, m, false); }
    const mesh = skin(rings, m, o);
    return zl < 0 ? rev(mesh) : mesh;
  };

  MK.lathe = (outline, o = {}) => {
    const m = o.sides || (o.lo ? 8 : 14), crease = def(o.crease, 0.5), p = spline(outline.map(q => [q[0], q[1]]), o.sub || 1, 2).map(q => [max(0, q[0]), q[1]]);
    const len = [0];
    for (let i = 1; i < p.length; i++) len.push(len[i - 1] + hyp(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
    if (!o.arc && o.cap !== false) {                           // lids: they take the texture of the rim they close
      if (p[0][0] > 1e-9) { p.unshift([0, p[0][1]]); len.unshift(0); }
      if (p[p.length - 1][0] > 1e-9) { p.push([0, p[p.length - 1][1]]); len.push(len[len.length - 1]); }
    }
    const n = p.length;
    const rings = p.map((q, i) => {
      let hard = false;
      if (i && i < n - 1) {                                    // a sharp turn in the outline: a hard edge
        let d = abs(Math.atan2(q[1] - p[i - 1][1], q[0] - p[i - 1][0]) - Math.atan2(p[i + 1][1] - q[1], p[i + 1][0] - q[0]));
        if (d > PI) d = TAU - d;
        hard = d > crease;
      } else if (q[0] < 1e-9) { const e = p[i ? i - 1 : 1]; hard = 2 * Math.atan2(abs(e[1] - q[1]), abs(e[0] - q[0])) > crease; }     // a tip: flat or domed is smooth, pointed is sharp
      const v = len[i] / (len[n - 1] || 1);
      return o.axis === 'z' ? ring(m, [0, 0, q[1]], X, Y, q[0], q[0], q[0], o, v, hard) : ring(m, [0, q[1], 0], X, [0, 0, -1], q[0], q[0], q[0], o, v, hard);
    });
    const mesh = skin(rings, m, o);
    return (p[n - 1][1] < p[0][1]) !== !!o.flip ? rev(mesh) : mesh;
  };

  MK.tube = (path, rad, o = {}) => {
    const m = o.sides || (o.lo ? 4 : 6), oval = o.oval || 1, K = o.capRings || (o.lo ? 1 : 2);
    const pts = spline(path.map((p, i) => [p[0], p[1], p[2], typeof rad === 'number' ? rad : rad[i]]), o.sub || 1, 3), n = pts.length, fr = [];
    let N = o.up, len = 0, T;
    for (let i = 0; i < n; i++) {
      const a = pts[max(i - 1, 0)], b = pts[min(i + 1, n - 1)];
      T = unit(sub(b, a));
      if (!N) N = abs(T[1]) > 0.95 ? [0, 0, -1] : Y;
      const d = dot(N, T), N2 = [N[0] - T[0] * d, N[1] - T[1] * d, N[2] - T[2] * d];
      if (hyp(N2[0], N2[1], N2[2]) > 1e-6) N = unit(N2);       // carried along the path, so the pipe does not twist
      if (i) len += hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
      fr.push({ c: pts[i], ex: cross(N, T), ey: N, r: max(0, pts[i][3]), len, T });
    }
    const caps = o.arc ? [0, 0] : o.caps === undefined ? [2, 2] : typeof o.caps === 'number' ? [o.caps, o.caps] : o.caps, sharp = [fr[0].r < 1e-9, fr[n - 1].r < 1e-9];
    // a round end: rows closing in over a quarter turn, out to one radius beyond the end
    const dome = (f, way) => { const list = []; for (let k = 1; k <= K; k++) { const al = PI / 2 * k / K, s = f.r * sin(al) * way; list.push({ c: [f.c[0] + f.T[0] * s, f.c[1] + f.T[1] * s, f.c[2] + f.T[2] * s], ex: f.ex, ey: f.ey, r: k < K ? f.r * cos(al) : 0, len: f.len }); } return list; };
    if (caps[0] === 2 && !sharp[0]) fr.unshift(...dome(fr[0], -1).reverse());
    if (caps[1] === 2 && !sharp[1]) fr.push(...dome(fr[fr.length - 1], 1));
    const rings = fr.map(f => ring(m, f.c, f.ex, f.ey, f.r, f.r * oval, f.r * oval, o, f.len / (len || 1)));
    if (sharp[0]) rings[0].hard = true;
    if (sharp[1]) rings[rings.length - 1].hard = true;
    if (caps[0] === 1) lid(rings, m, true);
    if (caps[1] === 1) lid(rings, m, false);
    return skin(rings, m, o);
  };

  MK.capsule = (r, len, o = {}) => { const r1 = def(o.r1, r); return MK.tube([[0, 0, r - len / 2], [0, 0, len / 2 - r1]], [r, r1], { sides: o.around || (o.lo ? 6 : 10), oval: o.oval, capRings: o.lo ? 1 : 3 }); };
  MK.cone = (r, len, o = {}) => MK.lathe([[o.r1 || 0, -len], [r, 0]], { axis: 'z', sides: o.sides || (o.lo ? 5 : 8), cap: o.cap });
  MK.spike = (from, to, r, sides) => MK.tube([from, to], [r, 0], { sides: sides || 3, caps: 0 });

  MK.box = (sx, sy, sz, bevel, o = {}) => {
    const h = [sx / 2, sy / 2, sz / 2], b = min(bevel || 0, h[0], h[1], h[2]), rep = o.rep || max(sx, sy, sz), out = [];
    // the corner, at the signs s, of the face that looks along axis a; and that face's normal
    const pt = (a, s) => { const p = [s[0] * (h[0] - b), s[1] * (h[1] - b), s[2] * (h[2] - b)]; p[a] = s[a] * h[a]; return p; };
    const nor = (a, s) => { const q = [0, 0, 0]; q[a] = s[a]; return q; };
    // a flat piece through pts (each [face axis, signs]), turned to face `out`
    const piece = (pts, outw) => {
      const P = pts.map(q => pt(q[0], q[1])), flat = o.hard && pts.some(q => q[0] !== pts[0][0]) ? unit(outw) : null;
      if (dot(cross(sub(P[1], P[0]), sub(P[2], P[0])), outw) < 0) { P.reverse(); pts = pts.slice().reverse(); }
      for (let i = 1; i < P.length - 1; i++) for (const j of [0, i, i + 1]) {
        const a = pts[j][0], nn = flat || nor(a, pts[j][1]);
        out.push(P[j][0], P[j][1], P[j][2], nn[0], nn[1], nn[2], P[j][(a + 1) % 3] / rep + 0.5, P[j][(a + 2) % 3] / rep + 0.5);
      }
    };
    const S = [-1, 1];
    for (let a = 0; a < 3; a++) for (const sa of S) {                                    // six faces
      const q = (u, v) => { const s = [0, 0, 0]; s[a] = sa; s[(a + 1) % 3] = u; s[(a + 2) % 3] = v; return [a, s]; };
      piece([q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)], nor(a, q(1, 1)[1]));
    }
    if (b > 0) {
      for (let a = 0; a < 3; a++) { const c = (a + 1) % 3, e = (a + 2) % 3; for (const sa of S) for (const sc of S) {      // twelve cut edges
        const s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[a] = s1[a] = sa; s0[c] = s1[c] = sc; s0[e] = -1; s1[e] = 1;
        piece([[a, s0], [a, s1], [c, s1], [c, s0]], [nor(a, s0)[0] + nor(c, s0)[0], nor(a, s0)[1] + nor(c, s0)[1], nor(a, s0)[2] + nor(c, s0)[2]]);
      } }
      for (const x of S) for (const y of S) for (const z of S) piece([[0, [x, y, z]], [1, [x, y, z]], [2, [x, y, z]]], [x, y, z]);     // eight corners
    }
    return new F32(out);
  };

  // ---- flat outlines ----
  // the outline going round counter-clockwise as seen from above, and its box [x0, z0, x1, z1]
  function round2(outline) {
    let a = 0;
    const P = outline.map(q => [q[0], q[1]]), n = P.length, bx = [1e9, 1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n]; a += q[0] * p[1] - p[0] * q[1]; bx[0] = min(bx[0], p[0]); bx[1] = min(bx[1], p[1]); bx[2] = max(bx[2], p[0]); bx[3] = max(bx[3], p[1]); }
    if (a < 0) P.reverse();
    return [P, bx];
  }
  // cut it into triangles, one ear at a time, so that dents are fine
  function ears(P) {
    const cr = (a, b, c) => (P[b][0] - P[a][0]) * (P[a][1] - P[c][1]) - (P[a][1] - P[b][1]) * (P[c][0] - P[a][0]), id = P.map((_, i) => i), tris = [];
    while (id.length > 3) {
      const L = id.length;
      let cut = 0;
      for (let i = 0; i < L; i++) {
        const a = id[(i + L - 1) % L], b = id[i], c = id[(i + 1) % L];
        if (cr(a, b, c) > 1e-12 && !id.some(q => q !== a && q !== b && q !== c && cr(a, b, q) > 0 && cr(b, c, q) > 0 && cr(c, a, q) > 0)) { cut = i; break; }
      }
      tris.push([id[(cut + L - 1) % L], id[cut], id[(cut + 1) % L]]); id.splice(cut, 1);
    }
    tris.push(id);
    return tris;
  }
  MK.panel = (outline, o = {}) => {
    const [P, bx] = round2(outline), y = o.y || 0, out = [];
    for (const t of ears(P)) for (const i of t) out.push(P[i][0], y, P[i][1], 0, 1, 0, (P[i][0] - bx[0]) / (bx[2] - bx[0] || 1), (P[i][1] - bx[1]) / (bx[3] - bx[1] || 1));
    const top = new F32(out);
    return o.double ? MK.join(top, rev(top)) : top;
  };
  MK.extrude = (outline, thick, o = {}) => {
    const [P, bx] = round2(outline), n = P.length, h = thick / 2, cc = cos(def(o.crease, 0.7)), out = [];
    const put = (p, y, nx, ny, nz) => out.push(p[0], y, p[1], nx, ny, nz, (p[0] - bx[0]) / (bx[2] - bx[0] || 1), (p[1] - bx[1]) / (bx[3] - bx[1] || 1));
    for (const t of ears(P)) { for (const i of t) put(P[i], h, 0, 1, 0); for (const i of [t[0], t[2], t[1]]) put(P[i], -h, 0, -1, 0); }
    // the rim: each edge faces outwards; where the outline turns gently, neighbours share their light
    const en = P.map((p, i) => { const q = P[(i + 1) % n], l = hyp(q[0] - p[0], q[1] - p[1]) || 1; return [(p[1] - q[1]) / l, (q[0] - p[0]) / l]; });
    const blend = (e, f) => { if (e[0] * f[0] + e[1] * f[1] < cc) return e; const l = hyp(e[0] + f[0], e[1] + f[1]) || 1; return [(e[0] + f[0]) / l, (e[1] + f[1]) / l]; };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, na = blend(en[i], en[(i + n - 1) % n]), nb = blend(en[i], en[j]);
      put(P[i], -h, na[0], 0, na[1]); put(P[j], -h, nb[0], 0, nb[1]); put(P[j], h, nb[0], 0, nb[1]);
      put(P[i], -h, na[0], 0, na[1]); put(P[j], h, nb[0], 0, nb[1]); put(P[i], h, na[0], 0, na[1]);
    }
    return new F32(out);
  };

  // ================= putting them together =================
  MK.join = (...list) => {
    const a = list.flat(Infinity).filter(Boolean);
    let n = 0;
    for (const m of a) n += m.length;
    const out = new F32(n);
    n = 0;
    for (const m of a) { out.set(m, n); n += m.length; }
    return out;
  };
  MK.move = (m, x, y, z) => xf(m, X, Y, Z, [x || 0, y || 0, z || 0]);
  MK.scale = (m, sx, sy, sz) => xf(m, [sx, 0, 0], [0, def(sy, sx), 0], [0, 0, def(sz, sx)], O);
  MK.turn = (m, yaw, pitch, roll) => { const a = axes(yaw, pitch, roll); return xf(m, a[0], a[1], a[2], O); };
  MK.aim = (m, from, to, up) => {
    const f = unit(sub(to, from));
    let x = cross(f, up || Y);
    if (hyp(x[0], x[1], x[2]) < 1e-6) x = cross(f, abs(f[0]) > 0.9 ? Z : X);
    x = unit(x);
    return xf(m, x, cross(x, f), [-f[0], -f[1], -f[2]], from);
  };
  MK.mirror = m => xf(m, [-1, 0, 0], Y, Z, O);
  MK.both = m => MK.join(m, MK.mirror(m));
  MK.transform = (m, M) => xf(m, [M[0], M[1], M[2]], [M[4], M[5], M[6]], [M[8], M[9], M[10]], [M[12], M[13], M[14]]);
  MK.skew = (m, hip, knee, foot) => {
    // into a space where the knee is the origin, the hip is one step along x and the foot one step along y: Rig.elbow's
    // matrix puts those steps back wherever the real hip, knee and foot are. Normals go the same way as points, because
    // the drawing code turns them back with the same matrix.
    const a = sub(hip, knee), b = sub(foot, knee), nn = unit(cross(a, b)), bn = cross(b, nn), na = cross(nn, a), ab = cross(a, b), det = dot(a, bn), out = new F32(m.length);
    for (let i = 0; i < m.length; i += 8) {
      const p = [m[i] - knee[0], m[i + 1] - knee[1], m[i + 2] - knee[2]], q = [m[i + 3], m[i + 4], m[i + 5]];
      out[i] = dot(bn, p) / det; out[i + 1] = dot(na, p) / det; out[i + 2] = dot(ab, p) / det;
      out[i + 3] = dot(bn, q) / det; out[i + 4] = dot(na, q) / det; out[i + 5] = dot(ab, q) / det; out[i + 6] = m[i + 6]; out[i + 7] = m[i + 7];
    }
    return out;
  };

  // ================= light and texture =================
  MK.smooth = (m, crease) => {
    const nt = m.length / 24, fn = new Float64Array(nt * 3), ang = new Float64Array(nt * 3), out = new F32(m), at = new Map(), cc = cos(def(crease, 1.2)) - 1e-9;
    const P = c => [m[c * 8], m[c * 8 + 1], m[c * 8 + 2]];
    for (let t = 0; t < nt; t++) {
      const p = [P(t * 3), P(t * 3 + 1), P(t * 3 + 2)], f = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
      fn[t * 3] = f[0]; fn[t * 3 + 1] = f[1]; fn[t * 3 + 2] = f[2];
      for (let k = 0; k < 3; k++) {                             // a triangle counts at a corner by the angle it has there
        ang[t * 3 + k] = Math.acos(max(-1, min(1, dot(unit(sub(p[(k + 1) % 3], p[k])), unit(sub(p[(k + 2) % 3], p[k]))))));
        const key = Math.round(p[k][0] * 2048) + ',' + Math.round(p[k][1] * 2048) + ',' + Math.round(p[k][2] * 2048), a = at.get(key);
        if (a) a.push(t * 3 + k); else at.set(key, [t * 3 + k]);
      }
    }
    for (const list of at.values()) for (const c of list) {
      const t = (c / 3 | 0) * 3;
      let x = 0, y = 0, z = 0;
      for (const d of list) { const s = (d / 3 | 0) * 3; if (fn[t] * fn[s] + fn[t + 1] * fn[s + 1] + fn[t + 2] * fn[s + 2] >= cc) { x += fn[s] * ang[d]; y += fn[s + 1] * ang[d]; z += fn[s + 2] * ang[d]; } }
      const l = hyp(x, y, z) || 1;
      out[c * 8 + 3] = x / l; out[c * 8 + 4] = y / l; out[c * 8 + 5] = z / l;
    }
    return out;
  };
  MK.flat = m => MK.smooth(m, 0);
  MK.warp = (m, fn, crease) => {
    const out = new F32(m), p = [0, 0, 0];
    for (let i = 0; i < m.length; i += 8) { p[0] = m[i]; p[1] = m[i + 1]; p[2] = m[i + 2]; fn(p, m[i + 6], m[i + 7]); out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2]; }
    return MK.smooth(out, crease);
  };
  MK.uv = (m, u0, v0, u1, v1) => { const out = new F32(m); for (let i = 6; i < m.length; i += 8) { out[i] = u0 + m[i] * (u1 - u0); out[i + 1] = v0 + m[i + 1] * (v1 - v0); } return out; };
  MK.cell = (m, col, row, n, pad) => { const q = def(pad, 0.04); return MK.uv(m, (col + q) / n, (row + q) / n, (col + 1 - q) / n, (row + 1 - q) / n); };
  MK.uvFlat = (m, axis, box) => {
    const out = new F32(m), a = axis === 'x' ? 2 : 0, b = axis === 'y' ? 2 : 1, B = MK.bounds(m), bx = box || [B.min[a], B.min[b], B.max[a], B.max[b]];
    for (let i = 0; i < m.length; i += 8) { out[i + 6] = (m[i + a] - bx[0]) / (bx[2] - bx[0] || 1); out[i + 7] = (m[i + b] - bx[1]) / (bx[3] - bx[1] || 1); }
    return out;
  };

  // ================= looking at one =================
  MK.tris = m => m.length / 24;
  MK.bounds = m => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < m.length; i += 8) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], m[i + k]); hi[k] = max(hi[k], m[i + k]); }
    return { min: lo, max: hi };
  };
  MK.check = m => {
    let volume = 0, inward = 0, bad = 0;
    for (let i = 0; i < m.length; i++) if (!isFinite(m[i])) bad++;
    for (let i = 0; i < m.length; i += 24) {
      const a = [m[i], m[i + 1], m[i + 2]], b = [m[i + 8], m[i + 9], m[i + 10]], c = [m[i + 16], m[i + 17], m[i + 18]], f = cross(sub(b, a), sub(c, a));
      volume += dot(a, cross(b, c)) / 6;
      for (let k = 0; k < 3; k++) if (f[0] * m[i + k * 8 + 3] + f[1] * m[i + k * 8 + 4] + f[2] * m[i + k * 8 + 5] < -1e-9) inward++;
    }
    return { tris: m.length / 24, volume, inward, bad };
  };

  MK.slope = (a, u0, y0, u1, y1, below) => {
    const k = (y1 - y0) / (u1 - u0), l = Math.hypot(1, k), sg = below ? 1 : -1, n = [0, sg / l, 0];
    n[a] = -k * sg / l;
    return [n[0], n[1], n[2], sg * (y0 - k * u0) / l];
  };

  window.MeshKit = MK;
})();
