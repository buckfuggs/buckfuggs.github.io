// Tests for the old food (L.food) in the Hunt: small bugs feeding at it, scattering from the player and coming back to it,
// and small bugs that come out later going to the nearest food. Run: node tools/test-feed.js
// The food spots are put down by the test itself (on the level's own find places, which lie on open surfaces), so the test
// does not depend on where the clutter parts put theirs; one test checks the level's own food too.
'use strict';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&god';
// food on the find places at least 120 cm from the start, on floors and furniture alike (a find's y is 3 over its surface)
const PRE = `
var feeders = () => enemies.filter(e => !e.dead && e.food);
var fd = (e, f) => Math.hypot(e.x - f.x, e.y - f.y, e.z - f.z);
// the player out of the way: the find place farthest from every food (bugs within twice their sight of him run at any noise)
var away = () => { let b = null, bd = -1; for (const s of L.finds) { const d = Math.min(...L.food.map(f => Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z))); if (d > bd) { bd = d; b = s; } }
  p.x = b.x; p.y = b.y - 3; p.z = b.z; p.vx = p.vy = p.vz = 0; return Math.round(bd); };
var lay = n => { L.food = L.finds.filter(s => Math.hypot(s.x - L.spawn.x, s.z - L.spawn.z) > 120).slice(0, n).map((s, i) => ({ x: s.x, y: s.y - 3, z: s.z, zone: 'test', what: 'crumb ' + i })); };
`;
const page = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('a share of the food has bugs feeding at it: the right kinds, close to it, none near the player at the start', HUNT, page(`
  lay(10); reset(); st(2);
  const F = GAME.tune.hunt.feed, fs = feeders(), spots = new Set(fs.map(e => e.food.what));
  return { bugs: fs.length, spots: spots.size, share: Math.round(L.food.length * F.share), kinds: [...new Set(fs.map(e => e.type))].sort().join(),
    far: Math.round(Math.max(...fs.map(e => fd(e, e.food)))), near: Math.round(Math.min(...fs.map(e => Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z)))), err: ERRORS };`),
  v => clean(v) && v.spots === v.share && v.bugs >= v.share * 2 && v.kinds.split(',').every(k => ['roach', 'ant', 'fly'].includes(k)) && v.far <= 26 && v.near >= 100);

test('left alone for half a minute, the feeders stay by their food', HUNT, page(`
  lay(10); reset(); const gap = away(); st(60 * 30);
  const fs = feeders();
  return { gap, left: fs.length, off: fs.filter(e => fd(e, e.food) > 40).map(e => e.type + ' ' + Math.round(fd(e, e.food))), err: ERRORS };`),
  v => clean(v) && v.gap > 250 && v.left >= 10 && v.off.length <= 1);

test('the player walks up: the feeders scatter; he goes away: they come back to the food', HUNT, page(`
  lay(10); reset(); st(2);
  const crawl = feeders().filter(e => e.type !== 'fly'), by = {};      // (the food with the most crawling feeders: which one that is turns on the game's dice)
  for (const e of crawl) (by[e.food.what] = by[e.food.what] || []).push(e);
  const mine = Object.values(by).sort((a, b) => b.length - a.length)[0], f = mine[0].food;
  p.x = f.x + 8; p.y = f.y; p.z = f.z; p.vx = p.vy = p.vz = 0; st(60 * 3);
  const fled = Math.round(Math.min(...mine.map(e => fd(e, f))));
  away(); st(60 * 40);
  const back = mine.filter(e => !e.dead).map(e => Math.round(fd(e, f)));
  return { n: mine.length, fled, back, err: ERRORS };`),
  v => clean(v) && v.n >= 2 && v.fled > 25 && v.back.length >= 2 && v.back.every(d => d < 30));

test('a small bug that comes out later goes to the nearest food within reach', HUNT, page(`
  lay(30); reset(); st(2);
  for (const e of enemies) if (e.type !== 'nest') e.dead = true;
  const t = GAME.tune.hunt, was = t.feed.kinds; t.low = t.fill = [12, 12, 12]; t.every = [0.2, 0.2, 0.2]; AI.brood = 0;
  st(60 * 6);
  const born = enemies.filter(e => !e.dead && e.type !== 'nest' && !e.maggot && !e.food && !e.home);
  const lured = enemies.filter(e => !e.dead && e.food && !e.home);
  t.low = t.fill = [0, 0, 0]; away(); st(60 * 25);
  const fed = lured.filter(e => !e.dead && e.type !== 'fly' && fd(e, e.food) < 30).length;
  return { lured: lured.length, small: lured.every(e => was.concat(TUNE_SMALL()).includes(e.type)), others: born.map(e => e.type).join(), fed, err: ERRORS };
  function TUNE_SMALL() { return GAME.tune.small; }`),
  v => clean(v) && v.lured >= 3 && v.small && v.fed >= 2);

test("the level's own old food: every place is in a room, over a surface, with room round it for bugs to feed", HUNT, page(`
  const out = [];
  for (const f of L.food) {
    const inRoom = L.rooms.some(r => f.x > r[0] && f.y + 1 > r[1] && f.z > r[2] && f.x < r[3] && f.y + 1 < r[4] && f.z < r[5]);
    const under = raycast(f.x, f.y + 6, f.z, 0, -1, 0, 12);
    const spots = Nav.spotsNear(f.x, f.y + 2, f.z, GAME.tune.hunt.feed.rad, 4, { size: 1, apart: 3 }).length;
    if (!inRoom || !under || spots < 2 || !f.zone || !f.what) out.push([f.what, f.x, f.y, f.z, inRoom, !!under, spots].join(' '));
  }
  return { n: L.food.length, bad: out, err: ERRORS };`),
  v => clean(v) && v.bad.length === 0);

test('no food in the kitchen: the Campaign is as it was', '?mode=campaign', page(`
  return { food: (L.food || []).length, fed: feeders().length, err: ERRORS };`),
  v => clean(v) && v.food === 0 && v.fed === 0);

// (the fresh-eyes review: a bug whose nearest crawl spot was more than 14 cm from its food never counted as there, and walked
// back to it every 5 s; a bug coming out picked food on another floor by the straight line)
test('food it cannot get right up to (up in the air over the floor): as near as it gets counts as there, and it settles', HUNT, page(`
  lay(1); reset(); for (const e of enemies) if (e.type !== 'nest' && !e.maggot) e.dead = true; st(1);
  const s = L.finds.find(s => s.foot && s.y < 4 && Math.hypot(s.x - L.spawn.x, s.z - L.spawn.z) > 200), e = AI.spawn('roach', s.x + 20, 0, s.z);
  e.food = { x: s.x, y: 26, z: s.z }; away(); st(60 * 25);
  return { fr: +(e.ai.fr || 0).toFixed(1), retried: !!e.ai.ft, d: Math.round(fd(e, e.food)), err: ERRORS };`),
  v => clean(v) && v.fr > 14 && !v.retried && v.d <= v.fr + 4);

test('a bug that comes out does not go for food on another floor, however near in a straight line', HUNT, page(`
  reset(); st(2);
  L.food = L.vents.filter(v => v.y > -2 && v.y < 5 && !v.wall).map((v, i) => ({ x: v.x, y: v.y + 250, z: v.z, zone: 'Attic', what: 'up ' + i }));
  for (const e of enemies) if (e.type !== 'nest') e.dead = true;
  const t = GAME.tune.hunt; t.low = t.fill = [12, 12, 12]; t.every = [0.2, 0.2, 0.2]; AI.brood = 0;
  st(60 * 6);
  const out = enemies.filter(e => !e.dead && e.type !== 'nest' && !e.maggot && !e.home);
  return { came: out.length, lured: out.filter(e => e.food).length, err: ERRORS };`),
  v => clean(v) && v.came >= 5 && v.lured === 0);

done();
