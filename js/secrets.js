// Tiny Bug Hunter — secrets: small sealed places with something put there on purpose, the things in the house that move to let
// you in, and the tells (levels/house-secrets.js lists them: L.secrets, L.movers, L.trails; its header says what each looks like).
//   the use key (G)   at what the player looks at within P.reach: a mover moves, once a game (its boxes slide through their steps,
//                     carrying anything lying on them, and the player is shoved out of the way). Anything else gets a knock: dull,
//                     or hollow where a secret lies within P.hollow cm behind it, and then what is in there rattles. A secret that
//                     is open (its way in moved, or found) sounds no more: in it or by it the knock is dull. A punch on a wall
//                     knocks the same way (js/hands.js fires 'knock').
//   finding one       the first time the player is inside its space: a chime and its name. Secrets.found lists those found this
//                     game; the Hunt says how many at the end and when paused (js/modes.js). Each game they are stocked afresh with
//                     their loot (hearts, ammo packs, a jar of bug poison) and the movers put back.
//   ant trails        ants walking a path into a crack and out of it again: scenery (bug.maggot set: no mode counts them).
// Secrets.tune, Secrets.list, Secrets.found, Secrets.total, Secrets.use() (as the key), Secrets.knock(x, y, z) -> 'hollow' | 'dull',
// Secrets.mover(name) -> { state: 0 shut, 1 moving, 2 open, ... }, Secrets.ants (the trails' ants).
// Sounds: Snd 'knock' 'hollow' 'rattle' 'scrape' 'grind' 'prise' 'secret'.
(function () {
  'use strict';
  const P = {
    reach: 12,                                    // cm from the eye the use key reaches
    hollow: 14,                                   // a knock this near a secret's space sounds hollow
    rattle: 0.28,                                 // seconds after a hollow knock that what is inside rattles
    ant: 5.5                                      // a trail ant's walk, cm/s
  };
  KEYMAP.KeyG = 'use';
  // uses: other parts' own answers to the use key (js/worksite.js): each is asked fn(hit, dir) with what the key's ray found (null: nothing), and one that
  // gives back something true has taken the press (no mover moves, no knock)
  const S2 = { tune: P, list: [], found: [], get total() { return S2.list.length; }, use, knock, mover: n => movers.find(m => m.name === n), ants: [], uses: [] };
  window.Secrets = S2;
  let movers = [], heard = new Set();
  const of = new WeakMap();                       // a box of a mover -> the mover

  // the level's lists, read once it is there (the movers' boxes are the level's own: they keep their baked light where they go)
  function load() {
    S2.list = L.secrets || [];
    movers = (L.movers || []).map(m => ({ ...m, state: 0, t: 0, parts: m.parts.map(q => ({ boxes: q.boxes, steps: q.steps, at: [0, 0, 0] })) }));
    for (const m of movers) for (const q of m.parts) for (const b of q.boxes) of.set(b, m);
  }

  // ================= moving a piece of the house =================
  const ease = u => u * u * (3 - 2 * u);
  // where a part is t seconds into its steps: the sum of the steps done and the share of the one under way
  function offset(q, t) {
    const o = [0, 0, 0];
    for (const s of q.steps) { const u = s[3] > 0 ? clamp(t / s[3], 0, 1) : 1, k = s[4] === 'fall' ? u * u : ease(u); o[0] += s[0] * k; o[1] += s[1] * k; o[2] += s[2] * k; t -= s[3]; if (u < 1) break; }
    return o;
  }
  const length = m => Math.max(...m.parts.map(q => q.steps.reduce((s, x) => s + x[3], 0)));
  // the space a part's boxes fill, moved by o
  function hull(q, o) {
    const h = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
    for (const b of q.boxes) { h[0] = Math.min(h[0], b.x0 + o[0]); h[1] = Math.min(h[1], b.y0 + o[1]); h[2] = Math.min(h[2], b.z0 + o[2]); h[3] = Math.max(h[3], b.x1 + o[0]); h[4] = Math.max(h[4], b.y1 + o[1]); h[5] = Math.max(h[5], b.z1 + o[2]); }
    return h;
  }
  // put a mover's boxes back in the world, each part moved by `sign` times where it has got to (its seq kept: it decides which
  // box is bumped into first), in the order the world was built in
  function land(m, sign) {
    for (const q of m.parts) for (const b of q.boxes) {
      const o = q.at; b.x0 += o[0] * sign; b.x1 += o[0] * sign; b.y0 += o[1] * sign; b.y1 += o[1] * sign; b.z0 += o[2] * sign; b.z1 += o[2] * sign;
      const seq = b.seq; addBox(b); b.seq = seq;
    }
  }
  const order = () => { const by = (a, b) => a.seq - b.seq; L.boxes.sort(by); solids.sort(by); };
  const out = m => { for (const q of m.parts) for (const b of q.boxes) removeBox(b); };
  // the pickups lying on or in a part's boxes, carried along with it
  function riders(q) {
    const h = hull(q, [0, 0, 0]);
    return pickups.filter(k => k.x > h[0] && k.x < h[3] && k.z > h[2] && k.z < h[5] && k.y > h[1] && k.y < h[4] + 6);
  }
  const standingOn = m => m.parts.some(q => { const h = hull(q, q.at); return p.x + p.r > h[0] && p.x - p.r < h[3] && p.z + p.r > h[2] && p.z - p.r < h[5] && Math.abs(p.y - h[4]) < 0.6; });
  function open(m) {
    if (m.state) return;
    if (standingOn(m)) { say('', 'You are standing on it.', 1.6); return; }
    m.state = 1; m.t = 0;
    for (const q of m.parts) { q.at = [0, 0, 0]; q.ride = riders(q); q.done = 0; }
    out(m); R.rebuildWorld();      // while it moves it is out of the world, drawn as meshes
    const h = hull(m.parts[0], [0, 0, 0]), c = [(h[0] + h[3]) / 2, (h[1] + h[4]) / 2, (h[2] + h[5]) / 2];
    Snd.at(m.sound, c[0], c[1], c[2]); fire('noise', c[0], c[1], c[2], 0.3);
    if (m.text) say('', m.text, 2.5);
  }
  function step(m, dt) {
    m.t += dt;
    const end = m.t >= length(m);
    for (const q of m.parts) {
      const o = end ? offset(q, 1e9) : offset(q, m.t), d = [o[0] - q.at[0], o[1] - q.at[1], o[2] - q.at[2]];
      q.at = o;
      for (const k of q.ride) { k.x += d[0]; k.y += d[1]; k.z += d[2]; }
      // the player in its way is shoved along with it (and up, where it comes up under him)
      const h = hull(q, o);
      if (p.x + p.r > h[0] && p.x - p.r < h[3] && p.z + p.r > h[2] && p.z - p.r < h[5] && p.y < h[4] && p.y + p.h > h[1]) {
        if (d[1] > 0 && p.y > h[4] - 2) { p.y = h[4]; p.vy = Math.max(p.vy, 0); }
        else if (Math.abs(d[0]) + Math.abs(d[2]) > 1e-4) moveEnt(p, d[0] * 1.05 + Math.sign(d[0]) * 0.05, 0, d[2] * 1.05 + Math.sign(d[2]) * 0.05);
        else { const w = [[h[0] - p.r - p.x, 0], [h[3] + p.r - p.x, 0], [0, h[2] - p.r - p.z], [0, h[5] + p.r - p.z]].sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0]; moveEnt(p, w[0] * 1.02, 0, w[1] * 1.02); }      // coming down on him: out of its way, the shortest way across
      }
      // a fall that has ended lands with a thump
      let n = 0, tt = m.t; for (const s of q.steps) { if (tt < s[3] && !end) break; tt -= s[3]; n++; }
      for (let i = q.done; i < n; i++) if (q.steps[i][4] === 'fall') Snd.at('thump', (h[0] + h[3]) / 2, h[1], (h[2] + h[5]) / 2, 0.8, 1.3);
      q.done = n;
    }
    if (!end) return;
    m.state = 2;
    const was = m.parts.map(q => hull(q, [0, 0, 0]));
    land(m, 1); order(); R.rebuildWorld();
    m.parts.forEach((q, i) => { const a = was[i], b = hull(q, [0, 0, 0]); fire('world', [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])]); });
  }
  // a game starts over: every mover back where it was built, and the bugs' map told (where it stood open and where it is now)
  function shut() {
    let any = false; const was = [];
    for (const m of movers) {
      if (!m.state) continue;
      any = true;
      for (const q of m.parts) was.push([q, hull(q, [0, 0, 0])]);
      if (m.state === 1) for (const q of m.parts) q.at = [0, 0, 0];      // (out of the world, not moved yet)
      else { out(m); for (const q of m.parts) for (const b of q.boxes) { const o = q.at; b.x0 -= o[0]; b.x1 -= o[0]; b.y0 -= o[1]; b.y1 -= o[1]; b.z0 -= o[2]; b.z1 -= o[2]; } for (const q of m.parts) q.at = [0, 0, 0]; }
      land(m, 0); m.state = 0; m.t = 0;
    }
    if (!any) return;
    order(); R.rebuildWorld();
    for (const [q, a] of was) { const b = hull(q, [0, 0, 0]); fire('world', [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])]); }
  }

  // ================= knocking =================
  // a secret that is open: its way in has moved, or the player has been in it (found)
  const opened = s => S2.found.includes(s.name) || movers.some(m => m.secret === s.name && m.state);
  // the shut secret whose space lies nearest a point, if within P.hollow
  function behind(x, y, z) {
    let best = null, bd = P.hollow;
    for (const s of S2.list) {
      if (opened(s)) continue;
      const b = s.box, dx = Math.max(b[0] - x, 0, x - b[3]), dy = Math.max(b[1] - y, 0, y - b[4]), dz = Math.max(b[2] - z, 0, z - b[5]), d = Math.hypot(dx, dy, dz);
      if (d <= bd) { bd = d; best = s; }
    }
    return best;
  }
  // a knock at a point on a surface (fist: a punch made it, which has its own thump)
  function knock(x, y, z, fist) {
    const s = behind(x, y, z);
    puff(x, y, z, 3, [0.62, 0.58, 0.52], 8, 0.3, 40, 0.25);
    if (!s) { if (!fist) Snd.at('knock', x, y, z); return 'dull'; }
    Snd.at('hollow', x, y, z);
    const full = (s.stock || []).some(k => !k.taken), c = [(s.box[0] + s.box[3]) / 2, s.box[1] + 2, (s.box[2] + s.box[5]) / 2];
    if (full) setTimeout(() => Snd.at('rattle', c[0], c[1], c[2]), P.rattle * 1000);
    if (!heard.has(s)) { heard.add(s); say('', full ? 'Hollow. Something in there rattles.' : 'Hollow.', 2.5); }
    return 'hollow';
  }
  on('knock', (x, y, z) => knock(x, y, z, true));

  // ================= the use key =================
  function use() {
    const cy = Math.cos(p.pitch), d = [Math.sin(p.yaw) * cy, Math.sin(p.pitch), -Math.cos(p.yaw) * cy], ey = p.y + EYE;
    const f = raycast(p.x, ey, p.z, d[0], d[1], d[2], P.reach);
    // (f is null where the ray meets nothing in reach: a thing close by that he roughly faces may answer all the same, js/usables.js)
    for (const fn of S2.uses) { let r = null; try { r = fn(f, d); } catch (e) { oops('use', e); } if (r) return r; }
    if (!f) { Snd.ui('swish', 0.4, 0.8); return null; }
    const m = f.b && of.get(f.b);
    if (m && !m.state) { open(m); return m.name; }
    return knock(p.x + d[0] * f.t, ey + d[1] * f.t, p.z + d[2] * f.t);
  }

  // ================= stocking a game =================
  function stock() {
    S2.found = []; heard = new Set(); S2.ants = [];
    const guns = window.Ammo ? Object.keys(Ammo.tune.guns).filter(k => WEAPONS[k] && Ammo.tune.weight[k] !== 0) : [];
    // a new deal each game: the loot's kinds go round the secrets afresh (as many hearts, packs and jars in all, in other places)
    const kinds = S2.list.flatMap(s => (s.loot || []).map(l => l.kind));
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0, t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
    let ki = 0;
    for (const s of S2.list) {
      s.stock = [];
      for (const l of s.loot || []) {
        let k = null; const kind = kinds[ki++];
        if (kind === 'health') k = GAME.noHearts ? null : { kind: 'health', x: l.x, y: l.y, z: l.z, taken: false };
        else if (kind === 'poison' && window.Hands) k = Hands.jar(l.x, l.y, l.z);
        else if (kind === 'ammo' && guns.length) k = Ammo.pack(guns[Math.random() * guns.length | 0], l.x, l.y, l.z);
        if (k) { pickups.push(k); s.stock.push(k); }
      }
    }
    if (params.has('noe')) return;
    for (const tr of L.trails || []) {
      const segs = [], path = tr.path; let len = 0;
      for (let i = 1; i < path.length; i++) { const l = Math.hypot(path[i][0] - path[i - 1][0], path[i][2] - path[i - 1][2]); segs.push(l); len += l; }
      for (let n = 0; n < tr.ants; n++) {
        const back = n % 3 === 2, along = len * n / tr.ants, at = walkTo(path, segs, along);
        const e = spawn('ant', at[0], at[1], at[2], { brain: 'trail', yaw: 0 });
        Object.assign(e, { maggot: true, noTouch: true, path, pathSegs: segs, len, s: along, back, carry: back });
        S2.ants.push(e);
      }
    }
  }
  // the point `s` cm along a path
  function walkTo(path, segs, s) {
    for (let i = 0; i < segs.length; i++) {
      if (s <= segs[i] || i === segs.length - 1) { const u = clamp(s / segs[i], 0, 1), a = path[i], b = path[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
      s -= segs[i];
    }
    return path[0];
  }
  // a trail ant: walks its path (one in three the other way), and coming to the end goes into the crack and out at the start again
  BRAINS.trail = (e, dt) => {
    e.noTouch = true;
    e.s += P.ant * dt;
    if (e.s >= e.len) e.s -= e.len;
    const u = e.back ? e.len - e.s : e.s, a = walkTo(e.path, e.pathSegs, u), b = walkTo(e.path, e.pathSegs, e.back ? u - 1 : u + 1);
    e.x = a[0]; e.y = a[1]; e.z = a[2]; e.vx = e.vy = e.vz = 0;
    e.yaw = Math.atan2(b[0] - a[0], -(b[2] - a[2])); e.moving = true;
  };

  // ================= each frame =================
  on('update', dt => {
    if (state !== 'play') return;
    if (J.use) use();
    for (const m of movers) if (m.state === 1) step(m, dt);
    for (const s of S2.list) {
      if (S2.found.includes(s.name)) continue;
      const b = s.box;
      if (p.x > b[0] && p.x < b[3] && p.y + 1 > b[1] && p.y + 1 < b[4] && p.z > b[2] && p.z < b[5]) {
        S2.found.push(s.name);
        say('SECRET FOUND', s.name + '. ' + S2.found.length + ' of ' + S2.total + ' this game.', 4);
        Snd.ui('secret');
      }
    }
  });
  // while it moves, a mover is drawn as meshes: a box for each of its boxes
  const CUBE = R.addMesh(MeshKit.box(2, 2, 2)), O = { tex: 0, tint: null, lit: null, gloss: 0.1, glow: false, alpha: 1 };
  const WOODEN = new Set([2, 12, 16, 19, 20]);
  on('draw', () => {
    for (const m of movers) {
      if (m.state !== 1) continue;
      for (const q of m.parts) {
        const o = q.at, h = hull(q, o), lit = R.lightAt((h[0] + h[3]) / 2, h[4] + 1, (h[2] + h[5]) / 2);
        const hid = R.skinsMoving(q.boxes, o, lit);      // (models in their place: js/props.js)
        for (const b of q.boxes) {
          if (hid.has(b)) continue;
          O.tint = b.color; O.lit = lit; O.tex = WOODEN.has(b.pat) ? R.TEX_WOOD : R.TEX_PLAIN;
          const ph = R.photoBox(b); if (ph) { O.tint = ph.tint; O.tex = ph.tex; }
          R.mesh(ph ? ph.id : CUBE, M4.basis(R.mat(), (b.x0 + b.x1) / 2 + o[0], (b.y0 + b.y1) / 2 + o[1], (b.z0 + b.z1) / 2 + o[2], [(b.x1 - b.x0) / 2, 0, 0], [0, (b.y1 - b.y0) / 2, 0], [0, 0, (b.z1 - b.z0) / 2]), O);
        }
      }
    }
  });
  on('reset', () => { shut(); for (const s of S2.list) s.stock = []; S2.found = []; S2.ants = []; });
  on('start', stock);
  if (L.secrets || L.movers) load();
})();
