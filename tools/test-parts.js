// Tests for the scavenger hunt (js/parts.js): five parts dealt in all five of the Hunt's places, each where he can stand and take it; the thimble by
// the cat or in a hollow, the clip on the stalker (dropped where he can get it), the candle in a nest; what each gives; no win without all of it; the
// way home, a death on it, the lift-off; all of it gone in the next game, and with ?parts=off.
// Run:  node tools/test-parts.js
'use strict';
const { test, done } = require('./harness');
const clean = v => v.err && !v.err.length, W = '&parts=on&god&stalker=mother', ALL = ['house', 'farmhouse', 'den', 'kingdom', 'workshop'];
const PRE = `const Q = Parts.list, V = Parts.place, settle = () => { state = 'play'; for (let i = 0; i < 900 && Q0().thimble.pending; i++) st(1); st(2); }, Q0 = () => Parts.list;
  const kill = e => { Hit.by = null; e.hp = 0; e.dead = true; GAME.onKill(e); }, nestsGone = () => { for (const e of enemies.slice()) if (e.type === 'nest' && !e.dead) { kill(e); st(2); } };
  const go = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.cling = null; p.hook = null; };
  const grab = k => { const q = Parts.list[k].pick; if (!q) return false; go(q.x, q.y - 2.9, q.z); st(3); return Parts.list[k].got; };
  const bugsOff = () => { for (const e of enemies.slice()) if (e.type !== 'nest' && !e.prowler) e.dead = true; st(1); };`;
const run = b => `(() => { ${PRE} settle(); ${b} })()`;

// every place, over many deals: the floor under each part, room for him there, and no two in one spot
for (const l of ALL) test('dealt where he can get at them, 10 games: ' + l, '?mode=hunt&level=' + l + W + '&cat=on&dark=on&huddles=deal', run(`
  const bad = [], hows = {}; let t = 0; performance.now = () => t * 7.31;
  for (let n = 0; n < 10; n++) {
    t = n + 1; reset(); settle();
    const L5 = Parts.kinds.map(k => Parts.list[k]);
    for (const k of Parts.kinds) {
      const q = Parts.list[k]; hows[k + ' ' + q.how] = (hows[k + ' ' + q.how] || 0) + 1;
      if (!q.pick) { if (!(q.on && enemies.includes(q.on))) bad.push(n + k + ' nowhere'); continue; }
      const a = q.pick, f = V.floor(a.x, a.y, a.z); if (L.finds.some(s => s.x === a.x && s.y === a.y && s.z === a.z)) continue; if (f === null || a.y - f > 9 || a.y - f < 1) bad.push(n + ' ' + k + ' ' + q.how + ' ' + [a.x, a.y, a.z].map(Math.round) + ' floor ' + f);
      for (const o of L5) if (o !== q && o.pick && Math.hypot(o.pick.x - a.x, o.pick.y - a.y, o.pick.z - a.z) < 6) bad.push(n + ' two in one place');
      if (!Parts.clue(k)) bad.push('no clue');
    }
    if (Parts.ship.bare) bad.push('no room for the ship');
  }
  return { bad, hows, err: ERRORS };`), v => clean(v) && !v.bad.length && (l === 'house' || l === 'farmhouse' ? v.hows['thimble cat'] === 10 : v.hows['thimble huddle'] === 10) && v.hows['clip bug'] === 10 && v.hows['candle nest'] === 10);

test('each one found gives its thing, 300 points and a card, and he keeps them through a death', '?mode=hunt&level=house&parts=on&stalker=off&noe', run(`
  const m = p.maxhp, f = p.maxFuel; p.weapons.push('blaster'); p.ammo.blaster = 1; GAME.game.pts = 0; const got = Parts.kinds.map(k => grab(k));
  const v = { got, hearts: p.maxhp - m, fuel: p.maxFuel / f, cell: p.cell, ammo: p.ammo.blaster, max: Ammo.tune.guns.blaster.max, pts: GAME.game.pts, cards: Toast.cards.length };
  p.inv = 0; hurt(99, p.x + 5, p.z); st(5); v.after = Parts.kinds.filter(k => Parts.list[k].got).length; v.hp = p.hp; v.maxhp = p.maxhp - m; v.phase = Parts.phase;
  reset(); v.next = [p.maxhp - m, p.maxFuel / f, p.cell, Parts.kinds.filter(k => Parts.list[k].got).length]; v.err = ERRORS; return v;`),
  v => clean(v) && v.got.every(Boolean) && v.hearts === 1 && v.fuel === 1.5 && v.cell === 2 && v.ammo === v.max && v.pts === 1500 && v.after === 5 && v.maxhp === 1 && v.phase === 'seek' && v.next.join() === '0,1,,0');
test('the flashlight lasts twice as long with the button battery', '?mode=hunt&level=den&parts=on&stalker=off&noe&dark=on', run(`
  p.torch = true; p.batt = 1; st(600); const a = 1 - p.batt; grab('battery'); p.torch = true; p.batt = 1; st(600); return { a, b: 1 - p.batt, err: ERRORS };`), v => clean(v) && v.a > 0.04 && Math.abs(v.a / v.b - 2) < 0.02);
test('no stalker wanted by the menu: the scavenger hunt puts one in, with the clip on it; ?stalker=off lays the clip down', '?mode=hunt&level=house&parts=on', run(`
  return { loose: S.loose, bug: !!Prowler.bug, how: Parts.list.clip.how, err: ERRORS };`), v => clean(v) && !v.loose && v.bug && v.how === 'bug');
for (const l of ALL) test('driven off, wherever it is, the stalker drops the clip where he can stand: ' + l, '?mode=hunt&level=' + l + W, run(`
  const bad = []; let hung = 0;
  for (let n = 0; n < 6; n++) {
    reset(); settle(); bugsOff(); const e = Prowler.bug, s = [L.spawn].concat(L.finds.filter(f => f.foot))[n % 5];
    go(s.x, n % 5 ? s.y - 2.9 : s.y, s.z); st(60 + n * 97 % 300);
    e.struck = null; e.hp -= 0; for (let i = 0; i < 400 && Parts.list.clip.pending; i++) dmgEnemy(e, 3);
    st(2); const q = Parts.list.clip; if (q.got) continue; if (q.how !== 'loose' || !q.pick) { bad.push(n + ' not dropped ' + q.how); continue; }
    const f = V.floor(q.pick.x, q.pick.y, q.pick.z); if (f === null || Math.abs(q.pick.y - f - 3) > 0.6) bad.push(n + ' no floor');
    if (!grab('clip')) bad.push(n + ' not taken');
  }
  return { bad, err: ERRORS };`), v => clean(v) && !v.bad.length);
test('it drops it too when it dies or is gone some other way', '?mode=hunt&level=house' + W, run(`
  Prowler.bug.dead = true; st(3); return { how: Parts.list.clip.how, pick: !!Parts.list.clip.pick, err: ERRORS };`), v => clean(v) && v.how === 'loose' && v.pick);
test('the candle comes out when its nest is destroyed, and not before; left lying three minutes it is dragged off to somewhere on foot', '?mode=hunt&level=farmhouse&parts=on&god&stalker=off', run(`
  bugsOff(); const q = Parts.list.candle, e = q.on, a = !!q.pick, w = L.finds.filter(f => f.foot).sort((u, v) => Math.hypot(v.x - L.spawn.x, v.z - L.spawn.z) - Math.hypot(u.x - L.spawn.x, u.z - L.spawn.z))[0]; go(w.x, w.y - 2.9, w.z); st(40); kill(e); st(2); const b = q.how; q.t = 179; go(L.spawn.x, L.spawn.y, L.spawn.z); st(90);
  const s = q.pick; return { a, b, how: q.how, foot: L.finds.some(f => f.foot && Math.hypot(f.x - s.x, f.y - s.y, f.z - s.z) < 1), pins: Blueprint.pins.flatMap(f => f() || []).map(m => m.text), err: ERRORS };`),
  v => clean(v) && !v.a && v.b === 'loose' && v.how === 'drag' && v.foot && v.pins.includes('BOOSTER') && v.pins.includes('YOUR SHIP'));
test('the aerial marks the room of the nearest nest, and the next one when that is gone', '?mode=hunt&level=house&parts=on&god&stalker=off', run(`
  bugsOff(); const pin = () => Blueprint.pins.flatMap(f => f() || []).map(m => m.text).filter(t => /NEST/.test(t)); const a = pin(); grab('clip'); const b = pin(), n = enemies.filter(e => e.type === 'nest').sort((u, v) => Math.hypot(u.x - p.x, u.y - p.y, u.z - p.z) - Math.hypot(v.x - p.x, v.y - p.y, v.z - p.z));
  kill(n[0]); st(1); const c = pin(); nestsGone(); return { a, b, c, d: pin(), err: ERRORS };`), v => clean(v) && !v.a.length && v.b.length === 1 && v.c.length === 1 && v.d.length === 0);
test('taking the thimble turns the cat\'s ear; it stays in the bed when she goes', '?mode=hunt&level=house&parts=on&god&stalker=off&noe&cat=on', run(`
  const q = Parts.list.thimble.pick, d = Math.hypot(q.x - Cat.x, q.y - Cat.y, q.z - Cat.z), at = [q.x, q.y, q.z].join(); Cat.wake = 0; p.creep = true; { const l = Math.hypot(q.x - Cat.x, q.z - Cat.z) || 1; go(q.x + (q.x - Cat.x) / l * 6, q.y - 2.9, q.z + (q.z - Cat.z) / l * 6); } st(2); const s = Parts.list.thimble.got ? Cat.stage() : 'not taken';
  reset(); settle(); const r = Parts.list.thimble.pick, b = [r.x, r.y, r.z].join(); Cat.wake = 1; Cat.stir(true); st(900); return { d, s, moved: [Cat.x, Cat.y, Cat.z].join() !== at, still: [r.x, r.y, r.z].join() === b && Parts.list.thimble.pick === r, err: ERRORS };`),
  v => clean(v) && v.d < 14 && v.s === 1 && v.still);

test('no win on the last nest while a part is missing: the house goes on; then all of it, and he has to run', '?mode=hunt&level=house&parts=on&god&stalker=off&pace=on', run(`
  bugsOff(); nestsGone(); st(30); const a = state, t = msg && msg.title; bugsOff(); st(60 * 40); const more = enemies.filter(e => !e.dead && e.type !== 'nest' && !e.maggot).length;
  for (const k of Parts.kinds) { st(2); grab(k); } go(L.finds.find(f => f.foot && Math.hypot(f.x - L.spawn.x, f.z - L.spawn.z) > 200).x, 0, 0); const f = L.finds.find(f => f.foot && Math.hypot(f.x - L.spawn.x, f.z - L.spawn.z) > 200); go(f.x, f.y - 2.9, f.z);
  const b = state, phase0 = Parts.phase; st(100); return { a, t, more, b, phase0, phase: Parts.phase, busy: Parts.busy(), err: ERRORS };`),
  v => clean(v) && v.a === 'play' && v.t === 'THE NESTS ARE GONE' && v.more >= 5 && v.b === 'play' && v.phase === 'home');
test('the parts first, then the last nest: the same', '?mode=hunt&level=den&parts=on&god&stalker=off&megaroach=off', run(`
  bugsOff(); for (const k of Parts.kinds) if (k !== 'candle') grab(k); const a = Parts.phase; kill(Parts.list.candle.on); st(2); grab('candle'); const b = Parts.phase; if (window.Megaroach) Megaroach.armed = false; nestsGone();
  const f = L.finds.find(f => f.foot && Math.hypot(f.x - L.spawn.x, f.z - L.spawn.z) > 200); go(f.x, f.y - 2.9, f.z); st(100); return { a, b, c: Parts.phase, st: state, err: ERRORS };`), v => clean(v) && v.a === 'seek' && v.b === 'seek' && v.c === 'home' && v.st === 'play');
test('the end fight of the den comes first: no run for the ship while the Megaroach lives', '?mode=hunt&level=den&parts=on&god', run(`
  bugsOff(); dmgEnemy(Prowler.bug, 999); st(2); kill(Parts.list.candle.on); st(2); for (const k of Parts.kinds) grab(k); const n = Parts.kinds.filter(k => Parts.list[k].got).length; nestsGone(); st(240);
  const a = Parts.phase, held = Megaroach.held(); Megaroach.doneT = time - 10; go(300, 0, 200); st(100); return { n, a, held, b: Parts.phase, err: ERRORS };`), v => clean(v) && v.n === 5 && v.a === 'seek' && v.held && v.b === 'home');
const HOME = `bugsOff(); for (const k of Parts.kinds) { if (k === 'candle' && Parts.list.candle.on) { kill(Parts.list.candle.on); st(2); } grab(k); } nestsGone(); const f = L.finds.filter(f => f.foot).sort((a, b) => Math.hypot(b.x - L.spawn.x, b.z - L.spawn.z) - Math.hypot(a.x - L.spawn.x, a.z - L.spawn.z))[0]; go(f.x, f.y - 2.9, f.z); st(150);`;
test('on the way home they come out after him, and the cat is up', '?mode=hunt&level=house&parts=on&god&stalker=off&cat=on', run(`${HOME}
  const a = Parts.phase, up = Cat.hunting(); st(60 * 25); return { a, up, keen: enemies.filter(e => !e.dead && e.ai && e.ai.keen).length, err: ERRORS };`), v => clean(v) && v.a === 'home' && v.up && v.keen >= 4);
test('a death on the way home puts him back where the run began, not by the ship', '?mode=hunt&level=house&parts=on&stalker=off', run(`${HOME}
  p.inv = 0; const s = Parts.ship; go(L.spawn.x + 30, 0, L.spawn.z); p.inv = 0; hurt(999, p.x + 5, p.z); st(2); return { a: Parts.phase, d: Math.hypot(p.x - f.x, p.z - f.z), ship: Math.hypot(p.x - s.x, p.z - s.z), err: ERRORS };`), v => clean(v) && v.a === 'home' && v.d < 40 && v.ship > 100);
test('squished with a gun on him where the run began: not back beside his things, nor by the ship', '?mode=hunt&level=house&parts=on&stalker=off', run(`${HOME}
  const s = Parts.ship; p.weapons.push('blaster'); p.ammo.blaster = 5; p.inv = 0; hurt(999, p.x + 5, p.z); st(2); const r = Remains.list[0]; return { a: Parts.phase, things: Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z), ship: Math.hypot(p.x - s.x, p.z - s.z), gun: p.weapons.includes('blaster'), err: ERRORS };`),
  v => clean(v) && v.a === 'home' && v.things > 190 && v.ship > 190 && !v.gun);
test('what a death says: the nests, the parts still missing, or the ship', '?mode=hunt&level=house&parts=on&stalker=off', run(`
  const die = () => { p.weapons = p.weapons.filter(w => Remains.tune.keep.includes(w)); for (const k in p.ammo) p.ammo[k] = 0; p.glue = 0; msg = null; GAME.onDeath(); return JSON.stringify(msg); };
  const a = die(); nestsGone(); st(2); const b = die(); for (const k of Parts.kinds) { st(2); grab(k); } Parts.go(); const c = die(); return { a, b, c, phase: Parts.phase, err: ERRORS };`),
  v => clean(v) && /nests are still/.test(v.a) && /in pieces/.test(v.b) && /Run for it/.test(v.c) && v.phase === 'home');
test('the run home puts the house\'s pace at quiet, whatever it was', '?mode=hunt&level=house&parts=on&god&stalker=off&pace=on', run(`
  Pace.mode = 'rest'; Pace.t = 99; ${HOME} return { a: Parts.phase, m: Pace.mode, err: ERRORS };`), v => clean(v) && v.a === 'home' && v.m === 'quiet');
test('the candle with no gun says so', '?mode=hunt&level=house&parts=on&god&stalker=off', run(`
  bugsOff(); p.weapons = p.weapons.filter(w => !Ammo.tune.guns[w]); kill(Parts.list.candle.on); st(2); grab('candle'); return { got: Parts.list.candle.got, said: JSON.stringify([msg, Toast.cards]), err: ERRORS };`), v => clean(v) && v.got && /no gun/.test(v.said));
for (const l of ALL) test('at the ship: locked, the parts go on, it goes up, and the Hunt is won: ' + l, '?mode=hunt&level=' + l + '&parts=on&stalker=off&noe', run(`
  for (const k of Parts.kinds) grab(k); Parts.go(); const s = Parts.ship; go(s.x + 9, s.y, s.z); st(2); const a = Parts.phase; K.w = true; p.inv = 0; stDraw(60); hurt(5, 0, 0); const hp = p.hp === p.maxhp; stDraw(200); const up = s.up, b = state; stDraw(90); K.w = false;
  const c = state, text = GAME.text('win')[0]; reset(); return { a, hp, up, b, c, text, lifting: Parts.lifting, next: Parts.phase, err: ERRORS };`),
  v => clean(v) && v.a === 'lift' && v.hp && v.up > 20 && v.b === 'play' && v.c === 'win' && /flew home/.test(v.text) && !v.lifting && v.next === 'seek');
test('a press skips to the end of it', '?mode=hunt&level=house&parts=on&stalker=off&noe', run(`Parts.go(); const s = Parts.ship; go(s.x + 9, s.y, s.z); st(70); J.jump = true; st(45); return { s: state, err: ERRORS };`), v => clean(v) && v.s === 'win');
test('he cannot walk through the ship', '?mode=hunt&level=house&parts=on&stalker=off&noe', run(`const s = Parts.ship; go(s.x, s.y, s.z + 20); p.yaw = 0; K.w = true; let m = 99; for (let i = 0; i < 90; i++) { st(1); m = Math.min(m, Math.hypot(p.x - s.x, p.z - s.z)); } K.w = false; return { m, err: ERRORS };`), v => clean(v) && v.m > 3.5);
test('?parts=off, the Campaign and the Deathmatch: none of it, and the last nest wins', '?mode=hunt&level=house&parts=off&god', run0(`
  const on = Parts.on, bug = !!Prowler.bug, n = pickups.filter(k => k.part).length; for (const e of enemies.slice()) if (e.type === 'nest') { e.dead = true; GAME.onKill(e); } st(2); return { on, bug, n, st: state, words: Parts.words('pause'), err: ERRORS };`), v => clean(v) && !v.on && !v.bug && !v.n && v.st === 'win' && v.words === '');
test('not in the Campaign', '?mode=campaign&parts=on', run0(`return { on: Parts.on, err: ERRORS };`), v => clean(v) && !v.on);
test('it draws, with the map up, on every part\'s place and on the phone\'s small screen', '?mode=hunt&level=house' + W + '&cat=on', run(`
  for (const k of Parts.kinds) { const q = Parts.list[k], a = q.pick || q.on; go(a.x, a.y, a.z + 12); p.yaw = 0; stDraw(3); } Blueprint.open = true; stDraw(3); return { err: ERRORS };`), clean);
test('the clues fit on the screen, wide or low, and clear of the map where there is room', '?mode=hunt&level=house&parts=on&god&stalker=off&noe', run(`
  const c = new Proxy(function () {}, { get: (t, k) => k === 'measureText' ? s => ({ width: s.length * 7.2 }) : k in t ? t[k] : () => ({}), set: () => true }); S.diff = 'easy'; Blueprint.open = true; msg = null;
  const r = [[1280, 720], [844, 390], [1920, 1080], [667, 375]].map(([w, h]) => { fire('hud', c, w, h); const q = Parts.panel; return { w, tall: q[2] <= 300, in: q[1] >= 0 && q[1] + q[3] <= h && q[0] + q[2] <= w, clear: q[0] + q[2] <= Blueprint.left(w, h) }; }); return { r, err: ERRORS };`),
  v => clean(v) && v.r.every(q => q.in) && v.r[0].tall && v.r[0].clear && v.r[2].clear && !v.r[1].tall);
function run0(b) { return `(() => { st(3); ${b} })()`; }
done();
