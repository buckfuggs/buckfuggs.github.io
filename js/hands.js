// Tiny Bug Hunter — bare hands, and the bug poison. In the sandbox the player starts with nothing else: the weapons are found.
//   WEAPONS.hands   fists: a punch each press (held: one every cd), left and right in turn. It lands on the first bug within
//                   P.reach of the eye along the look, unless a wall or floor comes first: P.dmg off it, and a small bug is shoved back.
//   bug poison      a pickup, kind 'poison' (Hands.jar(x, y, z) makes one): full hearts, and for P.time seconds the gloves drip
//                   with it. A poisoned punch does P.poison.dmg, comes faster and throws bugs further. The fists come to hand.
//   Hands.lasts     seconds the jar last drunk lasts: P.time, or the mode's own (js/core.js tuned(): the Deathmatch's is shorter).
//   Hands.poison    seconds of poison left (0: none).  Hands.punch: the punch now in flight, for the view model: { side: 1 right
//                   or -1 left, t: seconds since it was thrown } (t is large when the fists are at rest).
//   a body          (Greg 12-18: "desecrate a bug body with the use button ... pull off a roach's leg to use as a weapon briefly";
//                   cartoonish) the use key at a dead bug lying within P.use of the eye: the first time on one with legs, he pulls
//                   a leg off (the fists come to hand, holding it); otherwise it is squished flat (Kills.squish, js/kills.js). The use
//                   key is his for that press: js/secrets.js does not knock as well.
//   Hands.leg       the leg in his right fist, or null: { type, n: swings left, t: seconds left, dmg, reach, k: how long next to a
//                   roach's, col }. It is swung in place of a punch (P.leg), snaps on its last swing or when its time is up.
// Sounds: Snd 'swish' (a punch that meets nothing), 'punch' (one that lands), 'thump' (one that meets a wall), 'poison' (a jar),
// 'prise' (a leg pulled off), 'swat' (a leg that lands), 'squelch' (a body squished), 'crunch' (a leg that snaps).
(function () {
  'use strict';
  const P = {
    reach: 8.5, pad: 1.1,                         // cm from the eye a punch reaches; how much bigger than a bug's body it counts as hit
    dmg: 2, cd: 0.36, shove: 7,                   // damage, seconds between punches, cm a bug of half width 4 is shoved (smaller ones further, at most 8)
    noise: 0.15,                                  // how loud a landed punch is to the bugs (a shot is 0.6)
    time: 30,                                     // seconds a jar of poison lasts
    poison: { dmg: 30, cd: 0.24, shove: 2, reach: 1.5 },     // while it does: the damage, the seconds between punches, shoves this many times further, reach this much more
    use: 12,                                      // cm from the eye the use key reaches a body (js/secrets.js's reach)
    leg: { swings: 8, time: 30, dmg: 4, reach: 12, cd: 0.45, shove: 1.5, r: 5 }      // a leg pulled off a body: swings, seconds; a roach's (half width r) damage and reach (a
                                                  // bigger bug's by the square root of how much bigger, its reach by that to the 0.6), seconds between swings, shoves this many times as far
  };
  // the kinds with legs to pull (not the grub, the egg sac or the big ones: js/prowler.js)
  const LEGGY = { roach: 1, brute: 1, fly: 1, spitter: 1, ant: 1, spider: 1, queen: 1, centipede: 1, widow: 1, silverfish: 1, moth: 1 };
  const GREEN = [0.45, 1, 0.3];
  const H = { poison: 0, punch: { side: -1, t: 9 }, leg: null, tune: P, jar, body: () => bodyAt(), use: c => useBody(c) };
  window.Hands = H;

  // the first bug the punch meets: { e, t } (t: cm from the eye), or null
  const aim = (ex, ey, ez, d, reach) => rayBug(ex, ey, ez, d, reach, P.pad);
  // shoved back along the floor, the smaller the further. Only a bug standing upright: one on a wall or ceiling keeps its hold.
  function shove(e, dx, dz, k) {
    if (e.up && e.up[1] < 0.9) return;
    const l = Math.hypot(dx, dz); if (l < 1e-6) return;
    const s = clamp(P.shove * 4 / Math.max(e.r, 1), 0.5, 8) * k;
    moveEnt(e, dx / l * s, 0, dz / l * s);
  }
  function punch(c) {
    const pz = H.poison > 0, Q = P.poison, g = H.leg, d = c.look, ex = c.ex, ey = c.ey, ez = c.ez, reach = (g ? g.reach : P.reach) + (pz ? Q.reach : 0);
    H.punch.side = g ? 1 : -H.punch.side; H.punch.t = 0;      // (a leg: always the right hand, which holds it)
    p.fireCd = g ? P.leg.cd : pz ? Q.cd : P.cd;
    const hit = aim(ex, ey, ez, d, reach), wall = raycast(ex, ey, ez, d[0], d[1], d[2], hit ? hit.t : reach);
    if (wall) {                                   // a wall, floor or piece of furniture comes first
      const x = ex + d[0] * wall.t, y = ey + d[1] * wall.t, z = ez + d[2] * wall.t;
      puff(x, y, z, 4, [0.6, 0.55, 0.5], 10, 0.3, 40, 0.3);
      Snd.at('thump', x, y, z, 0.35, g ? 1.2 : 1.6); fire('noise', x, y, z, P.noise * 0.6, 'hands'); fire('knock', x, y, z);
      return swung();
    }
    if (!hit) { Snd.ui('swish', 0.7, g ? 0.7 : pz ? 0.8 : 1); return swung(); }
    const e = hit.e, m = mid(e), x = ex + d[0] * hit.t, y = ey + d[1] * hit.t, z = ez + d[2] * hit.t;
    Hit.by = g ? 'leg' : 'hands'; dmgEnemy(e, g ? Math.max(g.dmg, pz ? Q.dmg : tuned('hands', 'dmg', 0)) : pz ? Q.dmg : tuned('hands', 'dmg', P.dmg));      // (a mode's own punch, the Deathmatch's: a leg swung does no less)
    if (!e.dead) shove(e, m[0] - p.x, m[2] - p.z, (pz ? Q.shove : 1) * (g ? P.leg.shove : 1));
    puff(x, y, z, pz ? 14 : 6, pz ? GREEN : [0.6, 0.8, 0.2], pz ? 30 : 18, 0.35, 90, pz ? 0.5 : 0.35);
    shake = Math.max(shake, pz ? 0.14 : g ? 0.09 : 0.06);
    if (g) Snd.at('swat', x, y, z, 0.9, 0.75); else Snd.at('punch', x, y, z, pz ? 1 : 0.8, pz ? 0.8 : 1);
    fire('noise', x, y, z, P.noise, 'hands');
    swung();
  }
  // a swing of the leg spent: on its last it snaps
  function swung() { const g = H.leg; if (g && --g.n <= 0) snap(); }
  const holding = () => p.weapons[p.wi] === 'hands';
  function snap() {
    const g = H.leg; H.leg = null; if (!g || !holding()) return;      // (put away with the fists, it is simply gone)
    const d = lookDir(), x = p.x + d[0] * 6, y = p.y + EYE - 1.5, z = p.z + d[2] * 6;
    puff(x, y, z, 8, g.col, 22, 0.4, 60, 0.3);
    Snd.at('crunch', x, y, z, 0.5, 1.6);
    if (!window.Toast || Toast.first('legsnap')) say('', 'The leg snaps.', 1.5);
  }

  // ================= a body: the use key =================
  // the body he looks at, its near side within P.use of his eye (not through a wall), that the use key can still do something to; or null
  function bodyAt() {
    const d = lookDir(), ex = p.x, ey = p.y + EYE, ez = p.z, wall = raycast(ex, ey, ez, d[0], d[1], d[2], P.use), lim = wall ? wall.t : P.use;
    let best = null, bt = Infinity;
    for (const c of corpses) {
      if (c.corpse >= c.corpseT - 0.4 || c.prowler || c.maggot || (c.squashed && (c.legless || !LEGGY[c.type]))) continue;      // (shrivelling away; the big ones and the scenery are not his to use; flat with no leg to give: done with)
      const m = mid(c), r = Math.max(c.r, 1.5), ox = m[0] - ex, oy = m[1] - ey, oz = m[2] - ez, t = ox * d[0] + oy * d[1] + oz * d[2];
      const q = Math.hypot(ox - d[0] * t, oy - d[1] * t, oz - d[2] * t); if (q >= r) continue;
      const tin = t - Math.sqrt(r * r - q * q);     // where the look meets it (a ball round its middle): before the wall or floor, in front of him
      if (t + r > 0 && tin < lim && tin < bt) { bt = tin; best = c; }
    }
    return best;
  }
  // what the use key does to it: a leg off one that has them (once), or squished flat. True if it did something.
  function useBody(c) {
    const m = mid(c), x = m[0], y = m[1], z = m[2], col = (window.Kills && Kills.shell[c.type]) || [0.3, 0.16, 0.07];
    if (LEGGY[c.type] && !c.legless) {
      const G = P.leg, k = Math.sqrt(Math.max(c.r, 1) / G.r);
      c.legless = true;
      H.leg = { type: c.type, n: G.swings, t: G.time, dmg: Math.max(1, Math.round(G.dmg * k)), reach: G.reach * Math.pow(k, 0.6), k, col };
      if (!p.weapons.includes('hands')) p.weapons.unshift('hands');
      p.wi = p.weapons.indexOf('hands'); p.fireCd = 0.2; H.punch.t = 9;
      puff(x, y, z, 6, col, 18, 0.3, 50, 0.3);
      Snd.at('prise', x, y, z, 0.8, 1.3);
      const name = (BUGNAME[c.type] || 'bug').toLowerCase();
      if (!window.Toast || Toast.first('leg')) say(name.toUpperCase() + ' LEG', 'Swing it with fire: ' + G.swings + ' swings before it snaps. Use a body again to squish it.', 4);
      if (window.Toast) Toast.add({ key: 'leg', title: name.toUpperCase() + ' LEG', color: col.map(v => Math.min(1, v * 2 + 0.2)), sub: G.swings + ' swings' });
      return true;
    }
    if (!window.Kills || !Kills.squish(c)) return false;
    shake = Math.max(shake, 0.05);
    fire('noise', x, y, z, P.noise * 0.6, 'hands');
    return true;
  }
  WEAPONS.hands = {
    name: 'Fists', cd: P.cd, color: [0.95, 0.86, 0.7],
    custom(dt, c) { if (K.fire && p.fireCd <= 0) punch(c); }
  };

  // ================= bug poison =================
  PICK_COLOR.poison = GREEN;
  // a jar of it lying somewhere, to be picked up (its y is 3 above what it stands on, as a heart's is)
  function jar(x, y, z) { return { kind: 'poison', x, y, z, taken: false, take: drink }; }
  function drink(k) {
    if (!p.weapons.includes('hands')) p.weapons.unshift('hands');
    p.wi = p.weapons.indexOf('hands');
    p.hp = Math.max(p.hp, p.maxhp); H.poison = H.lasts = tuned('hands', 'poison', P.time); p.fireCd = 0;
    if (!window.Toast || Toast.first('poison')) say('BUG POISON', 'Your gloves drip with it: for ' + H.lasts + ' seconds a punch kills almost anything, and your hearts are full. Fists are key ' + (p.wi + 1) + '.', 5);
    if (window.Toast) Toast.add({ key: 'poison', title: 'BUG POISON', color: GREEN, sub: 'punches kill for ' + H.lasts + ' s' });
    puff(k.x, k.y, k.z, 30, GREEN, 30, 0.8, 0, 0.6);
    Snd.ui('poison');
  }
  on('reset', () => { H.poison = 0; H.punch.side = -1; H.punch.t = 9; H.leg = null; });
  on('update', dt => {
    H.punch.t += dt;
    if (state === 'play') {
      if (J.use) { const c = bodyAt(); if (c && useBody(c)) J.use = false; }      // (the press is his: js/secrets.js, whose hook comes after this one, does not knock)
      if (H.leg && (H.leg.t -= dt) <= 0) snap();
    }
    if (H.poison > 0 && state === 'play' && (H.poison -= dt) <= 0) { H.poison = 0; sfx(140, 0.4, 'sine', 0.04, -70); }
  });
  // while it lasts: the edges of the view go green, and a bar under the hearts runs down
  on('hud', (c, w, h) => {
    if (H.leg && state === 'play' && holding()) {      // the leg in hand: a pip for each swing left, under the hearts (or the poison's bar)
      const g = H.leg, y0 = H.poison > 0 ? 108 : 82, n = P.leg.swings, end = g.t < 5 ? 0.5 + 0.5 * Math.sin(time * 12) : 1;
      c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(10, y0, 250, 22); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(10.5, y0 + 0.5, 249, 21);
      c.font = 'bold 10px monospace'; c.textAlign = 'left'; c.fillStyle = '#e8d8b8'; c.fillText((BUGNAME[g.type] || 'BUG').toUpperCase() + ' LEG', 16, y0 + 15);
      for (let i = 0; i < n; i++) { c.fillStyle = i < g.n ? 'rgba(230,200,150,' + end.toFixed(2) + ')' : 'rgba(255,255,255,0.12)'; c.fillRect(150 + i * 13, y0 + 6, 9, 10); }
    }
    if (!(H.poison > 0) || state !== 'play') return;
    const f = H.poison / (H.lasts || P.time), end = H.poison < 4 ? 0.5 + 0.5 * Math.sin(time * 14) : 1, g = c.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.85);
    g.addColorStop(0, 'rgba(90,255,70,0)'); g.addColorStop(1, 'rgba(90,255,70,' + (0.2 * end).toFixed(3) + ')');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(10, 82, 250, 22); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(10.5, 82.5, 249, 21);
    c.fillStyle = '#1d3a18'; c.fillRect(16, 88, 238, 10); c.fillStyle = 'rgba(110,255,80,' + end.toFixed(2) + ')'; c.fillRect(16, 88, 238 * f, 10);
    c.font = 'bold 10px monospace'; c.textAlign = 'left'; c.fillStyle = '#0b1a08'; c.fillText('BUG POISON ' + Math.ceil(H.poison), 20, 97);
  });
})();
