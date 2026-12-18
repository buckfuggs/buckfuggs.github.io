// Tiny Bug Hunter — tonight's conditions, in the Hunt: it is played on a night dealt afresh each game (or a plain one). (Waves
// and its twists were cut 12-18.)
//   the nights (Hunt)   Ant Night: ants out in force at the food, the nests hatching ants, the trails twice as busy.
//                       Moths at the Window: flies and moths round every lamp, and the bug zapper drawing them from further off.
//                       Cold Snap: the bugs slow, and crowded round the warm places (L.warm).
//                       A night changes only numbers of the other parts (js/modes.js's tune, Traps.tune.zap, AI.hatch, L.food's
//                       kinds, L.trails' ants, a copy of D), each noted as it is changed and put back on the next 'reset'. DIFF is
//                       never changed: Cold Snap puts a copy of it in D for its game.
//   Tonight.deal()      js/modes.js calls it first thing in a Hunt's setup: puts back the last night and deals a new one. Gives
//                       back the night or null.
//   Tonight.night       the night in force ({ name, title, line }), else null.
//   Tonight.undo()      puts back everything the night changed.
// The address: ?tonight=ants|moths|cold|none forces a night (none: a plain one). Forced, no random number is drawn for the deal.
// A forced night the level cannot have is no night. tools/harness.js adds tonight=none to a test's address that does not name it.
(function () {
  'use strict';

  // ================= tuning =================
  // weight: how often it is dealt, against the others (a night or a twist the level cannot have is left out). A [a, b, c] triple is easy / normal / hard.
  const N = {
    plain: 1,                                     // how often a Hunt gets a plain night, against each night's weight
    nights: {
      ants: { weight: 1, title: 'Ant Night', line: 'The ants are out in force: trails to every scrap of food, and the nests are hatching ants.',
        mix: 4,                                   // the ant is drawn this many times as often
        roamers: 1.2,                             // times the loose bugs at the start (12-17: was 1.5; with the Hunt's new numbers that made 71 at the bungalow's start on normal, past the 70 the nests stop hatching at)
        kinds: ['ant'], share: 0.6, more: 0,      // the food feeds ants only, this share of it, this many more bugs to a place (0.8 and 1: 91 bugs at the bungalow's start, too many)
        crowd: 1.3,                               // times the Hunt's low and fill marks
        hatch: 'ant',                             // what the nests hatch (AI.hatch)
        trail: 2 },                               // times the ants on each ant trail (L.trails)
      moths: { weight: 1, title: 'Moths at the Window', line: 'Someone left a window open. Flies and moths have come in to every lamp in the house.',
        fly: [6, 1], moth: [5, 1],                // their [share of the mix, first level]
        kinds: ['moth', 'fly'], bugs: [2, 3, 4],  // at every lamp (a point light other than the zapper's), this many to a lamp
        hover: [10, 14, 18],                      // cm from the bulb they hover at: each of these, every way round it that is free air with a clear line to the bulb
        zap: 1.6,                                 // times the reach of the zapper's lure (Traps.tune.zap.lure)
        pull: ['fly', 'moth'], reach: 2000 },     // a flyer that comes out later hovers at the nearest lamp on its floor within reach (the whole floor), not at food
      cold: { weight: 1, title: 'Cold Snap', line: 'A cold night. The bugs are slow, and they have crowded round every warm place in the house.',
        espd: 0.8,                                // times the bugs' speed (D.espd, in a copy of D)
        kinds: ['roach', 'ant', 'larva', 'silverfish', 'spider'], bugs: [3, 4, 5],     // at every warm place (L.warm), this many to a place
        share: 0.15,                              // the share of the food that has bugs at it
        roamers: 0.6,                             // times the loose bugs at the start
        pull: ['roach', 'ant', 'larva', 'silverfish'], reach: 500,      // a small bug that comes out later goes to the nearest warm place on its floor within reach, not to food
        least: 3 }                                // warm places the level needs for this night
    }
  };
  const NIGHTS = N.nights;

  let night = null, myD = null, baseD = null;
  const was = [];                                 // what the night changed: [object, key, had it, the old value]
  function set(o, k, v) { was.push([o, k, Object.prototype.hasOwnProperty.call(o, k), o[k]]); o[k] = v; }
  function undo() {
    for (let i = was.length - 1; i >= 0; i--) { const w = was[i]; if (w[2]) w[0][w[1]] = w[3]; else delete w[0][w[1]]; }
    was.length = 0;
    if (myD && D === myD) D = baseD;              // (a difficulty picked meanwhile has put its own in D already)
    myD = baseD = null; night = null;
  }
  // a name drawn by weight (one random number); none to draw from: null
  function draw(names, weight) {
    if (!names.length) return null;
    let sum = 0; for (const k of names) sum += weight(k);
    let r = Math.random() * sum;
    for (const k of names) if ((r -= weight(k)) < 0) return k;
    return names[names.length - 1];
  }
  const tune = () => MODES.hunt.tune;
  const zoneAt = (x, y, z) => { for (const q of L.zones || []) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name; return ''; };
  const inRoom = (x, y, z) => !L.rooms || L.rooms.some(r => x > r[0] && y > r[1] && z > r[2] && x < r[3] && y < r[4] && z < r[5]);
  const free = (x, y, z) => inRoom(x, y, z) && ![[0, 0, 0], [3, 0, 0], [-3, 0, 0], [0, 3, 0], [0, -3, 0], [0, 0, 3], [0, 0, -3]].some(d => pointSolid(x + d[0], y + d[1], z + d[2]));
  const DIRS = [];                                // the 26 ways out from a point: along the axes, the edges and the corners of a cube
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) if (a || b || c) { const l = Math.hypot(a, b, c); DIRS.push([a / l, b / l, c / l]); }

  // ================= the places =================
  // The lamps: the level's point lights other than a zapper's, each { x, y, z (the bulb), zone, what, hover: [[x, y, z], ...] },
  // hover the points in free air round it with a clear line to the bulb (a lamp with none is left out). A lamp in a secret's space
  // (the bungalow's hidden attic room) is left out too: moths there would give it away on the tracker.
  const secret = l => (L.secrets || []).some(s => { const b = s.box; return b && l.x > b[0] && l.y > b[1] && l.z > b[2] && l.x < b[3] && l.y < b[4] && l.z < b[5]; });
  function lamps() {
    const out = [], zap = L.zappers || [];
    for (const l of L.lights || []) {
      if (l.type !== 'point' || zap.some(z => Math.hypot(z.x - l.x, z.y - l.y, z.z - l.z) < 1) || secret(l)) continue;
      const hover = [];
      for (const d of NIGHTS.moths.hover) for (const u of DIRS) {
        const x = l.x + u[0] * d, y = l.y + u[1] * d, z = l.z + u[2] * d;
        if (free(x, y, z) && !raycast(x, y, z, -u[0], -u[1], -u[2], d - 4)) hover.push([x, y, z]);      // (the last 4 cm: the bulb and its fitting)
      }
      if (hover.length) out.push({ x: l.x, y: l.y, z: l.z, zone: zoneAt(l.x, l.y, l.z), what: l.name || 'lamp', hover });
    }
    return out;
  }
  const warm = () => L.warm || [];

  // ================= the nights =================
  // a count of the Hunt's (roamers, low, fill) times f: both the full numbers and the small ones (js/modes.js hunt.small: a phone, a small place)
  function times(h, key, f) { for (const o of [h, h.small]) if (o && o[key]) set(o, key, o[key].map(v => Math.round(v * f))); }
  const NIGHT = {
    ants() {
      const T = tune(), h = T.hunt, F = h.feed, n = NIGHTS.ants;
      set(T.mix, 'ant', [T.mix.ant[0] * n.mix, T.mix.ant[1]]);
      if (h.wander && h.wander.ant) set(h.wander, 'ant', h.wander.ant * n.mix);      // (the loose bugs' own table: js/modes.js hunt.wander)
      times(h, 'roamers', n.roamers);
      set(F, 'kinds', n.kinds); set(F, 'share', n.share); set(F, 'bugs', F.bugs.map(v => v + n.more));
      for (const f of L.food || []) if (f.kinds) set(f, 'kinds', n.kinds);      // (food that draws its own kinds draws ants tonight)
      times(h, 'low', n.crowd); times(h, 'fill', n.crowd);
      set(AI, 'hatch', n.hatch);
      for (const tr of L.trails || []) set(tr, 'ants', Math.round(tr.ants * n.trail));
    },
    moths(lit) {
      const T = tune(), F = T.hunt.feed, n = NIGHTS.moths;
      set(T.mix, 'fly', n.fly); set(T.mix, 'moth', n.moth);
      if (T.hunt.wander) set(T.hunt.wander, 'fly', n.fly[0]);      // (the loose bugs' table names the fly; the moth comes by the mix, from level 1 tonight)
      set(F, 'extra', lit.map(l => Object.assign(l, { kinds: n.kinds, bugs: n.bugs })));
      set(F, 'pull', { kinds: n.pull, reach: n.reach });
      if (window.Traps && Traps.tune && Traps.tune.zap) set(Traps.tune.zap, 'lure', Traps.tune.zap.lure * n.zap);
    },
    cold() {
      const T = tune(), h = T.hunt, F = h.feed, n = NIGHTS.cold;
      chill();
      set(F, 'extra', warm().map(w => ({ x: w.x, y: w.y, z: w.z, zone: w.zone, what: w.what, kinds: n.kinds, bugs: n.bugs })));
      set(F, 'share', n.share);
      times(h, 'roamers', n.roamers);
      set(F, 'pull', { kinds: n.pull, reach: n.reach });
    }
  };
  // Cold Snap's D: a copy of the one in force, the bugs slower
  function chill() { baseD = D; myD = D = Object.assign({}, D, { espd: D.espd * NIGHTS.cold.espd }); }
  function can(name, lit) { return name === 'ants' || name === 'moths' && lit.length > 0 || name === 'cold' && warm().length >= NIGHTS.cold.least; }

  function deal() {
    undo();
    if (params.has('noe')) return null;           // (an empty house: no night)
    const lit = lamps(), ok = Object.keys(NIGHTS).filter(k => can(k, lit));
    const name = params.has('tonight') ? params.get('tonight') : draw(['plain'].concat(ok), k => k === 'plain' ? N.plain : NIGHTS[k].weight);
    if (!ok.includes(name)) return null;
    NIGHT[name](lit);
    const n = NIGHTS[name];
    return night = { name, title: n.title, line: n.line };
  }

  on('reset', () => undo());
  // a difficulty picked in the middle of a Cold Snap: its D, copied and slowed in turn
  on('update', () => { if (myD && D !== myD) chill(); });

  window.Tonight = {
    tune: N, NIGHTS, deal, undo, lamps,
    get night() { return night; }
  };
})();
