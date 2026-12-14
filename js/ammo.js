// Tiny Bug Hunter — ammo, in the sandbox modes. Each gun carries so much and no more (Ammo.tune: max), comes with some when it is
// found (found), and is topped up by packs of household things lying about (pack a pack): batteries for the Zapper, salt
// packets for the Salt Shaker, spray refills, hot sauce sachets, pins in a bit of cork, bottle rockets. The fists and the
// cutter never run out (no entry here). The Campaign has no ammo at all (p.ammo stays null: core's spend() then always says yes).
//   p.ammo          { weapon key: count } in the sandbox (arm() in js/modes.js fills it through Ammo.start), else null
//   spend(key, n)   (core.js) takes n from the count before a shot; at 0 it says no and fires 'dry'
//   'dry'           here: a click, and the next gun that has ammo (else the fists) goes in hand
//   kills           a bug killed may leave a pack (Ammo.tune.drop by kind, for a gun the player has, the emptiest first)
//   Ammo.pack(of, x, y, z)   a pack lying there (a pickup: kind 'ammo-' + of; full up, it stays lying)
//   Ammo.scatter(n)          n packs at the level's heart places (beside them), for the start of a Hunt
// Sounds: Snd 'click' (dry), 'ammo' (a pack taken).
(function () {
  'use strict';
  const A = {
    blaster: { max: 200, found: 60, pack: 40, what: 'batteries' },
    scatter: { max: 40, found: 12, pack: 8, what: 'salt packets' },
    spray: { max: 400, found: 160, pack: 100, what: 'spray refill' },
    plasma: { max: 20, found: 6, pack: 4, what: 'hot sauce sachets' },
    rifle: { max: 30, found: 8, pack: 6, what: 'pins' },
    rocket: { max: 8, found: 3, pack: 2, what: 'bottle rockets' }
  };
  const T = {
    guns: A,
    weight: { blaster: 3, scatter: 2, spray: 2, plasma: 2, rifle: 2, rocket: 1 },        // how often each kind of pack is laid out at a Hunt's start
    lying: [16, 14, 12],                          // packs lying about at a Hunt's start: easy / normal / hard
    drop: { roach: 0.12, ant: 0.04, larva: 0.03, fly: 0.06, moth: 0.08, silverfish: 0.1, spider: 0.3, centipede: 0.3, spitter: 0.3, widow: 0.5, brute: 0.7, queen: 1, nest: 1 },
    toast: 1.6                                    // seconds the HUD says what was picked up
  };
  for (const k in A) PICK_COLOR['ammo-' + k] = [0.85, 0.85, 0.85].map((v, i) => v * 0.4 + 0.6 * (k === 'rocket' ? [1, 0.45, 0.2] : WEAPONS[k] ? WEAPONS[k].color : [1, 1, 1])[i]);
  let toast = null;
  const level = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1];
  const nameOf = k => WEAPONS[k] ? WEAPONS[k].name : k;

  function give(k, n) {
    if (!p.ammo || !A[k]) return 0;
    const had = p.ammo[k] || 0, now = Math.min(A[k].max, had + n);
    p.ammo[k] = now;
    return now - had;
  }
  function pack(of, x, y, z) {
    return { kind: 'ammo-' + of, of, x, y, z, taken: false, ammo: true, take(k) {
      if (!p.ammo) return false;
      const got = give(of, A[of].pack);
      if (!got) return false;                     // full up: it stays where it is
      toast = { text: '+' + got + ' ' + A[of].what, color: PICK_COLOR[k.kind], t: T.toast };
      Snd.ui('ammo', 0.8, 0.9 + Math.random() * 0.2);
      puff(k.x, k.y, k.z, 8, PICK_COLOR[k.kind], 14, 0.4);
    } };
  }
  // the guns the player has that use ammo and are not full, the emptiest (for its size) first
  const hungry = () => (p.weapons || []).filter(k => A[k] && (p.ammo[k] || 0) < A[k].max).sort((a, b) => (p.ammo[a] || 0) / A[a].max - (p.ammo[b] || 0) / A[b].max);
  function weighted() {
    const ks = Object.keys(A).filter(k => WEAPONS[k]); let s = 0;
    for (const k of ks) s += T.weight[k] || 1;
    let r = Math.random() * s;
    for (const k of ks) if ((r -= T.weight[k] || 1) < 0) return k;
    return ks[0];
  }
  // a place on the floor beside (x, y, z): y 3 over what is there, with room; null where there is none within reach
  function beside(x, y, z) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * 6.283, d = 5 + Math.random() * 7, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, f = raycast(px, y + 4, pz, 0, -1, 0, 30);
      if (f && f.ax === 1 && f.t > 0.5) { const py = y + 4 - f.t + 3; if (!pointSolid(px, py, pz) && !pointSolid(px, py - 1.5, pz)) return [px, py, pz]; }
    }
    return null;
  }
  function scatter(n) {
    const heart = (L.pickups || []).filter(k => k.kind === 'health'), out = [];
    for (let i = 0, tries = n * 4; out.length < n && i < tries; i++) {
      const h = heart[Math.random() * heart.length | 0]; if (!h) break;
      const s = beside(h.x, h.y - 3, h.z); if (!s) continue;
      const k = pack(weighted(), s[0], s[1], s[2]); out.push(k); pickups.push(k);
    }
    return out;
  }
  // the player's ammo at the start of a sandbox game: guns already in hand come full (none are, when the guns are to be found)
  function start() {
    const a = {};
    for (const k in A) a[k] = (p.weapons || []).includes(k) ? A[k].max : 0;
    return a;
  }

  // out of ammo: a click, and another gun in hand (the next one along that has ammo, else the fists, else whatever is there)
  on('dry', k => {
    Snd.ui('click', 0.9);
    const ws = p.weapons, n = ws.length;
    for (let i = 1; i < n; i++) { const w = ws[(p.wi + i) % n]; if (A[w] && p.ammo[w] > 0) { p.wi = (p.wi + i) % n; return; } }
    const h = ws.indexOf('hands'); if (h >= 0) p.wi = h;
  });
  on('died', e => {
    if (!p.ammo || e.maggot || !(e.hp <= 0) || Math.random() >= (T.drop[e.type] || 0)) return;
    const ks = hungry(); if (!ks.length) return;
    const k = Math.random() < 0.7 ? ks[0] : ks[Math.random() * ks.length | 0], m = mid(e), f = raycast(m[0], m[1], m[2], 0, -1, 0, 300);
    const y = (f ? m[1] - f.t : m[1]) + 3;
    if (pointSolid(m[0], y, m[2])) return;
    pickups.push(Object.assign(pack(k, m[0], y, m[2]), { loot: true }));
  });
  on('update', dt => { if (toast && (toast.t -= dt) <= 0) toast = null; });
  // the count, at the right of the hearts; the toast under the panel
  on('hud', (c, w, h) => {
    if (!p.ammo || state === 'title') return;
    const k = p.weapons[p.wi];
    c.textAlign = 'right'; c.font = 'bold 14px monospace';
    if (A[k]) { const n = p.ammo[k] || 0; c.fillStyle = n ? 'rgb(' + WEAPONS[k].color.map(v => v * 255 | 0) + ')' : '#f44'; c.fillText(n ? n + ' / ' + A[k].max : 'EMPTY', 290, 30); }
    if (toast) { c.textAlign = 'left'; c.globalAlpha = Math.min(1, toast.t * 2); c.fillStyle = 'rgb(' + toast.color.map(v => v * 255 | 0) + ')'; c.fillText(toast.text, 14, p.jet ? 96 : 80); c.globalAlpha = 1; }
    c.textAlign = 'left';
  });
  on('reset', () => { toast = null; });

  window.Ammo = { tune: T, give, pack, scatter, start, hungry, get toast() { return toast; } };
})();
