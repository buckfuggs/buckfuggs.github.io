// The bedroom's furniture and secrets, a part of levels/house.js (its header has the recipe). Real sizes, in cm. The room stays
// dark: the moon comes in by the back window (x 122-198) and falls across the dresser and the rug.
//
//   the bed          a small double, its long side on the west wall and its head on the hall wall: x 2-128, z 12-212, the
//                    mattress at 28-50, the duvet's top at 54.6. Built to be got into:
//     under it       16 clear under the side rails, 26 under the slats: dust, cobwebs and lost things (a suitcase, a bag of
//                    sweaters, a board game, a slipper, a book, a sock, a pen). In under the footboard, or from the room side
//                    under the hem of the duvet; the mouse hole into the hall wall opens under the headboard.
//     up it          on the room side the duvet has slid to the floor (z 60-96) and lies in folds there: walk into it and climb.
//                    The rails, posts and the duvet's hem are grippy too. From the pillows it is a hop to the nightstand.
//   the nightstand   floating on the hall wall over the register: x 131-171, z 183-213, top at 62, its drawer pulled out (a heart
//                    in it; over the drawer's low back, the hollow inside the nightstand). A lamp (off), an alarm clock whose red
//                    face glows, a glass of water.
//   the dresser      on the back wall under the window: x 134-226, z 6-50, top at 84, on legs (8 clear under it), 7 off the wall,
//                    so there is a gap behind it the whole length (in from either end or from under it). Two drawers are left
//                    open: the bottom left (socks and a sweater; a nest site) and the top right (T-shirts spilling); behind each
//                    the drawer's own slot inside the dresser, where things fell. Climb the drawer fronts to the top, and from
//                    there hop up 6 onto the window sill, in the moonlight.
//   the room         a rag rug, slippers on it, curtains drawn back beside both windows (grippy: they climb), a picture over the
//                    bed; by the closet door a laundry basket heaped full; against the east wall a wooden chair, jeans folded on
//                    its seat and a sweater over its back.
//   the closet       a shelf at 178-180 (a shoebox, a hatbox, folded blankets, a storage box; a heart), a rod at 166-169 with
//                    the clothes bunched at the two ends (the door swings through the middle), a scarf over the rod hanging to
//                    the floor (the way up), shoes along the back wall. The hatch and its ladder are left as they were.
//
// Secrets (levels/house-secrets.js has the format):
//   in the wall under the bed   a square of drywall low on the west wall, under the bed (x -2..0, z 132-148, y 1-13), a shade off
//                    from the wall with paper tape round it; a putty knife lies near it. The use key pushes it into the wall:
//                    behind it a pocket cut out of the insulation (x -12..-2, z 122-158, y 1-26), a tin and a bundle of photographs.
//   behind the closet panel     in the closet, behind the clothes at the west end, the bottom of the back wall is a sheet of
//                    hardboard (x 250-276, y 0-42) a shade off from the wall, in a track, with a finger hole. It slides aside
//                    along its track; behind it a hole in the drywall into a bay of the back wall (x 242-278): a cash box, letters.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const fr = v => v - Math.floor(v);
  // this part's textures (patterns 11 + their place in L.textures). paint() runs in the renderer, where h2 and fbm are; values stay under 1.
  const tex = t => 11 + L.textures.push(t) - 1;
  T.quilt = tex({ rep: 48, size: 128, paint: (u, v, x, y) => {                                                                // patchwork squares of 12, stitched
    const a = Math.floor(u * 4), b = Math.floor(v * 4), fu = fr(u * 4), fv = fr(v * 4);
    const P = [[0.66, 0.30, 0.26], [0.86, 0.80, 0.64], [0.30, 0.40, 0.58], [0.50, 0.58, 0.40], [0.82, 0.64, 0.36], [0.56, 0.40, 0.54]];
    const c = P[Math.floor(h2(a, b, 171) * P.length)], n = (fu < 0.05 || fv < 0.05 ? 0.72 : 1) * (0.84 + 0.1 * fbm(u, v, 8, 8, 173, 2) + 0.04 * (h2(x, y, 175) - 0.5));
    return [c[0] * n, c[1] * n, c[2] * n]; } });
  T.ragRug = tex({ rep: 48, size: 128, paint: (u, v, x, y) => {                                                               // a rag rug: woven bands of 3
    const P = [[0.62, 0.22, 0.20], [0.82, 0.74, 0.56], [0.26, 0.34, 0.52], [0.46, 0.56, 0.36], [0.74, 0.52, 0.26], [0.36, 0.22, 0.30]];
    const c = P[Math.floor(h2(Math.floor(v * 16), 0, 181) * P.length)], n = 0.80 + 0.12 * fbm(u, v, 24, 6, 183, 2) + 0.06 * (h2(x, y, 185) - 0.5);
    return [c[0] * n, c[1] * n, c[2] * n]; } });
  // colors, with their pattern and what the cutter makes of them (1 soft, 2 wood, none: it cannot cut it)
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('bedWood', [0.46, 0.31, 0.19], T.wood, 2); paint('slat', [0.72, 0.60, 0.42], T.beam, 2); paint('dresserWood', [0.70, 0.56, 0.38], T.wood, 2);
  paint('whiteWood', [0.86, 0.85, 0.80], T.plaster, 2); paint('chairWood', [0.40, 0.28, 0.18], T.wood, 2); paint('rodWood', [0.70, 0.56, 0.36], T.wood, 2);
  paint('mattress', [0.84, 0.82, 0.76], T.weave, 1); paint('bedSheet', [0.80, 0.84, 0.90], T.weave, 1); paint('pillowCase', [0.86, 0.88, 0.92], T.weave, 1);
  paint('quilt', [0.95, 0.95, 0.95], T.quilt, 1); paint('throwWool', [0.50, 0.26, 0.24], T.weave, 1); paint('ragRug', [0.95, 0.95, 0.95], T.ragRug, 1);
  paint('curtain', [0.36, 0.40, 0.52], T.weave, 1); paint('lampShade', [0.90, 0.86, 0.74], T.weave, 1); paint('wicker', [0.68, 0.54, 0.34], T.weave, 1);
  paint('boxBoard', [0.66, 0.52, 0.34], T.plaster, 1); paint('hatbox', [0.62, 0.30, 0.34], T.plain, 1); paint('oldLetters', [0.86, 0.82, 0.68], T.plain, 1);
  paint('photoStack', [0.88, 0.86, 0.80], T.plain, 1); paint('hardboard', [0.76, 0.74, 0.69], T.plaster, 2);
  paint('bedDust', [0.52, 0.51, 0.49], T.weave); paint('cobweb', [0.72, 0.72, 0.70], T.plain); paint('tapeLine', [0.86, 0.84, 0.76], T.plain);
  paint('patchBed', [0.65, 0.71, 0.77], T.plaster); paint('pullHole', [0.12, 0.10, 0.09], T.plain); paint('scuffBed', [0.54, 0.58, 0.70], T.carpet);
  paint('keepTin', [0.46, 0.50, 0.44], T.metal); paint('cashBox', [0.28, 0.34, 0.30], T.metal); paint('ribbon', [0.62, 0.16, 0.20], T.plain);
  paint('lampBase', [0.30, 0.32, 0.34], T.metal); paint('bulbOff', [0.78, 0.76, 0.70], T.glass); paint('drinkGlass', [0.74, 0.80, 0.82], T.glass);
  paint('clockGlow', [1, 0.30, 0.18], T.glow); paint('picture', [0.26, 0.34, 0.42], T.plain); paint('switchPlate', [0.90, 0.90, 0.86], T.plain);
  // something soft (clothes, shoes, paper) in a color of its own: grippy, and the cutter goes through it fast
  const soft = (x0, y0, z0, x1, y1, z1, rgb) => { const b = box(x0, y0, z0, x1, y1, z1, 'W', rgb, T.weave); b.cut = 1; return b; };
  // a hollow box with an open top: a floor t thick and four walls
  const tub = (x0, y0, z0, x1, y1, z1, t, mat, color) => {
    box(x0, y0, z0, x1, y0 + t, z1, mat, color);
    box(x0, y0 + t, z0, x1, y1, z0 + t, mat, color); box(x0, y0 + t, z1 - t, x1, y1, z1, mat, color);
    box(x0, y0 + t, z0 + t, x0 + t, y1, z1 - t, mat, color); box(x1 - t, y0 + t, z0 + t, x1, y1, z1 - t, mat, color);
  };
  const DUST = (x, z, s) => box(x, 0.06, z, x + s, 0.06 + s * 0.6, z + s * 0.8, 'D', 'bedDust');

  // ================= the bed =================
  for (const x of [2, 123]) { box(x, 0, 207, x + 5, 82, 212, 'W', 'bedWood'); box(x, 0, 12, x + 5, 52, 17, 'W', 'bedWood'); }      // the posts, head and foot
  box(7, 18, 208, 123, 80, 211, 'W', 'bedWood'); box(7, 18, 13, 123, 48, 16, 'W', 'bedWood');                                   // headboard, footboard (16 and 18 clear under them)
  box(3, 16, 17, 6, 30, 207, 'W', 'bedWood'); box(124, 16, 17, 127, 30, 207, 'W', 'bedWood');                                   // the side rails
  box(6, 24, 17, 8, 26, 207, 'W', 'slat'); box(122, 24, 17, 124, 26, 207, 'W', 'slat');                                         // ledgers inside them
  box(63, 22, 17, 66, 26, 207, 'W', 'slat'); box(63, 0, 110, 66, 22, 114, 'W', 'slat');                                         // the middle rail and its leg
  for (let k = 0; k < 13; k++) box(6, 26, 18 + 15 * k, 124, 28, 27 + 15 * k, 'W', 'slat');                                     // slats 9 wide, 6 apart
  box(6, 28, 17, 124, 50, 207, 'W', 'mattress'); box(6, 50, 17, 124, 50.6, 207, 'W', 'bedSheet');
  box(10, 50.6, 172, 62, 61, 204, 'W', 'pillowCase'); box(67, 50.6, 171, 119, 60, 203, 'W', 'pillowCase');
  // the duvet, turned back under the pillows, hanging down the room side; where it has slid it reaches the floor and lies in folds
  box(6, 50.6, 17, 127, 54.6, 158, 'W', 'quilt'); box(6, 50.6, 158, 127, 57.5, 167, 'W', 'quilt');
  box(127, 12, 17, 129, 54.6, 60, 'W', 'quilt'); box(127, 0, 60, 129, 54.6, 96, 'W', 'quilt'); box(127, 12, 96, 129, 54.6, 158, 'W', 'quilt');
  box(129, 0, 62, 134, 2, 94, 'W', 'quilt');
  box(6, 54.6, 20, 127, 57, 44, 'W', 'throwWool');                                                                               // a throw folded across the foot
  soft(78, 54.6, 98, 94, 56.2, 110, [0.20, 0.30, 0.44]); box(79, 56.2, 99, 93, 56.3, 109, 'D', 'oldLetters');                   // a book left open, face down
  // ---- under it ----
  box(7, 0, 18, 123, 0.06, 206, 'D', 'bedDust');
  for (const d of [[12, 24, 4], [30, 88, 3], [58, 60, 2.5], [104, 128, 3.5], [20, 196, 4], [60, 186, 3], [118, 100, 2], [40, 150, 2.5], [9, 110, 3], [70, 30, 2]]) DUST(d[0], d[1], d[2]);
  soft(76, 0, 24, 116, 13, 84, [0.34, 0.40, 0.46]); box(76, 13, 53.5, 116, 13.08, 54.5, 'D', 'lampBase');                      // a zipped bag of winter sweaters
  soft(14, 0, 40, 50, 5, 66, [0.70, 0.22, 0.18]); box(20, 5, 46, 44, 5.06, 60, 'D', 'oldLetters');                              // a board game
  soft(74, 0, 138, 120, 14, 192, [0.26, 0.30, 0.24]); soft(120, 4, 158, 122, 9, 172, [0.10, 0.10, 0.10]);                       // a suitcase and its handle
  soft(92, 0, 96, 101, 1.5, 120, [0.30, 0.20, 0.16]); soft(92.6, 1.5, 104, 100.4, 4.5, 119, [0.56, 0.24, 0.30]);                // a slipper
  soft(36, 0, 96, 48, 2.6, 114, [0.16, 0.36, 0.30]);                                                                              // a book
  soft(26, 0, 164, 33, 1.6, 182, [0.86, 0.84, 0.78]);                                                                             // a sock
  box(44, 0, 128, 45, 1, 140, 'S', [0.12, 0.20, 0.50]);                                                                           // a pen
  for (const [x, z] of [[54, 150], [57.5, 153], [104, 62]]) box(x, 0, z, x + 1.8, 0.2, z + 1.8, 'D', 'brass');                   // coins
  box(100, 0, 125, 101, 0.4, 136, 'D', 'lampBase'); box(101, 0, 135, 121, 0.4, 136, 'D', 'lampBase');                          // a charger's cord
  box(8, 2, 206.6, 30, 24, 206.8, 'D', 'cobweb'); box(64.2, 2, 114, 64.4, 20, 132, 'D', 'cobweb'); box(100, 2, 17.2, 122, 20, 17.4, 'D', 'cobweb');

  // ================= the nightstand, floating on the hall wall over the register =================
  box(131, 60, 183, 171, 62, 213, 'W', 'whiteWood'); box(131, 46, 183, 171, 48, 213, 'W', 'whiteWood');
  box(131, 48, 183, 133, 60, 213, 'W', 'whiteWood'); box(169, 48, 183, 171, 60, 213, 'W', 'whiteWood'); box(133, 48, 211, 169, 60, 213, 'W', 'whiteWood');
  // its drawer, pulled out 14
  box(133.5, 48.3, 169, 168.5, 59.7, 171, 'W', 'whiteWood'); box(149.5, 53, 167.5, 152.5, 55, 169, 'S', 'brass');
  box(134, 48, 171, 168, 49, 195, 'W', 'whiteWood'); box(134, 49, 171, 135, 56, 195, 'W', 'whiteWood'); box(167, 49, 171, 168, 56, 195, 'W', 'whiteWood'); box(135, 49, 194, 167, 53, 195, 'W', 'whiteWood');   // (its back low: over it, the space behind the drawer)
  box(140, 49, 173, 147, 49.8, 176, 'D', 'lampBase'); soft(155, 49, 180, 165, 50.2, 192, [0.52, 0.18, 0.16]); box(139, 49, 185, 148, 49.6, 185.8, 'S', [0.12, 0.20, 0.50]);   // glasses, a notebook, a pen
  // on it: the lamp (off: a hollow shade, the bulb in it), the alarm clock, a glass of water
  box(138, 62, 197, 148, 63.5, 207, 'S', 'lampBase'); box(142.2, 63.5, 201.2, 143.8, 73, 202.8, 'S', 'lampBase');
  box(133, 71, 192, 153, 85, 192.6, 'W', 'lampShade'); box(133, 71, 210.4, 153, 85, 211, 'W', 'lampShade');
  box(133, 71, 192.6, 133.6, 85, 210.4, 'W', 'lampShade'); box(152.4, 71, 192.6, 153, 85, 210.4, 'W', 'lampShade');
  box(140.5, 73, 199.5, 145.5, 79, 204.5, 'S', 'bulbOff');
  box(155, 62, 197, 168, 70, 204, 'W', [0.14, 0.14, 0.15]); box(156.5, 63.5, 196.8, 166.5, 68.5, 197, 'S', 'clockGlow');
  box(158, 62, 186, 163, 72, 191, 'S', 'drinkGlass');

  // ================= the dresser, under the back window =================
  const COL = [[136, 179], [181, 224]], ROW = [[10, 32], [33, 55], [56, 80]];
  for (const x of [134, 223]) for (const z of [6, 47]) box(x, 0, z, x + 3, 8, z + 3, 'W', 'dresserWood');                     // legs
  box(134, 8, 6, 136, 80, 50, 'W', 'dresserWood'); box(224, 8, 6, 226, 80, 50, 'W', 'dresserWood');                             // sides
  box(136, 8, 6, 224, 80, 8, 'W', 'dresserWood'); box(136, 8, 8, 224, 10, 50, 'W', 'dresserWood');                              // back, bottom
  box(179, 10, 8, 181, 80, 50, 'W', 'dresserWood');                                                                               // the middle divider
  for (const y of [32, 55]) for (const c of COL) box(c[0], y, 8, c[1], y + 1, 50, 'W', 'dresserWood');                        // panels between the rows
  box(134, 80, 6, 226, 84, 50, 'W', 'dresserWood');                                                                               // the top (flush: a climber up a side or the front comes out on it)
  // a drawer: shut (a front on a solid body), or pulled out `out` (a front, a floor, sides and a back, lower than the front)
  const drawer = (c, r, out) => {
    const [x0, x1] = COL[c], [y0, y1] = ROW[r], xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
    box(x0 + 0.5, y0 + 0.5, 48 + out, x1 - 0.5, y1 - 0.5, 50 + out, 'W', 'dresserWood');
    box(xm - 1.5, ym - 1, 50 + out, xm + 1.5, ym + 1, 51.5 + out, 'S', 'brass');
    if (!out) { box(x0, y0, 8, x1, y1, 48, 'W', 'dresserWood'); return; }
    box(x0 + 1, y0 + 0.5, 9 + out, x1 - 1, y0 + 1.5, 48 + out, 'W', 'dresserWood');
    box(x0 + 1, y0 + 1.5, 9 + out, x0 + 2, y0 + 14, 48 + out, 'W', 'dresserWood'); box(x1 - 2, y0 + 1.5, 9 + out, x1 - 1, y0 + 14, 48 + out, 'W', 'dresserWood');
    box(x0 + 2, y0 + 1.5, 9 + out, x1 - 2, y0 + 12, 10 + out, 'W', 'dresserWood');
  };
  drawer(0, 0, 14); drawer(1, 0, 0); drawer(0, 1, 0); drawer(1, 1, 0); drawer(0, 2, 0); drawer(1, 2, 20);
  // in the bottom left one: a folded sweater, rolled socks (x 152-162, z 37-47 is left clear: the nest); behind it, a letter that fell
  soft(139, 11.5, 25, 151, 17, 40, [0.30, 0.42, 0.34]);
  for (const [x, z, c] of [[165, 50, [0.20, 0.20, 0.24]], [170, 44, [0.80, 0.78, 0.72]], [164, 30, [0.56, 0.20, 0.18]]]) soft(x, 11.5, z, x + 5, 15, z + 5, c);
  soft(145, 10, 12, 160, 10.3, 20, [0.90, 0.88, 0.80]);
  // in the top right one: T-shirts, one spilling over the front; behind it a photo that fell, and an earring
  soft(185, 57.5, 32, 200, 63, 48, [0.82, 0.82, 0.80]); soft(185.5, 63, 32.5, 199.5, 66, 47.5, [0.24, 0.30, 0.46]);
  soft(204, 57.5, 54, 220, 59.5, 66, [0.70, 0.26, 0.22]); soft(206, 79.5, 64, 218, 80.5, 71, [0.70, 0.26, 0.22]); soft(206, 62, 70, 218, 79.5, 71, [0.70, 0.26, 0.22]);
  soft(190, 56, 12, 200, 56.2, 19, [0.56, 0.50, 0.42]); box(212, 56, 15, 213, 56.3, 16, 'D', 'brass');
  // on top: a jewellery box with its lid up, a photo in a frame, a dish of keys and coins, scent, a candle, a hairbrush
  box(140, 84, 20, 156, 90, 32, 'W', 'bedWood'); box(140, 90, 18.8, 156, 102, 20, 'W', 'bedWood'); box(141, 90, 21, 155, 90.1, 31, 'D', [0.50, 0.10, 0.14]);
  box(150, 84, 32, 151, 84.2, 40, 'D', 'brass');
  box(162, 84, 10, 176, 101, 12, 'W', 'bedWood'); box(163.5, 86, 12, 174.5, 99.5, 12.2, 'S', [0.56, 0.50, 0.42]);
  box(186, 84, 28, 198, 85.5, 38, 'S', [0.80, 0.82, 0.86]); box(188, 85.5, 30, 194, 85.8, 32, 'D', 'pipe'); box(194.5, 85.5, 33, 196.5, 85.7, 35, 'D', 'brass');
  box(204, 84, 16, 209, 94, 21, 'S', 'drinkGlass'); box(205.5, 94, 17.5, 207.5, 97, 19.5, 'S', 'brass');
  soft(192, 84, 12, 197, 93, 17, [0.92, 0.88, 0.76]); soft(212, 84, 34, 222, 86.5, 38, [0.30, 0.20, 0.14]);
  // behind it: a photo slid down against the wall, a sock, a plug in the wall and its cord, dust
  soft(150, 0, 1, 162, 14, 2.2, [0.56, 0.50, 0.42]); soft(196, 0, 1, 204, 1.6, 5.5, [0.20, 0.20, 0.24]);
  box(140, 28, 0, 145, 34, 0.6, 'S', 'switchPlate'); box(142, 0, 0.6, 143, 30, 1, 'D', 'lampBase'); box(143, 0, 0.6, 168, 0.4, 1.2, 'D', 'lampBase');
  for (const d of [[140, 2, 3], [186, 1, 2.5], [220, 2, 3]]) DUST(d[0], d[1], d[2]);
  DUST(150, 24, 3); DUST(200, 40, 2.5);                                                                                           // and under it

  // ================= the rest of the room =================
  box(140, 0, 74, 226, 0.6, 166, 'W', 'ragRug');
  for (const x of [146, 158]) { soft(x, 0.6, 146, x + 9, 2.1, 164, [0.30, 0.20, 0.16]); soft(x + 0.6, 2.1, 152, x + 8.4, 5, 163, [0.56, 0.24, 0.30]); }   // slippers
  // curtains drawn back beside the windows, on rods
  box(108, 88, 0, 122, 203, 3, 'W', 'curtain'); box(198, 88, 0, 212, 203, 3, 'W', 'curtain'); box(104, 203, 0.5, 216, 205, 3.5, 'S', 'brass');
  box(0, 88, 28, 3, 203, 42, 'W', 'curtain'); box(0, 88, 118, 3, 203, 132, 'W', 'curtain'); box(0.5, 203, 24, 3.5, 205, 136, 'S', 'brass');
  box(30, 110, 211.4, 96, 152, 213, 'W', 'bedWood'); box(33, 113, 211.2, 93, 149, 211.4, 'S', 'picture');                       // a picture over the bed
  box(270, 118, 212.6, 276, 130, 213, 'S', 'switchPlate');                                                                        // the light switch by the door
  // the laundry basket by the closet door, heaped full, a sleeve over its rim
  tub(238, 0, 86, 272, 46, 118, 1.2, 'W', 'wicker');
  soft(239.2, 1.2, 87.2, 270.8, 30, 116.8, [0.70, 0.66, 0.60]); soft(243, 30, 92, 262, 37, 110, [0.36, 0.46, 0.58]); soft(262, 30, 100, 268, 34, 114, [0.62, 0.22, 0.20]);
  soft(254, 46, 115, 260, 47.2, 119.5, [0.36, 0.46, 0.58]); soft(254, 30, 118, 260, 46, 119.5, [0.36, 0.46, 0.58]);
  // the chair against the east wall, facing the room: jeans folded on the seat, a sweater over its back
  for (const x of [352, 385]) for (const z of [122, 155]) box(x, 0, z, x + 3, 44, z + 3, 'W', 'chairWood');
  box(355, 14, 122.5, 385, 16, 124.5, 'W', 'chairWood'); box(355, 14, 155.5, 385, 16, 157.5, 'W', 'chairWood');
  box(350, 44, 120, 390, 47, 160, 'W', 'chairWood');
  box(385, 47, 122, 388, 94, 125, 'W', 'chairWood'); box(385, 47, 155, 388, 94, 158, 'W', 'chairWood');
  box(385, 84, 125, 388, 94, 155, 'W', 'chairWood'); box(385.5, 64, 125, 387.5, 69, 155, 'W', 'chairWood');
  soft(356, 47, 127, 380, 51, 153, [0.20, 0.28, 0.44]);
  soft(381.5, 66, 126, 385, 94, 154, [0.62, 0.54, 0.36]); soft(381.5, 94, 124, 390, 95.5, 156, [0.62, 0.54, 0.36]); soft(388, 70, 126, 390, 94, 154, [0.62, 0.54, 0.36]);

  // ================= the closet =================
  // the shelf on cleats, the rod in its sockets (the door swings through x 282-358, z 34-64: nothing hangs there)
  box(247, 178, 0, 393, 180, 30, 'W', 'whiteWood');
  box(247, 174, 0, 393, 178, 2, 'W', 'whiteWood'); box(247, 174, 2, 249, 178, 30, 'W', 'whiteWood'); box(391, 174, 2, 393, 178, 30, 'W', 'whiteWood');
  box(247, 164, 29, 249, 171, 34, 'W', 'whiteWood'); box(391, 164, 29, 393, 171, 34, 'W', 'whiteWood');
  box(249, 166, 30, 391, 169, 33, 'W', 'rodWood');
  // the clothes, bunched at the two ends, each on a wire hanger: [x0, x1, hem, color]
  const hang = (x0, x1, hem, rgb, z0, z1) => { soft(x0, hem, z0 || 10, x1, 164, z1 || 53, rgb); const m = (x0 + x1) / 2; box(m - 0.15, 164, 12, m + 0.15, 166, 51, 'D', 'pipe'); box(m - 0.2, 166, 30.6, m + 0.2, 170.5, 32.4, 'D', 'pipe'); };
  hang(250, 257, 72, [0.22, 0.22, 0.26]); hang(258, 261, 16, [0.46, 0.16, 0.20], 14, 49); hang(262, 264.5, 98, [0.70, 0.76, 0.86]); hang(265.5, 268, 100, [0.88, 0.86, 0.80]);
  hang(269, 273.5, 92, [0.36, 0.30, 0.22]); hang(274.5, 277, 98, [0.40, 0.56, 0.46]);
  hang(359.5, 365, 60, [0.70, 0.58, 0.20]); hang(366, 372, 40, [0.80, 0.80, 0.84]); hang(373, 378, 108, [0.30, 0.30, 0.32]);
  soft(379.5, 50, 8, 390.5, 166, 55, [0.16, 0.18, 0.22]); box(384.8, 166, 30.6, 385.2, 170.5, 32.4, 'D', 'pipe');                 // a garment bag
  // a scarf over the rod, one end hanging to the floor: the way up
  // (the long end on the room side of the rod: climbed, it comes out on top of the rod clear of the shelf, a hop below its edge)
  soft(277.5, 112, 27, 281, 169, 30, [0.74, 0.30, 0.16]); soft(277.5, 169, 27, 281, 170.5, 36, [0.74, 0.30, 0.16]); soft(277.5, 2, 33, 281, 169, 36, [0.74, 0.30, 0.16]);
  // shoes along the back wall, toes to the door
  const shoe = (x, w, len, h, rgb, shaft) => {
    soft(x, 0, 3, x + w, 1.5, 3 + len, [0.14, 0.12, 0.11]);
    soft(x + 0.6, 1.5, 3.8, x + w - 0.6, h, 3 + len - 6, rgb); soft(x + 0.8, 1.5, 3 + len - 6, x + w - 0.8, h * 0.6, 3 + len - 1.5, rgb);
    if (shaft) soft(x + 0.8, h, 3.8, x + w - 0.8, shaft, 12, rgb);
  };
  shoe(287, 9, 27, 9, [0.86, 0.86, 0.84]); shoe(298, 9, 27, 9, [0.86, 0.86, 0.84]);
  shoe(312, 9.5, 28, 10, [0.34, 0.22, 0.14], 36); shoe(323, 9.5, 28, 10, [0.34, 0.22, 0.14], 36);
  shoe(337, 8, 25, 5, [0.30, 0.38, 0.56]); shoe(347, 8, 25, 5, [0.30, 0.38, 0.56]);
  // on the shelf: a shoebox, a hatbox, folded blankets, a storage box
  box(251, 180, 4, 284, 189, 24, 'W', 'boxBoard'); box(250.5, 189, 3.5, 284.5, 192.5, 24.5, 'W', 'boxBoard');
  box(290, 180, 3, 318, 194, 29, 'W', 'hatbox'); box(289.5, 194, 2.5, 318.5, 198.5, 29.5, 'W', 'hatbox');
  soft(324, 180, 2, 358, 185, 28, [0.70, 0.30, 0.26]); soft(324.5, 185, 2.5, 357.5, 190.5, 27.5, [0.82, 0.78, 0.66]); soft(325, 190.5, 3, 357, 196, 27, [0.30, 0.40, 0.50]);
  box(362, 180, 2, 392, 200, 28, 'W', 'boxBoard'); box(368, 186, 28, 386, 194, 28.1, 'D', 'oldLetters');

  // ================= secrets =================
  L.secrets = L.secrets || []; L.movers = L.movers || [];
  const zones = [];
  // ---- in the wall under the bed: a patched square of drywall, pushed in ----
  {
    L.cutOut([-2.1, 1, 132, 0.1, 13, 148], b => b.color === C.wallBed);                    // the square cut in the drywall
    L.cutOut([-12, 1, 122, -2, 26, 158], b => b.color === C.pink);                          // and the pocket made in the insulation behind
    const patch = box(-2, 1.1, 132.15, 0, 12.9, 147.85, 'S', 'patchBed');
    L.moving('the patch', [patch]);
    for (const t of [[0.3, 1, 130.6, 149.4], [13, 14.4, 130.6, 149.4], [1, 13, 130.6, 132], [1, 13, 148, 149.4]]) box(0, t[0], t[2], 0.08, t[1], t[3], 'D', 'tapeLine');   // paper tape round it
    box(0.2, 0, 133, 3, 0.15, 147, 'D', [0.86, 0.86, 0.84]);                                                       // crumbs of drywall on the carpet
    box(10, 0, 152, 18, 0.2, 155, 'S', 'pipe'); box(18, 0, 152.5, 26, 1.4, 154.5, 'W', 'bedWood');                 // the putty knife, left behind
    box(-11, 1, 149, -3, 4.5, 157, 'S', 'keepTin'); box(-10.6, 4.5, 149.4, -3.4, 4.6, 156.6, 'D', 'ribbon');      // a tin of keepsakes
    soft(-10, 1, 123, -4, 2.4, 131, 'photoStack'); box(-7.2, 1, 122.8, -6.8, 2.6, 131.2, 'D', 'ribbon');           // photographs tied with string
    L.movers.push({ name: 'the patch', verb: 'push', sound: 'scrape', text: 'The square of drywall gives, and slides into the wall.', secret: 'In the wall under the bed',
      parts: [{ boxes: [patch], steps: [[-10, 0, 0, 0.7]] }], check: { use: [7, 0, 140, -90, -15], enter: [7, 0, 140, -90], frames: 40 } });
    const s = [-12, 1, 122, -2, 26, 158];
    L.secrets.push({ name: 'In the wall under the bed', box: s, loot: [{ kind: 'health', x: -6, y: 4, z: 138 }, { kind: 'ammo', x: -7, y: 7.5, z: 153 }] });
    zones.push(['In the wall under the bed', s]);
  }
  // ---- behind the closet panel: a sheet of hardboard over a hole in the back wall, sliding in a track ----
  {
    L.cutOut([252, 1, -2.1, 274, 40, 0.1], b => b.color === C.wallCloset);                  // the hole in the drywall it hides
    const panel = box(250, 0.1, 0.05, 276, 42, 0.75, 'W', 'hardboard'), pull = box(270, 19, 0.75, 273, 23, 0.85, 'S', 'pullHole');
    L.moving('the closet panel', [panel, pull]);
    box(248, 42, 0, 306, 43.6, 1.4, 'W', 'trim'); box(248, 0, 0.8, 306, 0.6, 1.4, 'W', 'trim');                    // its track, top and bottom, longer than it
    box(252, 0, 1.5, 300, 0.04, 5, 'D', 'scuffBed');                                                                 // the carpet worn in front of it
    box(267, 1, -11, 276.5, 6.5, -4.5, 'S', 'cashBox'); box(270, 6.5, -8, 273.5, 7, -7.4, 'D', 'pipe');             // a cash box
    soft(243.5, 1, -10.5, 251, 3.2, -4.5, 'oldLetters'); box(247, 1, -10.7, 247.6, 3.4, -4.3, 'D', 'ribbon');       // letters, tied
    soft(255, 1, -11, 258.5, 3, -9, [0.40, 0.14, 0.30]);                                                             // a velvet pouch
    L.movers.push({ name: 'the closet panel', verb: 'slide', sound: 'scrape', text: 'The panel slides along its track.', secret: 'Behind the closet panel',
      parts: [{ boxes: [panel, pull], steps: [[28, 0, 0, 1.0]] }], check: { use: [263, 0, 9, 0, -20], enter: [263, 0, 9, 0], frames: 45 } });
    const s = [242, 1, -12, 278, 60, -2];
    L.secrets.push({ name: 'Behind the closet panel', box: s, loot: [{ kind: 'health', x: 260, y: 4, z: -6 }, { kind: 'ammo', x: 271.5, y: 9.5, z: -7.5 }, { kind: 'poison', x: 247, y: 6.2, z: -7.5 }] });
    zones.push(['Behind the closet panel', s]);
  }

  // ================= what the game needs to know =================
  const Z = (name, b) => ({ name, x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] });
  L.zones.unshift(...zones.map(q => Z(q[0], q[1])),
    Z('In the dresser', [134, 8, 6, 226, 80, 72]), Z('On the dresser', [133, 84, 5, 227, 110, 51]), Z('Under the dresser', [134, -1, 6, 226, 8, 50]), Z('Behind the dresser', [128, -1, 0, 233, 84, 6]),
    Z('Bedroom window', [122, 86, -12, 198, 194, 2]), Z('Bedroom window', [-12, 86, 42, 2, 194, 118]), Z('On the nightstand', [131, 46, 168, 171, 90, 213]),
    Z('Under the bed', [2, -1, 12, 130, 26, 212]), Z('On the bed', [2, 26, 12, 130, 90, 212]), Z('In the laundry basket', [238, 0, 86, 272, 50, 120]),
    Z('On the closet shelf', [247, 178, 0, 393, 240, 34]));
  L.nests.push({ x: 30, y: 0, z: 130, zone: 'Under the bed' }, { x: 157, y: 11.5, z: 42, zone: 'In the dresser' });
  L.vents.push({ x: 56, y: 0, z: 100, zone: 'Under the bed' }, { x: 216, y: 0, z: 3, zone: 'Behind the dresser' });
  L.finds.push({ x: 176, y: 3, z: 4, tier: 2, foot: true }, { x: 202, y: 60.5, z: 50, tier: 2 }, { x: 160, y: 93, z: -5, tier: 3 });      // behind the dresser; in its open drawer; on the moonlit sill
  L.pickups.push({ kind: 'health', x: 151, y: 52, z: 177 }, { kind: 'health', x: 321, y: 183, z: 16 });                                     // in the nightstand's drawer; on the closet shelf
  // in front of the patch under the bed; in front of the closet panel, and where it slides to; the east end of the gap behind the dresser; in under the footboard
  L.keep.push([0, 0, 130, 12, 14, 150], [250, 0.6, 1.4, 276, 12, 12], [276, 0.6, 0, 306, 42, 0.8], [227, 0, 0, 232.5, 12, 50], [7, 0, 8, 123, 16, 17]);
})();
