// Tests for what a kill feels like (js/kills.js: thrown bodies that stay, splats, chips, the marks on the crosshair) and the
// Pin Rifle (js/rifle.js: the shot, pinned kills, the scope).
// Run:  node tools/test-kills.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,kills,rifle,rig,models-,carve';
const { test, done } = require('./harness');
const HUNT = '?mode=hunt&noe&god&all';

// helpers that run inside the page, in front of each test's own code
const PRE = `
Rifle.tune.spread = 0;      // (straight, but for the test of that)
// stand in the hall facing west, level; a bug that stands still that far ahead (its feet on the floor)
var stand = () => { enemies.length = 0; corpses.length = 0; p.x = 576; p.y = 0; p.z = 252; p.vx = p.vy = p.vz = 0; deg(-90, 0); st(2); };
var bug = (type, ahead, y) => spawn(type, 576 - ahead, y || 0, 252, { brain: 'pose', yaw: 0 });
var wall = x => { const b = { x0: x - 10, y0: 0, z0: 230, x1: x, y1: 60, z1: 275, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(b); return b; };
// the rifle in hand, aimed at the middle of a bug (or a point), and one shot; then wait until the next may come
var rifle = () => { p.wi = p.weapons.indexOf('rifle'); st(1); };
var aimAt = q => { const m = q.type ? mid(q) : q, dx = m[0] - p.x, dy = m[1] - (p.y + EYE), dz = m[2] - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
var shot = () => { K.fire = true; st(1); K.fire = false; st(Math.ceil(Rifle.tune.cd * 60) + 1); };
// what the HUD draws: the colors its lines are stroked in, and its fills
var marks = () => strokes().filter(s => s.startsWith('rgba(255,255,255') || s.startsWith('rgba(255,70,50'));
var strokes = (hook) => { const out = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'stroke' ? (() => out.push(t.strokeStyle)) : k === 'fill' ? (() => out.push('fill ' + t.fillStyle)) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire(hook || 'hud', c, 960, 540); return out; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('a kill: the body is thrown away from the player by the blow, slides, stops and lies there two minutes; a splat where it died, chips of shell that come to rest', HUNT, run(`
  stand(); const e = bug('roach', 60); st(2); const x0 = e.x;
  dmgEnemy(e, 12); st(1);
  const c = corpses[0], thrown = { T: c.corpseT, up: !!c.fling && c.fling[1] > 0 };
  st(90); const at1 = c.x; st(60); const at2 = c.x;
  const blobs = Kills.splats[0] || [], chips = Kills.chips;
  st(60 * 100); const still = corpses.includes(c);
  return { thrown, moved: +(x0 - at1).toFixed(1), stopped: at1 === at2, y: c.y, still, blobs: blobs.length, floor: blobs.every(b => Math.abs(b.c[1] - 0.04) < 0.01 && b.h[1] < 0.05),
    chips: chips.length, rest: chips.filter(q => q.rest).length, inside: chips.filter(q => pointSolid(q.x, q.y + 0.05, q.z)).length, under: chips.filter(q => q.y < 0).length, err: ERRORS };`),
  v => clean(v) && v.thrown.T === 120 && v.thrown.up && v.moved > 5 && v.moved < 40 && v.stopped && v.y === 0 && v.still && v.blobs >= 3 && v.floor
    && v.chips >= 5 && v.rest === v.chips && v.inside === 0 && v.under === 0);

test('a light blow throws it a little way, a hard one further; a big bug hardly moves; one thrown at a wall stops at it', HUNT, run(`
  const throwOf = (type, blow, wx) => { stand(); const w = wx && wall(wx); const e = bug(type, 60); st(2); const x0 = e.x; dmgEnemy(e, 1e-9); e.hp = 1e-9; dmgEnemy(e, blow); st(150); if (w) removeBox(w); return { d: +(x0 - e.x).toFixed(1), x: e.x }; };
  const punch = throwOf('roach', 2), pin = throwOf('roach', 12), brute = throwOf('brute', 12), stopped = throwOf('roach', 12, 510);
  return { punch: punch.d, pin: pin.d, brute: brute.d, wall: +stopped.x.toFixed(1), err: ERRORS };`),
  v => clean(v) && v.punch > 1 && v.punch < v.pin && v.brute < v.pin / 2 && v.wall >= 512 && v.wall < 525);

test('the crosshair marks a hit in white for a moment, a kill in red for longer', HUNT, run(`
  stand(); const e = bug('brute', 40); st(2);
  const none = marks().length; dmgEnemy(e, 1); const hit = marks(); st(8); const after = marks().length;
  dmgEnemy(e, 99); const kill = marks(); st(12); const later = marks(); st(10); const gone = marks().length;
  return { none, hit, after, kill, later, gone, err: ERRORS };`),
  v => clean(v) && v.none === 0 && v.hit.length === 1 && v.hit[0].startsWith('rgba(255,255,255') && v.after === 0
    && v.kill.length === 1 && v.kill[0].startsWith('rgba(255,70,50') && v.later.length === 1 && v.gone === 0);

test('past 40 bodies the oldest shrivel away; at most 80 splats and 200 chips are kept; a new game clears them', HUNT, run(`
  stand(); let n = 0;
  for (let i = 0; i < 100; i++) { const e = spawn('ant', 300 + (i % 10) * 8, 0, 200 + (i / 10 | 0) * 8, { brain: 'pose' }); dmgEnemy(e, 9); st(1); }
  st(60); const bodies = corpses.length, splats = Kills.splats.length, chips = Kills.chips.length;
  reset(); st(1);
  return { bodies, splats, chips, after: [corpses.length, Kills.splats.length, Kills.chips.length].join(), err: ERRORS };`),
  v => clean(v) && v.bodies === 40 && v.splats === 80 && v.chips === 200 && v.after === '0,0,0');

test('the Pin Rifle: one pin kills a roach across the room, a brute takes two; key 7 puts it in hand', HUNT, run(`
  stand(); J.w7 = true; st(1); const key7 = p.weapons[p.wi];
  let e = bug('roach', 200); st(2); aimAt(e); shot(); const roach = !!e.dead;
  stand(); rifle(); e = bug('brute', 150); st(2); aimAt(e); shot(); const one = !!e.dead; aimAt(e); shot();
  return { key7, roach, brute: [one, !!e.dead], err: ERRORS };`),
  v => clean(v) && v.key7 === 'rifle' && v.roach && v.brute.join() === 'false,true');

test('from the hip a pin wanders, through the scope it goes where the crosshair is', HUNT, run(`
  Rifle.tune.spread = 0.02;
  const hits = scope => { let n = 0; for (let i = 0; i < 12; i++) { stand(); rifle(); const e = bug('fly', 280, 4); e.vx = e.vy = e.vz = 0; st(1); K.hook = scope; st(scope ? 40 : 1); aimAt(e); shot(); K.hook = false; if (e.dead) n++; } return n; };
  return { hip: hits(false), scoped: hits(true), err: ERRORS };`),
  v => clean(v) && v.scoped === 12 && v.hip < 10);

test('a pinned kill: a bug with a wall close behind it is carried to the wall and left there on its back, the pin through it; with nothing close behind, it falls', HUNT, run(`
  stand(); rifle(); const w = wall(450); let e = bug('roach', 100); st(2); aimAt(e); shot();
  const q = Rifle.pins[Rifle.pins.length - 1], pinned = { yes: !!e.pinned, up: e.up && e.up.join(), x: +e.x.toFixed(2), pin: q && q.bug === e, into: q && q.x < 450 };
  st(60 * 20); const stays = corpses.includes(e) && e.x === pinned.x && e.y > 0;
  removeBox(w);
  stand(); rifle(); e = bug('roach', 100); st(2); aimAt(e); shot(); st(60);
  return { pinned, stays, open: { pinned: !!e.pinned, up: e.up, y: e.y, corpse: corpses.includes(e) }, err: ERRORS };`),
  v => clean(v) && v.pinned.yes && v.pinned.up === '1,0,0' && v.pinned.x > 450 && v.pinned.x < 450.2 && v.pinned.pin && v.pinned.into && v.stays
    && !v.open.pinned && v.open.up === undefined && v.open.y === 0 && v.open.corpse);

test('a pin that hits a wall sticks in it, and makes a sound the bugs hear there; the last 60 stay', HUNT, run(`
  stand(); rifle(); const heard = []; on('noise', (x, y, z, l) => heard.push([Math.round(x), l]));
  aimAt([400, 5, 252]); for (let i = 0; i < 70; i++) shot();
  const q = Rifle.pins[0];
  return { pins: Rifle.pins.length, wall: +q.x.toFixed(1), bug: q.bug, heard: heard.slice(0, 2), err: ERRORS };`),
  v => clean(v) && v.pins === 60 && v.bug === null && v.heard[0][0] === 576 && v.heard[0][1] === 0.45 && v.heard[1][1] === 0.15);

test('the scope: held with the rifle in hand it closes in 4 times and hides the gun, and the hook stays put; let go or another weapon, it comes back out; the toggle setting works it too', HUNT, run(`
  stand(); rifle(); aimAt([400, 5, 252]); p.grapple = true; addBox({ x0: 480, y0: 0, z0: 230, x1: 490, y1: 60, z1: 275, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }); st(1);
  let drawn = 0; const vm = VIEWMODELS.rifle.draw; VIEWMODELS.rifle.draw = c => { drawn++; return vm(c); };
  draw(); const wide = R.cam.tanY, shown = drawn;
  K.hook = true; J.hook = true; st(1); K.hook = true; st(30); draw();
  const z = { zoom: p.zoom, tan: +(wide / R.cam.tanY).toFixed(2), hidden: drawn === shown, hook: p.hook, lens: strokes('lens').filter(s => s.startsWith('fill')).length };
  K.hook = false; st(30); const out = p.zoom;
  K.hook = true; st(30); J.w2 = true; st(30); const away = p.zoom;
  K.hook = false; st(2); K.hook = true; J.hook = true; st(1); const hooked = !!p.hook; K.hook = false; st(2);
  S.hookToggle = true; rifle(); J.hook = true; st(30); const t1 = p.zoom; J.hook = true; st(30); const t2 = p.zoom; S.hookToggle = false;
  return { z, out, away, hooked, toggle: [t1, t2], err: ERRORS };`),
  v => clean(v) && v.z.zoom === 4 && v.z.tan === 4 && v.z.hidden && v.z.hook === null && v.z.lens >= 3 && v.out === 1 && v.away === 1 && v.hooked && v.toggle.join() === '4,1');

test('the rifle is found in the house at a far-off place; bodies, splats, chips and pins all draw', '?mode=hunt&noe&god', run(`
  const l = pickups.filter(k => k.kind === 'rifle' && !k.taken), at = l[0] && L.finds.find(s => s.x === l[0].x && s.z === l[0].z);
  p.weapons.push('rifle'); stand(); rifle(); wall(450); const e = bug('roach', 100); st(2); aimAt(e); shot(); dmgEnemy(bug('spider', 40), 99);
  for (let i = 0; i < 30; i++) { update(1 / 60); draw(); }
  return { rifles: l.length, tier: at && at.tier, bodies: corpses.length, err: ERRORS };`),
  v => clean(v) && v.rifles === 1 && v.tier === 3 && v.bodies === 2);

test('a bug a pin kills goes on squirming, weaker and weaker, then lies still; one the Zapper kills does not', HUNT, run(`
  stand(); rifle(); wall(450); const e = bug('roach', 100); st(2); aimAt(e); shot();
  const S = e.squirm, rs = [], ax = () => e.rig.M[0] + e.rig.M[1] * 2 + e.rig.M[2] * 3;
  while (e.corpse < 2) update(1 / 60);
  const M0 = []; for (let i = 0; i < 30; i++) { update(1 / 60); draw(); M0.push(ax()); }
  for (const t of [3, 6, 10, 14]) { while (e.corpse < t) { update(1 / 60); } draw(); rs.push(+(e.rig.squirm || 0).toFixed(2)); }
  while (e.corpse < S + 1) update(1 / 60);
  const M1 = []; for (let i = 0; i < 30; i++) { update(1 / 60); draw(); M1.push(ax()); }
  stand(); p.wi = p.weapons.indexOf('blaster'); const z = bug('roach', 40); st(2); dmgEnemy(z, 99); st(30); draw();
  const spread = a => Math.max(...a) - Math.min(...a);
  return { S: +S.toFixed(1), pinned: !!e.pinned, rs, moving: +spread(M0).toFixed(3), still: +spread(M1).toFixed(4), zapped: z.squirm === undefined && !(z.rig && z.rig.squirm), err: ERRORS };`),
  v => clean(v) && v.S >= 16 && v.S <= 26 && v.pinned && v.rs.some(r => r > 0.2) && v.rs[3] < v.rs.slice(0, 3).reduce((a, b) => Math.max(a, b), 0) && v.moving > 0.02 && v.still === 0 && v.zapped);

done();
