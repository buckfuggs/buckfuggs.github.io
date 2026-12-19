// Tiny Bug Hunter — traps and live wires, in the sandbox modes (the Campaign has none of it).
//   glue boards   T lays one flat on the floor in front of the player. He starts with `glue.start`; in the Hunt packs of `glue.pack`
//                 lie about the house by the hearts' places. A crawler that walks onto one is stuck fast: it struggles, weaker
//                 and weaker, and dies in `glue.die` seconds unless something finishes it first; the brute and the queen tear
//                 free after `glue.tear`. Flyers are not caught, nor is the player. A board holds `glue.holds`, then it is spent.
//                 A board not yet spent smells sweet: small crawlers within `glue.bait` cm, on its floor and in sight of it, go to it.
//   the zapper    a bug zapper lamp (the level's L.zappers): its blue light draws the flyers within `zap.lure` cm that can see it;
//                 they fly into it and die in a crackle.
//   live wires    the level's L.wires: frayed ends of cables, `wire.live` of them (a new deal each game) sparking every few seconds. A spark kills a small bug within
//                 `wire.reach` cm and hurts a big one (not the big one loose in the house, js/prowler.js: only he wounds it, Greg
//                 12-17: "its health is slowly draining ... I haven't even touched it"), costs the player a heart, and is loud enough for the hunters to come and
//                 look. Cutting through one of the level's L.cables (looks-only boxes, upright in the walls) leaves its cut ends
//                 sparking too.
//   Traps.tune the numbers. Traps.boards, Traps.sparks: what is out now (for tests). Traps.lay() lays a board as T does.
// Sounds: Snd 'stick' 'zap' 'spark'.
(function () {
  'use strict';
  const T = {
    glue: { start: 2, pack: 2, lying: [6, 5, 4], size: [16, 10], ahead: 14, die: 14, tear: 4, holds: 3, bait: 55, baitFor: 7, baitSpeed: 16 },
    zap: { lure: 220, speed: 30, hit: 5 },
    wire: { live: 2, every: [1.5, 4.5], reach: 6, dmg: 10, loud: 0.3 }
  };
  const FLY = { fly: 1, moth: 1 }, BIG = { brute: 1, queen: 1 }, SMALL = { ant: 1, roach: 1, larva: 1, silverfish: 1 };
  KEYMAP.KeyT = 'trap';
  PICK_COLOR.glue = [1, 0.86, 0.3];
  const TR = { tune: T, boards: [], sparks: [], lay, toast: null };
  const sandbox = () => GAME && GAME !== MODES.campaign && state !== 'title';
  const rnd = (a, b) => a + Math.random() * (b - a);
  const floorUp = e => !e.up || e.up[1] > 0.7;

  // ================= glue boards =================
  // where a board would lie, centred `ahead` in front of the player on the floor there: [x, y, z] or null (no flat floor in reach)
  function spot() {
    const fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw), x = p.x + fx * T.glue.ahead, z = p.z + fz * T.glue.ahead;
    const f = raycast(x, p.y + 4, z, 0, -1, 0, 24);
    if (!f || f.ax !== 1) return null;
    const y = p.y + 4 - f.t, a = T.glue.size[0] / 2, b = T.glue.size[1] / 2;
    for (const [u, v] of [[a, b], [-a, b], [a, -b], [-a, -b]]) {          // all of it on that floor, nothing standing on it
      const cx = x + u * Math.cos(p.yaw) - v * fx, cz = z + u * Math.sin(p.yaw) - v * fz, g = raycast(cx, y + 3, cz, 0, -1, 0, 5);
      if (!g || Math.abs(y + 3 - g.t - y) > 0.6 || pointSolid(cx, y + 1, cz)) return null;
    }
    return [x, y, z];
  }
  function lay() {
    if (!p.glue) { Snd.ui('click'); TR.toast = { text: 'No glue boards', t: 1.4 }; return null; }
    const s = spot();
    if (!s) { Snd.ui('click'); TR.toast = { text: 'No flat floor there', t: 1.4 }; return null; }
    p.glue--;
    const b = { x: s[0], y: s[1], z: s[2], yaw: p.yaw, held: [], spent: false };
    TR.boards.push(b); Snd.at('stick', b.x, b.y, b.z, 0.5, 1.6);
    return b;
  }
  // is a bug's foot on the board? (the board's own frame: across, along)
  function onBoard(b, e) {
    if (Math.abs(e.y - b.y) > 1.5) return false;
    const dx = e.x - b.x, dz = e.z - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    return Math.abs(dx * c + dz * s) < T.glue.size[0] / 2 && Math.abs(-dx * s + dz * c) < T.glue.size[1] / 2;
  }
  function stick(e, b) {
    if (e.bait) release(e);
    e.glued = b; e.brain0 = e.brain; e.brain = 'glued'; e.gt = 0; e.gx = e.x; e.gy = b.y; e.gz = e.z; e.noTouch0 = e.noTouch; e.noTouch = true;
    b.held.push(e); if (b.held.length >= T.glue.holds) b.spent = true;
    Snd.at('stick', e.x, e.y, e.z);
  }
  // back to its own thinking where it is now (its brain finds its footing again)
  function release(e) {
    e.brain = e.brain0; e.brain0 = null; e.bait = null; e.nv = null;
    if (e.glued) { e.tornFrom = e.glued; e.glued = null; e.noTouch = e.noTouch0; }
  }
  BRAINS.glued = (e, dt) => {
    e.x = e.gx; e.y = e.gy; e.z = e.gz; e.vx = e.vy = e.vz = 0; e.moving = true;
    e.yaw += Math.sin(e.t * 11) * 2.5 * dt;                    // it twists this way and that
    e.gt += dt;
    if ((BIG[e.type] || e.tear) && e.gt > (e.tear || T.glue.tear)) { release(e); Snd.at('stick', e.x, e.y, e.z, 1, 0.6); return; }      // (bug.tear: seconds a bug of another part's tears free in, js/prowler.js)
    e.hp -= e.maxhp * dt / T.glue.die;
    if (e.hp <= 0) { e.hp = 0.01; Hit.by = 'glue'; dmgEnemy(e, 1); }
  };
  BRAINS.baited = (e, dt) => {
    const b = e.bait;
    if (!b || b.spent || (e.bt += dt) > T.glue.baitFor) return release(e);
    const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz);
    if (d < 1) return;
    const s = Math.min(d, T.glue.baitSpeed * dt), ox = e.x, oz = e.z;
    moveEnt(e, dx / d * s, 0, dz / d * s);
    e.yaw = Math.atan2(dx, -dz); e.moving = true;
    if (Math.hypot(e.x - ox, e.z - oz) < s * 0.3 && (e.blocked = (e.blocked || 0) + dt) > 0.8) release(e);
  };
  let baitT = 0;
  function glue(dt) {
    const bs = TR.boards; if (!bs.length) return;
    for (const e of enemies) {
      if (e.dead || e.glued || e.maggot || e.type === 'nest' || FLY[e.type] || !floorUp(e)) continue;
      for (const b of bs) if (!b.spent && b !== e.tornFrom && onBoard(b, e)) { stick(e, b); break; }
    }
    if ((baitT -= dt) > 0) return;
    baitT = 0.4;
    for (const e of enemies) {
      if (e.dead || e.glued || e.bait || e.maggot || !SMALL[e.type] || !floorUp(e) || e.brain === 'trail') continue;
      for (const b of bs) {
        if (b.spent || b === e.tornFrom || Math.abs(e.y - b.y) > 3) continue;
        const dx = b.x - e.x, dz = b.z - e.z, d = Math.hypot(dx, dz);
        if (d > T.glue.bait || d < 1 || raycast(e.x, b.y + 1, e.z, dx / d, 0, dz / d, d)) continue;
        e.brain0 = e.brain; e.brain = 'baited'; e.bait = b; e.bt = 0; e.blocked = 0; break;
      }
    }
  }

  // ================= the zapper =================
  BRAINS.lured = (e, dt) => {
    const z = e.lure, m = mid(e), dx = z.x - m[0], dy = z.y - m[1], dz = z.z - m[2], d = Math.hypot(dx, dy, dz);
    e.moving = true; e.lt += dt;
    if (d < T.zap.hit) {
      Snd.at('zap', z.x, z.y, z.z); puff(z.x, z.y, z.z, 14, [0.6, 0.7, 1], 30, 0.35, 0, 0.5); puff(z.x, z.y, z.z, 6, [1, 1, 0.8], 20, 0.2, 0, 0.3);
      Hit.by = 'lamp'; dmgEnemy(e, 1e6); return;
    }
    const s = T.zap.speed * dt, w = Math.sin(e.t * 7) * 0.5, ox = e.x, oy = e.y, oz = e.z;
    moveEnt(e, (dx / d + w * dz / d) * s, dy / d * s, (dz / d - w * dx / d) * s);       // in, weaving
    e.yaw = Math.atan2(dx, -dz);
    if (Math.hypot(e.x - ox, e.y - oy, e.z - oz) < s * 0.3 && (e.blocked = (e.blocked || 0) + dt) > 1.5 || e.lt > 20) { e.brain = e.brain0; e.lure = null; e.nv = null; e.lureCd = time + 10; }
  };
  let lureT = 0;
  function zappers(dt) {
    if (!L.zappers || (lureT -= dt) > 0) return;
    lureT = 0.5;
    for (const e of enemies) {
      if (e.dead || !FLY[e.type] || e.lure || e.maggot || time < (e.lureCd || 0)) continue;
      const m = mid(e);
      for (const z of L.zappers) {
        const dx = z.x - m[0], dy = z.y - m[1], dz = z.z - m[2], d = Math.hypot(dx, dy, dz);
        if (d > T.zap.lure || (d > 8 && raycast(m[0], m[1], m[2], dx / d, dy / d, dz / d, d - 6))) continue;
        e.brain0 = e.brain; e.brain = 'lured'; e.lure = z; e.lt = 0; e.blocked = 0; break;
      }
    }
  }

  // ================= live wires =================
  function sparkAt(x, y, z) { if (!TR.sparks.some(s => Math.hypot(s.x - x, s.y - y, s.z - z) < 2)) TR.sparks.push({ x, y, z, t: rnd(0.3, T.wire.every[1]) }); }
  function sparks(dt) {
    for (const s of TR.sparks) {
      if ((s.t -= dt) > 0) continue;
      s.t = rnd(T.wire.every[0], T.wire.every[1]);
      Snd.at('spark', s.x, s.y, s.z); puff(s.x, s.y, s.z, 10, [1, 0.9, 0.5], 40, 0.25, 160, 0.3); puff(s.x, s.y, s.z, 4, [0.7, 0.8, 1], 15, 0.15, 0, 0.4);
      fire('noise', s.x, s.y, s.z, T.wire.loud);
      for (const e of enemies) { if (e.dead || e.type === 'nest' || e.prowler) continue; const m = mid(e); if (Math.hypot(m[0] - s.x, m[1] - s.y, m[2] - s.z) < T.wire.reach + e.r * 0.5) { Hit.by = 'wire'; dmgEnemy(e, T.wire.dmg); } }
      if (Math.hypot(p.x - s.x, p.y + 3 - s.y, p.z - s.z) < T.wire.reach) hurt(1, s.x, s.z);
    }
  }
  // the cutter went through a cable: where its boxes are gone inside the hole, the ends left above and below spark
  on('world', h => {
    if (!h || !L.cables || !sandbox()) return;
    for (const c of L.cables) {
      if (!(h[0] < c.x1 && h[3] > c.x0 && h[2] < c.z1 && h[5] > c.z0 && h[1] < c.y1 && h[4] > c.y0)) continue;
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, my = (Math.max(h[1], c.y0) + Math.min(h[4], c.y1)) / 2;
      if (L.boxes.some(b => (b === c.box || b.src === c.box) && b.y0 < my && b.y1 > my)) continue;      // still there: the hole missed it
      if (h[1] > c.y0) sparkAt(cx, h[1], cz);
      if (h[4] < c.y1) sparkAt(cx, h[4], cz);
    }
  });

  // ================= the game =================
  function packs(n) {
    const hearts = (L.pickups || []).filter(k => k.kind === 'health');
    for (let i = 0, tries = n * 4; i < n && tries > 0 && hearts.length; tries--) {
      const h = hearts[Math.random() * hearts.length | 0], a = Math.random() * 6.283, d = rnd(5, 12), x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d;
      const f = raycast(x, h.y + 2, z, 0, -1, 0, 30); if (!f || f.ax !== 1) continue;
      const y = h.y + 2 - f.t + 3; if (pointSolid(x, y, z)) continue;
      pickups.push({ kind: 'glue', x, y, z, taken: false, take() { p.glue = (p.glue || 0) + T.glue.pack; Snd.ui('ammo', 0.7, 0.8);
        if (window.Toast) Toast.add({ key: 'glue', title: 'GLUE BOARDS', color: PICK_COLOR.glue, n: T.glue.pack, sub: c => '+' + c.n + (c.times > 1 ? '  x' + c.times : '') + '  (' + p.glue + ' in hand)   T lays one' });
        else TR.toast = { text: '+' + T.glue.pack + ' glue boards', t: 1.6 }; } });
      i++;
    }
  }
  on('start', () => {
    TR.boards = []; TR.sparks = [];
    if (GAME === MODES.campaign) { p.glue = 0; return; }
    p.glue = GAME === MODES.hunt ? T.glue.start : 0;      // (the Deathmatch has no glue boards)
    const ws = (L.wires || []).slice();                                            // which of them are live: a new deal each game
    for (let i = ws.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, t = ws[i]; ws[i] = ws[j]; ws[j] = t; }
    for (const w of ws.slice(0, T.wire.live)) sparkAt(w.x, w.y, w.z);
    if (GAME === MODES.hunt) packs(T.glue.lying[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1]);
  });
  on('reset', () => { TR.boards = []; TR.sparks = []; TR.toast = null; });
  on('update', dt => {
    if (TR.toast && (TR.toast.t -= dt) <= 0) TR.toast = null;
    if (state !== 'play' || !sandbox()) return;
    if (J.trap) { J.trap = false; lay(); }
    glue(dt); zappers(dt); sparks(dt);
    for (const b of TR.boards) b.held = b.held.filter(e => !e.dead && e.glued === b);
  });

  // ================= looks =================
  const CUBE = R.addMesh(MeshKit.box(2, 2, 2)), O = { tex: 0, tint: null, lit: null, gloss: 0.1, glow: false, alpha: 1 };
  const CARD = [0.74, 0.62, 0.42], GLUE = [0.92, 0.80, 0.30], USED = [0.62, 0.52, 0.30];
  on('draw', () => {
    for (const b of TR.boards) {
      const c = Math.cos(b.yaw), s = Math.sin(b.yaw), a = T.glue.size[0] / 2, w = T.glue.size[1] / 2, lit = R.lightAt(b.x, b.y + 1, b.z);
      O.lit = lit; O.tex = R.TEX_PLAIN;
      O.tint = CARD; O.gloss = 0.05; R.mesh(CUBE, M4.basis(R.mat(), b.x, b.y + 0.1, b.z, [c * a, 0, s * a], [0, 0.1, 0], [-s * w, 0, c * w]), O);
      O.tint = b.spent ? USED : GLUE; O.gloss = 0.8; R.mesh(CUBE, M4.basis(R.mat(), b.x, b.y + 0.22, b.z, [c * (a - 0.8), 0, s * (a - 0.8)], [0, 0.03, 0], [-s * (w - 0.8), 0, c * (w - 0.8)]), O);
    }
    O.gloss = 0.1;
  });
  PICKMODELS.glue = { draw(k, y, a) {                     // a pack lying about: two boards, one on the other
    const c = Math.cos(a), s = Math.sin(a); O.lit = R.lightAt(k.x, y, k.z); O.tex = R.TEX_PLAIN;
    for (let i = 0; i < 2; i++) {
      O.tint = CARD; O.gloss = 0.05; R.mesh(CUBE, M4.basis(R.mat(), k.x, y - 0.6 + i * 0.5, k.z, [c * 2.4, 0, s * 2.4], [0, 0.12, 0], [-s * 1.5, 0, c * 1.5]), O);
      O.tint = GLUE; O.gloss = 0.8; R.mesh(CUBE, M4.basis(R.mat(), k.x, y - 0.45 + i * 0.5, k.z, [c * 2, 0, s * 2], [0, 0.04, 0], [-s * 1.1, 0, c * 1.1]), O);
    }
    O.gloss = 0.1;
  } };
  on('hud', (c, w, h) => {
    if (!sandbox() || !p) return;
    c.textAlign = 'left'; c.font = 'bold 13px monospace';
    if (p.glue) { c.fillStyle = '#f5d36a'; c.fillText('GLUE BOARDS ' + p.glue + '   T', 14, h - 18); }
    if (TR.toast) { c.globalAlpha = Math.min(1, TR.toast.t * 2); c.fillStyle = '#f5d36a'; c.fillText(TR.toast.text, 14, h - 36); c.globalAlpha = 1; }
  });

  window.Traps = TR;
})();
