// Buck Fuggs — the killcam (Greg 12-22: "the kill cam is definitely something I was going to ask you about"). In the Deathmatch, when an
// exterminator frags him, he drops (js/death.js, cut to `drop` s), then the last `back` s before it play again through that one's eyes, with
// who it was and with what, and `tail` s more of him going down; then he comes back as ever. A press of jump or fire skips it. The match
// goes on meanwhile. The Options switch "Killcam" (S.killcam) turns it off, and `?killcam=off`; `?death=off` turns off both. A death that is no
// exterminator's frag (a fall, his own rocket) has the usual death beat. With the Death scene off and this on, it starts at once.
//
// How: nothing is played twice. While a match runs, where everyone is and looks is written down `rate` times a second into a ring of
// fixed arrays (the last LEN / rate s; no new objects), and the shots, rockets and cherry bombs in the air with their speeds.
// Killcam.draw() (js/main.js, in place of draw() while Killcam.on) then sets the scene for one picture: `p` is the killer's body, `enemies`
// the others as they were, him among them, `shots` and the rest as they were; draws it; and puts everything back. So nothing of the game
// going on knows of it, and a picture costs what any other does. The things lying about, the roaches and the room are as they are now.
//   Killcam.want()    would a death now have one (Death.want asks)      Killcam.arm()     Death.begin: from now on it has
//   Killcam.start()   the drop is over: play       Killcam.step(dt)     one step of it, true when it is over      Killcam.stop()
//   Killcam.on, .armed, .drawing (its picture is being drawn: js/hud.js hands over to Killcam.hud), .shot (what is playing)
// Tests: tools/test-killcam.js
(function () {
  'use strict';
  const T = {
    drop: 1,                                      // seconds on the floor before it plays (skipped as the death beat is)
    back: 3, tail: 0.7,                           // seconds before the killing hit it starts, and after it, it ends
    fresh: 1.2,                                   // a killer back for less than this when it hit him did it in the life before
    guard: 0.25,                                  // seconds of it before a press can skip it (the press before was meant for something else)
    turn: [0.9, 0.2], off: 0.26                   // a killer that was not looking his way (over `off` radians: a cherry bomb, a trap): the view turns to him between these two times before the hit
  };
  const RATE = 30, LEN = RATE * 6, BODIES = 8, F = 14, AIR = 48, G = 8;      // (LEN: more than drop + back + tail; he and 7)
  const time0 = new Float64Array(LEN).fill(-1), B = new Float32Array(LEN * BODIES * F), A = new Float32Array(LEN * AIR * G), airN = new Uint8Array(LEN);
  // a body's numbers, in order
  const ON = 0, X = 1, Y = 2, Z = 3, YAW = 4, AYAW = 5, PITCH = 6, EYES = 7, PH = 8, SPEED = 9, FLAGS = 10, GUN = 11, CD = 12, DEAD = 13;
  const FL = { ground: 1, cling: 2, creep: 4, scoped: 8, torch: 16, moving: 32, foil: 64, strong: 128, wrap: 256 };
  const guns = [], gunNo = k => { let i = guns.indexOf(k); if (i < 0) i = guns.push(k) - 1; return i; };
  const off = params.get('killcam') === 'off';
  const match = () => (GAME === MODES.deathmatch && MODES.deathmatch.game) || null;
  let n = 0, last = -1, hisPh = 0, hx0 = 0, hz0 = 0;      // (n: frames written since the match began; frame j is at j % LEN)
  const since = new Float64Array(BODIES), since0 = new Float64Array(BODIES), was = new Uint8Array(BODIES), died = new Float64Array(BODIES);      // when each last came in, and the time before, whether it was up, when it went down
  const KC = window.Killcam = { tune: T, on: false, armed: false, drawing: false, shot: null, want, arm, start, step, stop, draw: show, hud };

  // ================= writing it down =================
  function put(o, s, b, him) {
    const up = him ? !match().you.down : !!b && !b.dead && !!b.body;
    if (up) {
      if (!was[s]) { since0[s] = since[s]; since[s] = time; }
      const g = him ? p.weapons[p.wi] : b.weapon, moving = him ? Math.hypot(p.vx, p.vz) > 4 : b.moving;
      B[o + ON] = 1; B[o + X] = b.x; B[o + Y] = b.y; B[o + Z] = b.z; B[o + YAW] = b.yaw; B[o + AYAW] = him ? b.yaw : b.aimYaw; B[o + PITCH] = him ? b.pitch : b.aimPitch;
      B[o + EYES] = him ? EYE : b.eye || MOVE.tall.eye; B[o + PH] = him ? hisPh : b.ph; B[o + SPEED] = him ? Math.hypot(p.vx, p.vz) : b.speed || 0;
      B[o + FLAGS] = (b.onGround ? FL.ground : 0) | (b.cling ? FL.cling | FL.ground : 0) | (b.creep ? FL.creep : 0) | (b.scoped ? FL.scoped : 0) | (b.torch !== false ? FL.torch : 0) | (moving ? FL.moving : 0) | (b.foil > 0 ? FL.foil : 0) | (b.strong > time ? FL.strong : 0) | (b.wrap > time ? FL.wrap : 0);
      B[o + GUN] = gunNo(g); B[o + CD] = Math.max(0, him ? b.fireCd : b.gunCd || 0); B[o + DEAD] = 0;
    } else {
      // down: where it was last seen up, and how long ago
      if (was[s]) died[s] = time;
      const q = ((n - 1 + LEN) % LEN) * BODIES * F + s * F;
      for (let i = 0; i < F; i++) B[o + i] = n ? B[q + i] : 0;
      if (B[o + ON]) { B[o + ON] = 2; B[o + DEAD] = time - died[s]; }
    }
    was[s] = up ? 1 : 0;
  }
  function fly(o, i, kind, x, y, z, vx, vy, vz, extra) { const q = o + i * G; A[q] = kind; A[q + 1] = x; A[q + 2] = y; A[q + 3] = z; A[q + 4] = vx; A[q + 5] = vy; A[q + 6] = vz; A[q + 7] = extra; }
  on('update', dt => {
    const M = match();
    if (!M || state !== 'play' || Death.off || off || S.killcam === false) { if (KC.on || KC.armed) stop(); return; }
    hisPh = (hisPh + Math.min(5, Math.hypot(p.x - hx0, p.z - hz0)) / 7) % 1; hx0 = p.x; hz0 = p.z;
    if (time - last < 1 / RATE - 1e-4) return;
    last = time;
    const f = n % LEN, o = f * BODIES * F, a = f * AIR * G;
    time0[f] = time;
    put(o, 0, p, true);
    for (let s = 1; s < BODIES; s++) { const r = M.rows[s - 1]; if (r) put(o + s * F, s, r.body, false); else B[o + s * F] = 0; }
    let c = 0;
    for (const s of shots) if (c < AIR) fly(a, c++, gunNo(s.kind), s.x, s.y, s.z, s.vx, s.vy, s.vz, s.life);
    if (window.Rocket) for (const r of Rocket.rockets) if (c < AIR) fly(a, c++, -1, r.x, r.y, r.z, r.dx * r.v, r.dy * r.v, r.dz * r.v, r.t);
    if (window.Cherry) for (const b of Cherry.bombs) if (c < AIR) fly(a, c++, -2, b.x, b.y, b.z, b.vx, b.vy, b.vz, b.t);
    airN[f] = c; n++;
  });
  on('reset', () => { stop(); n = 0; last = -1; was.fill(0); });

  // ================= the replay =================
  function want() { return !off && S.killcam !== false && !!match() && !!GAME.killer() && n > RATE / 2; }
  function arm() {
    KC.armed = want(); KC.shot = null; if (!KC.armed) return false;
    const k = GAME.killer(), s = match().rows.indexOf(k.row) + 1;
    if (!s) return (KC.armed = false);
    KC.shot = { s, name: k.row.name, what: k.what, t: time, at: 0, u: 0, hit: false, dust: [], aim: null };
    return true;
  }
  function start() {
    const q = KC.shot;
    // from `back` s before, or from when the later of the two came in; then its frames are there as long as it plays: it runs as fast as they are written
    // a killer that was down when its rocket or bomb got him, or back again by then: its last life is the one shown, and from its end the view
    // stays where it fell (q.still, kept here: the ring is written over)
    // (only what flies or burns on after its thrower is dead: one just back that shoots or punches him did it in this life)
    const back = /rocket|cherry|plasma/.test(q.what || '') && since[q.s] > q.t - T.fresh && died[q.s] > q.t - T.back, cut = !was[q.s] || back ? died[q.s] : Infinity;
    if (cut < q.t) { q.cut = cut; const c = at(cut - 0.02) * BODIES * F + q.s * F; q.still = B.slice(c, c + F); }
    q.u = Math.max(q.t - T.back, Math.min(q.t - 0.7, Math.max(back ? since0[q.s] : since[q.s] <= q.t ? since[q.s] : 0, since[0])));
    q.from = q.u; KC.armed = false; KC.on = true;
    // was he in its view as it hit
    const o = at(q.t - 0.02) * BODIES * F, K = q.still || B.slice(o + q.s * F, o + q.s * F + F), dx = B[o + X] - K[X], dz = B[o + Z] - K[Z], dy = B[o + Y] + 3 - K[Y] - K[EYES];
    q.end = K;
    const yaw = Math.atan2(dx, -dz), pitch = Math.atan2(dy, Math.hypot(dx, dz)), cp = Math.cos(K[PITCH]);
    const c = Math.sin(K[AYAW]) * cp * Math.sin(yaw) * Math.cos(pitch) + Math.sin(K[PITCH]) * Math.sin(pitch) + Math.cos(K[AYAW]) * cp * Math.cos(yaw) * Math.cos(pitch);
    q.aim = Math.acos(Math.max(-1, Math.min(1, c))) > T.off ? [yaw, pitch] : null;
  }
  function stop() { KC.on = KC.armed = false; KC.shot = null; }
  // one step of it (js/death.js; press: jump or fire went down): true when it is over
  function step(dt, press) {
    const q = KC.shot; q.u += dt; q.at += dt;
    for (const d of q.dust) { d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.life -= dt; }
    if (!q.hit && q.u >= q.t) {      // the hit: its flash (the match's own puffs are long gone)
      q.hit = true;
      const v = at(q.t - 0.02) * BODIES * F, big = /rocket|cherry|plasma/.test(q.what || ''), was = parts;
      parts = q.dust;
      try { puff(B[v + X], B[v + Y] + 3, B[v + Z], big ? 40 : 14, [1, 0.55, 0.2], big ? 90 : 35, 0.45, 0, big ? 1.2 : 0.5); puff(B[v + X], B[v + Y] + 3, B[v + Z], 10, [0.85, 0.85, 0.8], 25, 0.7, 40, 0.5); }
      finally { parts = was; }
    }
    return q.u >= q.t + T.tail || (press && q.at > T.guard);
  }
  // the ring's place of the last frame written at or before time t
  function at(t) { let j = n - 1; const least = Math.max(0, n - LEN); while (j > least && time0[j % LEN] > t) j--; return j % LEN; }

  // ---- its picture ----
  const ghosts = [], air = [], rockets = [], bombs = [];
  let cam = null;
  const W = new Float32Array(F);
  const lerpA = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  // body s between frames i and j, k of the way, into W
  function mix(s, i, j, k) {
    const a = i * BODIES * F + s * F, b = j * BODIES * F + s * F;
    for (let q = 0; q < F; q++) W[q] = B[a + q];
    if (B[a] !== 1 || B[b] !== 1) { if (W[ON] === 2) W[DEAD] += k / RATE; return W; }
    if (Math.hypot(B[b + X] - B[a + X], B[b + Y] - B[a + Y], B[b + Z] - B[a + Z]) > 40) return W;      // (put somewhere else: no gliding there)
    for (const q of [X, Y, Z, EYES, PITCH, SPEED, CD]) W[q] += (B[b + q] - B[a + q]) * k;
    W[YAW] = lerpA(B[a + YAW], B[b + YAW], k); W[AYAW] = lerpA(B[a + AYAW], B[b + AYAW], k);
    const ph = B[b + PH] - B[a + PH]; W[PH] += (ph < -0.5 ? ph + 1 : ph) * k;
    return W;
  }
  // body s as it was, for its model (js/models-buck.js)
  function ghost(s, w) {
    const g = ghosts[s] || (ghosts[s] = { type: 'exterminator', r: 1.5, h: 6, hp: 1, maxhp: 1, flash: 0, bot: {}, dmg: 0 }), fl = w[FLAGS];
    g.bot.name = s ? match().rows[s - 1].name : 'You';
    g.x = w[X]; g.y = w[Y]; g.z = w[Z]; g.yaw = w[YAW]; g.aimYaw = w[AYAW]; g.pitch = g.aimPitch = w[PITCH]; g.ph = w[PH]; g.speed = w[SPEED]; g.t = KC.shot.u;
    g.ground = !!(fl & FL.ground); g.cling = fl & FL.cling ? {} : null; g.creep = !!(fl & FL.creep); g.scoped = !!(fl & FL.scoped); g.torch = !!(fl & FL.torch); g.moving = !!(fl & FL.moving);
    g.foil = fl & FL.foil ? 1 : 0; g.strong = fl & FL.strong ? Infinity : 0; g.wrap = fl & FL.wrap ? Infinity : 0; g.weapon = guns[w[GUN]];
    if (w[ON] === 2) { g.corpse = w[DEAD]; g.corpseT = MODELS.exterminator.corpse; } else { g.corpse = undefined; g.corpseT = undefined; }
    return g;
  }
  const swap = (list, to) => { const keep = list.slice(); list.length = 0; for (const v of to) list.push(v); return keep; };
  function show() {
    const q = KC.shot, i = at(q.u), j = time0[(i + 1) % LEN] > time0[i] ? (i + 1) % LEN : i, span = time0[j] - time0[i], k = span > 0 ? Math.min(1, (q.u - time0[i]) / span) : 0;
    const w = q.still && q.u >= q.cut - 0.02 ? q.still : mix(q.s, i, j, k), gun = guns[w[GUN]] && WEAPONS[guns[w[GUN]]] ? guns[w[GUN]] : 'hands', scope = !!(w[FLAGS] & FL.scoped);
    if (!cam || cam.shot !== q) cam = { shot: q, b: Object.assign({}, p, { hook: null, cling: null, roll: 0, fovK: 0, zoom: 1, wi: 0, weapons: ['hands'], gloves: true, onGround: true }) };
    const c = cam.b;
    c.x = w[X]; c.y = w[Y]; c.z = w[Z]; c.yaw = w[AYAW]; c.pitch = w[PITCH]; c.bob = w[PH] * 4 * Math.PI; c.onGround = !!(w[FLAGS] & FL.ground); c.cling = w[FLAGS] & FL.cling ? {} : null; c.torch = !!(w[FLAGS] & FL.torch);
    c.weapons[0] = gun; c.fireCd = Math.min(w[CD], WEAPONS[gun].cd || 0.2); c.zoom += ((scope ? 3 : 1) - c.zoom) * 0.2;
    const eye = w[EYES];
    // after the hit it keeps looking where it looked; one that was not looking his way turns to him before it
    if (q.u > q.t) { c.yaw = q.end[AYAW]; c.pitch = q.end[PITCH]; }
    if (q.aim) { const u = clamp((q.u - q.t + T.turn[0]) / (T.turn[0] - T.turn[1]), 0, 1), e = u * u * (3 - 2 * u); c.yaw = lerpA(c.yaw, q.aim[0], e); c.pitch += (q.aim[1] - c.pitch) * e; }
    const them = enemies.filter(e => !e.bot), fallen = [], lamps = R.lamps;
    lamps.n = 0; lamps.shade = true; lamps.who.length = 0;
    for (let s = 0; s < BODIES; s++) {
      if (s === q.s) continue;
      const v = mix(s, i, j, k); if (!v[ON] || (v[ON] === 2 && v[DEAD] > MODELS.exterminator.corpse)) continue;
      const g = ghost(s, v); (v[ON] === 2 ? fallen : them).push(g);
      if (!s) { q.x = g.x; q.y = g.y; q.z = g.z; q.up = v[ON] === 1; }
      if (g.torch && !g.wrap && v[ON] === 1 && lamps.n < lamps.max) { const a = lamps.n++ * 3, cp = Math.cos(g.pitch); lamps.who.push(g); lamps.at[a] = g.x; lamps.at[a + 1] = g.y + v[EYES] + 1; lamps.at[a + 2] = g.z; lamps.dir[a] = Math.sin(g.aimYaw) * cp; lamps.dir[a + 1] = Math.sin(g.pitch); lamps.dir[a + 2] = -Math.cos(g.aimYaw) * cp; }
    }
    air.length = rockets.length = bombs.length = 0;
    const dt = q.u - time0[i];
    for (let m = 0; m < airN[i]; m++) {
      const o = i * AIR * G + m * G, x = A[o + 1] + A[o + 4] * dt, y = A[o + 2] + A[o + 5] * dt, z = A[o + 3] + A[o + 6] * dt;
      if (A[o] >= 0) air.push({ kind: guns[A[o]], x, y, z, life: A[o + 7] });
      else if (A[o] === -1) { const v = Math.hypot(A[o + 4], A[o + 5], A[o + 6]) || 1; rockets.push({ x, y, z, dx: A[o + 4] / v, dy: A[o + 5] / v, dz: A[o + 6] / v, t: A[o + 7] + dt, seed: 0 }); }
      else bombs.push({ x, y, z, spin: A[o + 7] * 9, t: A[o + 7] + dt });
    }
    // its fists, not his: one punch as its reload began (js/hands.js Hands.punch, 0 as it goes out), no poison and no leg on them
    const H = window.Hands, h0 = H && [H.punch, H.poison, H.leg];
    if (H) { H.punch = { side: 1, t: gun === 'hands' && c.fireCd > 0 ? Math.max(0, (WEAPONS.hands.cd || 0.5) - c.fireCd) : 9 }; H.poison = 0; H.leg = null; }
    const keep = [p, EYE, enemies, corpses, shots, parts, shake], r0 = window.Rocket && swap(Rocket.rockets, rockets), b0 = window.Cherry && swap(Cherry.bombs, bombs);
    KC.drawing = true;
    try { p = c; EYE = eye; enemies = them; corpses = fallen; shots = air; parts = q.dust = q.dust.filter(d => d.life > 0); shake = 0; draw(); }
    finally { KC.drawing = false; if (H) [H.punch, H.poison, H.leg] = h0; [p, EYE, enemies, corpses, shots, parts, shake] = keep; if (r0) swap(Rocket.rockets, r0); if (b0) swap(Cherry.bombs, b0); }
  }

  // ---- over it ----
  const named = k => k === 'trap' ? 'a trap' : k === 'hands' ? 'bare fists' : k && WEAPONS[k] ? 'the ' + WEAPONS[k].name.replace(/^the /i, '') : '';
  function hud(c, w, h) {
    const q = KC.shot, bar = Math.round(h * 0.09), cx = w / 2;
    if (cam.b.zoom > 1.6) {      // through its scope
      const r = Math.min(w, h) * 0.42, g = c.createRadialGradient(cx, h / 2, r * 0.94, cx, h / 2, r);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.92)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 9, h / 2); c.lineTo(cx - 3, h / 2); c.moveTo(cx + 3, h / 2); c.lineTo(cx + 9, h / 2); c.moveTo(cx, h / 2 - 9); c.lineTo(cx, h / 2 - 3); c.moveTo(cx, h / 2 + 3); c.lineTo(cx, h / 2 + 9); c.stroke();
    // him, by name, wherever he is in the view
    const C = R.cam, dx = q.x - C.E[0], dy = q.y + 8 - C.E[1], dz = q.z - C.E[2], f = dx * C.F[0] + dy * C.F[1] + dz * C.F[2];
    c.textAlign = 'center';
    if (q.up && f > 2) {
      const x = cx + (dx * C.R[0] + dy * C.R[1] + dz * C.R[2]) / f / C.tanX * w / 2, y = h / 2 - (dx * C.U[0] + dy * C.U[1] + dz * C.U[2]) / f / C.tanY * h / 2;
      c.font = 'bold 13px monospace'; c.fillStyle = '#ffd95a'; c.fillText('YOU', x, y - 8); c.beginPath(); c.moveTo(x - 5, y - 4); c.lineTo(x + 5, y - 4); c.lineTo(x, y + 2); c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,0.85)'; c.fillRect(0, 0, w, bar); c.fillRect(0, h - bar, w, bar);
    c.textAlign = 'left'; c.font = 'bold 14px monospace'; if (Math.sin(q.at * 7) > -0.3) { c.fillStyle = '#ff4a3a'; c.beginPath(); c.arc(22, 24, 6, 0, 6.283); c.fill(); }
    c.fillStyle = '#fff'; c.fillText('KILLCAM', 36, 29);
    const by = 'FRAGGED BY ' + q.name.toUpperCase(), what = named(q.what), y = h - bar - 34;
    c.textAlign = 'center'; c.fillStyle = 'rgba(8,8,12,0.6)'; c.fillRect(cx - 170, y - 24, 340, 52);
    c.font = 'bold 22px monospace'; c.fillStyle = '#ff6a5a'; c.fillText(by, cx, y); c.font = '14px monospace'; c.fillStyle = '#eef'; if (what) c.fillText('with ' + what, cx, y + 20);
    c.font = '12px monospace'; c.fillStyle = '#9fb0c8'; c.fillText('jump or fire: skip', cx, h - bar / 2 + 4);
    c.textAlign = 'left';
    if (MODES.deathmatch.score) MODES.deathmatch.score(c, w, h);
    if (window.Powerups) Powerups.line(c, w, h);
    fpsHud(c, w, h);
    const dark = Math.max(1 - q.at / 0.2, (q.u - q.t - T.tail + 0.15) / 0.15); if (dark > 0) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, dark).toFixed(3) + ')'; c.fillRect(0, 0, w, h); }
  }
})();
