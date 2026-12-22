// Tiny Bug Hunter — what a hit and a kill feel like. A hit: a mark on the crosshair and a knock on the shell (his in an exterminator's
// head, js/core.js headDmg(): a longer amber mark and a bright knock of its own). A kill: a bigger
// red mark, a crunch, the body thrown by the blow (the harder the blow and the smaller the bug, the further), a splat of ichor
// where it died and chips of shell flying, which stay where they land. The body is left lying (on its back, legs curled: the
// models do that) for KILL.stay seconds; past KILL.most bodies the oldest shrivel away.
// It works through fields that js/main.js reads off a killed bug: stay (seconds to lie there, at least the model's own) and
// fling ([vx, vy, vz] cm/s: it is thrown, slides and stops). A bug that another part pins somewhere (bug.pinned) is not thrown.
// A bug stomped to death (bug.squashed, js/player.js) is not thrown either: it is crushed where it stood, its splat wider, its crunch
// louder, and its body lies pressed flat (its model draws it as ever, and each of its meshes is pressed down to KILL.squash[1] of its
// height over the floor on the way to R.mesh; nothing else is changed while it is drawn).
// Hooks used: 'hit' (bug, damage: from dmgEnemy, after the damage is taken off), 'died', 'draw', 'hud', 'update', 'reset'.
//   Kills.splats, Kills.chips   what is lying about, for tests.   Kills.tune   the numbers below.
(function () {
  'use strict';
  const KILL = {
    stay: 120, most: 40,                          // seconds a body lies there; how many may, before the oldest shrivel away
    fling: [16, 9, 120], up: [10, 0.35],          // cm/s it is thrown: [at least, more for each point of the killing blow, at most], for a bug of half width 3 (a bigger one
                                                  // by the cube of 3 / its half width, square-rooted: a roach 0.46, a brute 0.19); and upwards: [at least, this much of that]
    slide: 5,                                     // how fast it slows, sliding on a floor (per second)
    splats: 80, chips: 200,                       // at most this many lying about (the oldest go first)
    mark: [0.09, 0.3, 0.2],                       // seconds the crosshair shows a hit, a kill, and a hit in the head
    squash: [1.6, 0.4, 1.3]                       // a stomped bug: its splat this many times as wide; its body drawn this much of its height; its crunch this much louder
  };
  const ICHOR = [[0.42, 0.5, 0.1], [0.5, 0.55, 0.12], [0.33, 0.4, 0.08], [0.55, 0.48, 0.12]];
  // the color of a kind's shell, for its chips
  const SHELL = { roach: [0.3, 0.16, 0.07], brute: [0.16, 0.08, 0.05], fly: [0.1, 0.1, 0.11], spitter: [0.2, 0.28, 0.12], larva: [0.85, 0.8, 0.65], ant: [0.09, 0.07, 0.06],
    spider: [0.3, 0.24, 0.18], queen: [0.32, 0.18, 0.08], centipede: [0.55, 0.42, 0.25], widow: [0.06, 0.05, 0.06], silverfish: [0.6, 0.62, 0.64], moth: [0.5, 0.44, 0.34], nest: [0.85, 0.8, 0.6] };
  const K = { splats: [], chips: [], tune: KILL, shell: SHELL, squish };
  window.Kills = K;
  let hitAt = -9, killAt = -9, headAt = -9;

  // Splats and chips are drawn as squashed balls: wet and glossy, or bits of shell. A blob of a splat is { c: centre, h: half sizes
  // along x, y, z (thin along the surface's normal), M: its matrix, made once, col, lit }; a chip { x, y, z, v*, s: size, a: its turn, rest }.
  const BLOB = R.addMesh(MeshKit.ellipsoid(1, 1, 1, { lo: true })), SHARD = R.addMesh(MeshKit.ellipsoid(1, 0.4, 0.75, { lo: true }));
  const O = { tex: 4, tint: null, lit: null, gloss: 0, glow: false, alpha: 1 };
  // the matrix of a blob: its two flat axes turned by t in the surface's plane
  function blobM(c, h, n, t) {
    const M = new Float32Array(16), co = Math.cos(t), si = Math.sin(t), A = [0, 0, 0], B = [0, 0, 0], N = [0, 0, 0], a = n === 0 ? 1 : 0, b = n === 2 ? 1 : 2;
    A[a] = co; A[b] = si; B[a] = -si; B[b] = co; N[n] = 1;
    const col = [[A, h[a]], [N, h[n]], [B, h[b]]];
    for (let j = 0; j < 3; j++) for (let r = 0; r < 3; r++) M[j * 4 + r] = col[j][0][r] * col[j][1];
    M[12] = c[0]; M[13] = c[1]; M[14] = c[2]; M[15] = 1;
    return M;
  }
  // a blob of ichor on a surface: a big one where it died, smaller ones round it (wider, and more of them, under a stomped bug)
  function splat(e, m) {
    const u = e.up && !(e.up[1] > 0.9) ? e.up : null, r = Math.max(e.r, 1.2) * (e.squashed ? KILL.squash[0] : 1);
    let x, y, z, n;                               // the spot on the surface, and its normal's axis (0 x, 1 y, 2 z) and sign
    if (u) { const a = Math.abs(u[0]) > Math.abs(u[2]) ? (Math.abs(u[0]) > Math.abs(u[1]) ? 0 : 1) : Math.abs(u[2]) > Math.abs(u[1]) ? 2 : 1; x = e.x; y = e.y; z = e.z; n = [a, Math.sign(u[a]) || 1]; }
    else { const f = raycast(m[0], m[1], m[2], 0, -1, 0, 300); if (!f) return; x = m[0]; y = m[1] - f.t; z = m[2]; n = [1, 1]; }
    const blobs = [], k = 3 + Math.min(4, r / 2 | 0);
    for (let i = 0; i < k; i++) {
      const a = Math.random() * 6.283, d = i ? r * (0.3 + 0.7 * Math.random()) : 0, s = r * (i ? 0.2 + 0.25 * Math.random() : 0.55), o = [Math.cos(a) * d, Math.sin(a) * d];
      const c = [x, y, z], h = [s, s, s];
      if (n[0] === 1) { c[0] += o[0]; c[2] += o[1]; } else if (n[0] === 0) { c[2] += o[0]; c[1] += o[1] * 0.6; } else { c[0] += o[0]; c[1] += o[1] * 0.6; }
      c[n[0]] += n[1] * 0.04; h[n[0]] = 0.02;
      if (n[0] !== 1) c[1] = Math.max(c[1], y - r);
      if (i) { h[(n[0] + 1) % 3] *= 0.6 + 0.4 * Math.random(); }        // (the small ones a little long)
      const col = ICHOR[Math.random() * ICHOR.length | 0];
      blobs.push({ c, h, M: blobM(c, h, n[0], Math.random() * 6.283), col, lit: R.lightAt ? R.lightAt(c[0] + n[1] * (n[0] === 0), c[1] + 0.5, c[2] + n[1] * (n[0] === 2)) : [0.8, 0.8, 0.8] });
    }
    K.splats.push(blobs);
    if (K.splats.length > KILL.splats) K.splats.shift();
  }
  // chips of shell thrown out, each falling until it meets something, and staying there
  function chips(e, m) {
    const n = Math.min(9, 3 + (e.r | 0)), col = SHELL[e.type] || SHELL.roach, s0 = clamp(e.r * 0.08, 0.12, 0.9);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, sp = 25 + 35 * Math.random();
      K.chips.push({ x: m[0], y: m[1], z: m[2], vx: Math.cos(a) * sp, vy: 20 + 40 * Math.random(), vz: Math.sin(a) * sp, s: s0 * (0.5 + Math.random() * 0.7), a: Math.random() * 6.283,
        col: i % 3 === 2 ? ICHOR[i % ICHOR.length] : col, rest: false, lit: null });
    }
    if (K.chips.length > KILL.chips) K.chips.splice(0, K.chips.length - KILL.chips);
  }

  on('hit', (e, d) => {
    const m = mid(e);
    if (e.headshot === time && Hit.src !== 'bot') { headAt = time; Snd.ui('head', 1); }
    if (e.hp > 0) { hitAt = time; Snd.at('tick', m[0], m[1], m[2], clamp(0.35 + d * 0.15, 0.35, 1), clamp(1.5 - e.r * 0.08, 0.7, 1.4)); }      // (the sound keeps its own gap: the spray's many small hits do not all knock)
    else { killAt = time; e.blow = d; }
  });
  // A squashed body is drawn flat: its model's draw is wrapped (once, the first time one of its kind is squashed), and while a
  // squashed body is drawn, R.mesh is handed each matrix pressed down towards the floor the body lies on. R.mesh reads the
  // matrix at once, so one spare does for all.
  const FLAT = new Float32Array(16);
  function flatten(md) {
    if (!md || md.flatWrap) return;
    const draw = md.draw;
    md.flatWrap = true;
    md.draw = function (b) {
      if (!b.squashed || b.corpse === undefined) return draw.call(this, b);
      const mesh = R.mesh, y0 = b.y, k = KILL.squash[1];
      R.mesh = (id, M, o) => { for (let i = 0; i < 16; i++) FLAT[i] = M[i]; FLAT[1] *= k; FLAT[5] *= k; FLAT[9] *= k; FLAT[13] = y0 + (M[13] - y0) * k; mesh(id, FLAT, o); };
      try { draw.call(this, b); } finally { R.mesh = mesh; }
    };
  }
  // Squished with the use key (js/hands.js): a body lying there pressed flat as a stomped one is, with a stomp's wider splat and a
  // squelch, and it lies there afresh. False if it is flat already.
  function squish(c) {
    if (c.squashed || c.corpse === undefined) return false;
    c.squashed = true; flatten(MODELS[c.type]);
    const m = mid(c), mm = [m[0], m[1], m[2]];
    splat(c, mm);
    Snd.at('squelch', mm[0], mm[1], mm[2], clamp(0.5 + c.r * 0.06, 0.5, 1), clamp(1.4 - c.r * 0.06, 0.7, 1.3));
    c.corpseT = Math.max(c.corpseT, c.corpse + KILL.stay);
    return true;
  }
  on('died', e => {
    if (e.hp > 0) return;                         // taken away without being killed (fetched back into the walls)
    const m = mid(e), mm = [m[0], m[1], m[2]];
    if (e.bot) { Snd.at('thump', mm[0], mm[1], mm[2], 0.8, 0.8); e.stay = 0; }      // an exterminator (js/bots.js): no ichor, no shell; its model's own time
    else {
      Snd.at('crunch', mm[0], mm[1], mm[2], clamp(0.45 + e.r * 0.07, 0.5, 1) * (e.squashed ? KILL.squash[2] : 1), clamp(1.5 - e.r * 0.07, 0.6, 1.4));
      splat(e, mm); chips(e, mm);
      e.stay = KILL.stay;
    }
    if (e.r >= 6) shake = Math.max(shake, 0.03 + e.r * 0.006);
    if (e.squashed) { flatten(MODELS[e.type]); return; }       // crushed where it stood: not thrown
    if (e.pinned) return;
    // thrown away from the player (or from the blast that killed it: bug.blastAt, js/rocket.js), by how hard the killing blow
    // was and how small the bug is; a blast throws it up as well
    const o = e.blastAt, dx = mm[0] - (o ? o[0] : p.x), dz = mm[2] - (o ? o[2] : p.z), l = Math.hypot(dx, dz) || 1, F = KILL.fling;
    const s = Math.min(F[2], (F[0] + F[1] * (e.blow || 1)) * Math.pow(3 / Math.max(e.r, 1.2), 1.5));
    e.fling = [dx / l * s, o ? 30 + 0.6 * s : KILL.up[0] + KILL.up[1] * s, dz / l * s];
  });
  // the bodies lying about: past `most`, the oldest shrivel away (the models shrink a body in its last 0.4 s)
  on('update', dt => {
    let n = 0;
    for (let i = corpses.length - 1; i >= 0; i--) { const c = corpses[i]; if (c.corpseT - c.corpse > 0.4 && ++n > KILL.most) c.corpseT = c.corpse + 0.4; }
    for (const q of K.chips) {
      if (q.rest) continue;
      q.vy -= GRAV * dt;
      const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt, nz = q.z + q.vz * dt, b = pointSolid(nx, ny, nz);
      if (b) { q.rest = true; const top = topAt(b, q.x, q.z); if (ny < top && q.y >= top - 0.01) q.y = top + q.s * 0.3; q.lit = R.lightAt ? R.lightAt(q.x, q.y + 0.5, q.z) : null; }
      else if (ny < KILLY) q.rest = true;
      else { q.x = nx; q.y = ny; q.z = nz; }
    }
  });
  on('draw', () => {
    const lt = R.lightAt;
    O.gloss = 0.7;
    for (const bl of K.splats) { const b0 = bl[0]; if (!R.visible(b0.c[0], b0.c[1], b0.c[2], 12, 500)) continue; for (const b of bl) { O.tint = b.col; O.lit = b.lit; R.mesh(BLOB, b.M, O); } }
    O.gloss = 0.4;
    for (const q of K.chips) {
      if (!R.visible(q.x, q.y, q.z, 2, 400)) continue;
      O.tint = q.col; O.lit = q.lit || (lt ? lt(q.x, q.y, q.z) : null);
      R.mesh(SHARD, M4.yaw(R.mat(), q.x, q.y, q.z, q.rest ? q.a : q.a + time * 9, q.s), O);
    }
  });
  // the crosshair: four short white ticks on a hit, longer amber ones on one in the head, bigger red ones on a kill
  on('hud', (c, w, h) => {
    if (state !== 'play') return;
    const kt = time - killAt, ht = time - hitAt, gt = time - headAt, kill = kt < KILL.mark[1], head = gt < KILL.mark[2], hit = ht < KILL.mark[0];
    if (!kill && !hit && !head) return;
    const cx = w / 2, cy = h / 2, f = kill ? kt / KILL.mark[1] : head ? gt / KILL.mark[2] : ht / KILL.mark[0], a = kill ? 6 + 3 * f : 5, b = kill ? 14 + 5 * f : head ? 14 : 10;
    c.strokeStyle = kill ? 'rgba(255,70,50,' + (1 - f * f).toFixed(2) + ')' : head ? 'rgba(255,190,60,' + (1 - f * f).toFixed(2) + ')' : 'rgba(255,255,255,' + (0.9 * (1 - f)).toFixed(2) + ')'; c.lineWidth = kill || head ? 3 : 2;
    c.beginPath();
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { c.moveTo(cx + sx * a, cy + sy * a); c.lineTo(cx + sx * b, cy + sy * b); }
    c.stroke();
  });
  on('reset', () => { K.splats = []; K.chips = []; hitAt = killAt = headAt = -9; });
})();
