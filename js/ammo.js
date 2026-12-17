// Tiny Bug Hunter — ammo, in the sandbox modes. Each gun carries so much and no more (Ammo.tune: max), comes with some when it is
// found (found), and is topped up by packs of household things lying about (pack a pack): batteries for the Zapper, salt
// packets for the Salt Shaker, spray refills, hot sauce sachets, pins in a bit of cork, bottle rockets. The fists and the
// cutter never run out (no entry here). The Campaign has no ammo at all (p.ammo stays null: core's spend() then always says yes).
//   p.ammo          { weapon key: count } in the sandbox (arm() in js/modes.js fills it through Ammo.start), else null
//   spend(key, n)   (core.js) takes n from the count before a shot; at 0 it says no and fires 'dry'
//   'dry'           here: a click, and the next gun that has ammo (else the fists) goes in hand
//   kills           a bug killed may leave a pack (Ammo.tune.drop by kind, for a gun the player has, the emptiest first); the lower
//                   the guns in hand run, the likelier (tune.low), and with every one of them empty a kill always leaves one (unless
//                   one a kill left still lies within 2 m); the big ones leave several (tune.many). A kind with no chance never does.
//   Ammo.pack(of, x, y, z)   a pack lying there (a pickup: kind 'ammo-' + of; full up, it stays lying)
//   Ammo.scatter(n, left)    n packs beside the level's heart places, find places and old food (L.food), spread round them, for the
//                            start of a Hunt; and with left (the find places the deal left over) the stashes: tune.stashOf packs
//                            of different kinds together at the farthest of them (stash: true)
// Sounds: Snd 'click' (dry), 'ammo' (a pack taken).
(function () {
  'use strict';
  const A = {
    blaster: { max: 200, found: 80, pack: 50, what: 'batteries' },
    scatter: { max: 40, found: 16, pack: 10, what: 'salt packets' },
    spray: { max: 400, found: 200, pack: 120, what: 'spray refill' },
    plasma: { max: 20, found: 8, pack: 5, what: 'hot sauce sachets' },
    rifle: { max: 30, found: 10, pack: 8, what: 'pins' },
    rocket: { max: 8, found: 3, pack: 2, what: 'bottle rockets' },
    cap: { max: 12, found: 6, pack: 4, what: 'bottle caps' },         // (js/lure.js: thrown to draw the stalker off, not a gun)
    air: { max: 300, found: 150, pack: 100, what: 'canned air' },     // (12-17: js/canair.js, held: like the spray, a little a frame)
    bomb: { max: 4, found: 2, pack: 1, what: 'bug bombs' },           // (js/bugbomb.js)
    ball: { max: 5, found: 3, pack: 2, what: 'bouncy balls' }         // (js/ball.js: a ball thrown can be picked up again)
    // The Salt Rifle has no row: it fires the Salt Shaker's packets (its def's ammo: 'scatter'). The Flyswatter, the Tape Measure
    // and the Magnifying Glass never run out; the Hand Vac's load is what it has sucked up (js/vacuum.js).
  };
  const T = {
    guns: A,
    weight: { blaster: 3, scatter: 2, spray: 2, plasma: 2, rifle: 2, rocket: 1, cap: 1, air: 2, bomb: 1, ball: 1 },        // how often each kind of pack is laid out at a Hunt's start
    rare: { cap: 0.15, bomb: 0.3, ball: 0.3 },                          // kinds a kill seldom leaves (the chance one is in the running at all), that do not count as a gun being empty, and that running dry never puts in hand
    lying: [28, 24, 20],                          // loose packs lying about at a Hunt's start: easy / normal / hard
    stash: [4, 3, 2], stashOf: 3,                 // and stashes: so many, of this many packs together, at far find places the deal left over
    // the chance a kill leaves a pack, by kind; how many the big ones leave (others: one); and how much likelier when low: the chance
    // times (1 + low x the share of the guns in hand that is empty). With every gun in hand empty a kill always leaves one, unless
    // one a kill left is still lying within 2 m.
    drop: { roach: 0.25, ant: 0.08, larva: 0.06, fly: 0.12, moth: 0.16, silverfish: 0.16, spider: 0.5, centipede: 0.5, spitter: 0.5, widow: 0.8, brute: 1, queen: 1, nest: 1, longone: 1, mother: 1, jumper: 1, megaroach: 1 },
    many: { brute: 2, nest: 3, queen: 3, longone: 4, mother: 4, jumper: 4, megaroach: 4 },
    low: 2,
    toast: 1.6,                                   // seconds Ammo.toast remembers what was picked up (the card on the screen is js/toast.js's)
    flash: 0.4                                    // seconds the count by the hearts lights up when it grows
  };
  for (const k in A) PICK_COLOR['ammo-' + k] = [0.85, 0.85, 0.85].map((v, i) => v * 0.4 + 0.6 * (k === 'rocket' ? [1, 0.45, 0.2] : k === 'cap' ? [0.9, 0.78, 0.4] : WEAPONS[k] ? WEAPONS[k].color : [1, 1, 1])[i]);
  let toast = null, flash = 0;      // (toast: what the last pack gave, kept for the tests; the card is js/toast.js's. flash: the count lit up)
  const level = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1];
  const nameOf = k => WEAPONS[k] ? WEAPONS[k].name : k;

  // the kinds of ammo the guns in this list use, each once (the Salt Shaker and the Salt Rifle share one)
  const kinds = ws => { const out = []; for (const w of ws) { const k = ammoOf(w); if (A[k] && !out.includes(k)) out.push(k); } return out; };
  const uses = of => (p.weapons || []).some(w => ammoOf(w) === of);      // a gun in hand fires this kind
  function give(k, n) {
    k = ammoOf(k);
    if (!p.ammo || !A[k]) return 0;
    const had = p.ammo[k] || 0, now = Math.min(A[k].max, had + n);
    p.ammo[k] = now;
    return now - had;
  }
  function pack(of, x, y, z) {
    return { kind: 'ammo-' + of, of, x, y, z, taken: false, ammo: true, take(k) {
      if (!p.ammo) return false;
      const had = p.ammo[of] || 0, got = give(of, A[of].pack), short = A[of].what.replace(/^.* /, '').toUpperCase();
      if (!got) {                                 // full up: it stays where it is, and a grey card says why (only for a gun he has)
        if (window.Toast && uses(of)) Toast.add({ key: 'full-' + of, title: short + ' FULL', sub: nameOf(of) + ': ' + had + ' of ' + A[of].max, grey: true });
        return false;
      }
      toast = { text: '+' + got + ' ' + A[of].what, color: PICK_COLOR[k.kind], t: T.toast };
      flash = T.flash;
      if (window.Toast) Toast.add({ key: 'ammo-' + of, title: A[of].what.toUpperCase(), color: PICK_COLOR[k.kind], n: got, bar: [had / A[of].max, (had + got) / A[of].max],
        sub: c => '+' + c.n + (c.times > 1 ? '  x' + c.times : '') + '  (' + (p.ammo[of] || 0) + ' of ' + A[of].max + ')' });
      Snd.ui('ammo', 0.8, 0.9 + Math.random() * 0.2);
      puff(k.x, k.y, k.z, 8, PICK_COLOR[k.kind], 14, 0.4);
    } };
  }
  // the kinds of ammo the player's guns use that are not full, the emptiest (for its size) first
  // (the guns lying in a pile where he died count as his: js/remains.js, so the kills on the way back rebuild his ammo)
  const hungry = () => kinds((p.weapons || []).concat(window.Remains ? Remains.guns() : [])).filter(k => (p.ammo[k] || 0) < A[k].max).sort((a, b) => (p.ammo[a] || 0) / A[a].max - (p.ammo[b] || 0) / A[b].max);
  // how full the guns in hand are, 0 (all empty) to 1 (all full; no guns: 1)
  function fill() {
    let s = 0, n = 0;
    for (const k of kinds(p.weapons || [])) if (T.rare[k] === undefined) { s += Math.min(1, (p.ammo[k] || 0) / A[k].max); n++; }
    return n ? s / n : 1;
  }
  // a kind of pack, the commoner kinds more often; not one of `not` while there are others
  function weighted(not) {
    let ks = Object.keys(A).filter(k => WEAPONS[k]);
    if (not && ks.some(k => !not.includes(k))) ks = ks.filter(k => !not.includes(k));
    let s = 0;
    for (const k of ks) s += T.weight[k] || 1;
    let r = Math.random() * s;
    for (const k of ks) if ((r -= T.weight[k] || 1) < 0) return k;
    return ks[0];
  }
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  // a place on the floor beside (x, y, z): y 3 over what is there, with room; null where there is none within reach (fall: how far
  // below y it may be, 26 if not said; a stash keeps to its own surface)
  function beside(x, y, z, fall) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 6.283, d = 5 + Math.random() * 7, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, f = raycast(px, y + 4, pz, 0, -1, 0, 4 + (fall === undefined ? 26 : fall));
      if (f && f.ax === 1 && f.t > 0.5) { const py = y + 4 - f.t + 3; if (!pointSolid(px, py, pz) && !pointSolid(px, py - 1.5, pz)) return [px, py, pz]; }
    }
    return null;
  }
  function scatter(n, left) {
    const out = [], put = (of, s, o) => { const k = Object.assign(pack(of, s[0], s[1], s[2]), o); out.push(k); pickups.push(k); };
    // the loose packs: round the places in a shuffled order, one to a place before any gets a second (each place as its surface's height)
    const at = shuffle([].concat((L.pickups || []).filter(k => k.kind === 'health').map(k => [k.x, k.y - 3, k.z]),
      (L.finds || []).map(f => [f.x, f.y - 3, f.z]), (L.food || []).map(f => [f.x, f.y, f.z])));
    for (let i = 0, got = 0, tries = n * 4; got < n && i < tries && at.length; i++) {
      const h = at[i % at.length], s = beside(h[0], h[1], h[2]); if (!s) continue;
      put(weighted(), s); got++;
    }
    // the stashes: at the find places left over, the farthest tier first
    const far = shuffle((left || []).slice()).sort((a, b) => (b.tier || 0) - (a.tier || 0));
    // (spots on the find place's own surface; the find place itself will do for one; a place with room for fewer than two is passed over)
    for (let m = level(T.stash); m > 0 && far.length;) {
      const f = far.shift(), at2 = [];
      for (let j = 0; j < T.stashOf * 3 && at2.length < T.stashOf; j++) { const s = beside(f.x, f.y - 3, f.z, 2); if (s) at2.push(s); }
      if (at2.length < T.stashOf && !pointSolid(f.x, f.y, f.z)) at2.push([f.x, f.y, f.z]);
      if (at2.length < 2) continue;
      const kinds = [];
      for (const s of at2) { const of = weighted(kinds); kinds.push(of); put(of, s, { stash: true }); }
      m--;
    }
    return out;
  }
  // the player's ammo at the start of a sandbox game: guns already in hand come full (none are, when the guns are to be found)
  function start() {
    const a = {};
    for (const k in A) if (WEAPONS[k]) a[k] = uses(k) ? A[k].max : 0;      // (a kind whose part is not loaded is left out)
    return a;
  }

  // out of ammo: a click, and another gun in hand (the next one along that has ammo, else the fists, else whatever is there)
  on('dry', k => {
    Snd.ui('click', 0.9);
    const ws = p.weapons, n = ws.length;
    for (let i = 1; i < n; i++) { const w = ws[(p.wi + i) % n], a = ammoOf(w); if (A[a] && T.rare[a] === undefined && p.ammo[a] > 0) { p.wi = (p.wi + i) % n; return; } }
    const h = ws.indexOf('hands'); if (h >= 0) p.wi = h;
  });
  on('died', e => {
    if (!p.ammo || e.maggot || !(e.hp <= 0)) return;
    const ks = hungry().filter(k => T.rare[k] === undefined || Math.random() < T.rare[k]); if (!ks.length) return;
    const base = T.drop[e.type] || 0, m = mid(e), mx = m[0], my = m[1], mz = m[2];
    if (!base) return;
    // all empty: certain, unless a pack a kill left is still lying near (then no likelier than at its emptiest)
    const full = fill(), lying = full <= 0 && pickups.some(k => k.loot && k.ammo && !k.taken && Math.hypot(k.x - mx, k.y - my, k.z - mz) < 200);
    const chance = full <= 0 && !lying ? 1 : Math.min(1, base * (1 + T.low * (1 - full)));
    if (Math.random() >= chance) return;
    const f = raycast(mx, my, mz, 0, -1, 0, 300), y = (f ? my - f.t : my) + 3;
    // the first where it died, for the emptiest gun mostly; the others beside it, for the next guns along
    for (let i = 0, n = T.many[e.type] || 1, given = []; i < n; i++) {
      const k = i ? ks.find(g => !given.includes(g)) || ks[i % ks.length] : Math.random() < 0.7 ? ks[0] : ks[Math.random() * ks.length | 0];
      given.push(k);
      const s = i ? beside(mx, y - 3, mz) : pointSolid(mx, y, mz) ? null : [mx, y, mz];
      if (s) pickups.push(Object.assign(pack(k, s[0], s[1], s[2]), { loot: true }));
    }
  });
  on('update', dt => { if (toast && (toast.t -= dt) <= 0) toast = null; if (flash > 0) flash -= dt; });
  // the count, at the right of the hearts (white for a moment when it grows)
  on('hud', (c, w, h) => {
    if (!p.ammo || state === 'title') return;
    const wk = p.weapons[p.wi], k = ammoOf(wk);
    c.textAlign = 'right'; c.font = 'bold 14px monospace';
    if (A[k]) { const n = p.ammo[k] || 0; c.fillStyle = flash > 0 && n ? '#fff' : n ? 'rgb(' + WEAPONS[wk].color.map(v => v * 255 | 0) + ')' : '#f44'; if (flash > 0 && n) c.font = 'bold 16px monospace'; c.fillText(n ? n + ' / ' + A[k].max : 'EMPTY', 290, 30); }
    c.textAlign = 'left';
  });
  on('reset', () => { toast = null; flash = 0; });

  window.Ammo = { tune: T, give, pack, scatter, start, hungry, fill, get toast() { return toast; } };
})();
