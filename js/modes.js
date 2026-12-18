// Tiny Bug Hunter — the two sandbox modes, what they add to the HUD, and the motion tracker.
//   MODES.hunt    nests are hidden about the house: find them and destroy them all. Being squished sends you back to the start.
//                 Points for the bugs killed, the nests, the secrets found and a quick finish; the best is kept.
//   MODES.waves   rounds of bugs come out of the vents, each round worse than the last. One life; the best round and score are kept.
// Other parts are used when they are there (AI.spawn, AI.emerge, Nav.dist, WEAPONS.cutter, Carve.holes, Tonight: the night and
// the twists). Without them the bugs get the original thinking and are simply there, at the vents.
// Both modes also carry, for other parts and for tests: tune (the table below), tracker ({ list: the bugs showing on it now,
// near: cm to the nearest one moving }), inView(x, y, z), zone(), storey(y) and game (this game's own numbers).
// What the player has: the gloves and bare fists (js/hands.js). Where the level has places for things to be found (L.finds:
// { x, y, z, tier, foot }, y 3 above what it stands on; foot: reached from the start on foot, without the hook or the jetpack)
// the hook, the jetpack and the weapons lie about it, dealt to those places afresh each game (see arm), with jars of bug
// poison; elsewhere, or with ?all in the address, everything is in hand from the start.
(function () {
  'use strict';

  // ================= tuning =================
  // Every number of the sandbox modes. A [a, b, c] triple is easy / normal / hard. Distances are cm, times seconds.
  const T = {
    // what a kind is worth: its bite out of a round's budget in Waves, and (times waves.kill) the points for killing it
    cost: { ant: 1, larva: 1, silverfish: 1, roach: 2, fly: 2, moth: 2, spitter: 3, spider: 4, centipede: 4, widow: 7, brute: 9, queen: 40, longone: 250, mother: 250, jumper: 250, megaroach: 400 },      // (longone, mother, jumper, megaroach: js/prowler.js's big ones)
    // kind: [how often it is drawn, the level it first shows up at]. In Waves the level is the round; in Hunt see hunt.guard, hunt.wander and hunt.roam
    mix: { roach: [3, 1], ant: [4, 1], larva: [2, 2], silverfish: [2, 2], fly: [2, 3], spider: [2, 3], moth: [1, 4], spitter: [2, 4], centipede: [2, 6], widow: [1, 8], brute: [1, 11] },
    small: ['ant', 'silverfish', 'larva'],        // stand-ins where the kind that was drawn has no room
    // (Greg 12-17) the wall dwellers: these come out of the vents inside the walls (a level's vents marked wall: true) when any is
    // open, and no other kind does. A nest site is in a wall when its zone's name is one of these.
    wallKinds: ['silverfish', 'centipede'],
    wallZones: /^Inside the .* wall$|^Plumbing chase$|^Over the tub$|^Along the wet wall$/,
    view: 8,                                      // degrees added round the edge of the screen when asking whether the player could see a spot
    litter: 60,                                   // hearts dropped by bugs lying about before the taken ones, then the oldest, are cleared away
    finds: {
      tier: { blaster: 1, grapple: 1, scatter: 2, saltrifle: 2, jet: 2, swatter: 1, spray: 2, air: 2, tape: 1, ball: 2, plasma: 3, rifle: 3, cutter: 3, vacuum: 3, rocket: 3, bomb: 3, glass: 2, cap: 1 },      // what is found, in the order a Waves drop brings what is missing, and the tier of place each goes to (1 near the start, 3 far off)
      extra: ['saltrifle', 'swatter', 'tape', 'air', 'vacuum', 'bomb', 'ball', 'glass'],      // (12-17) dealt after the others, in a new order each game, to the places left once the jars have theirs: a small house has room for only some of them
      spare: 0.25,                                // and this share of the level's find places is kept free of them, so a small place's deal still changes from game to game
      tools: ['grapple', 'jet'],                  // of those, the ones that are not weapons: dealt first, and only to places reached on foot
      poison: [3, 2, 2]                           // jars of bug poison, to places left over
    },
    hunt: {
      hearts: 0.7,                                // the share of the level's heart places with a heart on them: a new deal each game
      nests: [4, 5, 6], apart: 150,               // nests in a game, and how far apart they are kept while the level has room
      guards: [2, 2, 3], guardRad: 30,            // bugs standing by each nest, within this of it (twice this, the far side of a wall, where it is walled in tight)
      guard: [2, 2],                              // their level: [at the nest nearest the start, more for each nest further off]. The first guard of a nest is the nastiest kind of its level that has room there.
      roamers: [14, 18, 22], roamRad: 45,         // bugs loose in the house at the start, within roamRad of a vent or an unused nest site, spread room by room (Greg 12-17: more of them; were 8, 10, 12: see small)
      walls: [2, 3],                              // on a level with vents inside its walls: of the loose ones of a wall kind, walls[0] in every walls[1] go by a site in a wall (a vent inside one, a nest site in one), the rest by any site but a wall vent
      clear: 240,                                 // times D.aggro: a game starts quietly. No loose bug is nearer the player than this, and no nest while the level has sites enough further off.
      roam: 2, heat: 2,                           // level of the loose bugs and of those that come later, plus `heat` for each nest destroyed: it lets in the kinds of the mix that `wander` leaves out
      // (Greg 12-17) the kinds of the loose bugs and of those that come later, by how often each is drawn, all of them from the start.
      // The kinds of the mix not named here (the widow, the stag beetle, the moth) still come by the mix and its level (roam, heat).
      // The nests' guards are drawn from the mix as before. Ant Night and Moths at the Window change these too (js/tonight.js).
      wander: { roach: 3, ant: 3, spider: 2, spitter: 2, larva: 1, silverfish: 1, centipede: 1, fly: 1 },
      // (Greg 12-17) loose bugs that go from room to room while they mind their own business (js/ai.js trip()): this share of those
      // at the start, and this chance for each that comes out later and is not off to food. None sets out before `wait` seconds
      // of the game (the opening stays quiet, as `clear` wants). Each goes to a place (a vent, old food, a find place, a nest site
      // with no nest) in another room, between min and max cm off in a straight line, on its own storey or no more than `climb`
      // off, never inside a hollow thing or a secret's space, nor within `start` of where the player comes back to; `tries` places
      // at random are looked at for one that will do. hover: how high over its place a flyer goes to.
      travel: { share: 1 / 3, later: 0.3, wait: 10, min: 90, max: 450, climb: 160, start: 80, tries: 12, hover: 10 },
      // the level's old food (L.food): a share of it, a new deal each game, has small bugs feeding at it, this many to a place, within
      // rad of it and no nearer the player than near. They scatter when they notice him and come back to it when it is quiet (js/ai.js).
      // A small bug that comes out later goes to the nearest food within lure of where it came out.
      // extra: more feeding places, every one of them fed (js/tonight.js sets them for a night: lamps, warm places), each like the
      // food with its own kinds and bugs, and flyers' hover points round it (hover: [[x, y, z], ...]). pull: { kinds, reach }: a bug of
      // these kinds that comes out later goes to the nearest of them on its floor within reach, in place of food.
      feed: { share: 0.5, bugs: [1, 2, 3], rad: 16, near: 100, lure: 300, kinds: ['roach', 'ant', 'fly'], extra: null, pull: null },
      low: [26, 34, 42], fill: [40, 50, 60],      // while a nest lives: fewer bugs than `low` and more come out, until there are `fill` (Greg 12-17: were 20, 26, 32 and 30, 38, 46)
      every: [4, 3, 2],                           // seconds between those arrivals
      cap: 72,                                    // never more bugs alive than this (was 56)
      // The numbers from before 12-17, kept on a phone (Touch.phone) and where the place is small: by its count of vents, a place
      // with full[0] or fewer keeps these, one with full[1] or more (the farmhouse 35, the bungalow 60: 12 of them inside its walls) gets the whole of the numbers
      // above, one in between its share of the step up (the den and the kingdom, 24 each: about a quarter of it). js/tonight.js
      // scales these with the others.
      small: { roamers: [8, 10, 12], low: [20, 26, 32], fill: [30, 38, 46], cap: 56 },
      full: [20, 35],
      ventMin: 60, ventPick: 3,                   // they come out of one of the `ventPick` nearest vents that are out of sight and at least ventMin from the player
      // points: per unit of a kind's cost (maggots none), a nest, a secret found, being squished; when the house is quiet, quick[1]
      // for every second under quick[0]. The best is kept for each difficulty.
      points: { kill: 10, nest: 500, secret: 300, squished: -150, quick: [900, 5] }
    },
    waves: {
      first: 6, rest: 10,                         // seconds before round 1, and of quiet between rounds
      budget: [[6, 3], [8, 4], [11, 5.5]],        // a round's budget: [in round 1, more each round]
      boss: 5, bossBudget: 0.5, pack: [2, 3, 4],  // every fifth round: this much of the budget, and a pack of brutes (one more each second time) or, every tenth, the queen
      cap: [[6, 2, 40], [8, 3, 50], [10, 4, 60]], // bugs alive at once: [base, more each round, at most]
      burst: [2, 3, 5],                           // they come out [this many at a time, one more every so many rounds, at most]
      gap: [3.5, 0.2, 1.5],                       // seconds between those groups: [in round 1, less each round, at least]
      ventMin: 45, ventPick: 4, patience: 3,      // each group out of one of the nearest vents out of sight, not the same one twice running; after `patience` seconds with none out of sight, the farthest vent will do
      settle: 4,                                  // with nothing left to come, a round ends when every bug sent is accounted for, or the house has been empty this long
      skip: ['silverfish'],                       // kinds no round sends: a silverfish keeps out of the way (with js/ai.js it never bites), and the round would wait on it
      stall: 30, gain: 30, stray: 150,            // `stall` seconds without a kill or a new bug: the bugs out of the player's sight that have not come `gain` nearer meanwhile go back into the walls, and come out again within `stray` of the player, behind their back
      kill: 10, round: 100,                       // points: per unit of a kind's cost, and per round number for clearing it
      hearts: [3, 2, 1], drop: 170,               // the supply drop between rounds: heart pickups in it (each mends 3 hearts), and how far from the player it lands at most (it needs a clear line).
                                                  // With it comes the first weapon not yet found, and before a boss round a jar of bug poison.
      fall: 2                                     // hearts lost by falling out of the world (which is not the end)
    },
    tracker: {
      range: 160, high: 40, nest: 60,             // how far it sees; further above or below than `high` shows hollow; nests show within `nest`
      big: 1.6,                                   // something big (js/prowler.js) shows this many times further off, as a big blip (red; with js/stealth.js its colour says its mood)
      heard: 2,                                   // and for this many seconds after he hears it (bug.heardT), though it holds still; like the rest it shows only while it moves
      scan: 0.2, speed: 5, fade: 1.2,             // it looks this often; slower than `speed` cm/s counts as holding still; a blip not seen moving fades in this long
      tick: [0.14, 1]                             // seconds between ticks: the nearest mover on top of you, or at the edge of its range
    }
  };

  let H = null, W = null;                         // the game in play: hunt's own numbers or waves' own, made new by setup()
  const TR = { list: [], near: Infinity, t: 0, tick: 0, pulse: 1 }, trail = new WeakMap();
  const wasOff = new WeakMap();                   // waves: how far each bug of a round had to go to the player when that was last asked
  const pick3 = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1];
  const rnd = n => Math.random() * n | 0;
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1), s = a[i]; a[i] = a[j]; a[j] = s; } return a; };
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const far = a => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z);
  // the crawl from a place to the player, where js/nav.js is there to tell it: cm, or Infinity when it knows no way
  const crawl = a => { if (Nav.dist) try { const c = Nav.dist(a.x, a.y, a.z); return c >= 0 && c < Infinity ? c : Infinity; } catch (e) { oops('Nav.dist', e); } };
  const way = a => { const c = crawl(a); return c < Infinity ? c : far(a); };      // how far a bug has to go: the crawl, else the straight line
  const cuts = () => Array.isArray(Carve.holes) ? Carve.holes.length : 0;
  const best = () => (S.wavesBest && S.wavesBest[S.diff]) || { round: 0, score: 0 };
  const huntBest = () => (S.huntBest && S.huntBest[S.diff]) || 0;
  const noBugs = params.has('noe');               // the address option: an empty house to look round in
  // back to where the player came in, the way core's die() does it
  function respawn(title, sub, secs) {
    const c = p.back || p.cp; p.back = null;      // (p.back: this time only, somewhere else: js/remains.js)
    p.x = c.x; p.y = c.y; p.z = c.z; p.vx = p.vy = p.vz = 0; p.inv = 2; p.hook = null; p.cling = null; p.fallD = 0; spits = [];
    say(title, sub, secs || 3);
  }
  function nestsLeft() { const es = enemies; let n = 0; for (let i = 0; i < es.length; i++) if (es[i].type === 'nest' && !es[i].dead) n++; return n; }
  // the name of the place the player is in: the first of the level's zones that holds them
  function zone() {
    const x = p.x, y = p.y + 3, z = p.z;
    for (const q of L.zones || []) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) return q.name;
    return 'Off the map';
  }
  // the storey a height is on: 0 below the level's first floor line (the crawl space, the cellar), 1 the main floor, 2 above it (the
  // attic, upstairs). L.floors gives the two lines (none: -1 and 240); L.storeys, where the level has it, names the storeys.
  const storey = y => { const fl = L.floors || [-1, 240]; return y < fl[0] ? 0 : y < fl[1] ? 1 : 2; };
  // could the player be looking at this spot: is it inside the screen's cone (and a little more) with nothing solid in between
  function inView(x, y, z) {
    const ex = p.x, ey = p.y + EYE, ez = p.z, dx = x - ex, dy = y - ey, dz = z - ez, d = Math.hypot(dx, dy, dz), l = lookDir();
    if (d < 2) return true;
    const half = Math.atan(Math.tan(S.fov * Math.PI / 360) * Math.hypot(1, innerWidth / innerHeight || 1.78)) + T.view * Math.PI / 180;
    return (dx * l[0] + dy * l[1] + dz * l[2]) / d > Math.cos(half) && !raycast(ex, ey, ez, dx / d, dy / d, dz / d, d - 1);
  }

  // ================= putting bugs in the house =================
  // a kind for a level (1 at least): any kind already let in, by its share of the mix. With a budget: only what it can still pay for
  // (nothing: undefined). skip: kinds that are not wanted.
  function pick(level, budget, skip) {
    const ok = []; let sum = 0;
    for (const k in T.mix) if (T.mix[k][1] <= Math.max(1, level) && DEFS[k] && !(T.cost[k] > budget) && !(skip && skip.includes(k))) { ok.push(k); sum += T.mix[k][0]; }
    let r = Math.random() * sum;
    for (const k of ok) if ((r -= T.mix[k][0]) < 0) return k;
    return ok[ok.length - 1];
  }
  // A kind for the Hunt's loose bugs and those that come later (one random number, as pick): the hunt.wander table by its weights,
  // and the kinds of the mix it leaves out by the mix's own weights once the level lets them in.
  function loose(level) {
    const Wd = T.hunt.wander, M = T.mix; let sum = 0, last;
    for (const k in Wd) if (DEFS[k]) sum += Wd[k];
    for (const k in M) if (!(k in Wd) && M[k][1] <= Math.max(1, level) && DEFS[k]) sum += M[k][0];
    let r = Math.random() * sum;
    for (const k in Wd) if (DEFS[k]) { last = k; if ((r -= Wd[k]) < 0) return k; }
    for (const k in M) if (!(k in Wd) && M[k][1] <= Math.max(1, level) && DEFS[k]) { last = k; if ((r -= M[k][0]) < 0) return k; }
    return last;
  }
  // the kinds a level lets in, the nastiest first (of two as nasty, the one that came in later)
  const worst = level => Object.keys(T.mix).filter(k => T.mix[k][1] <= level && DEFS[k]).sort((a, b) => T.cost[b] - T.cost[a] || T.mix[b][1] - T.mix[a][1]);
  // has a bug of this kind room with its feet at (x, y, z)
  function fits(type, x, y, z) {
    const d = DEFS[type], e = { x, y, z, r: d.r, h: d.h }, q = nearQ(x - d.r, y, z - d.r, x + d.r, y + d.h, z + d.r);
    for (let i = 0; i < q.length; i++) if (overlap(e, q[i])) return false;
    return true;
  }
  // is this point in one of the level's rooms (the open spaces a bug can be in). A level that lists none: anywhere is.
  const inRoom = (x, y, z) => !L.rooms || L.rooms.some(r => x > r[0] && y > r[1] && z > r[2] && x < r[3] && y < r[4] && z < r[5]);
  // a spot within rad of a place c where this kind has room, a floor under it (flyers need none) and a clear line back to c: [x, y, z], or null.
  // hid: and where the player cannot see it. apart: no clear line is asked for (the far side of a wall will do), only that it is in a room.
  function spot(type, c, rad, hid, apart) {
    const air = type === 'fly' || type === 'moth', half = DEFS[type].h / 2;
    for (let i = 0; i < 14; i++) {                // square to the axes first (the way out of a narrow gap), then anywhere
      const a = i < 4 ? i * Math.PI / 2 : Math.random() * 6.283, d = rad * (0.35 + 0.65 * Math.random()), x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
      const f = raycast(x, c.y + 3, z, 0, -1, 0, 43), y = f ? c.y + 3 - f.t : air ? c.y : NaN, l = Math.hypot(x - c.x, y - c.y, z - c.z);
      if (y === y && fits(type, x, y, z) && (apart ? inRoom(x, y + half, z) : !(l > 1 && raycast(c.x, c.y + 2, c.z, (x - c.x) / l, (y - c.y) / l, (z - c.z) / l, l))) && !(hid && inView(x, y + half, z)))
        return [x, y + (air && fits(type, x, y + 12, z) ? 12 : 0), z];
    }
    return null;
  }
  // a bug of the sandbox: js/ai.js brings its thinking. Without it (or where it made nothing) the original thinking does, and a nest just sits there.
  function put(type, x, y, z) {
    const n = enemies.length;
    if (AI.spawn) try { const e = AI.spawn(type, x, y, z); if (enemies.length > n) return e; } catch (e) { oops('AI.spawn', e); }
    return spawn(type, x, y, z, type === 'nest' ? { brain: 'nest' } : undefined);
  }
  if (!BRAINS.nest) BRAINS.nest = () => {};
  // Stand a bug by a place: the first of these kinds that has room within rad of it, in plain view of it. wide: where none of them
  // has (a nest walled in tight), the first with room anywhere within twice that. Gives back the bug (true where there is
  // none to give); false: no room for any of them.
  function stand(kinds, c, rad, wide) {
    for (const apart of wide ? [false, true] : [false]) for (const k of kinds) { const q = spot(k, c, apart ? rad * 2 : rad, false, apart); if (q) return put(k, q[0], q[1], q[2]) || true; }
    return false;
  }
  const orSmall = type => [type].concat(T.small);
  // Out of a vent it comes. With js/ai.js the bug makes an entrance of it (AI.emerge); without, it is simply there, with a rustle.
  // hid: the vent was picked as out of the player's sight, so the bug must be too.
  // back: it was out before and did not come to the fight (no way from that vent for its kind, or none it would take). This
  // time it comes up on the player's own floor, within waves.stray of them and behind their back, where there is room for that.
  // Gives back the bug, true when the other part keeps the bug to itself for now, or null when there was no room for it.
  function emerge(type, v, hid, back) {
    const b = back && spot(type, p, T.waves.stray, true);
    if (AI.emerge) try { return (b ? AI.emerge(type, b[0], b[1], b[2]) : AI.emerge(type, v.x, v.y, v.z)) || true; } catch (e) { oops('AI.emerge', e); }
    const q = b || spot(type, v, 14, hid) || (fits(type, v.x, v.y, v.z) ? [v.x, v.y, v.z] : spot(type, v, 30, hid));
    if (!q) return null;
    Snd.at('skitter', q[0], q[1], q[2], 0.8);
    return spawn(type, q[0], q[1], q[2]);
  }
  // Where bugs can come out now: the vents at least `min` from the player, nearest first (by crawl distance when js/nav.js can
  // tell it; vents with no way to the player only when there are no others), each marked as in the player's view or not.
  // st: only those of that storey (a twist of js/tonight.js). kind: only those it comes out of (see walled): a wall kind the vents
  // inside the walls while any of them is open, any other kind the vents that are not inside one; all of them where that leaves none.
  const walled = k => T.wallKinds.includes(k);
  function vents(min, st, kind) {
    const all = L.vents && L.vents.length ? L.vents : L.nests && L.nests.length ? L.nests : [L.spawn];
    let out = [];
    for (const v of all) {
      const d = far(v);
      if (d < min || st != null && storey(v.y) !== st) continue;
      const c = crawl(v);
      out.push({ v, d: c < Infinity ? c : d, cut: c === Infinity, seen: inView(v.x, v.y + 1, v.z) || inView(v.x, v.y + 5, v.z) });
    }
    if (kind) { const w = walled(kind), mine = out.filter(c => !!c.v.wall === w); if (w ? mine.some(c => !c.cut) : mine.length) out = mine; }
    const open = out.filter(c => !c.cut);
    return (open.length ? open : out).sort((a, b) => a.d - b.d);
  }
  function giveCutter() { if (WEAPONS.cutter && !p.weapons.includes('cutter')) p.weapons.push('cutter'); }
  // hearts dropped by dead bugs pile up over a long game: past `litter` of them the taken ones go, then the oldest. What the level
  // put out (its hearts, the secrets' loot) and what the game drops (weapons, jars, ammo, glue) stay.
  function tidy() {
    let n = 0;
    for (const k of pickups) if (k.litter) n++;
    if (n <= T.litter) return;
    const left = pickups.filter(k => k.litter && !k.taken), gone = new Set(left.slice(0, Math.max(0, left.length - T.litter)));
    pickups = pickups.filter(k => !(k.litter && (k.taken || gone.has(k))));
  }

  // ================= what the player has =================
  const finding = () => !!(L.finds && L.finds.length) && !params.has('all');      // weapons are found (and not handed out) in this game
  const kitText = () => finding() ? 'You have your gloves and your fists. The grapple hook, the jetpack and the weapons lie about the house'
    + (WEAPONS.cutter ? ', a cutter to make your own way through the walls among them,' : '') + ' with jars of bug poison'
    : 'You have every tool' + (WEAPONS.cutter ? ', and a cutter to make your own way through the walls' : '');
  const FOUND = { blaster: 'A ray pistol: quick shots that reach across a room.', scatter: 'Short range, a wide spray of salt.', spray: 'Hold the trigger: short reach, melts anything close.',
    plasma: 'Lobs a slow shot with a big splash.', rifle: 'One pin, straight and far. Hold right-click (or E) for the scope.', cutter: 'Hold the trigger on drywall or wood to cut a way through.',
    rocket: 'One bottle rocket at a time, and a blast that clears a room. Mind your feet: up close it throws you, and it stings.',
    cap: 'Throw one: where it lands it clinks, and whatever is hunting you goes to look there, not at you.',
    saltrifle: 'The Salt Shaker\'s packets, in a tight shot that carries across a room.',
    swatter: 'Swing it: a wide swat that flattens the small ones together, and knocks flies out of the air. It never runs out.',
    tape: 'Shoot the blade out: it catches a bug and drags it to you, off a ceiling or out of a hole.',
    air: 'Held upside down it sprays cold: a bug frozen solid shatters at a punch, a stomp or a shot.',
    vacuum: 'Hold the trigger to suck up the small ones, let go to fire them back out.',
    bomb: 'Set it off and get clear: the fog fills the room, hurts every bug in it and drives them out of the walls.',
    ball: 'Throw it hard: it bounces round the room and hits whatever it meets, again and again. Pick it up after.',
    glass: 'In a beam of sunlight, hold it on a bug and it burns.' };
  // the short version, for the pickup card (js/toast.js): it shows every time, the long text above only the first
  const TIP = { blaster: 'quick, long reach', scatter: 'short, wide spray', spray: 'hold: melts close', plasma: 'slow, big splash', rifle: 'right-click: scope', cutter: 'cuts drywall, wood',
    rocket: 'big blast: stand back', cap: 'throw: draws it off', saltrifle: 'salt, tight and far', swatter: 'swing: swats a few', tape: 'catch and drag in',
    air: 'freeze, then shatter', vacuum: 'hold: suck, let go: shoot', bomb: 'fogs the room', ball: 'bounces: pick it up', glass: 'burns in sunlight', gloves: 'SHIFT / L1 by wood: climb', grapple: 'right-click / L2 on wood', jet: 'hold SPACE in the air' };
  const tool = k => T.finds.tools.includes(k);
  // a weapon whose part is loaded and that is some use in this level (js/core.js: a def's here())
  const usable = k => { const w = WEAPONS[k]; if (!w) return false; try { return !w.here || !!w.here(); } catch (e) { oops('here ' + k, e); return false; } };
  const have = k => tool(k) ? !!p[k] : p.weapons.includes(k);
  const named = k => WEAPONS[k] ? WEAPONS[k].name : k === 'jet' ? 'the jetpack' : 'the grapple hook';
  // a weapon or a tool lying somewhere: picked up, a weapon goes in hand (no hearts, and where the player comes back to stays where it was)
  function found(kind, x, y, z) {
    return { kind, x, y, z, taken: false, find: true, take(k) {
      const first = !window.Toast || Toast.first(kind), name = (tool(kind) ? (PICKUP_TEXT[kind] || [kind])[0] : WEAPONS[kind].name).toUpperCase();
      if (tool(kind)) { p[kind] = true; if (first) say(...(PICKUP_TEXT[kind] || [kind, ''])); }
      else {
        if (!p.weapons.includes(kind)) p.weapons.push(kind);
        p.wi = p.weapons.indexOf(kind);
        if (window.Ammo && Ammo.tune.guns[ammoOf(kind)]) Ammo.give(kind, WEAPONS[kind].found || Ammo.tune.guns[ammoOf(kind)].found);      // (it comes with a little ammo: its own count, or its ammo's)
        if (first) say(name, (FOUND[kind] || '') + ' Key ' + keyOf(kind) + '.', 5);
      }
      if (window.Toast) Toast.add({ key: kind, title: name, color: PICK_COLOR[kind] || (WEAPONS[kind] || {}).color, sub: tool(kind) ? TIP[kind] || '' : 'Key ' + keyOf(kind) + (TIP[kind] ? '  ' + TIP[kind] : '') });
      puff(k.x, k.y, k.z, 24, [1, 1, 0.4], 25, 0.7);
      sfx(520, 0.12, 'square', 0.05); setTimeout(() => sfx(780, 0.2, 'square', 0.05), 110);
    } };
  }
  function jar(x, y, z) { const j = Hands.jar(x, y, z); j.find = true; return j; }
  // Fists in hand, and the rest: handed out (the Zapper in hand), or dealt to the level's places. The hook and the jetpack first,
  // each to a place reached on foot (of its tier where one is left; with no such place at all, it is handed out), then each
  // weapon to a place of its tier picked at random (none left of that tier: any), then the jars to places left over.
  function arm() {
    const T2 = T.finds;
    p.weapons = WEAPONS.hands ? ['hands'] : [];
    if (!finding()) {
      p.weapons.push('blaster', 'scatter', 'plasma', 'spray'); giveCutter(); if (WEAPONS.rifle) p.weapons.push('rifle'); if (WEAPONS.rocket) p.weapons.push('rocket'); if (WEAPONS.cap) p.weapons.push('cap');
      for (const k of T.finds.extra) if (usable(k)) p.weapons.push(k);
      p.wi = p.weapons.indexOf('blaster'); p.ammo = window.Ammo ? Ammo.start() : null;     // (every gun full)
      return;
    }
    p.ammo = window.Ammo ? Ammo.start() : null;
    p.wi = 0;
    const left = L.finds.slice();
    for (let i = left.length - 1; i > 0; i--) { const j = rnd(i + 1), s = left[i]; left[i] = left[j]; left[j] = s; }
    const deal = (k, ok) => {
      const i = [s => ok(s) && s.tier === T2.tier[k], ok].map(f => left.findIndex(f)).find(i => i >= 0);
      if (i === undefined) return false;
      const s = left.splice(i, 1)[0]; pickups.push(found(k, s.x, s.y, s.z)); return true;
    };
    for (const k of T2.tools) p[k] = !deal(k, s => s.foot);
    for (const k in T2.tier) if (WEAPONS[k] && !T2.extra.includes(k) && left.length) deal(k, () => true);
    const jars = window.Hands ? pick3(T2.poison) : 0;
    const keep = jars + Math.ceil(L.finds.length * T2.spare);
    for (const k of shuffle(T2.extra.filter(usable))) if (left.length > keep) deal(k, () => true);
    for (let n = jars; n > 0 && left.length; n--) { const s = left.pop(); pickups.push(jar(s.x, s.y, s.z)); }
    if (window.Ammo) Ammo.scatter(pick3(Ammo.tune.lying), left);    // and ammo lying about, and stashes of it at far places left over (js/ammo.js)
  }
  // the first thing of the deal not yet found (none: undefined)
  const missing = () => finding() ? Object.keys(T.finds.tier).find(k => (usable(k) || tool(k)) && !have(k)) : undefined;

  // ================= hunt =================
  // n of the level's nest sites, different each game, kept apart while the level has room, the ones close to where the player
  // starts taken last; the one nearest the player first
  function nestSites(n) {
    const pool = shuffle((L.nests || []).slice()), out = [], close = T.hunt.clear * D.aggro;
    pool.sort((a, b) => (far(a) < close) - (far(b) < close));
    for (let apart = T.hunt.apart; out.length < n && pool.length; apart *= 0.7)
      for (let i = 0; i < pool.length && out.length < n; i++)
        if (apart < 1 || out.every(o => Math.hypot(o.x - pool[i].x, o.y - pool[i].y, o.z - pool[i].z) >= apart)) out.push(pool.splice(i--, 1)[0]);
    return out.sort((a, b) => far(a) - far(b));
  }
  // The old food (L.food): small bugs feeding at a share of it, and at every one of the extra places a night may have (feed.extra).
  // A bug with bug.food goes back to it whenever it is minding its own business (js/ai.js). Without js/ai.js they just stand there.
  const meal = f => ({ x: f.x, y: f.y, z: f.z, what: f.what });
  function feeders() {
    const F = T.hunt.feed, ok = f => far(f) >= F.near * D.aggro, food = shuffle((L.food || []).filter(ok));
    let made = 0;
    for (const f of food.slice(0, Math.round(food.length * F.share)).concat((F.extra || []).filter(ok))) {
      const kinds = (f.kinds || F.kinds).filter(k => DEFS[k]);
      let at = null;                              // standing places on the crawl map round it, those on the food's own surface first (and on the food itself)
      if (Nav.spotsNear && !f.hover) try { at = Nav.spotsNear(f.x, f.y + 2, f.z, F.rad, 8, { size: 1, apart: 3 }).sort((a, b) => (Math.abs(a.y - f.y) > 4) - (Math.abs(b.y - f.y) > 4)); } catch (e) { oops('Nav.spotsNear', e); }
      for (let n = pick3(f.bugs || F.bugs); n > 0 && kinds.length; n--) {
        const k = kinds[rnd(kinds.length)], air = k === 'fly' || k === 'moth', h = air && f.hover;
        const s = h ? h[rnd(h.length)] : air ? [f.x + (Math.random() - 0.5) * F.rad, f.y + 9 + Math.random() * 6, f.z + (Math.random() - 0.5) * F.rad] : at ? (at.length ? at.shift() : null) : spot(k, f, F.rad);
        if (!s) continue;
        const e = Array.isArray(s) ? put(k, s[0], s[1], s[2]) : put(k, s.x, s.y, s.z);
        if (e && e !== true) { e.food = meal(f); made++; }
      }
    }
    return made;
  }
  // A bug that just came out, if it is a small one and food lies near: off it goes to feed. One of the kinds a night pulls
  // (feed.pull) goes to the nearest of the night's places instead, where there is one. (Only places on the floor it came out on:
  // the crawl space, the house, the attic. Another floor is a long way round.)
  function lure(e, v) {
    if (!e || e === true) return;
    const F = T.hunt.feed, P = F.pull, st = storey(v.y);
    const nearest = (list, reach) => { let best = null, bd = reach; for (const f of list || []) { const d = Math.hypot(f.x - v.x, f.y - v.y, f.z - v.z); if (d < bd && storey(f.y) === st) { bd = d; best = f; } } return best; };
    const best = (P && P.kinds.includes(e.type) && nearest(F.extra, P.reach)) || (F.kinds.concat(T.small).includes(e.type) && nearest(L.food, F.lure));
    if (!best) return;
    e.food = meal(best);
    if (e.type === 'fly' || e.type === 'moth') {      // (a flyer minding its own business hovers there)
      const h = best.hover && best.hover[rnd(best.hover.length)];
      e.hx = h ? h[0] : best.x; e.hy = h ? h[1] : best.y + 10; e.hz = h ? h[2] : best.z;
    }
  }
  // How many bugs (hunt.roamers, low, fill, cap) for this game: the numbers of hunt.small, and the step up to the full ones by the
  // place's size (H.size: 0 on a phone, see hunt.full). js/tonight.js's night has scaled both already.
  const tri = v => Array.isArray(v) ? pick3(v) : v;
  function crowd(key) { const t = T.hunt, a = tri(t.small[key]), b = tri(t[key]); return Math.round(a + (b - a) * (H ? H.size : 1)); }
  function size() { const f = T.hunt.full; return Touch.phone ? 0 : clamp(((L.vents || []).length - f[0]) / (f[1] - f[0]), 0, 1); }
  // ---- loose bugs that go from room to room (js/ai.js trip(): bug.trip is H.trip) ----
  // a place's room: the widest of the level's zones that holds it (they are listed the most particular first), '' none
  function room(x, y, z) { let r = ''; for (const q of L.zones || []) if (x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1 && z >= q.z0 && z < q.z1) r = q.name; return r; }
  // the places they go to: vents, old food, find places and the nest sites left without a nest; none inside a hollow thing (a
  // huddle's pocket) or a secret's space, nor near where the player starts
  function places(sites) {
    const tv = T.hunt.travel, inside = (q, b, m) => b && q.x > b[0] - m && q.y > b[1] - m && q.z > b[2] - m && q.x < b[3] + m && q.y < b[4] + m && q.z < b[5] + m;
    const shut = (L.huddles || []).map(h => h.thing).concat((L.secrets || []).map(s => s.box)), s0 = L.spawn || p;
    const all = (L.vents || []).concat(L.food || [], L.finds || [], (L.nests || []).filter(s => !sites.includes(s)));
    return all.filter(q => !shut.some(b => inside(q, b, 4)) && Math.hypot(q.x - s0.x, q.y - s0.y, q.z - s0.z) >= tv.start).map(q => ({ x: q.x, y: q.y, z: q.z, room: room(q.x, q.y + 1, q.z) }));
  }
  // Where a bug that goes about goes next: a place in another room, between travel.min and max off in a straight line, on its own
  // storey or no more than `climb` off (js/nav.js's search gives up on long ways between floors), and not by where the player comes
  // back to (p.cp); for a flyer, `hover` over it with a clear line from where it is. `tries` places looked at at random (for a
  // flyer every place, from one at random on: few have a clear line); where none of them is in another room, one in its own room
  // will do (a bug in the attic, a flyer in a corner). None: null (a flyer then goes off along some clear line).
  function nextPlace(e) {
    const tv = T.hunt.travel, P = H && H.places;
    if (!P || !P.length) return null;
    const air = e.type === 'fly' || e.type === 'moth', m = mid(e), here = air ? room(e.hx, e.hy, e.hz) : room(m[0], m[1], m[2]), st = storey(e.y), cp = p.cp || p;
    let own = null;
    for (let i = 0, k = air ? rnd(P.length) : 0, n = air ? P.length : tv.tries; i < n; i++) {
      const q = P[air ? (k + i) % P.length : rnd(P.length)], y = air ? q.y + tv.hover : q.y, dx = q.x - m[0], dy = y - m[1], dz = q.z - m[2], d = Math.hypot(dx, dy, dz);
      if (d < tv.min || d > tv.max || (storey(q.y) !== st && d > tv.climb) || Math.hypot(q.x - cp.x, q.y - cp.y, q.z - cp.z) < tv.start || (q.room === here && own)) continue;
      if (air && (pointSolid(q.x, y, q.z) || raycast(m[0], m[1], m[2], dx / d, dy / d, dz / d, d))) continue;
      const to = air ? { x: q.x, y, z: q.z } : q;
      if (q.room !== here) return to;
      own = to;
    }
    if (own || !air) return own;
    // a flyer that sees no place at all (low down among things): off along the longest clear line of a few, at its height or a little over
    let best = 0, bx = 0, by = 0, bz = 0;
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * 6.283, dx = Math.cos(a), dz = Math.sin(a), dy = (i & 1) * 0.3, l = Math.hypot(1, dy), h = raycast(m[0], m[1], m[2], dx / l, dy / l, dz / l, tv.max), d = (h ? h.t : tv.max) - 10;
      if (d > best) { best = d; bx = m[0] + dx / l * d; by = m[1] + dy / l * d; bz = m[2] + dz / l * d; }
    }
    return best >= tv.min / 2 ? { x: bx, y: by, z: bz } : null;
  }
  // the Hunt's points: what was earned, and a line of it by the score for a moment
  function gain(n, why) { if (!H || !n) return; H.pts += n; H.pop.push({ n, why, t: 2.2 }); }
  const score = () => Math.max(0, H.pts);
  // Something may hold the Hunt's win back when the last nest goes (MODES.hunt.holds: functions; one that says true holds it:
  // js/megaroach.js's fight). It then calls MODES.hunt.win() itself.
  const held = () => (MODES.hunt.holds || []).some(f => { try { return !!f(); } catch (e) { oops('hunt hold', e); return false; } });
  function won() {
    if (state !== 'play') return;
    if (H && GAME === MODES.hunt) {
      const q = T.hunt.points.quick; H.quick = Math.max(0, Math.round((q[0] - time) * q[1])); gain(H.quick, 'quick');
      if (score() > huntBest()) { (S.huntBest || (S.huntBest = {}))[S.diff] = score(); saveSettings(); }
    }
    state = 'win'; shake = 0.8; Snd.ui('win');
    if (document.exitPointerLock) document.exitPointerLock();
  }
  // the secrets found this game (js/secrets.js), said at the end and when paused
  const secrets = () => window.Secrets && Secrets.total ? ' Secrets found: ' + Secrets.found.length + ' of ' + Secrets.total + '.' : '';
  const BUCK = 'You are Buck Fuggs, exterminator, 6 cm tall. ';      // (the hero's name, in every mode's opening words)
  // tonight's night (js/tonight.js), said after the Hunt's other words: ' Tonight: Ant Night.' (a plain night: nothing)
  const night = () => window.Tonight && Tonight.night;
  const tonight = () => night() ? ' Tonight: ' + night().title + '.' : '';
  const shared = { level: 'house', allTools: true, tune: T, tracker: TR, inView, zone, storey };

  MODES.hunt = {
    ...shared, name: 'Sandbox: hunt',
    temper: true,                                 // js/ai.js: the small bugs run from the player, the big ones hunt him now and then, the guards keep their nests
    crowd,                                        // crowd('roamers' | 'low' | 'fill' | 'cap'): how many bugs in this game (for tests)
    get game() { return H; },
    bonus(n, why) { gain(n, why); },             // js/shots.js: a sweet shot's points
    holds: [], win: () => won(),
    setup() {
      if (window.Tonight) try { Tonight.deal(); } catch (e) { oops('Tonight.deal', e); }      // tonight's night first: it changes the numbers below
      const t = T.hunt, sites = noBugs ? [] : nestSites(pick3(t.nests)), n = sites.length;
      H = { total: n, left: n, kills: {}, deaths: 0, cuts: cuts(), more: false, cd: 0, pts: 0, pop: [], found: 0, quick: 0, old: huntBest(), tell: null,
        size: size(), places: null, trip: null };      // (how many bugs: see crowd; the loose bugs that go about: H.trip, given to js/ai.js as bug.trip)
      const hearts = shuffle((L.pickups || []).filter(k => k.kind === 'health'));
      pickups = hearts.slice(0, Math.min(hearts.length, Math.max(1, Math.round(hearts.length * t.hearts)))).map(k => ({ ...k, taken: false }));
      arm();
      H.places = places(sites); H.trip = { from: t.travel.wait, next: nextPlace };      // (there with no nests too: for tests)
      if (!n) return;
      sites.forEach((s, i) => {
        const nest = put('nest', s.x, s.y, s.z), level = t.guard[0] + t.guard[1] * i;
        for (let g = 0; g < pick3(t.guards); g++) { const b = stand(g ? orSmall(pick(level)) : worst(level), s, t.guardRad, true); if (b && b !== true) b.home = nest; }      // (it keeps the nest: js/ai.js)
      });
      // the loose ones: by the vents and the unused nest sites far enough from the player (where none is, by the farthest), a place of
      // each zone in turn, so that every room has its share. A share of them go from room to room (travel). Where the level has
      // vents inside its walls, a wall kind goes by the next site in a wall (a vent inside one, a nest site in a wall's zone)
      // hunt.walls of the time, and no other kind by a wall vent. (A level with none: as before, the same deal.)
      const inWall = a => (L.vents || []).includes(a) ? !!a.wall : T.wallZones.test(a.zone || ''), inWalls = (L.vents || []).some(v => v.wall);
      const by = (L.vents || []).concat((L.nests || []).filter(s => !sites.includes(s))).sort((a, b) => far(b) - far(a)).filter((a, i) => !i || far(a) >= t.clear * D.aggro + t.roamRad);
      const turn = {}, order = shuffle(by).map(a => ({ a, k: turn[a.zone] = (turn[a.zone] || 0) + 1 })).sort((u, v) => u.k - v.k).map(u => u.a);
      const walls = order.filter(inWall), rest = order.filter(a => !a.wall), wk = T.small.filter(walled);      // (wk: the wall kinds' stand-ins)
      let go = 1 - t.travel.share, jw = 0, jr = 0, nw = 0;      // (the first one goes about, then every so many: a share of them, spread room by room)
      for (let i = crowd('roamers'), tries = i * 4; i > 0 && tries > 0 && order.length; tries--) {
        const k = loose(t.roam), w = inWalls && walled(k) && walls.length && nw++ % t.walls[1] < t.walls[0] || !rest.length;
        const b = w ? stand(walled(k) ? [k].concat(wk.filter(s => s !== k)) : orSmall(k), walls[jw++ % walls.length], t.roamRad) : stand(orSmall(k), rest[jr++ % rest.length], t.roamRad);
        if (!b) continue;
        i--;
        if (b !== true && (go += t.travel.share) >= 1 - 1e-9) { go -= 1; b.trip = H.trip; }
      }
      feeders();
      const key = p.weapons.indexOf('cutter') + 1;
      say(L.heading || 'THE HOUSE AT NIGHT', n + (n === 1 ? ' nest is' : ' nests are') + ' hidden in its walls and dark corners. ' + (key ? 'Cut your way in (key ' + key + ')' : 'Find them') + ' and destroy them all.'
        + (finding() ? ' Your fists will not get you far: the hook, the jetpack and the weapons are lying about the house.' : '') + tonight(), 9);
      if (night()) H.tell = ['TONIGHT: ' + night().title.toUpperCase(), night().line];      // its line, once those words are gone (both would not fit the bar)
    },
    update(dt) {
      if (state !== 'play' || !H) return;
      if (H.tell && !msg) { say(H.tell[0], H.tell[1], 7); H.tell = null; }
      const t = T.hunt, es = enemies; let bugs = 0, nests = 0;
      for (let i = 0; i < es.length; i++) if (!es[i].dead && !es[i].maggot && !es[i].prowler && !es[i].huddled) { if (es[i].type === 'nest') nests++; else bugs++; }      // (js/signs.js's maggots are scenery; js/prowler.js's big one is its own; js/huddles.js's sleepers are extra)
      H.left = nests;
      for (const g of H.pop) g.t -= dt;
      H.pop = H.pop.filter(g => g.t > 0);
      const f = window.Secrets ? Secrets.found.length : 0;
      for (; H.found < f; H.found++) gain(T.hunt.points.secret, 'secret');
      track(dt); tidy();
      if (!nests) { if (H.total && !held()) won(); return; }
      // while a nest lives the house never empties
      if (bugs < crowd('low')) H.more = true; else if (bugs >= crowd('fill')) H.more = false;
      if ((H.cd -= dt) > 0 || !H.more || bugs >= crowd('cap')) return;
      H.cd = pick3(t.every);
      const k = loose(t.roam + t.heat * (H.total - nests)), v = vents(t.ventMin, null, k).filter(c => !c.seen).slice(0, t.ventPick);      // (the kind first: it says which vents)
      if (v.length) {
        const c = v[rnd(v.length)].v, e = emerge(k, c, true);
        lure(e, c);
        if (e && e !== true && !e.food && Math.random() < t.travel.later) e.trip = H.trip;      // (of those not off to food, some go about the house)
      }
    },
    onKill(e) {
      if (e.type !== 'nest') { H.kills[e.type] = (H.kills[e.type] || 0) + 1; if (!e.maggot) gain((T.cost[e.type] || 2) * T.hunt.points.kill); return; }
      gain(T.hunt.points.nest, 'nest');
      const m = mid(e), left = H.left = nestsLeft();
      Snd.at('burst', m[0], m[1], m[2]); puff(m[0], m[1], m[2], 30, [0.85, 0.8, 0.55], 50, 0.9, 120, 0.8);
      if (!left) { if (!held()) won(); } else say(left === 1 ? 'ONE NEST LEFT' : left + ' NESTS LEFT', 'The house heard that. What comes out of the walls now will be worse.', 4);
    },
    // squished: the usual way back with full hearts, said in this mode's words. The nests and the cuts stay as they are.
    // (his found weapons, ammo and glue boards stay where he fell, to be run back for: js/remains.js)
    onDeath() { H.deaths++; gain(T.hunt.points.squished, 'squished'); p.hp = p.maxhp; const things = window.Remains ? Remains.drop() : ''; respawn('SQUISHED', things || 'Back to where you came in. The nests are still out there.', things ? 5 : 3); return true; },
    text(kind) {
      const n = H ? H.total : 0;
      if (kind === 'win' && H) {
        const ks = Object.keys(H.kills).sort((a, b) => H.kills[b] - H.kills[a]), all = ks.reduce((s, k) => s + H.kills[k], 0);
        return [(L.quiet || 'THE HOUSE IS QUIET.') + ' All ' + n + ' nests destroyed in ' + clock(time) + '.' + tonight() + ' Bugs killed: ' + all + (all ? ' (' + ks.map(k => (BUGNAME[k] || k) + ' ' + H.kills[k]).join(', ') + ')' : '') + '.'
          + (Carve.holes ? ' Cuts made: ' + Math.max(0, cuts() - H.cuts) + '.' : '') + (H.deaths ? ' Squished ' + H.deaths + (H.deaths > 1 ? ' times.' : ' time.') : '') + secrets()
          + ' ' + score() + ' points' + (H.quick ? ', ' + H.quick + ' of them for being quick' : '') + '.' + (score() > H.old ? ' A new best on ' + S.diff + '!' : ' Best on ' + S.diff + ': ' + H.old + '.'), 'Hunt again'];
      }
      const b = huntBest(), was = b ? ' Best on ' + S.diff + ': ' + b + ' points.' : '';
      return kind === 'title' ? [BUCK + (L.scene || 'The house at night.') + ' Somewhere ' + (L.where || 'in its walls, under its floors and up in the attic') + ' are the nests the bugs come from. ' + kitText() + '. Find the nests and destroy them all.' + tonight() + was, 'Hunt']
        : kind === 'pause' ? ['Paused. Nests left: ' + nestsLeft() + ' of ' + n + '.' + tonight() + secrets() + (H ? ' ' + score() + ' points so far.' : ''), 'Carry on'] : ['Squished.', 'Try again'];
    }
  };

  // ================= waves =================
  const OPENERS = ['Listen. Something is in the walls.', 'More of them. They have your scent.', 'They know where you stand.', 'The walls are full of them.'];
  // the kinds a round sends, in the order they come: the budget spent on what the round lets in, then on a boss round the pack or the queen.
  // tw: the round's twist (js/tonight.js), with budget: times the budget, and kinds: only these
  function plan(round, tw) {
    const t = T.waves, boss = round % t.boss === 0, nth = round / t.boss, b = pick3(t.budget), q = [];
    const skip = tw && tw.kinds ? t.skip.concat(Object.keys(T.mix).filter(k => !tw.kinds.includes(k))) : t.skip;
    let left = Math.round((b[0] + b[1] * (round - 1)) * (boss ? t.bossBudget : 1) * (tw && tw.budget || 1));
    for (let k; (k = pick(round, left, skip)); left -= T.cost[k]) q.push(k);
    if (boss && nth % 2 === 0 && (AI.emerge || L.boss)) q.push('queen');
    else if (boss) for (let i = pick3(t.pack) + (nth >> 1); i > 0; i--) q.push('brute');
    return q;
  }
  function nextRound() {
    const r = ++W.round, boss = r % T.waves.boss === 0;
    let tw = null;                                // the round's twist (js/tonight.js): it is said in place of the usual words, and the HUD shows it
    if (window.Tonight) try { tw = Tonight.twist(r); } catch (e) { oops('Tonight.twist', e); }
    const q = W.queue = plan(r, W.twist = tw);
    W.size = q.length; W.gone = 0; W.cd = 1; W.held = W.calm = W.quiet = W.back = 0;
    say('ROUND ' + r, tw ? tw.line : !boss ? OPENERS[(r - 1) % OPENERS.length] : q[q.length - 1] === 'queen' ? 'She has come down herself.' : 'Something heavy is moving in the walls.', 3);
    Snd.ui('wave');
  }
  // one of the round's bugs leaves its vent. The original queen (no js/ai.js) keeps to her perch instead.
  function send(type, v, hid, back) {
    const B = L.boss, e = type === 'queen' && B && !AI.emerge ? spawn('queen', (B.minX + B.maxX) / 2, B.y, B.z) : emerge(type, v, hid, back);
    if (type === 'queen' && e && e !== true) { e.awake = true; queen = e; }
    if (e && e !== true) wasOff.set(e, way(e));
    return e;
  }
  // hearts, set down some way off along a clear line from the player, on something to stand on
  function supplies() {
    const t = T.waves, ey = p.y + EYE; let s = null, reach = 0;
    for (let i = 0; i < 16 && reach < t.drop; i++) {
      const a = Math.random() * 6.283, dx = Math.cos(a), dz = Math.sin(a), h = raycast(p.x, ey, p.z, dx, 0, dz, t.drop + 6), d = (h ? h.t : t.drop + 6) - 6;
      if (d <= reach) continue;
      const x = p.x + dx * d, z = p.z + dz * d, f = raycast(x, ey, z, 0, -1, 0, 400);
      if (f && f.b.mat !== 'H' && !f.b.launch) { s = { x, y: ey - f.t, z }; reach = d; }
    }
    if (!s) s = { x: p.x, y: p.y, z: p.z };
    pickups = pickups.filter(k => !k.drop);
    for (let i = 0, n = pick3(t.hearts); i < n; i++) {
      const a = i * 6.283 / n, x = s.x + Math.cos(a) * 5, z = s.z + Math.sin(a) * 5, ok = n > 1 && !pointSolid(x, s.y + 2, z);
      pickups.push({ kind: 'health', x: ok ? x : s.x, y: s.y + 2, z: ok ? z : s.z, taken: false, drop: true });
    }
    // the first weapon or tool not yet found comes too (taken from where it was lying), ammo for what runs low, and before a boss round a jar of poison
    const k = missing(), jars = window.Hands && finding() && (W.round + 1) % t.boss === 0;
    if (k) { pickups = pickups.filter(q => q.kind !== k || q.taken); pickups.push(Object.assign(found(k, s.x, s.y + 3, s.z), { drop: true })); }
    if (jars) { const o = pointSolid(s.x + 4, s.y + 2, s.z + 4) ? 0 : 4; pickups.push(Object.assign(jar(s.x + o, s.y + 3, s.z + o), { drop: true, find: false })); }
    // and ammo for the two guns in hand that are lowest, where they are under half full
    let ammo = 0;
    if (window.Ammo && p.ammo) for (const g of Ammo.hungry().slice(0, 2)) {
      if (p.ammo[g] >= Ammo.tune.guns[g].max / 2) continue;
      const a = 2.4 + ammo * 1.3, x = s.x + Math.cos(a) * 7, z = s.z + Math.sin(a) * 7, ok = !pointSolid(x, s.y + 2, z);
      pickups.push(Object.assign(Ammo.pack(g, ok ? x : s.x, s.y + 3, ok ? z : s.z), { drop: true })); ammo++;
    }
    const parts = [k && named(k), ammo && 'ammo', jars && 'bug poison'].filter(Boolean);
    W.drop = s; W.with = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts.join('');
    Snd.at('drop', s.x, s.y + 2, s.z); puff(s.x, s.y + 3, s.z, 24, PICK_COLOR.health, 25, 0.8);
  }
  function endRound() {
    const t = T.waves;
    W.score += t.round * W.round; W.rest = t.rest; saveBest(); supplies();
    say('ROUND ' + W.round + ' CLEARED', 'Supplies have dropped' + (W.with ? ', with ' + W.with : '') + ': follow the pink arrow. Next round in ' + t.rest + ' seconds.', 4);
    Snd.ui('clear');
  }
  function saveBest() {
    const b = best();
    (S.wavesBest || (S.wavesBest = {}))[S.diff] = { round: Math.max(b.round, W.round), score: Math.max(b.score, W.score) };
    saveSettings();
  }

  MODES.waves = {
    ...shared, name: 'Sandbox: waves', plan,
    get game() { return W; },
    bonus(n) { if (W) W.score += n; },           // js/shots.js: a sweet shot's points
    setup() {
      W = { round: 0, rest: noBugs ? Infinity : T.waves.first, queue: [], size: 0, gone: 0, back: 0, left: 0, cd: 0, held: 0, calm: 0, quiet: 0, last: null, drop: null, with: '', score: 0, old: best(), twist: null };
      arm();
      if (!noBugs) say('THE HOUSE AT NIGHT', 'They come out of the walls in waves, each worse than the last. You have one life' + (finding() ? ' and your fists: find the weapons lying about.' : '.'), T.waves.first);
    },
    update(dt) {
      if (state !== 'play' || !W) return;
      const t = T.waves, es = enemies, r = W.round; let bugs = 0;
      for (let i = 0; i < es.length; i++) if (!es[i].dead && es[i].type !== 'nest' && !es[i].prowler && !es[i].maggot) bugs++;      // (a round does not wait on js/prowler.js's big one, nor on scenery: js/signs.js's maggots, js/secrets.js's trail ants)
      W.left = Math.max(bugs + W.queue.length, W.rest > 0 ? 0 : W.size - W.gone);
      if (W.drop && !pickups.some(k => k.drop && !k.taken)) W.drop = null;
      track(dt); tidy();
      if (W.rest > 0) { if ((W.rest -= dt) <= 0) { W.rest = 0; nextRound(); } return; }
      // out they come, a few at a time, each group from another vent (with a twist of one storey, its vents only)
      const c3 = pick3(t.cap), cap = Math.min(c3[2], c3[0] + c3[1] * r);
      if (W.queue.length && (W.cd -= dt) <= 0 && bugs < cap) {
        const st = W.twist ? W.twist.storey : null, all = vents(t.ventMin, st, W.queue[0]), hid = all.filter(c => !c.seen).slice(0, t.ventPick);      // (the vents the first of the group comes out of)
        let from = hid.length > 1 ? hid.filter(c => c.v !== W.last) : hid;
        if (!from.length && (W.held += dt) >= t.patience) from = (all.length ? all : vents(0, st)).slice(-1);
        if (from.length) {
          const c = from[rnd(from.length)], ways = [c].concat(hid.filter(o => o !== c)), inWalls = (L.vents || []).some(v => v.wall);      // a bug with no room at this vent tries the others
          W.last = c.v;
          for (let n = Math.min(t.burst[0] + ((r - 1) / t.burst[1] | 0), t.burst[2], W.queue.length, cap - bugs); n > 0; n--) {
            const type = W.queue.shift(), back = W.queue.length < W.back;      // the fetched ones wait at the end of the queue
            if (back) W.back--;
            // (where the level has vents inside its walls, one of another sort than the group's vent, in a wall or not, comes out of
            // the nearest hidden vents of its own)
            const own = !inWalls || walled(type) === !!c.v.wall ? ways : vents(t.ventMin, st, type).filter(o => !o.seen).slice(0, t.ventPick);
            if (!(own.length ? own : ways).some(o => send(type, o.v, !o.seen, back))) W.size--;
          }
          W.cd = Math.max(t.gap[2], t.gap[0] - t.gap[1] * (r - 1)); W.held = W.quiet = 0;
        }
      }
      // The fight has stalled. The bugs still on their way (nearer than when last asked) are let be; the others the player
      // cannot see are fetched back into the walls, to come out again close by (see emerge).
      if ((W.quiet += dt) >= t.stall) {
        W.quiet = 0;
        for (let i = 0; i < es.length; i++) {
          const e = es[i]; if (e.dead || e.type === 'nest' || e.type === 'queen' || e.prowler || e.maggot) continue;
          const d = way(e), was = wasOff.get(e), m = mid(e);
          wasOff.set(e, d);
          if (was - d < t.gain && !inView(m[0], m[1], m[2])) { e.dead = true; e.y = KILLY - 10; W.queue.push(e.type); W.size++; W.back++; }      // gone below the world: no body is left lying
        }
      }
      if (W.queue.length || bugs) W.calm = 0; else if (W.size <= W.gone || (W.calm += dt) >= t.settle) endRound();
    },
    onKill(e) { if (e.maggot) return; W.score += (T.cost[e.type] || 2) * T.waves.kill; W.quiet = 0; },      // (maggots and trail ants are scenery)
    onDeath() {
      // fell out of the world with hearts to spare: that costs some, and is not the end
      const cost = params.has('god') ? 0 : T.waves.fall;
      if (p.hp > 0 && (p.hp -= cost) > 0) { respawn('FELL OUT OF THE HOUSE', cost ? 'That cost ' + cost + ' hearts.' : 'Back to where you came in.'); return true; }
      state = 'over'; shake = 0.5; saveBest(); Snd.ui('lose');
      if (document.exitPointerLock) document.exitPointerLock();
      return true;
    },
    text(kind) {
      const b = best(), was = b.round ? ' Best on ' + S.diff + ': round ' + b.round + ', ' + b.score + ' points.' : '';
      if (!W) kind = 'title';
      return kind === 'title' ? [BUCK + 'The house at night, and they know you are here. They come out of the walls in waves, each worse than the last. ' + kitText() + '. You have one life.' + was, 'Play']
        : kind === 'over' ? ['OVERRUN in round ' + W.round + ' with ' + W.score + ' points.' + (W.score > W.old.score || W.round > W.old.round ? ' A new best!' : '') + was, 'Try again']
        : kind === 'pause' ? ['Paused in round ' + W.round + ', ' + W.score + ' points.', 'Carry on'] : ['The house is quiet.', 'Play again'];
    }
  };
  on('died', e => { if (W && GAME === MODES.waves && e.type !== 'nest' && !e.prowler && !e.maggot) W.gone++; });
  on('reset', () => { H = W = null; TR.list = []; TR.near = Infinity; TR.t = TR.tick = 0; TR.pulse = 1; });

  // ================= the motion tracker =================
  // Every `scan` seconds it compares where each bug is with where it was. What moved goes on the list; what holds still fades
  // off it, which is the point. While something moves in range a tick sounds, faster the nearer the nearest mover.
  function track(dt) {
    const t = T.tracker;
    TR.pulse = Math.min(1, TR.pulse + dt * 2.2); TR.tick -= dt;
    if ((TR.t += dt) >= t.scan) {
      const es = enemies, px = p.x, py = p.y + 3, pz = p.z, list = TR.list = [], step = t.speed * TR.t, dim = TR.t / t.fade; let nearest = Infinity;
      for (let i = 0; i < es.length; i++) {
        const e = es[i]; if (e.dead || e.type === 'nest' || e.maggot) continue;      // (js/signs.js's maggots never show: they are for the eye)
        const m = mid(e), x = m[0], y = m[1], z = m[2]; let s = trail.get(e);
        if (!s) trail.set(e, s = { x, y, z, a: 0 });
        else { s.a = Math.hypot(x - s.x, y - s.y, z - s.z) >= step ? 1 : s.a - dim; s.x = x; s.y = y; s.z = z; }
        const d = Math.hypot(x - px, z - pz);
        const rg = t.range * (e.prowler ? t.big : 1);      // (js/prowler.js's big one shows from further off)
        if (e.prowler && time - (e.heardT === undefined ? -99 : e.heardT) < t.heard) s.a = Math.max(s.a, 0.999);      // he has just heard it: it shows for a moment, moving or not
        if (s.a <= 0 || d > rg || Math.abs(y - py) > rg) continue;
        list.push(e); if (s.a === 1 && d < nearest) nearest = d;
      }
      TR.near = nearest; TR.t = 0;
    }
    if (TR.near < Infinity && TR.tick <= 0) { const f = TR.near / t.range; TR.tick = t.tick[0] + (t.tick[1] - t.tick[0]) * f; TR.pulse = 0; Snd.ui('ping', 1 - 0.5 * f, 1.25 - 0.4 * f); }
  }

  // ================= HUD =================
  function plate(c, x, y, w, h) { c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(x, y, w, h); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
  // the tracker: a round screen at the bottom right (above the message bar where the window is too narrow to sit beside it).
  // Ahead is up. Dots are bugs seen moving, rings the ones well above or below; amber diamonds are nests close by; the pink cross is the supply drop.
  // the big one's blip by its mood (js/prowler.js with js/stealth.js): grey minding its own business, amber looking for him, red after him
  const BIGCOL = { roam: '#aab2c0', giveup: '#aab2c0', flee: '#aab2c0', lair: '#aab2c0', alert: '#ffb84a', investigate: '#ffb84a', search: '#ffb84a' };
  function radar(c, w, h, drop) {
    const t = T.tracker, R = clamp(Math.round(h * 0.075), 44, 84), cx = w - R - 14, cy = w - 2 * R - 28 >= w / 2 + 476 ? h - R - 14 : h - 132 - R;
    const sy = Math.sin(p.yaw), cw = Math.cos(p.yaw), k = R / t.range, es = enemies, py = p.y + 3, edge = R - 5;
    // where a spot in the world lands on the screen of the tracker, kept inside its rim
    const at = (x, z) => { const dx = x - p.x, dz = z - p.z, a = (dx * cw + dz * sy) * k, b = (dz * cw - dx * sy) * k, l = Math.hypot(a, b), f = l > edge ? edge / l : 1; return [cx + a * f, cy + b * f]; };
    c.beginPath(); c.arc(cx, cy, R, 0, 6.283); c.fillStyle = 'rgba(6,16,10,0.8)'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = 'rgba(120,255,160,0.6)'; c.stroke();
    c.beginPath(); c.arc(cx, cy, R / 3, 0, 6.283); c.moveTo(cx + R * 2 / 3, cy); c.arc(cx, cy, R * 2 / 3, 0, 6.283); c.moveTo(cx, cy - R); c.lineTo(cx, cy + R); c.moveTo(cx - R, cy); c.lineTo(cx + R, cy);
    c.lineWidth = 1; c.strokeStyle = 'rgba(120,255,160,0.18)'; c.stroke();
    if (TR.pulse < 1) { c.beginPath(); c.arc(cx, cy, R * TR.pulse, 0, 6.283); c.strokeStyle = 'rgba(120,255,160,' + (0.5 * (1 - TR.pulse)).toFixed(2) + ')'; c.stroke(); }
    c.fillStyle = '#ffb84a';
    for (let i = 0; i < es.length; i++) {
      const e = es[i]; if (e.type !== 'nest' || e.dead || far(e) > t.nest) continue;
      const q = at(e.x, e.z); c.beginPath(); c.moveTo(q[0], q[1] - 5); c.lineTo(q[0] + 4, q[1]); c.lineTo(q[0], q[1] + 5); c.lineTo(q[0] - 4, q[1]); c.fill();
    }
    c.fillStyle = c.strokeStyle = '#9f9'; c.lineWidth = 1.5;
    for (const e of TR.list) {
      if (e.dead) continue;
      const m = mid(e), y = m[1], q = at(m[0], m[2]), big = e.prowler;
      c.globalAlpha = clamp(trail.get(e).a - TR.t / t.fade, 0, 1);
      if (big) { c.fillStyle = c.strokeStyle = (window.Stealth && Stealth.on && BIGCOL[e.mood]) || '#ff4a36'; c.lineWidth = 2.5; }      // (its colour says what it is doing, when js/stealth.js gives it those moods)
      c.beginPath(); c.arc(q[0], q[1], big ? 6.5 + Math.sin(time * 9) * 1.2 : 3, 0, 6.283); if (Math.abs(y - py) > t.high) c.stroke(); else c.fill();
      if (big) { c.fillStyle = c.strokeStyle = '#9f9'; c.lineWidth = 1.5; }
    }
    c.globalAlpha = 1;
    if (drop) { const q = at(drop.x, drop.z); c.fillStyle = '#ff7aa2'; c.fillRect(q[0] - 4, q[1] - 1, 8, 2); c.fillRect(q[0] - 1, q[1] - 4, 2, 8); }
    if (window.Remains) for (const r of Remains.list) {      // his things, where he fell: a yellow ring, always shown, kept at the rim like the rest
      const q = at(r.x, r.z); c.globalAlpha = 1; c.strokeStyle = '#ffd95a'; c.lineWidth = 2; c.beginPath(); c.arc(q[0], q[1], 5 + Math.sin(time * 5), 0, 6.283); c.stroke();
    }
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(cx, cy - 4); c.lineTo(cx + 3, cy + 3); c.lineTo(cx - 3, cy + 3); c.fill();
    c.font = '10px monospace'; c.textAlign = 'center'; c.fillStyle = 'rgba(160,255,190,0.9)'; c.fillText(TR.near < Infinity ? Math.round(TR.near) + ' cm' : '- -', cx, cy + R - 7);
  }
  on('hud', (c, w, h) => {
    const hunt = GAME === MODES.hunt && H, waves = GAME === MODES.waves && W, x = w - 260;
    if (!hunt && !waves) return;
    const drop = waves && W.drop;
    plate(c, x, 10, 250, drop ? 68 : 50);
    c.textAlign = 'left'; c.font = 'bold 14px monospace'; c.fillStyle = '#ffd95a';
    if (hunt) {
      c.fillText('NESTS LEFT ' + H.left + ' of ' + H.total, x + 12, 31);
      c.font = '13px monospace'; c.fillStyle = '#cde'; c.fillText(zone().slice(0, 28), x + 12, 50);
      c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = 'bold 14px monospace'; c.fillText(String(score()), x + 238, 31); c.textAlign = 'left';
      H.pop.forEach((g, i) => {                  // what was just earned, under the panel, fading
        c.globalAlpha = Math.min(1, g.t / 0.6); c.textAlign = 'right'; c.font = 'bold 13px monospace'; c.fillStyle = g.n < 0 ? '#ff8a7a' : '#ffd95a';
        c.fillText((g.n > 0 ? '+' : '') + g.n + (g.why ? ' ' + g.why : ''), x + 238, 78 + 16 * (H.pop.length - 1 - i)); c.globalAlpha = 1; c.textAlign = 'left';
      });
    } else if (W.twist && W.rest <= 0) {          // a round with a twist: its name by the round's, smaller, and the score a line down
      c.font = 'bold 12px monospace'; c.fillText('ROUND ' + W.round + '  ' + W.twist.tag, x + 12, 31);
      c.textAlign = 'right'; c.fillStyle = '#fff'; c.font = '13px monospace'; c.fillText('SCORE ' + W.score, x + 238, 50);
      c.textAlign = 'left'; c.fillStyle = '#cde'; c.fillText('BUGS LEFT ' + W.left, x + 12, 50);
    } else {
      c.fillText('ROUND ' + W.round, x + 12, 31);
      c.textAlign = 'right'; c.fillStyle = '#fff'; c.fillText('SCORE ' + W.score, x + 238, 31);
      c.textAlign = 'left'; c.font = '13px monospace';
      if (W.rest > 0) { c.fillStyle = '#ffd95a'; c.fillText(W.rest === Infinity ? 'NO BUGS' : (W.round ? 'NEXT' : 'FIRST') + ' ROUND IN ' + Math.ceil(W.rest), x + 12, 50); }
      else { c.fillStyle = '#cde'; c.fillText('BUGS LEFT ' + W.left, x + 12, 50); }
    }
    if (drop) {                                   // where the supplies are: how far, and an arrowhead on a ring round the crosshair
      const dx = drop.x - p.x, dz = drop.z - p.z, dy = drop.y - p.y, sy = Math.sin(p.yaw), cw = Math.cos(p.yaw), a = Math.atan2(dx * cw + dz * sy, dx * sy - dz * cw);
      c.fillStyle = '#ff7aa2'; c.fillText('SUPPLIES ' + Math.round(Math.hypot(dx, dz)) + ' cm' + (dy > 12 ? ', up' : dy < -12 ? ', down' : ''), x + 12, 68);
      c.save(); c.translate(w / 2 + Math.sin(a) * 54, h / 2 - Math.cos(a) * 54); c.rotate(a);
      c.beginPath(); c.moveTo(0, -9); c.lineTo(7, 6); c.lineTo(0, 2); c.lineTo(-7, 6); c.fill(); c.restore();
    }
    radar(c, w, h, drop);
  });
})();
