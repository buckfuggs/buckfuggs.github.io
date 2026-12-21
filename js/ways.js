// The bots' map (Greg 12-18, the Deathmatch's step 2): a level's waypoints and how to go along them with the player's own
// movement (js/player.js), so a bot walks, jumps and climbs exactly as he does and can go only where he can.
//
// L.ways (levels/den-ways.js, made by tools/make-waypoints.js from tools/stuck-check.js's reach data; do not edit by hand):
//   nodes: [[x, y, z], ...]             places a body stands, about one every 50 cm of floor and on every top it can get onto
//   links: [[a, b, kind, yaw, vx, vy, vz], ...]   from node a to node b. [a, b, 0]: walk straight there. Any other: walk to
//                                       the spot v, face yaw (degrees), do the move (KINDS, the same keys for the same frames as
//                                       stuck-check's tries), wait to land, then walk to b. Every link was driven by this code
//                                       when it was made, and tools/test-ways.js drives them all again.
// Ways.route(a, b): the links from node a to node b, the cheapest way (a jump or a climb costs more than its length).
// Ways.near(x, y, z): the nearest node. Ways.drive(go, body): the keys for this frame (see there).
// A body standing within `close` of a move's spot is set exactly on it: the one thing done to the body here, never more than
// 2.5 cm, so each move repeats the try the map was made from.
(function () {
  'use strict';
  const KINDS = ['walk', 'jump', 'runjump', 'creep', 'climb', 'climbA', 'climbD'];
  const COST = [0, 15, 25, 10, 60, 70, 70];       // cm added to a link's length by its move, for the route
  const T = { close: 2.5, still: 10, land: 240, least: 2 };      // cm from a spot that counts as on it; frames to stand still before a move; frames it may take to land; see time()
  const Ways = window.Ways = { KINDS, tune: T, nodes: [], links: [], out: [], on: false };

  // the time a walk of d cm may take before it counts as failed: twice the walk, at least `least` s
  const time = d => Math.max(T.least, 2 * d / SPEED);
  const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

  function load() {
    const w = L.ways; Ways.on = !!w;
    Ways.nodes = w ? w.nodes : []; Ways.links = w ? w.links : [];
    Ways.out = Ways.nodes.map(() => []);
    Ways.links.forEach((k, i) => Ways.out[k[0]].push(i));
    Ways.shut = null;
  }
  // the nearest node: across first, a height difference counting three times
  Ways.near = (x, y, z) => {
    let best = -1, bd = 1e9;
    Ways.nodes.forEach((n, i) => { const d = Math.hypot(n[0] - x, (n[1] - y) * 3, n[2] - z); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  Ways.cost = i => { const k = Ways.links[i], a = Ways.nodes[k[0]], b = Ways.nodes[k[1]]; return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) + COST[k[2]]; };
  // the cheapest links from a to b (Dijkstra on so few nodes needs no heap); null if there is no way. cost(link): its own
  // reckoning of a link's cost (js/bots.js: one with the jetpack flies some climbs), else Ways.cost
  Ways.route = (a, b, cost = Ways.cost) => {
    const n = Ways.nodes.length, d = new Float64Array(n).fill(Infinity), via = new Int32Array(n).fill(-1), done = new Uint8Array(n);
    if (!(a >= 0 && b >= 0 && a < n && b < n)) return null;
    const shut = Ways.shut;      // links that are no way just now (js/worksite.js: a door shut, a plank kicked off): { link: true }, or null
    d[a] = 0;
    for (;;) {
      let u = -1; for (let i = 0; i < n; i++) if (!done[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i;
      if (u < 0 || u === b) break;
      done[u] = 1;
      for (const li of Ways.out[u]) { if (shut && shut[li]) continue; const v = Ways.links[li][1], c = d[u] + cost(li); if (c < d[v]) { d[v] = c; via[v] = li; } }
    }
    if (d[b] === Infinity) return null;
    const path = []; for (let v = b; v !== a; v = Ways.links[via[v]][0]) path.unshift(via[v]);
    return path;
  };

  // Going along one link. go = Ways.go(linkIndex) holds where it is; each frame Ways.drive(go, body) gives the keys to hold:
  // { yaw, w, a, d, run, grab, jump, tap: { jump, creep, grab } } (tap: pressed this frame), for body's own movement. go.done
  // when it stands on b; go.fail when it took too long or fell somewhere else (the caller picks a new route from where it is).
  Ways.go = li => ({ li, phase: 'start', f: 0, t: 0, topY: -1e9, still: 0, sh: 0 });
  // a go to node n itself, from wherever the body is: a straight walk (to get onto the map: from the nearest node it can see)
  Ways.reach = n => ({ li: -1, n, phase: 'start', f: 0, t: 0 });
  Ways.drive = (go, b) => {
    const k = go.li < 0 ? [go.n, go.n, 0] : Ways.links[go.li], B = Ways.nodes[k[1]], kind = KINDS[k[2]];
    const keys = { yaw: b.yaw, w: false, a: false, d: false, run: false, grab: false, jump: false, tap: {} };
    const dt = 1 / 60; go.t += dt;
    // walking to a spot: face it and hold forward till within `close`, then let go till he stands still on it
    const walkTo = (s, phase, next) => {
      const dx = s[0] - b.x, dz = s[2] - b.z, d = Math.hypot(dx, dz);
      if (go.phase !== phase) { go.phase = phase; go.t = 0; go.lim = time(Math.hypot(dx, dz) + Math.abs(s[1] - b.y)); }
      if (d < T.close && Math.abs(s[1] - b.y) < 5 && b.onGround) {
        if (Math.hypot(b.vx, b.vz) < 4) { next(); return; }
      } else {
        keys.yaw = Math.atan2(dx, -dz); keys.w = true;
      }
      if (go.t > go.lim) go.fail = 'walk';
    };
    if (go.phase === 'start' || go.phase === 'to' || go.phase === 'go') {
      if (k.length < 5) walkTo(B, 'go', () => { go.done = true; });
      else walkTo([k[4], k[5], k[6]], 'to', () => { go.phase = 'still'; go.f = 0; });
      if (go.phase !== 'still') return keys;
    }
    // on the spot: set exactly on it (it is within `close`, too little to see), so the move goes as it went when the map was
    // made (a long climb from a cm off can end elsewhere); stand still a moment (what is left of the last move settles); the move
    if (go.phase === 'still') {
      if (go.f === 0) { b.x = k[4]; b.z = k[6]; b.vx = b.vz = 0; }
      if (++go.f < T.still) return keys;
      go.phase = 'do'; go.f = 0;
    }
    if (go.phase === 'do') {
      // the move: the keys stuck-check's go() holds for this kind, frame by frame
      const f = go.f++, climb = kind.startsWith('climb'), side = kind === 'climbA' ? 'a' : kind === 'climbD' ? 'd' : null;
      const n = { walk: 24, jump: 40, runjump: 48, creep: 30 }[kind] || 150;
      keys.yaw = k[3] * Math.PI / 180;
      if (b.y > go.topY + 0.05) { go.topY = b.y; go.still = 0; } else go.still++;
      const on = f < n || (climb && b.cling && (go.still < 30 || side && go.sh < 90) && f < 1300);
      if (on) {
        if (side && go.still >= 30 && b.cling) { keys[side] = true; go.sh++; } else keys.w = true;
        if (kind === 'jump' || kind === 'runjump') { keys.jump = f < 12; keys.tap.jump = f === 0; }
        if (kind === 'runjump') keys.run = true;
        if (kind === 'creep') keys.tap.creep = f === 0;
        if (climb) { keys.grab = true; keys.tap.grab = f === 0; if (!b.cling && f > 4) { keys.jump = f % 30 < 10; keys.tap.jump = f % 30 === 0; } }
        return keys;
      }
      go.phase = 'land'; go.f = 0;
    }
    if (go.phase === 'land') {
      if (b.onGround && !b.cling) { if (b.creep) keys.tap.creep = true; go.phase = 'on'; }
      else { if (++go.f > T.land) go.fail = 'land'; return keys; }
    }
    // after the move: on to b, which must be near (the move landed in b's own patch of the map)
    if (go.phase === 'on' || go.phase === 'end') {
      if (go.phase === 'on' && (flat([b.x, b.y, b.z], B) > 80 || Math.abs(b.y - B[1]) > 6)) { go.fail = 'missed'; return keys; }
      walkTo(B, 'end', () => { go.done = true; });
    }
    return keys;
  };

  on('reset', load);
})();
