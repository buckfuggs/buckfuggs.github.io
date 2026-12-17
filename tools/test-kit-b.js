// Tests for Canned Air (js/canair.js: the cold spray, frozen bugs, shattering them) and the Hand Vac (js/vacuum.js: the pull,
// the hopper, the burst), and their models (js/models-kit-b.js). 12-17.
// Run:  node tools/test-kit-b.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,kills,ammo,rig,models-,canair,vacuum,traps,tape';
const { test, done } = require('./harness');
const FIND = '?mode=hunt&noe&god', ALL = '?mode=hunt&noe&god&all';

// helpers that run inside the page, in front of each test's own code
const PRE = `
// stand in the hall facing west, level; a bug that stands still that far ahead (its feet on the floor, or y up)
var stand = () => { enemies.length = 0; corpses.length = 0; Kills.splats.length = 0; Kills.chips.length = 0; p.x = 576; p.y = 0; p.z = 252; p.vx = p.vy = p.vz = 0; deg(-90, 0); st(2); };
var bug = (type, ahead, y, o) => spawn(type, 576 - ahead, y || 0, 252, Object.assign({ brain: 'pose', yaw: 0 }, o));
var wall = x => { const b = { x0: x - 10, y0: 0, z0: 230, x1: x, y1: 60, z1: 275, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(b); return b; };
var aimAt = q => { const m = q.type ? mid(q) : q, dx = m[0] - p.x, dy = m[1] - (p.y + EYE), dz = m[2] - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
var hold = k => { p.wi = p.weapons.indexOf(k); };
var gun = (k, n) => { if (!p.weapons.includes(k)) p.weapons.push(k); if (n !== undefined) p.ammo[k] = n; hold(k); };
var hudText = () => { const out = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'fillText' ? (s => out.push(String(s))) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540); return out; };
// hold the trigger n frames (or until done() says so), then let go and run one frame more: how many frames it was held
var spray = (n, done) => { K.fire = true; let i = 0; for (; i < n && !(done && done()); i++) st(1); K.fire = false; st(1); return i; };
// the same, still holding it after (the Hand Vac fires its load when the trigger is let go)
var suck = (n, done) => { K.fire = true; let i = 0; for (; i < n && !(done && done()); i++) st(1); return i; };
var A = CanAir.tune, V = Vacuum.tune;
var holdFor = e => clamp(A.time[0] - Math.max(0, e.r - 2) * A.time[1], A.time[2], A.time[0]);
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

// ================= Canned Air =================
for (const seed of [1, 7]) test('Canned Air (seed ' + seed + '): held on a roach 20 cm off it freezes it, using T.use of air a second; frozen it stays put and cannot bite; it thaws after its time with its own brain back', ALL, run(`
  stand(); const e = bug('roach', 20); gun('air', 300); aimAt(e);
  const frames = spray(180, () => e.ice), used = 300 - p.ammo.air;
  const at = [e.x, e.y, e.z], frozen = { brain: e.brain, noTouch: e.noTouch, ice: !!e.ice, t: e.ice && +e.ice.t.toFixed(2) };
  p.x = e.x + 4; st(60); const bit = p.hp;                        // (standing on it: a frozen bug does not bite)
  const still = Math.hypot(e.x - at[0], e.y - at[1], e.z - at[2]), during = e.brain;
  p.x = 576; st(Math.ceil(holdFor(e) * 60) - 60 + 5);
  return { frames, used, frozen, still, during, hp: [bit, p.maxhp], after: { brain: e.brain, ice: e.ice, noTouch: !!e.noTouch }, err: ERRORS };`),
  v => clean(v) && v.frames > 20 && v.frames < 90 && v.used >= v.frames / 60 * 10 - 1 && v.used <= v.frames / 60 * 10 + 2 && v.frozen.brain === 'frozen' && v.frozen.noTouch && v.frozen.t > 5.5
    && v.still === 0 && v.during === 'frozen' && v.hp[0] === v.hp[1] && v.after.brain === 'pose' && v.after.ice === null, { seed });

test('Canned Air: a bug frozen on a wall stays stuck there; a frozen fly drops to the floor, and flies again when it thaws', ALL, run(`
  stand(); wall(540);
  const w = bug('roach', 36, 10, { up: [1, 0, 0] }), f = bug('fly', 20, 14);
  CanAir.freeze(w); CanAir.freeze(f); const w0 = [w.x, w.y, w.z];
  st(90);
  const wallHeld = Math.hypot(w.x - w0[0], w.y - w0[1], w.z - w0[2]), fly = { y: +f.y.toFixed(2), fell: f.ice.fell, brain: f.brain };
  st(Math.ceil(holdFor(f) * 60));
  return { wallHeld, up: w.up.join(), fly, after: f.brain, err: ERRORS };`),
  v => clean(v) && v.wallHeld === 0 && v.up === '1,0,0' && v.fly.y < 0.5 && v.fly.fell && v.fly.brain === 'frozen' && v.after === 'pose');

test('Canned Air: big ones thaw sooner: a stag beetle frozen for under half as long as an ant', ALL, run(`
  stand(); const a = bug('ant', 20), b = bug('brute', 40, 0, { brain: 'pose' });
  CanAir.freeze(a); CanAir.freeze(b);
  let ta = 0, tb = 0; for (let i = 1; i < 60 * 10; i++) { st(1); if (!ta && !a.ice) ta = i; if (!tb && !b.ice) tb = i; }
  return { ta, tb, err: ERRORS };`),
  v => clean(v) && v.ta > 60 * 7 && v.tb > 60 * 2 && v.tb < v.ta / 2);

test('Canned Air: never frozen: a prowler (bug.prowler), the roach queen, a bug coming out of a wall; the spray costs air all the same', ALL, run(`
  stand(); const a = bug('roach', 15, 0, { prowler: true }), q = bug('queen', 40), c = bug('roach', 18, 0, { emerging: 1 });
  gun('air', 300); aimAt(a); spray(120);
  return { ice: [a, q, c].map(e => !!e.ice).join(), frost: [a, q, c].map(e => e.frost || 0).join(), used: 300 - p.ammo.air, err: ERRORS };`),
  v => clean(v) && v.ice === 'false,false,false' && v.frost === '0,0,0' && v.used >= 19 && v.used <= 22);

test('Canned Air: an empty can sprays nothing; a can running dry clicks and puts another gun in hand', ALL, run(`
  stand(); const e = bug('roach', 15); gun('air', 0); aimAt(e); spray(30);
  const empty = { frost: e.frost || 0, ice: !!e.ice, held: p.weapons[p.wi] };
  gun('air', 3); aimAt(e); spray(60);
  return { empty, left: p.ammo.air, held: p.weapons[p.wi], err: ERRORS };`),
  v => clean(v) && v.empty.frost === 0 && !v.empty.ice && v.empty.held !== 'air' && v.left === 0 && v.held !== 'air');

test('Canned Air: a frozen bug shatters at a punch (two hp of the four a roach has): dead at once, no body, no splat, no shell chips; ice chips that melt; a kill in the Hunt tally', ALL, run(`
  stand(); const e = bug('roach', 7); CanAir.freeze(e); hold('hands'); aimAt(e);
  K.fire = true; st(1); K.fire = false; st(1);
  const out = { dead: e.dead, hp: e.hp, body: corpses.includes(e), splats: Kills.splats.length, shell: Kills.chips.length, ice: CanAir.chips.length, kills: GAME.game.kills.roach || 0 };
  st(60 * 5);
  return { out, melted: CanAir.chips.length, err: ERRORS };`),
  v => clean(v) && v.out.dead && v.out.hp <= 0 && !v.out.body && v.out.splats === 0 && v.out.shell === 0 && v.out.ice >= 8 && v.out.kills === 1 && v.melted === 0);

test('Canned Air: shot or stomped frozen, it shatters too; unfrozen, a punch does not kill a roach', ALL, run(`
  stand(); const a = bug('roach', 40), b = bug('roach', 60, 0, { yaw: 0 });
  CanAir.freeze(a); gun('blaster', 200); aimAt(a); spray(20);
  const shot = { dead: !!a.dead, body: corpses.includes(a) };
  CanAir.freeze(b); p.x = b.x; p.y = b.y + 9; p.vy = -60; st(30);
  const stomped = { dead: !!b.dead, body: corpses.includes(b) };
  p.x = 576; p.y = 0; st(30); const c = bug('roach', 7); hold('hands'); aimAt(c); K.fire = true; st(1); K.fire = false; st(1);
  return { shot, stomped, plain: { dead: c.dead, hp: c.hp }, err: ERRORS };`),
  v => clean(v) && v.shot.dead && !v.shot.body && v.stomped.dead && !v.stomped.body && !v.plain.dead && v.plain.hp > 0);

test('Canned Air: a frozen nest does not shatter: a punch only hurts it, and it stays frozen', ALL, run(`
  stand(); const n = bug('nest', 8); CanAir.freeze(n); const hp = n.hp; hold('hands'); aimAt(n);
  K.fire = true; st(1); K.fire = false; st(1);
  return { dead: n.dead, lost: hp - n.hp, brain: n.brain, ice: !!n.ice, err: ERRORS };`),
  v => clean(v) && !v.dead && v.lost > 0 && v.brain === 'frozen' && v.ice);

test('Canned Air and glue boards: a bug frozen on a board thaws stuck to it; one glued and then frozen is glued still when it thaws', ALL, run(`
  stand();
  const a = bug('roach', 30, 0, { tear: 1e9 }), b = bug('roach', 60, 0, { tear: 1e9 });
  CanAir.freeze(a);
  for (const e of [a, b]) Traps.boards.push({ x: e.x, y: 0, z: e.z, yaw: 0, held: [], spent: false });
  st(10); const b0 = b.brain; CanAir.freeze(b); st(10);
  const under = { a: [a.brain, a.ice && a.ice.brain, a.brain0], b: [b0, b.brain, b.ice && b.ice.brain] };
  st(Math.ceil(holdFor(a) * 60) + 5);
  return { under, after: [a.brain, !!a.glued, a.brain0, b.brain, !!b.glued, b.brain0], err: ERRORS };`),
  v => clean(v) && v.under.a.join() === 'frozen,glued,pose' && v.under.b.join() === 'glued,frozen,glued' && v.after.join() === 'glued,true,pose,glued,true,pose');

// ================= the Hand Vac =================
for (const seed of [1, 7]) test('Hand Vac (seed ' + seed + '): held on three ants it pulls them into the hopper: gone from the game, no body, no splat; the count where the ammo count is', ALL, run(`
  stand(); const ants = [15, 28, 40].map((d, i) => bug('ant', d, 0, { z: 252 + (i - 1) * 3 })); for (const e of ants) e.z = 252 + (ants.indexOf(e) - 1) * 3;
  gun('vacuum'); deg(-90, -10);
  const t = suck(180, () => Vacuum.load.length === 3); st(2);
  const hud = hudText();
  return { t, load: Vacuum.load.length, left: enemies.filter(e => e.type === 'ant').length, bodies: corpses.length, splats: Kills.splats.length, hud: hud.includes('3 / 12'), err: ERRORS };`),
  v => clean(v) && v.t < 150 && v.load === 3 && v.left === 0 && v.bodies === 0 && v.splats === 0 && v.hud, { seed });

test('Hand Vac: its whine is one held sound, asked for all the time the trigger is held and let go with it, not a stretch played over and over (which stuttered)', ALL, run(`
  stand(); const calls = [], h0 = Snd.hold, u0 = Snd.ui;
  Snd.hold = (n, v) => { calls.push(n + ':' + v); }; Snd.ui = (n, ...a) => { if (n === 'vacuum') calls.push('ui'); return u0(n, ...a); };
  let on, off;
  let away;
  try { gun('vacuum'); deg(-90, -10); suck(60); on = calls.slice(); K.fire = false; st(5); off = calls.slice(on.length);
    const n = calls.length; suck(20); hold('hands'); st(2); away = calls.slice(n).filter(c => c === 'vacuum:0').length; K.fire = false; st(1); }      // (put away with the trigger held: let go of then too)
  finally { Snd.hold = h0; Snd.ui = u0; }
  return { first: on[0], on: on.length, held: on.every(c => c.startsWith('vacuum:') && +c.split(':')[1] > 0), off: off.join(' '), away, err: ERRORS };`),
  v => clean(v) && v.first && v.on >= 9 && v.on <= 11 && v.held && v.off === 'vacuum:0' && v.away === 1);

test('Hand Vac: it does not take a spider, a nest, a bug on a glue board or a frozen one', ALL, run(`
  stand(); const s = bug('spider', 20), n = bug('nest', 32), g = bug('roach', 44, 0, { tear: 1e9 }), f = bug('roach', 12, 0, { z: 255 }); f.z = 255;
  Traps.boards.push({ x: g.x, y: 0, z: g.z, yaw: 0, held: [], spent: false }); st(5); CanAir.freeze(f);
  const at = [s, n, g, f].map(e => [e.x, e.y, e.z].join());
  gun('vacuum'); deg(-90, -8); spray(120);
  return { load: Vacuum.load.length, moved: [s, n, g, f].filter((e, i) => [e.x, e.y, e.z].join() !== at[i]).length, alive: [s, n, g, f].filter(e => !e.dead).length, err: ERRORS };`),
  v => clean(v) && v.load === 0 && v.moved === 0 && v.alive === 4);

test('Hand Vac: the hopper holds twelve: the rest are left lying, and the count says FULL', ALL, run(`
  stand(); for (let i = 0; i < 15; i++) bug('ant', 14 + i * 2.5, 0, { z: 252 + (i % 3 - 1) * 2 }).z = 252 + (i % 3 - 1) * 2;
  gun('vacuum'); deg(-90, -10); suck(300);
  const hud = hudText(), ants = enemies.filter(e => e.type === 'ant');
  return { load: Vacuum.load.length, left: ants.length, free: ants.filter(e => e.brain === 'pose').length, full: hud.some(s => s.includes('FULL')), err: ERRORS };`),
  v => clean(v) && v.load === 12 && v.left === 3 && v.free === 3 && v.full);

test('Hand Vac: let go, and the load bursts out: bodies fly ahead, the first bug met takes the hit, they come to lie on the floor; each a kill', ALL, run(`
  stand(); const ants = [15, 20].map(d => bug('ant', d)); const r = bug('spider', 55); wall(500);      // (a spider: too big to be pulled in itself)
  gun('vacuum'); deg(-90, -10); suck(120, () => Vacuum.load.length === 2);
  const load = Vacuum.load.length; deg(-90, -6); st(1);
  const hp0 = r.hp, kills0 = GAME.game.kills.ant || 0; K.fire = false; st(1);
  const flying = Vacuum.flying.length, kick = p.fireCd > 0.1, kills = (GAME.game.kills.ant || 0) - kills0;
  st(90);
  const lying = corpses.filter(c => c.type === 'ant');
  return { load, flying, kick, kills, hit: hp0 - (r.dead ? 0 : r.hp), each: Vacuum.tune.hit, lying: lying.length, onFloor: lying.every(c => c.y < 1 && !c.pinned && !c.vf), err: ERRORS };`),
  v => clean(v) && v.load === 2 && v.flying === 2 && v.kick && v.kills === 2 && v.hit >= v.each && v.lying === 2 && v.onFloor);

test('Hand Vac: a bug being pulled, let go of, drops to the floor and has its own brain back; nothing bursts from an empty hopper', ALL, run(`
  stand(); const e = bug('roach', 55); gun('vacuum'); deg(-90, -6);
  suck(20); const was = e.brain; K.fire = false; st(90);
  return { was, brain: e.brain, vac: e.vac, y: +e.y.toFixed(2), dead: e.dead, load: Vacuum.load.length, bodies: corpses.length, kick: p.fireCd > 0.1, err: ERRORS };`),
  v => clean(v) && v.was === 'sucked' && v.brain === 'pose' && v.vac === null && v.y < 0.5 && !v.dead && v.load === 0 && v.bodies === 0 && !v.kick);

test('Hand Vac: it whines loud enough for the bugs: a noise every quarter second while held', ALL, run(`
  stand(); const heard = []; on('noise', (x, y, z, l) => heard.push(l));
  gun('vacuum'); spray(60);
  return { n: heard.filter(l => l === Vacuum.tune.noise).length, err: ERRORS };`),
  v => clean(v) && v.n >= 4 && v.n <= 5);

test('Hand Vac: shell chips and droppings in the cone go up the nozzle; ones out of it stay', ALL, run(`
  stand();
  for (const d of [15, 25, 35]) Kills.chips.push({ x: 576 - d, y: 0.2, z: 252, vx: 0, vy: 0, vz: 0, s: 0.3, a: 0, col: [0.3, 0.2, 0.1], rest: true, lit: null });
  Kills.chips.push({ x: 576 + 30, y: 0.2, z: 252, vx: 0, vy: 0, vz: 0, s: 0.3, a: 0, col: [0.3, 0.2, 0.1], rest: true, lit: null });
  gun('vacuum'); deg(-90, -10); spray(30);
  return { left: Kills.chips.length, behind: Kills.chips.length === 1 && Kills.chips[0].x > 576, err: ERRORS };`),
  v => clean(v) && v.left === 1 && v.behind);

// ================= with the bugs' own brains (js/ai.js) =================
test('with their own brains: a roach thaws and walks on; a frozen moth drops and flies again; a frozen nest hatches nothing; an ant let go of by the vac finds its feet', ALL, run(`
  stand(); AI.temper = false;
  const e = AI.spawn('roach', 540, 0, 252); st(30);
  const own = e.brain; CanAir.freeze(e); const at = [e.x, e.z]; st(120);
  const still = Math.hypot(e.x - at[0], e.z - at[1]);
  st(Math.ceil(holdFor(e) * 60)); const x1 = e.x, z1 = e.z, thawed = e.brain; st(120);
  const walked = Math.hypot(e.x - x1, e.z - z1);
  const m = AI.spawn('moth', 540, 30, 240); st(30); const m0 = m.y; CanAir.freeze(m); st(120); const m1 = m.y; st(Math.ceil(holdFor(m) * 60) + 120);
  const n = AI.spawn('nest', 520, 0, 270, { brain: 'nest' }), kids = () => enemies.filter(k => k.home === n).length;
  CanAir.freeze(n); st(60 * 6); const frozenKids = kids(); st(60 * 12); const kidsAfter = kids();
  const a = AI.spawn('ant', 530, 0, 252); st(5); gun('vacuum'); deg(-90, -10); suck(8); const pulled = a.brain; hold('hands'); K.fire = false; st(120);
  return { own, still, thawed, walked: +walked.toFixed(1), moth: [m0 > 10, m1 < 1, m.brain, m.y > 1], nest: [frozenKids, kidsAfter], ant: [pulled, a.brain, !!a.dead, !!a.nv], err: ERRORS };`),
  v => clean(v) && v.still === 0 && v.thawed === v.own && v.walked > 1 && v.moth.join() === 'true,true,moth,true' && v.nest[0] === 0 && v.nest[1] > 0
    && v.ant.join() === 'sucked,ant,false,true', { only: 'house,modes,audio,kills,ammo,rig,models-,canair,vacuum,traps,ai,nav' });

// ================= models, and where they are found =================
test('the models draw: Canned Air and the Hand Vac in hand (idle, firing, with a load, as it bursts), as pickups, the ammo-air pack, frozen bugs and ice chips; nothing thrown, every number real', ALL, run(`
  stand();
  let bad = 0, n = 0;
  for (const fn of ['viewMesh', 'mesh']) { const f0 = R[fn]; R[fn] = (id, M, o) => { n++; for (let i = 0; i < 16; i++) if (!isFinite(M[i])) bad++; if (!(o.alpha >= 0 && o.alpha <= 1) || !(o.gloss >= 0 && o.gloss <= 1) || !(o.lit && o.lit[0] >= 0) || !(o.tint && o.tint[0] >= 0)) bad++; f0(id, M, o); }; }
  for (const k of ['air', 'vacuum', 'ammo-air']) pickups.push({ kind: k, x: 576 - 12, y: 4, z: 252 + (k.length - 6) * 3, taken: false });
  const e = bug('roach', 25), f = bug('ant', 30, 0, { z: 256 }); f.z = 256; CanAir.freeze(e);
  gun('air', 300); stDraw(5); K.fire = true; stDraw(30); K.fire = false; stDraw(5);
  const v0 = n;
  gun('vacuum'); deg(-90, -10); K.fire = true; stDraw(60); K.fire = false; stDraw(20);
  hold('hands'); aimAt(e); K.fire = true; stDraw(1); K.fire = false; stDraw(20);
  const models = ['air', 'vacuum'].every(k => VIEWMODELS[k] && PICKMODELS[k]) && !!PICKMODELS['ammo-air'];
  const broken = Object.keys(VIEWMODELS).concat(Object.keys(PICKMODELS)).filter(k => (VIEWMODELS[k] || {}).broken || (PICKMODELS[k] || {}).broken);
  return { bad, calls: n, airCalls: v0, models, broken: broken.join(), err: ERRORS };`),
  v => clean(v) && v.bad === 0 && v.airCalls > 100 && v.models && v.broken === '');

test('found in a Hunt in the bungalow: Canned Air at a place of tier 2, the Hand Vac of tier 3, dealt afresh; ?all hands them out, the can full; key 5 goes spray, air, vac', FIND, run(`
  let ok = 0, tiers = new Set();
  for (let i = 0; i < 6; i++) {
    reset();
    const at = k => { const s = L.finds.find(s => s.x === k.x && s.y === k.y && s.z === k.z); return s && s.tier; };
    const a = pickups.find(k => k.kind === 'air'), b = pickups.find(k => k.kind === 'vacuum');
    if (a && b) { ok++; tiers.add(at(a) + '/' + at(b)); }
  }
  return { ok, tiers: [...tiers].join(), err: ERRORS };`),
  v => clean(v) && v.ok === 6 && v.tiers === '2/3');

test('?all: Canned Air and the Hand Vac in the kit, the can full; key 5 goes spray, air, vac', ALL, run(`
  const has = ['air', 'vacuum'].every(k => p.weapons.includes(k));
  const keys = []; for (let i = 0; i < 3; i++) { J.w5 = true; st(1); keys.push(p.weapons[p.wi]); }
  return { has, air: p.ammo.air, vac: 'vacuum' in p.ammo, keys: keys.join(), err: ERRORS };`),
  v => clean(v) && v.has && v.air === 300 && !v.vac && v.keys === 'spray,air,vacuum');

// ================= with the Tape Measure (js/tape.js) =================
test('Canned Air and the Tape Measure: the hook does not take a frozen roach: it bonks it, and it shatters', ALL, run(`
  stand(); const a = bug('roach', 60); CanAir.freeze(a); gun('tape'); aimAt(a); K.fire = true; st(1); K.fire = false;
  for (let i = 0; i < 120 && !a.dead; i++) st(1);
  return { dead: !!a.dead, shattered: !!a.shattered, reel: a.reel || null, err: ERRORS };`),
  v => clean(v) && v.dead && v.shattered && v.reel === null);

test('Canned Air, the Hand Vac and the Tape Measure: a roach dazed by the tape is not frozen or pulled in, and bites again once it comes to', ALL, run(`
  stand(); BRAINS.still = e => { e.moving = false; }; const r = bug('roach', 100, 0, { brain: 'still', noTouch: false }); gun('tape');      // (a brain that leaves its bite alone: 'pose' takes it away)
  for (let i = 0; i < 300 && Tape.st !== 'home'; i++) st(1);      // (the blade home from the test before: the page is shared)
  aimAt(r); K.fire = true; st(1); K.fire = false;
  for (let i = 0; i < 300 && !(r.reel && r.reel.st === 'daze'); i++) st(1);
  const dazed = !!(r.reel && r.reel.st === 'daze');
  gun('air', 300); aimAt(r); spray(45); const ice = !!r.ice;      // (a roach freezes in 0.54 s of spray; the daze lasts 1.2 s)
  gun('vacuum'); aimAt(r); suck(10); const vac = !!r.vac; K.fire = false; st(1);
  st(60 * 1.5);
  return { dazed, ice, vac, brain: r.brain, bites: !r.noTouch, err: ERRORS };`),
  v => clean(v) && v.dazed && !v.ice && !v.vac && v.brain === 'still' && v.bites);

done();
