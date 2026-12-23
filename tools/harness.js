// Runs the game's scripts in Node with a fake page, so the game's logic can be tested without a browser.
// Nothing is drawn: the canvas and WebGL are stand-ins that swallow every call.
//
//   const { test, done } = require('./harness');
//   test('name', '?all&at=200,0,150', `NOE(); deg(0); K.w = true; st(60); pos()`, v => v.z < 150);
//   done();
//
// Inside the test code (it runs in the page's own scope, so every game global is there):
//   st(n)        run n frames of 1/60 s            pos()   {x, y, z, cl: clinging, g: on ground, hp}
//   deg(yaw, pitch)  aim the player, in degrees    NOE()   remove every bug
//   stDraw(n)    n frames, each one also drawn (into the stand-in): runs the models' code, anything that throws lands in ERRORS
// Random numbers are seeded, so a test gives the same answer every run.
//
// test(name, query, code, ok, { only: 'nav,ai' }) or the environment's TBH_ONLY=nav,ai leaves out the optional part files
// (rig, models-*, nav, audio, ai, carve, modes, tonight, huddles, kills, rifle, rocket, ammo, signs, the new weapons, the house level) other than the ones named: use it so that a part
// somebody else is in the middle of writing cannot break your tests. { only: '' } loads none of them.
// An address that does not name death= gets death=off: no death beat (js/death.js), so a death is as instant as before it existed.
// An address that does not name tonight= gets tonight=none added: a plain night (js/tonight.js),
// and so no random number drawn for it. Name it to test a night. One that does not name huddles= gets huddles=none: no huddles
// asleep in the hollow things (js/huddles.js), and no random number drawn for them.
// One that does not name dark=, litter=, pace= or cat= gets each =off: no battery and no lamps out (js/dark.js), no crumbs put down
// (js/loud.js), the bugs coming steadily as they did (js/pace.js), no cat (js/cat.js). One that does not name parts= gets parts=off: no scavenger hunt (js/parts.js).
// boot(query, { gl }) (or test(..., { gl })) hands the game that object as its WebGL context, in place of the stand-in that swallows
// every call: a stand-in of your own that records the calls (tools/test-instancing.js has one).
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const HELPERS = `state = 'play';
var st = n => { for (let i = 0; i < n; i++) update(1 / 60); };
var pos = () => ({ x: +p.x.toFixed(1), y: +p.y.toFixed(1), z: +p.z.toFixed(1), cl: !!p.cling, g: p.onGround, hp: p.hp });
var deg = (y, pi) => { p.yaw = y * Math.PI / 180; p.pitch = (pi || 0) * Math.PI / 180; };
var NOE = () => { enemies.length = 0; st(3); };
var stDraw = n => { for (let i = 0; i < n; i++) { update(1 / 60); draw(); } };`;

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// boot(query, { page, seed, quiet }) loads every <script> of the page, in order, and returns { run(code), errors, w }
function boot(query = '', opts = {}) {
  if (!/[?&]tonight=/.test(query)) query += (query.includes('?') ? '&' : '?') + 'tonight=none';
  if (!/[?&]death=/.test(query)) query += (query.includes('?') ? '&' : '?') + 'death=off';
  if (!/[?&]huddles=/.test(query)) query += (query.includes('?') ? '&' : '?') + 'huddles=none';
  if (!/[?&]dark=/.test(query)) query += (query.includes('?') ? '&' : '?') + 'dark=off';
  if (!/[?&]litter=/.test(query)) query += (query.includes('?') ? '&' : '?') + 'litter=off';
  if (!/[?&]pace=/.test(query)) query += (query.includes('?') ? '&' : '?') + 'pace=off';
  if (!/[?&]cat=/.test(query)) query += (query.includes('?') ? '&' : '?') + 'cat=off';
  if (!/[?&]parts=/.test(query)) query += (query.includes('?') ? '&' : '?') + 'parts=off';
  const page = path.join(ROOT, opts.page || process.env.TBH_PAGE || 'index.html'), dir = path.dirname(page), html = fs.readFileSync(page, 'utf8');
  const noop = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : noop, apply: () => noop, construct: () => noop, set: () => true });
  const quiet = opts.quiet !== false, con = quiet ? { log() {}, warn() {}, info() {}, error: console.error } : console;
  // with opts.gl: the canvas named 'gl' gives that as its context (and keeps its width and height); everything else is the stand-in
  const canvas = opts.gl && new Proxy({ width: 960, height: 540 }, { get: (t, k) => k === 'getContext' ? () => opts.gl : k in t ? t[k] : noop, set: (t, k, v) => { t[k] = v; return true; } });
  const doc = opts.gl ? new Proxy(noop, { get: (t, k) => k === 'getElementById' ? id => id === 'gl' ? canvas : noop : noop }) : noop;
  const w = { document: doc, location: { search: query, pathname: '/index.html' }, addEventListener() {}, requestAnimationFrame() {}, performance: { now: () => 0 },
    innerWidth: 960, innerHeight: 540, URLSearchParams, setTimeout() {}, console: con, __rnd: seeded(opts.seed || 1) };
  w.window = w; vm.createContext(w);
  vm.runInContext('Math.random = __rnd;', w);
  const errors = [], re = /<script(?:\s+src="([^"]+)")?\s*>([\s\S]*?)<\/script>/g;
  let m;
  // TBH_ONLY=nav,ai (or opts.only) loads, of the optional part files, only those whose path contains one of these words.
  // The parts every test needs (levels/kitchen, core, render, bugs, player, hud, main, meshkit) always load.
  const OPTIONAL = /js\/(rig|loud|dark|pace|cat|parts|models-|nav|audio|ai|carve|modes|tonight|tilt|huddles|kills|shots|rifle|rocket|ammo|signs|secrets|blueprint|traps|prowler|stealth|lure|clutter|saltrifle|swatter|canair|vacuum|bugbomb|cherry|glass|nailer)|house/, only = opts.only !== undefined ? opts.only : process.env.TBH_ONLY;
  const keep = only === undefined ? null : String(only).split(',').filter(Boolean);
  while ((m = re.exec(html))) {
    const name = m[1] || 'inline script';
    if (keep && m[1] && OPTIONAL.test(m[1]) && !keep.some(k => m[1].includes(k))) continue;
    let code = m[1] ? fs.readFileSync(path.join(dir, m[1]), 'utf8') : m[2];
    if (process.env.TBH_FAST) code = code.replace('const N = 256, d = new Uint8Array', 'const N = 1, d = new Uint8Array');   // only for testing a saved version that paints its textures even with no screen
    try { vm.runInContext(code, w, { filename: name }); }
    catch (e) { errors.push(name + ': ' + (e.stack || e.message).split('\n').slice(0, 3).join(' | ')); }
  }
  try { vm.runInContext(HELPERS, w); } catch (e) { errors.push('helpers: ' + e.message); }
  return { w, errors, run: code => vm.runInContext(code, w) };
}

let fails = 0, count = 0;
// test(name, query, code, ok): boots a fresh page, runs the code, and checks its value with ok(value). No ok: just prints the value.
function test(name, query, code, ok, opts) {
  count++;
  const g = boot(query, opts);
  let v, err = g.errors.length ? g.errors.join(' ; ') : null;
  if (!err) try { v = g.run(code); } catch (e) { err = (e.stack || e.message).split('\n').slice(0, 4).join(' | '); }
  let pass = !err;
  if (pass && ok) try { pass = !!ok(v); } catch (e) { pass = false; err = 'check threw: ' + e.message; }
  if (!pass) fails++;
  console.log((pass ? 'ok   ' : 'FAIL ') + name + '  ' + (err ? 'ERROR ' + err : JSON.stringify(v)));
  return v;
}
function done() { console.log(fails ? `\n${fails} of ${count} FAILED` : `\nall ${count} passed`); process.exitCode = fails ? 1 : 0; }

module.exports = { boot, test, done, ROOT };
