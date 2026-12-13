'use strict';
// Tiny Bug Hunter — the bugs as first built: how they think (the campaign still runs on this) and how they look when no model exists.

// ================= enemies =================
// the original thinking, used by the campaign: walk, chase, leap, spit
function updLegacy(e, dt) {
  const dx = p.x - e.x, dy = p.y + 3 - (e.y + e.h / 2), dz = p.z - e.z, dh = Math.hypot(dx, dz), d = Math.hypot(dh, dy);
  e.t += dt; e.flash -= dt;
  if (e.type === 'queen') {
    const B = L.boss;
    if (!e.awake) { if (p.x < B.wakeX && p.y > B.wakeY) { e.awake = true; say('THE ROACH QUEEN', 'She does not like visitors.', 3); } else return; }
    const rage = e.hp < e.maxhp / 2;
    const tx = clamp(p.x + Math.sin(e.t * 0.7) * 30, B.minX, B.maxX), ty = B.y + Math.sin(e.t * 1.6) * 5, tz = B.z + Math.sin(e.t * 0.9) * 10, sp = (rage ? 30 : 18) * D.espd;
    e.x += clamp(tx - e.x, -1, 1) * sp * dt; e.y += clamp(ty - e.y, -1, 1) * 14 * dt; e.z += clamp(tz - e.z, -1, 1) * 10 * dt;
    e.yaw = Math.atan2(dx, -dz); e.moving = true;
    e.cd -= dt; e.cd2 -= dt;
    if (e.cd <= 0) {
      e.cd = (rage ? 1.2 : 2.1) * D.spit;
      for (const o of [-0.22, 0, 0.22]) { const a = e.yaw + o, hs = 70 * dh / (d || 1); spits.push({ x: e.x, y: e.y + 6, z: e.z, vx: Math.sin(a) * hs, vy: 70 * dy / (d || 1), vz: -Math.cos(a) * hs, g: 0, life: 4 }); }
      sfx(220, 0.15, 'sawtooth', 0.04, 100);
    }
    if (e.cd2 <= 0) { e.cd2 = (rage ? 4 : 6) * D.spit; if (enemies.filter(q => q.type === 'larva').length < 6) for (const o of [-6, 6]) spawn('larva', e.x + o, e.y - 3, e.z); }
  } else if (e.type === 'fly') {
    let tx, ty, tz; const v = 38 * D.espd;
    if (d < 110 * D.aggro) { tx = p.x; ty = p.y + 2; tz = p.z; } else { tx = e.hx + Math.sin(e.t) * 14; ty = e.hy + Math.cos(e.t * 1.3) * 5; tz = e.hz + Math.cos(e.t * 0.8) * 14; }
    e.vx = clamp(e.vx + Math.sign(tx - e.x) * 110 * dt, -v, v); e.vy = clamp(e.vy + Math.sign(ty - e.y) * 110 * dt, -30, 30); e.vz = clamp(e.vz + Math.sign(tz - e.z) * 110 * dt, -v, v);
    const f = moveEnt(e, e.vx * dt, e.vy * dt, e.vz * dt);
    if (f.bx) e.vx *= -0.6; if (f.by) e.vy *= -0.6; if (f.bz) e.vz *= -0.6;
    e.yaw = Math.atan2(e.vx, -e.vz); e.moving = true;
  } else {
    const T = e.type, walker = T !== 'spitter', swarm = T === 'larva' || T === 'ant';
    const chase = swarm ? d < (T === 'ant' ? 120 : 160) * D.aggro : (dh < (T === 'brute' ? 80 : T === 'spider' ? 90 : 65) * D.aggro && Math.abs(dy) < 12);
    if (chase || !walker) e.yaw = Math.atan2(dx, -dz);
    else { e.turn -= dt; if (e.turn <= 0) { e.yaw += (Math.random() - 0.5) * 2.4; e.turn = 1 + Math.random() * 2.5; } }
    const fx = Math.sin(e.yaw), fz = -Math.cos(e.yaw);
    let sp = !walker ? 0 : (T === 'larva' ? 34 : T === 'ant' ? 40 : T === 'brute' ? (chase ? 40 : 10) : T === 'spider' ? (chase ? 30 : 12) : (chase ? 36 : 14)) * D.espd;
    if (walker && !swarm && e.ground) {
      const g = pointSolid(e.x + fx * (e.r + 2), e.y - 1.5, e.z + fz * (e.r + 2));
      if (!g || g.mat === 'H') { sp = 0; if (!chase) { e.yaw += 1.6 + Math.random() * 1.5; e.turn = 0.8; } }
    }
    let mvx = fx * sp, mvz = fz * sp;
    if (T === 'spider') {
      e.cd -= dt; e.leap -= dt;
      if (chase && e.ground && e.cd <= 0 && dh < 75 && dh > 10) { e.cd = 2.4 * D.spit; e.vy = 62; const v = Math.min(95, dh / 0.72); e.lvx = dx / dh * v; e.lvz = dz / dh * v; e.leap = 0.9; e.ground = false; sfx(500, 0.12, 'sawtooth', 0.04, -300); }
      if (e.leap > 0 && !e.ground) { mvx = e.lvx; mvz = e.lvz; }
    }
    e.vy = Math.max(e.vy - GRAV * dt, -200);
    const f = moveEnt(e, mvx * dt, e.vy * dt, mvz * dt);
    e.ground = !!(f.by && f.sy < 0); if (f.by) e.vy = 0;
    if ((f.bx || f.bz) && !chase) { e.yaw += 1.4 + Math.random() * 1.8; e.turn = 1; }
    e.moving = sp > 0 || !e.ground;
    if (T === 'spitter') {
      e.cd -= dt;
      if (d < 120 * D.aggro && e.cd <= 0) { e.cd = 2.2 * D.spit; const t = clamp(d / 75, 0.5, 1.6), g = 120; spits.push({ x: e.x, y: e.y + e.h, z: e.z, vx: dx / t, vy: (p.y + 3 - e.y - e.h) / t + 0.5 * g * t, vz: dz / t, g, life: 4 }); sfx(180, 0.1, 'sawtooth', 0.03, 150); }
    }
    if (e.y < KILLY) e.dead = true;
  }
  touch(e);
}
// one bug's turn. A bug spawned with { brain: name } is run by BRAINS[name] instead of the original thinking;
// set noTouch on it if walking into it should not hurt.
function updEnemy(e, dt) {
  const br = e.brain && BRAINS[e.brain];
  if (!br) return updLegacy(e, dt);
  e.t += dt; e.flash -= dt;
  try { br(e, dt); } catch (err) { oops('brain ' + e.brain, err); }
  if (!e.noTouch && !e.dead) touch(e);
}

// a stand-in brain for looking at a model (?bugs=...): it stands still, or with walk = radius it walks a circle on its surface
BRAINS.pose = (e, dt) => {
  e.noTouch = true; e.moving = !!e.walk;
  if (!e.walk) return;
  const u = e.up || [0, 1, 0], A = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const B = [u[1] * A[2] - u[2] * A[1], u[2] * A[0] - u[0] * A[2], u[0] * A[1] - u[1] * A[0]];      // up x A: across the surface, square to A
  e.ang = (e.ang || 0) + (e.speed || 20) / e.walk * dt;
  const c = Math.cos(e.ang), s = Math.sin(e.ang);
  e.x = e.hx + (A[0] * c + B[0] * s) * e.walk; e.y = e.hy + (A[1] * c + B[1] * s) * e.walk; e.z = e.hz + (A[2] * c + B[2] * s) * e.walk;
  e.fwd = [-A[0] * s + B[0] * c, -A[1] * s + B[1] * c, -A[2] * s + B[2] * c];
  e.yaw = Math.atan2(e.fwd[0], -e.fwd[2]);
};

// ================= the original look =================
// one piece of a bug: offsets are (right, up, forward) from its feet, sizes are full widths
// kind: 1 keeps it a hard-edged box (legs), 2 makes it glow (eyes); otherwise thick pieces come out as smooth lumps
function part(e, r, u, f, sr, su, sf, col, kind) {
  const ax = Math.cos(e.yaw), az = Math.sin(e.yaw), x = e.x + ax * r + az * f, z = e.z + az * r - ax * f, c = e.flash > 0 ? WHITE : col, lit = e.flash > 0 ? FLASH : e.lit;
  if (kind === 2) emitBox(dyn, x, e.y + u, z, sr / 2, su / 2, sf / 2, ax, az, c, 4);
  else if (kind === 1 || Math.min(sr, su, sf) < 0.5) emitBox(dyn, x, e.y + u, z, sr / 2, su / 2, sf / 2, ax, az, c, 0, lit);
  else emitBlob(dyn, x, e.y + u, z, sr * 0.6, su * 0.6, sf * 0.6, ax, az, c, lit);
}
function bugLegs(e, n, halfW, len, y, span) {
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const sw = e.moving ? Math.sin(e.t * 16 + i * 2.1 + (s > 0 ? 3.14 : 0)) * span * 0.12 : 0;
    part(e, s * (halfW + len / 2), y, -span / 2 + (i + 0.5) * span / n + sw, len, 0.4 + e.r * 0.05, 0.4 + e.r * 0.05, [0.12, 0.07, 0.04], 1);
  }
}
// the original look, built from boxes and lumps. Used for any kind of bug that has no entry in MODELS.
function drawEnemy(e) {
  const r = e.r, h = e.h;
  if (e.type === 'roach' || e.type === 'brute') {
    const c = e.type === 'brute' ? [0.22, 0.11, 0.05] : [0.42, 0.22, 0.10];
    bugLegs(e, 3, r * 0.55, r * 0.6, h * 0.25, r * 1.6);
    part(e, 0, h * 0.55, -r * 0.15, r * 1.25, h * 0.55, r * 1.7, c);
    part(e, 0, h * 0.82, -r * 0.2, r * 0.95, h * 0.12, r * 1.3, [c[0] * 1.35, c[1] * 1.35, c[2] * 1.35]);
    part(e, 0, h * 0.5, r * 0.85, r * 0.75, h * 0.4, r * 0.4, [0.16, 0.08, 0.03]);
    for (const s of [-1, 1]) { part(e, s * r * 0.25, h * 0.62, r * 1.05, r * 0.14, r * 0.14, r * 0.1, [1, 0.15, 0.1], 2); part(e, s * r * 0.3, h * 0.9 + Math.sin(e.t * 5 + s) * 0.3, r * 1.5, 0.3, 0.3, r * 1.0, [0.12, 0.07, 0.04]); }
  } else if (e.type === 'fly') {
    part(e, 0, h * 0.5, 0, r * 1.0, h * 0.6, r * 1.6, [0.13, 0.14, 0.16]);
    for (const s of [-1, 1]) { part(e, s * r * 0.3, h * 0.6, r * 0.8, r * 0.5, r * 0.5, r * 0.4, [0.7, 0.08, 0.08]); part(e, s * r * 0.9, h * (0.85 + Math.sin(e.t * 70) * 0.2), -r * 0.1, r * 1.2, 0.2, r * 0.8, [0.85, 0.92, 1]); }
  } else if (e.type === 'spitter') {
    bugLegs(e, 3, r * 0.6, r * 0.5, h * 0.2, r * 1.4);
    const s = 1 + Math.max(0, 0.4 - e.cd) * 0.8;
    part(e, 0, h * 0.5, 0, r * 1.6, h * 0.6, r * 1.6, [0.30, 0.48, 0.16]);
    part(e, 0, h * 0.85, -r * 0.1, r * 0.9 * s, h * 0.35 * s, r * 0.9 * s, [0.55, 0.75, 0.2]);
    part(e, 0, h * 0.5, r * 0.9, r * 0.6, h * 0.3, r * 0.3, [0.8, 1, 0.3]);
  } else if (e.type === 'larva') {
    for (let i = 0; i < 3; i++) part(e, 0, h * 0.5 + Math.sin(e.t * 12 + i) * 0.2, (i - 1) * r * 0.75, r * 1.2, h * 0.9, r * 0.75, [0.92, 0.88, 0.7]);
    part(e, 0, h * 0.5, r * 1.2, r * 0.6, h * 0.5, r * 0.3, [0.3, 0.15, 0.05]);
  } else if (e.type === 'ant') {
    bugLegs(e, 3, r * 0.3, r * 0.7, h * 0.3, r * 1.6);
    part(e, 0, h * 0.6, -r * 0.75, r * 0.9, h * 0.7, r * 0.9, [0.35, 0.08, 0.05]);
    part(e, 0, h * 0.55, 0, r * 0.5, h * 0.45, r * 0.6, [0.25, 0.06, 0.04]);
    part(e, 0, h * 0.65, r * 0.7, r * 0.7, h * 0.6, r * 0.6, [0.35, 0.08, 0.05]);
  } else if (e.type === 'spider') {
    const up = e.ground ? 0 : h * 0.3;
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const sw = e.moving ? Math.sin(e.t * 14 + i * 1.7 + (s > 0 ? 3.14 : 0)) * r * 0.15 : 0, fz = (i - 1.5) * r * 0.5 + sw;
      part(e, s * r * 0.75, h * 0.75 + up, fz, r * 0.9, 0.5, 0.5, [0.08, 0.07, 0.08], 1);
      part(e, s * r * 1.2, h * 0.38 + up * 0.5, fz, 0.5, h * 0.75, 0.5, [0.08, 0.07, 0.08], 1);
    }
    part(e, 0, h * 0.55 + up, -r * 0.35, r * 1.0, h * 0.6, r * 1.0, [0.14, 0.12, 0.14]);
    part(e, 0, h * 0.82 + up, -r * 0.35, r * 0.3, h * 0.1, r * 0.5, [0.8, 0.1, 0.1]);
    part(e, 0, h * 0.5 + up, r * 0.4, r * 0.7, h * 0.45, r * 0.6, [0.2, 0.17, 0.2]);
    for (const s of [-1, 1]) for (const q of [0.12, 0.3]) part(e, s * r * q, h * 0.62 + up, r * 0.72, r * 0.1, r * 0.1, r * 0.06, [1, 0.2, 0.1], 2);
  } else {
    bugLegs(e, 4, r * 0.5, r * 0.6, h * 0.2, r * 1.6);
    for (let i = 0; i < 4; i++) part(e, 0, h * 0.5 + Math.sin(e.t * 3 + i) * 0.5, -r * (0.3 + i * 0.42), r * (1.5 - i * 0.2), h * (0.75 - i * 0.08), r * 0.45, i % 2 ? [0.80, 0.70, 0.45] : [0.70, 0.60, 0.36]);
    part(e, 0, h * 0.55, r * 0.35, r * 1.1, h * 0.6, r * 0.9, [0.28, 0.14, 0.06]);
    part(e, 0, h * 0.6, r * 1.0, r * 0.7, h * 0.42, r * 0.5, [0.16, 0.07, 0.03]);
    for (const s of [-1, 1]) { part(e, s * r * 0.22, h * 0.7, r * 1.27, r * 0.14, r * 0.14, r * 0.06, [1, 0.9, 0.1], 2); part(e, s * r * 1.1, h * (0.95 + Math.sin(e.t * 45) * 0.1), -r * 0.2, r * 1.6, 0.4, r * 1.2, [0.92, 0.88, 0.72]); }
    for (let i = -1; i <= 1; i++) part(e, i * r * 0.2, h * 0.9, r * 1.0, r * 0.1, h * 0.2, r * 0.1, [0.9, 0.7, 0.1]);
  }
}
