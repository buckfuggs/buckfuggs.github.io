// Tiny Bug Hunter — js/nav.js: where a bug can stand, and the way to the player over floors, walls and ceilings and through cracks.
//
// The level's boxes are sampled into cells of 4 cm. A free cell with something solid on one of its six sides is a standing
// spot: a bug there has its feet on that side and its back ("up") the other way. A spot joins its neighbours on the same
// surface, round an inside corner (floor to wall), over an outside edge (table top to table side) and up or down a small step.
// From the player a distance spreads over the spots, a little each frame (a flood); bugs walk downhill on it.
// Bugs come in three sizes, each with its own distances:
//   1 small  (ant, grub, centipede, silverfish): any crack 2 cm high and 2.6 wide
//   2 medium (roach, spider, spitter, widow): needs 5 cm of height and 6 of width; its distances also cost more on open floor
//            and in baked light, so its ways in keep to walls, ceilings and the dark
//   3 big    (brute, queen): needs 10 and 16 and room for its whole body, and keeps to floors
// The exact measures (how high, how wide, where the surface really is) are taken from the boxes themselves, the first time a
// spot is asked about. Nothing is built until somebody asks: the Campaign never does.
(function () {
  'use strict';
  const CS = 4, OFS = 0.613;                    // cell size in cm; the grid sits a little off whole numbers, so that no box face lies on a cell's centre
  const SOLID = 128, VOID = 64, THIN = 1, HOT = 2;     // a cell: solid (THIN: only standing in for something thinner than a cell, HOT: burns), VOID: outside every room, else the sides to stand on
  const LK = 4, LIT = 8;                        // in a spot's byte, above its size: the baked light there is known, and is bright
  const INF = 65535, FAR = 65400, U = 2;        // "no distance"; as far as a flood goes; the distances' units per cm
  const NEAR = [0, 170 * U, 300 * U, 220 * U];  // how far out the quick flood round the player goes, per size (the medium ones' steps cost more)
  const NRM = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];     // side f: up is NRM[f], and what it stands on lies the other way (f ^ 1)
  const LAT = [[2, 3, 4, 5], [2, 3, 4, 5], [0, 1, 4, 5], [0, 1, 4, 5], [0, 1, 2, 3], [0, 1, 2, 3]];     // the four ways along the surface of side f
  const SIZE = { larva: 1, ant: 1, silverfish: 1, centipede: 1, nest: 1, fly: 1, moth: 1, roach: 2, spitter: 2, spider: 2, widow: 2, brute: 3, queen: 3, megaroach: 2 };      // (the Megaroach goes where a roach goes, flattening itself: js/prowler.js)
  const LISTS = ['near', 'nb', 'a', 'b'];
  const RANK = new Uint8Array(512), POP = new Uint8Array(64);
  for (let m = 0; m < 64; m++) { let n = 0; for (let f = 0; f < 6; f++) { RANK[m * 8 + f] = n; if (m >> f & 1) n++; } POP[m] = n; }
  const ps = pointSolid, rc = raycast, mv = moveEnt;

  let nx = 0, ny = 0, nz = 0, ox = 0, oy = 0, oz = 0;      // the grid: cells each way, and its low corner
  let cells = null, off = null, rowBase = null;            // per cell: what it is; its first spot's number within its row (a row runs along x); per row: its first spot's number
  let ncls = null, nodes = 0, cap = 0, nodes0 = 0;         // per spot: the biggest size that fits (0 none; 255 not measured yet) and the light bits; spots numbered so far; room for
  let cand = null, bnx = 0, bny = 0;                       // per block of 8 cells: the boxes within 16 cm of it (looked up when first wanted)
  let lumC = null, lnx = 0, lny = 0, darkWas;              // the baked light, remembered per block of 16 cm
  let frame = 0, epoch = 0, gen = 0, seq = 0;              // epoch goes up when the world changes, gen when the whole map is built again
  let chgT = -9;
  const chg = [0, 0, 0, 0, 0, 0];                          // where the world changed in the last frames (with some room around)
  const ST = [0, 0, 0, 0, 0, 0], RD = [0, 0, 0, 0, 0, 0];  // the step in cell number, and in row number, for each of the six ways
  const fields = [null, null, null, null];                 // per size: the distances
  let CX = 0, CY = 0, CZ = 0, CI = 0, CJ = 0, CK = 0;      // cellXYZ's answer: the cell's centre, and its place in the grid
  let PX = 0, PY = 0, PZ = 0;                              // spot's answer
  let FC = 0, FF = 0, FD = 0;                              // find's answer: cell, side, how far
  let TIER = 3, ARR = 0;

  function cellXYZ(c) {
    const row = (c / nx) | 0;
    CK = (row / ny) | 0; CJ = row - CK * ny; CI = c - row * nx;
    CX = ox + (CI + 0.5) * CS; CY = oy + (CJ + 0.5) * CS; CZ = oz + (CK + 0.5) * CS;
  }
  const idOf = (c, f) => rowBase[(c / nx) | 0] + off[c] + RANK[(cells[c] << 3) | f];
  const cls = (id, c, f) => { const v = ncls[id]; return v === 255 ? classify(c, f, id) : v & 3; };
  const clampi = (v, a, b) => v < a ? a : v > b ? b : v;
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);       // (Math.hypot is several times slower)

  // the boxes near the cell last given to cellXYZ
  function boxesAt() {
    const bi = CI >> 3, bj = CJ >> 3, bk = CK >> 3, i = bi + bnx * (bj + bny * bk);
    let a = cand[i];
    if (!a) { const x = ox + bi * 32, y = oy + bj * 32, z = oz + bk * 32; a = cand[i] = near(x - 16, y - 16, z - 16, x + 48, y + 48, z + 48); }
    return a;
  }
  // how far it is from a point to the nearest of these boxes along one of the six ways, at most max
  function probe(q, x, y, z, d, max) {
    const a = d >> 1, neg = d & 1;
    let best = max;
    for (let i = 0; i < q.length; i++) {
      const b = q[i]; let t;
      if (b.planes) { t = rayBox(b, x, y, z, a === 0 ? (neg ? -1 : 1) : 0, a === 1 ? (neg ? -1 : 1) : 0, a === 2 ? (neg ? -1 : 1) : 0, best); if (t < best) best = t; continue; }      // a slope
      if (a === 0) { if (y < b.y0 || y >= b.y1 || z < b.z0 || z >= b.z1) continue; if (neg) { if (b.x0 > x) continue; t = x - b.x1; } else { if (b.x1 <= x) continue; t = b.x0 - x; } }
      else if (a === 1) { if (x < b.x0 || x >= b.x1 || z < b.z0 || z >= b.z1) continue; if (neg) { if (b.y0 > y) continue; t = y - b.y1; } else { if (b.y1 <= y) continue; t = b.y0 - y; } }
      else { if (x < b.x0 || x >= b.x1 || y < b.y0 || y >= b.y1) continue; if (neg) { if (b.z0 > z) continue; t = z - b.z1; } else { if (b.z1 <= z) continue; t = b.z0 - z; } }
      if (t < best) best = t < 0 ? 0 : t;
    }
    return best;
  }

  // ---- building the cells ----
  const RG = [0, 0, 0, 0, 0, 0];
  // the cells whose centres lie in lo..hi on each axis, cut down to a block (b: x0,y0,z0,x1,y1,z1 in cells), into RG.
  // Returns -1 none, 0 fine, 1 for a box so thin that it holds no centre on some axis: it gets the cell its middle is in.
  function range(lo0, lo1, lo2, hi0, hi1, hi2, b) {
    let thin = 0;
    for (let a = 0; a < 3; a++) {
      const o = a === 0 ? ox : a === 1 ? oy : oz, lo = a === 0 ? lo0 : a === 1 ? lo1 : lo2, hi = a === 0 ? hi0 : a === 1 ? hi1 : hi2;
      let i0 = Math.ceil((lo - o) / CS - 0.5), i1 = Math.ceil((hi - o) / CS - 0.5) - 1;
      if (i1 < i0) { thin = 1; i0 = i1 = Math.floor(((lo + hi) / 2 - o) / CS); }
      if (i0 < b[a]) i0 = b[a]; if (i1 > b[a + 3]) i1 = b[a + 3];
      if (i1 < i0) return -1;
      RG[a] = i0; RG[a + 3] = i1;
    }
    return thin;
  }
  // sample the boxes into the cells of a block (cell numbers, both ends included), then find the sides to stand on, there and one cell around
  function vox(blk, boxes) {
    const C = cells, sy = nx, sz = nx * ny, rooms = L.rooms && L.rooms.length ? L.rooms : null;
    for (let z = blk[2]; z <= blk[5]; z++) for (let y = blk[1]; y <= blk[4]; y++) { const r = sy * y + sz * z; C.fill(rooms ? VOID : 0, r + blk[0], r + blk[3] + 1); }
    if (rooms) for (const r of rooms) {
      if (range(r[0], r[1], r[2], r[3], r[4], r[5], blk) < 0) continue;
      for (let z = RG[2]; z <= RG[5]; z++) for (let y = RG[1]; y <= RG[4]; y++) { const q = sy * y + sz * z; C.fill(0, q + RG[0], q + RG[3] + 1); }
    }
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]; if (b.mat === 'D') continue;
      if (range(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1, blk) !== pass) continue;
      const hot = b.mat === 'H' ? HOT : 0;
      for (let z = RG[2]; z <= RG[5]; z++) for (let y = RG[1]; y <= RG[4]; y++) {
        const q = sy * y + sz * z;
        if (!pass && b.planes) {       // a slope: the cells it reaches into near their middles (a cube 2.4 across: a board at a slant leaves no gaps)
          const cy = oy + (y + 0.5) * CS, cz = oz + (z + 0.5) * CS;
          for (let x = RG[0]; x <= RG[3]; x++) { const cx = ox + (x + 0.5) * CS; if (spaceIn(b, cx - 1.2, cy - 1.2, cz - 1.2, cx + 1.2, cy + 1.2, cz + 1.2)) C[q + x] = SOLID | hot; }
        } else if (b.planes) {         // a thin slope (a yardstick): only the cells it reaches into stand in for it
          const cy = oy + (y + 0.5) * CS, cz = oz + (z + 0.5) * CS, lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
          for (let x = RG[0]; x <= RG[3]; x++) {
            const cx = ox + (x + 0.5) * CS, c = q + x;      // the cell's cube, cut to the box on the axis it is too thin for: does its slab reach into the slope?
            const a0 = Math.max(lo[0], cx - 2), a1 = Math.min(hi[0], cx + 2), b0 = Math.max(lo[1], cy - 2), b1 = Math.min(hi[1], cy + 2), c0 = Math.max(lo[2], cz - 2), c1 = Math.min(hi[2], cz + 2);
            if (a0 < a1 && b0 < b1 && c0 < c1 && spaceIn(b, a0, b0, c0, a1, b1, c1)) C[c] = C[c] & SOLID ? C[c] | hot : SOLID | THIN | hot;
          }
        } else if (!pass) C.fill(SOLID | hot, q + RG[0], q + RG[3] + 1);
        else for (let c = q + RG[0]; c <= q + RG[3]; c++) C[c] = C[c] & SOLID ? C[c] | hot : SOLID | THIN | hot;
      }
    }
    const x0 = Math.max(1, blk[0] - 1), x1 = Math.min(nx - 2, blk[3] + 1), y0 = Math.max(1, blk[1] - 1), y1 = Math.min(ny - 2, blk[4] + 1), z0 = Math.max(1, blk[2] - 1), z1 = Math.min(nz - 2, blk[5] + 1);
    for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let c = x0 + sy * y + sz * z, e = c + x1 - x0; c <= e; c++) {
      if (C[c] < VOID) C[c] = (C[c - 1] >> 7) | (C[c + 1] >> 7 << 1) | (C[c - sy] >> 7 << 2) | (C[c + sy] >> 7 << 3) | (C[c - sz] >> 7 << 4) | (C[c + sz] >> 7 << 5);
    }
  }
  function build() {
    const t0 = Date.now(), rooms = L.rooms && L.rooms.length ? L.rooms : null, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    if (rooms) for (const r of rooms) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], r[a]); hi[a] = Math.max(hi[a], r[a + 3]); }
    else for (const b of solids) { lo[0] = Math.min(lo[0], b.x0); lo[1] = Math.min(lo[1], b.y0); lo[2] = Math.min(lo[2], b.z0); hi[0] = Math.max(hi[0], b.x1); hi[1] = Math.max(hi[1], b.y1); hi[2] = Math.max(hi[2], b.z1); }
    ox = Math.floor(lo[0]) - 3 * CS + OFS; oy = Math.floor(lo[1]) - 3 * CS + OFS; oz = Math.floor(lo[2]) - 3 * CS + OFS;
    nx = Math.ceil((hi[0] - ox) / CS) + 3; ny = Math.ceil((hi[1] - oy) / CS) + 3; nz = Math.ceil((hi[2] - oz) / CS) + 3;
    ST[0] = 1; ST[1] = -1; ST[2] = nx; ST[3] = -nx; ST[4] = nx * ny; ST[5] = -nx * ny;
    RD[2] = 1; RD[3] = -1; RD[4] = ny; RD[5] = -ny;
    cells = new Uint8Array(nx * ny * nz).fill(VOID); off = new Uint16Array(nx * ny * nz); rowBase = new Int32Array(ny * nz);
    vox([1, 1, 1, nx - 2, ny - 2, nz - 2], solids);
    let n = 0;
    for (let row = 0, c = 0; row < ny * nz; row++) {
      rowBase[row] = n; let k = 0;
      for (let x = 0; x < nx; x++, c++) { const m = cells[c]; if (m && m < VOID) { off[c] = k; k += POP[m]; } }
      n += k;
    }
    nodes = nodes0 = n; cap = n + (n >> 2) + 4096; ncls = new Uint8Array(cap).fill(255);
    bnx = (nx >> 3) + 1; bny = (ny >> 3) + 1; cand = new Array(bnx * bny * ((nz >> 3) + 1)).fill(null);
    lnx = (nx >> 2) + 1; lny = (ny >> 2) + 1; lumC = new Uint8Array(lnx * lny * ((nz >> 2) + 1)); darkWas = AI.dark;
    fields[1] = fields[2] = fields[3] = null; epoch++; gen++;
    Nav.ready = true;
    // the first distances at once, as far as a short moment allows (a kitchen: all of them; a house: the rest follows over the next frames)
    if (p) for (let k = 1; k <= 2; k++) { const F = field(k); run(F.nf, 1e9); swapNear(F); run(F.ff, 150000); if (F.ff.done) settle(F); }
    Nav.stats = { ms: Date.now() - t0, cells: cells.length, spots: nodes, bytes: bytes() };
  }
  function bytes() {
    let b = cells.length + off.byteLength + rowBase.byteLength + ncls.length + lumC.length;
    for (const F of fields) if (F) b += F.near.byteLength * 4;
    return b;
  }
  function grow(need) {
    const nc = Math.max(need, (cap * 1.5) | 0), g = (old, Type, fill) => { const a = new Type(nc).fill(fill); a.set(old); return a; };
    ncls = g(ncls, Uint8Array, 255);
    for (const F of fields) if (F) for (const l of LISTS) F[l] = g(F[l], Uint16Array, INF);
    cap = nc;
  }
  // the boxes inside this space changed (a cut): sample that block again. Its rows get new spot numbers, added at the end;
  // what was known about a spot that is still there moves over to its new number.
  function rebuild(wx0, wy0, wz0, wx1, wy1, wz1) {
    const g = (w, o, n, d) => clampi(Math.floor((w - o) / CS) + d, 1, n - 2);
    const blk = [g(wx0, ox, nx, -1), g(wy0, oy, ny, -1), g(wz0, oz, nz, -1), g(wx1, ox, nx, 1), g(wy1, oy, ny, 1), g(wz1, oz, nz, 1)];
    const ax0 = Math.max(1, blk[0] - 1), ax1 = Math.min(nx - 2, blk[3] + 1), ay0 = Math.max(1, blk[1] - 1), ay1 = Math.min(ny - 2, blk[4] + 1), az0 = Math.max(1, blk[2] - 1), az1 = Math.min(nz - 2, blk[5] + 1);
    const w = ax1 - ax0 + 1, h = ay1 - ay0 + 1, old = new Uint8Array(w * h * (az1 - az0 + 1));
    for (let z = az0; z <= az1; z++) for (let y = ay0; y <= ay1; y++) for (let x = ax0; x <= ax1; x++) { const m = cells[x + nx * (y + ny * z)]; old[x - ax0 + w * (y - ay0 + h * (z - az0))] = m < VOID ? m : 0; }
    vox(blk, near(ox + (blk[0] - 1) * CS, oy + (blk[1] - 1) * CS, oz + (blk[2] - 1) * CS, ox + (blk[3] + 2) * CS, oy + (blk[4] + 2) * CS, oz + (blk[5] + 2) * CS));
    for (let z = az0; z <= az1; z++) for (let y = ay0; y <= ay1; y++) {
      const row = y + ny * z, ob = rowBase[row], c0 = row * nx; let k = 0;
      if (nodes + nx * 6 > cap) grow(nodes + nx * 6);
      for (let x = 0; x < nx; x++) {
        const c = c0 + x, m = cells[c] < VOID ? cells[c] : 0, om = x >= ax0 && x <= ax1 ? old[x - ax0 + w * (y - ay0 + h * (z - az0))] : m, oo = off[c];
        if (!m) continue;
        off[c] = k;
        for (let f = 0; f < 6; f++) if (m >> f & 1 && om >> f & 1) {
          const id = nodes + k + RANK[m * 8 + f], oid = ob + oo + RANK[om * 8 + f];
          ncls[id] = ncls[oid];
          for (const F of fields) if (F) for (const l of LISTS) F[l][id] = F[l][oid];
        }
        k += POP[m];
      }
      rowBase[row] = nodes; nodes += k;
    }
    // what fits where has to be measured again a few cells around, from the boxes as they are now
    for (let z = Math.max(1, blk[2] - 5); z <= Math.min(nz - 2, blk[5] + 5); z++) for (let y = Math.max(1, blk[1] - 5); y <= Math.min(ny - 2, blk[4] + 5); y++) for (let x = Math.max(1, blk[0] - 5); x <= Math.min(nx - 2, blk[3] + 5); x++) {
      const c = x + nx * (y + ny * z), m = cells[c];
      if (m && m < VOID) for (let i = rowBase[y + ny * z] + off[c], e = i + POP[m]; i < e; i++) ncls[i] = 255;
    }
    for (let z = (blk[2] - 5) >> 3; z <= (blk[5] + 5) >> 3; z++) for (let y = (blk[1] - 5) >> 3; y <= (blk[4] + 5) >> 3; y++) for (let x = (blk[0] - 5) >> 3; x <= (blk[3] + 5) >> 3; x++) if (x >= 0 && y >= 0 && z >= 0 && x < bnx && y < bny) cand[x + bnx * (y + bny * z)] = null;
    // bugs standing near it will look where they stand again
    const pad = [wx0 - 24, wy0 - 24, wz0 - 24, wx1 + 24, wy1 + 24, wz1 + 24], add = frame - chgT <= 1;
    for (let a = 0; a < 3; a++) { chg[a] = add ? Math.min(chg[a], pad[a]) : pad[a]; chg[a + 3] = add ? Math.max(chg[a + 3], pad[a + 3]) : pad[a + 3]; }
    chgT = frame; epoch++;
    if (nodes > nodes0 * 3 + 100000) return build();      // too many numbers thrown away: start over
    for (const F of fields) if (F) F.cut = F.dirty = true;
  }

  // ---- what fits where ----
  // The biggest size of bug that fits on a spot: from the cells when there is plainly room, else measured against the boxes.
  function classify(c, f, id) {
    const C = cells, n = ST[f], sb = C[c - n];
    let cl = 0;
    if (!(sb & HOT)) {
      const L4 = LAT[f], t1 = ST[L4[0]], t2 = ST[L4[2]];
      let head = 1, w1 = 0, w2 = 0;
      while (head < 4 && C[c + head * n] < VOID) head++;
      for (let s = 1; s <= 4 && C[c + s * t1] < VOID; s++) w1++;
      for (let s = 1; s <= 4 && C[c - s * t1] < VOID; s++) w1++;
      for (let s = 1; s <= 4 && C[c + s * t2] < VOID; s++) w2++;
      for (let s = 1; s <= 4 && C[c - s * t2] < VOID; s++) w2++;
      const open = head >= 4 && w1 >= 4 && w2 >= 4 ? 3 : head >= 3 && w1 >= 2 && w2 >= 2 ? 2 : 0, top = f === 2 ? 3 : 2;      // (the big ones only ask about floors)
      if (open >= top && !(sb & THIN)) cl = top;
      else {
        cellXYZ(c);
        const q = boxesAt(), x = CX, y = CY, z = CZ, t0 = probe(q, x, y, z, f ^ 1, 6);
        if (t0 < 6) {                 // (6: nothing is really there, only the stand-in cell of something thin off to one side)
          if (open >= top) cl = top;
          else {
            const hd = t0 + probe(q, x, y, z, f, 12), a = probe(q, x, y, z, L4[0], 16) + probe(q, x, y, z, L4[1], 16), b = probe(q, x, y, z, L4[2], 16) + probe(q, x, y, z, L4[3], 16);
            cl = top === 3 && hd >= 10 && a >= 16 && b >= 16 ? 3 : hd >= 5 && a >= 6 && b >= 6 ? 2 : hd >= 2 && a >= 2.6 && b >= 2.6 ? 1 : 0;
          }
        }
      }
      if (cl === 3 && w1 + w2 < 16) { cellXYZ(c); const q = boxesAt(); if (!roomy(q, CX, CY - probe(q, CX, CY, CZ, 3, 6), CZ)) cl = 2; }       // (16: free cells all round, no need to measure)
    }
    return ncls[id] = cl;
  }
  // Room for a big one on a floor spot: a body 14 cm square and 9 high stands free there, or up to 7 cm to one side (where
  // spot() would put it). Free lines through the spot are not enough: they also run out through a mouse hole.
  const SIDE = [0, -7, 7];
  function roomy(q, x, y, z) {
    for (const dx of SIDE) for (const dz of SIDE) {
      const x0 = x + dx - 7, x1 = x + dx + 7, z0 = z + dz - 7, z1 = z + dz + 7;
      let free = true;
      for (let i = 0; i < q.length && free; i++) { const b = q[i]; free = !(b.x0 < x1 && b.x1 > x0 && b.z0 < z1 && b.z1 > z0 && b.y0 < y + 9.5 && b.y1 > y + 2 && (!b.planes || spaceIn(b, x0, y + 2, z0, x1, y + 9.5, z1))); }      // (a sill or a mat under 2 cm does not count)
      if (free) return true;
    }
    return false;
  }
  // Where a bug of half-width r and height h puts its feet on a spot: on the real surface, and off whatever stands beside
  // its feet or its back (in a crack: in the middle). Into PX, PY, PZ; false if there is no real surface.
  function spot(c, f, r, h) {
    cellXYZ(c);
    const q = boxesAt(), x0 = CX, y0 = CY, z0 = CZ, N = NRM[f], L4 = LAT[f];
    let x = x0, y = y0, z = z0;
    if (r > 0.5) {
      const t0 = probe(q, x0, y0, z0, f ^ 1, 6), up = Math.min(h, t0 + probe(q, x0, y0, z0, f, 9) - 0.4) - t0, hx = x0 + N[0] * up, hy = y0 + N[1] * up, hz = z0 + N[2] * up;      // up: from the cell's middle to the level of its back
      for (let i = 0; i < 4; i += 2) {
        let dp = probe(q, x0, y0, z0, L4[i], 2 * r), dm = probe(q, x0, y0, z0, L4[i + 1], 2 * r);
        if (up > 0.5) { dp = Math.min(dp, probe(q, hx, hy, hz, L4[i], 2 * r)); dm = Math.min(dm, probe(q, hx, hy, hz, L4[i + 1], 2 * r)); }
        if (r > 6) for (let s = -1; s <= 1; s += 2) {       // a big one also looks along the lines its shoulders are on: it does not stand in the mouth of a hole it cannot enter
          const B = NRM[L4[2 - i]], k = s * r * 0.7, sx = hx + B[0] * k, sy = hy + B[1] * k, sz = hz + B[2] * k;
          dp = Math.min(dp, probe(q, sx, sy, sz, L4[i], 2 * r)); dm = Math.min(dm, probe(q, sx, sy, sz, L4[i + 1], 2 * r));
        }
        if (dp >= r && dm >= r) continue;
        const s = dp + dm <= 2 * r ? (dp - dm) / 2 : dm < r ? r - dm : dp - r, A = NRM[L4[i]];
        x += A[0] * s; y += A[1] * s; z += A[2] * s;
      }
    }
    for (let pass = 0; pass < 2; pass++) {
      const t = probe(q, x, y, z, f ^ 1, 6);
      if (t < 6) { PX = x - N[0] * (t - 0.06); PY = y - N[1] * (t - 0.06); PZ = z - N[2] * (t - 0.06); if (!ps(PX, PY, PZ)) return true; }
      if (x === x0 && y === y0 && z === z0) break;
      x = x0; y = y0; z = z0;         // no footing where it was pushed to: stand where the cell is
    }
    return false;
  }
  // the nearest spot to a point where a bug of size k fits, within max cm, into FC (cell), FF (side), FD (how far). floor: floors only.
  function find(x, y, z, max, k, floor) {
    const C = cells, ix = Math.floor((x - ox) / CS), iy = Math.floor((y - oy) / CS), iz = Math.floor((z - oz) / CS), R = Math.ceil(max / CS) + 1;
    let bd = max * max, found = false;
    for (let r = 0; r <= R; r++) {
      if ((r - 1) * CS > Math.sqrt(bd)) break;
      for (let dz = -r; dz <= r; dz++) {
        const z2 = iz + dz; if (z2 < 1 || z2 > nz - 2) continue;
        for (let dy = -r; dy <= r; dy++) {
          const y2 = iy + dy; if (y2 < 1 || y2 > ny - 2) continue;
          const st = dz === -r || dz === r || dy === -r || dy === r ? 1 : 2 * r || 1;       // inside the shell's faces only the two ends of the row belong to it
          for (let dx = -r; dx <= r; dx += st) {
            const x2 = ix + dx; if (x2 < 1 || x2 > nx - 2) continue;
            const c = x2 + nx * (y2 + ny * z2), m = C[c]; if (!m || m >= VOID) continue;
            const px = ox + (x2 + 0.5) * CS - x, py = oy + (y2 + 0.5) * CS - y, pz = oz + (z2 + 0.5) * CS - z;
            for (let f = floor ? 2 : 0; f < (floor ? 3 : 6); f++) if (m >> f & 1) {
              const N = NRM[f], d = (px - N[0] * 2) * (px - N[0] * 2) + (py - N[1] * 2) * (py - N[1] * 2) + (pz - N[2] * 2) * (pz - N[2] * 2);
              if (d < bd && cls(idOf(c, f), c, f) >= k) { bd = d; FC = c; FF = f; found = true; }
            }
          }
        }
      }
    }
    FD = Math.sqrt(bd);
    return found;
  }
  // the baked light at a place, 0 (dark) to 1 and more. AI.dark, when set, says it is dark (true) or lit (false) everywhere.
  function lum(x, y, z) {
    const d = AI.dark; if (d === true) return 0.05; if (d === false) return 0.8;
    if (!Nav.ready) build();
    const ix = (x - ox) / 16 | 0, iy = (y - oy) / 16 | 0, i = ix + lnx * (iy + lny * ((z - oz) / 16 | 0));
    let v = lumC[i];
    if (v === undefined || ix < 0 || ix >= lnx || iy < 0 || iy >= lny) return 0.1;
    if (!v) { const l = R.lightAt(x, y, z); v = lumC[i] = 1 + Math.min(254, Math.round((l[0] + l[1] + l[2]) * 33.3)); }
    return (v - 1) / 100;
  }
  function light(c, id, v) { cellXYZ(c); return ncls[id] = v | LK | (lum(CX, CY, CZ) > 0.35 ? LIT : 0); }
  // the lights changed: forget what was remembered about them
  function relight() {
    if (!Nav.ready) return;
    lumC.fill(0);
    for (let i = 0; i < nodes; i++) if (ncls[i] !== 255) ncls[i] &= 3;
    if (fields[2]) fields[2].cut = fields[2].dirty = true;
  }

  // ---- the spots next to a spot ----
  const QC = new Int32Array(16), QF = new Uint8Array(16), QW = new Uint8Array(16), QR = new Int32Array(16);     // cell, side, the cost of the step (2 a cm), and how many rows on
  // flat: only steps that stay on the same side (for the big ones, who do not climb)
  function nbrs(c, f, flat) {
    const C = cells, n = ST[f], rn = RD[f], bit = 1 << f, L4 = LAT[f];
    let k = 0, same = 0;
    for (let i = 0; i < 4; i++) {
      const t = L4[i], T = ST[t], a = C[c + T];
      if (a < VOID) {
        if (a & bit) { QC[k] = c + T; QF[k] = f; QR[k] = RD[t]; QW[k++] = 8; same |= 1 << i; }
        else {
          const c2 = c + T - n, b = C[c2];
          if (b < VOID) {
            if (!flat && b >> t & 1) { QC[k] = c2; QF[k] = t; QR[k] = RD[t] - rn; QW[k++] = 8; }          // over the edge, onto the side of what it stood on
            if (b & bit) { QC[k] = c2; QF[k] = f; QR[k] = RD[t] - rn; QW[k++] = 16; }                     // or a step down
          }
        }
      } else if (a & SOLID) {
        if (!flat) { QC[k] = c; QF[k] = t ^ 1; QR[k] = 0; QW[k++] = 8; }                                  // up onto what is in the way
        const c2 = c + T + n;
        if (C[c + n] < VOID && C[c2] < VOID && C[c2] & bit) { QC[k] = c2; QF[k] = f; QR[k] = RD[t] + rn; QW[k++] = 16; }     // or a step up
      }
    }
    for (let i = 0; i < 2; i++) if (same >> i & 1) for (let j = 2; j < 4; j++) if (same >> j & 1) {
      const c2 = c + ST[L4[i]] + ST[L4[j]], a = C[c2];
      if (a < VOID && a & bit) { QC[k] = c2; QF[k] = f; QR[k] = RD[L4[i]] + RD[L4[j]]; QW[k++] = 11; }
    }
    return k;
  }

  // ---- the distances from the player ----
  // Per size four lists of distances. Read in this order: near (the last quick flood round the player; nb is the one being
  // made), b (the far flood on its way out over the whole level), a (the last far flood that finished). A newer list wins
  // wherever it has an answer.
  function flood(F, arr) { return { F, arr, bk: Array.from({ length: 128 }, () => new Int32Array(64)), bn: new Int32Array(128), key: 0, n: 0, limit: 0, done: true, sx: 1e9, sy: 0, sz: 0 }; }
  function field(k) {
    let F = fields[k];
    if (!F) {
      F = fields[k] = { k, nf: null, ff: null, want: 0, hot: -999, nt: 0, cut: false, dirty: false, has: false, live: true };
      for (const l of LISTS) F[l] = new Uint16Array(cap).fill(INF);
      F.nf = flood(F, 'nb'); F.ff = flood(F, 'b');
      start(F.ff, FAR); start(F.nf, NEAR[k]);
    }
    F.want = frame;
    return F;
  }
  function val(F, id) {
    let v = F.near[id]; if (v !== INF) { TIER = 0; return v; }
    v = F.b[id]; if (v !== INF) { TIER = 1; return v; }
    v = F.a[id]; TIER = v !== INF ? 2 : 3; return v;
  }
  function put(fl, D, c, f, id, d) {
    if (d >= D[id]) return;
    D[id] = d;
    const b = d & 127; let a = fl.bk[b]; const n = fl.bn[b];
    if (n === a.length) { const g = new Int32Array(n * 2); g.set(a); fl.bk[b] = a = g; }
    a[n] = c * 8 + f; fl.bn[b] = n + 1; fl.n++;
  }
  // begin a flood at the spots where the player is
  function start(fl, limit) {
    const F = fl.F, D = F[fl.arr], k = F.k, pl = p, px = pl.x, py = pl.y + 3, pz = pl.z;
    D.fill(INF); fl.bn.fill(0); fl.n = 0; fl.key = 0; fl.limit = limit; fl.sx = px; fl.sy = pl.y; fl.sz = pz;
    const C = cells, ix = clampi(Math.floor((px - ox) / CS), 1, nx - 2), iy = clampi(Math.floor((py - oy) / CS), 1, ny - 2), iz = clampi(Math.floor((pz - oz) / CS), 1, nz - 2);
    // The spots right at the player, with nothing solid between (not the far side of a thin wall he stands by). If none of
    // them will do for this size, the nearest that will, a little further off and wall or no wall: there such bugs gather.
    for (let pass = 0; pass < 2 && !fl.n; pass++) {
      const R = pass ? 9 : 3, lim = pass ? 1444 : 169, x0 = Math.max(1, ix - R), x1 = Math.min(nx - 2, ix + R), y0 = Math.max(1, iy - R), y1 = Math.min(ny - 2, iy + R), z0 = Math.max(1, iz - R), z1 = Math.min(nz - 2, iz + R);
      for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0, row = nx * (y + ny * z); x <= x1; x++) {
        const m = C[row + x]; if (!m || m >= VOID) continue;
        const dx = ox + (x + 0.5) * CS - px, dy = oy + (y + 0.5) * CS - py, dz = oz + (z + 0.5) * CS - pz;
        let open = pass;              // 0: not looked yet, 1: a clear line from him to this cell, 2: none
        for (let f = k < 3 ? 0 : 2; f < (k < 3 ? 6 : 3); f++) if (m >> f & 1) {
          const N = NRM[f], ex = dx - N[0] * 2, ey = dy - N[1] * 2, ez = dz - N[2] * 2, d2 = ex * ex + ey * ey + ez * ez;
          if (d2 > lim) continue;
          const c = row + x, id = idOf(c, f);
          if (cls(id, c, f) < k) continue;
          if (!open) { const l = len(dx, dy, dz); open = l > 1 && rc(px, py, pz, dx / l, dy / l, dz / l, l) ? 2 : 1; }
          if (open === 1) put(fl, D, c, f, id, clampi(Math.round(Math.sqrt(d2) * (pass ? 3 : 2)), 1, 120));
        }
      }
    }
    // the floor below: for a player in the air, and for the big ones, who gather under whatever the player has climbed
    if (!fl.n || k === 3) for (let y = iy, n = 0; y > 0 && n < (k === 3 ? 8 : 1); y--) {
      const c = ix + nx * (y + ny * iz), m = cells[c];
      if (m < VOID && m & 4) { const id = idOf(c, 2); if (cls(id, c, 2) >= k) { put(fl, D, c, 2, id, clampi(Math.round((py - oy - y * CS) * 2), 1, 120)); n++; } }
    }
    fl.done = !fl.n;
  }
  // carry a flood on for at most `budget` spots; returns what is left of the budget
  function run(fl, budget) {
    const F = fl.F, D = F[fl.arr], k = F.k, flat = k === 3, sneak = k === 2, bk = fl.bk, bn = fl.bn, lim = fl.limit, C = cells, w0 = nx;
    let key = fl.key, left = fl.n;
    while (budget > 0 && left > 0) {
      const b = key & 127; let cnt = bn[b];
      if (!cnt) { key++; continue; }
      if (key > lim) { left = 0; break; }
      const en = bk[b][--cnt]; bn[b] = cnt; left--;
      const c = en >>> 3, f = en & 7, m = C[c];
      if (m >= VOID || !(m >> f & 1)) continue;                                  // gone since (a cut)
      const row = (c / w0) | 0;
      if (D[rowBase[row] + off[c] + RANK[(m << 3) | f]] !== key) continue;       // a shorter way to it was found meanwhile
      budget--;
      const n = nbrs(c, f, flat);
      for (let i = 0; i < n; i++) {
        const c2 = QC[i], f2 = QF[i], id2 = rowBase[row + QR[i]] + off[c2] + RANK[(C[c2] << 3) | f2];
        let v = ncls[id2], w = QW[i];
        if (v === 255) { v = classify(c2, f2, id2); budget--; }        // (measuring a spot for the first time takes its share of the frame too)
        if ((v & 3) < k) continue;
        if (sneak) {                   // open floor costs a quarter more than walls and ceilings, baked light half as much again
          if (!(v & LK)) v = light(c2, id2, v);
          w = w * ((f2 === 2 ? 5 : 4) * (v & LIT ? 3 : 2)) >> 3;
        }
        const nd = key + w;
        if (nd < D[id2]) {
          D[id2] = nd;
          const b2 = nd & 127; let a = bk[b2]; const n2 = bn[b2];
          if (n2 === a.length) { const g = new Int32Array(n2 * 2); g.set(a); bk[b2] = a = g; }
          a[n2] = c2 * 8 + f2; bn[b2] = n2 + 1; left++;
        }
      }
    }
    fl.key = key; fl.n = left;
    if (left <= 0) fl.done = true;
    return budget;
  }
  // a quick flood has finished: readers get it. A far flood has finished: it becomes the standing answer.
  function swapNear(F) { const t = F.near; F.near = F.nb; F.nb = t; }
  function settle(F) { const t = F.a; F.a = F.b; F.b = t; F.b.fill(INF); F.has = true; }
  on('update', () => {
    const pl = p; if (!Nav.ready || !pl) return;
    frame++;
    if (AI.dark !== darkWas) { darkWas = AI.dark; relight(); }
    let nNear = 0, nFar = 0, first = false;
    for (let k = 1; k <= 3; k++) {      // the sizes somebody has asked about lately: begin the floods that are due
      const F = fields[k]; if (!F || !(F.live = frame - F.want <= 240)) continue;
      const nf = F.nf, ff = F.ff;
      if (!F.has) first = true;
      // the quick one: when the player has moved (more often while bugs are close), and at once after a cut
      if (F.cut || (nf.done && frame >= F.nt && Math.abs(pl.x - nf.sx) + Math.abs(pl.y - nf.sy) + Math.abs(pl.z - nf.sz) > 2)) {
        F.cut = false; F.nt = frame + (frame - F.hot < 90 ? 12 : 40);
        start(nf, NEAR[k]); if (nf.done) swapNear(F);
      }
      // the far one: when the last has finished and the player has moved on, or the world has changed since it began
      if (ff.done && (F.dirty || !F.has || Math.abs(pl.x - ff.sx) + Math.abs(pl.y - ff.sy) + Math.abs(pl.z - ff.sz) > 40)) { F.dirty = false; start(ff, FAR); if (ff.done) F.has = true; }
      if (!nf.done) nNear++; if (!ff.done) nFar++;
    }
    // the quick floods get most of the frame's budget, the far ones share the rest (the budget is twice as big until a
    // size's first far flood has been all over the level: a bug far off has no way to go by before that)
    let left = Nav.budget * (first ? 2 : 1);
    const per = nNear ? Math.max(250, (left * (nFar ? 0.6 : 1) / nNear) | 0) : 0;
    for (let k = 1; k <= 3; k++) {
      const F = fields[k]; if (!F || !F.live || F.nf.done) continue;
      left -= per - run(F.nf, per);
      if (F.nf.done) swapNear(F);
    }
    for (let k = 1; k <= 3; k++) {
      const F = fields[k]; if (!F || !F.live || F.ff.done) continue;
      const part = Math.max(100, (left / nFar--) | 0);
      left -= part - run(F.ff, part);
      if (F.ff.done) settle(F);
    }
  });
  on('world', b => { if (Nav.ready) rebuild(b[0], b[1], b[2], b[3], b[4], b[5]); });
  on('reset', () => {
    if (!Nav.ready) { if (MODE !== 'campaign') build(); return; }
    for (const F of fields) if (F) F.cut = true;
  });
  on('light', relight);

  // ---- moving a bug over the spots ----
  // What a bug carries in bug.nv (null: it is not on the map, in the air say): c, f the spot it is on (cell, side); tc, tf the
  // spot it is walking to (tc -1: none); s how far along that step, of len; A (ax..) where the step starts, B where it ends,
  // Q a point to go by on the way (round an edge, up a step); k its size; r, h how far it keeps from what stands beside it, at its feet and at its back.
  function attach(e, size) {
    if (!Nav.ready) build();
    const k = size || (e.nv && e.nv.k) || SIZE[e.type] || (e.h > 7 ? 3 : e.h > 3.5 ? 2 : 1), u = e.up;
    const x = e.x + (u ? u[0] : 0), y = e.y + (u ? u[1] : 1), z = e.z + (u ? u[2] : 0);
    let ok = false;
    for (let kk = k; kk >= 1 && !ok; kk--) ok = find(x, y, z, 48, kk, k === 3);
    if (!ok) { e.nv = null; return false; }
    const r = Math.min(e.r * 0.8, 8), h = Math.min(e.h - 0.5, 8), o = Math.min(1.5, r * 0.35);
    seq++;
    const nv = e.nv = { c: FC, f: FF, tc: -1, tf: 0, s: 0, len: 0, l1: 0, q: 0, ax: 0, ay: 0, az: 0, qx: 0, qy: 0, qz: 0, bx: 0, by: 0, bz: 0, k, r, h, ban: 0, ep: epoch, gen,
      o1: (seq * 37 % 11 - 5) / 5 * o, o2: (seq * 53 % 13 - 6) / 6 * o, ox: 0, oy: 0, oz: 0, path: null, pi: 0, gx: 1e9, gy: 0, gz: 0, gk: -1, gt: 0, stuck: false, sk: -1 };
    if (!spot(FC, FF, r, h) && !spot(FC, FF, 0, 0)) { cellXYZ(FC); PX = CX; PY = CY; PZ = CZ; }
    nv.ax = e.x = PX; nv.ay = e.y = PY; nv.az = e.z = PZ;
    const N = NRM[FF], fw = e.fwd && e.fwd.length === 3 ? e.fwd : [Math.sin(e.yaw || 0), 0, -Math.cos(e.yaw || 0)];
    e.up = [N[0], N[1], N[2]]; e.fwd = [fw[0], fw[1], fw[2]];
    square(e);
    return true;
  }
  // keep fwd a unit vector square to up
  function square(e) {
    const u = e.up, w = e.fwd, d = w[0] * u[0] + w[1] * u[1] + w[2] * u[2];
    let x = w[0] - u[0] * d, y = w[1] - u[1] * d, z = w[2] - u[2] * d, l = len(x, y, z);
    if (!(l > 1e-3)) { const a = Math.abs(u[1]) > 0.9 ? 0 : 1; x = a ? u[2] : 0; y = a ? 0 : -u[2]; z = a ? -u[0] : u[1]; l = len(x, y, z) || 1; }      // any way along the surface
    w[0] = x / l; w[1] = y / l; w[2] = z / l;
    if (Math.abs(w[0]) + Math.abs(w[2]) > 0.05) e.yaw = Math.atan2(w[0], -w[2]);
  }
  // the bug's place on the map, looked at again if the world changed near it (a cut)
  function nav(e) {
    const nv = e.nv;
    if (!nv) return null;
    const F = fields[nv.k]; if (F) F.want = frame;        // (a bug of this size is about: keep its distances fresh)
    if (nv.ep === epoch) return nv;
    if (nv.gen === gen) {
      if (e.x < chg[0] || e.y < chg[1] || e.z < chg[2] || e.x > chg[3] || e.y > chg[4] || e.z > chg[5]) { nv.ep = epoch; return nv; }
      if (cells[nv.c] < VOID && cells[nv.c] >> nv.f & 1 && spot(nv.c, nv.f, nv.r, nv.h)) { nv.ax = PX; nv.ay = PY; nv.az = PZ; nv.tc = -1; nv.s = 0; nv.path = null; nv.stuck = false; nv.ep = epoch; return nv; }
    }
    return attach(e) ? e.nv : null;
  }
  // set out for the spot next door: works out where the step ends and the way there. 0: that way is blocked; 1: set;
  // 2: set, but tight (on the way up or down the step the bug's back would be in something that hangs over it).
  function setEdge(nv, c2, f2) {
    if (!spot(c2, f2, nv.r, nv.h)) return 0;
    const bx = PX, by = PY, bz = PZ, f = nv.f, N = NRM[f], ax = nv.ax, ay = nv.ay, az = nv.az, k = nv.h * 0.5 + 0.25;      // (k: from the bug's feet to its middle)
    let q = 0, qx = 0, qy = 0, qz = 0, fit = 1;
    const dh = f2 === f ? (bx - ax) * N[0] + (by - ay) * N[1] + (bz - az) * N[2] : 0;
    if (dh > 0.03 || dh < -0.03) {
      // Same side, one end higher: by way of a point level with the top, so as not to cut through the step's corner. Just
      // short of the step's face for choice (a ray along the lower surface finds it); straight over the lower end where
      // that way is blocked, or the bug's back would be in something on it.
      const up = dh > 0, h = up ? dh : -dh, lx = up ? ax : bx, ly = up ? ay : by, lz = up ? az : bz, g = Math.min(0.5, h * 0.5);
      const ux = (up ? bx - ax : ax - bx) - N[0] * h, uy = (up ? by - ay : ay - by) - N[1] * h, uz = (up ? bz - az : az - bz) - N[2] * h, D = len(ux, uy, uz);
      const hit = D > 1.5 ? rc(lx + N[0] * g, ly + N[1] * g, lz + N[2] * g, ux / D, uy / D, uz / D, D) : null, late = hit && hit.t > 1.4 ? (hit.t - 0.7) / D : 0;
      const via = s => {              // the point to go by, s of the way along from over the lower end -> 0 blocked, 1 free, 2 free for the feet only
        qx = lx + ux * s + N[0] * h; qy = ly + uy * s + N[1] * h; qz = lz + uz * s + N[2] * h;
        const mx = (ax + qx) / 2, my = (ay + qy) / 2, mz = (az + qz) / 2, wx = (bx + qx) / 2, wy = (by + qy) / 2, wz = (bz + qz) / 2, kx = N[0] * k, ky = N[1] * k, kz = N[2] * k;
        if (ps(qx, qy, qz) || ps(mx, my, mz) || ps(wx, wy, wz)) return 0;
        return ps(qx + kx, qy + ky, qz + kz) || ps(mx + kx, my + ky, mz + kz) || ps(wx + kx, wy + ky, wz + kz) ? 2 : 1;
      };
      q = 1; fit = late ? via(late) : 0;
      if (fit !== 1) { const f0 = via(0); if (f0 === 1 || !fit) fit = f0; else via(late); }
      if (!fit) return 0;
    } else if (f2 !== f && c2 !== nv.c) {         // round an outside edge: by way of a point just off the edge
      const M = NRM[f2], d = (bx - ax) * M[0] + (by - ay) * M[1] + (bz - az) * M[2] + 0.7, k2 = k * 0.7071;
      q = 1; qx = ax + M[0] * d + N[0] * 0.7; qy = ay + M[1] * d + N[1] * 0.7; qz = az + M[2] * d + N[2] * 0.7;
      if (ps(qx, qy, qz) || ps((ax + qx) / 2, (ay + qy) / 2, (az + qz) / 2) || ps((bx + qx) / 2, (by + qy) / 2, (bz + qz) / 2)) return 0;
      if (ps(qx + (N[0] + M[0]) * k2, qy + (N[1] + M[1]) * k2, qz + (N[2] + M[2]) * k2)) fit = 2;
    } else if (ps((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)) return 0;
    nv.q = q; nv.qx = qx; nv.qy = qy; nv.qz = qz; nv.bx = bx; nv.by = by; nv.bz = bz; nv.tc = c2; nv.tf = f2;
    nv.l1 = q ? len(qx - ax, qy - ay, qz - az) : 0;
    nv.len = Math.max(0.05, q ? nv.l1 + len(bx - qx, by - qy, bz - qz) : len(bx - ax, by - ay, bz - az));
    return fit;
  }
  // put the bug where its step has got to, and turn its up and fwd smoothly
  function pose(e, nv, dt, moving) {
    let x = nv.ax, y = nv.ay, z = nv.az, dx = 0, dy = 0, dz = 0, w = 0;
    if (nv.tc >= 0) {
      w = nv.s / nv.len;
      if (nv.q && nv.s < nv.l1) { const t = nv.s / nv.l1; dx = nv.qx - x; dy = nv.qy - y; dz = nv.qz - z; x += dx * t; y += dy * t; z += dz * t; }
      else if (nv.q) { const t = (nv.s - nv.l1) / (nv.len - nv.l1 || 1); dx = nv.bx - nv.qx; dy = nv.by - nv.qy; dz = nv.bz - nv.qz; x = nv.qx + dx * t; y = nv.qy + dy * t; z = nv.qz + dz * t; }
      else { dx = nv.bx - x; dy = nv.by - y; dz = nv.bz - z; x += dx * w; y += dy * w; z += dz * w; }
    }
    const N0 = NRM[nv.f], N1 = nv.tc >= 0 ? NRM[nv.tf] : N0, up = e.up, fw = e.fwd, a = Math.min(1, dt * 14), k = e.h * 0.5;
    const tx = N0[0] + (N1[0] - N0[0]) * w, ty = N0[1] + (N1[1] - N0[1]) * w, tz = N0[2] + (N1[2] - N0[2]) * w;       // the up it is turning to
    const ux = up[0] + (tx - up[0]) * a, uy = up[1] + (ty - up[1]) * a, uz = up[2] + (tz - up[2]) * a;
    let l = len(ux, uy, uz);
    if (l > 0.2) { up[0] = ux / l; up[1] = uy / l; up[2] = uz / l; } else { up[0] = N1[0]; up[1] = N1[1]; up[2] = N1[2]; }
    if (moving && (l = len(dx, dy, dz)) > 1e-4) { const b = Math.min(1, dt * 10); fw[0] += (dx / l - fw[0]) * b; fw[1] += (dy / l - fw[1]) * b; fw[2] += (dz / l - fw[2]) * b; }
    // a small shift of its own along the surface, so that bugs on the same spot do not stand inside each other (none round
    // an edge or on a step, where the way was looked at for the bug's body)
    const same = nv.tc < 0 || (nv.tf === nv.f && !nv.q), A = NRM[LAT[nv.f][0]], B = NRM[LAT[nv.f][2]], g = Math.min(1, dt * (same ? 5 : 20));
    nv.ox += ((same ? A[0] * nv.o1 + B[0] * nv.o2 : 0) - nv.ox) * g; nv.oy += ((same ? A[1] * nv.o1 + B[1] * nv.o2 : 0) - nv.oy) * g; nv.oz += ((same ? A[2] * nv.o1 + B[2] * nv.o2 : 0) - nv.oz) * g;
    e.moving = !!moving;
    if (!ps(x + nv.ox, y + nv.oy, z + nv.oz)) { x += nv.ox; y += nv.oy; z += nv.oz; } else if (ps(x, y, z)) { x = e.x; y = e.y; z = e.z; }       // never into a solid: stay where it was
    e.x = x; e.y = y; e.z = z;
    // still leaning from the last turn, its back may be in something that stands beside it: then it straightens at once
    if (ps(x + up[0] * k, y + up[1] * k, z + up[2] * k)) { l = len(tx, ty, tz) || 1; up[0] = tx / l; up[1] = ty / l; up[2] = tz / l; }
    square(e);
  }
  // walk on at this speed; whenever the bug stands on a spot, pick(nv) names the next one (a number in QC/QF, or -1 to stay).
  // A step that is blocked is passed over for the next best, and so is a tight one, unless it is on a set path or nothing
  // else is left. Where Nav.shun says no to the spot chosen, the bug waits on its spot, and the answer is 1 as if it walked.
  function move(e, speed, dt, pick) {
    const nv = nav(e); if (!nv) return 0;
    let moving = 0, waits = 0;
    if (speed > 0) {
      nv.s += speed * dt;
      for (let it = 0; it < 8; it++) {
        if (nv.tc < 0) {
          const pi = nv.pi;
          let i = -1, tight = -1; nv.ban = 0;
          for (let tries = 0; tries < 3; tries++) {
            i = pick(nv); if (i < 0) break;
            const fit = setEdge(nv, QC[i], QF[i]);
            if (fit === 1 || (fit && pick === pickPath)) break;
            if (fit && tight < 0) tight = QC[i] * 8 + QF[i];
            nv.tc = -1; nv.ban |= 1 << i; i = -1;
          }
          if (i < 0 && tight >= 0 && setEdge(nv, tight >>> 3, tight & 7)) i = 0;
          if (i >= 0 && Nav.shun && Nav.shun(nv.bx, nv.by, nv.bz, NRM[nv.tf])) { nv.tc = -1; nv.pi = pi; waits = 1; i = -1; }
          if (i < 0) { nv.s = 0; break; }
        }
        moving = 1;
        if (nv.s < nv.len) break;
        nv.s -= nv.len; nv.c = nv.tc; nv.f = nv.tf; nv.ax = nv.bx; nv.ay = nv.by; nv.az = nv.bz; nv.tc = -1;
      }
      if (nv.tc < 0) nv.s = 0;
    }
    pose(e, nv, dt, moving);
    return moving || waits;
  }
  // the size the bug counts as where it stands: a bug put into a crack too small for it may crawl on as a smaller one until it is out
  function eff(nv) { const v = cls(idOf(nv.c, nv.f), nv.c, nv.f); return v && v < nv.k ? v : nv.k; }
  // the next spot downhill towards the player from (c, f) for size k: a number in QC/QF or -1. ARR says why not: 0 no way known, 2 at the lowest spot.
  function descend(c, f, k, flat, ban) {
    const F = field(k), du = val(F, idOf(c, f)), tu = TIER, n = nbrs(c, f, flat), pl = p, px = pl.x, py = pl.y + 3, pz = pl.z;
    let best = -1, bs = 1e18;
    if (tu === 0) F.hot = frame;
    for (let i = 0; i < n; i++) {
      if (ban >> i & 1) continue;
      const c2 = QC[i], f2 = QF[i], id2 = idOf(c2, f2);
      if (cls(id2, c2, f2) < k) continue;
      const dv = val(F, id2); let s;
      if (TIER < tu) s = dv - 1e9 * (tu - TIER);            // it has a newer answer than this spot: that way lies the player
      else if (TIER > tu || dv >= du) continue;
      else s = dv + QW[i];
      cellXYZ(c2); s += len(CX - px, CY - py, CZ - pz) * 0.02;      // between equals, the one nearer the player as the crow flies: straighter paths
      if (s < bs) { bs = s; best = i; }
    }
    ARR = best >= 0 ? 1 : tu === 3 ? 0 : 2;
    return best;
  }
  const pickDown = nv => descend(nv.c, nv.f, eff(nv), nv.k === 3, nv.ban);
  function pickUp(nv) {
    const k = eff(nv), F = field(k), c = nv.c, f = nv.f, du = val(F, idOf(c, f)), tu = TIER, n = nbrs(c, f, nv.k === 3);
    let best = -1, bs = du;
    if (tu < 3) for (let i = 0; i < n; i++) {
      if (nv.ban >> i & 1) continue;
      const c2 = QC[i], f2 = QF[i], id2 = idOf(c2, f2);
      if (cls(id2, c2, f2) < k) continue;
      const dv = val(F, id2);
      if (TIER === tu && dv > bs) { bs = dv; best = i; }
    }
    return best;
  }
  let SC = null, SM = 0;
  function pickScore(nv) {
    const k = eff(nv), F = field(k), c = nv.c, f = nv.f, N = NRM[f];
    cellXYZ(c);
    let v = val(F, idOf(c, f)), best = -1, bs = SC(CX - N[0] * 2, CY - N[1] * 2, CZ - N[2] * 2, v === INF ? Infinity : v / U, f) - SM;
    if (TIER === 0) F.hot = frame;
    const n = nbrs(c, f, nv.k === 3);
    for (let i = 0; i < n; i++) {
      if (nv.ban >> i & 1) continue;
      const c2 = QC[i], f2 = QF[i], id2 = idOf(c2, f2), M = NRM[f2];
      if (cls(id2, c2, f2) < k) continue;
      v = val(F, id2); cellXYZ(c2);
      const s = SC(CX - M[0] * 2, CY - M[1] * 2, CZ - M[2] * 2, v === INF ? Infinity : v / U, f2);
      if (s < bs) { bs = s; best = i; }
    }
    return best;
  }
  function pickPath(nv) {
    const pt = nv.path; if (!pt || nv.pi >= pt.length) return -1;
    const want = pt[nv.pi], n = nbrs(nv.c, nv.f, nv.k === 3);
    for (let i = 0; i < n; i++) if (!(nv.ban >> i & 1) && QC[i] * 8 + QF[i] === want) { nv.pi++; return i; }
    nv.path = null;
    return -1;
  }

  // ---- a way to somewhere other than the player: a search (A*) that takes at most 160 spots a frame, one bug's search at a time ----
  const HN = 16384, hK = new Int32Array(HN), hG = new Float32Array(HN), hP = new Int32Array(HN), hS = new Uint32Array(HN), hC = new Uint32Array(HN), heapS = new Int32Array(HN), heapF = new Float32Array(HN);
  const RT = { nv: null, at: -9, goal: 0, gx: 0, gy: 0, gz: 0, k: 1, flat: false, used: 0, left: 0, best: 0, bestH: 0, found: false };      // the search that is on, and whose it is
  let hStamp = 0, heapN = 0, routeT = -1, routeLeft = 0;
  function slot(key) { let i = Math.imul(key, 0x9E3779B1) >>> 18; while (hS[i] === hStamp && hK[i] !== key) i = (i + 1) & (HN - 1); return i; }
  function hpush(s, f) {
    if (heapN >= HN) return;
    let i = heapN++;
    while (i > 0) { const j = (i - 1) >> 1; if (heapF[j] <= f) break; heapF[i] = heapF[j]; heapS[i] = heapS[j]; i = j; }
    heapF[i] = f; heapS[i] = s;
  }
  function hpop() {
    const top = heapS[0], f = heapF[--heapN], s = heapS[heapN];
    let i = 0;
    for (;;) { let j = i * 2 + 1; if (j >= heapN) break; if (j + 1 < heapN && heapF[j + 1] < heapF[j]) j++; if (heapF[j] >= f) break; heapF[i] = heapF[j]; heapS[i] = heapS[j]; i = j; }
    heapF[i] = f; heapS[i] = s;
    return top;
  }
  function routeBegin(nv, c0, f0, c1, f1, k, flat) {
    hStamp++; heapN = 0;
    cellXYZ(c1); RT.gx = CX; RT.gy = CY; RT.gz = CZ;
    cellXYZ(c0);
    const s0 = slot(c0 * 8 + f0), h = len(CX - RT.gx, CY - RT.gy, CZ - RT.gz);
    hS[s0] = hStamp; hK[s0] = c0 * 8 + f0; hG[s0] = 0; hP[s0] = -1; hpush(s0, h * U);
    RT.nv = nv; RT.at = frame; RT.goal = c1 * 8 + f1; RT.k = k; RT.flat = flat; RT.used = 1; RT.left = 6000; RT.best = s0; RT.bestH = h;
  }
  // carry the search on with what is left of this frame's share. Null: still looking. Else the spots to walk (cell * 8 + side,
  // first step first): all the way, or, when the search ran out, as far as the spot it found nearest.
  function routeStep() {
    const gx = RT.gx, gy = RT.gy, gz = RT.gz, goal = RT.goal, k = RT.k, flat = RT.flat;
    let found = -1;
    while (heapN && RT.left > 0 && routeLeft > 0) {
      const s = hpop(), key = hK[s];
      if (hC[s] === hStamp) continue;
      if (key === goal) { found = s; break; }
      hC[s] = hStamp; RT.left--; routeLeft--;
      const g = hG[s], n = nbrs(key >>> 3, key & 7, flat);
      for (let i = 0; i < n; i++) {
        const c2 = QC[i], f2 = QF[i];
        if (cls(idOf(c2, f2), c2, f2) < k) continue;
        const t = slot(c2 * 8 + f2), ng = g + QW[i];
        if (hS[t] === hStamp) { if (hC[t] === hStamp || ng >= hG[t]) continue; } else { if (RT.used > 12000) continue; hS[t] = hStamp; hK[t] = c2 * 8 + f2; RT.used++; }
        hG[t] = ng; hP[t] = s;
        cellXYZ(c2);
        const h = len(CX - gx, CY - gy, CZ - gz);
        if (h < RT.bestH) { RT.bestH = h; RT.best = t; }
        hpush(t, ng + h * U * 1.25);       // (the straight line counts for a quarter more than it measures: far fewer spots looked at, for a way that is seldom longer)
      }
    }
    if (found < 0 && heapN && RT.left > 0) return null;
    RT.found = found >= 0;
    const out = [];
    for (let s = found >= 0 ? found : RT.best; hP[s] >= 0; s = hP[s]) out.push(hK[s]);
    return out.reverse();
  }

  Object.assign(Nav, {
    ready: false,       // true once the map is built
    budget: 1200,       // how many spots the floods may visit in a frame
    stats: null,        // after a build: { ms, cells, spots, bytes }
    build,              // build() makes the map now (it is made by itself on first use, and when a sandbox level starts)
    bytes,              // bytes() -> the memory the map holds now
    lum,                // lum(x, y, z) -> the baked light at a place, about 0.1 dark to 1 and more (AI.dark overrides it)
    // sizeOf(bug or kind) -> 1 small, 2 medium, 3 big
    sizeOf(e) { return typeof e === 'string' ? SIZE[e] || 2 : SIZE[e.type] || (e.h > 7 ? 3 : e.h > 3.5 ? 2 : 1); },
    // nearest(x, y, z, maxDist, size) -> the nearest standing spot { x, y, z, up } (up: unit vector away from the surface), or null.
    // maxDist defaults to 24 cm, size (1 small, 2 medium, 3 big and on a floor) to 1.
    nearest(x, y, z, maxDist, size) {
      if (!Nav.ready) build();
      if (!find(x, y, z, maxDist === undefined ? 24 : maxDist, size || 1, size === 3)) return null;
      const c = FC, f = FF, N = NRM[f];
      if (!spot(c, f, 0, 0)) { cellXYZ(c); PX = CX - N[0] * 1.9; PY = CY - N[1] * 1.9; PZ = CZ - N[2] * 1.9; }
      return { x: PX, y: PY, z: PZ, up: [N[0], N[1], N[2]] };
    },
    // dist(x, y, z) -> how far a small bug has to crawl from there to the player, in cm (Infinity when no way is known).
    // The answer is kept fresh while somebody asks; the first one after a pause may be a few seconds old.
    dist(x, y, z) {
      if (!Nav.ready) build();
      const F = field(1);
      if (!find(x, y, z, 24, 1, false)) return Infinity;
      const v = val(F, idOf(FC, FF));
      return v === INF ? Infinity : v / U + FD;
    },
    // spotsNear(x, y, z, radius, n, opt) -> up to n standing spots { x, y, z, up } scattered within radius of a point.
    // opt: { size: 1..3, side: 'floor' | 'wall' | 'ceiling', apart: least cm between two of them }
    spotsNear(x, y, z, radius, n, opt) {
      if (!Nav.ready) build();
      const out = [], k = opt && opt.size || 1, side = opt && opt.side, apart = opt && opt.apart !== undefined ? opt.apart : Math.min(12, radius / 3);
      for (let tries = n * 14; tries > 0 && out.length < n; tries--) {
        const a = Math.random() * 6.2832, b = Math.random() * 2 - 1, r = radius * Math.cbrt(Math.random()), s = Math.sqrt(1 - b * b);
        if (!find(x + Math.cos(a) * s * r, y + b * r, z + Math.sin(a) * s * r, 16, k, k === 3)) continue;
        const c = FC, f = FF, N = NRM[f];
        if (side && side !== (f === 2 ? 'floor' : f === 3 ? 'ceiling' : 'wall')) continue;
        if (!spot(c, f, 0, 0) || len(PX - x, PY - y, PZ - z) > radius) continue;
        let ok = true;
        for (const o of out) if (len(o.x - PX, o.y - PY, o.z - PZ) < apart) { ok = false; break; }
        if (ok) out.push({ x: PX, y: PY, z: PZ, up: [N[0], N[1], N[2]] });
      }
      return out;
    },

    // ---- for the brains (js/ai.js). A bug moved by these stands on the map (bug.nv): they set its x, y, z, up, fwd, yaw and moving. ----
    // shun: null, or a function (x, y, z, up) -> true for a spot the walks below must not step onto: the bug waits where it
    // is instead. Set it just before a walk and take it away after (js/ai.js: a stalker keeping out of the player's sight).
    shun: null,
    // attach(bug, size) -> true once the bug stands on the nearest spot that takes it (false, and bug.nv = null: none within 48 cm).
    // To take a bug off the map (a leap, a fall), set bug.nv = null and move it yourself; attach puts it back.
    attach,
    // chase(bug, speed, dt) -> 1 walking towards the player by its size's shortest way, 2 as near as it gets, 0 no way known (it waits)
    chase(e, speed, dt) { ARR = 0; return move(e, speed, dt, pickDown) ? 1 : ARR; },
    // flee(bug, speed, dt) -> 1 walking the way that leads furthest from the player, 0 nowhere further to go
    flee(e, speed, dt) { return move(e, speed, dt, pickUp); },
    // steer(bug, speed, dt, score, margin) -> 1 walking to whichever spot next door scores lowest, 0 staying (none scores lower
    // than here by more than margin). score(x, y, z, d, side): the spot's place, its distance to the player by this size's
    // ways in cm (Infinity: none known) and its side (2 floor, 3 ceiling, others walls).
    steer(e, speed, dt, score, margin) { SC = score; SM = margin || 0; return move(e, speed, dt, pickScore); },
    // goTo(bug, x, y, z, speed, dt, whole) -> 1 on its way to the spot nearest that point (or standing a moment while the way
    // is looked for), 2 there, 0 no way found (try somewhere else, or again from another spot). Call it every frame with the
    // same place while it should go on. The search gives up after 6000 spots: the bug then goes as far as the spot it found
    // nearest, or with `whole` not at all (0): for places near by, where half a way is worse than none.
    goTo(e, x, y, z, speed, dt, whole) {
      const nv = nav(e); if (!nv) return 0;
      if (RT.nv === nv) {             // its search is on: carry on with it, standing still meanwhile
        RT.at = frame;
        if (routeT !== frame) { routeT = frame; routeLeft = 160; }
        const path = routeLeft > 0 ? routeStep() : null;
        if (!path) { pose(e, nv, dt, 0); return 1; }
        RT.nv = null; nv.path = path; nv.pi = 0; nv.stuck = !path.length || !!(whole && !RT.found);
      } else {
        // a new place to go; or the same again, after no way was found, from another spot
        if ((Math.abs(x - nv.gx) + Math.abs(y - nv.gy) + Math.abs(z - nv.gz) > 6 || (nv.stuck && nv.sk !== nv.c * 8 + nv.f)) && time >= nv.gt) { nv.gx = x; nv.gy = y; nv.gz = z; nv.gt = time + 0.6; nv.gk = -2; nv.path = null; nv.stuck = false; }
        if (!nv.path && !nv.stuck && nv.tc < 0 && nv.gk !== nv.c * 8 + nv.f && (!RT.nv || frame - RT.at > 2)) {      // a search starts where the bug stands, once no other bug's is on
          const k = eff(nv), flat = nv.k === 3;
          if (!find(nv.gx, nv.gy, nv.gz, 24, k, flat)) nv.stuck = true;
          else if ((nv.gk = FC * 8 + FF) !== nv.c * 8 + nv.f) routeBegin(nv, nv.c, nv.f, FC, FF, k, flat);
        }
      }
      if (nv.stuck) { nv.sk = nv.c * 8 + nv.f; nv.path = null; pose(e, nv, dt, 0); return 0; }
      if (nv.tc < 0 && nv.c * 8 + nv.f === nv.gk) { pose(e, nv, dt, 0); return 2; }
      if (!move(e, speed, dt, pickPath) && nv.path && nv.tc < 0) nv.path = null;      // the way ended short of it (the search ran out, or the way broke): search again from here
      return 1;
    },
    // hold(bug, dt): stand still (it still settles its up and fwd)
    hold(e, dt) { const nv = nav(e); if (nv) pose(e, nv, dt, 0); },
    // crawl(bug) -> the bug's distance to the player by its own size's ways, in cm (Infinity: none known). For the medium
    // ones floor and light count for more than they measure.
    crawl(e) { const nv = nav(e); if (!nv) return Infinity; const v = val(field(eff(nv)), idOf(nv.c, nv.f)); return v === INF ? Infinity : v / U; },
    // ahead(x, y, z, steps, out) -> true and out = [x, y, z]: the place `steps` spots along the small bugs' way to the player
    // from the spot nearest the point, held up to 8 cm off the surface (a mark for a flyer that cannot see the player to steer by)
    ahead(x, y, z, steps, out) {
      if (!Nav.ready) build();
      if (!find(x, y, z, 40, 1, false)) return false;
      let c = FC, f = FF;
      for (let i = 0; i < steps; i++) { const j = descend(c, f, 1, false, 0); if (j < 0) break; c = QC[j]; f = QF[j]; }
      if (!spot(c, f, 0, 0)) return false;
      const N = NRM[f], h = Math.max(0, Math.min(8, probe(boxesAt(), PX, PY, PZ, f, 10) - 2));
      out[0] = PX + N[0] * h; out[1] = PY + N[1] * h; out[2] = PZ + N[2] * h;
      return true;
    },
    // fly(bug, x, y, z, speed, dt): a flyer (an upright bug, not on the map) heads for a point through the air. It never enters
    // a box: it looks ahead and slides along what is in the way, and what it still bumps into stops it.
    fly(e, tx, ty, tz, speed, dt) {
      const cy = e.y + e.h / 2;
      let dx = tx - e.x, dy = ty - cy, dz = tz - e.z;
      const d = len(dx, dy, dz) || 1;
      dx /= d; dy /= d; dz /= d;
      if ((e.ft = (e.ft || 0) - dt) <= 0) {
        e.ft = 0.1;
        const h = rc(e.x, cy, e.z, dx, dy, dz, Math.min(d, 22));
        if (h && h.t < d - 0.5 && h.ax >= 0) { e.fa = h.ax; e.fs = h.s; e.fh = 0.35; }
      }
      if (e.fh > 0) {                 // something in the way: along it instead of into it, and upwards if that leaves nothing
        e.fh -= dt;
        if (e.fa === 0 && dx * e.fs < 0) dx = 0; else if (e.fa === 1 && dy * e.fs < 0) dy = 0; else if (e.fa === 2 && dz * e.fs < 0) dz = 0;
        if (len(dx, dy, dz) < 0.3) { if (e.fa === 1) dx += 1; else dy += 1; }
        const l = len(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      }
      const ac = speed * 5 * dt;
      e.vx = approach(e.vx, dx * speed, ac); e.vy = approach(e.vy, dy * speed, ac); e.vz = approach(e.vz, dz * speed, ac);
      const f = mv(e, e.vx * dt, e.vy * dt, e.vz * dt);
      if (f.bx) e.vx *= -0.4; if (f.by) e.vy *= -0.4; if (f.bz) e.vz *= -0.4;
      if (Math.abs(e.vx) + Math.abs(e.vz) > 1) e.yaw = Math.atan2(e.vx, -e.vz);
      e.moving = true;
    }
  });
})();
