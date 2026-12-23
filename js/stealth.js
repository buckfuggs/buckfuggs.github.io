// Tiny Bug Hunter — js/stealth.js: what the big one loose in the house (js/prowler.js) can know about him. It no longer knows
// where he is: it has to see him or hear him, and it hunts a belief, never the player himself.
//   SIGHT    a clear line from it to him, inside a cone in front of it (nearly all round close up, narrower far off), and he
//            shows enough: the light on him, plus his flashlight if it is on, times how he moves (still, walking, running),
//            halved crouched. How far it sees runs from tune.sight[0] cm (dark, still) to tune.sight[1] (lit, walking); the dimmer
//            he is the slower it makes him out (still in the dark, tune.least: half a minute and more facing him).
//   AWARE    bug.ai.aware 0..1 climbs while it has him in sight (faster the plainer and nearer he is) and falls when it has not.
//            At tune.suspect it stops and looks; at 1 it has seen him. Within tune.close cm with a clear line it has him at once.
//   HEARING  p.noise (js/player.js: still 0, crouched 0.04, walking 0.2, running 0.5, a landing 0.3, winded 0.3) and the game's
//            noises (the 'noise' hook: a shot 0.6, a blast 1) carry tune.hear cm times their loudness, half that through a wall. His own
//            weapons each carry their own way (tune.reach, tune.through: a rocket across the house, a punch hardly at all): ST.reach().
//   BELIEF   bug.ai.know = { x, y, z, t, sure, by }: where it last had him, when, whether it saw him there ('sight') or only
//            heard something ('noise') or was sent to look ('hint'). js/prowler.js's states work from that.
//   HINT     Stealth.hint(): a place tune.hint cm from him to go and look at (the old hunger timer's heir): it arrives somewhere about
//            his part of the house, then has to find him (12-22: further off than it was, 150 to 300: it is his noise that brings it to him). Half the time, while his things lie where he died (js/remains.js), there.
//   MENACE   bug.ai.menace climbs while it is near him or sees him and falls otherwise: at 1 it backs off, so it cannot sit on him.
//   HIDING   Stealth.hollowAt(x, y, z): which hollow thing (L.huddles) a point is inside, or -1. The big ones never step into
//            one (js/prowler.js shuns those spots, and does not lunge or pounce at him in there): it camps at the mouth.
//            Stealth.spots: the places he hides in most, which it learns to check first (the hollow things by number, other
//            dark corners by a 100 cm cell); the counts fade over a few minutes.
// On the HUD: an eye at the top that fills as it grows aware of him (grey, amber, red; when it spots him, Stealth.spotted: a sting,
// a red flash, the eye jumping big with a "!", a jolt and a kick of the controller), a light gem by the hearts (how visible
// he is, with a ring that grows with his noise), a faint red edge to the view while it hunts him, "IT HEARD YOU" the first time.
// Its heartbeat and breath (js/audio.js asks Stealth.dread()) and the controller's pulse follow its state.
// The address: ?stealth=off gives the old always-knows stalker (Stealth.on false). Every number is in Stealth.tune: guesses to tune.
// tools/test-stealth.js tests it.
(function () {
  'use strict';
  const T = {
    sight: [110, 550],            // cm it can see him from: at his least visible, at his most (12-16: was 60, 400; Greg found it too dumb)
    torch: 0.4,                   // his flashlight on adds this much to the light on him
    move: [0.3, 1, 1.8],          // how much more he shows still, walking, running
    crouch: 0.5,                  // crouched: this much of it
    cone: [-0.4, 0.4], coneAt: 70,// the cosine off its nose he must be inside: within coneAt cm, and at the far end of its sight
    gain: 1.3, fall: 0.2,         // awareness a second: gained at point-blank at full visibility; lost out of its sight
    least: 0.06,                  // he counts as at least this visible while it has him in its sight: still in the dark it takes it half a minute and more
    suspect: 0.35,                // at this much it stops and looks
    close: 26,                    // this near with a clear line: it has him at once
    hear: 550, wall: 0.5,         // cm a noise of loudness 1 carries; the share of that through a wall (12-16: was 340. Walking 0.2 now carries 110 cm)
    // (Greg 12-22: "more alerted to the sounds of your weapons, like the rockets and the vacuum") how far each of his noises carries to
    // it in the open, cm (the bungalow is about 1000 by 660), and the share of that through a wall (`wall` for the others). A noise not
    // named here (a wire, a cap, a clattering can, a use key's thing) carries by its loudness, as above. Only the big ones go by this:
    // the small bugs, the huddles and the exterminators hear the loudness itself.
    reach: { bang: 1500, mortar: 1300, cutter: 1100, vacuum: 800, launch: 700, bomb: 500, scatter: 450, saltrifle: 480, blaster: 420, nailer: 380, rifle: 340, stomp: 160, swatter: 130, spray: 150, air: 130, pin: 90, hands: 60 },
    through: { bang: 0.75, mortar: 0.75, cutter: 0.7, vacuum: 0.6, launch: 0.6 },
    loud: 700,                    // one that carries this far or more is loud: it draws it from the mouth of a hiding place, and it comes back for one heard as it was leaving
    hint: [220, 450],             // the place it is sent to look at is this far from him
    bait: 0.5,                    // the chance the hint is his dropped things or his body, while there are any
    menace: [50, 40, 200],        // seconds near him or seeing him until it backs off; seconds to forget; "near" in cm
    hide: 3, fav: 60, fade: 240,  // hidden this long, a place counts as a hiding spot; a visit to it is worth this many cm in the search's order; a count fades in this many seconds
    favOdds: 0.7,                 // how often the search goes by what it remembers (else by chance)
    sniff: 40,                    // searching, it sniffs him out this near (cm): in the dark, crouched, in a hollow thing (with no clear line, within 60% of it)
    show: 400,                    // the eye shows while it is within this far of him (or believes he is near where he is)
    breath: 2.4                   // seconds between his breaths while he crouches hidden with it about
  };
  // The difficulty (the menu's Easy / Normal / Hard) scales its wits too, not only its speed and toughness (core.js D): how far it
  // sees and hears and sniffs, the beat before it comes when it spots him (shorter is harder), how long it searches and camps, how
  // often it cuts him off, how long it stays about after a hunt. Stealth.diff(name): the scale now, 1 for one not given.
  const DIFF = {
    easy: { sight: 0.85, hear: 0.8, sniff: 0.75, spot: 1.4, search: 0.7, camp: 0.7, cut: 0.4, patrol: 0.6 },
    normal: {},
    hard: { sight: 1.2, hear: 1.25, sniff: 1.25, spot: 0.6, search: 1.4, camp: 1.3, cut: 1.7, patrol: 1.5 }
  };
  const ST = window.Stealth = { on: params.get('stealth') !== 'off', tune: T, spots: new Map(), heardT: -99, reach, visibility, watch, heard, hint, hollowAt, hiding, places, searched, dread, told: {} };
  const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
  const HOL = L.huddles || [];

  // ---- how visible he is: 0 (unseen) to 1.8 (running in the light) ----
  let visF = -1, vis = 0, light = 0;
  function visibility() {
    if (visF === time) return vis;
    visF = time;
    light = Nav.lum ? clamp(Nav.lum(p.x, p.y + 3, p.z), 0, 1) : 1;
    const sp = Math.hypot(p.vx, p.vz), mv = p.run ? T.move[2] : sp < 5 ? T.move[0] : T.move[0] + (T.move[1] - T.move[0]) * Math.min(1, sp / (SPEED * 0.45));
    vis = clamp(light + (p.torch === false ? 0 : T.torch * (p.torchK === undefined ? 1 : p.torchK)), 0, 1) * mv * (p.creep ? T.crouch : 1);
    if (window.Dark) vis = Math.min(1.8, vis + Dark.flash());      // (a shot lights him up for a moment: js/dark.js)
    return vis;
  }
  ST.light = () => (visibility(), light);
  ST.diffs = DIFF;
  ST.diff = name => { const t = DIFF[S.diff] || DIFF.normal, v = t[name]; return v === undefined ? 1 : v; };

  // ---- the hollow things ----
  function hollowAt(x, y, z) {
    for (let i = 0; i < HOL.length; i++) { const b = HOL[i].thing; if (x > b[0] && x < b[3] && y > b[1] - 1 && y < b[4] && z > b[2] && z < b[5]) return i; }
    return -1;
  }
  function hiding() { return hollowAt(p.x, p.y + 3, p.z); }
  // the spot just outside a hollow thing's mouth: the end of its way out, and a little on
  ST.mouth = i => { const h = HOL[i], w = h.way[h.way.length - 1], o = h.out || [0, 0]; return [w[0] + o[0] * 12, w[1], w[2] + o[1] * 12]; };

  // ---- sight and awareness: called for the stalker every frame it thinks (a.los and a.d are js/ai.js's, a few frames old at most) ----
  function watch(e, a, dt) {
    if (a.aware === undefined) { a.aware = 0; a.menace = 0; a.know = null; a.sees = false; }
    const v = visibility(), range = (T.sight[0] + (T.sight[1] - T.sight[0]) * clamp(v, 0, 1)) * ST.diff('sight'), d = a.d;
    let can = false;
    if (a.los && d < range) {
      const m = mid(e), f = e.fwd || [Math.sin(e.yaw), 0, -Math.cos(e.yaw)], dx = p.x - m[0], dy = p.y + 3 - m[1], dz = p.z - m[2], l = len(dx, dy, dz) || 1;
      const need = T.cone[0] + (T.cone[1] - T.cone[0]) * clamp((d - T.coneAt) / Math.max(1, range - T.coneAt), 0, 1);
      can = (dx * f[0] + dy * f[1] + dz * f[2]) / l > need;
    }
    if (a.los && d < T.close) { can = true; a.aware = 1; }
    if (can) a.aware = Math.min(1, a.aware + dt * T.gain * clamp(v, T.least, 1.8) * (1.15 - d / range));
    else a.aware = Math.max(0, a.aware - dt * T.fall);
    a.sees = can && a.aware >= 1;
    if (a.sees) know(a, p.x, p.y, p.z, true, 'sight');
    else if (can && a.aware >= T.suspect && !(a.know && a.know.sure && time - a.know.t < 1)) know(a, p.x, p.y, p.z, false, 'sight');
    // his own noise, as loud as he is now
    const n = p.noise || 0;
    if (n > 0.01 && !a.sees && d < T.hear * ST.diff('hear') * n * (a.los ? 1 : T.wall)) heard(e, p.x, p.y, p.z, n, true);
    // menace
    a.menace = clamp(a.menace + (a.sees || d < T.menace[2] ? dt / T.menace[0] : -dt / T.menace[1]), 0, 1);
  }
  function know(a, x, y, z, sure, by) {
    const k = a.know || (a.know = { x: 0, y: 0, z: 0, t: 0, sure: false, by: '', vx: 0, vz: 0, pred: false });
    k.x = x; k.y = y; k.z = z; k.t = time; k.sure = sure; k.by = by; k.pred = false;
    if (sure) { k.vx = p.vx; k.vz = p.vz; } else { k.vx = k.vz = 0; }
    return k;
  }
  ST.know = know;
  // how far (cm) a noise carries in the open; what: which of his noises it was (the 'noise' hook's), if any
  function reach(loud, what) { return (T.reach[what] || T.hear * loud) * ST.diff('hear'); }
  // a noise at (x, y, z): does it reach the stalker e? Then it believes something is there, and bug.ai.hn says so until its
  // state has acted on it. near: the caller has already judged how far it carries (his own footfalls)
  function heard(e, x, y, z, loud, near, what) {
    const a = e.ai; if (!a || a.sees || e.dead) return false;
    if (!near) {
      const m = mid(e), dx = x - m[0], dy = y - m[1], dz = z - m[2], d = len(dx, dy, dz) || 1;
      const far = reach(loud, what);
      if (d > far) return false;
      a.hd = d;
      if (d > far * (T.through[what] || T.wall) && d > 4 && raycast(m[0], m[1], m[2], dx / d, dy / d, dz / d, d - 2)) return false;
    }
    if (near) a.hd = 0;
    know(a, x, y, z, false, 'noise'); a.hn = true; a.hT = time; a.hl = reach(loud, what) >= T.loud * ST.diff('hear');
    return true;
  }
  // somewhere to go and look: his things or his body (half the time, while there are any), else a spot 150 to 300 cm from him
  function hint() {
    if (window.Remains && Math.random() < T.bait) { const b = Remains.bait(p.x, p.y, p.z); if (b) return { x: b.x, y: b.y, z: b.z, bait: true }; }
    const ss = Nav.spotsNear(p.x, p.y + 20, p.z, T.hint[1], 12, { size: 2, apart: 40 }).filter(s => len(s.x - p.x, s.y - p.y, s.z - p.z) >= T.hint[0] && hollowAt(s.x, s.y + 2, s.z) < 0);
    const s = ss[Math.random() * ss.length | 0];
    return s ? { x: s.x, y: s.y, z: s.z } : { x: p.x, y: p.y, z: p.z };
  }

  // ---- his hiding spots, and the places a search looks at ----
  let hideT = 0, hideKey = '';
  const keyAt = (x, y, z) => { const h = hollowAt(x, y + 3, z); return h >= 0 ? 'h' + h : 'c' + Math.floor(x / 100) + ',' + Math.floor(y / 100) + ',' + Math.floor(z / 100); };
  const count = k => { const s = ST.spots.get(k); return s ? Math.max(0, s.n - (time - s.t) / T.fade) : 0; };
  // a search has begun round (x, y, z): if he has been hiding near there, that place is remembered
  function searched(x, y, z) {
    if (hideT < T.hide || len(p.x - x, p.y - y, p.z - z) > 260) return;
    ST.spots.set(hideKey, { n: count(hideKey) + 1, t: time });
  }
  // 4 to 6 places to look at round a belief, the order it will take them in: the mouths of the hollow things near, and standing
  // spots about; nearest first, a place he has hidden in before counted nearer by tune.fav cm a visit (seven times in ten)
  function places(e, k) {
    const out = [], byMemory = Math.random() < T.favOdds, fits = s => !window.Prowler || !Prowler.fits || Prowler.fits(e, s.x, s.y, s.z, s.up);      // (no place its body does not fit: js/prowler.js)
    for (let i = 0; i < HOL.length; i++) {
      const m = ST.mouth(i), d = len(m[0] - k.x, m[1] - k.y, m[2] - k.z); if (d > 220) continue;
      const s = Nav.nearest(m[0], m[1] + 2, m[2], 30, 2); if (!s || hollowAt(s.x, s.y + 2, s.z) >= 0 || !fits(s)) continue;
      const n = count('h' + i);
      out.push({ x: s.x, y: s.y, z: s.z, up: s.up, v: d - (byMemory ? n * T.fav : 0) - 30, fav: n >= 1, hollow: i });
    }
    for (const s of Nav.spotsNear(k.x, k.y + 20, k.z, 150, 8, { size: 2, apart: 45 })) {
      if (hollowAt(s.x, s.y + 2, s.z) >= 0 || !fits(s)) continue;
      const n = count(keyAt(s.x, s.y, s.z));
      out.push({ x: s.x, y: s.y, z: s.z, up: s.up, v: (byMemory ? len(s.x - k.x, s.y - k.y, s.z - k.z) - n * T.fav : Math.random() * 150), fav: n >= 1, hollow: -1 });
    }
    out.sort((a, b) => a.v - b.v);
    return out.slice(0, 4 + (Math.random() * 3 | 0));
  }

  // ---- for the ear and the hand: how frightening it is now, 0..1 (js/audio.js's heartbeat takes the larger of this and its own) ----
  const HUNTING = { spotted: 1, stalk: 1, strike: 1, fight: 1, camp: 1 }, LOOKING = { alert: 1, investigate: 1, search: 1 };
  function dread() {
    const e = window.Prowler && Prowler.bug, a = e && e.ai;
    if (!e || !a || !ST.on || e.dead) return 0;
    const d = a.d === undefined ? 1e9 : a.d;
    if (HUNTING[e.mood]) return clamp(1.1 - d / 300, 0, 1);
    if (LOOKING[e.mood]) return 0.75 * clamp(1.15 - d / 240, 0, 1);
    return 0.4 * clamp(1 - d / 130, 0, 1);
  }
  let beatT = 0, breathT = 0;
  on('reset', () => { ST.spots.clear(); ST.told = {}; hideT = 0; hideKey = ''; beatT = breathT = 0; ST.spotT = ST.heardT = -99; });
  on('update', dt => {
    if (!ST.on || state !== 'play') return;
    const e = window.Prowler && Prowler.bug, a = e && e.ai;
    // is he hidden: inside a hollow thing, or crouched in the dark out of its sight
    const key = keyAt(p.x, p.y, p.z), hid = hiding() >= 0 || (!!p.creep && ST.light() < 0.3 && !(a && a.sees));
    if (hid && key === hideKey) hideT += dt; else { hideT = 0; hideKey = hid ? key : ''; }
    if (!e || !a || e.dead) return;
    const dr = dread();
    // the controller's pulse, in time with his heart: faint while it is near and has not noticed, harder as it looks and hunts
    if (dr > 0.08 && (beatT -= dt) <= 0) {
      beatT = 1.15 - 0.55 * dr;
      if (Pad.rumble) { if (HUNTING[e.mood]) Pad.rumble(0.35 * dr, 0.5 * dr, 110); else if (LOOKING[e.mood]) Pad.rumble(0.12 * dr, 0.35 * dr, 90); else Pad.rumble(0, 0.18, 70); }
    }
    // his breath, held low, while he crouches hidden and it is looking for him
    if (p.creep && hid && (LOOKING[e.mood] || HUNTING[e.mood]) && a.d < 260 && (breathT -= dt) <= 0) { breathT = T.breath; Snd.ui('breath', 0.5 + 0.4 * dr, 0.95 + (time * 7 % 0.1)); }
  });
  // one line, once a game
  ST.tell = (key, title, sub) => { if (ST.told[key]) return; ST.told[key] = true; say(title, sub, 4); };
  // it has just seen him (js/prowler.js's 'spotted'): the moment is made much of. A sting in his head, the screen flashes red at
  // the edges, the eye jumps big and red with a "!", the view jolts and the controller kicks. The first time, a line says what to do.
  ST.spotT = -99;
  ST.spotted = e => {
    ST.spotT = time;
    Snd.ui('sting', 1, 0.8);
    shake = Math.max(shake, 0.1);
    if (Pad.rumble) Pad.rumble(1, 0.8, 380);
    ST.tell('seen', 'IT SEES YOU', 'Get out of its sight now: behind something, into the dark, into a hiding place. Or run.');
  };

  // ---- the HUD: the eye, the light gem, the red edge ----
  on('hud', (c, w, h) => {
    if (!ST.on || state !== 'play' || GAME === MODES.campaign) return;
    const e = window.Prowler && Prowler.bug, a = e && e.ai;
    if (!e || e.dead) return;                          // (no stalker in this game: nothing to hide from)
    // the light gem, right of the hearts: dark, dim or lit, and a ring that grows with his noise
    const v = visibility(), gx = 318, gy = 26, n = p.noise || 0;
    c.beginPath(); c.arc(gx, gy, 8, 0, 6.283); c.fillStyle = 'rgba(10,10,14,0.78)'; c.fill();
    const g = clamp(v, 0, 1); c.beginPath(); c.arc(gx, gy, 6, 0, 6.283); c.fillStyle = 'rgb(' + (40 + 215 * g | 0) + ',' + (44 + 200 * g | 0) + ',' + (60 + 110 * g | 0) + ')'; c.fill();
    if (n > 0.02) { c.beginPath(); c.arc(gx, gy, 8 + 8 * Math.min(1, n * 1.6), 0, 6.283); c.strokeStyle = 'rgba(255,220,120,' + (0.35 + 0.5 * Math.min(1, n * 2)).toFixed(2) + ')'; c.lineWidth = 1.5; c.stroke(); }
    if (!a || a.aware === undefined) return;
    // the eye, top centre: only while it is about or believes he is near here
    const k = a.know, about = a.d < T.show || (k && len(k.x - p.x, k.y - p.y, k.z - p.z) < 300 && time - k.t < 30);
    const sp = time - ST.spotT;                       // seconds since it last spotted him
    if (about && e.mood !== 'flee' && e.mood !== 'lair') {
      // (hunting it is bigger and throbs; just spotted it jumps to twice its size and shrinks back over half a second)
      const hunt = HUNTING[e.mood], aw = hunt ? 1 : a.aware, x = w / 2, y = 92, col = hunt ? '#ff4a36' : aw >= T.suspect || LOOKING[e.mood] ? '#ffb84a' : '#9aa3b2';
      const k = hunt ? 1.3 + 0.08 * Math.sin(time * 9) + 0.9 * clamp(1 - sp / 0.5, 0, 1) : 1;
      c.lineWidth = 2 * Math.min(k, 1.6); c.strokeStyle = col; c.fillStyle = 'rgba(10,10,14,0.6)';
      c.beginPath(); c.moveTo(x - 16 * k, y); c.quadraticCurveTo(x, y - 12 * k, x + 16 * k, y); c.quadraticCurveTo(x, y + 12 * k, x - 16 * k, y); c.fill(); c.stroke();
      c.beginPath(); c.arc(x, y, (1.5 + 4.5 * aw) * k, 0, 6.283); c.fillStyle = col; c.fill();
      if (e.mood === 'spotted' || (hunt && sp < 2)) { c.font = 'bold ' + (18 * Math.min(k, 1.8) | 0) + 'px monospace'; c.textAlign = 'center'; c.fillStyle = col; c.fillText('!', x, y - 14 * k - 4); }
    }
    // just spotted: a red flash, strongest at the edges, gone in under a second
    if (sp < 0.9) {
      const f = 1 - sp / 0.9, gr = c.createRadialGradient(w / 2, h / 2, h * 0.2, w / 2, h / 2, h * 0.85);
      gr.addColorStop(0, 'rgba(255,30,20,' + (0.1 * f * f).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,30,20,' + (0.55 * f).toFixed(3) + ')');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    }
    // hunted: the edges of the view go a faint red
    if (HUNTING[e.mood] && a.know && a.know.sure) {
      const pulse = 0.75 + 0.25 * Math.sin(time * 5), gr = c.createRadialGradient(w / 2, h / 2, h * 0.4, w / 2, h / 2, h * 0.9);
      gr.addColorStop(0, 'rgba(255,40,30,0)'); gr.addColorStop(1, 'rgba(255,40,30,' + (0.16 * pulse).toFixed(3) + ')');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    }
  });
})();
