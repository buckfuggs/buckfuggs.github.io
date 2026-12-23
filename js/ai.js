// Tiny Bug Hunter — js/ai.js: how the bugs of the sandbox think.
//
// Each kind has a brain in BRAINS (AI.brainFor says which). The crawlers stand on the map of js/nav.js and walk it: floors,
// walls, ceilings, cracks. What the brains share:
//   * A bug is asleep (standing about, strolling a little) until the player comes within its kind's notice distance, it is
//     hurt, or it hears something (the 'noise' hook): then it goes to look where the noise came from. Bugs let out by
//     AI.emerge are awake from the start and stay so. Asleep, a bug with bug.trip goes from room to room instead (see trip()).
//   * A few times a second a bug works out whether the player SEES it: inside the screen, nothing solid between, and lit
//     (the flashlight's beam, or baked light above 0.35).
//   * The stalkers (roach, spider, widow) come on while unseen; seen, they freeze, then slip out of the light or behind
//     something. A director lets only a few of them press the attack at once (AI.limit); the others keep a ring round the
//     player, out of the light, behind him. (A widow's drop from the ceiling asks nobody: he can step aside.)
//   * The last few cm to the player's feet are walked straight (lunge). The bite itself is the engine's touch().
//   * Hurt, a bug backs off into the dark for a moment and comes again.
//   * In the Hunt (a mode with `temper`) they are not all after the player: see "the Hunt's temper" below.
// For the models a brain only sets fields on the bug: up, fwd, yaw, moving; leap and ground while in the air; thread
// ([x, y, z], where a widow's thread is fixed while she hangs: the bug's own place is then where the thread meets her, her
// body below it); aim (0..1 while a spitter winds up); emerging (seconds left of coming out of a surface).
(function () {
  'use strict';
  if (!Nav.attach) return;            // no map to walk on (js/nav.js is not there): the bugs keep their original thinking

  const KIND = { roach: 'stalker', spider: 'spider', widow: 'widow', centipede: 'centipede', ant: 'ant', larva: 'grub', spitter: 'spitter', brute: 'brute',
    fly: 'fly', moth: 'moth', silverfish: 'silverfish', queen: 'queen', nest: 'nest' };
  const FLYER = { fly: 1, moth: 1 };
  // how far off a kind notices the player (cm, times D.aggro), how fast it goes (cm a second, times D.espd),
  // how long it backs off when hurt (seconds, from..to), and what it sounds like when it wakes
  const NOTICE = { roach: 230, spider: 230, widow: 260, centipede: 320, ant: 240, larva: 190, spitter: 260, brute: 220, fly: 200, moth: 260, silverfish: 220, queen: 400, nest: 0 };
  const SPEED = { roach: 36, spider: 32, widow: 30, centipede: 62, ant: 40, larva: 16, spitter: 26, brute: 20, fly: 40, moth: 44, silverfish: 75, queen: 9, nest: 0 };
  const FLINCH = { roach: [1.5, 3], spider: [1.5, 2.5], widow: [1.5, 2.5], centipede: [0.3, 0.6], ant: [0.5, 1], spitter: [1.5, 2.5], silverfish: [1.5, 3], fly: [0.6, 1.2], moth: [0.5, 1] };
  const WAKE = { centipede: 'skitter', ant: 'chitter', spitter: 'chitter', brute: 'screech', queen: 'screech' };
  const SEE = 1, LOS = 2;             // what a brain wants worked out: whether it is seen; whether there is a clear line between it and the player
  const DUST = [0.5, 0.45, 0.36], V = [0, 0, 0];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  let frame = 0, viewF = -1, seq = 0, pickF = -1;
  let pressing = 0, charging = null;  // the director: how many stalkers are pressing the attack; the one brute that is charging
  let hunting = 0;                    // the Hunt's temper: how many of the big ones are hunting the player
  let NT = -9, NX = 0, NY = 0, NZ = 0, NL = 0;      // the last noise: when, where, how loud
  const quiet = {};                   // per sound: not again before this time

  // ---- the player's view, worked out once a frame ----
  let EX = 0, EY = 0, EZ = 0, FX = 0, FY = 0, FZ = -1, RX = 1, RZ = 0, UX = 0, UY = 1, UZ = 0, TV = 1, TH = 1;      // his eye; the way he looks, his right, his up; half the screen's height and width at 1 cm off
  function view() {
    viewF = frame;
    const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch), cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
    EX = p.x; EY = p.y + EYE; EZ = p.z;
    FX = sy * cp; FY = sp; FZ = -cy * cp; RX = cy; RZ = sy; UX = -sy * sp; UY = cp; UZ = cy * sp;
    TV = Math.tan((S.fov || 75) * Math.PI / 360); TH = TV * (innerWidth / innerHeight || 16 / 9);
  }
  // is a place inside the screen (m: cm to spare round the edge)
  function inView(x, y, z, m) {
    const dx = x - EX, dy = y - EY, dz = z - EZ, f = dx * FX + dy * FY + dz * FZ;
    return f > 0.5 && Math.abs(dx * RX + dz * RZ) < f * TH + m && Math.abs(dx * UX + dy * UY + dz * UZ) < f * TV + m;
  }
  // how brightly the flashlight falls on a place: the renderer's own sum. The room's light there (lum) drowns it.
  function beam(x, y, z, lum) {
    const dx = x - EX, dy = y - EY, dz = z - EZ, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    return ((p.torch === false ? 0 : p.torchK === undefined ? 1 : p.torchK) * smooth(0.80, 0.96, (dx * FX + dy * FY + dz * FZ) / d) * clamp(1 - d / 170, 0, 1) + 0.25 * clamp(1 - d / 20, 0, 1)) * (1 - smooth(0.12, 0.5, lum));      // (his flashlight off, X: only the glow close round him)
  }
  // Would he see the bug that is thinking now (BR, BK: its radius and half its height) if it stood on a spot (up: the spot's
  // up)? The same test as sense() makes for where it is: its middle inside the screen, lit, and nothing solid between.
  let BR = 0, BK = 0;
  function exposed(x, y, z, up) {
    x += up[0] * BK; y += up[1] * BK; z += up[2] * BK;
    if (!inView(x, y, z, BR)) return false;
    const lum = Nav.lum(x, y, z), dx = x - EX, dy = y - EY, dz = z - EZ, d = len(dx, dy, dz);
    return d < 330 && (lum > 0.35 || beam(x, y, z, lum) > 0.12) && (d < BR + 2 || !raycast(EX, EY, EZ, dx / d, dy / d, dz / d, d - BR - 0.5));
  }
  // nothing solid between a place and the player's chest
  function clear(x, y, z) { const dx = p.x - x, dy = p.y + 3 - y, dz = p.z - z, d = len(dx, dy, dz); return d < 1 || !raycast(x, y, z, dx / d, dy / d, dz / d, d - 0.5); }
  // the engine's own test for a bite
  function touches(e) { const m = mid(e), k = e.h / 2, r = p.r + e.r - 0.3; return Math.abs(p.x - m[0]) < r && Math.abs(p.z - m[2]) < r && p.y < m[1] + k && p.y + p.h > m[1] - k; }
  function snd(name, e, vol, gap) { if (time < quiet[name]) return; quiet[name] = time + gap; const m = mid(e); Snd.at(name, m[0], m[1], m[2], vol); }

  // ---- the director: who may press the attack ----
  const limit = () => AI.limit || (S.diff === 'hard' ? 3 : 2);
  function take(a) { if (a.tok) return true; if (pressing >= limit() || time < a.cool) return false; a.tok = true; pressing++; return true; }
  function drop(a) { if (a.tok) { a.tok = false; pressing--; a.cool = time + rnd(2, 4); a.since = time; } }

  // ---- the Hunt's temper ----
  // In a mode that asks for it (GAME.temper; AI.temper = false turns it off, for tests of the plain ways) the bugs are not
  // all after the player. A bug minds its own business until it NOTICES him: he comes within feel of it; or it has a clear
  // line to him within sight and he can be seen (he stands in the light, or his beam is on it); or he hurts it; or a noise
  // goes off near it (a small one near him runs from it, any other goes to look). Then:
  //   * The small ones (PREY) run for the dark, and calm down once he has been far for a few seconds. They bite only when he
  //     has them cornered.
  //   * The big ones (HUNTER) hunt him with their own brain, at most AI.hunters of them at once (1, and 2 on hard); one he
  //     hurts comes whatever the count. Out of its sight for `lose` seconds, or after `chase` (unless it is on him), it gives
  //     it up, and for `rest` heeds him only if he walks into it or hurts it. One that notices him while the hunt is full
  //     stands and watches him.
  //   * A bug that keeps a nest (bug.home: the Hunt's guards, a nest's own brood) fights him whenever he is within `guard` of
  //     it, small or big, and goes back to it when he has gone.
  //   * The rest (moth, silverfish) notice him the same way, then go their own way.
  // Bugs born awake (bug.ai.keen: out of a burst nest) are after him whatever the temper.
  const PREY = { roach: 1, ant: 1, larva: 1, fly: 1 }, HUNTER = { spider: 1, widow: 1, centipede: 1, spitter: 1, brute: 1, queen: 1 };
  const TM = { feel: [22, 35], sight: [110, 170], guard: 110, chase: 30, lose: 8, rest: 20, calm: 150 };      // feel, sight: [small, big], cm (sight times D.aggro)
  const FLEE = 1, WATCH = 2, HOME = 3;      // a.mood, while awake; 0: its own brain
  const tame = () => !!(GAME && GAME.temper) && AI.temper !== false;
  const hunters = () => AI.hunters || (S.diff === 'hard' ? 2 : 1);
  function hunt(a, force) { if (a.ht) return true; if (!force && hunting >= hunters()) return false; a.ht = true; hunting++; return true; }
  function unhunt(a) { if (a.ht) { a.ht = false; hunting--; } }
  // can it see him: near enough, he can be seen, and nothing solid between
  function notice(e, a, d, mx, my, mz) {
    const k = PREY[e.type] ? 0 : 1;
    if (d < TM.feel[k]) return true;
    if (d > TM.sight[k] * D.aggro * (time < a.alert ? 1.5 : 1) || (Nav.lum(p.x, p.y + 3, p.z) <= 0.35 && beam(mx, my, mz, Nav.lum(mx, my, mz)) <= 0.12)) return false;
    return !raycast(mx, my, mz, (EX - mx) / d, (EY - my) / d, (EZ - mz) / d, d - 1);
  }
  function rouse(e, a) {
    wake(e, a);
    if (PREY[e.type]) { a.mood = FLEE; a.far = time; a.cn = 0; drop(a); }
    else if (HUNTER[e.type]) { a.mood = hunt(a, time - a.hurt < 0.5) ? 0 : WATCH; a.chase = a.saw = time; }
    else a.mood = 0;
  }
  function calm(e, a, rest) { a.awake = false; a.mood = 0; a.back = 0; a.inv = 0; a.calmT = time + rest; drop(a); unhunt(a); }
  // what sense() makes of the temper; false: the bug is (now) minding its own business
  function temper(e, a, d, mx, my, mz) {
    const n = e.home && !e.home.dead ? e.home : (e.home = null);
    if (n) {
      const g = len(p.x - n.x, p.y - n.y, p.z - n.z);
      if (g < TM.guard || time - a.hurt < 3) { if (!a.awake) wake(e, a); a.mood = 0; return true; }
      if (!a.awake) return false;
      if (g > TM.guard * 1.4) { a.mood = HOME; drop(a); }
      return true;
    }
    if (!a.awake) {
      if (time < a.calmT ? d >= TM.feel[PREY[e.type] ? 0 : 1] : !notice(e, a, d, mx, my, mz)) return false;
      rouse(e, a);
      return true;
    }
    if (a.mood === FLEE) {
      if (d < TM.calm) a.far = time; else if (time - a.far > 3) { calm(e, a, 4); return false; }
      return true;
    }
    if (HUNTER[e.type]) {
      if (a.mood === WATCH) {
        if (hunt(a, time - a.hurt < 0.5)) { a.mood = 0; a.chase = a.saw = time; }
        else if (d > TM.sight[1] * 1.5 * D.aggro || time - a.since > 20) { calm(e, a, 6); return false; }
        return true;
      }
      if (!a.ht && !hunt(a, time - a.hurt < 0.5)) { a.mood = WATCH; a.since = time; return true; }
      if (a.los) a.saw = time;
      if (time - a.saw > TM.lose || (time - a.chase > TM.chase && d > 60)) { calm(e, a, TM.rest); return false; }
      return true;
    }
    if (d < NOTICE[e.type] * D.aggro * 2.5 || time < a.alert) a.near = time; else if (time - a.near > 12) { calm(e, a, 0); return false; }
    return true;
  }
  // a mood that is not its own brain's: true if it moved the bug (its brain is not asked this frame)
  function moody(e, a, dt) {
    const sp = SPEED[e.type] * D.espd;
    if (a.mood === FLEE) {
      if (time < a.bite) return false;          // cornered: it bites, for a moment
      if (a.tok) drop(a);
      a.back = 0;
      if (a.d < e.r + 12) { if ((a.cn += dt) > 1) { a.bite = time + 2; a.cn = 0; } } else a.cn = 0;
      if (FLYER[e.type]) { Nav.fly(e, e.x * 2 - p.x, p.y + 40, e.z * 2 - p.z, sp * 1.3, dt); return true; }
      weights(0, 0, 1, 0.6, 40, 6, 0, 0);
      steer(e, a, dt, sp * 1.4, 0);
      return true;
    }
    if (a.mood === WATCH) { if (FLYER[e.type] || a.off) return false; face(e, dt); Nav.hold(e, dt); return true; }
    if (a.mood === HOME) {
      const n = e.home;
      if (!n) { a.mood = 0; return false; }
      const r = FLYER[e.type] ? (Nav.fly(e, n.x, n.y + 12, n.z, sp, dt), 1) : Nav.goTo(e, n.x, n.y, n.z, sp, dt);
      if (r !== 1 || len(e.x - n.x, e.y - n.y, e.z - n.z) < 25) calm(e, a, 0);
      return true;
    }
    return false;
  }

  // ---- what every brain keeps on its bug (bug.ai), and what is done for all of them ----
  function init(e) {
    if (e.type === 'silverfish' || e.type === 'nest') e.noTouch = true;
    const a = e.ai = { n: seq++, hp: e.hp, awake: false, keen: false, alert: 0, heard: time, near: time, inv: 0, hurt: -9, it: rnd(0, 3), roam: false, wa: 0,
      d: 1e9, dh: 1e9, view: false, lit: false, seen: false, los: false, glow: 0,                     // the player: how far (from his eye, and across the floor), and whether he sees it
      mood: 0, ht: false, calmT: 0, chase: 0, saw: 0, far: 0, cn: 0, bite: 0,                         // the Hunt's temper
      st: 0, t: 0, n2: 0, tok: false, cool: 0, since: time, back: 0, cw: false, fz: 0, d0: 0, cv: false, cvT: 0, hx: 0, hy: 0, hz: 0, shy: 0, wt: 0, lg: 0, lgT: 0, bit: -9,
      air: false, off: false, stuck: 0, mx: 0, my: 0, mz: 0, v: 0, low: 0, cx: 0, cz: 0, left: 0,   // off the map: in the air (its middle), on a thread, charging
      has: false, via: false, next: 0, gx: 0, gy: 0, gz: 0, side: rnd(-2.3, 2.3), ring: rnd(58, 100), ang: rnd(0, 6.28), rad: rnd(38, 66),
      deep: 0, sx: 0, sy: 0, sz: 0, nt: !!e.noTouch, es: false, kids: null, lx: e.x, ly: e.y, lz: e.z,
      tg: false, tx: 0, ty: 0, tz: 0, tt: 0, tq: 0, qx: 0, qy: 0, qz: 0,                            // going about the house (bug.trip): on its way, to where, until when; where it was at tq
      nw: 0, nx: 0, ny: 0, nz: 0 };                                                                // a noise it found no way to: let be until nw
    if (FLYER[e.type]) return free(e), a;
    if (e.brain === 'widow') {        // she starts on whatever is over the place she is put, ready to come down
      const h = raycast(e.x, e.y + 1, e.z, 0, 1, 0, 330);
      if (h) { e.y += h.t; e.up = [0, -1, 0]; }
      e.cd = 0;
    }
    Nav.attach(e);
    return a;
  }
  // A brain: think(bug, a, dt) wrapped in what all of them need. flags: SEE and LOS.
  function brain(think, flags) {
    return (e, dt) => {
      if (e.dead) return;             // (the engine asks once more, on the frame it takes a dead bug away)
      if (viewF !== frame) view();
      const a = e.ai || init(e);
      if (e.emerging > 0) return rise(e, a, dt);
      if (e.hp < a.hp) {              // hurt
        const f = FLINCH[e.type];
        a.hurt = time; a.alert = time + 10;
        if (!a.awake) { if (tame() && !a.keen) rouse(e, a); else wake(e, a); }
        if (f && !a.off) { a.back = rnd(f[0], f[1]); if (a.lg > 0) { a.lg = 0; Nav.attach(e); } }
      }
      a.hp = e.hp;
      if (((frame + a.n) & 3) === 0) sense(e, a, flags);
      if (a.air) air(e, a, dt);
      else if (FLYER[e.type] || e.nv || a.off || footing(e, a)) {
        BR = e.r; BK = e.h * 0.5;
        Nav.shun = time < a.shy && !a.seen && a.back <= 0 ? exposed : null;       // just out of his sight: no step that takes it back in
        if (!(a.awake && a.mood && moody(e, a, dt))) think(e, a, dt);
        Nav.shun = null;
      } else e.moving = false;
      if (e.x === e.x && e.y === e.y && e.z === e.z) { a.lx = e.x; a.ly = e.y; a.lz = e.z; } else { e.x = a.lx; e.y = a.ly; e.z = a.lz; }       // never a bad number
      if (e.y < KILLY) e.dead = true;
    };
  }
  // how far the player is, what the bug has heard, whether it wakes or dozes off, and whether he sees it
  function sense(e, a, flags) {
    const m = mid(e), mx = m[0], my = m[1], mz = m[2], dx = mx - EX, dy = my - EY, dz = mz - EZ, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3, hx = e.x - p.x, hz = e.z - p.z;
    a.d = d; a.dh = Math.sqrt(hx * hx + hz * hz);
    const t = tame() && !a.keen;
    if (NT > a.heard) {               // a noise since it last listened (in the Hunt a small one near him runs; any other goes to look)
      const r = 120 + 280 * NL;
      a.heard = NT;
      if ((mx - NX) * (mx - NX) + (my - NY) * (my - NY) + (mz - NZ) * (mz - NZ) < r * r) {
        a.alert = time + 8;
        if (!a.awake) { if (t && PREY[e.type] && !e.home) { if (d < 2 * TM.sight[0]) rouse(e, a); } else if (!deaf(a)) { if (a.inv <= time) look(e, a); a.inv = time + 12; a.gx = NX; a.gy = NY; a.gz = NZ; } }
      }
    }
    if (t) { if (!temper(e, a, d, mx, my, mz)) return; flags |= LOS; }
    else {
      const n = NOTICE[e.type] * D.aggro;
      if (!a.awake) { if (d < n * (time < a.alert ? 1.5 : 1)) wake(e, a); else return; }
      else if (a.keen || a.off || d < n * 2.5 || time < a.alert) a.near = time;
      else if (time - a.near > 12) { a.awake = false; a.back = 0; drop(a); return; }       // lost him: back to minding its own business
      if (!flags) return;
    }
    const lum = Nav.lum(mx, my, mz), was = a.seen;
    a.glow = beam(mx, my, mz, lum);
    a.lit = lum > 0.35 || a.glow > 0.12;
    a.view = d < 330 && inView(mx, my, mz, e.r);
    a.los = d < e.r + 2 || (d < 330 && (flags & LOS || (a.view && a.lit)) && !raycast(EX, EY, EZ, dx / d, dy / d, dz / d, d - e.r - 0.5));
    a.seen = a.view && a.lit && a.los;
    if (a.seen) { if (!was && a.glow > 0.15 && e.brain === 'stalker') scatter(e); }
    else if (a.cw) { a.cw = false; a.shy = time + rnd(2.5, 5); }       // it has slipped out of his sight: it keeps out for a while
  }
  function wake(e, a) {
    a.awake = true; a.near = a.since = time; a.inv = 0; a.st = 0; a.t = 0; a.has = false;
    if (WAKE[e.type] && a.d < 260) snd(WAKE[e.type], e, 0.8, 1.5);
  }
  // A noise from where it found no way to, or none it got anywhere on (a live wire sparking inside a wall, every few seconds), is
  // let be for NOWAY seconds. Else it sets out to look again at every spark, each time a new search for js/nav.js, and a bug
  // going about the house (trip) never gets anywhere.
  const NOWAY = 20;
  const deaf = a => time < a.nw && Math.abs(NX - a.nx) + Math.abs(NY - a.ny) + Math.abs(NZ - a.nz) < 20;
  function look(e, a) { a.tq = time + TRIP.check; a.qx = e.x; a.qy = e.y; a.qz = e.z; }      // (setting out: see budged)
  // asleep: stand about, stroll a little, or go and look where a noise came from. False once the bug is awake.
  function idle(e, a, dt) {
    if (a.awake) return false;
    const sp = SPEED[e.type] * D.espd;
    if (a.inv > time) {
      const r = Nav.goTo(e, a.gx, a.gy, a.gz, sp * 0.8, dt);
      if (r === 1 && budged(e, a)) return true;
      a.inv = 0;
      if (r !== 2) { a.nw = time + NOWAY; a.nx = a.gx; a.ny = a.gy; a.nz = a.gz; }
      return true;
    }
    if ((e.food || e.home) && feed(e, a, dt, sp)) return true;
    if (e.trip && !e.food && !e.home && trip(e, a, dt, sp)) return true;
    if ((a.it -= dt) <= 0) { a.it = rnd(1.5, 5); a.roam = !a.roam && Math.random() < 0.5; a.wa = rnd(0, 6.28); }
    if (!a.roam) { e.moving = false; return true; }
    WX = Math.cos(a.wa); WZ = Math.sin(a.wa); weights(0, 0, 0, 0, 12, 0, 0, 1);
    if (!steer(e, a, dt, sp * 0.3, 0.5)) a.roam = false;
    return true;
  }
  // A bug with bug.food ({ x, y, z }: old food, put there by js/modes.js) goes back to it whenever it is minding its own business, and
  // feeds there: standing, strolling a little round it. A bug that keeps a nest (bug.home) keeps by it the same way, a little further
  // out. True while it is on its way; false at the food or the nest (its usual idling then), or
  // when it knows no way there (it tries again in a few seconds). (A flyer asleep hovers round bug.hx, hy, hz: js/modes.js puts
  // those over the food.)
  const FEED = { near: 14, guard: 22, walk: 0.55, again: 5 };
  function feed(e, a, dt, sp) {
    const f = e.food || e.home;
    if (f.dead || len(e.x - f.x, e.y - f.y, e.z - f.z) < Math.max(e.food ? FEED.near : FEED.guard, a.fr || 0) || time < a.ft) return false;
    const r = Nav.goTo(e, f.x, f.y, f.z, sp * FEED.walk, dt);
    if (r === 1) return true;
    if (r === 2) a.fr = len(e.x - f.x, e.y - f.y, e.z - f.z) + 6;      // as near as it gets (food up on a shelf): that counts as there from now on
    else a.ft = time + FEED.again;
    return false;
  }
  // A bug with bug.trip ({ from, next(bug) -> { x, y, z } or null }: js/modes.js gives it to a share of the Hunt's loose bugs) goes
  // about the house while it minds its own business: at a stroll by the crawl map to the place next() names (in another room),
  // a few seconds there, then on to the next. None sets out before trip.from seconds of the game, and in the whole house only one
  // sets out every TRIP.gap seconds: finding a new way is the dear part of it (js/nav.js looks for one bug's way at a time, a
  // little each frame). A flyer's trip moves the place it hovers round (bug.hx, hy, hz). It notices the player as any loose bug
  // does, and once it has calmed down again it carries on. trip(): true while it is on its way; false while it stays (its usual
  // idling then).
  const TRIP = {
    walk: 0.5,          // its pace, times its kind's speed (strolling about is 0.3, going back to food 0.55)
    stay: [3, 8],       // seconds it stays at a place before it goes on (from..to)
    again: 4,           // seconds before it asks again when no place would do
    gap: 0.5,           // seconds between two bugs setting out, anywhere in the house
    late: 2.5, pad: 8,  // it gives a place up after `late` times as long as the straight line there would take, and `pad` seconds more,
    check: 6, budge: 8, //   or when it has not got `budge` cm from where it was `check` seconds ago (stuck, or waiting on others' searches; going to look at a noise too)
    there: 25           // a flyer is there within this many cm (across the floor) of its place
  };
  let tripT = 0;        // when the next bug may set out
  function trip(e, a, dt, sp) {
    if (!a.tg && !setOut(e, a, sp * TRIP.walk)) return false;
    if (Nav.goTo(e, a.tx, a.ty, a.tz, sp * TRIP.walk, dt) === 1 && time < a.tt && budged(e, a)) return true;
    a.tg = false; a.tt = time + rnd(TRIP.stay[0], TRIP.stay[1]);      // there (or no way there, or too long about it): it stays a while
    return false;
  }
  // has it got anywhere since the last look (every TRIP.check seconds: on a trip, or going to look where a noise came from). A
  // bug may stand still on its way: js/nav.js finds a way whose first step its body has no room for, again and again.
  function budged(e, a) {
    if (time < a.tq) return true;
    const ok = len(e.x - a.qx, e.y - a.qy, e.z - a.qz) >= TRIP.budge;
    a.tq = time + TRIP.check; a.qx = e.x; a.qy = e.y; a.qz = e.z;
    return ok;
  }
  // a new place to go to: true when it has one (a.tx, ty, tz; given up at a.tt). sp: its pace there.
  function setOut(e, a, sp) {
    const T = e.trip;
    if (time < a.tt || time < T.from + (a.n & 7) || time < tripT) return false;      // (a.n & 7: they do not all go the moment the wait is over)
    tripT = time + TRIP.gap;
    const q = T.next(e);
    if (!q) { a.tt = time + TRIP.again; return false; }
    a.tg = true; a.tx = q.x; a.ty = q.y; a.tz = q.z; a.tt = time + TRIP.pad + TRIP.late * len(q.x - e.x, q.y - e.y, q.z - e.z) / Math.max(1, sp);
    look(e, a);
    return true;
  }
  // a flyer's trip, as it hovers asleep: the place it hovers round moves on to the next place, and it flies there
  function hop(e, a) {
    if (a.tg) {
      if (len(e.x - e.hx, 0, e.z - e.hz) < TRIP.there || time > a.tt) { a.tg = false; a.tt = time + rnd(TRIP.stay[0], TRIP.stay[1]); }
    } else if (setOut(e, a, SPEED[e.type] * D.espd * 0.5)) { e.hx = a.tx; e.hy = a.ty; e.hz = a.tz; }
  }
  // hurt, or done biting: off into the dark for a moment. True while that lasts.
  function retreat(e, a, dt, sp) {
    if (a.back <= 0) return false;
    a.back -= dt; a.st = 0; a.has = false;
    if (a.tok && (a.d > 45 || a.back <= 0)) drop(a);
    weights(0, 0, 0.4, 0.5, 40, 0, 0, 0);
    steer(e, a, dt, sp * 1.3, 0);
    return true;
  }

  // ---- finding a better place to stand ----
  // One score serves every such walk (lower is better); the brain sets what counts before Nav.steer asks:
  // wRing: keeping R0 from the player; wAway: far from him; wCrawl: far by the crawl; wSeen: out of his sight and the light;
  // wFloor: off the open floor; wBack: on the side (GX, GZ) of him; wGo: getting on the way (WX, WZ).
  let wRing = 0, R0 = 0, wAway = 0, wCrawl = 0, wSeen = 0, wFloor = 0, wBack = 0, wGo = 0, GX = 0, GZ = 0, WX = 0, WZ = 0;
  const UPS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];       // a spot's up, by its side
  function weights(ring, r0, away, crawl, seen, floor, back, go) { wRing = ring; R0 = r0; wAway = away; wCrawl = crawl; wSeen = seen; wFloor = floor; wBack = back; wGo = go; }
  function score(x, y, z, d, side) {
    const dx = x - p.x, dy = y - p.y - 3, dz = z - p.z, dh = Math.sqrt(dx * dx + dz * dz) || 1, de = Math.sqrt(dh * dh + dy * dy);
    let s = wRing * Math.abs(de - R0) - wAway * de - wCrawl * (d < 1e9 ? d : 0) - wBack * (dx * GX + dz * GZ) / dh - wGo * (x * WX + z * WZ) + (side === 2 ? wFloor : 0);
    if (wSeen) {
      const l = Nav.lum(x, y, z), u = UPS[side];
      let v = l > 0.35 ? (inView(x, y, z, 3) ? 1 : 0.3) : Math.min(1, beam(x, y, z, l) * 3);
      if (v > 0.3 && !exposed(x, y, z, u)) v = 0.3;          // in the light, but he would not see it there: something stands between
      s += wSeen * v;
    }
    return s;
  }
  // walk to the best spot next door; nothing better: stand, and ask again a little later
  function steer(e, a, dt, sp, margin) {
    if (time < a.wt) { Nav.hold(e, dt); return 0; }
    if (Nav.steer(e, sp, dt, score, margin)) return 1;
    a.wt = time + 0.15 + (a.n & 7) * 0.02;
    return 0;
  }
  // turn to face the player (the next Nav call lays the bug flat on its surface again)
  function face(e, dt) {
    const f = e.fwd, m = mid(e), dx = p.x - m[0], dy = p.y + 3 - m[1], dz = p.z - m[2], d = len(dx, dy, dz) || 1, b = Math.min(1, dt * 8);
    f[0] += (dx / d - f[0]) * b; f[1] += (dy / d - f[1]) * b; f[2] += (dz / d - f[2]) * b;
  }

  // ---- off the map ----
  // an upright bug's box pushed out of whatever it overlaps, the shortest way each time. False (and nothing moved): it will not come free.
  function free(e) {
    const x = e.x, y = e.y, z = e.z;
    for (let it = 0; it < 5; it++) {
      const q = nearQ(e.x - e.r, e.y, e.z - e.r, e.x + e.r, e.y + e.h, e.z + e.r);
      let b = null;
      for (let i = 0; i < q.length && !b; i++) if (overlap(e, q[i])) b = q[i];
      if (!b) return true;
      if (b.planes) {                 // a slope: the shortest way out may be off its plane
        let best = Infinity, ba = 0, bs = 1;
        for (let a = 0; a < 3; a++) for (let sg = -1; sg <= 1; sg += 2) { const s = pushOut(e, b, a, sg); if (s < best) { best = s; ba = a; bs = sg; } }
        const mv = -bs * (best + 0.01); if (ba === 0) e.x += mv; else if (ba === 1) e.y += mv; else e.z += mv;
        continue;
      }
      const x0 = e.x + e.r - b.x0, x1 = b.x1 - e.x + e.r, y0 = e.y + e.h - b.y0, y1 = b.y1 - e.y, z0 = e.z + e.r - b.z0, z1 = b.z1 - e.z + e.r, m = Math.min(x0, x1, y0, y1, z0, z1);
      if (m === x0) e.x -= x0 + 0.01; else if (m === x1) e.x += x1 + 0.01; else if (m === z0) e.z -= z0 + 0.01; else if (m === z1) e.z += z1 + 0.01; else if (m === y1) e.y += y1 + 0.01; else e.y -= y0 + 0.01;
    }
    e.x = x; e.y = y; e.z = z;
    return false;
  }
  // a crawler with no map under its feet (the wall it stood on was cut away, say): back on if a spot is near, else it drops,
  // and where nothing takes it, it waits a second before asking again
  function footing(e, a) {
    if (time < a.stuck) return false;
    if (Nav.attach(e)) return true;
    a.stuck = time + 1; fall(e, a);
    return false;
  }
  function fall(e, a) {
    if (!e.up) e.up = [0, 1, 0];
    if (!e.fwd) e.fwd = [Math.sin(e.yaw), 0, -Math.cos(e.yaw)];
    const m = mid(e), u = e.up;
    a.mx = m[0] + u[0]; a.my = m[1] + u[1]; a.mz = m[2] + u[2]; e.vx = e.vy = e.vz = 0; a.air = true; e.ground = false;
  }
  // In the air (a leap, a fall): the middle of the body flies, the bug rights itself, and it lands on the first thing in the
  // way of its middle or under its feet.
  function air(e, a, dt) {
    e.vy -= GRAV * dt;
    const k = e.h * 0.5, sx = e.vx * dt, sy = e.vy * dt, sz = e.vz * dt, l = len(sx, sy, sz) || 1e-6, h = raycast(a.mx, a.my, a.mz, sx / l, sy / l, sz / l, l + k);
    const go = h ? Math.max(0, h.t - k) / l : 1, u = e.up, f = e.fwd, b = Math.min(1, dt * 9), hv = Math.sqrt(e.vx * e.vx + e.vz * e.vz);
    a.mx += sx * go; a.my += sy * go; a.mz += sz * go;
    u[0] *= 1 - b; u[2] *= 1 - b; u[1] += (1 - u[1]) * b;
    const ul = len(u[0], u[1], u[2]);
    if (ul > 0.05) { u[0] /= ul; u[1] /= ul; u[2] /= ul; } else { u[0] = 0; u[1] = 1; u[2] = 0; }
    if (hv > 1) { f[0] = e.vx / hv; f[1] = 0; f[2] = e.vz / hv; e.yaw = Math.atan2(e.vx, -e.vz); }
    const g = raycast(a.mx, a.my, a.mz, -u[0], -u[1], -u[2], k), lift = g ? k - g.t + 0.06 : 0;
    a.mx += u[0] * lift; a.my += u[1] * lift; a.mz += u[2] * lift;
    e.x = a.mx - u[0] * k; e.y = a.my - u[1] * k; e.z = a.mz - u[2] * k;
    e.moving = true;
    if (e.leap > 0) e.leap = Math.max(0.01, e.leap - dt);
    if (!h && !g) return;
    a.air = a.off = false; e.vx = e.vy = e.vz = 0; e.leap = 0; e.ground = true;
    if (!Nav.attach(e)) a.stuck = time + 1;
  }
  // has the bug's body room with its feet there? (a little slimmer than it is, as it stands on the map; off the floor)
  function room(e, x, y, z) {
    const w = Math.max(0.3, Math.min(e.r - 1, e.r * 0.8, 8) - 0.1), q = nearQ(x - w, y + 0.5, z - w, x + w, y + e.h - 0.5, z + w);
    for (let i = 0; i < q.length; i++) { const b = q[i]; if (x - w < b.x1 && x + w > b.x0 && y + 0.5 < b.y1 && y + e.h - 0.5 > b.y0 && z - w < b.z1 && z + w > b.z0 && (!b.planes || spaceIn(b, x - w, y + 0.5, z - w, x + w, y + e.h - 0.5, z + w))) return false; }
    return true;
  }
  // The last few cm are not walked spot by spot: straight at his feet, as long as both stand on the same floor with nothing
  // between them. 0: not now; 1: going in; 2: it has touched him.
  function lunge(e, a, dt, sp) {
    const dx = p.x - e.x, dz = p.z - e.z, dh = Math.sqrt(dx * dx + dz * dz), dy = Math.abs(p.y - e.y), u = e.up;
    if (a.lg <= 0) {
      if (dh > 9 + e.r || dy > 7 || u[1] < 0.95 || time < a.lgT) return 0;
      a.lgT = time + 0.5;
      if (!clear(e.x, e.y + e.h * 0.5, e.z)) return 0;
      a.lg = 1.2;
    }
    a.lg -= dt;
    const hit = touches(e), s = Math.min(dh, sp * dt), nx = dh > 0.5 ? e.x + dx / dh * s : e.x, nz = dh > 0.5 ? e.z + dz / dh * s : e.z, g = pointSolid(nx, e.y - 0.3, nz), f = e.fwd;
    if (hit || a.lg <= 0 || dh > 18 + e.r || dy > 10 || !g || g.mat === 'H' || !room(e, nx, e.y, nz)) {       // done, or he is off, or something is in the way: back onto the map
      a.lg = 0; a.lgT = time + 0.5; Nav.attach(e);
      if (hit) a.bit = time;
      return hit ? 2 : 0;
    }
    if (dh > 0.5) { e.x = nx; e.z = nz; f[0] = dx / dh; f[1] = 0; f[2] = dz / dh; e.yaw = Math.atan2(dx, -dz); }
    u[0] = 0; u[1] = 1; u[2] = 0; e.moving = true;
    return 1;
  }

  // ---- the stalkers ----
  // seen in the light: stock-still for a moment, then out of it sideways, no nearer than it was. Where the next spots are
  // no better (a lit room), it makes for the nearest place he cannot see: behind something, or off the edge of his view.
  function caught(e, a, dt, sp) {
    if (!a.cw) { a.cw = true; a.cv = false; a.fz = rnd(0.25, 0.7); a.d0 = len(e.x - p.x, e.y - p.y - 3, e.z - p.z); }
    if ((a.fz -= dt) > 0) return Nav.hold(e, dt);
    if (a.cv) { if (Nav.goTo(e, a.hx, a.hy, a.hz, sp * 1.4, dt, true) !== 1) a.cv = false; return; }
    weights(1.5, a.d0, 0, 0, 70, 0, 0, 0);
    if (steer(e, a, dt, sp * 1.4, 2) || time < a.cvT || pickF === frame) return;
    pickF = frame; a.cvT = time + 1.5;
    let bs = 1e9;
    for (const s of Nav.spotsNear(e.x, e.y, e.z, 70, 8, { size: 2, apart: 10 })) {
      const v = len(s.x - e.x, s.y - e.y, s.z - e.z);
      if (v < 8 || v >= bs || len(s.x - p.x, s.y - p.y - 3, s.z - p.z) < a.d0 - 15 || exposed(s.x, s.y, s.z, s.up)) continue;
      bs = v; a.cv = true; a.hx = s.x; a.hy = s.y; a.hz = s.z;
    }
  }
  // the beam has just swept onto a roach: if it is one of a huddle, they all run
  function scatter(e) {
    const es = enemies, g = [];
    for (let i = 0; i < es.length; i++) { const o = es[i]; if (o.brain === 'stalker' && o.ai && !o.dead && !(o.emerging > 0) && Math.abs(o.x - e.x) + Math.abs(o.y - e.y) + Math.abs(o.z - e.z) < 60) g.push(o); }
    if (g.length < 3) return;
    for (const o of g) if (o.ai.lg <= 0) o.ai.back = rnd(0.7, 1.5);
    snd('skitter', e, 1, 0.6);
  }
  // Without leave to attack: a place on its ring round the player, on the side he is not looking at, out of the light.
  function lurk(e, a, dt, sp) {
    if (a.d > a.ring + 35 || Nav.crawl(e) > a.d * 2.2 + 80) return Nav.chase(e, sp, dt);       // still far, or the way round is long: nearer first
    const g = p.yaw + Math.PI + a.side;
    GX = Math.sin(g); GZ = -Math.cos(g);
    weights(1, a.ring, 0, 0, 45, 6, 22, 0);
    steer(e, a, dt, sp * 0.8, 3);
  }
  // The roach's way, and the spider's and the widow's when they find no perch: in while unseen, with the director's leave.
  function stalk(e, a, dt, sp) {
    const l = a.tok || (a.dh < 9 + e.r && take(a) && (a.t = 6)) ? lunge(e, a, dt, sp * 1.3) : 0;
    if (l) { if (l === 2) a.back = rnd(1.2, 2.5); return; }
    if (a.tok) {
      if ((a.t -= dt) <= 0) drop(a);
      else if (a.seen && a.d > 30) caught(e, a, dt, sp);
      else Nav.chase(e, sp, dt);
    } else if (a.d < 170 && !(a.view && time - a.since < 3) && take(a)) { a.t = rnd(8, 11); Nav.hold(e, dt); }      // those he is not looking at go first
    else if (a.seen && a.d > 30) caught(e, a, dt, sp);
    else lurk(e, a, dt, sp);
  }
  BRAINS.stalker = brain((e, a, dt) => {
    const sp = SPEED[e.type] * D.espd;
    if (!idle(e, a, dt) && !retreat(e, a, dt, sp)) stalk(e, a, dt, sp);
  }, SEE);

  // The spider climbs to a place it can leap from: a wall for choice, above him, a clear line to him, out of his sight.
  const SEEK = 0, PERCH = 1, PRESS = 2;
  function perch(e, a) {
    let best = null, bs = 1e9;
    for (const s of Nav.spotsNear(p.x, p.y + 25, p.z, 105, 8, { size: 2, apart: 18 })) {
      const u = s.up, dy = s.y - p.y, d = len(s.x - p.x, dy - 3, s.z - p.z);
      if (u[1] < -0.5 || d < 45 || d > 90 || dy < -6) continue;
      const x = s.x + u[0] * 3, y = s.y + u[1] * 3, z = s.z + u[2] * 3, lum = Nav.lum(x, y, z);
      const v = (u[1] > 0.5 ? 25 : 0) + Math.abs(d - 68) * 0.3 - Math.min(dy, 60) * 0.25 + len(s.x - e.x, s.y - e.y, s.z - e.z) * 0.12 + (inView(x, y, z, 4) && (lum > 0.35 || beam(x, y, z, lum) > 0.12) ? 30 : 0);
      if (v < bs && clear(x, y, z)) { bs = v; best = s; }
    }
    if (best) { a.has = true; a.gx = best.x; a.gy = best.y; a.gz = best.z; }
  }
  function leap(e, a) {
    const m = mid(e), u = e.up, dx = p.x + p.vx * 0.2 - m[0], dy = p.y + 3 - m[1], dz = p.z + p.vz * 0.2 - m[2], T = clamp(Math.sqrt(dx * dx + dz * dz) / 95, 0.3, 0.75);
    a.mx = m[0] + u[0]; a.my = m[1] + u[1]; a.mz = m[2] + u[2];
    e.vx = dx / T; e.vz = dz / T; e.vy = dy / T + 0.5 * GRAV * T;
    e.nv = null; a.air = a.off = true; e.leap = T + 0.2; e.ground = false;
    snd('hiss', e, 0.9, 0.3);
  }
  BRAINS.spider = brain((e, a, dt) => {
    const sp = SPEED[e.type] * D.espd;
    if (idle(e, a, dt) || retreat(e, a, dt, sp)) return;
    e.cd -= dt;
    if (a.st === PRESS) {             // it has leapt: on foot now, for a moment
      const l = lunge(e, a, dt, sp * 1.3);
      if (l === 2 || (!l && (a.t -= dt) <= 0)) { a.back = rnd(1.5, 2.5); a.st = SEEK; } else if (!l) Nav.chase(e, sp, dt);
    } else if (a.st === PERCH) {
      face(e, dt); Nav.hold(e, dt); a.t += dt;
      if (e.cd <= 0 && a.t > (a.seen ? 1.6 : 0.5) && a.los && a.d > 22 && a.d < 105 && take(a)) { e.cd = 2.4 * D.spit; a.st = PRESS; a.t = 2.5; leap(e, a); }
      else if (a.d > 125 || a.t > 7 || (!a.los && a.t > 1.5)) { a.st = SEEK; a.has = false; }
    } else if (a.seen && a.d > 30) caught(e, a, dt, sp);
    else {
      if (a.has && len(a.gx - p.x, a.gy - p.y - 3, a.gz - p.z) > 130) a.has = false;       // he has moved on: that perch is no use now
      if (!a.has && (a.los || Nav.crawl(e) < 120) && time >= a.next && pickF !== frame) { pickF = frame; a.next = time + 1; perch(e, a); }      // (out of sight and not near, it comes nearer first: the way to a perch from another room is long to find)
      if (a.has) { const r = Nav.goTo(e, a.gx, a.gy, a.gz, sp, dt, true); if (r === 2) { a.st = PERCH; a.t = 0; } else if (!r) { a.has = false; a.next = time + 3; } }
      else if (a.dh > 70 || !a.los) Nav.chase(e, sp, dt);       // no perch to be had: the floor will do, from where it can see him
      else { a.st = PERCH; a.t = 0; }
    }
  }, SEE | LOS);

  // The widow waits on the ceiling over where the player walks and comes down on him by a thread.
  const WAIT = 1, DROP = 2, HANG = 3, CLIMB = 4;
  // The spot over his head she can hang from, or over where he will be in a moment if he is walking: on the ceiling, also
  // when he is under a table (there she waits for him to come out). From a floor the straight line to the spot says little
  // about the way up, so from there she makes for the top of a wall first (via): the one least out of her way.
  function over(e, a) {
    a.has = a.via = false;
    if (a.dh > 260) return;           // still far off: nearer first, on foot
    let to = null;
    for (const k of [clamp(a.dh / 40, 0, 2), 0]) {
      const x = p.x + p.vx * k, z = p.z + p.vz * k;
      let y = EY, h = raycast(x, y, z, 0, 1, 0, 330);
      if (h && h.t < 90 && !pointSolid(x, h.b.y1 + 0.5, z)) { const h2 = raycast(x, h.b.y1 + 0.5, z, 0, 1, 0, 330); if (h2) { y = h.b.y1 + 0.5; h = h2; } }
      const s = h && h.t > 10 && Nav.nearest(x, y + h.t - 1, z, 16, 2);
      if (s && s.up[1] < -0.9) { to = s; break; }
    }
    if (!to) return;
    if (e.up[1] > 0.5 && to.y - e.y > 40) {
      const x = to.x, y = to.y - 3, z = to.z;
      let bs = 1e9;
      for (let i = 0; i < 8; i++) {
        const dx = Math.cos(i * 0.7854), dz = Math.sin(i * 0.7854), h = raycast(x, y, z, dx, 0, dz, 500), t = h ? h.t - 1 : 0, v = len(x + dx * t - e.x, 0, z + dz * t - e.z) + t * 0.5;
        const s = h && v < bs && Nav.nearest(x + dx * t, y, z + dz * t, 8, 2);
        if (s && s.up[1] === 0) { bs = v; a.via = true; to = s; }
      }
    }
    // (a spot she has no straight line to is as good as in another room: the way there would take long to find, so she comes on, on foot)
    const m = mid(e), u = e.up, v = to.up, x = m[0] + u[0] * 2, y = m[1] + u[1] * 2, z = m[2] + u[2] * 2, dx = to.x + v[0] * 3 - x, dy = to.y + v[1] * 3 - y, dz = to.z + v[2] * 3 - z, d = len(dx, dy, dz);
    if (d > 6 && raycast(x, y, z, dx / d, dy / d, dz / d, d)) { a.via = false; return; }
    a.has = true; a.gx = to.x; a.gy = to.y; a.gz = to.z;
  }
  // On a ceiling, wherever she is going: if he will be under her by the time she is down, and nothing is in between and he
  // is not looking, down she comes. True if she has let go.
  function plunge(e, a) {
    const gap = e.y - e.h - p.y - p.h, T = gap / 170 + 0.15, u = e.up;
    if (u[1] > -0.9 || e.cd > 0 || a.seen || gap < 3 || Math.abs(p.x + p.vx * T - e.x) > 6.5 || Math.abs(p.z + p.vz * T - e.z) > 6.5) return false;
    const h = raycast(e.x, e.y - 0.5, e.z, 0, -1, 0, 400);
    if (h && h.t < gap + e.h - 0.5) return false;
    a.low = e.y - 0.5 - (h ? h.t : 400) + e.h + 0.4;
    drop(a); u[0] = 0; u[1] = -1; u[2] = 0;
    e.thread = [e.x, e.y, e.z]; e.nv = null; a.off = true; a.st = DROP; a.v = 0;
    snd('hiss', e, 0.7, 0.5);
    return true;
  }
  function thread(e, a, dt) {
    const T = e.thread;
    if (time - a.hurt < 0.3 && a.st !== CLIMB) { a.st = CLIMB; a.v = 2; }       // stung on her thread: up, and fast
    if (a.st === DROP) {
      const low = Math.max(a.low, p.y + p.h + e.h - 2.5);         // down to his head, never into what is under her
      a.v = Math.min(a.v + 600 * dt, 200);
      e.y = Math.max(low, e.y - a.v * dt);
      if (e.y <= low) { a.st = HANG; a.t = 0.8; }
    } else if (a.st === HANG) {
      if (touches(e)) a.bit = time;
      if ((a.t -= dt) <= 0) { a.st = CLIMB; a.v = 1; }
    } else {
      e.y += 45 * a.v * D.espd * dt;
      if (e.y >= T[1]) { e.y = T[1]; e.thread = undefined; a.off = false; a.st = WAIT; a.t = 0; e.cd = rnd(3, 5) * D.spit; Nav.attach(e); }
    }
    e.moving = a.st !== HANG;
  }
  BRAINS.widow = brain((e, a, dt) => {
    const sp = SPEED[e.type] * D.espd;
    if (a.st >= DROP) return thread(e, a, dt);
    if (idle(e, a, dt) || retreat(e, a, dt, sp)) return;
    e.cd -= dt;
    if (plunge(e, a)) return;
    if (a.st === WAIT) {
      Nav.hold(e, dt); a.t += dt;
      if (a.dh > 30 && a.t > 1.2) a.st = SEEK;             // he has moved on: after him
      return;
    }
    if (time >= a.next && pickF !== frame && !a.tok && !a.via) { pickF = frame; a.next = time + 1; over(e, a); }
    if (!a.has) stalk(e, a, dt, sp);                        // nothing over his head: on foot, the roach's way
    else if (a.seen && a.d > 30) caught(e, a, dt, sp);
    else {
      const r = Nav.goTo(e, a.gx, a.gy, a.gz, sp, dt, true);
      if (r === 2 && a.via) over(e, a);                     // up the wall: now along the ceiling
      else if (r === 2) { a.st = WAIT; a.t = 0; }
      else if (!r) { a.has = a.via = false; a.next = time + 3; }
    }
  }, SEE);

  // ---- the ones that just come ----
  // centipede, ant and grub: straight on by the shortest crawl, light or no light, each at its own pace. pause: how long it draws back after a bite.
  function rush(pause, sound) {
    return brain((e, a, dt) => {
      const sp = SPEED[e.type] * D.espd;
      if (idle(e, a, dt)) return;
      if (a.back > 0) { a.back -= dt; Nav.flee(e, sp, dt); return; }
      const l = lunge(e, a, dt, sp);
      if (l === 2) a.back = pause;
      if (!l && Nav.chase(e, sp, dt) === 1 && sound && a.d < 150) snd(sound, e, 0.6, 1.5);
    }, 0);
  }
  BRAINS.centipede = rush(0.5, 'skitter');
  BRAINS.ant = rush(0.8, 'chitter');
  BRAINS.grub = rush(0.4);

  // The spitter lobs a few from a place with a clear line to the player, then climbs to another such place: somewhere else,
  // higher for choice, in the dark.
  const AIM = 1;
  function roost(e, a) {
    const far = Math.min(112, 112 * D.aggro);
    let best = null, bs = 1e9;
    for (const s of Nav.spotsNear(p.x, p.y + 20, p.z, 115, 6, { size: 2, apart: 18, side: 'wall' }).concat(Nav.spotsNear(p.x, p.y + 20, p.z, 115, 6, { size: 2, apart: 18 }))) {
      const u = s.up, up = s.y - p.y, d = len(s.x - p.x, up - 3, s.z - p.z), mine = len(s.x - e.x, s.y - e.y, s.z - e.z);
      if (d < 55 || d > far || mine < 30) continue;
      const x = s.x + u[0] * 4, y = s.y + u[1] * 4, z = s.z + u[2] * 4, v = mine * 0.5 + (up < 12 ? 30 : -Math.min(up, 80) * 0.15) + (Nav.lum(x, y, z) > 0.35 ? 12 : 0);
      if (v < bs && clear(x, y, z)) { bs = v; best = s; }
    }
    if (best) { a.has = true; a.gx = best.x; a.gy = best.y; a.gz = best.z; } else a.v = 0;       // nowhere else to go: from here again, then
  }
  function spit(e) {
    const m = mid(e), u = e.up, k = e.h * 0.5 + 0.8, x = m[0] + u[0] * k, y = m[1] + u[1] * k, z = m[2] + u[2] * k, dx = p.x - x, dy = p.y + 3 - y, dz = p.z - z, t = clamp(len(dx, dy, dz) / 75, 0.5, 1.6), g = 120;
    spits.push({ x, y, z, vx: dx / t, vy: dy / t + 0.5 * g * t, vz: dz / t, g, life: 4 });
    snd('spit', e, 1, 0.1);
  }
  BRAINS.spitter = brain((e, a, dt) => {
    const sp = SPEED[e.type] * D.espd;
    if (idle(e, a, dt) || retreat(e, a, dt, sp)) { e.aim = 0; return; }
    e.cd -= dt;
    if (a.d < 32) { a.back = rnd(1.2, 2); return; }        // too near for comfort
    if (a.st === AIM) {
      face(e, dt); Nav.hold(e, dt);
      if (!a.los || a.d > 125 * D.aggro) { e.aim = 0; if ((a.t += dt) > 1) { a.st = SEEK; a.has = false; } return; }
      a.t = 0;
      if (e.cd > 0) return;
      e.aim = Math.min(1, (e.aim || 0) + dt / 0.7);
      if (e.aim < 1) return;
      spit(e); e.aim = 0; e.cd = 2.2 * D.spit;
      if (++a.n2 >= 2 + (a.n & 1)) { a.st = SEEK; a.has = false; a.next = 0; a.v = 1; }       // (v: it has to move on before it spits again)
      return;
    }
    if (!a.v && a.los && a.d > 40 && a.d < 110 * D.aggro) { a.st = AIM; a.t = 0; a.n2 = 0; return Nav.hold(e, dt); }
    if (a.has && len(a.gx - p.x, a.gy - p.y - 3, a.gz - p.z) > 150) a.has = false;       // he has moved on: that place is no use now
    if (!a.has && (a.los || Nav.crawl(e) < 120) && time >= a.next && pickF !== frame) { pickF = frame; a.next = time + 1; roost(e, a); }
    if (a.has) { const r = Nav.goTo(e, a.gx, a.gy, a.gz, sp, dt, true); if (r === 2) { a.st = AIM; a.t = 0; a.n2 = 0; } else if (!r) { a.has = false; a.next = time + 3; } }
    else Nav.chase(e, sp, dt);
  }, LOS);

  // The brute keeps to floors and is too big for cracks. With a clear run at the player it lowers its head and charges
  // in a straight line; one brute at a time.
  const WIND = 1, CHARGE = 2, STUN = 3, WINDUP = 0.6;      // (WINDUP: seconds its head goes down before it runs)
  // Run into a soft wall with the player beyond it, a brute now and then goes clean through (js/carve.js makes the hole).
  function smash(e, a, f) {
    const b = f.bx || f.bz;
    if (!Carve.cut || !Carve.holeAt || b.cut !== 1 || time < a.next || Math.random() > 0.3 || (p.x - e.x) * a.cx + (p.z - e.z) * a.cz < e.r + 6) return false;
    const ax = f.bx ? 0 : 2, s = f.bx ? -f.sx : -f.sz;       // the side of the wall it ran into, as raycast would name it
    const hole = Carve.holeAt(ax ? e.x : s > 0 ? b.x1 : b.x0, e.y + e.h * 0.5 + 2, ax ? (s > 0 ? b.z1 : b.z0) : e.z, ax, s, e.r * 2 + 5, e.h + 4, Math.min(24, ax ? b.z1 - b.z0 : b.x1 - b.x0));       // as deep as that wall is thick
    if (!hole || !Carve.cut(hole)) return false;
    a.next = time + 25; a.left = Math.max(a.left, 34);
    return true;
  }
  function charge(e, a, dt) {
    const fx = a.cx, fz = a.cz, s = Math.min(a.left, 85 * D.espd * dt), g = pointSolid(e.x + fx * (e.r + 2), e.y - 0.3, e.z + fz * (e.r + 2));
    let hit = null;
    e.moving = true;
    if (g && g.mat !== 'H') {         // (it will not run off an edge)
      const f = moveEnt(e, fx * s, 0, fz * s);
      a.left -= s; hit = f.bx || f.bz;
      if (hit) { const m = mid(e); snd('thump', e, 1.2, 0.2); puff(m[0] + fx * e.r, m[1], m[2] + fz * e.r, 8, DUST, 30, 0.5, 80, 0.5); if (smash(e, a, f)) return; }
      else if (a.left > 0) return;
    }
    charging = null; a.off = false; a.st = STUN; a.t = hit ? 1.1 : 0.4; e.cd = rnd(3, 5) * D.spit;
    Nav.attach(e);
  }
  BRAINS.brute = brain((e, a, dt) => {
    const sp = SPEED[e.type] * D.espd;
    if (a.st === CHARGE) return charge(e, a, dt);
    if (idle(e, a, dt)) return;
    e.cd -= dt;
    if (a.st === STUN) { Nav.hold(e, dt); if ((a.t -= dt) <= 0) a.st = 0; return; }
    if (a.st === WIND) {
      face(e, dt); Nav.hold(e, dt);
      const k = 1 - Math.max(0, a.t -= dt) / WINDUP;      // (stepping clear of what it stands against, from s to g: see where it winds up)
      e.x = a.sx + (a.gx - a.sx) * k; e.y = a.sy + (a.gy - a.sy) * k; e.z = a.sz + (a.gz - a.sz) * k;
      e.moving = len(a.gx - a.sx, a.gy - a.sy, a.gz - a.sz) > 1;
      if (a.t > 0) return;
      const dx = p.x - e.x, dz = p.z - e.z, dh = Math.sqrt(dx * dx + dz * dz) || 1, u = e.up, f = e.fwd;
      u[0] = 0; u[1] = 1; u[2] = 0;
      if (!free(e)) { a.st = 0; e.cd = 2; charging = null; return; }       // no room to run here
      a.cx = f[0] = dx / dh; a.cz = f[2] = dz / dh; f[1] = 0; e.yaw = Math.atan2(dx, -dz);
      a.left = dh + 45; e.nv = null; a.off = true; a.st = CHARGE;
      return;
    }
    if (lunge(e, a, dt, sp * 1.5)) return;
    if (e.cd <= 0 && !charging && a.los && a.dh > 30 && a.dh < 130 && Math.abs(p.y - e.y) < 10 && e.up[1] > 0.95) {
      charging = e; a.st = WIND; a.t = WINDUP; snd('screech', e, 1, 0.8);
      // on the map its box may be in the furniture beside it, and must be out to run: it steps out of it as it winds up (pushed out all at once
      // as it set off, it snapped up to 8 cm sideways). No way out: it stays, and does not run
      a.sx = e.x; a.sy = e.y; a.sz = e.z; free(e); a.gx = e.x; a.gy = e.y; a.gz = e.z; e.x = a.sx; e.y = a.sy; e.z = a.sz;
    } else Nav.chase(e, sp, dt);
  }, LOS);

  // ---- the flyers ----
  // where a flyer heads when it cannot see him: a few spots on along the crawlers' way
  function mark(e, a) {
    if (time >= a.next) { a.next = time + 0.4; a.has = Nav.ahead(e.x, e.y, e.z, 12, V); a.gx = V[0]; a.gy = V[1] + 5; a.gz = V[2]; }
    return a.has;
  }
  function seek(e, a, dt, sp) { if (mark(e, a)) Nav.fly(e, a.gx, a.gy, a.gz, sp, dt); else Nav.fly(e, p.x, p.y + 12, p.z, sp, dt); }
  // The fly circles him, buzzing, and dives at his head.
  BRAINS.fly = brain((e, a, dt) => {
    const sp = SPEED[e.type] * D.espd;
    if (!a.awake) { if (e.trip) hop(e, a); return Nav.fly(e, e.hx + Math.sin(e.t) * 14, e.hy + Math.cos(e.t * 1.3) * 5, e.hz + Math.cos(e.t * 0.8) * 14, sp * 0.5, dt); }
    e.cd -= dt;
    if (a.back > 0) { a.back -= dt; a.st = 0; return Nav.fly(e, e.x * 2 - p.x, p.y + 40, e.z * 2 - p.z, sp * 1.3, dt); }       // stung, or its dive is done: up and away
    if (a.st) {                       // the dive
      Nav.fly(e, p.x, p.y + 3.5, p.z, sp * 1.8, dt);
      if ((a.t -= dt) <= 0 || touches(e)) { a.st = 0; e.cd = rnd(2, 4) * D.spit; a.back = 0.5; }
    } else if (!a.los && a.d > 30) seek(e, a, dt, sp);
    else {
      a.ang += dt * (a.n & 1 ? 1.1 : -1.1);
      Nav.fly(e, p.x + Math.cos(a.ang) * a.rad, p.y + 14 + Math.sin(e.t * 2.3) * 7, p.z + Math.sin(a.ang) * a.rad, sp, dt);
      if (e.cd <= 0 && a.d < 95) { a.st = 1; a.t = 1.4; }
    }
  }, LOS);
  // The moth goes for the light: it flutters in front of his eyes, and now and then right into his face.
  BRAINS.moth = brain((e, a, dt) => {
    const sp = SPEED[e.type] * D.espd, t = e.t;
    if (!a.awake) { if (e.trip) hop(e, a); return Nav.fly(e, e.hx + Math.sin(t * 1.7) * 12, e.hy + Math.sin(t * 2.9) * 6, e.hz + Math.cos(t * 1.3) * 12, sp * 0.5, dt); }
    e.cd -= dt;
    if (a.back > 0) { a.back -= dt; return Nav.fly(e, e.x * 2 - p.x, p.y + 30, e.z * 2 - p.z, sp * 1.2, dt); }
    if (!a.los && a.d > 30) return seek(e, a, dt, sp);
    const k = e.cd <= 0 && a.d < 45 ? 0 : 17;
    Nav.fly(e, EX + FX * k + Math.sin(t * 7.1) * 6, EY + FY * k - 1.5 + Math.sin(t * 9.3) * 4, EZ + FZ * k + Math.cos(t * 6.3) * 6, sp, dt);
    if (!k && (touches(e) || e.cd < -1.5)) { e.cd = rnd(3, 5) * D.spit; a.back = 0.4; }
  }, LOS);

  // ---- the rest ----
  // The silverfish does no harm. It waits out of sight, darts across the edge of the light, and is gone again.
  BRAINS.silverfish = brain((e, a, dt) => {
    const sp = SPEED[e.type] * D.espd;
    if (idle(e, a, dt)) return;
    if (a.st && a.back <= 0) {        // the dash
      if (a.d < 28 || Nav.goTo(e, a.gx, a.gy, a.gz, sp, dt) !== 1 || (a.t -= dt) <= 0) a.back = rnd(1.5, 2.5);
      return;
    }
    if (retreat(e, a, dt, sp)) { a.t = rnd(2, 6); return; }
    if (a.seen || a.d < 35) { a.back = rnd(1, 2); return; }
    e.moving = false;
    if ((a.t -= dt) > 0 || a.d > 200) return;
    // across in front of him to the other side of the light; where that would lead past his feet, up along its own side
    const s = (e.x - EX) * RX + (e.z - EZ) * RZ > 0 ? 1 : -1, r = rnd(50, 85);
    a.t = 1;
    for (const k of [-s, s]) {
      const ang = p.yaw + k * rnd(0.5, 0.8), gx = p.x + Math.sin(ang) * r, gz = p.z - Math.cos(ang) * r, dx = gx - e.x, dz = gz - e.z, t = clamp(((p.x - e.x) * dx + (p.z - e.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      if (len(e.x + dx * t - p.x, 0, e.z + dz * t - p.z) < 32) continue;
      a.gx = gx; a.gy = p.y; a.gz = gz; a.st = 1; a.t = 3;
      snd('skitter', e, 0.7, 0.4);
      break;
    }
  }, SEE);

  // The queen walks the floor after him, slowly, and lays grubs as she goes.
  BRAINS.queen = brain((e, a, dt) => {
    if (e.awake && !a.awake) wake(e, a);
    if (!a.awake) { e.moving = false; return; }
    const rage = e.hp < e.maxhp / 2, sp = SPEED[e.type] * (rage ? 1.6 : 1) * D.espd, f = e.fwd;
    if (!lunge(e, a, dt, sp * 2)) Nav.chase(e, sp, dt);
    if ((e.cd2 -= dt) > 0) return;
    e.cd2 = (rage ? 4 : 6) * D.spit;
    let n = 0;
    for (const o of enemies) if (o.type === 'larva' && !o.dead) n++;
    if (n >= 6) return;
    for (const s of [-6, 6]) hatch('larva', e.x - f[0] * (e.r + 3) - f[2] * s, e.y + 1, e.z - f[2] * (e.r + 3) + f[0] * s);
    snd('squelch', e, 1, 0.5);
  }, 0);
  // a bug born awake, there at once
  function hatch(type, x, y, z) { const k = AI.spawn(type, x, y, z); if (k.ai) { wake(k, k.ai); k.ai.keen = true; } return k; }

  // The nest stays where it is put. While the player is near, a grub or a guard comes out of it every so often (sooner the
  // more it is hurt), as long as fewer than AI.brood of its own are alive. Killed, it bursts into grubs.
  BRAINS.nest = brain((e, a, dt) => {
    e.moving = false;
    if (!a.kids) { a.kids = []; a.t = rnd(2, 5); }
    if (a.d > 250 || (a.t -= dt * (2.5 - 1.5 * e.hp / e.maxhp)) > 0) return;
    a.t = rnd(5, 8) * D.spit;
    const kids = a.kids = a.kids.filter(k => !k.dead);
    if (kids.length >= AI.brood || enemies.filter(k => !k.maggot && !k.huddled).length >= 70) return;      // (js/signs.js's maggots and js/huddles.js's sleepers do not count)
    const s = Nav.spotsNear(e.x, e.y, e.z, 12, 1, { size: 1, apart: 0 })[0] || e, k = AI.emerge(AI.hatch || (window.Pace && Pace.on && Pace.hatch()) || (Math.random() < 0.7 ? 'larva' : 'ant'), s.x, s.y, s.z, { emerging: 0.6 });
    if (k.ai) k.ai.es = true;
    k.home = e;                       // (in the Hunt's temper it keeps the nest: see above)
    kids.push(k); snd('squelch', e, 0.8, 0.3);
  }, 0);
  function burst(e) {
    const worse = window.Pace && Pace.on ? Pace.burst() : null;      // (the later the nest, the worse: js/pace.js)
    const n = worse ? worse.length : 3 + (Math.random() < 0.5 ? 1 : 0), at = Nav.spotsNear(e.x, e.y, e.z, 14, n, { size: 1, apart: 3 }), m = mid(e), x = m[0], y = m[1], z = m[2];
    for (let i = 0; i < n; i++) { const s = at[i] || e; hatch(worse ? worse[i] : 'larva', s.x, s.y, s.z); }
    if (GAME === MODES.hunt) return;  // (that mode makes the noise and the mess itself)
    Snd.at('burst', x, y, z, 1); puff(x, y, z, 24, [0.85, 0.8, 0.55], 45, 0.8, 120, 0.7);
  }

  // coming out of a surface: scratching and dust first, then up it comes
  function rise(e, a, dt) {
    const u = e.up, k = e.emerging -= dt;
    e.moving = false;
    if (!a.es && k > 0.35 && time >= a.wt) { a.wt = time + rnd(0.2, 0.35); snd('scratch', e, 0.8, 0.15); if (u) puff(a.sx + u[0], a.sy + u[1], a.sz + u[2], 2, DUST, 14, 0.5, 60, 0.4); }
    if (u && a.deep) { const d = a.deep * clamp(k / 0.35, 0, 1); e.x = a.sx - u[0] * d; e.y = a.sy - u[1] * d; e.z = a.sz - u[2] * d; }
    if (k > 0) return;
    e.emerging = 0; e.noTouch = a.nt; a.wt = 0;
    if (u) puff(a.sx + u[0], a.sy + u[1], a.sz + u[2], 6, DUST, 22, 0.5, 60, 0.45);
  }

  // ---- hooks ----
  on('noise', (x, y, z, loud) => { if (loud >= NL || time - NT > 0.3) { NX = x; NY = y; NZ = z; NL = loud; NT = time; } });
  on('died', e => {
    const a = e.ai;
    if (!a) return;
    if (a.tok) { a.tok = false; pressing--; }
    unhunt(a);
    if (charging === e) charging = null;
    e.thread = undefined;
    if (e.brain === 'nest' && !(e.hp > 0)) burst(e);
  });
  on('update', () => {
    if (++frame % 30) return;
    let n = 0;                        // (counted afresh now and then: a bug taken away without dying must not keep its leave)
    let h = 0;
    for (const e of enemies) if (e.ai && !e.dead) { if (e.ai.tok) n++; if (e.ai.ht) h++; }
    pressing = n; hunting = h;
    if (charging && (charging.dead || !enemies.includes(charging))) charging = null;
  });
  on('reset', () => { pressing = 0; hunting = 0; charging = null; NT = -9; NL = 0; pickF = -1; tripT = 0; for (const k in quiet) quiet[k] = 0; });

  Object.assign(AI, {
    dark: null,         // for tests: true says it is dark everywhere, false lit everywhere; null asks the lightmap
    limit: null,        // how many stalkers may press the attack at once (null: 2, and 3 on hard)
    temper: null,       // false: the plain ways, even in a mode that asks for the Hunt's temper (for tests)
    hunters: null,      // the Hunt's temper: how many big ones may hunt the player at once (null: 1, and 2 on hard)
    tune: TM,           // the Hunt's temper's numbers
    trip: TRIP,         // the numbers of going about the house (bug.trip)
    brood: 4,           // how many of its own hatchlings a nest keeps alive at once
    hatch: null,        // the kind a nest hatches (js/tonight.js sets it for a night); null: a grub 7 times in 10, else an ant
    // brainFor(kind) or brainFor[kind] -> the name of the kind's brain in BRAINS
    brainFor: Object.assign(kind => KIND[kind], KIND),
    // spawn(type, x, y, z, opts) -> the bug, with its kind's brain, standing on the spot nearest that place (flyers: in the air there)
    spawn(type, x, y, z, opts) {
      const e = spawn(type, x, y, z, Object.assign({ brain: KIND[type] }, opts));
      if (e.brain === KIND[type] && BRAINS[e.brain]) init(e);
      return e;
    },
    // rouse(bug) -> the bug, which has its kind's brain: awake now, as if it had just noticed the player (in the Hunt's temper a
    // small one runs for the dark, a big one hunts or watches; in the plain ways it comes for him). js/huddles.js
    rouse(e) {
      const a = e.ai || init(e);
      if (tame() && !a.keen) rouse(e, a); else wake(e, a);
      return e;
    },
    // emerge(type, x, y, z, opts) -> the bug. It is there at once but sunk in the surface, cannot bite and has bug.emerging
    // seconds to go (opts.emerging, or a second and a bit): scratching and dust, then it comes out, awake and after the player
    // (in the Hunt's temper: minding its own business).
    emerge(type, x, y, z, opts) {
      const e = AI.spawn(type, x, y, z, opts), a = e.ai, u = e.nv && e.up;
      if (!a) return e;
      a.awake = a.keen = !tame();
      e.emerging = e.emerging || (FLYER[type] ? 0.5 : rnd(1.1, 1.6)); e.noTouch = true;
      if (u) {
        const b = pointSolid(e.x - u[0] * 0.5, e.y - u[1] * 0.5, e.z - u[2] * 0.5), ax = Math.abs(u[0]) > 0.5 ? 0 : Math.abs(u[1]) > 0.5 ? 1 : 2;
        a.sx = e.x; a.sy = e.y; a.sz = e.z;
        a.deep = b ? Math.max(0, Math.min(e.h + 0.6, (ax === 0 ? b.x1 - b.x0 : ax === 1 ? b.y1 - b.y0 : b.z1 - b.z0) - 0.3)) : 0;       // as deep as what it stands on is thick
        e.x -= u[0] * a.deep; e.y -= u[1] * a.deep; e.z -= u[2] * a.deep;
      }
      return e;
    }
  });
  // the pieces another part's brain may be built from (js/prowler.js): brain(think, flags) wraps think(bug, a, dt) as every brain
  // here is wrapped; init(bug) makes its bug.ai at once; lunge, face, exposed (BR, BK: set by the wrapper for the bug thinking now),
  // clear, touches, snd as above. A brain puts a bug in the air by setting a.mx, my, mz (its middle), e.vx, vy, vz, e.nv = null and
  // a.air = a.off = true: the wrapper flies it and lands it.
  AI.kit = { brain, init, lunge, face, exposed, clear, touches, snd, SEE, LOS };
  AI.beam = (x, y, z, lum) => { view(); return beam(x, y, z, lum || 0); };      // how much of his flashlight falls on a point (0 with the light switched off): js/stealth.js, the tests
  Object.defineProperty(AI, 'pressing', { get: () => pressing });       // how many stalkers are pressing the attack now
  Object.defineProperty(AI, 'hunting', { get: () => hunting });         // how many big ones are hunting the player now (the Hunt's temper)
})();
