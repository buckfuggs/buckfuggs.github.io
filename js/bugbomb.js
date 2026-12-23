// Buck Fuggs — the Bug Bomb (12-17). Fire lobs a fogger can a short way (looking down: at his feet). It lands, and after `fuse`
// seconds it hisses and fogs for `last` seconds, then the fog thins away over `fade`.
//
// THE CLOUD. The fog fills the air round the can on a grid of `cell` cm cubes: from the can's cube outwards into each cube next
// door that is open, through a side that is mostly open (see grow()), so walls, floors and closed doors bound it, a door
// ajar or a mouse hole does not let it out, and it goes round corners and out of open doorways. A cube fills once the fog's
// edge, going out from the can at `spread` cm/s, has reached it, and not before the fog could get there cube by cube at
// `rush` cm/s (so it swells round in the open and lags round corners). It stops at `radius` from the can or at `cells` cubes.
// Its edge, the ways out of it: the open cubes it reaches then but does not take, and those beyond a gap only a bug fits through.
// What is IN the cloud: a point with a clear line to the middle of its own fog cube, or of one within a cube and a half.
// HIDDEN by it: a point within `seep` of the fog with something solid between (in a wall, under the floor, over the ceiling).
//
// WHAT IT DOES. Every `tick` seconds each bug in it loses `dps` hearts of shell a second (a nest `nest`), quietly, no hit mark:
// about enough over the whole fog to kill the small ones and weaken the big ones (the last of it is a real hit, so the kill
// counts as a kill). A bug in it with its own kind's brain runs for the nearest way out (the 'fogged' brain: crawlers steer
// down the cloud's own map of the ways out, flyers fly along it) and goes back to its own ways `clear` seconds after it is out;
// js/ai.js then finds it hurt and stirred up. Once the cloud has stopped growing, the bugs hidden near it come out of hiding
// (see the modes below). A huddle near it bursts out (Huddles.wake). In a Hunt, the nearest of the level's vents that open
// into the fog or beside it each send out a few small bugs (under the Hunt's cap). The player is not hurt: he coughs now and then, and the
// cough is a small noise. The fog is drawn as soft drifting puffs (js/models-kit-c.js), which hide what is behind them a little.
//
// Bombs are ammo (Ammo.tune.guns.bomb, js/ammo.js). BugBomb.bombs: the cans ({ x, y, z, phase: 'fly' | 'fuse' | 'fog' | 'fade',
// t, cloud }); BugBomb.clouds; BugBomb.where(cloud, x, y, z) -> 0 out, 1 in, 2 hidden by it, 3 by it in the open;
// BugBomb.toss(ctx); BugBomb.choking: the player is in fog now. Sounds: Snd 'fog' (the hiss), 'cough' (js/audio.js).
(function () {
  'use strict';
  const P = {
    cd: 1.0,                          // seconds between throws
    v: 90, lift: 0.3, g: 160,         // thrown gently (cm/s) along his look, tipped up by `lift`: about 40 cm on the level; gravity
    fuse: 1.5,                        // seconds lying there before it starts
    last: 20, fade: 3,                // seconds it fogs; then the fog thins away over `fade`
    cell: 20,                         // cm: the cloud's cubes
    spread: 50, rush: 120,            // cm/s: how fast its edge goes out from the can, and along a way round something (cube by cube)
    radius: 250, cells: 4000,         // it reaches this far from the can at most, and fills this many cubes at most
    open: 4,                          // of five lines across the side between two cubes, how many must be clear for the fog to get through (fewer, but one: a gap only a bug gets through)
    rays: 600,                        // lines tested a frame at most while it spreads
    tick: 0.5,                        // seconds between its looks at the bugs
    dps: 0.4, nest: 0.2,              // hearts of shell a second it takes off a bug in it, and off a nest (the fog's first 1.5 s and its fading, less)
    seep: 80,                         // cm: bugs hidden this near the fog are driven out (in the walls, the crawl space under the floor)
    run: [45, 36, 26], fly: 50,       // cm/s a bug runs out of it: small, medium, big crawlers (js/nav.js sizes); flyers
    clear: 0.8,                       // seconds out of it before a bug goes back to its own ways
    give: 12, stuck: 1.5,             // a bug gives up running after this many seconds; stuck this long steering, it heads for the nearest way out instead
    again: 4,                         // seconds after going back to its own ways before it can be sent running again
    flyers: ['fly', 'moth'],          // the kinds that fly (not on js/nav.js's map)
    skip: ['nest', 'queen'],          // kinds that do not run
    vent: 60, vents: 2, flush: [2, 3], kinds: ['roach', 'ant', 'silverfish', 'larva'],      // Hunt: of the vents that open into the fog or by it (within `vent` cm past its reach), the nearest `vents` each send out flush[0]..flush[1] bugs of these kinds
    exits: 24,                        // ways out kept, at most (places to stand at the cloud's edge)
    puffs: 70, size: [0.5, 1.4], life: [2.5, 4], alpha: 0.16, jet: 0.25,      // puffs drawn per cloud: their size (in cells) young and old, seconds each lasts, how thick; the share that come out of the can
    noise: 0.45,                      // how loud it is when it starts (a huddle hears 0.4 and over)
    hiss: 0.8,                        // seconds between its hiss sounds
    cough: [2.5, 4.5], coughNoise: 0.2      // seconds between his coughs in the fog, and how loud one is
  };
  WEAPONS.bomb = { name: 'Bug Bomb', cd: P.cd, color: [0.55, 0.85, 0.35], custom(dt, c) { if (K.fire && p.fireCd <= 0 && spend('bomb')) toss(c); } };
  PICKUP_TEXT.bomb = ['BUG BOMB', 'Set it off and get clear: the fog fills the room, hurts every bug in it and drives them out of the walls.'];
  const bombs = [], clouds = [], B = { tune: P, bombs, clouds, toss, where, choking: false };
  const C = P.cell, NONE = 0, FOG = 1, NEXT = 2, RIM = 3, SOLID = 4, INF = 65535;
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const flyer = e => P.flyers.includes(e.type);

  // ================= the can =================
  function toss(c) {
    p.fireCd = P.cd;
    const l = c.look;
    let dx = l[0], dy = l[1] + P.lift, dz = l[2]; const n = len(dx, dy, dz); dx /= n; dy /= n; dz /= n;
    let x = c.ex + l[0] * 2 + c.Rx * 0.8, y = c.ey + l[1] * 2 - 0.5, z = c.ez + l[2] * 2 + c.Rz * 0.8;
    const hx = x - c.ex, hy = y - c.ey, hz = z - c.ez, hd = len(hx, hy, hz);
    if (pointSolid(x, y, z) || raycast(c.ex, c.ey, c.ez, hx / hd, hy / hd, hz / hd, hd)) { x = c.ex; y = c.ey; z = c.ez; }      // (his hand is in a wall: from his eye)
    const b = { x, y, z, vx: dx * P.v + p.vx * 0.5, vy: dy * P.v, vz: dz * P.v + p.vz * 0.5, phase: 'fly', t: 0, yaw: Math.random() * 6.28, cloud: null, hissT: 0 };
    bombs.push(b);
    Snd.ui('swish', 0.4, 0.8);
    return b;
  }
  // in the air: it falls; on top of something it stays, against a wall it drops
  function fall(b, dt) {
    b.vy -= P.g * dt; b.yaw += dt * 6;
    const s = len(b.vx, b.vy, b.vz) * dt, d = s / dt || 1, h = s > 0 && raycast(b.x, b.y, b.z, b.vx / d, b.vy / d, b.vz / d, s + 0.2);
    if (!h) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; return; }
    const k = Math.max(0, h.t - 0.2);
    b.x += b.vx / d * k; b.y += b.vy / d * k; b.z += b.vz / d * k;
    if (h.ax === 1 && h.s > 0) {                                  // on top of something: its foot on it, and the fuse burns
      b.y += b.vy / d * (h.t - k);
      b.phase = 'fuse'; b.t = 0; b.vx = b.vy = b.vz = 0;
      Snd.at('clank', b.x, b.y, b.z, 0.5, 1.3);
    } else { b.vx = b.vz = 0; if (b.vy > 0) b.vy = 0; }
  }

  // ================= the cloud =================
  // A grid of N cubes a side round the can (index i + N * (j + N * k)); the can's cube is the middle one.
  // st: NONE not reached, FOG, NEXT (reached: fog at its time, due), RIM (open, reached, left out: a way out), SOLID.
  // link: which of the six sides are open to the cube next door (bit d, DIRS[d]); tried: which have been tested.
  // ex: steps to the nearest way out through fog (INF: none), ep: the side to step through towards it.
  // todo: fog cubes whose sides are still to be tested (from ti on); next: the cubes waiting for their time.
  function cloud(b) {
    const K = Math.ceil(P.radius / C), N = 2 * K + 1, NN = N * N * N;
    let cy = b.y + C / 2;
    if (pointSolid(b.x, cy, b.z)) cy = b.y + 2;
    const c = { b, K, N, cx: b.x, cy, cz: b.z, st: new Uint8Array(NN), link: new Uint8Array(NN), tried: new Uint8Array(NN), ex: new Uint16Array(NN), ep: new Int8Array(NN),
      due: new Float32Array(NN), soft: new Uint8Array(NN), cells: [], next: [], todo: [], ti: 0, count: 1, done: false, dirty: false, fieldT: 0, exits: [], puffs: [], tickT: 0, flushed: false, alive: true, t: 0, k: 0 };
    c.off = [1, -1, N, -N, N * N, -N * N];
    c.score = (x, y, z) => score(c, x, y, z);
    const s = K + N * (K + N * K);
    if (pointSolid(b.x, cy, b.z)) { c.done = true; c.count = 0; }      // (wedged under something with no room: a dud)
    else { c.st[s] = FOG; c.cells.push(s); c.todo.push(s); field(c); }
    for (let i = 0; i < P.puffs; i++) c.puffs.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 1, life: Math.random() * 1.5, s0: 0, s1: 0 });
    return c;
  }
  // a cube's middle, and the cube a point is in (-1: off the grid)
  const midX = (c, q) => c.cx + (q % c.N - c.K) * C, midY = (c, q) => c.cy + ((q / c.N | 0) % c.N - c.K) * C, midZ = (c, q) => c.cz + ((q / (c.N * c.N) | 0) - c.K) * C;
  function cubeOf(c, x, y, z) {
    const i = Math.round((x - c.cx) / C) + c.K, j = Math.round((y - c.cy) / C) + c.K, k = Math.round((z - c.cz) / C) + c.K;
    return i < 0 || j < 0 || k < 0 || i >= c.N || j >= c.N || k >= c.N ? -1 : i + c.N * (j + c.N * k);
  }
  // the cube next door through side d, or -1 off the grid
  function side(c, q, d) {
    const N = c.N, a = d >> 1, at = a === 0 ? q % N : a === 1 ? (q / N | 0) % N : q / (N * N) | 0, to = at + (d & 1 ? -1 : 1);
    return to < 0 || to >= N ? -1 : q + c.off[d];
  }
  // How open the side between two cubes is: of five lines across it (through the middle, and four a third of a cube off it
  // corner-wise), how many meet nothing solid.
  const O = [0, 0, 0], ACROSS = [[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  function opening(x, y, z, d) {
    const D = DIRS[d], a = d >> 1, u = (a + 1) % 3, v = (a + 2) % 3;
    let n = 0;
    for (const w of ACROSS) {
      O[0] = x; O[1] = y; O[2] = z; O[u] += w[0] * C / 3; O[v] += w[1] * C / 3;
      if (!raycast(O[0], O[1], O[2], D[0], D[1], D[2], C)) n++;
    }
    return n;
  }
  // Test the six sides of a fog cube: open cubes next door wait for their time to fill (or are the edge). A side open at
  // `open` lines of five or more lets the fog through; one open less than that (a door ajar, a mouse hole, a floor register)
  // is a way out for a bug but not for the fog: the cube beyond is edge (`soft`, and fog after all if the fog gets to it
  // some other way). Gives back the lines tested.
  function grow(c, q) {
    let used = 0;
    const x = midX(c, q), y = midY(c, q), z = midZ(c, q), st = c.st;
    for (let d = 0; d < 6; d++) {
      const bit = 1 << d, back = 1 << (d ^ 1);
      if (c.tried[q] & bit) continue;
      const n = side(c, q, d); if (n < 0) continue;
      c.tried[q] |= bit; c.tried[n] |= back;
      if (st[n] === SOLID) continue;
      const D = DIRS[d], nx = x + D[0] * C, ny = y + D[1] * C, nz = z + D[2] * C;
      if (st[n] === NONE && pointSolid(nx, ny, nz)) { st[n] = SOLID; continue; }
      used += ACROSS.length;
      const k = opening(x, y, z, d);
      if (!k) continue;                                           // something solid between
      c.link[q] |= bit; c.link[n] |= back;
      const fog = k >= P.open;
      if (!(st[n] === NONE || (fog && st[n] === RIM && c.soft[n]))) continue;
      const r = len(nx - c.cx, ny - c.cy, nz - c.cz);
      c.soft[n] = fog ? 0 : 1;
      if (!fog || r > P.radius || c.count >= P.cells) st[n] = RIM;
      else { st[n] = NEXT; c.due[n] = Math.max(r / P.spread, c.due[q] + C / P.rush); c.next.push(n); c.count++; }
    }
    return used;
  }
  // this frame's share of the spreading: test the sides of new fog cubes, and turn to fog the cubes whose time has come
  function spread(c) {
    if (c.done) return;
    let rays = P.rays;
    while (rays > 0 && c.ti < c.todo.length) rays -= grow(c, c.todo[c.ti++]);
    if (c.ti >= c.todo.length) { c.todo.length = 0; c.ti = 0; }
    for (let i = c.next.length - 1; i >= 0; i--) {
      const q = c.next[i];
      if (c.due[q] > c.t) continue;
      c.next[i] = c.next[c.next.length - 1]; c.next.pop();
      c.st[q] = FOG; c.cells.push(q); c.todo.push(q); c.dirty = true;
    }
    if (!c.next.length && !c.todo.length) { c.done = true; field(c); exits(c); return; }
    if (c.dirty && c.t >= c.fieldT) { c.dirty = false; c.fieldT = c.t + 0.2; field(c); }
  }
  // the map of the ways out: from the fog cubes beside open air that is not fog (the edge, or the layer still to come) inwards
  function field(c) {
    const { st, link, ex, ep, off } = c, q0 = [];
    ex.fill(INF); ep.fill(-1);
    for (const q of c.cells) for (let d = 0; d < 6; d++) if (link[q] & (1 << d)) { const s = st[q + off[d]]; if (s === RIM || s === NEXT) { ex[q] = 1; ep[q] = d; q0.push(q); break; } }
    for (let h = 0; h < q0.length; h++) {
      const q = q0[h];
      for (let d = 0; d < 6; d++) {
        if (!(link[q] & (1 << d))) continue;
        const n = q + off[d];
        if (st[n] !== FOG || ex[n] !== INF) continue;
        ex[n] = ex[q] + 1; ep[n] = d ^ 1; q0.push(n);
      }
    }
  }
  // places to stand at the cloud's edge (on a floor, a wall, a shelf by an edge cube), a few cm apart: the ways out a bug
  // that cannot steer out heads for
  function exits(c) {
    if (!Nav.nearest) return;      // (js/nav.js not loaded)
    const out = c.exits, rims = [];
    for (let q = 0; q < c.st.length; q++) if (c.st[q] === RIM) rims.push(q);
    for (let i = rims.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, t = rims[i]; rims[i] = rims[j]; rims[j] = t; }
    for (const q of rims) {
      if (out.length >= P.exits) break;
      const s = Nav.nearest(midX(c, q), midY(c, q), midZ(c, q), C);
      if (s && !out.some(o => len(o.x - s.x, o.y - s.y, o.z - s.z) < 30)) out.push(s);
    }
  }
  // the nearest way out to a point
  function nearestExit(c, x, y, z) { let best = null, bd = Infinity; for (const s of c.exits) { const d = len(s.x - x, s.y - y, s.z - z); if (d < bd) { bd = d; best = s; } } return best; }
  // what a fog cube scores for a point in it: steps to the way out, then how far from the cube it steps to (lower is nearer out)
  function value(c, q, x, y, z) {
    if (c.ex[q] === INF) return 1e6;
    const n = q + c.off[c.ep[q]];
    return c.ex[q] * C + len(x - midX(c, n), y - midY(c, n), z - midZ(c, n));
  }
  // what js/nav.js's steer asks: the lower, the nearer out. Out of the fog altogether lowest of all, and lower the further from the
  // can, so that a bug out of it keeps going until it is let go.
  function score(c, x, y, z) {
    const q = cubeOf(c, x, y, z), out = -1e3 - len(x - c.cx, y - c.cy, z - c.cz);
    if (q < 0) return out;
    const s = c.st[q];
    if (s === FOG) return value(c, q, x, y, z);
    if (s === RIM || s === NEXT) return out;
    let best = Infinity;                                          // a spot on a wall or in a nook, in a cube that is mostly solid or the fog never got into: by the fog beside it
    for (let d = 0; d < 6; d++) { const n = side(c, q, d); if (n >= 0 && c.st[n] === FOG) best = Math.min(best, value(c, n, x, y, z) + C); }
    return best === Infinity ? out : best;
  }
  // where a point is: 0 out, 1 in the fog, 2 hidden by it (near, behind something solid), 3 by it in the open
  const NEAR = [];
  function where(c, x, y, z) {
    if (x < c.cx - (c.K + 0.5) * C - P.seep || x > c.cx + (c.K + 0.5) * C + P.seep || y < c.cy - (c.K + 0.5) * C - P.seep || y > c.cy + (c.K + 0.5) * C + P.seep
      || z < c.cz - (c.K + 0.5) * C - P.seep || z > c.cz + (c.K + 0.5) * C + P.seep) return 0;
    const clear = q => { const mx = midX(c, q) - x, my = midY(c, q) - y, mz = midZ(c, q) - z, d = len(mx, my, mz); return d < 0.01 || !raycast(x, y, z, mx / d, my / d, mz / d, d); };
    const q0 = cubeOf(c, x, y, z);
    if (q0 >= 0 && c.st[q0] === FOG && clear(q0)) return 1;
    // the fog cubes within seep, nearest first
    const r = Math.ceil(P.seep / C), i0 = Math.round((x - c.cx) / C) + c.K, j0 = Math.round((y - c.cy) / C) + c.K, k0 = Math.round((z - c.cz) / C) + c.K, N = c.N;
    NEAR.length = 0;
    for (let k = Math.max(0, k0 - r); k <= Math.min(N - 1, k0 + r); k++) for (let j = Math.max(0, j0 - r); j <= Math.min(N - 1, j0 + r); j++) for (let i = Math.max(0, i0 - r); i <= Math.min(N - 1, i0 + r); i++) {
      const q = i + N * (j + N * k);
      if (c.st[q] !== FOG) continue;
      const d = len(midX(c, q) - x, midY(c, q) - y, midZ(c, q) - z);
      if (d <= P.seep) NEAR.push(Math.round(d * 100) * 1e5 + q);     // (distance in hundredths and cube in one whole number, to sort by)
    }
    if (!NEAR.length) return 0;
    NEAR.sort((a, b) => a - b);
    for (let i = 0; i < Math.min(3, NEAR.length); i++) { const q = NEAR[i] % 1e5, d = Math.floor(NEAR[i] / 1e5) / 100; if (clear(q)) return d < C * 1.5 ? 1 : 3; }      // (within a cube and a half of a fog cube's middle: in it; a bug on a wall is often in a cube that is mostly wall)
    return 2;
  }

  // ================= the bugs it drives =================
  // A bug of its own kind's ways, on its feet (or a flyer), not busy with anything else, may be sent running: its brain is
  // swapped for 'fogged' (its own kept in bug.fogBrain) and bug.fog says how: { c: the cloud, mode, t: seconds, out: seconds out
  // of the fog, stuck: seconds with nowhere better to step, x, y, z: where it is going }. The modes:
  //   flee     in the fog: down the cloud's map of the ways out (a flyer through the air along it)
  //   exit     stuck in it: to the nearest way out by js/nav.js's ways, the long way round if need be
  //   emerge   hidden near it: out of hiding the way that leads to the player (js/nav.js's map of the ways to him covers the
  //            whole level, through the real holes; whoever set the fog off is most likely near it). Into the fog: flee.
  //            Out in the open, or gone away from it: its own ways again.
  function free(e) {
    if (e.dead || e.fog || e.huddled || e.prowler || e.emerging > 0 || P.skip.includes(e.type) || time < (e.fogOff || -9) + P.again) return false;
    if (!AI.brainFor || !Nav.steer || !e.brain || e.brain !== AI.brainFor(e.type) || !e.ai || e.ai.air || e.ai.off) return false;      // (js/ai.js and js/nav.js loaded)
    return flyer(e) || !!e.nv;
  }
  function take(e, c, mode, to) {
    e.fogBrain = e.brain; e.brain = 'fogged';
    e.fog = { c, mode, t: 0, out: 0, stuck: 0, x: to ? to.x : 0, y: to ? to.y : 0, z: to ? to.z : 0 };
  }
  // back to its own ways (or to whatever has it now: a glue board's hold ends in its own ways)
  function release(e) {
    const k = e.fogBrain || (AI.brainFor && AI.brainFor(e.type));
    if (e.brain === 'fogged') e.brain = k; else if (e.brain0 === 'fogged') e.brain0 = k;
    e.fog = null; e.fogBrain = null; e.fogOff = time;
  }
  const speed = e => (flyer(e) ? P.fly : P.run[Math.min(3, Math.max(1, Nav.sizeOf(e))) - 1]) * (D.espd || 1);
  BRAINS.fogged = (e, dt) => {
    const f = e.fog;
    if (!f || !f.c.alive || (f.t += dt) > P.give) return release(e);
    const c = f.c, sp = speed(e);
    if (f.mode === 'emerge') { if (Nav.chase(e, sp, dt) !== 1) release(e); return; }
    if (f.mode === 'exit') { if (Nav.goTo(e, f.x, f.y, f.z, sp, dt) !== 1) release(e); return; }      // (there, or no way there: its own ways again)
    if (flyer(e)) {                                               // along the map of the ways out, a few cubes ahead
      const m = mid(e); let q = cubeOf(c, m[0], m[1], m[2]);
      if (q >= 0 && c.st[q] !== FOG) for (let d = 0; d < 6; d++) { const n = side(c, q, d); if (n >= 0 && c.st[n] === FOG) { q = n; break; } }
      if (q < 0 || c.st[q] !== FOG || c.ex[q] === INF) return release(e);
      for (let i = 0; i < 3 && c.ep[q] >= 0 && c.st[q] === FOG; i++) q += c.off[c.ep[q]];
      Nav.fly(e, midX(c, q), midY(c, q), midZ(c, q), sp, dt);
      return;
    }
    if (Nav.steer(e, sp, dt, c.score, 0)) { f.stuck = 0; return; }
    if ((f.stuck += dt) > P.stuck) {                              // nowhere better next door: for the nearest way out, the long way if need be
      const s = nearestExit(c, e.x, e.y, e.z);
      if (!s) return release(e);
      f.mode = 'exit'; f.x = s.x; f.y = s.y; f.z = s.z;
    }
  };
  // the cloud's look at the bugs: the fog stings those in it and sends them running; those hidden near come out once it is full
  function sting(e, d) {
    if (e.onDmg) { Hit.by = 'bomb'; return dmgEnemy(e, d); }     // (a bug of another part's own kind takes it the usual way: its armour may count)
    if (window.Tilt) d = Tilt.apply(e, d, 'bomb');               // (the damage tilt: the fog hurts the bug by hand, not through dmgEnemy)
    e.hp -= d;
    if (e.hp <= 0) { e.hp = 0.01; Hit.by = 'bomb'; dmgEnemy(e, 1); }              // the last of it is a real hit, so it dies as any bug does (as js/traps.js's glue does)
  }
  function look(c) {
    const k = c.k;
    for (const e of enemies.slice()) {
      if (e.dead) continue;
      const m = mid(e), w = where(c, m[0], m[1], m[2]), f = e.fog && e.fog.c === c ? e.fog : null;
      if (f && f.mode === 'flee') { if (w === 1) f.out = 0; else if ((f.out += P.tick) >= P.clear) release(e); }
      if (f && f.mode === 'emerge' && w !== 2) { if (w === 1) { f.mode = 'flee'; f.stuck = 0; } else release(e); }      // out of hiding: into the fog it runs from it
      if (w === 1) {
        sting(e, (e.type === 'nest' ? P.nest : P.dps) * P.tick * k);
        if (!e.dead && free(e) && score(c, m[0], m[1], m[2]) < 1e6) take(e, c, 'flee');      // (sealed in with it, no way out: it stays put)
      } else if (w === 2 && c.done && free(e)) take(e, c, 'emerge');
    }
    // a huddle near it bursts out
    if (window.Huddles) for (const hd of Huddles.list) {
      if (hd.awake) continue;
      const b = hd.h.pocket, r = len(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2;
      if (len((b[0] + b[3]) / 2 - c.cx, (b[1] + b[4]) / 2 - c.cy, (b[2] + b[5]) / 2 - c.cz) > P.radius + r + P.seep) continue;
      if (where(c, (b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2) || where(c, (b[0] + b[3]) / 2, b[4], (b[2] + b[5]) / 2)) Huddles.wake(hd, 'fog');
    }
  }
  // a Hunt: the vents by the fog send out a few small bugs, once (as many as the Hunt's cap leaves room for)
  function flush(c) {
    c.flushed = true;
    if (GAME !== MODES.hunt || !AI.emerge || !L.vents) return;
    let room = GAME.crowd ? GAME.crowd('cap') : GAME.tune.hunt.cap;      // (this game's cap: fewer on a phone and in a small place, js/modes.js)
    for (const e of enemies) if (!e.dead && !e.maggot && !e.prowler && !e.huddled && e.type !== 'nest') room--;
    const vs = L.vents.map(v => ({ v, d: len(v.x - c.cx, v.y - c.cy, v.z - c.cz) })).filter(o => o.d < P.radius + P.vent).sort((a, b) => a.d - b.d)
      .filter(o => { for (const dy of [2, 10]) { const w = where(c, o.v.x, o.v.y + dy, o.v.z); if (w === 1 || w === 3) return true; } return false; }).slice(0, P.vents);      // (those that open into the fog, or by it)
    const kinds = P.kinds.filter(k => DEFS[k]);
    for (const o of vs) for (let n = P.flush[0] + Math.floor(Math.random() * (P.flush[1] - P.flush[0] + 1)); n > 0 && room > 0 && kinds.length; n--, room--) {
      try { AI.emerge(kinds[Math.floor(Math.random() * kinds.length)], o.v.x, o.v.y, o.v.z); } catch (err) { oops('bug bomb vent', err); }
    }
  }
  // its puffs: each lives a few seconds, drifting and swelling, then comes back somewhere else in the fog (some out of the can)
  function puffs(c, dt) {
    for (const f of c.puffs) {
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      if (f.t < f.life) continue;
      if (!c.cells.length) { f.t = 0; f.life = 0.5; f.s0 = f.s1 = 0; continue; }
      const jet = c.b.phase === 'fog' && Math.random() < P.jet;
      f.t = 0; f.life = P.life[0] + Math.random() * (P.life[1] - P.life[0]);
      if (jet) { f.x = c.b.x; f.y = c.b.y + 3.2; f.z = c.b.z; f.vx = (Math.random() - 0.5) * 8; f.vy = 18 + Math.random() * 14; f.vz = (Math.random() - 0.5) * 8; f.s0 = 1.5; f.s1 = C * 0.7; continue; }
      const q = c.cells[Math.floor(Math.random() * c.cells.length)];
      f.x = midX(c, q) + (Math.random() - 0.5) * C; f.y = midY(c, q) + (Math.random() - 0.5) * C; f.z = midZ(c, q) + (Math.random() - 0.5) * C;
      f.vx = (Math.random() - 0.5) * 6; f.vy = (Math.random() - 0.3) * 3; f.vz = (Math.random() - 0.5) * 6;
      f.s0 = C * P.size[0] * (0.7 + 0.6 * Math.random()); f.s1 = C * P.size[1] * (0.7 + 0.6 * Math.random());
    }
  }

  // ================= every frame =================
  let coughT = 0;
  on('update', dt => {
    if (state !== 'play') return;
    for (let i = bombs.length - 1; i >= 0; i--) {
      const b = bombs[i];
      b.t += dt;
      if (b.y < KILLY) { bombs.splice(i, 1); continue; }
      if (b.phase === 'fly') { fall(b, dt); if (b.t > 6 && b.phase === 'fly') { b.phase = 'fuse'; b.t = 0; } continue; }
      if (b.phase === 'fuse') {
        if (b.t < P.fuse) continue;
        b.phase = 'fog'; b.t = 0; b.cloud = cloud(b); clouds.push(b.cloud);
        Snd.at('fog', b.x, b.y + 3, b.z, 1); fire('noise', b.x, b.y + 3, b.z, P.noise, 'bomb');
      }
      const c = b.cloud;
      c.t += dt;
      if (b.phase === 'fog' && b.t >= P.last) { b.phase = 'fade'; b.t = 0; }
      if (b.phase === 'fade' && b.t >= P.fade) { c.alive = false; clouds.splice(clouds.indexOf(c), 1); bombs.splice(i, 1); for (const e of enemies) if (e.fog && e.fog.c === c) release(e); continue; }
      c.k = b.phase === 'fog' ? Math.min(1, 0.4 + c.t / 2.5) : 1 - b.t / P.fade;      // how thick: thickening at first, thinning at the end
      spread(c);
      if (b.phase === 'fog' && (b.hissT -= dt) <= 0) { b.hissT = P.hiss; Snd.at('fog', b.x, b.y + 3, b.z, 0.6 + 0.4 * c.k); if (Math.random() < 0.5) puff(b.x, b.y + 3.2, b.z, 2, [0.8, 0.85, 0.75], 10, 0.6, -15, 0.6); }
      if ((c.tickT -= dt) <= 0) { c.tickT = P.tick; look(c); }
      if (c.done && !c.flushed) flush(c);
      puffs(c, dt);
    }
    // the player in the fog: no harm, but he coughs
    let ch = false;
    for (const c of clouds) if (where(c, p.x, p.y + EYE, p.z) === 1) { ch = true; break; }
    B.choking = ch;
    if (!ch) coughT = Math.max(coughT, 0.6);
    else if ((coughT -= dt) <= 0) { coughT = P.cough[0] + Math.random() * (P.cough[1] - P.cough[0]); Snd.ui('cough', 0.8, 0.9 + Math.random() * 0.2); fire('noise', p.x, p.y + EYE, p.z, P.coughNoise, 'cough'); }
  });
  on('draw', () => {
    if (!window.KitC) return;
    for (const b of bombs) KitC.can(b.x, b.y, b.z, b.yaw, 0);
    for (const c of clouds) for (const f of c.puffs) {
      if (f.t >= f.life || !f.s1) continue;
      const u = f.t / f.life;
      KitC.puff(f.x, f.y, f.z, f.s0 + (f.s1 - f.s0) * u, P.alpha * c.k * Math.sin(Math.PI * u));
    }
  });
  on('reset', () => { bombs.length = 0; clouds.length = 0; B.choking = false; coughT = 0; });

  window.BugBomb = B;
})();
