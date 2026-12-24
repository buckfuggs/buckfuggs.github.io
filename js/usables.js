// Buck Fuggs — things for the Use key in the Deathmatch's arenas (Greg 12-21: "I want the use function to be utilized more in the
// deathmatch to interact with the map", then "For the other existing deathmatch arenas, I want to add usable features to the map like
// we've done for the worksite"). The engine only: what there is to use in an arena is its own table.
//   the den, the Roach Kingdom, the workshop, the kitchen:  L.use (levels/<arena>-use.js), read only in a Deathmatch, so the Hunt and
//     the Campaign in the same rooms are as they were. Nothing in those tables adds a box to the level as built (the lightmap and the
//     bots' map stay good): they work the boxes already there, and what is drawn extra (`marks`: a switch, a knob) is only looks.
//   the worksite:  js/worksite.js gives its table to Use.setup itself, in every mode.
//
// A table: { things: [thing, ...], and maybe target(f, x, y, z), act(name, at, by), bot(e), reset(), update(dt) }: the arena's own extras
// (the worksite's fresh drywall). A thing: { name, kind, text, ... }. Every kind may have
//   spot    the space (or spaces), [x0, y0, z0, x1, y1, z1], the key's ray must end in for him to work it (a move or a swap with no
//           `spot`: any of its own boxes)
//   text    the words under the crosshair (a move or a swap that the key puts back: [as built, out of place])
//   cd      seconds before it can be worked again (soon: the words to him meanwhile)
//   zone    a move's or a swap's: the links of the bots' map through this space (or these) are shut while it is out of place
//   marks   [[x0, y0, z0, x1, y1, z1, [r, g, b], glows?, round?], ...]: drawn, not solid (round: a ball that fills it)
//   button  { at: [x, y, z], n: [x, y, z] (the way it faces), r: cm, c: [r, g, b] } or a list of them: a round button, drawn, not solid. It glows
//           and beats while the key would do something, goes in and dim when pushed, while the thing runs and till it may be worked again (Greg
//           12-21: "a button should be round and perhaps glow"). A thing with one answers the key, and shows its words, when he is close to its
//           spot and roughly faces it too (T.near, T.face), not only with the crosshair on it. near: true gives that to a thing without a button
//           off: true in one: drawn dark, though it still works
//   bots    { spots: [[x, y, z], ...], want }: where the exterminators work it from (a spot off their map is dropped) and when:
//           'prey' (the default: they know of someone it would get), 'block' (backing off, from the side away from the one after them,
//           or as prey), 'dark' (backing off, or a sniper or camper now and then), 'lure' (backing off), or fn(e, spots) -> the spot's
//           number or -1. prey: the space (or spaces) someone must be in for it to get them, or fn(body), where the kind's own will not do. pad: cm
//           round those spaces that count too
// The kinds:
//   move    boxes: [region or box, ...] (a region: every box of the level wholly inside it), steps: [[dx, dy, dz, seconds, 'fall'?], ...].
//           toggle: the key puts it back. back: seconds before it is put back by itself. crush: hurts who it comes down on. carry: who
//           stands on it (or on one of its shelves) rides along, who is in its way is run into (`crush`) and pushed
//   swap    up: [region or box, ...], down: [[6 numbers] or box, ...]: tipped over at once (a ladder, a plank), looks as `up`'s first box.
//           crush, back, toggle as above; falls: who is on it when it goes is hurt too
//   fire    from, dir, dmg, cd, pad (cm it reaches to each side, 0.4); stick (a nail left in what it hits) or foam (a spray along the way): it hits the first body on the line
//   burn    secs, dmg, every, zones, fx ('spark', 'gas', 'flame'), fuse (seconds before it starts), spare (not the one who worked it),
//           loud: how far it is heard
//   toss    zones, v: [vx, vy, vz], or out: cm/s away from `at`, up: cm/s; dmg; spare as above
//   pull    secs, mouth, pull (cm), speed, take (cm), out, throw: who is at the mouth is drawn in and thrown out elsewhere
//   dark    secs, dim, title, sub, did ('threw the breaker'), over, hide (regions: the lit panels in them are covered), cover (more dark boxes)
//   lure    secs, every, at, loud: a din the exterminators go to look at
// A frag by any of it is his who worked it (an exterminator's own thing getting itself is nobody's).
// The exterminators: one that knows of someone standing where a thing would get them, near a spot it is worked from, goes there
// (js/bots.js e.errand) and works it. Numbers in Use.tune.bots.
// Use.act(name, at, by) works a thing as the key would. Use.state(name): 0 as built, 1 moving, 2 out of place. Use.on(name): seconds it
// still runs. Use.thing(name), Use.jobs, Use.dark. ?use=name,name in the address works those things as the match starts (for pictures
// and tests). tools/use-kit.js has the checks every arena's table gets (tools/test-use-<arena>.js), tools/test-worksite.js the worksite's.
(function () {
  'use strict';
  const T = {
    reach: 12,
    near: 15, face: 0.55,      // a thing with a button: cm from his eye to its spot, and how nearly he must face it (1 straight at it, 0 side on)
    // the exterminators at the things: cm from a thing's spot it works it from; cm to the spot it will go for it; seconds it tries (the lights: longer, they are gone for from further off);
    // seconds before it works anything again; cm it knows of someone from, in plain sight, and this close unseen, and seconds it still knows of them after; a spot further up or down than this is another storey's (not gone for); seconds it leaves a thing be that it set out for and could not work; a sniper or camper thinks of the dark
    // every so many seconds, within this many cm of it; cm from a shut door one standing about opens it
    bots: { reach: 10, seek: 160, secs: 6, darkSecs: 12, cd: 1.5, know: 450, hear: 130, mind: 4, storey: 40, again: 12, dark: [20, 45], darkSeek: 320, open: 110 }
  };
  const KINDS = {};
  let D0 = null, things = [], byName = {}, shotsOut = [], prompt = '', promptF = 0, JOBS = [], jobsMade = false, inNow = new WeakMap(), dimmed = null;
  const Use = window.Use = { tune: T, setup, act, thing: n => byName[n], state: n => (byName[n] || {}).state || 0, on: n => Math.max(0, (byName[n] || {}).left || 0),
    get jobs() { return JOBS; }, get things() { return things; }, get dark() { return !!dimmed; }, get active() { return !!D0; }, bodies: () => bodies(), hurt: (b, d, x, z, by) => hurtBody(b, d, x, z, by), nearest: (e, s) => nearest(e, s), prey: (e, s, h) => prey(e, s, h), inBox: (b, h, pad) => inBox(b, h, pad || 0), inSolid: (x, y, z) => inSolid(x, y, z) };
  const heart = () => (window.Bots && Bots.tune && Bots.tune.heart) || 4;
  const list = v => !v ? [] : typeof v[0] === 'number' ? [v] : v;      // (one space or a list of them)

  // ---- bodies: him and the exterminators ----
  const himUp = () => state === 'play' && p.hp > 0 && !Death.on;
  const bodies = () => { const out = himUp() ? [p] : []; for (const e of enemies) if (e.bot && !e.dead && e.hp > 0) out.push(e); return out; };
  // by: who worked the thing (null or him: his; an exterminator: its frag, or nobody's when it gets itself)
  function hurtBody(b, d, fx, fz, by) {
    if (!(d > 0)) return;
    const bot = by && by !== p && by.bot && window.Bots ? by : null;
    if (b === p) { if (bot) Bots.hurtHim(bot, d, fx, fz, 'trap'); else hurt(GAME.php ? d / heart() : Math.max(1, Math.round(d / heart())), fx, fz); }
    else if (bot === b) { Hit.by = 'script'; dmgEnemy(b, d); }
    else if (bot) { Bots.blame(b, bot); dmgEnemy(b, d); }
    else { Hit.by = 'site'; dmgEnemy(b, d); }
  }
  const inBox = (b, h, pad) => b.x + b.r > h[0] - pad && b.x - b.r < h[3] + pad && b.z + b.r > h[2] - pad && b.z - b.r < h[5] + pad && b.y < h[4] && b.y + b.h > h[1];
  const inAny = (b, hs, pad) => hs.some(h => inBox(b, h, pad));
  const inZone = (x, y, z, h, pad) => x > h[0] - pad && x < h[3] + pad && y > h[1] - pad && y < h[4] + pad && z > h[2] - pad && z < h[5] + pad;
  const hullOf = (boxes, o = [0, 0, 0]) => { const h = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const b of boxes) { h[0] = Math.min(h[0], b.x0 + o[0]); h[1] = Math.min(h[1], b.y0 + o[1]); h[2] = Math.min(h[2], b.z0 + o[2]); h[3] = Math.max(h[3], b.x1 + o[0]); h[4] = Math.max(h[4], b.y1 + o[1]); h[5] = Math.max(h[5], b.z1 + o[2]); } return h; };
  const join = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])];
  const midOf = h => [(h[0] + h[3]) / 2, (h[1] + h[4]) / 2, (h[2] + h[5]) / 2];
  // out of a space the shortest way across
  function shove(b, h) {
    const w = [[h[0] - b.r - b.x, 0], [h[3] + b.r - b.x, 0], [0, h[2] - b.r - b.z], [0, h[5] + b.r - b.z]].sort((a, c) => Math.hypot(a[0], a[1]) - Math.hypot(c[0], c[1]))[0];
    moveEnt(b, w[0] * 1.02, 0, w[1] * 1.02);
  }
  // thrown into the air: off the ground, off the wall, a flight (js/player.js launchT)
  function fling(b, v) { b.vx = v[0]; b.vy = v[1]; b.vz = v[2]; b.onGround = false; b.cling = null; b.hook = null; b.launchT = 1; b.fallD = 0; b.jetArmed = false; if (b.go) b.go = null; }

  // ---- the level's boxes ----
  const REGION = 0.01;
  const inside = h => L.boxes.filter(b => b.x0 >= h[0] - REGION && b.y0 >= h[1] - REGION && b.z0 >= h[2] - REGION && b.x1 <= h[3] + REGION && b.y1 <= h[4] + REGION && b.z1 <= h[5] + REGION);
  const boxesOf = v => (v || []).flatMap(q => !q ? [] : Array.isArray(q) ? inside(q) : [q]);
  // boxes into and out of the world, keeping their place in the order the world was built in (as js/secrets.js's movers)
  const put = b => { const seq = b.seq; addBox(b); if (seq !== undefined) b.seq = seq; };
  const order = () => { const by = (a, b) => a.seq - b.seq; L.boxes.sort(by); solids.sort(by); };
  // a box o from where it was built (from its built corners each time, so nothing drifts), its slopes with it
  const built = new WeakMap();
  function setAt(b, o) {
    let q = built.get(b); if (!q) built.set(b, q = { c: [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1], planes: b.planes });
    const c = q.c; b.x0 = c[0] + o[0]; b.y0 = c[1] + o[1]; b.z0 = c[2] + o[2]; b.x1 = c[3] + o[0]; b.y1 = c[4] + o[1]; b.z1 = c[5] + o[2];
    if (q.planes) b.planes = o[0] || o[1] || o[2] ? q.planes.map(n => [n[0], n[1], n[2], n[3] + n[0] * o[0] + n[1] * o[1] + n[2] * o[2]]) : q.planes;
  }

  // ================= things that slide or fall =================
  const ease = u => u * u * (3 - 2 * u), ZERO = [0, 0, 0];
  function offset(t, s) {
    const o = [0, 0, 0];
    for (const q of t.steps) { const u = q[3] > 0 ? clamp(s / q[3], 0, 1) : 1, k = q[4] === 'fall' ? u * u : ease(u); o[0] += q[0] * k; o[1] += q[1] * k; o[2] += q[2] * k; s -= q[3]; if (u < 1) break; }
    return o;
  }
  KINDS.move = {
    init(t) {
      t.boxes = boxesOf(t.boxes); t.at = ZERO; t.len = t.steps.reduce((s, x) => s + x[3], 0); t.end = t.steps.reduce((s, x) => [s[0] + x[0], s[1] + x[1], s[2] + x[2]], [0, 0, 0]);
      for (const b of t.boxes) { of.set(b, t); b.cut = 0; setAt(b, ZERO); }      // (never cut: a piece of it would stay behind)
      t.hull = hullOf(t.boxes);
      if (!t.preys) t.preys = [hullOf(t.boxes, t.end)];
    },
    act(t, by, bot) { if (t.state === 0) { t.by = by; return start(t, 1, bot); } return t.state === 2 && t.toggle ? start(t, -1, bot, by) : false; },
    step(t, dt) {
      if (t.state === 1) slide(t, dt);
      else if (t.state === 2 && t.back && (t.wait -= dt) <= 0 && !start(t, -1, true)) t.wait = 3;
    },
    home(t) {
      if (t.state === 0) return false;
      if (t.state === 2) for (const b of t.boxes) removeBox(b);
      for (const b of t.boxes) { setAt(b, ZERO); put(b); }
      t.state = 0; t.t = 0; t.at = ZERO; t.wait = 0; t.riders = null;
      return true;
    }
  };
  const on1 = (b, q) => { if (q.mat === 'D' || !inBox(b, [q.x0, q.y0, q.z0, q.x1, q.y1 + 2, q.z1], 0)) return false; if (!q.planes) return b.y > q.y1 - 1; const y = Math.max(...[-1, 1].flatMap(i => [-1, 1].map(k => topAt(q, clamp(b.x + i * b.r, q.x0, q.x1), clamp(b.z + k * b.r, q.z0, q.z1))))); return b.y > y - 5 && b.y < y + 3; };      // (b stands on box q, by its slope if it has one)
  // the things lying on it go with it (not what lies on the floor under it)
  function haul(boxes, o) { for (const k of pickups) if (!k.taken && boxes.some(q => q.mat !== 'D' && k.x > q.x0 && k.x < q.x1 && k.z > q.z0 && k.z < q.z1 && k.y > q.y1 - 1 && k.y < q.y1 + 6)) { k.x += o[0]; k.y += o[1]; k.z += o[2]; } }
  // the things lying in a space (guns, packs) before what holds them goes: call what it returns after, and each lies on what is there
  // now (what is left hanging comes down, what is inside something solid comes up onto it)
  const inSolid = (x, y, z) => nearQ(x, y, z, x, y, z).some(b => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1 && inPlanes(b, x, y, z));
  function lying(h) {
    const down = (k, y) => { const f = raycast(k.x, y, k.z, 0, -1, 0, 400); return f ? f.t : 400; };
    const ks = pickups.filter(k => !k.taken && k.x > h[0] - 1 && k.x < h[3] + 1 && k.z > h[2] - 1 && k.z < h[5] + 1 && k.y > h[1] - 1 && k.y < h[4] + 6).map(k => [k, clamp(down(k, k.y + 0.5) - 0.5, 0, 6)]);
    return () => { for (const [k, over] of ks) {
      const inIt = inSolid(k.x, k.y + 0.5, k.z), y = inIt ? h[4] + 8 : k.y + 0.5, t = down(k, y);
      if (t < 400 && (inIt || t - 0.5 > over + 0.5)) k.y = y - t + over;
    } };
  }
  // what comes back (a taken gun, a pack) while a thing is out of its place: laid on what is there now, not in the air where the
  // thing was nor inside where it is
  const met = new WeakSet();
  function arrivals() {
    const away = things.filter(t => t.state === 2 && (t.boxes || t.up)); if (!away.length) return;
    for (const k of pickups) {
      if (k.taken || met.has(k)) continue; met.add(k);
      for (const t of away) for (const h of [t.hull, hullOf(t.boxes || t.down)]) {
        if (k.x < h[0] || k.x > h[3] || k.z < h[2] || k.z > h[5] || k.y < h[1] - 1 || k.y > h[4] + 6) continue;
        const inIt = inSolid(k.x, k.y + 0.5, k.z), y = inIt ? h[4] + 8 : k.y + 0.5, f = raycast(k.x, y, k.z, 0, -1, 0, 400);
        if (f && (inIt || f.t > 7)) k.y = y - f.t + 1;
      }
    }
  }
  // start it moving: out of the world while it moves (drawn as meshes), back in at the end
  function start(t, dir, quiet, by) {
    if (t.state === 1) return false;
    const was = hullOf(t.boxes), o = dir > 0 ? t.end : [-t.end[0], -t.end[1], -t.end[2]], to = hullOf(t.boxes, o);
    // (a thing that falls hurts whoever is under it and puts them out of its way, one that carries runs into them; anything else, and
    // a fallen thing put back, waits)
    const riding = b => t.carry && t.boxes.some(q => on1(b, q));
    if ((!t.crush || (dir < 0 && !t.carry)) && bodies().some(b => !riding(b) && inBox(b, to, 0.2))) { if (!quiet) say('', 'Something is in the way.', 1.6); return false; }
    t.riders = t.carry ? new Map(bodies().filter(riding).map(b => [b, b.y - (dir > 0 ? 0 : t.end[1])])) : null; t.struck = new Set(); if (dir < 0) t.by = by;
    const lay = !t.crush || t.carry || dir < 0 ? null : lying(was);
    for (const b of t.boxes) removeBox(b);
    if (lay) lay(); else haul(t.boxes, o);
    for (const b of t.boxes) setAt(b, ZERO);          // (in its built place, to be drawn from there)
    t.state = 1; t.dir = dir; t.t = 0; t.at = dir > 0 ? ZERO : t.end; t.was = was;
    R.rebuildWorld(); fire('world', was);
    const c = midOf(was);
    Snd.at(t.sound || 'scrape', c[0], c[1], c[2]); fire('noise', c[0], c[1], c[2], 0.35);
    relink();
    return true;
  }
  function slide(t, dt) {
    t.t += dt;
    const done = t.t >= t.len, old = t.at;
    t.at = done ? (t.dir > 0 ? t.end : ZERO) : offset(t, t.dir > 0 ? t.t : t.len - t.t);
    const h = hullOf(t.boxes, t.at), d = [t.at[0] - old[0], t.at[1] - old[1], t.at[2] - old[2]], c = midOf(h);
    if (t.carry) {      // who stands on it goes with it, who is in its way is run into and pushed
      // (at the height it stood on it: its boxes are out of the world meanwhile)
      for (const [b, y] of t.riders) if (b === p ? himUp() : !b.dead) { b.x += d[0]; b.y = y + t.at[1] + 0.01; b.z += d[2]; b.vy = 0; b.onGround = true; b.fallD = 0; b.fallAt = b.y; }
      for (const b of bodies()) if (!t.riders.has(b) && t.boxes.some(q => q.mat !== 'D' && inBox(b, [q.x0 + t.at[0], q.y0 + t.at[1], q.z0 + t.at[2], q.x1 + t.at[0], q.y1 + t.at[1], q.z1 + t.at[2]], 0))) {
        if (!t.struck.has(b)) { t.struck.add(b); hurtBody(b, t.crush, c[0], c[2], t.by); }
        moveEnt(b, d[0] * 1.05, 0, d[2] * 1.05);
      }
    }
    if (!done) return;
    // whoever it comes down on: hurt, and put out of its way (the shortest way across)
    // (anything else: whoever stepped into its place while it moved is only put out of the way)
    const falls = t.dir > 0 && t.crush && !t.carry, fell = t.dir > 0 && t.steps.some(q => q[4] === 'fall');
    for (const b of bodies()) {
      if (t.carry) { const q = t.boxes.find(q => q.mat !== 'D' && inBox(b, [q.x0 + t.at[0], q.y0 + t.at[1], q.z0 + t.at[2], q.x1 + t.at[0], q.y1 + t.at[1], q.z1 + t.at[2]], 0)); if (q) shove(b, h); continue; }
      if (!inBox(b, h, 0)) continue;
      if (falls) hurtBody(b, t.crush, c[0], c[2], t.by);
      shove(b, h);
    }
    const lay = lying(h); for (const b of t.boxes) { setAt(b, t.at); put(b); } lay();
    order(); R.rebuildWorld(); fire('world', join(t.was, h));
    t.state = t.dir > 0 ? 2 : 0; t.wait = t.back || 0; t.riders = null;
    if (fell) { Snd.at(t.lands || 'thump', c[0], h[1], c[2], 0.9, 1.1); fire('noise', c[0], h[1], c[2], 0.6); puff(c[0], h[1] + 1, c[2], 14, [0.7, 0.66, 0.6], 30, 0.6, 60, 0.6); }
    relink();
  }

  // ================= things tipped over: one set of boxes for another =================
  // (a set built into the level, box objects, is in the world till the first reset: it is baked lying there)
  KINDS.swap = {
    init(t) {
      t.up = boxesOf(t.up); const k = t.up[0] || {};
      t.inWorld = (t.down || []).some(q => !Array.isArray(q));
      t.down = (t.down || []).map(q => Array.isArray(q) ? { x0: q[0], y0: q[1], z0: q[2], x1: q[3], y1: q[4], z1: q[5], mat: k.mat, color: k.color, pat: k.pat, cut: 0, bi: -1 } : q);
      for (const b of t.up.concat(t.down)) { of.set(b, t); b.cut = 0; }
      t.hull = hullOf(t.up);
      if (!t.preys) t.preys = [hullOf(t.down)].concat(list(t.zone));
    },
    act(t, by, bot) { if (t.state === 0) return tip(t, by); if (!t.toggle) return false; const ok = stand(t); if (!ok && !bot) say('', 'Something is in the way.', 1.6); return ok; },
    step(t, dt) { if (t.state === 2 && t.back && (t.wait -= dt) <= 0) stand(t); },
    home(t) { if (!t.inWorld && t.state === 0) return false; stand(t, true); return true; }
  };
  function tip(t, by) {
    t.by = by;
    const was = hullOf(t.up), h = hullOf(t.down), c = midOf(h), lay = lying(was);
    for (const b of t.up) removeBox(b);
    for (const b of bodies()) if (inBox(b, h, 0) || (t.falls && b.y > h[4] + 10 && t.up.some(q => on1(b, q)))) {
      if (t.crush && !(t.spare && b === by)) hurtBody(b, t.crush, (was[0] + was[3]) / 2, (was[2] + was[5]) / 2, by);
      if (inBox(b, h, 0)) { if (t.aside) shove(b, h); else if (b.y < h[4]) b.y = h[4] + 0.1; }
    }
    for (const b of t.down) put(b);
    lay(); t.state = 2; t.inWorld = true; t.wait = t.back || 0;
    order(); R.rebuildWorld(); fire('world', join(was, h));
    Snd.at(t.sound || 'clank', c[0], h[1] + 4, c[2], 1, 0.7); Snd.at('thump', c[0], h[1] + 2, c[2], 0.9, 0.9); fire('noise', c[0], h[1] + 2, c[2], 0.7);
    puff(c[0], h[1] + 2, c[2], 20, [0.7, 0.66, 0.6], 40, 0.6, 60, 0.6);
    if (t.onTip) t.onTip(t);
    relink();
    return true;
  }
  function stand(t, quiet) {
    const up = hullOf(t.up);
    const slope = b => t.up.some(q => q.mat !== 'D' && overlap(b, q));
    if (!quiet && bodies().some(b => inBox(b, up, 0.5) && (!t.up.some(q => q.planes) || slope(b)))) { t.wait = Math.max(t.wait, 3); return false; }      // (someone stands where it goes: a little later)
    const lay = lying(join(up, hullOf(t.down)));
    if (t.inWorld) for (const b of t.down) removeBox(b);
    if (t.state === 2) for (const b of t.up) put(b);
    lay();
    t.state = 0; t.inWorld = false; t.wait = 0;
    order(); R.rebuildWorld(); fire('world', join(up, hullOf(t.down)));
    if (!quiet) { const c = midOf(up); Snd.at(t.sound || 'clank', c[0], c[1], c[2], 0.7, 1.1); relink(); }
    return true;
  }

  // ================= things that fire along a line =================
  // how far along a ray it meets a body (its box, pad bigger), or Infinity
  function rayBody(b, o, d, pad) {
    const lo = [b.x - b.r - pad, b.y - pad, b.z - b.r - pad], hi = [b.x + b.r + pad, b.y + b.h + pad, b.z + b.r + pad];
    let t0 = 0, t1 = 1e9;
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) return Infinity; continue; }
      let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a]; if (ta > tb) { const s = ta; ta = tb; tb = s; }
      if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return Infinity;
    }
    return t0;
  }
  KINDS.fire = {
    init(t) { if (!t.preys) t.preys = b => { const m = rayBody(b, t.from, t.dir, t.pad || 0.4); return m > 4 && m < Infinity && !raycast(t.from[0], t.from[1], t.from[2], t.dir[0], t.dir[1], t.dir[2], m - 0.5); }; },
    act(t, by) {
      const o = t.from, d = t.dir, f = raycast(o[0], o[1], o[2], d[0], d[1], d[2], 700), max = f ? f.t : 700, pad = t.pad || 0.4, hb = rayBug(o[0], o[1], o[2], d, max, pad);
      let end = max, hit = hb ? hb.e : null; if (hb) end = hb.t;
      if (himUp()) { const m = rayBody(p, o, d, pad); if (m > 0 && m < end) { end = m; hit = p; } }
      if (hit) hurtBody(hit, t.dmg, o[0], o[2], by);
      else if (f && t.struck) t.struck(f, o[0] + d[0] * max, o[1] + d[1] * max, o[2] + d[2] * max);
      shotsOut.push({ o, d, end, t: 0, stuck: t.stick && !hit, stay: t.stick ? t.stay || 15 : 0.5 });
      if (t.foam) for (let s = 4; s < end; s += 6) puff(o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s, 3, t.foam, 14, 0.5, 60, 0.6);
      Snd.at(t.sound || 'pin', o[0], o[1], o[2], 1, t.pitch || 0.6); fire('noise', o[0], o[1], o[2], 0.7); puff(o[0], o[1], o[2], 6, [1, 0.9, 0.6], 30, 0.15, 0, 0.3);
      return true;
    }
  };

  // ================= things that hurt whoever is in a space for a while =================
  const FX = {
    spark(h) { const x = h[0] + Math.random() * (h[3] - h[0]), z = h[2] + Math.random() * (h[5] - h[2]); puff(x, h[1] + 1, z, 3, [0.7, 0.9, 1], 40, 0.2, 120, 0.25); Snd.at('spark', x, h[1] + 1, z, 0.5); },
    gas(h) { for (let i = 0; i < 4; i++) puff(h[0] + Math.random() * (h[3] - h[0]), h[1] + 2 + Math.random() * (h[4] - h[1]) * 0.6, h[2] + Math.random() * (h[5] - h[2]), 2, [0.45, 0.6, 0.2], 6, 0.9, -8, 1.4); },
    flame(h) { for (let i = 0; i < 5; i++) puff(h[0] + Math.random() * (h[3] - h[0]), h[1] + 1 + Math.random() * (h[4] - h[1]) * 0.5, h[2] + Math.random() * (h[5] - h[2]), 2, i & 1 ? [1, 0.45, 0.1] : [0.35, 0.55, 1], 14, 0.4, -90, 1); }
  };
  KINDS.burn = {
    init(t) { t.zones = list(t.zones); if (!t.preys) t.preys = t.zones; },
    act(t, by) { if (t.left > 0) return false; t.left = t.secs + (t.fuse || 0); t.tick = 0; t.by = by; const c = t.at || midOf(t.zones[0]); Snd.at(t.sound || 'click', c[0], c[1], c[2]); return true; },
    step(t, dt) {
      if (!(t.left > 0)) return;
      t.left -= dt; if (t.left > t.secs) return;
      const c = midOf(t.zones[0]);
      if (t.hum) Snd.hold('vacuum', clamp(1.2 - Math.hypot(p.x - c[0], p.y - c[1], p.z - c[2]) / 300, 0, 1) * t.hum[0], t.hum[1]);
      if ((t.tick -= dt) > 0) return;
      t.tick = t.every; fire('noise', c[0], c[1], c[2], t.loud == null ? 0.5 : t.loud);
      if (t.puffs) t.puffs(t); if (FX[t.fx]) for (const h of t.zones) FX[t.fx](h);
      for (const b of bodies()) if (!(t.spare && b === t.by) && inAny(b, t.zones, 0)) hurtBody(b, t.dmg, c[0], c[2], t.by);
    }
  };

  // ================= things that throw =================
  KINDS.toss = {
    init(t) { t.zones = list(t.zones); if (!t.preys) t.preys = t.zones; if (!t.at) t.at = midOf(t.zones[0]); },
    act(t, by) {
      const a = t.at;
      for (const b of bodies()) {
        if ((t.spare && b === by) || !inAny(b, t.zones, 0)) continue;
        if (t.dmg) hurtBody(b, t.dmg, a[0], a[2], by);
        if (t.v) fling(b, t.v); else { const dx = b.x - a[0], dz = b.z - a[2], l = Math.hypot(dx, dz) || 1; fling(b, [dx / l * t.out, t.up, dz / l * t.out]); }
      }
      Snd.at(t.sound || 'duster', a[0], a[1], a[2], 1, t.pitch || 0.7); fire('noise', a[0], a[1], a[2], t.loud == null ? 0.7 : t.loud);
      puff(a[0], a[1], a[2], 24, t.color || [0.8, 0.8, 0.8], 60, 0.4, 0, 0.6);
      if (t.shake && himUp() && Math.hypot(p.x - a[0], p.y - a[1], p.z - a[2]) < 200) shake = Math.max(shake, t.shake);
      return true;
    }
  };

  // ================= things that draw in =================
  KINDS.pull = {
    init(t) { if (!t.preys) t.preys = b => Math.hypot(b.x - t.mouth[0], b.z - t.mouth[2]) < t.pull * 0.8 && Math.abs(b.y - t.mouth[1]) < (t.tall || 12); },
    act(t, by) { if (t.left > 0) return false; t.left = t.secs; t.by = by; const c = t.at || t.mouth; Snd.at('click', c[0], c[1], c[2]); return true; },
    step(t, dt) {
      if (!(t.left > 0)) return;
      t.left -= dt; const m = t.mouth, a = t.at || m;
      Snd.hold(t.hold || 'vacuum', clamp(1.2 - Math.hypot(p.x - a[0], p.y - a[1], p.z - a[2]) / 300, 0.15, 1) * 0.6, t.pitch || 0.7);
      if (t.puffs) t.puffs(t);
      for (const b of bodies()) {
        const dx = m[0] - b.x, dy = m[1] - (b.y + 3), dz = m[2] - b.z, l = Math.hypot(dx, dy, dz);
        if (l > t.pull || (l > 2 && !t.through && raycast(b.x, b.y + 3, b.z, dx / l, dy / l, dz / l, l - 1))) continue;
        if (l > t.take) { moveEnt(b, dx / l * t.speed * dt, 0, dz / l * t.speed * dt); continue; }
        const o = t.out; puff(b.x, b.y + 3, b.z, 12, [0.8, 0.8, 0.8], 30, 0.3, 0, 0.5);
        if (t.dmg) hurtBody(b, t.dmg, b.x, b.z, t.by);
        b.x = o[0]; b.y = o[1]; b.z = o[2]; fling(b, t.throw);
        Snd.at('duster', o[0], o[1], o[2], 1, 0.7); puff(o[0], o[1], o[2], 16, [0.8, 0.8, 0.8], 50, 0.4, 40, 0.5);
      }
    },
    home(t) { t.left = 0; return false; }
  };

  // ================= the lights =================
  KINDS.dark = {
    init(t) { t.panels = (t.hide || []).flatMap(h => inside(h)).filter(b => b.pat === 4).map(b => [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1]).concat(t.cover || []); },
    act(t, by, bot) {
      if (dimmed) return false;
      dimmed = t; t.left = t.secs; const c = t.at; Snd.at('click', c[0], c[1], c[2], 1, 0.7); if (t.zap !== false) Snd.at('zap', c[0], c[1], c[2], 0.8); fire('noise', c[0], c[1], c[2], 0.5);
      say(t.title || 'LIGHTS OUT', (bot && by.bot.name ? by.bot.name + ' ' + t.did + '. ' : '') + t.sub.replace('#', t.secs), 3);
      return true;
    },
    step(t, dt) {      // (down at once, back with a flicker)
      if (!(t.left > 0)) return;
      t.left -= dt; R.dim = t.left > 0 ? t.dim : 1;
      if (t.left <= 0) { dimmed = null; Snd.at('click', t.at[0], t.at[1], t.at[2], 0.8, 1.2); say('', t.over || 'The lights are back.', 1.6); }
      else if (t.left < 0.5) R.dim = Math.random() < 0.5 ? 1 : t.dim;
    },
    home(t) { t.left = 0; R.dim = 1; dimmed = null; return false; }
  };

  // ================= a din to draw them off =================
  KINDS.lure = {
    act(t, by) { if (t.left > 0) return false; t.left = t.secs; t.tick = 0; t.by = by; return true; },
    step(t, dt) {
      if (!(t.left > 0)) return;
      t.left -= dt; if ((t.tick -= dt) > 0) return;
      t.tick = t.every; const a = t.at; Snd.at(t.sound || 'ping', a[0], a[1], a[2], 1, t.pitch || 1); fire('noise', a[0], a[1], a[2], t.loud);
    }
  };

  // ================= what the key does =================
  const of = new WeakMap();
  const cooling = t => t.cdT > 0 ? t.cdT : 0;
  const words = t => Array.isArray(t.text) ? t.text[t.state === 2 ? 1 : 0] : t.text;
  // could the key do something to it now
  const ready = t => t.state !== 1 && !(t.state === 2 && !t.toggle) && !(t.left > 0);
  // what the key would work at a hit of its ray: { name, text } or null
  function target(f, x, y, z) {
    const b = f.b; if (!b || !D0) return null;
    const t = of.get(b.src || b) || of.get(b);
    if (t && !t.spot) return ready(t) ? { name: t.name, text: words(t) } : null;
    for (const s of things) if (s.spot && ready(s) && list(s.spot).some(h => inZone(x, y, z, h, 0.5))) return { name: s.name, text: words(s) };
    return D0.target ? D0.target(f, x, y, z) : null;
  }
  // the thing with a button he is close to and roughly faces, in plain sight, when his ray meets nothing to work: { name, text } or null
  function nearby(d) {
    const x = p.x, y = p.y + EYE, z = p.z, fl = Math.hypot(d[0], d[2]) || 1; let best = null, bs = 1e9;
    for (const t of things) {
      if (!(t.button || t.near) || !ready(t)) continue;
      for (const h of list(t.spot)) {
        const v = [clamp(x, h[0], h[3]) - x, clamp(y, h[1], h[4]) - y, clamp(z, h[2], h[5]) - z], l = Math.hypot(v[0], v[1], v[2]), g = Math.hypot(v[0], v[2]);
        if (l > T.near) continue;
        const face = g < 3 ? 1 : (v[0] * d[0] + v[2] * d[2]) / g / fl; if (face < T.face || l * (2 - face) >= bs) continue;
        const f = l > 0.5 && raycast(x, y, z, v[0] / l, v[1] / l, v[2] / l, l - 0.3);
        if (f && !inZone(x + v[0] / l * f.t, y + v[1] / l * f.t, z + v[2] / l * f.t, h, 0.6)) continue;      // (something stands between)
        bs = l * (2 - face); best = { name: t.name, text: words(t), x: x + v[0], y: y + v[1], z: z + v[2] };
      }
    }
    return best;
  }
  // by: who works it (nothing: him, his key; an exterminator: no words to him for what it could not do)
  function act(name, at, by) {
    by = by || p;
    const t = byName[name], bot = by !== p;
    if (!t) return D0 && D0.act ? D0.act(name, at, by) : false;
    if (cooling(t)) { if (!bot && t.cd > 1 && t.cdT > 0.6) say('', t.soon || 'Not yet. Give it a moment.', 2); return false; }
    const did = KINDS[t.kind].act(t, by, bot);
    if (did && t.cd) t.cdT = t.cd;
    if (did) t.pushed = time;
    return did;
  }
  function onUse(f, d) {
    if (state !== 'play' || !D0) return null;
    const u = f ? f.t : 0, x = p.x + d[0] * u, y = p.y + EYE + d[1] * u, z = p.z + d[2] * u, g = (f && target(f, x, y, z)) || nearby(d);
    if (!g) return null;
    act(g.name, Object.assign({ x, y, z }, g));
    return g.name;
  }
  if (window.Secrets && Secrets.uses) Secrets.uses.push(onUse);

  // ================= the bots' map =================
  // the links through a thing's zone while it is out of its place are no way: sampled along node -> (the move's spot) -> node
  function relink() {
    if (!window.Ways || !Ways.on) return;
    const zones = things.filter(t => t.zone && t.state).flatMap(t => list(t.zone));
    for (const e of enemies) if (e.bot) { e.dest = null; e.go = null; e.route = null; }      // (the exterminators plan afresh once the link they are on is done: js/bots.js)
    if (!zones.length) { Ways.shut = null; return; }
    const shut = {}; let any = false;
    Ways.links.forEach((k, i) => {
      const pts = [Ways.nodes[k[0]]].concat(k.length > 4 ? [[k[4], k[5], k[6]]] : [], [Ways.nodes[k[1]]]);
      for (let j = 0; j + 1 < pts.length && !shut[i]; j++) {
        const a = pts[j], b = pts[j + 1], by = zones.filter(h => (a[0] > h[0] || b[0] > h[0]) && (a[0] < h[3] || b[0] < h[3]) && (a[1] + 3 > h[1] || b[1] + 3 > h[1]) && (a[1] + 3 < h[4] || b[1] + 3 < h[4]) && (a[2] > h[2] || b[2] > h[2]) && (a[2] < h[5] || b[2] < h[5]));
        if (!by.length) continue;
        const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 4) || 1;
        for (let u = 0; u <= n; u++) {
          const x = a[0] + (b[0] - a[0]) * u / n, y = a[1] + (b[1] - a[1]) * u / n + 3, z = a[2] + (b[2] - a[2]) * u / n;
          if (by.some(h => inZone(x, y, z, h, 0))) { shut[i] = any = true; break; }
        }
      }
    });
    Ways.shut = any ? shut : null;
  }

  // ================= the exterminators at the things =================
  // A job: { name, spots: [[x, y, z], ...] it is worked from, want(e, spots) -> the spot's number it would work it from now, or -1 }.
  // A spot off the bots' map (no node within 70 cm) is dropped at load, and a job with none left.
  const B = () => T.bots;
  const others = e => bodies().filter(b => b !== e);
  // someone it knows of: the one it fights, anyone in plain sight, anyone close by
  // (and for `mind` s after: one on its way to a thing keeps at it though the other is out of sight a moment)
  function knows(e, b) {
    if (sees(e, b)) { e.siteSaw = b; e.siteSawT = time; return true; }
    return e.siteSaw === b && time - e.siteSawT < B().mind;
  }
  function sees(e, b) {
    if (e.target === b) return true;
    const ey = e.y + (e.eye || 5), dx = b.x - e.x, dz = b.z - e.z, near = Math.hypot(dx, b.y - e.y, dz);
    if (near < B().hear) return true;      // (this close it hears them, seen or not)
    if (near > B().know || (window.Powerups && Powerups.hidden(b) && near > Powerups.tune.wrap.see)) return false;
    for (const h of [5, 2.5]) { const dy = b.y + h - ey, d = Math.hypot(dx, dy, dz); if (!raycast(e.x, ey, e.z, dx / d, dy / d, dz / d, d - 0.5)) return true; }
    return false;
  }
  const gap = (e, s) => Math.hypot(s[0] - e.x, s[1] - e.y, s[2] - e.z);
  const nearest = (e, spots) => { let w = -1, wd = 1e9; spots.forEach((s, i) => { const d = gap(e, s); if (d < wd) { wd = d; w = i; } }); return w; };
  const prey = (e, spots, hit) => others(e).some(b => hit(b) && knows(e, b)) ? nearest(e, spots) : -1;      // (the spots are out of each thing's way)
  // the one it backs off from
  const after = e => e.hurtBy && time - e.hurtBy.t < 6 ? e.hurtBy.who : e.target;
  const WANT = {
    prey: t => (e, s) => t.state || t.left > 0 ? -1 : prey(e, s, typeof t.preys === 'function' ? t.preys : b => inAny(b, t.preys, t.bots.pad || 0)),
    // out of the way of the one after it: from a spot nearer to it than to them, on its side
    block: t => (e, s) => {
      if (t.state || t.left > 0) return -1;
      if (e.flee) { const a = after(e), w = nearest(e, s); if (a && w >= 0 && gap(a, s[w]) > gap(e, s[w]) + 20 && gap(a, s[w]) < 260) return w; }
      return WANT.prey(t)(e, s);
    },
    // the lights: backing off hurt; a sniper or a camper with no one on it, now and then
    dark: t => (e, s) => {
      if (dimmed) return -1;
      if (e.flee) return nearest(e, s);
      if (e.bot.style === 'rusher' || e.target) return -1;
      if (!e.siteDark) e.siteDark = time + B().dark[0] + Math.random() * (B().dark[1] - B().dark[0]);
      if (time < e.siteDark) return -1;
      const w = nearest(e, s); if (gap(e, s[w]) > B().darkSeek) { e.siteDark = 0; return -1; }      // (too far just now: it thinks of it again later)
      return w;
    },
    lure: t => (e, s) => t.left > 0 || !e.flee ? -1 : nearest(e, s)
  };
  function jobs() {
    const out = [];
    for (const t of things) {
      if (!t.bots) continue;
      const w = t.bots.want || (t.kind === 'dark' ? 'dark' : t.kind === 'lure' ? 'lure' : 'prey'), fn = typeof w === 'function' ? w : WANT[w](t);
      // only the spots on their map
      const spots = t.bots.spots.filter(q => { const v = Ways.nodes[Ways.near(q[0], q[1], q[2])]; return v && Math.hypot(v[0] - q[0], v[2] - q[2]) < 70 && Math.abs(v[1] - q[1]) < 12; });
      if (spots.length) out.push({ name: t.name, kind: t.kind, spots, want: (e, s) => cooling(t) ? -1 : fn(e, s) });
    }
    return out;
  }
  const far = (e, q) => Math.hypot(q[0] - e.x, q[2] - e.z);
  function botsWork(dt) {
    if (!window.Bots || !window.Ways || !Ways.on) return;
    if (!jobsMade) { JOBS = jobs(); jobsMade = true; }
    for (const e of enemies) {
      if (!e.bot || !e.body || e.dead || e.hp <= 0 || (e.siteT = (e.siteT || 0) - dt) > 0) continue;
      e.siteT = 0.25;
      if (time < (e.siteCd || 0)) continue;
      if (D0.bot && D0.bot(e)) continue;
      let best = null, bd = 1e9, kept = false;
      for (const j of JOBS) {
        const w = j.want(e, j.spots); if (w < 0 || !j.spots[w]) continue;
        const s = j.spots[w], d = far(e, s), level = Math.abs(s[1] - e.y) < 12;      // (as far up or down as a spot's node may be: jobs())
        if (d < B().reach && level) {
          if (act(j.name, null, e)) { e.siteCd = time + B().cd; e.siteLast = null; if (j.kind === 'dark') e.siteDark = 0; }
          if (e.errand && e.errand.job === j) e.errand = null;
          best = null; kept = true; break;
        }
        if (e.errand && e.errand.job === j) kept = true;
        if (Math.abs(s[1] - e.y) < B().storey && d < (j.kind === 'dark' && !e.flee ? B().darkSeek : B().seek) && d < bd) { best = j; bd = d; best.w = w; }
      }
      if (e.errand && e.errand.job && !kept) e.errand = null;      // (no longer worth it: they moved, someone else worked it)
      // (one it set out for a moment ago and did not get to work, the way to its spot blocked or too long: left be for `again` s)
      if (best && !e.errand && !(time < ((e.siteSkip = e.siteSkip || {})[best.name] || 0))) {
        const secs = best.kind === 'dark' ? B().darkSecs : B().secs;
        if (e.siteLast === best.name && time - e.siteLastT < secs + 4) { e.siteSkip[best.name] = time + B().again; e.siteLast = null; }
        else { const s = best.spots[best.w]; e.errand = { x: s[0], y: s[1], z: s[2], until: time + secs, job: best }; e.siteLast = best.name; e.siteLastT = time; }
      }
    }
  }

  // ================= each frame =================
  let early = (params.get('use') || '').split(',').filter(Boolean);
  on('update', dt => {
    if (!D0) return;
    if (state !== 'play') { R.dim = 1; return; }      // (the menus and the end of a match are never drawn in the dark)
    for (const t of things) { if (t.cdT > 0) t.cdT -= dt; const k = KINDS[t.kind]; if (k.step) k.step(t, dt); }
    if (early.length) { const w = early; early = []; for (const n of w) act(n); }
    botsWork(dt);
    for (const n of shotsOut) n.t += dt;
    if (shotsOut.length && shotsOut[0].t > shotsOut[0].stay) shotsOut.shift();
    if (D0.update) D0.update(dt);
    arrivals();
    // the words under the crosshair: what the key would do here (looked for a few times a second)
    if (--promptF <= 0) {
      promptF = 6; prompt = '';
      const cy = Math.cos(p.pitch), d = [Math.sin(p.yaw) * cy, Math.sin(p.pitch), -Math.cos(p.yaw) * cy], ey = p.y + EYE, f = raycast(p.x, ey, p.z, d[0], d[1], d[2], T.reach);
      const g = (f && target(f, p.x + d[0] * f.t, ey + d[1] * f.t, p.z + d[2] * f.t)) || nearby(d);
      if (g) { const t = byName[g.name], c = t ? cooling(t) : 0; prompt = g.text + (c > 0.6 ? ' (' + Math.ceil(c) + ' s)' : ''); }
    }
  });
  on('hud', (ctx, w, h) => {
    if (!prompt || state !== 'play') return;
    const key = Pad.inUse ? 'Y' : Touch.inUse ? 'USE' : 'G';
    ctx.save(); ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(key + ': ' + prompt, w / 2 + 1, h * 0.6 + 1);
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(key + ': ' + prompt, w / 2, h * 0.6); ctx.restore();
  });
  // while it moves a thing is drawn as meshes (a sloping one as a slab lying along its slope); the nails' streaks and the nails left
  // standing in what they hit; the switches; the dark covers over the lit panels
  const CUBE = R.addMesh(MeshKit.box(2, 2, 2)), O = { tex: 0, tint: null, lit: null, gloss: 0.1, glow: false, alpha: 1 };
  const WOODEN = new Set([2, 12, 16, 19, 20]), STEEL = [0.8, 0.82, 0.85], HOT = [1, 0.9, 0.6], OFF = [0.03, 0.03, 0.035], LOW = [0.5, 0.5, 0.5];
  const slab = (c, col, lit, glow) => R.box((c[0] + c[3]) / 2, (c[1] + c[4]) / 2, (c[2] + c[5]) / 2, (c[3] - c[0]) / 2, (c[4] - c[1]) / 2, (c[5] - c[2]) / 2, 1, 0, col, glow ? 4 : 0, lit);
  const BALL = R.addMesh(MeshKit.ellipsoid(1, 1, 1, { around: 14, along: 8 })), BALLO = { tex: 0, tint: null, lit: null, gloss: 0.8, glow: false, alpha: 1 };
  const ball = (h, c, lit, glow) => { BALLO.tint = c; BALLO.lit = lit || undefined; BALLO.glow = !!glow; R.mesh(BALL, M4.basis(R.mat(), (h[0] + h[3]) / 2, (h[1] + h[4]) / 2, (h[2] + h[5]) / 2, [(h[3] - h[0]) / 2, 0, 0], [0, (h[4] - h[1]) / 2, 0], [0, 0, (h[5] - h[2]) / 2]), BALLO); };
  // a button: a dark collar, the dome in it, and a halo that beats round it (one unit across its radius, facing up)
  const COLLAR = R.addMesh(MeshKit.lathe([[1.5, 0], [1.5, 0.3], [1.35, 0.5], [1.12, 0.5], [1.12, 0.12]], { sides: 20, cap: false })), DOME = R.addMesh(MeshKit.lathe([[1.08, 0], [1.08, 0.4], [0.95, 0.68], [0.6, 0.88], [0, 0.95]], { sides: 20 })),
    HALO = [1.7, 2.2, 2.9].map(r => R.addMesh(MeshKit.lathe([[1.2, 0.1], [r, 0.05]], { sides: 20, cap: false, flip: true }))), RIM = [0.13, 0.13, 0.14], BC = [0, 0, 0], BO = { tex: 0, tint: BC, lit: null, gloss: 0, glow: true, alpha: 1 }, CO = { tex: 0, tint: RIM, lit: null, gloss: 0.6, glow: false, alpha: 1 };
  const list2 = v => Array.isArray(v) ? v : [v];
  function button(t, b) {
    const a = b.at, n = b.n, r = b.r; if (!R.visible(a[0], a[1], a[2], r * 3, 500)) return;
    const live = ready(t) && !cooling(t) && !b.off, since = time - (t.pushed === undefined ? -9 : t.pushed), beat = 0.5 + 0.5 * Math.sin(time * 4);
    const X = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [n[2], 0, -n[0]], xl = Math.hypot(X[0], X[1], X[2]); X[0] /= xl; X[1] /= xl; X[2] /= xl;
    const Z = [X[1] * n[2] - X[2] * n[1], X[2] * n[0] - X[0] * n[2], X[0] * n[1] - X[1] * n[0]];
    const put = (id, o, d) => R.mesh(id, M4.basis(R.mat(), a[0] + n[0] * d, a[1] + n[1] * d, a[2] + n[2] * d, X, n, Z, r), o);
    CO.lit = R.lightAt(a[0] + n[0] * 2, a[1] + n[1] * 2, a[2] + n[2] * 2); put(COLLAR, CO, 0);
    const k = live ? 0.8 + 0.35 * beat : 0.3; for (let i = 0; i < 3; i++) BC[i] = b.c[i] * k + (live ? 0.12 * beat : 0);
    BO.alpha = 1; put(DOME, BO, live ? (since < 0.25 ? -0.6 * r * (1 - since / 0.25) : 0) : -0.45 * r);
    if (live) HALO.forEach((h, i) => { for (let j = 0; j < 3; j++) BC[j] = b.c[j]; BO.alpha = (0.06 + 0.12 * beat) * (1 - i * 0.2); put(h, BO, 0.1); });
  }
  on('draw', () => {
    if (!D0) return;
    for (const t of things) {
      if (t.button) for (const b of list2(t.button)) button(t, b);
      if (t.marks) for (const m of t.marks) { const c = midOf(m); if (R.visible(c[0], c[1], c[2], 6)) (m[8] ? ball : slab)(m, m[6], m[7] ? null : R.lightAt(c[0], m[4] + 1, c[2]), m[7]); }
      if (t === dimmed) for (const q of t.panels) slab([q[0] - 0.4, q[1] - 0.4, q[2] - 0.4, q[3] + 0.4, q[4] + 0.4, q[5] + 0.4], q[6] || OFF, LOW);
      if (t.kind !== 'move' || t.state !== 1) continue;
      const o = t.at, h = hullOf(t.boxes, o), c = midOf(h), lit = [[c[0], h[4] + 1, c[2]], [h[0] - 2, c[1], c[2]], [h[3] + 2, c[1], c[2]], [c[0], c[1], h[2] - 2], [c[0], c[1], h[5] + 2]].map(q => R.lightAt(q[0], q[1], q[2])).reduce((a, b) => b[0] + b[1] + b[2] > a[0] + a[1] + a[2] ? b : a);      // (by its brightest side)
      const hid = R.skinsMoving(t.boxes, o, lit);      // (models in their place: js/props.js)
      for (const b of t.boxes) {
        if (hid.has(b)) continue;
        O.tint = b.color; O.lit = lit; O.glow = b.pat === 4; O.tex = WOODEN.has(b.pat) ? R.TEX_WOOD : R.TEX_PLAIN;
        const ph = R.photoBox(b); if (ph) { O.tint = ph.tint; O.tex = ph.tex; }
        const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2, X = [(b.x1 - b.x0) / 2, 0, 0], Y = [0, (b.y1 - b.y0) / 2, 0], Z = [0, 0, (b.z1 - b.z0) / 2];
        let my = cy;
        if (b.planes) { const e = 0.01, a = topAt(b, b.x0 + e, cz), c = topAt(b, b.x1 - e, cz), g = topAt(b, cx, b.z0 + e), k = topAt(b, cx, b.z1 - e); X[1] = (c - a) / 2; Z[1] = (k - g) / 2; Y[1] = 1.5; my = (a + c) / 2 - 1.5; }
        R.mesh(ph ? ph.id : CUBE, M4.basis(R.mat(), cx + o[0], my + o[1], cz + o[2], X, Y, Z), O);
      }
    }
    for (const n of shotsOut) {
      const q = n.end / 2, d = n.d;
      if (n.t < 0.1) R.box(n.o[0] + d[0] * q, n.o[1] + d[1] * q, n.o[2] + d[2] * q, Math.max(0.12, Math.abs(d[0]) * q), Math.max(0.12, Math.abs(d[1]) * q), Math.max(0.12, Math.abs(d[2]) * q), 1, 0, HOT, 4);
      else if (n.stuck) { const s = n.end - 2.5, x = n.o[0] + d[0] * s, y = n.o[1] + d[1] * s, z = n.o[2] + d[2] * s; R.box(x, y, z, Math.max(0.22, Math.abs(d[0]) * 2.5), Math.max(0.22, Math.abs(d[1]) * 2.5), Math.max(0.22, Math.abs(d[2]) * 2.5), 1, 0, STEEL, 6, R.lightAt(x, y, z)); }
    }
  });

  // ================= a new match =================
  // def: an arena's table (above). Its boxes are looked up at the first start, with the level as it was built.
  function setup(def) { D0 = def; things = []; byName = {}; }
  function load() {
    for (const q of D0.things) {
      if (!q) continue;
      const t = Object.assign(Object.create(q), { state: 0, left: 0, cdT: 0, t: 0, wait: 0 }), k = KINDS[t.kind];      // (its numbers are read through to the table: js/worksite.js's are its tune's)
      if (!k) { oops('usables', new Error('no kind ' + t.kind + ': ' + t.name)); continue; }
      const pr = t.bots && t.bots.prey; if (pr) t.preys = typeof pr === 'function' ? pr : list(pr);
      if (k.init) k.init(t);
      if ((t.kind === 'move' && !t.boxes.length) || (t.kind === 'swap' && !t.up.length)) { oops('usables', new Error('no boxes for ' + t.name)); continue; }      // (the level was changed under it)
      things.push(t); byName[t.name] = t;
    }
  }
  on('reset', () => {
    if (!D0) return;
    if (!things.length) load();
    let any = false;
    for (const t of things) { const k = KINDS[t.kind]; if (k.home && k.home(t)) any = true; t.left = 0; t.cdT = 0; t.by = null; t.pushed = -9; }
    if (any) { order(); R.rebuildWorld(true); }
    JOBS = []; jobsMade = false; shotsOut = []; dimmed = null; R.dim = 1; prompt = '';
    if (window.Ways) Ways.shut = null;
    if (D0.reset) D0.reset();
  });
  if (MODE === 'deathmatch' && L.use) setup(L.use);
})();
