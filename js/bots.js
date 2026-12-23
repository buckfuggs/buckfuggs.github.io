// Buck Fuggs — the Deathmatch's exterminators: their bodies and their minds.
// Each is a bug in `enemies` (js/deathmatch.js spawns them: type 'exterminator', e.bot its row) whose body is a player's body
// (js/core.js body()): Bots.move(e, keys, dt) runs js/player.js's own updPlayer on it, so it walks, runs, jumps, crouches and
// climbs with the gloves exactly as he does, as fast and as high. It goes about the level's map (js/ways.js): a route to a node,
// one link at a time, Ways.drive giving the keys. No hook or cutter; the jetpack once it has picked one up (below).
// The mind, every frame, in this order:
//   eyes      every `look` s a ray to each other body (him, the other two) within how far it can make that one out (below), in
//             front of it (skill fov) or close by
//   the dark  (Greg 12-20: "can they see me better if my flashlight is on?") how far a body is seen goes by how plain it is: the
//             light on it (the room's, js/nav.js lum; its own flashlight on, `dark.torch`; any flashlight's beam on it where the
//             room is dark, his or one of theirs, as js/render.js lights it), over `dark.full`, times how it moves (`dark.move`:
//             still, walking, running) and crouched (`dark.crouch`): from `dark.sight` cm (dark and still) to `sight`. The same
//             rule for him and for them. Each carries a flashlight (e.torch, drawn as a lamp on its hard hat with its beam lit
//             as his is: R.lamps), switched for what it gains (Greg 12-21: "turn their flashlights on/off for strategy";
//             `torch`): out holding its post, hiding in cover and backing off hurt. A rusher else keeps it on. A sniper or a
//             camper lights it only in a dim place, and there only to hold someone dark and within its beam lit (one with a
//             light of its own is plain enough: it stays dark and shoots) or to sweep for one it lost or heard; roaming, it
//             goes dark. Not more often than every `torch.flick` s. The room's light is the worksite's breaker's too (R.dim)
//   errands   e.errand ({ x, y, z, until }: a part's, js/worksite.js's things for the Use key): it goes there before anything
//             else, a fight too unless the other is right on it, and takes the last steps straight to the spot
//   ears      the 'noise' hook (shots, blasts, landings) and the others' footsteps (body.noise, js/player.js) within `hear` x loud
//   target    of those it sees, the nearest, the one that hurt it last, the one it is already on (bots fight each other too)
//   fight     looks at it, steadily; its hand turns to aim (skill turn rate, a wandering aim error that settles the longer it tracks, to half at most: `settle`), fires once it has had
//             its target in sight `react` s, with the best gun it has for the distance; keeps to that gun's range and strafes, but up
//             close with a short gun plants its feet about each shot (`plant`)
//   back off  under `low` of its life: goes for hearts (or anywhere away from the one hurting it), not fighting on the way; with no
//             hearts in the match (the menu's Health pickups off: GAME.noHearts) only once a life, for `flee[1]` s, then it fights on
//   chase     a sound or a hit out of sight: it turns to it; lost sight: goes to where it last saw or heard someone, for `keep` s
//   items     by need: a timed power-up (js/powerups.js), hearts when hurt, a better gun than it has, ammo for a gun of its that runs low (the things on foot only);
//             what another one killed dropped too (js/deathmatch.js dropAll: a gun with the ammo left in it, a jetpack its fuel)
//   sniper    one with the Pin Rifle (pins or not), or till it has it another gun that reaches far (`perch.reach`), holds a perch
//             (a node that sees much of the room, worked out once a level) for `perch.hold` s, looking out over it, then goes to
//             another. At range (the rifle's `at`) it fires the rifle only standing still:
//             after `scope` s standing on someone it looks through the scope (dead on, and a glint shows at its face); never on
//             the move. Closer in it takes another gun, or fires from the hip with his spread (twice it, moving). After
//             `perch.shots` scoped shots from one spot it moves on (Greg 12-19:
//             "nailed with the sniper rifle from the hip a few too many times", "I would also like to see ... camping and sniping")
//             It fights from its perch (stands on it, the rifle before the rocket at range; that move is a pause there), off it
//             only when hurt, then back; out of pins it keeps its perch, but leaves it to fetch pins or the rifle
//             (Greg 12-20: "the bots are back to middle-of-the-room melee and are not camping or sniping much"). Seeing
//             someone from off its post (not right on it), it goes to its post first and fights from there (`perch.close`, `far`)
//   styles    each has one (its row's `style`, js/deathmatch.js deals them out; Greg 12-19: "add the campers and the style
//             mix"): a rusher roams without pausing (strafes all through a fight) and goes after what it heard twice as long; a
//             sniper holds perches (above) and goes for the rifle before other guns; a camper holds a spot near a gun, a tool or
//             a heart lying about (`camp`: the one the room sees least), looking at it, and fights from it (back to it rather
//             than after anyone not right on it; hurt, it moves), then moves to another
//   cherry    the Cherry Bomb (js/cherry.js) is no gun in hand: it takes them as things lying about (the fewer it has the more it
//             wants one), and throws one now and then at the one it fights (standing about, or hurt; up on a perch it sees
//             too), each throw tried dry first so that it ends by them and not by itself; and it runs
//             from a lit one near it, its own too, after its skill's `react` s
//   jetpack   the one lying about (js/deathmatch.js, a tool) it fetches as a thing it needs (a sniper or a camper more), and
//             then uses as he does (jump, let go, hold): up a climb on its way it flies instead when the way up and over is
//             clear (its routes count those climbs as cheap), and in a fight it jets up now and then (Greg 12-20: "I don't see
//             the bots use the jetpack at all")
//   cover     in a fight, off its post, hit (a rusher: only when hurt badly), or its slow gun just fired: it goes to a node near by
//             that the other cannot see, holds it a moment, then comes out (most often after where it last saw them)
//             (Greg 12-20: "they're not really trying to hide")
//   roam      else a node somewhere, a moment's pause, and on again
// Its guns are his guns: the same shots, speeds, spreads, damage and times between shots (WEAPONS, Rocket.tune, Rifle.tune,
// SaltRifle.tune, Hands.tune), the same ammo (Ammo.tune: what a gun comes with, what a pack holds, the most). Its damage to him
// is in hearts: `heart` bug damage a heart (24 hp to his 6 hearts on every difficulty: as hard to kill as each other; all of
// it counts, parts of a heart too), owed until his safe time after a hit is over, so nothing is lost to it; a hit while he is
// safe after coming back is not owed (js/deathmatch.js `safe`), and what he was owed dies with him. Only its punch throws him
// (Hit.knock; a rocket's blast shoves him itself). Its shots in `shots`, rockets in Rocket.rockets and the splash carry `by` (js/main.js,
// js/rocket.js, js/core.js explode): they pass through their own body, may hit him, and their kills are its (Hit.by 'bot').
// Bots.move(e, keys, dt): one step of e's body with these keys ({ yaw, w, a, s, d, run, grab, jump, tap: { jump, creep, grab } }).
// For the model (js/models-buck.js) each step sets e.moving, e.ground, e.speed and e.ph (where in its stride, 0..1, by distance);
// e.pitch is where it looks, e.weapon what it holds.
(function () {
  'use strict';
  const T = {
    stride: 7, wait: [0.5, 2],                    // cm a whole stride (two steps); seconds it may stand about at a node before going on
    sight: 900, near: 30, look: 0.1,              // cm it sees at most; this close it knows someone is there, looking or not; seconds between looks
    // in the dark (above): cm it sees one dark and still from; the light that counts as full; a flashlight on adds this to the
    // light on its holder; how much more one shows still, walking, running; crouched, this much of that
    dark: { sight: 200, full: 0.6, torch: 0.5, move: [0.5, 1, 1.4], crouch: 0.6 },
    torch: { dim: 0.5, reach: 170, flick: 0.5 },  // its own flashlight: a place under this light is dim (a beam shows there); cm its beam holds someone lit; seconds between switches
    hear: 320, keep: 5,                           // cm a noise of loudness 1 carries to it; seconds it goes after someone it lost
    heart: 4,                                     // bug damage that costs him a heart
    low: 0.4, calm: 0.75, flee: [8, 5],           // backs off under this share of its life, till over `calm` or flee[0] s have gone (no hearts: once, flee[1] s)
    item: 700, itemNode: [35, 10], stay: 1.3,     // cm across the map the farthest thing it goes for; a thing must be this near a node (across, up); the one it is after counts this many times over
    heal: 12,                                     // a heart pickup: this much life (his: 3 of 6 hearts)
    unstick: 12,                                  // seconds with no headway (not fighting, not holding a perch) before one is put back on the map, out of his sight
    scope: 0.6, hipMove: 2,                       // the Pin Rifle: seconds standing still on someone before it is through the scope; the hip spread's times over on the move
    ease: 0.5,                                    // seconds its look takes to ease over to how far ahead of someone it must shoot
    onto: 24, drop: 8,                            // how many of the nearest nodes it looks at for one it can walk straight to, setting out; cm below it such a node may lie
    settle: 0.5,                                  // the most its wandering aim error settles while it tracks someone (of its skill's `aim`; through the scope: all of it)
    // snipers' perches: how many a level, how far apart (cm), the distances a node it sees counts at, the fewest it must see;
    // seconds it holds one; rifle shots from one spot before it moves (and how long it moves for); seconds before it perches again;
    // cm it fights at back to it; closer than `close` cm the other is fought where it stands (a camper's too), further it goes back
    // to its post first, fighting on the way, the rifle quiet (Greg 12-20: in the open workshop they fought wherever they first
    // saw someone), if its post is within `far` cm (further: it fights where it is); cm a gun reaches for a sniper to perch with it (no Pin Rifle yet: the Salt Rifle, the Hot Sauce, the Zapper, the rockets)
    perch: { n: 6, apart: 120, sees: [150, 900], least: 6, hold: [25, 45], shots: 2, shift: 2.5, again: 6, back: 60, close: 80, far: 400, reach: 250 },
    // campers' spots: a standing node this far across from a gun, tool or heart's place (cm), with a clear look at it, the one
    // the least of the room sees (Greg 12-20: "they're not really trying to hide"), `far` of a point for the farthest; spots this
    // far apart; seconds it holds one, and before it takes up another; how much of the room sees a spot: every `sample`th node
    camp: { near: [40, 130], apart: 60, hold: [30, 60], again: 4, far: 0.3, sample: 4 },
    reach: 60,      // (seconds a sniper or camper has to get to its post (the workshop's climbs take most of a minute); not there by then, it leaves that one be)
    // the Cherry Bomb (js/cherry.js; not a gun in hand: thrown with the other hand, now and then). at: how far off it throws one, cm;
    // every: seconds between throws; tries: seconds before it thinks again when a throw would not do. It throws at someone standing
    // about (slower than `still` cm/s) or with `weak` life or less, else `chance` of the time; only at one it sees now, and not while backing off (no throws round
    // a corner at where it lost someone). A throw is tried dry first (Cherry.end) at every angle up from up[0] to up[1] radians
    // by up[2] (the low ones roll on to them, the high ones come down by them, on a perch too, or back off a wall beyond):
    // the one ending nearest, thrown only if that is within `near` of the place, in the open to it, and `safe` from itself.
    // It runs from a lit one within `flee` cm that nothing solid hides, once it has been that near for its skill's `react` s.
    // want: how much it wants one with none (as a gun's `want` over the one in its hand).
    cherry: { want: 2.5, at: [60, 220], every: [4, 9], tries: 0.5, still: 20, weak: 15, chance: 0.6, up: [0, 1, 0.08], near: 14, safe: 45, flee: 45 },
    // the jetpack (js/player.js's, his: 2.5 s of fuel, back at 0.6 a second on the ground): how much it wants one lying about (a
    // sniper or a camper: `post` more, but off its post for it only `near` cm or nearer, on its level); in a fight a burst now and
    // then (`hop` a second; going along the floor with a full tank, `roam` a second; `burst` s each, with `fuel` s or more left);
    // a climb on its way `up` cm or more flown instead, with enough fuel, given up after `fly` s (that climb walked after)
    jet: { want: 3, post: 1.5, near: 150, hop: 1, roam: 0.2, burst: [0.5, 1.1], fuel: 1.2, up: 12, fly: 4 },
    // cover in a fight off its post: hit (a rusher: only under `rush` of its life), or its gun `slow` s or more to come back just
    // fired: a node within `near` cm on its own level that the other cannot see, reached in `links` links or fewer; held
    // `hold` s; not again for `again` s
    cover: { near: 90, links: 3, hold: [1, 2.2], again: [3, 6], slow: 0.8, rush: 0.6 },
    // in a fight up close with a short gun (one that reaches `near` cm or less, the other well within its reach), it plants its feet
    // for its skill's `plant` s about each shot, and has `gap` s at least on the move between (Greg 12-22: "running around in
    // circles trying to shoot them with salt")
    plant: { near: 70, gap: 0.15 },
    styles: ['rusher', 'sniper', 'camper'],       // (js/deathmatch.js gives them out in turn: three bots, one of each)
    // by difficulty (S.diff): seconds from first sight to the first shot; aim error (radians); turn rate (radians a second);
    // cos of the widest angle off its look it sees at (Greg 12-19 "nerf bot view": 90, 110 and 130 degrees across, was 113, 139 and 163; his own is about 107 on a wide screen); how well it hears; how much it leads a moving target; how often it strafes
    // in a fight, and jumps while it does (a second); how long it plants its feet about a shot up close (seconds, `plant` above)
    skill: {
      easy: { react: 0.8, aim: 0.13, turn: 3.5, fov: 0.71, hear: 0.6, lead: 0, strafe: 0.45, jump: 0, plant: 0.4 },
      normal: { react: 0.45, aim: 0.06, turn: 6, fov: 0.57, hear: 1, lead: 0.6, strafe: 0.8, jump: 0.15, plant: 0.25 },
      hard: { react: 0.25, aim: 0.03, turn: 10, fov: 0.42, hear: 1.4, lead: 1, strafe: 1, jump: 0.35, plant: 0.12 }
    }
  };
  // its guns: how much it wants each (the best it has for the distance is in hand), and the range it fights at, cm [closest, farthest];
  // `wild`: its aim error with that gun is this many times its skill's, never settling, and drawn afresh each shot (the salt guns:
  // their spread hid the error, so the exterminators fired them as well as a dead-on shot; Greg 12-20, "pelted far too accurately");
  // `off`: radians more aim error with that gun, on every difficulty (settling as the rest of it does). Greg 12-22: with the faster shots and his
  // 24 life, enough that the Zapper and the salt guns take them no less time to kill him strafing than before
  const W = { scatter: 2, saltrifle: 1.2 };      // (the salt guns' `wild`, below)
  const GUN = {
    hands: { want: 0, at: [0, 7] },
    scatter: { want: 2, at: [0, 70], speed: 270, wild: W.scatter, off: 0.096 },
    spray: { want: 3, at: [0, 40], speed: 120 },
    blaster: { want: 3, at: [20, 350], speed: 320, off: 0.084 },
    saltrifle: { want: 4, at: [25, 250], speed: 800, wild: W.saltrifle, off: 0.036 },
    plasma: { want: 4, at: [50, 260], speed: 150, drop: 60 },
    rifle: { want: 5, at: [150, 1200], speed: 0 },      // (closer in: another gun, or from the hip)
    rocket: { want: 6, at: [55, 450], speed: 200 }
  };
  const MOVE_KEYS = ['w', 'a', 's', 'd', 'run', 'grab', 'jump'], TAPS = ['jump', 'creep', 'grab'];
  const KS = {}, JS = {};
  const rnd = (a, b) => a + Math.random() * (b - a);
  const wrap = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const skill = () => T.skill[S.diff] || T.skill.normal;
  const match = () => GAME === MODES.deathmatch && MODES.deathmatch.game;

  // ---- the body ----
  function move(e, keys, dt) {
    for (const k in K) { KS[k] = K[k]; K[k] = typeof K[k] === 'number' ? 0 : false; }
    for (const k in J) { JS[k] = J[k]; J[k] = false; }
    for (const k of MOVE_KEYS) K[k] = !!keys[k];
    for (const k of TAPS) J[k] = !!(keys.tap && keys.tap[k]);
    const me = p, eye = EYE, aim = aimHit;
    e.yaw = keys.yaw; p = e; EYE = e.eye || MOVE.tall.eye;
    const x0 = e.x, z0 = e.z;
    try { updPlayer(dt); }
    finally { e.eye = EYE; p = me; EYE = eye; aimHit = aim; for (const k in K) K[k] = k in KS ? KS[k] : false; for (const k in J) J[k] = k in JS ? JS[k] : false; }
    const d = Math.hypot(e.x - x0, e.z - z0);
    e.speed = dt > 0 ? d / dt : 0; e.moving = e.speed > 4; e.ground = e.onGround || !!e.cling;
    e.ph = (e.ph + (e.cling ? Math.abs(e.vy) * dt + (e.moving ? d : 0) : d) / T.stride) % 1;
  }
  const eyeY = e => e.y + (e.eye || MOVE.tall.eye);

  // ---- him, as a target ----
  const himUp = () => { const M = match(); return !!M && !M.you.down && !M.over && state === 'play' && !(window.Death && Death.on); };
  // is the point within pad of his body
  const onHim = (x, y, z, pad) => himUp() && Math.abs(x - p.x) < p.r + pad && Math.abs(z - p.z) < p.r + pad && y > p.y - pad && y < p.y + p.h + pad;
  // how far along the ray it meets his body (within max), or -1
  function rayHim(ox, oy, oz, dx, dy, dz, max, pad) {
    if (!himUp()) return -1;
    const lo = [p.x - p.r - pad, p.y - pad, p.z - p.r - pad], hi = [p.x + p.r + pad, p.y + p.h + pad, p.z + p.r + pad], o = [ox, oy, oz], d = [dx, dy, dz];
    let t0 = 0, t1 = max;
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) return -1; continue; }
      let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a]; if (ta > tb) { const s = ta; ta = tb; tb = s; }
      if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return -1;
    }
    return t0;
  }
  // the hit is the exterminator by's (its frag if it kills): call before dmgEnemy
  function blame(e, by) { e.lastBy = by && by.bot; Hit.by = 'bot'; }
  // by hurt him with d bug damage: owed in hearts, paid once his safe time is over (so steady fire is not wasted on it)
  const owe = { n: 0, by: null, what: null, x: 0, z: 0, t: -99, knock: false };
  // (all of it, parts of a heart too: his life is an exterminator's, hit for hit. Nothing is owed for a hit while he is safe
  // after coming back, js/deathmatch.js's `safe`. A punch throws him: core.js hurt()'s Hit.knock)
  let punchBy = null, punchT = -1;
  // what: the weapon it was (a shot may land long after it was in hand), for the killcam (js/killcam.js); none said: the one in its hand
  function hurtHim(by, d, fx, fz, what) {
    if (!himUp() || !by || !by.bot || MODES.deathmatch.safe) return;
    if (window.Powerups) d *= Powerups.times(by);      // (Extra Strength)
    owe.n += d / T.heart; owe.by = by; owe.what = what || by.weapon; owe.x = fx; owe.z = fz; owe.t = time;
    if (by === punchBy && time === punchT) owe.knock = true;
    pay();
  }
  function pay() {
    if (owe.n <= 0 || p.inv > 0 || !himUp()) return;
    const n = owe.n, knock = owe.knock; owe.n = 0; owe.knock = false;
    MODES.deathmatch.blame(owe.by.bot, owe.what); Hit.knock = knock; hurt(n, owe.x, owe.z);
  }

  // ---- ears ----
  const noises = []; let heard = 0;               // (each noise numbered: a bot hears those after the last it heard)
  on('noise', (x, y, z, loud) => { if (match()) { noises.push({ x, y, z, loud, t: time, n: ++heard }); if (noises.length > 24) noises.shift(); } });
  on('reset', () => { noises.length = 0; owe.n = 0; owe.by = null; owe.knock = false; });
  // who hurt it: him, or the exterminator whose hit it was (it turns on them)
  // (a trap's, a wire's or a lamp's hit is nobody's: as js/deathmatch.js's onKill counts it)
  on('hit', e => { if (e.bot && !e.dead && !/^(wire|lamp|glue|script)$/.test(Hit.src || '')) e.hurtBy = { who: Hit.src === 'bot' ? e.lastBy && e.lastBy.body : p, t: time }; });

  // ---- eyes ----
  function others(e) {
    const out = [];
    if (himUp()) out.push(p);
    for (const o of enemies) if (o.bot && o !== e && !o.dead && o.body) out.push(o);
    return out;
  }
  const alive = t => t === p ? himUp() : !!t && !t.dead && enemies.includes(t);

  // ---- the dark: how far a body can be made out (the header's "the dark") ----
  const wrapped = t => !!window.Powerups && Powerups.hidden(t);      // (in Cling Wrap: js/powerups.js)
  const torchOn = t => t === p ? p.torch !== false : !!t.torch && !wrapped(t);
  // the room's light at a body (the baked light, turned down with the room's: R.dim, an arena's light switch: js/usables.js)
  const lumAt = t => clamp(Nav.lum(t.x, t.y + 3, t.z), 0, 1) * (typeof R !== 'undefined' && R.dim != null ? R.dim : 1);
  // the flashlights on this frame: [x, y, z, fx, fy, fz] each (his at his eye, where he looks; theirs at the hard hat, where it looks)
  let litF = -1, lit = [];
  function lights() {
    if (litF === time) return lit;
    litF = time; lit = [];
    if (himUp() && torchOn(p)) { const cp = Math.cos(p.pitch); lit.push([p.x, p.y + EYE, p.z, Math.sin(p.yaw) * cp, Math.sin(p.pitch), -Math.cos(p.yaw) * cp, p]); }
    for (const o of enemies) if (o.bot && o.body && !o.dead && torchOn(o)) {
      const cp = Math.cos(o.aimPitch || 0); lit.push([o.x, eyeY(o) + 1, o.z, Math.sin(o.aimYaw) * cp, Math.sin(o.aimPitch || 0), -Math.cos(o.aimYaw) * cp, o]);
    }
    return lit;
  }
  // a beam's light at a place: js/render.js's own (its cone, its 170 cm), before the room's light drowns it
  function beam(l, x, y, z) {
    const dx = x - l[0], dy = y - l[1], dz = z - l[2], d = Math.hypot(dx, dy, dz) || 1, c = (dx * l[3] + dy * l[4] + dz * l[5]) / d;
    const k = clamp((c - 0.80) / 0.16, 0, 1);
    return k * k * (3 - 2 * k) * clamp(1 - d / 170, 0, 1);
  }
  // how plain a body is, 0 to 1 (worked out once a frame each: `time` moves on each frame)
  function plain(t) {
    if (t.plainF === time) return t.plainV;
    const D = T.dark, lum = lumAt(t), k = clamp((lum - 0.12) / 0.38, 0, 1), dim = 1 - k * k * (3 - 2 * k);
    let l = lum + (torchOn(t) ? D.torch : 0);
    for (const b of lights()) if (b[6] !== t) {
      const k = beam(b, t.x, t.y + 4, t.z) * dim; if (k < 0.01) continue;
      const dx = t.x - b[0], dy = t.y + 4 - b[1], dz = t.z - b[2], d = Math.hypot(dx, dy, dz) || 1;
      if (!raycast(b[0], b[1], b[2], dx / d, dy / d, dz / d, Math.max(0, d - 0.5))) l += k;      // (a wall between keeps it off, as in js/render.js)
    }
    const sp = Math.hypot(t.vx || 0, t.vz || 0), mv = t.run ? D.move[2] : sp < 5 ? D.move[0] : D.move[0] + (D.move[1] - D.move[0]) * Math.min(1, sp / (SPEED * 0.45));
    t.plainF = time;
    return (t.plainV = clamp(clamp(l / D.full, 0, 1) * mv * (t.creep ? D.crouch : 1), 0, 1));
  }
  const reach = t => wrapped(t) ? Powerups.tune.wrap.see : T.dark.sight + (T.sight - T.dark.sight) * plain(t);
  // its own flashlight, switched for what it gains (the header's "the dark")
  function lamp(e) {
    const Q = T.torch, rusher = e.bot.style === 'rusher', t = e.target;
    let on, now = false;
    if ((!rusher && e.perch && onPost(e, e.perch)) || (e.cover && e.cover.until)) { on = false; now = true; }      // (at once: that is what it hides for)
    else if (e.flee) on = false;
    else if (rusher) on = true;
    else if (lumAt(e) >= Q.dim) on = false;
    else if (t) on = !torchOn(t) && lumAt(t) < Q.dim && Math.hypot(t.x - e.x, t.y - e.y, t.z - e.z) < Q.reach;
    else on = !!((e.chase && time - e.chase.t < T.keep) || (e.clue && time - e.clue.t < T.keep));
    if (on === e.torch || (!now && time - (e.torchT || -9) < Q.flick)) return;
    e.torch = on; e.torchT = time;
  }
  // the nearest R.lamps.max of theirs to his eye, for js/render.js to light the room by
  function toRender() {
    const L = typeof R !== 'undefined' && R.lamps; if (!L) return;
    const ls = lights().filter(l => l[6] !== p).sort((a, b) => Math.hypot(a[0] - p.x, a[2] - p.z) - Math.hypot(b[0] - p.x, b[2] - p.z));
    L.n = Math.min(L.max, ls.length); L.shade = true;
    for (let i = 0; i < L.n; i++) for (let j = 0; j < 3; j++) { L.at[i * 3 + j] = ls[i][j]; L.dir[i * 3 + j] = ls[i][3 + j]; }
    L.who.length = 0; for (let i = 0; i < L.n; i++) L.who.push(ls[i][6]);
  }
  function clear(e, t) {
    const ex = e.x, ey = eyeY(e), ez = e.z;
    for (const h of [4.5, 2.5]) {
      const dx = t.x - ex, dy = t.y + h - ey, dz = t.z - ez, d = Math.hypot(dx, dy, dz);
      if (d < 1 || !raycast(ex, ey, ez, dx / d, dy / d, dz / d, d - 0.5)) return true;
    }
    return false;
  }
  function look(e, sk) {
    const fx = Math.sin(e.aimYaw), fz = -Math.cos(e.aimYaw), ex = e.x, ey = eyeY(e), ez = e.z;
    for (const t of others(e)) {
      const dx = t.x - ex, dz = t.z - ez, dh = Math.hypot(dx, dz), d = Math.hypot(dh, t.y + 4 - ey);
      const front = dh < 1 || (dx * fx + dz * fz) / dh >= sk.fov;
      let s = e.seen.get(t);
      if (d < reach(t) && (d < T.near || front) && clear(e, t)) {
        if (!s || time - s.last > T.look * 3) { s = { first: time }; e.seen.set(t, s); }
        s.last = time; s.x = t.x; s.y = t.y; s.z = t.z;
      }
      // their footsteps (his p.noise, the others' too: js/player.js sets it for every body)
      else if (t.noise && d < T.hear * t.noise * sk.hear * 0.5) e.clue = { x: t.x, y: t.y, z: t.z, t: time };
    }
    for (const n of noises) {
      if (n.n <= e.heardN) continue;
      const d = Math.hypot(n.x - ex, n.y - ey, n.z - ez);
      if (d > 6 && d < T.hear * n.loud * sk.hear) e.clue = { x: n.x, y: n.y, z: n.z, t: n.t };
    }
    e.heardN = heard;
    // hurt by someone: it knows where they are
    const h = e.hurtBy;
    if (h && time - h.t < 0.5 && alive(h.who)) e.clue = { x: h.who.x, y: h.who.y, z: h.who.z, t: time };
  }
  const sees = (e, t) => { const s = e.seen.get(t); return !!s && time - s.last < T.look * 1.6 && alive(t); };
  function choose(e) {
    let best = null, bs = Infinity;
    for (const [t] of e.seen) {
      if (!sees(e, t)) continue;
      let v = Math.hypot(t.x - e.x, t.y - e.y, t.z - e.z);
      if (t === e.target) v -= 120;
      if (e.hurtBy && e.hurtBy.who === t && time - e.hurtBy.t < 3) v -= 150;
      if (v < bs) { bs = v; best = t; }
    }
    if (best && best !== e.target) e.track = 0;
    if (best) e.target = best;
    else if (e.target) {
      const s = e.seen.get(e.target);
      if (s && alive(e.target)) e.chase = { x: s.x, y: s.y, z: s.z, t: s.last };
      e.target = null;
    }
  }

  // ---- guns ----
  const has = (e, k) => {
    if (!e.weapons.includes(k) || !WEAPONS[k]) return false;
    const a = ammoOf(k);
    return !(window.Ammo && Ammo.tune.guns[a]) || (e.ammo[a] || 0) > 0;
  };
  function gunFor(e, d) {
    let best = 'hands', bv = -Infinity;
    for (const k of e.weapons) {
      const g = GUN[k]; if (!g || !has(e, k)) continue;
      let v = g.want;
      if (d > g.at[1]) v -= 3 + (d - g.at[1]) / 100;
      if (k === 'rocket' && d < g.at[0]) v -= 5;
      if (k === 'rifle' && d < g.at[0]) v -= 3;
      else if (k === 'rifle' && e.bot && e.bot.style === 'sniper') v += 2;      // (a sniper at range: the rifle before the rocket)
      if (v > bv) { bv = v; best = k; }
    }
    return best;
  }
  function spend(e, k) {
    const a = ammoOf(k);
    if (!(window.Ammo && Ammo.tune.guns[a])) return true;
    if ((e.ammo[a] || 0) < 1) return false;
    e.ammo[a]--; return true;
  }
  const cdOf = k => (WEAPONS[k] && WEAPONS[k].cd) || 0.5;
  // fire the gun in hand along the look (dir), at a target d cm off
  function shoot(e, dir, d) {
    const k = e.weapon;
    if (!spend(e, k)) return false;
    e.gunCd = cdOf(k); e.shotT = time;
    const ex = e.x, ey = eyeY(e), ez = e.z, Rx = Math.cos(e.aimYaw), Rz = Math.sin(e.aimYaw);
    const mx = ex + dir[0] * 2 + Rx * 0.8, my = ey + dir[1] * 2 - 0.6, mz = ez + dir[2] * 2 + Rz * 0.8;
    // from the muzzle at the point the look is on, d off (as his guns aim at what the crosshair is on)
    const D = Math.max(d, 12), fx = ex + dir[0] * D - mx, fy = ey + dir[1] * D - my, fz = ez + dir[2] * D - mz, fl = Math.hypot(fx, fy, fz);
    const ax = fx / fl, ay = fy / fl, az = fz / fl, j = s => (Math.random() - 0.5) * s;
    if (k === 'blaster') { const v = tuned(k, 'speed', 320); shots.push({ x: mx, y: my, z: mz, vx: ax * v, vy: ay * v, vz: az * v, life: 384 / v, dmg: 1, kind: k, g: 0, by: e }); Snd.at('zap', mx, my, mz, 0.7); }
    else if (k === 'scatter') {
      saltShot(mx, my, mz, ax, ay, az, e);      // (js/core.js: his shot)
      Snd.at('saltgun', mx, my, mz, 0.8, 0.75);
    } else if (k === 'spray') {
      shots.push({ x: mx, y: my, z: mz, vx: (ax + j(0.3)) * 120, vy: (ay + j(0.3)) * 120, vz: (az + j(0.3)) * 120, life: 0.38, dmg: 0.5, kind: k, g: 0, by: e });
      if (Math.random() < 0.3) Snd.at('hiss', mx, my, mz, 0.5);
    } else if (k === 'plasma') { shots.push({ x: mx, y: my, z: mz, vx: ax * 150, vy: ay * 150 + 12, vz: az * 150, life: 3, dmg: 0, kind: k, g: 60, by: e }); Snd.at('spit', mx, my, mz, 0.8, 0.7); }
    else if (k === 'saltrifle') {
      const P = SaltRifle.tune;
      for (let i = 0; i < P.grains; i++) {
        const s = P.spread * Math.pow(Math.random(), P.bunch);
        shots.push({ x: mx, y: my, z: mz, vx: (ax + j(s * 2)) * P.speed, vy: (ay + j(s * 2)) * P.speed, vz: (az + j(s * 2)) * P.speed, life: P.range / P.speed, dmg: P.dmg, kind: k, g: 0, by: e });
      }
      Snd.at('saltgun', mx, my, mz, 0.9);
    } else if (k === 'rocket') {
      Rocket.rockets.push({ x: mx, y: my, z: mz, dx: ax, dy: ay, dz: az, v: Rocket.tune.v0, t: 0, sm: 0, seed: Math.random() * 6.283, by: e });
      Snd.at('launch', mx, my, mz, 1);
    } else if (k === 'nailer') { if (window.Nailer) Nailer.shoot(e, mx, my, mz, ax, ay, az); }      // (js/nailer.js: its own brads)
    else if (k === 'rifle') pin(e, ex, ey, ez, dir);
    else if (k === 'hands') punch(e, ex, ey, ez, dir);
    fire('noise', ex, ey, ez, k === 'hands' ? 0.2 : k === 'spray' ? 0.25 : 0.6);
    return true;
  }
  // the Pin Rifle: a ray, his numbers; a head is a kill, as his (js/rifle.js)
  function pin(e, ex, ey, ez, l0) {
    // through the scope dead on; else his hip spread, twice it on the move
    const P = Rifle.tune, sp = e.scoped ? 0 : P.spread * (e.speed > 1 ? T.hipMove : 1), j = () => (Math.random() - 0.5) * 2 * sp;
    let l = [l0[0] + j(), l0[1] + j(), l0[2] + j()]; const ln = Math.hypot(l[0], l[1], l[2]); l = [l[0] / ln, l[1] / ln, l[2] / ln];
    if (e.spot && e.scoped) e.spot.n++;
    const w = raycast(ex, ey, ez, l[0], l[1], l[2], P.range), max = w ? w.t : P.range;
    const b = rayBug(ex, ey, ez, l, max, P.pad, e), u = rayHim(ex, ey, ez, l[0], l[1], l[2], max, P.pad);
    const him = u >= 0 && (!b || u < b.t), t = him ? u : b ? b.t : max;
    if (him) hurtHim(e, P.dmg, ex, ez);
    else if (b) {
      const o = b.e, head = !!o.bot && headHit(o, ex + l[0] * b.t, ey + l[1] * b.t, ez + l[2] * b.t, l[0], l[1], l[2]);
      blame(o, e); dmgEnemy(o, head ? Math.max(P.dmg, o.hp) : P.dmg);
    }
    for (let s = 3; s < t; s += 10) puff(ex + l[0] * s, ey + l[1] * s - 0.4, ez + l[2] * s, 1, [0.9, 0.92, 1], 1, 0.12, 0, 0.12);
    Snd.at('pin', ex, ey, ez, 0.8);
  }
  function punch(e, ex, ey, ez, l) {
    const H = Hands.tune, dmg = tuned('hands', 'dmg', H.dmg), w = raycast(ex, ey, ez, l[0], l[1], l[2], H.reach), max = w ? w.t : H.reach;
    punchBy = e; punchT = time;      // (hurtHim: this hit throws him)
    const b = rayBug(ex, ey, ez, l, max, H.pad, e), u = rayHim(ex, ey, ez, l[0], l[1], l[2], max, H.pad);
    if (u >= 0 && (!b || u < b.t)) { hurtHim(e, dmg, ex, ez); Snd.at('punch', ex, ey, ez, 0.8); }
    else if (b) { blame(b.e, e); dmgEnemy(b.e, dmg); Snd.at('punch', ex, ey, ez, 0.8); }
    else Snd.at('swish', ex, ey, ez, 0.5);
  }

  // ---- the map ----
  // set out for node n (kept if it is already going there)
  function head(e, n) { if (e.dest !== n) { e.dest = n; e.route = null; e.go = null; e.there = false; } }
  // could it walk straight to v: nothing in the way of its body's two sides, over what it steps up onto, and v no higher
  // than a step and no more than `drop` below (the rays run level: a node down a hole or under a ledge looked clear, and it never got there)
  function straight(e, v) {
    const dx = v[0] - e.x, dz = v[2] - e.z, d = Math.hypot(dx, dz); if (v[1] - e.y > 2.2 || e.y - v[1] > T.drop) return false; if (d < 1) return true;
    const ux = dx / d, uz = dz / d;
    for (const s of [-1.4, 1.4]) for (const h of [2.3, 5]) if (raycast(e.x - uz * s, e.y + h, e.z + ux * s, ux, 0, uz, d)) return false;
    return true;
  }
  // the keys for this frame on the way to e.dest; e.there once it is there
  function walk(e) {
    if (e.dest == null || e.there) return null;
    if (!e.go && !e.route) {
      const order = Ways.nodes.map((v, i) => [Math.hypot(v[0] - e.x, (v[1] - e.y) * 3, v[2] - e.z), i]).sort((a, b) => a[0] - b[0]);
      // the nearest it can walk straight to: with a wall between, it pushed at the wall till the walk failed, and then at the next (Greg 12-23:
      // "getting stuck in corners and walls more than they ought to"). None such, or in the air (thrown, it steers for the nearest): the nearest
      const open = []; if (e.onGround) for (let i = 0; i < T.onto && i < order.length && open.length <= e.miss; i++) if (straight(e, Ways.nodes[order[i][1]])) open.push(order[i]);
      const from = open.length ? open : order, a = from[Math.min(e.miss, from.length - 1)][1];
      e.route = Ways.route(a, e.dest, e.jet ? li => (canFly(e, li, true) ? flyCost(li) : Ways.cost(li)) : undefined) || []; e.go = Ways.reach(a);
    }
    if (!e.go) { const li = e.route.length ? e.route.shift() : -1; e.go = li < 0 ? null : canFly(e, li) ? { fly: true, li, n: Ways.links[li][1], t0: time } : Ways.go(li); }
    if (!e.go) { e.route = null; e.there = true; return null; }
    const keys = e.go.fly ? fly(e, e.go) : Ways.drive(e.go, e);
    // (along the floor with a full tank, now and then a burst: as he gets about with it; not with a jump or a climb next, whose
    // keys go by the frame)
    if (!e.go.fly && keys.w && e.y < 3 && e.fuel >= e.maxFuel && Ways.links[e.go.li] && !Ways.links[e.go.li][2] && !(e.route.length && Ways.links[e.route[0]][2]) && Math.random() < T.jet.roam / 60) burst(e, keys);
    if (e.go.done) { e.go = null; e.miss = 0; if (!e.route.length) { e.route = null; e.there = true; } }
    else if (e.go.fail) { if (e.go.fly) e.noJet.add(e.go.li); e.go = null; e.route = null; e.miss = (e.miss + 1) % 6; }
    return keys;
  }

  // ---- the jetpack ----
  // a climb up (a link of the map's climbing kinds, `jet.up` or more) it can fly: the jetpack, fuel for it (planning a route: a
  // full tank), and clear straight up from the link's first node and across over the top to its last
  const CLIMBS = [4, 5, 6];
  const ends = li => { const k = Ways.links[li]; return [Ways.nodes[k[0]], Ways.nodes[k[1]]]; };
  const flyFuel = li => { const [a, b] = ends(li); return (b[1] - a[1] + 6) / 55 + Math.hypot(b[0] - a[0], b[2] - a[2]) / 110 + 0.3; };      // (up at about 55 cm/s; across mostly falling onto the top)
  const flyCost = li => { const [a, b] = ends(li); return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 10; };
  let FLY = [], FLY_OF = null;      // (each link's clear way up and over: worked out once a level)
  function canFly(e, li, plan) {
    const k = Ways.links[li], [a, b] = ends(li);
    if (!e.jet || !CLIMBS.includes(k[2]) || b[1] - a[1] < T.jet.up || e.noJet.has(li) || flyFuel(li) > (plan ? e.maxFuel : e.fuel)) return false;
    if (FLY_OF !== Ways.nodes) { FLY = []; FLY_OF = Ways.nodes; }
    if (FLY[li] === undefined) {
      const top = b[1] + 7, dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz) || 1;
      FLY[li] = !raycast(a[0], a[1] + 6, a[2], 0, 1, 0, top - a[1] - 6) && !raycast(a[0], top, a[2], dx / d, 0, dz / d, d);
    }
    return FLY[li];
  }
  // a burst of the jetpack, if it has one with `jet.fuel` s in it, standing: a jump now; jetKeys holds it
  function burst(e, keys) {
    if (e.burst || !e.jet || !e.onGround || e.fuel < T.jet.fuel) return;
    e.burst = { t0: time, until: time + rnd(T.jet.burst[0], T.jet.burst[1]) }; keys.jump = true; keys.tap.jump = true;
  }
  // a burst's keys, whatever else it does: off the ground, the jump let go a moment (so the next press fires the jetpack, as his),
  // then held till its time or its fuel is up; over once it lands
  function jetKeys(e, keys) {
    const b = e.burst; if (!b) return;
    if (!e.onGround && !b.air) { b.air = true; keys.jump = false; }
    else if (b.air) { keys.jump = time < b.until && e.fuel > 0; if (e.onGround || time > b.until + 2) e.burst = null; }
    else if (time - b.t0 > 0.3) e.burst = null;      // (the jump never came)
  }
  // flying a climb: a jump, the jet held (after a moment let go, as he must) till its feet are over the top, then across to the
  // node, braking near it, the jet again only if it sinks to the top's height still in the air; done standing by it; failed
  // when it lands below or has taken `jet.fly` s
  function fly(e, go) {
    const b = Ways.nodes[go.n], dx = b[0] - e.x, dz = b[2] - e.z, dh = Math.hypot(dx, dz);
    const keys = { yaw: Math.atan2(dx, -dz), tap: {} };
    if (time - go.t0 > T.jet.fly) { go.fail = 'fly'; return keys; }
    if (e.onGround) {
      if (Math.abs(e.y - b[1]) < 3 && dh < 6) { go.done = true; return keys; }
      if (go.air && e.y < b[1] - 3) { go.fail = 'fly'; return keys; }
      if (go.air) { keys.w = true; return keys; }      // (on the top short of the node: the last steps)
      keys.jump = true; keys.tap.jump = true; return keys;
    }
    if (!go.air) { go.air = true; return keys; }      // (the jump let go a moment in the air: the next press fires the jetpack)
    if (e.y > b[1] + 6) go.over = true;
    keys.jump = go.over ? e.y < b[1] + 1 : true;
    if (e.y > b[1] + 2) {
      const v = (e.vx * dx + e.vz * dz) / (dh || 1), want = Math.min(SPEED, dh * 3);
      if (v < want - 3) keys.w = true; else if (v > want + 6) keys.s = true;
    }
    return keys;
  }

  // ---- things lying about, by need ----
  // the node a thing lying about is fetched from (-1: none near enough: up high, it is not for the exterminators)
  const reachable = k => {
    if (k.botNode === undefined) {
      const n = Ways.near(k.x, k.y - 3, k.z), v = Ways.nodes[n];
      k.botNode = v && Math.hypot(v[0] - k.x, v[2] - k.z) < T.itemNode[0] && Math.abs(v[1] - (k.y - 3)) < T.itemNode[1] ? n : -1;
    }
    return k.botNode;
  };
  function worth(e, k) {
    if (k.taken || (e.skip.get(k) || 0) > time) return 0;
    if (k.kind === 'health') return e.hp < e.maxhp * T.calm ? (3 * (1 - e.hp / e.maxhp) + 1) * (k.hearts ? 0.5 : 1) : 0;      // (a small heart, dropped: half as much)
    if (k.kind === 'jet') return e.jet ? 0 : T.jet.want + (e.bot && e.bot.style !== 'rusher' ? T.jet.post : 0);
    if (k.kind === 'cherry') {      // (cherry bombs: wanted the fewer it has)
      const g = window.Cherry && window.Ammo && Ammo.tune.guns.cherry, n = e.ammo.cherry || 0;
      return g && n < g.max ? T.cherry.want * (1 - n / g.max) : 0;
    }
    if (GUN[k.kind] && WEAPONS[k.kind]) {
      if (e.weapons.includes(k.kind)) return 0;
      let best = 0; for (const w of e.weapons) if (has(e, w)) best = Math.max(best, GUN[w] ? GUN[w].want : 0);
      return Math.max(0, GUN[k.kind].want - best) + 0.5 + (k.kind === 'rifle' && e.bot && e.bot.style === 'sniper' ? 3 : 0);      // (a sniper wants the rifle most)
    }
    if (k.power) return Powerups.worth(e, k);      // (the timed power-ups: js/powerups.js)
    const m = /^ammo-(\w+)$/.exec(k.kind || '');
    if (m && window.Ammo) {
      const a = m[1], g = Ammo.tune.guns[a];
      if (!g || !e.weapons.some(w => ammoOf(w) === a)) return 0;
      const n = e.ammo[a] || 0; return n < g.max * 0.5 ? 1.5 * (1 - n / g.max) : 0;
    }
    return 0;
  }
  function wantItem(e) {
    let best = null, bv = 0.3;
    for (const k of pickups) {
      const w = worth(e, k); if (!w || reachable(k) < 0) continue;
      const d = Math.hypot(k.x - e.x, k.y - e.y, k.z - e.z); if (d > T.item) continue;
      const v = w / (1 + d / 200) * (k === e.item ? T.stay : 1);      // (the one it is after already: a little more, so it does not turn back and forth between two)
      if (v > bv) { bv = v; best = k; }
    }
    return best;
  }
  // taking what it stands by (as his pickups: within PICK of its feet) that it has a use for
  function take(e) {
    for (const k of pickups) {
      if (k.taken || Math.hypot(k.x - e.x, k.z - e.z) > PICK.r || k.y < e.y - PICK.below || k.y > e.y + e.h + PICK.above || !worth(e, k)) continue;
      if (k.kind === 'health') e.hp = Math.min(e.maxhp, e.hp + (k.hearts ? k.hearts * T.heart : T.heal));
      else if (k.kind === 'jet') { e.jet = true; e.fuel = k.fuel === undefined ? e.maxFuel : k.fuel; }
      else if (k.kind === 'cherry') { const g = Ammo.tune.guns.cherry; e.ammo.cherry = Math.min(g.max, (e.ammo.cherry || 0) + g.found); }
      else if (GUN[k.kind]) {
        e.weapons.push(k.kind);
        const a = ammoOf(k.kind), g = window.Ammo && Ammo.tune.guns[a];
        if (g) e.ammo[a] = Math.min(g.max, (e.ammo[a] || 0) + (k.left || WEAPONS[k.kind].found || g.found));
      } else if (k.power) Powerups.give(e, k.kind);
      else { const a = k.kind.slice(5), g = Ammo.tune.guns[a]; e.ammo[a] = Math.min(g.max, (e.ammo[a] || 0) + g.pack); }
      k.taken = true;
      puff(k.x, k.y, k.z, 14, PICK_COLOR[k.kind] || [1, 1, 0.4], 18, 0.5);
      Snd.at('tick', k.x, k.y, k.z, 0.6, 1.3);
    }
  }

  // ---- the mind ----
  function init(e) {
    Object.assign(e, body(e.x, e.y, e.z, e.yaw));
    e.body = true; e.gloves = true; e.ph = 0; e.miss = 0;
    e.weapons = ['hands', 'scatter']; e.weapon = 'scatter'; e.ammo = {};
    if (window.Ammo) e.ammo.scatter = Ammo.tune.guns.scatter.found;
    e.aimYaw = e.handYaw = e.yaw; e.aimPitch = e.handPitch = 0; e.err = [0, 0]; e.errT = 0; e.track = 0; e.gunCd = 0.5;
    e.torch = true;
    e.seen = new Map(); e.lookT = Math.random() * T.look; e.heardN = heard; e.skip = new Map();
    e.target = null; e.chase = null; e.clue = null; e.flee = 0; e.fled = false; e.item = null; e.itemT = 0; e.dest = null; e.strafe = 1; e.strafeT = 0;
    e.still = 0; e.scoped = false; e.spot = null; e.shiftT = 0; e.perch = null; e.holdT = 0; e.perchAgain = 0; e.turnT = -99;
    e.bombT = 0; e.bombRoll = 1; e.dodgeT = 0; e.plantT = -9;
    e.noJet = new Set(); e.burst = null; e.cover = null; e.coverAgain = 0;
  }
  // turn the look toward (yaw, pitch) at the skill's rate, and its hand with it
  const toward = (a, b, m) => a + Math.max(-m, Math.min(m, b - a));
  function turn(e, y, pt, rate, dt) {
    const m = rate * dt;
    e.aimYaw = wrap(toward(0, wrap(y - e.aimYaw), m) + e.aimYaw); e.aimPitch = toward(e.aimPitch, pt, m);
    e.handYaw = e.aimYaw; e.handPitch = e.aimPitch;
  }
  // in a fight its hand, where its shots go, turns by itself: it has the wandering error, and swings to each new one as the look did until
  // 12-23 (Greg, of the killcam: "They sort of shake a lot"; his pick: "Steady everywhere"). The look, which is all that shows of it (its
  // body, its flashlight, the killcam), stays on the one it fights. How far off (yaw, pitch) the hand still is
  function hand(e, y, pt, rate, dt) {
    const m = rate * dt;
    e.handYaw = wrap(toward(0, wrap(y - e.handYaw), m) + e.handYaw); e.handPitch = toward(e.handPitch, pt, m);
    return Math.hypot(wrap(y - e.handYaw), pt - e.handPitch);
  }

  function fight(e, t, dt, sk) {
    const ey = eyeY(e), d = Math.hypot(t.x - e.x, t.y + 3 - ey, t.z - e.z);
    const k = gunFor(e, d);
    if (k !== e.weapon) { e.weapon = k; e.gunCd = Math.max(e.gunCd, 0.35); }
    const g = GUN[k];
    // where to aim: the chest, ahead of where it goes for a shot that flies, over it for one that drops; and the wandering error
    const gs = g.speed && tuned(k, 'speed', g.speed), fly = gs ? d / gs : 0, lead = sk.lead * fly;      // (the mode's speed for the gun, js/deathmatch.js `arms`: it leads by the shot it really fires)
    const ax = t.x + (t.vx || 0) * lead, az = t.z + (t.vz || 0) * lead;
    let ay = t.y + 3 + (t.onGround ? 0 : (t.vy || 0) * lead);
    if (g.drop) ay += 0.5 * g.drop * fly * fly - 12 * fly;
    if ((e.errT -= dt) <= 0) { e.errT = rnd(0.35, 0.8); const a = (sk.aim * (g.wild || 1) + (g.off || 0)) * (1 + Math.min(1, Math.hypot(t.vx || 0, t.vz || 0) / 60)); e.err = [rnd(-a, a), rnd(-a, a) * 0.6]; }
    e.track += dt;
    const settle = g.wild ? 1 : Math.max(e.scoped ? 0 : T.settle, 1 / (1 + e.track * 1.2));      // (never better than `settle` of it, but through the scope: Greg 12-19, nailed by the Salt Rifle)
    const dx = ax - e.x, dz = az - e.z, dh = Math.hypot(dx, dz);
    const yaw = Math.atan2(dx, -dz), pitch = Math.atan2(ay - ey, dh), off = hand(e, yaw + e.err[0] * settle, pitch + e.err[1] * settle, sk.turn, dt), hy = e.handYaw, hp = e.handPitch;
    // (the look: at it, and eased, `ease` s, toward where its shot must go ahead of it and over it: a slow shot's lead jumps from side to side as the other dodges)
    const y0 = Math.atan2(t.x - e.x, -(t.z - e.z)), p0 = Math.atan2(t.y + 3 - ey, Math.hypot(t.x - e.x, t.z - e.z)), k1 = Math.min(1, dt / T.ease); if (e.track <= dt) e.ahead = [0, 0];
    e.ahead[0] += (wrap(yaw - y0) - e.ahead[0]) * k1; e.ahead[1] += (pitch - p0 - e.ahead[1]) * k1;
    turn(e, y0 + e.ahead[0], p0 + e.ahead[1], sk.turn, dt); e.handYaw = hy; e.handPitch = hp;
    // the Pin Rifle at range: it stands still to shoot, through the scope once it has stood `scope` s (not hurt a moment ago,
    // and not after `perch.shots` shots from this spot: then it moves for `perch.shift` s)
    const hurt = e.hurtBy && time - e.hurtBy.t < 1, Pp = T.perch;
    if (e.spot && Math.hypot(e.x - e.spot.x, e.z - e.spot.z) > 20) e.spot = null;
    if (e.spot && e.spot.n >= Pp.shots) { e.shiftT = time + Pp.shift; e.spot = null; }
    // a camper or a sniper off its post (not hurt a moment ago, the post within `perch.far`) goes back to it before it fights,
    // unless the other is within its gun's reach and `perch.close` (a sniper near its post: back to it all the same)
    const sn = e.bot.style === 'sniper', v = (sn || e.bot.style === 'camper') && e.perch && Ways.nodes[e.perch.i];
    const vd = v ? Math.hypot(v[0] - e.x, v[2] - e.z) : 0, on = !!v && onPost(e, e.perch);
    const back = !!v && !hurt && !on && vd < Pp.far && (d > Math.min(g.at[1] * 0.85, Pp.close) || (sn && vd < Pp.back));
    const sniping = k === 'rifle' && d >= g.at[0] && d <= g.at[1] * 0.85 && !hurt && !back && !(time < e.shiftT);      // (further: it walks in)
    e.still = sniping && e.speed < 1 ? e.still + dt : 0;
    e.scoped = e.still >= T.scope;
    if (sniping && !e.spot) e.spot = { x: e.x, z: e.z, n: 0 };
    // fire: had it in sight long enough, on target (a wide gun: near enough), the gun ready, in range (the rifle at range: only
    // through the scope, never from the hip on the move)
    const s = e.seen.get(t), tol = Math.max(0.04, Math.atan2(2.5, d)) * (k === 'scatter' || k === 'spray' ? 3 : 1.6);
    if (s && time - s.first >= sk.react && off < tol && e.gunCd <= 0 && d <= g.at[1] * 1.1 && (k !== 'rifle' || d < g.at[0] || e.scoped)) {
      const cp = Math.cos(e.handPitch), dir = [Math.sin(e.handYaw) * cp, Math.sin(e.handPitch), -Math.cos(e.handYaw) * cp];
      if (!shoot(e, dir, d)) e.weapon = gunFor(e, d);
      else if (g.wild) e.errT = 0;      // (a salt gun: the next shot's error drawn afresh)
    }
    // its feet: into its gun's range and out of the other's way, strafing (and now and then a jump)
    const keys = { yaw: e.aimYaw, tap: {} };
    if (sniping) return keys;      // (standing: the scope)
    // a camper or a sniper fights from its post: on it, it stands (a sniper's `perch.shift` there: a pause off the scope, not a
    // walk: a step off a high perch is a fall); off it, it goes back to it (`back`, above), not after them (from cover, once
    // that is over); hurt a moment ago, it moves as any other
    if (on && !hurt) return keys;
    // cover: hit (a rusher, only hurt badly), or its slow gun just fired (not one on its post: it holds it)
    const C = T.cover, rusher = e.bot.style === 'rusher';
    if (!e.cover && time > e.coverAgain && !e.flee && !on && ((hurt && time - e.hurtBy.t < 0.1 && (!rusher || e.hp < e.maxhp * C.rush)) || (!rusher && e.shotT === time && cdOf(k) >= C.slow))) {
      const n = coverFrom(e, t);
      if (n >= 0) e.cover = { n, t0: time, until: 0, yaw: Math.atan2(t.x - e.x, -(t.z - e.z)) }; else e.coverAgain = time + 1;
    }
    if (e.cover) { const h = hide(e, t); if (h) return h; }
    if (back) {
      {
        // (a level's own perch: the last steps from its node, as in brain(), 3 s at most; else, there but off it: a fresh route)
        const q = e.perch.at, step = q && Math.abs(q.y - e.y) < 3 && Math.hypot(q.x - e.x, q.z - e.z) < 30;
        if (e.dest === e.perch.i && e.there && !step) e.dest = null;
        if (e.dest !== e.perch.i) head(e, e.perch.i);
        if (!step || !e.there) e.lastT = 0; else if (!e.lastT) e.lastT = time;
        const k = !e.there ? walk(e) : step && time - e.lastT <= 3 ? { yaw: Math.atan2(q.x - e.x, -(q.z - e.z)), w: true, tap: {} } : null;
        if (k) return k;
        e.lastT = 0;
        e.perch = null; e.holdT = 0; e.perchAgain = time + (sn ? T.perch : T.camp).again;      // (its way back failed: off its post, it fights as any other)
      }
    }
    e.dest = null; e.go = null; e.route = null;      // (when the fight is over it sets out afresh from wherever it is)
    // up close with a short gun: its feet planted about its shot (begun half of `plant` before the gun is ready), then on the move again
    const Q = T.plant;
    if (time >= e.plantT + Q.gap && g.at[1] <= Q.near && d <= g.at[1] * 0.85 && e.gunCd <= sk.plant / 2 && s && time - s.first >= sk.react) e.plantT = time + sk.plant;
    if (time < e.plantT) { e.stuck = 0; return keys; }
    // the jetpack: a burst now and then (held by jetKeys)
    if (Math.random() < T.jet.hop * dt) burst(e, keys);
    if (d > g.at[1] * 0.85) { keys.w = true; keys.run = d > 150; }
    else if (d < g.at[0]) keys.s = true;
    if ((e.strafeT -= dt) <= 0) { e.strafeT = rnd(0.6, 1.8); e.strafe = Math.random() < sk.strafe || e.bot.style === 'rusher' ? (Math.random() < 0.5 ? -1 : 1) : 0; }      // (a rusher never stands about in a fight)
    if (e.strafe < 0) keys.a = true; else if (e.strafe > 0) keys.d = true;
    if ((keys.a || keys.d || keys.w) && e.speed < 3 && e.onGround) { e.stuck = (e.stuck || 0) + dt; if (e.stuck > 0.4) { e.strafe = -e.strafe || 1; e.stuck = 0; if (Math.random() < 0.5) keys.tap.jump = true; } }
    else e.stuck = 0;
    if (e.strafe && Math.random() < sk.jump * dt) keys.tap.jump = true;
    if (keys.tap.jump) burst(e, keys);      // (a jump in a fight, with the jetpack: a burst too)
    return keys;
  }

  // ---- the Cherry Bomb ----
  // throw one so that it ends by (tx, ty, tz), a place on a floor: his throw's speed, at the angle up that a dry run of each says
  // ends nearest; false if none would do
  function lob(e, tx, ty, tz, sk) {
    const C = window.Cherry, P = C.tune, B = T.cherry;
    const ey = eyeY(e) - 0.5, dx = tx - e.x, dz = tz - e.z, dh = Math.hypot(dx, dz), ux = dx / dh, uz = dz / dh, ox = e.x + ux * 2, oz = e.z + uz * 2;
    if (raycast(e.x, ey, e.z, ux, 0, uz, 2 + P.r * 2)) return false;      // (its hand is at a wall)
    let best = null, bd = B.near;
    for (let th = B.up[0]; th <= B.up[1]; th += B.up[2]) {
      const vh = Math.cos(th) * P.v, vy = Math.sin(th) * P.v, at = C.end(ox, ey, oz, ux * vh, vy, uz * vh);
      const ax = tx - at[0], ay = ty + 3 - at[1], az = tz - at[2], d = Math.hypot(ax, ay, az);
      if (d >= bd || Math.hypot(at[0] - e.x, at[1] - e.y - 3, at[2] - e.z) < B.safe || (d > 3 && raycast(at[0], at[1], at[2], ax / d, ay / d, az / d, d - 2))) continue;
      bd = d; best = [vh, vy];
    }
    if (!best) return false;
    const a = Math.atan2(ux, -uz) + rnd(-sk.aim, sk.aim);      // (its aim's error, across)
    C.lob(ox, ey, oz, Math.sin(a) * best[0], best[1], -Math.cos(a) * best[0], e);
    e.ammo.cherry--;
    Snd.at('swish', ox, ey, oz, 0.5, 1.1); fire('noise', e.x, ey, e.z, 0.2);
    return true;
  }
  // whether to throw one now: at the one it fights, in sight (standing about, or hurt, or now and then)
  function bomb(e, sk) {
    const B = T.cherry, t = e.target;
    if (!t || e.flee || !sees(e, t)) return;
    const s = e.seen.get(t); if (time - s.first < sk.react) return;
    const sp = Math.hypot(t.vx || 0, t.vz || 0), life = t === p ? p.hp * T.heart : t.hp;
    if (!(sp < B.still || life <= B.weak || e.bombRoll < B.chance)) return;
    const lead = sp < B.still ? 0 : 0.8 * sk.lead, x = t.x + (t.vx || 0) * lead, y = t.y, z = t.z + (t.vz || 0) * lead;
    const dh = Math.hypot(x - e.x, z - e.z);
    if (dh < B.at[0] || dh > B.at[1]) return;
    e.bombT = time + B.tries * rnd(0.8, 1.6);      // (not all of them trying in one frame)
    if (!lob(e, x, y, z, sk)) return;
    e.bombT = time + rnd(B.every[0], B.every[1]); e.bombRoll = Math.random(); e.gunCd = Math.max(e.gunCd, 0.4);
  }
  // the lit one it should run from, if any: the nearest within `flee` that nothing solid hides, once it has had its skill's `react` s of it
  function danger(e, sk) {
    const C = window.Cherry; let best = null, bd = T.cherry.flee;
    if (C) for (const b of C.bombs) {
      const dx = b.x - e.x, dy = b.y - e.y - 3, dz = b.z - e.z, d = Math.hypot(dx, dy, dz);
      if (d < bd && (d < 3 || !raycast(e.x, e.y + 3, e.z, dx / d, dy / d, dz / d, d - 1))) { bd = d; best = b; }
    }
    if (!best) { e.dodgeT = 0; return null; }
    if (!e.dodgeT) e.dodgeT = time;
    return time - e.dodgeT >= sk.react ? best : null;
  }

  // the things it leaves its post for: hearts, a timed power-up (js/powerups.js) near it on the way there (not once it holds it), the jetpack lying `jet.near` or nearer on its own level; a sniper, the rifle and pins
  // (the jetpack near its post, measured from the post: from where it stands, a way there that swung off first took it out of
  // `near` and back to its post, and back again, for good)
  const leaves = (e, k) => { if (!k) return false; const v = (e.perch && Ways.nodes[e.perch.i]) || [e.x, e.y, e.z];
    return k.kind === 'health' || (k.kind === 'sugar' && e.hp < e.maxhp * T.calm) || (k.power && !e.holdT && Math.hypot(k.x - v[0], k.z - v[2]) < Powerups.tune.near && Math.abs(k.y - v[1]) < 30) || (k.kind === 'jet' && Math.hypot(k.x - v[0], k.z - v[2]) < T.jet.near && Math.abs(k.y - v[1]) < 20) || (e.bot.style === 'sniper' && (k.kind === 'rifle' || k.kind === 'ammo-' + ammoOf('rifle'))); };

  // ---- cover ----
  // a node near e that t cannot see (from its eyes to the node's chest height), on e's level, standing, a short way there
  function coverFrom(e, t) {
    const N = Ways.nodes, C = T.cover, ty = t.y + (t === p ? EYE : t.eye || MOVE.tall.eye);
    const near = [];
    N.forEach((v, i) => { const d = Math.hypot(v[0] - e.x, v[2] - e.z); if (d > 8 && d < C.near && Math.abs(v[1] - e.y) < 10) near.push([d, i]); });
    near.sort((a, b) => a[0] - b[0]);
    const from = Ways.near(e.x, e.y, e.z); let tries = 0;
    for (const [, i] of near) {
      const v = N[i], dx = v[0] - t.x, dy = v[1] + 4 - ty, dz = v[2] - t.z, d = Math.hypot(dx, dy, dz);
      if (d < 40 || !raycast(t.x, ty, t.z, dx / d, dy / d, dz / d, d - 0.5) || !raycast(v[0], v[1] + 1, v[2], 0, -1, 0, 2.5)) continue;
      if (++tries > 3) break;
      const r = Ways.route(from, i);
      if (r && r.length <= C.links) return i;
    }
    return -1;
  }
  // going to its cover and holding it (the look on t while it fights): the keys, or null once its time there is up
  function hide(e, t) {
    const c = e.cover;
    if (c.until && time > c.until || time - c.t0 > 6) { e.cover = null; e.coverAgain = time + rnd(T.cover.again[0], T.cover.again[1]); e.dest = null; return null; }
    head(e, c.n);
    const k = walk(e);
    if (e.there && !c.until) c.until = time + rnd(T.cover.hold[0], T.cover.hold[1]);
    return k || { yaw: t ? e.aimYaw : c.yaw, tap: {} };
  }

  // a node well away from the one hurting it (of a few at random, the farthest)
  function away(e) {
    const h = e.hurtBy && alive(e.hurtBy.who) ? e.hurtBy.who : e.target || e;
    let best = 0, bd = -1;
    for (let i = 0; i < 8; i++) { const n = Math.floor(Math.random() * Ways.nodes.length), v = Ways.nodes[n], d = Math.hypot(v[0] - h.x, v[2] - h.z); if (d > bd) { bd = d; best = n; } }
    return best;
  }

  // ---- snipers' perches ----
  // the nodes on something to stand on that see most of the room (other nodes `perch.sees` off, a clear line from its eyes to their chest), the best
  // `perch.n` of them `perch.apart` from each other; each with the way it looks out (toward the middle of what it sees).
  // Worked out the first time one is wanted, once a level.
  // A level can name its own instead (L.arena.perches, [x, y, z] each: the kitchen's, at the front edges of high things, where the
  // map's nodes sit too far back to see down): each held at that spot, `at`, reached from its nearest node by a few straight steps.
  let PERCHES = null;
  function perches() {
    if (PERCHES) return PERCHES;
    const own = L.arena && L.arena.perches;
    if (own) return (PERCHES = own.map(([x, y, z]) => {
      let sx = 0, sz = 0;
      for (const u of Ways.nodes) {
        const dx = u[0] - x, dy = u[1] + 4 - (y + 5.2), dz = u[2] - z, d = Math.hypot(dx, dy, dz);
        if (d >= T.perch.sees[0] && d <= T.perch.sees[1] && !raycast(x, y + 5.2, z, dx / d, dy / d, dz / d, d - 0.5)) { sx += dx / d; sz += dz / d; }
      }
      return { i: Ways.near(x, y, z), at: { x, y, z }, yaw: Math.atan2(sx, -sz) };
    }));
    const N = Ways.nodes, P = T.perch, out = [];
    const rate = N.map((v, i) => {
      let n = 0, sx = 0, sz = 0;
      if (!raycast(v[0], v[1] + 1, v[2], 0, -1, 0, 2.5)) return { i, n: 0 };      // (a node up a wall is no place to stand and shoot from)
      for (let j = 0; j < N.length; j++) {
        const u = N[j], dx = u[0] - v[0], dy = u[1] + 4 - (v[1] + 5.2), dz = u[2] - v[2], d = Math.hypot(dx, dy, dz);
        if (i === j || d < P.sees[0] || d > P.sees[1] || raycast(v[0], v[1] + 5.2, v[2], dx / d, dy / d, dz / d, d - 0.5)) continue;
        n++; sx += dx / d; sz += dz / d;
      }
      return { i, n, yaw: Math.atan2(sx, -sz) };
    }).filter(r => r.n >= P.least).sort((a, b) => b.n - a.n);
    for (const r of rate) {
      const v = N[r.i];
      if (out.length < P.n && out.every(o => Math.hypot(N[o.i][0] - v[0], N[o.i][1] - v[1], N[o.i][2] - v[2]) >= P.apart)) out.push(r);
    }
    return (PERCHES = out);
  }
  // ---- campers' spots ----
  // by each gun, tool and heart's place of the match (js/deathmatch.js slots): the standing node `camp.near` across from it that
  // sees it, the one least seen (then the farthest), looking at it; `camp.apart` from each other. Worked out again when the match is laid afresh.
  let CAMPS = null, CAMPS_OF = null;
  function camps() {
    const slots = (MODES.deathmatch && MODES.deathmatch.slots) || [];
    if (CAMPS && CAMPS_OF === slots) return CAMPS;
    const N = Ways.nodes, C = T.camp, out = [];
    for (const s of slots) {
      if (!['gun', 'tool', 'health'].includes(s.sort)) continue;
      const a = s.at; let best = null, bs = -1;
      N.forEach((v, i) => {
        const dx = a.x - v[0], dy = a.y - (v[1] + 5.2), dz = a.z - v[2], dh = Math.hypot(dx, dz), d = Math.hypot(dx, dy, dz);
        if (dh < C.near[0] || dh > C.near[1] || Math.abs(a.y - 3 - v[1]) > 25) return;
        if (!raycast(v[0], v[1] + 1, v[2], 0, -1, 0, 2.5) || raycast(v[0], v[1] + 5.2, v[2], dx / d, dy / d, dz / d, d - 1)) return;
        const sc = (1 - seenBy(v)) + C.far * dh / C.near[1];      // (the least seen, then the farthest)
        if (sc > bs) { best = { i, yaw: Math.atan2(dx, -dz) }; bs = sc; }
      });
      if (best && out.every(o => o.i !== best.i && Math.hypot(...[0, 1, 2].map(k => N[o.i][k] - N[best.i][k])) >= C.apart)) out.push(best);
    }
    CAMPS_OF = slots;
    return (CAMPS = out);
  }

  // a gun a sniper perches with: the Pin Rifle (pins or not), or one that reaches `perch.reach` cm with something to fire
  const longGun = e => e.weapons.some(k => k === 'rifle' || (GUN[k] && GUN[k].at[1] >= T.perch.reach && has(e, k)));
  // how much of the room sees a node's chest: the share of every `camp.sample`th node, `perch.sees` off, with a clear line to it
  function seenBy(v) {
    const N = Ways.nodes, P = T.perch; let n = 0, m = 0;
    for (let j = 0; j < N.length; j += T.camp.sample) {
      const u = N[j], dx = v[0] - u[0], dy = v[1] - u[1], dz = v[2] - u[2], d = Math.hypot(dx, dy, dz);
      if (d < P.sees[0] || d > P.sees[1]) continue;
      m++; if (!raycast(u[0], u[1] + 5.2, u[2], dx / d, dy / d, dz / d, d - 0.5)) n++;
    }
    return m ? n / m : 0;
  }
  // on its post: within 4 cm of a level's own perch's spot, else 15 cm of the node
  function onPost(e, q) { const a = q.at, v = Ways.nodes[q.i]; return a ? Math.hypot(a.x - e.x, a.y - e.y, a.z - e.z) < 4 : Math.hypot(v[0] - e.x, v[1] - e.y, v[2] - e.z) < 15; }
  // its post: the perch a sniper (one with the Pin Rifle, pins or not) or the spot a camper holds now: kept for `hold` s once there;
  // then, after `again` s, one of the two nearest that no other holds (not the last one); null: none (another style, a sniper
  // with no rifle, or between posts)
  function perchOf(e) {
    const style = e.bot && e.bot.style, P = style === 'camper' ? T.camp : T.perch;
    const all = style === 'sniper' && longGun(e) ? perches() : style === 'camper' ? camps() : null;
    if (!all) { e.perch = null; e.holdT = 0; return null; }
    if (e.perch && !all.includes(e.perch)) { e.perch = null; e.holdT = 0; }
    if (e.perch && (e.holdT ? time > e.holdT : time - e.postT > T.reach)) { e.last = e.perch; e.perch = null; e.holdT = 0; e.perchAgain = time + P.again; }
    if (e.perch || time < e.perchAgain) return e.perch;
    const held = enemies.filter(o => o !== e && o.bot && o.perch).map(o => o.perch);
    const free = all.filter(r => !held.includes(r) && (r !== e.last || all.length < 2)).map(r => [Math.hypot(Ways.nodes[r.i][0] - e.x, Ways.nodes[r.i][2] - e.z), r]).sort((a, b) => a[0] - b[0]);
    e.perch = free.length ? free[Math.min(free.length - 1, Math.floor(Math.random() * 2))][1] : null; e.postT = time;
    return e.perch;
  }

  // where one that fell out of the world (or was stuck) is put back: of a few nodes at random, one out of his sight, well
  // away from him and from the others (the first that is, else the last tried)
  function drop(e) {
    const N = Ways.nodes; let n = 0;
    for (let i = 0; i < 20; i++) {
      n = Math.floor(Math.random() * N.length); const v = N[n];
      const dx = v[0] - p.x, dy = v[1] + 4 - p.y - EYE, dz = v[2] - p.z, d = Math.hypot(dx, dy, dz) || 1;
      const away = !himUp() || (Math.hypot(dx, dz) > 300 && !!raycast(p.x, p.y + EYE, p.z, dx / d, dy / d, dz / d, d - 0.5));
      if (away && !enemies.some(o => o !== e && o.bot && Math.hypot(o.x - v[0], o.y - v[1], o.z - v[2]) < 30)) break;
    }
    return n;
  }

  function brain(e, dt) {
    if (!e.body) init(e);
    if (e.fell) { e.fell = false; const s = Ways.nodes[drop(e)]; if (s) { e.x = s[0]; e.y = s[1]; e.z = s[2]; } e.vx = e.vy = e.vz = 0; e.go = null; e.route = null; e.dest = null; }
    const sk = skill();
    e.gunCd -= dt;
    if (!Ways.on || !match()) { move(e, { yaw: e.yaw, tap: {} }, dt); return; }
    take(e);
    if ((e.lookT -= dt) <= 0) { e.lookT = T.look; look(e, sk); choose(e); }
    if (e.target && !alive(e.target)) e.target = null;
    // backing off: hurt badly (one right on top of it is fought all the same)
    const none = GAME.noHearts;      // (no hearts to go for: it backs off once, then fights on)
    if (e.hp < e.maxhp * T.low && !e.flee && !(none && e.fled)) { e.flee = time; e.fled = true; }
    if (e.flee && (e.hp >= e.maxhp * T.calm || time - e.flee > T.flee[none ? 1 : 0])) e.flee = 0;
    const t = e.target, close = t && Math.hypot(t.x - e.x, t.z - e.z) < 40;
    let keys = null;
    if (e.ammo.cherry > 0 && time >= e.bombT && window.Cherry) bomb(e, sk);
    const er = e.errand && time < e.errand.until ? e.errand : (e.errand = null);      // (the header's "errands")
    if (t && (!e.flee || close) && (!er || Math.hypot(t.x - e.x, t.y - e.y, t.z - e.z) < 20)) keys = fight(e, t, dt, sk);      // (an errand before a fight, but with the other right on it)
    else {
      e.still = 0; e.scoped = false; e.holding = false;
      const perch = e.flee ? null : perchOf(e);
      // where to: hearts (backing off), someone it lost or heard, a thing it needs, or anywhere
      if ((e.itemT -= dt) <= 0) { e.itemT = 1; e.item = wantItem(e); }
      if (e.item && !worth(e, e.item)) e.item = null;
      const keep = T.keep * (e.bot.style === 'rusher' ? 2 : 1), lost = e.chase && time - e.chase.t < keep ? e.chase : e.clue && time - e.clue.t < keep ? e.clue : null;
      let goal = null, post = false;      // (post: keys of its post set below)
      // a fresh sound or a hit from out of sight: first it stops and turns to it (sounds on and on, a fight near by: once in 3 s; hits, once a second)
      if (lost && !e.flee && time - lost.t < 0.8 && time - e.turnT > (e.hurtBy && time - e.hurtBy.t < 0.8 ? 1 : 3)) e.turnT = time;      // (a hit: once a second)
      if (er) goal = er;
      else if (e.cover && !e.flee && (keys = hide(e, null))) post = true;      // (in cover: held till its time is up, the other out of sight or not)
      else if (lost && !e.flee && time - e.turnT < 0.8) keys = { yaw: Math.atan2(lost.x - e.x, -(lost.z - e.z)), tap: {} };
      else if (e.flee && e.item && (e.item.kind === 'health' || e.item.kind === 'sugar')) goal = e.item;
      else if (e.flee) { if (e.dest == null || e.there) head(e, away(e)); }
      else if (perch && !leaves(e, e.item)) {      // (off its post for hearts, the jetpack near by; a sniper, for the rifle or pins)
        // a sniper or a camper: to its post, then holding it, looking out over the room (a camper: at the thing it waits by) and a little to each side
        // (there only standing on it: a fight may have taken it off it since it got there)
        // (a level's own perch: on it within 4 cm of its spot, walked to straight from its node)
        const a = perch.at, on = onPost(e, perch);
        const last = a && !on && e.dest === perch.i && e.there && Math.abs(a.y - e.y) < 3 && Math.hypot(a.x - e.x, a.z - e.z) < 30;
        if (e.dest === perch.i && e.there && !on && !last) e.dest = null;
        head(e, perch.i);
        if (last) { keys = { yaw: Math.atan2(a.x - e.x, -(a.z - e.z)), w: true, tap: {} }; post = true; }
        if (!last) e.lastT = 0; else if (!e.lastT) e.lastT = time;
        else if (time - e.lastT > 3) { e.lastT = 0; e.last = perch; e.perch = null; e.holdT = 0; e.perchAgain = time + T.perch.again; keys = null; post = false; }      // (blocked on the way: it leaves that one be)
        const H = e.bot.style === 'camper' ? T.camp.hold : T.perch.hold;
        if (e.there && on) { post = true; e.holding = true; if (!e.holdT) e.holdT = time + rnd(H[0], H[1]); keys = { yaw: perch.yaw + (e.bot.style === 'camper' ? 0.35 : 0.7) * Math.sin(time * 0.35 + e.bot.name.length), tap: {} }; }
      }
      else if (lost && !(e.item && e.item.power)) goal = lost;      // (a timed power-up before one it has lost sight of)
      else if (e.item) goal = e.item;
      if (goal) {
        head(e, goal === e.item ? reachable(goal) : Ways.near(goal.x, goal.y, goal.z));
        if (e.there) {
          if (goal === e.item || goal === er) {
            // at its node: the last few steps straight to it
            const dx = goal.x - e.x, dz = goal.z - e.z;
            keys = { yaw: Math.atan2(dx, -dz), w: Math.hypot(dx, dz) > 1, tap: {} };
            if ((e.stepT = (e.stepT || 0) + dt) > 2.5) { if (goal === er) e.errand = null; else { e.skip.set(goal, time + 12); e.item = null; } e.stepT = 0; e.dest = null; }
          } else { e.chase = null; e.clue = null; e.dest = null; }
        } else e.stepT = 0;
      } else if (!post && !e.flee && (e.dest == null || e.there)) {      // (not when it holds its post or takes its last steps onto a level's own perch: those keys stand)
        if ((e.wait = (e.wait || 0) - dt) > 0) keys = { yaw: e.yaw, tap: {} };
        else { e.wait = e.bot.style === 'rusher' ? 0 : rnd(T.wait[0], T.wait[1]); head(e, Math.floor(Math.random() * Ways.nodes.length)); }
      }
      if (!keys) keys = walk(e) || { yaw: e.yaw, tap: {} };
      turn(e, keys.yaw, 0, sk.turn, dt);      // (it looks where it goes)
      e.track = 0;
    }
    // a lit cherry bomb near: away from it at a run, whatever else it was doing (fighting, it keeps its aim and goes sideways or back)
    const lit = danger(e, sk);
    if (lit) {
      let ay = Math.atan2(e.x - lit.x, -(e.z - lit.z));
      // (something in the way: along it, to the side with more room)
      const room = a => { const h = raycast(e.x, e.y + 3, e.z, Math.sin(a), 0, -Math.cos(a), 40); return h ? h.t : 40; };
      if (room(ay) < 12) ay += room(ay + 1.57) >= room(ay - 1.57) ? 1.57 : -1.57;
      const yaw = e.target && keys ? keys.yaw : ay, rel = wrap(ay - yaw), c = Math.cos(rel), sn = Math.sin(rel);
      keys = { yaw, w: c > 0.38, s: c < -0.38, d: sn > 0.38, a: sn < -0.38, run: true, tap: (keys && keys.tap) || {} };
      e.still = 0; e.scoped = false; e.dest = null; e.go = null; e.route = null;
    }
    jetKeys(e, keys);
    move(e, keys, dt);
    lamp(e);
    e.pitch = e.aimPitch;
    // stuck where the map does not reach (walking into something, its routes failing over and over): after `unstick` s with no
    // headway, and him not looking, it is put back on a node as one that fell out of the world is
    if (e.target || e.holding) e.anchor = null;
    else if (!e.anchor || Math.hypot(e.x - e.anchor.x, e.y - e.anchor.y, e.z - e.anchor.z) > 15) e.anchor = { x: e.x, y: e.y, z: e.z, t: time };
    else if (time - e.anchor.t > T.unstick && !(himUp() && clear(e, p))) { e.fell = true; e.anchor = null; }
  }

  on('update', () => { if (typeof R !== 'undefined' && R.lamps && !match()) { R.lamps.n = 0; R.lamps.shade = false; } });
  on('update', () => { if (match()) { toRender(); if (time - owe.t > 4 || !himUp() || MODES.deathmatch.safe) { owe.n = 0; owe.knock = false; } pay(); } });      // (what he was owed dies with him)
  BRAINS.exterminator = brain;
  window.Bots = { himUp, tune: T, GUN, move, brain, lamp, blame, hurtHim, onHim, rayHim, shoot, gunFor, perches, camps, perchOf, canFly, coverFrom, plain, reach };
})();
