// Tests for the Hunt's loose bugs (Greg 12-17: "a wider variety of bugs ... the spiders ... randomly wandering the house ... a larger
// volume of bugs"): the kinds they are drawn from (js/modes.js hunt.wander), how many there are (hunt.roamers, low, fill, cap: the full
// numbers in a whole house, the old ones on a phone, a share of the step up in a small place), and the share of them that go from
// room to room (hunt.travel, js/ai.js trip()). Run: node tools/test-roam.js
// The game's random numbers are seeded: the checks below hold for any deal (counts over a few seeds, not one seed's kinds).
'use strict';
process.env.TBH_ONLY = 'nav,audio,ai,carve,modes,ammo,secrets,traps,house,tonight,huddles,signs';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&god';

const PRE = `
var roomOf = (x, y, z) => { let r = ''; for (const q of L.zones || []) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) r = q.name; return r; };
var live = () => enemies.filter(e => !e.dead && !e.maggot && !e.prowler && !e.huddled && e.type !== 'nest');
var loose = () => live().filter(e => !e.home && !e.food);
var count = l => { const o = {}; for (const e of l) o[e.type] = (o[e.type] || 0) + 1; return o; };
var TUNE = GAME.tune, HT = TUNE.hunt;
var counts = () => ({ roamers: GAME.crowd('roamers'), low: GAME.crowd('low'), fill: GAME.crowd('fill'), cap: GAME.crowd('cap') });
var again = () => { reset(); state = 'play'; };
// every bug but the nests taken away; then the house fills again, quickly (one out every couple of frames), none hatching at the nests
var refill = secs => { for (const e of enemies) if (e.type !== 'nest') e.dead = true; AI.brood = 0; HT.every = [0.03, 0.03, 0.03]; st(2); st(60 * secs); return live().length; };
`;
const page = body => PRE + '(() => {' + body + '})()';
const clean = v => v && v.err && !v.err.length;

// ================= the mix =================
// Spiders and spitters loose from the start; no widow nor stag beetle (nor moth) among them; the guards as before: by each
// nest's level of the mix (2 at the nearest, 2 more for each further off), the first of them the nastiest kind that had room.
const mixes = [];
for (const seed of [1, 2, 3, 4]) mixes.push(test('the loose bugs at the start of a bungalow Hunt: the wider mix, no widows or stag beetles; the guards by the mix as before (seed ' + seed + ')', HUNT, page(`
  const ls = loose(), nests = enemies.filter(e => e.type === 'nest'), g = live().filter(e => e.home);
  const lv = n => HT.guard[0] + HT.guard[1] * nests.indexOf(n), may = (k, l) => (TUNE.mix[k] && TUNE.mix[k][1] <= l) || TUNE.small.includes(k);
  const per = nests.map(n => g.filter(e => e.home === n).length);
  return { n: ls.length, want: GAME.crowd('roamers'), kinds: count(ls), guards: g.length, per, most: HT.guards[1],
    byLevel: g.every(e => may(e.type, lv(e.home))), near: g.every(e => Math.hypot(e.x - e.home.x, e.z - e.home.z) < HT.guardRad * 2 + 10),
    mix: JSON.stringify(TUNE.mix), err: ERRORS };`),
  v => clean(v) && v.n === v.want && !v.kinds.widow && !v.kinds.brute && !v.kinds.moth && Object.keys(v.kinds).every(k => k in { roach: 1, ant: 1, spider: 1, spitter: 1, larva: 1, silverfish: 1, centipede: 1, fly: 1 })
    && v.per.length >= 4 && v.per.every(n => n >= 1 && n <= v.most) && v.byLevel && v.near
    && v.mix === JSON.stringify({ roach: [3, 1], ant: [4, 1], larva: [2, 2], silverfish: [2, 2], fly: [2, 3], spider: [2, 3], moth: [1, 4], spitter: [2, 4], centipede: [2, 6], widow: [1, 8], brute: [1, 11] }),
  { seed }));
test('  (over those four deals: spiders and spitters among them, and most of the kinds of the table)', '?mode=campaign&noe', 'null', () => {
  const all = {}; for (const v of mixes) if (v) for (const k in v.kinds) all[k] = (all[k] || 0) + v.kinds[k];
  console.log('      kinds over four deals: ' + JSON.stringify(all));
  return mixes.every(Boolean) && all.spider >= 3 && all.spitter >= 3 && Object.keys(all).length >= 6;
}, { only: '' });

// ================= how many =================
test('the numbers by difficulty in the bungalow: 14 / 18 / 22 loose at the start, low 26 / 34 / 42, fill 40 / 50 / 60, cap 72; a third of the loose ones go about', HUNT, page(`
  const out = {};
  for (const d of ['easy', 'normal', 'hard']) { setDifficulty(d); again(); const ls = loose(); out[d] = Object.assign(counts(), { loose: ls.length, go: ls.filter(e => e.trip).length }); }
  setDifficulty('normal');
  return { out, err: ERRORS };`),
  v => clean(v) && JSON.stringify(['easy', 'normal', 'hard'].map(d => [v.out[d].roamers, v.out[d].low, v.out[d].fill, v.out[d].cap])) === '[[14,26,40,72],[18,34,50,72],[22,42,60,72]]'
    && ['easy', 'normal', 'hard'].every(d => v.out[d].loose === v.out[d].roamers && Math.abs(v.out[d].go - v.out[d].loose / 3) <= 1));

test('emptied, the bungalow fills up to `fill` again (no more), up to the cap when asked for more; of those that came, some go about, the mix\'s spiders and spitters among them, no widow nor stag beetle', HUNT, page(`
  const old = new Set(enemies), filled = refill(4); st(60 * 2); const after = live().length;
  const came = enemies.filter(e => !old.has(e) && !e.dead && !e.maggot && e.type !== 'nest' && !e.home), kinds = count(came), roving = came.filter(e => e.trip).length, fed = came.filter(e => e.food).length;
  const keep = [HT.low, HT.fill, HT.small.low, HT.small.fill]; HT.low = HT.fill = HT.small.low = HT.small.fill = [999, 999, 999];
  st(60 * 3); const capped = live().length;
  [HT.low, HT.fill, HT.small.low, HT.small.fill] = keep;
  return { filled, after, capped, fill: GAME.crowd('fill'), cap: GAME.crowd('cap'), came: came.length, roving, fed, kinds, err: ERRORS };`),
  v => clean(v) && v.filled >= v.fill - 2 && v.filled <= v.fill && v.after <= v.fill && v.capped >= v.cap - 2 && v.capped <= v.cap
    && v.roving >= 2 && v.roving < v.came - v.fed && !v.kinds.widow && !v.kinds.brute && (v.kinds.spider || 0) + (v.kinds.spitter || 0) >= 2);

test('on a phone the old numbers: 10 loose at the start, low 26, fill 38, cap 56 (and back to the new ones without)', HUNT, page(`
  Touch.phone = true; again(); const phone = Object.assign(counts(), { loose: loose().length });
  Touch.phone = false; again(); const desk = counts();
  return { phone, desk, err: ERRORS };`),
  v => clean(v) && v.phone.roamers === 10 && v.phone.loose === 10 && v.phone.low === 26 && v.phone.fill === 38 && v.phone.cap === 56 && v.desk.roamers === 18 && v.desk.cap === 72);

// a small place: its share of the step up by its vents (hunt.full), never below the old numbers and short of the whole house's
const SMALL = page(`
  const f = HT.full, k = Math.max(0, Math.min(1, (L.vents.length - f[0]) / (f[1] - f[0]))), want = {};
  for (const key of ['roamers', 'low', 'fill', 'cap']) { const a = Array.isArray(HT.small[key]) ? HT.small[key][1] : HT.small[key], b = Array.isArray(HT[key]) ? HT[key][1] : HT[key]; want[key] = Math.round(a + (b - a) * k); }
  return { level: LEVELNAME, vents: L.vents.length, k: +k.toFixed(2), have: counts(), want, loose: loose().length, err: ERRORS };`);
const small = v => clean(v) && JSON.stringify(v.have) === JSON.stringify(v.want) && v.k < 1 && v.have.roamers >= 10 && v.have.roamers < 18 && v.have.low >= 26 && v.have.low < 34
  && v.have.fill >= 38 && v.have.fill < 50 && v.have.cap >= 56 && v.have.cap < 72 && v.loose <= v.have.roamers;
test('the den: a small place, a share of the step up only', HUNT + '&level=den', SMALL, small);
test('the kingdom: the same', HUNT + '&level=kingdom', SMALL, small);
test('the farmhouse: a whole house, the full numbers', HUNT + '&level=farmhouse', SMALL, v => clean(v) && v.k === 1 && JSON.stringify(v.have) === '{"roamers":18,"low":34,"fill":50,"cap":72}' && v.loose === 18);

// ================= going about the house =================
test('the places they go to: none in a hollow thing or a secret\'s space, none by the start; each next place within reach, on the same storey or near, and most in another room (in the attic and the crawl space, one room each, the same one will do)', HUNT, page(`
  const P = GAME.game.places, inBox = (q, b) => b && q.x > b[0] && q.y > b[1] && q.z > b[2] && q.x < b[3] && q.y < b[4] && q.z < b[5], tv = HT.travel;
  const shut = P.filter(q => L.huddles.some(h => inBox(q, h.thing)) || L.secrets.some(s => inBox(q, s.box))).length, start = P.filter(q => Math.hypot(q.x - L.spawn.x, q.y - L.spawn.y, q.z - L.spawn.z) < tv.start).length;
  const crawl = loose().filter(e => e.type !== 'fly' && e.type !== 'moth'), bad = [], seen = new Set(); let asked = 0, other = 0;
  for (let i = 0; i < 60; i++) {
    const e = crawl[i % crawl.length], q = GAME.game.trip.next(e); asked++;
    if (!q) continue;
    const m = mid(e), d = Math.hypot(q.x - m[0], q.y - m[1], q.z - m[2]), here = roomOf(m[0], m[1], m[2]);
    if (q.room !== here) other++;
    seen.add(q.room);
    if (d < tv.min || d > tv.max || (GAME.storey(q.y) !== GAME.storey(e.y) && d > tv.climb)) bad.push(e.type + ' ' + Math.round(d));
  }
  return { places: P.length, shut, start, asked, other, rooms: seen.size, bad, err: ERRORS };`),
  v => clean(v) && v.places >= 60 && v.shut === 0 && v.start === 0 && v.other >= v.asked * 0.6 && v.rooms >= 5 && !v.bad.length);

test('a bungalow Hunt left to itself for a minute and a half: those that go about wait out the opening, set out one at a time, and change rooms (or cross the attic or the crawl space)', HUNT, page(`
  const go = loose().filter(e => e.trip), trail = new Map(go.map(e => [e, [roomOf(...mid(e))]])), from = new Map(go.map(e => [e, [e.x, e.y, e.z, 0]])), asks = [];
  const nx = GAME.game.trip.next; GAME.game.trip.next = e => { asks.push(time); return nx(e); };
  let early = 0;
  for (let s = 0; s < 90; s++) {
    st(60);
    if (s < HT.travel.wait - 1) early += go.filter(e => e.ai && e.ai.tg).length;
    for (const e of go) { if (e.dead) continue; const r = roomOf(...mid(e)), t = trail.get(e), f = from.get(e); if (t[t.length - 1] !== r) t.push(r); f[3] = Math.max(f[3], Math.hypot(e.x - f[0], e.y - f[1], e.z - f[2])); }
  }
  let gap = Infinity; for (let i = 1; i < asks.length; i++) gap = Math.min(gap, asks[i] - asks[i - 1]);
  const alive = go.filter(e => !e.dead), rooms = alive.filter(e => trail.get(e).length > 1), moved = alive.filter(e => trail.get(e).length > 1 || from.get(e)[3] >= 150);
  return { go: go.length, alive: alive.length, early, first: asks.length ? +asks[0].toFixed(1) : null, asks: asks.length, gap: +gap.toFixed(2), rooms: rooms.length, moved: moved.length,
    trails: go.map(e => e.type + (e.dead ? ' (dead)' : '') + ' ' + Math.round(from.get(e)[3]) + ' cm: ' + trail.get(e).join(' > ')), err: ERRORS };`),
  v => clean(v) && v.go >= 5 && v.early === 0 && v.first >= 10 && v.asks >= 3 && v.gap >= 0.49 && v.rooms >= 2 && v.moved >= Math.ceil(v.alive / 2));

test('a flyer that goes about moves the place it hovers round, room to room', '?mode=hunt&noe&god&at=60,262,312', page(`
  const trip = Object.assign({}, GAME.game.trip, { from: 0 }), vs = L.vents.filter(v => GAME.storey(v.y) === 1);
  const fs = [vs[3], vs[17]].map(v => { const e = AI.spawn('fly', v.x, v.y + 12, v.z); e.trip = trip; return { e, h0: [e.hx, e.hy, e.hz], rooms: [roomOf(e.x, e.y, e.z)] }; });
  for (let s = 0; s < 60; s++) { st(60); for (const f of fs) { const r = roomOf(...mid(f.e)); if (f.rooms[f.rooms.length - 1] !== r) f.rooms.push(r); } }
  return { far: fs.map(f => Math.round(Math.hypot(f.e.hx - f.h0[0], f.e.hz - f.h0[2]))), rooms: fs.map(f => f.rooms.join(' > ')), err: ERRORS };`),
  v => clean(v) && v.far.some(d => d >= 90) && v.rooms.some(r => r.includes('>')));

test('a noise from where it finds no way to: it gives up looking, and lets the same noise be for a while', '?mode=hunt&noe&god&at=60,262,312', page(`
  const v = L.vents.filter(v => GAME.storey(v.y) === 1)[5], e = AI.spawn('silverfish', v.x, v.y, v.z); st(5);
  const at = [e.x, e.y - 300, e.z], go = Nav.goTo; let asked = 0;
  Nav.goTo = function (b, x, y, z) { if (b === e && y === at[1]) asked++; return go.apply(this, arguments); };
  for (let s = 0; s < 8; s++) { fire('noise', at[0], at[1], at[2], 1); st(120); }
  Nav.goTo = go;
  return { asked, nw: Math.round(e.ai.nw - time), err: ERRORS };`),
  v => clean(v) && v.asked >= 1 && v.asked <= 2 && v.nw > 0);

// ================= tonight's nights =================
test('Ant Night and Moths at the Window change the loose bugs\' table and both sets of numbers; all put back after', HUNT, page(`
  const before = JSON.stringify(HT), night = n => { params.set('tonight', n); again(); };
  night('ants'); const ants = { ant: HT.wander.ant, roamers: HT.roamers.join(), small: HT.small.roamers.join(), fill: HT.fill.join(), smallFill: HT.small.fill.join(), have: counts(), loose: loose().filter(e => e.type === 'ant').length };
  night('moths'); const moths = { fly: HT.wander.fly, moth: TUNE.mix.moth.join() };
  night('none');
  return { ants, moths, same: JSON.stringify(HT) === before, err: ERRORS };`),
  v => clean(v) && v.ants.ant === 12 && v.ants.roamers === '17,22,26' && v.ants.small === '10,12,14' && v.ants.fill === '52,65,78' && v.ants.smallFill === '39,49,60'
    && v.ants.have.roamers === 22 && v.ants.loose >= 6 && v.moths.fly === 6 && v.moths.moth === '5,1' && v.same);

done();
