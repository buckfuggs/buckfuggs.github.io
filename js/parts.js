// Tiny Bug Hunter — js/parts.js: the scavenger hunt (the Hunt only; Greg 12-23: "I have to collect a handful of items", "putting it behind
// the cat, that's a great idea", "one that like is carried by the stalker"; his picks: parts of Buck's ship, a run back to where he came in
// and lift-off, the stalker's hurt off it). The bugs stripped the ship; five of its parts are in the house, one for each kind of trouble.
// The Hunt is won with every nest destroyed, every part found, and him back at the ship.
//   thimble   the nose cone. Against the sleeping cat (js/cat.js), where she lay down first; it stays there when she goes. A place with no
//             cat: deep in a hollow thing, among a huddle asleep (js/huddles.js).                               Gives a heart more.
//   clip      the aerial. Hooked on the stalker, jingling as it goes; driven off or dead (js/prowler.js's 'wound' hook) it drops it. The
//             scavenger hunt always has a stalker (Parts.wanted, asked by js/prowler.js).    Gives the room of the nearest nest, on the map.
//   battery   the power. In a room with its lamp out (js/dark.js); a place with none: the darkest corner.  Gives a flashlight that lasts twice as long.
//   candle    the booster. Stuck in the nest with the worst guards (the farthest one not inside a wall).   Gives every gun he has a full load.
//   marble    the window. Up high.                                                                Gives half as much jetpack again.
// The first four lie at places the levels' own tests have proved can be reached (L.finds), or where he has just been. What falls loose (the clip, the candle)
// is on the map and the tracker, and left lying T.drag seconds is dragged off to a place on foot: a part he cannot get at would lose him the Hunt.
// Then 'home': the way back, with the house after him, the cat up. A death on it sends him back to where the run began (never to the ship). At the ship: 'lift',
// he is locked (js/player.js), the picture is taken from beside it, the parts go on, it goes up; then MODES.hunt.win().
//   Parts.on, .phase ('' 'seek' 'home' 'lift'), .list { kind: { got, pick, how, at } }, .ship { x, y, z, yaw }, .wanted(), .busy() (the house does not go quiet
//   for want of nests), .lifting, .step(dt), .back() (js/modes.js, at a death), .words(kind) (for the menu), .row(), .blips() (js/modes.js's HUD)
// The address: ?parts=off, none of it (tools/harness.js adds that to every test's address that does not name parts=); ?parts=on, whatever the menu says.
// js/models-parts.js draws it all. tools/test-parts.js tests it. Every number is a guess for Greg to tune.
(function () {
  'use strict';
  if (!MODES.hunt || !MODES.hunt.holds) return;
  const T = {
    points: 300,                                  // for each part
    heart: 1, cell: 2, fuel: 1.5,                 // hearts more; the flashlight's time and the jetpack's, times this
    high: 50,                                     // the marble lies at least this far over its floor, if there is such a place free
    near: 150, chime: 4.5,                        // cm: this near a part it chimes softly, every so many s
    jingle: [14, 0.5, 0.22],                      // the clip on the stalker: every so many cm it goes; how loud; and when it means to be quiet
    drag: 180,                                    // s a part that fell loose lies there before the bugs drag it off to somewhere on foot
    run: { every: [1.9, 1.4, 1], most: [6, 9, 12], stir: 22, delay: 3.5 },      // the way home: s between bugs, how many after him at once; s between sending the cat and the stalker; s before it starts
    ship: { r: 3.6, h: 15, reach: 12, off: [26, 34, 44, 58] },      // the ship: its body; how near him it is reached; how far from where he comes in it stands
    lift: { part: 0.28, fire: 1.5, up: 2.4, len: 5.4, fade: 0.6, acc: 34, cam: 36 }      // the end: s between parts going on; the engine; off the floor; all of it; the fade; cm/s2; how far off the picture is taken
  };
  const KINDS = ['thimble', 'clip', 'battery', 'candle', 'marble'];
  const NAME = { thimble: 'NOSE CONE', clip: 'AERIAL', battery: 'POWER CELL', candle: 'BOOSTER', marble: 'WINDOW' };
  const THING = { thimble: 'a thimble', clip: 'a paper clip', battery: 'a button battery', candle: 'a birthday candle', marble: 'a marble' };
  // the clues, by where it is
  const CLUE = { cat: 'It is warm there. It purrs.', huddle: 'Deep in something hollow. You will not be alone in there.', bug: 'It jingles. It moves.', dark: 'Where the lamp has gone out.', corner: 'In the darkest corner.',
    nest: 'Stuck in the nest with the worst guards.', high: 'Up high. Bring the hook or the jetpack.', find: 'Somewhere out of the way.', loose: 'It fell loose. The map shows where.', drag: 'Dragged off. The map shows where.' };
  const BACK = { mother: 12.5, longone: 9.5, jumper: 12.5, megaroach: 19 };      // how high over its feet the clip hangs on each stalker, clear of its back
  const BLUE = [0.55, 0.85, 1];
  for (const k of KINDS) PICK_COLOR['part-' + k] = BLUE;
  const ARG = params.get('parts');
  const wanted = () => GAME === MODES.hunt && ARG !== 'off' && (ARG === 'on' || S.parts !== false);
  const P = window.Parts = { tune: T, kinds: KINDS, names: NAME, on: false, phase: '', list: {}, ship: null, lifting: false, t: 0, wanted, busy, step, back, words, row, blips, clue, fade, go: home, place: null };
  const pick3 = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1], rnd = n => Math.random() * n | 0;
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z), has = k => !!(P.list[k] && P.list[k].got);
  const count = () => KINDS.filter(has).length;

  // ================= places =================
  const B = { x: 0, y: 0, z: 0, r: 1.5, h: 6 };
  function fits(x, y, z, r, h) { B.x = x; B.y = y; B.z = z; B.r = r || 1.5; B.h = h || 5.8; for (const b of touching(B)) if (overlap(B, b)) return false; return true; }
  function clear(x, y, z, a, b, c) { const dx = a - x, dy = b - y, dz = c - z, l = len(dx, dy, dz); return l < 0.01 || !raycast(x, y, z, dx / l, dy / l, dz / l, l); }
  // the floor under (x, y, z) where he could stand: its height, or null
  function floor(x, y, z) {
    if (pointSolid(x, y, z)) return null;
    const f = raycast(x, y, z, 0, -1, 0, 400); if (!f || f.ax !== 1 || (f.b && f.b.mat === 'H')) return null;
    const fy = y - f.t; return fy > KILLY + 5 && fits(x, fy + 0.05, z) ? fy : null;
  }
  function room(x, y, z) { for (const q of L.zones || []) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name; return ''; }
  // how far a place is over the floor of its room (the lowest of the tall zones it is in)
  function high(s) { let f = Infinity; for (const q of L.zones || []) if (q.y1 - q.y0 > 100 && s.x >= q.x0 && s.x < q.x1 && s.y >= q.y0 && s.y < q.y1 && s.z >= q.z0 && s.z < q.z1) f = Math.min(f, q.y0); return f < Infinity ? s.y - 3 - f : 0; }
  const SHUT = /^(in|inside|behind|between|under|over) /i;
  const lying = s => pickups.filter(k => !k.taken && len(k.x - s.x, k.y - s.y, k.z - s.z) < 6);
  // One of these places at random with nothing on it; where every one has something, one with only an ammo pack, which makes way.
  function take(of) {
    const free = of.filter(s => !lying(s).length); if (free.length) return free[rnd(free.length)];
    const pack = of.filter(s => lying(s).every(k => k.ammo)); if (!pack.length) return null;
    const s = pack[rnd(pack.length)]; for (const k of lying(s)) k.taken = true;
    return s;
  }
  const off = s => len(s.x - L.spawn.x, s.y - L.spawn.y, s.z - L.spawn.z);
  function onFoot() { const f = (L.finds || []).filter(s => s.foot), q = f.filter(s => off(s) > 150); return q.length ? q : f; }
  function anywhere() { return take(onFoot()) || take(L.finds || []) || take((L.pickups || []).filter(k => k.kind === 'health')) || { x: L.spawn.x, y: L.spawn.y + 3, z: L.spawn.z }; }

  // lay a part down for him to take
  function lay(k, x, y, z, how) {
    const q = P.list[k]; q.how = how; q.at = room(x, y, z); q.t = 0; q.pending = '';
    pickups.push(q.pick = { kind: 'part-' + k, part: k, x, y, z, taken: false, find: true, take: got });
  }
  const layAt = (k, s, how) => lay(k, s.x, s.y, s.z, how);
  function hideMarble() {
    const up = (L.finds || []).filter(s => !s.foot), top = up.filter(s => high(s) >= T.high && !SHUT.test(room(s.x, s.y, s.z))), s = take(top) || take(up);      // (in the open: not in a wall or a drawer)
    layAt('marble', s || anywhere(), s && top.includes(s) ? 'high' : 'find');
  }
  function hideBattery() {
    const D = window.Dark && Dark.rooms || [], inside = D.length ? (L.finds || []).filter(s => D.some(q => s.x > q.x0 && s.x < q.x1 && s.y > q.y0 && s.y < q.y1 && s.z > q.z0 && s.z < q.z1)) : [];
    const s = take(inside.filter(s => s.foot)) || take(inside); if (s) return layAt('battery', s, 'dark');
    const lit = s => { const l = R.lightAt(s.x, s.y, s.z); return l[0] + l[1] + l[2]; }, by = onFoot().filter(s => lying(s).every(k => k.ammo)).sort((a, b) => lit(a) - lit(b));
    layAt('battery', take(by.slice(0, 3)) || anywhere(), by.length ? 'corner' : 'find');
  }
  function hideCandle() {
    const ns = enemies.filter(e => e.type === 'nest' && !e.dead && !e.maggot), W = MODES.hunt.tune.wallZones, open = ns.filter(e => { const r = room(e.x, e.y + 1, e.z); return !W.test(r) && r !== 'Inside the walls'; });
    const n = open[open.length - 1] || ns[ns.length - 1];      // (js/modes.js puts the nearest first, the worst guards at the last)
    if (!n) return layAt('candle', anywhere(), 'find');
    const q = P.list.candle; q.how = 'nest'; q.pending = 'nest'; q.on = n; q.at = room(n.x, n.y + 1, n.z);
  }
  function hideClip() {
    const e = window.Prowler && Prowler.bug;
    if (!e) return layAt('clip', take((L.finds || []).filter(s => s.tier === 3)) || anywhere(), 'find');
    const q = P.list.clip; q.how = 'bug'; q.pending = 'bug'; q.on = e; q.at = ''; q.run = 0; q.was = mid(e).slice();
  }
  // the thimble waits for the cat: her map takes a few frames, then she lies down (js/cat.js)
  function hideThimble() {
    const q = P.list.thimble;
    if (window.Cat && Cat.on) {
      q.how = 'cat'; q.pending = 'cat';
      if (Cat.state === 'make' || Cat.x < -8e3) return;
      const fx = Math.sin(Cat.yaw), fz = -Math.cos(Cat.yaw);      // beside her: against her belly, else her back, else her nose or her tail
      for (const d of [8.5, 11]) for (const [f, s] of [[3, 1], [3, -1], [-4, 1], [-4, -1], [2.4, 0], [-2.4, 0]]) {
        const x = Cat.x + (s ? fx * f - fz * s * d : fx * f * d), z = Cat.z + (s ? fz * f + fx * s * d : fz * f * d), y = floor(x, Cat.y + 4, z);
        if (y !== null && Math.abs(y - Cat.y) < 3 && clear(Cat.x, Cat.y + 4, Cat.z, x, y + 3, z)) return lay('thimble', x, y + 3, z, 'cat');
      }
    }
    const hs = window.Huddles && Huddles.list.length ? Huddles.list.filter(h => !h.awake).map(h => h.h) : L.huddles || [], h = hs[rnd(hs.length)];
    if (!h) return layAt('thimble', anywhere(), 'find');
    const c = h.pocket; lay('thimble', (c[0] + c[3]) / 2, c[1] + 3, (c[2] + c[5]) / 2, 'huddle');
  }
  // Where something that falls from (x, y, z) comes to lie so that he can get it: under there or close by, in plain view of him; else beside where
  // he last stood; else where he comes in.
  function landing(x, y, z) {
    const s = p.safe || p.cp, ring = (cx, cy, cz, ds, ok) => { for (const d of ds) for (let i = 0; i < (d ? 10 : 1); i++) { const a = i * 0.628 + d, qx = cx + Math.cos(a) * d, qz = cz + Math.sin(a) * d, f = floor(qx, cy, qz); if (f !== null && ok(qx, f + 3, qz)) return { x: qx, y: f + 3, z: qz }; } return null; };
    return ring(x, y, z, [0, 6, 12, 20, 30], (a, b, c) => clear(a, b, c, p.x, p.y + EYE, p.z) || clear(a, b, c, s.x, s.y + 4, s.z))
      || ring(s.x, s.y + 4, s.z, [16, 11, 6, 0], (a, b, c) => Math.abs(b - 3 - s.y) < 2 && clear(a, b, c, s.x, s.y + 4, s.z)) || { x: L.spawn.x, y: L.spawn.y + 3, z: L.spawn.z };
  }
  P.place = { fits, clear, floor, landing, room, high };

  // the ship stands a little way from where he comes in, on the flat, in plain view, clear up to where it will fly
  function park() {
    const s = L.spawn, r = T.ship.r + 2.2;
    for (const d of T.ship.off) for (const a of [0.7, -0.7, 0.45, -0.45, 1, -1, 1.4, -1.4, 0.2, 2, -2, 2.6, -2.6, 3.1]) {
      const x = s.x + Math.sin(s.yaw + a) * d, z = s.z - Math.cos(s.yaw + a) * d, y = floor(x, s.y + 4, z);
      if (y === null || Math.abs(y - s.y) > 1 || !fits(x, y + 0.1, z, r, 45) || !clear(s.x, s.y + 4, s.z, x, y + 4, z)) continue;
      if ([[r, 0], [-r, 0], [0, r], [0, -r]].some(q => { const f = floor(x + q[0], y + 4, z + q[1]); return f === null || Math.abs(f - y) > 0.6; })) continue;
      if (pickups.some(k => Math.hypot(k.x - x, k.z - z) < r + 4 && Math.abs(k.y - y) < 20)) continue;
      return { x, y, z, yaw: Math.atan2(s.x - x, -(s.z - z)), up: 0 };      // (its window to where he comes in)
    }
    return { x: s.x, y: s.y, z: s.z, yaw: 0, up: 0, bare: true };      // (no room for it anywhere: he still has a place to run to)
  }

  // ================= finding them =================
  const GIVES = {
    thimble() { p.maxhp += T.heart; p.hp = Math.min(p.maxhp, p.hp + T.heart); return 'One more heart.'; },
    clip() { const n = nearest(); return n ? 'It picks up the nearest nest: ' + (n.name || 'on the map').toLowerCase() + ' (M).' : 'All quiet: no nests left.'; },
    battery() { p.cell = T.cell; p.batt = 1; return 'Your flashlight lasts twice as long.'; },
    candle() { let n = 0, any = false; if (window.Ammo && p.ammo) for (const w of p.weapons) { const A = Ammo.tune.guns[ammoOf(w)]; if (A) { any = true; n += Ammo.give(w, A.max); } } return n ? 'Every gun you have is full.' : any ? 'Your guns were full already.' : 'You have no gun for it to fill.'; },
    marble() { const k = p.fuel / p.maxFuel; p.maxFuel *= T.fuel; p.fuel = p.maxFuel * k; return p.jet ? 'Your jetpack burns half as long again.' : 'Your jetpack will burn half as long again, once you find it.'; }
  };
  function got(q) {
    const k = q.part, r = P.list[k]; r.got = true; r.pick = null; r.on = null; r.pending = '';
    const says = GIVES[k](), n = count();
    if (r.how === 'cat' && window.Cat && Cat.state === 'sleep' && Cat.wake < Cat.tune.stage[0] && len(Cat.x - q.x, Cat.y - q.y, Cat.z - q.z) < 25) Cat.wake = Cat.tune.stage[0] + 0.02;      // (an ear turns)
    MODES.hunt.bonus(T.points, 'part');
    if (window.Toast) Toast.add({ key: 'part-' + k, title: NAME[k], color: BLUE, sub: 'part ' + n + ' of ' + KINDS.length });
    say('THE ' + NAME[k] + ': ' + THING[k].toUpperCase(), says + (n < KINDS.length ? ' ' + (KINDS.length - n) + ' to go.' : ' That is all of them.' + (nests() ? ' Now the nests.' : '')), 5);
    puff(q.x, q.y, q.z, 24, BLUE, 25, 0.7); Snd.ui('secret');
  }
  const nests = () => { let n = 0; for (const e of enemies) if (e.type === 'nest' && !e.dead && !e.maggot) n++; return n; };
  // the nest the aerial picks up: the nearest one, kept till it is gone. Its room, not its place.
  let sig = null;
  function nearest() {
    if (sig && !sig.e.dead && enemies.includes(sig.e)) return sig;
    let best = null, bd = Infinity;
    for (const e of enemies) { if (e.type !== 'nest' || e.dead || e.maggot) continue; const d = len(e.x - p.x, e.y - p.y, e.z - p.z); if (d < bd) { bd = d; best = e; } }
    if (!best) return sig = null;
    const z = (L.zones || []).find(q => best.x >= q.x0 && best.x < q.x1 && best.y + 1 >= q.y0 && best.y + 1 < q.y1 && best.z >= q.z0 && best.z < q.z1);
    return sig = { e: best, name: z ? z.name : '', x: z ? (z.x0 + z.x1) / 2 : best.x, y: best.y + 1, z: z ? (z.z0 + z.z1) / 2 : best.z };
  }
  // it falls off what had it: the clip off the stalker, the candle out of the nest
  function loose(k, at, title, sub) {
    const s = landing(at[0], at[1], at[2]); P.list[k].on = null; layAt(k, s, 'loose');
    Snd.at('clink', s.x, s.y, s.z, 1, 1.2); puff(s.x, s.y, s.z, 14, BLUE, 25, 0.6);
    P.tell = [title, sub];
  }
  // the 'wound' hook (js/prowler.js): brought down far enough to run for home, or hurt again there
  on('wound', e => { const q = P.list.clip; if (P.on && q && q.pending === 'bug' && q.on === e) loose('clip', mid(e).slice(), 'IT DROPPED THE AERIAL', 'A paper clip, off its back. The map (M) and the tracker show where it fell.'); });

  // ================= the Hunt with it =================
  const others = () => MODES.hunt.holds.some(f => f !== held && f());
  function held() { return P.on && P.phase !== 'done'; }
  MODES.hunt.holds.push(held);
  function busy() { return P.on && P.phase !== 'done' && P.phase !== 'lift' && (P.phase === 'home' || count() < KINDS.length) && !others(); }      // (an end fight has the house to itself)

  let gang = [], bugT = 0, stirT = 0, chimeT = 0, told = false, bare = false, from = null, waitT = 0;
  on('reset', () => { P.on = P.lifting = false; P.phase = ''; P.list = {}; P.ship = null; P.tell = null; P.t = 0; sig = null; gang = []; from = null; told = bare = false; bugT = stirT = chimeT = waitT = 0; });
  on('start', () => {
    if (!(P.on = wanted())) return;
    P.phase = 'seek';
    for (const k of KINDS) P.list[k] = { got: false, pick: null, on: null, how: '', at: '', pending: '', t: 0 };
    hideMarble(); hideBattery(); hideCandle(); hideClip(); hideThimble();
    P.ship = park();
  });
  on('update', dt => {
    if (!P.on || state !== 'play' || P.phase === 'done') return;
    if (P.phase === 'lift') return;
    const Q = P.list;
    if (Q.thimble.pending === 'cat') hideThimble();
    carried(dt);
    const m = (GAME.php || D.php) + (has('thimble') ? T.heart : 0); if (p.maxhp !== m) { p.maxhp = m; p.hp = Math.min(p.hp, m); }      // (the difficulty changed in the middle of it)
    for (const k of KINDS) {                       // what fell loose and was left lying
      const q = Q[k]; if (q.got || q.how !== 'loose' || (q.t += dt) < T.drag || len(q.pick.x - p.x, q.pick.y - p.y, q.pick.z - p.z) < 60) continue;
      const s = anywhere(); q.pick.x = s.x; q.pick.y = s.y; q.pick.z = s.z; q.how = 'drag'; q.at = room(s.x, s.y, s.z);
      P.tell = ['THE BUGS DRAGGED OFF THE ' + NAME[k], (q.at ? 'It turned up here: ' + q.at.toLowerCase() + '. ' : '') + 'The map (M) shows where.'];
    }
    if ((chimeT -= dt) <= 0) {
      chimeT = T.chime; let best = null, bd = T.near;
      for (const k of KINDS) { const q = Q[k].pick; if (!q) continue; const d = len(q.x - p.x, q.y - p.y, q.z - p.z); if (d < bd) { bd = d; best = q; } }
      if (best) Snd.at('ping', best.x, best.y, best.z, 0.55, 1.7);
    }
    body();
    const H = GAME.game;
    if (!msg && !(H && H.tell)) {
      if (!told) { told = true; say('YOUR SHIP IS IN PIECES', 'The bugs carried off five parts of it. Find them, destroy the nests, and fly home. The clues are on the map (M).', 7); }
      else if (P.tell) { say(P.tell[0], P.tell[1], 5); P.tell = null; }
    }
    if (P.phase === 'home') return running(dt);
    if (!H || H.left || !H.total || nests() || others()) return;
    if (count() < KINDS.length) { if (!bare) { bare = true; const n = KINDS.length - count(); say('THE NESTS ARE GONE', (n === 1 ? 'One part' : n + ' parts') + ' of your ship still to find. The clues are on the map (M).', 6); } return; }
    if ((waitT += dt) >= 1.2) home();              // (a breath: what he has just done gets said)
  });
  // the parts that something has: the clip goes where the stalker goes, the candle comes out when its nest does
  function carried(dt) {
    const c = P.list.clip, n = P.list.candle;
    if (c.pending === 'bug') {
      const e = c.on;
      if (e.dead || !enemies.includes(e)) loose('clip', c.was, 'IT DROPPED THE AERIAL', 'A paper clip, off its back. The map (M) and the tracker show where it fell.');
      else {
        const m = mid(e), d = len(m[0] - c.was[0], m[1] - c.was[1], m[2] - c.was[2]); c.was[0] = m[0]; c.was[1] = m[1]; c.was[2] = m[2];
        if (d < 30 && (c.run += d) > T.jingle[0]) { c.run = 0; Snd.at('bell', m[0], m[1], m[2], e.hush ? T.jingle[2] : T.jingle[1], 1.5 + 0.2 * Math.random()); }
      }
    }
    if (n.pending === 'nest') {
      const e = n.on; if (e.dead || !enemies.includes(e)) loose('candle', [e.x, e.y + 3, e.z], 'THE BOOSTER CAME LOOSE', 'A birthday candle, out of that nest. The map (M) and the tracker show where it lies.');
    }
  }
  // the ship is solid to him
  function body() {
    const s = P.ship; if (!s || s.bare || p.y > s.y + T.ship.h || p.y + p.h < s.y) return;
    const dx = p.x - s.x, dz = p.z - s.z, l = Math.hypot(dx, dz) || 1, d = T.ship.r + p.r - l;
    if (d > 0) moveEnt(p, dx / l * Math.min(d, 2), 0, dz / l * Math.min(d, 2));
  }

  // ================= the way home =================
  function home() {
    if (!P.on || P.phase !== 'seek') return;
    P.phase = 'home'; P.t = 0; bugT = T.run.delay; stirT = 0; P.tell = null;
    const s = p.safe || p; from = { x: s.x, y: s.y, z: s.z };
    say('YOU HAVE IT ALL. RUN FOR THE SHIP', 'It stands where you came in. The whole house heard you, and it is awake.', 6);
    Snd.ui('sting', 1, 0.8); shake = Math.max(shake, 0.4);
  }
  function running(dt) {
    P.t += dt;
    if ((stirT -= dt) <= 0) {
      stirT = T.run.stir;
      if (window.Cat && Cat.stir) Cat.stir(true);
      const e = window.Prowler && Prowler.bug; if (e && !e.dead && e.ai && e.mood === 'roam') e.ai.hunger = 0;
    }
    gang = gang.filter(e => !e.dead && enemies.includes(e));
    if ((bugT -= dt) <= 0) {
      bugT = pick3(T.run.every);
      if (gang.length < pick3(T.run.most)) {
        const w = GAME.wander(), e = GAME.arrive(window.Pace && Pace.on ? Pace.swarmKind(w) : Object.keys(w)[rnd(Object.keys(w).length)]);
        if (e && e !== true && e.ai) { e.trip = null; e.ai.keen = true; if (AI.rouse) AI.rouse(e); gang.push(e); }
      }
    }
    const s = P.ship; if (Math.hypot(p.x - s.x, p.z - s.z) < T.ship.reach && Math.abs(p.y - s.y) < 12 && !(window.Death && Death.on)) lift();
  }
  // a death on the way home (js/modes.js onDeath, before he is put back): from where the run began, not at the ship's side
  // It gives what to say of it, if not the Hunt's usual. (dropped: his things were just left where he fell. Not beside those, js/remains.js backTo's rule: then the nearest place on foot that is off from them and from the ship)
  function back(dropped) {
    if (P.on && P.phase === 'seek' && !GAME.game.left && count() < KINDS.length) return 'Back to where you came in. Your ship is still in pieces.';
    if (!P.on || P.phase !== 'home' || !from) return '';
    let c = from; const far = (a, b) => len(a.x - b.x, a.y - b.y, a.z - b.z), r = dropped && window.Remains && Remains.list[Remains.list.length - 1];
    if (r && far(r, from) < Remains.tune.apart) {
      let bd = Infinity;
      for (const f of L.finds || []) { if (!f.foot) continue; const q = { x: f.x, y: f.y - 3, z: f.z }, d = far(q, from); if (d < bd && far(q, r) >= Remains.tune.apart && far(q, P.ship) >= Remains.tune.apart) { bd = d; c = q; } }
    }
    p.back = { x: c.x, y: c.y, z: c.z };
    return 'The ship is still waiting. Run for it.';
  }

  // ================= lift-off =================
  let cam = null, prev = false, ceil = 100, bits = 0, dust = 0;
  function lift() {
    const s = P.ship, V = T.lift; P.phase = 'lift'; P.lifting = true; P.t = 0; bits = 0; dust = 0; msg = null; s.up = 0;
    const f = raycast(s.x, s.y + 20, s.z, 0, 1, 0, 400); ceil = Math.max(0, (f ? f.t : 400) - 6);
    // the picture is taken from his side of it, or wherever there is a clear view
    const a0 = Math.atan2(p.x - s.x, p.z - s.z); cam = null;
    for (const d of [V.cam, V.cam * 0.75, V.cam * 0.5]) { for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const x = s.x + Math.sin(a0 + a) * d, z = s.z + Math.cos(a0 + a) * d; if (fits(x, s.y + 0.5, z) && clear(x, s.y + 6, z, s.x, s.y + 8, s.z)) { cam = { x, y: s.y + 0.5, z }; break; } } if (cam) break; }
    if (!cam) cam = { x: p.x, y: p.y, z: p.z };
    p.hook = null; p.cling = null; p.mantle = 0; p.creep = false; p.h = 6; p.zoom = 1; p.roll = 0; p.vx = p.vy = p.vz = 0; EYE = MOVE.tall.eye; prev = !!K.fire;
    spits = [];
  }
  // one step of it, in place of js/player.js's
  function step(dt) {
    const s = P.ship, V = T.lift, was = P.t, t = P.t += dt;
    p.inv = 1; p.noise = 0; p.jetting = false; p.x = cam.x; p.y = cam.y; p.z = cam.z; p.vx = p.vy = p.vz = 0;
    const press = J.jump || (K.fire && !prev); prev = !!K.fire;
    if (press && t > 0.8 && t < V.len - V.fade) P.t = V.len - V.fade;
    for (; bits < KINDS.length && t >= 0.3 + bits * V.part; bits++) Snd.at('clink', s.x, s.y + 8, s.z, 1, 0.8 + bits * 0.12);
    if (was < V.fire && t >= V.fire) { Snd.at('launch', s.x, s.y, s.z, 1, 0.6); shake = 0.5; }
    if (was < V.up && t >= V.up) { Snd.at('launch', s.x, s.y, s.z, 1, 0.8); shake = 0.9; }
    if (t > V.fire && (dust -= dt) <= 0) { dust = 0.05; puff(s.x, s.y + Math.max(1, s.up), s.z, 3, [1, 0.75, 0.35], 35, 0.5, 20, 0.6); if (s.up < 30) puff(s.x, s.y + 1, s.z, 3, [0.7, 0.68, 0.65], 60, 0.7, 0, 0.8); }
    s.up = t > V.up ? Math.min(ceil, 0.5 * V.acc * (t - V.up) * (t - V.up)) : 0;
    const dx = s.x - p.x, dz = s.z - p.z, d = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, -dz), k = Math.min(1, dt * 7);
    let w = yaw - p.yaw; w -= Math.round(w / 6.28318) * 6.28318; p.yaw += w * k; p.pitch += (Math.atan2(s.y + s.up + 8 - p.y - EYE, d) - p.pitch) * k;
    if (P.t >= V.len) { P.lifting = false; P.phase = 'done'; MODES.hunt.win(); }
  }

  // ================= what is said and shown =================
  // one part's clue: found, or where to look (on Easy, with the room's name)
  function clue(k) {
    const q = P.list[k]; if (!q) return '';
    if (q.got) return 'found';
    return CLUE[q.how] + (q.at && (S.diff === 'easy' || q.how === 'loose' || q.how === 'drag') ? ' (' + q.at + ')' : '');
  }
  function words(kind) {
    if (!P.on) return '';
    const n = count();
    return kind === 'win' ? ' You put the five parts back on your ship and flew home.'
      : kind === 'title' ? ' They have stripped your ship too: find its five parts, destroy the nests, and fly home.'
      : ' Parts of your ship: ' + n + ' of ' + KINDS.length + '.' + (P.phase === 'home' ? ' Run for the ship.' : KINDS.filter(k => !has(k)).map(k => ' ' + NAME[k][0] + NAME[k].slice(1).toLowerCase() + ': ' + clue(k)).join(''));
  }
  // a small picture of each on the HUD: dark till it is found
  function icon(c, k, x, y, lit) {
    c.save(); c.translate(x, y); c.lineWidth = 2; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = lit ? '#8cd9ff' : '#46505c'; c.beginPath();
    if (k === 'thimble') { c.moveTo(-6, 7); c.lineTo(-4, -4); c.quadraticCurveTo(0, -10, 4, -4); c.lineTo(6, 7); c.closePath(); if (lit) c.fill(); c.stroke(); }
    else if (k === 'clip') { c.moveTo(-3, 4); c.lineTo(-3, -4); c.arc(0, -4, 3, Math.PI, 0); c.lineTo(3, 5); c.arc(-1, 5, 4, 0, Math.PI); c.lineTo(-5, -4); c.arc(0, -4, 5, Math.PI, -0.6); c.stroke(); }
    else if (k === 'battery') { c.arc(0, 0, 7, 0, 6.283); if (lit) c.fill(); c.stroke(); c.strokeStyle = lit ? '#123' : '#46505c'; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.moveTo(0, -3); c.lineTo(0, 3); c.stroke(); }
    else if (k === 'candle') { c.rect(-2.5, -3, 5, 11); if (lit) c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(3, -7, 0, -10); c.quadraticCurveTo(-3, -7, 0, -4); if (lit) { c.fillStyle = '#ffd95a'; c.fill(); } else c.stroke(); }
    else { c.arc(0, 0, 6.5, 0, 6.283); c.stroke(); c.beginPath(); c.arc(0, 0, 3.5, 0.6, 3.6); c.stroke(); }
    c.restore();
  }
  // the row under the nests (js/modes.js): the five, and how many
  function row(c, x, y) {
    KINDS.forEach((k, i) => icon(c, k, x + 20 + i * 26, y, has(k)));
    c.font = '13px monospace'; c.textAlign = 'right'; c.fillStyle = '#8cd9ff'; c.fillText(P.phase === 'home' ? 'TO THE SHIP' : 'PARTS ' + count() + ' of ' + KINDS.length, x + 238, y + 5); c.textAlign = 'left';
  }
  // on the tracker (js/modes.js's radar; at: a place's spot on it): what fell loose, and the ship once he is to run for it
  function blips(c, at) {
    if (!P.on) return;
    c.globalAlpha = 1; c.strokeStyle = '#8cd9ff'; c.lineWidth = 2;
    const ring = s => { const q = at(s.x, s.z); c.beginPath(); c.arc(q[0], q[1], 5 + Math.sin(time * 5), 0, 6.283); c.stroke(); };
    for (const k of KINDS) { const q = P.list[k]; if (q.pick && (q.how === 'loose' || q.how === 'drag')) ring(q.pick); }
    if (P.phase === 'home') ring(P.ship);
  }
  if (window.Blueprint && Blueprint.pins) Blueprint.pins.push(() => {
    if (!P.on) return [];
    const out = [{ x: P.ship.x, y: P.ship.y + 1, z: P.ship.z, color: '#8cd9ff', text: 'YOUR SHIP' }], n = has('clip') && nearest();
    for (const k of KINDS) { const q = P.list[k]; if (q.pick && (q.how === 'loose' || q.how === 'drag')) out.push({ x: q.pick.x, y: q.pick.y, z: q.pick.z, color: '#8cd9ff', text: NAME[k] }); }
    if (n) out.push({ x: n.x, y: n.y, z: n.z, color: '#ffb84a', text: 'A NEST: ' + (n.name || 'HERE').toUpperCase() });
    return out;
  });
  // the fade to black at the end of it (js/hud.js draws nothing else then)
  function fade(c, w, h) { const k = clamp((P.t - T.lift.len + T.lift.fade) / T.lift.fade, 0, 1); if (k > 0) { c.fillStyle = 'rgba(0,0,0,' + k.toFixed(3) + ')'; c.fillRect(0, 0, w, h); } }
  on('hud', (c, w, h) => {
    if (!P.on || state === 'title') return;
    if (state !== 'play') return;
    if (window.Blueprint && Blueprint.open) {      // the clues, with the map
      // (down the side of the sheet where there is room for it; on a narrow screen under the sheet's left corner)
      const side = Blueprint.left ? Blueprint.left(w, h) - 24 : 0; let tall = side >= 200, wd = Math.min(side, 300), lines = [];
      c.font = '12px monospace';
      if (tall) {
        const cols = Math.floor((wd - 48) / c.measureText('0').width);
        for (const k of KINDS) {
          lines.push([k, NAME[k], true]); let l = '';
          for (const v of clue(k).split(' ')) { if (l && (l + ' ' + v).length > cols) { lines.push(['', l]); l = v; } else l += (l ? ' ' : '') + v; }
          lines.push(['', l]);
        }
        if (96 + 80 + lines.length * 16 > h) tall = false;      // (a phone on its side: too low for it)
      }
      if (!tall) { wd = 470; lines = KINDS.map(k => [k, NAME[k] + ': ' + clue(k)]); }
      const x = 12, lh = tall ? 16 : 21, gap = tall ? 8 : 0, ht = 40 + lines.length * lh + gap * 5, y = tall ? 96 : h - ht - 14;
      P.panel = [x, y, wd, ht];
      c.fillStyle = 'rgba(10,16,24,0.88)'; c.fillRect(x, y, wd, ht); c.strokeStyle = 'rgba(140,217,255,0.5)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, wd - 1, ht - 1);
      c.textAlign = 'left'; c.font = 'bold 13px monospace'; c.fillStyle = '#8cd9ff'; c.fillText((tall ? 'YOUR SHIP  ' : 'PARTS OF YOUR SHIP  ') + count() + ' of ' + KINDS.length, x + 12, y + 20);
      let v = y + 42, of = '';
      lines.forEach((q, i) => {
        if (q[0]) { of = q[0]; if (i) v += gap; icon(c, of, x + 20, v - 4, has(of)); }
        c.font = '12px monospace'; c.fillStyle = has(of) ? '#7d8894' : q[2] ? '#8cd9ff' : '#e6eef6'; c.fillText(q[1], x + 38, v); v += lh;
      });
    }
    if (P.phase === 'home') {                      // the way to the ship, at the top
      const s = P.ship, dx = s.x - p.x, dz = s.z - p.z, dy = s.y - p.y, sy = Math.sin(p.yaw), cw = Math.cos(p.yaw), a = Math.atan2(dx * cw + dz * sy, dx * sy - dz * cw);
      const text = 'RUN FOR THE SHIP   ' + Math.round(Math.hypot(dx, dz)) + ' cm' + (dy > 12 ? ', up' : dy < -12 ? ', down' : ''), y = 90;
      c.font = 'bold 15px monospace'; c.textAlign = 'center'; const tw = text.length * 9 + 50;
      c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(w / 2 - tw / 2, y - 16, tw, 26); c.fillStyle = '#8cd9ff'; c.fillText(text, w / 2 - 12, y + 2);
      c.save(); c.translate(w / 2 + tw / 2 - 18, y - 3); c.rotate(a); c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 6); c.lineTo(0, 2); c.lineTo(-6, 6); c.fill(); c.restore(); c.textAlign = 'left';
    }
  });
  on('draw', () => {
    const M = window.PARTMODELS, s = P.ship; if (!P.on || !M || !s) return;
    if (!s.bare || P.lifting) { const t = P.t, V = T.lift; if (R.visible(s.x, s.y + s.up + 8, s.z, 14)) M.ship(s.x, s.y + s.up, s.z, s.yaw, k => P.phase === 'done' || (P.lifting && KINDS.indexOf(k) < bits), P.phase === 'done' ? 1 : P.lifting && t > V.fire ? Math.min(1, (t - V.fire) * 1.5) : 0); }
    const c = P.list.clip, n = P.list.candle;
    if (c.pending === 'bug' && !c.on.unseen) { const e = c.on, m = mid(e), u = e.up || [0, 1, 0], d = (BACK[e.type] || e.h + 2.5) - e.h / 2; if (R.visible(m[0], m[1], m[2], 14)) M.part('clip', m[0] + u[0] * d, m[1] + u[1] * d, m[2] + u[2] * d, time * 0.7, 0, 0.5 + 0.25 * Math.sin(time * 6), 1.7, 0.75); }
    if (n.pending === 'nest') { const e = n.on; if (R.visible(e.x, e.y + 5, e.z, 10)) M.part('candle', e.x + 0.8, e.y + e.h * 0.75 + 1.6, e.z, 0.4, 0.25, 0.4, 1); }
  });
})();
