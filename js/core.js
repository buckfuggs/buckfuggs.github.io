'use strict';
// Tiny Bug Hunter — core: settings, which mode and level, the world's boxes and what bumps into them,
// the game's state, sound, input and the menu. DEV.md has the map of files and the names other files may use.

const params = new URLSearchParams(location.search);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);

// anything that goes wrong inside a plug-in part (a hook, a model, a mode) is noted here instead of stopping the game
const ERRORS = [], oopsSeen = {};
function oops(where, e) {
  if (ERRORS.length < 100) ERRORS.push(where + ': ' + (e && e.message ? e.message : e));
  if (!oopsSeen[where]) { oopsSeen[where] = 1; console.error('[' + where + ']', e); }
}

// ================= settings =================
const S = { sens: 1, fov: 75, vol: 0.7, invert: false, raw: true, hookToggle: false, diff: 'normal', mode: 'campaign', sticks: 4, loose: false, parts: true, rumble: true, campaign: 'kitchen', house: 'house', arena: 'den', bots: 3, frags: 10, mins: 5, dmHearts: false, gfx: 'auto', fps: false, deathScene: true, killcam: true };
try { Object.assign(S, JSON.parse(localStorage.getItem('tbh-settings') || '{}')); } catch (e) {}
function saveSettings() { try { localStorage.setItem('tbh-settings', JSON.stringify(S)); } catch (e) {} }
// php: your hearts (a mode may have its own, GAME.php: the Deathmatch's 6 whatever the difficulty, and no 'one heart a hit' on Easy there). ehp/espd/aggro: bug toughness, speed, how far off they notice you. spit: time between spits. drop: chance of a heart. inv: safe time after a hit.
const DIFF = {
  easy: { php: 12, ehp: 0.7, espd: 0.8, aggro: 0.75, spit: 1.5, drop: 0.45, inv: 1.6, note: 'More hearts, slower and weaker bugs, every hit costs one heart, more hearts dropped.' },
  normal: { php: 8, ehp: 1, espd: 1, aggro: 1, spit: 1, drop: 0.25, inv: 1, note: 'The way it was built.' },
  hard: { php: 6, ehp: 1.5, espd: 1.25, aggro: 1.4, spit: 0.65, drop: 0.12, inv: 0.7, note: 'Fewer hearts, tougher and faster bugs that notice you from further off, few hearts dropped.' }
};
let D = DIFF[S.diff] || DIFF.normal;

// ================= mode and level =================
// A mode is a set of rules (MODES: campaign below, the sandbox ones in js/modes.js) played in a level (LEVELS: one file each in levels/).
// ?mode=campaign|hunt|deathmatch picks the mode, ?level=name forces a level (handy for trying a sandbox mode in the kitchen).
// The Campaign's levels in the order they are played, and the sandbox's houses: the menu picks one of each (S.campaign, S.house).
const CAMPAIGN = ['kitchen', 'garage'].filter(k => LEVELS[k]), HOUSES = ['house', 'farmhouse', 'den', 'kingdom', 'workshop'].filter(k => LEVELS[k]);
const HOUSE = HOUSES.includes(S.house) ? S.house : 'house';
// The Deathmatch's arenas: the houses with a bots' map (L.ways, levels/<name>-ways.js: js/ways.js); the menu picks one (S.arena).
const ARENAS = ['den', 'kingdom', 'workshop', 'kitchen', 'worksite'].filter(k => LEVELS[k] && LEVELS[k].ways), ARENA = ARENAS.includes(S.arena) ? S.arena : 'den';
const MODE_LEVEL = { campaign: CAMPAIGN.includes(S.campaign) ? S.campaign : 'kitchen', hunt: HOUSE, deathmatch: ARENA };
const MODE = MODE_LEVEL[params.get('mode')] ? params.get('mode') : MODE_LEVEL[S.mode] ? S.mode : 'campaign';
const LEVELNAME = LEVELS[params.get('level')] ? params.get('level') : LEVELS[MODE_LEVEL[MODE]] ? MODE_LEVEL[MODE] : 'kitchen';
const L = LEVELS[LEVELNAME];
const GRAV = 160, JUMP = 67, SPEED = 55, RANGE = 120, LEDGE = 3.5;      // LEDGE: in the air after a jump, a ledge this far over the feet is still got onto
let EYE = 5.2;      // his eyes over his feet: 5.2 standing, lower crouched (js/player.js's MOVE moves it; reset() stands him up)
const KILLY = L.killY === undefined ? -50 : L.killY;      // fall below this and you are gone

// plug-in points, filled by the other files
const MODES = {};        // name -> rules of a mode
const BRAINS = {};       // name -> function (bug, dt): thinking for bugs spawned with { brain: name }
const MODELS = {};       // bug type -> { draw(bug) }: how a bug looks (without one it is drawn from boxes)
const VIEWMODELS = {};   // weapon key -> { draw(ctx) }: the weapon in your hand
const PICKMODELS = {};   // pickup kind -> { draw(pickup, y, spin) }
const HOOKS = { reset: [], update: [], draw: [], hud: [], lens: [], world: [], light: [], died: [], noise: [], hit: [], dry: [], start: [], knock: [], fall: [], wound: [] };
// on('update', dt => ...) and so on:
//   reset   the level is starting over (before the mode puts its bugs and pickups in)
//   start   the mode has put its bugs and pickups in: the game is laid out
//   update  once a frame while the game runs, after the player and the bugs have moved (dt in seconds)
//   draw    once a frame, after the bugs are drawn: add your own R.box / R.mesh calls
//   hud     (ctx2d, width, height) after the HUD is drawn
//   lens    (ctx2d, width, height) before the HUD is drawn: something over the whole view that the HUD stays on top of (a scope)
//   world   (box [x0,y0,z0,x1,y1,z1]) the boxes inside this space changed (something was cut)
//   light   the lightmap has arrived: R.lightAt gives real answers from now on
//   died    (bug) a bug was killed and is about to leave the list
//   hit     (bug, damage) a bug was hurt: dmgEnemy has just taken the damage off (bug.hp <= 0: this was the killing blow)
//   noise   (x, y, z, loud 0..1, what) something made a noise there: a shot, a blast, the cutter. what: his own noises say which (a weapon's key,
//           'bang' 'launch' 'mortar' 'pin' 'stomp' 'cough' 'clutter' 'underfoot'; else undefined): js/stealth.js T.reach, how far each carries
//   dry     (weapon key) the trigger was pulled with no ammo left for it (see spend)
//   knock   (x, y, z) a punch landed on a wall, floor or piece of furniture there
//   fall    (cm, hearts) he landed from a drop that hurt (js/player.js: FALL)
//   wound   (bug) the big one was brought down far enough to run for its lair, or again there (js/prowler.js)
function on(name, fn) { HOOKS[name].push(fn); }
function fire(name, a, b, c, d, f) { const h = HOOKS[name]; for (let i = 0; i < h.length; i++) { try { h[i](a, b, c, d, f); } catch (e) { oops('hook ' + name + ' #' + i, e); } } }
// The optional parts. Each of these files adds to its own object here (Object.assign(Nav, {...})), so a part that is
// missing or broken leaves the rest running: before calling into another part, check the function is there.
const Rig = {};                  // js/rig.js: legs that step, body frames
const Nav = {};                  // js/nav.js: where bugs can crawl and how to get to the player
const AI = {};                   // js/ai.js: the sandbox bugs' thinking
const Carve = {};                // js/carve.js: cutting holes in the world
const Snd = {                    // js/audio.js: sound. These three do nothing until that file fills them in.
  at(name, x, y, z, vol) {},     // a one-off sound at a place in the world
  ui(name, vol) {},              // a one-off sound that is not in the world
  hold(name, vol) {}             // a steady sound not in the world, kept going while it is asked for again and again (vol 0: let go)
};
const Pad = {};                  // js/pad.js: a game controller. Pad.inUse: played from it, the game runs without the pointer lock
// js/touch.js: a touch screen (a phone). Touch.inUse: played from it, the game runs without the pointer lock. Touch.phone: no mouse
// at all (js/render.js draws fewer pixels there)
const Touch = { phone: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches };

// ================= the world's boxes =================
// L.boxes is everything drawn; solids is everything you can bump into (all but material 'D').
// A box: { x0,y0,z0, x1,y1,z1, mat, color: [r,g,b], pat, cut, launch, bi, src, seq }
//   mat  'W' grippy (gloves and hook hold), 'S' slick, 'H' hot, 'D' looks only
//   cut  what the cutter makes of it: 0 or missing nothing, 1 soft (drywall, cardboard), 2 hard and slow (wood)
//   bi   its number in the level as baked: the lightmap is looked up by it (-1: never baked)
//   src  on a piece left over after a cut: the whole baked box it came from
//   planes  a slope (a ramp, a leaning board, the roof): [[nx, ny, nz, d], ...], each n a unit vector pointing out of the solid. The
//        solid is only the part of the box where n.p <= d for every one. Never on a box that can be cut. slopePlane() makes one.
//   pj   (set here) on a box with planes: its first plane's number among all the planes of the level as baked (the lightmap's charts)
// To change the world while the game runs use addBox / removeBox, then R.rebuildWorld() and fire('world', [..]). Change a box's
// corners or looks only while it is out of the world (removeBox, change it, addBox: js/secrets.js's movers).
const solids = [], GC = 32, grid = new Map();
const gkey = (ix, iy, iz) => (ix + 512) + (iy + 512) * 1024 + (iz + 512) * 1048576;
function gridCells(b, fn) {
  const x1 = Math.floor(b.x1 / GC), y1 = Math.floor(b.y1 / GC), z1 = Math.floor(b.z1 / GC);
  for (let ix = Math.floor(b.x0 / GC); ix <= x1; ix++) for (let iy = Math.floor(b.y0 / GC); iy <= y1; iy++) for (let iz = Math.floor(b.z0 / GC); iz <= z1; iz++) fn(gkey(ix, iy, iz));
}
// The boxes added or taken out since the renderer last caught up: box -> true (in the world now) or false (taken out). R.rebuildWorld()
// (js/render.js) reads it, re-makes only the chunks of the world those boxes were in or are in now, and empties it.
const boxChanged = new Map();
let seqN = 0;
function addBox(b, listed) {
  b.seq = seqN++; if (b.bi === undefined) b.bi = -1;
  if (!listed) L.boxes.push(b);
  if (b.mat !== 'D') { solids.push(b); gridCells(b, k => { let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(b); }); }
  boxChanged.set(b, true);
  return b;
}
function removeBox(b) {
  let i = L.boxes.indexOf(b); if (i >= 0) { L.boxes.splice(i, 1); boxChanged.set(b, false); }
  i = solids.indexOf(b);
  if (i >= 0) { solids.splice(i, 1); gridCells(b, k => { const a = grid.get(k), j = a ? a.indexOf(b) : -1; if (j >= 0) a.splice(j, 1); }); }
}
{ let pj = 0; L.boxes.forEach((b, i) => { b.bi = i; if (b.planes) { b.pj = pj; pj += b.planes.length; } addBox(b, true); }); }

// boxes that may touch this space. nearQ hands back one shared list: finish with it before asking again. near() gives a copy.
// (The list is written over by index and cut to length at the end: emptying it with length = 0 and pushing makes V8 throw its
// storage away and make new storage every call, a good share of the garbage a frame made.)
let qstamp = 0;
const qout = [];
function nearQ(x0, y0, z0, x1, y1, z1) {
  qstamp++; let n = 0;
  const ix1 = Math.floor(x1 / GC), iy1 = Math.floor(y1 / GC), iz1 = Math.floor(z1 / GC);
  for (let ix = Math.floor(x0 / GC); ix <= ix1; ix++) for (let iy = Math.floor(y0 / GC); iy <= iy1; iy++) for (let iz = Math.floor(z0 / GC); iz <= iz1; iz++) {
    const a = grid.get(gkey(ix, iy, iz));
    if (a) for (let i = 0; i < a.length; i++) { const b = a[i]; if (b.q !== qstamp) { b.q = qstamp; qout[n++] = b; } }
  }
  qout.length = n;
  return qout;
}
const near = (x0, y0, z0, x1, y1, z1) => nearQ(x0, y0, z0, x1, y1, z1).slice();

// ---- slopes: a box with planes ----
// a plane for a slope: MeshKit.slope (js/meshkit.js says how), which the level files use too
const slopePlane = (a, u0, y0, u1, y1, below) => MeshKit.slope(a, u0, y0, u1, y1, below);
// the least n.p over a space
const minDot = (n, x0, y0, z0, x1, y1, z1) => (n[0] > 0 ? n[0] * x0 : n[0] * x1) + (n[1] > 0 ? n[1] * y0 : n[1] * y1) + (n[2] > 0 ? n[2] * z0 : n[2] * z1);
// does a space whose box overlaps b's box reach into b's solid (its planes)?
function spaceIn(b, x0, y0, z0, x1, y1, z1) {
  const P = b.planes; if (!P) return true;
  for (let i = 0; i < P.length; i++) if (minDot(P[i], x0, y0, z0, x1, y1, z1) >= P[i][3] - 1e-6) return false;
  return true;
}
function inPlanes(b, x, y, z) { const P = b.planes; if (P) for (let i = 0; i < P.length; i++) { const n = P[i]; if (n[0] * x + n[1] * y + n[2] * z >= n[3]) return false; } return true; }
// the height of b's top over (x, z): its box's top, or lower where a plane facing up slopes across it (a plane facing down, as a
// wall's top cut off under the roof, is not counted: there it gives the box's top)
function topAt(b, x, z) {
  let y = b.y1; const P = b.planes;
  if (P) for (let i = 0; i < P.length; i++) { const n = P[i]; if (n[1] > 0.05) y = Math.min(y, (n[3] - n[0] * x - n[2] * z) / n[1]); }
  return y;
}
// where a ray (o, unit d) first meets b's solid, if before max: 0 if it starts inside, else Infinity
// (RB: for each axis a, b's low side, its high side, the ray's start and its way at 4a .. 4a+3: written into for each call, not
// four new arrays a call, as this is called for every box along every ray and the crawl map's every probe)
const RB = new Float64Array(12);
function rayBox(b, ox, oy, oz, dx, dy, dz, max) {
  let t0 = 0, t1 = max;
  const r = RB;
  r[0] = b.x0; r[1] = b.x1; r[2] = ox; r[3] = dx; r[4] = b.y0; r[5] = b.y1; r[6] = oy; r[7] = dy; r[8] = b.z0; r[9] = b.z1; r[10] = oz; r[11] = dz;
  for (let k = 0; k < 12; k += 4) {
    const lo = r[k], hi = r[k + 1], o = r[k + 2], d = r[k + 3];
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return Infinity; continue; }
    let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return Infinity;
  }
  const P = b.planes;
  if (P) for (let i = 0; i < P.length; i++) {
    const n = P[i], dn = n[0] * dx + n[1] * dy + n[2] * dz, on = n[3] - (n[0] * ox + n[1] * oy + n[2] * oz);
    if (Math.abs(dn) < 1e-9) { if (on < 0) return Infinity; continue; }
    const t = on / dn; if (dn < 0) { if (t > t0) t0 = t; } else if (t < t1) t1 = t;
    if (t0 > t1) return Infinity;
  }
  return t0;
}
// how far back e has to go along axis a (it was moving that way, sg +1 or -1) to be clear of b
function pushOut(e, b, a, sg) {
  let s = a === 0 ? (sg > 0 ? e.x + e.r - b.x0 : b.x1 - e.x + e.r) : a === 1 ? (sg > 0 ? e.y + e.h - b.y0 : b.y1 - e.y) : (sg > 0 ? e.z + e.r - b.z0 : b.z1 - e.z + e.r);
  const P = b.planes;
  for (let i = 0; i < P.length; i++) {
    const n = P[i], k = -sg * n[a];
    if (k > 1e-6) { const t = (n[3] - minDot(n, e.x - e.r, e.y, e.z - e.r, e.x + e.r, e.y + e.h, e.z + e.r)) / k; if (t < s) s = Math.max(0, t); }
  }
  return s;
}
function overlap(e, b, ox = 0, oz = 0) {
  return e.x + ox - e.r < b.x1 && e.x + ox + e.r > b.x0 && e.y < b.y1 && e.y + e.h > b.y0 && e.z + oz - e.r < b.z1 && e.z + oz + e.r > b.z0 &&
    (!b.planes || spaceIn(b, e.x + ox - e.r, e.y, e.z + oz - e.r, e.x + ox + e.r, e.y + e.h, e.z + oz + e.r));
}
const bySeq = (a, b) => a.seq - b.seq;
// the boxes that may touch e, in the order they were added (by seq: the same order every time). A short list is put in order in place
// (sort makes a copy each call, and this is called for every move of everything); a long one by sort
function touching(e) {
  const q = nearQ(e.x - e.r, e.y, e.z - e.r, e.x + e.r, e.y + e.h, e.z + e.r), n = q.length;
  if (n > 24) q.sort(bySeq);
  else for (let i = 1; i < n; i++) { const b = q[i], s = b.seq; let j = i - 1; while (j >= 0 && q[j].seq > s) { q[j + 1] = q[j]; j--; } q[j + 1] = b; }
  return q;
}
// move an entity (x,z centre, y bottom, half-width r, height h) one axis at a time, stopping at boxes
function moveEnt(e, dx, dy, dz) {
  const f = { bx: null, sx: 0, bz: null, sz: 0, by: null, sy: 0 };
  if (dx) { e.x += dx; for (const b of touching(e)) if (overlap(e, b)) { e.x = b.planes ? e.x - (dx > 0 ? 1 : -1) * pushOut(e, b, 0, dx > 0 ? 1 : -1) : dx > 0 ? b.x0 - e.r : b.x1 + e.r; f.bx = b; f.sx = dx > 0 ? 1 : -1; } }
  if (dz) { e.z += dz; for (const b of touching(e)) if (overlap(e, b)) { e.z = b.planes ? e.z - (dz > 0 ? 1 : -1) * pushOut(e, b, 2, dz > 0 ? 1 : -1) : dz > 0 ? b.z0 - e.r : b.z1 + e.r; f.bz = b; f.sz = dz > 0 ? 1 : -1; } }
  if (dy) { e.y += dy; for (const b of touching(e)) if (overlap(e, b)) { e.y = b.planes ? e.y - (dy > 0 ? 1 : -1) * pushOut(e, b, 1, dy > 0 ? 1 : -1) : dy > 0 ? b.y0 - e.h : b.y1; f.by = b; f.sy = dy > 0 ? 1 : -1; } }
  return f;
}
function pointSolid(x, y, z) {
  const q = nearQ(x, y, z, x, y, z);
  for (let i = 0; i < q.length; i++) { const b = q[i]; if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1 && (!b.planes || inPlanes(b, x, y, z))) return b; }
  return null;
}
// the first solid a ray meets within max: { t: distance, b: the box, ax: 0 x / 1 y / 2 z (-1 if it starts inside), s: which way that face points (+1 or -1) }
// On a slope's plane: ax and s are the axis it faces most and which way, and n its normal (only there)
function raycast(ox, oy, oz, dx, dy, dz, max) {
  let best = max, hit = null, hax = -1;
  const o = [ox, oy, oz], d = [dx, dy, dz];
  qstamp++;
  let ix = Math.floor(ox / GC), iy = Math.floor(oy / GC), iz = Math.floor(oz / GC);
  const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx ? Math.abs(GC / dx) : Infinity, tdy = dy ? Math.abs(GC / dy) : Infinity, tdz = dz ? Math.abs(GC / dz) : Infinity;
  let tmx = dx > 0 ? ((ix + 1) * GC - ox) / dx : dx < 0 ? (ix * GC - ox) / dx : Infinity;
  let tmy = dy > 0 ? ((iy + 1) * GC - oy) / dy : dy < 0 ? (iy * GC - oy) / dy : Infinity;
  let tmz = dz > 0 ? ((iz + 1) * GC - oz) / dz : dz < 0 ? (iz * GC - oz) / dz : Infinity;
  for (let guard = 0; guard < 600; guard++) {
    const cell = grid.get(gkey(ix, iy, iz));
    if (cell) for (let i = 0; i < cell.length; i++) {
      const b = cell[i]; if (b.q === qstamp) continue; b.q = qstamp;
      const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1];
      let t0 = 0, t1 = best, ok = true, ax = -1;
      for (let a = 0; a < 3 && ok; a++) {
        if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) ok = false; }
        else { let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a]; if (ta > tb) { const s = ta; ta = tb; tb = s; } if (ta > t0) { t0 = ta; ax = a; } if (tb < t1) t1 = tb; if (t0 > t1) ok = false; }
      }
      const P = b.planes;
      if (ok && P) for (let j = 0; j < P.length && ok; j++) {
        const n = P[j], dn = n[0] * dx + n[1] * dy + n[2] * dz, on = n[3] - (n[0] * ox + n[1] * oy + n[2] * oz);
        if (Math.abs(dn) < 1e-9) { if (on < 0) ok = false; continue; }
        const t = on / dn; if (dn < 0) { if (t > t0) { t0 = t; ax = 3 + j; } } else if (t < t1) t1 = t;
        if (t0 > t1) ok = false;
      }
      if (ok && (t0 < best || (t0 === best && hit && b.seq < hit.seq))) { best = t0; hit = b; hax = ax; }
    }
    const tn = Math.min(tmx, tmy, tmz);
    if (tn > best || tn > max) break;
    if (tmx <= tmy && tmx <= tmz) { ix += sx; tmx += tdx; } else if (tmy <= tmz) { iy += sy; tmy += tdy; } else { iz += sz; tmz += tdz; }
  }
  if (hit && hax >= 3) {
    const n = hit.planes[hax - 3], a = Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? 0 : Math.abs(n[1]) >= Math.abs(n[2]) ? 1 : 2;
    return { t: best, b: hit, ax: a, s: n[a] > 0 ? 1 : -1, n };
  }
  return hit ? { t: best, b: hit, ax: hax, s: hax < 0 ? 0 : d[hax] > 0 ? -1 : 1 } : null;
}

// ================= game state =================
// a weapon may carry custom(dt, ctx): then it is run every frame while it is the one in hand, instead of the built-in shooting
const WEAPONS = {
  blaster: { name: 'Zapper', cd: 0.15, color: [0.3, 1, 1] },
  scatter: { name: 'Salt Shaker', cd: 0.55, color: [1, 1, 1] },
  plasma: { name: 'Hot Sauce Launcher', cd: 0.9, color: [1, 0.3, 0.1] },
  spray: { name: 'Bug Spray', cd: 0.045, color: [0.7, 1, 0.6] }
};
// A weapon's def may also carry ammo: 'other' (it fires that weapon's ammo: the Salt Rifle shares the Salt Shaker's packets),
// and here(): false in a level where it is no use (it is not dealt there). ammoOf(k): the kind of ammo the weapon k uses.
const ammoOf = k => (WEAPONS[k] && WEAPONS[k].ammo) || k;
// A mode's own number for a gun (GAME.arms: js/deathmatch.js's table, for him and the exterminators alike): tuned('blaster', 'dmg', 1)
// is the mode's, or the 1 given where the mode has none (the Campaign, the Hunt: as they were).
const tuned = (k, f, v) => { const a = GAME.arms && GAME.arms[k]; return a && a[f] != null ? a[f] : v; };
// what a shot of `shots` does to the body it meets: its own dmg, or the mode's; the Hot Sauce's (0 of its own: the splash does it) the mode's `direct`
const shotDmg = s => s.kind === 'plasma' ? tuned('plasma', 'direct', 0) : tuned(s.kind, 'dmg', s.dmg);
// how much bigger than a body a shot of `shots` counts as hitting it: 0.8; his at an exterminator, the mode's `pad` for the gun where it has one
const shotPad = (s, bot) => bot && !s.by ? tuned(s.kind, 'pad', 0.8) : 0.8;
// does a shot that meets e at (x, y, z) going along (dx, dy, dz) hit it in the head: DEFS[type].head up, `headR` cm across from its middle line (the
// Deathmatch's exterminators have one; crouched it is as much lower). Not by where it comes in: the box it is hit by is wider than its head, and
// one from above at the chest comes in at the head's height. By the height where it gets to the head's front (or, wide of the head, passes nearest
// the middle line): the face counts from above and below, the chest from neither. One rule for his guns and for the exterminators' Pin Rifle on each other
function headHit(e, x, y, z, dx, dy, dz) {
  const d = DEFS[e.type]; if (!d || d.head === undefined) return false;
  const q = dx * dx + dz * dz, ox = e.x - x, oz = e.z - z; let u = 0;
  if (q > 1e-6 * dy * dy) u = (ox * dx + oz * dz) / q - Math.sqrt(Math.max(0, d.headR * d.headR - (ox * dz - oz * dx) ** 2 / q) / q);
  return y + dy * Math.max(0, u) >= e.y + e.h - (d.h - d.head);
}
// how far off the point is that his shot (gun k) is aimed at, along the look l from his eye: what the crosshair is on, 12 cm at the least. The
// muzzle is low and to the right of the eye, so where heads count (the mode's `head` for the gun) it is the exterminator under the crosshair,
// not the wall behind it, or a shot aimed at the head would come in under it
function aimFar(k, x, y, z, l) {
  const far = raycast(x, y, z, l[0], l[1], l[2], 600), b = tuned(k, 'head', 0) && rayBug(x, y, z, l, far ? far.t : 600, 0);
  return b && b.e.bot ? Math.max(b.t + b.e.r, 5) : far ? Math.max(far.t, 12) : 600;
}
// the damage of a shot of HIS (gun k, d) that meets e at (x, y, z) going along (dx, dy, dz): in the head (headHit) times the mode's `head` for the gun, where it has one
// (Greg 12-22). Such a hit is marked (e.headshot = time): js/kills.js shows and sounds it, js/shots.js calls out a kill by it
function headDmg(e, k, d, x, y, z, dx, dy, dz) {
  const n = tuned(k, 'head', 0); if (!n) return d;
  const h = headHit(e, x, y, z, dx, dy, dz); e.headshot = h ? time : 0;
  return h ? d * n : d;
}
// one shot of the Salt Shaker, his or an exterminator's (by): 8 grains from (mx, my, mz) along (ax, ay, az), about 81 cm of reach whatever
// their speed (270 cm/s on the average, or the mode's)
function saltShot(mx, my, mz, ax, ay, az, by) {
  const k = tuned('scatter', 'speed', 270) / 270, w = tuned('scatter', 'spread', 0.26), j = () => (Math.random() - 0.5) * w;
  for (let i = 0; i < 8; i++) { const s = (240 + Math.random() * 60) * k; shots.push({ x: mx, y: my, z: mz, vx: (ax + j()) * s, vy: (ay + j()) * s, vz: (az + j()) * s, life: 0.3 / k, dmg: 1, kind: 'scatter', g: 0, by }); }
}
// The number keys in the sandbox (12-17, with more weapons than keys): each key holds a group, and pressing it again goes to the
// next of the group the player has. The Campaign keeps keys 1-9 as the weapons in the order they came.
const SLOT = { hands: 1, swatter: 1, blaster: 2, scatter: 3, saltrifle: 3, plasma: 4, spray: 5, air: 5, vacuum: 5,
  cutter: 6, rifle: 7, rocket: 8, bomb: 8, cap: 9 };
const slotted = () => !!p.ammo;      // (the sandbox: p.ammo is null in the Campaign)
// the number key that brings the weapon k to hand
const keyOf = k => slotted() && SLOT[k] ? SLOT[k] : p.weapons.indexOf(k) + 1;
// key n pressed: the weapon it brings to hand (an index into p.weapons), or -1 for none
function slotPick(n) {
  if (!slotted()) return p.weapons[n - 1] ? n - 1 : -1;
  const ws = p.weapons, at = [];
  for (let i = 0; i < ws.length; i++) if ((SLOT[ws[i]] || 9) === n) at.push(i);
  if (!at.length) return -1;
  const j = at.indexOf(p.wi);
  return at[(j + 1) % at.length];      // (not one of them in hand: j is -1, so the first)
}
// r: half width, h: height, hp, dmg: hearts a touch costs. Other files add their own kinds here.
const DEFS = {
  roach: { r: 5, h: 5, hp: 4, dmg: 1 }, brute: { r: 9, h: 10, hp: 16, dmg: 2 }, fly: { r: 2.5, h: 3, hp: 2, dmg: 1 },
  spitter: { r: 4, h: 5, hp: 5, dmg: 1 }, larva: { r: 1.6, h: 1.8, hp: 1, dmg: 1 }, ant: { r: 1.8, h: 1.8, hp: 1, dmg: 1 },
  spider: { r: 4.5, h: 5, hp: 7, dmg: 1 }, queen: { r: 14, h: 18, hp: 80, dmg: 2 },
  // the sandbox's own kinds (no thinking of their own in js/bugs.js: js/ai.js runs them)
  centipede: { r: 4, h: 3, hp: 6, dmg: 1 }, widow: { r: 6, h: 6, hp: 12, dmg: 2 }, silverfish: { r: 2.2, h: 1.6, hp: 2, dmg: 1 }, moth: { r: 3, h: 3, hp: 2, dmg: 1 },
  nest: { r: 4.5, h: 8, hp: 24, dmg: 0 }     // an egg sac: it sits where it is put and things hatch from it (small enough for a wall cavity)
};
const BUGNAME = { roach: 'Roach', brute: 'Stag beetle', fly: 'Fly', spitter: 'Spitter beetle', larva: 'Grub', ant: 'Ant', spider: 'Wolf spider', queen: 'Roach queen',
  centipede: 'House centipede', widow: 'Black widow', silverfish: 'Silverfish', moth: 'Moth', nest: 'Egg sac' };
const PICKUP_TEXT = {
  gloves: ['SUCTION GLOVES', 'Hold SHIFT (L1) by wood to grab it. W climbs, S climbs down, A/D shuffle sideways, SPACE jumps off. Let go of SHIFT to drop.'],
  grapple: ['GRAPPLE HOOK', 'Right-click (or E) on wood to hook it and get pulled in. The ring on the crosshair shows what it can bite.'],
  jet: ['JETPACK', 'Hold SPACE in the air to fly. It refuels when you land.'],
  scatter: ['SALT SHAKER', 'Short range, wide spray. Q or 1-4 switches weapons.'],
  plasma: ['HOT SAUCE LAUNCHER', 'Lobs a slow shot with a big splash.'],
  spray: ['BUG SPRAY', 'Hold the trigger. Short reach, melts anything close.']
};
const PICK_COLOR = { blaster: [0.3, 1, 1], gloves: [0.2, 0.85, 0.4], grapple: [0.9, 0.88, 0.75], jet: [0.95, 0.6, 0.1], scatter: [1, 1, 1], plasma: [1, 0.3, 0.1], spray: [0.7, 1, 0.6], health: [1, 0.25, 0.4], crumb: [1, 0.85, 0.35] };

// state: 'title' (menu before the first play), 'play', 'win', 'over' (lost, in modes where you can lose)
let p, enemies, shots, spits, parts, pickups, msg, hint, state = 'title', time = 0, queen = null, shake = 0, aimHit = null, locked = false, crumbTotal = 0;
let corpses = [];      // bugs just killed, lying there a few seconds (only kinds whose model sets corpse: seconds)
const K = {}, J = {};     // K: keys held now. J: keys that went down this frame.

// A bug. x,y,z is where its feet are: for the old box bugs that is the bottom middle, always upright.
// A bug that walks on walls and ceilings also carries up: [x,y,z], the way its back points (away from the surface),
// and may carry fwd: [x,y,z], the way it faces. mid(bug) is the middle of its body either way.
function spawn(type, x, y, z, o) {
  const d = DEFS[type], hp = Math.ceil(d.hp * D.ehp);
  const e = { type, r: d.r, h: d.h, hp, maxhp: hp, dmg: d.dmg, x, y, z, vx: 0, vy: 0, vz: 0, yaw: Math.random() * 6.28, t: Math.random() * 10, flash: 0, cd: 1 + Math.random() * 2, cd2: 4, turn: 0, leap: 0, lvx: 0, lvz: 0, hx: x, hy: y, hz: z };
  if (o) Object.assign(e, o);
  enemies.push(e);
  return e;
}
const MID = [0, 0, 0];
// the middle of a bug's body. One shared array comes back: use the numbers before calling again.
// the first live bug a ray meets within max: { e, t } (t: cm along the ray), or null. d is a unit vector. A bug's body is a box
// round mid(bug), pad bigger every way than r wide and h tall standing, or on a wall or ceiling as wide every way as the larger of the two.
// Ammo (js/ammo.js, sandbox only): may the weapon `k` fire, at a cost of n (1)? Takes it off p.ammo[ammoOf(k)] if so. A weapon
// with no count (fists, cutter), or no ammo in this game (p.ammo null: the Campaign), always may. Out: 'dry', and a pause.
function spend(k, n) {
  const a = p.ammo; n = n || 1; k = ammoOf(k);
  if (!a || !(k in a)) return true;
  if (a[k] >= n) { a[k] -= n; return true; }
  p.fireCd = Math.max(p.fireCd, 0.35); p.dryT = time; fire('dry', k);
  return false;
}
// A long bug (js/prowler.js) also carries segs: [[x, y, z], ...], the middles of the lengths of its body, each a box segR every way;
// rayBug, the shots and blasts hit those too. A bug hit by a ray, a shot or a blast gets struck = [x, y, z, time]: where it was hit.
// skip: a bug the ray passes through (the Deathmatch's exterminator firing it: js/bots.js); botPad: pad for an exterminator, where it is another
function rayBug(ox, oy, oz, d, max, pad, skip, botPad) {
  let best = null, bt = max;
  const o = [ox, oy, oz], lo = [0, 0, 0], hi = [0, 0, 0];
  const cut = () => {
    let t0 = 0, t1 = bt;
    for (let a = 0; a < 3 && t0 <= t1; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) t1 = -1; continue; }
      let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a]; if (ta > tb) { const s = ta; ta = tb; tb = s; }
      if (ta > t0) t0 = ta; if (tb < t1) t1 = tb;
    }
    return t0 <= t1 ? t0 : Infinity;
  };
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i]; if (e.dead || e === skip) continue;
    const q = e.bot && botPad !== undefined ? botPad : pad, m = mid(e), w = (e.up ? Math.max(e.r, e.h / 2) : e.r) + q, h = (e.up ? w - q : e.h / 2) + q;
    lo[0] = m[0] - w; lo[1] = m[1] - h; lo[2] = m[2] - w; hi[0] = m[0] + w; hi[1] = m[1] + h; hi[2] = m[2] + w;
    let t = cut();
    if (e.segs) for (const q of e.segs) {
      const k = e.segR + pad;
      lo[0] = q[0] - k; lo[1] = q[1] - k; lo[2] = q[2] - k; hi[0] = q[0] + k; hi[1] = q[1] + k; hi[2] = q[2] + k;
      const u = cut(); if (u < t) t = u;
    }
    if (t < bt) { best = e; bt = t; }
  }
  if (best) best.struck = [ox + d[0] * bt, oy + d[1] * bt, oz + d[2] * bt, time];
  return best && { e: best, t: bt };
}
// is the point within pad of the bug's body (its box round mid, or one of its segs)?
function inBug(e, x, y, z, pad) {
  const m = mid(e);
  if (Math.abs(x - m[0]) < e.r + pad && Math.abs(z - m[2]) < e.r + pad && Math.abs(y - m[1]) < e.h / 2 + pad) return true;
  if (e.segs) { const k = e.segR + pad; for (const q of e.segs) if (Math.abs(x - q[0]) < k && Math.abs(y - q[1]) < k && Math.abs(z - q[2]) < k) return true; }
  return false;
}
function mid(e) {
  const u = e.up, k = e.h / 2;
  if (u) { MID[0] = e.x + u[0] * k; MID[1] = e.y + u[1] * k; MID[2] = e.z + u[2] * k; } else { MID[0] = e.x; MID[1] = e.y + k; MID[2] = e.z; }
  return MID;
}

MODES.campaign = {
  name: 'Campaign', level: 'kitchen',
  // A level's bugs: [type, x, y, z, { brain, boss, ... }]. The one with boss set (or the queen) is the level's boss: `queen` below,
  // whose death wins the level. A level may say what the player comes in with (kit: { gloves, grapple, jet, weapons }; none: the Zapper),
  // and its own words (story: { title, win }).
  setup() {
    if (!params.has('noe')) for (const [t, x, y, z, o] of L.enemies || []) { const e = spawn(t, x, y, z, o && { ...o }); if (t === 'queen' || e.boss) queen = e; }
    pickups = (L.pickups || []).map(k => ({ ...k, taken: false }));
    const k = L.kit;
    if (k && !params.has('all')) { for (const t of ['gloves', 'grapple', 'jet']) p[t] = !!k[t]; if (k.weapons) p.weapons = k.weapons.filter(w => WEAPONS[w]); }
  },
  onKill(e) { if (e.type === 'queen' || e.boss) { state = 'win'; shake = 0.8; if (document.exitPointerLock) document.exitPointerLock(); } },
  // the level after this one, if there is one
  next() { const i = CAMPAIGN.indexOf(LEVELNAME); return i >= 0 ? CAMPAIGN[i + 1] : undefined; },
  // what the menu says: [text, the big button's label] for 'title', 'win', 'over' and 'pause'
  text(kind) {
    const tm = Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0'), st = L.story || {};
    return kind === 'title' ? [st.title || 'You are Buck Fuggs, exterminator. You are very small. The kitchen is very big. The bugs are bigger. Find the suction gloves, the grapple hook and the jetpack, then go and find what lives on top of the fridge.', 'Play']
      : kind === 'win' ? [(st.win || 'QUEEN SQUASHED. Kitchen cleared') + ' in ' + tm + ' with ' + p.crumbs + ' of ' + crumbTotal + ' crumbs.', 'Play again']
      : kind === 'over' ? ['Squished for good.', 'Try again'] : ['Paused.', 'Carry on'];
  }
};
// The rules in force. A mode: { name, level, allTools, setup(), update(dt), onKill(bug), onDeath() -> true if it dealt with it, text(kind),
// and maybe beat (a bite's death has js/death.js's beat) and inv (seconds safe after a hit, in place of D.inv) }
let GAME = MODES.campaign;

// A body that moves as he does (js/player.js's updPlayer): his own, and in the Deathmatch each exterminator's (js/bots.js, which
// sets bot on it: updPlayer then only moves it, as js/player.js says)
function body(x, y, z, yaw) {
  return { x, y, z, r: 1.5, h: 6, vx: 0, vy: 0, vz: 0, yaw, pitch: 0, onGround: false, cling: null, clingCd: 0, mantle: 0, mvx: 0, mvz: 0, launchT: 0,
    hook: null, fuel: 2.5, maxFuel: 2.5, jetArmed: false, jetting: false, inv: 0, fireCd: 0, coyote: 0, bob: 0, hitAt: -99, hitK: 0,      // (hitAt, hitK: the last hit's red flash, flashHit)
    run: false, stam: 1, stamT: 0, winded: 0, creep: false, noise: 0, landT: 0, fovK: 0, stepD: 0, runAir: false,      // running, crouching, how loud (js/player.js's MOVE)
    gloves: false, grapple: false, jet: false };
}
function reset() {
  const s = L.spawn;
  p = Object.assign(body(s.x, s.y, s.z, s.yaw), { hp: D.php, maxhp: D.php, crumbs: 0, torch: true, weapons: ['blaster'], wi: 0, ammo: null });
  if (params.has('all') || GAME.allTools) { p.gloves = p.grapple = p.jet = true; p.weapons = ['blaster', 'scatter', 'plasma', 'spray']; }
  if (params.has('at')) { const a = params.get('at').split(',').map(Number); p.x = a[0]; p.y = a[1]; p.z = a[2]; }
  if (params.has('look')) { const a = params.get('look').split(',').map(Number); p.yaw = a[0] * Math.PI / 180; p.pitch = (a[1] || 0) * Math.PI / 180; }
  p.cp = { x: p.x, y: p.y, z: p.z };
  EYE = 5.2;
  enemies = []; shots = []; spits = []; parts = []; pickups = []; corpses = []; queen = null;
  msg = null; hint = null; time = 0;
  fire('reset');
  try { GAME.setup(); } catch (e) { oops('mode setup', e); }
  fire('start');
  crumbTotal = pickups.filter(k => k.kind === 'crumb').length;
}
function setDifficulty(name) {
  S.diff = name; D = DIFF[name]; saveSettings();
  if (!p) return;
  p.maxhp = GAME.php || D.php; p.hp = Math.min(p.hp, p.maxhp);      // (GAME.php: a mode's own hearts whatever the difficulty, js/deathmatch.js)
  for (const e of enemies) { const d = DEFS[e.type]; if (!d) continue; const m = Math.ceil(d.hp * D.ehp); e.hp = Math.max(1, Math.ceil(e.hp / e.maxhp * m)); e.maxhp = m; }
}

// ================= sound =================
let ac = null;       // the AudioContext, made on the first click (browsers want a click first)
function sfx(f, d = 0.08, type = 'square', v = 0.04, slide = 0) {
  if (!ac || S.vol <= 0) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(v * S.vol * 1.4, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}

// ================= input and menu =================
const $ = id => document.getElementById(id);
const glc = $('gl'), hud = $('hud'), hx = hud.getContext('2d'), menu = $('menu');
// key code -> name in K and J. Other files may add their own keys here.
const KEYMAP = { KeyW: 'w', KeyS: 's', KeyA: 'a', KeyD: 'd', ArrowUp: 'lookU', ArrowDown: 'lookD', ArrowLeft: 'lookL', ArrowRight: 'lookR', Space: 'jump', KeyE: 'hook', KeyF: 'fire', ShiftLeft: 'grab', ShiftRight: 'grab',
  KeyZ: 'run', KeyC: 'creep', KeyX: 'torch', KeyH: 'controls',
  KeyQ: 'next', Digit1: 'w1', Digit2: 'w2', Digit3: 'w3', Digit4: 'w4', Digit5: 'w5', Digit6: 'w6', Digit7: 'w7', Digit8: 'w8', Digit9: 'w9', KeyR: 'restart' };
// What each name in K and J does, for the controls page (js/controls.js lists every key and controller button from KEYMAP and
// js/pad.js's table with these words, so the page cannot go stale): a part that adds a key adds its words here too.
// tools/test-controls.js checks every key and button has some.
const ACTION_TEXT = { w: 'move forward', s: 'move back', a: 'sidestep left', d: 'sidestep right', lookU: 'look up', lookD: 'look down', lookL: 'turn left', lookR: 'turn right',
  jump: 'jump; held in the air, the jetpack', hook: 'grapple hook (with the Pin Rifle: its scope)', fire: 'shoot, punch, throw a bottle cap', grab: 'held by wood: the suction gloves grab it and climb',
  run: 'held: run (it tires you, and it is loud)', creep: 'crouch and creep, or stand up again (slow, quiet, low)', torch: 'flashlight on and off', controls: 'this page (the game waits)',
  next: 'next weapon', prev: 'previous weapon', restart: '', w1: 'weapon 1', w2: 'weapon 2', w3: 'weapon 3', w4: 'weapon 4', w5: 'weapon 5', w6: 'weapon 6', w7: 'weapon 7', w8: 'weapon 8', w9: 'weapon 9',
  use: 'use: pull, lift, knock on walls; a dead bug: pull a leg off, squish it', map: 'the house\'s blueprint', trap: 'lay a glue board (the Hunt)' };
function press(k) { if (!K[k]) J[k] = true; K[k] = true; }
addEventListener('keydown', e => { const k = KEYMAP[e.code]; if (k && locked) { e.preventDefault(); if (!e.repeat) press(k); } });
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) K[k] = false; });
function lock() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (err) {} }
  let r;
  try { r = S.raw ? hud.requestPointerLock({ unadjustedMovement: true }) : hud.requestPointerLock(); } catch (err) { r = null; }
  if (r && r.catch) r.catch(() => { try { const r2 = hud.requestPointerLock(); if (r2 && r2.catch) r2.catch(() => {}); } catch (err) {} });
}
hud.addEventListener('mousedown', e => { e.preventDefault(); if (locked) press(e.button === 2 ? 'hook' : 'fire'); });
addEventListener('mouseup', e => { K[e.button === 2 ? 'hook' : 'fire'] = false; });
addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === hud; if (!locked) for (const k in K) K[k] = false; });
// (p.zoom: how far a scope closes the view in, 1 without one: the mouse turns that much slower)
addEventListener('mousemove', e => { if (!locked || (window.Death && Death.on)) return; const k = 0.0024 * S.sens / (p.zoom || 1); p.yaw += e.movementX * k; p.pitch = clamp(p.pitch - e.movementY * k * (S.invert ? -1 : 1), -1.5, 1.5); });
addEventListener('blur', () => { for (const k in K) K[k] = false; });

$('play').addEventListener('click', () => { if (state === 'win' || state === 'over') reset(); state = 'play'; lock(); });
$('restart').addEventListener('click', () => { reset(); state = 'play'; lock(); });
// Another level means another page load (the level is fixed when the page starts): the choice is saved and the address cleared of mode and level.
function goLevel(change) {
  Object.assign(S, change); saveSettings();
  const q = new URLSearchParams(location.search); q.delete('mode'); q.delete('level');
  const qs = q.toString(); location.href = location.pathname + (qs ? '?' + qs : '');
}
// after a Campaign level is won: on to the next one
$('next').addEventListener('click', () => { const n = GAME.next && GAME.next(); if (n) goLevel({ mode: 'campaign', campaign: n }); });
function bindRange(id, key, fmt) {
  const el = $(id), out = $(id + 'v');
  el.value = S[key]; out.textContent = fmt(S[key]);
  el.addEventListener('input', () => { S[key] = Number(el.value); out.textContent = fmt(S[key]); saveSettings(); });
}
function bindCheck(id, key) { const el = $(id); el.checked = S[key]; el.addEventListener('change', () => { S[key] = el.checked; saveSettings(); }); }
bindRange('sens', 'sens', v => v.toFixed(2) + 'x'); bindRange('fov', 'fov', v => v + '°'); bindRange('vol', 'vol', v => Math.round(v * 100) + '%');
bindCheck('invert', 'invert'); bindCheck('raw', 'raw'); bindCheck('toggle', 'hookToggle');
bindCheck('rumble', 'rumble'); bindCheck('fps', 'fps'); bindCheck('deathscene', 'deathScene'); bindCheck('killcam', 'killcam');
// the graphics (js/render.js's GFX): how many pixels it draws, and its smoothing (that one counts from the next time the page loads)
for (const r of document.querySelectorAll('input[name=gfx]')) {
  r.checked = r.value === S.gfx;
  r.addEventListener('change', () => { if (r.checked) { S.gfx = r.value; saveSettings(); } });
}
bindCheck('parts', 'parts'); $('parts').addEventListener('change', () => { if (state === 'title') { reset(); menuMode = null; } });      // the scavenger hunt (js/parts.js)
bindCheck('loose', 'loose'); $('loose').addEventListener('change', () => { if (state === 'title') reset(); });      // the sandbox's big bug (js/prowler.js): at once on the title screen, else at the next start
for (const r of document.querySelectorAll('input[name=diff]')) {
  r.checked = r.value === S.diff;
  r.addEventListener('change', () => { if (r.checked) { setDifficulty(r.value); diffNote(); } });
}
// the line under the difficulty: the mode's own where it has one (MODES[MODE].notes, by difficulty: js/deathmatch.js, which calls this once it is loaded)
function diffNote() { const n = MODES[MODE] && MODES[MODE].notes, t = (n && n[S.diff]) || D.note; $('diffnote').textContent = t; return t; }
diffNote();
// the Deathmatch's exterminators, how many (js/deathmatch.js T.bots): on the title screen the match is laid again at once, else at the next start
S.bots = Math.max(1, Math.min(7, Math.round(+S.bots) || 3));      // (a saved one out of the menu's range: kept to it, as js/deathmatch.js does)
for (const r of document.querySelectorAll('input[name=bots]')) {
  r.checked = +r.value === S.bots;
  r.addEventListener('change', () => { if (!r.checked) return; S.bots = +r.value; saveSettings(); if (state === 'title' && MODE === 'deathmatch') { reset(); menuMode = null; } });      // (menuMode: the title's text says how many)
}
// the Deathmatch's limits (js/deathmatch.js limits()): frags to win and minutes, 0 for none; never both none, so one's None is greyed while the other's is picked
const dmPicks = n => Array.from(document.querySelectorAll('input[name=' + n + ']'));
if (!dmPicks('frags').some(r => +r.value === +S.frags)) S.frags = 10;      // (a saved one the menu does not offer: back to the first pick)
if (!dmPicks('mins').some(r => +r.value === +S.mins) || (!+S.frags && !+S.mins)) S.mins = 5;
function dmLimits() {
  for (const [n, o] of [['frags', 'mins'], ['mins', 'frags']]) for (const r of dmPicks(n)) { r.checked = +r.value === +S[n]; r.disabled = +r.value === 0 && +S[o] === 0; }
}
for (const n of ['frags', 'mins']) for (const r of dmPicks(n))
  r.addEventListener('change', () => { if (!r.checked) return; S[n] = +r.value; saveSettings(); dmLimits(); if (state === 'title' && MODE === 'deathmatch') { reset(); menuMode = null; } });      // (menuMode: the title's text says the limits)
dmLimits();
// the Deathmatch's hearts (js/deathmatch.js noHearts): off at first; on the title screen the match is laid again at once
for (const r of document.querySelectorAll('input[name=dmhearts]')) {
  r.checked = (r.value === 'on') === !!S.dmHearts;
  r.addEventListener('change', () => { if (!r.checked) return; S.dmHearts = r.value === 'on'; saveSettings(); if (state === 'title' && MODE === 'deathmatch') { reset(); menuMode = null; } });
}
// the controller's stick mode (js/pad.js's MODES)
for (const r of document.querySelectorAll('input[name=sticks]')) {
  r.checked = Number(r.value) === S.sticks;
  r.addEventListener('change', () => { if (r.checked) { S.sticks = Number(r.value); saveSettings(); } });
}
// the mode: picking another one saves the choice and loads the page again, because the level may differ
for (const r of document.querySelectorAll('input[name=mode]')) {
  r.checked = r.value === MODE;
  r.addEventListener('change', () => { if (r.checked) { showLevels(r.value); goLevel({ mode: r.value }); } });
}
// the levels of the mode picked, and no other mode's (Greg 12-19: "click your mode and then the levels pop up")
function showLevels(mode) { for (const el of document.querySelectorAll('#menu .levels')) el.classList.toggle('on', el.dataset.mode === mode); }
showLevels(MODE);
// which Campaign level, which Hunt house, which Deathmatch arena: the one in play is loaded again at once, the other kind's is only remembered
for (const [name, key, mine, of] of [['clevel', 'campaign', MODE === 'campaign', 'campaign'], ['hlevel', 'house', MODE === 'hunt', 'hunt'], ['dlevel', 'arena', MODE === 'deathmatch', 'deathmatch']]) for (const r of document.querySelectorAll('input[name=' + name + ']')) {
  r.checked = r.value === (mine ? LEVELNAME : MODE_LEVEL[of]);
  r.disabled = !LEVELS[r.value] || (key === 'arena' && !ARENAS.includes(r.value));
  r.addEventListener('change', () => { if (!r.checked) return; if (mine) goLevel({ [key]: r.value }); else { S[key] = r.value; saveSettings(); } });
}
// the menu's tabs (Game, Options, Controls): one panel shows at a time, Game first
function showTab(t) { for (const el of document.querySelectorAll('#menu [data-tab]')) el.classList.toggle('on', el.dataset.tab === t); }
for (const b of document.querySelectorAll('#menu .tab')) b.addEventListener('click', () => showTab(b.dataset.tab));
showTab('game');
let menuMode = null;
function updateMenu() {
  const mode = params.has('play') ? '' : state === 'title' ? 'title' : state === 'win' ? 'win' : state === 'over' ? 'over' : locked || Pad.inUse || Touch.inUse ? '' : 'pause';
  if (mode === menuMode) return;
  menuMode = mode; menu.style.display = mode ? 'block' : 'none';
  if (!mode) return;
  menu.className = 'm-' + mode;      // (index.html's style: the title, the pause menu and the end of a game look a little different)
  let t;
  try { t = (GAME.text || MODES.campaign.text)(mode); } catch (e) { oops('mode text', e); t = MODES.campaign.text(mode); }
  $('mtext').textContent = t[0]; $('play').textContent = t[1];
  $('restart').style.display = mode === 'pause' ? '' : 'none';
  const nx = mode === 'win' && GAME.next && GAME.next();
  $('next').style.display = nx ? '' : 'none'; if (nx) $('next').textContent = 'Next level: ' + LEVELS[nx].name;
}

// ================= helpers =================
function puff(x, y, z, n, color, sp = 30, life = 0.5, g = 0, size = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, b = Math.random() * 2 - 1, s = sp * (0.3 + Math.random() * 0.7), c = Math.sqrt(1 - b * b);
    parts.push({ x, y, z, vx: Math.cos(a) * c * s, vy: b * s, vz: Math.sin(a) * c * s, life: life * (0.5 + Math.random() * 0.5), color, size, g });
  }
}
function say(title, sub, t = 7) { msg = { title, sub, t }; }
function lookDir() { const cp = Math.cos(p.pitch); return [Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp]; }
// a hit on him shows (Greg 12-19: "better on-screen indication that I've been hit ... a flash of red"): js/hud.js draws red at the screen's
// edges for HIT.t s, stronger the more hearts it took (HIT.k: at 1, then each more heart; a fresh hit while one shows: the stronger),
// and with (fx, fz) a red arc toward where it came from, turning as he turns. n hearts taken; fx null: from nowhere (a fall)
const HIT = { t: 0.5, k: [0.45, 0.2] };
function flashHit(n, fx, fz) {
  const f = Math.max(0, 1 - (time - p.hitAt) / HIT.t), was = f <= 1 ? p.hitK * f : 0;
  p.hitAt = time; p.hitK = Math.max(was, Math.min(1, HIT.k[0] + HIT.k[1] * (n - 1)));
  if (fx == null) { if (!was) p.hitDir = false; return; }      // (from nowhere: the arc of a hit still showing stays)
  p.hitDir = Math.hypot(fx - p.x, fz - p.z) > 0.3; p.hitX = fx; p.hitZ = fz;
}
// take d hearts off the player and knock them away from (fx, fz); side false: the red flash has no arc (a hot floor: (fx, fz) is only for the knock)
// In a mode with its own hearts (GAME.php: the Deathmatch) a hit costs what it says on Easy too, and d may be part of a heart; in
// one with `noKnock` (the Deathmatch) he is thrown, and his climb and hook broken, only by a hit whose caller set `Hit.knock = true`
// on the line before (a punch: js/bots.js; a hot floor: js/player.js's passes side false and always throws).
function hurt(d, fx, fz, side) {
  const knock = !GAME.noKnock || Hit.knock || side === false; Hit.knock = false;
  if (p.inv > 0 || state !== 'play' || params.has('god') || (window.Death && Death.on)) return;
  let n = S.diff === 'easy' && !GAME.php ? 1 : d; if (GAME.soak) n = GAME.soak(n);      // (GAME.soak: a mode's armour takes its part, js/powerups.js)
  flashHit(n, side === false ? null : fx, fz);
  p.hp -= n; p.inv = GAME.inv != null ? GAME.inv : D.inv;      // (GAME.inv: a mode's own safe time after a hit, js/deathmatch.js)
  shake = 0.25;
  if (knock) {
    p.cling = null; p.hook = null; p.clingCd = 0.3;
    const dx = p.x - fx, dz = p.z - fz, l = Math.hypot(dx, dz) || 1;
    p.vx = dx / l * 45; p.vz = dz / l * 45; p.vy = 35; p.onGround = false;
  }
  sfx(160, 0.2, 'sawtooth', 0.06, -100);
  if (Pad.rumble) Pad.rumble(0.9, 0.6, 220);
  if (p.hp <= 1e-9) die(true, fx, fz);      // (parts of a heart: a sliver left by rounding is none)
}
// bug damage took his last heart (by: true, with where it came from): in the Hunt that is the death beat (js/death.js), the mode's own
// onDeath running as ever at its start; a fall out of the house or from a height calls die() with no argument: no beat
function die(by, fx, fz) {
  p.creep = false; p.h = 6; p.run = false; p.winded = 0; p.stam = 1; p.fallD = 0;      // (he comes back standing, with his breath back, and not falling)
  const beat = by && GAME.onDeath && window.Death && Death.want();
  if (beat) Death.begin(fx, fz);
  if (GAME.onDeath && GAME.onDeath()) { if (beat) Death.after(); return; }
  if (beat) Death.cancel();
  p.hp = p.maxhp; p.x = p.cp.x; p.y = p.cp.y; p.z = p.cp.z; p.vx = p.vy = p.vz = 0; p.inv = 2; p.hook = null; p.cling = null;
  spits = []; say('SQUISHED', 'Back to the last thing you picked up.', 3);
}
// Who made this hit (12-17): a weapon sets `Hit.by = '<its key>'` on the line before it calls dmgEnemy (blaster, scatter, spray, bomb, plasma,
// saltrifle, rifle, rocket, swatter, hands, stomp, vacuum, cutter, wire, lamp, glue ...). dmgEnemy takes the tag at once, so it
// never lingers for the next hit; while the hit is dealt (the damage tilt in js/tilt.js, the 'hit' hook) `Hit.src` holds it.
// Damage with no tag is x1 and has no source. js/tilt.js reads it; a later bonus for a well-placed shot can read `Hit.src` in a 'hit' hook.
const Hit = { by: null, src: null, knock: false };      // (knock: the next hurt() throws him even where the mode has `noKnock`)
function dmgEnemy(e, d) {
  const by = Hit.by; Hit.by = null;
  if (e.dead) return;
  const was = Hit.src; Hit.src = by;
  try { dmgEnemyIn(e, d, by); } finally { Hit.src = was; }
}
function dmgEnemyIn(e, d, by) {
  if (by && window.Tilt) { try { d = Tilt.apply(e, d, by); } catch (err) { oops('tilt', err); } }      // (js/tilt.js: the right tool x1.5, the wrong x0.5, the Hunt only; before the bug's own armour)
  if (e.onDmg) { try { d = e.onDmg(e, d); } catch (err) { oops('onDmg', err); } }      // (a bug of its own kind may take less, or none: js/prowler.js's armour)
  if (GAME.dealt) { try { d = GAME.dealt(e, d, by); } catch (err) { oops('mode dealt', err); } }      // (a mode's own power-ups: the Deathmatch's, js/powerups.js)
  e.hp -= d; e.flash = 0.1;
  fire('hit', e, d);
  if (e.hp > 0) { if (d >= 1 && !Snd.names) sfx(300, 0.04, 'square', 0.03); return; }      // (js/audio.js, when it is there, gives a hit its own sound)
  e.dead = true;
  const big = e.type === 'queen', m = mid(e), mx = m[0], my = m[1], mz = m[2];
  puff(mx, my, mz, big ? 150 : 16 + e.r * 2, [0.6, 0.8, 0.2], big ? 90 : 40, 0.8, 120, big ? 1.4 : 0.7);
  puff(mx, my, mz, 10, [0.3, 0.18, 0.08], 30, 0.6, 120, 0.6);
  if (!Snd.names) sfx(120, 0.25, 'sawtooth', 0.06, -80);
  if (GAME.onKill) { try { GAME.onKill(e); } catch (err) { oops('mode onKill', err); } }
  if (!big && !e.maggot && !e.bot && !GAME.noHearts && Math.random() < D.drop * (e.type === 'ant' || e.type === 'larva' ? 0.4 : 1)) pickups.push(e.up ? { kind: 'health', x: mx, y: my, z: mz, taken: false, litter: true } : { kind: 'health', x: e.x, y: e.y + 2, z: e.z, taken: false, litter: true });
}
// the Hot Sauce Launcher's splash; by: the exterminator whose shot it was (js/bots.js), which also splashes him
function explode(x, y, z, by) {
  puff(x, y, z, 40, [1, 0.35, 0.1], 60, 0.5, 0, 1); puff(x, y, z, 16, [1, 0.85, 0.3], 35, 0.4, 0, 0.8);
  if (by) Snd.at('squelch', x, y, z, 1, 0.7); else sfx(80, 0.3, 'sawtooth', 0.07, -40);
  shake = Math.max(shake, by ? 0.08 : 0.15); fire('noise', x, y, z, 1, 'mortar');
  const R0 = tuned('plasma', 'radius', 16);
  for (const e of enemies) {
    const m = mid(e); let d = Math.hypot(m[0] - x, m[1] - y, m[2] - z) - e.r;
    if (e.segs) for (const q of e.segs) d = Math.min(d, Math.hypot(q[0] - x, q[1] - y, q[2] - z) - e.segR);
    if (d < R0) { e.struck = [x, y, z, time]; if (by) Bots.blame(e, by); else Hit.by = 'plasma'; dmgEnemy(e, 6); }
  }
  if (by && Math.hypot(p.x - x, p.y + 3 - y, p.z - z) - p.r < R0) Bots.hurtHim(by, 6, x, z, 'plasma');
}
// does this bug touch the player? Then it bites.
function touch(e) {
  if (p.inv > 0 || !e.dmg) return;
  const m = mid(e), k = e.h / 2;
  if (Math.abs(p.x - m[0]) < p.r + e.r - 0.3 && Math.abs(p.z - m[2]) < p.r + e.r - 0.3 && p.y < m[1] + k && p.y + p.h > m[1] - k) hurt(e.dmg, e.x, e.z);
}
