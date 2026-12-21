'use strict';
// Tiny Bug Hunter — the player: moving, climbing, the hook and the jetpack, stomping on bugs, shooting, picking things up.

// ================= stomping =================
// Dropping onto a bug crushes it (Greg 12-15: "more satisfaction from killing the bugs", "the challenge of platforming"): from a hop,
// a ledge, a fall or the jetpack. It counts when he is falling at least `min` and his feet cross the top of a bug this step, with his
// box over its body (as touch() measures it across) or over one of a long bug's segs. Only a bug that stands upright (no up, or up
// pointing up) can be stomped: one on a wall or a ceiling cannot. Every bug under his feet is hit, so a swarm of ants goes at once.
// Then he bounces, and with jump held or just pressed he bounces as high as a jump: he can hop across a swarm.
// A hop onto an ant kills it, a hop onto a roach only hurts it, a drop of 60 cm or more kills a roach, a long fall from the jetpack
// takes three quarters of a stag beetle. A bug killed so is left `squashed` (js/kills.js lays it flat and does not throw it).
const STOMP = {
  min: 50,                      // cm/s falling at least, or it does not count
  dmg: [30, 12],                // damage = (falling speed - 30) / 12: a hop onto an ant about 2.6, onto a roach 2; a drop of 60 cm onto a roach 8.5
  cap: 12,                      // the most one stomp does (falling as fast as he can, 230 cm/s, it would be 16.7: all of a stag beetle's 16)
  most: { queen: 3, matriarch: 3, longone: 3, mother: 3, jumper: 3, megaroach: 3 },      // the big ones: a stomp takes at most this off them, before their own armour
                                // (the Widow hangs upside down, so she is never stomped; she is here in case she ever stands)
  bounce: 45,                   // cm/s up after a stomp. A bug that lived is met again at about 45 on the way down: under min, so not stomped twice
  safe: 0.25,                   // seconds he cannot be bitten after a stomp (no red flash: that is a hurt's, js/core.js flashHit)
  shake: 0.08                   // how much the view shakes
};
const STOMPED = [];             // (bug, the top his feet met, bug, top, ...: one list, used again each time)
// Called in the air, falling fast, just before he moves down by dy. A bug's top is the highest of its body, and of its segs, that is
// under his feet. True if he stomped something.
function stomp(dy) {
  const es = enemies, hit = STOMPED, y0 = p.y, y1 = y0 + dy, px = p.x, pz = p.z, pr = p.r - 0.3;
  hit.length = 0;
  for (let i = 0; i < es.length; i++) {
    const e = es[i];
    if (e.dead || e.emerging > 0 || (e.up && !(e.up[1] > 0.9))) continue;
    const m = mid(e);
    let top = Math.abs(px - m[0]) < pr + e.r && Math.abs(pz - m[2]) < pr + e.r ? m[1] + e.h / 2 : -Infinity;
    if (e.segs) { const k = e.segR; for (const q of e.segs) if (q[1] + k > top && Math.abs(px - q[0]) < pr + k && Math.abs(pz - q[2]) < pr + k) top = q[1] + k; }
    if (top <= y0 && top >= y1) hit.push(e, top);
  }
  if (!hit.length) return false;
  // where the step would really stop him (a board between him and a bug under it keeps it safe)
  moveEnt(p, 0, dy, 0); const stop = p.y; p.y = y0;
  const v = -p.vy, D2 = STOMP.dmg, d = Math.min((v - D2[0]) / D2[1], STOMP.cap);
  let hi = -Infinity;
  p.stomping = v;      // (while it lands: how fast he came down, for js/shots.js)
  try {
    for (let i = 0; i < hit.length; i += 2) {
      const e = hit[i], top = hit[i + 1];
      if (top < stop - 1e-6 || e.dead) continue;
      e.struck = [px, top, pz, time];      // (where: js/prowler.js's armour reads it)
      Hit.by = 'stomp'; dmgEnemy(e, Math.min(d, STOMP.most[e.type] || Infinity));
      if (e.dead) e.squashed = true;
      if (top > hi) hi = top;
    }
  } finally { p.stomping = 0; }
  if (hi === -Infinity) return false;
  // his feet on the top he met, and off it (from where they were, a step higher, he would come back down faster than min)
  p.y = hi;
  const high = K.jump || p.jbuf > 0;      // a well-timed press bounces high
  p.vy = high ? JUMP : STOMP.bounce; if (p.jbuf > 0) p.jbuf = 0;
  p.onGround = false; p.coyote = 0; p.leap = true; p.jetArmed = false; p.inv = Math.max(p.inv, STOMP.safe);
  Snd.at('thump', px, hi, pz, clamp(v / 150, 0.4, 1), 1.5);
  fire('noise', px, hi, pz, 0.3);
  shake = Math.max(shake, STOMP.shake);
  if (Pad.rumble) Pad.rumble(0.7, 0.3, 120);
  return true;
}

// ================= running, crouching, how loud he is =================
// Greg 12-15: "there should be the ability to run"; crouch, getting winded and the flashlight key came with the stalker's stealth.
//   run     hold Z (the pad's L3): 1.5 times the walk, on the ground only. In the air he keeps the speed he left with (a running jump
//           goes further), no more. It uses up stamina; at none he is winded: slower than a walk, panting, and loud.
//           (Not in a mode with `freeRun`, the Deathmatch: running costs nothing there, for him and the exterminators.)
//   crouch  C (d-pad down), a toggle: slow, nearly silent, his body and eyes lower (he fits under lower things). He stands up again
//           only where there is headroom. Running stands him up.
//   noise   p.noise 0..1, set every step from what he is doing (MOVE.noise): what js/stealth.js's stalker hears. A landing counts
//           for a moment. It is a value, not the 'noise' hook: footsteps do not wake the house.
//   torch   X (the pad's R3) switches his flashlight (p.torch): js/render.js draws without its beam, js/ai.js's beam() gives none.
// Every number is a first guess, for Greg to tune by play.
// how near a thing lying about must be for him to take it (cm): across from his middle; under his feet; over his head.
// He is 3 across and 6 tall; things lie 3 over what they stand on.
const PICK = { r: 9, below: 4, above: 5 };
// a clear line from (his x, y0, his z) to (his x + dx, ky, his z + dz)
function pickReach(dx, ky, dz, dh, y0) { const dy = ky - y0, d = Math.hypot(dh, dy); return d < 1 || !raycast(p.x, y0, p.z, dx / d, dy / d, dz / d, d - 0.2); }
const MOVE = {
  run: 1.5, creep: 0.45, winded: 0.8,           // his speed, times the walk (SPEED 55): running 82 cm/s, crouched 25, winded 44
  stamina: 3.5, regain: 0.5, pause: 1,          // seconds of running in him; seconds of it he gets back a second, once he has not run for `pause`
  least: 0.15,                                  // under this share of his stamina he cannot start to run
  windedT: 3,                                   // seconds winded after running it out
  fov: 5,                                       // degrees the view widens while he runs
  tall: { h: 6, eye: 5.2 }, low: { h: 4.2, eye: 3.6 }, duck: 12,      // his height and his eyes standing and crouched; cm/s his eyes go down and up
  noise: { still: 0, creep: 0.04, walk: 0.2, run: 0.5, winded: 0.3, land: 0.3, jet: 0.4, climb: 0.1 },      // (jet and climb: not in the plan, added so neither is silent)
  landV: 70, landT: 0.3,                        // a landing faster than this (cm/s) is heard, for this long
  stride: { creep: 12, walk: 18, run: 21 },     // cm between his footfalls
  stepVol: { creep: 0.1, walk: 0.28, run: 0.75 },
  pant: 0.5                                     // seconds between pants while winded
};
// up from a crouch, where there is headroom: true if he stands now
function stand() {
  if (!p.creep) return true;
  p.h = MOVE.tall.h;
  const q = touching(p);
  for (let i = 0; i < q.length; i++) if (overlap(p, q[i])) { p.h = MOVE.low.h; return false; }
  p.creep = false;
  return true;
}

// ================= falls =================
// A long drop hurts (Greg 12-17: "It would probably be cool if we took fall damage. Maybe except on easy mode"; "long fall should
// kill you on hard mode"). The drop is the height he has fallen since he last went up, or was slowed by the hook, the jetpack or a
// grip on a wall (so braking saves him), counted as he falls: not by how fast he lands, which tops out at 230 cm/s after 165 cm.
// Easy: never. Normal: a fall never takes his last heart. Hard: it can, and a drop of `kill` or more kills him outright.
// A mode may fix the rule whatever the difficulty (GAME.falls: the Deathmatch's 'normal', with its own short safe time after).
const FALL = {
  safe: 80,                                   // cm: a drop under this costs nothing (off a chair, a bed, a table)
  hearts: [[220, 3], [150, 2], [80, 1]],      // a drop of at least this many cm costs this many hearts: a counter or shelf 1, the
                                              // fridge or the conduit in the hall wall 2, a stairwell or the attic floor 3
  kill: 220,                                  // on Hard, a drop of this many cm or more kills him
  shake: 0.3
};
// he has landed from a drop of d cm
function fall(d) {
  const diff = GAME.falls || S.diff;      // (a mode's own rule whatever the difficulty: the Deathmatch's falls are Normal's)
  if (diff === 'easy' || state !== 'play' || params.has('god')) return;
  const h = FALL.hearts.find(a => d >= a[0]), n = h ? h[1] : 0;
  if (!n) return;
  const hard = diff === 'hard';
  const was = p.hp; p.hp = hard ? (d >= FALL.kill ? 0 : p.hp - n) : Math.max(Math.min(1, p.hp), p.hp - n);      // (min: under a heart, the Deathmatch's parts of one, a fall gives none back)
  p.inv = Math.max(p.inv, GAME.falls && GAME.inv != null ? GAME.inv : D.inv); shake = FALL.shake; if (p.hp < was) flashHit(was - p.hp, null);          // (the HUD's red flash, as for a bite: from no side)
  sfx(140, 0.25, 'sawtooth', 0.07, -90);
  if (Pad.rumble) Pad.rumble(1, 0.7, 260);
  fire('fall', d, n);
  if (p.hp <= 0) die();
}

// ================= player =================
function gripTouch(c) { for (const b of nearQ(p.x - p.r - 1, p.y, p.z - p.r - 1, p.x + p.r + 1, p.y + p.h, p.z + p.r + 1)) if (b.mat === 'W' && overlap(p, b, -c.nx * 0.8, -c.nz * 0.8)) return true; return false; }
// the wood the gloves can grab, facing (fx, fz): the side he faces most (and at least roughly, within about 65 degrees), then the
// other if he faces across a corner. Its wall as a cling ({ nx, nz }, the way out of it), or null.
function grabWall(fx, fz) {
  const sides = [{ nx: fx > 0 ? -1 : 1, nz: 0, k: Math.abs(fx) }, { nx: 0, nz: fz > 0 ? -1 : 1, k: Math.abs(fz) }];
  if (sides[1].k > sides[0].k) sides.reverse();
  for (const c of sides) if (c.k > 0.4 && gripTouch(c)) return { nx: c.nx, nz: c.nz };
  return null;
}
// It also moves an exterminator's body in the Deathmatch (js/bots.js puts the body in p, its keys in K and J, its eyes' height in EYE,
// and sets p.bot): then it only moves. No sounds in his ears (its steps and landings are heard where it is), no stomping, no fall
// damage, nothing hot, no weapons, no pickups, no hint, no death beat; a fall out of the world sets p.fell.
function updPlayer(dt) {
  const me = !p.bot;
  if (me && window.Death && Death.on) { p.noise = 0; Death.step(dt); return; }      // (the death beat: js/death.js; he is locked)
  const zk = 1 / (p.zoom || 1);           // through a scope the keys (and a controller's stick) turn the view slower too
  // a controller (js/pad.js) gives its right stick as K.turnX, K.turnY (radians a second) and its left stick as K.moveF, K.moveR
  // (-1..1, forward and right), used when no key moves: pushed half way, half speed (go)
  p.yaw += (((K.lookR ? 1 : 0) - (K.lookL ? 1 : 0)) * 2.4 + (K.turnX || 0)) * zk * dt;
  p.pitch = clamp(p.pitch + (((K.lookU ? 1 : 0) - (K.lookD ? 1 : 0)) * 1.8 + (K.turnY || 0)) * zk * dt, -1.5, 1.5);
  let fw = (K.w ? 1 : 0) - (K.s ? 1 : 0), st = (K.d ? 1 : 0) - (K.a ? 1 : 0), go = 1;
  if (!fw && !st && (K.moveF || K.moveR)) { fw = K.moveF || 0; st = K.moveR || 0; go = Math.min(1, Math.hypot(fw, st)); }
  const Fx = Math.sin(p.yaw), Fz = -Math.cos(p.yaw), Rx = -Fz, Rz = Fx;
  let wx = Fx * fw + Rx * st, wz = Fz * fw + Rz * st; const wl = Math.hypot(wx, wz); if (wl > 0) { wx /= wl; wz /= wl; }
  p.clingCd -= dt; p.inv -= dt; p.fireCd -= dt; p.launchT -= dt; p.jetting = false;
  // crouching, running, getting winded, the flashlight (MOVE, above)
  const MV = MOVE;
  if (J.torch) { p.torch = !p.torch; Snd.ui('click', 0.5, p.torch ? 1.7 : 1.3); }
  if (J.creep && !p.cling) { if (p.creep) stand(); else if (p.onGround) { p.creep = true; p.h = MV.low.h; } }
  p.run = !!K.run && p.onGround && !p.cling && wl > 0 && !p.hook && !(p.mantle > 0) && !(p.winded > 0) && (p.run || p.stam >= MV.least) && stand();
  if (p.run && !GAME.freeRun) {      // (freeRun: running costs nothing in this mode, the Deathmatch; him and the exterminators)
    p.stam -= dt / MV.stamina; p.stamT = MV.pause;
    if (p.stam <= 0) { p.stam = 0; p.run = false; p.winded = MV.windedT; p.pantT = 0; }
  } else if ((p.stamT -= dt) <= 0) p.stam = Math.min(1, p.stam + dt * MV.regain / MV.stamina);
  if (p.winded > 0) {
    p.winded -= dt;
    if ((p.pantT -= dt) <= 0 && me) { p.pantT = MV.pant; Snd.ui('pant', clamp(p.winded / MV.windedT + 0.3, 0.3, 1), 0.95 + p.winded * 7 % 0.1); if (Pad.rumble) Pad.rumble(0, 0.2, 90); }
  }
  EYE = approach(EYE, p.creep ? MV.low.eye : MV.tall.eye, MV.duck * dt);
  p.fovK = approach(p.fovK, p.run ? MV.fov : 0, 30 * dt);
  const top = SPEED * (p.run ? MV.run : p.creep ? MV.creep : p.winded > 0 ? MV.winded : 1) * (p.pinT > time ? p.pinK : 1);      // (pinned by a brad, js/nailer.js: slower for a moment)      // how fast he goes on the ground now
  const look = lookDir(), ex = p.x, ey = p.y + EYE, ez = p.z;
  if (me) aimHit = raycast(ex, ey, ez, look[0], look[1], look[2], RANGE);

  // a weapon with a scope (WEAPONS[key].scope) takes the hook's button for it while it is in hand
  if (J.hook && p.grapple && !WEAPONS[p.weapons[p.wi]].scope) {
    if (S.hookToggle && p.hook) p.hook = null;
    else if (aimHit && aimHit.b.mat === 'W') { p.hook = { x: ex + look[0] * aimHit.t, y: ey + look[1] * aimHit.t, z: ez + look[2] * aimHit.t }; p.cling = null; sfx(700, 0.07, 'square', 0.04, 300); }
    else sfx(1400, 0.05, 'triangle', 0.03);
  }
  if (!S.hookToggle && !K.hook) p.hook = null;

  if (p.cling) {
    const c = p.cling; p.vx = p.vz = p.vy = 0; p.onGround = false; p.fallD = 0;      // (a grip ends a fall: FALL)
    if (J.jump) { p.cling = null; p.vx = c.nx * 45; p.vz = c.nz * 45; p.vy = 58; p.clingCd = 0.35; p.jetArmed = false; if (me) sfx(420, 0.06); }
    else if (!K.grab) { p.cling = null; p.clingCd = 0.1; }     // the grab button let go: he drops
    else {
      let tx = -c.nz, tz = c.nx; if (tx * Rx + tz * Rz < 0) { tx = -tx; tz = -tz; }
      const f = moveEnt(p, (tx * st * 22 - c.nx * 6) * dt, fw * 30 * dt, (tz * st * 22 - c.nz * 6) * dt);
      if (f.by && f.sy < 0 && fw < 0) { p.cling = null; p.onGround = true; }
      else if (!gripTouch(c)) { p.cling = null; if (fw > 0) { p.mvx = -c.nx * 32; p.mvz = -c.nz * 32; p.vy = 34; p.mantle = 0.22; } }
      if (fw || st) p.bob += dt * 8;
    }
    p.fuel = Math.min(p.maxFuel, p.fuel + dt * 0.6);
  } else {
    if (p.onGround) { p.vx = approach(p.vx, wx * top * go, 700 * dt); p.vz = approach(p.vz, wz * top * go, 700 * dt); p.runAir = p.run; }
    else {
      // (in the air he steers as at a walk, and keeps the speed he left the ground with: a running jump, no faster than a run)
      const cur = p.vx * wx + p.vz * wz, cap = p.runAir ? SPEED * MV.run : SPEED;
      if (wl > 0 && cur < SPEED * go) { const add = Math.min(SPEED * go - cur, 260 * dt); p.vx += wx * add; p.vz += wz * add; }
      const sp = Math.hypot(p.vx, p.vz); if (sp > cap && p.launchT <= 0) { const k = 1 - 0.7 * dt; p.vx *= k; p.vz *= k; }
    }
    if (p.mantle > 0) { p.mantle -= dt; p.vx = p.mvx; p.vz = p.mvz; }
    p.vy = Math.max(p.vy - GRAV * dt * (p.hook ? 0.35 : 1), -230);
    if (p.onGround) p.coyote = 0.1; else p.coyote -= dt;
    // jump pressed a moment before landing still jumps when the feet touch (the buffer), and a moment after leaving an edge (coyote)
    if (J.jump) p.jbuf = 0.15; else p.jbuf = (p.jbuf || 0) - dt;
    if (p.jbuf > 0 && p.coyote > 0) { p.vy = JUMP; p.coyote = 0; p.jbuf = 0; p.leap = true; p.jetArmed = false; if (me) sfx(380, 0.07, 'square', 0.03, 200); }
    if (!p.onGround) {
      if (!K.jump) p.jetArmed = true;
      else if (p.jetArmed && p.jet && p.fuel > 0) {
        p.vy = Math.min(p.vy + 460 * dt, 65); p.fuel -= dt; p.jetting = true; p.jbuf = 0;      // (a press that fires the jetpack is not a jump waiting to land)
        if (Math.random() < 0.5) parts.push({ x: p.x - Fx * 1.5, y: p.y + 1, z: p.z - Fz * 1.5, vx: (Math.random() - 0.5) * 8, vy: -30, vz: (Math.random() - 0.5) * 8, life: 0.3, color: [1, 0.7, 0.2], size: 0.5, g: 0 });
        if (Math.random() < 0.3) { if (me) sfx(90 + Math.random() * 30, 0.05, 'sawtooth', 0.015); else Snd.at('hiss', p.x, p.y, p.z, 0.35, 0.5); }      // (an exterminator's: where it is)
      }
    }
    if (p.hook) {
      const dx = p.hook.x - p.x, dy = p.hook.y - (p.y + 3), dz = p.hook.z - p.z, d = Math.hypot(dx, dy, dz);
      if (d > 3) { const a = 340 * dt / d; p.vx += dx * a; p.vy += dy * a; p.vz += dz * a; }
      else { p.vx *= 0.8; p.vy *= 0.8; p.vz *= 0.8; }
      const sp = Math.hypot(p.vx, p.vy, p.vz); if (sp > 150) { const k = 150 / sp; p.vx *= k; p.vy *= k; p.vz *= k; }
    }
    // sideways, with a small step-up for thin ledges
    const ox = p.x, oy = p.y, oz = p.z, dx = p.vx * dt, dz = p.vz * dt;
    let f = moveEnt(p, dx, 0, dz);
    // after a jump, a ledge met in the air just under the top (the feet no more than LEDGE below it, and not going up fast) is got
    // onto: a jump that all but made it, makes it. (Not after walking off an edge: a hole walked into is fallen into.)
    const up = p.onGround ? 2.2 : p.leap && !p.hook && p.vy < 25 && p.launchT <= 0 ? LEDGE : 0;
    if ((f.bx || f.bz) && up) {
      const bx = p.x, bz = p.z; p.x = ox; p.z = oz;
      const fu = moveEnt(p, 0, up, 0), f2 = fu.by ? null : moveEnt(p, dx, 0, dz);
      if (f2 && !f2.bx && !f2.bz) { moveEnt(p, 0, -up - 0.1, 0); f = f2; if (!p.onGround && p.vy < 0) p.vy = 0; } else { p.x = bx; p.y = oy; p.z = bz; }
    }
    if (f.bx || f.bz) { p.bumpB = f.bx || f.bz; p.bumpV = f.bx ? Math.abs(p.vx) : Math.abs(p.vz); }      // what he walked into, and how fast (js/clutter-noise.js)
    if (f.bx) p.vx = 0; if (f.bz) p.vz = 0;
    const wasGround = p.onGround;
    if (me && p.vy < -STOMP.min) stomp(p.vy * dt);         // dropping onto a bug crushes it, and he bounces off (STOMP, above)
    const vy0 = p.vy;
    let fy = moveEnt(p, 0, p.vy * dt, 0);
    p.onGround = !!(fy.by && fy.sy < 0);
    if (p.onGround && !wasGround) { p.landB = fy.by; p.landV = -vy0; }      // what he landed on (js/clutter-noise.js)
    if (p.onGround && !wasGround && vy0 < -MV.landV) { p.landT = MV.landT; if (me) Snd.ui('step', clamp(-vy0 / 160, 0.4, 1), 0.7); else Snd.at('step', p.x, p.y, p.z, clamp(-vy0 / 160, 0.4, 1), 0.7); }      // a landing is heard
    // walking down a slope: keep the feet on it (or every step down it would be a little fall). Only from a slope, or onto one that
    // starts right at the edge walked off (the top of the plank at the bench's edge)
    if (!p.onGround && wasGround && p.vy <= 0 && !p.hook && !(p.launchT > 0)) {
      const y0 = p.y, was = p.ground, g = moveEnt(p, 0, -2.5, 0);
      if (g.by && g.sy < 0 && g.by.planes && (was && was.planes || y0 - p.y < 0.6)) { fy = g; p.onGround = true; } else p.y = y0;
    }
    // a fall (FALL): the height dropped since he last went up, or was slowed by the hook or the jetpack. After the slope's foothold
    // above, so walking down a slope is no fall. Put somewhere else since the last step (a respawn, ?at) is not one either.
    if (vy0 >= 0 || p.hook || p.jetting || !(Math.abs(p.fallAt - oy) < 20)) p.fallD = 0; else p.fallD = (p.fallD || 0) + Math.max(0, oy - p.y);
    p.fallAt = p.y;
    if (me && p.onGround && !wasGround && p.fallD >= FALL.safe) fall(p.fallD);
    if (p.onGround) p.fallD = 0;
    p.ground = p.onGround ? fy.by : null;
    if (p.onGround || p.cling) p.leap = false;
    if (fy.by) p.vy = 0;
    if (p.onGround) {
      p.fuel = Math.min(p.maxFuel, p.fuel + dt * 1.5);
      const sp = Math.hypot(p.vx, p.vz), gait = p.run ? 'run' : p.creep ? 'creep' : 'walk';
      if (sp > 5) {
        p.bob += dt * 11 * (p.run ? 1.45 : p.creep ? 0.6 : 1);
        if ((p.stepD += sp * dt) >= MV.stride[gait]) { p.stepD = 0; const v = MV.stepVol[gait] * Math.min(1, sp / SPEED + 0.3), r = 0.9 + (p.stepN = (p.stepN || 0) + 1) * 0.37 % 0.25; if (me) Snd.ui('step', v, r); else Snd.at('step', p.x, p.y, p.z, v, r); }      // footfalls: his own, or a bot's where it is
      }
      if (fy.by.mat === 'H') { if (me) hurt(1, p.x - Fx, p.z - Fz, false); puff(p.x, p.y, p.z, 10, [1, 0.6, 0.1], 20); }
      else if (fy.by.launch) {
        const v = fy.by.launch; p.vx = v[0]; p.vy = v[1]; p.vz = v[2]; p.onGround = false; p.launchT = 1.6; p.jetArmed = false; p.coyote = 0;
        puff(p.x, p.y, p.z, 14, [1, 0.8, 0.3], 25); if (me) sfx(300, 0.25, 'square', 0.06, 900);
      }
    }
    // the suction gloves grab only while the grab button is held (Shift, the pad's L1): the wood he faces, within reach, standing or
    // in the air. (Not on the ground while backing away: climbing down onto the floor with S lets go, and he stays down. Not while
    // pulling himself over a top. On the hook, only a fresh press: grab held does not undo a hook just fired.)
    if (p.gloves && p.clingCd <= 0 && K.grab && !(p.onGround && fw < 0) && !(p.mantle > 0) && (!p.hook || J.grab)) {
      const c = grabWall(Fx, Fz);
      if (c && stand()) { p.cling = c; p.hook = null; if (me && !WEAPONS[p.weapons[p.wi]].scope) K.hook = false; if (me) sfx(500, 0.03, 'triangle'); }      // (the rifle's scope stays up)
    }
  }
  if (p.y < KILLY) { if (me) die(); else { p.fell = true; return; } }
  // how loud he is now, 0..1 (MOVE.noise): what the stalker hears (js/stealth.js)
  {
    const N = MV.noise, sp = Math.hypot(p.vx, p.vz);
    let nz = p.cling ? (fw || st ? N.climb : 0) : !p.onGround || sp < 5 ? N.still : p.run ? N.run : p.creep ? N.creep : N.walk * Math.min(1, sp / SPEED);
    if (p.jetting) nz = Math.max(nz, N.jet);
    if (p.landT > 0) { p.landT -= dt; nz = Math.max(nz, N.land); }
    if (p.winded > 0) nz = Math.max(nz, N.winded * Math.min(1, p.winded / (MV.windedT * 0.5)));
    p.noise = nz;
  }
  if (!me) return;
  const cd0 = p.fireCd;

  // weapons
  if (J.next) p.wi = (p.wi + 1) % p.weapons.length;
  if (J.prev) p.wi = (p.wi + p.weapons.length - 1) % p.weapons.length;      // (the controller's d-pad left: no key has it)
  for (let i = 1; i <= 9; i++) if (J['w' + i]) { const w = slotPick(i); if (w >= 0) p.wi = w; }      // (js/core.js: in the sandbox a key holds a group)
  const wk = p.weapons[p.wi];
  // a weapon with its own custom(dt, ctx) runs that every frame it is in hand (ctx: eye position, look direction, right vector, what is aimed at)
  if (WEAPONS[wk].custom) { try { WEAPONS[wk].custom(dt, { ex, ey, ez, look, Rx, Rz, aimHit }); } catch (err) { oops('weapon ' + wk, err); } }
  else if (K.fire && p.fireCd <= 0 && spend(wk)) {
    p.fireCd = WEAPONS[wk].cd;
    const mx = ex + look[0] * 2 + Rx * 0.8, my = ey + look[1] * 2 - 0.6, mz = ez + look[2] * 2 + Rz * 0.8;
    // aim the shot at what the crosshair is on
    const far = raycast(ex, ey, ez, look[0], look[1], look[2], 600), ft = far ? Math.max(far.t, 12) : 600;
    let ax = ex + look[0] * ft - mx, ay = ey + look[1] * ft - my, az = ez + look[2] * ft - mz; const al = Math.hypot(ax, ay, az); ax /= al; ay /= al; az /= al;
    const j = s => (Math.random() - 0.5) * s;
    if (wk === 'blaster') { const v = tuned(wk, 'speed', 320); shots.push({ x: mx, y: my, z: mz, vx: ax * v, vy: ay * v, vz: az * v, life: 384 / v, dmg: 1, kind: wk, g: 0 });      // (384 cm: its reach, whatever its speed)
      sfx(900, 0.06, 'square', 0.025, -500); }
    else if (wk === 'scatter') {
      for (let i = 0; i < 8; i++) { const s = 240 + Math.random() * 60; shots.push({ x: mx, y: my, z: mz, vx: (ax + j(0.26)) * s, vy: (ay + j(0.26)) * s, vz: (az + j(0.26)) * s, life: 0.3, dmg: 1, kind: wk, g: 0 }); }
      sfx(200, 0.12, 'sawtooth', 0.05, -120);
    } else if (wk === 'spray') {
      shots.push({ x: mx, y: my, z: mz, vx: (ax + j(0.3)) * 120, vy: (ay + j(0.3)) * 120, vz: (az + j(0.3)) * 120, life: 0.38, dmg: 0.5, kind: wk, g: 0 });
      if (Math.random() < 0.35) sfx(2500 + Math.random() * 1500, 0.05, 'sawtooth', 0.008);
    } else { shots.push({ x: mx, y: my, z: mz, vx: ax * 150, vy: ay * 150 + 12, vz: az * 150, life: 3, dmg: 0, kind: wk, g: 60 }); sfx(260, 0.15, 'triangle', 0.05, -150); }
    fire('noise', ex, ey, ez, wk === 'spray' ? 0.25 : 0.6);
  }
  if (p.fireCd > cd0 + 0.02 && p.dryT !== time && Pad.rumble) Pad.rumble(0.2, 0.35, 70);      // a shot or a punch: a short buzz (not a dry click)

  // pickups: within PICK.r cm of him across, from PICK.below cm under his feet to PICK.above over his head, with nothing solid
  // between his chest and it (12-16, Greg: "really hard to collect"; it was 4.5 cm across, his chest height give or take 6)
  for (const k of pickups) {
    if (k.taken) continue;
    const dx = k.x - p.x, dz = k.z - p.z, dh = Math.hypot(dx, dz);
    if (dh > PICK.r || k.y < p.y - PICK.below || k.y > p.y + p.h + PICK.above) { k.no = 0; continue; }
    if (k.no && time - k.no < 3) continue;      // (it said no, "FULL": not asked again while he stays by it, for 3 s)
    if (!pickReach(dx, k.y, dz, dh, p.y + 3) && !pickReach(dx, k.y, dz, dh, p.y + EYE)) continue;      // (not through a wall or a shelf: from his chest or his eyes)
    if (k.take) { let r; try { r = k.take(k); } catch (err) { oops('pickup ' + k.kind, err); } if (r !== false) k.taken = true; else k.no = time; continue; }      // a pickup with its own take(k): return false to leave it lying
    if (k.kind === 'health') { if (p.hp >= p.maxhp) continue; const had = p.hp; p.hp = Math.min(p.maxhp, p.hp + 3); k.taken = true; sfx(660, 0.1, 'triangle', 0.05, 400);
      if (window.Toast) Toast.add({ key: 'health', title: 'HEARTS', color: PICK_COLOR.health, n: Math.round((p.hp - had) * 10) / 10, bar: [had / p.maxhp, p.hp / p.maxhp], sub: c => '+' + Math.round(c.n * 10) / 10 + (c.n === 1 ? ' heart' : ' hearts') + '  (' + Math.round(p.hp * 10) / 10 + ' of ' + p.maxhp + ')' });      // (to a tenth: the Deathmatch's hearts come in parts)
      continue; }
    k.taken = true;
    if (k.kind === 'crumb') { p.crumbs++; puff(k.x, k.y, k.z, 10, PICK_COLOR.crumb, 18, 0.5); sfx(1000, 0.08, 'triangle', 0.05, 600);
      if (window.Toast) Toast.add({ key: 'crumb', title: 'CRUMB', color: PICK_COLOR.crumb, n: 1, sub: c => '+' + c.n + '  (' + p.crumbs + ' of ' + crumbTotal + ')' });
      continue; }
    if (k.kind === 'gloves') p.gloves = true; else if (k.kind === 'grapple') p.grapple = true; else if (k.kind === 'jet') p.jet = true;
    else if (!p.weapons.includes(k.kind)) { p.weapons.push(k.kind); p.wi = p.weapons.length - 1; }
    p.hp = p.maxhp; p.cp = p.onGround ? { x: p.x, y: p.y, z: p.z } : { x: k.x, y: k.y - 2, z: k.z };      // (taken in the air: where it lay)
    if (PICKUP_TEXT[k.kind] && (!window.Toast || Toast.first(k.kind))) say(...PICKUP_TEXT[k.kind]);      // the how-to, the first time; the card (js/toast.js) every time
    if (window.Toast) Toast.add({ key: k.kind, title: (PICKUP_TEXT[k.kind] || [WEAPONS[k.kind] ? WEAPONS[k.kind].name : k.kind])[0].toUpperCase(), color: PICK_COLOR[k.kind], sub: WEAPONS[k.kind] ? 'Key ' + keyOf(k.kind) + '   hearts full' : 'hearts full' });
    puff(k.x, k.y, k.z, 24, [1, 1, 0.4], 25, 0.7);
    sfx(520, 0.12, 'square', 0.05); setTimeout(() => sfx(780, 0.2, 'square', 0.05), 110);
  }
  hint = null;
  for (const h of MODE === 'deathmatch' ? [] : L.hints || []) if (!(h.need && p[h.need]) && p.x >= h.x0 && p.x < h.x1 && p.y >= h.y0 && p.y < h.y1 && p.z >= h.z0 && p.z < h.z1) hint = h.text;      // (the level's how-to lines: the Campaign's and the Hunt's, not Deathmatch's; Greg 12-20)
}
