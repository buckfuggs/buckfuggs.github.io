// Buck Fuggs — the death beat (Greg 12-17: "1.6 s is fine, skippable"). In the Hunt, when bug damage takes his last heart he is not whisked
// away: for about 1.6 seconds he is locked and cannot be hurt again, the camera sinks to the floor and tips toward whatever dealt the last
// hit, the red edge closes in, the world's sound goes muffled (Snd.muffle) and a wet chewing, 'eaten', plays in his head. Then the view
// fades to black and the usual respawn runs (js/modes.js respawn). A press of jump or fire skips to the fade once `skip` seconds have
// passed (`skipAgain` if he died before within `again` seconds). The Options switch "Death scene" (S.deathScene) turns it off, and
// `?death=off` does (tools/harness.js adds that to every test's address that does not name `death`).
//
// Where it hooks in: core.js hurt() calls die(true) when bug damage (or a spark, or spit) takes his last heart; die() asks `Death.want()`
// and, if so, calls `Death.begin(fromX, fromZ)` before GAME.onDeath() runs. The Hunt's onDeath then does all it did before at once
// (Remains.drop() runs once, here, at the start), and its respawn() is handed to `Death.hold(fn)`, which keeps it until the beat is over.
// Falls out of the house and fall damage call die() with no argument: no beat. The Campaign never begins one. The Deathmatch has it too (a mode's `beat`);
// there, when an exterminator fragged him, it is Death.len = Killcam.tune.drop s long and the killcam plays after it, before the respawn (js/killcam.js).
// js/player.js updPlayer calls `Death.step(dt)` and leaves at once while `Death.on`; js/render.js rolls the camera by `p.roll`.
// Death.tune: every number a first guess for Greg to tune by feel. Death.on, Death.t: the beat running, its seconds so far.
(function () {
  'use strict';
  const P = {
    len: 1.6,                    // seconds from the killing hit to the respawn
    skip: 0.6, skipAgain: 0.8,   // a press of jump or fire skips to the fade after this long; and this long if he died again within `again` seconds
    again: 60,
    sink: [0, 1.15],             // the camera sinks to the floor and tips over from this second to this one
    eye: 1.0,                    // its height over the floor when it has sunk (his eyes stand at 5.2)
    roll: 1.1, pitch: -0.45,     // how far it tips toward the hit (radians), and how far it looks down
    edge: [0, 1.35],             // the red edge closes in from this second to this one
    fade: 0.3,                   // the fade to black takes the last this many seconds (a skip jumps to the start of it)
    sound: 'eaten'
  };
  const Death = window.Death = { tune: P, on: false, t: 0, len: P.len, off: params.get('death') === 'off', last: -999, count: 0 };
  let thunk = null, side = 1, hp0 = 0, pitch0 = 0, prevFire = false, tall = 5.2;
  const ease = u => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };

  // does a death begin one now: a mode with `beat` (the Hunt, the Deathmatch), the switch on, not already running
  // (or, in the Deathmatch, a frag of an exterminator's with the killcam on: js/killcam.js; with the Death scene off it is that alone)
  Death.want = () => !Death.on && !Death.off && (S.deathScene !== false || !!(window.Killcam && Killcam.want())) && state === 'play' && !!GAME.beat;
  // the killing hit came from (fx, fz): land him and start it. The player is frozen where he lies (updPlayer leaves at once).
  Death.begin = (fx, fz) => {
    Death.on = true; Death.t = 0; thunk = null; hp0 = p.hp; Death.count++;
    const rx = Math.cos(p.yaw), rz = Math.sin(p.yaw);       // (his right: the camera tips toward the side the hit came from)
    side = fx === undefined ? 1 : ((fx - p.x) * rx + (fz - p.z) * rz) >= 0 ? 1 : -1;
    p.vx = p.vy = p.vz = 0; p.hook = null; p.cling = null; p.mantle = 0; p.zoom = 1; p.roll = 0;
    if (!p.onGround) for (let i = 0; i < 60; i++) { const y = p.y; moveEnt(p, 0, -2, 0); if (p.y === y) break; }      // (in the air he lies where he lands: down in steps, so a thin shelf is not stepped over)
    prevFire = !!K.fire; tall = MOVE.tall.eye; pitch0 = p.pitch;
    Death.again = time - Death.last < P.again;
    const cam = !!window.Killcam && Killcam.arm();      // (the killcam comes after it: a shorter one)
    Death.len = !cam ? P.len : S.deathScene === false ? 0 : Killcam.tune.drop;
    if (Death.len) Snd.ui(P.sound, 1, 1);
    if (Snd.muffle) Snd.muffle(true);
  };
  // the mode's own respawn, kept till the beat is over (true: kept, do not run it now)
  Death.hold = fn => { if (!Death.on || thunk) return false; thunk = fn; return true; };
  // after the mode dealt with the death: show him with no hearts left (they come back with the respawn)
  Death.after = () => { if (Death.on) { hp0 = p.hp; p.hp = 0; } };
  function stop() {
    Death.on = false; thunk = null; p.roll = 0; if (window.Killcam) Killcam.stop(); if (Snd.muffle) Snd.muffle(false);
  }
  Death.cancel = stop;
  function finish() {
    const fn = thunk; stop(); Death.last = time;
    p.hp = hp0 > 0 ? hp0 : p.maxhp; p.pitch = pitch0; p.roll = 0; EYE = tall; p.inv = Math.max(p.inv, 0);
    if (fn) fn();
  }
  // one step of the beat, called by updPlayer (in place of the rest of it)
  Death.step = dt => {
    p.inv -= dt;
    const press = J.jump || (K.fire && !prevFire);      // (a fire button held from before is not a press)
    if (!K.fire || (window.Killcam && (Killcam.on || Killcam.armed))) prevFire = !!K.fire;      // (with a killcam: only a press made after it may be skipped, not one held since before)
    if (window.Killcam && Killcam.on) { if (Killcam.step(dt, press)) finish(); return; }
    const t = Death.t += dt;
    const u = ease((t - P.sink[0]) / (P.sink[1] - P.sink[0]));
    p.roll = side * -P.roll * u; p.pitch += (P.pitch * u - p.pitch) * Math.min(1, dt * 10);
    EYE = tall + (P.eye - tall) * u;
    const fadeAt = Death.len - P.fade, ok = t >= (Death.again ? P.skipAgain : P.skip);
    if (ok && press) { Death.t = Math.max(Death.t, fadeAt); if (window.Killcam) Killcam.armed = false; }      // (skipped: the killcam too)
    if (Death.t >= Death.len) { if (window.Killcam && Killcam.armed) Killcam.start(); else finish(); }
  };
  on('reset', () => { stop(); Death.last = -999; });      // (time starts again at 0 with the level)
  on('update', () => { if (Death.on && state !== 'play') stop(); });      // (the game was won or lost under it)
  // the red edge closing in, then black
  on('hud', (c, w, h) => {
    if (!Death.on || !Death.len) return;
    const t = Death.t, e = ease((t - P.edge[0]) / (P.edge[1] - P.edge[0])), fade = Math.max(0, (t - (Death.len - P.fade)) / P.fade);
    const g = c.createRadialGradient(w / 2, h / 2, h * (0.85 - 0.8 * e), w / 2, h / 2, h * (1.05 - 0.45 * e));
    g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, 'rgba(70,0,0,' + (0.55 + 0.4 * e).toFixed(3) + ')');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    if (fade > 0) { c.fillStyle = 'rgba(0,0,0,' + Math.min(1, fade).toFixed(3) + ')'; c.fillRect(0, 0, w, h); }
  });
})();
