// Buck Fuggs — the Tape Measure (12-17): a chunky yellow tape measure (its model: js/models-kit-a.js). It never runs out.
//   WEAPONS.tape   fire: the steel blade shoots out straight from the case (P.out cm a second, P.reach cm at most), aimed at the
//                  crosshair. Then, by what its hook meets first:
//     * a bug: hooked. A small one is reeled in (P.reel) to just in front of his feet, dragged off a ceiling or a wall and out of a
//       hole on the way; at the end the blade snaps it home (P.snap damage), it drops to the floor and lies dazed for P.daze seconds,
//       time for a punch or a swat; then it is itself again.
//     * a big one (a kind with P.heavy life or more: a stag beetle and up), an egg sac, or a bug a glue board holds: it holds fast.
//       The hook bonks it (P.snap) and tugs him toward it a little (P.tug), and the blade snaps back.
//     * a wall, a floor or a piece of furniture: the blade bends there and snaps back. Out to its full length: it snaps back too.
//                  The next shot only once it is home again (and P.cd after).
//   A bug on the blade, and while it drops and lies dazed, has its brain swapped for 'reeled' (as js/traps.js swaps a glued bug's):
//   its own is kept in bug.brain0 and put back when it comes to (or at once if it dies, or the game starts over). The blade lets go
//   of it (it drops where it is, and comes to as it lands) if something solid comes between him and it, if he puts the tape away,
//   or after P.most seconds.
//   Tape.st     'home' | 'out' | 'reel' | 'back'   Tape.tip: [x, y, z] the hook's end   Tape.bug: the bug on the blade (or null)
//   Tape.tune   the numbers below.   Tape.shoot(ctx) sends the blade out (ctx as a weapon's custom gets it).
// Sounds (their def lines are in js/audio.js): 'zip' (the blade running out; lower, reeled in). Also 'tick' (home, a bonk),
// 'thump' (a tug).
(function () {
  'use strict';
  const P = {
    reach: 150,                                   // cm the blade goes out at most
    out: 650, reel: 240, back: 500,               // cm a second: shooting out; reeling a bug in; snapping back empty
    cd: 0.25,                                     // seconds after it is home before it goes out again
    pad: 0.8,                                     // cm more than a bug's body that the hook still catches
    heavy: 16,                                    // a kind with this much life or more holds fast (a stag beetle has 16, a black widow 12: reeled)
    snap: 1,                                      // damage when it snaps home with a bug on it, and when the hook bonks a big one
    daze: 1.2,                                    // seconds a reeled bug lies dazed in front of him
    gap: 2.5,                                     // cm between his body and the reeled bug's, where it is set down
    tug: [70, 22],                                // cm a second he is pulled toward a big one: across, and up (on the ground)
    most: 3,                                      // seconds a bug may be on the blade before it lets go
    noise: 0.2,                                   // how loud it is to the bugs
    blade: [0.24, 0.025]                          // the blade as drawn: half its width, half its thickness (cm)
  };
  const YEL = [1, 0.8, 0.12], STAR = [1, 0.95, 0.5];
  const TP = { st: 'home', tip: [0, 0, 0], bug: null, tune: P, shoot };
  window.Tape = TP;
  let dir = [0, 0, -1], len = 0, heldT = 0;
  const held = [];                                // the bugs with their brains swapped now: on the blade, dropping, dazed

  WEAPONS.tape = { name: 'Tape Measure', cd: P.cd, color: [1, 0.8, 0.15],
    custom(dt, c) { if (K.fire && p.fireCd <= 0 && TP.st === 'home') shoot(c); } };
  PICK_COLOR.tape = [1, 0.82, 0.2];
  PICKUP_TEXT.tape = ['TAPE MEASURE', 'Shoot the blade out: it catches a bug and drags it to you, off a ceiling or out of a hole.'];

  const heavy = e => e.type === 'nest' || ((DEFS[e.type] || {}).hp || 0) >= P.heavy || !!e.segs || !!e.glued || e.emerging > 0 || e.brain === 'reeled' || !!e.ice || !!e.vac;      // (frozen: the bonk shatters it, js/canair.js; in the Hand Vac's pull: js/vacuum.js)
  // where the blade comes out of the case: low and to the right of his eye, as the guns' shots do
  const M0 = [0, 0, 0];
  function mouth() {
    const cp = Math.cos(p.pitch), sy = Math.sin(p.yaw), cy = Math.cos(p.yaw);      // (his look and his right, as lookDir() gives them)
    M0[0] = p.x + sy * cp * 2 + cy * 0.8; M0[1] = p.y + EYE + Math.sin(p.pitch) * 2 - 0.6; M0[2] = p.z - cy * cp * 2 + sy * 0.8;
    return M0;
  }

  function shoot(c) {
    const l = c.look, m = mouth();
    // aimed at what the crosshair is on
    const far = raycast(c.ex, c.ey, c.ez, l[0], l[1], l[2], P.reach + 20), ft = far ? Math.max(far.t, 12) : P.reach;
    let dx = c.ex + l[0] * ft - m[0], dy = c.ey + l[1] * ft - m[1], dz = c.ez + l[2] * ft - m[2]; const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    dir = [dx, dy, dz]; len = 0; TP.tip[0] = m[0]; TP.tip[1] = m[1]; TP.tip[2] = m[2];
    TP.st = 'out'; p.fireCd = P.cd;
    Snd.ui('zip', 0.8, 1.1);
    fire('noise', c.ex, c.ey, c.ez, P.noise);
  }
  function snapBack() { TP.st = 'back'; TP.bug = null; Snd.ui('zip', 0.5, 0.8); }

  // ---- a bug on the blade: its brain swapped ----
  // A trap's own hold on a bug is undone first (a bug walking to a glue board, or flying to the zapper); a glued one holds fast.
  function hook(e) {
    if (e.brain === 'baited') { e.brain = e.brain0; e.brain0 = null; e.bait = null; }
    else if (e.brain === 'lured') { e.brain = e.brain0; e.brain0 = null; e.lure = null; e.lureCd = time + 10; }
    e.reel = { st: 'held', t: 0, from: e.brain, nt: e.noTouch };
    e.brain0 = e.brain; e.brain = 'reeled'; e.noTouch = true;
    const m = mid(e); TP.tip[0] = m[0]; TP.tip[1] = m[1]; TP.tip[2] = m[2];      // (its middle where it was: off a wall or a ceiling it hangs upright from there)
    e.nv = null; e.thread = undefined; e.leap = 0; e.vx = e.vy = e.vz = 0;
    if (e.ai) { e.up = [0, 1, 0]; e.fwd = [0, 0, -1]; } else { e.up = undefined; e.fwd = undefined; }
    place(e);
    TP.bug = e; TP.st = 'reel'; heldT = 0;
    if (!held.includes(e)) held.push(e);
    Snd.at('tick', TP.tip[0], TP.tip[1], TP.tip[2], 0.7, 1.3);
    Snd.ui('zip', 0.7, 0.75);
  }
  // the bug's middle on the hook, upright, facing him
  function place(e) {
    const t = TP.tip;
    e.x = t[0]; e.y = t[1] - e.h / 2; e.z = t[2];
    const dx = p.x - e.x, dz = p.z - e.z;
    if (dx * dx + dz * dz > 0.01) { e.yaw = Math.atan2(dx, -dz); if (e.fwd) { e.fwd[0] = Math.sin(e.yaw); e.fwd[1] = 0; e.fwd[2] = -Math.cos(e.yaw); } }
  }
  // its own brain back, where it is now (an AI bug finds its footing on the map again: js/ai.js)
  function giveBack(e) {
    const r = e.reel;
    if (!r) return;
    e.brain = e.brain0; e.brain0 = null; e.reel = null;
    e.noTouch = r.from === 'huddle' && e.brain !== 'huddle' ? false : r.nt;      // (its huddle woke while it was away: js/huddles.js gave it its kind's brain)
    e.nv = null; e.vx = e.vy = e.vz = 0;
    const a = e.ai;
    if (a) { a.air = a.off = false; a.lg = 0; a.st = 0; a.stuck = 0; a.lx = e.x; a.ly = e.y; a.lz = e.z; }
    if (TP.bug === e) TP.bug = null;
  }
  // Another part took the bug over meanwhile, its brain swapped again the same way (a glue board it was dropped on, the zapper
  // drawing a dazed fly: js/traps.js): what that part keeps to put back is made its own brain and its own bite, not 'reeled'.
  function yielded(e) {
    const r = e.reel;
    if (e.brain0 === 'reeled') e.brain0 = r.from;
    if (e.noTouch0 !== undefined) e.noTouch0 = r.nt;
    e.reel = null;
    if (TP.bug === e) TP.bug = null;
  }
  // the blade lets go: it drops from where it is and comes to as it lands
  function letGo() {
    const e = TP.bug;
    if (e && e.reel) { e.reel.st = 'drop'; e.reel.dazed = false; }
    snapBack();
  }
  BRAINS.reeled = (e, dt) => {
    const r = e.reel;
    if (!r) { e.brain = e.brain0 || null; return; }
    e.noTouch = true; r.t += dt;
    if (r.st === 'held') {
      e.moving = true;                                         // its legs going
      if (TP.bug !== e) { r.st = 'drop'; r.dazed = false; }
      return;
    }
    if (r.st === 'drop') {                                     // falling to whatever is under it
      e.moving = true;
      e.vy = Math.max(e.vy - GRAV * dt, -230);
      const fall = -e.vy * dt, f = raycast(e.x, e.y + 0.5, e.z, 0, -1, 0, fall + 0.5);
      if (f) { e.y = e.y + 0.5 - f.t; e.vy = 0; if (r.dazed) { r.st = 'daze'; r.t = 0; } else giveBack(e); }
      else e.y -= fall;
      if (e.y < KILLY) { giveBack(e); e.dead = true; }
      return;
    }
    // dazed: still, rocking a little, stars over it now and then
    e.moving = false;
    e.yaw += Math.sin(r.t * 9) * 1.5 * dt;
    if ((r.t * 6 | 0) !== ((r.t - dt) * 6 | 0)) puff(e.x, e.y + e.h + 0.8, e.z, 1, STAR, 6, 0.35, -4, 0.3);
    if (r.t >= P.daze) giveBack(e);
  };

  // ---- the blade ----
  on('update', dt => {
    for (let i = held.length - 1; i >= 0; i--) {
      const e = held[i];
      if (e.dead || !e.reel) { held.splice(i, 1); continue; }
      if (e.brain !== 'reeled') { yielded(e); held.splice(i, 1); }
    }
    if (state !== 'play' || TP.st === 'home') return;
    if (p.weapons[p.wi] !== 'tape') { if (TP.bug) letGo(); TP.st = 'home'; return; }      // put away: it is wound in at once
    const t = TP.tip, m = mouth();
    if (TP.st === 'out') {
      const s = Math.min(P.out * dt, P.reach - len), wall = raycast(t[0], t[1], t[2], dir[0], dir[1], dir[2], s), hit = rayBug(t[0], t[1], t[2], dir, wall ? wall.t : s, P.pad);
      if (hit) {
        const e = hit.e, x = t[0] + dir[0] * hit.t, y = t[1] + dir[1] * hit.t, z = t[2] + dir[2] * hit.t;
        t[0] = x; t[1] = y; t[2] = z;
        if (!heavy(e)) { hook(e); return; }
        // holds fast: a bonk, and a tug toward it
        e.struck = [x, y, z, time]; dmgEnemy(e, P.snap);
        Snd.at('tick', x, y, z, 0.9, 0.8); puff(x, y, z, 5, [0.8, 0.8, 0.75], 15, 0.3, 40, 0.3); fire('noise', x, y, z, P.noise);
        if (!p.cling) {
          const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz) || 1;
          p.vx += dx / l * P.tug[0]; p.vz += dz / l * P.tug[0];
          if (p.onGround) { p.vy = Math.max(p.vy, P.tug[1]); p.onGround = false; }
          p.launchT = Math.max(p.launchT || 0, 0.3);
          Snd.ui('thump', 0.4, 1.4);
        }
        snapBack(); return;
      }
      if (wall) {                                              // it bends against what it met, and snaps back
        t[0] += dir[0] * wall.t; t[1] += dir[1] * wall.t; t[2] += dir[2] * wall.t;
        Snd.at('tick', t[0], t[1], t[2], 0.5, 1.7); puff(t[0], t[1], t[2], 3, [0.7, 0.66, 0.6], 10, 0.25, 40, 0.25);
        snapBack(); return;
      }
      t[0] += dir[0] * s; t[1] += dir[1] * s; t[2] += dir[2] * s; len += s;
      if (len >= P.reach - 0.01) snapBack();
      return;
    }
    if (TP.st === 'reel') {
      const e = TP.bug;
      if (!e || e.dead || !e.reel || e.reel.st !== 'held' || !enemies.includes(e)) { snapBack(); return; }
      heldT += dt;
      // where it goes: just in front of his feet, on its side of him, at about his chest
      let hx = e.x - p.x, hz = e.z - p.z; const hl = Math.hypot(hx, hz);
      if (hl > 0.5) { hx /= hl; hz /= hl; } else { hx = Math.sin(p.yaw); hz = -Math.cos(p.yaw); }
      const dd = p.r + e.r + P.gap, ax = p.x + hx * dd, ay = p.y + Math.max(3, e.h / 2 + 0.5), az = p.z + hz * dd;
      const gx = ax - t[0], gy = ay - t[1], gz = az - t[2], gl = Math.hypot(gx, gy, gz), s = Math.min(P.reel * dt, gl);
      if (gl > 0.01) {
        const ux = gx / gl, uy = gy / gl, uz = gz / gl;
        // something solid between it and him now (he moved behind a corner): the blade lets go
        if (raycast(t[0], t[1], t[2], ux, uy, uz, s + Math.min(e.r, 2)) || heldT > P.most) { letGo(); return; }
        t[0] += ux * s; t[1] += uy * s; t[2] += uz * s;
        place(e);
      }
      if (gl - s < 0.3) {                                       // home: it snaps the bug off the hook, and drops it there dazed
        const mm = mid(e);
        e.reel.st = 'drop'; e.reel.dazed = true; e.vy = 0;
        e.struck = [mm[0], mm[1], mm[2], time];
        TP.bug = null;
        dmgEnemy(e, P.snap);
        Snd.at('tick', mm[0], mm[1], mm[2], 0.9, 0.9); fire('noise', mm[0], mm[1], mm[2], P.noise);
        snapBack();
      }
      return;
    }
    // back: the empty blade winds in
    const gx = m[0] - t[0], gy = m[1] - t[1], gz = m[2] - t[2], gl = Math.hypot(gx, gy, gz), s = P.back * dt;
    if (gl <= s + 0.2) { TP.st = 'home'; p.fireCd = Math.max(p.fireCd, P.cd); Snd.ui('tick', 0.5, 0.7); return; }
    t[0] += gx / gl * s; t[1] += gy / gl * s; t[2] += gz / gl * s;
  });
  // a bug that dies on the blade, or dazed, gets its own brain back first (its body is drawn and kept as any other's)
  on('died', e => { if (e.reel) giveBack(e); else if (e.brain === 'reeled') e.brain = e.brain0; });
  on('reset', () => { TP.st = 'home'; TP.bug = null; len = 0; heldT = 0; held.length = 0; });

  // ---- drawn: the blade, a thin yellow band from the case to its hook ----
  const CUBE = R.addMesh(MeshKit.box(2, 2, 2)), O = { tex: 0, tint: YEL, lit: null, gloss: 0.6, glow: false, alpha: 1 }, HOOK = [0.75, 0.6, 0.3];
  const X = [0, 0, 0], Y = [0, 0, 0], Z = [0, 0, 0];
  on('draw', () => {
    if (TP.st === 'home' || state === 'title') return;
    const m = mouth(), t = TP.tip, dx = t[0] - m[0], dy = t[1] - m[1], dz = t[2] - m[2], l = Math.hypot(dx, dy, dz);
    if (l < 0.3) return;
    Z[0] = dx / l; Z[1] = dy / l; Z[2] = dz / l;
    // flat side up: across it level, square to its length
    let sx = -Z[2], sz = Z[0]; const sl = Math.hypot(sx, sz); if (sl > 1e-3) { sx /= sl; sz /= sl; } else { sx = 1; sz = 0; }
    X[0] = sx; X[1] = 0; X[2] = sz;
    Y[0] = Z[1] * X[2] - Z[2] * X[1]; Y[1] = Z[2] * X[0] - Z[0] * X[2]; Y[2] = Z[0] * X[1] - Z[1] * X[0];
    O.tex = R.TEX_PLAIN; O.lit = R.lightAt(t[0], t[1], t[2]);
    const M = M4.basis(R.mat(), m[0] + dx / 2, m[1] + dy / 2, m[2] + dz / 2, X, Y, Z, 1);
    for (let i = 0; i < 3; i++) { M[i] *= P.blade[0]; M[4 + i] *= P.blade[1]; M[8 + i] *= l / 2; }
    O.tint = YEL; O.gloss = 0.6; R.mesh(CUBE, M, O);
    // the hook: a little brass tab turned down at the end (Y = Z x X, so X, Y, Z turn the right way round: Y is down for a level blade)
    const H = M4.basis(R.mat(), t[0] + Z[0] * 0.05 + Y[0] * 0.2, t[1] + Z[1] * 0.05 + Y[1] * 0.2, t[2] + Z[2] * 0.05 + Y[2] * 0.2, X, Y, Z, 1);
    for (let i = 0; i < 3; i++) { H[i] *= 0.27; H[4 + i] *= 0.24; H[8 + i] *= 0.03; }
    O.tint = HOOK; O.gloss = 0.8; R.mesh(CUBE, H, O);
  });
})();
