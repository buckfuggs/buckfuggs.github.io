// Buck Fuggs — the Deathmatch's exterminators (step 3 of 5: they walk; step 4 gives them eyes, ears, guns and wants).
// Each is a bug in `enemies` (js/deathmatch.js spawns them: type 'exterminator', e.bot its row) whose body is a player's body
// (js/core.js body()): Bots.move(e, keys, dt) runs js/player.js's own updPlayer on it, so it walks, runs, jumps, crouches and
// climbs with the gloves exactly as he does, as fast and as high. It goes about the level's map (js/ways.js): a route to a node,
// one link at a time, Ways.drive giving the keys.
// Bots.move(e, keys, dt): one step of e's body with these keys ({ yaw, w, a, s, d, run, grab, jump, tap: { jump, creep, grab } }).
// For the model (js/models-buck.js) each step sets e.moving, e.ground, e.speed and e.ph (where in its stride, 0..1, by distance).
(function () {
  'use strict';
  const T = { stride: 7, wait: [0.5, 2] };      // cm a whole stride (two steps); seconds it may stand about at a node before going on
  const MOVE_KEYS = ['w', 'a', 's', 'd', 'run', 'grab', 'jump'], TAPS = ['jump', 'creep', 'grab'];
  const KS = {}, JS = {};

  function move(e, keys, dt) {
    for (const k in K) { KS[k] = K[k]; K[k] = typeof K[k] === 'number' ? 0 : false; }
    for (const k in J) { JS[k] = J[k]; J[k] = false; }
    for (const k of MOVE_KEYS) K[k] = !!keys[k];
    for (const k of TAPS) J[k] = !!(keys.tap && keys.tap[k]);
    const me = p, eye = EYE, aim = aimHit;
    e.yaw = keys.yaw; p = e; EYE = e.eye || MOVE.tall.eye;
    const x0 = e.x, z0 = e.z;
    try { updPlayer(dt); }
    finally { e.eye = EYE; p = me; EYE = eye; aimHit = aim; for (const k in K) K[k] = k in KS ? KS[k] : false; for (const k in J) J[k] = k in JS ? JS[k] : false; }
    const d = Math.hypot(e.x - x0, e.z - z0);
    e.speed = dt > 0 ? d / dt : 0; e.moving = e.speed > 4; e.ground = e.onGround || !!e.cling;
    e.ph = (e.ph + (e.cling ? Math.abs(e.vy) * dt + (e.moving ? d : 0) : d) / T.stride) % 1;
  }

  // the stand-in mind of step 3: off to a node somewhere, by the map, a moment's pause, and on again. A link it could not follow
  // (pushed off it, or something in the way) and it starts afresh from the nearest node, then the next nearest, and so on.
  function brain(e, dt) {
    if (!e.body) { Object.assign(e, body(e.x, e.y, e.z, e.yaw)); e.body = true; e.gloves = true; e.ph = 0; e.miss = 0; }
    const stand = { yaw: e.yaw, tap: {} };
    if (!Ways.on) { move(e, stand, dt); return; }
    if (e.fell) { e.fell = false; const s = Ways.nodes[Math.floor(Math.random() * Ways.nodes.length)]; e.x = s[0]; e.y = s[1]; e.z = s[2]; e.vx = e.vy = e.vz = 0; e.go = null; e.route = null; }
    if (!e.go && !e.route) {
      if ((e.wait = (e.wait || 0) - dt) > 0) { move(e, stand, dt); return; }
      // from the nearest node (or the next nearest, after a miss) to one picked at random
      const order = Ways.nodes.map((v, i) => [Math.hypot(v[0] - e.x, (v[1] - e.y) * 3, v[2] - e.z), i]).sort((a, b) => a[0] - b[0]);
      const a = order[Math.min(e.miss, order.length - 1)][1];
      let b = Math.floor(Math.random() * Ways.nodes.length); if (b === a) b = (b + 1) % Ways.nodes.length;
      e.route = Ways.route(a, b) || []; e.go = Ways.reach(a);
    }
    if (!e.go) e.go = e.route.length ? Ways.go(e.route.shift()) : null;
    if (!e.go) { e.route = null; e.wait = T.wait[0] + Math.random() * (T.wait[1] - T.wait[0]); move(e, stand, dt); return; }
    move(e, Ways.drive(e.go, e), dt);
    if (e.go.done) { e.go = null; e.miss = 0; if (!e.route.length) { e.route = null; e.wait = T.wait[0] + Math.random() * (T.wait[1] - T.wait[0]); } }
    else if (e.go.fail) { e.go = null; e.route = null; e.miss = (e.miss + 1) % 6; e.wait = 0; }
  }
  BRAINS.exterminator = brain;
  window.Bots = { tune: T, move, brain };
})();
