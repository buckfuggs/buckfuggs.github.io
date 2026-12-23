// Buck Fuggs — the Deathmatch (Greg 12-18: "hunting other people, other exterminators"; it took Waves' place as the sandbox's second mode).
// You against the exterminators (1 to 7, the menu's S.bots, 3 at first) in an arena (the den, the Roach Kingdom, the workshop, the kitchen: js/core.js ARENAS, the menu's S.arena): first to
// the menu's S.frags frags (10 at first), or the most when its S.mins minutes (5 at first) run out; either can be none, not both (limits()).
//   The exterminators are bugs in `enemies` (type 'exterminator', e.bot = their row of the table), so every weapon, rayBug, the
//   kill marks and the sweet shots work on them as they are. Their brain is BRAINS.exterminator (js/bots.js: each one is a
//   body moved by the player's own movement code), their model MODELS.exterminator (js/models-buck.js). Each has `T.hp`
//   whatever the difficulty; only a Pin Rifle shot in the head (DEFS.exterminator.head), a rocket landing on it or a poisoned
//   punch kills one at once.
//   Items: the arena's find places reached on foot (L.arena.finds where the level has them, else L.finds; foot: true) each hold one thing for the whole match, dealt at the
//   start: the guns of `T.guns`, the hook and the jetpack, a jar of bug poison, the rest ammo packs; the places high up hold ammo.
//   The thrown things of `T.thrown` (the Cherry Bomb, js/cherry.js) after those, and each time one comes back, somewhere else
//   (Greg 12-20: "The cherry bombs always show up in the same place"): see deal() and moveThrown().
//   Taken, a thing comes back where it was after `T.again[sort]` seconds. Hearts only with the menu's Health pickups on (S.dmHearts,
//   off at first; Greg 12-20: "do away with health pickups in deathmatch", "maybe make it an option"): then the level's heart places hold
//   them (one on top of something else's place: beside it, heartsAt()), back the same way, and bugs killed drop them; off, none anywhere (`noHearts`: js/core.js, js/secrets.js).
//   He starts and comes back with `T.kit` (the fists and the Salt Shaker, and the gloves).
//   A death: the death beat (js/death.js, the mode's `beat`), an exterminator's frag then the killcam (js/killcam.js), then back at the place farthest from where the others could see him.
//   A death within `T.blame` s of an exterminator's hit is that one's frag; any other death (a fall, his own rocket, a bug) is
//   one off his own. After a hit he is safe for `T.inv` s only (the mode's `inv`, in place of D.inv's full second: steady fire
//   would be wasted on him otherwise).
//   The guns' numbers are the mode's own where `T.arms` names one (js/core.js tuned(): the Zapper, the Salt Shaker, the Bug Spray, the Salt Rifle, the Hot Sauce,
//   the rocket's blast and its maker's share of it, the punch, the poison's time), for him and the exterminators alike but for a gun's `head` and `pad` (his only); the Hunt and the Campaign keep theirs.
//   A few roaches go about the room (`T.roaches`), topped up from the vents. No nests, no huddles, no big bug, no tracker.
//   Fair for live players (Greg 12-20, "all of them sound good"; tools/test-dm-fair.js). Each is a rule of the mode, the same for
//   him and the exterminators; the difficulty changes only their skill:
//     one life   his hearts are an exterminator's life: `T.hp` / js/bots.js's `heart` = 6 on every difficulty (the mode's `php`),
//                and a hit costs its real amount, parts of a heart too, on Easy as well (js/core.js hurt(), js/bots.js pay()).
//     no knock   a hit does not throw him or break his climb or hook (the mode's `noKnock`), but a punch (js/bots.js sets
//                Hit.knock) and a rocket's blast (its own shove, js/rocket.js) do; so does a hot floor.
//     drops      someone killed drops the gun in hand where they fell (dropGun: a gun of `T.guns`, not the kit's), for `T.drop` s;
//                an exterminator drops what it had picked up (Greg 12-22, "I want to be able to grab the jetpack off of the bots
//                when they die": dropAll): its jetpack with the fuel left in it, the gun in its hand with the ammo left for it,
//                and with Health pickups on a small heart (`T.heart` hearts). Never its kit. What lay on the map comes back
//                on its own timer all the same. They lie where he can get at them on foot (landing);
//                the rocket launcher and the Pin Rifle come back slower than the other guns (`T.again.rocket`, `.rifle`).
//     regain     with Health pickups off, anyone not hit for `T.regain.after` s gets life back at `T.regain.rate` a second.
//     safe       back from a death he is safe `T.safe` s: hits then are not owed (the mode's `safe`, js/bots.js); his guns are
//                held `T.hold` s, and his first shot or punch ends the safe time.
//     falls      a long drop costs him Normal's hearts on every difficulty and never his last (the mode's `falls`, js/player.js).
//     running    costs no stamina, so nobody gets winded (the mode's `freeRun`, js/player.js; picked over keeping stamina and
//                dropping only the winded crawl: one rule, nothing to explain on the HUD).
// For other parts: MODES.deathmatch.game ({ rows, you, over, feed }), .tune, .credit(bot, row): who hit the exterminator last
// (js/bots.js sets e.lastBy and Hit.by 'bot' before its dmgEnemy), .blame(row): an exterminator hit him (before its hurt()),
// .spot(away): the farthest place from where those in `away` could see it, .slots: the item places, .dropGun(kind, x, y, z),
// .landing(x, y, z): where a drop from there lies,
// .php, .noKnock, .freeRun, .safe (above), .killer(): whose frag his death now would be and with what (js/killcam.js).
// The timed power-ups (Greg 12-22) are slots of sort 'power': js/powerups.js.
// The scoreboard: Tab held (the controller's Select, by the mode's `pad`) shows everyone's frags and deaths over the game.
// Sweet shots (js/shots.js) name a great frag of his (HEADSHOT, LONG SHOT, ...) without points: the mode has no bonus().
// Address: ?mode=deathmatch (the menu's arena; &level=kingdom or workshop picks one), with noe: no exterminators and no roaches.
(function () {
  'use strict';
  const T = {
    frags: 10, mins: 5,                           // the match, till he picks his own (the menu's S.frags and S.mins; 0: none): first to this many frags, or the most after this many minutes
    names: ['Rusty', 'Mags', 'Nails', 'Grub', 'Dusty', 'Moss', 'Flint'],      // the exterminators, the first S.bots of them (js/models-buck.js COLORS: one colour each)
    bots: [1, 7, 3],                              // how many: the fewest and most the menu offers, and the first pick (7: about 1.5 ms a frame of bots)
    hp: 24,                                       // an exterminator's life, the same on every difficulty (that is its skill: js/bots.js), and his, in bug damage (32 till Greg 12-22:
                                                  // "it's just too hard to frag anyone with smaller weapons"). Only a Pin Rifle shot in the head (DEFS head), a rocket that lands
                                                  // on a body and a poisoned punch (30) kill at once: everything else stays under it (the Pin Rifle 12, a rocket's blast 20, the Cherry Bomb 20)
    // The guns' numbers in this mode only (Greg 12-20, after the audit: four guns took 4 s or more to kill with every shot landing; the aim, about 1.5 to 3 s
    // each at its own range; Greg 12-22, faster shots: with the crosshair dead on one sidestepping 50 cm off, 5% of the Salt Shaker's grains landed). `head`: the
    // times over HIS shots do in an exterminator's head (none of theirs in his; the Pin Rifle's kills). js/core.js tuned() reads it, for his shots and the exterminators' alike; a gun or number not here is as everywhere else.
    arms: {
      blaster: { dmg: 2, speed: 900, head: 2 },   // the Zapper: 1 and 320 cm/s elsewhere (a bolt a walking man cannot sidestep at mid range)
      scatter: { dmg: 1.5, speed: 900, head: 1.5, pad: 1.6 },      // the Salt Shaker, each of 8 grains: 1 and 270 cm/s elsewhere, the reach the same; `pad`: how much bigger than an exterminator HIS grains count it (0.8)
      spray: { dmg: 0.75 },                       // the Bug Spray: 0.5 (2.8 s, now 1.9 s: better than the Salt Shaker only right up close)
      saltrifle: { dmg: 1.5, head: 1.5 },         // a grain of the Salt Rifle: 1
      plasma: { direct: 10, radius: 24 },         // the Hot Sauce: a shot that lands on a body does this besides the splash's 6 (two hits kill); the splash reaches 24 cm, not 16
      rocket: { dmg: 20, radius: 30, self: 0.5, direct: 999, straight: 1 },      // a rocket that lands on a body kills it, him or an exterminator (Greg 12-20: "a one-hit kill if you get hit with it directly"; elsewhere the blast's 26 at most). `dmg`: the blast at its middle, 26 elsewhere: beside a body it never kills from full life. `straight`: it goes where it was aimed, his and theirs: no droop, the wobble about its line, and his leaves along his look where the tube's way is shut and his eye's is not (Greg 12-20: "dead-on shots ... it doesn't seem to have an effect": elsewhere it sinks and strays some 7 cm in 140, so dead on a body across the room it met the floor short of it). The rocket's blast: 30 cm, not 42 (seven of his heights); its maker takes half of it, he in whole hearts rounded down (elsewhere his own costs him one heart at most, an exterminator's all of it)
      hands: { dmg: 6, poison: 18 }               // a punch: 2 elsewhere; seconds a jar of bug poison lasts: 30 elsewhere
    },
    inv: 0.25,                                    // his safe time after a hit
    safe: 2,                                      // and after he comes back
    back: 2.5,                                    // an exterminator comes back this long after its death
    blame: 4,                                     // a death this soon after an exterminator's hit is its frag
    kit: ['hands', 'scatter'],                    // what he has at the start and when he comes back (and the gloves); the second comes to hand
    guns: ['blaster', 'saltrifle', 'spray', 'plasma', 'rifle', 'rocket'],      // the guns lying about, one place each
    thrown: ['cherry'],                           // and the thrown things (js/cherry.js), each at a place left on foot, a different one each match and each time it comes back (`toss`)
    clear: 25,                                    // cm at least between any two places things lie (heartsAt; tools/test-spots.js)
    // where a thrown thing lies: at least `start` cm from where he starts; one at random of the `share` of such places farthest
    // from the guns, tools and the jar, not one of the last `past` it lay at. With fewer than `min` places on foot left over (the
    // Roach Kingdom: one), standing nodes of the bots' map within `high` cm of the floor he starts on are places too, `apart` cm
    // from everything dealt and from each other
    toss: { start: 120, share: 0.6, past: 2, min: 4, apart: 60, high: 25 },
    tools: ['grapple', 'jet'],                    // and these, one place each
    again: { gun: 20, tool: 30, thrown: 20, ammo: 15, health: 20, poison: 90, rocket: 45, rifle: 35 },      // seconds before a thing taken is back, by its sort; a gun named here: its own (the two that kill quickest come back slower)
    drop: 25,                                     // seconds what someone killed dropped lies where they fell
    heart: 1,                                     // hearts in the small heart an exterminator drops, with Health pickups on (one lying about: 3)
    land: { across: 100, up: 25, step: 3, lip: 2.5, tries: 8, apart: 7 },      // a drop lies where it fell if a standing node of the bots' map is within `across` cm (`up` in height; the nearest `tries` of them) and the floor leads straight there (looked at every `step` cm, no more than `lip` up or down between two looks); else at the nearest node. Things dropped together lie `apart` cm from the first
    regain: { after: 5, rate: 1 },                // with Health pickups off: not hit for `after` s, life comes back at `rate` a second (of `hp`: a heart in 4 s), for him and the exterminators alike
    hold: 0.4,                                    // his guns are held this long as he comes back (the press that skipped the death beat is no shot); his first shot or punch ends `safe`
    poison: 30,                                   // the jar first comes out this far into the match
    roaches: [4, 5, 6], every: 8,                 // roaches going about (easy / normal / hard), and seconds between one coming out when short
    near: 30,                                     // an exterminator never comes back within this of another one, or of him
    feed: 4                                       // seconds a line of the frag list stays
  };
  const pick3 = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1];
  const rnd = n => Math.random() * n | 0;
  const noBugs = params.has('noe');
  const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  let M = null;                                   // the match in play: { rows, you, over, feed, slots, roachT }
  const kit = () => MODES.hunt && MODES.hunt.kit;

  DEFS.exterminator = { r: 1.5, h: 6, hp: T.hp, dmg: 0, head: 4.95, headR: 0.55 }; BUGNAME.exterminator = 'Exterminator';      // head: from this height up it is the head, so wide each way (js/core.js headHit())
  if (!BRAINS.exterminator) BRAINS.exterminator = () => {};      // (a stand-in: js/bots.js puts the real one here)
  KEYMAP.Tab = 'scores'; ACTION_TEXT.scores = 'held, in the Deathmatch: the scoreboard (Select there too, in place of the controls page)';

  // how many exterminators: the menu's S.bots, kept to T.bots's range; and that in words
  const count = () => Math.max(T.bots[0], Math.min(T.bots[1], Math.round(+S.bots) || T.bots[2]));
  // the match's limits: frags to win and seconds, from the menu (Infinity: none; never both: then the time is T.mins)
  function limits() {
    const f = +S.frags >= 0 ? Math.round(+S.frags) : T.frags, m = +S.mins >= 0 ? +S.mins : T.mins;
    return { frags: f || Infinity, time: (m || (f ? 0 : T.mins)) * 60 || Infinity };
  }
  // the goal in words: 'First to 10 frags in 5:00 wins.', 'First to 10 frags wins.', 'The most frags in 5:00 wins.'
  const goal = () => { const l = limits(); return (l.frags < Infinity ? 'First to ' + l.frags + ' frags' : 'The most frags') + (l.time < Infinity ? ' in ' + clock(l.time) : '') + ' wins.'; };
  // the clock: the time left, or with no time limit the time played
  const left = () => { const l = limits(); return l.time < Infinity ? clock(Math.max(0, l.time - time)) + ' left' : clock(time) + ' played'; };
  const word = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'][n] || String(n), cap = w => w[0].toUpperCase() + w.slice(1);

  // ---- places ----
  // where a thing lies (its y is 3 over what it stands on) and where feet stand there
  const feet = f => ({ x: f.x, y: f.y - 3, z: f.z });
  // the arena's find places: its own list where it has one (the kitchen: L.arena.finds, kept apart from L.finds so its test Hunt is as it was)
  const finds = () => (L.arena && L.arena.finds) || L.finds || [];
  // (only those on the bots' map: a place on foot it leaves off, a one-way hollow, holds nothing and is no place to come back,
  // or he could camp where no exterminator goes: the Roach Kingdom's hoodie heap)
  const onMap = s => { if (!Ways.on) return true; const v = Ways.nodes[Ways.near(s.x, s.y, s.z)]; return Math.hypot(v[0] - s.x, v[2] - s.z) < 15 && Math.abs(v[1] - s.y) < 10; };
  const places = () => finds().filter(f => f.foot).map(feet).filter(onMap).concat(L.spawn ? [{ x: L.spawn.x, y: L.spawn.y, z: L.spawn.z }] : []);
  // could an eye at (ex, ey, ez) see a body standing at s
  const sees = (ex, ey, ez, s) => { const dx = s.x - ex, dy = s.y + 5 - ey, dz = s.z - ez, d = Math.hypot(dx, dy, dz); return d < 1 || !raycast(ex, ey, ez, dx / d, dy / d, dz / d, d - 1); };
  // The place farthest from where the others could see it: away is a list of bodies ({ x, y, z } feet, eyes 5 over). One none of
  // them sees beats any one that is seen; then the farther from the nearest of them the better. Of the best three, one at random.
  function spot(away) {
    const all = places().map(s => {
      let near = Infinity, seen = false;
      for (const a of away) { const d = Math.hypot(a.x - s.x, a.y - s.y, a.z - s.z); near = Math.min(near, d); if (!seen && sees(a.x, a.y + 5, a.z, s)) seen = true; }
      return { s, v: (seen ? 0 : 1e6) + Math.min(near, 1e5) };
    }).sort((a, b) => b.v - a.v);
    const ok = all.filter(c => !away.some(a => Math.hypot(a.x - c.s.x, a.y - c.s.y, a.z - c.s.z) < T.near));
    const top = (ok.length ? ok : all).slice(0, 3);
    return top.length ? top[rnd(top.length)].s : { x: p.x, y: p.y, z: p.z };
  }
  // the bodies in the room now: him (not while he is down) and the exterminators standing
  const bodies = skip => {
    const out = [];
    if (M && !M.you.down && skip !== M.you) out.push(p);
    if (M) for (const r of M.rows) if (r.body && r !== skip) out.push(r.body);
    return out;
  };

  // ---- the things lying about ----
  // A slot: one place and what it holds for the match. make() lays a fresh one; once it is taken, it is back after `again`.
  // (make(at) gets the slot's place: a thrown thing's moves, js/cherry.js's Cherry Bomb, trading places with an ammo pack's)
  function slot(sort, at, make) { return { sort, at, make, k: null, wait: 0 }; }
  // The thrown things' own dice (where they lie): never the game's own random numbers, so the rest of a match (the deal, the
  // exterminators) goes as it would; seeded by the browser's crypto, a fixed number where there is none (the tests: tools/harness.js)
  let tossSeed = typeof crypto !== 'undefined' && crypto.getRandomValues ? crypto.getRandomValues(new Uint32Array(1))[0] : 20261220;
  const trnd = n => { tossSeed = (Math.imul(tossSeed, 1664525) + 1013904223) >>> 0; return Math.floor(tossSeed / 4294967296 * n); };
  // a place for a thrown thing, of `free` (find places): away from where he starts, not one of `past`, and at random among those
  // farthest from the guns, tools and jar (`dealt`, slots; of a few, any). With none so far from where he starts, the farthest
  // from it (past or not); null if `free` is empty
  function tossAt(free, dealt, past = []) {
    const s0 = L.spawn || p, from = f => Math.hypot(f.x - s0.x, f.y - 3 - s0.y, f.z - s0.z), away = free.filter(f => from(f) >= T.toss.start);
    if (!away.length) return free.length ? free.reduce((a, b) => from(b) > from(a) ? b : a) : null;
    const fresh = away.filter(f => !past.includes(f)), pool = fresh.length ? fresh : away;
    const far = f => dealt.length ? Math.min(...dealt.map(s => Math.hypot(s.at.x - f.x, s.at.y - f.y, s.at.z - f.z))) : 0;
    const best = pool.map(f => [far(f), f]).sort((a, b) => b[0] - a[0]).slice(0, Math.max(Math.min(3, pool.length), Math.round(pool.length * T.toss.share)));
    return best[trnd(best.length)][1];
  }
  // more places for thrown things where few on foot are left over (`toss.min`): standing nodes of the bots' map (a floor under
  // them), `toss.apart` from every place dealt, every find place and each other, in a random order; a thing's place is 3 over its feet
  function tossNodes(dealt, left, hearts) {
    if (left >= T.toss.min || !Ways.on) return [];
    const N = Ways.nodes.map(v => [v, trnd(1e6)]).sort((a, b) => a[1] - b[1]).map(a => a[0]), out = [], A = T.toss.apart;
    for (const v of N) {
      if (!raycast(v[0], v[1] + 1, v[2], 0, -1, 0, 2.5) || Math.abs(v[1] - (L.spawn || p).y) > T.toss.high) continue;      // (on the floor he starts on, near enough: not up on the furniture)
      const f = { x: v[0], y: v[1] + 3, z: v[2] }, near = a => Math.hypot(a.x - f.x, a.y - f.y, a.z - f.z) < A;
      if (dealt.some(s => near(s.at)) || finds().some(near) || out.some(near) || (window.Powerups && Powerups.near(f, A)) || hearts.some(h => gap(h, f) < T.clear)) continue;
      out.push(f);
    }
    return out;
  }
  // a thrown thing coming back: somewhere else (not one of its last `toss.past` places): a place on foot whose ammo pack is not
  // lying there now (the two trade places, the pack to come back where the thrown thing was), or one of the match's extra nodes;
  // where it was if there is none
  function moveThrown(s) {
    const packs = M.slots.filter(o => o.sort === 'ammo' && o.foot && !o.k), extra = (M.toss || []).filter(f => f !== s.at);
    const past = s.past = (s.past || []).concat([s.at]).slice(-T.toss.past);
    const f = tossAt(packs.map(o => o.at).concat(extra), M.slots.filter(o => o.sort === 'gun' || o.sort === 'tool' || o.sort === 'poison'), past);
    if (!f || f === s.at) return;
    const o = packs.find(q => q.at === f);
    if (o) o.at = s.at;
    else M.toss.splice(M.toss.indexOf(f), 1, s.at);      // (an extra node taken: its old place joins the extra places)
    s.at = f;
  }
  // where the match's hearts lie: the level's places for them, but one nearer than `clear` to anything else's place (a find place, a timed
  // power-up's spot, another heart) goes to the nearest place clear of them all on the same surface, in plain reach of the old one, where
  // an exterminator walks straight to it from a node (js/bots.js `itemNode`); with none within a metre, to the nearest standing node of that map (Greg 12-23: "There's a heart
  // that is taking the footprint of the cling wrap"). Always the same ones: the places do not change from match to match
  const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  function heartsAt() {
    const all = (L.pickups || []).filter(k => k.kind === 'health').map(h => ({ x: h.x, y: h.y, z: h.z })), out = [], F = finds();
    const clear = f => !F.some(q => gap(q, f) < T.clear) && !(window.Powerups && Powerups.near(f, T.clear)) && !out.some(q => gap(q, f) < T.clear);
    const walked = f => { const v = Ways.on && Ways.nodes[Ways.near(f.x, f.y - 3, f.z)], [far, up] = window.Bots ? Bots.tune.itemNode : [35, 10], dx = v ? f.x - v[0] : 0, dz = v ? f.z - v[2] : 0, d = Math.hypot(dx, dz);
      return !v || (d < far - 1 && Math.abs(v[1] - f.y + 3) < Math.min(up, 3) && (d < 1 || !raycast(v[0], f.y, v[2], dx / d, 0, dz / d, d))); };
    const moves = all.filter(h => !(clear(h) && out.push(h)));
    for (const h of moves) {
      let best = null, bd = Infinity;
      for (let d = 3; d <= 100 && !best; d += 3) for (let a = 0; a < 6.28 && !best; a += Math.PI / 12) {
        const ux = Math.cos(a), uz = Math.sin(a), f = { x: h.x + ux * d, y: h.y, z: h.z + uz * d }, g = raycast(f.x, f.y, f.z, 0, -1, 0, 5);
        if (clear(f) && g && Math.abs(g.t - 3) < 0.3 && !pointSolid(f.x, f.y, f.z) && ![[4, 0], [-4, 0], [0, 4], [0, -4]].some(o => pointSolid(f.x + o[0], f.y, f.z + o[1])) && !raycast(h.x, h.y, h.z, ux, 0, uz, d + 4) && walked(f)) best = f;
      }
      if (!best && Ways.on) for (const v of Ways.nodes) {
        const f = { x: v[0], y: v[1] + 3, z: v[2] }, d = Math.hypot(f.x - h.x, (f.y - h.y) * 3, f.z - h.z);      // (rather on its own level)
        if (d < bd && clear(f) && raycast(v[0], v[1] + 1, v[2], 0, -1, 0, 2.5) && !pointSolid(f.x, f.y, f.z)) { bd = d; best = f; }
      }
      if (best) out.push(best);      // (nowhere clear: the match goes without it)
    }
    return out;
  }
  function deal() {
    const K = kit(), out = [], walk = f => f.foot && (!!f.want || onMap(feet(f))), foot = finds().filter(walk), high = finds().filter(f => !walk(f));      // (a place on foot off the bots' map counts as high: ammo only; a prize place (`want`) holds its prize even off it: the exterminators leave what they cannot reach)
    for (let i = foot.length - 1; i > 0; i--) { const j = rnd(i + 1), s = foot[i]; foot[i] = foot[j]; foot[j] = s; }
    // the farthest place on foot from where he comes in holds the jar, then the guns and tools at random
    const s0 = L.spawn || p; foot.sort((a, b) => Math.hypot(b.x - s0.x, b.z - s0.z) - Math.hypot(a.x - s0.x, a.z - s0.z));
    // a place that says `want` (the worksite's three prizes) always holds that thing, and nothing else is dealt to it
    const pin = k => { const i = foot.findIndex(f => f.want === k); return i >= 0 ? foot.splice(i, 1)[0] : null; };
    const free = () => { const c = foot.filter(f => !f.want), f = c[rnd(c.length)]; foot.splice(foot.indexOf(f), 1); return f; };
    const fi = foot.findIndex(f => !f.want), far = pin('poison') || (fi >= 0 ? foot.splice(fi, 1)[0] : foot.length ? null : undefined);
    if (far && window.Hands) out.push(Object.assign(slot('poison', far, () => K.jar(far.x, far.y, far.z)), { wait: T.poison }));
    for (const g of T.guns.concat(T.tools)) {
      if (!foot.some(f => !f.want || f.want === g) || !(T.tools.includes(g) || (WEAPONS[g] && K.usable(g)))) continue;
      const f = pin(g) || free();
      out.push(Object.assign(slot(T.tools.includes(g) ? 'tool' : 'gun', f, () => K.found(g, f.x, f.y, f.z)), { kind: g }));
    }
    // the thrown things (js/cherry.js): each at a place left on foot (tossAt: away from where he starts, at random among those
    // farthest from what was dealt); its place just holds no pack (each other pack's turn is as it was). It comes with its own, and
    // no packs of it are laid. Coming back, it moves (moveThrown).
    const held = [];
    const hearts = M.hearts ? heartsAt() : [];
    M.toss = tossNodes(out, foot.length, hearts);
    for (const g of T.thrown) {
      if (!(WEAPONS[g] && K.usable(g))) continue;
      const f = tossAt(foot.filter(f => !held.includes(f)).concat(M.toss), out); if (!f) continue;
      const i = M.toss.indexOf(f); if (i >= 0) M.toss.splice(i, 1); else held.push(f);
      out.push(slot('thrown', f, a => K.found(g, a.x, a.y, a.z)));      // (a sort of its own: the campers, js/bots.js, hold spots by guns and tools only)
    }
    // ammo for the guns of the match, in turn, at the places left on foot and those high up
    const kinds = window.Ammo ? T.guns.concat(T.kit).map(ammoOf).filter((k, i, a) => Ammo.tune.guns[k] && a.indexOf(k) === i) : [];
    foot.concat(high).forEach((f, i) => { if (kinds.length && !held.includes(f)) { const of = kinds[i % kinds.length]; out.push(Object.assign(slot('ammo', f, a => Ammo.pack(of, a.x, a.y, a.z)), { foot: i < foot.length })); } });
    for (const h of hearts) out.push(slot('health', h, () => ({ kind: 'health', x: h.x, y: h.y, z: h.z, taken: false })));
    if (window.Powerups) out.push(...Powerups.slots(slot));      // (the timed power-ups, each at its own fixed spot: js/powerups.js)
    return out;
  }
  function stock(dt) {
    let again = false;
    for (const s of M.slots) {
      if (s.k && s.k.taken) { s.k = null; s.wait = s.again || T.again[s.kind] || T.again[s.sort]; again = true; }
      if (!s.k && (s.wait -= dt) <= 0) {
        if (s.sort === 'thrown' && s.placed) moveThrown(s);
        s.placed = true;
        s.k = s.make(s.at); pickups.push(s.k); again = true;
        if (time > 1) { puff(s.at.x, s.at.y, s.at.z, 10, PICK_COLOR[s.k.kind] || [1, 1, 0.6], 16, 0.5); Snd.at('tick', s.at.x, s.at.y, s.at.z, 0.4, 1.6); if (s.sort === 'power') Powerups.back(s); }
      }
    }
    for (const k of pickups) if (k.drop && (k.taken || time >= k.until)) { k.taken = true; again = true; }      // (a drop: taken, or its time is up)
    if (again) pickups = pickups.filter(k => !k.taken);
  }
  // Where a drop from (x, y, z), feet, lies: the floor under it, if he can walk to it (a standing node of the bots' map near by with
  // floor between: he and they can get to every node), else the nearest standing node. `walked`: the body stood there and had
  // got there on foot, so he can too. { x, y, z, n } (y: the floor, n: the node, if one leads there), null if there is none
  function landing(x, y, z, walked) {
    const P = T.land;
    // the floor under a point (null: none within max, a hot one, or the way out of the world)
    const floor = (x, y, z, max) => { const f = raycast(x, y, z, 0, -1, 0, max); return f && f.ax === 1 && !(f.b && f.b.mat === 'H') && y - f.t >= KILLY + 5 ? y - f.t : null; };
    const fy = y < KILLY ? null : floor(x, y + 1, z, 500);
    if (!Ways.on) return fy === null ? null : { x, y: fy, z };
    // the nodes by how near they are to (x, y, z); those with a floor under them are places to stand
    const by = y => Ways.nodes.map((v, n) => ({ v, n, d: Math.hypot(v[0] - x, v[1] - y, v[2] - z) })).sort((a, b) => a.d - b.d);
    const stand = ({ v }) => floor(v[0], v[1] + 1, v[2], 2.5) !== null;
    // from the spot straight to a node, the floor followed step by step and nothing in the way at chest height
    const walk = ({ v }) => {
      const dx = v[0] - x, dz = v[2] - z, dh = Math.hypot(dx, dz), m = Math.ceil(dh / P.step);
      let a = [x, fy, z];
      for (let i = 1; i <= m; i++) {
        const bx = x + dx * i / m, bz = z + dz * i / m, h = floor(bx, a[1] + P.lip, bz, 2 * P.lip); if (h === null) return false;
        const ex = bx - a[0], ey = h - a[1], ez = bz - a[2], d = Math.hypot(ex, ey, ez);
        if (raycast(a[0], a[1] + 3, a[2], ex / d, ey / d, ez / d, d)) return false;
        a = [bx, h, bz];
      }
      return Math.abs(a[1] - v[1]) < P.lip;
    };
    const near = fy === null ? null : by(fy).filter(c => c.d < P.across && Math.abs(c.v[1] - fy) < P.up).slice(0, P.tries).find(c => stand(c) && walk(c));      // (a few only: it is all done in the frame of the frag)
    if (near) return { x, y: fy, z, n: near.n };
    if (walked && fy !== null && y - fy < 1.5) return { x, y: fy, z };
    const c = by(y).find(stand);
    return c ? { x: c.v[0], y: floor(c.v[0], c.v[1] + 1, c.v[2], 2.5), z: c.v[2], n: c.n } : null;
  }
  // lay the things of `ks` at a landing for `drop` s: the first on it, the others beside it on the same floor (on it if there is no room)
  function lay(ks, at) {
    const A = T.land.apart; let turn = 0;
    ks.forEach((k, i) => {
      let x = at.x, z = at.z;
      for (; i && turn < 8; turn++) {
        const a = turn * Math.PI * 0.75, dx = Math.sin(a), dz = Math.cos(a);      // (every other eighth, so two are not side by side)
        if (raycast(at.x, at.y + 3, at.z, dx, 0, dz, A + 2)) continue;
        const f = raycast(at.x + dx * A, at.y + 3, at.z + dz * A, 0, -1, 0, 4);
        if (f && f.ax === 1 && Math.abs(f.t - 3) < 1 && !(f.b && f.b.mat === 'H')) { x += dx * A; z += dz * A; turn++; break; }
      }
      pickups.push(Object.assign(k, { x, y: at.y + 3, z, drop: true, until: time + T.drop }, at.n === undefined ? {} : { botNode: at.n }));      // (botNode: js/bots.js reachable())
    });
  }
  // a gun to drop: one of the match only, not the kit's fists or Salt Shaker everyone has. Taken as any gun found (his:
  // js/modes.js found(); theirs: js/bots.js take()); `left`: with this much ammo, not what a gun found comes with
  function gunDrop(kind, left) {
    if (!T.guns.includes(kind) || !WEAPONS[kind] || !kit()) return null;
    const k = kit().found(kind, 0, 0, 0), a = ammoOf(kind), g = window.Ammo && Ammo.tune.guns[a];
    if (left === undefined || !g) return k;
    if (!(left > 0)) return null;                 // (nothing left in it: no gun worth taking)
    const take = k.take; k.left = left;
    k.take = q => { const had = (p.ammo && p.ammo[a]) || 0, r = take(q); if (p.ammo) p.ammo[a] = Math.min(g.max, had + left); return r; };
    return k;
  }
  function jetDrop(fuel) {
    const k = kit().found('jet', 0, 0, 0), take = k.take; k.fuel = fuel;
    k.take = q => { const had = p.jet ? p.fuel : 0, r = take(q); p.fuel = Math.max(had, fuel); return r; };
    return k;
  }
  // the gun he had in hand, where he fell
  function dropGun(kind, x, y, z, walked) {
    const k = gunDrop(kind), at = k && landing(x, y, z, walked);
    if (!at) return null;
    lay([k], at);
    return k;
  }
  // what an exterminator killed had picked up: the jetpack first
  function dropAll(e) {
    if (!kit()) return;
    const ks = [e.jet && jetDrop(e.fuel), gunDrop(e.weapon, (e.ammo && e.ammo[ammoOf(e.weapon)]) || 0), M.hearts && { kind: 'health', hearts: T.heart, scale: 0.65, taken: false }].filter(Boolean);
    const at = ks.length ? landing(e.x, e.y, e.z, e.onGround && !e.jet) : null;
    if (at) lay(ks, at);
  }
  // his hearts here: an exterminator's life (`hp`) at js/bots.js's bug damage a heart, whatever the difficulty
  const hearts = () => T.hp / (window.Bots ? Bots.tune.heart : 4);
  on('hit', e => { if (e.bot) e.hurtT = time; });      // (regain: when each was last hit, by anything)

  // ---- him ----
  // his kit at the start and when he comes back: the fists and the Salt Shaker with what it comes with, the gloves, nothing else
  function arm() {
    p.weapons = T.kit.filter(k => WEAPONS[k]); p.wi = Math.max(0, p.weapons.length - 1);
    p.gloves = true; p.grapple = false; p.jet = false; p.glue = 0; p.maxhp = hearts(); p.hp = p.maxhp;
    if (window.Hands) { Hands.poison = 0; Hands.leg = null; }
    if (window.Powerups) Powerups.clear(p);
    p.ammo = window.Ammo ? Ammo.start() : null;
    if (p.ammo) for (const k of p.weapons) { const a = ammoOf(k), g = Ammo.tune.guns[a]; if (g) p.ammo[a] = g.found; }
    if (params.has('all')) { for (const g of T.guns.concat(T.thrown)) if (WEAPONS[g] && !p.weapons.includes(g)) p.weapons.push(g); p.grapple = p.jet = true; if (window.Ammo) p.ammo = Ammo.start(); }
  }
  // back in, at the place farthest from the exterminators' sight (held till the death beat is over)
  function comeBack() {
    if (window.Death && Death.hold(comeBack)) return;
    if (!M || M.over) return;
    const s = spot(bodies(M.you));
    p.x = s.x; p.y = s.y; p.z = s.z; p.vx = p.vy = p.vz = 0; p.hp = p.maxhp; p.inv = T.safe; p.hitAt = -99; p.hook = null; p.cling = null; p.fallD = 0; spits = [];
    const r = L.rooms && L.rooms[0], cx = r ? (r[0] + r[3]) / 2 : s.x, cz = r ? (r[2] + r[5]) / 2 : s.z - 1;
    p.yaw = Math.atan2(cx - s.x, -(cz - s.z)); p.pitch = 0;      // (facing into the room)
    arm(); M.you.down = false;
    M.safe = true; p.fireCd = Math.max(p.fireCd, T.hold); M.cd = p.fireCd;
  }

  // ---- the exterminators ----
  function rise(r) {
    const s = spot(bodies(r)), e = spawn('exterminator', s.x, s.y, s.z, { brain: 'exterminator', bot: r, noTouch: true, weapon: 'scatter' });
    e.hp = e.maxhp = T.hp;                                                    // (not a bug's: the difficulty does not change it)
    e.yaw = Math.atan2(p.x - s.x, -(p.z - s.z)); r.body = e;
    return e;
  }

  // ---- frags ----
  function frag(by, of, body) {                  // (body: the exterminator's, for the callout)
    if (!M || M.over) return;
    of.deaths++;
    if (by && by !== of) by.frags++; else of.frags--;
    M.feed.push({ t: T.feed, text: by && by !== of ? by.name + ' fragged ' + of.name : of.name + (of.you ? ' fragged yourself' : ' fragged itself') });
    if (M.feed.length > 4) M.feed.shift();
    if (by === M.you && of !== M.you) { Snd.ui('clear'); if (window.Shots && Shots.frag) Shots.frag(of.name, body); }      // (the callout over the crosshair: js/shots.js)
    if (by && by.frags >= limits().frags) end();
  }
  // the match is over: a win if he has the most frags (alone), else a loss
  function end() {
    if (!M || M.over) return;
    M.over = true;
    const top = Math.max(...M.rows.map(r => r.frags), M.you.frags), won = M.you.frags === top && M.rows.every(r => r.frags < top);
    state = won ? 'win' : 'over'; shake = 0.5; Snd.ui(won ? 'win' : 'lose');
    if (window.Death && Death.on) Death.cancel();
    if (document.exitPointerLock) document.exitPointerLock();
  }
  // who is ahead, for the HUD and the end: the rows (him in them) by frags, then fewest deaths
  const table = () => M ? [M.you].concat(M.rows).sort((a, b) => b.frags - a.frags || a.deaths - b.deaths) : [];

  // ---- roaches ----
  function roaches(dt, start) {
    const K = kit(), want = pick3(T.roaches);
    let n = 0; for (const e of enemies) if (!e.dead && e.type === 'roach') n++;
    if (n >= want || (!start && (M.roachT -= dt) > 0)) return;
    M.roachT = T.every;
    for (let i = start ? want : 1; i > 0; i--) {
      const vs = K.vents(60, 'roach').filter(c => !c.seen); if (!vs.length) return;
      const v = vs[rnd(vs.length)].v;
      if (start) { const q = K.spot('roach', v, 20); if (q) K.put('roach', q[0], q[1], q[2]); }
      else K.emerge('roach', v, true);
    }
  }

  MODES.deathmatch = {
    name: 'Deathmatch', tune: T,
    get noHearts() { return !(M ? M.hearts : S.dmHearts); },      // js/core.js (no heart from a bug killed), js/secrets.js (none in the loot), js/bots.js
                                                  // (the match's own, set at its start: a pick in the pause menu counts from the next)
    temper: true,                                 // js/ai.js: the roaches run from him
    beat: true,                                   // js/death.js
    pad: { controls: 'scores' },                  // js/pad.js: the controller's Select is the scoreboard here, not the controls page (H still opens that)
    inv: T.inv,                                   // js/core.js hurt()
    arms: T.arms,                                 // js/core.js tuned(): the guns' numbers here
    get php() { return hearts(); },               // js/core.js: his hearts whatever the difficulty, and each hit its real cost on Easy too
    noKnock: true,                                // js/core.js hurt(): only a punch (Hit.knock) and a rocket's own shove (js/rocket.js) throw him or break his climb or hook
    falls: 'normal',                              // js/player.js fall(): a long drop costs him hearts as on Normal on every difficulty (never his last), safe after it for `inv`
    freeRun: true,                                // js/player.js: running costs no stamina (the exterminators' too: the same code)
    get safe() { return !!(M && M.safe && p.inv > 0); },      // safe after coming back: js/bots.js owes him nothing for a hit meanwhile
    dropGun, landing,
    get game() { return M; },
    get slots() { return M ? M.slots : []; },
    spot, table, limits,
    // an exterminator hit him: if that takes his last heart, the frag is its
    // (what: the weapon it was, for the killcam; none said: the one it has in hand)
    blame(r, what) { if (M) { M.by = r; M.byT = time; M.what = what || (r && r.body && r.body.weapon) || null; } },
    // whose frag his death now would be: { row, what }, or null (his own doing): js/killcam.js
    killer: () => M && M.by && time - M.byT < T.blame ? { row: M.by, what: M.what } : null,
    dealt: (e, d, by) => window.Powerups ? Powerups.dealt(e, d, by) : d,      // js/core.js dmgEnemy(): Extra Strength and the Tinfoil Suit (js/powerups.js)
    soak: n => window.Powerups ? Powerups.soakHim(n) : n,                     // js/core.js hurt(): his Tinfoil Suit
    setup() {
      M = { hearts: !!S.dmHearts, rows: [], you: { name: 'You', you: true, frags: 0, deaths: 0, down: false }, over: false, feed: [], slots: [], roachT: T.every, by: null, byT: -99, safe: false, cd: 0 };
      arm();
      if (!kit()) return;
      M.slots = deal(); stock(0);
      if (window.Bots && Ways.on) { Bots.perches(); Bots.camps(); }      // (the snipers' perches and the campers' spots: worked out now, not mid-match: up to most of a second)
      if (!noBugs) { const S0 = rnd(3); T.names.slice(0, count()).forEach((name, i) => M.rows.push({ name, frags: 0, deaths: 0, body: null, wait: 0, style: window.Bots ? Bots.tune.styles[(S0 + i) % Bots.tune.styles.length] : '' })); for (const r of M.rows) rise(r); roaches(0, true); }
      say('DEATHMATCH', cap(word(count())) + (count() > 1 ? ' exterminators' : ' exterminator') + ', one room. ' + goal() + ' The guns lie about the floor.', 6);
    },
    update(dt) {
      if (!M || state !== 'play') return;
      if (!M.go) { M.go = true; Snd.ui('wave'); }      // (the match's opening sound, once it is really under way)
      for (const f of M.feed) f.t -= dt;
      M.feed = M.feed.filter(f => f.t > 0);
      if (M.over) return;
      const lim = limits();      // (read each frame: a pick made in the pause menu counts at once, a frag limit someone already has ends it)
      if (time >= lim.time || table()[0].frags >= lim.frags) { end(); return; }
      if (!kit()) return;
      stock(dt);
      for (const r of M.rows) if (!r.body && (r.wait -= dt) <= 0) rise(r);
      if (!noBugs) roaches(dt, false);
      // safe after coming back till `safe` s are up, or his first shot or punch (his fire time went up, and not for a dry click)
      if (M.safe && (p.inv <= 0 || M.you.down)) M.safe = false;
      else if (M.safe && p.fireCd > M.cd + 1e-6 && p.dryT !== time) { M.safe = false; p.inv = 0; }
      M.cd = p.fireCd;
      // no hearts in the match: life comes back slowly to anyone not hit for a while
      if (!M.hearts) {
        const R = T.regain;
        if (!M.you.down && time - p.hitAt > R.after && p.hp < p.maxhp) p.hp = Math.min(p.maxhp, p.hp + R.rate / (T.hp / p.maxhp) * dt);
        for (const r of M.rows) { const e = r.body; if (e && !e.dead && time - (e.hurtT || -99) > R.after && e.hp < e.maxhp) e.hp = Math.min(e.maxhp, e.hp + R.rate * dt); }
      }
    },
    onKill(e) {
      if (!e.bot || !M) return;
      const r = e.bot, by = Hit.src;
      r.body = null; r.wait = T.back;
      if (!M.over) dropAll(e);
      // who did it: an exterminator (js/bots.js: Hit.by 'bot', e.lastBy), a trap or wire (nobody: one off its own), else him
      frag(by === 'bot' ? e.lastBy || null : /^(wire|lamp|glue|script)$/.test(by || '') ? null : M.you, r, e);
    },
    onDeath() {
      if (!M) return false;
      M.you.down = true;
      if (!M.over) dropGun(p.weapons[p.wi], p.x, p.y, p.z, p.onGround && !p.jet && !p.grapple);
      frag(M.by && time - M.byT < T.blame ? M.by : null, M.you);
      M.by = null; if (window.Powerups) Powerups.clear(p);
      p.hp = p.maxhp;
      if (!M.over) comeBack();
      return true;
    },
    text(kind) {
      const rows = table(), line = rows.map(r => r.name + ' ' + r.frags).join(', ');
      if (kind === 'title' || !M) return ['You are Buck Fuggs, exterminator, 6 cm tall, and tonight ' + word(count()) + (count() > 1 ? ' other exterminators are' : ' other exterminator is') + ' in ' + (L.name || 'the house').replace(/^The /, 'the ') + ' with you. You have your fists and the Salt Shaker; the guns, the hook and the jetpack lie about the floor. ' + goal(), 'Fight'];
      if (kind === 'win') return ['YOU WIN, ' + M.you.frags + ' frags in ' + clock(Math.min(time, limits().time)) + '. ' + line + '.', 'Fight again'];
      if (kind === 'over') return ['YOU LOSE. ' + rows[0].name + ' takes it with ' + rows[0].frags + '. ' + line + '.', 'Fight again'];
      return ['Paused. ' + left() + '. ' + line + '.', 'Carry on'];
    }
  };
  // the menu's line under the difficulty (js/core.js diffNote): here it changes the exterminators only, not his hearts
  MODES.deathmatch.notes = {
    easy: 'Slower exterminators with a poorer aim, that see and hear less. Your life is the same as theirs on every difficulty.',
    normal: 'The exterminators as they were built. Your life is the same as theirs on every difficulty.',
    hard: 'Quicker, truer exterminators that see and hear more, lead their shots and dodge. Your life is the same as theirs on every difficulty.'      // (falls too: `falls`)
  };
  if (typeof diffNote === 'function') diffNote();
  on('reset', () => { M = null; });

  // ---- HUD: frags, the leader, the time; the frag list under it ----
  function score(c, w, h) {
    if (GAME !== MODES.deathmatch || !M || !kit()) return;
    const x = w - 260, rows = table(), lead = rows[0], you = M.you;
    kit().plate(c, x, 10, 250, 50);
    c.textAlign = 'left'; c.font = 'bold 14px monospace'; c.fillStyle = '#ffd95a';
    const lim = limits();
    c.fillText('FRAGS ' + you.frags + (lim.frags < Infinity ? ' / ' + lim.frags : ''), x + 12, 31);
    c.textAlign = 'right'; c.fillStyle = '#fff'; c.fillText(clock(lim.time < Infinity ? Math.max(0, lim.time - time) : time), x + 238, 31);      // (no time limit: the time played)
    c.textAlign = 'left'; c.font = '13px monospace'; c.fillStyle = '#cde';
    const second = rows.find(r => r !== you);
    c.fillText(lead === you ? (second && second.frags === you.frags ? 'TIED WITH ' + second.name.toUpperCase() : 'YOU LEAD BY ' + (you.frags - (second ? second.frags : 0))) : 'LEADER ' + lead.name.toUpperCase() + ' ' + lead.frags, x + 12, 50);
    M.feed.forEach((f, i) => {
      c.globalAlpha = Math.min(1, f.t / 0.6); c.textAlign = 'right'; c.font = 'bold 13px monospace'; c.fillStyle = /^You fragged/.test(f.text) ? '#ffd95a' : '#cde';
      c.fillText(f.text, x + 238, 78 + 16 * i); c.globalAlpha = 1;
    });
    c.textAlign = 'left';
    if (K.scores && state === 'play' && !(window.Controls && Controls.open)) board(c, w, h, rows);
  }
  on('hud', score);
  MODES.deathmatch.score = score;      // (js/killcam.js draws it over its replay)
  // the scoreboard, while Tab (the controller's Select) is held: everyone by frags, then fewest deaths; the game goes on under it
  function board(c, w, h, rows) {
    const bw = Math.min(440, w - 24), bh = 90 + rows.length * 26, x = (w - bw) / 2, y = Math.max(12, h * 0.42 - bh / 2);
    c.fillStyle = 'rgba(8,8,12,0.86)'; c.fillRect(x, y, bw, bh);
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);
    c.textAlign = 'center'; c.font = 'bold 18px monospace'; c.fillStyle = '#ff6'; c.fillText('DEATHMATCH', w / 2, y + 28);
    c.font = '12px monospace'; c.fillStyle = '#9fb0c8';
    const lim = limits();
    c.fillText((lim.frags < Infinity ? 'first to ' + lim.frags : 'no frag limit') + '   ' + left() + '   ' + S.diff, w / 2, y + 46);
    const cn = x + 46, cf = x + bw - 130, cd = x + bw - 40;
    c.font = 'bold 12px monospace'; c.fillStyle = '#ffd95a'; c.textAlign = 'left'; c.fillText('NAME', cn, y + 72);
    const cs = bw >= 400 ? x + 190 : 0;      // (each exterminator's way of playing, js/bots.js: left out on a narrow screen)
    if (cs) c.fillText('STYLE', cs, y + 72);
    c.textAlign = 'right'; c.fillText('FRAGS', cf, y + 72); c.fillText('DEATHS', cd, y + 72);
    rows.forEach((r, i) => {
      const ry = y + 98 + i * 26, out = !r.you && !r.body;
      if (r.you) { c.fillStyle = 'rgba(255,217,90,0.14)'; c.fillRect(x + 8, ry - 18, bw - 16, 24); }
      c.font = (r.you ? 'bold ' : '') + '15px monospace'; c.fillStyle = r.you ? '#ffd95a' : out ? '#8a90a0' : '#e8ecf4';
      c.textAlign = 'right'; c.fillText((i + 1) + '.', cn - 10, ry);
      c.textAlign = 'left'; c.fillText(r.name + (out ? '  (down)' : ''), cn, ry);
      if (r.style && cs) { c.font = '13px monospace'; c.fillStyle = '#9fb0c8'; c.fillText(r.style, cs, ry); c.font = (r.you ? 'bold ' : '') + '15px monospace'; c.fillStyle = r.you ? '#ffd95a' : out ? '#8a90a0' : '#e8ecf4'; }
      c.textAlign = 'right'; c.fillText(String(r.frags), cf, ry); c.fillText(String(r.deaths), cd, ry);
    });
    c.textAlign = 'left';
  }
  MODES.deathmatch.board = board;
})();
