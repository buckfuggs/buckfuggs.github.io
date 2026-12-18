// Secrets, a part of levels/farmhouse.js (see there; js/secrets.js is what the game does with them): three small sealed places, one
// on each floor, each with a way to tell it is there and a way in that moves a piece of the house (the use key, G). Knocking on a
// wall over one sounds hollow, and what is in there rattles. The cutter opens the second and the third too, if you know where;
// not the first (stone and dirt).
//
//   behind a loose stone          cellar. A stone at the foot of the retaining wall (x 480-492, z 226-242, 12 high) is loose: pushed,
//                                 it grinds back into a hollow dug in the dirt behind (x 492-526, z 218-250, 24 high), where the
//                                 bottles and the good jam were kept. Tell: it stands proud with no mortar round it, crumbs of
//                                 mortar lie at its foot, and a trail of ants runs to it from the broken jar by the shelves.
//   behind the clock              parlour. In the trunk of the long-case clock one weight hangs low, in reach: pulled, it runs down
//                                 and a panel at the back of the case goes up (the panel answers too). Through it, a shelf between
//                                 the studs of the hall wall (x 442-478, z 248-258, at 40): a tobacco tin, a roll of notes, a watch.
//                                 Tell: the square let into the back of the trunk.
//   at the back of the wardrobe   bedroom. From the shoe box in the wardrobe, a board in its back (z 25-37, 16-30 over the floor)
//                                 slides aside: behind it a shelf between the studs of the wall (x 308-318, z 4-38), with letters
//                                 and a ring box. Tell: the board is of paler wood, with a knot hole to pull it by.
//
// What the game reads is as in levels/house-secrets.js: L.secrets, L.movers (each with the check tools/test-farmhouse.js opens it
// by), L.trails.
(function () {
  'use strict';
  const L = LEVELS.farmhouse, box = L.put, C = L.C, T = L.T, K = L.kit, paint = L.paint, U = L.UP, CE = L.CELLAR;
  paint('sStone', [0.68, 0.67, 0.62], T.stone); paint('sMortar', [0.74, 0.72, 0.66], T.plain); paint('sStraw', [0.70, 0.60, 0.34], T.plain);
  paint('sBottle', [0.20, 0.34, 0.20], T.glass); paint('sJam', [0.46, 0.08, 0.16], T.glass); paint('sLid', [0.70, 0.66, 0.56], T.metal);
  paint('sPanel', [0.40, 0.26, 0.15], T.wood); paint('sTin', [0.52, 0.48, 0.34], T.metal); paint('sNotes', [0.58, 0.68, 0.54], T.plain);
  paint('sBand', [0.60, 0.20, 0.16], T.plain); paint('sBoard', [0.56, 0.42, 0.26], T.wood); paint('sKnot', [0.05, 0.04, 0.03], T.plain);
  paint('sLetters', [0.86, 0.82, 0.70], T.plain); paint('sRibbon', [0.34, 0.42, 0.70], T.plain); paint('sRing', [0.40, 0.10, 0.16], T.plain);
  L.secrets = L.secrets || []; L.movers = L.movers || []; L.trails = L.trails || [];
  const Z = (name, b) => L.zones.unshift({ name, x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] });

  // cut the space h = [x0, y0, z0, x1, y1, z1] out of the boxes `which` picks: each is replaced by its pieces outside h
  // (L.shell, the count of the shell's boxes at the front of the list, grows with them)
  function cutOut(h, which) {
    const bs = L.boxes;
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i];
      if (!(b.x0 < h[3] && b.x1 > h[0] && b.y0 < h[4] && b.y1 > h[1] && b.z0 < h[5] && b.z1 > h[2]) || !which(b)) continue;
      const out = [], piece = (x0, y0, z0, x1, y1, z1) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01 && z1 - z0 > 0.01) out.push(Object.assign({}, b, { x0, y0, z0, x1, y1, z1 })); };
      const X0 = Math.max(b.x0, h[0]), X1 = Math.min(b.x1, h[3]), Y0 = Math.max(b.y0, h[1]), Y1 = Math.min(b.y1, h[4]);
      piece(b.x0, b.y0, b.z0, X0, b.y1, b.z1); piece(X1, b.y0, b.z0, b.x1, b.y1, b.z1);
      piece(X0, b.y0, b.z0, X1, Y0, b.z1); piece(X0, Y1, b.z0, X1, b.y1, b.z1);
      piece(X0, Y0, b.z0, X1, Y1, Math.max(b.z0, h[2])); piece(X0, Y0, Math.min(b.z1, h[5]), X1, Y1, b.z1);
      bs.splice(i, 1, ...out);
      if (i < L.shell) L.shell += out.length - 1;
    }
  }
  L.cutOut = cutOut;      // for the part files after this one (levels/farmhouse-walls.js)
  const moving = (name, boxes) => { for (const b of boxes) { b.mover = name; b.cut = 0; } return boxes; };

  // ================= behind a loose stone (cellar) =================
  {
    const s = [492, CE, 218, 526, CE + 24, 250];
    cutOut([480, CE, 226, 492, CE + 12, 242], b => b.color === C.stone);              // the opening the stone fills
    cutOut(s, b => b.color === C.dirt);                                              // the hollow dug behind the wall
    const stone = moving('the loose stone', [box(479.6, CE, 226.15, 491.6, CE + 11.85, 241.85, 'W', 'sStone')]);
    for (const [x, z, k] of [[476, 228, 0.8], [473.5, 231, 0.5], [477.2, 236, 0.6], [474.6, 240.5, 0.9], [471.8, 235, 0.4], [477.6, 243.4, 0.5]]) box(x, CE, z, x + k, CE + k * 0.5, z + k, 'D', 'sMortar');      // crumbs of mortar at its foot
    box(511, CE, 219, 526, CE + 0.4, 249, 'D', 'sStraw');                              // straw the bottles lie in
    for (const z of [222, 228, 234]) { K.round(522, z, 2, CE, CE + 11, 'S', 'sBottle'); box(521.3, CE + 11, z - 0.7, 522.7, CE + 15, z + 0.7, 'S', 'sBottle'); }
    box(519, CE, 240.5, 524, CE + 6, 245.5, 'S', 'sJam'); box(518.8, CE + 6, 240.3, 524.2, CE + 6.8, 245.7, 'S', 'sLid');
    box(520, CE, 246.4, 524.5, CE + 3.4, 249.6, 'S', 'sJam'); box(513, CE, 245.6, 520, CE + 0.2, 249.8, 'D', 'sJam');      // a jar on its side, its jam run out: what the ants come for
    L.movers.push({ name: 'the loose stone', verb: 'push', sound: 'grind', text: 'The stone grinds back into the dark.', secret: 'Behind a loose stone',
      parts: [{ boxes: stone, steps: [[18, 0, 0, 1.3]] }], check: { use: [471, CE, 234, 90, 0], enter: [474, CE, 234, 90], frames: 60 } });
    L.trails.push({ ants: 20, path: [[34, CE, 154], [120, CE, 168], [236, CE, 170], [330, CE, 212], [440, CE, 228], [479, CE, 241.9]] });
    L.secrets.push({ name: 'Behind a loose stone', box: s, loot: [{ kind: 'poison', x: 514, y: CE + 3, z: 223 }, { kind: 'health', x: 515, y: CE + 3, z: 231 }, { kind: 'ammo', x: 513, y: CE + 3, z: 239 }] });
    Z('Behind a loose stone', s);
  }

  // ================= behind the clock (parlour) =================
  {
    const s = [442, 40, 248, 478, 84, 258];
    cutOut([449, 40, 241, 461, 54, 244], b => b.color === C.fDark);                    // a square let into the back of the trunk
    cutOut([449, 40, 246, 461, 54, 248], b => b.color === C.wallPar);                  // and through the plaster behind the clock
    const panel = box(448.4, 40.1, 244.2, 461.6, 54.6, 245.8, 'W', 'sPanel');         // the panel, between the clock and the wall
    const weight = box(458.5, 50, 237, 461.5, 70, 240, 'S', 'brass'), chain = box(459.8, 70, 238.3, 460.2, 140, 238.7, 'D', 'brass');
    moving('the clock weight', [weight, chain, panel]);
    box(442, 36, 248, 478, 40, 258, 'W', 'plate');                                     // a shelf nailed between the studs
    box(471, 40, 249.5, 477, 43.4, 256.5, 'W', 'sTin'); box(471.4, 43.4, 249.9, 476.6, 43.5, 256.1, 'D', 'sLid');
    box(443.5, 40, 249.4, 449, 42.6, 252.4, 'W', 'sNotes'); box(445.6, 40, 249.3, 446.6, 42.7, 252.5, 'D', 'sBand');
    K.round(446, 255.4, 1.6, 40, 40.8, 'S', 'brass');                                 // a watch
    L.movers.push({ name: 'the clock weight', verb: 'pull', sound: 'prise', text: 'The weight runs down, and the back of the case slides up.', secret: 'Behind the clock',
      parts: [{ boxes: [weight, chain], steps: [[0, -9, 0, 1.4]] }, { boxes: [panel], steps: [[0, 14.6, 0, 1.4]] }],
      check: { use: [459, 40, 233.5, 180, 60], enter: [455, 40, 236, 180], frames: 50 } });
    L.secrets.push({ name: 'Behind the clock', box: s, loot: [{ kind: 'health', x: 453, y: 43, z: 253 }, { kind: 'ammo', x: 459.5, y: 43, z: 253 }, { kind: 'ammo', x: 466, y: 43, z: 253 }] });
    Z('Behind the clock', s);
  }

  // ================= at the back of the wardrobe (bedroom) =================
  {
    const s = [308, U + 16, 4, 318, U + 60, 38];
    cutOut([322, U + 16, 25, 325, U + 30, 37], b => b.color === C.fDark);              // the opening in the wardrobe's back
    cutOut([318, U + 16, 25, 320, U + 30, 37], b => b.color === C.wallBed);            // and through the plaster behind it
    const board = box(323, U + 16.1, 25.1, 325.3, U + 29.9, 36.9, 'W', 'sBoard'), knot = box(325.3, U + 22, 30.2, 325.36, U + 23.6, 31.8, 'D', 'sKnot');
    moving('the board in the wardrobe', [board, knot]);
    box(308, U + 12, 4, 318, U + 16, 38, 'W', 'plate');                                // a shelf nailed between the studs
    box(309, U + 16, 4.6, 316, U + 18.2, 9, 'W', 'sLetters'); box(312, U + 16, 4.5, 313, U + 18.3, 9.1, 'D', 'sRibbon');
    box(310, U + 16, 33.4, 314, U + 18.6, 37.4, 'W', 'sRing');
    L.movers.push({ name: 'the board in the wardrobe', verb: 'slide', sound: 'scrape', text: 'A board in the back slides aside.', secret: 'At the back of the wardrobe',
      parts: [{ boxes: [board, knot], steps: [[2.4, 0, 0, 0.3], [0, 0, 12.6, 0.8]] }], check: { use: [333, U + 16, 31, -90, 0], enter: [333, U + 16, 31, -90], frames: 60 } });
    L.secrets.push({ name: 'At the back of the wardrobe', box: s, loot: [{ kind: 'health', x: 313, y: U + 19, z: 13 }, { kind: 'ammo', x: 313, y: U + 19, z: 19 }, { kind: 'ammo', x: 313, y: U + 19, z: 25 }] });
    Z('At the back of the wardrobe', s);
  }
})();
