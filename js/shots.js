// Tiny Bug Hunter — sweet shots: a great kill gets its name over the crosshair and, in the Hunt, points. Greg 12-17:
// "the concept of the on-screen achievement that just makes you feel like you did something cool"; the points "should
// obviously scale ... there should somehow be the ability to get like a thousand point shot".
//
// Which kills count is settled as he makes them (the 'hit' hook: his own hits only, a bug struck this step by something of his
// or caught in his blast). They are scored a step later (the 'update' hook), all the kills of one step together, by when a pin
// or a stomp has marked the bodies; not once the game is over (state no longer 'play': a win or a loss already counted).
// A sweet shot needs one of these:
//   LONG SHOT         SH.long cm or more from his eye to where it was hit, worth more the further (shown in feet)
//   WINGSHOT          a fly or moth shot out of the air, SH.wing cm or more off
//   MID-AIR           a crawler killed in the air (leaping, falling)
//   PINNED            the pin carried the body SH.carry cm or more onto a wall or ceiling (js/rifle.js: bug.carried)
//   DEATH FROM ABOVE  a stomp after a fall of SH.drop cm or more (js/player.js: p.stomping, his speed down)
//   HEADSHOT          a kill by a shot in an exterminator's head (the Pin Rifle, the Zapper, the salt guns: bug.headshot, set by
//                     js/rifle.js and js/core.js headDmg(); the Deathmatch). One in the head that does not kill: js/kills.js's mark only
//   DOUBLE KILL ...   two or more killed by one shot, swat, stomp or blast (worth the lot, times one less than how many,
//                     up to SH.multi)
// and these then multiply it: JUMP SHOT (he was off the ground: a jump, a fall, the jetpack, the hook) and NO-SCOPE (a long
// shot from the hip with the Pin Rifle). Every tag multiplies (SH.x), so the rarest together come to about a thousand: a fly
// pinned from 6 m away, from the hip, in a jump.
// Nothing for a sitting duck (Greg: "the sleeping or glued and lamp hovering bug should not count"): a bug asleep in a huddle,
// one held (glue, frost, the vac; a frozen one is thawed by js/canair.js's 'hit' as it shatters, so: shattered), or a
// fly or moth hovering asleep (at a lamp, at food; in the Campaign's brain, one that has not noticed him). Nor for nests or
// scenery (maggots, trail ants), nor a bug he hit that a trap finished in the same step (Hit.src, js/core.js: the trap's tag). JUMP SHOT goes by the step: every kill of one step was made in the same jump.
// The Hunt adds the points (MODES.hunt.bonus, with a line under the score); the Campaign and the
// Deathmatch keep no such score, so there it is the name alone; in the Deathmatch a frag of his is called out the same way
// (Shots.frag(name): '+1 FRAG' and who, with the sweet shot's names when it was one; Greg 12-19). Shots.last is the latest; Shots.all the last few.
// Sound: Snd 'sweet' (higher for a bigger one).
(() => {
  const SH = {
    long: 250, wing: 150, carry: 10, drop: 60,   // cm (long: picked for aiming with a pad, which has no aim help in this game)
    base: 25, grow: 1.5,                          // a sweet shot's worth; a long shot's is base x (distance / long) ^ grow
    multi: 3,                                     // the most a multi-kill multiplies by (a rocket into a swarm of 8: 600, not 1400)
    x: { wing: 2, air: 2, pinned: 2, drop: 2, head: 2, jump: 2, hip: 1.5 },
    tiers: [100, 300, 1000],                      // points from which the callout is bigger, hotter in colour, higher in pitch
    size: [28, 36, 46, 58],                       // px of the points, by tier (the names, 15 px and up)
    cheer: [null, null, 'GREAT SHOT!', 'SHOT OF THE NIGHT!'],      // over the rarest, by tier
    show: [1.1, 0.5, 0.25],                       // seconds it holds, then fades; and how much longer it holds for each tier
    join: 0.2,                                    // seconds within which a frag and a sweet shot (or another frag) share one callout
  };
  const FLY = { fly: 1, moth: 1 }, FT = 30.48;
  const TRAP = { wire: 1, glue: 1, lamp: 1, script: 1 };      // tags (Hit.src) of kills that are never his
  const groups = new Map();                       // the time of a step: the bugs he killed in it
  const S = window.Shots = { tune: SH, last: null, all: [], frag };
  // a frag of his (the Deathmatch, js/deathmatch.js): the callout says so, '+1 FRAG' where the points go and who under it; a
  // sweet shot of the same kill (scored a step later) joins it, and so do more frags in the same moment (+2 FRAGS)
  // A callout takes in another only while fresh (SH.join since the last thing it took in), and a sweet shot and a frag only when
  // they are the same kill (L.bodies: the bodies it calls out): a roach's long shot does not become Rusty's.
  const fresh = L => L && time - L.joinT < SH.join;
  function frag(name, e) {
    const L = S.last;
    if (fresh(L) && (L.frag || L.bodies.includes(e))) { (L.frag || (L.frag = [])).push(name); if (!L.bodies.includes(e)) L.bodies.push(e); L.joinT = time; return; }
    S.last = { n: 0, tags: [], pts: false, tier: 0, at: time, joinT: time, frag: [name], bodies: [e] };
  }

  on('hit', e => {
    if (e.hp > 0 || e.shot || e.type === 'nest' || e.maggot || TRAP[Hit.src] || Hit.src === 'bot') return;      // ('bot': an exterminator's kill)
    const at = e.struck && e.struck[3] === time ? e.struck : e.blastAt ? e.blastAt : e.shotT === time ? mid(e) : null;
    if (!at) return;                              // not his: a trap, the bomb, the cutter, a bug's own kind
    const a = e.ai, fly = !!FLY[e.type];
    const duck = (e.huddled && !e.run) || e.glued || e.ice || e.shattered || e.vac || (fly && (a ? !a.awake : !e.aware));
    e.shot = {
      t: time, duck: !!duck, d: Math.hypot(at[0] - p.x, at[1] - p.y - EYE, at[2] - p.z),
      fly: fly && !duck, air: !fly && !!((a && a.air) || (e.leap > 0 && e.ground === false)),
      stomp: p.stomping || 0, jump: !p.onGround && !p.cling && !p.stomping,
      hip: p.weapons[p.wi] === 'rifle' && (p.zoom || 1) < 1.1, head: e.headshot === time,
    };
    const g = groups.get(time); if (g) g.push(e); else groups.set(time, [e]);
  });

  // a step on, every kill of the steps before has gone through 'died' (those made late in a step go at the next one's start)
  on('update', () => {
    if (state !== 'play' || !groups.size) return;
    for (const [t, es] of groups) if (t < time) { groups.delete(t); award(es); }
  });

  function score(e, k) {
    const tags = []; let v = SH.base;
    if (k.d >= SH.long) { v = SH.base * Math.pow(k.d / SH.long, SH.grow); tags.push('LONG SHOT ' + Math.round(k.d / FT) + ' FT'); }
    if (k.fly && k.d >= SH.wing) { v *= SH.x.wing; tags.push('WINGSHOT'); }
    if (k.air) { v *= SH.x.air; tags.push('MID-AIR'); }
    if (e.pinned && e.up && (e.carried || 0) >= SH.carry) { v *= SH.x.pinned; tags.push('PINNED'); }
    if (k.stomp >= Math.sqrt(2 * GRAV * SH.drop)) { v *= SH.x.drop; tags.push('DEATH FROM ABOVE'); }
    if (k.head) { v *= SH.x.head; tags.push('HEADSHOT'); }
    if (tags.length && k.hip && k.d >= SH.long) { v *= SH.x.hip; tags.push('NO-SCOPE'); }
    return { v: tags.length ? v : 0, tags, jump: k.jump };
  }

  function award(es) {
    const ks = [];
    for (const e of es) { const k = e.shot; e.shot = null; if (k && !k.duck) ks.push(score(e, k)); }
    const n = ks.length; if (!n) return;
    let v = ks[0].v; const tags = ks[0].tags.slice();
    if (n > 1) {
      v = ks.reduce((s, k) => s + (k.v || SH.base), 0) * Math.min(n - 1, SH.multi);
      tags.length = 0; tags.push(n === 2 ? 'DOUBLE KILL' : n === 3 ? 'TRIPLE KILL' : 'MULTI KILL x' + n);
      for (const k of ks) for (const t of k.tags) if (!tags.includes(t)) tags.push(t);
    }
    if (!v) return;
    if (ks[0].jump) { v *= SH.x.jump; tags.push('JUMP SHOT'); }
    v = Math.round(v / 5) * 5;
    const pts = !!GAME.bonus, tier = SH.tiers.filter(x => v >= x).length, f = S.last, join = fresh(f) && f.frag && es.some(e => f.bodies.includes(e));
    if (join) {                                   // a frag of this kill is called out already: the sweet shot joins it (and another before it stays)
      for (const t of tags) if (!f.tags.includes(t)) f.tags.push(t);
      f.n = Math.max(f.n, v); f.tier = Math.max(f.tier, tier); f.pts = pts; f.joinT = time;
      S.all.push(Object.assign({}, f, { n: v, tags, tier }));
    } else {
      S.last = { n: v, tags, pts, tier, at: time, joinT: time, frag: null, bodies: es.slice() };
      S.all.push(S.last);
    }
    if (S.all.length > 20) S.all.shift();
    if (pts) { try { GAME.bonus(v, tags.length === 1 ? tags[0].replace(/ \d+ FT$/, '') : 'SWEET SHOT'); } catch (err) { oops('shot bonus', err); } }
    Snd.ui('sweet', 0.8, [1, 1.12, 1.26, 1.5][tier]);
  }

  // the callout: over the crosshair, the names and under them the points, punched in large and settling, then fading; the
  // rarer, the bigger, with a glow and a cheer over them from GREAT SHOT on
  on('hud', (c, w, h) => {
    const L = S.last;
    if (!L || state !== 'play') return;
    const t = time - L.at, hold = SH.show[0] + SH.show[2] * L.tier;
    if (t < 0 || t > hold + SH.show[1]) return;
    const pop = 1 + 0.55 * Math.exp(-t * 12) * Math.cos(t * 26), y = h / 2 - Math.max(64, h * 0.15) - t * 6, cx = w / 2;
    const col = L.tier >= 3 ? 'hsl(' + Math.round(t * 300) % 360 + ',100%,68%)' : ['#ffd95a', '#ffb347', '#ff8a5c'][L.tier];
    const line = L.tags.join('  ·  '), fit = w * 0.92 / (line.length * 0.6);      // (a monospace letter is about 0.6 of its size wide)
    c.save();
    c.globalAlpha = t < hold ? 1 : 1 - (t - hold) / SH.show[1];
    c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,0.75)';
    const say = (s, px, fill, yy, glow) => {
      c.font = 'bold ' + Math.round(px) + 'px monospace'; c.lineWidth = Math.max(3, px / 6); c.shadowBlur = 0; c.strokeText(s, cx, yy);
      if (glow) { c.shadowColor = fill; c.shadowBlur = glow; }
      c.fillStyle = fill; c.fillText(s, cx, yy);
    };
    const big = SH.size[L.tier] * pop, glow = L.tier >= 2 ? 6 * L.tier : 0, cheer = SH.cheer[L.tier];
    let top = y;
    if (L.frag) {
      const n = L.frag.length, who = 'FRAGGED ' + L.frag.join(' + ').toUpperCase(), sub = L.tags.length ? line + '  ·  ' + who : who;
      say('+' + n + ' FRAG' + (n > 1 ? 'S' : ''), big, col, y, glow); top = y - big * 0.95;
      say(sub, Math.min(15 + 2 * L.tier, w * 0.92 / (sub.length * 0.6)), '#fff', top);
    }
    else if (L.pts) { say('+' + L.n, big, col, y, glow); top = y - big * 0.95; say(line, Math.min(15 + 2 * L.tier, fit), '#fff', top); }
    else say(line, Math.min(20 * pop, fit), col, y, glow);
    if (cheer) say(cheer, Math.min(18 + 3 * L.tier, w * 0.92 / (cheer.length * 0.6)) * Math.min(pop, 1.3), col, top - 30, glow);
    c.restore();
  });

  on('reset', () => { groups.clear(); S.last = null; S.all.length = 0; });
})();
