// Tests for the hollow things (levels/house-hollows.js, levels/farmhouse-hollows.js) and the huddles asleep in them (js/huddles.js),
// in the bungalow, the farmhouse, the gamer's den (levels/den.js) and the Roach Kingdom (levels/kingdom.js): each hollow thing is got into on foot and walked into by the player's own keys; its pocket
// lies inside it; a huddle there sleeps (still, off the motion tracker) until he comes near, shines his light on it from a way
// off, makes a noise near it or hurts one, then bursts out of the mouth and scatters, ordinary bugs from then on; the Hunt deals
// them (3, 4 or 5 by difficulty, ants on Ant Night), the Deathmatch and the Campaign none; and what lies inside the hollow things (a
// find, a heart, old food) is dealt something in some games.
// Run:  node tools/test-huddles.js
'use strict';
const { test, done } = require('./harness');
const LEVELS = ['house', 'farmhouse', 'den', 'kingdom', 'workshop'];
const NAME = lvl => lvl === 'house' ? 'the bungalow' : lvl === 'den' ? "the gamer's den" : lvl === 'kingdom' ? 'the Roach Kingdom' : lvl === 'workshop' ? 'the workshop' : 'the farmhouse';

// helpers that run inside the page, in front of each test's own code
const PRE = `
var put = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.hook = null; p.cling = null; };
var inBox = (b, x, y, z, m) => (m = m || 0, x > b[0] - m && x < b[3] + m && y >= b[1] - m && y < b[4] + m && z > b[2] - m && z < b[5] + m);
var boxDist = (b, x, y, z) => Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[1] - y, 0, y - b[4]), Math.max(b[2] - z, 0, z - b[5]));
var midOf = b => [(b[0] + b[3]) / 2, b[1], (b[2] + b[5]) / 2];
var R2 = v => Math.round(v * 10) / 10;
// room for the player standing at (x, y, z): no solid in his box
var roomAt = (x, y, z) => !nearQ(x - 1.5, y + 0.01, z - 1.5, x + 1.5, y + 6, z + 1.5).some(b => overlap({ x, y: y + 0.01, z, r: 1.5, h: 5.99 }, b));
// a new game (the address as it stands now), in play
var again = () => { reset(); state = 'play'; };
// the player walks a list of points with his own keys, looking where he goes (pitch in degrees); stop(): true ends it early
var walkTo = (pts, pitch, stop) => {
  let i = 0, n = 0;
  for (; i < pts.length && n < 900; n++) {
    const q = pts[i], dx = q[0] - p.x, dz = q[2] - p.z;
    if (Math.hypot(dx, dz) < 1.2) { i++; continue; }
    p.yaw = Math.atan2(dx, -dz); p.pitch = (pitch || 0) * Math.PI / 180; K.w = true; update(1 / 60);
    if (stop && stop()) break;
  }
  K.w = false; st(3);
  return i;
};
// the deal places inside a hollow thing: finds, the level's hearts, old food
var inside = h => ({ finds: L.finds.filter(f => inBox(h.thing, f.x, f.y, f.z)), hearts: (L.pickups || []).filter(k => k.kind === 'health' && inBox(h.thing, k.x, k.y, k.z)),
  food: (L.food || []).filter(f => inBox(h.thing, f.x, f.y, f.z)) });
`;
const t = (name, query, code, ok) => test(name, query, PRE + code, ok);

for (const lvl of LEVELS) {
  const CAMP = '?mode=campaign&level=' + lvl + '&all&noe', HUNT = '?mode=hunt&level=' + lvl + '&god&noe', at = NAME(lvl);

  // ---- the hollow things themselves ----
  t(at + ': 6 to 8 hollow things, each named; its pocket inside it, on a floor, with room for a roach; its way out ends outside it; and inside it a find, a heart or old food',
    CAMP, `(function () {
    const out = [];
    for (const h of L.huddles) {
      const P = h.pocket, T0 = h.thing, w = h.way, e = w[w.length - 1], d = inside(h), m = midOf(P), bad = [];
      if (!(P[0] >= T0[0] && P[3] <= T0[3] && P[1] >= T0[1] && P[4] <= T0[4] && P[2] >= T0[2] && P[5] <= T0[5])) bad.push('pocket not inside');
      if (!pointSolid(m[0], P[1] - 0.25, m[2])) bad.push('no floor');
      if (nearQ(P[0] + 0.01, P[1] + 0.01, P[2] + 0.01, P[3] - 0.01, P[1] + 5, P[5] - 0.01).some(b => b.x0 < P[3] && b.x1 > P[0] && b.y0 < P[1] + 5 && b.y1 > P[1] + 0.01 && b.z0 < P[5] && b.z1 > P[2] && (!b.planes || spaceIn(b, P[0], P[1] + 0.01, P[2], P[3], P[1] + 5, P[5])))) bad.push('solid in the pocket');
      if (P[3] - P[0] < 10.5 || P[5] - P[2] < 10.5) bad.push('narrower than a roach');
      if (inBox(T0, e[0], e[1], e[2])) bad.push('way ends inside');
      if (!L.zones.some(z => z.name === h.zone)) bad.push('no zone');
      if (!d.finds.length && !d.hearts.length && !d.food.length) bad.push('nothing dealt inside');
      out.push(h.what + (bad.length ? ': ' + bad.join(', ') : ''));
    }
    return { n: L.huddles.length, out };
  })()`, v => v.n >= 6 && v.n <= 8 && v.out.every(s => !s.includes(':')));

  t(at + ': the player walks into every one by its way in (backwards along its way out) to the middle of its pocket',
    CAMP, `(function () {
    const out = [];
    for (const h of L.huddles) {
      const w = h.way, e = w[w.length - 1], m = midOf(h.pocket);
      put(e[0], e[1], e[2]); st(5);
      walkTo(w.slice().reverse().concat([m]), 0);
      const ok = Math.hypot(p.x - m[0], p.z - m[2]) < 2.5 && p.y > h.pocket[1] - 0.1 && p.y < h.pocket[1] + 0.6 && inBox(h.thing, p.x, p.y, p.z);
      out.push(h.what + (ok ? '' : ': stopped at ' + [R2(p.x), R2(p.y), R2(p.z)].join())); }
    return out;
  })()`, v => v.every(s => !s.includes(':')));

  // Standing places, 4 cm apart, flooded on foot as tools/test-house.js does (walking, stepping or jumping up at most 12 cm, walking
  // off an edge): from the start; in the farmhouse also from the head of the stairs (the stairs themselves are climbed).
  t(at + ': the inside of every hollow thing (the middle of its pocket) is got to on foot' + (lvl === 'farmhouse' ? ' (upstairs: from the head of the stairs)' : ' from the start'),
    CAMP, `(function () {
    const R = 1.5, H = 6, UP = 12, G = 4;
    const clear = (x, y, z) => { const q = nearQ(x - R, y + 0.01, z - R, x + R, y + H, z + R); for (const b of q) if (b.x0 < x + R && b.x1 > x - R && b.y0 < y + H && b.y1 > y + 0.01 && b.z0 < z + R && b.z1 > z - R && (!b.planes || spaceIn(b, x - R, y + 0.01, z - R, x + R, y + H, z + R))) return false; return true; };      // (a slope only where its planes have it)
    const col = new Map();
    const stands = (x, z) => { const k = x + ',' + z; let s = col.get(k); if (s) return s; s = []; const tops = new Set();
      for (const b of nearQ(x - R, -260, z - R, x + R, 460, z + R)) if (b.x0 < x + R && b.x1 > x - R && b.z0 < z + R && b.z1 > z - R) { const t = b.planes ? topAt(b, x, z) : b.y1; if (Number.isFinite(t)) tops.add(t); }
      for (const y of tops) if (clear(x, y, z)) s.push(y);
      col.set(k, s); return s; };
    const seen = new Set(), Q = [];
    const go = (x, y, z) => { const k = x + ',' + y + ',' + z; if (!seen.has(k)) { seen.add(k); Q.push([x, y, z]); } };
    const seeds = [[L.spawn.x, L.spawn.y, L.spawn.z]].concat(LEVELNAME === 'farmhouse' ? [[172, L.UP, 288]] : []);
    for (const s of seeds) { const sx = Math.round(s[0] / G) * G, sz = Math.round(s[2] / G) * G; if (stands(sx, sz).includes(s[1])) go(sx, s[1], sz); }
    while (Q.length) {
      const [x, y, z] = Q.pop();
      for (const [dx, dz] of [[G, 0], [-G, 0], [0, G], [0, -G]]) {
        const nx = x + dx, nz = z + dz; let fall = -Infinity;
        for (const y2 of stands(nx, nz)) {
          if (y2 >= y && y2 <= y + UP) { if (y2 === y || clear(x, y2, z)) go(nx, y2, nz); }
          else if (y2 < y && y2 > fall) fall = y2;
        }
        if (fall > -Infinity && clear(nx, y, nz)) go(nx, fall, nz);
      }
    }
    const reached = (x0, y0, z0) => { for (let x = Math.floor(x0 / G) * G - G; x <= x0 + G; x += G) for (let z = Math.floor(z0 / G) * G - G; z <= z0 + G; z += G) for (const y of stands(x, z)) if (Math.abs(y - y0) <= 1 && seen.has(x + ',' + y + ',' + z)) return true; return false; };
    return { seeds: seeds.length, places: seen.size, missed: L.huddles.filter(h => { const m = midOf(h.pocket); return !reached(m[0], m[1], m[2]); }).map(h => h.what) };
  })()`, v => v.places > (lvl === 'den' || lvl === 'kingdom' || lvl === 'workshop' ? 8000 : 20000) && v.missed.length === 0);      // (the den and the kingdom are one room each)

  // ---- asleep ----
  t(at + ': a huddle in every pocket (huddles=all): asleep while he is away they hold still, do not show on the motion tracker, and are not woken',
    HUNT + '&huddles=all', `(function () {
    st(240);
    const L2 = Huddles.list, bugs = [].concat(...L2.map(hd => hd.bugs));
    return { huddles: L2.length, pockets: L.huddles.length, bugs: bugs.length, each: L2.map(hd => hd.bugs.length).join(), awake: L2.filter(hd => hd.awake).map(hd => hd.h.what + ':' + hd.awake),
      moved: bugs.filter(e => Math.hypot(e.x - e.hx, e.y - e.hy, e.z - e.hz) > 0.01 || e.moving).length, alive: bugs.filter(e => !e.dead && enemies.includes(e)).length,
      inPocket: L2.every(hd => hd.bugs.every(e => inBox(hd.h.pocket, e.x, e.y, e.z) && e.x - e.r >= hd.h.pocket[0] - 0.01 && e.x + e.r <= hd.h.pocket[3] + 0.01 && e.z - e.r >= hd.h.pocket[2] - 0.01 && e.z + e.r <= hd.h.pocket[5] + 0.01)),
      tracked: GAME.tracker.list.filter(e => bugs.includes(e)).length, kinds: [...new Set(bugs.map(e => e.type + '/' + e.brain + '/' + e.noTouch + '/' + e.huddled))].join(), err: ERRORS.length };
  })()`, v => v.huddles === v.pockets && v.bugs >= v.huddles * 4 && !v.awake.length && v.moved === 0 && v.alive === v.bugs && v.inPocket && v.tracked === 0 && v.kinds === 'roach/huddle/true/true' && !v.err);

  // ---- woken by the beam, from a way off ----
  t(at + ': his flashlight on one of them from a way off (40 to 115 cm) wakes the huddle; the same spot looking away does not (every hollow thing with a clear line to one from out in front of it)',
    HUNT + '&huddles=all', `(function () {
    const out = [];
    for (let i = 0; i < L.huddles.length; i++) {
      again();
      const hd = Huddles.list.find(q => q.h === L.huddles[i]), h = hd.h, w = h.way, e = w[w.length - 1];
      // a spot out in front of the mouth (straight out, or up to 65 degrees off to a side), on the floor there, from which a line runs clear to one of them
      let view = null;
      for (const a of [0, 25, -25, 45, -45, 65, -65]) for (const k of [45, 55, 65, 75, 85]) {
        if (view) break;
        const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), ox = h.out[0] * c - h.out[1] * s, oz = h.out[0] * s + h.out[1] * c;
        const x = e[0] + ox * k, z = e[2] + oz * k, down = raycast(x, e[1] + 15, z, 0, -1, 0, 40);
        if (!down) continue;
        const y = e[1] + 15 - down.t;
        if (!roomAt(x, y, z) || boxDist(h.pocket, x, y + 3, z) < 42) continue;
        for (const b of hd.bugs) { const m = mid(b), dx = m[0] - x, dy = m[1] - y - EYE, dz = m[2] - z, d = Math.hypot(dx, dy, dz);
          if (d < 112 && !raycast(x, y + EYE, z, dx / d, dy / d, dz / d, d - b.r - 0.5)) { view = { x, y, z, yaw: Math.atan2(dx, -dz), pitch: Math.asin(dy / d) }; break; } }
      }
      if (!view) { out.push(h.what + ' -'); continue; }
      p.yaw = view.yaw + Math.PI; p.pitch = 0; put(view.x, view.y, view.z); st(60);
      const away = hd.awake;
      p.yaw = view.yaw; p.pitch = view.pitch; st(10);
      out.push(h.what + ' ' + (away ? 'woke looking away: ' + away : hd.awake || 'slept'));
    }
    return out;
  })()`, v => v.filter(s => s.endsWith(' beam')).length >= (lvl === 'house' ? 5 : 4) && v.every(s => s.endsWith(' beam') || s.endsWith(' -')));

  // ---- woken by walking up: the burst ----
  t(at + ': walking up to each (looking at his feet), within 35 cm the huddle wakes, rushes out of the mouth and scatters, ordinary bugs from then on',
    HUNT + '&huddles=all', `(function () {
    const out = [], said = [], at0 = Snd.at; Snd.at = function (n) { said.push(n); return at0.apply(this, arguments); };
    for (let i = 0; i < L.huddles.length; i++) {
      again();
      const hd = Huddles.list.find(q => q.h === L.huddles[i]), h = hd.h, w = h.way, e = w[w.length - 1], m = midOf(h.pocket);
      said.length = 0;
      p.yaw = Math.atan2(h.out[0], -h.out[1]); p.pitch = -75 * Math.PI / 180;      // (looking away from it, and down, until he sets off)
      put(e[0] + h.out[0] * 20, e[1], e[2] + h.out[1] * 20); st(5);
      walkTo([e].concat(w.slice().reverse(), [m]), -75, () => hd.awake);
      const why = hd.awake, gap = R2(boxDist(h.pocket, p.x, p.y + 3, p.z)), bugs = hd.bugs, got = new Set(), ends = new Map(), tracked = new Set();
      for (let f = 0; f < 240; f++) {
        st(1);
        for (const b of bugs) { if (!inBox(h.thing, b.x, b.y, b.z, 1)) got.add(b); if (!b.run && !ends.has(b)) ends.set(b, [b.x, b.z]); }
        for (const b of GAME.tracker.list) if (bugs.includes(b)) tracked.add(b);
      }
      const pts = [...ends.values()]; let spread = 0;
      for (const a of pts) for (const b of pts) spread = Math.max(spread, Math.hypot(a[0] - b[0], a[1] - b[1]));
      const plain = bugs.every(b => b.dead || (b.brain === AI.brainFor(b.type) && !b.noTouch && !b.huddled && b.ai && b.ai.awake));
      out.push({ what: h.what, why, gap, n: bugs.length, out: got.size, spread: Math.round(spread), plain, rush: said.includes('rush'), tracked: tracked.size });
    }
    return out;
  })()`, v => v.every(r => r.why === 'near' && r.gap < 35 && r.out >= Math.ceil(r.n * 0.75) && r.spread >= 10 && r.plain && r.rush && r.tracked >= 1));
}

// ---- woken by a noise near it, and by a hurt ----
t('the bungalow: a shot (a noise of 0.6) 100 cm off wakes a huddle while he is within 220 cm of it; one 400 cm off, a stomp or a spark (0.3) beside it, or a shot with him far away, does not; hurting one wakes its huddle, and so does hurting a bug beside the pocket',
  '?mode=hunt&level=house&god&noe&huddles=all', `(function () {
  const H = n => Huddles.list.find(q => q.h.what === n), R = {};
  let hd = H('the work boot'), c = midOf(hd.h.pocket);
  put(L.spawn.x, L.spawn.y, L.spawn.z); st(5);
  fire('noise', c[0], 5, c[2] + 60, 0.6); st(2); R.away = hd.awake;
  const g = H('the grocery bag').h.way, w = g[g.length - 1];
  put(w[0], w[1], w[2]); p.yaw = Math.PI / 2; st(5);      // 80 cm from the boot's pocket, looking away
  fire('noise', c[0] + 400, 5, c[2], 0.6); st(2); R.far = hd.awake;
  fire('noise', c[0], 1, c[2] + 20, 0.3); st(2); R.quiet = hd.awake;
  fire('noise', c[0], 5, c[2] + 100, 0.6); st(2); R.near = hd.awake;
  again(); hd = H('the cardboard box');
  dmgEnemy(hd.bugs[0], 1); st(2); R.hurt = hd.awake;
  again(); hd = H('the grocery bag'); c = midOf(hd.h.pocket);
  const s = AI.spawn('ant', c[0] + 40, 0, c[2]); st(2); dmgEnemy(s, 0.5); st(2); R.beside = hd.awake;
  return R;
})()`, v => v.far === false && v.quiet === false && v.near === 'noise' && v.away === false && v.hurt === 'hurt' && v.beside === 'hurt');

// ---- the deal ----
t('the deal: the Deathmatch and the Campaign none (even with huddles=all); the Hunt with ?noe none; the usual deal 3, 4 or 5 by difficulty (easy, normal, hard), 4 to 6 roaches each, different pockets in different games, never within 150 cm of the start; Ant Night ants, twice as many',
  '?mode=deathmatch&level=house&god&huddles=all', `(function () {
  const R = {};
  st(30); R.dm = Huddles.list.length + enemies.filter(e => e.huddled).length;
  GAME = MODES.campaign; params.set('noe', ''); again(); R.campaign = Huddles.list.length;
  GAME = MODES.hunt; params.delete('huddles'); again(); R.noe = Huddles.list.length;
  params.set('huddles', 'deal');
  const n = {}, sizes = new Set(), picked = new Set(), near = [];
  for (const d of ['easy', 'normal', 'hard']) { setDifficulty(d); const c = new Set();
    for (let g = 0; g < 8; g++) { again(); c.add(Huddles.list.length);
      for (const hd of Huddles.list) { sizes.add(hd.bugs.length); picked.add(hd.h.what); const m = midOf(hd.h.pocket); if (Math.hypot(m[0] - L.spawn.x, m[1] - L.spawn.y, m[2] - L.spawn.z) < 150) near.push(hd.h.what); } }
    n[d] = [...c].join(); }
  R.n = n; R.sizes = [...sizes].sort().join(); R.picked = picked.size; R.near = near.length;
  setDifficulty('normal'); params.set('tonight', 'ants'); params.delete('noe'); again();      // (a night needs bugs in the house)
  R.night = Tonight.night && Tonight.night.name;
  R.ants = Huddles.list.map(hd => hd.bugs.length + ':' + [...new Set(hd.bugs.map(e => e.type))].join('/')).join(' ');
  return R;
})()`, v => v.dm === 0 && v.campaign === 0 && v.noe === 0 && v.n.easy === '3' && v.n.normal === '4' && v.n.hard === '5' && v.sizes.split(',').every(s => +s >= 4 && +s <= 6)
  && v.picked >= 6 && v.near === 0 && v.night === 'ants' && v.ants.split(' ').length === 4 && v.ants.split(' ').every(s => /^\d+:ant$/.test(s) && +s.split(':')[0] >= 8));

for (const lvl of LEVELS) {
  const at = NAME(lvl);
  t(at + ': what lies inside the hollow things is dealt something in some games and not in others (a find: a weapon, a tool, a jar or ammo; a heart; old food: bugs feeding at it)',
    '?mode=hunt&level=' + lvl + '&god', `(function () {
    const places = [];
    for (const h of L.huddles) { const d = inside(h); for (const f of d.finds) places.push({ h: h.what, kind: 'find', f, n: 0 }); for (const k of d.hearts) places.push({ h: h.what, kind: 'heart', f: k, n: 0 }); for (const f of d.food) places.push({ h: h.what, kind: 'food', f, n: 0 }); }
    const G = 14;
    for (let g = 0; g < G; g++) {
      if (g) again();
      for (const q of places) {
        const f = q.f;
        if (q.kind === 'food' ? enemies.some(e => e.food && e.food.x === f.x && e.food.z === f.z) : pickups.some(k => Math.abs(k.x - f.x) < 0.01 && Math.abs(k.z - f.z) < 0.01 && Math.abs(k.y - f.y) < 0.01)) q.n++;
      }
    }
    return { games: G, places: places.map(q => q.h + ' ' + q.kind + ' ' + q.n) };
  })()`, v => v.places.length >= 6 && v.places.every(s => +s.split(' ').pop() >= 1 && +s.split(' ').pop() < v.games));
}

done();
