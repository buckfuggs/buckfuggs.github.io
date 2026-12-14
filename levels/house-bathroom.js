// The bathroom's furniture and secrets, a part of levels/house.js (its header has the recipe). Real sizes, in cm. The ceiling
// light is on; the floor is small tiles (they do not cut).
//
//   the tub        along the back wall, its end against the east wall over the drain hole: x 475-629, z 0-78, the rim at 50
//                  (10 wide on the wall side, 8 elsewhere: walk it, past the bottles), the inside 35 deep, its bottom at 15.
//                  Slick enamel: a hand towel hung over the west end and the shower curtain bunched in that corner are the ways back
//                  out, and the drain's strainer is gone (a hole 4.4 square at x 612-616, z 37-41): down it, under the tub, and
//                  on down the hole round the old waste pipe to the crawl space. Tiled round, the window over it, a shower.
//                  A wooden tray lies across it at x 524-544: climbing the panel under it, you come out on the tray (the rim
//                  is too narrow to stop on after a climb: you go over it into the tub).
//   under it       a painted wooden panel along the front and the west end (climb it). At the drain end its little
//                  access panel is gone (x 606-620, y 0-13): in under the tub to the drain hole. A board across under the tub
//                  (x 596-600) shuts that end off from the rest, which is a secret.
//   the toilet     on the west wall, x 407-471, z 114-166, its lid down (wood), the tank's lid at 78. Behind it (x 407-424, under
//                  the tank) the mouse hole into the wall. South of it the roll on the wall: its end hangs to the floor, to climb
//                  onto the roll and hop from there onto the tank.
//   the cabinet    over the toilet, hung on a rail: x 407-421, z 124-156, y 92-148, its mirror door open, pills and bottles on
//                  its shelves. A secret.
//   the vanity     on the east wall over the sink's drain hole: x 573-629, z 137-213, on legs 14 high (under it: the drain hole
//                  and the gap into the chase), an oak top at 87 with a basin 12.5 deep, a mirror over it. Its south door stands
//                  open: inside, cleaning things round the trap, and the plumber's hole round the old drain (x 604-620,
//                  z 172-190) drops through to under it. The trap goes into the wall.
//   the rest       a laundry hamper in the north-west corner (wicker, lid up, laundry to land in), a scale by it, a bath sheet
//                  over the towel rail on the east wall, the bath mat, the toilet brush, the light switch by the door.
// Secrets (as in levels/house-secrets.js):
//   under the bath      the bath panel comes away (use it from the front). Under the tub, x 477-596: a flask and a cash tin.
//                       Tell: the panel's screws are scratched bright round their heads and one is missing; scuffs on the tiles in
//                       front of it, where it has been set down before.
//   behind the cabinet  the cabinet slides north along its rail (use it from the tank's lid, looking up). Behind it a hole cut
//                       in the drywall (z 124-156, y 92-108) into the bay of the west wall (x 395-405, z 122-158), where a block
//                       nailed across the bay holds an envelope and a ring box. Tell: the rail runs on past the cabinet, the wall
//                       under the rail is scraped, and there is drywall dust on the tank's lid.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  // a level sheet with a hole h = [x0, x1, z0, z1] in it: the four pieces round the hole
  const holed = (x0, y0, z0, x1, y1, z1, h, mat, color) => [box(x0, y0, z0, h[0], y1, z1, mat, color), box(h[1], y0, z0, x1, y1, z1, mat, color),
    box(h[0], y0, z0, h[1], y1, h[2], mat, color), box(h[0], y0, h[3], h[1], y1, z1, mat, color)];
  const cloth = b => { b.cut = 1; return b; };      // a box colored by value that the cutter should still go through
  const fr = v => v - Math.floor(v);
  // this part's textures (patterns 11 + their place in L.textures). paint() runs in the renderer, where h2 and fbm are; values stay under 1.
  const tex = t => 11 + L.textures.push(t) - 1;
  T.bathTowel = tex({ rep: 36, size: 64, paint: (u, v) => { const s = fr(v); return (s > 0.10 && s < 0.16) || (s > 0.84 && s < 0.90) ? 0.62 : 0.84 + 0.1 * fbm(u, v, 12, 12, 171, 2); } });   // terry, a band near each end
  T.bathWicker = tex({ rep: 6, size: 64, paint: (u, v) => { const row = Math.floor(v * 4), f = fr(u * 2 + (row & 1) * 0.5);                                         // woven cane
    return fr(v * 4) < 0.14 ? 0.38 : 0.6 + 0.3 * Math.sin(f * Math.PI) * (0.85 + 0.15 * fbm(u, v, 4, 4, 173, 2)); } });
  // colors, with their pattern and what the cutter makes of them (1 soft, 2 wood, none: it cannot cut it)
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('bathEnamel', [0.93, 0.93, 0.89]); paint('bathPorcelain', [0.95, 0.95, 0.93]); paint('bathTile', [0.78, 0.86, 0.86], T.walltiles);
  paint('bathPanel', [0.90, 0.90, 0.86], T.plaster, 2); paint('bathVanity', [0.46, 0.56, 0.54], T.wood, 2); paint('bathTop', [0.70, 0.54, 0.34], T.wood, 2);
  paint('bathChrome', [0.80, 0.82, 0.84], T.metal); paint('bathMirror', [0.60, 0.68, 0.72], T.glass); paint('bathCabinet', [0.90, 0.89, 0.84], T.wood, 2);
  paint('bathTowel', [0.36, 0.54, 0.70], T.bathTowel, 1); paint('bathFlannel', [0.86, 0.62, 0.50], T.weave, 1); paint('bathMat', [0.44, 0.58, 0.48], T.weave, 1);
  paint('bathCurtain', [0.84, 0.88, 0.82], T.weave, 1); paint('bathWicker', [0.74, 0.60, 0.40], T.bathWicker, 1); paint('bathLaundry', [0.56, 0.52, 0.60], T.weave, 1);
  paint('bathSeat', [0.92, 0.91, 0.88], T.wood, 2); paint('bathLoo', [0.97, 0.96, 0.93], 0, 1); paint('bathPvc', [0.88, 0.88, 0.86]);
  paint('bathScale', [0.86, 0.88, 0.90], T.glass); paint('bathScratch', [0.96, 0.96, 0.93]); paint('bathScuff', [0.34, 0.33, 0.31]);
  paint('bathDust', [0.88, 0.86, 0.82]); paint('bathFlask', [0.70, 0.72, 0.74], T.metal); paint('bathTin', [0.30, 0.40, 0.34], T.metal);
  paint('bathVelvet', [0.46, 0.08, 0.14], T.weave); paint('bathEnvelope', [0.92, 0.88, 0.76], 0, 1); paint('bathDuck', [0.96, 0.82, 0.16]);
  L.secrets = L.secrets || []; L.movers = L.movers || [];
  const Z = (name, x0, y0, z0, x1, y1, z1) => ({ name, x0, y0, z0, x1, y1, z1 });
  const RIM = 50;

  // ================= the tub =================
  // the rim (46-50) round the well (x 487-619, z 10-68), the well's sides under it, its bottom (13-15) with the drain's hole in it
  box(477, 46, 0, 629, RIM, 10, 'S', 'bathEnamel'); box(477, 46, 68, 629, RIM, 76, 'S', 'bathEnamel');
  box(477, 46, 10, 487, RIM, 68, 'S', 'bathEnamel'); box(619, 46, 10, 629, RIM, 68, 'S', 'bathEnamel');
  box(486, 15, 9, 620, 46, 10, 'S', 'bathEnamel'); box(486, 15, 68, 620, 46, 69, 'S', 'bathEnamel');
  box(486, 15, 10, 487, 46, 68, 'S', 'bathEnamel'); box(619, 15, 10, 620, 46, 68, 'S', 'bathEnamel');
  holed(486, 13, 9, 620, 15, 69, [612, 616.4, 37, 41.4], 'S', 'bathEnamel');
  box(600, 15, 37.5, 611.5, 15.04, 40.5, 'D', [0.64, 0.50, 0.32]);                                    // a rust stain from the drip
  box(618.6, 36, 36, 619, 41, 42, 'S', 'bathChrome');                                                 // the overflow
  for (const x of [488, 590]) for (const z of [12, 62]) box(x, 0, z, x + 4, 13, z + 4, 'W', 'joist');      // its feet
  // the board across under it, shutting the drain end off from the rest
  box(596, 0, 0, 600, 13, 76, 'W', 'joist'); box(596, 13, 0, 600, 46, 9, 'W', 'joist'); box(596, 13, 69, 600, 46, 76, 'W', 'joist');
  // the panels: the end, the drain end (its access panel gone); the long one along the front is the secret's way in (below)
  box(475, 0, 0, 477, RIM, 78, 'W', 'bathPanel');
  box(598, 0, 76, 606, RIM, 78, 'W', 'bathPanel'); box(620, 0, 76, 629, RIM, 78, 'W', 'bathPanel'); box(606, 13, 76, 620, RIM, 78, 'W', 'bathPanel');
  // the tiles round it, up to the window's head (its sill stands out 2 under the window), and the fittings on the east wall
  box(477, RIM, 0, 629, 136, 0.5, 'S', 'bathTile'); box(477, 136, 0, 522, 194, 0.5, 'S', 'bathTile'); box(558, 136, 0, 629, 194, 0.5, 'S', 'bathTile');
  box(628.5, RIM, 0.5, 629, 194, 78, 'S', 'bathTile');
  box(612, 58, 37, 628.5, 61, 41, 'S', 'bathChrome');                                                 // the spout
  for (const z of [28, 46]) { box(625, 63, z, 628.5, 69, z + 4, 'S', 'bathChrome'); box(623, 65, z - 1, 625, 67, z + 5, 'S', 'bathChrome'); }   // the taps
  box(619, 186, 38, 628.5, 188, 40, 'S', 'bathChrome'); box(612, 180, 35, 619, 187, 43, 'S', 'bathChrome');      // the shower: its arm and head
  box(486, 190, 65, 628.5, 192, 67, 'S', 'bathChrome'); box(486, 190, 0.5, 488, 192, 65, 'S', 'bathChrome');    // the curtain rod, along the front and back along the west end
  box(487, 28, 40, 493, 189, 64, 'W', 'bathCurtain');                                                  // the curtain, pushed back into that corner
  // on the rim: shampoo, conditioner, a wash (leaving 5 of the rim free behind them), a soap dish; a hand towel over the west end,
  // down to the bottom inside (the way out for a player with the gloves)
  const bottle = (x0, x1, h, rgb, cap) => { box(x0, RIM, 0.5, x1, RIM + h, 5, 'S', rgb); box(x0 + 1, RIM + h, 1.5, x1 - 1, RIM + h + 2, 4, 'S', cap); };
  bottle(584, 589, 16, [0.20, 0.52, 0.56], [0.92, 0.92, 0.90]); bottle(591, 596, 14, [0.94, 0.70, 0.58], [0.92, 0.92, 0.90]); bottle(598, 604, 12, [0.60, 0.52, 0.76], [0.20, 0.20, 0.22]);
  box(566, RIM, 1, 576, RIM + 0.8, 6, 'S', 'bathPorcelain'); box(568, RIM + 0.8, 2, 574, RIM + 2.6, 5, 'S', [0.70, 0.86, 0.62]);
  box(475, RIM, 14, 487, RIM + 0.4, 26, 'W', 'bathFlannel'); box(487, 15, 14, 487.4, RIM + 0.4, 26, 'W', 'bathFlannel'); box(474.6, 30, 14, 475, RIM + 0.4, 26, 'W', 'bathFlannel');
  // a wooden tray laid across it, rim to rim: climbed up the panel under it, it is where you come out (the rim alone is too narrow
  // to stop on); a sponge and a candle on it
  box(524, RIM, 0.5, 544, RIM + 1.5, 76, 'W', 'bathTop');
  cloth(box(527, RIM + 1.5, 34, 535, RIM + 5, 40, 'W', [0.92, 0.80, 0.24])); box(536, RIM + 1.5, 18, 541, RIM + 7.5, 23, 'S', [0.94, 0.92, 0.84]); box(538.3, RIM + 7.5, 20.3, 538.7, RIM + 8.5, 20.7, 'D', [0.10, 0.08, 0.06]);
  // in it, a duck
  box(500, 15, 40, 507, 20, 46, 'S', 'bathDuck'); box(503.5, 20, 41, 507.5, 23.5, 45, 'S', 'bathDuck'); box(507.5, 21, 42.3, 509.3, 22.2, 43.7, 'S', [0.92, 0.42, 0.10]);
  box(500, 0, 79, 570, 1, 124, 'W', 'bathMat');                                                       // the bath mat

  // ================= under the bath (the secret) =================
  {
    const panel = [box(477, 1, 76, 598, RIM, 78, 'W', 'bathPanel')];
    // four screws hold it, scratched bright round their heads where they have been turned; one is not there at all
    for (const [x, y] of [[481, 7], [481, 42], [594, 42]]) {
      panel.push(box(x - 0.6, y - 0.6, 78, x + 0.6, y + 0.6, 78.3, 'S', 'bathChrome'));
      panel.push(box(x - 1.6, y + 0.7, 78, x + 1.2, y + 0.9, 78.05, 'S', 'bathScratch'), box(x + 0.7, y - 1.4, 78, x + 0.9, y + 1.3, 78.05, 'S', 'bathScratch'));
    }
    panel.push(box(593.4, 6.4, 78, 594.6, 7.6, 78.1, 'S', [0.10, 0.10, 0.10]));
    L.moving('the bath panel', panel);
    for (const [x0, x1, z0, z1] of [[479, 497, 80.5, 81], [482, 496, 85, 85.4], [574, 595, 81.5, 82], [577, 593, 87, 87.4]]) box(x0, 0, z0, x1, 0.04, z1, 'D', 'bathScuff');   // scuffs on the tiles
    box(516, 0, 40, 524, 2.4, 52, 'S', 'bathFlask'); box(518, 0.4, 52, 522, 2, 54, 'S', 'bathChrome');                                      // a flask, lying flat
    box(556, 0, 14, 568, 4.5, 22, 'S', 'bathTin'); box(556.5, 4.5, 14.5, 567.5, 4.6, 21.5, 'D', [0.78, 0.66, 0.32]);                          // a cash tin
    L.movers.push({ name: 'the bath panel', verb: 'pull', sound: 'prise', text: 'The bath panel comes away.', secret: 'Under the bath',
      parts: [{ boxes: panel, steps: [[0, 0, 3, 0.35], [0, 0, 11, 0.6]] }],
      check: { use: [540, 1, 86, 0, 0], enter: [540, 1, 84, 0], frames: 40 } });
    L.secrets.push({ name: 'Under the bath', box: [477, 0, 0, 596, 13, 76], loot: [{ kind: 'health', x: 505, y: 3, z: 40 }, { kind: 'ammo', x: 540, y: 3, z: 30 }, { kind: 'ammo', x: 575, y: 3, z: 50 }] });
    L.zones.unshift(Z('Under the bath', 475, -1, 0, 596, 46, 78));
  }

  // ================= the toilet, on the west wall =================
  box(426, 0, 130, 458, 22, 150, 'S', 'bathPorcelain');                                                // the foot
  box(424, 22, 124, 470, 40, 156, 'S', 'bathPorcelain');                                               // the bowl
  box(428, 40, 123, 471, 42, 157, 'W', 'bathSeat'); box(429, 42, 124, 470, 44, 156, 'W', 'bathSeat');   // the seat, the lid down on it
  box(408, 40, 115, 428, 76, 165, 'S', 'bathPorcelain'); box(407, 76, 114, 429, 78, 166, 'S', 'bathPorcelain');      // the tank and its lid
  box(428, 69, 157, 432, 71, 161, 'S', 'bathChrome');                                                   // the handle
  box(407, 18, 150, 412, 22, 153, 'S', 'bathChrome'); box(409, 22, 151, 410.5, 40, 152.5, 'S', 'bathChrome');       // the water: a valve on the wall, a line up to the tank
  // the roll on the wall south of it, its end hanging to the floor; the brush in its pot
  for (const z of [166.5, 179.5]) box(407, 65, z, 415.5, 67, z + 1, 'S', 'bathChrome');
  box(409, 60, 168, 421, 72, 179, 'W', 'bathLoo');
  box(421, 0.3, 168.5, 421.3, 66, 178.5, 'W', 'bathLoo'); box(421, 0, 168.5, 436, 0.3, 178.5, 'W', 'bathLoo');
  box(409, 0, 188, 418, 11, 197, 'S', 'bathPorcelain'); box(412.5, 11, 191.5, 414.5, 36, 193.5, 'S', [0.20, 0.30, 0.42]);

  // ================= behind the cabinet (the secret) =================
  {
    L.cutOut([404.9, 92, 124, 407.1, 108, 156], b => b.color === C.wallBath);                         // the hole cut in the drywall behind it
    box(395, 88, 122, 405, 92, 158, 'W', 'plate');                                                      // a block nailed across the bay, to keep things on
    box(396, 92, 124, 404, 92.5, 134, 'W', 'bathEnvelope'); box(397, 92, 153, 401, 96, 157, 'W', 'bathVelvet');      // an envelope; a ring box
    box(407, 150, 86, 409.5, 153, 160, 'W', 'trim');                                                   // the rail it hangs on, longer than it is
    const cab = [], cb = (...a) => { const b = box(...a); cab.push(b); return b; };
    cb(407.2, 92, 124, 408.2, 148, 156, 'W', 'bathCabinet');                                            // back, sides, bottom, top, a shelf
    cb(408.2, 92, 124, 420, 148, 125.5, 'W', 'bathCabinet'); cb(408.2, 92, 154.5, 420, 148, 156, 'W', 'bathCabinet');
    cb(408.2, 92, 125.5, 420, 93.5, 154.5, 'W', 'bathCabinet'); cb(408.2, 146.5, 125.5, 420, 148, 154.5, 'W', 'bathCabinet'); cb(408.2, 119, 125.5, 419, 120.5, 154.5, 'W', 'bathCabinet');
    for (const z of [128, 150]) { cb(409.5, 148, z, 411, 154, z + 2, 'S', 'bathChrome'); cb(407.2, 153, z, 409.5, 154, z + 2, 'S', 'bathChrome'); }   // its hooks over the rail
    cb(420, 92, 123.2, 452, 148, 124, 'W', 'bathCabinet'); cb(421, 93, 122.5, 451, 147, 123.2, 'S', 'bathMirror');    // the mirror door, open
    // on its shelves: pills, a jar of cream; a razor, mouthwash
    cb(410, 93.5, 128, 414, 100, 132, 'S', [0.86, 0.52, 0.16]); cb(410, 93.5, 134, 414, 99, 138, 'S', [0.86, 0.52, 0.16]); cb(409, 93.5, 142, 417, 99, 150, 'S', [0.92, 0.90, 0.84]);
    cb(410, 120.5, 128, 418, 121.5, 130, 'S', [0.30, 0.34, 0.60]); cb(409, 120.5, 140, 416, 136, 147, 'S', [0.30, 0.66, 0.46]);
    L.moving('the bathroom cabinet', cab);
    for (const y of [92.2, 146.6]) box(407, y, 88, 407.05, y + 0.4, 124, 'D', 'bathScratch');           // the wall scraped where it has slid before
    for (const [x, z, s] of [[409, 127, 0.6], [411.5, 131, 0.4], [408.5, 138, 0.5], [410, 146, 0.7], [412.5, 152, 0.35], [409.5, 153.5, 0.45]]) box(x, 78, z, x + s, 78 + s * 0.15, z + s, 'D', 'bathDust');   // dust on the tank's lid
    L.movers.push({ name: 'the bathroom cabinet', verb: 'slide', sound: 'scrape', text: 'It slides along its rail.', secret: 'Behind the cabinet',
      parts: [{ boxes: cab, steps: [[0, 0, -34, 1.2]] }],
      check: { use: [414, 78, 140, -90, 80], enter: [416, 78, 140, -90], frames: 60, jump: true } });
    L.secrets.push({ name: 'Behind the cabinet', box: [395, 92, 122, 405, 140, 158], loot: [{ kind: 'poison', x: 400, y: 95.5, z: 129 }, { kind: 'health', x: 400, y: 95, z: 146 }] });
    L.zones.unshift(Z('Behind the cabinet', 395, 88, 122, 405, 236, 158));
  }

  // ================= the vanity, on the east wall =================
  for (const x of [573, 625]) for (const z of [137, 209]) box(x, 0, z, x + 4, 14, z + 4, 'W', 'bathVanity');        // its legs
  holed(575, 14, 139, 629, 16, 211, [604, 620, 172, 190], 'W', 'bathVanity');                                       // its bottom, the plumber's hole in it
  box(573, 14, 137, 629, 85, 139, 'W', 'bathVanity'); box(573, 14, 211, 629, 85, 213, 'W', 'bathVanity');            // the sides
  box(573, 14, 139, 575, 72, 175, 'W', 'bathVanity'); box(571.5, 58, 170, 573, 61, 173, 'S', 'bathChrome');          // the north door, shut, its knob
  box(537.5, 14, 211, 573, 72, 213, 'W', 'bathVanity'); box(546, 58, 209.5, 549, 61, 211, 'S', 'bathChrome');        // the south door, open back to the wall
  box(573, 72, 139, 575, 85, 211, 'W', 'bathVanity');                                                                // a false drawer front under the basin
  holed(573, 85, 137, 629, 87, 213, [585, 617, 160, 200], 'W', 'bathTop');                                          // the oak top
  box(585, 73, 160, 617, 74.5, 200, 'S', 'bathPorcelain');                                                           // the basin under it
  box(585, 74.5, 160, 586.5, 85, 200, 'S', 'bathPorcelain'); box(615.5, 74.5, 160, 617, 85, 200, 'S', 'bathPorcelain');
  box(586.5, 74.5, 160, 615.5, 85, 161.5, 'S', 'bathPorcelain'); box(586.5, 74.5, 198.5, 615.5, 85, 200, 'S', 'bathPorcelain');
  box(599, 74.5, 178, 603, 74.55, 182, 'D', [0.20, 0.20, 0.20]);
  // under the basin: the tailpiece, the trap and its arm into the wall; the stop valves, their lines up to the tap
  box(599, 44, 178, 603, 73, 182, 'S', 'bathPvc'); box(599, 38, 178, 611, 44, 182, 'S', 'bathPvc'); box(607, 44, 178, 629, 48, 182, 'S', 'bathPvc');
  for (const z of [167, 189]) { box(622, 48, z, 629, 52, z + 4, 'S', 'bathChrome'); box(622, 52, z + 1.5, 623, 85, z + 2.5, 'S', 'bathChrome'); }
  // inside: a spray of cleaner, four spare rolls, a sponge
  box(580, 16, 143, 586, 36, 149, 'S', [0.30, 0.56, 0.80]); box(581, 36, 144.5, 587, 40, 147.5, 'S', [0.92, 0.92, 0.90]);
  for (const [x, z] of [[588, 142], [599, 142], [588, 153], [599, 153]]) box(x, 16, z, x + 11, 27, z + 11, 'W', 'bathLoo');
  cloth(box(580, 16, 182, 588, 19, 188, 'W', [0.92, 0.80, 0.24]));
  // on top: the tap, a soap pump, a cup with two toothbrushes, the toothpaste; the mirror on the wall
  box(619, 87, 176, 625, 96, 184, 'S', 'bathChrome'); box(605, 93, 178, 619, 96, 182, 'S', 'bathChrome');
  for (const z of [167, 189]) box(620, 87, z, 624, 91, z + 4, 'S', 'bathChrome');
  box(619, 87, 146, 624, 99, 151, 'S', [0.86, 0.74, 0.86]); box(620.5, 99, 147.5, 622.5, 102, 149.5, 'S', 'bathChrome'); box(616.5, 100.5, 148, 620.5, 101.5, 149, 'S', 'bathChrome');
  box(619, 87, 202, 625, 96, 208, 'S', [0.56, 0.78, 0.80]);
  box(620.5, 96, 203.5, 621.5, 105, 204.5, 'S', [0.86, 0.30, 0.26]); box(622.5, 96, 205.5, 623.5, 104, 206.5, 'S', [0.30, 0.56, 0.86]);
  box(588, 87, 203, 604, 89, 207, 'S', [0.92, 0.92, 0.94]);
  box(628.6, 100, 143, 629, 176, 207, 'S', 'bathMirror');

  // ================= the towel rail on the east wall, a bath sheet over it =================
  for (const z of [84, 130]) box(622, 88, z, 629, 92, z + 2, 'S', 'bathChrome');
  box(622, 89, 86, 624, 91, 130, 'S', 'bathChrome');
  box(620, 91, 90, 626, 93, 126, 'W', 'bathTowel'); box(620, 8, 90, 622, 91, 126, 'W', 'bathTowel'); box(624, 30, 90, 626, 91, 126, 'W', 'bathTowel');

  // ================= the laundry hamper in the north-west corner, the scale by it =================
  box(412, 0, 6, 452, 2, 46, 'W', 'bathWicker');
  box(412, 2, 6, 413.5, 62, 46, 'W', 'bathWicker'); box(450.5, 2, 6, 452, 62, 46, 'W', 'bathWicker');
  box(413.5, 2, 6, 450.5, 62, 7.5, 'W', 'bathWicker'); box(413.5, 2, 44.5, 450.5, 62, 46, 'W', 'bathWicker');
  box(412, 62, 4.5, 452, 102, 6, 'W', 'bathWicker');                                                   // its lid, flipped up
  box(413.5, 2, 7.5, 450.5, 36, 44.5, 'W', 'bathLaundry');                                             // laundry, a towel and a shirt on top
  box(415, 36, 8, 447, 40, 20, 'W', 'bathTowel'); cloth(box(418, 36, 32, 449, 39, 44, 'W', [0.80, 0.36, 0.30]));
  cloth(box(430, 62, 44, 434, 62.5, 46, 'W', [0.30, 0.30, 0.36])); cloth(box(430, 47, 44, 434, 62, 44.5, 'W', [0.30, 0.30, 0.36]));   // a sock caught on the rim, hanging in
  box(410, 0, 58, 438, 4.5, 86, 'S', 'bathScale'); box(419, 4.5, 60, 429, 4.55, 64, 'D', [0.10, 0.12, 0.12]);   // the scale, its window
  box(524, 118, 212.6, 531, 130, 213, 'S', 'trim'); box(526.8, 122, 212.3, 528.2, 126, 212.6, 'S', [0.96, 0.96, 0.94]);   // the light switch by the door

  // ================= what the game needs to know =================
  // (the secrets' zones went in above; these go in front of them: the tub's inside is not under the bath)
  L.zones.unshift(Z('In the tub', 487, 15, 10, 619, 50, 68), Z('Under the tub', 600, -1, 0, 629, 46, 78), Z('On the tub', 475, 46, 0, 629, 200, 78),
    Z('In the basin', 585, 73, 160, 617, 87, 200), Z('Inside the vanity', 575, 14, 137, 629, 85, 213), Z('Under the vanity', 573, -1, 137, 629, 14, 213),
    Z('On the vanity', 573, 85, 137, 629, 200, 213), Z('Behind the toilet', 407, -1, 114, 426, 40, 166), Z('On the toilet', 407, 40, 114, 472, 92, 166),
    Z('In the laundry hamper', 412, -1, 6, 452, 62, 46));
  L.nests.push({ x: 590, y: 16, z: 196, zone: 'Inside the vanity' }, { x: 432, y: 36, z: 26, zone: 'In the laundry hamper' });
  L.vents.push({ x: 596, y: 0, z: 200, zone: 'Under the vanity' }, { x: 442, y: 36, z: 26, zone: 'In the laundry hamper' });
  L.finds.push({ x: 612, y: 3, z: 62, tier: 1, foot: true }, { x: 552, y: 18, z: 40, tier: 2 }, { x: 600, y: 19, z: 198, tier: 2 });     // under the tub's drain end; in the tub; inside the vanity
  L.pickups.push({ kind: 'health', x: 424, y: 81, z: 160 }, { kind: 'health', x: 580, y: 90, z: 145 });                                  // on the tank's lid; on the vanity
  L.keep.push([606, 0, 76, 620, 13, 90],                                                               // the tub's access hole, and the floor in front of it
    [477, 1, 78.4, 598, RIM, 92.5],                                                                     // where the bath panel comes out to
    [579, 2, 141, 625, 13, 209],                                                                        // under the vanity (over the old pipe's stub): the way to the sink's drain hole and the chase
    [405, 92, 124, 407, 108, 156], [407.4, 92, 88.5, 452, 148, 122.4]);                                // the hole behind the cabinet; where the cabinet slides to
})();
