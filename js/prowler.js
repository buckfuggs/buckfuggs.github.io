// Tiny Bug Hunter — js/prowler.js: something big loose in the house (the sandbox modes, when the menu's "Something's loose in the
// house" is ticked or the address says ?stalker). One big bug a game, picked at random from Prowler.kinds:
//   longone  the Long One, a house centipede grown huge: the fastest; it runs over ceilings and drops on him. Weak spot: its head.
//   mother   the Mother, a wolf spider grown huge: heavy and slower; near him she picks a dark place from where she can see him and
//            waits there, eyes shining, then rears and pounces from far off. Weak spot: her soft hind body (hit her as she turns).
//   jumper   the Jumper, a camel cricket grown huge: it goes about by long leaps across rooms (a thump as it lands is how it is
//            heard), lands right by him, kicks and is off again. Its shell turns everything while it stands: hit it in the air.
//   megaroach  the Megaroach, a roach grown four times over: slower, and the hardest to bring down; it goes about as the Long One does.
//            Weak spot: its head. (In the Gamer's Den it cannot die until the last nest is gone: js/megaroach.js.) At him on a floor
//            it fights as in the den's end fight (tune.brawl, js/megaroach.js's Megaroach.brawl): it tracks him, stops and hisses,
//            charges in a straight line; a charge into something big, or a blast, throws it on its back, and its belly is a weak spot
//            all over; hurt twice, or with him up out of its reach, it flies at him. Then it is off into the walls as after any fight.
// (js/models-crawlers.js draws the first two, js/models-insects.js the other two.) It is never on a schedule:
//   roam    it wanders the house on the crawl map (walls, ceilings, ducts), from vent to nest site to lair, now and then pausing. A
//           hunger counts down meanwhile (tune.first, then tune.again); a loud noise near it, or the player blundering into it, ends that.
//   stalk   it comes for the player, keeping out of his sight and his light, the scratching of its legs in the walls louder the nearer
//           it gets, and a big red blip on the motion tracker. Far off by the crawl, it goes through the walls (unseen) to somewhere
//           near him. Seen close, it either charges at once or slips away and comes on again. (The Mother lies in wait instead, the
//           Jumper leaps nearer.)
//   strike  when he is busy (looking elsewhere, on the hook, climbing, in the air, shooting) and it is near: it drops from the ceiling
//           onto him, or leaps at him, or runs him down on the floor, faster than he can run.
//   fight   hit and run for a few seconds: in, a bite, back, in again. Then it is gone into the walls, and hungry again later.
//   flee    armoured but for its weak spot (hits elsewhere do tune.armor of their damage, there tune.weak), it cannot be killed out
//           in the house: each time it is brought down to the next of tune.floors it runs for its lair, bleeding ichor that glows in
//           the dark (a trail to follow, for tune.dripLife seconds).
//   lair    there it heals what it lost past that floor, and comes out again angrier (quicker, hungrier sooner). Caught in its lair it
//           fights there and does not run. The third time it is brought down it crawls home and stays: only there can it be killed.
//           Shot from out of its reach there, it does not sit and take it: it comes out to hunt him down (stalk, knowing where he
//           is; out before it had healed, the hunt over, it goes back); dying, it comes at him from home as far as he is while
//           he shoots (in a hollow thing, to its mouth). It heals only when nothing has hurt it for `rest` seconds.
// With js/stealth.js (unless ?stealth=off) it does not know where he is: it sees and hears (Stealth.watch, Stealth.heard) and works
// from what it believes (bug.ai.know), so he can hide from it. The hunger no longer brings it onto him: it sends it to look at
// a place in his part of the house (Stealth.hint). `stalk` then chases the last place it had him, and there are five more moods:
//   alert        it has half seen or heard something: it stops and turns to it for a second or two, with a sting. His warning.
//   spotted      it has seen him (from any of the calm moods): it freezes, faces him and rears for tune.spot seconds, with a hiss,
//                and the HUD makes a big thing of it (Stealth.spotted). Then strike if he is near, else stalk. His chance to run or hide.
//   investigate  it goes to the place it believes in, at stalking speed. Seeing him on the way: stalk. There: search.
//   search       it looks at 4 to 6 places round there, the mouths of the hollow things near among them, the ones he has hidden
//                in before first (Stealth.places), pausing at each, for tune.search seconds. Nothing: giveup. Within
//                Stealth.tune.sniff of him it sniffs him out, dark or not: spotted, or camp if he is in a hollow thing.
//   camp         he is inside a hollow thing and it knows: it never goes in (it shuns those spots, and does not lunge or pounce
//                at him there); it waits at the mouth, scratching, for tune.camp seconds, then gives up. Out the other way is his play.
//   (cutting him off: hunting him and losing him as he runs, now and then it goes through the walls to come out ahead of him: tune.cut)
//   giveup       off into the walls, and roaming again, the next look at his part of the house a long way off. If it had him in
//                sight in that hunt (and did not back off for menace), it roams near where it last had him for a while first (tune.patrol).
// It tears free of a glue board in tune.tear seconds (js/traps.js), and loses hp while it is stuck, as any bug does.
// The modes do not count it (a Hunt is still won by the nests); a kill is worth T.cost[kind].
// Address: ?stalker forces it on (even with the menu's box clear, and with noe), ?stalker=off off; a kind's name picks that kind
// (?stalker=mother; centipede, spider and cricket do too), and `now` sends it hunting at once (?stalker=jumper,now). DEV.md lists these.
// Prowler.tune the numbers (tune.kinds: each kind's own); Prowler.bug the one in play (null: none); Prowler.lair { x, y, z, zone };
// Prowler.drips the trail.
// Bug fields for tests: bug.prowler (true), bug.mood ('roam' 'stalk' 'strike' 'fight' 'flee' 'lair', and with js/stealth.js 'alert'
// 'investigate' 'search' 'camp' 'giveup' 'spotted'), bug.wounds (0..3), bug.segs, bug.heardT (when he last heard it: the tracker shows it then).
(function () {
  'use strict';
  if (!AI.kit || !Nav.attach) return;
  const KIT = AI.kit;
  DEFS.longone = { r: 6, h: 5, hp: 150, dmg: 2 }; BUGNAME.longone = 'The Long One';
  DEFS.mother = { r: 8, h: 7, hp: 180, dmg: 2 }; BUGNAME.mother = 'The Mother';
  DEFS.jumper = { r: 6, h: 7, hp: 130, dmg: 2 }; BUGNAME.jumper = 'The Jumper';
  // the Megaroach: a roach grown four times over, 40 long; the fourth of the kinds picked at random, in every house. Where a level has
  // an end fight for it (L.megaroach: levels/den.js, whose L.stalker always puts it in) it is `undying` in a Hunt: brought down it
  // runs home and heals back to full, but it never dies here: js/megaroach.js takes it over when the last nest is gone, and that
  // is where it can be killed. Everywhere else it dies in its lair as the others do.
  DEFS.megaroach = { r: 12, h: 14, hp: 300, dmg: 2 }; BUGNAME.megaroach = 'The Megaroach';      // (r: its middle, so that it gets about the room; its head and tail stick out past that, and are hit as bug.segs)

  const T = {
    first: [35, 65], again: [40, 75],             // seconds of roaming before it hunts: at the start, and after each fight or heal (less by `hungrier` per wound)
                                                  // (12-22: `again` was 25 to 50; what brings it now is mostly the noise he makes: Stealth.tune.reach)
    hungrier: 0.2,
    angrier: 0.12,                                // speeds (each kind's own, below) are cm/s, times D.espd, and this much more per wound. The player walks at 55.
    hear: 300,                                    // a noise this near (times its loudness, at least a third of it) brings it at once
    strike: 80, close: 26,                        // it strikes when he is busy within `strike` cm (more by a fifth per wound), and whatever he does within `close`
    charge: [0.45, 0.15],                         // seen close while stalking: the chance it charges at once [at first, more per wound]; else it slips away
    patience: 40, giveUp: 75, stall: 4,           // stalking this long, it strikes from as far as twice `strike`; this long, it goes back to roaming; kept
                                                  // from coming on (by his light) this long within twice `strike`, it strikes anyway
    sneak: [550, 170, 290, 15],                   // further than [0] by the crawl, and unseen: it goes through the walls to [1]..[2] cm from him; at most every [3] seconds
    fight: [7, 11], back: [0.6, 1.3], bite: 4,    // seconds of hit and run; backing off after a bite; at most this long rushing in for one
    drop: [55, 50],                               // the Long One: on a ceiling it lets go onto him within [0] cm across; off a wall within [1] cm
    floors: [0.7, 0.4, 0.15],                     // shares of its hp it is brought down to, each time to run for its lair
    armor: 0.2, weak: 1.6, weakR: 5.5,            // damage taken on its armour, and on its weak spot (within weakR cm of it)
    bleed: [0.1, 0.012],                          // running home it bleeds: down to this share of its hp below the floor it was brought to, this share a second
    heal: 0.008, rest: 4, stay: 12,               // in its lair it heals this share of its hp a second, back to that floor; it leaves when healed, he has been away
                                                  // `rest` seconds and it has been there `stay` seconds at least
    lairNear: 75, lairKeep: 110,                  // in its lair, it fights him within lairNear and does not follow further than lairKeep from it
    tear: 2.5,                                    // seconds on a glue board
    brawl: [12, 20], brawlCd: 8,                  // the Megaroach on the floor with him: seconds it fights so (js/megaroach.js's moves), and at least this long before it does again
    drip: 5, drips: 500, dripLife: 240,           // the trail: a drop every `drip` cm while it runs home; at most `drips`; seconds each one glows
    wall: [0.7, 3.2, 380],                        // the scratching in the walls while it stalks: every [0] s when on him, [1] s at [2] cm and further
    // with js/stealth.js (guesses to tune):
    alert: [1, 2],                                // seconds it stands and looks before it goes to see
    investigate: 40,                              // seconds at most on its way to a place it believes in
    search: [10, 20], look: [0.8, 1.6],           // seconds a search lasts, and the pause at each place
    lost: 2.5, predict: 2,                        // in a fight, out of its sight this long: it has lost him; at the last place it had him it goes on the way he was going for this many seconds
    camp: [15, 30],                               // seconds it waits at the mouth of a hollow thing he is in
    quit: [3, 5],                                 // seconds it runs off into the walls when it gives up
    hurtNear: 200,                                // hurt with no clear line to him: it knows where he is only within this (cm)
    patrol: [40, 70, 60, 300],                    // after a hunt in which it had him in sight it gives up but stays about: seconds it roams near where it last had
                                                  // him (more with Stealth.diff('patrol')), going from spot to spot [2] to [3] cm from there. Backed off by menace: no
    cut: [0.35, 10, 40, 200],                     // it has just lost him as he ran: the chance it goes through the walls to come out ahead of him, at most every
                                                  // [1] seconds, when he was going at [2] cm/s or more; it comes out near where he will be, [3] cm on along his way
    // Greg 12-18: "scarier ... the way that it hunts". Every kind, with js/stealth.js:
    hush: 200,                                    // hunting him (stalk, investigate, search) within this many cm, or waiting for him, or coming back on the quiet: no
                                                  // scratching, no footsteps, off his tracker. The silence is the warning
    flank: [0.5, 10, 150, 260],                   // stalking, in a wall ahead of him (he faces it, it is out of sight): the chance, at most every [1] s, that it goes through
                                                  // the walls to come out behind his back, [2]..[3] cm from him (a way through the walls to reach him: behind him too, if it can)
    lurk: [0.35, 12, 260, 20, 80, 15],            // stalking him out of his sight: the chance, at most every [1] s, that it goes to a way in (an outlet, a hole, a vent) within
                                                  // [2] cm of where he is going and waits inside the wall there, at most [3] s; he comes within [4] cm: it bursts out at him.
                                                  // At most [5] s getting there. Not the Megaroach: it does not fit in a wall (kind.room)
    double: [0.5, [8, 14]],                       // giving up after a hunt in which it had him: the chance that it goes off (heard going) and comes back on the quiet
                                                  // [1] seconds later to the last place it had him (in place of staying about: patrol)
    spot: [0.7, 0.45, 0.35, 12],                  // it has just seen him: seconds it freezes and rears before it comes (his chance to run or hide); [1] when he
                                                  // walked right into it; [2] when it had him [3] seconds ago or less (it has seen him before: it is quicker)
    // Each kind: speed by mood; leap, how far (cm) it leaps at him (0: only the Long One's drops); pounce, how fast it flies at him
    // (cm/s); wind, seconds it rears or crouches first; cool, seconds between leaps at him.
    //   Mother: wait [far, near] she waits at her place from [0] to [1] cm off him, at most `wait[2]` seconds before she comes anyway.
    //   Jumper: hop, how fast it flies in a leap from place to place; rest [roaming, hunting], seconds between those leaps.
    //   tight: in a gap narrower than this (cm) any way round its middle, it is in a wall (a wall's bay is 10 between the drywalls):
    //   out of sight there (see squeeze). room (the Megaroach): what its body needs; it never stops where it has less (see fits).
    kinds: {
      longone: { speed: { roam: 34, stalk: 48, rush: 92, flee: 105 }, leap: 0, pounce: 150, wind: 0, cool: 3, tight: 12 },
      mother: { speed: { roam: 26, stalk: 36, rush: 72, flee: 90 }, leap: 150, pounce: 190, wind: 0.5, cool: 3.5, wait: [140, 60, 14], tight: 12 },
      jumper: { speed: { roam: 24, stalk: 30, rush: 55, flee: 80 }, leap: 200, pounce: 230, wind: 0.3, cool: 2.5, hop: 220, rest: [[1.2, 3], [0.5, 1.2]], tight: 12 },
      // the Megaroach goes about as the Long One does (ceilings, drops onto him), a little slower; undying: see DEFS above.
      // The crawl map takes it where a roach goes, in through an outlet and along a wall's bays, where its body (40 long, 14 high)
      // does not fit (Greg 12-18, in the bungalow: "it's kind of stuck in the wall ... by one of the outlets").
      megaroach: { speed: { roam: 30, stalk: 42, rush: 84, flee: 100 }, leap: 0, pounce: 150, wind: 0, cool: 3, undying: true, room: 14, tight: 14 }
    },
    // Greg 12-22 ("I want to feel more of the sensitivity of my noisiness"; "listen for them too"):
    come: 90,                                     // heard from far off, it is on its way for this long (its distance over this, cm/s) before it may come out of the walls near there
    dead: [2, 3.2],                               // it has heard something: seconds the scratching stops dead
    // its feet: cm between footfalls, how loud, the pitch (js/audio.js's claw; duller and softer on carpet and cloth, sharper on tile and
    // metal), heard within `feet.far` cm; gone quiet (hush), one slips now and then, softly, every slip[0]..[1] seconds: it pays to listen
    feet: { far: 330, longone: [7, 0.5, 1.35], mother: [11, 0.9, 0.75], jumper: [14, 0.8, 0.95], megaroach: [10, 1, 0.6] },
    slip: [4, 8, 0.4],
    hide: 0.3,                                    // seconds in a wall before it is out of sight, and out of one before it is seen again (no blinking at a hole's edge)
  };
  const pick = a => a[0] + Math.random() * (a[1] - a[0]);
  let fseed = 20261222;                           // its footfalls' own dice, so that the game's fall as they did
  const frnd = () => (fseed = fseed * 1664525 + 1013904223 >>> 0) / 4294967296, fpick = a => a[0] + frnd() * (a[1] - a[0]);
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  // js/stealth.js, when it is there and not switched off (?stealth=off): then it hunts what it believes, not the player
  const ST = window.Stealth && Stealth.on ? Stealth : null;
  // spots it must not step onto (Nav.shun): inside a hollow thing, always; and, keeping out of his sight, the ones he would see it on
  const inHollow = (x, y, z, up) => ST.hollowAt(x + (up ? up[0] : 0) * 2, y + (up ? up[1] : 1) * 2, z + (up ? up[2] : 0) * 2) >= 0;
  const PLAIN = ST ? inHollow : null, EXPO = ST ? (x, y, z, up) => inHollow(x, y, z, up) || KIT.exposed(x, y, z, up) : KIT.exposed;
  const ICHOR = [0.62, 1, 0.38];
  // kinds: the ones a game picks from at random; all: every kind the address or a level may name
  const PR = window.Prowler = { tune: T, kinds: ['longone', 'mother', 'jumper', 'megaroach'], all: ['longone', 'mother', 'jumper', 'megaroach'], bug: null, lair: null, drips: [], on: false };
  const ALIAS = { centipede: 'longone', spider: 'mother', cricket: 'jumper' };
  PR.fits = (e, x, y, z, up) => fits(e, x, y, z, up);      // (js/stealth.js: the places it searches)
  PR.ways = () => ways();                                 // (for the tests: the ways into the walls, see lurk)

  // ---- the body: where its parts are (for hits), and where its weak spot is ----
  // The Long One is drawn as the centipede at 2.6 times: its head 3.4 x 2.6 ahead of its own place, its body 15 lengths of 1.15 x 2.6
  // behind along the way it came, held 1.15 x 2.6 off the surface. The Mother is the wolf spider at 2.4 times: the front body
  // about 5.5 ahead, the hind body 5.5 behind, both 5 up. The Jumper is the camel cricket at 2.2 times: a front and a back half.
  // parts: [ahead, up] of each ball the shots hit, segR their size; weak: which part is the weak spot (-1: none, the Jumper's
  // is its being in the air).
  const BODY = {
    longone: { lead: 8.8, high: 3, segs: [0, 9, 18, 27, 36], segR: 3, weak: 0 },
    mother: { parts: [[5.5, 5.5], [-5.5, 5]], segR: 5, weak: 1 },
    jumper: { parts: [[6, 5.5], [-6, 5.5]], segR: 4.5, weak: -1 },
    megaroach: { parts: [[15, 6], [-8, 7]], segR: 8, weak: 0 }
  };
  const fwdOf = e => e.fwd || [Math.sin(e.yaw), 0, -Math.cos(e.yaw)];
  function headAt(e) {
    const B = BODY[e.type], u = e.up || [0, 1, 0], f = fwdOf(e);
    if (B.parts) { const q = B.parts[0]; return [e.x + f[0] * q[0] + u[0] * q[1], e.y + f[1] * q[0] + u[1] * q[1], e.z + f[2] * q[0] + u[2] * q[1]]; }
    return [e.x + f[0] * B.lead + u[0] * B.high, e.y + f[1] * B.lead + u[1] * B.high, e.z + f[2] * B.lead + u[2] * B.high];
  }
  // the way it came, a point every 2 cm, newest first (its trail of drips comes from there), and the balls the shots hit (bug.segs)
  function body(e) {
    const B = BODY[e.type], tr = e.trail || (e.trail = []), u = e.up || [0, 1, 0];
    if (!tr.length || len(e.x - tr[0][0], e.y - tr[0][1], e.z - tr[0][2]) >= 2) { tr.unshift([e.x, e.y, e.z, u[0], u[1], u[2]]); if (tr.length > 24) tr.pop(); }
    e.segR = B.segR;
    if (B.parts) {
      if (e.brawl) return;      // (brawling, js/megaroach.js places its head and tail)
      const f = fwdOf(e), segs = e.segs || (e.segs = B.parts.map(() => [0, 0, 0]));
      for (let i = 0; i < B.parts.length; i++) { const q = B.parts[i], s = segs[i]; s[0] = e.x + f[0] * q[0] + u[0] * q[1]; s[1] = e.y + f[1] * q[0] + u[1] * q[1]; s[2] = e.z + f[2] * q[0] + u[2] * q[1]; }
      return;
    }
    const segs = e.segs || (e.segs = B.segs.map(() => [0, 0, 0]).concat([[0, 0, 0]]));
    const h = headAt(e); segs[0][0] = h[0]; segs[0][1] = h[1]; segs[0][2] = h[2];
    for (let i = 0; i < B.segs.length; i++) {
      const q = tr[Math.min(tr.length - 1, Math.round(B.segs[i] / 2))], s = segs[i + 1];
      s[0] = q[0] + q[3] * B.high; s[1] = q[1] + q[4] * B.high; s[2] = q[2] + q[5] * B.high;
    }
  }
  // is a hit at `at` (s: a shot's own place, else a blast's) on its weak spot
  function weakHit(e, at, s) {
    const B = BODY[e.type];
    if (B.weak < 0) return e.ground === false || !!(e.ai && e.ai.air);           // the Jumper: in the air
    if (!at) return false;
    const w = B.weak === 0 ? headAt(e) : (body(e), e.segs[B.weak]);
    if (len(at[0] - w[0], at[1] - w[1], at[2] - w[2]) < T.weakR * (s ? 1 : 2)) return true;
    // a shot on the hind half of a body whose weak spot is a hind part (the Mother) counts too: her body's box stands square to the
    // world, so turned across it its corner stands out past her hind part and would take the shot
    if (s && B.parts && B.parts[B.weak][0] < 0 && e.fwd) {
      const m = mid(e), f = e.fwd;
      return (at[0] - m[0]) * f[0] + (at[1] - m[1]) * f[1] + (at[2] - m[2]) * f[2] < B.parts[B.weak][0] * 0.4;
    }
    return false;
  }
  const HINT = {
    longone: 'Its armour turns your shots. Go for its head.',
    mother: 'Her armour turns your shots. Go for her soft hind body: hit her as she turns away.',
    jumper: 'Its shell turns your shots while it stands. Hit it in the air, as it leaps.',
    megaroach: 'Its shell turns your shots. Its head is softer: aim for that.'
  };

  // ---- armour, the floors it is brought down to, and wounds ----
  // the least hp it may be brought to now: out in the house the next floor; in its lair the next one too, and once it has run home
  // the third time, none: there it dies
  // (an undying kind: the first floor, then always the second; it never gets below that, in its lair or out)
  function floorOf(e) {
    const w = e.wounds, F = T.floors;
    if (undying(e)) return F[Math.min(w, 1)] * e.maxhp;
    if (e.mood === 'lair' && w >= 3) return 0;
    return F[Math.min(w, 2)] * e.maxhp;
  }
  function undying(e) { const k = T.kinds[e.type]; return !!(k && k.undying) && GAME === MODES.hunt && !!L.megaroach; }      // (only where there is an end fight for it: elsewhere it dies in its lair as the others do)
  function onDmg(e, d) {
    const s = e.struck && e.struck[3] === time ? e.struck : null, at = s || e.blastAt;
    e.struck = null;      // used once: a trap's tick the same frame is not judged by this hit's place
    const MR = e.brawl && window.Megaroach, back = !!MR && MR.onBack(e);      // (the Megaroach brawling: on its back, its belly is soft all over;
    if (MR && e.blastAt && !back) MR.flip(e, 'blast');                         //  a blast throws it over)
    const weak = back || weakHit(e, at, s);
    d *= weak ? T.weak : T.armor;
    e.hitT = time; e.weakT = weak ? time : e.weakT; if (at) e.shotT = time;      // (shotT: hit by him, not by a trap)
    if (at) {
      if (weak) puff(at[0], at[1], at[2], 8, ICHOR, 30, 0.5, 90, 0.5);
      else { puff(at[0], at[1], at[2], 4, [1, 0.85, 0.5], 40, 0.18, 0, 0.3); Snd.at('tick', at[0], at[1], at[2], 0.8, 2); }
    }
    if (!weak && at && !PR.hinted && d > 0) { PR.hinted = true; say('IT SHRUGS THAT OFF', HINT[e.type], 4); }       // once a game: where to hit it
    const f = floorOf(e);
    if (e.hp - d <= f + 1e-6 && f > 0) { d = Math.max(0, e.hp - f); wound(e); }
    return d;
  }
  // brought down to a floor: out in the house it runs for its lair (once: hits on the way home do no more); in its lair it fights on
  function wound(e) {
    const most = undying(e) ? 2 : 3;
    if (e.mood === 'flee') return;
    fire('wound', e);                              // (js/parts.js: it drops what it carries)
    if (e.mood === 'lair') { if (e.wounds < most) { e.wounds++; hurtFx(e); } return; }
    e.wounds = Math.min(most, e.wounds + 1);
    hurtFx(e);
    to(e, 'flee');
    const where = PR.lair && PR.lair.zone ? ' It is making for ' + PR.lair.zone.toLowerCase() + '.' : '';
    if (undying(e)) say('YOU DROVE IT OFF', 'It is running for its lair to heal.' + where + ' It cannot die while a nest lives: find the nests.', 5);
    else if (e.wounds >= 3) say('IT IS DYING', 'It is crawling home to die.' + where + ' Follow its glowing trail and finish it there.', 6);
    else say('YOU HURT IT', 'It is running for its lair to heal.' + where + ' Follow the glowing trail, or it comes back angrier.', 5);
  }
  function hurtFx(e) {
    const m = mid(e);
    Snd.at('screech', m[0], m[1], m[2], 1, 0.5); Snd.at('crunch', m[0], m[1], m[2], 1, 0.6);
    puff(m[0], m[1], m[2], 26, ICHOR, 45, 0.8, 120, 0.7); puff(m[0], m[1], m[2], 12, [0.22, 0.13, 0.1], 40, 0.7, 120, 0.6);
    shake = Math.max(shake, 0.12);
  }

  // ---- moods ----
  const kind = e => T.kinds[e.type];
  // `need` cm free at the spot (x, y, z) with its back to `up`: from need/2 out from the surface, along each of the three axes (one
  // way and the other together). A wall's bay (10 between the drywalls), an outlet's block, the gap behind a shelf, under a low
  // sofa: no. A room's floor, wall or ceiling, the soffit, the crawl space, the attic: yes.
  const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function roomy(x, y, z, up, need) {
    const u = up || [0, 1, 0], k = need / 2, mx = x + u[0] * k, my = y + u[1] * k, mz = z + u[2] * k;
    for (const d of AXES) {
      const f = raycast(mx, my, mz, d[0], d[1], d[2], need), b = raycast(mx, my, mz, -d[0], -d[1], -d[2], need);
      if ((f ? f.t : need) + (b ? b.t : need) < need) return false;
    }
    return true;
  }
  // is there room for its body there? Only a kind with `room` asks (the Megaroach, on the crawl map as a roach)
  function fits(e, x, y, z, up) { const need = kind(e) && kind(e).room; return !need || roomy(x, y, z, up, need); }
  // In a wall (less than kind.tight free round it) for tune.hide seconds: out of sight (bug.unseen: js/render.js does not draw it),
  // so that he cannot see it through the drywall as it stalks him; still heard (the scratching), still on the tracker when heard.
  // Striking or fighting, brawling or in the air it is seen at once (he is never bitten by something he cannot see).
  const SEEN = { strike: 1, fight: 1 };
  function squeeze(e, dt) {
    const k = kind(e);
    if (!k.tight || !e.up || e.brawl || SEEN[e.mood]) { e.sqT = 0; e.unseen = false; return; }
    e.sqT = clamp((e.sqT || 0) + (roomy(e.x, e.y, e.z, e.up, k.tight) ? -dt : dt), 0, T.hide);
    if (e.sqT >= T.hide) e.unseen = true; else if (e.sqT <= 0) e.unseen = false;
  }
  const speed = (e, k) => kind(e).speed[k] * D.espd * (1 + T.angrier * e.wounds);
  const RUN = { longone: 'legs', mother: 'scratch', jumper: 'thump', megaroach: 'legs' };      // the sound of it setting off
  // the calm moods: seeing him from one of these, it stops for a beat first (spotted), and that is the moment the HUD and the sound make much of
  const CALM = { roam: 1, alert: 1, investigate: 1, search: 1, giveup: 1 }, HOT = { spotted: 1, stalk: 1, strike: 1, fight: 1, investigate: 1, camp: 1 };
  function to(e, mood) {
    const a = e.ai;
    if (e.brawl) unbrawl(e);
    if (ST && a && mood === 'stalk' && CALM[e.mood] && a.sees) mood = 'spotted';
    if (a && mood === 'roam' && a.unheal) mood = 'flee';      // (it came out of its lair to hunt him before it had healed: the hunt over, it goes back)
    if (a && (mood === 'flee' || mood === 'lair')) a.unheal = false;
    e.mood = mood;
    if (!a) return;
    a.pt = time; a.has = false; a.back = 0; a.cw = false; a.wu = 0; a.amb = false; e.cd = 9;
    if (ST) { if (mood !== 'alert') a.hn = false; if (mood === 'roam') a.aware = 0; }      // (a noise heard in the last mood is not held over, but for the one it stops to look at; roaming again it has to find him afresh)
    if (a.lg > 0) { a.lg = 0; Nav.attach(e); }       // (in the middle of a lunge: back onto the map where it is)
    if (mood === 'roam') { a.hunger = pick(T.again) * Math.max(0.3, 1 - T.hungrier * e.wounds); a.back = pick([2.5, 4]); }
    if (mood === 'fight') a.ft = time + pick(T.fight);
    if (mood === 'stalk') a.sT = time;
    if (mood === 'lair') a.nearL = -99;
    if (mood === 'strike') { a.st = 0; const m = mid(e); Snd.at('screech', m[0], m[1], m[2], 1, 0.55); Snd.at(RUN[e.type], m[0], m[1], m[2], 1, 0.8); }
    if (mood === 'flee') { a.route = null; a.best = Infinity; a.bestT = time; Snd.at(RUN[e.type], e.x, e.y, e.z, 1, 1.1); }
    if (mood === 'alert') { a.alT = time + pick(T.alert); const m = mid(e); voice(e, 'sting', m, 0.9, 1); }
    if (mood === 'alert') a.deadT = time + fpick(T.dead);
    if (mood === 'investigate') a.goT = a.know && a.know.by !== 'hint' && time - (a.hT || -99) < 4 ? time + (a.hd || 0) / T.come : 0;      // (heard from far off: it takes it a while to come)
    if (mood === 'investigate' || mood === 'search' || mood === 'camp') { a.sx0 = e.x; a.sy0 = e.y; a.sz0 = e.z; a.sT = time; }
    if (mood === 'search') { a.srT = time + pick(T.search) * (ST ? ST.diff('search') : 1); a.pi = 0; a.look = pick(T.look); a.places = ST && a.know ? ST.places(e, a.know) : []; if (ST && a.know) ST.searched(a.know.x, a.know.y, a.know.z); }
    if (mood === 'camp') a.cpT = time + pick(T.camp) * (ST ? ST.diff('camp') : 1);
    if (mood === 'giveup') {
      // (it had him in sight not long ago and did not back off because it was on him too long: it stays about there a while)
      const k = a.know, had = ST && k && k.sure && time - k.t < 90 && a.menace < 1;
      a.patrol = had ? time + pick(T.patrol) * ST.diff('patrol') : 0; if (had) { a.pcx = k.x; a.pcy = k.y; a.pcz = k.z; }
      if (had && Math.random() < T.double[0]) { a.patrol = 0; a.dbl = time + pick(T.double[1]); }      // (or off, heard going, and back on the quiet)
      a.back = pick(T.quit); a.menace = 0; a.aware = 0;
    }
    if (mood === 'flee' || HOT[mood]) a.patrol = 0;      // (on him again, or off to its lair: the old patrol is over)
    if (mood !== 'giveup' && mood !== 'roam') a.dbl = 0;      // (coming back for him: only from giving up, through roaming)
    if (mood !== 'stalk') a.lk = null;       // (waiting at a way in: only while it stalks)
    if (mood !== 'investigate' && mood !== 'search') a.sly = false;      // (coming back on the quiet: till it finds him or gives up)
    if (mood === 'spotted') {
      const S2 = T.spot, beat = a.d < ST.tune.close + 4 ? S2[1] : time - (a.spotAt || -99) < S2[3] ? S2[2] : S2[0];
      a.spT = time + beat * ST.diff('spot'); a.spotAt = time;
      const m = mid(e); voice(e, 'hiss', m, 1, e.type === 'mother' ? 0.45 : 0.6);
      ST.spotted(e);
    }
  }
  // one of its own sounds, at m ([x, y, z]): placed all round him where the sound card can (Snd.big, js/audio.js), and noted as
  // heard when it is near enough to be (the motion tracker shows it for a moment then: js/modes.js)
  function voice(e, name, m, vol, pitch) {
    if (!ST) return Snd.at(name, m[0], m[1], m[2], vol, pitch);      // (?stealth=off: as it was)
    (Snd.big || Snd.at)(name, m[0], m[1], m[2], vol, pitch);
    if (len(m[0] - p.x, m[1] - p.y - EYE, m[2] - p.z) < T.wall[2] * Math.min(1, 0.4 + (vol === undefined ? 1 : vol))) e.heardT = time;
  }
  // turn to face a place
  function faceTo(e, x, y, z, dt) {
    const f = e.fwd, m = mid(e), dx = x - m[0], dy = y - m[1], dz = z - m[2], d = len(dx, dy, dz) || 1, b = Math.min(1, dt * 6);
    if (f) { f[0] += (dx / d - f[0]) * b; f[1] += (dy / d - f[1]) * b; f[2] += (dz / d - f[2]) * b; }
  }
  // it has not got anywhere for `secs` seconds (a.sx0.., a.sT: where it was when it last moved 3 cm)
  function stuck(e, a, secs) {
    if (len(e.x - (a.sx0 || 0), e.y - (a.sy0 || 0), e.z - (a.sz0 || 0)) > 3) { a.sx0 = e.x; a.sy0 = e.y; a.sz0 = e.z; a.sT = time; }
    return time - a.sT > secs;
  }
  // is the player busy: looking elsewhere, on the hook, climbing, in the air, shooting
  function busy(e, a) {
    if (a.seen) return false;
    const m = mid(e), dx = m[0] - p.x, dy = m[1] - p.y - EYE, dz = m[2] - p.z, d = len(dx, dy, dz) || 1, l = lookDir();
    return (dx * l[0] + dy * l[1] + dz * l[2]) / d < 0.5 || !!p.hook || !!p.cling || !p.onGround || p.fireCd > 0 || !!K.fire;
  }
  // off its surface in an arc, flying at sp cm/s: to the spot q, or (q null) at the player, its middle coming down on his chest
  function leap(e, a, q, sp) {
    const m = mid(e), u = e.up;
    const x = q ? q[0] + q[3] * e.h * 0.5 : p.x + p.vx * 0.15, y = q ? q[1] + q[4] * e.h * 0.5 : p.y + 3, z = q ? q[2] + q[5] * e.h * 0.5 : p.z + p.vz * 0.15;
    const dx = x - m[0], dy = y - m[1], dz = z - m[2], T2 = clamp(len(dx, dy, dz) / sp, 0.22, 1);
    a.mx = m[0] + u[0]; a.my = m[1] + u[1]; a.mz = m[2] + u[2];
    e.vx = dx / T2; e.vz = dz / T2; e.vy = dy / T2 + 0.5 * GRAV * T2;
    e.nv = null; a.air = a.off = true; e.leap = T2 + 0.2; e.ground = false;
  }
  function pounce(e, a) {
    const m = mid(e);
    a.pcd = time + kind(e).cool;
    leap(e, a, null, kind(e).pounce);
    Snd.at('hiss', m[0], m[1], m[2], 1, e.type === 'mother' ? 0.45 : 0.6);
  }
  // first the Mother rears, the Jumper crouches (the models read bug.cd: seconds until it goes); then it leaps, at him (q null) or to q
  function windup(e, a, q) {
    const w = kind(e).wind;
    if (!q) a.pcd = time + kind(e).cool;
    if (w <= 0) { if (q) leap(e, a, q, kind(e).hop); else pounce(e, a); return; }
    a.wu = w; a.wq = q || null; e.cd = w;
  }
  // through the walls, unseen, to a spot from where it can come at him: between sneak[1] and sneak[2] from him, out of his sight,
  // behind his back where it can be (k: with js/stealth.js, the place it believes in: it comes out near that instead, wherever he is).
  // behind: only behind his back, tune.flank[2]..[3] from him (it was in a wall ahead of him, and he was looking at it)
  const backOf = (x, z) => { const l = lookDir(), h = Math.hypot(l[0], l[2]) || 1, dx = x - p.x, dz = z - p.z; return (dx * l[0] + dz * l[2]) / h / (Math.hypot(dx, dz) || 1); };      // 1 dead ahead of him, -1 right behind
  function sneak(e, a, k, behind) {
    a.snk = time;
    const tx = k ? k.x : p.x, ty = k ? k.y : p.y, tz = k ? k.z : p.z, r0 = behind ? T.flank[2] : T.sneak[1], r1 = behind ? T.flank[3] : T.sneak[2];
    let best = null, bs = Infinity, bc = Infinity;
    for (const s of Nav.spotsNear(tx, ty + 30, tz, r1, behind ? 24 : 14, { size: 2, apart: 20 })) {
      const d = len(s.x - tx, s.y - ty, s.z - tz), ahead = !k && backOf(s.x, s.z) > -0.3;
      if (d < r0 || KIT.exposed(s.x, s.y, s.z, s.up) || (ST && inHollow(s.x, s.y, s.z, s.up)) || !fits(e, s.x, s.y, s.z, s.up) || (behind && ahead)) continue;
      const c = k ? d : Nav.dist(s.x, s.y, s.z), v = (c < Infinity ? c : 1e6) + (ahead ? 150 : 0);      // (behind his back for choice)
      if (v < bs) { bs = v; bc = c; best = s; }
    }
    if (!best || (!k && bc > T.sneak[0])) return false;      // (it must be able to crawl to him from there)
    e.x = best.x; e.y = best.y; e.z = best.z; e.up = best.up.slice(); e.nv = null; e.trail = null;
    if (!Nav.attach(e)) return false;
    if (!a.sly) Snd.at('scratch', e.x, e.y, e.z, 1, 0.6);      // (coming back on the quiet: not a sound)
    return true;
  }
  // he is looking its way (it is ahead of him)
  const facing = e => { const m = mid(e); return backOf(m[0], m[2]) > 0.6; };
  // the ways into the walls, floors and ducts: the holes on a house's plan (mouse holes, outlets without covers, pipe holes, floor
  // registers), each with the spot on the crawl map just inside it, where it is out of sight (null: none there)
  let WAYS = null;
  const WAYKIND = ['mouseholes', 'outlets', 'pipeholes', 'vents'];
  function ways() {
    if (WAYS) return WAYS;
    WAYS = [];
    const rooms = (L.plan && L.plan.rooms) || {};
    for (const key in rooms) for (const kd of WAYKIND) for (const h of rooms[key][kd] || []) {
      const b = h.box, r = rooms[key].box, x = (b[0] + b[3]) / 2, y = Math.max(b[1], b[4] - 9), z = (b[2] + b[5]) / 2;
      // (the hole is thin across the skin it is in: inside is the side of that away from the room's middle; below, for one in the floor)
      const th = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], ax = th.indexOf(Math.min(...th)), c = (b[ax] + b[ax + 3]) / 2, rc = (r[ax] + r[ax + 3]) / 2;
      const inside = q => ([q.x, q.y, q.z][ax] - c) * (rc - c) < 0;
      let s = null, sd = 26;
      for (const q of Nav.spotsNear(x, y + 2, z, 26, 10, { size: 2, apart: 3 })) {
        const d = len(q.x - x, q.y - y, q.z - z);
        if (d < sd && inside(q) && !roomy(q.x, q.y, q.z, q.up, 12)) { sd = d; s = q; }
      }
      if (s) WAYS.push({ x, y, z, in: s });
    }
    return WAYS;
  }
  on('reset', () => { WAYS = null; });
  // Waiting at a way in (tune.lurk): a hole into the walls near where he is going; it waits just inside, out of sight and on the
  // quiet, till he comes within lurk[4] and bursts out at him. True while it is about that.
  function lurk(e, a, dt) {
    const W = T.lurk;
    if (a.lk) {
      const q = a.lk, m = a.lkM;
      if (a.d < W[4] || (a.lkW && len(p.x - m.x, p.y - m.y, p.z - m.z) < W[4])) { a.lk = null; to(e, 'strike'); return true; }      // he comes near it (or, while it waits, near the hole)
      if (!a.lkW) {                                 // on its way there (at most lurk[5] s)
        const r = len(e.x - q.x, e.y - q.y, e.z - q.z) < 2 ? 2 : Nav.goTo(e, q.x, q.y, q.z, speed(e, 'stalk'), dt);
        if (r === 2) a.lkW = time; else if (r === 0 || stuck(e, a, T.stall) || time - a.lk0 > W[5] || a.d > W[2] + 120) a.lk = null;
        return !!a.lk;
      }
      Nav.hold(e, dt); KIT.face(e, dt); a.sT = time;
      if (time - a.lkW > W[3] || a.d > W[2] + 120) a.lk = null;      // he never came, or went off another way: it hunts him again
      return !!a.lk;
    }
    if (a.seen || kind(e).room || time < (a.lkT || 0)) return false;
    a.lkT = time + W[1];
    if (Math.random() >= W[0]) return false;
    const ax = p.x + (p.vx || 0) * 1.5, az = p.z + (p.vz || 0) * 1.5;      // (where he is going: a little on along the way he moves)
    let best = null, bs = Infinity;
    for (const w of ways()) {
      const d = len(w.x - ax, w.y - p.y, w.z - az), s = w.in;
      if (d > W[2] || len(w.x - p.x, w.y - p.y, w.z - p.z) < W[4] + 30) continue;      // (no way there: Nav.goTo says so, below)
      const c = d + 0.5 * len(s.x - e.x, s.y - e.y, s.z - e.z);
      if (c < bs) { bs = c; best = s; a.lkM = w; }
    }
    if (!best) return false;
    a.lk = best; a.lkW = 0; a.lk0 = time; a.sx0 = e.x; a.sy0 = e.y; a.sz0 = e.z; a.sT = time;
    return true;
  }
  // the next place to wander to: a vent, a nest site or its lair, somewhere else. Patrolling (after a hunt: tune.patrol), a spot near
  // where it last had him instead.
  // room for it at a place the level names (a vent, a nest site): on the map's spot there, which says which way is up (floor, wall, ceiling)
  function roomAt(e, v) {
    if (!kind(e).room) return true;
    const s = Nav.nearest(v.x, v.y + 2, v.z, 30, 2);
    return !!s && fits(e, s.x, s.y, s.z, s.up);
  }
  function wander(e, a) {
    if (time < (a.patrol || 0)) {
      const P2 = T.patrol, ss = Nav.spotsNear(a.pcx, a.pcy + 20, a.pcz, P2[3], 14, { size: 2, apart: 40 }).filter(s => len(s.x - a.pcx, s.y - a.pcy, s.z - a.pcz) >= P2[2] && len(s.x - e.x, s.y - e.y, s.z - e.z) >= 50 && !inHollow(s.x, s.y, s.z, s.up) && fits(e, s.x, s.y, s.z, s.up));
      const s = ss[Math.random() * ss.length | 0];
      if (s) { a.has = true; a.gx = s.x; a.gy = s.y; a.gz = s.z; return; }
    }
    const all = (L.vents || []).concat(L.nests || [], L.lairs || []);
    for (let i = 0; i < 6 && all.length; i++) {
      const v = all[Math.random() * all.length | 0];
      if (len(v.x - e.x, v.y - e.y, v.z - e.z) < 120 || !roomAt(e, v)) continue;      // (not a wall's bay, an outlet, under the sofa: where its body does not fit)
      a.has = true; a.gx = v.x; a.gy = v.y; a.gz = v.z; return;
    }
  }
  // The Jumper: a floor spot it can reach in one leap (a clear line from its middle to there), as near to `want` cm from
  // (gx, gy, gz) as it can find and nearer to there than it is now by 30 cm (or, away, as far from there as it can). [x, y, z, up...] or null.
  function hopSpot(e, gx, gy, gz, want, away) {
    const m = mid(e), now = len(e.x - gx, e.y - gy, e.z - gz);
    let best = null, bs = Infinity;
    for (const s of Nav.spotsNear(e.x, e.y + 20, e.z, kind(e).leap, 10, { size: 2, side: 'floor', apart: 20 })) {
      const dx = s.x - m[0], dy = s.y + e.h * 0.5 - m[1], dz = s.z - m[2], d = len(dx, dy, dz);
      if (d < 30 || (ST && inHollow(s.x, s.y, s.z, s.up))) continue;
      // nothing in the way of its flight: an arc that rises GRAV T² / 8 over the straight line at the middle (looked at as two lines, up and down)
      const T2 = clamp(d / kind(e).hop, 0.22, 1), ax = m[0] + dx / 2, ay = m[1] + dy / 2 + GRAV * T2 * T2 / 8 + e.h * 0.5, az = m[2] + dz / 2;
      const l1 = len(ax - m[0], ay - m[1], az - m[2]), l2 = len(m[0] + dx - ax, m[1] + dy - ay, m[2] + dz - az);
      if (raycast(m[0], m[1], m[2], (ax - m[0]) / l1, (ay - m[1]) / l1, (az - m[2]) / l1, l1) || raycast(ax, ay, az, (m[0] + dx - ax) / l2, (m[1] + dy - ay) / l2, (m[2] + dz - az) / l2, l2)) continue;
      const g = len(s.x - gx, s.y - gy, s.z - gz);
      if (away ? g < 80 : g > now - 30 && g > want + 30) continue;
      const v = (away ? -g : Math.abs(g - want)) + (KIT.exposed(s.x, s.y, s.z, s.up) ? 40 : 0);
      if (v < bs) { bs = v; best = [s.x, s.y, s.z, s.up[0], s.up[1], s.up[2]]; }
    }
    return best;
  }
  // The Mother: a place near him to lie in wait, dark, out of his sight, from where she sees him; true while she has one
  function ambush(e, a, dt) {
    const K2 = kind(e), W = K2.wait;
    if (a.amb) {
      if (len(e.x - a.ax, e.y - a.ay, e.z - a.az) > 6 && a.aw <= 0) {          // on her way there
        if (len(e.x - a.px, e.y - a.py, e.z - a.pz) > 3) { a.px = e.x; a.py = e.y; a.pz = e.z; a.pT = time; }
        Nav.shun = EXPO;
        const r = Nav.goTo(e, a.ax, a.ay, a.az, speed(e, 'stalk'), dt);
        Nav.shun = PLAIN;
        if (r === 2) a.aw = 0.01;
        else if (!r || time - a.pT > 3 || len(p.x - a.ax, p.y - a.ay, p.z - a.az) > W[0] + 40) { a.amb = false; a.ambT = time + 4; }      // no way there (or held back): she comes on as the others do for a while
        return a.amb;
      }
      a.aw += dt;
      KIT.face(e, dt); Nav.hold(e, dt);
      if (time > (a.pcd || 0) && a.los && a.d > 20 && a.d < K2.leap && (a.d < W[1] || busy(e, a) || a.aw > W[2])) { windup(e, a, null); return true; }
      if (a.d > W[0] + 60 || (a.seen && a.d > K2.leap) || a.aw > W[2] + 6) a.amb = false;      // he has gone on, or seen her too far to pounce, or never came: a new place
      return a.amb;
    }
    if (a.d > W[0] + 120 || time < (a.ambT || 0)) return false;
    a.ambT = time + 1.5;
    let best = null, bs = Infinity;
    for (const s of Nav.spotsNear(p.x, p.y + 20, p.z, W[0], 14, { size: 2, apart: 15 })) {
      const u = s.up, x = s.x + u[0] * 4, y = s.y + u[1] * 4, z = s.z + u[2] * 4, d = len(s.x - p.x, s.y - p.y, s.z - p.z);
      if (d < W[1] || d > W[0] || u[1] < -0.5 || KIT.exposed(s.x, s.y, s.z, u) || !KIT.clear(x, y, z) || (ST && inHollow(s.x, s.y, s.z, u))) continue;
      const v = len(s.x - e.x, s.y - e.y, s.z - e.z) + Math.abs(d - (W[0] + W[1]) / 2) - (u[1] < 0.5 ? 25 : 0);      // (a wall for choice: she can drop from it)
      if (v < bs) { bs = v; best = s; }
    }
    if (!best) return false;
    a.amb = true; a.aw = 0; a.ax = best.x; a.ay = best.y; a.az = best.z; a.px = e.x; a.py = e.y; a.pz = e.z; a.pT = time;
    return true;
  }

  const QUIET = { roam: 1, stalk: 1, alert: 1, investigate: 1, search: 1, camp: 1, giveup: 1, spotted: 1 };      // the moods a hurt, or a blunder into it, breaks
  function think(e, a, dt) {
    const mood = e.mood, sp = k => speed(e, k), K2 = kind(e);
    if (ST) {
      ST.watch(e, a, dt);
      if (mood !== 'flee' && mood !== 'lair') Nav.shun = Nav.shun ? EXPO : PLAIN;          // never into a hollow thing
      // hurt: it knows where that came from, if it could tell (a clear line to him, or near enough to hear the shot: not a glue board the far side of the house)
      if (QUIET[mood] && time - a.hurt < 0.1 && (a.los || a.d < T.hurtNear)) { ST.know(a, p.x, p.y, p.z, true, 'sight'); a.aware = 1; return to(e, ST.hiding() >= 0 ? 'camp' : 'strike'); }
    } else
    if ((mood === 'roam' || mood === 'stalk') && time - a.hurt < 0.1) return to(e, 'strike');        // hurt: it comes for him
    if (a.wu > 0) {                                // rearing or crouching, then off
      a.wu -= dt; e.cd = Math.max(0, a.wu);
      if (!a.wq) KIT.face(e, dt);
      Nav.hold(e, dt);
      if (a.wu <= 0) {
        e.cd = 9;
        if (ST && !a.wq && ST.hiding() >= 0) { a.wq = null; if (mood !== 'lair' && mood !== 'flee') to(e, 'camp'); return; }      // he got into a hollow thing while it gathered itself: it does not leap in
        if (a.wq) leap(e, a, a.wq, K2.hop); else pounce(e, a); a.wq = null;
      }
      return;
    }
    const hops = !!K2.hop && e.up[1] > 0.7;        // the Jumper, standing on a floor: it may leap from here
    if (ST && STEALTHY[mood]) return STEALTHY[mood](e, a, dt, sp, K2, hops);
    if (mood === 'roam') {
      if (a.back > 0) { a.back -= dt; Nav.flee(e, sp('rush'), dt); return; }      // just after a fight: off into the walls
      if (ST) {
        if (a.aware >= 1) return to(e, 'stalk');      // (within Stealth.tune.close with a clear line it has him at once: he has blundered into it)
        if (a.dbl && time > a.dbl) {                   // (tune.double: off and heard going; now back on the quiet to where it lost him)
          a.dbl = 0; ST.know(a, a.pcx, a.pcy, a.pcz, false, 'hint'); to(e, 'investigate'); a.sly = true; return;
        }
        if (a.hn || a.aware >= ST.tune.suspect) { a.h0 = a.hunger; return to(e, 'alert'); }
        if ((a.hunger -= dt) <= 0) {                // time to go and look at his part of the house (?stalker=..,now: it knows where he is)
          if (a.now) { a.now = false; ST.know(a, p.x, p.y, p.z, true, 'sight'); a.aware = 1; return to(e, 'stalk'); }
          const h = ST.hint(); ST.know(a, h.x, h.y, h.z, false, 'hint');
          return to(e, 'investigate');
        }
      } else
      if ((a.hunger -= dt) <= 0 || a.d < 40 || (a.seen && a.d < 120)) return to(e, a.d < 40 ? 'fight' : 'stalk');
      if (a.wait > 0) { a.wait -= dt; Nav.hold(e, dt); return; }
      if (!a.has) wander(e, a);
      if (!a.has) return Nav.hold(e, dt);
      if (hops && time > (a.pcd || 0) && len(a.gx - e.x, a.gy - e.y, a.gz - e.z) > 70) {
        a.pcd = time + pick(K2.rest[0]);
        const q = hopSpot(e, a.gx, a.gy, a.gz, 0);
        if (q) return windup(e, a, q);
      }
      const r = Nav.goTo(e, a.gx, a.gy, a.gz, sp('roam'), dt);
      if (r !== 1) { a.has = false; a.wait = r === 2 ? pick([1.5, 6]) : 0.5; }
      return;
    }
    if (mood === 'stalk') {
      const t = time - a.pt, reach = T.strike * (1 + 0.2 * e.wounds) * (t > T.patience ? 2 : 1);
      if (t > T.giveUp) return to(e, ST ? 'giveup' : 'roam');
      if (ST) {
        if (a.menace >= 1) return to(e, 'giveup');
        if (ST.hiding() >= 0 && (a.sees || (a.know && a.know.sure && time - a.know.t < 3))) return to(e, 'camp');      // it saw him go in
        if (a.lk && lurk(e, a, dt)) return;           // waiting at a way in (inside the wall it does not see him: it hears him come)
        if (e.unseen && !a.seen && a.d < 300 && time > (a.flT || 0) && facing(e)) {      // in a wall ahead of him (it hears him), and he is looking its way: round behind him
          a.flT = time + T.flank[1];
          if (Math.random() < T.flank[0] && sneak(e, a, null, true)) { ST.know(a, p.x, p.y, p.z, true, 'sight'); return; }
        }
        if (!a.sees) return lostHim(e, a, dt, sp, K2, hops);
      }
      if (a.d < T.close || (a.d < reach && busy(e, a) && !a.amb)) return to(e, 'strike');
      if (a.seen && a.d < 150) {                  // spotted: it charges, or it slips away and comes on again
        if (!a.cw) { a.cw = true; a.amb = false; a.slip = Math.random() < T.charge[0] + T.charge[1] * e.wounds ? 0 : pick([1, 2]); if (!a.slip) return to(e, 'strike'); }
      } else if (!a.seen && a.slip <= 0) a.cw = false;
      if (a.slip > 0) { a.slip -= dt; Nav.flee(e, sp('rush'), dt); return; }
      if (a.d > 200 && !a.seen && time - (a.snk || -99) > T.sneak[3] && Nav.crawl(e) > T.sneak[0] && sneak(e, a)) return;
      if (ST && !K2.wait && lurk(e, a, dt)) return;     // the others wait at a way in now and then (the Mother lies in wait, next)
      if (K2.wait && ambush(e, a, dt)) { if (a.aw > 0) a.sT = time; else if (time - a.sT > T.stall && a.d < 2 * T.strike) return to(e, 'strike'); return; }      // the Mother lies in wait (and while waiting is not held back)
      if (hops && time > (a.pcd || 0)) {          // the Jumper leaps nearer: to land right by him
        a.pcd = time + pick(K2.rest[1]);
        const q = hopSpot(e, p.x, p.y, p.z, 40);
        if (q) { a.sT = time; return windup(e, a, q); }
      }
      if (len(e.x - (a.sx0 || 0), e.y - (a.sy0 || 0), e.z - (a.sz0 || 0)) > 3) { a.sx0 = e.x; a.sy0 = e.y; a.sz0 = e.z; a.sT = time; }
      if (time - a.sT > T.stall && a.d < 2 * T.strike * (1 + 0.2 * e.wounds)) return to(e, 'strike');     // held back by his light this long, near: it comes anyway
      Nav.shun = a.seen ? PLAIN : EXPO;
      const r = Nav.chase(e, sp('stalk'), dt);
      Nav.shun = PLAIN;
      if (!r && a.d > 200 && time - (a.snk || -99) > T.sneak[3]) sneak(e, a);       // no way known: through the walls
      return;
    }
    if (mood === 'strike' || mood === 'fight') {
      if (ST) {
        if (ST.hiding() >= 0) return to(e, 'camp');                               // he has got into a hollow thing: it cannot follow
        if (a.los) { a.lostT = 0; ST.know(a, p.x, p.y, p.z, true, 'sight'); a.aware = 1; }
        else if ((a.lostT = (a.lostT || 0) + dt) > T.lost && a.d > 50) {          // he broke its line of sight and got away
          a.lostT = 0;
          if (a.know && a.know.sure && cutOff(e, a, a.know)) return to(e, 'stalk');      // (or it heads him off)
          return to(e, 'search');
        }
      }
      if (mood === 'fight' && time > a.ft) return to(e, 'roam');
      if (a.d > 260) { if ((a.far = (a.far || 0) + dt) > 5) return to(e, 'roam'); } else a.far = 0;
      if (e.type === 'megaroach' && brawlNow(e, a)) return;
      if (a.back > 0) { a.back -= dt; Nav.flee(e, sp('rush'), dt); return; }
      if (mood === 'strike' && time - a.pt > T.bite) return to(e, 'fight');
      const u = e.up, dh = Math.hypot(p.x - e.x, p.z - e.z), ready = time > (a.pcd || 0) && a.los;
      if (ready && (K2.leap ? a.d > 20 && a.d < K2.leap && (!K2.hop || u[1] > 0.7)
        : (u[1] < -0.7 && p.y < e.y - 6 && dh < T.drop[0]) || (Math.abs(u[1]) < 0.3 && a.d < T.drop[1] && a.d > 14))) { a.back = 0; return windup(e, a, null); }
      const l = KIT.lunge(e, a, dt, sp('rush') * 1.2);
      if (l === 2 || KIT.touches(e)) {
        if (mood === 'strike') to(e, 'fight');
        const q = hops && hopSpot(e, p.x, p.y, p.z, 0, true);                   // the Jumper kicks off, away
        if (q) { leap(e, a, q, K2.hop); a.pcd = time + K2.cool * 0.6; a.back = pick(T.back) * 0.6; } else a.back = pick(T.back);      // (landed, it keeps off a moment)
        return;
      }
      if (!l) Nav.chase(e, sp('rush'), dt);
      return;
    }
    if (mood === 'flee') {
      const R2 = a.route || (a.route = route(e)), q = R2[0], d = len(e.x - q[0], e.y - q[1], e.z - q[2]);
      if (d < a.best - 5) { a.best = d; a.bestT = time; }
      else if (time - a.bestT > (a.seen ? 25 : 12)) { home(e); return to(e, 'lair'); }       // lost its way: it gets there through the walls (unseen if it can be)
      const r = Nav.goTo(e, q[0], q[1], q[2], sp('flee'), dt);
      const F0 = T.floors[Math.min(2, e.wounds - 1)] * e.maxhp;
      if (e.wounds < 3 && e.hp > F0 - T.bleed[0] * e.maxhp) e.hp = Math.max(F0 - T.bleed[0] * e.maxhp, e.hp - T.bleed[1] * e.maxhp * dt);
      if (r === 2 || d < 12) { R2.shift(); a.best = Infinity; a.bestT = time; if (!R2.length) return to(e, 'lair'); }
      else if (r === 0) Nav.flee(e, sp('flee'), dt);
      return;
    }
    if (mood === 'lair') {
      const L2 = PR.lair, me = len(e.x - L2.x, e.y - L2.y, e.z - L2.z), him = len(p.x - L2.x, p.y - L2.y, p.z - L2.z);
      const top = e.wounds && !undying(e) ? T.floors[e.wounds - 1] * e.maxhp : e.maxhp;      // (an undying one heals all the way)
      if (him < T.lairNear || time - (e.hitT || -99) < 3) a.nearL = time;
      if (time - (e.shotT || -99) < 0.5 && him >= T.lairKeep) {     // shot from out of its reach (12-16, Greg: he could blast it from afar while it sat)
        if (e.wounds < 3) {      // it comes out after him, knowing where he is; it heals no more till it is home again
          if (ST) { ST.know(a, p.x, p.y, p.z, true, 'shot'); ST.tell('lairShot', 'IT IS COMING FOR YOU', 'Shot from afar, it leaves its lair to hunt you down.'); }
          to(e, 'stalk'); a.unheal = e.hp < top - 0.01; return;
        }
        a.hunt = time;      // dying, it will not leave home for long: it comes at him from there, as far as he is, while he shoots
      }
      const loose = time - (a.hunt || -99) < 4;
      if ((time - a.nearL < 1.5 && him < T.lairKeep) || loose) {     // cornered at home: it fights, and does not run
        if (a.back > 0) { a.back -= dt; Nav.flee(e, sp('rush') * 0.6, dt); return; }
        if (me > T.lairKeep && !loose) { Nav.goTo(e, L2.x, L2.y, L2.z, sp('rush'), dt); return; }
        if (ST && ST.hiding() >= 0) {      // (he is in a hollow thing: it cannot get at him. Shot from there, it comes to wait at its mouth)
          const m = loose ? ST.mouth(ST.hiding()) : null;
          if (m && len(e.x - m[0], e.y - m[1], e.z - m[2]) > 18) { Nav.shun = PLAIN; Nav.goTo(e, m[0], m[1], m[2], sp('rush'), dt); return; }
          Nav.hold(e, dt); KIT.face(e, dt); return;
        }
        if (K2.leap && time > (a.pcd || 0) && a.los && a.d > 20 && a.d < Math.min(K2.leap, T.lairNear) && (!K2.hop || e.up[1] > 0.7)) return windup(e, a, null);
        const l = KIT.lunge(e, a, dt, sp('rush') * 1.2);
        if (l === 2 || KIT.touches(e)) { a.back = pick(T.back) * 0.6; return; }
        if (!l) Nav.chase(e, sp('rush'), dt);
        return;
      }
      if (me > 20) { Nav.goTo(e, L2.x, L2.y, L2.z, sp('roam'), dt); } else Nav.hold(e, dt);
      if (time - (e.hitT || -99) > T.rest) e.hp = Math.min(top, e.hp + T.heal * e.maxhp * dt);      // (not while it is being hurt)
      if (e.wounds < 3 && e.hp >= top - 0.01 && time - a.nearL > T.rest && time - a.pt > T.stay) to(e, 'roam');
    }
  }
  // ---- the Megaroach's brawl: on a floor with him, the den's end fight moves (js/megaroach.js), then back to being a stalker ----
  function brawlNow(e, a) {
    const MR = window.Megaroach, u = e.up;
    if (!MR || !MR.brawl || MR.boss === e || time < (a.brawlCd || 0) || a.air || a.lg > 0 || a.wu > 0 || e.glued) return false;
    if (!u || u[1] < 0.9 || !a.los || a.d > 300 || p.y < e.y - 20 || p.y > e.y + 120) return false;      // (on a floor, him in sight on it or above it)
    if (e.mood !== 'fight') to(e, 'fight');
    if (!MR.brawl(e)) { a.brawlCd = time + 5; return false; }
    a.bt = time + pick(T.brawl); a.lostT = 0; a.far = 0;
    return true;
  }
  // each frame of a brawl (js/megaroach.js asks): what it sees of him (its own senses rest meanwhile); false once the brawl is over.
  // Between its moves it stops when he is out of its sight too long, has got into a hollow thing, or the time is up (off into the
  // walls, hungry again later); fallen through a hole it is back on the crawl map. A wound ends it at once (wound: it runs home).
  PR.brawling = (e, dt) => {
    const a = e.ai;
    if (!a || e.dead) return true;
    const m = mid(e), dx = p.x - m[0], dy = p.y + EYE - m[1], dz = p.z - m[2], d = len(dx, dy, dz) || 1;
    a.d = d; a.los = d < 330 && !raycast(m[0], m[1], m[2], dx / d, dy / d, dz / d, d - 1);
    if (a.los) { a.lostT = 0; if (ST) { ST.know(a, p.x, p.y, p.z, true, 'sight'); a.aware = 1; } } else a.lostT = (a.lostT || 0) + dt;
    a.hp = e.hp;
    if (!window.Megaroach.calm(e)) return true;           // (charging, on its back, in the air: it finishes that first)
    if (e.y < e.mr.floor - 20) { to(e, 'stalk'); return false; }
    if (ST && ST.hiding() >= 0) { to(e, 'camp'); return false; }
    if (a.lostT > T.lost) { to(e, ST && a.know && a.know.sure ? 'search' : 'roam'); return false; }
    if (time > a.bt) { to(e, 'roam'); return false; }
    return true;
  };
  function unbrawl(e) {
    const a = e.ai;
    e.brawl = false;
    const air = !!e.mr && !e.ground && !e.up && !e.glued;      // (flying: down onto what is under it first)
    if (window.Megaroach) Megaroach.stand(e);
    if (air) { const g = raycast(e.x, e.y + 1, e.z, 0, -1, 0, 400); if (g) e.y += 1 - g.t; }
    e.mr = null; e.wings = 0; e.vx = e.vy = e.vz = 0;
    if (!e.glued) e.noTouch = false;                    // (on a glue board it stays untouchable till it tears free)
    if (e.brain === 'megaroach') e.brain = 'prowler'; else if (e.brain0 === 'megaroach') e.brain0 = 'prowler';      // (on a glue board: its own brain when it tears free)
    if (a) { a.air = a.off = false; a.lg = 0; a.hp = e.hp; a.brawlCd = time + T.brawlCd; }
    e.up = [0, 1, 0]; e.fwd = undefined; e.nv = null;
    if (e.glued) return;
    if (!Nav.attach(e)) { const s = Nav.nearest(e.x, e.y + 2, e.z, 80, 2); if (s) { e.x = s.x; e.y = s.y; e.z = s.z; e.up = s.up.slice(); Nav.attach(e); } else if (PR.lair) home(e); }
  }
  PR.unbrawl = e => { if (e && e.brawl) unbrawl(e); };

  // He ran out of its sight: now and then it does not follow but goes through the walls to come out ahead of him, out of his
  // sight, near where he is heading (tune.cut), and makes for there. The scratching as it comes out is his warning. True if it did.
  function cutOff(e, a, k) {
    const C = T.cut, v = Math.hypot(k.vx, k.vz);
    if (time < (a.cutT || 0) || v < C[2] || a.los) return false;      // (it has a clear line to him: he could see it go. It cuts him off only out of sight)
    a.cutT = time + C[1];
    if (Math.random() >= C[0] * ST.diff('cut')) return false;
    const ux = k.vx / v, uz = k.vz / v, ax = k.x + ux * C[3], az = k.z + uz * C[3];
    let best = null, bs = Infinity;
    for (const s of Nav.spotsNear(ax, k.y + 20, az, 110, 14, { size: 2, apart: 20 })) {
      const dx = s.x - p.x, dz = s.z - p.z;
      if (dx * ux + dz * uz < 50 || Math.hypot(dx, dz) < 90 || KIT.exposed(s.x, s.y, s.z, s.up) || inHollow(s.x, s.y, s.z, s.up) || !fits(e, s.x, s.y, s.z, s.up)) continue;
      const c = len(s.x - ax, s.y - k.y, s.z - az);
      if (c < bs) { bs = c; best = s; }
    }
    if (!best) return false;
    const was = [e.x, e.y, e.z, e.up, e.nv, e.trail];
    e.x = best.x; e.y = best.y; e.z = best.z; e.up = best.up.slice(); e.nv = null; e.trail = null;
    if (!Nav.attach(e)) { e.x = was[0]; e.y = was[1]; e.z = was[2]; e.up = was[3]; e.nv = was[4]; e.trail = was[5]; Nav.attach(e); return false; }      // (no hold there: as it was)
    a.snk = time;
    // it believes he will come by where it is going to wait: a spot on the map near the place ahead of him (or where it came out)
    const q = Nav.nearest(ax, k.y + 2, az, 60, 2) || best;
    k.x = q.x; k.y = q.y; k.z = q.z; k.pred = true; a.sT = time;
    voice(e, 'scratch', mid(e), 1, 0.6);
    ST.tell('cut', 'IT WENT THROUGH THE WALLS', 'It is somewhere ahead of you now. Listen for the scratching.');
    return true;
  }
  // ---- the moods js/stealth.js adds (each: what it does this frame) ----
  // hunting, and he is out of its sight: to the last place it had him, on the way he was going for a moment, then it searches
  function lostHim(e, a, dt, sp, K2, hops) {
    const k = a.know;
    a.amb = false; a.cw = false;
    if (!k) return to(e, 'search');
    if (k.sure && !k.pred && time - k.t < 0.5 && cutOff(e, a, k)) return;      // (just lost him, as he ran: ahead of him through the walls)
    if (a.hn) a.hn = false;                        // (a noise: the belief has moved to it already)
    const d = len(e.x - k.x, e.y - k.y, e.z - k.z);
    if (hops && time > (a.pcd || 0) && d > 70) { a.pcd = time + pick(K2.rest[1]); const q = hopSpot(e, k.x, k.y, k.z, 30); if (q) return windup(e, a, q); }
    const r = d < 26 ? 2 : Nav.goTo(e, k.x, k.y, k.z, sp('stalk'), dt);
    if (r === 1 && !stuck(e, a, T.stall)) return;
    if (k.sure && !k.pred && (k.vx || k.vz)) { k.x += k.vx * T.predict; k.z += k.vz * T.predict; k.pred = true; a.sT = time; return; }
    return to(e, 'search');
  }
  const STEALTHY = {
    // it has just seen him: it freezes, faces him and rears (the Mother and the Jumper read bug.cd), then it comes for him
    spotted(e, a, dt) {
      if (ST.hiding() >= 0) return to(e, 'camp');
      Nav.hold(e, dt); KIT.face(e, dt);
      if (a.los) ST.know(a, p.x, p.y, p.z, true, 'sight');
      e.cd = Math.max(0, a.spT - time);
      if (time < a.spT) return;
      to(e, a.d < T.strike * (1 + 0.2 * e.wounds) ? 'strike' : 'stalk');
    },
    alert(e, a, dt) {
      const k = a.know;
      a.hn = false;
      Nav.hold(e, dt); if (k) faceTo(e, k.x, k.y + 3, k.z, dt);
      if (a.aware >= 1) return to(e, 'stalk');
      if (time < a.alT) return;
      if (!k || (k.by === 'sight' && a.aware < 0.12)) { to(e, 'roam'); a.back = 0; a.hunger = Math.max(4, a.h0 || 0); return; }      // nothing there after all
      if (k.by === 'noise') ST.tell('heard', 'IT HEARD YOU', 'It is coming to look. Keep still or get out of sight: crouching (C) is quiet, running is loud.');
      to(e, 'investigate');
    },
    investigate(e, a, dt, sp, K2, hops) {
      const k = a.know;
      if (a.aware >= 1) return to(e, 'stalk');
      if (a.menace >= 1 || !k) return to(e, 'giveup');
      if (a.hn) { a.hn = false; a.pt = time; a.sly = false; }      // another noise: the belief has moved, and it has longer (and it is not coming back on the quiet now)
      const d = len(e.x - k.x, e.y - k.y, e.z - k.z);
      if (d < 28 || time - a.pt > T.investigate) return to(e, 'search');
      if (hops && time > (a.pcd || 0) && d > 70) { a.pcd = time + pick(K2.rest[1]); const q = hopSpot(e, k.x, k.y, k.z, 30); if (q) { a.sT = time; return windup(e, a, q); } }
      if (d > 260 && !a.seen && time > (a.goT || 0) && time - (a.snk || -99) > T.sneak[3] && sneak(e, a, k)) return;       // far off: through the walls to near there
      Nav.shun = a.seen ? PLAIN : EXPO;
      const r = Nav.goTo(e, k.x, k.y, k.z, sp('stalk'), dt);
      Nav.shun = PLAIN;
      if (r === 2 || r === 0 || stuck(e, a, T.stall)) return to(e, 'search');
    },
    search(e, a, dt, sp) {
      if (a.aware >= 1) return to(e, 'stalk');
      // it sniffs him out, close by, however dark it is: hiding right where it searches does not work
      const sn = ST.tune.sniff * ST.diff('sniff'), hol = ST.hiding() >= 0;
      if (a.d < sn && (hol || a.los || a.d < sn * 0.6)) {
        ST.know(a, p.x, p.y, p.z, true, 'sight'); a.aware = 1;
        if (hol) { ST.tell('sniffed', 'IT SNIFFED YOU OUT', 'It knows you are in there. It cannot get in: wait it out, or slip out the other way.'); return to(e, 'camp'); }
        a.sees = true; return to(e, 'stalk');      // (seen from a calm mood: 'spotted' first)
      }
      if (a.hn) { a.hn = false; a.sly = false; return to(e, 'investigate'); }
      if (a.menace >= 1 || time > a.srT || a.pi >= a.places.length) return to(e, 'giveup');
      const q = a.places[a.pi];
      if (a.look > 0) {                            // standing, looking about: it turns a little each way
        a.look -= dt; Nav.hold(e, dt);
        const f = e.fwd, w = Math.sin(time * 2.2) * dt * 1.4; if (f) { const x = f[0] * Math.cos(w) - f[2] * Math.sin(w), z = f[0] * Math.sin(w) + f[2] * Math.cos(w); f[0] = x; f[2] = z; }
        if (a.look <= 0) { a.sx0 = e.x; a.sy0 = e.y; a.sz0 = e.z; a.sT = time; }
        return;
      }
      const r = len(e.x - q.x, e.y - q.y, e.z - q.z) < 14 ? 2 : Nav.goTo(e, q.x, q.y, q.z, sp('stalk'), dt);
      if (r !== 1 || stuck(e, a, 3)) {
        if (r === 2 && q.fav) ST.tell('remembers', 'IT REMEMBERS WHERE YOU HIDE', 'It went straight to a place you have hidden in before. Find another.');
        a.pi++; a.look = pick(T.look);
      }
    },
    // he is in a hollow thing: to its mouth (the one this side), and wait there scratching; it cannot go in
    camp(e, a, dt, sp) {
      const h = ST.hiding();
      if (h < 0) return to(e, a.sees ? 'stalk' : 'search');       // he has come out: after him if it sees him go, else it looks about
      if (time > a.cpT || a.menace >= 1) return to(e, 'giveup');
      const m = ST.mouth(h), d = len(e.x - m[0], e.y - m[1], e.z - m[2]);
      if (a.hn) { a.hn = false; if (a.know && !a.sees && (a.know.by === 'lure' || (a.hl && len(a.know.x - p.x, a.know.y - p.y, a.know.z - p.z) > 90))) { a.aware = 0.5; return to(e, 'investigate'); } }      // a bottle cap thrown out (js/lure.js), or something loud away from him: it goes to look, unless it has him in sight
      ST.know(a, p.x, p.y, p.z, true, 'sight'); a.aware = 1;
      if (d > 18 && !stuck(e, a, 3)) { const r = Nav.goTo(e, m[0], m[1], m[2], sp('stalk'), dt); if (r === 1) return; if (r === 0 && d > 60) return to(e, 'giveup'); }      // (no way to the mouth: it gives up)
      Nav.hold(e, dt); KIT.face(e, dt);
      if (time > (a.scr || 0)) { a.scr = time + pick([0.5, 1.4]); const q = mid(e); voice(e, 'scratch', q, 0.9, 0.5 + 0.2 * Math.random()); }
    },
    giveup(e, a, dt, sp) {
      a.hn = false;
      if (a.back > 0) { a.back -= dt; Nav.flee(e, sp('rush'), dt); return; }
      const q = a.late; a.late = null;
      if (q && time - q[3] < 12) { a.hd = len(q[0] - e.x, q[1] - e.y, q[2] - e.z); a.hT = time; ST.know(a, q[0], q[1], q[2], false, 'noise'); return to(e, 'investigate'); }      // (something loud as it was going: back to see)
      to(e, 'roam'); a.back = 0;
    }
  };
  BRAINS.prowler = KIT.brain(think, KIT.SEE | KIT.LOS);
  // the way home: on the lair's own floor (the crawl space, the house, the attic) straight there, else by the nearest of the lair's ways down or up
  const FLS = L.floors || [-2, 241], level = y => y < FLS[0] ? 0 : y < FLS[1] ? 1 : 2;      // (L.floors: where a level's lower and upper floors part from the middle one)
  function route(e) {
    const L2 = PR.lair, end = [L2.x, L2.y, L2.z];
    if (level(e.y) === level(L2.y) || !L2.via) return [end];
    let best = null, bs = Infinity;
    for (const w of L2.via) { const f = w[0], l = w[w.length - 1], v = len(f[0] - e.x, f[1] - e.y, f[2] - e.z) + len(l[0] - end[0], l[1] - end[1], l[2] - end[2]); if (v < bs) { bs = v; best = w; } }
    return best.map(q => q.slice()).concat([end]);
  }
  // straight to its lair, through the walls
  function home(e) {
    const s = Nav.nearest(PR.lair.x, PR.lair.y + 2, PR.lair.z, 40, 2);
    if (!s) return;
    e.x = s.x; e.y = s.y; e.z = s.z; e.up = s.up.slice(); e.nv = null; e.trail = null; Nav.attach(e);
  }

  // ---- putting it in the house ----
  const ARG = params.has('stalker') ? params.get('stalker').split(',').map(k => ALIAS[k] || k) : null;
  const sandbox = () => GAME === MODES.hunt;
  // (a level that names its own big one, L.stalker, has it loose in every Hunt there, menu box or not; so has the scavenger hunt, js/parts.js: it carries a part)
  function wanted() { return sandbox() && !(ARG && ARG.includes('off')) && (!!ARG || ((!!S.loose || (!!L.stalker && GAME === MODES.hunt) || (!!window.Parts && Parts.wanted())) && !params.has('noe'))); }
  // its lair: one of the level's L.lairs where it has room (none: the nest site furthest from where the player comes in)
  function lairFor() {
    const ok = (L.lairs || []).filter(l => Nav.nearest(l.x, l.y + 2, l.z, 30, 2));
    if (ok.length) return ok[Math.random() * ok.length | 0];
    const far = (L.nests || []).slice().sort((a, b) => len(b.x - L.spawn.x, b.y - L.spawn.y, b.z - L.spawn.z) - len(a.x - L.spawn.x, a.y - L.spawn.y, a.z - L.spawn.z));
    return far.find(l => Nav.nearest(l.x, l.y + 2, l.z, 30, 2)) || null;
  }
  function put(type) {
    const lair = PR.lair = lairFor();
    if (!lair) return null;
    const s = Nav.nearest(lair.x, lair.y + 2, lair.z, 30, 2);
    const e = spawn(type, s.x, s.y, s.z, { brain: 'prowler', prowler: true, up: s.up.slice(), tear: T.tear, onDmg, wounds: 0, mood: 'roam' });
    const a = KIT.init(e);
    a.awake = a.keen = true;
    to(e, 'roam'); a.back = 0;
    a.hunger = ARG && ARG.includes('now') ? 1 : pick(T.first);
    a.now = !!(ARG && ARG.includes('now'));        // (with js/stealth.js: it starts out knowing where he is)
    husks(lair, type);
    return e;
  }
  on('start', () => {
    PR.bug = null; PR.lair = null; PR.drips = []; PR.husks = []; PR.hinted = false;
    if (!(PR.on = wanted())) return;
    const type = (ARG && ARG.find(k => PR.all.includes(k))) || (PR.all.includes(L.stalker) && L.stalker) || PR.kinds[Math.random() * PR.kinds.length | 0];
    try { PR.bug = put(type); } catch (err) { oops('prowler put', err); }
    if (PR.bug && msg) msg.sub += undying(PR.bug) ? ' And something huge lives in here. It cannot die while a nest lives.' : ' And something big is loose in the house.';
  });
  on('reset', () => { PR.bug = null; PR.drips = []; PR.husks = []; PR.hinted = false; });

  // its footfalls (tune.feet): a tap of claws every so many cm it goes, by what is under it, so that he can hear where it is and
  // that it is coming. Gone quiet it makes none but for one now and then that slips.
  const SOFT = /carpet|weave|cloth|rug/, HARD = /metal|tile|glass|stone|porcelain/;
  let SURF = null, surfL = null;
  function surface(x, y, z, up) {                // what is under a place: 0 soft, 1 wood and the like, 2 hard
    if (surfL !== L) { surfL = L; SURF = new Map(); for (const n in L.T || {}) SURF.set(L.T[n], SOFT.test(n) ? 0 : HARD.test(n) ? 2 : 1); }
    const h = raycast(x + up[0] * 2, y + up[1] * 2, z + up[2] * 2, -up[0], -up[1], -up[2], 6), k = h && SURF.get(h.b.pat);
    return k === undefined || k === null || k === false ? 1 : k;
  }
  PR.surface = surface;                          // (js/cat.js treads by it too)
  const TREAD = [[0.5, 0.6], [1, 1], [1.1, 1.35]];      // [how loud, the pitch] on each
  function feet(e, a, dt) {
    const F = T.feet[e.type], o = a.fo || (a.fo = [e.x, e.y, e.z, 0, time + fpick(T.slip)]);
    const s = len(e.x - o[0], e.y - o[1], e.z - o[2]); o[0] = e.x; o[1] = e.y; o[2] = e.z;
    if (!F || a.air || e.emerging > 0 || s > 30 || a.d > T.feet.far) return;
    if ((o[3] += s) < F[0]) return;
    o[3] = 0;
    let k = 1;
    if (e.hush) { if (time < o[4]) return; k = T.slip[2]; }
    o[4] = time + fpick(T.slip);
    const q = TREAD[surface(e.x, e.y, e.z, e.up || [0, 1, 0])];
    voice(e, 'claw', [e.x, e.y, e.z], F[1] * q[0] * k * (0.8 + 0.4 * frnd()), F[2] * q[1] * (0.92 + 0.16 * frnd()));
  }

  // ---- every frame: its body, its floor, its trail, its noise ----
  let wallT = 0, px0 = 0, py0 = 0, pz0 = 0;
  // the sounds while it roams and stalks: [names, how loud, how much less often than tune.wall]; the Jumper has none: its landings are heard
  const HUSHED = { stalk: 1, investigate: 1, search: 1 };
  const WALLS = { longone: [['scratch', 'scratch', 'scratch', 'legs', 'legs'], 1, 1], mother: [['scratch', 'scratch', 'scratch', 'hiss'], 0.6, 1.6], jumper: null,
    megaroach: [['scratch', 'scratch', 'legs', 'legs', 'hiss'], 0.9, 1.2] };
  on('update', dt => {
    const e = PR.bug;
    if (!e) return;
    if (e.dead) { PR.bug = null; e.unseen = false; return; }
    body(e);
    squeeze(e, dt);
    const a = e.ai;
    if (e.hp < floorOf(e)) { e.hp = floorOf(e); wound(e); }         // (a glue board takes hp off by itself)
    if (!a) return;
    // the player was sent back to where he came in (squished): it lets him be for a while
    if (len(p.x - px0, p.y - py0, p.z - pz0) > 60 && (e.mood === 'stalk' || e.mood === 'strike' || e.mood === 'fight' || (ST && QUIET[e.mood] && e.mood !== 'roam'))) { to(e, 'roam'); if (ST) { a.know = null; a.aware = 0; a.menace = 0; a.hn = false; a.patrol = 0; a.dbl = 0; } }
    px0 = p.x; py0 = p.y; pz0 = p.z;
    // coming down from a leap: a thump (and, near, the floor shakes)
    if (a.air) a.was = true;
    else if (a.was) {
      a.was = false;
      if (e.type !== 'longone') {
        const m = mid(e);
        voice(e, 'thump', m, e.type === 'jumper' ? 1 : 0.8, e.type === 'jumper' ? 0.7 : 0.5);
        if (a.d < 90) shake = Math.max(shake, 0.1 * (1 - a.d / 90));
      }
    }
    // the trail home: a drop of glowing ichor every few cm while it runs, and where it is hurt
    const tr = e.trail;
    if ((e.mood === 'flee' || (e.mood === 'lair' && e.wounds)) && tr && tr.length && (!a.dl || len(tr[0][0] - a.dl[0], tr[0][1] - a.dl[1], tr[0][2] - a.dl[2]) >= T.drip)) {
      a.dl = tr[0];
      if (e.mood === 'flee' || Math.random() < 0.08) drip(tr[0][0], tr[0][1], tr[0][2], tr[0].slice(3));
    }
    // hunting him close, waiting for him at a way in, or coming back on the quiet: not a sound, and off his tracker (tune.hush)
    e.hush = !!ST && (!!a.sly || (!!a.lk && !!a.lkW) || (!!HUSHED[e.mood] && a.d < T.hush));
    // the scratching of its legs in the walls, the closer the more often; and a rolling of many legs now and then as it runs
    const Wl = WALLS[e.type];
    if (ST) feet(e, a, dt);
    if (e.hush || time < (a.deadT || 0)) wallT = Math.max(wallT, 0.3);      // (deadT: it has just heard something: not a sound)
    else if (Wl && (wallT -= dt) <= 0 && (e.mood === 'stalk' || e.mood === 'roam')) {
      const W = T.wall, k = clamp(a.d / W[2], 0, 1), m = mid(e);
      wallT = Wl[2] * (e.mood === 'roam' ? 1.6 : 1) * (W[0] + (W[1] - W[0]) * k) * (0.7 + 0.6 * Math.random());
      if (!a.amb || Math.random() < 0.3) voice(e, Wl[0][Math.random() * Wl[0].length | 0], m, (e.mood === 'roam' ? 0.6 : 1) * Wl[1], 0.55 + 0.15 * Math.random());     // (lying in wait she is quieter)
    }
    // with js/stealth.js its sounds tell its state: a slow steady scrape while it goes to look, a stop-start tapping while it searches
    else if (ST && e.moving !== false && (e.mood === 'investigate' || e.mood === 'search') && (wallT -= dt) <= 0) {
      const m = mid(e), srch = e.mood === 'search';
      a.tap = srch ? ((a.tap || 0) + 1) % 4 : 0;
      wallT = srch ? (a.tap ? 0.16 : 1.1 + 0.6 * Math.random()) : 1.5;
      voice(e, srch ? 'tick' : 'scratch', m, srch ? 0.8 : 0.7, srch ? 0.6 : 0.42);
    }
  });
  on('noise', (x, y, z, loud, what) => {
    const e = PR.bug;
    if (ST) {                                       // (it goes to look at the noise, whoever made it)
      if (!e || !e.ai || !QUIET[e.mood] || e.mood === 'spotted') return;
      if (e.mood === 'giveup') { if (ST.reach(loud, what) >= ST.tune.loud * ST.diff('hear') && len(x - e.x, y - e.y, z - e.z) < ST.reach(loud, what)) e.ai.late = [x, y, z, time]; return; }
      if (ST.heard(e, x, y, z, loud, false, what)) { ST.heardT = time; if (e.ai.deadT === undefined || time > e.ai.deadT + 4) e.ai.deadT = time + fpick(T.dead); }
      return;
    }
    if (!e || e.mood !== 'roam' || !e.ai) return;
    if (len(e.x - x, e.y - y, e.z - z) < T.hear * Math.max(0.33, loud)) e.ai.hunger = Math.min(e.ai.hunger, 1.5);
  });
  on('died', e => {
    if (!e.prowler || e.hp > 0 || (e.mr && !e.mr.roam)) return;      // (the Megaroach of the Hunt's end fight: js/megaroach.js says its own)
    e.stay = 600;
    const m = mid(e);
    Snd.at('screech', m[0], m[1], m[2], 1, 0.4);
    say((BUGNAME[e.type] || 'IT').toUpperCase() + ' IS DEAD', 'The house is a little quieter.', 5);
    PR.bug = null;
  });

  // ---- the trail and the lair: drawn ----
  const BLOB = R.addMesh(MeshKit.ellipsoid(1, 1, 1, { lo: true }));
  const O = { tex: 4, tint: ICHOR, lit: null, gloss: 0.6, glow: true, alpha: 1 };
  // a flat matrix on a surface whose up is n: s across, thin along n, turned by a
  function flat(x, y, z, n, s, t, a) {
    const ax = Math.abs(n[1]) > 0.7 ? [1, 0, 0] : [0, 1, 0], c = Math.cos(a), si = Math.sin(a);
    let X = [n[1] * ax[2] - n[2] * ax[1], n[2] * ax[0] - n[0] * ax[2], n[0] * ax[1] - n[1] * ax[0]];
    const l = len(X[0], X[1], X[2]) || 1; X = [X[0] / l, X[1] / l, X[2] / l];
    const Z = [n[1] * X[2] - n[2] * X[1], n[2] * X[0] - n[0] * X[2], n[0] * X[1] - n[1] * X[0]];
    const A = [X[0] * c + Z[0] * si, X[1] * c + Z[1] * si, X[2] * c + Z[2] * si], B = [Z[0] * c - X[0] * si, Z[1] * c - X[1] * si, Z[2] * c - X[2] * si];
    return M4.basis(new Float32Array(16), x + n[0] * 0.05, y + n[1] * 0.05, z + n[2] * 0.05, [A[0] * s[0], A[1] * s[0], A[2] * s[0]], [n[0] * t, n[1] * t, n[2] * t], [B[0] * s[1], B[1] * s[1], B[2] * s[1]]);
  }
  function drip(x, y, z, n) {
    const s = 0.5 + Math.random() * 0.7;
    PR.drips.push({ x, y, z, t: time, M: flat(x + (Math.random() - 0.5) * 2, y, z + (Math.random() - 0.5) * 2, n, [s, s * (1 + Math.random())], 0.04, Math.random() * 6.28) });
    if (PR.drips.length > T.drips) PR.drips.shift();
  }
  // its lair: what is left of what lives there (the Long One's long pale shed skins; the Mother's sheets of silk; the Jumper's
  // short shed skins), and the dark of what it has eaten. Each kind: [how many, size across, along, thickness, colour, how clear].
  const HUSK = {
    longone: [5, 1.6, 9, 0.9, [0.78, 0.7, 0.55], 0.85],
    mother: [4, 7, 9, 0.12, [0.9, 0.9, 0.88], 0.55],
    jumper: [5, 2.6, 4.5, 1.3, [0.72, 0.6, 0.45], 0.8],
    megaroach: [4, 9, 16, 1.6, [0.86, 0.74, 0.5], 0.75]        // (its shed skins, pale and as big as it is)
  };
  function husks(lair, type) {
    const out = PR.husks = [], Hk = HUSK[type] || HUSK.longone;
    for (const s of Nav.spotsNear(lair.x, lair.y + 4, lair.z, 32, 10, { size: 1, apart: 5 })) {
      const skin = out.length < Hk[0], k = 0.7 + Math.random() * 0.6;
      out.push({ x: s.x, y: s.y, z: s.z, skin, tint: skin ? Hk[4] : STAIN, alpha: skin ? Hk[5] : 1, M: flat(s.x, s.y, s.z, s.up, skin ? [Hk[1] * k, Hk[2] * k] : [2.2 * k, 2.2 * k], skin ? Hk[3] * k : 0.06, Math.random() * 6.28), lit: R.lightAt ? R.lightAt(s.x, s.y + 1, s.z) : null });
    }
  }
  const STAIN = [0.12, 0.08, 0.06], H = { tex: 4, tint: STAIN, lit: null, gloss: 0.4, glow: false, alpha: 0.85 };
  on('draw', () => {
    const ds = PR.drips;
    for (let i = 0; i < ds.length; i++) {
      const q = ds[i], age = time - q.t;
      if (age > T.dripLife || !R.visible(q.x, q.y, q.z, 3, 500)) continue;
      O.alpha = clamp(1.2 - age / T.dripLife, 0, 1);
      R.mesh(BLOB, q.M, O);
    }
    for (const h of PR.husks || []) {
      if (!R.visible(h.x, h.y, h.z, 10, 600)) continue;
      H.tint = h.tint; H.lit = h.lit; H.alpha = h.alpha; H.gloss = h.skin ? 0.4 : 0.8;
      R.mesh(BLOB, h.M, H);
    }
  });
  on('light', () => { for (const h of PR.husks || []) h.lit = R.lightAt(h.x, h.y + 1, h.z); });

  // ---- the HUD: its name and what is left of it, while he is fighting it ----
  on('hud', (c, w) => {
    const e = PR.bug;
    if (!e || state !== 'play' || !e.ai || !(e.mood === 'strike' || e.mood === 'fight' || time - (e.hitT || -99) < 6 || (e.mood === 'lair' && e.ai.seen))) return;
    const bw = Math.min(420, w * 0.5), x = (w - bw) / 2, y = 18, f = clamp(e.hp / e.maxhp, 0, 1);
    c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(x - 6, y - 4, bw + 12, 30);
    c.fillStyle = '#3a1410'; c.fillRect(x, y + 12, bw, 8);
    c.fillStyle = time - (e.weakT || -99) < 0.25 ? '#fff6a0' : '#c8402a'; c.fillRect(x, y + 12, bw * f, 8);
    c.fillStyle = '#000'; for (const k of T.floors) c.fillRect(x + bw * k - 1, y + 11, 2, 10);
    c.font = 'bold 12px monospace'; c.textAlign = 'center'; c.fillStyle = '#ffcfb8';
    c.fillText((BUGNAME[e.type] || e.type).toUpperCase() + (e.wounds >= 3 ? '  (dying)' : ''), w / 2, y + 8);
  });
})();
