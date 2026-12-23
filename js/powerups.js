// Buck Fuggs — the Deathmatch's timed power-ups (Greg 12-22: "I like the idea of timed power ups"; names and times his pick from a list).
//   Extra Strength   (strength) a tiny bottle of the strong stuff: his damage is doubled for `lasts` s
//   Sugar Cube       (sugar) mega-health: his hearts full and `hearts` more over them; those melt away, one every `melt` s
//   Tinfoil Suit     (foil) armour: takes `share` of every hit until it has soaked up `hearts` hearts' worth
//   Cling Wrap       (wrap) nearly out of sight for `lasts` s: an exterminator sees who wears it from `see` cm at most (it still hears
//                    him, and knows where a hit came from), and one that wears it is a glint in the air (js/models-buck.js), its lamp dark
// The same for him and for the exterminators (a heart is js/bots.js's `heart` bug damage). A death ends all four.
// Each lies at one fixed spot an arena (SPOTS), the same every match, so it can be learnt and held; first out `first` s into the
// match, back `again` s after it is taken. Its spot is marked by a ring on the floor that fills up as it comes back; when it is
// back there is a sound and a line at the top of the screen (`call` s). The Sugar Cube comes with Health pickups off too (Greg 12-22).
// How it hangs together: js/deathmatch.js puts Powerups.slots() among the match's slots, so they come back as the guns do; the
// mode's `dealt` (js/core.js dmgEnemy: a hit on an exterminator or bug) and `soak` (core.js hurt(): a hit on him) and
// js/bots.js hurtHim (Powerups.times) work the damage; js/bots.js asks Powerups.worth() and .hidden() and calls Powerups.give().
// On a body (p or an exterminator): b.strong and b.wrap, the time each lasts till; b.foil, the bug damage the suit can still take; the Sugar
// Cube is only life over maxhp. js/models-buck.js shows an exterminator's (silver, orange and smoking, or all but clear); it sparkles with sugar.
// Tests: tools/test-powerups.js
(function () {
  'use strict';
  const T = {
    strength: { first: 60, again: 90, lasts: 15, dmg: 2 },         // dmg: times over what he deals
    sugar: { first: 30, again: 60, hearts: 6, melt: 4 },
    foil: { first: 0, again: 45, share: 0.5, hearts: 3 },
    wrap: { first: 90, again: 90, lasts: 20, see: 60 },
    call: 4,                                                       // seconds the line stays that says one is back
    want: { strength: 6, sugar: 8, foil: 3.5, wrap: 5 },                    // how much an exterminator wants one (a gun: up to 4.5, the jetpack 3)
    near: 300                                                      // a sniper or a camper on its way to its post turns aside for one this near it, cm; once it holds it, it stays (hurt, for the Sugar Cube from anywhere)
  };
  const KINDS = ['strength', 'sugar', 'foil', 'wrap'];
  const NAME = { strength: 'EXTRA STRENGTH', sugar: 'SUGAR CUBE', foil: 'TINFOIL SUIT', wrap: 'CLING WRAP' };
  const COLOR = { strength: [1, 0.5, 0.12], sugar: [0.95, 0.97, 1], foil: [0.62, 0.8, 0.95], wrap: [0.45, 1, 0.75] };
  // the spots: feet, on a flat place of the bots' map with its ring's room round it, 25 cm or more from everything dealt (a heart too near one moves: js/deathmatch.js heartsAt()); and where that is, in words
  const SPOTS = {
    den: { strength: [79, 76, 50, 'on the desk'], sugar: [366, 53, 192, 'on the bed'], foil: [222, 0, 121, 'by the desk chair'], wrap: [330, 0, 453, 'in the closet'] },
    kingdom: { strength: [226, -206, 338, 'in the room below'], sugar: [382, 53, 121, 'on the bed'], foil: [38, 40, 294, 'on the shipping box'], wrap: [199, -24, 138, 'under the floor'] },
    workshop: { strength: [651, 98, 361, 'on the printer shelf'], sugar: [396, 70, 89, 'by the desk'], foil: [199, 0, 378, 'in the middle of the floor'], wrap: [418, 0, 578, 'by the garage door'] },
    kitchen: { strength: [384, 176, 62, 'on the high shelf'], sugar: [233, 45, 219.6, 'on the chair'], foil: [113, 0, 119, 'on the floor by the counter'], wrap: [498, 0, 256, 'in the pantry'] },
    worksite: { strength: [276.5, 268, 414, 'at the end of the upstairs hall'], sugar: [201.5, 268, 30.5, 'in the north bedroom'], foil: [143, 0, 176, 'by the living room wall'], wrap: [338, 0, 190, 'in the finished room'] }
  };
  for (const k of KINDS) PICK_COLOR[k] = COLOR[k];
  const match = () => (GAME === MODES.deathmatch && MODES.deathmatch.game) || null;
  const heart = () => (window.Bots && Bots.tune.heart) || 4;
  const css = c => 'rgb(' + c.map(v => Math.round(v * 255)).join() + ')';
  const spots = () => SPOTS[LEVELNAME] || null;
  let call = null;                                // the line on the screen: { kind, where, t }

  // ---- lying about ----
  // the match's slots for them, made with js/deathmatch.js's slot(sort, at, make)
  function slots(slot) {
    const at = spots(); if (!at) return [];
    return KINDS.map(k => {
      const s = at[k], o = { x: s[0], y: s[1] + 3, z: s[2] };
      return Object.assign(slot('power', o, () => ({ kind: k, power: true, x: o.x, y: o.y, z: o.z, taken: false, take: q => { give(p, k); picked(q); } })), { kind: k, where: s[3], again: T[k].again, wait: T[k].first });
    });
  }
  // is it (a find place, a node) within d cm of a spot
  const near = (f, d) => { const at = spots(); return !!at && KINDS.some(k => Math.hypot(at[k][0] - f.x, at[k][1] + 3 - f.y, at[k][2] - f.z) < d); };
  // one is there again, or for the first time (js/deathmatch.js stock(), once the match is on): everyone hears it
  function back(s) { call = { kind: s.kind, where: s.where, t: T.call }; Snd.ui('power'); }

  // ---- taken ----
  const strong = b => !!b && b.strong > time, hidden = b => !!b && b.wrap > time;
  function give(b, k) {
    if (k === 'strength') b.strong = time + T.strength.lasts;
    else if (k === 'sugar') b.hp = b.maxhp + T.sugar.hearts * (b === p ? 1 : heart());
    else if (k === 'foil') b.foil = T.foil.hearts * heart();
    else if (k === 'wrap') b.wrap = time + T.wrap.lasts;
  }
  const SUB = { strength: () => 'double damage for ' + T.strength.lasts + ' s', sugar: () => '+' + T.sugar.hearts + ' hearts, melting', foil: () => 'takes half of each hit', wrap: () => 'hard to see for ' + T.wrap.lasts + ' s' };
  function picked(k) {
    if (window.Toast) Toast.add({ key: k.kind, title: NAME[k.kind], color: COLOR[k.kind], sub: SUB[k.kind]() });
    puff(k.x, k.y, k.z, 30, COLOR[k.kind], 30, 0.8, 0, 0.6);
    Snd.ui('power', 0.8, 1.5);
  }
  function clear(b) { b.strong = 0; b.foil = 0; b.wrap = 0; if (b.hp > b.maxhp) b.hp = b.maxhp; }

  // ---- damage ----
  const times = b => strong(b) ? T.strength.dmg : 1;
  // what of d bug damage gets through the suit
  function soak(b, d) {
    if (!(b.foil > 0)) return d;
    const n = Math.min(d * T.foil.share, b.foil);
    b.foil -= n; if (b.foil < 1e-6) { b.foil = 0; puff(b.x, b.y + 3, b.z, 12, COLOR.foil, 30, 0.5, 60, 0.4); }      // (used up: it comes off in shreds)
    return d - n;
  }
  // a hit of d on e (an exterminator or a bug), tagged by (js/core.js dmgEnemy): twice as much from one with Extra Strength (not on
  // itself), less what e's suit takes. A trap's, a wire's and a lamp's are nobody's
  function dealt(e, d, by) {
    const from = /^(wire|lamp|glue|script)$/.test(by || '') ? null : by === 'bot' ? e.lastBy && e.lastBy.body : p;
    if (from && from !== e) d *= times(from);
    return e.bot ? soak(e, d) : d;
  }
  const soakHim = n => soak(p, n * heart()) / heart();

  // ---- the exterminators (js/bots.js) ----
  // how much e wants the one lying there (0: not at all)
  function worth(e, k) {
    const w = T.want[k.kind];
    if (k.kind === 'strength') return strong(e) ? 0 : w;
    if (k.kind === 'wrap') return hidden(e) ? 0 : w;
    if (k.kind === 'sugar') return 1 + w * (1 - Math.min(1, e.hp / (e.maxhp + T.sugar.hearts * heart())));
    return w * (1 - (e.foil || 0) / (T.foil.hearts * heart()));
  }

  let smoke = 0;
  on('update', dt => {
    if (call && (call.t -= dt) <= 0) call = null;
    const M = match(); if (!M || state !== 'play') return;
    // the sugar melts
    if (!M.you.down && p.hp > p.maxhp) p.hp = Math.max(p.maxhp, p.hp - dt / T.sugar.melt);
    if (p.strong && !strong(p)) { p.strong = 0; sfx(140, 0.4, 'sine', 0.04, -70); }      // (worn off)
    if (p.wrap && !hidden(p)) { p.wrap = 0; sfx(140, 0.4, 'sine', 0.04, -70); }
    const now = (smoke -= dt) <= 0; if (now) smoke = 0.09;
    for (const r of M.rows) {
      const e = r.body; if (!e || e.dead) continue;
      if (e.hp > e.maxhp) { e.hp = Math.max(e.maxhp, e.hp - heart() * dt / T.sugar.melt); if (now) puff(e.x, e.y + 4, e.z, 1, COLOR.sugar, 14, 0.45, 20, 0.22); }
      if (now && strong(e)) puff(e.x, e.y + 5, e.z, 1, COLOR.strength, 9, 0.5, -30, 0.4);
    }
  });
  on('reset', () => { call = null; });

  // ================= looks =================
  // the ring on the floor at each spot: dim all round, and over it, bright, as much of it as the wait that is over
  const N = 24, IN = 3.3, OUT = 3.9, ring = [];
  function arc(n) {
    const v = [], pt = (r, a) => v.push(Math.sin(a) * r, 0, -Math.cos(a) * r, 0, 1, 0, 0.0625, 0.8125);
    for (let i = 0; i < n; i++) {
      const a = i / N * 2 * Math.PI, b = (i + 0.86) / N * 2 * Math.PI;
      pt(IN, a); pt(OUT, a); pt(OUT, b); pt(IN, a); pt(OUT, b); pt(IN, b);
      pt(IN, a); pt(OUT, b); pt(OUT, a); pt(IN, a); pt(IN, b); pt(OUT, b);
    }
    return R.addMesh(v);
  }
  if (window.Gear) {
    const { K, at, put, pickup, whiteC, chrome, black, hazardC, WHITE } = Gear;
    for (let n = 1; n <= N; n++) ring[n] = arc(n);
    on('draw', () => {
      const M = match(); if (!M) return;
      for (const s of M.slots) {
        if (s.sort !== 'power' || !R.visible(s.at.x, s.at.y, s.at.z, 6)) continue;
        const c = COLOR[s.kind], all = s.placed ? s.again : T[s.kind].first, f = s.k ? 1 : Math.max(0, 1 - s.wait / (all || 1)), n = Math.floor(f * N);
        const m = at(R.mat(), null, s.at.x, s.at.y - 2.85, s.at.z, 0, 0, 0, 1);
        Gear.world(s.at.x, s.at.y, s.at.z);
        put(ring[N], m, 0, c, true, 0.22);
        if (n) put(ring[n], at(R.mat(), null, s.at.x, s.at.y - 2.8, s.at.z, 0, 0, 0, 1), 0, c, true, s.k ? 0.7 + 0.25 * Math.sin(time * 4) : 0.75);
      }
    });
    // Extra Strength: a little brown medicine bottle, a white cap, a hazard band for a label
    const BOTTLE = R.addMesh(whiteC(K.lathe([[0, -1.5], [0.85, -1.45], [0.95, -1.25], [0.95, 0.55], [0.8, 0.9], [0.5, 1.1], [0.5, 1.3]], { sides: 16 })));
    const LABEL = R.addMesh(hazardC(K.lathe([[0.98, -0.95], [0.98, 0.35]], { sides: 16, cap: false })));
    const LID = R.addMesh(whiteC(K.lathe([[0.66, 1.2], [0.66, 1.75], [0.56, 1.85], [0, 1.85]], { sides: 14 })));
    pickup('strength', 6, 0.55, (x, y, z, spin) => { const M = at(R.mat(), null, x, y, z, spin, 0, 0.18, 1.15); put(BOTTLE, M, 0.9, [0.62, 0.28, 0.08]); put(LABEL, M, 0.2); put(LID, M, 0.4, [0.96, 0.96, 0.94]); });
    // the Sugar Cube: a cube with its corners worn, grains standing out of its faces
    const grains = []; for (let i = 0; i < 40; i++) { const f = i % 6, a = Math.sin(i * 12.9) * 0.95, b = Math.sin(i * 78.2 + 1) * 0.95, q = [a, b]; q.splice(f % 3, 0, f < 3 ? 1.2 : -1.2); grains.push(K.move(K.box(0.3, 0.3, 0.3, 0.04), q[0], q[1], q[2])); }
    const CUBE = R.addMesh(whiteC(K.join(K.box(2.5, 2.5, 2.5, 0.3), grains)));
    pickup('sugar', 6, 0.75, (x, y, z, spin) => put(CUBE, at(R.mat(), null, x, y, z, spin, 0.45, 0.4, 0.95), 0.7, [1, 1, 1]));
    // the Tinfoil Suit: a crumpled ball of foil
    // Cling Wrap: a roll of it on its cardboard tube, standing
    const TUBE = R.addMesh(whiteC(K.lathe([[0.42, -1.75], [0.42, 1.75], [0.3, 1.75], [0.3, -1.75]], { sides: 14, cap: false }))), ROLL = R.addMesh(chrome(K.lathe([[0.45, -1.4], [0.95, -1.4], [0.98, 0], [0.95, 1.4], [0.45, 1.4]], { sides: 18, cap: false })));
    pickup('wrap', 5.5, 0.5, (x, y, z, spin) => { const M = at(R.mat(), null, x, y, z, spin, 0, 0.35, 1.05); put(TUBE, M, 0.1, [0.62, 0.45, 0.28]); put(ROLL, M, 1, [0.6, 1, 0.82]); });
    const FOIL = R.addMesh(chrome(K.warp(K.ellipsoid(1.5, 1.4, 1.5, { around: 14, along: 10 }), q => { const s = 1 + 0.13 * Math.sin(q[0] * 7.1 + q[1] * 3.3) * Math.sin(q[2] * 6.3 + 1) + 0.1 * Math.sin(q[1] * 9.7 + q[2] * 4.1); q[0] *= s; q[1] *= s; q[2] *= s; }, 0.2)));
    pickup('foil', 5.5, 0.45, (x, y, z, spin) => put(FOIL, at(R.mat(), null, x, y, z, spin, 0.3, spin * 0.5, 1), 1, WHITE));
  }

  // ---- on the screen ----
  // the line that says one is back, at the top of the screen (js/killcam.js draws it over its replay too)
  function line(c, w, h) {
    if (!call) return;
    const k = Math.min(1, call.t / 0.5, (T.call - call.t) / 0.15 + 0.2), y = Math.max(74, h * 0.17), a = NAME[call.kind] + ' IS BACK';
    c.save(); c.globalAlpha = k; c.textAlign = 'center';
    c.font = 'bold 20px monospace'; const m = Math.max(c.measureText(a).width || 0, 200) + 36;
    c.fillStyle = 'rgba(8,8,12,0.7)'; c.fillRect(w / 2 - m / 2, y - 24, m, 52);
    c.fillStyle = css(COLOR[call.kind]); c.fillText(a, w / 2, y); c.fillStyle = '#eef'; c.font = '13px monospace'; c.fillText(call.where, w / 2, y + 19);
    c.restore();
  }
  // what he has on: a bar each, beside his hearts; Extra Strength also warms the edges of the view
  on('hud', (c, w, h) => {
    const M = match(); if (!M) return;
    line(c, w, h);
    if (state !== 'play' || M.you.down) return;
    let y = 10;
    const bar = (kind, f, text) => {
      const [r, g, b] = COLOR[kind].map(v => Math.round(v * 255));
      c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(306, y, 150, 16); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(306.5, y + 0.5, 149, 15);
      c.fillStyle = 'rgba(' + [r, g, b] + ',0.25)'; c.fillRect(309, y + 3, 144, 10); c.fillStyle = 'rgb(' + [r, g, b] + ')'; c.fillRect(309, y + 3, 144 * Math.max(0, Math.min(1, f)), 10);
      c.font = 'bold 10px monospace'; c.textAlign = 'left'; c.fillStyle = '#10131a'; c.fillText(text, 312, y + 12); y += 17;
    };
    if (strong(p)) {
      const s = p.strong - time, end = s < 3 ? 0.5 + 0.5 * Math.sin(time * 14) : 1, g = c.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, h * 0.9);
      g.addColorStop(0, 'rgba(255,130,30,0)'); g.addColorStop(1, 'rgba(255,130,30,' + (0.26 * end).toFixed(3) + ')'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      bar('strength', s / T.strength.lasts, 'DOUBLE DAMAGE ' + Math.ceil(s));
    }
    if (p.foil > 0) bar('foil', p.foil / (T.foil.hearts * heart()), 'TINFOIL SUIT');
    if (hidden(p)) bar('wrap', (p.wrap - time) / T.wrap.lasts, 'HARD TO SEE ' + Math.ceil(p.wrap - time));
  });

  window.Powerups = { tune: T, SPOTS, NAME, COLOR, slots, near, back, give, clear, strong, hidden, times, dealt, soakHim, worth, line, get call() { return call; } };
})();
