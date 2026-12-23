// Tiny Bug Hunter — sound, all of it made here in code with Web Audio (no files).
//   Snd.at(name, x, y, z, vol, pitch)   a sound at a place: panned by where it is, fainter with distance, dull behind anything solid
//   Snd.ui(name, vol, pitch)            a sound in the player's head
//   Snd.note(x, y, z, hz, vol)          a piano note at a place, any pitch (js/piano.js)
//   Snd.hold(name, vol, pitch)          a held sound in his head, one steady voice kept going while it is asked for again and
//                                       again (vol 0: let go). The held names: vacuum (the Hand Vac's motor: js/vacuum.js)
// vol 0..1 (1 if left out), pitch 0.5..2 (1 if left out). A name it does not know does nothing. The names:
//   skitter scratch hiss screech chitter thump burst spit squelch cut cutdone ping wave clear drop win lose
//   swish punch poison (bare hands and the bug poison: js/hands.js)
//   tick head crunch (a hit, one in an exterminator's head, and a shell breaking: js/kills.js)   pin bolt (the Pin Rifle: js/rifle.js)   throb (a nest: js/signs.js)
//   eaten (the death beat: js/death.js; Snd.muffle(on) dulls the whole world meanwhile)
//   click ammo (out of ammo, a pack taken: js/ammo.js)   launch bang (the Bottle Rocket Launcher: js/rocket.js)
//   knock hollow rattle scrape grind prise secret (the use key, and the secrets: js/secrets.js)   stick zap spark (js/traps.js)
//   legs (something big: js/prowler.js)   rush (a huddle bursting out: js/huddles.js)
//   step pant (his own footfalls, and out of breath after running: js/player.js)   breath (hiding) sting (the stalker has noticed: js/stealth.js)
//   fizz crack (the Cherry Bomb's fuse and its blast: js/cherry.js)
//   clink (a bottle cap landing: js/lure.js)   clank crinkle (clutter bumped into, with rattle: js/clutter-noise.js)
//   and the night's own: creak drip clock heart hum, and the house's: furnace duct moan pipes shift
// By itself it plays the footsteps of bugs moving near the player, the buzz of flyers and a squelch where a bug is killed; in the
// sandbox modes also the night house (a hum, a clock, now and then a creak or a drip in the floor or the ceiling round the player)
// and a heartbeat that comes up when something is close and the player is not looking at it. A level's `sounds` are its own,
// played from their places in it (the house: the furnace lighting and the ducts ticking after, wind at the gable vent, knocking
// pipes, the bathroom tap, something heavy shifting in the attic), heard only near, and dull through walls and floors like any other.
// The page's AudioContext is `ac` in core.js. It is null until the first click, and while it is null nothing here does anything.
(function () {
  'use strict';

  // Levels are low on purpose, and everything passes a limiter and then a ceiling: nothing here can blast.
  const A = {
    max: 24, spare: 8,                // sounds at once. Footsteps, buzz and the night's bed stop `spare` short of that, so a called sound finds room.
    master: 0.35,                     // the way out: this times the volume setting, after the limiter and a ceiling of 0.84
    ref: 30, far: 380, pan: 0.85,     // a sound at a place: full level within `ref` cm, gone at `far`; how far to one side it can sit
    behind: [-0.25, 0.88, 4200],      // a sound behind him (under this cosine off his look, level): at this much of its level, and dulled to this many Hz
    round: 3,                         // voices at once placed all round him (Snd.big: the stalker's own sounds), not just left and right
    wall: [900, 0.75],                // with something solid in between: low-passed at this many Hz, at this much of its level
    scan: 0.25,                       // how often the bugs are listened to
    hear: 200, steps: 12, slow: 3,    // footsteps: of bugs within this many cm, the nearest dozen, faster than `slow` cm/s
    stepLvl: 0.22, buzzLvl: 0.06, flyers: 2,      // their level; the buzz's level, for the nearest two flyers
    campaign: 0.5,                    // footsteps and buzz in the Campaign: this much of their sandbox level
    dread: [95, 25, 0.6],             // the heartbeat listens for bugs within 95 cm (full at 25) that are off to the side, behind (under this cosine from straight ahead) or hidden
    heart: [0.7, 0.3, 1.15, 0.6],     // it comes up this fast and dies down this fast (per second); seconds between beats when faint, and when full
    muffle: 650,                      // the death beat (Snd.muffle): the whole world dulled to this many Hz, and the heartbeat stopped
    lease: 0.35,                      // a held sound (Snd.hold) not asked for again within this many seconds lets itself go: the game paused, the tab hidden, the thing put away
    clock: 1.2, odd: [9, 28],         // the night: seconds between the clock's ticks, and between creaks and drips (from, to)
    odds: [60, 220, 0.6]              // where those come from: this far off (from, to) across, in the ceiling over the player this often, else under the floor
  };

  let ctx = null, bus = null, master = null, muff = null, muffled = false, hissBuf = null, voices = [], seed = 20261213;
  const rnd = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 4294967296;      // sound's own dice: the game's stay as they were
  const N = {};                       // name -> { lvl, make(v, t, k), gap: least seconds between two of them, at: when the last one started }

  // The AudioContext, wired on first use: every sound -> bus -> limiter -> ceiling -> volume -> out. Null while there is nothing to play through.
  function audio() {
    const c = ac;
    if (!c || !(S.vol > 0) || c.state !== 'running') return null;
    if (ctx !== c) {
      ctx = c; voices = []; humAt = 0;
      for (const k in N) N[k].at = -9;
      const lim = c.createDynamicsCompressor(), top = c.createWaveShaper(), curve = new Float32Array(513);
      lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
      for (let i = 0; i < 513; i++) { const x = i / 256 - 1, a = Math.abs(x); curve[i] = a < 0.5 ? x : Math.sign(x) * (0.5 + 0.4 * Math.tanh((a - 0.5) / 0.4)); }      // straight up to a half, then bending over: never past 0.84
      top.curve = curve;
      bus = c.createGain(); master = c.createGain(); muff = c.createBiquadFilter(); muff.type = 'lowpass'; muff.Q.value = 0.5; muff.frequency.value = muffled ? A.muffle : 22000;
      bus.connect(lim); lim.connect(top); top.connect(muff); muff.connect(master); master.connect(c.destination);
      const n = c.sampleRate * 2 | 0, d = (hissBuf = c.createBuffer(1, n, c.sampleRate)).getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
    }
    master.gain.value = S.vol * A.master;
    return c;
  }

  // ================= a voice: one sound playing =================
  const tie = (v, from, to) => (from.connect(to), v.nodes.push(to), to);
  // Room for one more sound? Then a voice: its makers plug into v.in and start at v.t. low: one of the sounds that give way first.
  // pan and lp (a low-pass, Hz) place it; when: a start time other than now.
  // pos ([right, up, back] from his head, any length): placed all round him by the sound card's own head model (HRTF), so that
  // behind sounds behind; only A.round such voices at once (it costs), any more are panned left and right as the rest are
  function voice(low, pan, lp, when, pos) {
    const c = audio(); if (!c) return null;
    const now = c.currentTime;
    for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end <= now) free(voices[i]);
    if (voices.length >= A.max - (low ? A.spare : 0)) return null;
    const v = { t: when || now + 0.004, end: now + 0.05, n: 0, nodes: [], in: c.createGain() };
    let out = v.in; v.nodes.push(out);
    if (lp) { out = tie(v, out, c.createBiquadFilter()); out.type = 'lowpass'; out.frequency.value = lp; out.Q.value = 0; }
    if (pos && c.createPanner && voices.reduce((n, q) => n + (q.round ? 1 : 0), 0) < A.round) {
      const pn = out = tie(v, out, c.createPanner()), l = Math.hypot(pos[0], pos[1], pos[2]) || 1;
      pn.panningModel = 'HRTF'; pn.rolloffFactor = 0; v.round = true;          // (how loud it is by distance is worked out here, in hear())
      if (pn.positionX) { pn.positionX.value = pos[0] / l; pn.positionY.value = pos[1] / l; pn.positionZ.value = pos[2] / l; } else if (pn.setPosition) pn.setPosition(pos[0] / l, pos[1] / l, pos[2] / l);
    } else if (pan && c.createStereoPanner) { out = tie(v, out, c.createStereoPanner()); out.pan.value = pan; }
    out.connect(bus); voices.push(v);
    return v;
  }
  // a voice is over: take it apart
  function free(v) { const i = voices.indexOf(v); if (i >= 0) { voices.splice(i, 1); for (const n of v.nodes) n.disconnect(); } }
  // start a source at t and stop it d seconds later. When the last source of a voice has ended the voice is taken apart.
  function run(v, s, t, d, off) {
    v.nodes.push(s); v.n++; v.end = Math.max(v.end, t + d + 0.03);
    if (v.src) v.src.push(s);          // (v.src: a held sound's sources, to be stopped later than they were first told)
    s.onended = () => { if (--v.n <= 0) free(v); };
    if (off === undefined) s.start(t); else s.start(t, off);
    s.stop(t + d);
    return s;
  }
  // the things sounds are built from. Each makes its nodes for voice v and hands back the last one.
  // a tone from t for d seconds, sliding to f1 if that is given
  function osc(v, type, f, t, d, f1) { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d); return run(v, o, t, d); }
  // a stretch of hiss
  function noise(v, t, d) { const s = ctx.createBufferSource(); s.buffer = hissBuf; s.loop = true; return run(v, s, t, d, rnd() * 1.9); }
  // a filter after `from`, its frequency sliding from f at t to f1 over d seconds if those are given (q: for a low-pass the height of its peak in dB)
  function band(v, from, type, f, q, f1, t, d) {
    const b = tie(v, from, ctx.createBiquadFilter()); b.type = type; b.Q.value = q; b.frequency.value = f;
    if (f1) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); }
    return b;
  }
  // a gain after `from`, shut until told otherwise, feeding the voice: gives back its level, to be shaped
  function amp(v, from) { const g = tie(v, from, ctx.createGain()); g.gain.value = 0; g.connect(v.in); return g.gain; }
  // on such a level: jump to `peak` at t (or rise to it over `att` seconds), then die away with time constant tau
  function hit(a, t, peak, tau, att) {
    if (att) { a.setValueAtTime(0, t); a.linearRampToValueAtTime(peak, t + att); } else a.setValueAtTime(peak, t);
    a.setTargetAtTime(0, t + (att || 0), tau);
  }
  // on such a level: straight lines through [seconds after t, level] points, flat until the first
  function line(a, t, pts) { a.setValueAtTime(pts[0][1], t + pts[0][0]); for (let i = 1; i < pts.length; i++) a.linearRampToValueAtTime(pts[i][1], t + pts[i][0]); }
  // a run of n dry ticks from t, about `gap` seconds apart (uneven by `wild`, 0..1): hiss through a band at f Hz, each tick dying over tau
  function ticks(v, t, n, gap, f, q, tau, wild, fall) {
    const a = amp(v, band(v, noise(v, t, n * gap * (1 + wild) + tau * 6), 'bandpass', f, q));
    for (let i = 0; i < n; i++) { hit(a, t, (fall ? 1 - 0.7 * i / n : 1) * (0.55 + 0.45 * rnd()), tau); t += gap * (1 - wild + 2 * wild * rnd()); }
  }

  // ================= the sounds =================
  // def(name, level, make(v, t, k)[, gap]): t is when it starts, k the pitch asked for
  const def = (name, lvl, make, gap) => { N[name] = { lvl, make, gap: gap || 0.03, at: -9 }; };
  // hdef(name, level, make(v, t, d, k), shape): a held sound (Snd.hold). make builds it on voice v at full level and pitch k, its
  // sources running d seconds from t, and hands back the frequencies that follow the pitch: [[AudioParam, Hz at pitch 1], ...].
  // shape: its level comes up with time constant `up`; its pitch starts at `from` of itself and rises with time constant `spin` (a
  // motor spinning up), and glides the same way when the pitch asked for changes; let go, its level dies with time constant `down`
  // and its pitch sinks towards `to` of itself (winding down).
  const HELD = {}, holding = {};      // name -> { lvl, make, shape }; name -> the one playing now: { m, v, hz, lvl, k, off }
  const hdef = (name, lvl, make, shape) => { HELD[name] = { lvl, make, shape }; };

  def('skitter', 0.2, (v, t, k) => ticks(v, t, 7 + (rnd() * 4 | 0), 0.034, 4200 * k, 1.6, 0.007, 0.45));
  def('legs', 0.4, (v, t, k) => { ticks(v, t, 22 + (rnd() * 10 | 0), 0.019, 1500 * k, 1.1, 0.011, 0.35, true); ticks(v, t + 0.009, 14, 0.031, 3300 * k, 2, 0.006, 0.4, true); }, 0.3);      // a great many legs drumming, falling away (js/prowler.js)
  def('rush', 0.45, (v, t, k) => {           // a huddle bursting out of its hiding place (js/huddles.js): a sudden scrabble of many small legs, spreading and thinning
    ticks(v, t, 26 + (rnd() * 8 | 0), 0.016, 3800 * k, 1.8, 0.006, 0.5, true);
    ticks(v, t + 0.006, 18, 0.024, 2600 * k, 2.2, 0.007, 0.45, true);
    ticks(v, t + 0.03, 12, 0.03, 5200 * k, 1.4, 0.005, 0.5, true);
    line(amp(v, band(v, noise(v, t, 0.6), 'bandpass', 3000 * k, 0.9)), t, [[0, 0], [0.04, 0.35], [0.25, 0.18], [0.6, 0]]);
  }, 0.4);
  def('scratch', 0.3, (v, t, k) => {          // claws in a wall: a few strokes, each a rasp of quick ticks that swells and dies, with uneven waits
    const ev = []; let u = t;
    for (let s = 3 + (rnd() * 3 | 0); s > 0; s--) {
      const f = (1300 + 900 * rnd()) * k, m = 4 + (rnd() * 6 | 0);
      for (let i = 0; i < m; i++) { ev.push([u, f, (0.4 + 0.6 * Math.sin(3.14 * (i + 0.5) / m)) * (0.6 + 0.4 * rnd())]); u += 0.009 + 0.008 * rnd(); }
      u += 0.1 + 0.28 * rnd();
    }
    const b = band(v, noise(v, t, u - t), 'bandpass', 1700 * k, 2.4), a = amp(v, b);
    for (const e of ev) { b.frequency.setValueAtTime(e[1], e[0]); hit(a, e[0], e[2], 0.011); }
  });
  def('hiss', 0.1, (v, t, k) => {
    const d = 0.55 + 0.3 * rnd();
    line(amp(v, band(v, band(v, noise(v, t, d), 'highpass', 2600 * k, 0), 'lowpass', 7500, 0)), t, [[0, 0], [0.05, 1], [d * 0.5, 0.55], [d, 0]]);
  });
  def('screech', 0.11, (v, t, k) => {         // a short shriek that falls, with a wobble on it
    const d = 0.26, o = osc(v, 'sawtooth', 1500 * k, t, d, 780 * k), w = tie(v, osc(v, 'sine', 31, t, d), ctx.createGain());
    w.gain.value = 90; w.connect(o.frequency);
    hit(amp(v, band(v, o, 'bandpass', 1700 * k, 1.8, 1000 * k, t, d)), t, 1, 0.05, 0.012);
    hit(amp(v, band(v, noise(v, t, d), 'bandpass', 3000, 1)), t, 0.5, 0.04, 0.01);
  });
  def('chitter', 0.5, (v, t, k) => { ticks(v, t, 6 + (rnd() * 4 | 0), 0.03, 2300 * k, 7, 0.006, 0.25); ticks(v, t + 0.012, 5, 0.041, 3100 * k, 9, 0.005, 0.3); });
  def('thump', 0.45, (v, t, k) => {
    hit(amp(v, osc(v, 'sine', 100 * k, t, 0.5, 40 * k)), t, 1, 0.09, 0.004);
    hit(amp(v, band(v, noise(v, t, 0.2), 'lowpass', 350, 0)), t, 0.9, 0.035);
  });
  def('burst', 0.3, (v, t, k) => {            // wet: a splat that closes up, a low pop, and drips after
    hit(amp(v, band(v, noise(v, t, 0.55), 'lowpass', 2200 * k, 3, 260, t, 0.3)), t, 1, 0.1, 0.004);
    hit(amp(v, osc(v, 'sine', 170 * k, t, 0.26, 55)), t, 0.8, 0.05, 0.003);
    for (let i = 0, u = t + 0.09; i < 3; i++, u += 0.05 + 0.09 * rnd()) { const f = 420 + 500 * rnd(); hit(amp(v, osc(v, 'sine', f, u, 0.1, f * 1.7)), u, 0.25, 0.018, 0.003); }
  });
  def('spit', 0.2, (v, t, k) => {
    hit(amp(v, band(v, noise(v, t, 0.22), 'bandpass', 1100 * k, 1.4, 2900 * k, t, 0.1)), t, 1, 0.04, 0.004);
    hit(amp(v, osc(v, 'sine', 620 * k, t, 0.16, 260 * k)), t, 0.35, 0.03, 0.003);
  });
  def('squelch', 0.26, (v, t, k) => {         // a bug dies: two soft wet pops and a low one under them
    const b = band(v, noise(v, t, 0.4), 'lowpass', 1000 * k, 5), a = amp(v, b), f = b.frequency;
    f.setValueAtTime(1000 * k, t); f.exponentialRampToValueAtTime(380 * k, t + 0.07); f.exponentialRampToValueAtTime(800 * k, t + 0.13); f.exponentialRampToValueAtTime(240 * k, t + 0.3);
    hit(a, t, 1, 0.035, 0.004); hit(a, t + 0.11 + 0.04 * rnd(), 0.75, 0.05, 0.006);
    hit(amp(v, osc(v, 'sine', 210 * k, t, 0.2, 85 * k)), t, 0.6, 0.04, 0.003);
  });
  def('cut', 0.09, (v, t, k) => {             // the cutter: a grain of sizzle over a low burr. Called again and again, the grains run together.
    const d = 0.14;
    line(amp(v, band(v, noise(v, t, d), 'bandpass', (4200 + 2600 * rnd()) * k, 1.1)), t, [[0, 0], [0.012, 0.5 + 0.5 * rnd()], [0.08, 0.35 + 0.5 * rnd()], [d, 0]]);
    line(amp(v, band(v, osc(v, 'sawtooth', 118 * k, t, d), 'lowpass', 900, 0)), t, [[0, 0], [0.015, 0.3], [d, 0]]);
  }, 0.07);
  def('cutdone', 0.3, (v, t, k) => { hit(amp(v, osc(v, 'sine', 120 * k, t, 0.32, 50 * k)), t, 1, 0.06, 0.004); ticks(v, t + 0.03, 6, 0.05, 1500 * k, 1.2, 0.02, 0.5, true); });
  def('ping', 0.07, (v, t, k) => { hit(amp(v, osc(v, 'sine', 1180 * k, t, 0.09)), t, 1, 0.014, 0.002); hit(amp(v, osc(v, 'sine', 2360 * k, t, 0.05)), t, 0.2, 0.008, 0.002); }, 0.05);
  def('wave', 0.2, (v, t) => {                // a Deathmatch begins: three low saws a little out of tune, opening and closing, over a deep thud
    const d = 2.6, mix = ctx.createGain(); v.nodes.push(mix);
    for (const f of [55, 58.3, 82.4]) osc(v, 'sawtooth', f, t, d).connect(mix);
    const lp = band(v, mix, 'lowpass', 180, 2, 520, t, 1); lp.frequency.exponentialRampToValueAtTime(140, t + d);
    line(amp(v, lp), t, [[0, 0], [0.9, 0.33], [d, 0]]);
    hit(amp(v, osc(v, 'sine', 62, t, 0.75, 34)), t, 0.8, 0.14, 0.006);
  });
  // a frag (js/deathmatch.js): two bright notes
  def('clear', 0.09, (v, t) => { [523, 784].forEach((f, i) => hit(amp(v, osc(v, 'triangle', f, t + i * 0.13, 0.6)), t + i * 0.13, 1, 0.11, 0.008)); });
  // a timed power-up is back (js/powerups.js), or, higher, taken: a low swell under three quick rising notes
  def('power', 0.1, (v, t, k) => {
    line(amp(v, band(v, osc(v, 'sawtooth', 98 * k, t, 0.7, 196 * k), 'lowpass', 700, 2)), t, [[0, 0], [0.3, 0.5], [0.7, 0]]);
    [392, 587, 880].forEach((f, i) => hit(amp(v, osc(v, 'triangle', f * k, t + 0.12 + i * 0.09, i < 2 ? 0.3 : 0.9)), t + 0.12 + i * 0.09, 1, i < 2 ? 0.06 : 0.2, 0.006));
  });
  def('win', 0.1, (v, t) => { [523, 659, 784, 1047].forEach((f, i) => hit(amp(v, osc(v, 'triangle', f, t + i * 0.13, i < 3 ? 0.5 : 1.6)), t + i * 0.13, 1, i < 3 ? 0.09 : 0.3, 0.008)); });
  def('lose', 0.1, (v, t) => {
    [392, 311, 233, 155].forEach((f, i) => hit(amp(v, band(v, osc(v, 'sawtooth', f, t + i * 0.24, i < 3 ? 0.55 : 1.8), 'lowpass', 900, 0)), t + i * 0.24, 1, i < 3 ? 0.1 : 0.35, 0.01));
    hit(amp(v, osc(v, 'sine', 70, t + 0.72, 0.9, 36)), t + 0.72, 1, 0.16, 0.006);
  });
  // the night's own
  def('creak', 0.14, (v, t, k) => {           // timber: a low saw through a narrow band that slides, swelling twice
    const d = 0.7 + 0.8 * rnd(), f = (60 + 50 * rnd()) * k;
    line(amp(v, band(v, osc(v, 'sawtooth', f, t, d, f * (0.75 + 0.6 * rnd())), 'bandpass', 380 + 300 * rnd(), 5, 600 + 300 * rnd(), t, d)), t, [[0, 0], [d * 0.3, 1], [d * 0.6, 0.4], [d * 0.75, 0.9], [d, 0]]);
  });
  def('swish', 0.12, (v, t, k) => {           // a punch through the air: a breath of hiss whose band sweeps down
    line(amp(v, band(v, noise(v, t, 0.16), 'bandpass', 2400 * k, 1.3, 700 * k, t, 0.14)), t, [[0, 0], [0.04, 1], [0.16, 0]]);
  });
  def('punch', 0.42, (v, t, k) => {           // a fist on a shell: a hard crack, a dull thud under it, and the shell giving a little
    hit(amp(v, band(v, noise(v, t, 0.06), 'bandpass', 2600 * k, 1.2)), t, 1, 0.012, 0.001);
    hit(amp(v, osc(v, 'sine', 150 * k, t, 0.2, 55 * k)), t, 1, 0.045, 0.002);
    hit(amp(v, band(v, noise(v, t + 0.01, 0.12), 'lowpass', 900 * k, 4, 300 * k, t + 0.01, 0.1)), t + 0.01, 0.5, 0.03, 0.003);
  });
  def('tick', 0.3, (v, t, k) => {             // a hit on a shell: a hard little knock
    hit(amp(v, band(v, noise(v, t, 0.04), 'bandpass', 3300 * k, 2.5)), t, 1, 0.009, 0.001);
    hit(amp(v, osc(v, 'sine', 520 * k, t, 0.06, 300 * k)), t, 0.5, 0.018, 0.001);
  }, 0.05);
  def('head', 0.2, (v, t, k) => {             // his shot in an exterminator's head (js/kills.js): a hard bright knock, like a knuckle on the hat, ringing on
    hit(amp(v, osc(v, 'triangle', 1760 * k, t, 0.13, 1500 * k)), t, 1, 0.045, 0.001);
    hit(amp(v, osc(v, 'sine', 2640 * k, t, 0.1)), t, 0.4, 0.03, 0.001);
  }, 0.09);
  def('sweet', 0.12, (v, t, k) => {           // a sweet shot (js/shots.js): a quick bright rise of three, a shimmer over the last (k: higher for a bigger one)
    [1047, 1319, 1568].forEach((f, i) => hit(amp(v, osc(v, 'triangle', f * k, t + i * 0.06, i < 2 ? 0.2 : 0.7)), t + i * 0.06, 1, i < 2 ? 0.05 : 0.22, 0.004));
    hit(amp(v, osc(v, 'sine', 3136 * k, t + 0.12, 0.5)), t + 0.12, 0.3, 0.16, 0.004);
  });
  def('crunch', 0.42, (v, t, k) => {          // a shell giving way: a burst of cracks over a dull crush, and a wet give after
    ticks(v, t, 7, 0.011, 2600 * k, 2.2, 0.007, 0.6, true);
    hit(amp(v, band(v, noise(v, t, 0.18), 'lowpass', 1100 * k, 3, 260 * k, t, 0.15)), t, 0.8, 0.04, 0.002);
    hit(amp(v, osc(v, 'sine', 170 * k, t, 0.16, 60 * k)), t, 0.7, 0.04, 0.002);
  });
  def('eaten', 0.55, (v, t, k) => {           // being eaten, heard from inside (the death beat, js/death.js): wet chews with a low squelch under each, a rasp of mandibles between
    for (let i = 0, u = t + 0.04; i < 5; i++, u += 0.27 + 0.07 * rnd()) {
      const f = (700 - i * 60) * k;
      hit(amp(v, band(v, noise(v, u, 0.3), 'lowpass', f, 4, 180 * k, u, 0.22)), u, 0.9 - i * 0.07, 0.07, 0.012);          // the wet close of the jaws
      hit(amp(v, osc(v, 'sine', (120 - i * 8) * k, u, 0.25, 48 * k)), u, 0.7, 0.07, 0.01);                                    // the weight behind it
      ticks(v, u + 0.05, 4 + (rnd() * 3 | 0), 0.02, 1700 * k, 2.4, 0.009, 0.5, true);                                          // small wet clicks, a shell in the teeth
      if (i % 2) hit(amp(v, band(v, noise(v, u + 0.1, 0.12), 'bandpass', 2400 * k, 3)), u + 0.1, 0.35, 0.03, 0.01);           // the mandibles' rasp
    }
    line(amp(v, band(v, noise(v, t, 1.7), 'lowpass', 260 * k, 1)), t, [[0, 0], [0.2, 0.5], [1.4, 0.4], [1.7, 0]]);        // the slow low gurgle all through
  }, 1.5);
  def('pin', 0.36, (v, t, k) => {             // the Pin Rifle: a spring's whack, the barrel's ring, and the pin whining away
    hit(amp(v, band(v, noise(v, t, 0.08), 'bandpass', 1500 * k, 1.4)), t, 1, 0.014, 0.001);
    hit(amp(v, osc(v, 'sine', 95 * k, t, 0.15, 45 * k)), t, 0.9, 0.035, 0.002);
    hit(amp(v, osc(v, 'triangle', 2450 * k, t, 0.25)), t, 0.18, 0.07, 0.002);
    line(amp(v, osc(v, 'sine', 3600 * k, t + 0.01, 0.2, 1900 * k)), t + 0.01, [[0, 0], [0.02, 0.12], [0.2, 0]]);
  });
  def('bolt', 0.26, (v, t, k) => {            // the bolt worked: back with a clack, a slide of metal, forward with a higher one
    ticks(v, t, 2, 0.014, 1700 * k, 5, 0.006, 0.2);
    line(amp(v, band(v, noise(v, t + 0.03, 0.12), 'bandpass', 4200 * k, 1.5)), t + 0.03, [[0, 0], [0.04, 0.12], [0.12, 0]]);
    ticks(v, t + 0.17, 2, 0.012, 2300 * k, 5, 0.006, 0.2);
  });
  def('saltgun', 0.34, (v, t, k) => {         // the Salt Rifle (js/saltrifle.js): a pop down a copper pipe, the pipe's ring, the salt hissing away
    hit(amp(v, band(v, noise(v, t, 0.12), 'lowpass', 1400 * k, 2, 300 * k, t, 0.1)), t, 1, 0.025, 0.002);
    hit(amp(v, band(v, noise(v, t, 0.3), 'bandpass', 720 * k, 14)), t, 0.6, 0.06, 0.002);
    line(amp(v, band(v, noise(v, t + 0.01, 0.2), 'highpass', 5200 * k, 0)), t + 0.01, [[0, 0], [0.02, 0.35], [0.2, 0]]);
  });
  def('swat', 0.5, (v, t, k) => {             // the Flyswatter (js/swatter.js): a flat slap, over at once, a soft thud under it, the plastic's rattle
    hit(amp(v, band(v, noise(v, t, 0.08), 'bandpass', 1300 * k, 0.6)), t, 1, 0.014, 0.001);
    hit(amp(v, band(v, noise(v, t, 0.05), 'highpass', 3500 * k, 0)), t, 0.5, 0.008, 0.001);
    hit(amp(v, osc(v, 'sine', 190 * k, t, 0.14, 70 * k)), t, 0.7, 0.03, 0.002);
    ticks(v, t + 0.02, 3, 0.018, 2600 * k, 4, 0.005, 0.3, true);
  });
  def('throb', 0.5, (v, t, k) => {            // a nest: a wet swell as the sac draws in and lets go, a soft low pulse under it, a bubble or two after
    const b = band(v, noise(v, t, 1.0), 'lowpass', 260 * k, 6), f = b.frequency;
    f.setValueAtTime(260 * k, t); f.exponentialRampToValueAtTime(720 * k, t + 0.35); f.exponentialRampToValueAtTime(200 * k, t + 0.95);
    line(amp(v, b), t, [[0, 0], [0.3, 0.8], [0.45, 0.55], [0.95, 0]]);
    line(amp(v, osc(v, 'sine', 55 * k, t, 0.9, 42 * k)), t, [[0, 0], [0.28, 0.9], [0.9, 0]]);
    for (let i = 0; i < 2; i++) { const u = t + 0.45 + 0.3 * rnd(), q = (480 + 420 * rnd()) * k; hit(amp(v, osc(v, 'sine', q, u, 0.07, q * 1.8)), u, 0.25, 0.012, 0.002); }
  });
  def('step', 0.16, (v, t, k) => {            // his own footfall: a soft boot on the floor, a dull tap with a little grit in it
    hit(amp(v, osc(v, 'sine', 95 * k, t, 0.09, 60 * k)), t, 0.8, 0.02, 0.003);
    hit(amp(v, band(v, noise(v, t, 0.06), 'lowpass', 900 * k, 0)), t, 0.6, 0.012);
  }, 0.08);
  def('claw', 0.3, (v, t, k) => {            // a big bug's footfall, or the cat's (js/prowler.js, js/cat.js): the click of claws and the weight behind it
    hit(amp(v, band(v, noise(v, t, 0.03), 'bandpass', 2300 * k, 2.2)), t, 0.7, 0.007, 0.001);
    hit(amp(v, band(v, noise(v, t + 0.03, 0.03), 'bandpass', 1700 * k, 2)), t + 0.03, 0.4, 0.006, 0.001);
    hit(amp(v, osc(v, 'sine', 120 * k, t, 0.1, 70 * k)), t, 0.7, 0.024, 0.003);
  }, 0.03);
  // the cat (js/cat.js): her breathing asleep, a purr that comes and goes with it; her voice (k: 0.6 a growl, 1.4 a chirp); the bell on her collar
  def('purr', 0.3, (v, t, k) => {
    for (const [u, d, f] of [[0, 1.3, 27], [1.5, 1.5, 23]]) {
      const g = tie(v, band(v, osc(v, 'sawtooth', f * k, t + u, d), 'lowpass', 420, 1), ctx.createGain());
      line(amp(v, g), t + u, [[0, 0], [0.35, 1], [d - 0.4, 0.8], [d, 0]]);
    }
  }, 1);
  def('mrow', 0.2, (v, t, k) => {
    const d = 0.62 / Math.sqrt(k), o = band(v, osc(v, 'sawtooth', 430 * k, t, d, 300 * k), 'bandpass', 1050 * k, 2.4);
    line(amp(v, o), t, [[0, 0], [0.08, 0.7], [d * 0.45, 1], [d, 0]]);
    line(amp(v, band(v, noise(v, t, d), 'bandpass', 1900 * k, 2)), t, [[0, 0], [0.1, 0.12], [d, 0]]);
  }, 0.15);
  def('bell', 0.12, (v, t, k) => {
    for (const [u, lv] of [[0, 1], [0.07, 0.6]]) for (const f of [2750, 4120, 5630]) hit(amp(v, osc(v, 'sine', f * k, t + u, 0.25)), t + u, 0.4 * lv, 0.06, 0.001);
  }, 0.09);
  def('crumbs', 0.3, (v, t, k) => {          // his boots on crumbs (js/loud.js): three or four dry little breaks
    ticks(v, t, 5, 0.018, 3400 * k, 1.6, 0.005, 0.7, true); ticks(v, t + 0.02, 3, 0.03, 1500 * k, 1.4, 0.009, 0.6, true);
  }, 0.08);
  def('pant', 0.2, (v, t, k) => {             // out of breath: a rough breath in and a shorter one out
    line(amp(v, band(v, noise(v, t, 0.22), 'bandpass', 1500 * k, 1.1, 2100 * k, t, 0.2)), t, [[0, 0], [0.08, 0.9], [0.2, 0]]);
    line(amp(v, band(v, noise(v, t + 0.24, 0.18), 'bandpass', 1100 * k, 0.9, 700 * k, t + 0.24, 0.16)), t + 0.24, [[0, 0], [0.04, 1], [0.17, 0]]);
  }, 0.3);
  def('breath', 0.12, (v, t, k) => {          // hiding: a breath held low, in and slowly out
    line(amp(v, band(v, noise(v, t, 0.5), 'bandpass', 700 * k, 0.8)), t, [[0, 0], [0.2, 0.7], [0.45, 0]]);
    line(amp(v, band(v, noise(v, t + 0.6, 0.8), 'bandpass', 500 * k, 0.7, 380 * k, t + 0.6, 0.8)), t + 0.6, [[0, 0], [0.15, 0.6], [0.75, 0]]);
  }, 0.8);
  def('sting', 0.16, (v, t, k) => {           // the stalker has noticed something: a short cold note, two tones a tritone apart, falling away
    hit(amp(v, osc(v, 'sawtooth', 311 * k, t, 0.7, 296 * k)), t, 0.5, 0.2, 0.01);
    hit(amp(v, osc(v, 'sine', 440 * k, t, 0.7, 430 * k)), t, 0.8, 0.22, 0.01);
    hit(amp(v, band(v, noise(v, t, 0.2), 'highpass', 5000, 0)), t, 0.25, 0.03);
  }, 0.5);
  def('clink', 0.2, (v, t, k) => {            // a bottle cap landing: a bright metal tick that rings and skips twice
    for (const [u, lv] of [[0, 1], [0.11, 0.55], [0.19, 0.3]]) { hit(amp(v, osc(v, 'sine', 3900 * k, t + u, 0.12)), t + u, 0.5 * lv, 0.022, 0.001); hit(amp(v, osc(v, 'sine', 6150 * k, t + u, 0.08)), t + u, 0.3 * lv, 0.012, 0.001); }
  }, 0.1);
  def('clank', 0.2, (v, t, k) => {            // a pan, a tin or cutlery knocked: a dull metal knock with a short ring
    hit(amp(v, band(v, noise(v, t, 0.05), 'bandpass', 2100 * k, 3)), t, 1, 0.012, 0.001);
    hit(amp(v, osc(v, 'triangle', 620 * k, t, 0.3)), t, 0.5, 0.07, 0.002); hit(amp(v, osc(v, 'sine', 1490 * k, t, 0.25)), t, 0.3, 0.05, 0.002);
  }, 0.12);
  def('crinkle', 0.2, (v, t, k) => {          // a bag of chips, paper, a cereal box: a dry crackle
    ticks(v, t, 9, 0.022, 5200 * k, 1.2, 0.004, 0.8, true);
  }, 0.12);
  def('click', 0.3, (v, t, k) => {            // the trigger pulled on nothing: a dry double click
    ticks(v, t, 2, 0.05, 2600 * k, 6, 0.004, 0.4);
  });
  def('ammo', 0.22, (v, t, k) => {            // a pack taken: a clack, and a short rising note
    ticks(v, t, 1, 0.01, 1900 * k, 4, 0.005, 0.7);
    hit(amp(v, osc(v, 'triangle', 620 * k, t + 0.04, 0.16, 940 * k)), t + 0.04, 0.5, 0.05, 0.004);
  });
  def('duster', 0.16, (v, t, k) => {          // the Canned Air (js/canair.js): a grain of cold, thin hiss. Called again and again while it sprays, the grains run together.
    const d = 0.2;
    line(amp(v, band(v, band(v, noise(v, t, d), 'highpass', 3200 * k, 0.5), 'lowpass', 9500, 0)), t, [[0, 0], [0.03, 0.8 + 0.2 * rnd()], [0.14, 0.55 + 0.3 * rnd()], [d, 0]]);
  }, 0.1);
  def('shatter', 0.4, (v, t, k) => {          // a frozen bug broken (js/canair.js): a sharp crack, bright glassy pings, and bits of ice tinkling down after
    hit(amp(v, band(v, noise(v, t, 0.08), 'highpass', 2500 * k, 0.7)), t, 1, 0.02, 0.001);
    for (let i = 0; i < 5; i++) { const u = t + 0.02 * i + 0.03 * rnd(), f = (2800 + 3200 * rnd()) * k; hit(amp(v, osc(v, 'sine', f, u, 0.15)), u, 0.35, 0.03, 0.001); }
    ticks(v, t + 0.08, 8, 0.03, 6000 * k, 3, 0.004, 0.6, true);
  });
  def('launch', 0.4, (v, t, k) => {           // a bottle rocket going off: a fizz of the fuse catching, a whoosh, and the whistle climbing away
    hit(amp(v, band(v, noise(v, t, 0.12), 'highpass', 3500 * k, 0.7)), t, 0.5, 0.05, 0.003);
    line(amp(v, band(v, noise(v, t + 0.04, 0.9), 'bandpass', 900 * k, 0.8, 2600 * k, t + 0.04, 0.8)), t + 0.04, [[0, 0], [0.05, 0.9], [0.3, 0.45], [0.85, 0]]);
    line(amp(v, osc(v, 'sine', 1400 * k, t + 0.08, 1.0, 3200 * k)), t + 0.08, [[0, 0], [0.1, 0.2], [0.7, 0.12], [1.0, 0]]);
  });
  def('bang', 0.9, (v, t, k) => {             // the blast: a crack, a deep thud that rolls on, and bits pattering down after
    hit(amp(v, band(v, noise(v, t, 0.15), 'highpass', 1800 * k, 0.6)), t, 1, 0.03, 0.001);
    hit(amp(v, osc(v, 'sine', 70 * k, t, 0.9, 28 * k)), t, 1, 0.3, 0.003);
    line(amp(v, band(v, noise(v, t, 1.4), 'lowpass', 420 * k, 0.8, 120 * k, t, 1.2)), t, [[0, 0], [0.01, 1], [0.25, 0.5], [1.3, 0]]);
    for (let i = 0; i < 5; i++) { const u = t + 0.25 + 0.6 * rnd(), f = (1200 + 1600 * rnd()) * k; hit(amp(v, band(v, noise(v, u, 0.04), 'bandpass', f, 3)), u, 0.15, 0.012, 0.002); }
  });
  def('fizz', 0.22, (v, t, k) => {            // a lit fuse (js/cherry.js): a short spit of hiss with sparks crackling in it; asked for again and again, higher each time
    const d = 0.26;
    line(amp(v, band(v, noise(v, t, d), 'highpass', 4200 * k, 0.7)), t, [[0, 0], [0.02, 0.8], [d - 0.06, 0.6], [d, 0]]);
    ticks(v, t, 7, 0.034, 6500 * k, 3, 0.004, 0.7);
  }, 0.1);
  def('crack', 0.8, (v, t, k) => {            // a cherry bomb going off: a hard bright crack, a short thump under it, and its slap coming back off the walls
    hit(amp(v, band(v, noise(v, t, 0.1), 'highpass', 2600 * k, 0.6)), t, 1, 0.018, 0.001);
    hit(amp(v, osc(v, 'sine', 150 * k, t, 0.3, 55 * k)), t, 0.9, 0.08, 0.002);
    line(amp(v, band(v, noise(v, t, 0.6), 'lowpass', 900 * k, 0.8, 300 * k, t, 0.5)), t, [[0, 0], [0.005, 0.8], [0.12, 0.3], [0.5, 0]]);
    hit(amp(v, band(v, noise(v, t + 0.09, 0.08), 'bandpass', 1800 * k, 1.2)), t + 0.09, 0.3, 0.03, 0.002);
  });
  hdef('vacuum', 0.12, (v, t, d, k) => {      // the Hand Vac (js/vacuum.js) running: a motor's whine over a rush of air, steady while the trigger is held
    const saw = osc(v, 'sawtooth', 620 * k, t, d), bp = band(v, saw, 'bandpass', 1300 * k, 2), sine = osc(v, 'sine', 1860 * k, t, d);
    const air = band(v, noise(v, t, d), 'bandpass', 2200 * k, 0.7);
    amp(v, bp).value = 0.6; amp(v, sine).value = 0.25; amp(v, air).value = 0.7;
    return [[saw.frequency, 620], [bp.frequency, 1300], [sine.frequency, 1860], [air.frequency, 2200]];
  }, { up: 0.05, from: 0.4, spin: 0.15, down: 0.12, to: 0.45 });
  def('fog', 0.14, (v, t, k) => {             // a fogger going (js/bugbomb.js): a steady jet of hiss with a breathy body, each stretch running into the next
    const d = 1.15;
    line(amp(v, band(v, band(v, noise(v, t, d), 'highpass', 1800 * k, 0), 'lowpass', 6500 * k, 0)), t, [[0, 0], [0.15, 1], [d - 0.2, 0.9], [d, 0]]);
    line(amp(v, band(v, noise(v, t, d), 'bandpass', 700 * k, 1.5)), t, [[0, 0], [0.2, 0.25], [d - 0.2, 0.2], [d, 0]]);
  }, 0.3);
  def('cough', 0.3, (v, t, k) => {            // his cough in the fog (js/bugbomb.js): two rough barks of breath, the second softer
    for (const [u, g] of [[0, 1], [0.24, 0.65]]) {
      line(amp(v, band(v, noise(v, t + u, 0.2), 'bandpass', 520 * k, 1.4)), t + u, [[0, 0], [0.015, g], [0.08, g * 0.5], [0.2, 0]]);
      hit(amp(v, band(v, osc(v, 'sawtooth', 140 * k, t + u, 0.12, 110 * k), 'lowpass', 600, 0)), t + u, 0.3 * g, 0.04, 0.005);
    }
  }, 0.3);
  def('sizzle', 0.12, (v, t, k) => {          // something burning under the magnifying glass (js/glass.js): a soft hiss with crackles in it
    const d = 0.3;
    line(amp(v, band(v, noise(v, t, d), 'bandpass', (5200 + 1800 * rnd()) * k, 0.9)), t, [[0, 0], [0.03, 0.6], [d - 0.05, 0.45], [d, 0]]);
    ticks(v, t + 0.02, 3 + (rnd() * 3 | 0), 0.06, 3000 * k, 4, 0.004, 0.7);
  }, 0.12);
  def('knock', 0.4, (v, t, k) => {            // knuckles on a wall with nothing behind it worth the name: two short dull knocks
    for (const u of [t, t + 0.16]) { hit(amp(v, osc(v, 'sine', 210 * k, u, 0.12, 150 * k)), u, 1, 0.025, 0.002); hit(amp(v, band(v, noise(v, u, 0.05), 'bandpass', 900 * k, 1)), u, 0.5, 0.012, 0.001); }
  });
  def('hollow', 0.5, (v, t, k) => {           // the same on a wall with a space behind it: lower, and each knock rings on in the box behind
    for (const u of [t, t + 0.18]) {
      hit(amp(v, osc(v, 'sine', 120 * k, u, 0.5, 104 * k)), u, 1, 0.12, 0.002);
      hit(amp(v, band(v, osc(v, 'triangle', 340 * k, u, 0.4), 'bandpass', 340 * k, 8)), u, 0.35, 0.09, 0.002);
      hit(amp(v, band(v, noise(v, u, 0.05), 'bandpass', 700 * k, 1)), u, 0.4, 0.012, 0.001);
    }
  });
  def('rattle', 0.25, (v, t, k) => {          // small hard things knocked about in a box: a scatter of bright ticks dying away
    ticks(v, t, 9 + (rnd() * 5 | 0), 0.038, 3300 * k, 5, 0.006, 0.6, true);
  });
  def('scrape', 0.35, (v, t, k) => {          // something heavy dragged over the floor: a low rasp that judders, with a groan in it
    const d = 1.1, b = band(v, noise(v, t, d), 'bandpass', 420 * k, 2.2, 300 * k, t, d), a = amp(v, b);
    let u = t; a.setValueAtTime(0, t);
    while (u < t + d - 0.05) { a.linearRampToValueAtTime(0.5 + 0.5 * rnd(), u + 0.02); a.linearRampToValueAtTime(0.15 + 0.2 * rnd(), u + 0.06); u += 0.05 + 0.05 * rnd(); }
    a.linearRampToValueAtTime(0, t + d);
    line(amp(v, band(v, osc(v, 'sawtooth', 70 * k, t, d, 58 * k), 'lowpass', 300, 3)), t, [[0, 0], [0.2, 0.3], [0.9, 0.25], [d, 0]]);
  });
  def('grind', 0.35, (v, t, k) => {           // brick worked loose from brick: gritty, in short pulls, and the knock of it coming free
    for (let i = 0; i < 3; i++) { const u = t + i * 0.2; line(amp(v, band(v, noise(v, u, 0.16), 'bandpass', 1600 * k, 1.4)), u, [[0, 0], [0.04, 0.7], [0.15, 0]]); }
    const u = t + 0.68; hit(amp(v, osc(v, 'sine', 160 * k, u, 0.15, 90 * k)), u, 0.9, 0.04, 0.002); hit(amp(v, band(v, noise(v, u, 0.06), 'bandpass', 1100 * k, 1)), u, 0.5, 0.015, 0.001);
  });
  def('prise', 0.3, (v, t, k) => {            // a board prised up: a creak that climbs, and a nail letting go with a squeal and a tick
    line(amp(v, band(v, osc(v, 'sawtooth', 95 * k, t, 0.45, 140 * k), 'bandpass', 600 * k, 4)), t, [[0, 0], [0.15, 0.7], [0.45, 0]]);
    const u = t + 0.38; hit(amp(v, osc(v, 'sine', 1900 * k, u, 0.12, 1300 * k)), u, 0.25, 0.04, 0.003); ticks(v, u + 0.1, 1, 0.01, 2800 * k, 4, 0.006, 0);
  });
  def('secret', 0.22, (v, t, k) => {          // a secret found: three notes climbing, and a soft shimmer over them
    [523, 659, 988].forEach((f, i) => { const u = t + i * 0.11; hit(amp(v, osc(v, 'triangle', f * k, u, 0.9)), u, 0.55, 0.3, 0.005); });
    line(amp(v, band(v, noise(v, t + 0.2, 0.9), 'highpass', 6000, 0.7)), t + 0.2, [[0, 0], [0.2, 0.12], [0.9, 0]]);
  });
  def('poison', 0.2, (v, t) => {              // a jar of bug poison: three glugs, then a sour chord that swells and sinks
    for (let i = 0; i < 3; i++) { const u = t + i * 0.13, f = 300 + 70 * i; hit(amp(v, osc(v, 'sine', f, u, 0.12, f * 1.9)), u, 0.6, 0.03, 0.004); }
    for (const f of [110, 155.6, 233]) line(amp(v, band(v, osc(v, 'sawtooth', f, t + 0.3, 1.4, f * 0.94), 'lowpass', 700, 2)), t + 0.3, [[0, 0], [0.25, 0.32], [1.4, 0]]);
  });
  def('drip', 0.07, (v, t, k) => {            // a drop, and its echo
    const f = (900 + 500 * rnd()) * k;
    hit(amp(v, osc(v, 'sine', f, t, 0.1, f * 1.9)), t, 1, 0.016, 0.002);
    hit(amp(v, osc(v, 'sine', f * 0.8, t + 0.16, 0.1, f * 1.4)), t + 0.16, 0.3, 0.016, 0.002);
  });
  def('clock', 0.3, (v, t, k) => ticks(v, t, 1, 0.01, 1900 * k, 6, 0.011, 0));
  def('stick', 0.3, (v, t, k) => {            // caught fast in glue: a wet tacky pull, and legs ticking at it
    line(amp(v, band(v, noise(v, t, 0.35), 'bandpass', 700 * k, 3, 300 * k, t, 0.35)), t, [[0, 0], [0.03, 1], [0.35, 0]]);
    ticks(v, t + 0.1, 5, 0.05, 3000 * k, 4, 0.006, 0.4);
  });
  def('zap', 0.3, (v, t, k) => {              // a bug in the zapper: a fat crackle over the grid's buzz, snapping off
    const d = 0.22 + 0.15 * rnd();
    line(amp(v, band(v, noise(v, t, d), 'highpass', 1800 * k, 1)), t, [[0, 0], [0.005, 1], [d * 0.5, 0.7], [d, 0]]);
    line(amp(v, band(v, osc(v, 'sawtooth', 120 * k, t, d), 'lowpass', 1500, 4)), t, [[0, 0], [0.01, 0.6], [d, 0]]);
    ticks(v, t, 8, d / 8, 5000 * k, 2, 0.004, 0.6);
  });
  def('spark', 0.3, (v, t, k) => {            // a frayed wire arcing: a few hard snaps close together, with a hum under them
    ticks(v, t, 3 + (rnd() * 4 | 0), 0.025, 3800 * k, 1.2, 0.006, 0.7);
    hit(amp(v, band(v, osc(v, 'sawtooth', 60 * k, t, 0.12), 'lowpass', 900, 3)), t, 0.4, 0.04, 0.002);
  });
  // the house's own (a level's `sounds`)
  def('furnace', 0.3, (v, t, k) => {         // the furnace lighting: a soft whump as the gas catches, then its roar and the blower's air, steady a while, dying away
    const d = 4.3;
    hit(amp(v, osc(v, 'sine', 55 * k, t, 0.6, 34 * k)), t, 1, 0.12, 0.01);
    line(amp(v, band(v, noise(v, t, d), 'lowpass', 160 * k, 3)), t, [[0, 0], [0.4, 0.9], [1.4, 0.7], [d - 1.2, 0.7], [d, 0]]);
    line(amp(v, band(v, noise(v, t, d), 'bandpass', 900 * k, 1.5)), t, [[0, 0], [0.5, 0.12], [d - 1.2, 0.1], [d, 0]]);
  });
  def('duct', 0.25, (v, t, k) => {            // sheet metal warming or cooling: a few sharp ticks that ring a little, unevenly apart
    for (let i = 0, n = 2 + (rnd() * 4 | 0), u = t; i < n; i++, u += 0.08 + 0.5 * rnd()) hit(amp(v, band(v, noise(v, u, 0.12), 'bandpass', (2200 + 1400 * rnd()) * k, 25)), u, 1, 0.025, 0.001);
  });
  def('moan', 0.12, (v, t, k) => {            // wind in the slats of the gable vent: a breathy hollow note that swells, bends and sinks away
    const d = 2.8 + 1.4 * rnd(), f = (260 + 120 * rnd()) * k, b = tie(v, noise(v, t, d), ctx.createBiquadFilter());
    b.type = 'bandpass'; b.Q.value = 14; b.frequency.setValueAtTime(f, t); b.frequency.linearRampToValueAtTime(f * 1.35, t + d * 0.4); b.frequency.linearRampToValueAtTime(f * 0.8, t + d);
    line(amp(v, b), t, [[0, 0], [d * 0.35, 1], [d * 0.55, 0.6], [d * 0.7, 0.85], [d, 0]]);
    line(amp(v, band(v, noise(v, t, d), 'lowpass', 300, 0)), t, [[0, 0], [d * 0.4, 0.25], [d, 0]]);
  });
  def('pipes', 0.3, (v, t, k) => {            // water hammer: a few dull knocks in the pipes, each ringing low, the later ones softer
    for (let i = 0, n = 2 + (rnd() * 3 | 0), u = t; i < n; i++, u += 0.16 + 0.35 * rnd()) {
      const f = (150 + 60 * rnd()) * k, s = 1 - 0.5 * i / n;
      hit(amp(v, osc(v, 'triangle', f, u, 0.5, f * 0.9)), u, s, 0.09, 0.002); hit(amp(v, band(v, noise(v, u, 0.06), 'bandpass', 700 * k, 2)), u, s * 0.6, 0.012);
    }
  });
  def('shift', 0.3, (v, t, k) => {            // something heavy shifting up there: a soft low thud, a slide, and a second thud
    const thud = (u, s) => { hit(amp(v, osc(v, 'sine', 48 * k, u, 0.5, 30 * k)), u, s, 0.1, 0.008); hit(amp(v, band(v, noise(v, u, 0.15), 'lowpass', 300, 0)), u, s * 0.5, 0.04); };
    const d = 0.5 + 0.4 * rnd();
    thud(t, 1); line(amp(v, band(v, noise(v, t + 0.12, d), 'bandpass', 500 * k, 2)), t + 0.12, [[0, 0], [0.1, 0.25], [d - 0.1, 0.2], [d, 0]]); thud(t + 0.15 + d, 0.6);
  });
  def('heart', 0.3, (v, t, k) => {            // lub-dub: two low thumps, closer together the faster it goes, each with an octave over it for small speakers
    [[0, 1, 66], [0.21 / k, 0.75, 58]].forEach(b => {
      hit(amp(v, osc(v, 'sine', b[2], t + b[0], 0.3, b[2] * 0.6)), t + b[0], b[1], 0.05, 0.006);
      hit(amp(v, osc(v, 'sine', b[2] * 2, t + b[0], 0.2, b[2] * 1.3)), t + b[0], b[1] * 0.3, 0.03, 0.006);
    });
  });
  def('hum', 0.022, (v, t) => {               // mains hum: one stretch of it; the next starts as this one fades, in step with it
    const mix = ctx.createGain(); v.nodes.push(mix);
    [[60, 0.5], [120, 0.3], [180, 0.14]].forEach(h => { const g = tie(v, osc(v, 'sine', h[0], t, 4.2), ctx.createGain()); g.gain.value = h[1]; g.connect(mix); });
    line(amp(v, mix), t, [[0, 0], [0.6, 1], [3.6, 1], [4.2, 0]]);
  });

  // a piano string struck at f Hz: a few partials, each dying away (the low notes ring longest), and the felt thump of the hammer
  function struck(v, t, f) {
    const ring = clamp(0.5 + 200 / f, 0.6, 3.5);
    [[1, 1, 1], [2, 0.5, 0.7], [3, 0.25, 0.5], [4, 0.12, 0.35], [5, 0.06, 0.3]].forEach(h => {
      const hf = f * h[0] * Math.sqrt(1 + 0.0002 * h[0] * h[0]);         // a stiff string's overtones sit a little sharp
      if (hf < 9000) hit(amp(v, osc(v, 'sine', hf, t, ring * h[2] * 2.2)), t, h[1], ring * h[2] * 0.55, 0.003);
    });
    hit(amp(v, band(v, noise(v, t, 0.08), 'bandpass', clamp(f * 3, 300, 5000), 1.2)), t, 0.18, 0.015);
  }

  // play a named sound at a level and a pitch. pan and lp place it; low and when as for voice().
  function play(name, lvl, k, pan, lp, low, when, pos) {
    const m = N[name], c = m && lvl > 0.003 && audio();
    if (!c || c.currentTime - m.at < m.gap) return;
    const v = voice(low, pan, lp, when, pos); if (!v) return;
    m.at = c.currentTime; v.in.gain.value = Math.min(lvl, 1) * m.lvl;
    try { m.make(v, v.t, clamp(k || 1, 0.5, 2)); } catch (e) { free(v); oops('sound ' + name, e); }
  }
  // keep a held sound going (lvl above 0: its level and pitch glide to these) or let it go (lvl 0): one voice for as long as it is
  // asked for, never one stretch after another (those stuttered where they met). Asked for again while it winds down, it picks up
  // again from where it is. Not asked for within A.lease seconds, it lets itself go.
  function hold(name, lvl, k) {
    const m = HELD[name]; if (!m) return;
    const c = audio(); let h = holding[name];
    if (!c) return;          // (nothing to play through just now: what is playing is kept, the AudioContext asleep with it, and picked up when it wakes)
    if (h && (voices.indexOf(h.v) < 0 || h.v.end - c.currentTime < 0.06)) h = holding[name] = null;      // it has run out (or is about to), or the AudioContext is a new one
    if (!(lvl > 0.003)) { if (h && !h.off) { h.off = true; steer(h, c.currentTime, c.currentTime); } return; }
    k = clamp(k || 1, 0.5, 2);
    if (h) { h.lvl = Math.min(lvl, 1) * m.lvl; h.k = k; h.off = false; steer(h, c.currentTime, c.currentTime + A.lease); return; }
    const v = voice(false); if (!v) return;
    v.src = []; v.in.gain.value = 0;
    const S0 = m.shape, t = v.t;
    let hz;
    try { hz = m.make(v, t, A.lease + S0.down * 6, k * S0.from); } catch (e) { free(v); oops('sound ' + name, e); return; }
    holding[name] = h = { m, v, hz, lvl: Math.min(lvl, 1) * m.lvl, k, off: false };
    steer(h, t, t + A.lease, true);
  }
  // a held sound from `now`: its level and pitch gliding to h.lvl and h.k; from `off` winding down, its sources stopping once it has
  // died away. Each call puts off what the last one set for later (fresh: there is nothing yet to put off).
  function steer(h, now, off, fresh) {
    const S0 = h.m.shape, g = h.v.in.gain, end = off + S0.down * 6;
    if (!fresh) g.cancelScheduledValues(now);
    if (off > now) g.setTargetAtTime(h.lvl, now, S0.up);
    g.setTargetAtTime(0, off, S0.down);
    for (const [q, f] of h.hz) {
      if (!fresh) q.cancelScheduledValues(now);
      if (off > now) q.setTargetAtTime(f * h.k, now, S0.spin);
      q.setTargetAtTime(f * h.k * S0.to, off, S0.down * 2);
    }
    for (const s of h.v.src) s.stop(end);
    h.v.end = end + 0.03;
  }
  // how a sound at (x, y, z) reaches the player's head: [level, pan, low-pass in Hz or 0], or null when it is too far off to hear
  function hear(x, y, z) {
    const ex = p.x, ey = p.y + EYE, ez = p.z, dx = x - ex, dy = y - ey, dz = z - ez, d = Math.hypot(dx, dy, dz);
    if (!(d < A.far)) return null;
    const wall = d > 4 && raycast(ex, ey, ez, dx / d, dy / d, dz / d, d - 2);
    // (behind him: a little quieter and duller, the cheap cue for which way round a sound is; h[3] says so, h[4] is where it is from his head)
    const fwd = d < 12 ? 1 : (dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) / d, back = fwd < A.behind[0];
    HP[0] = dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw); HP[1] = dy; HP[2] = -(dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw));
    return [Math.min(1, A.ref / d) * (1 - d * d / (A.far * A.far)) * (wall ? A.wall[1] : 1) * (back ? A.behind[1] : 1), d < 1 ? 0 : A.pan * HP[0] / Math.max(d, 12), wall ? A.wall[0] : back ? A.behind[2] : 0, back, HP];
  }
  const HP = [0, 0, 0];

  // ================= what plays by itself =================
  const mem = new WeakMap();          // bug -> where it was at the last listen, how fast it goes, when its next footfall is due, its own pitch
  let scanT = 0, dread = 0, fear = 0, beatT = 0, clockT = 0, tock = false, oddT = 12, humAt = 0;

  // the footfalls of one bug over the next stretch: ticks of hiss, as fast as it walks; lower, longer and louder the bigger it is
  function steps(c, e, s, h, lvl) {
    const now = c.currentTime, r = e.r, gap = clamp(Math.max(2.5, r * 1.1) / s.v, 0.045, 0.5), tau = 0.004 + r * 0.0022, d = A.scan - 0.05;
    if (s.next < now - gap) s.next = now + gap * rnd();          // it was standing: fall into step
    if (s.next >= now + d - tau * 4) return;
    const v = voice(true, h[1], h[2]); if (!v) return;
    const a = amp(v, band(v, noise(v, v.t, d), r < 6 ? 'bandpass' : 'lowpass', clamp(9000 / r, 500, 5500) * s.k, 1.3));
    v.in.gain.value = h[0] * lvl * A.stepLvl * clamp(0.25 + r * 0.08, 0.3, 1);
    for (; s.next < now + d - tau * 4; s.next += gap * (0.7 + 0.6 * rnd())) hit(a, Math.max(s.next, v.t), 0.6 + 0.4 * rnd(), tau);
  }
  // a stretch of a flyer's noise: a fly's saw-edged whine, or a moth's soft flutter. Each stretch laps over the next.
  function buzz(e, s, h, lvl) {
    const v = voice(true, h[1], h[2]); if (!v) return;
    const t = v.t, d = A.scan + 0.07;
    v.in.gain.value = h[0] * lvl * A.buzzLvl;
    if (e.type === 'moth') { const a = amp(v, band(v, noise(v, t, d), 'lowpass', 1100, 0)); for (let u = t; u < t + d - 0.04; u += 0.03 + 0.012 * rnd()) hit(a, u, 0.5 + 0.5 * rnd(), 0.009, 0.008); }
    else { const f = 205 * s.k; line(amp(v, band(v, osc(v, 'sawtooth', f * (0.95 + 0.1 * rnd()), t, d, f * (0.95 + 0.1 * rnd())), 'lowpass', 1600, 0)), t, [[0, 0], [0.06, 1], [d - 0.06, 1], [d, 0]]); }
  }
  // What the bugs near the player are doing: footsteps for the nearest that walk, a buzz for the nearest that fly, and (for the
  // heartbeat) how close the closest one is that the player is not looking at. quiet: the Campaign, where only steps and buzz play, low.
  function listen(c, quiet) {
    const es = enemies, px = p.x, py = p.y + EYE, pz = p.z, look = lookDir(), nearby = [], dr = A.dread;
    dread = 0;
    for (let i = 0; i < es.length; i++) {
      const e = es[i]; if (e.dead) continue;
      const m = mid(e), x = m[0], y = m[1], z = m[2], dx = x - px, dy = y - py, dz = z - pz, d = Math.hypot(dx, dy, dz);
      let s = mem.get(e);
      if (!s) { mem.set(e, s = { x, y, z, v: 0, d, next: 0, k: 0.85 + 0.3 * rnd() }); continue; }
      s.v = Math.hypot(x - s.x, y - s.y, z - s.z) / A.scan; s.x = x; s.y = y; s.z = z; s.d = d;
      if (d < A.hear && s.v > A.slow && e.moving !== false && !e.hush) nearby.push(e);      // (hush: the big one gone quiet, js/prowler.js)
      if (quiet || !e.dmg || d >= dr[0]) continue;
      const t = clamp((dr[0] - d) / (dr[0] - dr[1]), 0, 1);
      if (t > dread && (d < 2 || (dx * look[0] + dy * look[1] + dz * look[2]) / d < dr[2] || raycast(px, py, pz, dx / d, dy / d, dz / d, d - 2))) dread = t;
    }
    if (!quiet && window.Stealth && Stealth.on) dread = Math.max(dread, Stealth.dread());      // the stalker: by what it is doing, from much further off (js/stealth.js)
    nearby.sort((a, b) => mem.get(a).d - mem.get(b).d);
    let walk = 0, fly = 0;
    for (const e of nearby) {
      const air = e.type === 'fly' || e.type === 'moth';
      if (air ? fly++ >= A.flyers : walk++ >= A.steps) continue;
      const s = mem.get(e), h = hear(s.x, s.y, s.z); if (!h) continue;
      if (air) buzz(e, s, h, quiet ? A.campaign : 1); else steps(c, e, s, h, quiet ? A.campaign : 1);
    }
  }
  // the night house, and the player's own heart
  function night(c, dt) {
    const now = c.currentTime, H = A.heart;
    fear += clamp(dread - fear, -H[1] * dt, H[0] * dt);
    if ((beatT -= dt) <= 0 && fear > 0.06 && !muffled) { beatT = H[2] + (H[3] - H[2]) * fear; play('heart', fear, 1 + 0.5 * fear); }
    if ((clockT -= dt) <= 0) { clockT = A.clock; tock = !tock; play('clock', 1, tock ? 0.76 : 1, -0.3, 0, true); }
    if ((oddT -= dt) <= 0) {                   // a creak or a drip somewhere in the ceiling or under the floor round about
      const o = A.odds, a = rnd() * 6.283, r = o[0] + (o[1] - o[0]) * rnd();
      oddT = A.odd[0] + (A.odd[1] - A.odd[0]) * rnd();
      Snd.at(rnd() < 0.5 ? 'creak' : 'drip', p.x + Math.cos(a) * r, p.y + (rnd() < o[2] ? 150 + 90 * rnd() : -12), p.z + Math.sin(a) * r, 1 + rnd(), 0.8 + 0.4 * rnd());
    }
    placed(dt);
    if (now > humAt - 0.3) { if (now > humAt) humAt = now + 0.05; play('hum', 1, 1, 0, 0, true, humAt); humAt += 3.6; }
  }
  // the level's own sounds: { name, at: [x, y, z] or along: [[x, y, z], [x, y, z]] (somewhere on that line each time), every: [from, to] seconds,
  // first: seconds to the first (else as every), vol, pitch: [from, to], then: { name, along or at, n: [from, to], over: seconds, vol } (a few more
  // after it, about the place: the ducts ticking after the furnace) }
  const due = new Map(), later = [];          // source -> seconds to its next; [game time, name, x, y, z, vol] of the follow-ups to come
  const between = r => r[0] + (r[1] - r[0]) * rnd();
  const where = s => { if (s.at) return s.at; const a = s.along[0], b = s.along[1], u = rnd(); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
  function placed(dt) {
    for (const s of L.sounds || []) {
      let t = due.has(s) ? due.get(s) : s.first !== undefined ? s.first : between(s.every);
      if ((t -= dt) <= 0) {
        t = between(s.every);
        const q = where(s), th = s.then; Snd.at(s.name, q[0], q[1], q[2], s.vol || 1, s.pitch ? between(s.pitch) : 1);
        if (th) for (let i = 0, n = Math.round(between(th.n)); i < n; i++) { const w = where(th); later.push([time + rnd() * th.over, th.name, w[0], w[1], w[2], th.vol || 1]); }
      }
      due.set(s, t);
    }
    for (let i = later.length - 1; i >= 0; i--) if (later[i][0] <= time) { const w = later.splice(i, 1)[0]; Snd.at(w[1], w[2], w[3], w[4], w[5]); }
  }
  on('reset', () => { due.clear(); later.length = 0; });
  on('update', dt => {
    if (state !== 'play') return;
    const c = audio(); if (!c) return;
    const quiet = GAME === MODES.campaign;
    if ((scanT -= dt) <= 0) { scanT = A.scan; listen(c, quiet); }
    if (!quiet) night(c, dt);
  });
  // a squelch where a bug is killed (one taken away alive, hp still above 0, goes without a sound)
  on('died', e => { if (!(e.hp > 0)) { const m = mid(e); Snd.at('squelch', m[0], m[1], m[2], clamp(0.3 + e.r * 0.08, 0.4, 1), clamp(1.7 - e.r * 0.12, 0.6, 1.5)); } });

  Object.assign(Snd, {
    at(name, x, y, z, vol, pitch) { if (!N[name] || !audio()) return; const h = hear(x, y, z); if (h) play(name, h[0] * (vol === undefined ? 1 : vol), pitch, h[1], h[2]); },
    ui(name, vol, pitch) { play(name, vol === undefined ? 1 : vol, pitch); },
    hold(name, vol, pitch) { hold(name, vol === undefined ? 1 : vol, pitch); },
    // the world's sound dulled (on) or let back (off): everything goes through one low-pass at the end (the death beat, js/death.js)
    muffle(on) { muffled = !!on; if (muff && ctx) muff.frequency.setTargetAtTime(muffled ? A.muffle : 22000, ctx.currentTime, 0.12); },
    // a sound at a place, placed all round his head (front, behind, above) where the sound card can: the stalker's own sounds (js/prowler.js)
    big(name, x, y, z, vol, pitch) {
      if (!N[name] || !audio()) return; const h = hear(x, y, z); if (!h) return;
      play(name, h[0] / (h[3] ? A.behind[1] : 1) * (vol === undefined ? 1 : vol), pitch, h[1], h[3] && h[2] === A.behind[2] ? 0 : h[2], false, undefined, h[4]);
    },
    // a piano note struck at a place (js/piano.js): hz any pitch, vol 0..1
    note(x, y, z, hz, vol) {
      if (!audio()) return; const h = hear(x, y, z); if (!h) return;
      const v = voice(true, h[1], h[2]); if (!v) return;          // low: a run of notes gives way to the game's own sounds
      v.in.gain.value = Math.min(1, h[0] * (vol === undefined ? 1 : vol)) * 0.22;
      try { struck(v, v.t, hz); } catch (e) { free(v); oops('sound note', e); }
    },
    // how many sounds are playing now, and the most there can be
    playing() { const c = audio(); if (c) for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end <= c.currentTime) free(voices[i]); return voices.length; },
    max: A.max,
    names: Object.keys(N), held: Object.keys(HELD),
    fear: () => fear,           // how far the heartbeat has come up, 0..1
    tune: A
  });
})();
