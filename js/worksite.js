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
// so they go round a shut door or a missing plank. They work the things too (Greg 12-21: "make the bots use the Use key too";
// js/usables.js): one that knows of someone where a thing would get them (in the nail gun's line, on the saw's table, by the vac's nozzle, on
// or under the plank, under the bundle, on or by the ladder, in the plywood's doorway) and is within `bots.seek` cm of the spot it is
// worked from goes there (js/bots.js e.errand) and works it; one backing off hurt shuts the pocket door between itself and the one
// after it, or throws the breaker; a sniper or a camper throws the breaker now and then (the dark is theirs); one standing about by
// the shut door opens it; one after someone behind fresh drywall right in front of it knocks it through.
// A frag by any of it is his who worked it (an exterminator's own trap getting itself is nobody's).
// The movers, the ladder, the gun, the saw, the breaker, the vac and the exterminators' part are kinds of js/usables.js (the engine the
// other arenas' things run on too); this file is the worksite's table for it, and the fresh drywall.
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
    bots: Use.tune.bots                                                             // the exterminators at the things (js/usables.js: one set for every arena)
  };
  let hits = new Map(), busy = false;
  const running = n => Use.on(n) > 0;
  window.Worksite = { tune: T, act: Use.act, get jobs() { return Use.jobs; }, state: Use.state, strike: (x, y, z, hard) => { const b = sheetAt(x, y, z); return b ? strike(b, x, y, z, hard) : null; }, get dark() { return Use.dark; }, get saw() { return running('saw'); }, get vac() { return running('vac'); } };
  const site = L.site;
  if (!site) return;
  const UPY = (L.floors && L.floors[1]) || 256, FLOOR2 = 268;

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
  // one after someone behind fresh drywall right in front of it: a knock (two break it)
  function bot(e) {
    const q = e.target || (e.chase && time - e.chase.t < 3 ? e.chase : null), reach = Use.tune.reach;
    if (!q) return false;
    const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz) || 1, f = d > reach && raycast(e.x, e.y + 3, e.z, dx / d, 0, dz / d, reach);
    if (!f || !f.b || !(f.b.src || f.b).fresh) return false;
    strike(f.b, e.x + dx / d * f.t, e.y + 3, e.z + dz / d * f.t, false); e.siteCd = time + 0.5;
    return true;
  }

  // ================= the table (js/usables.js) =================
  const zoneOf = b => b && [b.x0, b.y0, b.z0, b.x1, b.y1, b.z1], k = site.bridge, ladder = [184, 0, 284, 216, 200, 316];
  // the pocket door: shut from its far side by one backing off from someone on the other; opened by one standing about by it
  function doorJob(e, s) {
    const mid = 165, st = Use.state('door');
    if (st === 0 && e.flee) {
      const a = e.hurtBy && time - e.hurtBy.t < 6 ? e.hurtBy.who : e.target;
      if (!a || Math.abs(a.y - e.y) > 60 || Math.hypot(a.x - 360, a.z - mid) > 260) return -1;
      return a.z < mid ? 1 : 0;      // (the spot across the doorway from them)
    }
    if (st === 2 && !e.flee && !e.target) { const w = Use.nearest(e, s); return Math.hypot(s[w][0] - e.x, s[w][1] - e.y, s[w][2] - e.z) < T.bots.open ? w : -1; }
    return -1;
  }
  Use.setup({
    things: [
      { name: 'door', kind: 'move', text: ['slide the door shut', 'slide the door open'], boxes: [site.door], steps: [[-45, 0, 0, 0.5]], toggle: true, zone: [336, 0, 156, 384, 204, 174],
        bots: { spots: [[372, 0, 148], [372, 0, 182]], want: doorJob } },
      { name: 'hatch', kind: 'move', text: ['slide the cover over the hatch', 'slide the cover off the hatch'], boxes: [site.hatch], steps: [[42, 0, 0, 0.5]], toggle: true, zone: [508, 160, 202, 548, 262, 238] },
      { name: 'cover', kind: 'move', text: ['slide the cover aside', 'slide the cover back'], boxes: [site.cover], steps: [[-19, 0, 0, 0.35]], toggle: true },
      { name: 'ply', kind: 'move', text: 'kick out the prop', boxes: [site.ply], steps: [[-45, 0, 0, 0.45, 'fall']], get back() { return T.back.ply; }, get crush() { return T.crush.ply; }, zone: [338, FLOOR2, 156, 382, FLOOR2 + 206, 178],
        bots: { spots: [[406, FLOOR2, 182]] } },
      { name: 'bridge', kind: 'move', text: 'kick the plank off', boxes: [k], steps: [[0, -124, 0, 0.5, 'fall']], get back() { return T.back.bridge; }, get crush() { return T.crush.bridge; }, zone: [252, FLOOR2, 210, 318, FLOOR2 + 14, 230],
        bots: { spots: [[243, FLOOR2, 220], [327, FLOOR2, 220]], pad: 2, prey: k && [[k.x0 + 1, k.y1 - 0.5, k.z0 + 1, k.x1 - 1, k.y1 + 3, k.z1 - 1], [k.x0, k.y0 - 124, k.z0, k.x1, k.y1 - 124, k.z1]] } },
      { name: 'bundle', kind: 'move', text: 'shove the 2x4s off the edge', boxes: site.bundle, steps: [[24, 0, 0, 0.35], [0, -FLOOR2, 0, 0.6, 'fall']], get crush() { return T.crush.bundle; },
        bots: { spots: [[106, FLOOR2, 312]], pad: 2 } },
      // the stepladder: whoever is on it comes down with it (its lying set is in the world as the level is built and baked)
      { name: 'ladder', kind: 'swap', text: 'push the ladder over', up: site.ladder && site.ladder.up, down: site.ladder && site.ladder.down, get back() { return T.back.ladder; }, get crush() { return T.crush.ladder; }, zone: ladder,
        bots: { spots: [[178, 0, 300], [222, 0, 300], [200, 0, 278], [200, 0, 322]], prey: b => (Use.inBox(b, ladder) && b.y > 20) || Use.inBox(b, lying) } },
      { name: 'nailer', kind: 'fire', text: 'fire the nail gun', spot: site.nailer && [90, 0, 403, 118, 18, 417], from: T.nail.from, dir: T.nail.dir, get dmg() { return T.nail.dmg; }, get cd() { return T.nail.cd; }, stick: true, get stay() { return T.nail.stay; }, button: { at: [92.3, 4.2, 410], n: [-1, 0, 0], r: 1.9, c: [1, 0.22, 0.08] },
        struck(f, x, y, z) { if (f.b && (f.b.src || f.b).fresh) strike(f.b, x, y, z, false); },
        bots: { spots: [[86, 0, 410]] } },
      { name: 'saw', kind: 'burn', text: 'step on the saw\'s pedal', spot: zoneOf(site.pedal), at: [109, 2, 256], get secs() { return T.saw.secs; }, get dmg() { return T.saw.dmg; }, get every() { return T.saw.every; }, zones: T.saw.zone, hum: [0.7, 2.4], button: { at: [109, 2.8, 256], n: [0, 1, 0], r: 2.4, c: [1, 0.22, 0.08] },
        puffs() { puff(60, 97, 223, 3, [1, 0.85, 0.5], 40, 0.2, 120, 0.25); },
        bots: { spots: [[120, 0, 264]] } },
      { name: 'breaker', kind: 'dark', text: 'throw the breaker', spot: zoneOf(site.breaker), at: [518, 12, 85], get secs() { return T.dark.secs; }, get cd() { return T.dark.cd; }, get dim() { return T.dark.dim; },
        did: 'threw the breaker', sub: 'The work lights are off for # seconds.', soon: 'The breaker is still warm. Give it a moment.',
        button: { at: [517.4, 11.6, 85], n: [-1, 0, 0], r: 2.5, c: [1, 0.22, 0.08] }, bots: { spots: [[510, 0, 85]] } },
      { name: 'vac', kind: 'pull', text: 'switch on the shop vac', spot: zoneOf(site.vacSwitch), at: [356, 14, 109], get secs() { return T.vac.secs; }, get pull() { return T.vac.pull; }, get speed() { return T.vac.speed; }, mouth: T.vac.mouth, get take() { return T.vac.take; }, out: T.vac.out, throw: T.vac.throw, button: { at: [356, 12.8, 107.5], n: [0, 0, -1], r: 2.8, c: [0.25, 1, 0.35] },
        bots: { spots: [[356, 0, 98]] } }
    ],
    // the key at fresh drywall: a knock
    target: f => (f.b.src || f.b).fresh ? { name: 'sheet', text: 'knock on the drywall', b: f.b } : null,
    act: (name, at) => name === 'sheet' && at ? strike(at.b, at.x, at.y, at.z, false) : false,
    bot,
    reset() { hits = new Map(); }
  });
  const lying = site.ladder && site.ladder.down.reduce((h, b) => [Math.min(h[0], b.x0), Math.min(h[1], b.y0), Math.min(h[2], b.z0), Math.max(h[3], b.x1), Math.max(h[4], b.y1), Math.max(h[5], b.z1)], [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
})();
