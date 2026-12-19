// Tiny Bug Hunter — js/remains.js: dying in the Hunt drops his things where he fell (Greg, 12-15). The found weapons with their
// exact ammo and the glue boards lie there as ONE pile beside his body, to be run back for within a window of time; after that
// the pile is carried off to a far find place (he is told where), so the guns are never lost for good.
//   He KEEPS the fists, the cutter, and the gloves, hook and jetpack (Greg: "No, keep them": they are how he gets back to it).
//   The poison's time is lost. The Deathmatch and the Campaign are untouched: only the Hunt's onDeath (js/modes.js) calls Remains.drop().
//   Remains.drop()    at a death: makes the pile and the body; returns the line to say (or '' when there was nothing to drop)
//   Remains.list      the piles waiting, oldest first: pickups { kind: 'remains', x, y, z, kit: { weapons, ammo, glue, hand },
//                     left (seconds; Infinity once carried off), carried, at (the room's name, once carried off) }
//   Remains.bodies    [{ x, y, z, yaw, until }]: his bodies (look only), three at most
//   Remains.guns()    the guns lying in piles (js/ammo.js: kills leave ammo for them as if he had them)
//   Remains.bait()    the nearest pile or body to a point: js/stealth.js's stalker goes back to a kill
// Pointing back to it: a line at the top of the screen (time left, how far, an arrow), a yellow ring on the tracker (js/modes.js),
// a pin on the blueprint (js/blueprint.js's Blueprint.pins), a halo and a ping in the room every few seconds.
// The few small bugs nearest the body are given it as their food (bug.food, js/ai.js's feed()), so he has to get through them.
// Every number is in Remains.tune: guesses for Greg to tune. tools/test-remains.js tests it.
(function () {
  'use strict';
  const T = {
    window: [180, 120, 90],       // seconds of play to get the pile back: easy / normal / hard
    most: 3,                      // piles at once: one more and the oldest is carried off right away
    bodies: 3,                    // bodies kept
    after: 60,                    // seconds a body stays once its pile is gone
    keep: ['hands', 'cutter'],    // what he never drops
    reach: 30,                    // cm round where he fell that a place for the pile is looked for
    feeders: [0, 4, 5],           // small bugs sent to feed at the body: easy / normal / hard
    feedReach: 500,               // from within this far
    feedOn: ['roach', 'ant', 'larva', 'silverfish'],
    ping: 5,                      // seconds between its pings
    flash: 15, red: 5,            // the countdown flashes under this many seconds, and is red under this many
    safeT: 0.5,                   // how often his last safe standing place is noted (for a fall out of the world)
    apart: 200                    // cm: a pile nearer than this to where he would come back sends him elsewhere for that death (backTo)
  };
  const RM = window.Remains = { tune: T, list: [], bodies: [], drop, guns, bait, carryOff };
  const level = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1];
  const YELLOW = [1, 0.86, 0.3];
  PICK_COLOR.remains = YELLOW;
  let safeT = 0, pingT = 0;

  const nameOf = k => WEAPONS[k] ? WEAPONS[k].name : k;
  function roomAt(x, y, z) {
    for (const q of L.zones || []) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name;
    return '';
  }
  // a place for a pile at (x, z), at or under y: 3 over a floor that is not hot, with room; null if there is none
  function floorAt(x, y, z) {
    if (pointSolid(x, y + 1, z)) return null;
    const f = raycast(x, y + 1, z, 0, -1, 0, 500);
    if (!f || f.ax !== 1 || (f.b && f.b.mat === 'H')) return null;
    const fy = y + 1 - f.t;
    return fy < KILLY + 5 || pointSolid(x, fy + 3, z) ? null : [x, fy + 3, z];
  }
  // where the pile goes: under where he fell, else close by, else the last place he stood safely, else where he comes back
  function place() {
    if (p.y > KILLY) {
      const here = floorAt(p.x, p.y + 2, p.z); if (here) return here;
      for (let i = 0; i < 16; i++) { const a = i * 2.4, d = T.reach * (0.4 + 0.6 * (i % 4) / 3), s = floorAt(p.x + Math.cos(a) * d, p.y + 2, p.z + Math.sin(a) * d); if (s) return s; }
    }
    const s = p.safe && floorAt(p.safe.x, p.safe.y + 2, p.safe.z);
    return s || [p.cp.x, p.cp.y + 3, p.cp.z];
  }
  // He comes back where he last picked up a tool or a gun (p.cp, js/player.js): dead beside it, he would be back on the pile at once
  // and lose nothing (Greg 12-17: "I immediately got everything back as though the item didn't quite leave me"). Then, for this death
  // only (p.back, js/modes.js's respawn), he comes back where he came in, or if that is beside it too (he died by the door), at the
  // nearest place on foot (L.finds' foot places) far enough off. Null: p.cp will do.
  function backTo(r) {
    const off = q => Math.hypot(q.x - r.x, q.y - r.y, q.z - r.z);
    if (off(p.cp) >= T.apart) return null;
    if (off(L.spawn) >= T.apart) return { x: L.spawn.x, y: L.spawn.y, z: L.spawn.z };
    let best = null, bd = Infinity;
    for (const f of L.finds || []) { if (!f.foot) continue; const q = { x: f.x, y: f.y - 3, z: f.z }, d = off(q); if (d >= T.apart && d < bd) { bd = d; best = q; } }
    return best;
  }
  function guns() { const out = []; for (const r of RM.list) for (const w of r.kit.weapons) if (!out.includes(w)) out.push(w); return out; }
  function bait(x, y, z) {
    let best = null, bd = Infinity;
    for (const r of RM.list.concat(RM.bodies)) { if (r.carried) continue; const d = Math.hypot(r.x - x, r.y - y, r.z - z); if (d < bd) { bd = d; best = r; } }
    return best;
  }

  function drop() {
    if (!p || !p.weapons) return '';
    const at = place(), kit = { weapons: p.weapons.filter(w => !T.keep.includes(w)), ammo: {}, glue: p.glue || 0, hand: p.weapons[p.wi] };
    let any = kit.weapons.length > 0 || kit.glue > 0;
    if (p.ammo) for (const k in p.ammo) { if (p.ammo[k] > 0) { kit.ammo[k] = p.ammo[k]; any = true; } p.ammo[k] = 0; }
    p.weapons = p.weapons.filter(w => T.keep.includes(w)); p.wi = Math.max(0, p.weapons.indexOf('hands')); p.glue = 0;
    if (window.Hands && Hands.poison > 0) Hands.poison = 0;
    const body = { x: at[0], y: at[1] - 3, z: at[2], yaw: p.yaw, until: Infinity };
    RM.bodies.push(body); while (RM.bodies.length > T.bodies) RM.bodies.shift();
    if (!any) { body.until = time + T.after; return ''; }
    const secs = level(T.window);
    const pile = { kind: 'remains', x: at[0], y: at[1], z: at[2], taken: false, kit, left: secs, carried: false, at: '', body, feeders: [], take };
    pickups.push(pile); RM.list.push(pile);
    p.back = backTo(pile);
    for (let live; (live = RM.list.filter(r => !r.carried)).length > T.most;) carryOff(live[0], true);      // (a carried-off pile waits at its find place, and is not counted)
    feed(pile);
    return 'Your things are where you fell. You have ' + (secs % 60 ? secs + ' seconds' : secs / 60 + (secs === 60 ? ' minute' : ' minutes')) + ' to get them back.';
  }
  // the small bugs nearest the body, that are minding their own business, make it their food (no new bugs)
  function feed(pile) {
    const n = level(T.feeders); if (!n) return;
    const es = enemies.filter(e => !e.dead && T.feedOn.includes(e.type) && !e.maggot && !e.glued && !(e.ai && e.ai.awake) && !e.fed && Math.hypot(e.x - pile.x, e.y - pile.y, e.z - pile.z) < T.feedReach)
      .sort((a, b) => Math.hypot(a.x - pile.x, a.z - pile.z) - Math.hypot(b.x - pile.x, b.z - pile.z)).slice(0, n);
    const food = { x: pile.body.x, y: pile.body.y, z: pile.body.z };
    for (const e of es) { e.fed = { was: e.food }; e.food = food; pile.feeders.push(e); }
  }
  function release(pile) { for (const e of pile.feeders) { if (e.fed) { e.food = e.fed.was; if (!e.food) delete e.food; delete e.fed; } } pile.feeders = []; }
  function gone(pile) {
    const i = RM.list.indexOf(pile); if (i >= 0) RM.list.splice(i, 1);
    release(pile);
    if (pile.body && pile.body.until === Infinity) pile.body.until = time + T.after;
  }
  // he walks onto it: everything back, the ammo exactly as it was (on top of what he has picked up since, to each gun's most)
  function take(k) {
    const kit = k.kit, got = [];
    for (const w of kit.weapons) if (!p.weapons.includes(w)) { p.weapons.push(w); got.push(w); }
    if (p.ammo) for (const a in kit.ammo) p.ammo[a] = Math.min(window.Ammo && Ammo.tune.guns[a] ? Ammo.tune.guns[a].max : Infinity, (p.ammo[a] || 0) + kit.ammo[a]);
    if (kit.glue) p.glue = (p.glue || 0) + kit.glue;
    if (p.weapons[p.wi] === 'hands' && p.weapons.includes(kit.hand)) p.wi = p.weapons.indexOf(kit.hand);
    gone(k);
    if (window.Toast) {
      const shown = got.slice(0, got.length > 3 ? 2 : 3);
      for (const w of shown) Toast.add({ key: 'back-' + w, title: nameOf(w).toUpperCase(), color: PICK_COLOR[w] || (WEAPONS[w] || {}).color,
        sub: 'back' + (p.ammo && kit.ammo[ammoOf(w)] !== undefined ? '  (' + p.ammo[ammoOf(w)] + ' of ' + Ammo.tune.guns[ammoOf(w)].max + ')' : '') + '  Key ' + keyOf(w) });
      if (got.length > shown.length) Toast.add({ key: 'back-more', title: 'AND ' + (got.length - shown.length) + ' MORE', color: YELLOW, sub: got.slice(shown.length).map(nameOf).join(', ') });
      if (kit.glue) Toast.add({ key: 'glue', title: 'GLUE BOARDS', color: PICK_COLOR.glue || YELLOW, n: kit.glue, sub: c => '+' + c.n + '  (' + p.glue + ' in hand)' });
    }
    say('GOT IT ALL BACK', (got.length ? got.map(nameOf).join(', ') : 'Your ammo') + (kit.glue ? ', ' + kit.glue + ' glue boards' : '') + '.', 3);
    puff(k.x, k.y, k.z, 24, YELLOW, 25, 0.7);
    sfx(520, 0.12, 'square', 0.05); setTimeout(() => sfx(780, 0.2, 'square', 0.05), 110);
  }
  // time is up (or there are too many piles): it turns up at a far find place with nothing lying on it, and stays there
  function carryOff(pile, quiet) {
    const free = s => !pickups.some(k => !k.taken && k !== pile && Math.hypot(k.x - s.x, k.y - s.y, k.z - s.z) < 6) && !pointSolid(s.x, s.y, s.z);
    const far = (L.finds || []).filter(free).sort((a, b) => (b.tier || 0) - (a.tier || 0) || Math.hypot(b.x - pile.x, b.z - pile.z) - Math.hypot(a.x - pile.x, a.z - pile.z));
    const s = far.length ? far[Math.min(far.length - 1, Math.random() * Math.min(3, far.length) | 0)] : { x: p.cp.x, y: p.cp.y + 3, z: p.cp.z };
    release(pile);
    if (pile.body && pile.body.until === Infinity) pile.body.until = time + T.after;
    pile.body = null; pile.x = s.x; pile.y = s.y; pile.z = s.z; pile.left = Infinity; pile.carried = true; pile.at = roomAt(s.x, s.y, s.z);
    if (!quiet) { say('YOUR THINGS WERE CARRIED OFF', 'They turned up ' + (pile.at ? 'in ' + pile.at.toLowerCase() : 'somewhere far off') + '. The blueprint (M) and the tracker show where.', 5); Snd.ui('click', 0.8, 0.6); }
  }

  on('reset', () => { RM.list = []; RM.bodies = []; safeT = pingT = 0; if (p) p.safe = null; });
  on('update', dt => {
    if (state !== 'play') return;
    // his last safe standing place: on the ground, not being thrown, not on something hot
    if ((safeT -= dt) <= 0) {
      safeT = T.safeT;
      if (p.onGround && !p.cling && !(p.launchT > 0) && p.y > KILLY + 10) { const f = raycast(p.x, p.y + 1, p.z, 0, -1, 0, 3); if (f && f.ax === 1 && !(f.b && f.b.mat === 'H')) p.safe = { x: p.x, y: p.y, z: p.z }; }
    }
    for (const r of RM.list.slice()) if (!r.carried && (r.left -= dt) <= 0) carryOff(r);
    for (let i = RM.bodies.length - 1; i >= 0; i--) if (time > RM.bodies[i].until) RM.bodies.splice(i, 1);
    if (RM.list.length && (pingT -= dt) <= 0) { pingT = T.ping; for (const r of RM.list) if (!r.carried) Snd.at('ping', r.x, r.y, r.z, 0.9, 0.7); }      // (a pile carried off is on the blueprint and the tracker: it does not ping, so many deaths do not pile the pings up)
  });

  // ---- the line at the top: the nearest pile, its time, how far and which way ----
  on('hud', (c, w, h) => {
    if (!RM.list.length || state !== 'play') return;
    let r = RM.list[0], bd = Infinity;
    for (const q of RM.list) { const d = Math.hypot(q.x - p.x, q.y - p.y - 3, q.z - p.z); if (d < bd) { bd = d; r = q; } }
    const dx = r.x - p.x, dz = r.z - p.z, dy = r.y - 3 - p.y, sy = Math.sin(p.yaw), cw = Math.cos(p.yaw), a = Math.atan2(dx * cw + dz * sy, dx * sy - dz * cw);
    const left = r.left, timed = left < Infinity, m = Math.floor(left / 60), s = Math.floor(left % 60);
    const text = 'YOUR THINGS ' + (timed ? m + ':' + (s < 10 ? '0' : '') + s : (r.at || 'CARRIED OFF').toUpperCase()) + '   ' + Math.round(Math.hypot(dx, dz)) + ' cm' + (dy > 12 ? ', up' : dy < -12 ? ', down' : '')
      + (RM.list.length > 1 ? '   +' + (RM.list.length - 1) : '');
    if (timed && left < T.flash && Math.sin(time * 12) < -0.3) return;
    c.font = 'bold 13px monospace'; c.textAlign = 'center';
    const tw = text.length * 8 + 44, x = w / 2, y = 62;
    c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(x - tw / 2, y - 14, tw, 22);
    c.fillStyle = timed && left < T.red ? '#ff5a4a' : '#ffd95a'; c.fillText(text, x - 10, y + 2);
    c.save(); c.translate(x + tw / 2 - 16, y - 3); c.rotate(a); c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(0, 2); c.lineTo(-5, 5); c.fill(); c.restore();
    c.textAlign = 'left';
  });
  if (window.Blueprint && Blueprint.pins) Blueprint.pins.push(() => RM.list.map(r => ({ x: r.x, y: r.y, z: r.z, color: '#ffd95a', text: 'YOUR THINGS' })));

  // ---- looks: his body (a small spacesuit lying on its back) and the pile (the guns' own pickup models heaped by it) ----
  const BOX = R.addMesh(MeshKit.box(2, 2, 2)), BALL = R.addMesh(MeshKit.ellipsoid(1, 1, 1, { around: 10, along: 7 }));
  const O = { tex: 0, tint: null, lit: null, gloss: 0.3, glow: false, alpha: 1 };
  const SUIT = [0.86, 0.88, 0.84], VISOR = [0.12, 0.2, 0.3], TRIM = [0.85, 0.35, 0.12], PACK = [0.5, 0.52, 0.56];
  // parts in the body's own space (x across, y up from the floor, z from feet to head): [mesh, x, y, z, half sizes, tint, gloss]
  const PARTS = [[BALL, 0, 0.95, 2.2, 0.85, 0.85, 0.85, SUIT, 0.6], [BOX, 0, 1.35, 2.25, 0.5, 0.3, 0.45, VISOR, 0.9], [BOX, 0, 0.7, 0.6, 0.85, 0.6, 1.0, SUIT, 0.2], [BOX, 0, 0.25, 0.7, 0.7, 0.25, 0.8, PACK, 0.4],
    [BOX, 0, 0.75, -0.3, 0.8, 0.5, 0.25, TRIM, 0.3], [BOX, -0.45, 0.5, -1.7, 0.32, 0.38, 1.25, SUIT, 0.2], [BOX, 0.5, 0.5, -1.6, 0.32, 0.38, 1.2, SUIT, 0.2],
    [BOX, -1.5, 0.45, 0.9, 0.75, 0.3, 0.3, SUIT, 0.2], [BOX, 1.35, 0.45, 0.2, 0.3, 0.3, 0.85, SUIT, 0.2], [BOX, -0.45, 0.45, -3.1, 0.36, 0.45, 0.3, TRIM, 0.3], [BOX, 0.5, 0.45, -3.0, 0.36, 0.45, 0.3, TRIM, 0.3]];
  function drawBody(b) {
    if (!R.visible(b.x, b.y + 1, b.z, 6)) return;
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw), fade = b.until === Infinity ? 1 : clamp((b.until - time) / 3, 0, 1);
    O.lit = R.lightAt(b.x, b.y + 1.5, b.z); O.tex = R.TEX_PLAIN; O.alpha = fade; O.glow = false;
    for (const q of PARTS) {
      O.tint = q[7]; O.gloss = q[8];
      R.mesh(q[0], M4.basis(R.mat(), b.x + q[1] * c - q[3] * s, b.y + q[2], b.z + q[1] * s + q[3] * c, [c * q[4], 0, s * q[4]], [0, q[5], 0], [-s * q[6], 0, c * q[6]]), O);
    }
    O.alpha = 1;
  }
  on('draw', () => { for (const b of RM.bodies) drawBody(b); });
  const SPOT = { x: 0, y: 0, z: 0, kind: '' };
  PICKMODELS.remains = { draw(k, y, spin) {
    const ws = k.kit.weapons, n = ws.length;
    for (let i = 0; i < n; i++) {
      const pm = PICKMODELS[ws[i]]; if (!pm || pm.broken) continue;
      const a = i * 2.4 + 0.6, d = n > 1 ? 3.2 + (i % 2) : 0;
      SPOT.x = k.x + Math.cos(a) * d; SPOT.z = k.z + Math.sin(a) * d; SPOT.kind = ws[i];
      pm.draw(SPOT, k.y - 0.8 + (i % 3) * 0.5, i * 1.9 + 0.4);            // (lying still: only the pile's own marker turns)
    }
    // its marker: a yellow diamond turning over it, lit by itself, so it shows across a dark room
    const c = Math.cos(spin), s = Math.sin(spin), up = 5.5 + Math.sin(spin * 1.5) * 0.4;
    O.lit = null; O.glow = true; O.tex = R.TEX_PLAIN; O.tint = YELLOW; O.gloss = 0; O.alpha = 1;
    R.mesh(BOX, M4.basis(R.mat(), k.x, k.y + up, k.z, [c * 0.7, 0.7, s * 0.7], [-c * 0.7, 0.7, -s * 0.7], [-s * 0.5, 0, c * 0.5]), O);
    O.glow = false;
  } };
})();
