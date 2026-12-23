// Tiny Bug Hunter — js/cat.js: the house cat (the Hunt, in the houses of T.homes; Greg 12-22: "maybe the cat is one that like you can't
// kill ... maybe it's not after you, but you could like disturb it"). She is not a bug: she is in no list of them, nothing counts her,
// nothing kills her, and she is still there when the stalker is dead.
//   ASLEEP    on something soft, breathing loud enough to be found by. The noise he makes (the 'noise' hook with a `what`: js/core.js;
//             how far each carries: Stealth.reach) wakes her a stage at a time (Cat.wake 0..1: T.stage): an ear turns, her eyes open,
//             she is up. Left in peace she settles again. Each nest destroyed makes her sleep lighter.
//   HUNTING   she goes to what she heard, looks about, and once she sees him creeps up low, wriggles (T.wind s: the moment to move) and
//             pounces, or runs him down. A swat takes a heart and throws him across the room; then she sits and watches what he does.
//             Still beside her after two of those: she bites. She walks the floors and jumps on the furniture; walls, ducts and low gaps
//             are too small for her, but her paw comes in after him (T.reach).
//   AWAY      a bottle cap is worth more to her than he is, for a while. A blast close by, the vacuum or the cutter sends her running;
//             she comes back. Shots only annoy her. Out of sight long enough she gets bored, and goes to nap somewhere new.
// Her way about: a map of every place she could stand (made a little a frame, M below), with walks and jumps between them.
// js/pace.js may send her (Cat.can, Cat.stir). js/models-cat.js draws her. Her dice are her own. The address: ?cat=off (tools/harness.js
// adds that to every test's address that does not name cat=); ?cat=awake, she is up from the start. tools/test-cat.js tests it.
(function () {
  'use strict';
  const T = {
    homes: ['house', 'farmhouse'],
    diff: { easy: { wake: 0.7, chase: 70, wind: 1.35 }, normal: { wake: 1, chase: 84, wind: 1 }, hard: { wake: 1.35, chase: 96, wind: 0.8 } },
    // waking: a noise that reaches her adds [0], and up to [1] more the nearer it is; at most one every `gap` s; all of it up to `light` more
    // with every nest gone; it goes down by `calm` a second once it has been quiet for `quiet` s; just asleep again, only half counts for `deep` s
    // (what runs on and on, the cutter and the vacuum: that share of it each time)
    noise: [0.08, 0.4], on: { cutter: 0.25, vacuum: 0.25 }, gap: 0.5, light: 0.7, calm: 0.03, quiet: 2.5, deep: 40, touch: 0.6, shot: 0.35,
    stage: [0.3, 0.65],                           // the ear turns, the eyes open; at 1 she is up
    rise: 1.7,                                    // s she takes to get up and stretch
    speed: { walk: 38, trot: 62, stalk: 26, flee: 150, home: 30 }, chase: 3.6,      // cm/s (the chase: T.diff); s she can run him down for
    sight: [100, 430], near: 34, fov: -0.15,      // she sees him this far off (hidden, plain); this near whatever way she faces; the cosine she sees out to
    interest: [40, 60], longest: 100, hole: 9,    // s she keeps at it without seeing him; s one hunt lasts at most; s she waits at a hole he is in
    look: [2.2, 4], wind: 1, pounce: [28, 95], air: 0.34, land: 15, rest: 0.9,      // looking about; the wriggle; how near she pounces from; the leap; how near him it has to come down; s after a miss
    reach: 30, swat: 0.42, every: [2.4, 3.8], gloat: [1.7, 2.5], hits: 2, away: 60,      // cm her paw reaches from her chest; s it is up before it falls; s between tries at a hole; s she sits back after a hit; swats before she bites, unless he got this far away
    throwOff: [165, 78], bite: 2,                 // how hard a swat throws him, out and up; the hearts a bite costs
    fright: { bang: 140, mortar: 140, vacuum: 80, cutter: 70 }, hide: [9, 14], bold: 0.75,      // what sends her running, within how many cm; s she stays away, times this for each time before in one hunt
    cap: 8,                                       // s she plays with a bottle cap (less each time in one hunt)
    nap: { clear: 220, y: [12, 150] },            // she sleeps at least this far from where he comes in, on something this high if there is any
    size: { r: 7, low: 3, h: 25, up: 18 },        // her body: half its width, that of her legs, how tall, how high her belly
    map: { cell: 12, climb: 23, jump: 95, drop: 170, gap: 3, cols: 30, links: 40 }      // the map: cm between places, what she walks up, jumps up and down, across (cells); columns and places done a frame
  };
  const OFF = params.get('cat') === 'off';
  let seed = 11;
  const rnd = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 4294967296, pick = a => a[0] + rnd() * (a[1] - a[0]);
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const C = window.Cat = { tune: T, on: false, state: 'off', x: 0, y: 0, z: 0, yaw: 0, wake: 0, speed: 0, walked: 0, low: 0, sit: 0, sleep: 1, paw: 0, ear: 0, eyes: 0, air: null, t: 0,
    can, stir, stage, hunting: () => C.on && HUNT[C.state] === 1, map: () => M, blip, says: '', hits: 0, sees: false, noise, near: nodeNear, path: find, to };
  const HUNT = { rise: 1, seek: 1, look: 1, stalk: 1, wind: 1, pounce: 1, chase: 1, swat: 1, gloat: 1, watch: 1, play: 1, fright: 1, hide: 1 };
  const tell = (k, a, b) => { if (window.Stealth) Stealth.tell(k, a, b); };
  const DF = () => T.diff[S.diff] || T.diff.normal;
  const snd = (n, v, k) => Snd.at(n, C.x, C.y + 12, C.z, v, k);

  // ---- the map of where she can stand ----
  // M.x M.y M.z the places; M.col[i + j * nx] the places over one spot of the floor plan; M.link[id] = [to, cost, jump, to, cost, jump ...]
  let M = null, ML = null;
  function begin() {
    const q = L.rooms || []; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (const r of q) { x0 = Math.min(x0, r[0]); z0 = Math.min(z0, r[2]); x1 = Math.max(x1, r[3]); z1 = Math.max(z1, r[5]); }
    const c = T.map.cell, nx = Math.ceil((x1 - x0) / c), nz = Math.ceil((z1 - z0) / c);
    M = { x0, z0, nx, nz, x: [], y: [], z: [], col: new Array(nx * nz), link: [], soft: [], at: 0, linked: 0, ready: false, comp: null };
    ML = L;
  }
  const B0 = { x: 0, y: 0, z: 0, r: 0, h: 0 };
  function clearBox(x, y, z, r, h) { B0.x = x; B0.y = y; B0.z = z; B0.r = r; B0.h = h; for (const b of touching(B0)) if (overlap(B0, b)) return false; return true; }
  const fits = (x, y, z) => clearBox(x, y + 1, z, T.size.low, T.size.h - 1) && clearBox(x, y + T.size.up, z, T.size.r, T.size.h - T.size.up);
  function column(k) {
    const i = k % M.nx, j = k / M.nx | 0, x = M.x0 + (i + 0.5) * T.map.cell, z = M.z0 + (j + 0.5) * T.map.cell, ids = [], ys = [];
    for (const b of near(x, KILLY, z, x, 600, z)) {
      if (b.mat === 'H' || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
      const y = topAt(b, x, z); if (!ys.some(q => Math.abs(q - y) < 0.5)) ys.push(y);
    }
    for (const y of ys) if (fits(x, y, z)) { ids.push(M.x.length); M.x.push(x); M.y.push(y); M.z.push(z); M.link.push(null); }
    M.col[k] = ids;
  }
  function open(ax, ay, az, bx, by, bz) { const dx = bx - ax, dy = by - ay, dz = bz - az, l = len(dx, dy, dz); return l < 0.01 || !raycast(ax, ay, az, dx / l, dy / l, dz / l, l); }
  function links(a) {
    const out = M.link[a] = [], c = T.map, i = Math.round((M.x[a] - M.x0) / c.cell - 0.5), j = Math.round((M.z[a] - M.z0) / c.cell - 0.5), ax = M.x[a], ay = M.y[a], az = M.z[a];
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      let walk = false, up = false, down = false, over = false;
      for (let d = 1; d <= c.gap; d++) {
        const u = i + di * d, v = j + dj * d; if (u < 0 || v < 0 || u >= M.nx || v >= M.nz) break;
        for (const b of M.col[u + v * M.nx]) {
          const dy = M.y[b] - ay, flat = Math.hypot(M.x[b] - ax, M.z[b] - az);
          if (Math.abs(dy) <= c.climb) {
            if (d === 1) { const h = Math.max(ay, M.y[b]) + T.size.up; if (open(ax, h, az, M.x[b], h, M.z[b])) { walk = true; out.push(b, flat + Math.abs(dy), 0); } }
            else if (!walk && !over && hop(a, b)) { over = true; out.push(b, flat + 40, 1); }
          } else if (dy > 0 ? !up && dy <= c.jump : !down && -dy <= c.drop) {
            if (hop(a, b)) { if (dy > 0) up = true; else down = true; out.push(b, flat + 40 + Math.abs(dy) * 0.6, 1); }
          }
        }
      }
    }
  }
  function hop(a, b) { const h = Math.max(M.y[a], M.y[b]) + 14; return open(M.x[a], M.y[a] + 4, M.z[a], M.x[a], h, M.z[a]) && open(M.x[a], h, M.z[a], M.x[b], h, M.z[b]) && open(M.x[b], h, M.z[b], M.x[b], M.y[b] + 2, M.z[b]); }
  // something big moved (the bookcase: js/secrets.js; not the cutter's holes, which she does not fit through): a new map is made beside
  // the old one, a little a frame, and takes its place when it is done
  let NX = null, stale = false;
  on('world', b => { if (M && (b[3] - b[0] > 40 || b[5] - b[2] > 40) && b[4] - b[1] > 20) stale = true; });
  function remake() {
    if (!M || !M.ready || C.air || (!stale && !NX)) return;
    const old = M;
    if (stale) { stale = false; begin(); NX = M; } else M = NX;
    if (build(T.map.cols, T.map.links)) { NX = null; C.path = null; C.goal = -1; C.done = false; C.bed = C.away = undefined; C.gather = undefined; gs = null; } else M = old;
  }
  // a little more of it; true once it is all there
  function build(cols, lnk) {
    if (!M || ML !== L) begin();
    if (M.ready) return true;
    const n = M.nx * M.nz;
    for (let q = 0; q < cols && M.at < n; q++) column(M.at++);
    if (M.at < n) return false;
    // the ways from place to place, outwards from the floor where he comes in: what she can get to (comp), and back from
    if (!M.comp) { const s = L.spawn, a = nodeNear(s.x, s.y, s.z, true); M.comp = new Uint8Array(M.x.length); M.Q = []; if (a >= 0) { M.comp[a] = 1; M.Q.push(a); } }
    const Q = M.Q, ok = M.comp;
    for (let q = 0; q < lnk && M.linked < Q.length; q++) { const a = Q[M.linked++]; links(a); const l = M.link[a]; for (let k = 0; k < l.length; k += 3) if (!ok[l[k]]) { ok[l[k]] = 1; Q.push(l[k]); } }
    if (M.linked < Q.length) return false;
    if (Q.length) {
      const from = Q[0], back = M.x.map(() => []), can = new Uint8Array(M.x.length), P = [from]; can[from] = 1;
      for (const a of Q) { const l = M.link[a]; for (let k = 0; k < l.length; k += 3) back[l[k]].push(a); }
      for (let h = 0; h < P.length; h++) for (const a of back[P[h]]) if (!can[a]) { can[a] = 1; P.push(a); }
      for (let a = 0; a < ok.length; a++) ok[a] &= can[a];
    }
    return (M.ready = true);
  }
  // the place nearest to a spot (-1: none within 60 cm across); any: also one she cannot get to
  function nodeNear(x, y, z, any) {
    const c = T.map.cell, i = Math.floor((x - M.x0) / c), j = Math.floor((z - M.z0) / c); let best = -1, bd = 1e9;
    for (let dj = -5; dj <= 5; dj++) for (let di = -5; di <= 5; di++) {
      const u = i + di, v = j + dj; if (u < 0 || v < 0 || u >= M.nx || v >= M.nz) continue;
      for (const n of M.col[u + v * M.nx]) { if (!any && !(M.comp && M.comp[n])) continue; const d = Math.hypot(M.x[n] - x, M.z[n] - z) + 1.6 * Math.abs(M.y[n] - y); if (d < bd) { bd = d; best = n; } }
    }
    return best;
  }
  // the way from one place to another: a list of [place, jump], or null (A*)
  let gs = null, cf = null, cj = null, st = null, stamp = 0;
  function find(a, b) {
    if (a < 0 || b < 0) return null;
    const n = M.x.length;
    if (!gs || gs.length !== n) { gs = new Float32Array(n); cf = new Int32Array(n); cj = new Uint8Array(n); st = new Int32Array(n); stamp = 0; }
    stamp++;
    const H = [], F = [], est = k => Math.hypot(M.x[k] - M.x[b], M.z[k] - M.z[b]);
    const push = (k, f) => { let i = H.length; H.push(k); F.push(f); while (i > 0) { const q = (i - 1) >> 1; if (F[q] <= f) break; H[i] = H[q]; F[i] = F[q]; i = q; } H[i] = k; F[i] = f; };
    const pop = () => { const r = H[0], k = H.pop(), f = F.pop(), m = H.length; if (m) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= m) break; if (c + 1 < m && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[i] = H[c]; F[i] = F[c]; i = c; } H[i] = k; F[i] = f; } return r; };
    gs[a] = 0; cf[a] = -1; st[a] = stamp; push(a, est(a));
    while (H.length) {
      const f = F[0], k = pop();
      if (k === b) { const out = []; for (let q = b; q !== a; q = cf[q]) out.push([q, cj[q]]); return out.reverse(); }
      if (f > gs[k] + est(k) + 0.01) continue;
      const l = M.link[k];
      for (let i = 0; i < l.length; i += 3) { const m = l[i], g = gs[k] + l[i + 1]; if (st[m] !== stamp || g < gs[m] - 1e-3) { st[m] = stamp; gs[m] = g; cf[m] = k; cj[m] = l[i + 2]; push(m, g + est(m)); } }
    }
    return null;
  }

  // ---- naps ----
  function napSpot() {
    const s = L.spawn, list = [], c = T.nap;
    for (let a = 0; a < M.x.length; a++) {
      if (!M.comp[a] || len(M.x[a] - s.x, M.y[a] - s.y, M.z[a] - s.z) < c.clear || len(M.x[a] - p.x, M.y[a] - p.y, M.z[a] - p.z) < c.clear || len(M.x[a] - C.x, M.y[a] - C.y, M.z[a] - C.z) < 150) continue;
      const l = M.link[a]; let flat = 0; for (let k = 0; k < l.length; k += 3) if (!l[k + 2] && Math.abs(M.y[l[k]] - M.y[a]) < 2) flat++;
      if (flat < 7) continue;
      const h = M.y[a] - storey(M.y[a]), high = h >= c.y[0] && h <= c.y[1], soft = high && window.Prowler && Prowler.surface && Prowler.surface(M.x[a], M.y[a], M.z[a], [0, 1, 0]) === 0;
      list.push([a, soft ? 2 : high ? 1 : 0]);
    }
    const best = Math.max(-1, ...list.map(q => q[1])), of = list.filter(q => q[1] === best);
    return of.length ? of[rnd() * of.length | 0][0] : -1;
  }
  const storey = y => { let f = -1e9; for (const r of L.zones || []) if (r.y1 - r.y0 > 150 && r.y0 <= y + 1 && r.y0 > f && (r.x1 - r.x0) * (r.z1 - r.z0) > 20000) f = r.y0; return f > -1e9 ? f : 0; };

  // ---- waking ----
  function stage() { return C.state === 'sleep' ? (C.wake >= T.stage[1] ? 2 : C.wake >= T.stage[0] ? 1 : 0) : 3; }
  const gone = () => { const H = MODES.hunt.game; return H && H.total > 1 ? clamp((H.total - H.left) / (H.total - 1), 0, 1) : 0; };
  let noiseT = -9, quietT = 0, sleptT = -99, lastHunt = -99;
  // a noise of his at (x, y, z): does it reach her? How near, 0..1 (0: no)
  function reaches(x, y, z, loud, what) {
    if (!window.Stealth) return 0;
    const r = Stealth.reach(loud, what), d = len(x - C.x, y - C.y - 10, z - C.z); if (d >= r) return 0;
    if (d > r * (Stealth.tune.through[what] || Stealth.tune.wall) && !open(C.x, C.y + 20, C.z, x, y, z)) return 0;
    return 1 - d / r;
  }
  function noise(x, y, z, loud, what) {
    if (!C.on || !what || state !== 'play') return;
    const f = T.fright[what], d = len(x - C.x, y - C.y - 10, z - C.z);
    if (f && d < f && C.state !== 'fright' && C.state !== 'rise') return scare();
    const k = reaches(x, y, z, loud, what); if (!k) return;
    if (C.state === 'sleep' || C.state === 'home') {
      if (time - noiseT < T.gap) return;
      noiseT = time; quietT = T.quiet;
      wake((T.noise[0] + T.noise[1] * k) * (1 + T.light * gone()) * (time - sleptT < T.deep ? 0.5 : 1) * (T.on[what] || 1) * DF().wake);
      if (C.wake >= 1) know(x, y, z);
      return;
    }
    if (what === 'cap' && !C.air && C.state !== 'fright' && C.state !== 'hide' && C.state !== 'rise') {
      know(x, y, z); C.caps++; C.playT = T.cap * Math.pow(0.7, C.caps - 1); to('play');
      return tell('catcap', 'SHE WANTS THE CAP', 'It will keep her busy for a moment. Go.');
    }
    if (C.state === 'play' || C.sees) return;
    know(x, y, z); C.interest = Math.max(C.interest, 15);
    if (C.state === 'look' || C.state === 'seek' || C.state === 'watch') to('seek');
  }
  on('noise', noise);
  function wake(k) {
    const was = stage(); C.wake = Math.min(1, C.wake + k);
    if (C.state === 'sleep') {
      const s = stage();
      if (s > was && s === 2) { snd('mrow', 0.35, 1.25); tell('cateyes', 'THE CAT OPENED HER EYES', 'Go quiet and she sleeps again. Any more noise and she gets up. Nothing you carry can kill her.'); }
    }
    if (C.wake >= 1) { know(p.x, p.y, p.z); up(); }      // (a noise then says where it was)
  }
  function up() { C.wake = 1; C.interest = pick(T.interest); C.huntT = 0; C.caps = C.frights = C.hits = 0; to('rise'); }
  function know(x, y, z) { C.kx = x; C.ky = y; C.kz = z; C.kT = time; C.path = null; }
  function scare() {
    if (C.state === 'sleep' || C.state === 'home') up();
    C.frights = (C.frights || 0) + 1; C.path = null; to('fright'); snd('hiss', 1, 0.6); snd('mrow', 0.8, 1.5);
    tell('catrun', 'YOU SCARED HER OFF', 'She will be back.');
  }
  function can() { return C.on && !!M && M.ready && (C.state === 'sleep' || C.state === 'home') && time - lastHunt > 60 && time - sleptT > 20; }
  // js/pace.js sends her: she wakes by herself and comes to look somewhere about where he is (now: whether or not she has only just lain down, js/parts.js)
  function stir(now) { if (now ? !(C.on && M && M.ready && (C.state === 'sleep' || C.state === 'home')) : !can()) return; up(); const a = rnd() * 6.283, r = 90 + 80 * rnd(); know(p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r); }

  // ---- moving ----
  function to(s) { C.state = s; C.t = 0; C.there = false; C.path = null; C.goal = -1; C.done = false; C.says = ''; if (s === 'rise') { snd('mrow', 0.9, 0.85); tell('catup', 'THE CAT IS UP', 'Get into a gap she cannot fit in, and deep: her paw comes in after you.'); } }
  const node = () => nodeNear(C.x, C.y, C.z);
  function face(x, z, dt, rate) { const w = Math.atan2(x - C.x, -(z - C.z)); let d = w - C.yaw; d -= Math.round(d / 6.28318) * 6.28318; const m = (rate || 5) * dt; C.yaw += clamp(d, -m, m); return Math.abs(d); }
  // on towards a place at v cm/s: true once she is there (or cannot get there: C.done then too)
  function go(goal, v, dt) {
    if (C.air) return false;
    if (C.goal !== goal || (!C.path && !C.done)) { C.goal = goal; C.path = find(node(), goal); C.pi = 0; C.done = !C.path; }
    if (C.done || !C.path) return true;
    while (C.pi < C.path.length) {
      const [n, jump] = C.path[C.pi];
      if (jump) {
        if (C.gather === undefined) { C.gather = 0.22; }
        face(M.x[n], M.z[n], dt, 9); C.low = Math.min(1, C.low + dt * 6);
        if ((C.gather -= dt) > 0) return false;
        C.gather = undefined; C.pi++; leap(M.x[n], M.y[n], M.z[n], 0.26 + 0.0016 * len(M.x[n] - C.x, M.y[n] - C.y, M.z[n] - C.z)); return false;
      }
      const q = C.path[C.pi + 1], e = q && !q[1] ? q[0] : n, tx = (M.x[n] + M.x[e]) / 2, tz = (M.z[n] + M.z[e]) / 2, ty = (M.y[n] + M.y[e]) / 2;
      const dx = tx - C.x, dz = tz - C.z, d = Math.hypot(dx, dz), s = v * dt;
      face(tx, tz, dt, v > 60 ? 9 : 6);
      if (d <= s || d < 1) { C.pi++; if (d < 0.01) continue; C.x = tx; C.z = tz; C.y += clamp(ty - C.y, -90 * dt, 90 * dt); step(d, dt); return false; }
      C.x += dx / d * s; C.z += dz / d * s; C.y += (ty - C.y) * Math.min(1, s / d); step(s, dt);
      return false;
    }
    const y = M.y[goal]; C.y += clamp(y - C.y, -120 * dt, 120 * dt);
    return (C.done = true);
  }
  let padT = 0;
  function step(s, dt) {
    C.moved += s; C.walked += s;
    if ((padT += s) > 13) { padT = 0; const v = C.speed; snd('claw', v > 60 ? 0.6 : 0.16, 0.45); if (v > 30) snd('bell', Math.min(0.7, v / 160), 0.95 + 0.1 * rnd()); }      // (her feet are soft; the bell on her collar is not, unless she creeps)
  }
  function leap(x, y, z, secs) { C.air = { x0: C.x, y0: C.y, z0: C.z, x, y, z, t: 0, T: secs, h: Math.max(6, 0.12 * len(x - C.x, y - C.y, z - C.z)) + Math.max(0, y - C.y) * 0.15 }; C.path0 = C.path; snd('claw', 0.5, 0.6); }
  function flying(dt) {
    const a = C.air; a.t += dt; const k = Math.min(1, a.t / a.T);
    C.x = a.x0 + (a.x - a.x0) * k; C.z = a.z0 + (a.z - a.z0) * k; C.y = a.y0 + (a.y - a.y0) * k + 4 * a.h * k * (1 - k);
    if (k < 1) return;
    C.air = null; snd('thump', 0.6, 0.9); snd('bell', 0.6, 1);
    if (len(C.x - p.x, C.y - p.y, C.z - p.z) < 160) shake = Math.max(shake, 0.12);
  }

  // ---- what she sees ----
  function watchFor() {
    const dx = p.x - C.x, dy = p.y + 3 - C.y - 18, dz = p.z - C.z, d = len(dx, dy, dz), v = window.Stealth && Stealth.on ? Stealth.visibility() : 0.7;
    C.d = d;
    if (p.inv > 1.2 || d > T.sight[0] + (T.sight[1] - T.sight[0]) * clamp(v, 0, 1)) return false;
    if (d > T.near && (dx * Math.sin(C.yaw) - dz * Math.cos(C.yaw)) / d < T.fov) return false;
    return open(C.x, C.y + 18, C.z, p.x, p.y + 3, p.z);
  }
  // could her paw get at him from here? He is near enough and there is nothing between
  function reachable(more) {
    const fx = Math.sin(C.yaw) * 8, fz = -Math.cos(C.yaw) * 8, y = p.y + 3;
    const d = len(p.x - C.x - fx, (y - C.y - 8) * 0.8, p.z - C.z - fz);
    return d < T.reach + (more || 0) && (open(C.x + fx, C.y + 6, C.z + fz, p.x, y, p.z) || open(C.x + fx, C.y + 14, C.z + fz, p.x, y, p.z));
  }
  function strike(d) {
    if (p.inv > 0 || (window.Death && Death.on)) return false;
    const x = C.x, z = C.z, bite = C.hits >= T.hits && d < T.away;
    C.hits = bite ? 0 : C.hits + 1; C.lastHit = bite ? 'bite' : 'swat';
    snd('thump', 1, bite ? 0.7 : 1.1); snd('scratch', 0.9, 0.8); if (bite) snd('mrow', 1, 0.6);
    const H = GAME.game, n = H && H.deaths; hurt(bite ? T.bite : 1, x, z);
    if (state === 'play' && !(H && H.deaths !== n) && p.inv > 0 && !(window.Death && Death.on)) { const dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz) || 1; p.vx = dx / l * T.throwOff[0]; p.vz = dz / l * T.throwOff[0]; p.vy = T.throwOff[1]; p.onGround = false; }
    return true;
  }

  // ---- each state: what she does in it. C.t the seconds in it ----
  const DO = {
    sleep(dt) {
      C.speed = 0;
      if ((quietT -= dt) <= 0) C.wake = Math.max(0, C.wake - T.calm * dt);
      if ((C.purrT -= dt) <= 0) { C.purrT = 3.3; if (C.wake < T.stage[1]) snd('purr', 0.9, 1); }
      if (stage() === 2 && watchFor() && C.d < 160) wake(0.1 * dt * (0.3 + (window.Stealth && Stealth.on ? Stealth.visibility() : 0.7)));      // (her eyes open, him in front of them)
      if (C.wake < 1 && inHer(p.x, p.y + 1, p.z, p.r + 1.5)) { if (!C.bumped) { C.bumped = true; quietT = T.quiet; if (!p.creep) wake(T.touch); else wake(T.touch * 0.4); } } else if (!inHer(p.x, p.y + 1, p.z, 9)) C.bumped = false;
    },
    rise() { if (C.t > T.rise) to('seek'); },
    seek(dt) { const g = nodeNear(C.kx, C.ky, C.kz); if (g < 0 || go(g, time - C.kT < 6 ? T.speed.trot : T.speed.walk, dt)) to('look'); },
    look(dt) {
      if (!C.lookT) C.lookT = pick(T.look);
      C.yaw += Math.sin(C.t * 2.1) * 0.9 * dt;
      if (C.t < C.lookT) return;
      C.lookT = 0;
      const a = rnd() * 6.283, r = 70 + 110 * rnd(), t = C.kT; know(C.kx + Math.cos(a) * r, C.ky, C.kz + Math.sin(a) * r); C.kT = Math.min(t, time - 7); to('seek');      // on, somewhere round there
    },
    stalk(dt) {
      if (!C.sees && time - C.seenT > 1.2) return to('seek');
      if (reachable()) return to('swat');
      if (C.sees && C.d > T.pounce[0] && C.d < T.pounce[1] && Math.abs(p.y - C.y) < 60) return to('wind');
      if (p.run && C.d < 170 && C.d > 50 && C.sees) return to('chase');
      const g = nodeNear(C.kx, C.ky, C.kz);
      if (g < 0 || go(g, C.d > 220 ? T.speed.trot : T.speed.stalk, dt)) { if (len(M.x[g] - p.x, 0, M.z[g] - p.z) < 14 && Math.abs(M.y[g] - p.y) < 20 && C.sees) to('swat'); else to('watch'); }
      else if (Math.floor(time * 3) !== C.rep) { C.rep = Math.floor(time * 3); C.path = null; }
    },
    wind(dt) {                                     // the wriggle: low, her hindquarters going; he can still get out from under it
      C.speed = 0; face(p.x, p.z, dt, 4);
      if (!C.sees && time - C.seenT > 0.5) return to('seek');
      if (C.t < T.wind * DF().wind) return;
      const g = nodeNear(p.x + p.vx * 0.12, p.y, p.z + p.vz * 0.12);
      if (g < 0) return to('watch');
      const l = len(M.x[g] - C.x, M.y[g] - C.y, M.z[g] - C.z);
      if (l > T.pounce[1] * 1.4 || M.y[g] - C.y > T.map.jump || !hop(node(), g)) return to('stalk');
      to('pounce'); leap(M.x[g], M.y[g], M.z[g], T.air); snd('mrow', 0.7, 1.3);
    },
    pounce(dt) {
      if (C.air) return;
      if (!C.hit) { C.hit = 1; if (len(p.x - C.x, p.y - C.y, p.z - C.z) < T.land + 7 && open(C.x, C.y + 8, C.z, p.x, p.y + 3, p.z) && strike(C.d)) return to('gloat'); }
      C.speed = 0; if (C.t > T.air + T.rest) to(C.sees ? 'chase' : 'look');
    },
    chase(dt) {
      if (!C.sees && time - C.seenT > 0.9) return to('seek');
      if (reachable(-8)) return to('swat');
      if (C.t > T.chase) return to('stalk');
      const g = nodeNear(C.kx, C.ky, C.kz);
      if (g < 0 || go(g, DF().chase, dt)) to(reachable() ? 'swat' : 'watch');
      else if (Math.floor(time * 5) !== C.rep) { C.rep = Math.floor(time * 5); C.path = null; }
    },
    swat(dt) {
      C.speed = 0; face(p.x, p.z, dt, 6);
      if (C.t < T.swat) { C.paw = C.t / T.swat * 0.5; return; }
      if (!C.hit) { C.hit = 1; snd('scratch', 0.7, 1.2); if (reachable(4) && strike(C.d)) return to('gloat'); }
      C.paw = Math.max(0, 1 - (C.t - T.swat) * 3);
      if (C.t > T.swat + 0.7) to(C.sees ? (C.inHole ? 'watch' : 'stalk') : C.inHole ? 'watch' : 'look');
    },
    gloat(dt) {                                    // she has hit him: she sits back and watches what he does
      C.speed = 0; C.paw = Math.max(0, C.paw - dt * 3); face(p.x, p.z, dt, 3);
      if (!C.gloatT) C.gloatT = pick(T.gloat);
      if (C.t < C.gloatT) return;
      C.gloatT = 0; if (C.d > T.away) C.hits = 0;
      to(C.sees ? 'stalk' : 'seek');
    },
    watch(dt) {                                    // he is somewhere she cannot get into: she sits at it, and tries it with a paw
      C.speed = 0; C.inHole = true; face(C.kx, C.kz, dt, 4);
      if (!C.tryT) C.tryT = pick(T.every);
      if ((C.tryT -= dt) <= 0) { C.tryT = pick(T.every); if (C.d < T.reach + 25) { to('swat'); C.inHole = true; return; } }
      if (C.sees && C.d > T.reach + 12) { const g = nodeNear(p.x, p.y, p.z); if (g >= 0 && len(M.x[g] - C.x, M.y[g] - C.y, M.z[g] - C.z) > 20) return to('stalk'); }
      if (C.t > T.hole && !C.sees) { C.interest -= 12; to('look'); }
    },
    play(dt) {
      const g = nodeNear(C.kx, C.ky, C.kz);
      if (!C.there) { if (g < 0 || go(g, T.speed.trot * 1.3, dt)) { C.there = true; C.t = 0; } return; }
      C.speed = 0; C.paw = 0.5 + 0.5 * Math.sin(C.t * 9); C.yaw += Math.sin(C.t * 5) * 2 * dt;
      if (Math.floor(C.t * 1.5) !== C.rep) { C.rep = Math.floor(C.t * 1.5); Snd.at('clink', C.x, C.y, C.z, 0.5, 1); }
      if (C.t > C.playT) { C.paw = 0; to(C.sees ? 'stalk' : 'look'); }
    },
    fright(dt) {
      if (C.t < 0.3) { C.speed = 0; return; }
      if (C.away === undefined || C.away < 0) C.away = far();
      if (C.away < 0 || go(C.away, T.speed.flee, dt)) { C.away = undefined; C.hideT = pick(T.hide) * Math.pow(T.bold, C.frights - 1); to('hide'); }
    },
    hide() { C.speed = 0; if (C.t > C.hideT) to('seek'); },
    home(dt) {
      if ((quietT -= dt) <= 0) C.wake = Math.max(0, C.wake - T.calm * dt);
      if (C.bed === undefined || C.bed < 0) C.bed = napSpot();
      if (C.bed < 0 || go(C.bed, T.speed.home, dt)) { C.bed = undefined; doze(); }
    }
  };
  function far() { let best = -1, bs = -1; for (let i = 0; i < 60; i++) { const a = rnd() * M.x.length | 0; if (!M.comp[a]) continue; const s = Math.min(420, len(M.x[a] - p.x, M.y[a] - p.y, M.z[a] - p.z)) - 0.3 * len(M.x[a] - C.x, M.y[a] - C.y, M.z[a] - C.z); if (s > bs) { bs = s; best = a; } } return best; }
  function doze() { to('sleep'); C.wake = 0; sleptT = time; C.purrT = 1; C.speed = 0; }
  const SEES = { seek: 1, look: 1 };              // (in these, seeing him sets her stalking)
  // the hunt over: bored
  function bored() { lastHunt = time; C.wake = 0.2; C.paw = 0; C.bed = undefined; to('home'); snd('mrow', 0.5, 0.7); }

  on('reset', () => { C.on = false; C.state = 'off'; });
  on('start', () => {
    C.on = !OFF && GAME === MODES.hunt && T.homes.includes(LEVELNAME); if (!C.on) return;
    seed = 11 + Math.floor((window.performance && performance.now ? performance.now() : 0) * 1000) >>> 0;
    Object.assign(C, { state: 'make', x: -9e3, y: 0, z: -9e3, yaw: 0, wake: 0, speed: 0, walked: 0, moved: 0, low: 0, sit: 0, sleep: 1, paw: 0, ear: 0, eyes: 0, air: null, t: 0, hits: 0, sees: false, d: 1e9, seenT: -99, kT: -99, kx: 0, ky: 0, kz: 0, interest: 0, huntT: 0, purrT: 1, deaths: 0, caps: 0, frights: 0, bed: undefined, away: undefined, gather: undefined, inHole: false, tryT: 0, gloatT: 0, lookT: 0 });
    noiseT = sleptT = lastHunt = -99; quietT = 0;
  });
  on('update', dt => {
    if (!C.on || state !== 'play') return;
    if (C.state === 'make') {
      if (!build(T.map.cols, T.map.links)) return;
      const a = napSpot(); if (a < 0) { C.on = false; return; }
      C.x = M.x[a]; C.y = M.y[a]; C.z = M.z[a]; C.yaw = rnd() * 6.283; doze(); sleptT = -99;
      if (params.get('cat') === 'awake') { up(); know(p.x, p.y, p.z); }
    }
    remake();
    const was = C.state, hs = HUNT[was] === 1, H = GAME.game;
    if (H && H.deaths !== C.deaths) { C.deaths = H.deaths; C.hits = 0; if (hs) { C.sees = false; C.seenT = -99; C.interest = Math.min(C.interest, 12); if (!C.air) to('look'); } }      // (he is gone: she goes on for a little)
    C.d = len(p.x - C.x, p.y + 3 - C.y - 10, p.z - C.z);
    C.moved = 0; C.t += dt;
    if (hs) {
      C.huntT += C.inHole ? 2 * dt : dt;             // (a hole she cannot get into bores her twice as fast)
      const s = was !== 'fright' && was !== 'rise' && watchFor(), wasSeen = C.sees; C.sees = s;
      if (s) { C.kx = p.x; C.ky = p.y; C.kz = p.z; C.kT = C.seenT = time; C.interest = Math.max(C.interest, 10); if (SEES[was] && !C.air) { C.inHole = false; to('stalk'); if (!wasSeen) snd('mrow', 0.4, 1.4); } }
      else C.interest -= dt * (was === 'watch' ? 1.6 : 1);
      if ((C.interest <= 0 || C.huntT > T.longest) && !C.air && was !== 'fright' && was !== 'swat' && was !== 'pounce') bored();
    } else C.sees = false;
    if (was !== C.state) C.hit = 0;
    if (C.air) flying(dt);
    const s0 = C.state; DO[C.state](dt); if (C.state !== s0) { C.hit = 0; C.there = false; C.rep = -1; }
    C.speed += (C.moved / Math.max(dt, 1e-4) - C.speed) * Math.min(1, dt * 12);
    if (C.moved && C.state !== 'watch' && C.state !== 'swat') C.inHole = false;
    // her poses, for js/models-cat.js: each 0..1, eased
    const st = C.state, ease = (k, v, r) => { C[k] += clamp(v - C[k], -r * dt, r * dt); };
    ease('sleep', st === 'sleep' ? 1 : 0, st === 'rise' ? 0.7 : 1); ease('low', st === 'stalk' || st === 'wind' ? 1 : C.gather !== undefined ? 1 : st === 'hide' ? 0.8 : 0, 3); ease('sit', st === 'gloat' || st === 'watch' || (st === 'swat' && C.inHole) ? 1 : 0, 2.5);
    ease('ear', st === 'sleep' ? (C.wake >= T.stage[0] ? 1 : 0) : 1, 4); ease('eyes', st === 'sleep' ? (C.wake >= T.stage[1] ? 0.55 : 0) : 1, 3);
    if (st !== 'swat' && st !== 'play' && st !== 'gloat') C.paw = Math.max(0, C.paw - dt * 4);
    body();
  });
  // she is solid to him, and to his shots: they only annoy her
  function inHer(x, y, z, m) {
    const fx = Math.sin(C.yaw), fz = -Math.cos(C.yaw), dx = x - C.x, dz = z - C.z, a = clamp(dx * fx + dz * fz, -15, 17), h = C.sleep > 0.5 ? 13 : 25;
    return y > C.y - 1 && y < C.y + h + m && Math.hypot(dx - fx * a, dz - fz * a) < 6.5 + m;
  }
  C.inHer = inHer;
  function body() {
    if (C.x < -8e3) return;
    for (const s of shots) if (!s.by && s.life > 0 && inHer(s.x, s.y, s.z, 1)) { const x = s.x, y = s.y, z = s.z; shotEnds(s, true); struck(x, y, z); }      // (js/main.js: the Hot Sauce goes off)
    if (C.air || !inHer(p.x, p.y + 1, p.z, p.r)) return;
    const fx = Math.sin(C.yaw), fz = -Math.cos(C.yaw), a = clamp((p.x - C.x) * fx + (p.z - C.z) * fz, -15, 17), ex = p.x - C.x - fx * a, ez = p.z - C.z - fz * a, l = Math.hypot(ex, ez) || 1, d = 6.5 + p.r - l;
    if (d > 0) moveEnt(p, ex / l * Math.min(d, 1.5), 0, ez / l * Math.min(d, 1.5));
  }
  function struck(x, y, z) {
    puff(x, y, z, 5, FUR, 18, 0.5); if (time - (C.struckT || -9) < 0.3) return;
    C.struckT = time;
    if (C.state === 'sleep' || C.state === 'home') { quietT = T.quiet; know(p.x, p.y, p.z); wake(T.shot); if (C.wake < 1) snd('mrow', 0.4, 1.3); return; }
    tell('catshot', 'THAT ONLY ANNOYS HER', 'Hide, throw a bottle cap, or make a bang right beside her.');
    if (!C.sees && C.state !== 'fright' && C.state !== 'hide' && C.state !== 'play') { know(p.x, p.y, p.z); C.interest = Math.max(C.interest, 15); if (C.state === 'look' || C.state === 'seek') to('seek'); }
  }
  C.struck = struck;
  const FUR = [0.16, 0.14, 0.13];
  // the guns that leave no shot to meet her (the rifles, the fists): along where he looks, when one goes off
  const RAY = { rifle: 260, saltrifle: 90, hands: 9, swatter: 16, spray: 26 };
  on('noise', (x, y, z, loud, what) => {
    const r = C.on && C.x > -8e3 && RAY[what]; if (!r || Math.hypot(C.x - p.x, C.z - p.z) > r + 25) return;
    const l = lookDir(), ex = p.x, ey = p.y + EYE, ez = p.z, h = raycast(ex, ey, ez, l[0], l[1], l[2], r), m = h ? h.t : r;
    for (let d = 1; d < m; d += 2) if (inHer(ex + l[0] * d, ey + l[1] * d, ez + l[2] * d, 1)) return struck(ex + l[0] * d, ey + l[1] * d, ez + l[2] * d);
  });

  // on the motion tracker (js/modes.js radar; at: a place's spot on it): a big soft ring while she moves within its range
  let bx = 0, bt = 0;
  function blip(c, at, range) {
    if (!C.on || C.x < -8e3) return;
    if (C.speed > 4 || C.air) bt = time;
    const k = 1 - (time - bt) / 1.2; if (k <= 0 || k > 1 || Math.hypot(C.x - p.x, C.z - p.z) > range) return;
    const q = at(C.x, C.z); c.globalAlpha = k; c.strokeStyle = '#ffcf5a'; c.lineWidth = 3; c.beginPath(); c.arc(q[0], q[1], 9 + Math.sin(time * 6), 0, 6.283); c.stroke(); c.globalAlpha = 1; c.lineWidth = 1.5;
  }
})();
