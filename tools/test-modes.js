// Tests for the sandbox modes and their HUD (js/modes.js) and for the sound (js/audio.js).
// They play in the kitchen with the original bug thinking: the other parts (ai, nav, carve, the house) are left out, and where
// the modes would call them a stand-in is put in their place. A crude bot plays Waves on each difficulty and the rows it
// prints show how long each round took it and how many hearts it lost.
// Run:  node tools/test-modes.js
// To run the same with the other parts loaded as well (the bugs then think with js/ai.js, and the bot's rows show how that plays):
//   TBH_MODES_WITH=modes,audio,nav,ai,carve,rig,models- node tools/test-modes.js
'use strict';
process.env.TBH_ONLY = process.env.TBH_MODES_WITH || 'modes,audio';
const { test, done } = require('./harness');
const { execFileSync } = require('child_process');
const path = require('path');
const HUNT = '?mode=hunt&level=kitchen', WAVES = '?mode=waves&level=kitchen';
const SANDBOX = ['roach', 'ant', 'spider', 'larva', 'spitter', 'fly', 'centipede', 'widow', 'silverfish', 'moth', 'brute'];

// helpers that run inside the page, in front of each test's own code
const PRE = `
var bugs = () => enemies.filter(e => e.type !== 'nest' && !e.dead);
var nests = () => enemies.filter(e => e.type === 'nest' && !e.dead);
var G = () => GAME.game, TUNE = GAME.tune;
var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
var squash = e => dmgEnemy(e, 1e6);
var put = (x, y, z, yaw, pitch) => { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; if (yaw !== undefined) deg(yaw, pitch); };
// every call the HUD's hooks make on a canvas of this size, in order; and just what they write
var hudCalls = (w, h) => { const calls = [], c = new Proxy({}, { get: (t, k) => k in t ? t[k] : (...a) => { calls.push([k, ...a]); }, set: (t, k, v) => { t[k] = v; calls.push([k + '=', v]); return true; } }); fire('hud', c, w || 960, h || 540); return calls; };
var hudText = () => hudCalls().filter(c => c[0] === 'fillText').map(c => c[1]);
// how many of the things those hooks draw lie over the hearts panel or the message bar, or off the screen
var clash = (w, h) => { const keep = [[10, 10, 300, 76], [w / 2 - 470, h - 120, w / 2 + 470, h - 50]];
  return hudCalls(w, h).filter(c => c[0] === 'fillRect' || c[0] === 'strokeRect' || c[0] === 'arc').map(c => c[0] === 'arc' ? [c[1] - c[3], c[2] - c[3], c[1] + c[3], c[2] + c[3]] : [c[1], c[2], c[1] + c[3], c[2] + c[4]])
    .filter(b => b[0] < 0 || b[1] < 0 || b[2] > w || b[3] > h || keep.some(q => b[0] < q[2] && q[0] < b[2] && b[1] < q[3] && q[1] < b[3])).length; };
// watch(): from now on every bug that comes into the game is noted in born: where, when, whether the player could see the spot, how far off.
// kid: it hatched at a nest (js/ai.js does that, when it is loaded) and was not sent by the house. own(): the ones that were sent.
var born = [], own = () => born.filter(b => !b.kid);
var watch = () => { const spawn0 = spawn; spawn = function (type, x, y, z, o) { const e = spawn0(type, x, y, z, o); e.kid = enemies.some(n => n.type === 'nest' && n !== e && Math.hypot(n.x - x, n.y - y, n.z - z) < 16);
  born.push({ type, x, y, z, t: time, kid: e.kid, seen: GAME.inView(x, y + e.h / 2, z), d: Math.round(Math.hypot(x - p.x, y - p.y, z - p.z)) }); return e; }; };
// a guard of a nest: within reach of it on its own level (js/ai.js stands its bugs on a grid of 4 cm, and hangs a widow from the ceiling above)
var guard = (b, n, rad) => flat(b, n) <= rad + 5 && (Math.abs(b.y - n.y) < 45 || b.type === 'widow');
// an open floor to fight on: six ways in round the middle of the kitchen floor, in place of the kitchen's own (most of which are up on things)
var arena = () => { L.vents = [{ x: 250, y: 0, z: 160 }, { x: 380, y: 0, z: 160 }, { x: 240, y: 0, z: 285 }, { x: 385, y: 0, z: 285 }, { x: 310, y: 0, z: 150 }, { x: 310, y: 0, z: 290 }]; reset(); state = 'play'; };

// A crude player. It turns, not too fast, towards the nearest bug it can see and holds the zapper's trigger when lined up; it
// walks up to bugs far off, backs away from ones on top of it or too high overhead to aim at, and steps aside when a corner is
// in the way of the shot. Seeing nothing for a while it goes back to where it came in, by way of the supplies if it is hurt.
// It never jumps, climbs, flies or changes weapon.
var blind = 0;
var bot = () => {
  const ex = p.x, ey = p.y + EYE, ez = p.z, es = enemies; let best = null, bd = 1e9, clear = false;
  for (let i = 0; i < es.length; i++) {
    const e = es[i]; if (e.dead || e.type === 'nest') continue;
    const m = mid(e), x = m[0], y = m[1], z = m[2], d = Math.hypot(x - ex, y - ey, z - ez), c = !raycast(ex, ey, ez, (x - ex) / d, (y - ey) / d, (z - ez) / d, d - e.r);
    if (c === clear ? d < bd : c) { best = e; bd = d; clear = c; }
  }
  blind = clear ? 0 : blind > 600 ? 0 : blind + 1;
  let tx, ty, tz, go;
  if (best && (clear || blind < 240)) { const m = mid(best); tx = m[0]; ty = m[1]; tz = m[2]; go = !clear || bd > 90; }
  else { const k = GAME.game.drop && p.hp < p.maxhp ? GAME.game.drop : L.spawn; tx = k.x; ty = ey; tz = k.z; go = Math.hypot(tx - ex, tz - ez) > 4; }
  const dx = tx - ex, dz = tz - ez, steep = Math.abs(ty - ey) > Math.hypot(dx, dz) * 1.2;      // more than about 50 degrees up or down
  let turn = Math.atan2(dx, -dz) - p.yaw; turn -= Math.round(turn / 6.2832) * 6.2832;
  p.yaw += clamp(turn, -0.07, 0.07); p.pitch += clamp(Math.atan2(ty - ey, Math.hypot(dx, dz)) - p.pitch, -0.07, 0.07);      // about 240 degrees a second
  // the zapper's muzzle is a little to the right of the eye and below it: a bug seen past a corner is not yet a bug it can hit
  const a = Math.atan2(dx, -dz), gx = ex + Math.cos(a) * 0.8, gy = ey - 0.6, gz = ez + Math.sin(a) * 0.8, gd = Math.hypot(tx - gx, ty - gy, tz - gz);
  const shot = clear && !raycast(gx, gy, gz, (tx - gx) / gd, (ty - gy) / gd, (tz - gz) / gd, gd - best.r);
  K.fire = shot && Math.abs(turn) < 0.12; K.w = go && !steep && Math.abs(turn) < 1; K.s = steep || clear && (bd < 30 || !shot); K.a = clear && !shot;
};
// The bot plays Waves until round n is cleared, it is dead, or fifteen minutes are up.
// rows: for each round cleared [seconds it took, hearts lost in it]. most: the most bugs alive at once. inSight: how many came out where it could see.
var botWaves = n => {
  p.gloves = false;          // or it would climb whatever it walks into
  const rows = []; let r = 0, t0 = 0, last = p.hp, lost = 0, most = 0;
  for (let f = 0; f < 60 * 900 && state === 'play'; f++) {
    const g = GAME.game; bot(); st(1);
    if (p.hp < last) lost += last - p.hp; last = p.hp;
    if (enemies.length > most) most = enemies.length;
    if (g.round !== r) { r = g.round; t0 = time; lost = 0; }
    else if (r && g.rest > 0 && rows.length < r) { rows.push([Math.round(time - t0), lost]); if (r >= n) break; }
  }
  return { rows, end: state === 'over' ? 'died in round ' + r : rows.length >= n ? 'alive' : 'stuck in round ' + r, hearts: p.hp + '/' + p.maxhp, score: GAME.game.score, most, came: born.length, inSight: born.filter(b => b.seen).length, err: ERRORS };
};
`;

// a stand-in AudioContext, for the sound tests: it makes no sound, but it counts what is made, started, stopped and taken
// apart, lets time pass by hand, and throws at what a real one would refuse (and at some things a real one lets pass in silence)
const AUDIO = `
var fakeAudio = () => {
  const F = { t: 0, made: 0, started: 0, stopped: 0, ended: 0, cut: 0, inBus: 0, keep: true, nodes: [], live: [], kinds: {}, busNode: null };
  const bad = (what, v) => { throw new Error('fake audio: ' + what + ' ' + v); };
  const num = (what, v) => { if (typeof v !== 'number' || !isFinite(v)) bad(what, v); return v; };
  function Param(v) { this.v = v; this.first = undefined; }
  Object.defineProperty(Param.prototype, 'value', { get() { return this.v; }, set(v) { this.v = num('value', v); } });
  Param.prototype.at = function (what, v, t) { num(what + ' to', v); if (num(what + ' at', t) < 0) bad(what + ' at', t); if (this.first === undefined) this.first = v; return this; };
  Param.prototype.setValueAtTime = function (v, t) { return this.at('setValueAtTime', v, t); };
  Param.prototype.linearRampToValueAtTime = function (v, t) { return this.at('linearRamp', v, t); };
  Param.prototype.exponentialRampToValueAtTime = function (v, t) { if (!(v > 0)) bad('exponential ramp to', v); return this.at('exponentialRamp', v, t); };
  Param.prototype.setTargetAtTime = function (v, t, tau) { if (!(num('time constant', tau) > 0)) bad('time constant', tau); return this.at('setTarget', v, t); };
  Param.prototype.cancelScheduledValues = function (t) { if (num('cancel at', t) < 0) bad('cancel at', t); F.cancels = (F.cancels || 0) + 1; return this; };
  function Node(kind, params, source) {
    this.kind = kind; this.to = []; this.cut = false; this.source = !!source; this.startAt = this.stopAt = null; this.onended = null;
    for (const k in params) this[k] = new Param(params[k]);
    F.made++; F.kinds[kind] = (F.kinds[kind] || 0) + 1; if (F.keep) F.nodes.push(this);
  }
  Node.prototype.connect = function (to) {
    if (!(to instanceof Node) && !(to instanceof Param)) bad('connect to', to);
    if (this.cut) bad('connect after disconnect:', this.kind);
    if (to.kind === 'limiter') F.busNode = this;
    if (to === F.busNode) F.inBus++;
    this.to.push(to); return to;
  };
  Node.prototype.disconnect = function () { if (!this.cut) { this.cut = true; F.cut++; } if (this.to.includes(F.busNode)) F.inBus--; this.to = []; };
  Node.prototype.start = function (t, off) {
    if (!this.source) bad('start on', this.kind); if (this.startAt !== null) bad('started twice:', this.kind);
    if (num('start at', t) < 0) bad('start at', t); if (off !== undefined && num('offset', off) < 0) bad('offset', off);
    if (this.kind === 'buffer' && !this.buffer) bad('nothing to play in', this.kind);
    this.startAt = t; F.started++; F.live.push(this);
  };
  Node.prototype.stop = function (t) { if (this.startAt === null) bad('stop before start:', this.kind); if (num('stop at', t) < this.startAt) bad('stop before its start', t); if (this.stopAt === null) F.stopped++; this.stopAt = t; };
  const mk = (kind, params, source) => () => new Node(kind, params, source);
  F.ctx = { state: 'running', sampleRate: 48000, destination: new Node('out', {}),
    get currentTime() { return F.t; },
    createGain: mk('gain', { gain: 1 }), createOscillator: mk('osc', { frequency: 440, detune: 0 }, true), createBufferSource: mk('buffer', { playbackRate: 1, detune: 0 }, true),
    createBiquadFilter: mk('biquad', { frequency: 350, Q: 1, gain: 0, detune: 0 }), createStereoPanner: mk('pan', { pan: 0 }),
    createDynamicsCompressor: mk('limiter', { threshold: -24, knee: 30, ratio: 12, attack: 0.003, release: 0.25 }), createWaveShaper: mk('shaper', {}),
    createBuffer: (ch, n, rate) => { const d = new Float32Array(n); return { length: n, sampleRate: rate, getChannelData: () => d }; } };
  // time passes: a source whose stop time has come ends, and says so
  F.step = dt => { F.t += dt; for (let i = F.live.length - 1; i >= 0; i--) { const s = F.live[i]; if (s.stopAt !== null && s.stopAt <= F.t) { F.live.splice(i, 1); F.ended++; if (s.onended) s.onended(); } } };
  // n frames of the game, the fake's clock keeping step
  F.run = n => { for (let i = 0; i < n; i++) { st(1); F.step(1 / 60); } };
  ac = F.ctx; return F;
};
`;
const page = body => PRE + '(() => {' + body + '})()', sound = body => PRE + AUDIO + '(() => {' + body + '})()';
const clean = v => v.err && !v.err.length;

// ================= hunt =================
test('hunt: a nest at each of the 4 sites, 2 guards by each, 10 loose in the house, none of those within 240 cm of the player', HUNT + '&god', page(`
  const t = TUNE.hunt, ns = nests(), bs = bugs(), g = G();
  return { name: GAME.name, nests: ns.length, total: g.total, left: g.left, sites: ns.map(n => L.nests.findIndex(s => dist(s, n) < 12)).sort().join(),
    guards: ns.map(n => bs.filter(b => guard(b, n, t.guardRad)).length), bugs: bs.length, clear: t.clear,
    close: bs.filter(b => dist(b, p) < t.clear - 15 && !ns.some(n => guard(b, n, t.guardRad))).length, nearest: Math.round(Math.min(...bs.map(b => dist(b, p)))),
    kinds: [...new Set(bs.map(b => b.type))].sort(), tools: [p.gloves, p.grapple, p.jet, p.weapons.length - (WEAPONS.cutter ? 1 : 0)], says: msg && [msg.title, msg.sub], pickups: [...new Set(pickups.map(k => k.kind))].join(), err: ERRORS };`),
  v => clean(v) && v.name === 'Sandbox: hunt' && v.nests === 4 && v.total === 4 && v.left === 4 && v.sites === '0,1,2,3' && v.guards.every(n => n >= 2) && v.bugs === 18 && v.clear === 240 && !v.close
    && v.kinds.every(k => SANDBOX.includes(k)) && v.tools.join() === 'true,true,true,5' && v.says[0] === 'THE HOUSE AT NIGHT' && /^4 nests are hidden.*destroy them all\.$/.test(v.says[1]) && v.pickups === 'health');

test('hunt: 4, 5 or 6 nests by difficulty, well apart, another choice each game', HUNT + '&god', page(`
  // the kitchen has only four sites: add every open bit of floor on a grid
  const open = (x, z) => [-20, 0, 20].every(a => [-20, 0, 20].every(b => pointSolid(x + a, -1, z + b) && !pointSolid(x + a, 1, z + b) && !pointSolid(x + a, 11, z + b)));
  const more = []; for (let x = 30; x < 400; x += 50) for (let z = 130; z < 300; z += 40) if (open(x, z)) more.push({ x, y: 0, z, zone: 'Floor' });
  L.nests = L.nests.concat(more);
  const out = { sites: L.nests.length, err: ERRORS };
  for (const d of ['easy', 'normal', 'hard']) {
    setDifficulty(d); const games = new Set(); let apart = 1e9, n = [], guards = 99, loose = [];
    for (let i = 0; i < 6; i++) {
      reset(); const ns = nests(), bs = bugs(); n.push(ns.length); games.add(ns.map(e => e.x + ' ' + e.z).sort().join());
      for (const a of ns) for (const b of ns) if (a !== b) apart = Math.min(apart, dist(a, b));
      const by = ns.map(e => bs.filter(b => guard(b, e, TUNE.hunt.guardRad)).length);
      guards = Math.min(guards, ...by); loose.push(bs.length - ns.length * TUNE.hunt.guards[['easy', 'normal', 'hard'].indexOf(d)]);
    }
    out[d] = { nests: [...new Set(n)].join(), apart: Math.round(apart), games: games.size, guards, loose: [...new Set(loose)].join() };
  }
  return out;`),
  v => clean(v) && v.sites >= 12 && v.easy.nests === '4' && v.normal.nests === '5' && v.hard.nests === '6' && [v.easy, v.normal, v.hard].every(d => d.apart >= 100 && d.games >= 5)
    && v.easy.guards >= 2 && v.normal.guards >= 2 && v.hard.guards >= 3 && v.easy.loose === '8' && v.normal.loose === '10' && v.hard.loose === '12');

test('hunt: the nest sites close to where the player starts are taken last', HUNT + '&god', page(`
  // four sites within 65 cm of the start; four well away from it and from each other (a nest needs no floor)
  L.nests = [{ x: 300, y: 0, z: 150 }, { x: 360, y: 0, z: 215 }, { x: 240, y: 0, z: 215 }, { x: 300, y: 0, z: 280 }, { x: 30, y: 0, z: 30 }, { x: 30, y: 0, z: 290 }, { x: 535, y: 170, z: 260 }, { x: 180, y: 200, z: 30 }];
  const out = { err: ERRORS };
  for (const d of ['easy', 'normal']) { setDifficulty(d); const close = []; for (let i = 0; i < 6; i++) { reset(); close.push(nests().filter(n => dist(n, p) < 120).length); } out[d] = { nests: nests().length, close: [...new Set(close)].join() }; }
  return out;`),
  v => clean(v) && v.easy.nests === 4 && v.easy.close === '0' && v.normal.nests === 5 && v.normal.close === '1');

test('hunt: a nest walled in tight still has its guards: they stand by on the far side of the wall', HUNT + '&god', page(`
  const grey = { mat: 'W', color: [0.5, 0.5, 0.5], pat: 0 }, wall = (x0, z0, x1, z1) => addBox({ x0, y0: 0, z0, x1, y1: 30, z1, ...grey });
  wall(192, 212, 208, 214); wall(192, 226, 208, 228); wall(192, 214, 194, 226); wall(206, 214, 208, 226); addBox({ x0: 192, y0: 30, z0: 212, x1: 208, y1: 32, z1: 228, ...grey });       // a closed cell 12 cm square
  L.nests = [{ x: 200, y: 0, z: 220, zone: 'A cell' }]; L.vents = [{ x: 60, y: 0, z: 250 }];
  let least = 9, inside = 0, inWall = 0;
  for (let i = 0; i < 8; i++) {
    reset(); const n = nests()[0], g = bugs().filter(b => flat(b, n) <= TUNE.hunt.guardRad * 2 + 1); least = Math.min(least, g.length);
    inside += g.filter(b => b.x > 192 && b.x < 208 && b.z > 212 && b.z < 228).length; inWall += bugs().filter(b => pointSolid(b.x, b.y + b.h / 2, b.z)).length;
  }
  return { nests: nests().length, least, inside, inWall, err: ERRORS };`),
  v => clean(v) && v.nests === 1 && v.least >= 2 && v.inside === 0 && v.inWall === 0);

test('hunt: with js/ai.js there, every bug and nest is made by AI.spawn; if that makes nothing or throws, the plain way', HUNT + '&god', page(`
  const calls = []; AI.spawn = (type, x, y, z) => { calls.push(type); return spawn(type, x, y, z, { brain: 'pose' }); };
  reset(); const a = { calls: calls.length, all: enemies.length, nests: calls.filter(t => t === 'nest').length, theirs: enemies.every(e => e.brain === 'pose') };
  AI.spawn = () => {}; reset(); state = 'play'; st(5); const b = { all: enemies.length, nests: nests().length, state, quiet: !ERRORS.length };
  AI.spawn = () => { throw new Error('no'); }; reset();
  return { ...a, nothing: b, plain: enemies.length, nestBrain: nests()[0].brain, noted: ERRORS.length > 0 && ERRORS.every(e => e.startsWith('AI.spawn')) };`),
  v => v.calls === v.all && v.all >= 15 && v.nests === 4 && v.theirs && v.nothing.all >= 15 && v.nothing.nests === 4 && v.nothing.state === 'play' && v.nothing.quiet && v.plain >= 15 && v.nestBrain === 'nest' && v.noted);

test('hunt: the HUD gives the nests left and the room the player is in', HUNT + '&god', page(`
  st(30); const a = hudText(); put(480, 0, 230); st(2); const b = hudText(); put(409, 0, 80); st(2); const c = hudText(); put(300, 300, 215); st(1); const d = hudText();
  squash(nests()[0]); st(2); const e = hudText(); stDraw(3);
  return { start: a, rooms: [b[1], c[1], d[1]], after: e[0], err: ERRORS };`),
  v => clean(v) && v.start[0] === 'NESTS LEFT 4 of 4' && v.start[1] === 'Kitchen' && v.rooms.join() === 'Pantry,Inside the wall,Off the map' && v.after === 'NESTS LEFT 3 of 4');

test('hunt: the last nest wins, and the end screen has the time, the kills by kind and the cuts', HUNT + '&god', page(`
  WEAPONS.cutter = { name: 'Plasma Cutter', cd: 0.2, color: [1, 0.6, 0.2] }; Carve.holes = []; reset(); reset();
  const start = { weapons: p.weapons.join(), says: msg.sub };
  Carve.holes.push(1, 2, 3); st(60 * 65);
  const kinds = {}; for (const e of bugs().slice(0, 5)) { kinds[BUGNAME[e.type]] = (kinds[BUGNAME[e.type]] || 0) + 1; squash(e); }
  for (const e of nests().slice(1)) squash(e); st(2); const one = { state, left: G().left, says: msg && msg.title };
  squash(nests()[0]); const end = { state, text: GAME.text('win'), hud: hudText()[0] }; st(5);
  return { start, kinds, one, end, later: state, err: ERRORS };`),
  v => clean(v) && v.start.weapons === 'hands,blaster,scatter,plasma,spray,cutter' && v.start.says.includes('Cut your way in (key 6)') && v.one.state === 'play' && v.one.left === 1 && v.one.says === 'ONE NEST LEFT'
    && v.end.state === 'win' && v.later === 'win' && v.end.text[1] === 'Hunt again' && v.end.hud === 'NESTS LEFT 0 of 4' && /^THE HOUSE IS QUIET\. All 4 nests destroyed in 1:05\. Bugs killed: 5 \((.+)\)\. Cuts made: 3\. \d+ points, 4175 of them for being quick\. (A new best on normal!|Best on normal: \d+\.)$/.test(v.end.text[0])
    && Object.keys(v.kinds).every(k => v.end.text[0].includes(k + ' ' + v.kinds[k])));

test('hunt: squished is not the end: back to the start with full hearts, the nests as they were', HUNT, page(`
  st(30); put(350, 0, 250); st(5); p.inv = 0; p.hp = 1; hurt(5, p.x + 1, p.z);
  const a = { state, hp: p.hp, max: p.maxhp, back: dist(p, p.cp), deaths: G().deaths, nests: nests().length, says: msg.title }; st(60);
  return { ...a, later: state, text: GAME.text('pause')[0], err: ERRORS };`),
  v => clean(v) && v.state === 'play' && v.later === 'play' && v.hp === v.max && v.back === 0 && v.deaths === 1 && v.nests === 4 && v.says === 'SQUISHED' && v.text === 'Paused. Nests left: 4 of 4. 0 points so far.');

test('hunt: points for the bugs by their size (none for maggots), the nests, the secrets and a quick finish, less for being squished; the best is kept', HUNT + '&god', page(`
  S.huntBest = {}; reset(); st(30); const P = TUNE.hunt.points, b = bugs()[0], worth = TUNE.cost[b.type] * P.kill;
  squash(b); const a = G().pts; const m = spawn('larva', p.x + 30, p.y, p.z); m.maggot = true; squash(m); const am = G().pts;
  squash(nests()[0]); const n = G().pts;
  window.Secrets = { found: ['x'], total: 3 }; st(2); const s = G().pts; delete window.Secrets;
  GAME.onDeath(); const d = G().pts; time = 100; for (const e of nests()) squash(e);
  return { worth, a, am, n, s, d, end: G().pts, quick: G().quick, state, best: S.huntBest.normal, hud: hudText()[2], title: GAME.text('title')[0], err: ERRORS };`),
  v => clean(v) && v.a === v.worth && v.am === v.a && v.n === v.a + 500 && v.s === v.n + 300 && v.d === v.s - 150 && v.quick === 4000 && v.state === 'win'
    && v.end === v.d + 3 * 500 + 4000 && v.best === v.end && v.hud === String(v.end) && v.title.endsWith('Best on normal: ' + v.end + ' points.'));

test('hunt: while a nest lives more bugs come, up to the fill mark, and never where the player could see', HUNT + '&god', page(`
  AI.brood = 0;           // (js/ai.js, when it is loaded: nothing hatches at the nests, so every bug that comes was sent by the house)
  watch(); st(10); for (const e of bugs()) squash(e); st(2); born.length = 0;
  let most = 0; for (let i = 0; i < 8; i++) { deg(i * 45, i % 3 * 10 - 10); for (let f = 0; f < 600; f++) { st(1); const n = bugs().length; if (n > most) most = n; } }
  return { came: born.length, seen: born.filter(b => b.seen).length, nearest: Math.min(...born.map(b => b.d)), most, fill: GAME.crowd('fill'), kinds: [...new Set(born.map(b => b.type))].sort().join(), err: ERRORS };`),
  v => clean(v) && v.came >= 10 && v.seen === 0 && v.nearest >= 40 && v.most <= v.fill && v.kinds.split(',').every(k => SANDBOX.includes(k)));

test('hunt: a vent the player is looking at stays shut; they turn away and it opens', HUNT + '&god', page(`
  AI.brood = 0; L.vents = [{ x: 300, y: 0, z: 140 }]; reset(); watch(); for (const e of bugs()) squash(e); st(2); born.length = 0;
  deg(0); st(60 * 20); const watched = born.length; deg(180); st(60 * 20);
  return { watched, turned: born.length, seen: born.filter(b => b.seen).length, from: Math.round(Math.max(...born.map(b => Math.hypot(b.x - 300, b.z - 140)))), err: ERRORS };`),
  v => clean(v) && v.watched === 0 && v.turned >= 4 && v.seen === 0 && v.from <= 30);

// (the kitchen is a small place: since 12-17 its counts are hunt.small's, the numbers from before; see js/modes.js crowd)
test('hunt: never more than 56 bugs alive, and none come once the nests are gone', HUNT + '&god', page(`
  const t = TUNE.hunt; t.low = t.fill = t.small.low = t.small.fill = [99, 99, 99]; t.every = [0.1, 0.1, 0.1]; deg(0, -85); AI.brood = 0; watch();
  let most = 0; for (let f = 0; f < 60 * 40; f++) { st(1); const n = bugs().length; if (n > most) most = n; }
  for (const e of nests().slice(1)) squash(e); for (const e of bugs()) squash(e); st(60 * 5); const still = bugs().length;          // one nest left: they still come
  squash(nests()[0]); for (const e of bugs()) squash(e); st(60 * 5);
  return { cap: GAME.crowd('cap'), most, still, after: bugs().filter(e => !e.kid).length, state, err: ERRORS };`),
  v => clean(v) && v.cap === 56 && v.most === 56 && v.still > 10 && v.after === 0 && v.state === 'win');

test('hunt: a restart starts clean', HUNT, page(`
  st(120); squash(nests()[0]); for (const e of bugs().slice(0, 3)) squash(e); p.inv = 0; p.hp = 1; hurt(5, p.x + 1, p.z); st(5);
  const a = { left: G().left, kills: Object.keys(G().kills).length, deaths: G().deaths };
  reset(); const g = G();
  return { a, b: { left: g.left, total: g.total, nests: nests().length, kills: Object.keys(g.kills).length, deaths: g.deaths, hp: p.hp, time, list: GAME.tracker.list.length, near: GAME.tracker.near === Infinity, taken: pickups.filter(k => k.taken).length }, err: ERRORS };`),
  v => clean(v) && v.a.left === 3 && v.a.kills > 0 && v.a.deaths === 1 && JSON.stringify(v.b) === JSON.stringify({ left: 4, total: 4, nests: 4, kills: 0, deaths: 0, hp: 8, time: 0, list: 0, near: true, taken: 0 }));

test('the noe option: an empty house in both modes', HUNT + '&noe', page(`
  st(600); return { bugs: enemies.length, state, hud: hudText()[0], says: msg, err: ERRORS };`),
  v => clean(v) && v.bugs === 0 && v.state === 'play' && v.hud === 'NESTS LEFT 0 of 0' && v.says === null);
test('  (waves)', WAVES + '&noe', page(`st(60 * 30); return { bugs: enemies.length, round: G().round, hud: hudText().slice(0, 3), err: ERRORS };`),
  v => clean(v) && v.bugs === 0 && v.round === 0 && v.hud[2] === 'NO BUGS');

// ================= waves =================
test('waves: a round starts, ends only when its bugs are dead; then the countdown and the supplies', WAVES + '&god', page(`
  watch(); const g = G(), a = { round: g.round, rest: g.rest, hud: hudText().slice(0, 3), says: msg.title, pickups: pickups.length };
  st(60 * 6 + 2); const b = { round: g.round, size: g.size, says: msg.title };
  let f = 0; while (g.queue.length && f++ < 3000) st(1);
  const out = { came: born.length, kinds: [...new Set(born.map(x => x.type))].sort().join(), left: g.left, hud: hudText().slice(0, 3) };
  st(60 * 20); const waited = g.rest + g.round;                       // twenty seconds on they are alive, and so the round goes on
  const worth = bugs().reduce((s, e) => s + TUNE.cost[e.type] * TUNE.waves.kill, 0); for (const e of bugs()) squash(e); st(3);
  const c = { rest: Math.round(g.rest), score: g.score - worth, drop: !!g.drop, hearts: pickups.filter(k => k.drop).length, off: g.drop && Math.round(flat(g.drop, p)), says: msg.title, hud: hudText() };
  st(60 * 5); const d = { rest: Math.round(g.rest), round: g.round, bugs: bugs().length, hud: hudText()[2] }; st(60 * 5 + 5);
  return { a, b, out, waited, c, d, next: g.round, err: ERRORS };`),
  v => clean(v) && v.a.round === 0 && v.a.rest === 6 && v.a.hud.join() === 'ROUND 0,SCORE 0,FIRST ROUND IN 6' && v.a.says === 'THE HOUSE AT NIGHT' && v.a.pickups === 0
    && v.b.round === 1 && v.b.size >= 4 && v.b.says === 'ROUND 1' && v.out.came === v.b.size && v.out.kinds.split(',').every(k => k === 'roach' || k === 'ant') && v.out.left === v.b.size && v.out.hud[2] === 'BUGS LEFT ' + v.b.size
    && v.waited === 1 && v.c.rest === 10 && v.c.score === 100 && v.c.drop && v.c.hearts === 2 && v.c.off > 20 && v.c.off <= 171 && v.c.says === 'ROUND 1 CLEARED'
    && v.c.hud[2] === 'NEXT ROUND IN 10' && /^SUPPLIES \d+ cm/.test(v.c.hud[3]) && v.d.rest === 5 && v.d.round === 1 && v.d.bugs === 0 && v.d.hud === 'NEXT ROUND IN 5' && v.next === 2);

test('waves: each round has a bigger budget and lets worse kinds in (never a silverfish); every fifth brings brutes or the queen', WAVES + '&god', page(`
  const cost = q => q.reduce((s, k) => s + TUNE.cost[k], 0), out = {}, t = TUNE.waves;
  ['easy', 'normal', 'hard'].forEach((d, i) => {
    setDifficulty(d); const rows = {}, first = {}; let grows = true, exact = true, last = 0;
    for (let r = 1; r <= 20; r++) {
      const q = GAME.plan(r), boss = r % 5 === 0, queen = q.includes('queen'), budget = Math.round((t.budget[i][0] + t.budget[i][1] * (r - 1)) * (boss ? t.bossBudget : 1));
      const pack = (cost(q) - budget - (queen ? TUNE.cost.queen : 0)) / TUNE.cost.brute;          // what the round holds beyond its budget: the pack
      for (const k of q) if (!first[k]) first[k] = r;
      if (boss ? pack % 1 : pack) exact = false;
      if (!boss) { if (cost(q) <= last) grows = false; last = cost(q); }
      if ([1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20].includes(r)) rows[r] = q.length + ' bugs, ' + budget + (boss ? ' + ' + pack + ' brutes' + (queen ? ' + queen' : '') : '');
    }
    out[d] = { rows, first, grows, exact, r1: [...new Set(GAME.plan(1))].sort().join() };
  });
  return out;`),
  v => ['easy', 'normal', 'hard'].every((d, i) => { const o = v[d], f = o.first; return o.grows && o.exact && /^(ant|roach|ant,roach)$/.test(o.r1) && f.larva >= 2 && !f.silverfish && f.spider >= 3 && f.fly >= 3 && f.spitter >= 4 && f.moth >= 4 && f.centipede >= 6 && f.widow >= 8
    && f.brute === 5 && f.queen === 10 && o.rows[5].endsWith('+ ' + [2, 3, 4][i] + ' brutes') && o.rows[15].endsWith('+ ' + [3, 4, 5][i] + ' brutes') && o.rows[10].endsWith('+ queen') && o.rows[20].endsWith('+ queen'); })
    && v.easy.rows[1].endsWith(', 6') && v.normal.rows[1].endsWith(', 8') && v.hard.rows[1].endsWith(', 11') && v.normal.rows[6].endsWith(', 28'));

test('waves: they come a few at a time, each group from another vent, none where the player could see', WAVES + '&god', page(`
  arena(); watch(); put(310, 0, 220, 0); st(60 * 6 + 1); const g = G();
  for (let f = 0; f < 60 * 240 && (g.round < 4 || g.queue.length); f++) { st(1); put(310, 0, 220, 0); if (!g.queue.length) for (const e of bugs()) squash(e); }
  const groups = []; for (const b of born) { const v = L.vents.findIndex(v => Math.hypot(v.x - b.x, v.z - b.z) < 31), l = groups[groups.length - 1]; if (l && l.t === b.t) l.n++; else groups.push({ t: b.t, v, n: 1 }); }
  let twice = 0, gap = 1e9; for (let i = 1; i < groups.length; i++) { if (groups[i].v === groups[i - 1].v) twice++; gap = Math.min(gap, groups[i].t - groups[i - 1].t); }
  return { round: g.round, came: born.length, seen: born.filter(b => b.seen).length, nearest: Math.min(...born.map(b => b.d)), groups: groups.map(x => x.v + 'x' + x.n).join(' '), twice, gap: +gap.toFixed(1), vents: new Set(groups.map(x => x.v)).size, err: ERRORS };`),
  v => clean(v) && v.round === 4 && v.came > 20 && v.seen === 0 && v.nearest >= 30 && v.twice === 0 && v.vents >= 3 && v.gap >= 2.8 && v.groups.split(' ').every(x => /^[0-5]x[123]$/.test(x)));

test('waves: with js/ai.js there the bugs come by AI.emerge, and one it lets out later still belongs to the round', WAVES + '&god', page(`
  const held = [], calls = []; AI.emerge = (type, x, y, z) => { calls.push([type, x, y, z]); held.push({ type, at: time + 3 }); };       // this one keeps each bug three seconds before it shows
  const tick = n => { for (let i = 0; i < n; i++) { st(1); for (let j = held.length - 1; j >= 0; j--) if (held[j].at <= time) spawn(held.splice(j, 1)[0].type, 300, 0, 180); } };
  const g = G(); tick(60 * 7); let f = 0; while (g.queue.length && f++ < 3000) tick(1);
  const a = { calls: calls.length, size: g.size, vents: calls.every(c => L.vents.some(v => v.x === c[1] && v.y === c[2] && v.z === c[3])), held: held.length };
  for (const e of bugs()) squash(e); tick(60); const b = { held: held.length, rest: g.rest, round: g.round, left: g.left };          // the house is empty, but some are still to come
  tick(150); const c = { out: bugs().length, rest: g.rest }; for (const e of bugs()) squash(e); tick(3);
  return { a, b, c, ended: g.rest > 0, err: ERRORS };`),
  v => clean(v) && v.a.calls === v.a.size && v.a.vents && v.a.held > 0 && v.b.held > 0 && v.b.rest === 0 && v.b.round === 1 && v.b.left === v.b.held && v.c.out === v.b.held && v.c.rest === 0 && v.ended);

test('waves: an AI.emerge that throws is noted, and the bugs come the plain way', WAVES + '&god', page(`
  AI.emerge = () => { throw new Error('boom'); }; st(60 * 12);
  return { bugs: bugs().length, noted: ERRORS.some(e => e.startsWith('AI.emerge')), others: ERRORS.filter(e => !e.startsWith('AI.emerge')) };`),
  v => v.bugs > 0 && v.noted && !v.others.length);

test('waves: the nearest vents by the crawl (Nav.dist), and a vent with no way to the player only when there is no other', WAVES + '&god', page(`
  arena(); watch(); put(310, 0, 220, 0, -85); Nav.dist = (x, y, z) => x === 385 && z === 285 ? 500 : Infinity;         // only one of the six has a way
  const g = G(); let f = 0; st(60 * 6 + 1); while (g.queue.length && f++ < 3000) st(1);
  const a = { came: born.length, from: Math.round(Math.max(...born.map(b => Math.hypot(b.x - 385, b.z - 285)))) };
  Nav.dist = () => Infinity; for (const e of bugs()) squash(e); born.length = 0; f = 0; while ((g.round < 2 || g.queue.length) && f++ < 3000) st(1);
  return { a, cutOff: born.length, size: g.size, err: ERRORS };`),
  v => clean(v) && v.a.came >= 4 && v.a.from <= 30 && v.cutOff === v.size && v.size > 0);

test('waves: never more alive than the cap for the round', WAVES + '&god', page(`
  arena(); const t = TUNE.waves, real = JSON.stringify(t.cap); t.cap = [[3, 1, 9], [3, 1, 9], [3, 1, 9]]; t.gap = [0.1, 0, 0.1]; put(310, 0, 220, 0, -85);
  const g = G(); g.round = 11; g.rest = 0.01; let most = 0, f = 0; st(2); const size = g.size;
  for (; f < 60 * 60 && g.round === 12 && g.rest === 0; f++) { st(1); const b = bugs(); if (b.length > most) most = b.length; if (f % 30 === 0 && b.length) squash(b[0]); }
  return { real, round: g.round, size, most, cleared: g.rest > 0, err: ERRORS };`),
  v => clean(v) && v.real === '[[6,2,40],[8,3,50],[10,4,60]]' && v.size > 12 && v.most === 9 && v.cleared);

test('waves: after 30 seconds with no kill a bug out of sight that has come no nearer is fetched, and turns up on their floor behind their back', WAVES + '&god', page(`
  arena(); watch(); put(310, 0, 220, 0); const g = G(); st(60 * 6 + 1); let f = 0; while (g.queue.length && f++ < 3000) st(1);
  const all = bugs(), away = all[0]; for (const e of all.slice(1)) squash(e); st(1);
  away.x = away.hx = 250; away.y = away.hy = 0; away.z = away.hz = 295; away.brain = 'pose';             // behind the player, no nearer than where it came out, and it will not come
  const score = g.score, size = g.size, n = born.length;
  st(60 * 29); const a = { alive: bugs().length, taken: !!away.dead, rest: g.rest };
  st(60 * 8); const it = born[born.length - 1], b = { taken: !!away.dead, came: born.length - n, same: it.type === away.type, d: it.d, seen: it.seen, y: it.y, size: g.size - size, score: g.score - score, rest: g.rest, bodies: corpses.length };
  for (const e of bugs()) squash(e); st(3);
  return { a, b, ended: g.rest > 0, err: ERRORS };`),
  v => clean(v) && v.a.alive === 1 && !v.a.taken && v.a.rest === 0 && v.b.taken && v.b.came === 1 && v.b.same && v.b.d >= 50 && v.b.d <= 150 && !v.b.seen && v.b.y === 0 && v.b.size === 1 && v.b.score === 0 && v.b.rest === 0 && !v.b.bodies && v.ended);
test('  (one that has come 40 cm nearer meanwhile is let be, until it too stops coming)', WAVES + '&god', page(`
  arena(); watch(); put(310, 0, 220, 0); const g = G(); st(60 * 6 + 1); let f = 0; while (g.queue.length && f++ < 3000) st(1);
  const all = bugs(), comer = all[0], d0 = born[0].d, size = g.size; for (const e of all.slice(1)) squash(e); st(1);
  comer.x = comer.hx = 310 - (d0 - 40); comer.y = comer.hy = 0; comer.z = comer.hz = 220; comer.brain = 'pose';             // at the player's left hand, out of sight
  st(60 * 35); const a = { alive: !comer.dead, same: g.size === size }; st(60 * 30);
  return { d0, a, later: !!comer.dead, err: ERRORS };`),
  v => clean(v) && v.d0 >= 45 && v.a.alive && v.a.same && v.later);
test('  (one the player is looking at is left alone; and with js/ai.js the fetched one comes up by AI.emerge, behind the player too)', WAVES + '&god', page(`
  arena(); put(310, 0, 220, 0); const g = G(); st(60 * 6 + 1); let f = 0; while (g.queue.length && f++ < 3000) st(1);
  const all = bugs(), it = all[0]; for (const e of all.slice(1)) squash(e); st(1);
  it.x = it.hx = 310; it.y = it.hy = 0; it.z = it.hz = 150; it.brain = 'pose'; st(60 * 40); const watched = { alive: !it.dead, size: g.size };          // 70 cm ahead, in plain view
  const calls = []; AI.emerge = (type, x, y, z) => { calls.push({ type, y, d: Math.round(Math.hypot(x - p.x, z - p.z)), seen: GAME.inView(x, y + 1, z), vent: L.vents.some(v => v.x === x && v.z === z) }); return spawn(type, x, y, z, { brain: 'pose' }); };
  deg(180); st(60 * 32);
  return { watched, taken: !!it.dead, calls, same: calls.length && calls[0].type === it.type, err: ERRORS };`),
  v => clean(v) && v.watched.alive && v.watched.size === 6 && v.taken && v.calls.length === 1 && v.same && !v.calls[0].vent && !v.calls[0].seen && v.calls[0].d >= 50 && v.calls[0].d <= 150 && v.calls[0].y === 0);

test('waves: one life. Dying ends the game and keeps the best; the next game starts clean; a worse game leaves the best alone', WAVES, page(`
  arena(); const title = GAME.text('title')[0], g = () => G();
  const safe = () => { p.hp = p.maxhp; p.inv = 1; };
  const clear = () => { let f = 0; const r = g().round; while (g().round === r && f++ < 4000) { st(1); safe(); } f = 0; while ((g().queue.length || bugs().length) && f++ < 4000) { st(1); safe(); for (const e of bugs()) squash(e); } st(3); };
  clear(); clear(); const two = { round: g().round, score: g().score, best: JSON.stringify(S.wavesBest) };
  let f = 0; while (g().round < 3 && f++ < 4000) { st(1); safe(); }
  p.inv = 0; p.hp = 1; hurt(9, p.x + 1, p.z);
  const over = { state, round: g().round, score: g().score, best: JSON.stringify(S.wavesBest), text: GAME.text('over'), pause: GAME.text('pause')[0] };
  st(600); const stopped = g().round + ' ' + g().queue.length + ' ' + g().score;
  reset(); state = 'play';
  const again = { round: g().round, score: g().score, rest: g().rest, bugs: enemies.length, pickups: pickups.length, hp: p.hp, list: GAME.tracker.list.length, title: GAME.text('title')[0] };
  f = 0; while (g().round < 1 && f++ < 4000) st(1); p.inv = 0; p.hp = 1; hurt(9, p.x + 1, p.z);
  const worse = { state, best: JSON.stringify(S.wavesBest), text: GAME.text('over')[0] };
  setDifficulty('hard');
  return { title, two, over, stopped, again, worse, hard: GAME.text('title')[0], err: ERRORS };`),
  v => { const s = v.over.score, best = JSON.stringify({ normal: { round: 3, score: s } });
    return clean(v) && !v.title.includes('Best') && v.two.round === 2 && v.two.best === JSON.stringify({ normal: { round: 2, score: v.two.score } }) && v.over.state === 'over' && v.over.round === 3 && s >= 300 && v.over.best === best
      && v.over.text[0] === 'OVERRUN in round 3 with ' + s + ' points. A new best! Best on normal: round 3, ' + s + ' points.' && v.over.text[1] === 'Try again' && v.stopped === '3 ' + v.stopped.split(' ')[1] + ' ' + s
      && JSON.stringify(v.again) === JSON.stringify({ round: 0, score: 0, rest: 6, bugs: 0, pickups: 0, hp: 8, list: 0, title: v.again.title }) && v.again.title.endsWith('Best on normal: round 3, ' + s + ' points.')
      && v.worse.state === 'over' && v.worse.best === best && v.worse.text === 'OVERRUN in round 1 with 0 points. Best on normal: round 3, ' + s + ' points.' && !v.hard.includes('Best'); });

test('waves: falling out of the world costs 2 hearts, not the game, until there are none to spare', WAVES, page(`
  st(30); put(300, KILLY - 5, 215); st(1); const a = { state, hp: p.hp, back: dist(p, p.cp), says: msg.title };
  p.hp = 2; put(300, KILLY - 5, 215); st(1);
  return { a, b: { state, hp: p.hp }, err: ERRORS };`),
  v => clean(v) && v.a.state === 'play' && v.a.hp === 6 && v.a.back < 1 && v.a.says === 'FELL OUT OF THE HOUSE' && v.b.state === 'over');
test('  (with the god option it costs nothing)', WAVES + '&god', page(`
  st(30); for (let i = 0; i < 6; i++) { put(300, KILLY - 5, 215); st(1); }
  return { state, hp: p.hp, back: dist(p, p.cp), says: msg.sub, err: ERRORS };`),
  v => clean(v) && v.state === 'play' && v.hp === 8 && v.back < 1 && v.says === 'Back to where you came in.');

// ================= the motion tracker and the HUD =================
test('tracker: a walking bug shows on it; standing still it fades off; walking again it is back', HUNT + '&god&noe', page(`
  const e = spawn('roach', 300, 0, 160, { brain: 'pose', walk: 12, speed: 20 }), tr = GAME.tracker; st(40);
  const a = { list: tr.list.length, it: tr.list[0] === e, near: Math.round(tr.near) };
  e.walk = 0; st(20); const b = { list: tr.list.length, near: tr.near === Infinity }; st(90); const c = tr.list.length;
  e.walk = 12; st(30);
  return { a, stopped: b, faded: c, again: tr.list.length, err: ERRORS };`),
  v => clean(v) && v.a.list === 1 && v.a.it && v.a.near > 40 && v.a.near < 75 && v.stopped.list === 1 && v.stopped.near && v.faded === 0 && v.again === 1);

test('tracker: sees 160 cm; hollow for what is well above; nests only close by; ticks faster the nearer, silent when all is still', HUNT + '&god&noe', page(`
  TUNE.hunt.low = TUNE.hunt.small.low = [0, 0, 0];           // a nest is stood here by hand further down: the house is not to send bugs for it
  const tr = GAME.tracker, ticks = []; const ui = Snd.ui; Snd.ui = (name, vol, pitch) => { if (name === 'ping') ticks.push(time); return ui(name, vol, pitch); };
  const blips = () => { const c = hudCalls(), out = { full: 0, hollow: 0, nests: 0 }; let amber = false;
    for (let i = 0; i < c.length; i++) { if (c[i][0] === 'fillStyle=') amber = c[i][1] === '#ffb84a'; if (c[i][0] === 'moveTo' && amber) out.nests++; if (c[i][0] === 'arc' && c[i][3] === 3) out[c[i + 1][0] === 'stroke' ? 'hollow' : 'full']++; } return out; };
  const walker = (x, y, z) => spawn('roach', x, y, z, { brain: 'pose', walk: 8, speed: 20 });
  st(60 * 3); const quiet = ticks.length;
  const far = walker(300, 0, 20); st(60); const a = { list: tr.list.length, ...blips() }; squash(far); st(2);
  const high = walker(300, 60, 170); st(60); const b = { list: tr.list.length, ...blips() }; squash(high); st(2);
  const nest = spawn('nest', 300, 0, 170, { brain: 'nest' }); st(30); const c = blips(); put(300, 0, 280); st(30); const d = blips(); nest.dead = true; put(300, 0, 215); st(2);
  const n1 = walker(300, 0, 185); st(120); ticks.length = 0; st(600); const close = ticks.length; n1.hx = 300; n1.hz = 85; st(120); ticks.length = 0; st(600); const off = ticks.length;
  n1.walk = 0; st(120); ticks.length = 0; st(300);
  return { quiet, far: a, high: b, nestNear: c.nests, nestFar: d.nests, ticksAt25: close, ticksAt130: off, ticksStill: ticks.length, reads: hudText().pop(), err: ERRORS };`),
  v => clean(v) && v.quiet === 0 && v.far.list === 0 && v.far.full + v.far.hollow === 0 && v.high.list === 1 && v.high.hollow === 1 && v.high.full === 0 && v.nestNear === 1 && v.nestFar === 0
    && v.ticksAt25 >= 25 && v.ticksAt25 <= 45 && v.ticksAt130 >= 9 && v.ticksAt130 <= 15 && v.ticksStill === 0 && v.reads === '- -');

test('HUD: nothing of the modes lies over the hearts panel or the message bar, at four window sizes, in both modes', HUNT + '&god', page(`
  spawn('roach', 300, 0, 180, { brain: 'pose', walk: 8 }); st(60);
  return { hunt: [[800, 450], [960, 540], [1300, 700], [1920, 1080]].map(s => clash(s[0], s[1])), drawn: hudCalls().length, err: ERRORS };`),
  v => clean(v) && v.hunt.join() === '0,0,0,0' && v.drawn > 40);
test('  (waves, with the supplies down and their arrow)', WAVES + '&god', page(`
  arena(); const g = G(); st(60 * 7); let f = 0; while (g.queue.length && f++ < 3000) st(1); for (const e of bugs()) squash(e); st(3); stDraw(3);
  return { waves: [[800, 450], [960, 540], [1300, 700], [1920, 1080]].map(s => clash(s[0], s[1])), drop: !!g.drop, arrow: hudCalls().filter(c => c[0] === 'rotate').length, err: ERRORS };`),
  v => clean(v) && v.waves.join() === '0,0,0,0' && v.drop && v.arrow === 1);

// ================= the bot =================
// It plays Waves on the open kitchen floor (see arena above). A row per round: [seconds, hearts lost].
const runs = {};
for (const diff of ['easy', 'normal', 'hard']) for (const seed of [1, 2, 3]) {
  const v = test('bot: waves, ' + diff + ', game ' + seed, WAVES, page(`setDifficulty('${diff}'); arena(); watch(); return botWaves(8);`),
    v => clean(v) && v.most <= 60 && v.inSight * 10 <= v.came && (diff === 'hard' || v.rows.length >= 4), { seed });
  if (v) (runs[diff] = runs[diff] || []).push(v);
}
// The kitchen's own vents are up on the counter and the shelves, in the wall and in a far corner, and the original thinking does
// not bring a bug down from there: rounds only end because a stalled fight fetches the bugs to the player.
const own = test('bot: waves on the kitchen\'s own vents, easy: slow, but the rounds still end', WAVES, page(`setDifficulty('easy'); reset(); state = 'play'; watch(); return botWaves(5);`),
  v => clean(v) && v.rows.length >= 3 && v.inSight * 10 <= v.came);
test('bot: hunt, three minutes holding the floor: the house keeps sending bugs, never more than the cap', HUNT, page(`
  watch(); p.gloves = false; born.length = 0; let most = 0, hurts = 0, last = p.hp;
  for (let f = 0; f < 60 * 180; f++) { bot(); st(1); if (p.hp < last) hurts += last - p.hp; last = p.hp; const n = bugs().length; if (n > most) most = n; }
  const g = G(); return { kills: Object.values(g.kills).reduce((s, n) => s + n, 0), came: own().length, inSight: own().filter(b => b.seen).length, hatched: born.length - own().length, most, heartsLost: hurts, squished: g.deaths, nests: g.left, err: ERRORS };`),
  v => clean(v) && v.most <= 46 && v.inSight === 0 && v.came > 0 && v.kills > 0);

// ================= sound =================
test('sound: with no AudioContext nothing happens and nothing throws', HUNT + '&god', page(`
  const before = ac; for (let f = 0; f < 300; f++) { st(1); for (const n of Snd.names.concat('nothing')) { Snd.at(n, p.x + 30, 5, p.z); Snd.ui(n, 0.5); } }
  squash(bugs()[0]); st(2);
  return { ac: before, names: Snd.names.join(' '), playing: Snd.playing(), max: Snd.max, fear: Snd.fear(), err: ERRORS };`),
  v => clean(v) && v.ac === null && v.playing === 0 && v.max === 24 && v.fear === 0
    && 'skitter scratch hiss screech chitter thump burst spit squelch cut cutdone ping wave clear drop win lose'.split(' ').every(n => v.names.split(' ').includes(n)));

test('sound: every name makes its sound, and each one ends and is taken apart; other names and bad numbers do nothing', HUNT + '&god&noe', sound(`
  const F = fakeAudio(), made = {}, long = {}, silent = [];
  for (const name of Snd.names) { const s = F.started, t = F.t; Snd.ui(name); made[name] = F.started - s; if (F.started === s) silent.push(name); F.step(0.01); while (F.live.length && F.t < t + 9) F.step(0.05); long[name] = +(F.t - t).toFixed(1); }
  const left = F.made - F.cut, m = F.made;
  Snd.ui('nothing'); Snd.at('nothing', p.x, p.y, p.z); Snd.at('ping'); Snd.ui(); Snd.at('thump', NaN, 0, 0); Snd.ui('ping', NaN); Snd.ui('ping', 0); Snd.ui('ping', -1); Snd.at('thump', p.x - 390, 5, p.z);
  const stray = F.made - m, i = F.nodes.length; F.t += 1; Snd.ui('thump', 50, 99); const loud = F.nodes[i].gain.value;         // asked for fifty times the level: it gets its own, no more
  return { names: Snd.names.length, sources: Object.values(made).join(' '), silent, longest: Math.max(...Object.values(long)), live: F.live.length - 2, left, stray, loud, started: F.started, stopped: F.stopped, err: ERRORS };`),
  v => clean(v) && v.names === 66 && !v.silent.length && v.longest <= 4.5 && v.live === 0 && v.left === 6 && v.stray === 0 && v.loud <= 0.45 && v.started === v.stopped);

test('sound: a sound at a place is panned to its side, fainter further off, dull and fainter behind a wall, gone past 380 cm', HUNT + '&god&noe', sound(`
  const F = fakeAudio(); put(300, 0, 215, 0); st(1);
  const one = (x, y, z, vol) => { const i = F.nodes.length; F.t += 1; Snd.at('thump', x, y, z, vol); const ns = F.nodes.slice(i), pan = ns.find(n => n.kind === 'pan'), lp = ns.find(n => n.kind === 'biquad' && n.type === 'lowpass' && n.frequency.value === Snd.tune.wall[0]);
    return ns.length ? { lvl: +ns[0].gain.value.toFixed(3), pan: pan ? +pan.pan.value.toFixed(2) : 0, wall: !!lp } : null; };
  const y = EYE;
  const out = { near: one(300, y, 195), mid: one(300, y, 135), half: one(300, y, 195, 0.5), right: one(340, y, 215), left: one(260, y, 215), behind: one(300, y, 255), wall: one(480, 60, 230), open: one(300, 60, 160), gone: one(300 - 390, y, 215) };
  deg(90); out.turned = one(340, y, 215);              // now the player faces it
  out.err = ERRORS; return out;`),
  v => clean(v) && v.near.lvl > 0.44 && v.near.pan === 0 && !v.near.wall && v.mid.lvl < v.near.lvl * 0.4 && v.mid.lvl > 0.1 && Math.abs(v.half.lvl - v.near.lvl / 2) < 0.002 && v.right.pan === 0.85 && v.left.pan === -0.85 && v.behind.pan === 0
    && v.wall.wall && !v.open.wall && v.wall.pan > 0.5 && v.wall.lvl < 0.07 && v.gone === null && v.turned.pan === 0);

test('sound: a piano note, lowest key to highest: it starts, ends and is taken apart, at a fair level, placed like any other sound', HUNT + '&god&noe', sound(`
  const F = fakeAudio(); put(300, 0, 215, 0); st(1);
  const out = { hz: [], long: 0 };
  for (const hz of [27.5, 261.6, 4186]) {
    const i = F.nodes.length, s = F.started, t = F.t; Snd.note(300, EYE, 195, hz, 1); const ns = F.nodes.slice(i);
    out.hz.push([F.started - s, +ns[0].gain.value.toFixed(3), Math.max(...ns.filter(n => n.kind === 'osc').map(n => n.frequency.first))]);
    F.step(0.01); while (F.live.length && F.t < t + 12) F.step(0.05); out.long = Math.max(out.long, +(F.t - t).toFixed(1));
  }
  const i = F.nodes.length; Snd.note(340, EYE, 215, 440); out.pan = +F.nodes.slice(i).find(n => n.kind === 'pan').pan.value.toFixed(2);
  const m = F.made; Snd.note(300 - 390, EYE, 215, 440); out.far = F.made - m;
  F.step(9); out.live = F.live.length; out.left = F.made - F.cut; out.err = ERRORS; return out;`),
  v => clean(v) && v.hz.every(h => h[0] >= 3 && h[1] > 0.15 && h[1] <= 0.22) && v.hz[2][2] < 9000 && v.long <= 8 && v.pan === 0.85 && v.far === 0 && v.live === 0);

test('sound: a held sound (the Hand Vac) is one voice kept going, not a stretch played again and again; let go it winds down, taken up again it picks up, and nobody asking it runs out by itself', HUNT + '&god&noe', sound(`
  const F = fakeAudio(), saw = () => F.nodes.filter(n => n.kind === 'osc' && n.type === 'sawtooth').pop();
  F.step(0.5); Snd.playing(); const s0 = F.started, e0 = F.ended, left0 = F.made - F.cut;          // (Snd.playing(): the way out is wired first, so what is counted is only the held sound's)
  for (let i = 0; i < 180; i++) { if (i % 6 === 0) Snd.hold('vacuum', 0.9, i < 90 ? 1 : 1.1); F.step(1 / 60); }           // three seconds held, asked for every tenth of a second
  const held = { started: F.started - s0, ended: F.ended - e0, playing: Snd.playing(), from: Math.round(saw().frequency.first), names: Snd.held.join() };
  Snd.hold('vacuum', 0); F.step(0.1); Snd.hold('vacuum', 0.9); const again = F.started - s0;          // let go, and taken up again before it has stopped: the same voice
  Snd.hold('vacuum', 0); F.step(1.5); const gone = { live: F.live.length, ended: F.ended - e0, left: F.made - F.cut - left0, playing: Snd.playing() };
  const s1 = F.started; Snd.hold('vacuum', 0.9); F.step(0.3); const still = F.live.length; F.step(1.5);           // asked for once, then not again (the game paused): it runs out by itself
  const lapsed = { started: F.started - s1, still, live: F.live.length, playing: Snd.playing() };
  Snd.hold('nothing', 1); Snd.hold('vacuum', NaN); Snd.hold(); const stray = F.started - s1 - 3;
  return { held, again, gone, lapsed, stray, ui: Snd.names.includes('vacuum'), err: ERRORS };`),
  v => clean(v) && JSON.stringify(v.held) === JSON.stringify({ started: 3, ended: 0, playing: 1, from: 248, names: 'vacuum' }) && v.again === 3
    && JSON.stringify(v.gone) === JSON.stringify({ live: 0, ended: 3, left: 0, playing: 0 }) && JSON.stringify(v.lapsed) === JSON.stringify({ started: 3, still: 3, live: 0, playing: 0 })
    && v.stray === 0 && !v.ui);

test('sound: a busy minute: never more than 24 sounds at once, every source started is stopped, all of it taken apart after', HUNT + '&god', sound(`
  const F = fakeAudio(); F.keep = false;
  let beeps = 0; const sfx0 = sfx; sfx = (...a) => { const m = F.made; sfx0(...a); beeps += F.made - m; };          // core's own beeps are not this part's: they go straight out, and nobody takes them apart
  const kinds = ['roach', 'ant', 'spider', 'fly', 'moth', 'brute', 'centipede', 'widow', 'silverfish', 'larva', 'spitter'];
  let over = 0, most = 0, mostBus = 0, calls = 0, seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let f = 0; f < 3600; f++) {
    if (f % 20 === 0 && bugs().length < 36) spawn(kinds[f / 20 % kinds.length | 0], 300 + (rnd() - 0.5) * 150, 0.5, 220 + (rnd() - 0.5) * 120);
    if (f % 6 === 0) Snd.hold('vacuum', f % 900 < 450 ? 0.9 : 0, 1 + f % 450 / 4500);          // the Hand Vac too: held seven and a half seconds, let go as long, over and over
    if (f % 3 === 0) { const name = Snd.names[rnd() * Snd.names.length | 0]; if (rnd() < 0.7) Snd.at(name, p.x + (rnd() - 0.5) * 300, rnd() * 60, p.z + (rnd() - 0.5) * 300, rnd() * 1.5, 0.3 + rnd() * 2); else Snd.ui(name, rnd()); calls++; }
    if (f % 90 === 0) { const b = bugs(); if (b.length > 10) squash(b[0]); }
    if (f % 240 === 0) deg(f / 4 % 360);
    F.run(1);
    const n = Snd.playing(); if (n > most) most = n; if (n > Snd.max) over++; if (F.inBus > mostBus) mostBus = F.inBus;
  }
  const busy = { calls, made: F.made, started: F.started, stopped: F.stopped, most, mostBus, over, steps: F.kinds.buffer, fear: +Snd.fear().toFixed(2) };
  state = 'over'; for (let i = 0; i < 600; i++) F.step(1 / 60);            // the game stops: ten seconds on, every sound has run out
  return { busy, after: { live: F.live.length, ended: F.ended === F.started, left: F.made - F.cut - beeps, playing: Snd.playing(), inBus: F.inBus }, err: ERRORS };`),
  v => clean(v) && v.busy.started > 2000 && v.busy.started === v.busy.stopped && v.busy.over === 0 && v.busy.most <= 24 && v.busy.most >= 16 && v.busy.mostBus <= 24
    && JSON.stringify(v.after) === JSON.stringify({ live: 0, ended: true, left: 6, playing: 0, inBus: 0 }));

test('sound: by itself in the sandbox: footsteps of what walks near, a flyer\'s buzz, the hum and the clock of the house', HUNT + '&god&noe', sound(`
  const F = fakeAudio(), hiss = () => F.kinds.buffer || 0, saws = () => F.nodes.filter(n => n.kind === 'osc' && n.type === 'sawtooth' && n.frequency.first > 160 && n.frequency.first < 250).length;
  F.run(60 * 10); const hum = F.nodes.filter(n => n.kind === 'osc' && n.frequency.first === 60).length, clock = hiss();             // ten seconds of an empty house: stretches of hum, the clock's ticks
  const e = spawn('roach', 300, 0, 180, { brain: 'pose' }); let m = hiss(); F.run(60 * 5); const standing = hiss() - m;
  e.walk = 8; e.speed = 25; m = hiss(); F.run(60 * 5); const walking = hiss() - m; e.walk = 0;
  m = saws(); spawn('fly', 300, 8, 185, { brain: 'pose', walk: 8, speed: 25 }); F.run(60 * 5);
  return { hum, clock, standing, walking, buzz: saws() - m, most: Snd.playing(), err: ERRORS };`),
  v => clean(v) && v.hum === 3 && v.clock >= 8 && v.clock <= 9 && v.standing <= 5 && v.walking >= v.standing + 15 && v.walking <= v.standing + 21 && v.buzz >= 15 && v.buzz <= 21 && v.most < 12);

test('sound: a level\'s own sounds play from their places, each in its own time, with what follows them; starting over clears what was to come', HUNT + '&god&noe', sound(`
  const F = fakeAudio(), heard = [], at = Snd.at; Snd.at = (name, x, y, z, vol, pitch) => { heard.push([name, Math.round(x - p.x), Math.round(time * 10) / 10]); return at(name, x, y, z, vol, pitch); };
  L.sounds = [{ name: 'pipes', at: [p.x + 60, p.y + 5, p.z], first: 0.5, every: [3, 3], then: { name: 'duct', at: [p.x - 60, p.y + 5, p.z], n: [3, 3], over: 2 } },
    { name: 'moan', along: [[p.x - 50, 5, p.z], [p.x + 50, 5, p.z]], first: 1, every: [100, 200] }];
  F.run(60 * 4); const own = heard.filter(h => h[0] !== 'creak' && h[0] !== 'drip');
  L.sounds = [{ name: 'shift', at: [p.x, 5, p.z], first: 0.2, every: [0.5, 0.5], then: { name: 'duct', at: [p.x, 5, p.z], n: [4, 4], over: 30 } }];
  F.run(30); const n = heard.length; delete L.sounds; reset(); st(2); F.run(60 * 2); const after = heard.slice(n).filter(h => h[0] === 'duct').length;
  Snd.at = at;
  return { own: own.map(h => h.join(':')).join(' '), after, err: ERRORS };`),
  v => clean(v) && /^pipes:60:0\.5 (duct:-60:[\d.]+ ){0,3}moan:-?\d+:1/.test(v.own) && v.own.split(' ').filter(h => h.startsWith('pipes')).length === 2 && v.own.split(' ').filter(h => h.startsWith('duct')).length >= 3
    && v.own.split(' ').filter(h => h.startsWith('moan')).length === 1 && v.after === 0);

test('sound: the heartbeat comes up for a bug close behind, and dies down when the player faces it or it is harmless', HUNT + '&god&noe', sound(`
  const F = fakeAudio(), e = spawn('roach', 300, 0, 245, { brain: 'pose' }), beats = () => F.nodes.filter(n => n.kind === 'osc' && n.frequency.first === 66).length;
  deg(0); F.run(60 * 4); const behind = +Snd.fear().toFixed(2), b1 = beats();
  deg(180); F.run(60 * 5); const faced = Snd.fear(), b2 = beats(); F.run(60 * 3); const b3 = beats();
  e.dmg = 0; deg(0); F.run(60 * 4);
  return { behind, beats: b1, faced, fading: b2 - b1, none: beats() - b3, harmless: Snd.fear(), err: ERRORS };`),
  v => clean(v) && v.behind > 0.85 && v.beats >= 4 && v.beats <= 7 && v.faced === 0 && v.fading <= 4 && v.none === 0 && v.harmless === 0);

test('sound: in the Campaign only footsteps and buzz, and no heartbeat', '?mode=campaign&all&god&at=300,0,215', sound(`
  NOE(); const F = fakeAudio(); spawn('roach', 300, 0, 250); spawn('fly', 300, 8, 180); for (let i = 0; i < 4; i++) spawn('ant', 280 + i * 12, 0, 240); F.run(60 * 12);
  const osc = F.nodes.filter(n => n.kind === 'osc'), low = osc.filter(n => [60, 120, 180, 66, 58, 132, 116].includes(n.frequency.first)).length;
  return { steps: F.kinds.buffer, buzz: osc.length, low, fear: Snd.fear(), lvl: Snd.tune.campaign, err: ERRORS };`),
  v => clean(v) && v.steps > 10 && v.buzz > 10 && v.low === 0 && v.fear === 0 && v.lvl === 0.5);

test('sound: silent with the volume at 0 or the AudioContext not running', HUNT + '&god', sound(`
  const F = fakeAudio(); F.run(120); const on = F.made;
  S.vol = 0; F.run(120); Snd.ui('thump'); const mute = F.made - on; S.vol = 0.7;
  F.ctx.state = 'suspended'; F.run(120); Snd.ui('thump'); const asleep = F.made - on;
  F.ctx.state = 'running'; F.run(120);
  return { on, mute, asleep, back: F.made - on, err: ERRORS };`),
  v => clean(v) && v.on > 10 && v.mute === 0 && v.asleep === 0 && v.back > 0);

// the same game with sound on and off: the bot's two minutes must come out the same to the last number
const digest = with_ => test('sound ' + (with_ ? 'on' : 'off') + ': the bot\'s two minutes of hunt', HUNT, (with_ ? sound : page)(`
  const F = ${with_ ? 'fakeAudio()' : 'null'}; p.gloves = false;
  for (let f = 0; f < 60 * 120; f++) { bot(); st(1); if (F) F.step(1 / 60); }
  return JSON.stringify([p.x, p.y, p.z, p.hp, G().deaths, G().kills, enemies.map(e => [e.type, e.x, e.y, e.z, e.hp]), pickups.length, Math.random()]).length + ' chars, ' + [p.x, p.z, Math.random()].map(n => n.toFixed(6)).join(' ') + (${with_} ? ', sources ' + (F.started > 500) : '') + (ERRORS.length ? ' ' + ERRORS[0] : '');`));
const off = digest(false), on = digest(true);
test('  (the two came out the same)', '?noe', `0`, () => typeof off === 'string' && on === off + ', sources true');

// ================= the Campaign is as it was =================
const campaign = only => { try { return execFileSync(process.execPath, [path.join(__dirname, 'test-campaign.js')], { env: { ...process.env, TBH_ONLY: only }, encoding: 'utf8' }); } catch (e) { return String(e.stdout || e.message); } };
const bare = campaign(''), mine = campaign('modes,audio');
test('the Campaign\'s tests give the same results with modes and audio loaded as without any part', '?noe', JSON.stringify(mine.trim().split('\n').pop() + (mine === bare ? ', line for line the same' : ', but DIFFERENT from the run without')),
  () => mine === bare && /all \d+ passed/.test(mine));

// what the bot's games came to
for (const diff in runs) {
  const rs = runs[diff], died = rs.filter(v => v.end.startsWith('died')), secs = rs.flatMap(v => v.rows.map(r => r[0])), lost = rs.flatMap(v => v.rows.map(r => r[1]));
  console.log('bot, ' + diff + ': ' + died.length + ' of ' + rs.length + ' games lost within 8 rounds' + (died.length ? ' (' + died.map(v => v.end).join(', ') + ')' : '') + '; a round took ' + Math.min(...secs) + ' to ' + Math.max(...secs)
    + ' s (' + Math.round(secs.reduce((s, n) => s + n, 0) / secs.length) + ' on average) and cost ' + (lost.reduce((s, n) => s + n, 0) / lost.length).toFixed(1) + ' hearts on average, ' + Math.max(...lost) + ' at worst');
}
if (own) console.log('bot, easy, on the kitchen\'s own vents: ' + own.rows.length + ' rounds cleared (' + own.end + '), ' + own.rows.map(r => r[0]).join(', ') + ' s');
done();
