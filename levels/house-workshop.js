// The workshop's furniture, a part of levels/house.js (its header has the recipe): a synth repair bench. Real sizes, in cm.
// The room was dark; now a lamp is on over the bench, and it is the one pool of light in it.
//
//   the repair bench   on the south wall, x 560-760, top at 76, z 572-638, a shelf under it at 17 and one over it at 121
//                      (oscilloscope, power supply), a pegboard of tools on the wall above
//   the synth          on the bench, lid up, its insides open under the lamp: a circuit board to walk on (x 603-697, z 589-608,
//                      at 78) among chips, capacitors, a heatsink and a transformer; one capacitor has blown. A nest is in it.
//   on the bench       a multimeter and its leads, a tray of screws, the soldering station, the iron in its stand and another
//                      left lying on the bench, switched on: its tip burns (mat 'H'); a little cabinet of drawers, one pulled out
//   under the bench    a carton of cables and a spare keyboard on the shelf, a power strip on the floor; a bin beside it
//   west wall          a cabinet of small drawers (one out, a heart in it), a tube tester and valves on top
//   north wall         a steel rack of keyboards waiting for repair, tagged
//   the room           a keyboard on a stand by the door (repaired), a stool, cartons: the big one is taped shut, a nest inside
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const fr = v => v - Math.floor(v);
  const tex = t => 11 + L.textures.push(t) - 1;
  // keys seen from above, running along x: an octave is 7 white keys of 2.4, C at whole multiples of 16.8
  T.whiteKeys = tex({ rep: 16.8, size: 128, paint: u => fr(u * 7) < 0.06 ? 0.4 : 0.95 });
  T.blackKeys = tex({ rep: 16.8, size: 128, paint: u => { const o = fr(u); for (const k of [1, 2, 4, 5, 6]) if (Math.abs(o - k / 7) < 0.043) return 0.07; return fr(u * 7) < 0.06 ? 0.4 : 0.95; } });
  T.pcb = tex({ rep: 12, size: 256, paint: (u, v, x, y) => {                                                                    // green board, copper traces, pads, a little silkscreen
    const a = Math.floor(u * 16), b = Math.floor(v * 16), fu = fr(u * 16), fv = fr(v * 16);
    if (h2(a, b, 151) > 0.93 && fu > 0.25 && fu < 0.75 && fv > 0.25 && fv < 0.75) return [0.86, 0.80, 0.62];                    // a pad
    if ((fv < 0.1 && h2(b, Math.floor(u * 3), 153) > 0.45) || (fu < 0.1 && h2(a, Math.floor(v * 3), 155) > 0.55)) return [0.62, 0.58, 0.26];   // a trace
    if (h2(x, y, 157) > 0.997) return [0.9, 0.9, 0.86];
    const n = 0.85 + 0.15 * fbm(u, v, 6, 6, 159, 2); return [0.10 * n, 0.40 * n, 0.20 * n]; } });
  T.peg = tex({ rep: 5, size: 64, paint: (u, v) => { const du = fr(u * 2) - 0.5, dv = fr(v * 2) - 0.5; return du * du + dv * dv < 0.03 ? 0.12 : 0.74 + 0.12 * fbm(u, v, 2, 2, 161, 2); } });     // pegboard, a hole every 2.5
  T.drawers = tex({ rep: 10, size: 128, paint: (u, v) => {                                                                       // little drawer fronts, 5 wide and 2.5 high, each with a pull
    const fu = fr(u * 2), fv = fr(v * 4);
    if (fu < 0.05 || fv < 0.1) return 0.3;
    return Math.abs(fu - 0.5) < 0.12 && Math.abs(fv - 0.42) < 0.09 ? 0.22 : 0.80 + 0.06 * fbm(u, v, 4, 8, 163, 2); } });
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('leanPlank', [0.66, 0.52, 0.34], T.planks);
  paint('benchTop', [0.72, 0.56, 0.36], T.planks, 2); paint('benchWood', [0.56, 0.42, 0.26], T.beam, 2); paint('pegboard', [0.58, 0.42, 0.27], T.peg, 2);
  paint('synthCase', [0.13, 0.13, 0.14], T.metal); paint('pcb', [0.95, 0.95, 0.95], T.pcb); paint('chip', [0.08, 0.08, 0.09], 0);
  paint('capBlue', [0.16, 0.26, 0.56], 0); paint('capBlack', [0.10, 0.10, 0.12], 0); paint('scorched', [0.30, 0.18, 0.10], 0); paint('alu', [0.70, 0.72, 0.74], T.slats);
  paint('transformer', [0.32, 0.33, 0.34], T.metal); paint('keyWhite', [0.92, 0.90, 0.85], T.whiteKeys); paint('keyBlack', [0.92, 0.90, 0.85], T.blackKeys);
  paint('steelRack', [0.40, 0.44, 0.48], T.metal); paint('instrument', [0.36, 0.36, 0.34], T.metal); paint('shade', [0.18, 0.32, 0.24], T.metal);
  paint('cardboard', [0.66, 0.50, 0.32], T.plaster, 1); paint('tape', [0.78, 0.66, 0.42], 0, 1); paint('binGrey', [0.30, 0.31, 0.33], 0);
  paint('drawerFront', [0.80, 0.74, 0.58], T.drawers); paint('tolex', [0.36, 0.24, 0.16], T.weave, 1); paint('glass', [0.70, 0.78, 0.80], T.glass);
  paint('vinylSeat', [0.10, 0.10, 0.11], T.weave, 1); paint('meterYellow', [0.92, 0.72, 0.12], 0); paint('rubber', [0.16, 0.30, 0.56], 0); paint('steelTool', [0.66, 0.68, 0.70], T.metal);
  paint('scopeGlow', [0.30, 1, 0.55], T.glow); paint('redGlow', [1, 0.22, 0.12], T.glow); paint('greenGlow', [0.35, 1, 0.4], T.glow); paint('amberGlow', [1, 0.70, 0.30], T.glow);
  paint('bulbGlow', [1, 0.92, 0.74], T.glow); paint('hotTip', [0.95, 0.45, 0.15], T.metal);
  // a hollow box with an open top: a floor t thick and four walls
  const tub = (x0, y0, z0, x1, y1, z1, t, mat, color) => {
    box(x0, y0, z0, x1, y0 + t, z1, mat, color);
    box(x0, y0 + t, z0, x1, y1, z0 + t, mat, color); box(x0, y0 + t, z1 - t, x1, y1, z1, mat, color);
    box(x0, y0 + t, z0 + t, x0 + t, y1, z1 - t, mat, color); box(x1 - t, y0 + t, z0 + t, x1, y1, z1 - t, mat, color);
  };
  // a keyboard lying flat at y: its case, white keys along the front edge and black ones behind them, the front to -z (north) or +z
  const keyboard = (x0, x1, y, z0, z1, color, north) => {
    box(x0, y, z0, x1, y + 7, z1, 'W', color);
    const f = north ? z0 : z1 - 5, b = north ? z0 + 5 : z1 - 14;
    box(x0 + 4, y + 7, f, x1 - 4, y + 8.2, f + 5, 'S', 'keyWhite'); box(x0 + 4, y + 7, b, x1 - 4, y + 8.2, b + 9, 'S', 'keyBlack');
    const k = north ? z1 - 8 : z0 + 4;
    for (let x = x0 + 12; x < x0 + 52; x += 10) box(x, y + 7, k, x + 3, y + 9, k + 3, 'S', 'chip');
  };

  // ================= the repair bench =================
  box(560, 72, 572, 760, 76, 638, 'W', 'benchTop');
  // a plank leaning on the bench's front edge from the floor, a way up (a slope: js/core.js); it cannot be cut
  box(590, 0, 462, 608, 76, 572, 'W', 'leanPlank').planes = [MeshKit.slope(2, 462, 0, 572, 76, true), MeshKit.slope(2, 462, -2.431, 572, 73.569, false)];
  for (const x of [562, 657, 753]) for (const z of [574, 631]) box(x, 0, z, x + 5, 72, z + 5, 'W', 'benchWood');
  box(567, 14, 579, 753, 17, 631, 'W', 'benchWood');                                              // the shelf under it
  for (const x of [562, 754]) box(x, 76, 626, x + 4, 150, 638, 'W', 'benchWood');                  // the shelf over it, on two uprights
  box(566, 118, 610, 754, 121, 638, 'W', 'benchWood');
  box(566, 125, 638, 754, 205, 640, 'W', 'pegboard');
  // on the upper shelf: oscilloscope, bench power supply, solder, flux
  box(590, 121, 612, 626, 139, 638, 'W', 'instrument'); box(594, 125, 611.6, 610, 136, 612, 'S', 'scopeGlow');
  for (const x of [613, 619]) for (const y of [127, 132]) box(x, y, 611, x + 3, y + 3, 612, 'S', 'chip');
  box(636, 121, 616, 664, 133, 638, 'W', 'instrument'); box(639, 127, 615.6, 648, 131, 616, 'S', 'redGlow'); box(651, 127, 615.6, 660, 131, 616, 'S', 'greenGlow');
  [[641, 'redGlow'], [645, 'chip'], [655, 'chip']].forEach(q => box(q[0], 122.5, 614, q[0] + 2, 124.5, 616, 'S', q[1] === 'redGlow' ? [0.7, 0.1, 0.08] : q[1]));
  box(700, 121, 616, 708, 129, 624, 'S', 'steelTool'); box(712, 121, 620, 718, 124, 626, 'S', 'steelTool');
  // tools on the pegboard: pliers, four screwdrivers, cutters, a coil of cable, tweezers
  box(576, 140, 636, 578, 158, 638, 'W', [0.7, 0.12, 0.1]); box(581, 140, 636, 583, 158, 638, 'W', [0.7, 0.12, 0.1]); box(576, 158, 636.5, 583, 166, 638, 'S', 'steelTool');
  [[596, [0.85, 0.7, 0.1]], [604, [0.7, 0.12, 0.1]], [612, [0.15, 0.3, 0.6]], [620, [0.1, 0.1, 0.1]]].forEach(s => {
    box(s[0], 158, 635, s[0] + 3, 171, 638, 'W', s[1]); box(s[0] + 1, 141, 636, s[0] + 2, 158, 637, 'S', 'steelTool'); });
  box(636, 140, 636, 638, 156, 638, 'W', 'rubber'); box(641, 140, 636, 643, 156, 638, 'W', 'rubber'); box(636, 156, 636.5, 643, 162, 638, 'S', 'steelTool');
  box(690, 140, 635, 693, 170, 638, 'W', 'chip'); box(717, 140, 635, 720, 170, 638, 'W', 'chip'); box(693, 167, 635, 717, 170, 638, 'W', 'chip'); box(693, 140, 635, 717, 143, 638, 'W', 'chip');
  box(730, 150, 637, 731, 165, 638, 'S', 'steelTool');
  // the lamp: its foot on the shelf, an arm over the bench, a shade open below with the bulb in it (the light is added below)
  box(730, 121, 626, 740, 124, 636, 'S', 'shade'); box(734, 124, 630, 736, 158, 632, 'S', 'steelTool');
  box(659, 158, 630, 736, 160, 632, 'S', 'steelTool'); box(657, 158, 597, 659, 160, 632, 'S', 'steelTool'); box(657, 141, 597, 659, 158, 599, 'S', 'steelTool');
  box(650, 139, 590, 666, 141, 606, 'S', 'shade');
  box(650, 130, 590, 651, 139, 606, 'S', 'shade'); box(665, 130, 590, 666, 139, 606, 'S', 'shade'); box(651, 130, 590, 665, 139, 591, 'S', 'shade'); box(651, 130, 605, 665, 139, 606, 'S', 'shade');
  box(655, 133, 595, 661, 138, 601, 'D', 'bulbGlow');

  // ---- the synth on the bench, its keys to the north, lid up ----
  box(600, 76, 575, 700, 77, 608, 'W', 'synthCase');                                               // the bottom pan
  for (const x of [600, 697]) box(x, 77, 575, x + 3, 88, 608, 'W', 'walnut');                      // wooden end cheeks
  box(603, 77, 575, 697, 80, 589, 'W', 'synthCase');                                               // the key frame
  box(604.8, 80, 575, 691.2, 81.6, 580, 'S', 'keyWhite'); box(604.8, 80, 580, 691.2, 81.6, 589, 'S', 'keyBlack');      // 5 octaves and a C
  box(603, 80, 575, 604.8, 82, 589, 'W', 'synthCase'); box(691.2, 80, 575, 697, 82, 589, 'W', 'synthCase');
  box(600, 77, 608, 700, 88, 610, 'W', 'synthCase'); box(600, 88, 608, 700, 108, 610.5, 'W', 'synthCase');       // the back with its jacks; the lid, raised
  box(603, 89, 607.4, 697, 106, 608, 'W', 'pcb');                                                  // the panel's board, under the lid
  for (let k = 0; k < 10; k++) box(610 + 9 * k, 98, 606.6, 613 + 9 * k, 101, 607.4, 'S', 'steelTool');      // the backs of its pots
  box(603, 77, 589, 697, 78, 608, 'W', 'pcb');                                                     // the main board, everything on it from y 78
  box(604, 78, 599, 612, 84, 606, 'S', 'alu');                                                     // a heatsink (x 614-626, z 593-603 is left clear: the nest)
  for (let k = 0; k < 6; k++) box(630 + 8 * k, 78, 591, 635 + 8 * k, 78.6, 592.6, 'W', 'chip');      // the voice chips
  for (const z of [596, 600]) for (let k = 0; k < 5; k++) box(630 + 9 * k, 78, z, 633.5 + 9 * k, 78.5, z + 1, 'W', 'chip');
  for (let k = 0; k < 6; k++) box(629 + 9 * k, 78, 603, 630.2 + 9 * k, 80.4, 604.2, 'S', 'capBlue');
  for (const x of [640, 650, 660]) box(x, 78, 594, x + 1, 78.8, 595, 'S', 'capBlue');              // trimmers
  box(676, 78, 598, 677.4, 80, 599.4, 'S', 'capBlack'); box(675.8, 80, 597.8, 677.6, 80.4, 599.6, 'S', 'scorched');     // the blown one
  box(680, 78, 591, 683.5, 84, 594.5, 'S', 'capBlack'); box(685, 78, 591, 688.5, 84, 594.5, 'S', 'capBlack');          // filter capacitors
  box(681, 78, 597, 694, 87, 606, 'W', 'transformer');
  box(640, 78, 606.4, 656, 96, 607.2, 'S', [0.62, 0.62, 0.64], T.slats);                           // the ribbon cable up to the panel
  // ---- the rest of the bench top ----
  box(568, 76, 578, 582, 79, 592, 'W', 'meterYellow'); box(570, 79, 584, 580, 79.2, 590, 'S', [0.36, 0.42, 0.36]); box(573, 79, 579, 577, 80, 583, 'S', 'chip');      // multimeter
  box(582, 76, 580, 598, 76.6, 581, 'S', [0.7, 0.1, 0.08]); box(582, 76, 583, 598, 76.6, 584, 'S', 'chip');      // its leads
  box(568, 76, 596, 594, 78, 596.6, 'S', 'steelTool'); box(568, 76, 607.4, 594, 78, 608, 'S', 'steelTool');      // a tray of screws
  box(568, 76, 596.6, 568.6, 78, 607.4, 'S', 'steelTool'); box(593.4, 76, 596.6, 594, 78, 607.4, 'S', 'steelTool');
  for (const s of [[572, 599], [577, 603], [583, 600], [588, 604]]) box(s[0], 76, s[1], s[0] + 2, 76.6, s[1] + 0.6, 'S', 'steelTool');
  box(712, 76, 586, 734, 86, 604, 'W', 'instrument'); box(715, 80, 585.6, 723, 83.5, 586, 'S', 'redGlow'); box(726, 80, 585, 730, 84, 586, 'S', 'chip');   // soldering station
  box(738, 76, 584, 748, 78, 596, 'S', 'steelTool'); box(740, 78, 587, 746, 90, 593, 'S', 'steelTool'); box(742, 90, 589, 744, 104, 591, 'W', 'rubber');   // the iron in its stand
  box(722, 76, 575, 740, 78.4, 577.4, 'W', 'rubber'); box(714, 76.6, 575.8, 722, 77.4, 576.6, 'S', 'steelTool'); box(710, 76.6, 575.8, 714, 77.4, 576.6, 'H', 'hotTip');   // and one left on
  box(740, 76, 606, 753, 104, 636, 'W', 'drawerFront');                                            // a little cabinet of drawers, one out
  tub(742, 92, 596, 751, 96, 606, 0.5, 'W', 'drawerFront');
  box(744, 92.5, 600, 748, 93.1, 600.6, 'S', [0.80, 0.70, 0.52]); box(745, 92.5, 602, 749, 93.1, 602.6, 'S', [0.30, 0.45, 0.70]);
  // ---- under the bench ----
  tub(590, 17, 585, 640, 42, 625, 1, 'W', 'cardboard');
  box(595, 18, 590, 625, 24, 615, 'W', 'chip'); box(600, 24, 595, 630, 28, 620, 'W', 'chip');      // tangled cables in it
  keyboard(665, 750, 17, 584, 618, [0.62, 0.60, 0.56], true);
  box(680, 0, 625, 720, 2.5, 630, 'S', [0.88, 0.88, 0.86]); box(682, 2.5, 626, 686, 3, 629, 'S', 'redGlow');      // power strip
  tub(530, 0, 606, 554, 36, 632, 1, 'S', 'binGrey');                                               // the bin: slick inside
  box(536, 1, 612, 541, 6, 617, 'W', 'paper'); box(543, 1, 620, 548, 5, 625, 'W', 'paper');
  box(544, 1, 607, 553, 16, 616, 'W', 'cardboard'); box(547, 16, 607, 553, 31, 612, 'W', 'cardboard');      // two crushed boxes in a corner: the steps out (Greg, 12-16)

  // ================= the stool =================
  box(638, 2, 544, 674, 4, 546, 'W', 'synthCase'); box(655, 2, 527, 657, 4, 544, 'W', 'synthCase'); box(655, 2, 546, 657, 4, 563, 'W', 'synthCase');
  for (const c of [[638, 543], [671, 543], [654, 527], [654, 560]]) box(c[0], 0, c[1], c[0] + 3, 2, c[1] + 3, 'S', 'chip');
  box(654, 4, 543, 658, 48, 547, 'S', 'steelTool'); box(640, 48, 529, 672, 54, 561, 'W', 'vinylSeat');

  // ================= the west wall: a cabinet of small drawers, a tube tester and valves on it =================
  box(489, 0, 440, 520, 150, 540, 'W', 'drawerFront');
  tub(520, 100, 480, 534, 106, 492, 0.5, 'W', 'drawerFront');
  box(523, 100.5, 482, 527, 101.1, 482.6, 'S', [0.80, 0.70, 0.52]); box(529, 100.5, 489, 532, 101.1, 489.6, 'S', [0.80, 0.70, 0.52]);
  box(492, 150, 452, 518, 162, 488, 'W', 'tolex'); box(518, 154, 462, 518.3, 160, 472, 'S', 'amberGlow');
  for (const t of [[497, 500, 158], [503, 500, 158], [509, 500, 158], [497, 510, 158], [505, 515, 161]]) {
    const w = t[2] > 158 ? 4 : 3; box(t[0], 150, t[1], t[0] + w, 151.5, t[1] + w, 'W', 'chip'); box(t[0], 151.5, t[1], t[0] + w, t[2], t[1] + w, 'S', 'glass');
  }

  // ================= the north wall: a steel rack of keyboards waiting, tagged =================
  for (const x of [780, 897]) for (const z of [309, 359]) box(x, 0, z, x + 3, 190, z + 3, 'W', 'steelRack');
  const SH = [6, 50, 95, 140, 186];
  for (const y of SH) box(783, y, 309, 897, y + 2, 362, 'W', 'steelRack');
  box(786, 8, 314, 836, 38, 356, 'W', 'cardboard'); box(842, 8, 316, 892, 30, 354, 'W', 'cardboard');
  [[52, [0.12, 0.12, 0.13]], [97, [0.55, 0.56, 0.58]], [142, [0.80, 0.74, 0.62]]].forEach(s => {
    keyboard(790, 890, s[0], 316, 350, s[1]);
    box(872, s[0] + 1.5, 350, 878, s[0] + 5.5, 350.3, 'W', 'paper');                               // its repair tag
  });
  keyboard(796, 884, 151, 320, 348, [0.40, 0.18, 0.14]);                                           // another on top of that one
  box(855, 188, 316, 874, 198, 352, 'W', [0.20, 0.42, 0.62]); box(877, 188, 316, 895, 196, 352, 'W', [0.62, 0.22, 0.18]);    // parts bins

  // ================= the room: a repaired keyboard on its stand, cartons =================
  for (const x of [546, 627]) box(x, 0, 440, x + 7, 3, 475, 'W', 'synthCase');
  for (const x of [548, 629]) box(x, 3, 456, x + 3, 74, 459, 'W', 'synthCase');
  box(551, 60, 456, 629, 63, 459, 'W', 'synthCase');
  keyboard(540, 640, 74, 443, 477, [0.16, 0.18, 0.22], true);
  box(600, 76, 442.7, 606, 80, 443, 'W', 'paper');
  // the big carton is taped shut, with a nest in it; another on it, a third beside
  box(800, 39, 480, 860, 40, 560, 'W', 'cardboard');
  box(800, 0, 480, 801, 39, 560, 'W', 'cardboard'); box(859, 0, 480, 860, 39, 560, 'W', 'cardboard');
  box(801, 0, 480, 859, 39, 481, 'W', 'cardboard'); box(801, 0, 559, 859, 39, 560, 'W', 'cardboard');
  box(800, 40, 517, 860, 40.2, 523, 'W', 'tape');
  box(810, 40.2, 492, 850, 70, 532, 'W', 'cardboard'); box(865, 0, 455, 895, 25, 490, 'W', 'cardboard');

  // ================= what the game needs to know =================
  L.lights.push({ name: 'bench', type: 'point', x: 658, y: 135.5, z: 598, color: [1, 0.86, 0.64], power: 2400, r: 1 });
  L.plan.lights.bench = { box: [650, 130, 590, 666, 141, 606], at: [658, 135.5, 598], note: 'the lamp over the repair bench in the workshop; its shade is open below' };
  L.plan.rooms.workshop.note = 'Dark but for the lamp over the repair bench (levels/house-workshop.js).';
  const Z = (name, x0, y0, z0, x1, y1, z1) => ({ name, x0, y0, z0, x1, y1, z1 });
  L.zones.unshift(Z('Inside the synth', 603, 77, 589, 697, 100, 608), Z('On the repair bench', 560, 76, 572, 760, 210, 640), Z('Under the repair bench', 560, -1, 572, 760, 76, 640),
    Z('In the bin', 530, 0, 606, 554, 40, 632), Z('Inside a carton', 801, -1, 481, 859, 39, 559), Z('On the keyboard rack', 780, 0, 309, 900, 200, 362));
  L.nests.push({ x: 620, y: 78, z: 598, zone: 'Inside the synth' }, { x: 830, y: 0, z: 520, zone: 'Inside a carton' });
  L.vents.push({ x: 720, y: 0, z: 600, zone: 'Under the repair bench' }, { x: 870, y: 0, z: 520, zone: 'Workshop' });
  L.finds.push({ x: 690, y: 3, z: 380, tier: 1, foot: true }, { x: 640, y: 79, z: 624, tier: 2 });          // just in from the gnawed corner of the door; on the bench behind the synth
  L.pickups.push({ kind: 'health', x: 722, y: 124, z: 614 }, { kind: 'health', x: 527, y: 103.5, z: 486 }, { kind: 'health', x: 820, y: 191, z: 335 });
})();
