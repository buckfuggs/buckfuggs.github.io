// Tests for ammo (js/ammo.js: what each gun carries, the packs lying about and dropped, running dry) and the Bottle Rocket
// Launcher (js/rocket.js: the rocket's flight, the blast, the rocket jump).
// Run:  node tools/test-ammo.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,kills,rifle,rocket,ammo,rig,models-';
const { test, done } = require('./harness');
const FIND = '?mode=hunt&noe&god', ALL = '?mode=hunt&noe&god&all';

// helpers that run inside the page, in front of each test's own code
const PRE = `
// stand in the hall facing west, level; a bug that stands still that far ahead (its feet on the floor)
var stand = () => { enemies.length = 0; corpses.length = 0; p.x = 576; p.y = 0; p.z = 252; p.vx = p.vy = p.vz = 0; deg(-90, 0); st(2); };
var bug = (type, ahead, y) => spawn(type, 576 - ahead, y || 0, 252, { brain: 'pose', yaw: 0 });
var wall = x => { const b = { x0: x - 10, y0: 0, z0: 230, x1: x, y1: 60, z1: 275, mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }; addBox(b); return b; };
var aimAt = q => { const m = q.type ? mid(q) : q, dx = m[0] - p.x, dy = m[1] - (p.y + EYE), dz = m[2] - p.z; p.yaw = Math.atan2(dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
var hold = k => { p.wi = p.weapons.indexOf(k); };
var gun = (k, n) => { if (!p.weapons.includes(k)) p.weapons.push(k); p.ammo[k] = n; hold(k); };
var hudText = () => { const out = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'fillText' ? (s => out.push(String(s))) : () => ({ addColorStop() {} }), set: (t, k, v) => { t[k] = v; return true; } }); fire('hud', c, 960, 540); return out; };
var packs = () => pickups.filter(k => k.ammo && !k.taken);
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

test('a Hunt where the guns are found: fists in hand, no ammo; packs of it lie about the house, each on something, and the launcher is a far-off find', FIND, run(`
  const at = k => { const s = L.finds.find(s => s.x === k.x && s.z === k.z); return s && s.tier; };
  const ps = packs(), r = pickups.find(k => k.kind === 'rocket' && k.find), st3 = ps.filter(k => k.stash);
  const onFloor = ps.filter(k => { const f = raycast(k.x, k.y, k.z, 0, -1, 0, 10); return f && f.t > 2 && f.t < 4 && !pointSolid(k.x, k.y, k.z); }).length;
  return { weapons: p.weapons.join(), ammo: Object.values(p.ammo).every(n => n === 0), keys: Object.keys(p.ammo).sort().join(), packs: ps.length, onFloor,
    kinds: [...new Set(ps.map(k => k.of))].every(k => WEAPONS[k]), rocket: !!r, tier: r && at(r),
    // the stashes: three packs of three kinds together (within 25 cm of each other), none on a find place still holding a find
    stash: st3.length, groups: (() => { const g = []; for (const k of st3) { const h = g.find(q => Math.hypot(q[0].x - k.x, q[0].z - k.z) < 25 && Math.abs(q[0].y - k.y) < 8); h ? h.push(k) : g.push([k]); } return g.map(q => new Set(q.map(k => k.of)).size + '/' + q.length).join(); })(),
    // spread: no place nearer than 4 cm to another loose pack, mostly (two packs may share a spot's ring only when the places run out)
    places: new Set(ps.filter(k => !k.stash).map(k => Math.round(k.x / 30) + ',' + Math.round(k.y / 30) + ',' + Math.round(k.z / 30))).size, err: ERRORS };`),
  v => clean(v) && v.weapons === 'hands' && v.ammo && v.keys === 'blaster,plasma,rifle,rocket,scatter,spray' && v.packs >= 28 && v.packs <= 33 && v.onFloor === v.packs && v.kinds && v.rocket && v.tier === 3
    && v.stash >= 7 && v.stash <= 9 && v.groups.split(',').every(g => g === '3/3' || g === '2/2') && v.places >= 18);

test('a gun found comes with a little ammo; a pack walked over tops it up to its most, and one walked over full up is left lying', FIND, run(`
  stand(); const b = pickups.find(k => k.kind === 'blaster'); p.x = b.x; p.y = b.y - 3; p.z = b.z; st(3);
  const found = { held: p.weapons[p.wi], n: p.ammo.blaster, hud: hudText().includes('80 / 200') };
  stand(); const k = Ammo.pack('blaster', p.x, 3, p.z); pickups.push(k); st(2);
  const took = { taken: k.taken, n: p.ammo.blaster, toast: Ammo.toast && Ammo.toast.text };
  p.ammo.blaster = 195; const k2 = Ammo.pack('blaster', p.x, 3, p.z); pickups.push(k2); st(2); const k3 = Ammo.pack('blaster', p.x, 3, p.z); pickups.push(k3); st(2);
  const k4 = Ammo.pack('rocket', p.x, 3, p.z); pickups.push(k4); st(2);
  return { found, took, top: p.ammo.blaster, k2: k2.taken, k3: k3.taken, notYet: { taken: k4.taken, n: p.ammo.rocket, has: p.weapons.includes('rocket') }, err: ERRORS };`),
  v => clean(v) && v.found.held === 'blaster' && v.found.n === 80 && v.found.hud && v.took.taken && v.took.n === 130 && v.took.toast === '+50 batteries'
    && v.top === 200 && v.k2 && !v.k3 && v.notYet.taken && v.notYet.n === 2 && !v.notYet.has);

test('each shot spends one; run dry, a click and the next gun with ammo goes in hand (it keeps firing); all dry, the fists', FIND, run(`
  stand(); wall(400); gun('blaster', 3); gun('scatter', 4); hold('blaster');
  K.fire = true; st(60); const a = { held: p.weapons[p.wi], blaster: p.ammo.blaster, scatter: p.ammo.scatter, hud: hudText() };
  st(240); K.fire = false; const b = { held: p.weapons[p.wi], scatter: p.ammo.scatter };
  hold('blaster'); st(1); const empty = hudText().includes('EMPTY');
  return { a: { held: a.held, blaster: a.blaster, scatterUsed: a.scatter < 4 }, b, empty, err: ERRORS };`),
  v => clean(v) && v.a.held === 'scatter' && v.a.blaster === 0 && v.a.scatterUsed && v.b.held === 'hands' && v.b.scatter === 0 && v.empty);

test('the fists and the cutter never run out; the Campaign has no ammo at all (nothing counts, nothing runs dry)', '?mode=campaign&all&god', run(`
  const camp = { ammo: p.ammo, spend: [...Array(500)].every(() => spend('blaster')), hud: hudText().some(t => / \\/ /.test(t) || t === 'EMPTY') };
  return { camp, err: ERRORS };`),
  v => clean(v) && v.camp.ammo === null && v.camp.spend && !v.camp.hud);
test('  (in the Hunt: fists and cutter have no count, and spend for them always says yes)', ALL, run(`
  return { hands: 'hands' in p.ammo, cutter: 'cutter' in p.ammo, spend: [...Array(500)].every(() => spend('hands') && spend('cutter')), err: ERRORS };`),
  v => clean(v) && !v.hands && !v.cutter && v.spend);

test('with every gun handed out (all) every gun comes full, the launcher too', ALL, run(`
  return { weapons: p.weapons.join(), full: Object.keys(Ammo.tune.guns).filter(k => WEAPONS[k]).every(k => p.ammo[k] === Ammo.tune.guns[k].max), rocket: p.ammo.rocket, err: ERRORS };`),
  v => clean(v) && v.weapons.includes('rocket') && v.full && v.rocket === 8);

test('a bug killed may leave a pack, for the gun in hand that is emptiest; a maggot never does, nor any bug when no gun takes ammo', FIND, run(`
  stand(); gun('blaster', 10); gun('scatter', 40); Ammo.tune.drop.spider = 1; Ammo.tune.drop.roach = 1;
  const before = packs().length;
  const e = bug('spider', 60); st(2); dmgEnemy(e, 99); st(2); const dropped = packs().filter(k => k.loot);
  const m = bug('roach', 40); m.maggot = true; st(2); dmgEnemy(m, 99); st(2); const afterMaggot = packs().filter(k => k.loot).length;
  p.weapons = ['hands']; p.wi = 0; const r = bug('roach', 40); st(2); dmgEnemy(r, 99); st(2);
  const d = dropped[0];
  return { n: dropped.length, of: d && d.of, y: d && +d.y.toFixed(1), near: d && Math.hypot(d.x - (576 - 60), d.z - 252) < 12, afterMaggot, noGun: packs().filter(k => k.loot).length, err: ERRORS };`),
  v => clean(v) && v.n === 1 && v.of === 'blaster' && v.y === 3 && v.near && v.afterMaggot === 1 && v.noGun === 1);

test('the big ones leave several packs (a stag beetle two, a nest three), for the guns along; the lower the guns run the likelier a drop, and all empty a kill always leaves one (while none lies near)', FIND, run(`
  stand(); gun('blaster', 10); gun('scatter', 4); gun('spray', 50); Ammo.tune.drop.brute = 1;
  const e = bug('brute', 60); st(2); dmgEnemy(e, 99); st(2); const two = packs().filter(k => k.loot);
  for (const k of two) k.taken = true;
  const n = spawn('nest', 576 - 60, 0, 252, { brain: 'pose' }); st(2); dmgEnemy(n, 1e6); st(2); const three = packs().filter(k => k.loot);
  for (const k of three) k.taken = true;
  // all empty: twenty roaches (a 5% chance, for this) each leave one, each taken before the next kill
  Ammo.tune.drop.roach = 0.05; p.ammo.blaster = p.ammo.scatter = p.ammo.spray = 0; let empty = 0;
  for (let i = 0; i < 20; i++) { const r = bug('roach', 40); st(1); dmgEnemy(r, 99); st(1); const ls = packs().filter(k => k.loot); empty += ls.length; for (const k of ls) k.taken = true; p.ammo.blaster = p.ammo.scatter = p.ammo.spray = 0; }
  // all empty but a pack a kill left still lying near: no pile of them, only the emptiest odds (5% x 3)
  const left = Ammo.pack('blaster', 576 - 40, 3, 260); left.loot = true; pickups.push(left); let piled = 0;
  for (let i = 0; i < 20; i++) { const r = bug('roach', 40); st(1); dmgEnemy(r, 99); st(1); const ls = packs().filter(k => k.loot && k !== left); piled += ls.length; for (const k of ls) k.taken = true; p.ammo.blaster = p.ammo.scatter = p.ammo.spray = 0; }
  left.taken = true;
  // the odds: at 0.25 a roach, half full gives 0.5, full up (one gun not quite) about 0.25
  Ammo.tune.drop.roach = 0.25; const odds = f => { let got = 0; for (let i = 0; i < 300; i++) { p.ammo.blaster = Math.round(200 * f); p.ammo.scatter = Math.round(40 * f); p.ammo.spray = Math.round(400 * f) - (f === 1 ? 1 : 0); const r = bug('roach', 40); dmgEnemy(r, 99); st(1); const ls = packs().filter(k => k.loot); got += ls.length ? 1 : 0; for (const k of ls) k.taken = true; enemies.length = 0; } return got / 300; };
  const half = odds(0.5), full = odds(1);
  return { two: two.map(k => k.of).sort().join(), three: three.map(k => k.of).sort().join(), empty, piled, half, full, fill: Ammo.fill(), err: ERRORS };`),
  v => clean(v) && v.two.split(',').length === 2 && new Set(v.two.split(',')).size === 2 && v.three === 'blaster,scatter,spray' && v.empty === 20 && v.piled < 10 && v.half > 0.4 && v.half < 0.6 && v.full > 0.17 && v.full < 0.33);

test('Waves: the supplies bring ammo for a gun in hand that is under half full (and none for one that is full)', '?mode=waves&god', run(`
  const g = GAME.game; st(60 * 6 + 2); let f = 0; while (g.queue.length && f++ < 4000) st(1);
  p.weapons = ['hands', 'blaster', 'scatter']; p.ammo.blaster = 10; p.ammo.scatter = 40;
  for (const e of enemies.filter(e => e.type !== 'nest' && !e.dead)) dmgEnemy(e, 1e6); st(3);
  const ps = pickups.filter(k => k.drop && k.ammo);
  return { drop: !!g.drop, of: ps.map(k => k.of).join(), near: ps.every(k => Math.hypot(k.x - g.drop.x, k.z - g.drop.z) < 9), with: g.with, err: ERRORS };`),
  v => clean(v) && v.drop && v.of === 'blaster' && v.near && /ammo/.test(v.with));

test('the Bottle Rocket Launcher: a rocket flies off, gathering speed, and kills a stag beetle it hits; a roach 80 cm past it is unhurt; the body is thrown away from the blast', ALL, run(`
  stand(); hold('rocket'); const e = bug('brute', 120), far = bug('roach', 200); st(2); aimAt(e); const hp = far.hp;
  K.fire = true; st(1); K.fire = false; const flying = Rocket.rockets.length, n = p.ammo.rocket; st(12); const v1 = Rocket.rockets[0] && Rocket.rockets[0].v;
  let f = 0; while (Rocket.rockets.length && f++ < 300) st(1);
  st(2); const c = corpses.find(c => c === e), fl = c && c.fling && c.fling.slice(); st(90);
  return { flying, n, v1: Math.round(v1), dead: !enemies.includes(e), thrown: fl && fl[0] < -20, up: fl && fl[1] > 30, far: far.hp === hp && enemies.includes(far), left: Rocket.rockets.length, err: ERRORS };`),
  v => clean(v) && v.flying === 1 && v.n === 7 && v.v1 > 110 && v.v1 < 290 && v.dead && v.thrown && v.up && v.far && v.left === 0);

test('the blast: a wall shields a bug behind it; bodies lying near are thrown about; it is loud', ALL, run(`
  stand(); wall(495); const hid = bug('roach', 576 - 475), open = bug('roach', 576 - 520), body = bug('roach', 576 - 510); st(2);
  dmgEnemy(body, 99); st(120); const c = corpses[0], y0 = c.y, x0 = c.x;
  let loud = 0; on('noise', (x, y, z, l) => { if (l >= 1) loud++; });
  const hp = hid.hp; Rocket.blast(500, 3, 252); st(10); const up = c.y - y0; st(120);
  return { hid: hid.hp === hp, open: !enemies.includes(open), up: +up.toFixed(1), moved: +(c.x - x0).toFixed(1), loud, err: ERRORS };`),
  v => clean(v) && v.hid && v.open && v.up > 1 && v.moved > 5 && v.loud === 1);

test('in a real Hunt (bugs, nests and the ant trail about) a rocket flies off and goes off where it lands, not in his face', '?mode=hunt&god&all', run(`
  st(20); p.wi = p.weapons.indexOf('rocket'); let best = 0, yaw = 0;
  for (let i = 0; i < 24; i++) { const a = i * 0.2618, h = raycast(p.x, p.y + EYE, p.z, Math.sin(a), 0, -Math.cos(a), 600), t = h ? h.t : 600; if (t > best) { best = t; yaw = a; } }
  p.yaw = yaw; p.pitch = 0; st(2); const hp = p.hp, at = []; on('noise', (x, y, z, l) => { if (l === 1) at.push(Math.hypot(x - p.x, z - p.z)); });
  K.fire = true; st(1); K.fire = false; const flying = Rocket.rockets.length; for (let i = 0; i < 240 && !at.length; i++) st(1);
  return { clear: Math.round(best), flying, far: at.length ? Math.round(at[0]) : -1, ants: window.Secrets ? Secrets.ants.length : -1, err: ERRORS };`),
  v => clean(v) && v.clear > 60 && v.flying === 1 && v.far > 40 && v.ants === 12, { only: 'house,modes,audio,kills,rifle,rocket,ammo,rig,models-,nav,ai,secrets' });

test('a rocket jump: a blast at his feet throws the player up (and costs a heart); one 30 cm off only shoves him', '?mode=hunt&noe&all', run(`
  stand(); const hp = p.hp; Rocket.blast(p.x + 3, p.y + 1, p.z); const vy = p.vy; let top = p.y; for (let i = 0; i < 90; i++) { st(1); top = Math.max(top, p.y); }
  const near = { hp: hp - p.hp, vy: Math.round(vy), top: Math.round(top) };
  stand(); p.inv = 0; const hp2 = p.hp; Rocket.blast(p.x + 30, p.y + 2, p.z); const far = { hp: hp2 - p.hp, vx: Math.round(p.vx), vy: Math.round(p.vy) };
  return { near, far, err: ERRORS };`),
  v => clean(v) && v.near.hp === 1 && v.near.vy > 80 && v.near.top > 25 && v.far.hp === 0 && v.far.vx < -15 && v.far.vy > 0 && v.far.vy < 40);

test('the launcher holds what it has: two rockets, two blasts, then dry and the fists; it is dealt as a find and the packs and rockets all draw', FIND, run(`
  stand(); wall(400); gun('rocket', 2); let blasts = 0; on('noise', (x, y, z, l) => { if (l >= 1) blasts++; });
  K.fire = true; for (let i = 0; i < 60 * 4; i++) { update(1 / 60); if (i % 10 === 0) draw(); } K.fire = false;
  const out = { blasts, n: p.ammo.rocket, held: p.weapons[p.wi] };
  hold('rocket'); for (let i = 0; i < 3; i++) { update(1 / 60); draw(); }
  for (const k of Object.keys(Ammo.tune.guns)) pickups.push(Ammo.pack(k, p.x - 15, 3, p.z + (Object.keys(Ammo.tune.guns).indexOf(k) - 3) * 4));
  gun('rocket', 1); K.fire = true; st(1); K.fire = false; for (let i = 0; i < 10; i++) { update(1 / 60); draw(); }
  const models = Object.keys(Ammo.tune.guns).every(k => PICKMODELS['ammo-' + k]) && !!VIEWMODELS.rocket && !!PICKMODELS.rocket;
  return { out, models, err: ERRORS };`),
  v => clean(v) && v.out.blasts === 2 && v.out.n === 0 && v.out.held === 'hands' && v.models);

done();
