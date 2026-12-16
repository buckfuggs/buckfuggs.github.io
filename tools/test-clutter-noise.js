// Tests for js/clutter-noise.js: the clutter that clatters when he walks into it fast or lands on it (a sound, and a noise the
// bugs and the stalker hear), by the colour names the level parts list in L.NOISE.
// Run:  node tools/test-clutter-noise.js
'use strict';
process.env.TBH_ONLY = 'house,modes,audio,rig,models-,nav,ai,huddles,prowler,stealth,clutter';
const { test, done } = require('./harness');
const Q = '?mode=hunt&noe&god&stalker=off';

const PRE = `
var heard = []; on('noise', (x, y, z, l) => heard.push(+l.toFixed(2)));
var played = []; var at0 = Snd.at; Snd.at = (n, x, y, z, v, k) => { played.push(n); return at0(n, x, y, z, v, k); };
// a thing of that colour standing on the floor 20 cm in front of him (he faces -z at the start place, turned to it)
var lastB = null;
var thing = (colour, h, z) => { if (lastB) { removeBox(lastB); lastB = null; } p.x = 576; p.y = 0; p.z = z || 252; p.vx = p.vy = p.vz = 0; p.yaw = 0; st(2); const b = addBox({ x0: p.x - 8, y0: 0, z0: p.z - 34, x1: p.x + 8, y1: h || 12, z1: p.z - 22, mat: 'W', color: L.C[colour] || colour }); return (lastB = b); };
var back = frames => { K.s = true; st(frames); K.s = false; };
var into = (frames, how) => { heard.length = 0; played.length = 0; K.w = true; if (how) K[how] = true; st(frames); K.w = false; if (how) K[how] = false; return { heard: heard.slice(), played: played.filter(n => /clank|crinkle|rattle/.test(n)) }; };
`;
const run = body => PRE + '(() => {' + body + '})()';
const T = (name, q, body, ok) => test(name, q, run(body), ok);

T('the table: every name in L.NOISE is a colour of the house, each has one of the three sounds, and the boxes of those colours are found by their colour', Q,
  `var n = 0, by = {}; for (const b of solids) { const s = ClutterNoise.sound(b); if (s) { n++; by[s[0]] = (by[s[0]] || 0) + 1; } }
   var names = Object.keys(L.NOISE), bad = names.filter(k => !L.C[k] || !/^(clank|crinkle|rattle)$/.test(L.NOISE[k])), unused = names.filter(k => !solids.some(b => b.color === L.C[k]));
   return { n, by, names: names.length, bad, unused, wall: ClutterNoise.sound(solids[0]), err: ERRORS };`,
  v => v.err.length === 0 && v.n > 150 && v.names >= 80 && !v.bad.length && v.unused.length === 0 && v.by.clank > 20 && v.by.crinkle > 20 && v.by.rattle > 20 && v.wall === undefined);

T('the farmhouse has its table too', '?mode=hunt&noe&god&stalker=off&level=farmhouse',
  `var names = Object.keys(L.NOISE || {}); return { level: L === LEVELS.farmhouse, names, n: solids.filter(b => ClutterNoise.sound(b)).length, err: ERRORS };`,
  v => v.err.length === 0 && (!v.level || (v.names.length >= 2 && v.n >= 1)));

T('walking into a can: a clank, and a noise of 0.2 to 0.5; running into it is louder; crouched it is silent', Q,
  `thing('livingCan'); var walk = into(40), l1 = ClutterNoise.last && ClutterNoise.last.name;
   reset(); state = 'play'; thing('livingCan'); var ran = into(40, 'run');
   reset(); state = 'play'; thing('livingCan'); p.creep = true; var crept = into(90, 'creep');
   return { walk, l1, ran, crept, err: ERRORS };`,
  v => v.err.length === 0 && v.walk.played.join() === 'clank' && v.walk.heard.length === 1 && v.walk.heard[0] >= 0.2 && v.walk.heard[0] < 0.4 && v.l1 === 'livingCan'
    && v.ran.heard.length === 1 && v.ran.heard[0] > v.walk.heard[0] && v.ran.heard[0] <= 0.5 && v.crept.heard.length === 0 && v.crept.played.length === 0);

T('once however long he pushes at it, and once every 2 seconds for the same kind of thing if he walks into it again; a bag crinkles, a bowl rattles, a wall is silent', Q,
  `thing('livingCan'); var long = into(100).heard.length; back(15); var soon = into(30).heard.length; back(15); st(60); var more = into(30).heard.length;
   reset(); state = 'play'; thing('livingChipBag'); var bag = into(40).played.join();
   reset(); state = 'play'; thing('bedroomBowl'); var bowl = into(40).played.join();
   reset(); state = 'play'; thing('wallHall'); var wall = into(40);
   return { long, soon, more, bag, bowl, wall, err: ERRORS };`,
  v => v.err.length === 0 && v.long === 1 && v.soon === 0 && v.more === 1 && v.bag === 'crinkle' && v.bowl === 'rattle' && v.wall.heard.length === 0 && v.wall.played.length === 0);

T('landing on it is heard too; stepping gently onto it is not', Q,
  `var b = thing('utilityTin', 6, 300); p.z = b.z1 - 3; p.y = 24; p.onGround = false; heard.length = 0; played.length = 0; st(40); var drop = { heard: heard.slice(), played: played.filter(n => /clank/.test(n)) };
   reset(); state = 'play'; b = thing('utilityTin', 6, 300); p.z = b.z1 - 3; p.y = 6.5; p.onGround = false; heard.length = 0; played.length = 0; st(40);
   return { drop, soft: heard.slice(), on: Math.round(p.y), err: ERRORS };`,
  v => v.err.length === 0 && v.drop.played.length === 1 && v.drop.heard.some(l => l >= 0.2 && l <= 0.5) && v.soft.length === 0 && v.on === 6);

T('the stalker hears it: he runs into a can 120 cm from it in the dark, and it turns to look', Q.replace('stalker=off', 'stalker=longone'),
  `var e = Prowler.bug, a = e.ai; a.hunger = 9999; AI.dark = true; p.torch = false; thing('livingCan'); st(4);
   var s = Nav.nearest(p.x + 120, 2, p.z, 60, 2); e.x = s.x; e.y = s.y; e.z = s.z; e.up = s.up.slice(); e.nv = null; Nav.attach(e); st(4); var m0 = e.mood;
   into(30, 'run'); var ms = [m0]; for (var i = 0; i < 150; i++) { st(1); if (ms[ms.length - 1] !== e.mood) ms.push(e.mood); }
   return { ms, by: a.know && a.know.by, err: ERRORS };`,
  v => v.err.length === 0 && v.ms[0] === 'roam' && v.ms.includes('alert') && v.by === 'noise');

done();
