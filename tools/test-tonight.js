// Tests for tonight's conditions (js/tonight.js): the Hunt's nights and the Waves' twists, in the bungalow and the farmhouse.
// Each night is forced by the address (?tonight=...), its changes looked at in play, and then a plain game (?tonight=none) is
// checked to have every one of them put back. The twists are forced the same way (?twist=...).
// Run:  node tools/test-tonight.js
'use strict';
const PARTS = 'nav,audio,ai,carve,modes,ammo,secrets,traps,house';
process.env.TBH_ONLY = PARTS + ',tonight';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&god', WAVES = '?mode=waves&god', FARM = '&level=farmhouse';

// helpers that run inside the page, in front of each test's own code
const PRE = `
var bugs = () => enemies.filter(e => e.type !== 'nest' && !e.dead && !e.maggot);
var nests = () => enemies.filter(e => e.type === 'nest' && !e.dead);
var G = () => GAME.game, TUNE = GAME.tune;
var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
var put = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; };
var hudText = () => { const calls = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { calls.push([k, ...a]); }, set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540); return calls.filter(q => q[0] === 'fillText').map(q => q[1]); };
// everything a night may change, as it stands now
var snap = () => JSON.stringify({ tune: MODES.hunt.tune, zap: window.Traps && Traps.tune.zap, hatch: AI.hatch, own: 'hatch' in AI, D, plainD: D === DIFF[S.diff], DIFF,
  food: (L.food || []).map(f => [f.kinds, 'kinds' in f]), trails: (L.trails || []).map(t => t.ants) });
// a night forced from now on: the next reset deals it
var night = name => { params.set('tonight', name); reset(); state = 'play'; };
// the bugs feeding at start: each with the place it feeds at
var feeding = () => bugs().filter(e => e.food);
var same = (a, b) => a && b && a.x === b.x && a.y === b.y && a.z === b.z;
// watch(): every bug that comes into the game from now on, with where it came out
var born = [], watch = () => { const sp = spawn; spawn = function (type, x, y, z, o) { const e = sp(type, x, y, z, o); born.push({ e, x, y, z }); return e; }; };
// the nearest of these places on the storey of b, within reach (as js/modes.js's lure() picks)
var nearestOn = (list, b, reach) => { let best = null, bd = reach; for (const f of list) { const d = Math.hypot(f.x - b.x, f.y - b.y, f.z - b.z); if (d < bd && GAME.storey(f.y) === GAME.storey(b.y)) { bd = d; best = f; } } return best; };
// the house sends bugs for a while, none hatching at the nests and none there before
var sent = s => { for (const e of bugs()) dmgEnemy(e, 1e6); AI.brood = 0; born.length = 0; watch(); st(60 * s); };
`;
const page = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

// ================= the nights =================
// (the counts below are the Hunt's since 12-17: roamers 14 / 18 / 22, low 26 / 34 / 42, fill 40 / 50 / 60, times the night's own; tools/test-roam.js tests the rest)
test('Ant Night: more ants everywhere, the food feeds ants, the nests hatch ants, the trails twice as busy; all put back after', HUNT, page(`
  const before = snap(), trail = Secrets.ants.length, title0 = GAME.text('title')[0];
  night('ants'); const T = TUNE, F = T.hunt.feed;
  const a = { night: Tonight.night && Tonight.night.name, ant: T.mix.ant.join(), roamers: T.hunt.roamers.join(), kinds: F.kinds.join(), share: F.share, per: F.bugs.join(), low: T.hunt.low.join(), fill: T.hunt.fill.join(),
    hatch: AI.hatch, trail: Secrets.ants.length, feeders: feeding().length, kindsFed: [...new Set(feeding().map(e => e.type))].join(), foodKinds: [...new Set(L.food.map(f => (f.kinds || F.kinds).join()))].join(' '),
    says: msg.sub, title: GAME.text('title')[0], pause: GAME.text('pause')[0] };
  st(60 * 10); const told = msg && [msg.title, msg.sub];
  // the nests hatch while the player is near (and fewer than 70 bugs are about: the feeders go first): stand by each in turn
  const most = bugs().length; for (const e of bugs()) dmgEnemy(e, 1e6);
  const kids = [];
  for (const n of nests()) { for (let f = 0; f < 60 * 12; f++) { put(n.x + 20, n.y, n.z); st(1); } for (const k of n.ai.kids || []) kids.push(k.type); }
  const during = snap(); night('none');
  return { a, most, told, trail, kids, same: snap() === before, changed: during !== before, plain: Tonight.night, title0, title1: GAME.text('title')[0], err: ERRORS };`),
  v => clean(v) && v.a.night === 'ants' && v.a.ant === '16,1' && v.a.roamers === '17,22,26' && v.a.kinds === 'ant' && v.a.share === 0.6 && v.a.per === '1,2,3' && v.a.low === '34,44,55' && v.a.fill === '52,65,78'
    && v.a.hatch === 'ant' && v.a.trail === 2 * v.trail && v.trail > 0 && v.a.feeders >= 15 && v.a.kindsFed === 'ant' && v.a.foodKinds === 'ant'
    && v.a.says.endsWith(' Tonight: Ant Night.') && v.a.title.endsWith(' Tonight: Ant Night.') && /Tonight: Ant Night\./.test(v.a.pause)
    && v.told[0] === 'TONIGHT: ANT NIGHT' && v.told[1].startsWith('The ants are out in force') && v.kids.length >= 3 && v.kids.every(k => k === 'ant')
    && v.changed && v.same && v.plain === null && !v.title0.includes('Tonight') && v.title1 === v.title0);

test('Moths at the Window: flies and moths round every lamp, the zapper draws from further off; all put back after', HUNT, page(`
  const before = snap(), lure0 = Traps.tune.zap.lure;
  night('moths'); const T = TUNE, F = T.hunt.feed, lamps = F.extra || [];
  const fed = feeding().filter(e => lamps.some(l => l.x === e.food.x && l.y === e.food.y && l.z === e.food.z));
  const a = { night: Tonight.night && Tonight.night.name, fly: T.mix.fly.join(), moth: T.mix.moth.join(), lamps: lamps.map(l => l.what).sort().join(), zap: Traps.tune.zap.lure,
    atLamps: fed.length, kinds: [...new Set(fed.map(e => e.type))].sort().join(), home: fed.map(e => Math.round(Math.hypot(e.hx - e.food.x, e.hy - e.food.y, e.hz - e.food.z))), says: msg.sub };
  // where they are over ten seconds: the mean distance of each from its lamp (those the zapper has drawn off, or that are after the player, are left out)
  const sum = new Map();
  for (let f = 0; f < 600; f++) { st(1); if (f % 20 === 0) for (const e of fed) if (!e.dead && e.brain !== 'lured' && !(e.ai && e.ai.awake)) { const m = mid(e), s = sum.get(e) || [0, 0]; s[0] += Math.hypot(m[0] - e.food.x, m[1] - e.food.y, m[2] - e.food.z); s[1]++; sum.set(e, s); } }
  const mean = [...sum.values()].map(s => Math.round(s[0] / s[1]));
  // a flyer that comes out later hovers at the nearest lamp on its floor
  sent(60); const fl = born.filter(b => b.e.type === 'fly' || b.e.type === 'moth'), want = fl.map(b => nearestOn(lamps, b, Infinity)), withLamp = fl.filter((b, i) => want[i]);
  const later = withLamp.map(b => { const l = nearestOn(lamps, b, Infinity); return same(b.e.food, l) ? Math.round(Math.hypot(b.e.hx - l.x, b.e.hy - l.y, b.e.hz - l.z)) : -1; });
  const during = snap(); night('none');
  return { a, mean, flyers: fl.length, later, lure0, same: snap() === before, changed: during !== before, err: ERRORS };`),
  v => clean(v) && v.a.night === 'moths' && v.a.fly === '6,1' && v.a.moth === '5,1' && v.a.lamps === 'bench,lamp,night' && Math.round(v.a.zap) === Math.round(v.lure0 * 1.6)
    && v.a.atLamps >= 4 && v.a.kinds === 'fly,moth' && v.a.home.every(d => d >= 8 && d <= 20) && v.a.says.endsWith(' Tonight: Moths at the Window.')
    && v.mean.length >= 3 && v.mean.filter(d => d <= 25).length >= v.mean.length * 0.75 && v.later.length >= 2 && v.later.every(d => d >= 8 && d <= 20) && v.changed && v.same);

test('Cold Snap: the bugs slower (a copy of D), crowded round the warm places; a difficulty picked meanwhile is slowed too; all put back after', HUNT, page(`
  const before = snap();
  night('cold'); const T = TUNE, F = T.hunt.feed, warm = L.warm;
  const near = e => warm.some(w => dist(e, w) <= 25), fed = feeding();
  const a = { night: Tonight.night && Tonight.night.name, espd: D.espd, copy: D !== DIFF.normal, diff: DIFF.normal.espd, roamers: T.hunt.roamers.join(), share: F.share, places: (F.extra || []).length,
    fed: fed.length, warm: fed.filter(near).length, kinds: [...new Set(fed.filter(near).map(e => e.type))].sort().join(), says: msg.sub };
  setDifficulty('hard'); st(1); const hard = { espd: D.espd, copy: D !== DIFF.hard, ehp: D.ehp, diff: DIFF.hard.espd };
  // a small bug that comes out later goes to the nearest warm place on its floor within 500
  sent(40); const small = born.filter(b => ['roach', 'ant', 'larva', 'silverfish'].includes(b.e.type)), want = small.map(b => nearestOn(warm, b, 500));
  const later = small.filter((b, i) => want[i]).length, toWarm = small.filter((b, i) => want[i] && same(b.e.food, want[i])).length;
  const during = snap(); night('none'); const back = { hard: D === DIFF.hard, espd: D.espd };
  setDifficulty('normal'); night('none');
  return { a, hard, small: small.length, later, toWarm, back, same: snap() === before, changed: during !== before, err: ERRORS };`),
  v => clean(v) && v.a.night === 'cold' && v.a.espd === 0.8 && v.a.copy && v.a.diff === 1 && v.a.roamers === '8,11,13' && v.a.share === 0.15 && v.a.places === 6
    && v.a.fed >= 12 && v.a.warm >= v.a.fed * 0.6 && v.a.kinds.split(',').length >= 3 && v.a.says.endsWith(' Tonight: Cold Snap.')
    && v.hard.espd === 1 && v.hard.copy && v.hard.ehp === 1.5 && v.hard.diff === 1.25 && v.later >= 2 && v.toWarm === v.later && v.back.hard && v.back.espd === 1.25 && v.changed && v.same);

test('  (in the farmhouse: every night, and each put back)', HUNT + FARM, page(`
  const before = snap(), out = {};
  for (const n of ['ants', 'moths', 'cold']) { night(n); out[n] = { night: Tonight.night && Tonight.night.name, fed: feeding().length, extra: (TUNE.hunt.feed.extra || []).map(l => l.what).sort().join() }; }
  night('none');
  return { out, same: snap() === before, err: ERRORS };`),
  v => clean(v) && v.out.ants.night === 'ants' && v.out.moths.night === 'moths' && v.out.cold.night === 'cold' && v.out.moths.extra.includes('furnace') && v.out.moths.extra.includes('kids')
    && v.out.cold.extra.split(',').length === 7 && ['ants', 'moths', 'cold'].every(n => v.out[n].fed >= 5) && v.same);

test('the deal: unforced, any of the four in the bungalow; in the kitchen never a Cold Snap (no warm places), nor one forced', HUNT, page(`
  params.delete('tonight'); const house = {};
  for (let i = 0; i < 60; i++) { const n = Tonight.deal(); house[n ? n.name : 'plain'] = (house[n ? n.name : 'plain'] || 0) + 1; }
  Tonight.undo(); return { house, err: ERRORS };`),
  v => clean(v) && ['plain', 'ants', 'moths', 'cold'].every(k => v.house[k] >= 6));
test('  (the kitchen)', HUNT + '&level=kitchen', page(`
  params.delete('tonight'); const kitchen = {};
  for (let i = 0; i < 60; i++) { const n = Tonight.deal(); kitchen[n ? n.name : 'plain'] = (kitchen[n ? n.name : 'plain'] || 0) + 1; }
  night('cold'); const forced = Tonight.night;
  return { kitchen, forced, lamps: Tonight.lamps().length, err: ERRORS };`),
  v => clean(v) && !v.kitchen.cold && v.kitchen.plain >= 10 && v.kitchen.ants >= 10 && v.kitchen.moths >= 10 && v.lamps === 2 && v.forced === null);

// ?tonight=none (the harness's own default) draws no random number: the game goes the same with js/tonight.js as without it
const R = page(`return { r: Math.random(), bugs: bugs().length, err: ERRORS };`);
const RW = page(`const g = G(); st(60 * 7); g.round = 2; g.rest = 0.01; st(60 * 3); return { r: Math.random(), round: g.round, size: g.size, err: ERRORS };`);
const h0 = test('no random number drawn for a plain night: the Hunt without js/tonight.js', HUNT + '&tonight=none', R, clean, { only: PARTS });
test('  (and with it)', HUNT + '&tonight=none', R, v => clean(v) && h0 && v.r === h0.r && v.bugs === h0.bugs, { only: PARTS + ',tonight' });
const w0 = test('  (Waves into round 3 without it)', WAVES + '&twist=none', RW, v => clean(v) && v.round === 3, { only: PARTS });
test('  (and with it)', WAVES + '&twist=none', RW, v => clean(v) && w0 && v.r === w0.r && v.size === w0.size, { only: PARTS + ',tonight' });

// ================= the twists =================
test('SWARM: twice the budget, all small (never a silverfish); none on a boss round; said, and on the HUD', WAVES + '&twist=swarm', page(`
  const cost = q => q.reduce((s, k) => s + TUNE.cost[k], 0), rows = [];
  for (let r = 1; r <= 12; r++) { const tw = Tonight.twist(r), q = GAME.plan(r, tw), plain = GAME.plan(r); rows.push({ r, tw: tw && tw.name, kinds: [...new Set(q)].sort().join(), units: cost(q), plain: cost(plain) }); }
  const g = G(); st(60 * 6 + 2); const hud = hudText(), i = hud.findIndex(t => t.startsWith('ROUND'));
  return { rows, round: g.round, says: msg && [msg.title, msg.sub], hud: hud.slice(i, i + 3), now: Tonight.now && Tonight.now.tag, err: ERRORS };`),
  v => clean(v) && v.rows.every(o => o.r % 5 === 0 ? o.tw === null : o.tw === 'swarm' && o.kinds.split(',').every(k => ['ant', 'larva', 'roach', 'fly'].includes(k)) && Math.abs(o.units - 2 * o.plain) <= 1)
    && v.rows.some(o => o.kinds.includes('fly')) && v.round === 1 && v.says[0] === 'ROUND 1' && v.says[1] === 'A swarm: twice as many of them, all small.' && v.hud[0] === 'ROUND 1  SWARM' && /^SCORE \d+$/.test(v.hud[1]) && /^BUGS LEFT \d+$/.test(v.hud[2]) && v.now === 'SWARM');

// Every bug of a round with a storey's twist comes out of that storey's vents. (Without js/secrets.js: Waves counts its trail
// ants, scenery, as the round's bugs, and in the bungalow they fill round 1's cap, so that nothing comes until the stall fetches them.)
const STOREY = (round) => page(`
  const at = []; const em = AI.emerge; AI.emerge = function (type, x, y, z, o) { at.push([type, x, y, z]); return em(type, x, y, z, o); };
  const g = G(); let f = 0; st(60 * 6 + 2); const says = msg && [msg.title, msg.sub], hud = hudText().find(t => t.startsWith('ROUND'));
  while ((g.round < ${round} || g.queue.length) && f++ < 60 * 240) { st(1); if (!g.queue.length && g.round < ${round}) for (const e of bugs()) dmgEnemy(e, 1e6); }
  const per = [0, 0, 0]; for (const a of at) per[GAME.storey(a[2])]++;
  return { round: g.round, came: at.length, per, says, hud, storeys: L.storeys, err: ERRORS };`);
test('FROM THE ATTIC: every bug of the round out of the attic\'s vents; said, and on the HUD', WAVES + '&twist=up', STOREY(2),
  v => clean(v) && v.round === 2 && v.came >= 8 && v.per[0] === 0 && v.per[1] === 0 && v.per[2] === v.came && v.says[0] === 'ROUND 1' && v.says[1] === 'Every one of them comes down from the attic this round.' && v.hud === 'ROUND 1  FROM THE ATTIC',
  { only: PARTS.replace(',secrets', '') + ',tonight' });
test('FROM THE CELLAR: in the farmhouse, every bug out of the cellar\'s vents', WAVES + FARM + '&twist=down', STOREY(2),
  v => clean(v) && v.round === 2 && v.came >= 8 && v.per[0] === v.came && v.says[1] === 'Every one of them comes up from the cellar this round.' && v.hud === 'ROUND 1  FROM THE CELLAR',
  { only: PARTS.replace(',secrets', '') + ',tonight' });

test('the twists unforced: none before round 3 nor on a boss round, about half the others, never the same two rounds running', WAVES, page(`
  params.delete('twist'); const rows = [];
  for (let r = 1; r <= 400; r++) { const t = Tonight.twist(r); rows.push(t ? t.name : ''); }
  let twice = 0; for (let i = 1; i < rows.length; i++) if (rows[i] && rows[i] === rows[i - 1]) twice++;
  const open = rows.filter((t, i) => i >= 2 && (i + 1) % 5), share = open.filter(Boolean).length / open.length, n = {}; for (const t of rows) if (t) n[t] = (n[t] || 0) + 1;
  return { early: rows.slice(0, 2).join(), boss: rows.filter((t, i) => (i + 1) % 5 === 0 && t).length, share: +share.toFixed(2), twice, n, err: ERRORS };`),
  v => clean(v) && v.early === ',' && v.boss === 0 && v.share >= 0.4 && v.share <= 0.6 && v.twice === 0 && v.n.swarm > 20 && v.n.up > 20 && v.n.down > 20);
test('  (the kitchen has no storeys: only the swarm)', WAVES + '&level=kitchen', page(`
  params.delete('twist'); const n = {}; for (let r = 1; r <= 200; r++) { const t = Tonight.twist(r); if (t) n[t.name] = (n[t.name] || 0) + 1; }
  params.set('twist', 'up'); return { n, up: Tonight.twist(1), err: ERRORS };`),
  v => clean(v) && Object.keys(v.n).join() === 'swarm' && v.up === null);

// ================= the levels' data =================
const WARM = page(`
  const inRoom = w => L.rooms.some(r => w.x > r[0] && w.y + 1 > r[1] && w.z > r[2] && w.x < r[3] && w.y + 1 < r[4] && w.z < r[5]);
  const per = [0, 0, 0]; for (const v of L.vents) per[GAME.storey(v.y)]++;
  const hid = w => (L.secrets || []).some(q => { const b = q.box; return w.x > b[0] && w.y + 1 > b[1] && w.z > b[2] && w.x < b[3] && w.y + 1 < b[4] && w.z < b[5]; });
  return { warm: L.warm.map(w => ({ what: w.what, room: inRoom(w), hid: hid(w), spots: Nav.spotsNear(w.x, w.y + 2, w.z, TUNE.hunt.feed.rad, 8, { size: 1, apart: 3 }).length, zone: !!w.zone })), storeys: L.storeys, per, err: ERRORS };`);
test('every warm place in the bungalow is in a room, with room for a crawler within 16; its storeys named, each end with vents', HUNT + '&noe', WARM,
  v => clean(v) && v.warm.length >= 5 && v.warm.length <= 8 && v.warm.every(w => w.room && !w.hid && w.spots >= 3 && w.zone) && v.storeys.length === 3 && v.per[0] >= 2 && v.per[2] >= 2);
test('  (the farmhouse)', HUNT + FARM + '&noe', WARM,
  v => clean(v) && v.warm.length >= 5 && v.warm.length <= 8 && v.warm.every(w => w.room && !w.hid && w.spots >= 3 && w.zone) && v.storeys.join() === 'the cellar,the ground floor,upstairs' && v.per[0] >= 2 && v.per[2] >= 2);

// ================= numbers that keep the game playable =================
test('Ant Night in the bungalow starts with no more bugs than the nests let hatch past (70), on normal', HUNT + '&tonight=ants', page(`
  return { n: bugs().length, night: Tonight.night && Tonight.night.name, err: ERRORS };`), v => clean(v) && v.night === 'ants' && v.n < 70);
test('no moths in the bungalow\'s hidden attic room: its lamp is not one of the lamps (a secret\'s space)', HUNT + '&noe', page(`
  return { lamps: Tonight.lamps().map(l => l.what), err: ERRORS };`), v => clean(v) && !v.lamps.includes('den') && v.lamps.includes('bench'));
test('Waves in the bungalow: the trail ants (scenery) do not hold back round 1, and the stall does not fetch them', WAVES, page(`
  const trail = Secrets.ants.length;
  st(60 * 7); const r = G().round, q0 = G().queue.length;
  st(60 * 15);
  return { trail, r, q0, q1: G().queue.length, left: Secrets.ants.filter(e => !e.dead).length, err: ERRORS };`),
  v => clean(v) && v.trail >= 6 && v.r === 1 && v.q0 > 0 && v.q1 < v.q0 && v.left === v.trail);

done();
