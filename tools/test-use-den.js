// Tests for the den's things for the Use key in the Deathmatch (levels/den-use.js; the engine is js/usables.js).
// The checks every arena gets are tools/use-kit.js's; below them, what each of the den's things does to a body.
// Run:  node tools/test-use-den.js
'use strict';
const { arena } = require('./use-kit');
const K = arena('den', { count: 7, prey: { bass: [61, 0, 64], can: [140, 78.5, 41], gaslift: [150, 56, 131], pizza: [115, 0, 328], ramp: [250, 25, 210], cables: [197, 1.3, 36] } });

// (free: nothing solid where a body stands, slopes left out; rest: till he stands still; toss: him thrown from every place of a grid that he can
// stand at in the thing's space, and where each throw ends)
const MORE = `
  var free = (x, y, z) => !L.boxes.some(b => b.mat !== 'D' && !b.planes && x + 1.5 > b.x0 + 0.05 && x - 1.5 < b.x1 - 0.05 && z + 1.5 > b.z0 + 0.05 && z - 1.5 < b.z1 - 0.05 && y + 6 > b.y0 + 0.05 && y < b.y1 - 0.05);
  var here = () => [p.x, p.y, p.z].map(v => Math.round(v)), room = () => p.x > -13 && p.x < 433 && p.z > -13 && p.z < 473 && p.y > -1 && p.y < 250;
  var rest = () => { for (var f = 0, n = 0; f < 420 && n < 12; f++) { st(1); n = p.onGround && Math.hypot(p.vx, p.vz) < 1 ? n + 1 : 0; } return n >= 12; };
  var toss = (name, h, ys, step) => {
    var t = Use.thing(name), r = { n: 0, desk: 0, floor: 0, other: [], bad: [], top: 0, least: 1e9, hp: 8 };
    for (var x = h[0] + 2; x < h[3]; x += step) for (var z = h[2] + 2; z < h[5]; z += step) for (const y of ys) {
      if (!free(x, y, z)) continue; if (state !== 'play') again();
      put(x, y, z); st(20); if (!p.onGround || !Use.inBox(p, t.zones[0])) continue;
      var a = here(), top = p.y; r.n++; t.cdT = 0; p.hp = p.maxhp; p.inv = 0; Use.act(name);
      for (var f = 0; f < 60; f++) { st(1); top = Math.max(top, p.y); }
      var ok = rest(), b = here(); r.top = Math.max(r.top, Math.round(top)); r.hp = Math.min(r.hp, p.hp); r.least = Math.min(r.least, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2])));
      if (!ok || !free(p.x, p.y, p.z) || !room()) r.bad.push(a + ' > ' + b);
      if (p.y > 75 && p.z < 76) r.desk++; else if (p.y < 8) r.floor++; else r.other.push(b.join());
    }
    return r;
  };
  // an exterminator alone, stood still where a thing gets it
  var dummy = (x, y, z, hp) => { var [e] = keep(1); quiet(); e.brain = 'still'; setB(e, [x, y, z]); e.hp = hp || e.maxhp; e.onGround = true; return e; };
`;
const test = (name, body, ok, opts) => K.test(name, MORE + body, ok, opts);

test('the power strip: the room goes dark, the screens are covered, and it is all back by itself; not again at once', `
  again(); put(178, 0, 24); var a = R.dim, did = Use.act('powerstrip'); st(2); var dim = R.dim, dark = Use.dark, panels = Use.thing('powerstrip').panels.length, twice = Use.act('powerstrip');
  sec(Use.thing('powerstrip').secs + 0.5); return { a, did, dim, dark, panels, twice, lit: R.dim, still: Use.dark, soon: Use.act('powerstrip'), err: ERRORS };`,
  v => v.a === 1 && v.did && v.dim < 0.1 && v.dark && v.panels > 8 && !v.twice && v.lit === 1 && !v.still && !v.soon);

test('the bass: from all round the subwoofer he is thrown clear of it, onto his feet, stuck nowhere; its worker on the desk is left standing', `
  again(); var r = toss('bass', [30, 0, 0, 110, 40, 90], [0, 36], 16);
  put(104, 76, 46); Use.thing('bass').cdT = 0; Use.act('bass'); st(30); return { r, worker: here(), err: ERRORS };`,
  v => v.r.n > 15 && !v.r.bad.length && v.r.top > 45 && v.r.hp === 6 && v.worker.join() === '104,76,46');

test('the gas lift: from the seat, the arms and the back he goes up and over, most of them onto the desk, stuck nowhere, for two hearts at the most', `
  again(); var r = toss('gaslift', [118, 0, 96, 182, 0, 162], [56, 74, 150], 12);
  var t = Use.thing('gaslift'); t.cdT = 0; put(160, 0, 118); Use.act('gaslift'); st(30); var floor = here();
  t.cdT = 0; put(150, 56, 131); Use.act('gaslift'); rest(); return { r, floor, mid: here(), err: ERRORS };`,
  v => v.r.n > 25 && !v.r.bad.length && v.r.desk > v.r.n * 0.7 && v.r.hp >= 4 && v.floor.join() === '160,0,118' && v.mid[1] > 75 && v.mid[2] < 75);

test('it throws an exterminator up off the chair too (in the air it steers where it was going, as he can), and it comes down on its feet, stuck nowhere', `
  var [e] = keep(1); quiet(); gone(); setB(e, [150, 56, 131]); e.onGround = true; st(2); var from = Math.round(e.y); Use.act('gaslift'); var top = 0, f = 0;      // (its own brain: a still one is not moved at all)
  for (; f < 300 && (f < 10 || !e.onGround); f++) { st(1); top = Math.max(top, e.y); }
  return { from, top: Math.round(top), end: [e.x, e.y, e.z].map(Math.round), ground: e.onGround, clear: free(e.x, e.y, e.z), secs: +(f / 60).toFixed(1), err: ERRORS };`, v => v.from === 56 && v.top > 120 && v.ground && v.clear);

test('the can: its jet gets the first one on its line along the desk, him or an exterminator, and no one beside it', `
  again(); put(140, 78.5, 41); Use.act('can'); st(2); var on = p.hp; again(); put(90, 76, 41); Use.act('can'); st(2); var far = p.hp;
  again(); put(140, 76, 60); Use.act('can'); st(2); var beside = p.hp; again(); put(248, 76, 38); Use.act('can'); st(2); var worker = p.hp;
  reset(); state = 'play'; var e = dummy(140, 78.5, 41), h0 = e.hp; himAt(248, 76, 38); Use.act('can'); st(2); return { on, far, beside, worker, bot: h0 - e.hp, err: ERRORS };`,
  v => v.on === 3 && v.far === 3 && v.beside === 6 && v.worker === 6 && v.bot === 12);

test('the pizza boxes: whoever is in front of the tower is hurt and put out of their way, whoever is on top comes down, and no one is left in them', `
  var ends = [], bad = [];
  for (const q of [[115, 0, 328], [100, 0, 312], [131, 0, 345], [115, 0, 349.5], [115, 28, 370], [100, 28, 356]]) {
    again(); put(q[0], q[1], q[2]); Use.act('pizza'); sec(1.2); var ok = rest(); ends.push(here().join() + ' hp ' + p.hp); if (!ok || !free(p.x, p.y, p.z)) bad.push(q.join()); }
  again(); put(115, 0, 328); var y = Use.thing('pizza').boxes.map(b => b.y0).join(); Use.act('pizza'); sec(1); var hp = p.hp, y2 = Use.thing('pizza').boxes.map(b => b.y0).join();
  again(); put(126, 0, 395); Use.act('pizza'); sec(1); return { ends, bad, hp, worker: p.hp, y, y2, err: ERRORS };`,
  v => !v.bad.length && v.hp < 6 && v.worker === 6 && v.y === '12,16,20,24' && v.y2 === '0,4,8,12');

test('someone stood where the pizza boxes go back: they wait, and go back once he has gone', `
  again(); gone(); Use.act('pizza'); sec(1); p.hp = p.maxhp; G().you.down = false; put(115, 12, 370); sec(Use.thing('pizza').back + 2); var wait = Use.state('pizza'), at = here();
  put(200, 0, 300); sec(5); return { wait, at, after: Use.state('pizza'), err: ERRORS };`, v => v.wait === 2 && v.at[1] === 12 && v.after === 0);

test('the blanket: walked up onto the bed; pulled down it is no way up, whoever was on it stands on the heap and walks off it; then it is a way again', `
  again(); quiet(); var up2 = () => { put(214, 0, 210); deg(90); walk(130); return here(); }, a = up2();
  put(262, 36, 210); var on = here(); Use.act('ramp'); var ok = rest(), b = here(), clear2 = free(p.x, p.y, p.z), hp = p.hp;
  deg(-90); walk(100); var off = here(); var c = up2(); put(200, 0, 300); sec(Use.thing('ramp').back + 1); var st2 = Use.state('ramp'), d = up2();
  return { a, on, ok, b, clear2, hp, off, c, st2, d, err: ERRORS };`,
  v => v.a[1] >= 52 && v.on[1] > 30 && v.ok && v.b[1] <= 5 && v.clear2 && v.hp === 6 && v.off[0] < 220 && v.c[1] < 10 && v.st2 === 0 && v.d[1] >= 52);

test('someone on the heap or under it when the blanket goes back up: it waits for them', `
  again(); Use.act('ramp'); put(250, 4, 210); sec(Use.thing('ramp').back + 2); var a = Use.state('ramp'), at = here(); put(200, 0, 300); sec(5); return { a, at, b: Use.state('ramp'), err: ERRORS };`,
  v => v.a === 2 && v.at[1] <= 5 && v.b === 0);

test('with the blanket down the exterminators still have a way onto the bed and off it, and to every other place', `
  keep(1); st(5); gone(); var fl = Ways.near(200, 0, 249), bed = Ways.near(366, 53, 199), n0 = Ways.nodes.filter((q, i) => Ways.route(fl, i)).length; Use.act('ramp'); st(2);
  var up1 = !!Ways.route(fl, bed), down = !!Ways.route(bed, fl), lost = Ways.nodes.filter((q, i) => !Ways.route(fl, i)).map(q => q.map(Math.round).join());
  return { n0, up1, down, lost, err: ERRORS };`, v => v.up1 && v.down && v.lost.every(q => { const [x, y, z] = q.split(',').map(Number); return x > 220 && x < 286 && z > 165 && z < 255; }));

test('backing off up on the bed with him coming from the foot of the blanket, an exterminator pulls it down', `
  var [e] = keep(1), j = job('ramp'), s = j.spots[0], f = 0; quiet(); setB(e, [292, 53, 214]);
  for (; f < 400 && !up('ramp'); f++) { himAt(170, 0, 210); e.hp = 4; e.flee = time; e.hurtBy = { who: p, t: time }; st(1); }
  return { state: Use.state('ramp'), secs: +(f / 60).toFixed(1), err: ERRORS };`, v => v.state === 2);

test('the kicked computer: a moment to get clear, then the cables on its left burn whoever is on them, him or an exterminator; its worker is out of it', `
  again(); put(197, 1.2, 36); Use.act('cables'); st(20); var fuse = p.hp; sec(1.2); var on = p.hp; again();
  var far = []; for (const q of Use.thing('cables').bots.spots) { put(q[0], q[1], q[2]); Use.thing('cables').cdT = 0; Use.act('cables'); sec(5); far.push(p.hp); again(); }
  reset(); state = 'play'; var e = dummy(205, 0, 40), h0 = e.hp; himAt(250, 0, 34); Use.act('cables'); sec(2); return { fuse, on, far, bot: h0 - e.hp, err: ERRORS };`,
  v => v.fuse === 6 && v.on < 6 && v.on > 0 && v.far.every(h => h === 6) && v.bot >= 12);

// (whose frag it is: him working it, one hit from its end)
for (const [name, at, him] of [['can', [140, 78.5, 41], [248, 76, 38]], ['pizza', [115, 0, 328], [126, 0, 395]], ['cables', [205, 0, 40], [250, 0, 34]]])
  test('an exterminator got by the ' + name + ' that he worked is his frag', `
    var e = dummy(${at.join(', ')}, 3), r = e.bot, n = G().you.frags; himAt(${him.join(', ')}); Use.act('${name}');
    for (var f = 0; f < 150 && r.body === e && !e.dead; f++) st(1); return { dead: !!e.dead || r.body !== e, frags: G().you.frags - n, deaths: r.deaths, err: ERRORS };`, v => v.dead && v.frags === 1);

K.done();
