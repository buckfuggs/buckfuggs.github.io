// Tiny Bug Hunter — js/pace.js: the Hunt's pace (Greg 12-22: "long quiet stretches, then sudden bursts", as the Director of Left 4
// Dead does it; and "I know I'm not going to run into anything else": the late hunt gets nastier, not thinner).
//   QUIET   fewer bugs about and few coming out, for T.quiet seconds. The noise he makes shortens it (T.noise): loud ones a good deal.
//   WARN    T.warn seconds of scratching in the walls all round him.
//   then a SWARM: a handful of bugs one after another out of the vents near him, all of them after him (bug.ai.keen; they lose heart
//           after T.chase seconds), or something big sent to look for him: the stalker (js/prowler.js) or the cat (js/cat.js).
//   REST    T.rest seconds with nothing new at all.
// It watches how hard he has it (Pace.stress, 0..1: hearts lost, bugs on him, the stalker after him) and how many hearts he has left:
// no swarm starts on a man who is nearly dead, being hunted or just back from dying, and one that goes badly stops.
// THE LATE HUNT, by the share of the nests destroyed (Pace.gone()): the big kinds are T.late.share of those that come out, from [0]
// at the start to [1] with the last nest left (it stood at a third all through; the stag beetle never came at all on Easy or Normal), a
// nest's brood is less and less grubs, what bursts out of a dead one has worse among it, and past T.late.two of the nests one more big
// one may hunt him at once. js/modes.js asks it what is to come out and how often; js/ai.js what hatches.
// The address: ?pace=off, the bugs come steadily as they did, and as many of each kind (tools/harness.js adds that to every test's
// address that does not name pace=). tools/test-pace.js tests it.
(function () {
  'use strict';
  const T = {
    quiet: [70, 115], first: 75,                  // seconds of quiet; the first one at least this long
    diff: { easy: 1.35, normal: 1, hard: 0.75 },  // times that, by difficulty
    noise: [700, 4, 400, 0.7, 1, 35],             // a noise that carries [0] cm takes [1] s off the quiet, one of [2] cm [3] s; at most one every [4] s counts, and [5] s in all
    warn: 3.6,
    swarm: [5, 7, 9], more: 1.5, gap: [0.6, 1.3], // bugs in a swarm (easy, normal, hard), more for each nest destroyed, seconds between them
    big: [0.15, 0.4],                             // the share of a swarm that is of the big kinds, at the start and with the last nest left
    chase: 30,                                    // seconds a swarm's bugs are after him whatever happens
    rest: [35, 50],
    sent: 0.4,                                    // the chance that it is not a swarm but something big sent to look (while there is something to send)
    crowd: { quiet: [0.6, 0.65], rest: [0, 0.6] },// times the Hunt's `low` and `fill` (js/modes.js): how full the house is kept
    hp: 0.4, calm: 0.35, stop: 0.85, dead: 35,    // a swarm starts with at least this share of his hearts, under this stress, this long after a death; over `stop` it ends
    stress: { hurt: 1.4, near: 0.02, reach: 90, big: 0.12, fall: 0.035 },      // stress: per share of his hearts lost; a second for each bug after him within reach; a second while a big one hunts him; lost a second
    late: {
      share: [0.35, 0.7], two: 0.5,
      big: { spider: [3, 0], spitter: [2, 0], centipede: [2, 0], widow: [2, 0.35], brute: [2, 0.55] },      // the big kinds: how often each, and from what share of the nests gone
      brood: [4, 2],                              // how many of its own a nest keeps alive, at the start and at the last
      hatch: { roach: 0.35, spider: 0.2, ant: 0.2 },      // its brood at the last nest (the rest grubs); at the start 7 in 10 grubs, the rest ants
      burst: [['larva', 'larva', 'larva'], ['larva', 'larva', 'spider'], ['larva', 'centipede', 'spider'], ['larva', 'spider', 'widow']]      // what comes out of the first nest he bursts, the second...
    }
  };
  const OFF = params.get('pace') === 'off';
  const PC = window.Pace = { tune: T, on: false, mode: 'quiet', t: 0, stress: 0, left: 0, sent: '', kind, swarmKind, crowd: k => (T.crowd[PC.mode] || [1, 1])[k === 'low' ? 0 : 1], gone, burst, hatch, gangs: [] };
  const pick = a => a[0] + Math.random() * (a[1] - a[0]), mix = (a, k) => a[0] + (a[1] - a[0]) * k;
  const pick3 = a => a[S.diff === 'easy' ? 0 : S.diff === 'hard' ? 2 : 1];
  const hunting = () => !OFF && GAME === MODES.hunt && !!GAME.game;

  // the share of the nests destroyed: 0 at the start, 1 with one left
  function gone() { const H = MODES.hunt && MODES.hunt.game; return !H || !(H.total > 1) ? 0 : clamp((H.total - H.left) / (H.total - 1), 0, 1); }
  function draw(table) { let s = 0, l; for (const k in table) s += table[k]; let r = Math.random() * s; for (const k in table) { l = k; if ((r -= table[k]) < 0) break; } return l; }
  function bigKind(g) { const t = {}; for (const k in T.late.big) if (g >= T.late.big[k][1] && DEFS[k]) t[k] = T.late.big[k][0]; return draw(t); }
  // the kind of the next to come out: small ones by the Hunt's own table (hunt.wander, which a night may change), wander
  function pickKind(share, g, wander) {
    if (Math.random() < share) return bigKind(g);
    const t = {}; for (const k in wander) if (!(k in T.late.big) && DEFS[k]) t[k] = wander[k];
    return draw(t) || 'roach';
  }
  function kind(wander) { const g = gone(); return pickKind(mix(T.late.share, g), g, wander); }
  function swarmKind(wander) { const g = gone(); return pickKind(mix(T.big, g), g, wander); }
  // what a nest hatches, and what bursts out of one that is destroyed (js/ai.js)
  function hatch() {
    const g = gone(); if (Math.random() >= g) return null;      // (null: as ever)
    let r = Math.random(); for (const k in T.late.hatch) if ((r -= T.late.hatch[k]) < 0) return k;
    return 'larva';
  }
  function burst() { const H = MODES.hunt.game, B = T.late.burst, b = B[clamp(H ? H.total - enemies.filter(e => e.type === 'nest' && !e.dead && !e.maggot).length - 1 : 0, 0, B.length - 1)]; return S.diff === 'easy' ? b.slice(0, 2) : b; }

  // ---- how hard he has it ----
  let hp = 0, deadT = -99, noiseT = -99, scr = 0, next = 0;
  const HOT = { spotted: 1, stalk: 1, strike: 1, fight: 1, camp: 1 };
  const bigOn = () => { const e = window.Prowler && Prowler.bug; return !!(e && !e.dead && HOT[e.mood]) || !!(window.Cat && Cat.hunting && Cat.hunting()); };
  function feel(dt) {
    const Q = T.stress; let n = 0;
    if (p.hp < hp) PC.stress += Q.hurt * (hp - p.hp) / Math.max(1, p.maxhp);
    hp = p.hp;
    for (const e of enemies) if (!e.dead && e.ai && (e.ai.keen || e.ai.ht) && Math.abs(e.x - p.x) < Q.reach && Math.abs(e.z - p.z) < Q.reach && Math.abs(e.y - p.y) < Q.reach) n++;
    PC.stress = clamp(PC.stress + dt * (Q.near * n + (bigOn() ? Q.big : 0) - (n || bigOn() ? 0 : Q.fall)), 0, 1);
  }
  function to(mode, t) { PC.mode = mode; PC.t = t; PC.off = 0; }      // (off: how much of a quiet his noise has taken)
  const quiet = () => to('quiet', pick(T.quiet) * (T.diff[S.diff] || 1));
  on('noise', (x, y, z, loud, what) => {
    if (!PC.on || !what || PC.mode !== 'quiet' || !window.Stealth || time - noiseT < T.noise[4]) return;
    const r = Stealth.reach(loud, what) / Stealth.diff('hear'), N = T.noise;
    if (r >= N[2] && PC.off < N[5]) { const k = r >= N[0] ? N[1] : N[3]; noiseT = time; PC.t -= k; PC.off += k; }
  });
  // something big to send, and sending it: the stalker about its own business, or the cat asleep or bored
  function send() {
    const e = window.Prowler && Prowler.bug, can = [];
    if (e && e.ai && e.mood === 'roam' && window.Stealth && Stealth.on) can.push('stalker');
    if (window.Cat && Cat.can && Cat.can()) can.push('cat');
    if (!can.length || Math.random() >= T.sent) return '';
    const k = can[Math.random() * can.length | 0];
    if (k === 'stalker') e.ai.hunger = 0; else Cat.stir();
    return k;
  }

  on('start', () => {
    PC.on = hunting(); PC.stress = 0; PC.gangs = []; PC.sent = ''; hp = p.hp; deadT = noiseT = -99;
    if (PC.on) { quiet(); PC.t = Math.max(PC.t, T.first); }
  });
  on('reset', () => { if (PC.on) { AI.hunters = null; AI.brood = T.late.brood[0]; } PC.on = false; PC.gangs = []; });
  on('update', dt => {
    if (!PC.on || !hunting() || state !== 'play') return;
    const H = GAME.game, g = gone();
    if (H.deaths !== PC.deaths) { PC.deaths = H.deaths; if (H.deaths) { deadT = time; if (PC.mode !== 'quiet') to('rest', pick(T.rest)); PC.stress = Math.max(PC.stress, 0.5); } }
    AI.hunters = g >= T.late.two && S.diff !== 'easy' ? (S.diff === 'hard' ? 3 : 2) : null;
    AI.brood = Math.round(mix(T.late.brood, g));
    feel(dt);
    for (let i = PC.gangs.length - 1; i >= 0; i--) { const q = PC.gangs[i]; if (q.e.dead) PC.gangs.splice(i, 1); else if (time > q.t) { if (q.e.ai) q.e.ai.keen = false; PC.gangs.splice(i, 1); } }      // (they lose heart: the Hunt's temper from now on)
    if (window.Parts && Parts.phase === 'home') { if (PC.mode !== 'quiet') quiet(); return; }      // (the run home has its own bugs: the house's few come on as in a quiet, whatever it was in when he set off)
    if (!H.left && !(window.Parts && Parts.busy())) return;      // (the last nest gone: only an end fight may be going on; parts of his ship still to find, js/parts.js: it goes on)
    PC.t -= dt;
    if (PC.mode === 'quiet') {
      if (PC.t > 0) return;
      if (PC.stress > T.calm || p.hp < p.maxhp * T.hp || time - deadT < T.dead || bigOn() || (window.Death && Death.on)) { PC.t = 3; return; }      // not now
      PC.sent = send();
      if (PC.sent) return to('rest', pick(T.rest));
      to('warn', T.warn); scr = 0;
    } else if (PC.mode === 'warn') {
      if ((scr -= dt) <= 0) {                      // scratching all round him, quicker and quicker
        scr = 0.12 + 0.35 * Math.max(0, PC.t) / T.warn;
        const a = Math.random() * 6.283, r = 50 + 60 * Math.random();
        Snd.at(Math.random() < 0.7 ? 'scratch' : 'skitter', p.x + Math.cos(a) * r, p.y + 10 + 30 * Math.random(), p.z + Math.sin(a) * r, 1, 0.8 + 0.5 * Math.random());
      }
      if (PC.t > 0) return;
      to('swarm', 60); PC.left = Math.round(pick3(T.swarm) + T.more * (H.total - H.left)); next = 0;
    } else if (PC.mode === 'swarm') {
      if (PC.left <= 0 || PC.t <= 0 || PC.stress > T.stop || p.hp <= Math.min(2, p.maxhp * T.hp)) return to('rest', pick(T.rest));
      if ((next -= dt) > 0) return;
      next = pick(T.gap); PC.left--;
      const e = GAME.arrive(swarmKind(GAME.wander()));
      if (e && e !== true && e.ai) { e.trip = null; e.ai.keen = true; AI.rouse(e); PC.gangs.push({ e, t: time + T.chase }); }
    } else if (PC.t <= 0) quiet();                 // (rest)
  });
})();
