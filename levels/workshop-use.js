// The workshop's things for the Use key in the Deathmatch (js/usables.js: how a table is written). Read only there: the Hunt and the
// Campaign in the same room are as they were. Boxes are found by region, so nothing here changes the level as built or baked.
//   the power strip   under the desk: the bench lamp, the printer, the scope and the laptop are on it. Switched off, the room is dark for
//                     `secs` s.
//   the shop vac      its switch is low on its south side: whoever is near the hose's mouth is drawn in and blown out of its top, onto the
//                     piano's keys.
//   the cart          kicked from its east end (or by whoever is on its top) it rolls west, with who and what is on it; from its west end
//                     it is kicked back. It stands high: only its four legs run into someone on the floor, the shelves pass over him.
//   the board         that leans up to the printer shelf: kicked flat, from the shelf or from the floor. A jump off the bench or the
//                     cart's top still gets up there, and from the shelf it is a drop to the floor.
//   the paint can     on the shelf over the tool board: shoved off onto whoever is at the foot of the wall.
//   the fallboard     the piano's lid over its keys, slammed on whoever is on them.
//   the treadles      of the reed organ, behind the piano: pumped, they blow whoever is in the gap up onto the piano, the one at them too.
(function () {
  'use strict';
  const L = window.LEVELS && window.LEVELS.workshop; if (!L) return;
  const ROLL = 100;                                                             // how far the cart rolls (cm, west)
  const DECK = [518, 88, 226, 602, 97, 287], GAP = [47, 0, 230, 59, 60, 352];     // the cart's top; the gap behind the piano, as high as the treadles' wind takes hold
  const west = h => [h[0] - ROLL, h[1], h[2], h[3] - ROLL, h[4], h[5]];
  // the lines the cart's legs roll along, on the floor: as it goes, and as it comes back
  const LEGS = [[414, 0, 225, 514, 6, 230], [414, 0, 283, 514, 6, 288]], BACK = [[506, 0, 225, 606, 6, 230], [506, 0, 283, 606, 6, 288]];
  // the fallboard's two knobs, round, big enough to see from the keys and a little bright (the piano stands in the dark): up, and down
  const KNOBS = [[116.9, 78.7, 120.3, 81.9], [124, 73.6, 127, 76.2]].map(([x0, y0, x1, y1]) => [262, 318].map(z => [x0, y0, z - 0.9, x1, y1, z + 2.4, [0.86, 0.62, 0.18], true, true]));
  let blown = -9;                                                               // when the treadles last blew
  const chord = t => { if (Snd.note) for (const [z, hz] of [[232, 32.7], [240, 41.2], [249, 49], [262, 65.4], [275, 77.8]]) Snd.note(122, 70, z, hz, 1); };

  L.use = {
    things: [
      // the power strip under the desk
      { name: 'powerstrip', kind: 'dark', text: 'switch off the power strip', spot: [298, 0, 3, 334, 4.4, 9], at: [328, 4, 6], secs: 10, cd: 30, dim: 0.08, zap: false,
        did: 'switched off the power strip', sub: 'The lamp, the printer and the screens are off for # seconds.', soon: 'The strip has tripped. Give it a moment.',
        hide: [[527, 131, 177, 543, 132, 195], [636, 84, 255, 637, 88, 270], [636, 124, 240, 637, 127, 272], [346, 80, 23, 379, 101, 24], [524, 130, 96, 547, 145, 96.5]],
        // (and a dark cover a little bigger over each: at a distance the lit edges glint through the thin ones)
        cover: [[526.3, 131, 176.3, 543.7, 132, 195.7], [636, 83.5, 254.5, 637, 88.5, 270.5], [636, 123.5, 239.5, 637, 127.5, 272.5], [345.5, 79.5, 23.5, 379.5, 101.5, 24.5], [523.5, 129.5, 96, 547.5, 145.5, 97], [56.4, 90.6, 590.2, 57, 93.2, 596.8]],      // (the last: the console organ's pilot lamp)
        button: { at: [329.5, 3.5, 6], n: [0, 1, 0], r: 1.5, c: [1, 0.22, 0.08] },
        bots: { spots: [[316, 0, 15]] } },
      // the shop vac: the switch on its south side, the hose's mouth to the east
      { name: 'vac', kind: 'pull', text: 'switch on the shop vac', spot: [195, 5, 265, 205, 17, 267], at: [200, 11, 266], secs: 8, cd: 12, pull: 42, speed: 36, take: 5, mouth: [252, 3, 250],
        out: [200, 56, 250], throw: [-70, 100, 25],
        button: { at: [200, 11.4, 266.3], n: [0, 0, 1], r: 2.8, c: [0.25, 1, 0.35] },
        bots: { spots: [[200, 0, 272]] } },
      // the service cart, rolled west and back
      { name: 'cart', kind: 'move', text: ['kick the cart', 'kick the cart back'], boxes: [[514, 0, 225, 606, 96, 288]], steps: [[-ROLL, 0, 0, 1]], toggle: true, carry: true, crush: 8, sound: 'rattle',
        get spot() { return this.state === 2 ? [[413, 0, 225, 419, 96, 288], west(DECK)] : [[601, 0, 225, 607, 96, 288], DECK]; },
        zone: [412, 0, 223, 608, 110, 290],
        bots: { spots: [[611, 0, 227.5], [409, 0, 227.5]], want: cartJob } },
      // the board up to the printer shelf
      { name: 'board', kind: 'swap', text: 'kick the board flat', spot: [560, 0, 380, 641, 81.5, 392], up: [[560, 0, 380, 636, 81, 392]], down: [[525, 0, 380, 636, 2, 392]], back: 35, crush: 8, falls: true, sound: 'clank', zone: [558, 3.5, 378, 637, 92, 394],
        bots: { spots: [[642, 81, 386]], want: 'block', pad: 2, prey: [[560, 3, 380, 636, 90, 392], [525, 0, 380, 636, 2, 392]] } },
      // the paint can over the tool board
      { name: 'paint', kind: 'move', text: 'shove the paint can off', boxes: [[95, 197, 7, 105, 227, 17]], steps: [[0, 0, 25, 0.35], [0, -197, 0, 0.75, 'fall']], back: 40, crush: 22, lands: 'clank',
        bots: { spots: [[123, 197, 14]], pad: 3 } },
      // the piano's fallboard, with its two brass knobs
      { name: 'lid', kind: 'swap', text: 'slam the lid on the keys', up: [[115, 78, 225, 118, 82, 357]], down: [[115, 72, 225, 129, 74, 357]], back: 12, crush: 14, sound: 'thump', zone: [114, 64, 224, 131, 90, 359],
        get marks() { return KNOBS[this.state ? 1 : 0]; },
        // (a loud low chord; whoever was on the keys is knocked off them, to the floor)
        onTip(t) { chord(t); for (const b of Use.bodies()) if (Use.inBox(b, [115, 73, 225, 129, 80, 357])) { b.vx = 45; b.vy = 45; b.onGround = false; b.launchT = 0.5; } },
        bots: { spots: [[122, 80, 360.5]], prey: [115, 66, 225, 129, 76, 357] } },
      // the reed organ's treadles, behind the piano
      { name: 'organ', kind: 'toss', near: true, text: 'pump the treadles', spot: [46.5, 8, 250, 53.5, 24, 333], at: [53, 6, 292], zones: GAP, cd: 4, sound: 'launch', pitch: 0.7, loud: 0.6,
        get v() { blown = time; return [0, 255, 0]; } }      // (no spots for the exterminators: their map does not go in behind the piano)
    ],
    update() {
      // the treadles' wind: straight up till over the top of the electric piano, then to the piano's side
      if (time - blown < 2.5) for (const b of Use.bodies()) if (b.launchT > 0 && !b.onGround && !b.cling && Use.inBox(b, [47, 0, 230, 62, 280, 352])) { b.launchT = 1; b.vx = b.y > 181 ? 26 : 0; }
      // what comes back onto the cart's shelves while it is rolled away lies on them there
      if (Use.state('cart') === 2) for (const k of pickups) if (!k.taken && k.x > 514 && k.x < 606 && k.z > 225 && k.z < 288 && k.y > 12 && k.y < 100) k.x -= ROLL;
    },
    reset() { blown = -9; }
  };
  // the cart: kicked at someone where its legs roll, from the end it is kicked from now
  function cartJob(e, s) {
    const st = Use.state('cart'), i = st === 2 ? 1 : 0; if (st === 1 || !s[i]) return -1;
    return Use.prey(e, s, b => (i ? BACK : LEGS).some(h => Use.inBox(b, h, 1))) < 0 ? -1 : i;
  }
})();
