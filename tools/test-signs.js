// Tests for round 3: the hook and the jetpack found about the house (arm() in js/modes.js), and the signs a nest gives of
// itself (js/signs.js: maggots, droppings and shed skins round it, a throb heard through the walls). A Waves drop bringing
// the hook or the jetpack is in tools/test-hands.js.
// Run:  node tools/test-signs.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,signs,rig,models-';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&god';

const PRE = `
var lying = kind => pickups.filter(k => k.kind === kind && !k.taken);
var at = k => L.finds.find(s => s.x === k.x && s.y === k.y && s.z === k.z);
var to = k => { p.vx = p.vy = p.vz = 0; p.x = k.x; p.y = k.y - 3; p.z = k.z; st(2); };
var groups = () => Signs.groups;
var maggots = () => enemies.filter(e => e.maggot && !e.dead);
// the nest most out in the open, whichever the deal: the one in the biggest named place (one walled in tight, as in the laundry
// hamper, leaves its maggots no room to squirm off)
var zoneOf = (x, y, z) => (L.zones || []).find(q => x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1);
var openNest = () => { const vol = n => { const q = zoneOf(n.x, n.y + 3, n.z); return q ? (q.x1 - q.x0) * (q.y1 - q.y0) * (q.z1 - q.z0) : 0; }; return enemies.filter(e => e.type === 'nest' && !e.dead).sort((a, b) => vol(b) - vol(a))[0]; };
var same = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1;
// the sounds asked for by name, from now on
var heard = []; { const at0 = Snd.at; Snd.at = (name, x, y, z, v, k) => { heard.push({ name, x, y, z, t: time }); return at0(name, x, y, z, v, k); }; }
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('hunt: the gloves in hand, but the hook and the jetpack lie about the house, each game at a place reached on foot (the hook near the start)', HUNT, run(`
  const first = [p.gloves, p.grapple, p.jet].join(); let wrong = 0, deals = new Set(), tiers = new Set();
  for (let i = 0; i < 10; i++) {
    reset(); st(1);
    for (const kind of ['grapple', 'jet']) { const l = lying(kind); if (l.length !== 1 || !at(l[0]).foot) wrong++; else { deals.add(kind + at(l[0]).x + at(l[0]).z); tiers.add(kind + at(l[0]).tier); } }
    if (p.grapple || p.jet) wrong++;
  }
  return { first, wrong, deals: deals.size, tiers: [...tiers].sort().join(), err: ERRORS };`),
  v => clean(v) && v.first === 'true,false,false' && v.wrong === 0 && v.deals >= 5 && v.tiers === 'grapple1,jet2');

test('walking onto the hook gives it (and says so), the weapon in hand stays; the jetpack the same; ?all hands out everything', HUNT, run(`
  const wi = p.wi; to(lying('grapple')[0]); const a = { hook: p.grapple, jet: p.jet, says: msg && msg.title, wi: p.wi === wi, left: lying('grapple').length };
  to(lying('jet')[0]); const b = { jet: p.jet, says: msg && msg.title };
  return { a, b, err: ERRORS };`),
  v => clean(v) && v.a.hook && !v.a.jet && v.a.says === 'GRAPPLE HOOK' && v.a.wi && v.a.left === 0 && v.b.jet && v.b.says === 'JETPACK');

test('with ?all, or a level with no place reached on foot, the hook and the jetpack are handed out', HUNT + '&all', run(`
  const all = [p.grapple, p.jet, lying('grapple').length, lying('jet').length].join();
  const keep = L.finds.map(f => f.foot); L.finds.forEach(f => f.foot = false); params.delete('all'); reset(); st(1);
  const none = [p.grapple, p.jet, lying('grapple').length, lying('jet').length].join(); L.finds.forEach((f, i) => f.foot = keep[i]);
  return { all, none, err: ERRORS };`),
  v => clean(v) && v.all === 'true,true,0,0' && v.none === 'true,true,0,0');

test('every nest site in the house has room round it for its signs, the cramped ones too (a ledge in a wall, a duct, under the sofa)', HUNT + '&noe', run(`
  const short = [];
  for (const s of L.nests) {
    enemies.forEach(e => e.dead = true); st(1); Signs.groups.length = 0;
    const n = spawn('nest', s.x, s.y, s.z, { brain: 'nest' }); st(2);
    const g = Signs.groups.find(g => g.nest === n), m = g ? g.maggots.length : 0, b = g ? g.bits.length : 0, k = g ? g.bits.filter(q => q.kind === 'skin').length : 0;
    if (m < 4 || b < 30 || k < 3) short.push(s.zone + ' ' + [s.x, s.y, s.z].map(Math.round).join(',') + ': ' + [m, b, k].join('/'));
    n.dead = true;
  }
  return { sites: L.nests.length, short, err: ERRORS };`),
  v => clean(v) && v.sites >= 20 && !v.short.length);

test('round every nest: a few maggots, many droppings and a few shed skins, thicker near it, all on something with room over them', HUNT, run(`
  st(2); const T = Signs.tune, gs = groups(), nests = enemies.filter(e => e.type === 'nest').length;
  let inner = 0, outer = 0, buried = 0, off = 0;
  for (const g of gs) for (const b of g.bits.concat(g.maggots)) {
    const d = Math.hypot(b.x - g.nest.x, b.z - g.nest.z); if (d > T.reach + 1) off++;
    if (d < T.reach / 2) inner++; else outer++;
    if (pointSolid(b.x, b.y + 0.05, b.z) || !pointSolid(b.x, b.y - 0.05, b.z)) buried++;
  }
  return { nests, groups: gs.length, maggots: gs.map(g => g.maggots.length).join(), bits: gs.map(g => g.bits.length), skins: gs.map(g => g.bits.filter(b => b.kind === 'skin').length), inner, outer, buried, off, err: ERRORS };`),
  v => clean(v) && v.groups === v.nests && v.nests >= 4 && v.maggots.split(',').every(n => +n >= 4) && v.bits.every(n => n >= 30) && v.skins.every(n => n >= 3)
    && v.inner > v.outer && v.buried === 0 && v.off === 0);

test('a maggot cornered against a joist, facing it, the player on its open side, squirms off along the joist', HUNT + '&noe', run(`
  enemies.forEach(e => e.dead = true); st(1);
  const n = { x: 380, y: 242, z: 372 }, m = spawn('larva', 484.5, 242, 347, { brain: 'maggot', yaw: -Math.PI / 2 }); m.maggot = true; m.noTouch = true; m.nest = n; m.turnT = 5;
  p.x = 490; p.y = 242; p.z = 347; p.vx = p.vy = p.vz = 0; const d0 = Math.hypot(m.x - p.x, m.z - p.z);
  for (let i = 0; i < 120; i++) { p.x = 490; p.z = 347; st(1); }
  return { away: +(Math.hypot(m.x - p.x, m.z - p.z) - d0).toFixed(1), alive: !m.dead, err: ERRORS };`),
  v => clean(v) && v.alive && v.away > 4);

test('maggots crawl about near their nest, never bite, squirm off from the player, and never show on the tracker', '?mode=hunt', run(`
  st(2); enemies.filter(e => !e.maggot && e.type !== 'nest').forEach(e => e.dead = true); st(1);
  const ms = maggots(), from = ms.map(e => [e.x, e.z]); let far = 0, onTracker = 0;
  for (let i = 0; i < 20 * 60; i++) { st(1); for (const e of ms) far = Math.max(far, Math.hypot(e.x - e.nest.x, e.z - e.nest.z)); if (i % 30 === 0) onTracker += GAME.tracker.list.filter(e => e.maggot).length; }
  const moved = ms.filter((e, i) => Math.hypot(e.x - from[i][0], e.z - from[i][1]) > 3).length;
  // stand right by one (of the nest out in the open): no bite, and it goes
  const on = openNest(), m = ms.find(e => same(e.nest, on)) || ms[0], hp = p.hp; p.inv = 0; p.x = m.x + 6; p.y = m.y; p.z = m.z; p.vx = p.vy = p.vz = 0; const d0 = Math.hypot(m.x - p.x, m.z - p.z);
  for (let i = 0; i < 120; i++) { st(1); if (i % 30 === 29) onTracker += GAME.tracker.list.filter(e => e.maggot).length; }
  return { n: ms.length, moved, far: Math.round(far), onTracker, hp: p.hp === hp, away: +(Math.hypot(m.x - p.x, m.z - p.z) - d0).toFixed(1), at: [m.x, m.y, m.z].map(Math.round).join(), err: ERRORS };`),
  v => clean(v) && v.n >= 20 && v.moved >= v.n * 0.7 && v.far <= 125 && v.onTracker === 0 && v.hp && v.away > 4);

test('maggots do not count as the house filling up: with only them left, bugs keep coming out while a nest lives', '?mode=hunt&god', run(`
  st(2); const kill = () => enemies.filter(e => !e.maggot && e.type !== 'nest').forEach(e => e.dead = true);
  kill(); st(1); const ms = maggots().length; st(60 * 20);
  return { ms, bugs: enemies.filter(e => !e.maggot && e.type !== 'nest' && !e.dead).length, err: ERRORS };`),
  v => clean(v) && v.ms >= 20 && v.bugs >= 3);

test('every nest throbs every few seconds, quicker with the player near; a dead one is silent; a new game starts afresh', HUNT, run(`
  st(2); const n = enemies.filter(e => e.type === 'nest'), count = (t, e) => heard.filter(h => h.name === 'throb' && h.t >= t && Math.abs(h.x - mid(e)[0]) < 0.01).length;
  let t = time; st(60 * 30); const far = count(t, n[0]);
  p.x = n[0].x + 30; p.y = n[0].y; p.z = n[0].z; t = time; st(60 * 30); const near = count(t, n[0]);
  dmgEnemy(n[1], 999); st(2); t = time; st(60 * 30); const dead = count(t, n[1]);
  reset(); st(2);
  return { nests: n.length, far, near, dead, groups: groups().length, fresh: groups().every(g => !g.nest.dead), err: ERRORS };`),
  v => clean(v) && v.far >= 6 && v.far <= 12 && v.near > v.far && v.dead === 0 && v.groups >= 4 && v.fresh);

test('the signs draw: droppings and skins near the camera only', HUNT, run(`
  st(2); const on = openNest(), g = groups().find(q => same(q.nest, on)) || groups()[0]; p.x = g.nest.x + 40; p.y = g.nest.y; p.z = g.nest.z; let n = 0; const m0 = R.mesh; R.mesh = (id, M, o) => { n++; return m0(id, M, o); };
  // then 600 off, the way that is furthest from every nest (not by another one)
  const gap = q => Math.min(...groups().map(h => Math.hypot(h.nest.x - q[0], h.nest.z - q[1]))), off = [[600, 0], [-600, 0], [0, 600], [0, -600]].map(d => [g.nest.x + d[0], g.nest.z + d[1]]).sort((a, b) => gap(b) - gap(a))[0];
  draw(); const near = n; p.x = off[0]; p.z = off[1]; n = 0; draw(); const far = n; R.mesh = m0;
  return { near, far, err: ERRORS };`),
  v => clean(v) && v.near > v.far);

test('a maggot killed in Waves scores nothing and drops nothing', '?mode=waves&noe&god', run(`
  st(2); const g = GAME.game, score = g.score, n = pickups.length, out = [];
  for (let i = 0; i < 12; i++) { const e = spawn('larva', 300 + i * 6, 0, 245, { brain: 'maggot' }); e.maggot = true; e.noTouch = true; dmgEnemy(e, 99); out.push(e.dead); }
  st(2); return { dead: out.every(Boolean), score: g.score - score, drops: pickups.length - n, err: ERRORS };`),
  v => clean(v) && v.dead && v.score === 0 && v.drops === 0);

done();
