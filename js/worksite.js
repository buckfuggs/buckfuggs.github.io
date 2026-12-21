// Buck Fuggs — the worksite's working parts (Greg 12-21: "I want the use function to be utilized more in the deathmatch to interact
// with the map"). Everything here is worked with the use key (G; js/secrets.js asks Secrets.uses first) at a thing of the level's
// `L.site` (levels/worksite.js); a level without one gets none of it.
//   fresh drywall   a sheet hung with a few screws (a box with `fresh`): two knocks with the use key or a punch in the same bay break
//                   it, a blast near it at once. Hit low, the hole is a way through (the bay's width, 32 high); hit higher, a slot to
//                   look and shoot through. Carve.cut makes the hole, so a new match mends them all. Taped drywall never breaks.
//   things that slide or fall (THINGS): the finished room's pocket door and the loft hatch's cover (the use key again puts them
//                   back), the cover over the prize room's slot, the plywood by the loft's doorway (its prop kicked out, it falls
//                   across the doorway; stood up again after `back` s), the plank across the stairwell (kicked off, it falls onto
//                   the stair; laid again after `back` s), the bundle of 2x4s on the upstairs edge (shoved off, it lands in the
//                   living room and stays). What falls hurts whoever is under it (`crush`).
//   the stepladder  pushed over: whoever is on it comes down with it, whoever it lands on is hurt; stood up again after `back` s.
//   the nail gun    on the floor by the front door, aimed east across the hall's south end: the use key fires a nail along its line.
//   the table saw   its pedal on the floor runs the blade `saw.secs` s: anyone on the table by the blade is cut.
//   the breaker     on the spider box in the utility room: the work lights go out for `dark.secs` s (R.dim), for everyone: the
//                   exterminators see by the same light (js/bots.js). The flashlights still work.
//   the shop vac    its switch runs it `vac.secs` s: whoever is near its nozzle in the hall is drawn to it, goes up the hose and is
//                   thrown out of the vac in the utility room.
//   (the air jet in the living room is a plain `launch` box of the level: it needs nothing from here.)
// For the exterminators (js/ways.js): a thing out of its place shuts the links of their map that go through its `zone` (Ways.shut),
// so they go round a shut door or a missing plank. They work the things too (Greg 12-21: "make the bots use the Use key too"; JOBS
// below): one that knows of someone where a thing would get them (in the nail gun's line, on the saw's table, by the vac's nozzle, on
// or under the plank, under the bundle, on or by the ladder, in the plywood's doorway) and is within `bots.seek` cm of the spot it is
// worked from goes there (js/bots.js e.errand) and works it; one backing off hurt shuts the pocket door between itself and the one
// after it, or throws the breaker; a sniper or a camper throws the breaker now and then (the dark is theirs); one standing about by
// the shut door opens it; one after someone behind fresh drywall right in front of it knocks it through.
// A frag by any of it is his who worked it (an exterminator's own trap getting itself is nobody's).
// Worksite.tune holds every number (guesses for Greg to tune). Worksite.act(name) works a thing as the key would ('door', 'hatch',
// 'cover', 'ply', 'bridge', 'bundle', 'ladder', 'nailer', 'saw', 'breaker', 'vac'); Worksite.state(name) -> 0 as built, 1 moving,
// 2 out of place; Worksite.strike(x, y, z, hard) hits the fresh sheet there. tools/test-worksite.js
(function () {
  'use strict';
  const T = {
    sheet: { hits: 2, door: 40, high: 32, slot: [18, 12], blast: [0.8, 22] },      // knocks to break a bay; a hit under `door` cm makes the way through, `high` tall; else a slot this wide and high; a noise this loud breaks sheets within this many cm
    crush: { bridge: 14, bundle: 20, ladder: 8, ply: 6 },                           // what a falling thing does to whoever is under it (an exterminator's life is 32)
    back: { ply: 40, bridge: 40, ladder: 45 },                                      // seconds before it is put back as it was
    nail: { dmg: 18, cd: 0.9, from: [117, 3, 410], dir: [1, 0, 0], stay: 15 },
    saw: { secs: 4, dmg: 10, every: 0.2, zone: [42, 88, 212, 78, 100, 234] },
    dark: { secs: 10, cd: 30, dim: 0.06 },
    vac: { secs: 8, pull: 40, speed: 34, mouth: [294, 3.5, 127.5], take: 5, out: [356, 64, 126], throw: [0, 45, -75] },
    reach: 12,
    // the exterminators at the things: cm from a thing's spot it works it from; cm to the spot it will go for it; seconds it tries;
    // seconds before it works anything again; cm it knows of someone from, in plain sight, and this close unseen, and seconds it still knows of them after; a spot further up or down than this is another storey's (not gone for); seconds it leaves a thing be that it set out for and could not work; a sniper or camper thinks of the breaker
    // every so many seconds, within this many cm of it; cm from the shut door one standing about opens it
    bots: { reach: 10, seek: 160, secs: 6, cd: 1.5, know: 450, hear: 130, mind: 4, storey: 40, again: 12, dark: [20, 45], darkSeek: 320, open: 110 }
  };
  let things = [], byName = {}, hits = new Map(), nails = [], dark = 0, darkCd = 0, sawT = 0, sawTick = 0, vacT = 0, nailCd = 0, busy = false, prompt = '', promptF = 0;
  let JOBS = [], jobsMade = false, sawBy = null;      // (sawBy, a thing's `by`, lad.by: who worked it, him or an exterminator, for the frag)
  const of = new WeakMap();
  const lad = { down: false, in: true, t: 0, zone: [184, 0, 284, 216, 200, 316] };      // (in: the lying set is in the world, as the level is built and baked)
  const W = window.Worksite = { tune: T, act, get jobs() { return JOBS; }, state: n => n === 'ladder' ? (lad.down ? 2 : 0) : (byName[n] || {}).state || 0, strike: (x, y, z, hard) => { const b = sheetAt(x, y, z); return b ? strike(b, x, y, z, hard) : null; }, get dark() { return dark > 0; }, get saw() { return sawT > 0; }, get vac() { return vacT > 0; } };
  const site = L.site;
  if (!site) return;
  const UPY = (L.floors && L.floors[1]) || 256, FLOOR2 = 268;
  const heart = () => (window.Bots && Bots.tune && Bots.tune.heart) || 4;

  // ---- bodies: him and the exterminators ----
  const himUp = () => state === 'play' && p.hp > 0 && !Death.on;
  const bodies = () => { const out = himUp() ? [p] : []; for (const e of enemies) if (e.bot && !e.dead && e.hp > 0) out.push(e); return out; };
  // by: who worked the thing (null or him: his; an exterminator: its frag, or nobody's when it gets itself)
  function hurtBody(b, d, fx, fz, by) {
    const bot = by && by !== p && by.bot && window.Bots ? by : null;
    if (b === p) { if (bot) Bots.hurtHim(bot, d, fx, fz); else hurt(GAME.php ? d / heart() : Math.max(1, Math.round(d / heart())), fx, fz); }
    else if (bot === b) { Hit.by = 'script'; dmgEnemy(b, d); }
    else if (bot) { Bots.blame(b, bot); dmgEnemy(b, d); }
    else { Hit.by = 'site'; dmgEnemy(b, d); }
  }
  const inBox = (b, h, pad) => b.x + b.r > h[0] - pad && b.x - b.r < h[3] + pad && b.z + b.r > h[2] - pad && b.z - b.r < h[5] + pad && b.y < h[4] && b.y + b.h > h[1];
  const hullOf = (boxes, o) => { const h = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const b of boxes) { h[0] = Math.min(h[0], b.x0 + o[0]); h[1] = Math.min(h[1], b.y0 + o[1]); h[2] = Math.min(h[2], b.z0 + o[2]); h[3] = Math.max(h[3], b.x1 + o[0]); h[4] = Math.max(h[4], b.y1 + o[1]); h[5] = Math.max(h[5], b.z1 + o[2]); } return h; };
  const join = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])];
  // boxes into and out of the world, keeping their place in the order the world was built in (as js/secrets.js's movers)
  const put = b => { const seq = b.seq; addBox(b); b.seq = seq; };
  const order = () => { const by = (a, b) => a.seq - b.seq; L.boxes.sort(by); solids.sort(by); };
  const shift = (boxes, o, s) => { for (const b of boxes) { b.x0 += o[0] * s; b.x1 += o[0] * s; b.y0 += o[1] * s; b.y1 += o[1] * s; b.z0 += o[2] * s; b.z1 += o[2] * s; } };

  // ================= the things that slide or fall =================
  // steps: [[dx, dy, dz, seconds, 'fall'?], ...] one after another. toggle: the key puts it back. back: seconds before it is put back
  // by itself. zone: the links of the bots' map through this space are shut while it is out of place. crush: see above.
  function thing(name, boxes, steps, o) {
    if (!boxes || !boxes[0]) return;
    const t = Object.assign({ name, boxes, steps, state: 0, t: 0, at: [0, 0, 0], dir: 1, wait: 0 }, o);
    t.len = steps.reduce((s, x) => s + x[3], 0); t.end = steps.reduce((s, x) => [s[0] + x[0], s[1] + x[1], s[2] + x[2]], [0, 0, 0]);
    things.push(t); byName[name] = t;
    for (const b of boxes) of.set(b, t);
  }
  const ease = u => u * u * (3 - 2 * u);
  function offset(t, s) {
    const o = [0, 0, 0];
    for (const q of t.steps) { const u = q[3] > 0 ? clamp(s / q[3], 0, 1) : 1, k = q[4] === 'fall' ? u * u : ease(u); o[0] += q[0] * k; o[1] += q[1] * k; o[2] += q[2] * k; s -= q[3]; if (u < 1) break; }
    return o;
  }
  // start it moving: out of the world while it moves (drawn as meshes), back in at the end
  function move(t, dir, quiet) {
    if (t.state === 1) return false;
    const to = hullOf(t.boxes, dir > 0 ? t.end : [-t.end[0], -t.end[1], -t.end[2]]);
    // (a thing that falls hurts whoever is under it and puts them out of its way; anything else, and a fallen thing put back, waits)
    if ((!t.crush || dir < 0) && bodies().some(b => inBox(b, to, 0.2))) { if (!quiet) say('', 'Something is in the way.', 1.6); return false; }
    const was = hullOf(t.boxes, [0, 0, 0]);
    for (const b of t.boxes) removeBox(b);
    if (dir < 0) shift(t.boxes, t.end, -1);          // (back in its built place, to be drawn from there)
    t.state = 1; t.dir = dir; t.t = 0; t.at = dir > 0 ? [0, 0, 0] : t.end.slice(); t.was = was;
    R.rebuildWorld(); fire('world', was);
    const c = [(was[0] + was[3]) / 2, (was[1] + was[4]) / 2, (was[2] + was[5]) / 2];
    Snd.at(t.sound || 'scrape', c[0], c[1], c[2]); fire('noise', c[0], c[1], c[2], 0.35);
    relink();
    return true;
  }
  function step(t, dt) {
    t.t += dt;
    const done = t.t >= t.len;
    t.at = done ? (t.dir > 0 ? t.end.slice() : [0, 0, 0]) : offset(t, t.dir > 0 ? t.t : t.len - t.t);
    if (!done) return;
    const h = hullOf(t.boxes, t.at);
    // whoever it comes down on: hurt, and put out of its way (the shortest way across)
    // (anything else: whoever stepped into its place while it moved is only put out of the way)
    const falls = t.dir > 0 && t.crush;
    for (const b of bodies()) if (inBox(b, h, 0)) {
      if (falls) hurtBody(b, t.crush, (h[0] + h[3]) / 2, (h[2] + h[5]) / 2, t.by);
      const w = [[h[0] - b.r - b.x, 0], [h[3] + b.r - b.x, 0], [0, h[2] - b.r - b.z], [0, h[5] + b.r - b.z]].sort((a, c) => Math.hypot(a[0], a[1]) - Math.hypot(c[0], c[1]))[0];
      moveEnt(b, w[0] * 1.02, 0, w[1] * 1.02);
    }
    if (t.dir > 0) shift(t.boxes, t.end, 1);
    for (const b of t.boxes) put(b);
    order(); R.rebuildWorld(); fire('world', join(t.was, h));
    t.state = t.dir > 0 ? 2 : 0; t.wait = t.back || 0;
    if (t.steps.some(q => q[4] === 'fall') && t.dir > 0) { Snd.at('thump', (h[0] + h[3]) / 2, h[1], (h[2] + h[5]) / 2, 0.9, 1.1); fire('noise', (h[0] + h[3]) / 2, h[1], (h[2] + h[5]) / 2, 0.6); puff((h[0] + h[3]) / 2, h[1] + 1, (h[2] + h[5]) / 2, 14, [0.7, 0.66, 0.6], 30, 0.6, 60, 0.6); }
    relink();
  }
  // as it was built, at once (a new match)
  function home(t) {
    if (t.state === 0) return;
    if (t.state === 2) { for (const b of t.boxes) removeBox(b); shift(t.boxes, t.end, -1); }
    else if (t.dir > 0) { /* moving out: its corners are the built ones */ }
    for (const b of t.boxes) put(b);
    t.state = 0; t.t = 0; t.at = [0, 0, 0]; t.wait = 0;
  }

  // ================= the stepladder =================
  function topple(by) {
    if (lad.down || !site.ladder) return false;
    lad.by = by;
    const L2 = site.ladder, was = hullOf(L2.up, [0, 0, 0]), h = hullOf(L2.down, [0, 0, 0]);
    for (const b of L2.up) removeBox(b);
    for (const b of bodies()) if (inBox(b, h, 0)) { hurtBody(b, T.crush.ladder, was[0], (was[2] + was[5]) / 2, by); if (b.y < h[4]) b.y = h[4] + 0.1; }
    for (const b of L2.down) put(b);
    lad.down = true; lad.in = true; lad.t = T.back.ladder;
    order(); R.rebuildWorld(); fire('world', join(was, h));
    Snd.at('clank', 100, 4, 300, 1, 0.7); Snd.at('thump', 100, 2, 300, 0.9, 0.9); fire('noise', 100, 2, 300, 0.7);
    puff(100, 2, 300, 20, [0.7, 0.66, 0.6], 40, 0.6, 60, 0.6);
    relink();
    return true;
  }
  function stand(quiet) {
    const L2 = site.ladder; if (!L2) return;
    const up = hullOf(L2.up, [0, 0, 0]);
    if (!quiet && bodies().some(b => inBox(b, up, 0.5))) { lad.t = 3; return; }      // (someone stands where it goes: a little later)
    if (lad.in) for (const b of L2.down) removeBox(b);
    if (lad.down) for (const b of L2.up) put(b);
    lad.down = false; lad.in = false; lad.t = 0;
    order(); R.rebuildWorld(); fire('world', join(up, hullOf(L2.down, [0, 0, 0])));
    if (!quiet) { Snd.at('clank', 200, 90, 300, 0.7, 1.1); relink(); }
  }

  // ================= fresh drywall =================
  const sheetAt = (x, y, z) => { const q = nearQ(x - 0.7, y - 0.7, z - 0.7, x + 0.7, y + 0.7, z + 0.7); for (let i = 0; i < q.length; i++) if ((q[i].src || q[i]).fresh) return q[i]; return null; };
  function strike(b, x, y, z, hard) {
    const s = b.src || b, thinX = s.x1 - s.x0 < s.z1 - s.z0, a = thinX ? z : x, g = Math.floor(a / 40) * 40, lo = g + 4, hi = g + 36;
    const fy = y >= UPY ? FLOOR2 : 0, low = y - fy < T.sheet.door;
    const key = (thinX ? 'x' + s.x0 : 'z' + s.z0) + ':' + g + ':' + (low ? 'd' + fy : Math.round(y / 14));
    const n = (hits.get(key) || 0) + (hard ? T.sheet.hits : 1); hits.set(key, n);
    if (n < T.sheet.hits) {
      Snd.at('crack', x, y, z, 0.8, 0.8); puff(x, y, z, 8, [0.82, 0.82, 0.8], 14, 0.5, 60, 0.4); fire('noise', x, y, z, 0.3);
      if (!hard && window.Toast && Toast.first && Toast.first('sheet')) say('', 'It gives. Once more.', 2);
      return 'crack';
    }
    hits.delete(key);
    const sw = T.sheet.slot[0] / 2, sh = T.sheet.slot[1] / 2, c = clamp(a, lo + sw, hi - sw);
    const a0 = low ? lo : c - sw, a1 = low ? hi : c + sw, y0 = low ? fy + 2 : y - sh, y1 = low ? fy + 2 + T.sheet.high : y + sh;
    const hole = thinX ? [s.x0, y0, a0, s.x1, y1, a1] : [a0, y0, s.z0, a1, y1, s.z1];
    busy = true;
    const cut = Carve.cut ? Carve.cut(hole) : 0;
    busy = false;
    if (cut) { Snd.at('crunch', x, y, z, 1, 0.7); puff(x, y, z, 26, [0.85, 0.85, 0.83], 34, 0.8, 110, 0.6); fire('noise', x, y, z, 0.6); }
    return cut ? 'broken' : null;
  }
  on('knock', (x, y, z) => { const b = sheetAt(x, y, z); if (b) strike(b, x, y, z, false); });
  // a blast near a fresh sheet breaks it where it is nearest
  on('noise', (x, y, z, loud) => {
    if (busy || !(loud >= T.sheet.blast[0])) return;
    const r = T.sheet.blast[1], q = nearQ(x - r, y - r, z - r, x + r, y + r, z + r).filter(b => (b.src || b).fresh).slice(0, 3);
    for (const b of q) strike(b, clamp(x, b.x0, b.x1), clamp(y, b.y0 + 1, b.y1 - 1), clamp(z, b.z0, b.z1), true);
  });

  // ================= the nail gun =================
  function nail(by) {
    if (nailCd > 0) return false;
    nailCd = T.nail.cd;
    const o = T.nail.from, d = T.nail.dir, f = raycast(o[0], o[1], o[2], d[0], d[1], d[2], 700), max = f ? f.t : 700;
    const hb = rayBug(o[0], o[1], o[2], d, max, 0.4);
    let end = max, hit = hb ? hb.e : null; if (hb) end = hb.t;
    if (himUp() && Math.abs(p.z - o[2]) < p.r + 0.4 && o[1] > p.y && o[1] < p.y + p.h && p.x - p.r > o[0] && p.x - p.r - o[0] < end) { end = p.x - p.r - o[0]; hit = p; }
    if (hit) hurtBody(hit, T.nail.dmg, o[0], o[2], by);
    else if (f && f.b && (f.b.src || f.b).fresh) strike(f.b, o[0] + max, o[1], o[2], false);
    nails.push({ x0: o[0], x1: o[0] + end * d[0], y: o[1], z: o[2], t: 0, stuck: !hit });
    Snd.at('pin', o[0], o[1], o[2], 1, 0.6); fire('noise', o[0], o[1], o[2], 0.7); puff(o[0], o[1], o[2], 6, [1, 0.9, 0.6], 30, 0.15, 0, 0.3);
    return true;
  }

  // ================= what the key does =================
  const inZone = (x, y, z, h, pad) => x > h[0] - pad && x < h[3] + pad && y > h[1] - pad && y < h[4] + pad && z > h[2] - pad && z < h[5] + pad;
  const zoneOf = b => b && [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1];
  const SPOTS = [      // the things worked where they stand: [name, its space (filled in at load), the words]
    ['nailer', null, 'fire the nail gun'], ['saw', null, 'step on the saw\'s pedal'], ['breaker', null, 'throw the breaker'], ['vac', null, 'switch on the shop vac']];
  const WORDS = { door: ['slide the door shut', 'slide the door open'], hatch: ['slide the cover over the hatch', 'slide the cover off the hatch'], cover: ['slide the cover aside', 'slide the cover back'],
    ply: ['kick out the prop'], bridge: ['kick the plank off'], bundle: ['shove the 2x4s off the edge'], ladder: ['push the ladder over'], sheet: ['knock on the drywall'] };
  // what the key would work at a hit of its ray: { name, text } or null
  function target(f, x, y, z) {
    const b = f.b; if (!b) return null;
    const t = of.get(b);
    if (t) { if (t.state === 1 || (t.state === 2 && !t.toggle)) return null; return { name: t.name, text: WORDS[t.name][t.state === 2 ? 1 : 0] }; }
    if (site.ladder && !lad.down && site.ladder.up.includes(b)) return { name: 'ladder', text: WORDS.ladder[0] };
    for (const s of SPOTS) if (s[1] && inZone(x, y, z, s[1], 0.5)) return { name: s[0], text: s[2] };
    if ((b.src || b).fresh) return { name: 'sheet', text: WORDS.sheet[0], b };
    return null;
  }
  // by: who works it (nothing or him: his key; an exterminator: no words to him for what it could not do)
  function act(name, at, by) {
    const t = byName[name], bot = !!by && by !== p;
    if (t) { if (t.state === 0) t.by = by; return t.state === 0 ? move(t, 1, bot) : t.state === 2 && t.toggle ? move(t, -1, bot) : false; }
    if (name === 'ladder') return topple(by);
    if (name === 'nailer') return nail(by);
    if (name === 'saw') { if (sawT > 0) return false; sawT = T.saw.secs; sawTick = 0; sawBy = by; Snd.at('click', 109, 2, 256); return true; }
    if (name === 'breaker') {
      if (darkCd > 0) { if (!bot) say('', 'The breaker is still warm. Give it a moment.', 2); return false; }
      dark = T.dark.secs; darkCd = T.dark.cd; Snd.at('click', 518, 12, 85, 1, 0.7); Snd.at('zap', 518, 12, 85, 0.8); fire('noise', 518, 12, 85, 0.5);
      say('LIGHTS OUT', (bot && by.bot.name ? by.bot.name + ' threw the breaker. ' : '') + 'The work lights are off for ' + T.dark.secs + ' seconds.', 3);
      return true;
    }
    if (name === 'vac') { if (vacT > 0) return false; vacT = T.vac.secs; Snd.at('click', 356, 14, 109); return true; }
    if (name === 'sheet' && at) return strike(at.b, at.x, at.y, at.z, false);
    return false;
  }
  function onUse(f, d) {
    if (state !== 'play') return null;
    const x = p.x + d[0] * f.t, y = p.y + EYE + d[1] * f.t, z = p.z + d[2] * f.t, g = target(f, x, y, z);
    if (!g) return null;
    act(g.name, { b: g.b, x, y, z });
    return g.name;
  }
  if (window.Secrets && Secrets.uses) Secrets.uses.push(onUse);

  // ================= the bots' map =================
  // the links through a thing's zone while it is out of its place are no way: sampled along node -> (the move's spot) -> node
  function relink() {
    if (!window.Ways || !Ways.on) return;
    const zones = things.filter(t => t.zone && t.state !== 0).map(t => t.zone).concat(lad.down ? [lad.zone] : []);
    for (const e of enemies) if (e.bot) { e.dest = null; e.go = null; e.route = null; }      // (the exterminators plan afresh once the link they are on is done: js/bots.js)
    if (!zones.length) { Ways.shut = null; return; }
    const shut = {}; let any = false;
    Ways.links.forEach((k, i) => {
      const pts = [Ways.nodes[k[0]]].concat(k.length > 4 ? [[k[4], k[5], k[6]]] : [], [Ways.nodes[k[1]]]);
      for (let j = 0; j + 1 < pts.length && !shut[i]; j++) for (let u = 0; u <= 8; u++) {
        const a = pts[j], b = pts[j + 1], x = a[0] + (b[0] - a[0]) * u / 8, y = a[1] + (b[1] - a[1]) * u / 8 + 3, z = a[2] + (b[2] - a[2]) * u / 8;
        if (zones.some(h => inZone(x, y, z, h, 0))) { shut[i] = any = true; break; }
      }
    });
    Ways.shut = any ? shut : null;
  }

  // ================= the exterminators at the things =================
  // A job: { name, spots: [[x, y, z], ...] it is worked from, want(e) -> the spot's number it would work it from now, or -1 }.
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
    if (near > B().know) return false;
    for (const h of [5, 2.5]) { const dy = b.y + h - ey, d = Math.hypot(dx, dy, dz); if (!raycast(e.x, ey, e.z, dx / d, dy / d, dz / d, d - 0.5)) return true; }
    return false;
  }
  const nearest = (e, spots) => { let w = -1, wd = 1e9; spots.forEach((s, i) => { const d = Math.hypot(s[0] - e.x, s[1] - e.y, s[2] - e.z); if (d < wd) { wd = d; w = i; } }); return w; };
  const prey = (e, spots, hit) => others(e).some(b => hit(b) && knows(e, b)) ? nearest(e, spots) : -1;      // (the spots are out of each thing's way)
  const inNail = b => { const o = T.nail.from; return Math.abs(b.z - o[2]) < b.r + 0.4 && o[1] > b.y && o[1] < b.y + b.h && b.x - b.r > o[0] + 4 && !raycast(o[0], o[1], o[2], 1, 0, 0, b.x - b.r - o[0] - 0.5); };
  const byVac = b => Math.hypot(b.x - T.vac.mouth[0], b.z - T.vac.mouth[2]) < T.vac.pull * 0.8 && Math.abs(b.y - T.vac.mouth[1]) < 12;
  const onPlank = b => { const k = site.bridge; return b.x > k.x0 && b.x < k.x1 && b.z > k.z0 - 1 && b.z < k.z1 + 1 && Math.abs(b.y - k.y1) < 3; };
  function jobs() {
    const out = [], job = (name, spots, want) => out.push({ name, spots, want });
    const fallen = t => hullOf(t.boxes, t.end), free = n => byName[n] && byName[n].state === 0;
    if (site.nailer) job('nailer', [[86, 0, 410]], (e, s) => nailCd <= 0 ? prey(e, s, inNail) : -1);
    if (site.pedal) job('saw', [[120, 0, 264]], (e, s) => sawT <= 0 ? prey(e, s, b => inBox(b, T.saw.zone, 0)) : -1);
    if (site.vacSwitch) job('vac', [[356, 0, 98]], (e, s) => vacT <= 0 ? prey(e, s, byVac) : -1);
    if (site.bridge) job('bridge', [[243, FLOOR2, 220], [327, FLOOR2, 220]], (e, s) => free('bridge') ? prey(e, s, b => onPlank(b) || inBox(b, fallen(byName.bridge), 2)) : -1);
    if (site.bundle) job('bundle', [[106, FLOOR2, 312]], (e, s) => free('bundle') ? prey(e, s, b => inBox(b, fallen(byName.bundle), 2)) : -1);
    if (site.ply) job('ply', [[406, FLOOR2, 182]], (e, s) => free('ply') ? prey(e, s, b => inBox(b, fallen(byName.ply), 0)) : -1);
    if (site.ladder) job('ladder', [[178, 0, 300], [222, 0, 300], [200, 0, 278], [200, 0, 322]], (e, s) => !lad.down ? prey(e, s, b => (inBox(b, lad.zone, 0) && b.y > 20) || inBox(b, hullOf(site.ladder.down, [0, 0, 0]), 0)) : -1);
    // the breaker: backing off hurt; a sniper or a camper with no one on it, now and then
    if (site.breaker) job('breaker', [[510, 0, 85]], (e, s) => {
      if (darkCd > 0 || dark > 0) return -1;
      if (e.flee) return 0;
      if (e.bot.style === 'rusher' || e.target) return -1;
      if (!e.siteDark) e.siteDark = time + B().dark[0] + Math.random() * (B().dark[1] - B().dark[0]);
      if (time < e.siteDark) return -1;
      if (Math.hypot(s[0][0] - e.x, s[0][1] - e.y, s[0][2] - e.z) > B().darkSeek) { e.siteDark = 0; return -1; }      // (too far just now: it thinks of it again later)
      return 0;
    });
    // the pocket door: shut from its far side by one backing off from someone on the other; opened by one standing about by it
    if (site.door) job('door', [[372, 0, 148], [372, 0, 182]], (e, s) => {
      const t = byName.door, mid = 165;
      if (t.state === 0 && e.flee) {
        const a = e.hurtBy && time - e.hurtBy.t < 6 ? e.hurtBy.who : e.target;
        if (!a || Math.abs(a.y - e.y) > 60 || Math.hypot(a.x - 360, a.z - mid) > 260) return -1;
        return a.z < mid ? 1 : 0;      // (the spot across the doorway from them)
      }
      if (t.state === 2 && !e.flee && !e.target) { const w = nearest(e, s); return Math.hypot(s[w][0] - e.x, s[w][1] - e.y, s[w][2] - e.z) < B().open ? w : -1; }
      return -1;
    });
    // only the spots on their map
    for (const j of out) j.spots = j.spots.filter(q => { const v = Ways.nodes[Ways.near(q[0], q[1], q[2])]; return v && Math.hypot(v[0] - q[0], v[2] - q[2]) < 70 && Math.abs(v[1] - q[1]) < 12; });
    return out.filter(j => j.spots.length);
  }
  const far = (e, q) => Math.hypot(q[0] - e.x, q[2] - e.z);
  function botsWork(dt) {
    if (!window.Bots || !window.Ways || !Ways.on) return;
    if (!jobsMade) { JOBS = jobs(); jobsMade = true; }
    for (const e of enemies) {
      if (!e.bot || !e.body || e.dead || e.hp <= 0 || (e.siteT = (e.siteT || 0) - dt) > 0) continue;
      e.siteT = 0.25;
      if (time < (e.siteCd || 0)) continue;
      // someone behind fresh drywall right in front of it: a knock (two break it)
      const q = e.target || (e.chase && time - e.chase.t < 3 ? e.chase : null);
      if (q) {
        const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz) || 1, f = d > T.reach && raycast(e.x, e.y + 3, e.z, dx / d, 0, dz / d, T.reach);
        if (f && f.b && (f.b.src || f.b).fresh) { strike(f.b, e.x + dx / d * f.t, e.y + 3, e.z + dz / d * f.t, false); e.siteCd = time + 0.5; continue; }
      }
      let best = null, bd = 1e9, kept = false;
      for (const j of JOBS) {
        const w = j.want(e, j.spots); if (w < 0 || !j.spots[w]) continue;
        const s = j.spots[w], d = far(e, s), level = Math.abs(s[1] - e.y) < 12;      // (as far up or down as a spot's node may be: jobs())
        if (d < B().reach && level) {
          if (act(j.name, null, e)) { e.siteCd = time + B().cd; e.siteLast = null; if (j.name === 'breaker') e.siteDark = 0; }
          if (e.errand && e.errand.job === j) e.errand = null;
          best = null; kept = true; break;
        }
        if (e.errand && e.errand.job === j) kept = true;
        if (Math.abs(s[1] - e.y) < B().storey && d < (j.name === 'breaker' && !e.flee ? B().darkSeek : B().seek) && d < bd) { best = j; bd = d; best.w = w; }
      }
      if (e.errand && e.errand.job && !kept) e.errand = null;      // (no longer worth it: they moved, someone else worked it)
      // (one it set out for a moment ago and did not get to work, the way to its spot blocked or too long: left be for `again` s)
      if (best && !e.errand && !(time < ((e.siteSkip = e.siteSkip || {})[best.name] || 0))) {
        if (e.siteLast === best.name && time - e.siteLastT < B().secs + 4) { e.siteSkip[best.name] = time + B().again; e.siteLast = null; }
        else { const s = best.spots[best.w]; e.errand = { x: s[0], y: s[1], z: s[2], until: time + B().secs, job: best }; e.siteLast = best.name; e.siteLastT = time; }
      }
    }
  }

  // ================= each frame =================
  on('update', dt => {
    if (state !== 'play') { R.dim = 1; return; }      // (the menus and the end of a match are never drawn in the dark)
    for (const t of things) {
      if (t.state === 1) step(t, dt);
      else if (t.state === 2 && t.back && (t.wait -= dt) <= 0) { if (!move(t, -1, true)) t.wait = 3; }
    }
    if (lad.down && (lad.t -= dt) <= 0) stand();
    botsWork(dt);
    nailCd -= dt; darkCd -= dt;
    for (const n of nails) n.t += dt;
    if (nails.length && nails[0].t > T.nail.stay) nails.shift();
    // the lights: down at once, back with a flicker
    if (dark > 0) { dark -= dt; R.dim = dark > 0 ? T.dark.dim : 1; if (dark <= 0) { Snd.at('click', 518, 12, 85, 0.8, 1.2); say('', 'The lights are back.', 1.6); } else if (dark < 0.5) R.dim = Math.random() < 0.5 ? 1 : T.dark.dim; }
    // the saw
    if (sawT > 0) {
      sawT -= dt; Snd.hold('vacuum', clamp(1.2 - Math.hypot(p.x - 60, p.y - 90, p.z - 223) / 300, 0, 1) * 0.7, 2.4);
      if ((sawTick -= dt) <= 0) {
        sawTick = T.saw.every; fire('noise', 60, 92, 223, 0.5); puff(60, 97, 223, 3, [1, 0.85, 0.5], 40, 0.2, 120, 0.25);
        for (const b of bodies()) if (inBox(b, T.saw.zone, 0)) hurtBody(b, T.saw.dmg, 60, 223, sawBy);
      }
    }
    // the shop vac
    if (vacT > 0) {
      vacT -= dt; const m = T.vac.mouth;
      Snd.hold('vacuum', clamp(1.2 - Math.hypot(p.x - 356, p.y - 30, p.z - 128) / 300, 0.15, 1) * 0.6, 0.7);
      for (const b of bodies()) {
        const dx = m[0] - b.x, dy = m[1] - (b.y + 3), dz = m[2] - b.z, l = Math.hypot(dx, dy, dz);
        if (l > T.vac.pull || (l > 2 && raycast(b.x, b.y + 3, b.z, dx / l, dy / l, dz / l, l - 1))) continue;
        if (l > T.vac.take) { moveEnt(b, dx / l * T.vac.speed * dt, 0, dz / l * T.vac.speed * dt); continue; }
        const o = T.vac.out, v = T.vac.throw;
        puff(b.x, b.y + 3, b.z, 12, [0.8, 0.8, 0.8], 30, 0.3, 0, 0.5);
        b.x = o[0]; b.y = o[1]; b.z = o[2]; b.vx = v[0]; b.vy = v[1]; b.vz = v[2]; b.onGround = false; b.cling = null; b.launchT = 1; b.fallD = 0;
        Snd.at('duster', o[0], o[1], o[2], 1, 0.7); puff(o[0], o[1], o[2], 16, [0.8, 0.8, 0.8], 50, 0.4, 40, 0.5);
      }
    }
    // the words under the crosshair: what the key would do here (looked for a few times a second)
    if (--promptF <= 0) {
      promptF = 6; prompt = '';
      const cy = Math.cos(p.pitch), d = [Math.sin(p.yaw) * cy, Math.sin(p.pitch), -Math.cos(p.yaw) * cy], ey = p.y + EYE, f = raycast(p.x, ey, p.z, d[0], d[1], d[2], T.reach);
      if (f) { const g = target(f, p.x + d[0] * f.t, ey + d[1] * f.t, p.z + d[2] * f.t); if (g) prompt = g.text; }
    }
  });
  on('hud', (ctx, w, h) => {
    if (!prompt || state !== 'play') return;
    const key = Pad.inUse ? 'Y' : Touch.inUse ? 'USE' : 'G';
    ctx.save(); ctx.font = '600 14px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(key + ': ' + prompt, w / 2 + 1, h * 0.6 + 1);
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(key + ': ' + prompt, w / 2, h * 0.6); ctx.restore();
  });
  // while it moves a thing is drawn as meshes; the nails' streaks and the nails left standing in what they hit; the saw's blade
  const CUBE = R.addMesh(MeshKit.box(2, 2, 2)), O = { tex: 0, tint: null, lit: null, gloss: 0.1, glow: false, alpha: 1 };
  const WOODEN = new Set([2, 12, 16, 19, 20]), STEEL = [0.8, 0.82, 0.85], HOT = [1, 0.9, 0.6];
  on('draw', () => {
    for (const t of things) {
      if (t.state !== 1) continue;
      const o = t.at, h = hullOf(t.boxes, o), lit = R.lightAt((h[0] + h[3]) / 2, h[4] + 1, (h[2] + h[5]) / 2);
      for (const b of t.boxes) {
        O.tint = b.color; O.lit = lit; O.glow = false; O.tex = WOODEN.has(b.pat) ? R.TEX_WOOD : R.TEX_PLAIN;
        R.mesh(CUBE, M4.basis(R.mat(), (b.x0 + b.x1) / 2 + o[0], (b.y0 + b.y1) / 2 + o[1], (b.z0 + b.z1) / 2 + o[2], [(b.x1 - b.x0) / 2, 0, 0], [0, (b.y1 - b.y0) / 2, 0], [0, 0, (b.z1 - b.z0) / 2]), O);
      }
    }
    for (const n of nails) {
      if (n.t < 0.1) R.box((n.x0 + n.x1) / 2, n.y, n.z, Math.abs(n.x1 - n.x0) / 2, 0.12, 0.12, 1, 0, HOT, 4);
      else if (n.stuck) R.box(n.x1 - 2.5, n.y, n.z, 2.5, 0.22, 0.22, 1, 0, STEEL, 6, R.lightAt(n.x1 - 3, n.y, n.z));
    }
    if (sawT > 0) R.box(60, 93.5, 223, 12, 4.5 + 0.6 * Math.sin(time * 90), 1.3, 1, 0, STEEL, 4);
  });

  // ================= a new match =================
  function load() {
    things = []; byName = {};
    thing('door', [site.door], [[-45, 0, 0, 0.5]], { toggle: true, zone: [336, 0, 156, 384, 204, 174] });
    thing('hatch', [site.hatch], [[42, 0, 0, 0.5]], { toggle: true, zone: [508, 160, 202, 548, 262, 238] });
    thing('cover', [site.cover], [[-19, 0, 0, 0.35]], { toggle: true });
    thing('ply', [site.ply], [[-45, 0, 0, 0.45, 'fall']], { back: T.back.ply, crush: T.crush.ply, zone: [338, FLOOR2, 156, 382, FLOOR2 + 206, 178] });
    thing('bridge', [site.bridge], [[0, -124, 0, 0.5, 'fall']], { back: T.back.bridge, crush: T.crush.bridge, zone: [252, FLOOR2, 210, 318, FLOOR2 + 14, 230] });
    thing('bundle', site.bundle, [[24, 0, 0, 0.35], [0, -FLOOR2, 0, 0.6, 'fall']], { crush: T.crush.bundle });
    SPOTS[0][1] = site.nailer && [90, 0, 403, 118, 18, 417]; SPOTS[1][1] = zoneOf(site.pedal); SPOTS[2][1] = zoneOf(site.breaker); SPOTS[3][1] = zoneOf(site.vacSwitch);
  }
  on('reset', () => {
    if (!things.length) load();
    let any = false;
    for (const t of things) if (t.state) { home(t); any = true; }
    if (site.ladder && (lad.in || lad.down)) stand(true);
    else if (any) { order(); R.rebuildWorld(true); }
    JOBS = []; jobsMade = false; sawBy = null; lad.by = null;
    hits = new Map(); nails = []; dark = 0; darkCd = 0; sawT = 0; vacT = 0; nailCd = 0; R.dim = 1; prompt = '';
    if (window.Ways) Ways.shut = null;
  });
})();
