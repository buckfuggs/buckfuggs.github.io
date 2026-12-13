// Checks for the piano in the living room (levels/house-living.js) and its keys (js/piano.js): the keys and their notes, walking up
// the keyboard, a black key, jumping on one key, a bug on the keys, the noise the bugs hear, and the kitchen (no piano) left alone.
// Snd.note is swapped for a recorder: there is no sound under the harness.
// Run:  node tools/test-piano.js
'use strict';
process.env.TBH_ONLY = 'house';
const H = require('./harness'), test = H.test;
const Q = '?mode=campaign&level=house&all&noe';
const REC = `var notes = [], loud = []; Snd.note = (x, y, z, hz, vol) => notes.push(+hz.toFixed(1)); on('noise', (x, y, z, l) => loud.push(l)); `;
const HZ = n => +(440 * Math.pow(2, (n - 49) / 12)).toFixed(1);
// put the player on the key with note n, at x
const ON = (n, x) => `var k = L.piano.keys.find(k => k.n === ${n}); p.x = ${x}; p.z = (k.b.z0 + k.b.z1) / 2; p.y = k.b.y1; p.vx = p.vy = p.vz = 0; `;

test('88 keys, A0 to C8, 52 white and 36 black, a black one after A, C, D, F and G', Q, `(function () {
  const ks = L.piano.keys, white = ks.filter(k => k.b.y1 === 68.5), black = ks.filter(k => k.b.y1 === 70.5);
  const names = ['A', 'A#', 'B', 'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#'], bad = ks.filter((k, i) => k.n !== i + 1 || (names[i % 12].length === 2) !== (k.b.y1 === 70.5));
  return [ks.length, white.length, black.length, bad.length, ks[0].b.z1 > ks[87].b.z1]; })()`,
  v => v[0] === 88 && v[1] === 52 && v[2] === 36 && v[3] === 0 && v[4]);
test('walking up the keyboard plays the white keys one after another, rising; standing still plays nothing more', Q + '&at=88,68.5,455',
  REC + `NOE(); deg(0); K.w = true; st(90); K.w = false; st(30); var n1 = notes.length; st(60); [notes.length, n1, notes.every((h, i) => !i || h > notes[i - 1]), notes[0], loud.length, loud[0], pos()]`,
  v => v[1] >= 20 && v[0] === v[1] && v[2] && v[4] === v[1] && v[5] === 0.25 && v[6].y === 68.5);
test('middle C, then C sharp on its black key', Q + '&at=88,68.5,455', REC + `NOE(); notes.length = 0; ${ON(40, 88)} st(5); ${ON(41, 75)} st(5); [notes, pos()]`,
  v => v[0].length === 2 && v[0][0] === HZ(40) && v[0][1] === HZ(41) && v[1].y === 70.5);
test('jumping on one key plays it again when you land', Q + '&at=88,68.5,455', REC + `NOE(); ${ON(49, 88)} notes.length = 0; st(5); J.jump = true; st(60); notes`,
  v => v.length === 2 && v[0] === 440 && v[1] === 440);
test('a bug walking on the keys plays them, and makes no noise for the others', Q + '&at=200,0,400&bugs=roach@78,68.5,400@walk=12', REC + `st(240); [notes.length, loud.length, enemies.length]`,
  v => v[0] >= 6 && v[1] === 0 && v[2] === 1);
test('the kitchen has no piano, and nothing goes wrong', '?mode=campaign&all&noe', REC + `st(60); [!!L.piano, notes.length, ERRORS.length]`,
  v => !v[0] && v[1] === 0 && v[2] === 0);
test('the ways into the piano, walked: under it, and in by the empty pedal slot', Q + '&at=120,0,395', `NOE(); deg(-90); K.w = true; st(30); J.jump = true; st(40); K.w = false; pos()`,
  v => v.x < 68 && v.y === 12 && v.g);
test('in the crack of the sofa, between the seat cushions', Q + '&at=420,46,443', `NOE(); st(30); pos()`, v => v.y === 34 && v.g);
H.done();
