'use strict';
// Tiny Bug Hunter — the Megaroach's end fight: the boss of the Gamer's Den (levels/den.js), at the end of the Hunt; only in a level
// with L.megaroach (in the other houses the Megaroach is one of js/prowler.js's four big ones, and dies in its lair like the rest).
// All Hunt long it is js/prowler.js's big one (kind 'megaroach', undying here: brought down it only runs home to heal). When the last
// nest is gone this file takes it over (or, with ?stalker=off, makes it fresh): it bursts out of the trash at L.megaroach.from and
// the Hunt is not won until it is dead (it holds the win through MODES.hunt.holds, js/modes.js).
// The fight: its shell turns shots (tune.armor). It walks at him, stops, hisses, and charges in a straight line. A charge that
// ends against something it cannot climb (a wall, the desk, the fridge: anything over tune.climb above its feet), or a rocket
// blast, throws it onto its back for a few seconds: then its belly takes tune.belly times the damage. Under half its life it
// rages: faster, it calls roaches out of the piles, and it flies: up, across the room, and down at him; a dive that hits a
// side throws it on its back too. It also flies at him when he stays up high out of its reach.
// The level says (all optional): L.megaroach = { from: {x, y, z}: where it comes out; piles: [[x, y, z], ...]: where its roaches come from }
// For the model (MODELS.megaroach, js/models-insects.js): bug.wings 0..1 while it flies; on its back: up [0, -1, 0], ground false.
// The same moves serve the roaming Megaroach everywhere (Greg 12-16: "pretty cool behavior to have all the time"): when js/prowler.js's
// big one is at him on a floor it calls Megaroach.brawl(bug), and for a while it fights as here (track, hiss, charge, flip, and, hurt
// twice or with him up out of its reach, fly), on its own grid round that floor (bug.mr.roam: no rage calls, no HUD bar); then
// js/prowler.js takes it back (Prowler.unbrawl) and it is a stalker again: it roams, loses him, runs home hurt and dies in its lair.
(function () {
  const T = {
    armor: 0.12, belly: 1.5, most: 60,            // its shell lets this much of a hit through; on its back its belly takes this many times; no one hit takes more than most
    walk: [40, 50], charge: [190, 230],           // cm/s, calm and in a rage (times D.espd)
    see: 380, track: [1.4, 2.6],                  // it charges when he is within see and in sight, after tracking him this many seconds (random between)
    wind: [0.9, 0.6], run: 1.8, cool: 0.8,        // s it hisses before a charge (calm, rage), the longest a charge lasts, s it stands after one that hit nothing
    climb: 9, fast: 0.2,                          // what it walks up onto (cm over its feet); a charge this many seconds old flips it against anything taller
    flipped: [4.2, 3.2], right: 0.6,              // s on its back (calm, rage), s it takes to get back onto its feet
    knock: [150, 70], ram: 2,                     // how hard a charge (or a dive) throws him, out and up; hearts it costs him
    fly: { up: 70, speed: 120, dive: 210, time: 2.6, high: 24, wait: 9, camp: 4, daze: 0.9 },      // flight: cm/s up, across, diving; s across at most; cm over his head; s between flights in a rage; s up high before it comes for him; s dazed after
    call: { n: [3, 5], every: 18, most: 10 },     // roaches called out of the piles in a rage: how many at a time, s apart, the most of them alive at once
    late: 1.5, win: 3,                            // s after the last nest before it comes out; s after it dies before the Hunt is won
    roam: 220                                     // roaming (js/prowler.js): how far round where it is its grid of the floor reaches
  };
  const MR = window.Megaroach = { tune: T, boss: null, armed: false, doneT: 0, startT: 0, kids: [], grid: null };
  const OUT = 0, TRACK = 1, WIND = 2, CHARGE = 3, FLIP = 4, RIGHT = 5, RISE = 6, FLY = 7, DIVE = 8, DAZE = 9;
  const NAMES = ['out', 'track', 'wind', 'charge', 'flip', 'right', 'rise', 'fly', 'dive', 'daze'];
  MR.st = e => e && e.mr ? NAMES[e.mr.st] : null;
  const snd = (name, e, vol, pitch) => { if (!window.Snd || !Snd.at) return; const m = mid(e); Snd.at(name, m[0], m[1], m[2], vol, pitch); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const hunt = () => typeof MODES !== 'undefined' && GAME === MODES.hunt;

  // ---- holding the Hunt's win until it is dead ----
  MR.held = () => hunt() && MR.armed && !(MR.doneT && time - MR.doneT >= T.win);
  if (MODES.hunt && MODES.hunt.holds) MODES.hunt.holds.push(MR.held);

  on('start', () => {
    MR.boss = null; MR.doneT = 0; MR.kids = []; MR.lastT = 0; MR.sawNest = false; MR.hinted = MR.flipSaid = MR.brawlSaid = false;
    MR.armed = hunt() && !!L.megaroach;      // (only a level that has a place for it: in the other houses the Megaroach is one more big one, and dies in its lair)
  });
  on('reset', () => { MR.boss = null; MR.armed = false; MR.doneT = 0; MR.kids = []; MR.grid = null; });

  // ---- where it may stand: a box r wide and h tall at (x, y, z) that is in nothing (and, with floor, on something under its middle) ----
  function free(x, y, z, r, h, floor) {
    const q = { x, y, z, r, h };
    for (const b of touching(q)) if (overlap(q, b)) return false;
    return !floor || !!pointSolid(x, y - 0.5, z);
  }
  function spot(x, y, z, r, h) {
    for (let d = 0; d <= 120; d += 6) for (let k = 0; k < (d ? 12 : 1); k++) {
      const o = k / 12 * Math.PI * 2, px = x + Math.cos(o) * d, pz = z + Math.sin(o) * d;
      for (const dy of [0, 4, -4, 10]) if (free(px, y + dy, pz, r, h, true)) return [px, y + dy, pz];
    }
    return [x, y, z];
  }

  // ---- its way about the room: a grid of the floor where its body fits (made once, when it comes out), and a flood from him ----
  // G.ok[i]: the height it stands at on cell i (NaN: it does not fit); G.d[i]: steps from the cell nearest him (made again every G.every s)
  const CELL = 8;
  const floorY = e => e && e.mr && e.mr.floor !== undefined ? e.mr.floor : L.megaroach && L.megaroach.from ? L.megaroach.from.y : 0;      // the floor it fights on
  // (lazy: made a few rows a frame, by fill(G, rows) from way(), so that a roaming brawl does not stall the frame it starts in)
  function grid(cx, cz, r, h, y0, span, lazy) {
    const rooms = L.rooms && L.rooms.length ? L.rooms : [[cx - 300, 0, cz - 300, cx + 300, 250, cz + 300]];
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (const q of rooms) { x0 = Math.min(x0, q[0]); z0 = Math.min(z0, q[2]); x1 = Math.max(x1, q[3]); z1 = Math.max(z1, q[5]); }
    x0 = Math.max(x0, cx - span); z0 = Math.max(z0, cz - span); x1 = Math.min(x1, cx + span); z1 = Math.min(z1, cz + span);      // (a big house: the part round where it comes out)
    const nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), ok = new Float32Array(nx * nz).fill(NaN);
    const G = { x0, z0, nx, nz, ok, d: new Int32Array(nx * nz), t: -99, y0, r, h, rows: 0 };
    fill(G, lazy ? 0 : nz);
    return G;
  }
  function fill(G, n) {
    const { x0, z0, nx, ok, y0, r, h } = G;
    for (const end = Math.min(G.nz, G.rows + n); G.rows < end; G.rows++) for (let i = 0, j = G.rows; i < nx; i++) {
      const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL, q = { x, y: y0 - 1, z, r, h: T.climb + 1.5 };
      let top = y0;
      for (const b of touching(q)) if (overlap(q, b) && b.y1 <= y0 + T.climb + 0.5 && b.y1 > top) top = b.y1;
      if (free(x, top + 0.05, z, r, h, true)) ok[j * nx + i] = top;
    }
  }
  const cellOf = (G, x, z) => { const i = Math.floor((x - G.x0) / CELL), j = Math.floor((z - G.z0) / CELL); return i < 0 || j < 0 || i >= G.nx || j >= G.nz ? -1 : j * G.nx + i; };
  function flood(G) {
    const { nx, nz, ok, d } = G, Q = [];
    d.fill(-1);
    // from the cells nearest him that it fits on (he may be up on something: then the floor round it)
    const pi = Math.floor((p.x - G.x0) / CELL), pj = Math.floor((p.z - G.z0) / CELL);
    for (let rr = 0; rr < 12 && !Q.length; rr++) for (let j = pj - rr; j <= pj + rr; j++) for (let i = pi - rr; i <= pi + rr; i++) {
      if (i < 0 || j < 0 || i >= nx || j >= nz || (Math.abs(i - pi) !== rr && Math.abs(j - pj) !== rr)) continue;
      const k = j * nx + i; if (ok[k] === ok[k] && d[k] < 0) { d[k] = 0; Q.push(k); }
    }
    for (let h = 0; h < Q.length; h++) {
      const k = Q[h], i = k % nx, j = (k / nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const a = i + di, b = j + dj; if ((!di && !dj) || a < 0 || b < 0 || a >= nx || b >= nz) continue;
        const n = b * nx + a;
        if (d[n] >= 0 || ok[n] !== ok[n] || Math.abs(ok[n] - ok[k]) > T.climb) continue;
        if (di && dj && (ok[j * nx + a] !== ok[j * nx + a] || ok[b * nx + i] !== ok[b * nx + i])) continue;      // (no cutting a corner)
        d[n] = d[k] + 1; Q.push(n);
      }
    }
    G.t = time;
  }
  // the way to go from where it is: towards the neighbouring cell nearest him; straight at him when he is near (or it is off the grid)
  function way(e) {
    const G = e.mr && e.mr.G || MR.grid, toP = [p.x - e.x, p.z - e.z];
    if (!G) return toP;
    if (G.rows < G.nz) { fill(G, 3); return toP; }        // (still being made: straight at him meanwhile)
    if (time - G.t > 0.4) flood(G);
    const k = cellOf(G, e.x, e.z);
    if (k < 0 || G.d[k] < 0 || G.d[k] <= 2) return toP;
    const i = k % G.nx, j = (k / G.nx) | 0;
    let best = -1, bd = G.d[k];
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= G.nx || b >= G.nz) continue;
      const n = b * G.nx + a, v = G.d[n];
      if (v >= 0 && v + (Math.abs(di) + Math.abs(dj)) * 0.01 < bd) { bd = v; best = n; }
    }
    if (best < 0) return toP;
    return [G.x0 + (best % G.nx + 0.5) * CELL - e.x, G.z0 + (((best / G.nx) | 0) + 0.5) * CELL - e.z];
  }
  MR.way = way;

  // ---- the end fight begins ----
  function begin() {
    const PR = window.Prowler, G = L.megaroach || {};
    let e = PR && PR.bug && PR.bug.type === 'megaroach' && !PR.bug.dead ? PR.bug : null;
    const from = G.from || (e ? { x: e.x, y: e.y, z: e.z } : L.spawn);
    if (e) {
      PR.bug = null; PR.lair = null; PR.husks = []; PR.drips = [];      // (js/prowler.js lets it go: no more lair, floors, trail or bar)
      if (e.glued) { e.glued = null; e.noTouch = e.noTouch0; }
    } else e = spawn('megaroach', from.x, from.y, from.z, {});
    const r = e.r, h = e.h, s = spot(from.x, from.y, from.z, r, h);
    Object.assign(e, { brain: 'megaroach', prowler: true, boss: false, mood: 'fight', onDmg, tear: 2.5, nv: null, segs: null, segR: SEGR, trail: null, fwd: undefined, up: undefined,
      ground: true, vy: 0, wings: 0, noTouch: true, brawl: false, brain0: null, x: s[0], y: s[1] - h, z: s[2], hp: Math.ceil(DEFS.megaroach.hp * D.ehp), stay: 600 });
    e.maxhp = e.hp; delete e.ai;
    e.yaw = Math.atan2(p.x - e.x, -(p.z - e.z));
    e.mr = { st: OUT, t: 1.4, fy: s[1], hi: 0, flyCd: 2, callCd: 1, rage: false, stuck: 0, side: 0, sideT: 0, run: 0, dx: 0, dz: 0, cd: 0 };
    MR.boss = e;
    try { MR.grid = grid(s[0], s[2], r, h, floorY(), 400); } catch (err) { oops('megaroach grid', err); MR.grid = null; }
    const m = [s[0], s[1] + 6, s[2]];
    puff(m[0], m[1], m[2], 40, [0.45, 0.4, 0.32], 70, 1, 120, 1.2); puff(m[0], m[1], m[2], 20, [0.2, 0.12, 0.08], 50, 0.8, 120, 0.9);
    snd('screech', e, 1, 0.35); snd('crunch', e, 1, 0.5);
    shake = Math.max(shake, 0.35);
    say('THE MEGAROACH', 'The trash is moving. Its shell turns your shots: dodge its charge so it slams into something big, or hit it with a rocket. On its back, shoot its belly.', 7);
  }

  // ---- the roaming Megaroach (js/prowler.js) takes up these moves: on the floor it stands on, round where it is ----
  // (it stays js/prowler.js's bug: its damage, floors and wounds are that file's; a hit on its belly counts as on its weak spot)
  // its body clear of everything round where it stands, on this side of any wall: on the crawl map it may hug a wall closer than its
  // radius, and a first step from inside a wall's box would put it out on that wall's far side (core.js moveEnt). [x, z], or null
  function clear(e, fy) {
    if (free(e.x, fy + 0.05, e.z, e.r, e.h)) return [e.x, e.z];
    for (let d = 2; d <= 2 * e.r; d += 2) for (let k = 0; k < 16; k++) {
      const o = k / 16 * Math.PI * 2, cx = Math.cos(o), cz = Math.sin(o), x = e.x + cx * d, z = e.z + cz * d;
      if (free(x, fy + 0.05, z, e.r, e.h, true) && !raycast(e.x, fy + e.h / 2, e.z, cx, 0, cz, d)) return [x, z];
    }
    return null;
  }
  MR.brawl = e => {
    const fy = e.y, c = clear(e, fy);
    if (!c) return false;                  // (no room for its body here: not now)
    let G = null;
    try { G = grid(c[0], c[1], e.r, e.h, fy, T.roam, true); } catch (err) { oops('megaroach brawl grid', err); return false; }
    e.x = c[0]; e.z = c[1];                // (moved only once the brawl is sure to start)
    const up = raycast(e.x, fy + e.h, e.z, 0, 1, 0, 400);
    e.brain0 = null; e.brain = 'megaroach'; e.brawl = true;
    e.up = undefined; e.fwd = undefined; e.nv = null; e.ground = true; e.vy = 0; e.wings = 0; e.noTouch = false;
    e.yaw = Math.atan2(p.x - e.x, -(p.z - e.z));
    e.mr = { st: TRACK, t: rnd(T.track[0], T.track[1]) * 0.5, fy, floor: fy, G, ceil: up ? fy + up.t - 1 : fy + 225, roam: true, since: time,
      hi: 0, flyCd: 3, callCd: 99, rage: e.wounds >= 2, stuck: 0, side: 0, sideT: 0, run: 0, dx: 0, dz: 0, cd: 0 };
    if (!MR.brawlSaid) { MR.brawlSaid = true; say('IT CHARGES', 'Step aside as it comes: a charge into a wall or something big throws it on its back. Then hit its belly.', 5); }
    return true;
  };
  MR.flip = (e, why) => flip(e, why);
  MR.stand = e => { if (e.mr) stand(e); };
  MR.onBack = e => !!(e && e.mr && (e.mr.st === FLIP || e.mr.st === RIGHT));
  MR.calm = e => !!(e && e.mr && (e.mr.st === TRACK || e.mr.st === DAZE));      // (between moves: the brawl may end here)

  // ---- the damage it takes: its shell, its belly, a blast that throws it over ----
  function onDmg(e, d) {
    const a = e.mr, s = e.struck && e.struck[3] === time ? e.struck : null, at = s || e.blastAt, back = a && (a.st === FLIP || a.st === RIGHT);
    e.struck = null;
    if (a && e.blastAt && !back && a.st !== OUT) flip(e, 'blast');
    d = Math.min(T.most, d * (back ? T.belly : T.armor));
    e.hitT = time; if (back) e.weakT = time;
    if (at) {
      if (back) puff(at[0], at[1], at[2], 8, [0.75, 0.85, 0.35], 30, 0.5, 90, 0.5);
      else { puff(at[0], at[1], at[2], 4, [1, 0.85, 0.5], 40, 0.18, 0, 0.3); if (window.Snd && Snd.at) Snd.at('tick', at[0], at[1], at[2], 0.8, 1.6); }
    }
    if (!back && at && !MR.hinted && d > 0) { MR.hinted = true; say('ITS SHELL TURNS THAT', 'Make it charge into the desk, the fridge or a wall, or hit it with a rocket. On its back its belly is soft.', 5); }
    return d;
  }
  function flip(e, why) {
    const a = e.mr;
    if (a.st === FLIP || a.st === RIGHT) return;
    a.st = FLIP; a.t = T.flipped[a.rage ? 1 : 0];
    e.ground = false; e.wings = 0; e.noTouch = true; e.moving = false;
    e.up = [0, -1, 0]; e.fwd = [Math.sin(e.yaw), 0, -Math.cos(e.yaw)];
    a.fy = e.y; e.y = a.fy + e.h;
    snd('crunch', e, 1, 0.45); snd('screech', e, 0.9, 0.6);
    const m = mid(e); puff(m[0], m[1], m[2], 18, [0.5, 0.45, 0.4], 60, 0.6, 100, 0.9);
    shake = Math.max(shake, why === 'blast' ? 0.2 : 0.3);
    if (!MR.flipSaid) { MR.flipSaid = true; say('IT IS ON ITS BACK', 'Now: its belly!', 3); }
  }
  // set it on its feet again (from its back, or from the air)
  function stand(e) {
    const a = e.mr;
    if (e.up) { e.y = a.fy; e.up = undefined; e.fwd = undefined; }
    e.ground = true; e.wings = 0; e.noTouch = false; e.vy = 0;
  }

  // ---- calling roaches out of the piles ----
  function call(e) {
    const C = T.call, G = L.megaroach || {}, piles = G.piles || [[e.x, e.y, e.z]];
    MR.kids = MR.kids.filter(k => !k.dead);
    let n = Math.min(C.n[a_rage(e) ? 1 : 0], C.most - MR.kids.length);
    for (let i = 0; i < n * 3 && n > 0; i++) {
      const q = piles[Math.random() * piles.length | 0], ss = window.Nav && Nav.spotsNear ? Nav.spotsNear(q[0], q[1] + 4, q[2], 40, 1, { size: 1, apart: 0 }) : [];
      const s = ss[0] || { x: q[0] + rnd(-20, 20), y: q[1], z: q[2] + rnd(-20, 20) };
      let k;
      try { k = window.AI && AI.emerge ? AI.emerge('roach', s.x, s.y, s.z) : spawn('roach', s.x, s.y, s.z, {}); } catch (err) { oops('megaroach call', err); continue; }
      if (k.ai) k.ai.awake = k.ai.keen = true;
      MR.kids.push(k); n--;
      puff(s.x, s.y + 2, s.z, 8, [0.4, 0.35, 0.28], 30, 0.5, 80, 0.5);
    }
    snd('hiss', e, 1, 0.5);
  }
  const a_rage = e => e.mr && e.mr.rage;

  // ---- its brain ----
  const touchesP = e => {
    const m = mid(e), k = e.h / 2, r = p.r + e.r - 0.3;
    if (Math.abs(p.x - m[0]) < r && Math.abs(p.z - m[2]) < r && p.y < m[1] + k + 1 && p.y + p.h > m[1] - k - 1) return true;
    const q = e.segs && e.segs[0], s = p.r + (e.segR || 0);      // (its head, out in front)
    return !!q && Math.abs(p.x - q[0]) < s && Math.abs(p.z - q[2]) < s && p.y < q[1] + e.segR && p.y + p.h > q[1] - e.segR;
  };
  // the balls round its head and tail that shots and blasts hit too (its middle is its own box): [ahead, up] each, and their size
  const PARTS = [[15, 6], [-12, 6]], SEGR = 8;
  function segs(e) {
    const s = e.segs || (e.segs = PARTS.map(() => [0, 0, 0])), fx = Math.sin(e.yaw), fz = -Math.cos(e.yaw), y = e.up ? e.y - e.h : e.y;
    e.segR = SEGR;
    for (let i = 0; i < PARTS.length; i++) { const q = PARTS[i]; s[i][0] = e.x + fx * q[0]; s[i][1] = y + q[1]; s[i][2] = e.z + fz * q[0]; }
  }
  function ram(e, dx, dz) {
    if (p.inv > 0 || !touchesP(e)) return false;
    hurt(T.ram, e.x, e.z);
    if (p.inv > 0) { const l = Math.hypot(dx, dz) || 1; p.vx = dx / l * T.knock[0]; p.vz = dz / l * T.knock[0]; p.vy = T.knock[1]; p.onGround = false; }
    snd('thump', e, 1, 0.5);
    return true;
  }
  // a step along the floor: up onto anything low, and what stopped it (the box) if it could not
  function walk(e, dx, dz, dt) {
    const a = e.mr, x0 = e.x, z0 = e.z;
    a.low = false;
    const f = moveEnt(e, dx, 0, dz);
    let wall = null;
    for (const b of [f.bx, f.bz]) {
      if (!b) continue;
      if (b.y1 - e.y <= T.climb && free(e.x + (b === f.bx ? dx : 0), b.y1 + 0.05, e.z + (b === f.bz ? dz : 0), e.r, e.h)) { e.y = b.y1 + 0.05; e.x += b === f.bx ? dx : 0; e.z += b === f.bz ? dz : 0; }
      else if (b.y1 - e.y > T.climb) wall = b;
      else a.low = true;                       // (low, but no room for it on top: it stops, it does not go over)
    }
    // a hole in its floor (levels/kingdom.js): walking on that floor it does not go off the edge; it stops there as at something low
    const fy = floorY(e);
    if (e.y > fy - 2 && e.y < fy + T.climb + 1 && free(e.x, fy - 30, e.z, 2, 29)) { e.x = x0; e.z = z0; a.low = true; }
    // gravity: down onto what is under it
    e.vy = Math.max((e.vy || 0) - GRAV * dt, -300);
    const g = moveEnt(e, 0, e.vy * dt, 0);
    if (g.by && g.sy < 0) { e.vy = 0; e.ground = true; } else e.ground = false;
    a.moved = Math.hypot(e.x - x0, e.z - z0);
    return wall;
  }
  function face(e, x, z, dt, rate) {
    const want = Math.atan2(x - e.x, -(z - e.z));
    let d = want - e.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    e.yaw += clamp(d, -rate * dt, rate * dt);
    return Math.abs(d);
  }
  const sees = e => { const m = mid(e), dx = p.x - m[0], dy = p.y + 3 - m[1], dz = p.z - m[2], d = Math.hypot(dx, dy, dz); return d < T.see && !raycast(m[0], m[1], m[2], dx / d, dy / d, dz / d, d - 2); };

  BRAINS.megaroach = (e, dt) => {
    const a = e.mr;
    if (!a) return;
    const rg = a.rage ? 1 : 0, sp = D.espd || 1;
    e.yaw = e.yaw || 0;
    segs(e);
    // roaming (js/prowler.js): its rage is being hurt twice (faster, and it flies); it calls no roaches. Prowler.brawling ends the brawl.
    if (a.roam) { a.rage = e.wounds >= 2; if (window.Prowler && Prowler.brawling && !Prowler.brawling(e, dt)) return; }
    // the rage: under half its life
    else if (!a.rage && e.hp < e.maxhp / 2 && a.st !== OUT) {
      a.rage = true; a.callCd = 0.5; a.flyCd = 3;
      snd('screech', e, 1, 0.45); shake = Math.max(shake, 0.25);
      say('IT IS FURIOUS', 'It calls its young out of the trash, and it can fly.', 4);
    }
    if (a.rage && !a.roam && (a.callCd -= dt) <= 0 && a.st !== OUT) { a.callCd = T.call.every; call(e); }
    // him, up high and out of reach: it notes how long
    const up = p.y - e.y > 20 && Math.hypot(p.x - e.x, p.z - e.z) < 260;
    a.hi = up ? a.hi + dt : 0;
    a.flyCd -= dt;

    if (a.st === OUT) {                       // bursting out of the trash
      e.moving = true; face(e, p.x, p.z, dt, 2);
      e.y = Math.min(a.fy, e.y + e.h / 1.2 * dt);
      if (Math.random() < dt * 12) puff(e.x + rnd(-e.r, e.r), a.fy + 2, e.z + rnd(-e.r, e.r), 3, [0.42, 0.37, 0.3], 40, 0.5, 100, 0.6);
      if ((a.t -= dt) <= 0) { e.y = a.fy; stand(e); a.st = TRACK; a.t = rnd(T.track[0], T.track[1]) * 0.6; }
      return;
    }
    if (a.st === TRACK && e.ground && e.y < floorY(e) - 20 && !a.roam) {      // fallen through a hole in its floor (a dive, a blast): it scrambles
      const f = L.megaroach && L.megaroach.from, s = f && spot(f.x, f.y, f.z, e.r, e.h);           // back up out of sight and comes out where it first did
      if (s) { e.x = s[0]; e.y = s[1]; e.z = s[2]; e.vy = 0; a.fy = s[1]; a.t = 0.6; snd('scratch', e, 1, 0.5); puff(e.x, e.y + 6, e.z, 20, [0.45, 0.4, 0.32], 50, 0.8, 100, 0.9); }
    }
    if (a.st === TRACK) {                     // walking at him
      const w = way(e), turned = face(e, e.x + w[0], e.z + w[1], dt, 4);
      let fx = Math.sin(e.yaw), fz = -Math.cos(e.yaw);
      if (a.sideT > 0) { a.sideT -= dt; const s = a.side; [fx, fz] = [fx * 0.3 - fz * s, fz * 0.3 + fx * s]; }
      const v = T.walk[rg] * sp * (turned > 1.2 ? 0.3 : 1);
      walk(e, fx * v * dt, fz * v * dt, dt);
      e.moving = true;
      if (a.moved < v * dt * 0.25) { if ((a.stuck += dt) > 0.6) { a.stuck = 0; a.side = Math.random() < 0.5 ? 1 : -1; a.sideT = 0.8; } } else a.stuck = 0;
      ram(e, fx, fz);
      if (a.rage && a.flyCd <= 0 || a.hi > T.fly.camp) { a.st = RISE; a.t = 1.2; e.ground = false; snd('legs', e, 1, 0.4); return; }
      if ((a.t -= dt) <= 0 && sees(e)) { a.st = WIND; a.t = T.wind[rg]; snd('hiss', e, 1, 0.55); }
      return;
    }
    if (a.st === WIND) {                      // stopped, hissing, turned on him
      e.moving = false;
      face(e, p.x, p.z, dt, 5);
      walk(e, 0, 0, dt);
      if ((a.t -= dt) <= 0) { a.st = CHARGE; a.t = T.run; a.run = 0; a.dx = Math.sin(e.yaw); a.dz = -Math.cos(e.yaw); snd('screech', e, 0.8, 0.7); }
      return;
    }
    if (a.st === CHARGE) {                    // straight on, fast, whatever is in the way
      const v = T.charge[rg] * sp;
      a.run += dt;
      const wall = walk(e, a.dx * v * dt, a.dz * v * dt, dt);
      e.moving = true;
      if (Math.random() < dt * 20) puff(e.x - a.dx * e.r, e.y + 1, e.z - a.dz * e.r, 2, [0.45, 0.4, 0.34], 20, 0.4, 40, 0.5);
      ram(e, a.dx, a.dz);
      if (wall && a.run >= T.fast) { flip(e, 'wall'); return; }
      if (wall || a.low || (a.t -= dt) <= 0) { a.st = TRACK; a.t = rnd(T.track[0], T.track[1]); a.cd = T.cool; }
      return;
    }
    if (a.st === FLIP) {                      // on its back, legs going
      e.moving = false;
      // it still falls (and lies) where it was thrown: moved as if standing, then put back on its back
      e.y = a.fy; e.up = undefined;
      e.vy = Math.max((e.vy || 0) - GRAV * dt, -300);
      const g = moveEnt(e, 0, e.vy * dt, 0);
      if (g.by && g.sy < 0) e.vy = 0;
      a.fy = e.y; e.up = [0, -1, 0]; e.y = a.fy + e.h;
      if (e.y < KILLY) { e.y = a.fy = floorY(e); }
      if ((a.t -= dt) <= 0) { a.st = RIGHT; a.t = T.right; snd('scratch', e, 1, 0.5); }
      return;
    }
    if (a.st === RIGHT) {                     // rolling back onto its feet
      if ((a.t -= dt) <= 0) { stand(e); a.st = TRACK; a.t = rnd(T.track[0], T.track[1]) * 0.7; a.flyCd = Math.max(a.flyCd, a.roam ? 0 : 2); }      // (roaming and hurt twice it may take off as soon as it is up: else the short track before its next charge never lets it)
      return;
    }
    if (a.st === RISE || a.st === FLY) {      // up, and across to over his head
      const F = T.fly, top = Math.min(p.y + F.high, (!a.roam && L.megaroach && L.megaroach.ceiling) || a.ceil || 225);
      e.wings = Math.min(1, e.wings + dt * 4); e.moving = true; e.ground = false;
      face(e, p.x, p.z, dt, 3);
      const dx = p.x - e.x, dz = p.z - e.z, dh = Math.hypot(dx, dz) || 1;
      const vy = e.y < top ? F.up : 0, vh = a.st === FLY ? F.speed * sp : 0;
      const f = moveEnt(e, dx / dh * vh * dt, vy * dt, dz / dh * vh * dt);
      a.t -= dt;
      if (Math.random() < dt * 8) snd('legs', e, 0.5, 0.3);
      if (a.st === RISE && (e.y >= top - 1 || f.by || a.t <= 0)) { a.st = FLY; a.t = F.time; }
      else if (a.st === FLY && (dh < 30 || a.t <= 0)) {
        const m = mid(e), tx = p.x - m[0], ty = p.y + 2 - m[1], tz = p.z - m[2], l = Math.hypot(tx, ty, tz) || 1;
        a.st = DIVE; a.dx = tx / l; a.dy = ty / l; a.dz = tz / l; a.t = 2; snd('screech', e, 1, 0.8);
      }
      return;
    }
    if (a.st === DIVE) {                      // down at him
      const v = T.fly.dive * sp;
      const f = moveEnt(e, a.dx * v * dt, Math.min(a.dy, -0.25) * v * dt, a.dz * v * dt);
      e.moving = true;
      ram(e, a.dx, a.dz);
      a.t -= dt;
      if ((f.bx || f.bz) && Math.hypot(a.dx, a.dz) > 0.4) { stand(e); a.fy = e.y; a.flyCd = T.fly.wait; a.hi = 0; flip(e, 'wall'); return; }      // (into a side at a slant: over it goes; brushing a wall on the way down, nothing)
      if ((f.by && f.sy < 0) || a.t <= 0) {
        stand(e); a.st = DAZE; a.t = T.fly.daze; a.flyCd = T.fly.wait; a.hi = 0;
        snd('thump', e, 1, 0.4); shake = Math.max(shake, 0.15);
        puff(e.x, e.y + 1, e.z, 16, [0.45, 0.4, 0.34], 50, 0.6, 80, 0.8);
      }
      return;
    }
    if (a.st === DAZE) {                      // come down hard: a moment before it moves
      e.moving = false; walk(e, 0, 0, dt);
      if ((a.t -= dt) <= 0) { a.st = TRACK; a.t = rnd(T.track[0], T.track[1]); }
    }
  };

  // ---- every frame: when the last nest is gone, it comes ----
  on('update', dt => {
    if (!MR.armed || !hunt() || state !== 'play') return;
    const e = MR.boss;
    if (e) { if (e.y < KILLY && !e.dead) { const s = spot(e.x, 0, e.z, e.r, e.h); e.x = s[0]; e.y = s[1]; e.z = s[2]; e.vy = 0; } return; }
    if (MR.doneT) return;
    let nests = 0;
    for (const q of enemies) if (q.type === 'nest' && !q.dead) nests++;
    if (nests) { MR.sawNest = true; MR.lastT = 0; return; }
    if (!MR.sawNest) return;
    if ((MR.lastT += dt) < T.late) return;
    try { begin(); } catch (err) { oops('megaroach begin', err); MR.armed = false; }
  });
  on('died', e => {
    if (e !== MR.boss || e.hp > 0) return;
    MR.doneT = time; MR.boss = null;
    if (e.mr && e.up) stand(e);                  // (on its back: the death roll turns it over from its feet)
    const m = mid(e);
    puff(m[0], m[1], m[2], 160, [0.6, 0.8, 0.2], 100, 0.9, 120, 1.5); puff(m[0], m[1], m[2], 50, [0.15, 0.1, 0.07], 60, 0.8, 120, 1.1);
    snd('screech', e, 1, 0.3); shake = Math.max(shake, 0.5);
    e.wings = 0;
    say('THE MEGAROACH IS DEAD', 'The den is yours.', T.win + 1);
  });

  // ---- the HUD: its name and its life ----
  on('hud', (c, w) => {
    const e = MR.boss;
    if (!e || e.dead || state !== 'play' || !e.mr || e.mr.st === OUT) return;
    const bw = Math.min(480, w * 0.55), x = (w - bw) / 2, y = 18, f = clamp(e.hp / e.maxhp, 0, 1), back = e.mr.st === FLIP || e.mr.st === RIGHT;
    c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(x - 6, y - 4, bw + 12, 30);
    c.fillStyle = '#3a1410'; c.fillRect(x, y + 12, bw, 8);
    c.fillStyle = time - (e.weakT || -99) < 0.25 ? '#fff6a0' : e.mr.rage ? '#e0502a' : '#c8402a'; c.fillRect(x, y + 12, bw * f, 8);
    c.fillStyle = '#000'; c.fillRect(x + bw * 0.5 - 1, y + 11, 2, 10);
    c.font = 'bold 12px monospace'; c.textAlign = 'center'; c.fillStyle = back ? '#fff6a0' : '#ffcfb8';
    c.fillText('THE MEGAROACH' + (back ? '  (ON ITS BACK: SHOOT!)' : ''), w / 2, y + 8);
  });
})();
