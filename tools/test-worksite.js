// Tests for the worksite (levels/worksite.js), its things for the Use key (js/worksite.js) and the Brad Nailer (js/nailer.js).
// The ways are walked in the level itself with no bugs and no match; the deal, the nailer and the bots' map in a Deathmatch.
// Run:  node tools/test-worksite.js
'use strict';
const { test, done } = require('./harness');
const SITE = '?mode=campaign&level=worksite&noe', DM = '?play&mode=deathmatch&level=worksite';

const PRE = `
var put = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true; p.cling = null; p.launchT = 0; p.fallD = 0; p.hp = p.maxhp; p.inv = 0; for (const k in K) K[k] = false; st(5); };
var walk = n => { K.w = true; st(n); K.w = false; };
var hop = () => { K.w = true; K.jump = true; J.jump = true; st(1); J.jump = false; st(20); K.jump = false; let f = 0; while (!p.onGround && f++ < 120) st(1); K.w = false; };
var sec = s => st(Math.round(s * 60));
var SI = L.site, W = Worksite;
p.gloves = false;
`;
const run = body => PRE + '(() => {' + body + '})()';
const clean = v => v && v.err && !v.err.length;
const near = (a, b, d) => Math.abs(a - b) <= d;

// ---- the house ----
test('it builds: fresh sheets that can be cut, the ladder standing (its lying boxes out of the world), three prize places', SITE, run(`
  return { fresh: SI.fresh.length, cut: SI.fresh.every(b => b.cut === 1), up: SI.ladder.up.every(b => L.boxes.includes(b)), down: SI.ladder.down.some(b => L.boxes.includes(b)),
    wants: L.finds.filter(f => f.want).map(f => f.want).sort().join(), foot: L.finds.every(f => f.foot), err: ERRORS };`),
  v => clean(v) && v.fresh > 20 && v.cut && v.up && !v.down && v.wants === 'poison,rifle,rocket' && v.foot);

test('the stair is climbed a riser a hop without gloves, and the plank beside it is walked up', SITE, run(`
  put(278, 0, 406); deg(0); for (let i = 0; i < 30; i++) hop(); var a = pos();
  put(303, 0, 410); deg(0); walk(700); return { a, b: pos(), err: ERRORS };`),
  v => clean(v) && near(v.a.y, 268, 3) && v.a.hp === 8 && near(v.b.y, 268, 4));

test('the long plank is walked from the upstairs strip to the ceiling joists; the air jet throws him upstairs onto the scrap sheet', SITE, run(`
  put(60, 268, 418); deg(0); K.w = true; for (let i = 0; i < 800 && p.y < 520; i++) st(1); K.w = false; var a = pos();
  put(236, 6, 260); st(300); return { a, b: pos(), err: ERRORS };`),
  v => clean(v) && v.a.y > 500 && near(v.b.y, 268, 3) && v.b.x < 190 && v.b.hp === 8);

test('the plumber\'s chase is a way down from the bath that costs no hearts', SITE, run(`
  put(520, 268, 7); deg(90); walk(90); var a = pos(); deg(180); walk(90); var b = pos(); deg(0); walk(90); return { a, b, c: pos(), err: ERRORS };`),
  v => clean(v) && v.c.y < v.a.y - 100 && v.c.hp === 8);

// ---- the Use key ----
test('the pocket door: the Use key at its edge shuts it, he cannot walk through, Use again opens it', SITE, run(`
  put(383, 0, 156); deg(180); J.use = true; st(1); J.use = false; st(40); var shut = W.state('door');
  put(360, 0, 150); deg(180); walk(60); var z = pos().z; W.act('door'); st(40); var open = W.state('door');
  put(360, 0, 150); deg(180); walk(60); return { shut, z, open, z2: pos().z, err: ERRORS };`),
  v => clean(v) && v.shut === 2 && v.z < 163 && v.open === 0 && v.z2 > 170);

test('the stepladder pushed over takes whoever is on it down, lies there, and is stood up again', SITE, run(`
  put(200, 190, 300); var y0 = pos().y, did = W.act('ladder'); st(150); var a = pos(), down = W.state('ladder'), lying = SI.ladder.down.every(b => L.boxes.includes(b));
  put(100, 0, 100); sec(W.tune.back.ladder + 4); return { y0, did, a, down, lying, back: W.state('ladder'), up: SI.ladder.up.every(b => L.boxes.includes(b)), err: ERRORS };`),
  v => clean(v) && v.y0 > 180 && v.did && v.a.y < 60 && v.down === 2 && v.lying && v.back === 0 && v.up);

test('the plank across the stairwell kicked off falls with him on it and is laid again; the bundle of 2x4s shoved off hurts whoever is under it', SITE, run(`
  put(285, 272, 220); var y0 = pos().y; W.act('bridge'); st(120); var a = pos(), s = W.state('bridge'); put(100, 0, 100); sec(W.tune.back.bridge + 3); var s2 = W.state('bridge'), by = SI.bridge.y0;
  put(132, 0, 350); W.act('bundle'); st(90); return { y0, a, s, s2, by, hp: p.hp, bundle: W.state('bundle'), y: SI.bundle[0].y0, err: ERRORS };`),
  v => clean(v) && v.y0 > 268 && v.a.y < 200 && v.s === 2 && v.s2 === 0 && v.by === 270 && v.hp < 8 && v.bundle === 2 && v.y < 10);

test('a fresh sheet cracks at the first knock and breaks at the second: low, a way through he walks; high, a slot. A new game mends them', SITE, run(`
  var n0 = L.boxes.length, r = [W.strike(100, 20, 1, false), W.strike(100, 20, 1, false)];
  put(100, 0, 20); deg(0); walk(60); var z = pos().z;
  r.push(W.strike(1, 80, 60, false), W.strike(1, 80, 60, false)); var more = L.boxes.length - n0;
  fire('reset'); return { r: r.join(), z, more, after: L.boxes.length - n0, err: ERRORS };`),
  v => clean(v) && v.r === 'crack,broken,crack,broken' && v.z < 0 && v.more > 0 && v.after === 0);

test('taped drywall never breaks', SITE, run(`
  var n0 = L.boxes.length, r = [W.strike(400, 20, 418, false), W.strike(400, 20, 418, false), W.strike(400, 20, 418, true)]; return { r, n: L.boxes.length - n0, err: ERRORS };`),
  v => clean(v) && v.n === 0 && v.r.every(x => !x));

test('the nail gun on the floor fires along the foot of the stair; the saw cuts whoever is on its table; the breaker puts the lights out for a while', SITE, run(`
  put(285, 0, 410); W.act('nailer'); st(2); var nail = p.hp;
  put(60, 90, 223); W.act('saw'); st(30); var saw = p.hp;
  put(100, 0, 100); var b = W.act('breaker'); st(2); var dim = R.dim, dark = W.dark; sec(W.tune.dark.secs + 1); return { nail, saw, b, dim, dark, lit: R.dim, err: ERRORS };`),
  v => clean(v) && v.nail < 8 && v.saw < 8 && v.b && v.dim < 0.2 && v.dark && v.lit === 1);

test('the shop vac pulls him in at the nozzle in the hall and throws him out in the utility room', SITE, run(`
  put(280, 0, 127); W.act('vac'); st(90); var a = pos(); st(120); return { a, b: pos(), err: ERRORS };`),
  v => clean(v) && v.b.x > 320 && v.b.hp >= 7);

// ---- the match ----
test('the deal: the three prizes at their places every match, the Brad Nailer one of the guns lying about', DM, run(`
  var at = (k, f) => pickups.some(q => q.kind === k && Math.hypot(q.x - f.x, q.z - f.z) < 3 && Math.abs(q.y - f.y) < 8);
  var a = L.finds.filter(f => f.want).map(f => f.want === 'poison' ? MODES.deathmatch.slots.some(o => o.sort === 'poison' && o.at === f) : at(f.want, f)); var n = pickups.filter(q => q.kind === 'nailer').length;
  return { a, n, guns: MODES.deathmatch.tune.guns.join(), kinds: [...new Set(pickups.map(q => q.kind))].join(), err: ERRORS };`),
  v => clean(v) && v.a.every(x => x) && v.n === 1 && /nailer/.test(v.guns));

test('elsewhere there is no Brad Nailer', '?play&mode=deathmatch&level=den', `({ n: pickups.filter(q => q.kind === 'nailer').length, guns: MODES.deathmatch.tune.guns.join(), here: WEAPONS.nailer.here(), err: ERRORS })`,
  v => clean(v) && v.n === 0 && !/nailer/.test(v.guns) && v.here === false);

test('the Brad Nailer: brads hurt and pin an exterminator (it walks slower for a moment), and one that misses stays standing in the wall', DM, run(`
  var e = enemies.find(o => o.bot); for (const o of enemies) { o.x = 500; o.y = 0; o.z = 100; } e.x = 100; e.y = 0; e.z = 300; e.vx = e.vz = 0;
  put(100, 0, 360); deg(0); p.weapons.push('nailer'); p.wi = p.weapons.indexOf('nailer'); p.ammo.nailer = 30; var hp0 = e.hp;
  K.fire = true; for (let i = 0; i < 20; i++) { e.x = 100; e.y = 0; e.z = 300; e.vx = e.vz = 0; st(1); } K.fire = false; var hit = { hp: e.hp, pinned: e.pinT > time, k: e.pinK, ammo: p.ammo.nailer };
  for (const o of enemies) { o.x = 500; o.z = 100; } deg(90, 0); K.fire = true; st(4); K.fire = false; st(60);
  return { hp0, hit, stuck: Nailer.stuck.length, flying: Nailer.brads.length, err: ERRORS };`),
  v => clean(v) && v.hit.hp < v.hp0 && v.hit.pinned && v.hit.k === 0.3 && v.hit.ammo < 30 && v.stuck >= 1 && v.flying === 0);

test('an exterminator\'s brads hurt him and pin him', DM, run(`
  var e = enemies.find(o => o.bot); for (const o of enemies) { o.x = 500; o.y = 0; o.z = 100; } e.x = 100; e.y = 0; e.z = 300; put(100, 0, 360);
  MODES.deathmatch.safe = 0; p.inv = 0; e.ammo.nailer = 50; var h0 = p.hp, n = 0;
  for (let i = 0; i < 12; i++) { e.x = 100; e.z = 300; p.x = 100; p.z = 360; e.weapon = 'nailer'; e.weapons = ['hands', 'nailer']; e.gunCd = 0; if (Bots.shoot(e, [0, 0, 1], 60)) n++; st(6); }
  return { h0, hp: p.hp, n, pinned: p.pinT > 0, safe: MODES.deathmatch.safe, err: ERRORS };`),
  v => clean(v) && v.n > 0 && v.pinned && (v.hp < v.h0 || v.safe));

test('a shut door shuts the bots\' links through the doorway, and opens them again', DM, run(`
  var cnt = () => Ways.shut ? Object.keys(Ways.shut).length : 0, n0 = cnt(); W.act('door'); st(40); var shut = cnt();
  W.act('door'); st(40); var open = cnt();
  return { n0, shut, open, nodes: Ways.nodes.length, err: ERRORS };`),
  v => clean(v) && v.nodes > 50 && v.n0 === 0 && v.shut > 0 && v.open === 0);

// ---- the exterminators at the things (Greg 12-21: "make the bots use the Use key too") ----
const BOT = `
BRAINS.still = () => {};
var G = () => MODES.deathmatch.game, bots = () => enemies.filter(e => e.bot && !e.dead);
var keep = (n, style) => { st(5); var bs = bots().slice(0, n); enemies = enemies.filter(o => !o.bot || bs.includes(o)); for (const e of bs) e.bot.style = style || 'rusher'; return bs; };
var setB = (e, s) => { e.x = s[0]; e.y = s[1]; e.z = s[2]; e.vx = e.vy = e.vz = 0; e.hp = e.maxhp; e.target = null; e.errand = null; e.siteCd = 0; e.dest = null; e.go = null; e.route = null; e.flee = 0; e.cover = null; };
var node = s => Ways.nodes[Ways.near(s[0], s[1], s[2])], job = n => W.jobs.find(j => j.name === n);
var himAt = (x, y, z) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; p.onGround = true; p.inv = 0; p.hp = p.maxhp = 6; MODES.deathmatch.safe = 0; };
var gone = () => { himAt(30, 0, 30); G().you.down = true; };
for (const k of pickups) k.taken = true; G().slots.forEach(s => { s.wait = 1e9; });
`;
const brun = body => PRE + BOT + '(() => {' + body + '})()';

test('the exterminators\' jobs: each thing has a spot on their map to be worked from', DM, brun(`
  keep(1); st(30); return { names: W.jobs.map(j => j.name + ':' + j.spots.length).join(' '), err: ERRORS };`),
  v => clean(v) && ['nailer', 'saw', 'vac', 'bridge', 'bundle', 'ply', 'ladder', 'breaker', 'door'].every(n => new RegExp(n + ':[1-9]').test(v.names)));

for (const [name, at, worked] of [
  ['nailer', [300, 0, 410], 'p.hp < 6'], ['saw', [60, 90, 230], 'W.saw'], ['vac', [280, 0, 127], 'W.vac'], ['bridge', [300, 272, 220], 'W.state("bridge") > 0'],
  ['bundle', [132, 0, 350], 'W.state("bundle") > 0'], ['ply', [360, 268, 173], 'W.state("ply") > 0'], ['ladder', [200, 190, 300], 'W.state("ladder") === 2']])
  test('an exterminator near the ' + name + ', seeing him where it would get him, goes to it and works it', DM, brun(`
  var [e] = keep(1), j = job('${name}'); if (!j) return { job: false, err: ERRORS };
  // (it starts at the nearest place on its map it knows of him from, a few steps from the spot)
  himAt(${at.join(', ')}); var s = j.spots[0], from = null; W.tune.bots.hear = ${name === 'bundle' || name === 'ladder' ? 400 : 130};      // (the bundle, the ladder: he is under the edge or up on its top, out of its sight from the spot; in play it knows of him by fighting him)
  for (const v of Ways.nodes.slice().sort((a, b) => Math.hypot(a[0] - s[0], a[1] - s[1], a[2] - s[2]) - Math.hypot(b[0] - s[0], b[1] - s[1], b[2] - s[2]))) { if (Math.abs(v[1] - s[1]) > 30 || Math.hypot(v[0] - s[0], v[2] - s[2]) > 150) continue; setB(e, v); if (j.want(e, j.spots) >= 0) { from = v; break; } }
  if (!from) return { job: true, from: false, err: ERRORS };
  var worked = false, f = 0, went = false;
  for (; f < 720 && !worked; f++) { himAt(${at.join(', ')}); e.hp = e.maxhp; st(1); went = went || !!e.errand; worked = !!(${worked}); }
  return { job: true, from: from.map(Math.round).join(), worked, went, secs: +(f / 60).toFixed(1), d: Math.round(Math.hypot(e.x - s[0], e.z - s[2])), err: ERRORS };`),
  v => clean(v) && v.job && v.worked);

test('an exterminator sees nobody there: it leaves the things alone', DM, brun(`
  var [e] = keep(1), j = job('saw'); setB(e, node(j.spots[0])); gone();
  for (var f = 0; f < 600; f++) st(1);
  return { saw: W.saw, vac: W.vac, states: ['bridge', 'bundle', 'ply', 'ladder', 'door'].map(n => W.state(n)).join(), err: ERRORS };`),
  v => clean(v) && !v.saw && !v.vac && v.states === '0,0,0,0,0');

test('its trap\'s frag is its own: one steps on the saw\'s pedal with another on the table', DM, brun(`
  var [a, b] = keep(2), j = job('saw'); setB(a, node(j.spots[0])); gone(); a.bot.frags = 0;
  b.brain = 'still'; var f = 0, r = b.bot;
  for (; f < 900 && r.body === b; f++) { b.x = 60; b.y = 90; b.z = 230; b.vx = b.vy = b.vz = 0; if (b.hp > 6) b.hp = 6; a.hp = a.maxhp; st(1); }
  return { dead: r.body !== b, frags: a.bot.frags, deaths: r.deaths, you: G().you.frags, secs: +(f / 60).toFixed(1), err: ERRORS };`),
  v => clean(v) && v.dead && v.frags === 1 && v.you === 0);

test('a sniper or a camper throws the breaker when it thinks of it; a rusher never', DM, brun(`
  var [e] = keep(1, 'camper'), j = job('breaker'); gone(); setB(e, node(j.spots[0])); e.perch = null; e.perchAgain = time + 99; e.siteDark = time;
  var f = 0; for (; f < 600 && !W.dark; f++) { e.perchAgain = time + 99; st(1); } var camper = W.dark, msg = document.getElementById ? 1 : 0;
  return { camper, secs: +(f / 60).toFixed(1), err: ERRORS };`),
  v => clean(v) && v.camper);
test('a rusher leaves the breaker be', DM, brun(`
  var [e] = keep(1, 'rusher'), j = job('breaker'); gone(); var any = false;
  for (var f = 0; f < 600; f++) { if (f % 60 === 0) setB(e, node(j.spots[0])); e.siteDark = time; st(1); any = any || W.dark; }
  return { any, err: ERRORS };`),
  v => clean(v) && !v.any);

test('backing off hurt, it shuts the pocket door between itself and him; one standing about by the shut door opens it', DM, brun(`
  var [e] = keep(1), j = job('door'), s = j.spots;
  var south = s.find(q => q[2] > 165), f = 0; setB(e, south);
  for (; f < 300 && W.state('door') === 0; f++) { himAt(372, 0, 110); e.hp = 4; e.flee = time; e.hurtBy = { who: p, t: time }; e.x = south[0]; e.z = south[2]; e.vx = e.vz = 0; st(1); }
  var shut = W.state('door'); for (var k = 0; k < 60; k++) { e.x = south[0]; e.z = south[2]; e.siteCd = time + 9; st(1); } shut = W.state('door');
  gone(); f = 0; for (; f < 600 && W.state('door') !== 0; f++) { if (f % 120 === 0) { setB(e, south); }      /* (at the door, not at the nearest node: that one is in the wall the door slides into) */  e.hp = e.maxhp; e.flee = 0; e.fled = false; st(1); }
  return { shut, open: W.state('door'), secs: +(f / 60).toFixed(1), err: ERRORS };`),
  v => clean(v) && v.shut === 2 && v.open === 0);

test('after someone behind fresh drywall right in front of it, it knocks the sheet through', DM, brun(`
  var [e] = keep(1); gone(); e.brain = 'still';
  var fresh = () => { var h = raycast(e.x, e.y + 3, e.z, 0, 0, -1, 12); return !!(h && h.b && (h.b.src || h.b).fresh); };
  setB(e, [100, 268, 7]); st(2); var before = fresh(); e.chase = { x: 100, y: 268, z: -60, t: time };
  for (var f = 0; f < 120; f++) { e.chase.t = time; st(1); }
  return { before, after: fresh(), err: ERRORS };`),
  v => clean(v) && v.before && !v.after);

done();
