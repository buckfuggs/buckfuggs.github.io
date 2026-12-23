'use strict';
// Tiny Bug Hunter — one step of the game, and the loop that runs it. Loaded last.

// ================= update =================
// a body thrown by the blow that killed it: it travels, bounces off walls, slows on the floor and stops. It moves as a small
// box (half its width, at most 2, and 1 high) so that it fits where its legs did; one that starts inside something is not thrown.
const SLIDE = { x: 0, y: 0, z: 0, r: 1, h: 1 };
function slide(c, dt) {
  const f = c.fling, q = SLIDE; q.x = c.x; q.y = c.y + 0.25; q.z = c.z; q.r = Math.min(2, c.r * 0.5);
  if (!c.slid) { c.slid = true; if (nearQ(q.x - q.r, q.y, q.z - q.r, q.x + q.r, q.y + q.h, q.z + q.r).some(b => overlap(q, b))) { c.fling = null; return; } }
  const m = moveEnt(q, f[0] * dt, 0, f[2] * dt);
  c.x = q.x; c.z = q.z;
  if (m.bx) f[0] *= -0.3; if (m.bz) f[2] *= -0.3;
  if (pointSolid(c.x, c.y - 0.3, c.z)) { const k = Math.exp(-dt * 5); f[0] *= k; f[2] *= k; if (Math.abs(f[0]) + Math.abs(f[2]) < 1) c.fling = null; }
}
// keep, in order and in the same array, the items of list a that pass keep (no new array a step; the list's name is set to it all the same)
function sweep(a, keep) {
  let n = 0;
  for (let i = 0; i < a.length; i++) { const x = a[i]; if (keep(x)) a[n++] = x; }
  a.length = n;
  return a;
}
const ALIVE = e => !e.dead, LYING = c => c.corpse < c.corpseT, LIVE = s => s.life > 0;
// ---- a shot of `shots` meets something (e: a body, p: him, null: a wall) at (s.x, s.y, s.z), or its time is up ----
function shotMeets(s, e) {
  const d = e ? shotDmg(s) : 0;
  if (e && e !== p) e.struck = [s.x, s.y, s.z, time];
  if (!d) return;
  if (e === p) Bots.hurtHim(s.by, d, s.x, s.z, s.kind);
  else if (s.by) { Bots.blame(e, s.by); dmgEnemy(e, d); }
  else { const n = headDmg(e, s.kind, d, s.x, s.y, s.z, s.vx, s.vy, s.vz); Hit.by = s.kind; dmgEnemy(e, n); }
}
function shotEnds(s, hit) {
  if (s.kind === 'plasma') explode(s.x, s.y, s.z, s.by); else if (hit && s.kind !== 'spray') puff(s.x, s.y, s.z, 4, (WEAPONS[s.kind] || WEAPONS.blaster).color, 15, 0.25, 0, 0.35);
  s.life = 0;
}
// A fast shot (over SWEEP cm in a third of a step: the Deathmatch's Zapper and Salt Shaker, the exterminators' Salt Rifle) is tested along
// the whole of its way this step, or it would skip through a 3 cm body or a thin wall. The slower ones go on as they were, a point three times a step.
const SWEEP = 2, WAY = [0, 0, 0];
function sweepShot(s, v, dt) {
  const t = Math.min(dt, s.life), l = v * t; WAY[0] = s.vx / v; WAY[1] = s.vy / v; WAY[2] = s.vz / v;
  const w = raycast(s.x, s.y, s.z, WAY[0], WAY[1], WAY[2], l), b = rayBug(s.x, s.y, s.z, WAY, w ? w.t : l, 0.8, s.by, shotPad(s, true));
  let k = b ? b.t : w ? w.t : l, e = b ? b.e : null;
  if (s.by) { const u = Bots.rayHim(s.x, s.y, s.z, WAY[0], WAY[1], WAY[2], k, 0.5); if (u >= 0) { k = u; e = p; } }
  s.x += WAY[0] * k; s.y += WAY[1] * k; s.z += WAY[2] * k; s.vy -= s.g * t; s.life -= dt;
  if (e) shotMeets(s, e);
  if (e || w || s.life <= 0) shotEnds(s, !!(e || w));
}
function update(dt) {
  if (state === 'play') { time += dt; updPlayer(dt); }
  if (state !== 'title') {
    for (const e of enemies) if (e.brain || Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z) < 280) updEnemy(e, dt);
    for (const e of enemies) if (e.dead) {
      fire('died', e);
      const md = MODELS[e.type];
      if (md && md.corpse && !md.broken) {      // it lies there a while: off a wall or out of the air it drops to the floor first
        // (fields another part may have set on it as it died: stay, seconds to lie there at least; fling, [vx, vy, vz] it is
        // thrown with; pinned, it is held where it is, on whatever surface its up says, and nothing here moves it)
        if (!e.pinned) {
          if (e.up && e.up[1] < 0.9) { e.x += e.up[0] * (e.r + 0.5); e.y += e.up[1] * (e.r + 0.5); e.z += e.up[2] * (e.r + 0.5); }
          e.up = e.fwd = undefined;
        }
        e.corpse = 0; e.corpseT = Math.max(md.corpse, e.stay || 0); e.vy = e.fling && !e.pinned ? e.fling[1] : 0; corpses.push(e);
      }
    }
    enemies = sweep(enemies, ALIVE);
    for (const c of corpses) {
      c.corpse += dt;
      if (c.pinned) continue;
      if (c.fling) slide(c, dt);
      if (!pointSolid(c.x, c.y - 0.3, c.z)) { c.vy -= GRAV * dt; const ny = c.y + c.vy * dt, b = pointSolid(c.x, ny, c.z); if (b) { c.y = topAt(b, c.x, c.z); c.vy = 0; } else c.y = ny; if (c.y < KILLY) c.corpse = 1e9; }
    }
    if (corpses.length) corpses = sweep(corpses, LYING);
    for (const s of shots) {
      const v = Math.hypot(s.vx, s.vy, s.vz);
      if (v * dt / 3 > SWEEP) { sweepShot(s, v, dt); continue; }
      for (let i = 0; i < 3 && s.life > 0; i++) {
        const h = dt / 3; s.vy -= s.g * h; s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.life -= h;
        let hit = !!pointSolid(s.x, s.y, s.z);
        // (s.by: an exterminator's shot, js/bots.js: it passes through its own body, and may hit him)
        if (!hit) for (const e of enemies) { if (e !== s.by && inBug(e, s.x, s.y, s.z, shotPad(s, e.bot))) { hit = true; shotMeets(s, e); break; } }
        if (!hit && s.by && Bots.onHim(s.x, s.y, s.z, 0.5)) { hit = true; shotMeets(s, p); }
        if (hit || s.life <= 0) shotEnds(s, hit);
      }
    }
    shots = sweep(shots, LIVE);
    for (const s of spits) {
      s.vy -= s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.life -= dt;
      if (pointSolid(s.x, s.y, s.z)) { s.life = 0; puff(s.x, s.y, s.z, 5, [0.6, 0.8, 0.2], 15, 0.3); }
      else if (Math.abs(s.x - p.x) < p.r + 1 && Math.abs(s.z - p.z) < p.r + 1 && s.y > p.y - 1 && s.y < p.y + p.h + 1) { s.life = 0; hurt(1, s.x, s.z); }
    }
    spits = sweep(spits, LIVE);
  }
  for (const q of parts) { q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.life -= dt; }
  parts = sweep(parts, LIVE);
  if (msg && (msg.t -= dt) <= 0) msg = null;
  shake = Math.max(0, shake - dt);
  if (state !== 'title') {
    if (GAME.update) { try { GAME.update(dt); } catch (err) { oops('mode update', err); } }
    fire('update', dt);
  }
  for (const k in J) J[k] = false;
}

// ================= main loop =================
GAME = MODES[MODE] || MODES.campaign;
// ?bugs=roach@300,0,195;spider@320,0,195@walk@up=1,0,0 stands bugs somewhere for a look. After the place come options:
// walk (or walk=radius) walks a circle, up=x,y,z stands it on a wall or ceiling, yaw=degrees, speed=n, brain=name, dead (killed at once: shows its corpse)
if (params.has('bugs')) on('reset', () => {
  for (const item of params.get('bugs').split(';')) {
    const [type, at, ...opts] = item.split('@');
    if (!DEFS[type] || !at) continue;
    const [x, y, z] = at.split(',').map(Number), o = { brain: 'pose' };
    for (const k of opts) {
      if (k === 'walk') o.walk = 12; else if (k.startsWith('walk=')) o.walk = +k.slice(5); else if (k.startsWith('up=')) o.up = k.slice(3).split(',').map(Number);
      else if (k.startsWith('yaw=')) o.yaw = +k.slice(4) * Math.PI / 180; else if (k.startsWith('speed=')) o.speed = +k.slice(6); else if (k.startsWith('brain=')) o.brain = k.slice(6); else if (k === 'dead') o.killme = true;
    }
    const e = spawn(type, x, y, z, o);
    if (o.killme) dmgEnemy(e, 1e9);
  }
});
reset();
if (params.has('play')) state = 'play';
// ?t=seconds runs the game that long before the first picture (for screenshots of something already going on)
if (params.has('play') && params.has('t')) { const n = Math.round(Math.min(120, parseFloat(params.get('t')) || 0) * 60); for (let i = 0; i < n; i++) update(1 / 60); }
// ?meshtest draws three test meshes in front of the start point: plain, shiny and see-through (a check of R.addMesh / R.mesh)
if (params.has('meshtest')) {
  const v = [], tri = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz); for (const q of [a, b, c]) v.push(q[0], q[1], q[2], nx / l, ny / l, nz / l, q[0], q[1]); };
  const T = [0, 3, 0], A = [-2, 0, -2], B = [2, 0, -2], Cc = [2, 0, 2], Dd = [-2, 0, 2];
  tri(A, T, B); tri(B, T, Cc); tri(Cc, T, Dd); tri(Dd, T, A);
  const id = R.addMesh(v);
  on('draw', () => {
    R.mesh(id, M4.yaw(R.mat(), L.spawn.x - 8, 0, L.spawn.z - 20, time), { tex: 2, tint: [0.7, 0.4, 0.2], lit: R.lightAt(L.spawn.x - 8, 1, L.spawn.z - 20) });
    R.mesh(id, M4.yaw(R.mat(), L.spawn.x, 0, L.spawn.z - 20, time, 1.5), { tex: 0, tint: [0.3, 0.1, 0.05], gloss: 1, lit: R.lightAt(L.spawn.x, 1, L.spawn.z - 20) });
    R.mesh(id, M4.frame(R.mat(), L.spawn.x + 8, 3, L.spawn.z - 20, [0, 1, 0], [0, 0, 1]), { tint: [0.5, 0.8, 1], alpha: 0.45 });
    R.viewMesh(id, M4.yaw(R.mat(), -0.8, -0.7, -2.2, time * 2, 0.1), { tint: [1, 0.9, 0.2], gloss: 0.6 });
  });
}
window.G = { get p() { return p; }, get enemies() { return enemies; }, get state() { return state; }, update, K, J, S, ERRORS };
let last = performance.now(), acc = 0;
const STEP = 1 / 60;
function frame(now) {
  acc += Math.min(0.1, (now - last) / 1000); last = now;
  if (Pad.poll) { try { Pad.poll(); } catch (err) { oops('pad', err); } }      // a game controller (js/pad.js): its buttons into K and J
  if (Touch.poll) { try { Touch.poll(); } catch (err) { oops('touch', err); } }      // a touch screen (js/touch.js): Touch.wait while the phone is held upright
  if (window.Controls) { try { Controls.poll(); } catch (err) { oops('controls', err); } }      // the controls page (js/controls.js): H or Select opens it, and the game waits
  // the game runs while playing with the mouse locked to it, or played from a controller or a touch screen (which leave the mouse
  // free), or with ?play; not while the controls page is open or a phone is held upright
  const run = state === 'play' && (locked || Pad.inUse || Touch.inUse || params.has('play')) && !(window.Controls && Controls.open) && !Touch.wait;
  while (acc >= STEP) { if (run) update(STEP); else for (const k in J) J[k] = false; acc -= STEP; }
  updateMenu();
  if (window.Killcam && Killcam.on) Killcam.draw(); else draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
