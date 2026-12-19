// Tiny Bug Hunter — js/huddles.js: huddles of roaches asleep in the hollow things, in the Hunt.
//
// The hollow things of the houses (levels/house-hollows.js, levels/farmhouse-hollows.js) each name a pocket deep inside them
// (L.huddles). A Hunt deals a few of them a huddle: roaches packed close on the pocket's floor, asleep. Asleep they hold still
// (so the motion tracker never shows them: js/modes.js shows only what moves), do not bite and are not counted with the house's
// bugs; only their feelers twitch (the roach's model does that by itself). The whole huddle wakes at once when
//   * the player comes within `near` of the pocket (through its walls too: he is that close),
//   * his flashlight's beam falls on one of them from within `beam` (inside the beam's cone, `cone`, nothing solid between; not
//     while it is switched off, p.torch),
//   * a loud noise goes off near it (`loud` and over: a shot, the cutter, a blast; not a stomp, a punch or a wire sparking), heard
//     as the Hunt's temper hears one (js/ai.js: within 120 + 280 x loud of it, while he is within twice a small bug's sight of it),
//   * one of them is hurt, or anything within `hurt` of the pocket is; or one of them is moved or taken away.
// Then a skittering rush (Snd 'rush') and they burst out: each runs the hollow's `way` out of its mouth, a moment after the one
// before it, then on a little way out and to one side, and from there it is an ordinary bug of its kind (its brain from js/ai.js,
// roused: in the Hunt's temper a small one runs for the dark), killed, scored and dropping like any other.
// The Deathmatch and the Campaign deal none. On Ant Night (js/tonight.js) a huddle is ants, twice as many.
// The address: ?huddles=N deals N (more than there are pockets: all of them), ?huddles=all deals every pocket, even with ?noe and
// near the start, ?huddles=deal the usual deal even with ?noe (those for tests), ?huddles=none none. ?noe alone deals none. The
// deal draws the game's own Math.random, in the Hunt's setup only (the 'start' hook, straight after it). tools/harness.js adds
// huddles=none to a test's address that does not name it.
//   Huddles.list          this game's huddles: { h (the level's entry), bugs: [...], awake: false, or why it woke }
//   Huddles.wake(hd, why) wakes one now
//   Huddles.tune          the numbers below
(function () {
  'use strict';
  if (!AI.rouse) return;                          // (js/ai.js is not there, or found no map for the bugs: nothing to hand them over to)

  // ================= tuning =================
  const T = {
    deal: { easy: 3, normal: 4, hard: 5 },        // pockets dealt a huddle in a Hunt
    size: [4, 6],                                 // bugs to a huddle (from, to), as many as the pocket has room for
    pack: { roach: 4.5, ant: 3 },                 // cm between them, packed (close: a roach is 10 long, and they lie touching)
    ants: 2,                                      // Ant Night: ants, this many times as many
    clear: 150,                                   // cm: no huddle in a pocket this near the start
    near: 35,                                     // cm: he comes this near the pocket (his chest to the nearest of it): they wake
    beam: 120, cone: 0.9,                         // cm, and the cosine off his look: his beam on one of them from within these
    rush: 0.5,                                    // how loud their bursting out is, as a noise (the 'noise' hook: the stalker comes to look)
    loud: 0.4,                                    // a noise at least this loud wakes them (a shot, the cutter, a blast; not a stomp, a punch or a wire's spark: 0.3 and under)
    hurt: 60,                                     // cm: something hurt this near the pocket wakes them
    run: 1.8,                                     // their dash out: times their kind's speed (js/ai.js: roach 36, ant 40 cm a second) times D.espd
    speed: { roach: 36, ant: 40 },
    stagger: [0.03, 0.06],                        // seconds after the one before it that each sets off (from, to)
    out: [20, 40], side: 25,                      // past the mouth: this far on out (from, to) and up to this far to one side
    step: 3,                                      // cm it climbs over on its way (a lip, a fold)
    most: 2.5                                     // seconds: a dash takes no longer than this, then it is on its own
  };

  const list = [];
  let checkF = 0, rushing = false;

  // ================= the deal =================
  on('reset', () => { list.length = 0; });
  on('start', () => {
    if (GAME !== MODES.hunt || !L.huddles || !L.huddles.length) return;
    const q = params.get('huddles'), all = q === 'all';
    let n;
    if (q === 'none') return;
    if (all) n = Infinity;
    else if (q !== null && q !== '' && !isNaN(+q)) n = Math.max(0, Math.floor(+q));
    else if (q !== 'deal' && params.has('noe')) return;
    else n = T.deal[S.diff] || T.deal.normal;
    const ants = !!(window.Tonight && Tonight.night && Tonight.night.name === 'ants'), kind = ants ? 'ant' : 'roach';
    const places = L.huddles.filter(h => all || len3(cx(h) - L.spawn.x, h.pocket[1] - L.spawn.y, cz(h) - L.spawn.z) >= T.clear);
    for (let i = places.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, s = places[i]; places[i] = places[j]; places[j] = s; }
    for (const h of places.slice(0, n)) {
      let k = T.size[0] + (Math.random() * (T.size[1] - T.size[0] + 1) | 0);
      if (ants) k *= T.ants;
      list.push({ h, bugs: pack(h, kind, k), awake: false });
    }
  });
  // k bugs of a kind, packed on the pocket's floor (each wholly inside it), on as many spots of a grid as there are
  function pack(h, kind, k) {
    const [x0, y0, z0, x1, , z1] = h.pocket, r = DEFS[kind].r, g = T.pack[kind] || 4.5;
    const nx = 1 + Math.max(0, Math.floor((x1 - x0 - 2 * r) / g)), nz = 1 + Math.max(0, Math.floor((z1 - z0 - 2 * r) / g)), spots = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) spots.push([lerp(x0 + r, x1 - r, nx > 1 ? i / (nx - 1) : 0.5), lerp(z0 + r, z1 - r, nz > 1 ? j / (nz - 1) : 0.5)]);
    for (let i = spots.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, s = spots[i]; spots[i] = spots[j]; spots[j] = s; }
    return spots.slice(0, k).map(s => spawn(kind, s[0], y0, s[1], { brain: 'huddle', huddled: true, noTouch: true }));
  }

  // ================= asleep, and the dash out =================
  BRAINS.huddle = (e, dt) => {
    if (e.dead) return;
    if (!e.run) { e.moving = false; return; }
    dash(e, dt);
  };
  function dash(e, dt) {
    const r = e.run;
    if ((r.wait -= dt) > 0) { e.moving = false; return; }
    r.t += dt;
    const g = r.pts[r.i], dx = g[0] - e.x, dz = g[2] - e.z, d = Math.hypot(dx, dz);
    if (d < 1.5) { if (++r.i >= r.pts.length) loose(e); return; }
    if (r.t > T.most) { loose(e); return; }
    const s = Math.min(d, (T.speed[e.type] || 36) * T.run * D.espd * dt), ux = dx / d, uz = dz / d, ox = e.x, oy = e.y, oz = e.z;
    let f = moveEnt(e, ux * s, 0, uz * s);
    if ((f.bx || f.bz) && r.ground) {             // something low in the way: up over it, else stay put
      const bx = e.x, by = e.y, bz = e.z;
      e.x = ox; e.z = oz; moveEnt(e, 0, T.step, 0);
      f = moveEnt(e, ux * s, 0, uz * s);
      if (f.bx || f.bz || e.y - oy < 0.01) { e.x = bx; e.y = by; e.z = bz; }
    }
    e.vy = Math.max(e.vy - GRAV * dt, -200);
    const fy = moveEnt(e, 0, e.vy * dt, 0);
    r.ground = !!(fy.by && fy.sy < 0);
    if (fy.by) e.vy = 0;
    e.yaw = Math.atan2(ux, -uz); e.moving = true;
  }
  // done with the dash (or woken while a trap had it): from now on an ordinary bug of its kind, awake
  function loose(e) {
    const k = AI.brainFor(e.type);
    e.run = null; e.huddled = false; e.vy = 0;
    if (e.glued) e.noTouch0 = false; else e.noTouch = false;
    if (e.brain === 'huddle') e.brain = k; else if (e.brain0 === 'huddle') e.brain0 = k;
    if (e.brain === k && !e.dead) AI.rouse(e);
  }

  function wake(hd, why) {
    if (hd.awake) return;
    hd.awake = why || 'woken';
    const h = hd.h, w = h.way, o = h.out, ex = w[w.length - 1], m = [cx(h), h.pocket[1] + 2, cz(h)];
    Snd.at('rush', m[0], m[1], m[2]);
    rushing = true; try { fire('noise', m[0], m[1], m[2], T.rush); } finally { rushing = false; }      // the stalker hears that (js/stealth.js): a huddle woken by a hiding player gives him away
    let wait = 0;
    const order = hd.bugs.filter(e => !e.dead).sort((a, b) => len3(a.x - w[0][0], 0, a.z - w[0][2]) - len3(b.x - w[0][0], 0, b.z - w[0][2]));
    for (const e of order) {
      if (e.brain !== 'huddle') { loose(e); continue; }
      const out = T.out[0] + Math.random() * (T.out[1] - T.out[0]), side = (Math.random() * 2 - 1) * T.side;
      const pts = w.slice(len3(e.x - w[1][0], 0, e.z - w[1][2]) < len3(w[0][0] - w[1][0], 0, w[0][2] - w[1][2]) ? 1 : 0);
      pts.push([ex[0] + o[0] * out - o[1] * side, ex[1], ex[2] + o[1] * out + o[0] * side]);
      e.run = { pts, i: 0, t: 0, wait, ground: true };
      e.vy = 0;
      wait += T.stagger[0] + Math.random() * (T.stagger[1] - T.stagger[0]);
    }
  }

  // ================= what wakes them =================
  on('update', () => {
    if (state !== 'play' || !list.length) return;
    checkF++;
    const ex = p.x, ey = p.y + EYE, ez = p.z, L3 = lookDir();
    for (const hd of list) {
      if (hd.awake) continue;
      const P = hd.h.pocket;
      if (boxDist(P, p.x, p.y + 3, p.z) < T.near) { wake(hd, 'near'); continue; }
      let gone = false;
      for (const e of hd.bugs) if (e.dead || !enemies.includes(e) || len3(e.x - e.hx, e.y - e.hy, e.z - e.hz) > 2) { gone = true; break; }
      if (gone) { wake(hd, 'moved'); continue; }
      if (p.torch === false || boxDist(P, ex, ey, ez) > T.beam || ((checkF + list.indexOf(hd)) & 1)) continue;      // (his flashlight off: no beam to wake them)
      for (const e of hd.bugs) {
        const m = mid(e), dx = m[0] - ex, dy = m[1] - ey, dz = m[2] - ez, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3;
        if (d > T.beam || (dx * L3[0] + dy * L3[1] + dz * L3[2]) / d < T.cone) continue;
        if (!raycast(ex, ey, ez, dx / d, dy / d, dz / d, Math.max(0, d - e.r - 0.5))) { wake(hd, 'beam'); break; }
      }
    }
  });
  on('noise', (x, y, z, loud) => {
    if (window.Lure && Lure.landing) loud = Math.min(loud, Lure.tune.huddle);      // (a thrown bottle cap: js/lure.js; it does not wake them)
    if (rushing || !list.length || !(loud >= T.loud)) return;      // (one huddle's rush does not set off the next)
    const r = 120 + 280 * loud, sight = 2 * AI.tune.sight[0];
    for (const hd of list) if (!hd.awake && boxDist(hd.h.pocket, x, y, z) < r && boxDist(hd.h.pocket, p.x, p.y + EYE, p.z) < sight) wake(hd, 'noise');
  });
  on('hit', e => {
    if (!list.length) return;
    const m = mid(e);
    for (const hd of list) if (!hd.awake && (hd.bugs.includes(e) || boxDist(hd.h.pocket, m[0], m[1], m[2]) < T.hurt)) wake(hd, 'hurt');
  });

  // ---- small things ----
  const cx = h => (h.pocket[0] + h.pocket[3]) / 2, cz = h => (h.pocket[2] + h.pocket[5]) / 2;
  const len3 = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const lerp = (a, b, t) => a + (b - a) * t;
  function boxDist(b, x, y, z) {      // from a point to the nearest of a box [x0, y0, z0, x1, y1, z1]
    const dx = Math.max(b[0] - x, 0, x - b[3]), dy = Math.max(b[1] - y, 0, y - b[4]), dz = Math.max(b[2] - z, 0, z - b[5]);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }

  window.Huddles = { tune: T, list, wake };
})();
