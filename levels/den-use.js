// The den's things for the Use key in the Deathmatch (js/usables.js: how a table is written). Read only there: the Hunt and the
// Campaign in the same room are as they were. Boxes are found by region, so nothing here changes the level as built or baked.
//   powerstrip   the red switch of the power strip under the desk: the monitors, the computer and the strip of coloured light go off, and the room is dark
//   bass         the keyboard on the desk: the subwoofer under its left end throws whoever is by it out and up
//   can          the green can at the desk's right end, shaken: a jet of it along the desk to the west, over the keyboard
//   gaslift      the lever of the gaming chair (on its post, or either armrest's): whoever is on the chair is thrown up and over onto the desk
//   pizza        the tower of pizza boxes by the trash: its top four are shoved off to the north; put back after `back` s
//   ramp         the blanket that is the slope up onto the bed: pulled down into a heap on the floor; put back after `back` s. (The bed is
//                still got onto by the gloves, up its sides or the headboard.)
//   cables       the computer kicked: the cables on the floor on its left are live for a few seconds
// Numbers are guesses for Greg to tune. tools/test-use-den.js
(function () {
  'use strict';
  const L = window.LEVELS && window.LEVELS.den; if (!L) return;
  const RED = [1, 0.2, 0.12], PINK = [1, 0.35, 0.9];
  const KEY = [124, 78.5, 46.5, 128, 79, 50.5];      // the lit key of the keyboard
  const STEEL = [0.7, 0.72, 0.75], POWER = { at: [232.5, 9, 52], n: [0, 0, 1], r: 1.6, c: [0.25, 1, 0.4] }, POWER_OFF = { ...POWER, c: [0.05, 0.1, 0.06], off: true };      // the computer's power button, on its front; with the strip kicked off
  // the monitors' screens, the computer's side and the strip of light, a little bigger: covered in the dark so that no edge of them shows from across the room
  const LIT = [[43, 93, 21.9, 101, 127, 22.7], [113, 89, 21.9, 187, 133, 22.7], [199, 93, 21.9, 257, 127, 22.7], [219.2, 5.6, 9.6, 220, 44.4, 48.4], [223.6, 11.5, 52.4, 240.4, 46.4, 54],      // (and its front's two fans)
    [0, 239.4, 0, 420, 242.6, 0.9], [0, 239.4, 459.1, 308, 242.6, 460], [0, 239.4, 0, 0.9, 242.6, 460], [419.1, 239.4, 0, 420, 242.6, 328]];
  L.use = { things: [
    // the power strip: everything plugged into it goes off (the fridge and the clock are on the other outlet, and stay lit)
    { name: 'powerstrip', kind: 'dark', text: 'kick the power strip off', spot: [150, 0, 3, 186, 4, 9], at: [181, 4, 6], secs: 10, cd: 30, dim: 0.08,
      hide: [[40, 88, 21, 260, 136, 23], [219, 5, 9, 221, 45, 49], [109, 76, 51, 171, 78, 53], [179, 3, 4, 184, 4.5, 8], [0, 239, 0, 420, 243, 460]], cover: [KEY].concat(LIT), button: { at: [181.5, 3.5, 6], n: [0, 1, 0], r: 1.5, c: [1, 0.22, 0.08] },
      did: 'kicked the power strip off', sub: 'The desk is off for # seconds.', over: 'The desk is back on.', soon: 'It is still starting up. Give it a moment.',
      bots: { spots: [[178, 0, 16]] } },
    // the keyboard's lit key: the subwoofer thumps
    { name: 'bass', kind: 'toss', text: 'drop the bass', spot: [110, 76, 36, 170, 79, 52], at: [58, 18, 28], zones: [30, 0, 0, 110, 60, 90], out: 100, up: 90, cd: 8,
      sound: 'thump', pitch: 0.45, loud: 0.8, shake: 0.4, color: [0.55, 0.5, 0.6], soon: 'The subwoofer is still rattling.', marks: [[...KEY, PINK, 1]],
      bots: { spots: [[104, 76, 46], [126, 76, 57]], pad: 12 } },
    // a shaken can: it goes off along the desk, over the keyboard, at the height of his chest
    { name: 'can', kind: 'fire', text: 'shake the can', spot: [236.7, 76, 36.7, 243.3, 88, 43.3], from: [236, 80.5, 41], dir: [-1, 0, 0], dmg: 12, cd: 4, pad: 2, foam: [0.75, 0.95, 0.4], sound: 'fizz', pitch: 1,
      soon: 'It has gone flat. Let it settle.', bots: { spots: [[248, 76, 38]], prey: [60, 76, 37, 234, 86, 45] } },
    // the chair's gas lift: an ejector seat, up and over onto the desk (its worker too, if he is on it)
    { name: 'gaslift', kind: 'toss', text: 'pull the seat lever', spot: [[146, 7, 121, 154, 20, 129], [120, 56, 120, 124.8, 70, 128], [175.2, 56, 120, 180, 70, 128]], at: [150, 57, 124], zones: [118, 56, 96, 182, 160, 162], v: [0, 170, -44], cd: 5,
      sound: 'launch', pitch: 0.8, soon: 'The gas lift is filling up again.', near: true,
      // (the lever: a steel arm out of the column with a red knob, and a red knob inside each arm post)
      marks: [[153, 11.4, 124.4, 159, 12.6, 125.6, STEEL], [157.6, 10.2, 123.2, 161.2, 13.8, 126.8, RED, true, true], [123.4, 59.4, 121.9, 126.4, 63.2, 126.1, RED, true, true], [173.6, 59.4, 121.9, 176.6, 63.2, 126.1, RED, true, true]],
      bots: { spots: [[160, 0, 118], [140, 0, 118], [140, 0, 133], [160, 0, 133]] } },
    // the pizza tower: its top four boxes, shoved off from behind
    { name: 'pizza', kind: 'move', text: 'shove the pizza boxes', spot: [95, 0, 351, 135, 28, 392], boxes: [[95, 12, 351, 135, 28, 392]], steps: [[0, 0, -44, 0.35], [0, -12, 0, 0.25, 'fall']], crush: 14, back: 40,
      zone: [[94, 12, 350, 136, 36, 393], [94, 0, 306, 136, 16, 348]],
      bots: { spots: [[126, 0, 395], [139, 0, 372]], pad: 2 } },
    // the blanket's slope up to the bed: pulled down by the red tag at its top or from its foot; an exterminator does it from the top, backing off or with someone on it
    { name: 'ramp', kind: 'swap', text: 'yank the blanket down', spot: [222, 0, 170, 286, 53, 250], up: [[222, 0, 170, 282, 52, 250]], down: [[222, 0, 170, 282, 2, 250], [238, 2, 182, 270, 4, 238]], back: 30, sound: 'scrape', marks: [[284, 53, 206, 287, 53.4, 214, [0.75, 0.25, 0.2]]],
      zone: [220, 0, 166, 283.5, 58, 254],
      bots: { spots: [[288, 53, 210]], want: 'block', prey: [222, 0, 170, 282, 58, 250] } },
    // the computer, kicked: the cables on its left are live
    { name: 'cables', kind: 'burn', text: 'kick the computer', spot: [220, 0, 6, 244, 48, 52], zones: [184, 0, 12, 219, 5, 54], secs: 4, fuse: 0.5, every: 0.4, dmg: 4, cd: 10, fx: 'spark', sound: 'zap',
      puffs() { for (let i = 0; i < 3; i++) { const u = Math.random(); puff(188 + 30 * u, 1.6, 20.6, 4, [0.7, 0.9, 1], 45, 0.35, 110, 0.4); puff(196.6, 1.6, 31 + 22 * u, 4, [0.7, 0.9, 1], 45, 0.35, 110, 0.4); } },      // (sparks all along the two cables)
      soon: 'It is still smoking.', get button() { return window.Use && Use.on('powerstrip') > 0 ? POWER_OFF : POWER; }, bots: { spots: [[250, 0, 34], [222, 0, 60]], pad: 14 } }
  ] };
})();
