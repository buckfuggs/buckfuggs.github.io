// The utility room's furniture and secrets, a part of levels/house.js (its header has the recipe). Real sizes, in cm. Dark, a
// little moon through the back window.
//
//   the furnace        a counterflow gas furnace standing over the duct opening: x 713-767, z 136-206, 112 high, its front to the
//                      north. Its lower door is off (it leans against the east side, under the filter pulled half out of its slot):
//                      walk in under the gas valve, the burners (hot) and the heat exchanger, and drop through the floor into the
//                      duct that runs to the trunk under the hall. Its flue goes up from the top to the ceiling (hot), the water
//                      heater's joining it.
//   the water heater   a tall round tank (stepped), x 658-708, z 156-206, 160 high with its hood: 5 clear between it and the
//                      furnace, 7 to the west and south walls. Behind it a nest; gas pipe, copper pipes, the relief valve's pipe.
//   washer and dryer   side by side on the back wall, 14 out from it (a way along behind them, and a squeeze of 4 between them).
//                      The washer (x 655-723) has its door open, a towel hanging out of the drum to the floor: climb it into the
//                      drum (x 664-714, y 21-71). Behind the dryer (x 727-795) its vent hose has come off the wall: its open end
//                      lies on the floor (x 760), and the wall's vent beside it is open, a dead end at the shut flap with a nest
//                      in it. The hose leads back into the dryer, up the lint chute to the slot on its top where the lint screen has
//                      been pulled out: drop in there, and you come out of the hose.
//   the utility sink   a tub on legs in the north-east corner (x 898-950, rim at 86), a rag over its rim (the way out of it)
//   the shelves        a plywood shelf unit on the east wall, x 924-958, z 62-150, shelves at 12, 54, 96, 138 and 182 (10 clear
//                      under the bottom one): paint cans, cleaning things, bulbs, a tarp. Climb its posts. The breaker panel is on
//                      the wall south of it.
//   the room           a laundry basket in front of the dryer; the mop leaning on the dryer (climb its handle onto the dryer's
//                      top), its bucket beside it with a rag hanging in (the way out of the bucket)
// Secrets:
//   Under the old register  the one register in the house that still has its grille (x 843.5-876.5, z 19.5-38.5): its run was
//                      capped off when the furnace went in. Prised up from beside it, it opens into a dead run of steel duct between
//                      two joists (x 843-877, z 3-69, y -12..-4), steel all round: the cutter does not get in. Tell: one of its four
//                      screws is gone (it lies on the floor by it), and the vinyl at its corners is scratched where it was prised up.
//   In the old fuse box  the old fuse box, left in the east wall over the shelves when the breaker panel went in. From the top
//                      shelf its cover swings off its one screw; behind it a steel box 9 deep (x 960-969, y 183.5-215.5, z 89-111).
//                      Tell: three of the cover's four screws gone, smudges on the wall by it, the dust on the top shelf wiped
//                      away in front of it.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const fr = v => v - Math.floor(v);
  // this part's textures (patterns 11 + their place in L.textures). paint() runs in the renderer, where h2 and fbm are; values stay under 1.
  const tex = t => 11 + L.textures.push(t) - 1;
  T.uPerf = tex({ rep: 3, size: 64, paint: (u, v) => { const du = fr(u * 2) - 0.5, dv = fr(v * 2) - 0.5; return du * du + dv * dv < 0.03 ? 0.22 : 0.78 + 0.14 * fbm(u, v, 2, 2, 171, 2); } });   // the drum's holes
  T.uFoil = tex({ rep: 4, size: 64, paint: u => 0.55 + 0.36 * Math.abs(fr(u * 4) - 0.5) * 2 });                                                          // a foil hose's ribs
  T.uLouver = tex({ rep: 4, size: 64, paint: (u, v) => fr(v * 2) < 0.4 ? 0.18 : 0.80 + 0.12 * fbm(u, v, 2, 2, 173, 2) });                                // slots in a panel
  T.uBasket = tex({ rep: 6, size: 64, paint: (u, v) => { const a = fr(u * 2), b = fr(v * 3); return a > 0.25 && a < 0.75 && b > 0.25 && b < 0.75 ? 0.15 : 0.88; } });   // a woven basket
  T.uGrille = tex({ rep: 3, size: 64, paint: (u, v) => fr(u * 2) < 0.45 ? 0.1 : 0.66 + 0.24 * fbm(u, v, 3, 3, 175, 2) });                                // an old cast register
  T.uPleats = tex({ rep: 2.5, size: 64, paint: u => 0.62 + 0.32 * Math.abs(fr(u) - 0.5) * 2 });                                                          // a pleated filter
  // colors, with their pattern and what the cutter makes of them (1 soft, 2 wood, none: it cannot cut it). All named u..., so as not to clash.
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('uWhite', [0.88, 0.88, 0.85], T.plain); paint('uSteel', [0.76, 0.78, 0.80], T.uPerf); paint('uRubber', [0.26, 0.27, 0.28], T.plain);
  paint('uGlass', [0.28, 0.34, 0.38], T.glass); paint('uTowel', [0.28, 0.50, 0.60], T.weave, 1); paint('uFurnace', [0.70, 0.67, 0.58], T.metal);
  paint('uFurnDark', [0.20, 0.20, 0.21], T.metal); paint('uFlue', [0.64, 0.65, 0.66], T.metal); paint('uHeater', [0.50, 0.60, 0.66], T.metal);
  paint('uCopper', [0.74, 0.46, 0.28], T.metal); paint('uGasPipe', [0.16, 0.16, 0.17], T.metal); paint('uFoam', [0.10, 0.10, 0.11], T.weave, 1);
  paint('uFoil', [0.82, 0.82, 0.80], T.uFoil, 1); paint('uLint', [0.70, 0.68, 0.72], T.weave, 1); paint('uBasket', [0.30, 0.50, 0.74], T.uBasket, 1);
  paint('uBucket', [0.92, 0.74, 0.12], T.plain); paint('uMop', [0.86, 0.84, 0.76], T.weave, 1); paint('uHandle', [0.62, 0.46, 0.28], T.timber, 2);
  paint('uWater', [0.30, 0.32, 0.26], T.glass); paint('uPly', [0.70, 0.56, 0.36], T.wood, 2); paint('uCan', [0.70, 0.71, 0.72], T.metal);
  paint('uSalt', [0.78, 0.72, 0.58], T.weave, 1); paint('uCard', [0.66, 0.50, 0.32], T.plaster, 1); paint('uPanel', [0.58, 0.59, 0.58], T.metal);
  paint('uFuse', [0.40, 0.42, 0.42], T.metal); paint('uIron', [0.24, 0.23, 0.22], T.uGrille); paint('uSink', [0.86, 0.86, 0.82], T.plain);
  paint('uFilter', [0.88, 0.86, 0.80], T.uPleats, 1); paint('uDust', [0.55, 0.54, 0.52], T.plain); paint('uScratch', [0.88, 0.86, 0.80], T.plain);
  paint('uPilot', [0.45, 0.62, 1], T.glow); paint('uLedG', [0.35, 1, 0.45], T.glow); paint('uLabel', [0.92, 0.82, 0.30], T.plain);
  paint('uPaper', [0.92, 0.90, 0.84], T.plain, 1); paint('uRag', [0.70, 0.30, 0.25], T.weave, 1);
  const RED = [0.70, 0.12, 0.10], BLUE = [0.15, 0.30, 0.60], YELLOW = [0.90, 0.75, 0.10];
  // a box of a color of its own (an array) that the cutter takes as soft
  const soft = (x0, y0, z0, x1, y1, z1, rgb) => { const b = box(x0, y0, z0, x1, y1, z1, 'W', rgb); b.cut = 1; return b; };
  // Faces the player can touch are kept on whole or half centimetres: js/core.js's moveEnt puts him exactly against a face, and on
  // a value a float cannot hold (1.8, 11.6) he can end up a hair inside it, and is then lifted onto its top.
  const half = v => Math.round(v * 2) / 2;
  // a round thing standing up, stepped: n slabs side by side along x, each as deep as the circle is there (none overlaps another)
  const drum = (cx, cz, r, y0, y1, n, mat, color) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = half(cx - r + 2 * r * i / n), b = half(cx - r + 2 * r * (i + 1) / n), m = (a + b) / 2 - cx, h = half(Math.sqrt(Math.max(r * r - m * m, 0)));
      if (b > a && h > 0) out.push(box(a, y0, cz - h, b, y1, cz + h, mat, color));
    }
    return out;
  };
  // a hollow box with an open top: a floor t thick and four walls
  const tub = (x0, y0, z0, x1, y1, z1, t, mat, color) => {
    box(x0, y0, z0, x1, y0 + t, z1, mat, color);
    box(x0, y0 + t, z0, x1, y1, z0 + t, mat, color); box(x0, y0 + t, z1 - t, x1, y1, z1, mat, color);
    box(x0, y0 + t, z0 + t, x0 + t, y1, z1 - t, mat, color); box(x1 - t, y0 + t, z0 + t, x1, y1, z1 - t, mat, color);
  };
  // a paint can: the label, the metal band and lid on top
  const can = (cx, cz, y, r, h, label) => { drum(cx, cz, r, y, y + h - 2, 3, 'S', label); drum(cx, cz, r, y + h - 2, y + h, 3, 'S', 'uCan'); };
  const Z = (name, x0, y0, z0, x1, y1, z1) => ({ name, x0, y0, z0, x1, y1, z1 });

  // ================= the furnace, over the duct opening (x 726-754, z 156-186) =================
  box(713, 58, 136, 767, 112, 206, 'S', 'uFurnace');                                              // the upper half: blower and controls, shut
  box(713, 0, 136, 714, 58, 206, 'S', 'uFurnace'); box(766, 0, 136, 767, 58, 206, 'S', 'uFurnace'); box(714, 0, 205, 766, 58, 206, 'S', 'uFurnace');   // the lower half's sides and back
  box(720, 55, 136, 724, 58, 137, 'S', 'uFurnace'); box(756, 55, 136, 760, 58, 137, 'S', 'uFurnace');      // the tabs the lower door hangs on
  // on its front: the upper door's outline, louvers, a label, the window onto the control board with its light
  box(715, 60, 135.8, 765, 60.4, 136, 'D', 'uFurnDark'); box(715, 109.6, 135.8, 765, 110, 136, 'D', 'uFurnDark');
  box(715, 60.4, 135.8, 715.4, 109.6, 136, 'D', 'uFurnDark'); box(764.6, 60.4, 135.8, 765, 109.6, 136, 'D', 'uFurnDark');
  box(722, 72, 135.8, 758, 96, 136, 'D', 'uFurnace', T.uLouver); box(740, 100, 135.8, 756, 106, 136, 'D', 'uPaper');
  box(724, 62, 135.8, 732, 67, 136, 'D', 'uFurnDark'); box(727, 63.5, 135.6, 728.5, 65, 135.8, 'D', 'uLedG');
  box(716, 112, 139, 764, 112.2, 170, 'D', 'uFurnDark', T.uLouver);                              // the return grille on top
  // inside the lower half: the gas valve, the manifold, four burners (hot) firing into the heat exchanger's four cells, the pilot
  box(714, 33, 138, 722, 45, 148, 'S', 'uFurnDark'); box(716, 45, 141, 720, 47, 145, 'D', RED);
  box(722, 35, 139, 762, 38, 141, 'S', 'uGasPipe');
  for (const cx of [724, 734, 746, 756]) box(cx - 1.5, 34.5, 141, cx + 1.5, 37.5, 160, 'H', 'uFurnDark');
  for (const [x0, x1] of [[721, 727], [731, 737], [743, 749], [753, 759]]) box(x0, 32, 160, x1, 58, 202, 'S', 'uFlue');
  box(726.5, 36, 152, 727.5, 37, 153, 'D', 'uPilot');
  box(716, 0, 190, 724, 0.6, 199, 'D', 'uDust'); box(758, 0, 140, 764, 0.5, 150, 'D', 'uDust');
  // the flue, from the top to the ceiling: its collars, the pipe (round, stepped), hot
  box(747, 112, 174, 761, 115, 188, 'S', 'uFlue'); box(745, 238, 172, 763, 240, 190, 'S', 'uFlue');
  box(749, 115, 178, 759, 238, 184, 'H', 'uFlue'); box(750.5, 115, 176, 757.5, 238, 178, 'H', 'uFlue'); box(750.5, 115, 184, 757.5, 238, 186, 'H', 'uFlue');
  // the lower door, leaning against the east side; over it the filter, pulled half out of its slot
  box(767, 0, 142, 768.5, 56, 200, 'S', 'uFurnace'); box(768.5, 10, 150, 768.7, 40, 192, 'D', 'uFurnace', T.uLouver);
  box(767, 104, 142, 789, 106.5, 200, 'W', 'uFilter'); box(767, 103.6, 140, 767.2, 107, 202, 'D', 'uFurnDark');
  // the gas line from the plumbing chase: to the furnace's valve, a branch to the water heater's, a shutoff with its yellow handle
  box(651, 37, 146, 713, 40, 149, 'S', 'uGasPipe'); box(665.5, 37, 149, 668.5, 40, 152, 'S', 'uGasPipe'); box(690, 40, 145.5, 696, 41, 149.5, 'D', YELLOW);
  box(653, 20, 146, 656, 37, 149, 'S', 'uGasPipe');                                                // its drip leg (17 over the floor: a way under)

  // ================= the water heater, west of the furnace =================
  const WX = 683, WZ = 181;
  drum(WX, WZ, 23.5, 0, 6, 7, 'S', 'uFurnDark'); drum(WX, WZ, 25, 6, 148, 7, 'S', 'uHeater'); drum(WX, WZ, 23, 148, 152, 7, 'S', 'uHeater');
  box(675, 152, 173, 691, 158, 189, 'S', 'uFlue'); box(677, 158, 175, 689, 160, 187, 'S', 'uFlue');              // the draft hood
  box(679, 160, 177, 687, 204, 185, 'H', 'uFlue'); box(687, 196, 177, 749, 204, 185, 'H', 'uFlue');              // its flue, over into the furnace's
  box(668.5, 152, 166.5, 671.5, 214, 169.5, 'S', 'uCopper'); box(651, 211, 166.5, 668.5, 214, 169.5, 'S', 'uCopper');   // cold in, from the chase
  box(668.5, 152, 192.5, 671.5, 156, 195.5, 'S', 'uCopper');                                     // hot out, in black foam to the chase
  box(667.5, 156, 191.5, 672.5, 216, 196.5, 'W', 'uFoam'); box(651, 211, 191.5, 667.5, 216, 196.5, 'W', 'uFoam');
  box(662, 26, 152, 672, 40, 160, 'S', 'uFurnDark'); box(665, 40, 154, 669, 42, 158, 'D', RED);    // the gas control, its knob
  box(678, 8, 155.6, 688, 18, 156, 'D', 'uFurnDark'); box(681.5, 11, 155.4, 684.5, 13, 155.6, 'D', 'uPilot');     // the burner cover, its sight glass
  box(681, 8, 153.5, 685, 12, 156, 'S', 'uCopper');                                              // the drain valve
  box(687, 60, 156.8, 693, 80, 157, 'D', 'uLabel');                                               // the yellow label
  box(694.5, 128, 157, 699.5, 134, 160.5, 'S', 'uCopper'); box(695.5, 14, 157.5, 698.5, 128, 160.5, 'S', 'uCopper');     // the relief valve and its pipe down
  box(698, 6, 160.3, 700, 60, 160.5, 'D', [0.45, 0.28, 0.16]);                                    // a rust streak

  // ================= the washer, on the back wall in the corner, its door open =================
  // the drum (x 664-714, y 21-71, z 20-76) in its stainless liner, the corners filled in to round it; the cabinet round that
  box(662, 19, 18, 716, 21, 76, 'S', 'uSteel'); box(662, 71, 18, 716, 73, 76, 'S', 'uSteel');
  box(662, 21, 18, 664, 71, 76, 'S', 'uSteel'); box(714, 21, 18, 716, 71, 76, 'S', 'uSteel'); box(664, 21, 18, 714, 71, 20, 'S', 'uSteel');
  for (const [xa, xb, ya, yb] of [[664, 672, 21, 25], [664, 668, 25, 29], [706, 714, 21, 25], [710, 714, 25, 29], [664, 672, 67, 71], [664, 668, 63, 67], [706, 714, 67, 71], [710, 714, 63, 67]])
    box(xa, ya, 20, xb, yb, 76, 'S', 'uSteel');
  box(655, 0, 14, 723, 19, 82, 'S', 'uWhite'); box(655, 73, 14, 723, 98, 82, 'S', 'uWhite');
  box(655, 19, 14, 662, 73, 82, 'S', 'uWhite'); box(716, 19, 14, 723, 73, 82, 'S', 'uWhite'); box(662, 19, 14, 716, 73, 18, 'S', 'uWhite');
  box(662, 19, 76, 716, 29, 82, 'S', 'uWhite'); box(662, 61, 76, 716, 73, 82, 'S', 'uWhite');      // the front, round the door's opening (x 673-705, y 29-61)
  box(662, 29, 76, 673, 61, 82, 'S', 'uWhite'); box(705, 29, 76, 716, 61, 82, 'S', 'uWhite');
  box(671, 27, 82, 707, 29, 82.3, 'D', 'uRubber'); box(671, 61, 82, 707, 63, 82.3, 'D', 'uRubber'); box(671, 29, 82, 673, 61, 82.3, 'D', 'uRubber'); box(705, 29, 82, 707, 61, 82.3, 'D', 'uRubber');
  box(655, 9, 82, 723, 9.4, 82.2, 'D', 'uRubber');                                                // the kick panel's seam
  box(658, 86, 82, 678, 95, 84, 'S', 'uWhite'); box(664, 88, 84, 672, 89, 84.4, 'D', 'uRubber');   // the soap drawer, pulled out a little
  box(682, 88, 82, 696, 93, 82.2, 'D', 'uFurnDark'); box(700, 88, 82, 708, 94, 84, 'S', 'uWhite'); box(697, 90, 82, 698, 91, 82.3, 'D', 'uLedG');   // display, dial, light
  // the door, open on its hinge at the west side: a ring and its glass
  box(664, 25, 82, 670, 33, 122, 'S', 'uWhite'); box(664, 57, 82, 670, 65, 122, 'S', 'uWhite');
  box(664, 33, 82, 670, 57, 90, 'S', 'uWhite'); box(664, 33, 114, 670, 57, 122, 'S', 'uWhite'); box(665, 33, 90, 669, 57, 114, 'S', 'uGlass');
  // a towel half out of the drum: over the lip, down the inside onto the drum's floor, down the front to the floor (climb it), heaped there
  box(682, 29, 76, 698, 29.5, 82, 'W', 'uTowel'); box(682, 21, 75, 698, 29.5, 76, 'W', 'uTowel'); box(682, 21, 64, 698, 21.5, 75, 'W', 'uTowel');
  box(682, 0, 82, 698, 29.5, 83, 'W', 'uTowel'); box(680, 0, 83, 700, 2, 90, 'W', 'uTowel');
  soft(692, 21, 30, 700, 22.5, 42, [0.92, 0.92, 0.90]);                                           // a sock left in the drum
  // its water: the valves in a box on the chase wall, the hoses down onto the washer and over its back; the drain hose
  box(651, 104, 22, 653.5, 126, 44, 'S', 'uSink');
  box(653.5, 116, 25, 656.5, 119, 28, 'S', RED); box(653.5, 116, 32, 656.5, 119, 35, 'S', BLUE);
  for (const [z, x] of [[25.5, 657], [32.5, 661]]) {
    box(654, 98, z, 656, 116, z + 2, 'W', 'uRubber'); box(656, 98, z, x + 2, 100, z + 2, 'W', 'uRubber');
    box(x, 98, 14, x + 2, 100, z, 'W', 'uRubber'); box(x, 82, 12, x + 2, 100, 14, 'W', 'uRubber');
  }
  box(651.5, 98, 38, 653.5, 104, 40, 'W', 'uRubber'); box(653.5, 98, 38, 668, 99.5, 40, 'W', 'uRubber');
  box(700, 98, 60, 706, 114, 65, 'S', [0.80, 0.22, 0.50]); box(699, 114, 61, 706, 118, 64, 'S', 'uWhite');      // a stain spray on the top

  // ================= the dryer, beside it =================
  // the cabinet, solid but for the lint chute (x 761-791, z 22-26.5, from the slot in the top down to the floor of the cabinet at 1)
  // and the exhaust (x 776-786, y 1-11.5) from the chute's foot out through the back. Walk into the controls over the slot, and in you go.
  box(727, 0, 14, 795, 1, 82, 'S', 'uWhite'); box(727, 1, 26.5, 795, 98, 82, 'S', 'uWhite');
  box(727, 11.5, 14, 795, 98, 22, 'S', 'uWhite'); box(727, 1, 14, 776, 11.5, 22, 'S', 'uWhite'); box(786, 1, 14, 795, 11.5, 22, 'S', 'uWhite');
  box(727, 1, 22, 761, 98, 26.5, 'S', 'uWhite'); box(791, 1, 22, 795, 98, 26.5, 'S', 'uWhite');
  box(763, 1, 22.2, 789, 2.2, 26.3, 'D', 'uLint'); box(777, 1, 15, 785, 1.8, 21, 'D', 'uLint');   // lint in the chute and the exhaust
  box(727, 98, 14, 795, 112, 22, 'S', 'uWhite');                                                  // the controls at the back of the top (the dials clear of the slot)
  box(732, 103, 22, 738, 109, 23.5, 'S', 'uWhite'); box(744, 103, 22, 750, 109, 23.5, 'S', 'uWhite'); box(764, 104, 22, 788, 108, 22.2, 'D', 'uFurnDark');
  box(764, 98, 34, 790, 99, 38, 'S', 'uSteel'); box(766, 99, 34.4, 788, 99.4, 37.6, 'D', 'uLint');      // the lint screen, pulled out, furred with lint
  box(744, 38, 82, 778, 72, 84, 'S', 'uWhite'); box(750, 44, 84, 772, 66, 84.2, 'D', 'uGlass'); box(774, 52, 84, 776, 58, 85.5, 'S', 'uRubber');   // its door
  box(778, 98, 60, 792, 104, 76, 'W', 'uCard'); soft(731, 98, 44, 739, 99.5, 56, [0.92, 0.92, 0.90]);   // dryer sheets, the sock's pair
  // the outlet on its back, and the vent hose still on it (inside x 760-786.5, y 1-11.5, z 1.5-12.5): along the wall to the west,
  // its far end come off the wall's vent
  box(775.5, 0, 13, 786.5, 1, 14, 'S', 'uSteel'); box(775.5, 11.5, 13, 786.5, 12, 14, 'S', 'uSteel');
  box(775.5, 1, 13, 776, 11.5, 14, 'S', 'uSteel'); box(786, 1, 13, 786.5, 11.5, 14, 'S', 'uSteel');
  box(760, 0, 1, 787, 1, 13, 'W', 'uFoil'); box(760, 11.5, 1, 787, 12, 13, 'W', 'uFoil');
  box(760, 1, 1, 787, 11.5, 1.5, 'W', 'uFoil'); box(786.5, 1, 1.5, 787, 11.5, 12.5, 'W', 'uFoil');
  box(760, 1, 12.5, 776, 11.5, 13, 'W', 'uFoil'); box(786, 1, 12.5, 787, 11.5, 13, 'W', 'uFoil');
  // the wall's vent: a sheet-metal collar (inside x 740.5-751.5, y 1.5-11.5) through the drywall and the insulation to the flap, shut,
  // at the outer layer
  L.cutOut([740, 1, -12, 752, 12, 0.01], b => b.color === C.wallUtil || b.color === C.pink);
  box(740, 1, -12, 752, 1.5, 0, 'S', 'uSteel'); box(740, 11.5, -12, 752, 12, 0, 'S', 'uSteel');
  box(740, 1.5, -12, 740.5, 11.5, 0, 'S', 'uSteel'); box(751.5, 1.5, -12, 752, 11.5, 0, 'S', 'uSteel');
  box(740.5, 1.5, -12, 751.5, 11.5, -11.5, 'S', 'uFurnDark');
  box(738.5, 0, 0, 740, 13.5, 0.5, 'S', 'uSteel'); box(752, 0, 0, 753.5, 13.5, 0.5, 'S', 'uSteel'); box(740, 12, 0, 752, 13.5, 0.5, 'S', 'uSteel');
  box(742, 1.5, -3, 750, 2.2, 0, 'D', 'uLint'); box(744, 0, 2, 757, 0.8, 9, 'D', 'uLint'); box(789, 0, 3, 794, 0.6, 10, 'D', 'uLint');

  // ================= the laundry basket, in front of the dryer =================
  tub(735, 0, 88, 777, 28, 116, 1, 'W', 'uBasket');
  soft(736, 1, 89, 760, 10, 115, [0.70, 0.22, 0.20]); soft(760, 1, 89, 776, 7, 108, [0.85, 0.85, 0.80]); soft(740, 10, 93, 758, 15, 111, [0.20, 0.30, 0.55]);
  soft(769, 28, 113, 774, 29, 117.5, [0.30, 0.30, 0.32]); soft(769, 20, 116, 774, 28, 117.5, [0.30, 0.30, 0.32]);      // a sock over the rim

  // ================= the mop, leaning on the dryer (climb its handle onto the dryer), and its bucket =================
  box(795.5, 0, 52, 808, 5, 67, 'W', 'uMop'); box(795.5, 5, 58, 798.5, 120, 61, 'W', 'uHandle');
  tub(810, 0, 40, 840, 28, 64, 1, 'S', 'uBucket');
  box(811, 1, 41, 839, 14, 63, 'D', 'uWater');
  box(810, 28, 40, 840, 38, 47, 'S', [0.35, 0.36, 0.38]);                                        // the wringer, on the rim
  box(818, 1, 62, 828, 28, 63, 'W', 'uRag'); box(818, 28, 62, 828, 28.5, 65, 'W', 'uRag'); box(818, 20, 64, 828, 28, 65, 'W', 'uRag');   // a rag over the rim (the way out)

  // ================= the utility sink, in the corner =================
  for (const x of [899, 945]) for (const z of [5, 53]) box(x, 0, z, x + 4, 56, z + 4, 'S', 'uSink');
  tub(898, 56, 4, 950, 86, 58, 1.5, 'S', 'uSink');
  box(922, 86, 4, 926, 100, 8, 'S', 'uSteel'); box(922, 98, 8, 926, 101, 20, 'S', 'uSteel'); box(922, 94, 17, 926, 98, 20, 'S', 'uSteel');      // the faucet
  box(918, 92, 4.5, 922, 95, 7.5, 'S', RED); box(926, 92, 4.5, 930, 95, 7.5, 'S', BLUE);
  box(918.5, 60, 0, 920.5, 86, 2, 'S', 'uSteel'); box(927.5, 60, 0, 929.5, 86, 2, 'S', 'uSteel');      // its supply lines out of the wall
  box(922, 40, 29, 926, 56, 33, 'S', 'uSink'); box(922, 36, 0, 926, 40, 33, 'S', 'uSink');             // the drain and its trap, into the wall
  // in the tub: a scrub brush, the soap, and a rag over the front rim, hanging in (the way back out)
  box(930, 57.5, 20, 944, 61, 26, 'W', [0.55, 0.38, 0.20]).cut = 2; box(931, 57.5, 21, 943, 57.9, 25, 'D', [0.85, 0.80, 0.60]);
  box(905, 57.5, 10, 911, 59, 14, 'S', [0.86, 0.82, 0.70]);
  box(915, 57.5, 55, 930, 86, 56.5, 'W', 'uRag'); box(915, 86, 55, 930, 86.5, 58.5, 'W', 'uRag'); box(915, 70, 58, 930, 86, 58.5, 'W', 'uRag');

  // ================= the shelves on the east wall =================
  for (const x of [924, 954]) for (const z of [62, 146]) box(x, 0, z, x + 4, 182, z + 4, 'W', 'uPly');
  for (const y of [10, 52, 94, 136, 180]) box(924, y, 66, 958, y + 2, 146, 'W', 'uPly');
  // the bottom shelf (12): two gallons of paint, a sack of salt
  can(940, 76, 12, 8.5, 19, [0.75, 0.20, 0.15]); can(940, 95, 12, 8.5, 19, [0.92, 0.88, 0.80]);
  box(940, 12, 84.4, 940.6, 30, 84.6, 'D', [0.75, 0.20, 0.15]);                                    // a drip down the side
  box(927, 12, 108, 955, 24, 140, 'W', 'uSalt');
  // 54: quarts of paint (one on another), the brushes in a can, a roller in its tray
  can(934, 74, 54, 5.5, 12, [0.20, 0.40, 0.70]); can(934, 87, 54, 5.5, 12, [0.30, 0.55, 0.30]); can(947, 80, 54, 5.5, 12, [0.92, 0.88, 0.80]);
  can(947, 80, 66, 5.5, 12, [0.75, 0.20, 0.15]); can(934, 128, 54, 5, 12, [0.55, 0.55, 0.56]);
  for (const [x, z] of [[932, 126], [935, 129], [931, 131]]) box(x, 66, z, x + 1.5, 76, z + 1.5, 'W', 'uHandle');
  box(940, 54, 104, 956, 56, 142, 'S', [0.30, 0.30, 0.32]); box(942, 56, 116, 954, 60, 120, 'W', 'uMop');
  // 96: cleaning things: bleach, detergent, two spray bottles, sponges, rags
  box(928, 96, 70, 944, 122, 80, 'S', 'uSink'); box(931, 122, 73, 935, 125, 77, 'S', BLUE);
  box(928, 96, 84, 946, 120, 98, 'S', [0.92, 0.44, 0.10]); box(930, 120, 86, 935, 123, 91, 'S', [0.92, 0.44, 0.10]);
  for (const z of [102, 110]) { box(930, 96, z, 936, 116, z + 5, 'S', [0.20, 0.45, 0.75]); box(929, 116, z + 1, 936, 121, z + 4, 'S', 'uWhite'); }
  soft(928, 96, 120, 948, 102, 132, [0.95, 0.80, 0.20]); box(928, 96, 134, 952, 104, 145, 'W', 'uRag');
  // 138: bulbs, tape, an extension cord (the heart lies past them)
  box(928, 138, 70, 942, 150, 80, 'W', 'uCard'); box(928, 138, 81, 942, 146, 90, 'W', 'uCard');
  drum(950, 76, 5, 138, 143, 3, 'S', [0.60, 0.60, 0.62]); soft(928, 138, 96, 950, 142, 116, [0.85, 0.55, 0.10]);
  // the top (182): a can of nails, a folded tarp; in front of the fuse box the dust is wiped away (see below)
  drum(936, 74, 6, 182, 196, 3, 'S', [0.30, 0.45, 0.32]); soft(926, 182, 124, 956, 186, 146, [0.20, 0.35, 0.60]);

  // ================= the breaker panel, on the east wall by the door =================
  box(950, 100, 160, 960, 176, 196, 'S', 'uPanel'); box(953, 176, 176, 957, 240, 180, 'S', 'uPanel');
  box(949.8, 102, 162, 950, 174, 162.4, 'D', 'uFurnDark'); box(949.8, 102, 193.6, 950, 174, 194, 'D', 'uFurnDark');
  box(948.5, 136, 189, 950, 142, 191, 'S', 'uFurnDark'); box(949.8, 150, 168, 950, 160, 184, 'D', 'uPaper');

  // ================= what the game needs to know =================
  const zones = [];
  L.secrets = L.secrets || []; L.movers = L.movers || [];

  // ---- secret: under the old register. A dead run of steel duct between the joists at 840 and 880, its grille still on ----
  {
    L.cutOut([845, -3, 21, 875, 0.01, 37], b => b.color === C.vinyl || b.color === C.subfloor);
    box(845, -3, 21, 875, 0, 22, 'S', 'uFlue'); box(845, -3, 36, 875, 0, 37, 'S', 'uFlue');      // the boot, a lining through the floor
    box(845, -3, 22, 846, 0, 36, 'S', 'uFlue'); box(874, -3, 22, 875, 0, 36, 'S', 'uFlue');
    box(842, -13, 2, 878, -12, 70, 'S', 'uFlue');                                                 // the duct: bottom, sides, capped ends, top (the opening x 846-874, z 22-36)
    box(842, -12, 2, 843, -4, 70, 'S', 'uFlue'); box(877, -12, 2, 878, -4, 70, 'S', 'uFlue');
    box(843, -12, 2, 877, -4, 3, 'S', 'uFlue'); box(843, -12, 69, 877, -4, 70, 'S', 'uFlue');
    box(842, -4, 2, 878, -3, 22, 'S', 'uFlue'); box(842, -4, 36, 878, -3, 70, 'S', 'uFlue');
    box(842, -4, 22, 846, -3, 36, 'S', 'uFlue'); box(874, -4, 22, 878, -3, 36, 'S', 'uFlue');
    // what was put there: a dented lunch tin, a canvas bag
    box(848, -12, 56, 862, -6, 66, 'S', [0.30, 0.42, 0.50]); box(853, -6, 60.5, 857, -5.4, 61.5, 'D', 'uFurnDark');
    box(864, -12, 58, 872, -10, 66, 'W', [0.55, 0.50, 0.36]).cut = 1;
    box(846, -12, 8, 874, -11.7, 18, 'D', 'uDust');
    // the grille (cast, heavier than the house's others) and its three screws; the fourth lies on the floor by it
    const grille = box(843.5, 0, 19.5, 876.5, 0.5, 38.5, 'S', 'uIron');
    const screws = [[844.5, 20.5], [874.5, 20.5], [874.5, 36.5]].map(([x, z]) => box(x, 0.5, z, x + 1, 0.75, z + 1, 'S', 'uCan'));
    L.moving('the old grille', [grille].concat(screws));
    box(881, 0, 43, 883.5, 0.5, 43.5, 'S', 'uCan');
    for (const [x, z, w, d] of [[842.2, 19.6, 1.3, 0.5], [842.6, 37.6, 0.9, 0.5], [876.5, 20.2, 1.1, 0.5], [876.5, 37.2, 0.9, 0.6], [841.6, 21, 0.5, 1.2]]) box(x, 0, z, x + w, 0.04, z + d, 'D', 'uScratch');
    L.movers.push({ name: 'the old grille', verb: 'lift', sound: 'prise', text: 'The grille comes up, screws and all.', secret: 'Under the old register',
      parts: [{ boxes: [grille].concat(screws), steps: [[0, 0.75, 0, 0.3], [0, 0, 21, 0.55], [0, -0.75, 0, 0.2]] }],
      check: { use: [882, 0, 29, -90, -35], enter: [882, 0, 29, -90], frames: 40 } });
    const s = [843, -12, 3, 877, -4, 69];
    L.secrets.push({ name: 'Under the old register', box: s, loot: [{ kind: 'health', x: 852, y: -9, z: 44 }, { kind: 'ammo', x: 862, y: -9, z: 44 }, { kind: 'poison', x: 870, y: -9, z: 52 }] });
    zones.push(Z('Under the old register', ...s));
  }

  // ---- secret: in the old fuse box, in the east wall's empty bay (z 82-118) over the top shelf ----
  {
    L.cutOut([959.99, 182.5, 88, 962.01, 216.5, 112], b => b.color === C.wallUtil);
    box(960, 182.5, 88, 970, 183.5, 112, 'S', 'uFuse'); box(960, 215.5, 88, 970, 216.5, 112, 'S', 'uFuse');     // its steel box
    box(960, 183.5, 88, 970, 215.5, 89, 'S', 'uFuse'); box(960, 183.5, 111, 970, 215.5, 112, 'S', 'uFuse'); box(969, 183.5, 89, 970, 215.5, 111, 'S', 'uFuse');
    for (const y of [196, 204]) for (const z of [93, 103]) box(968, y, z, 969, y + 4, z + 4, 'S', 'uFurnDark');      // the fuse sockets, empty
    box(964, 209, 99, 964.5, 215.5, 99.5, 'D', 'uGasPipe'); box(965.5, 209, 101, 966, 215.5, 101.5, 'D', RED);      // its wires, cut
    box(963, 183.5, 103, 968, 186.5, 110, 'S', [0.55, 0.20, 0.15]); box(963.5, 186.5, 104, 967.5, 186.6, 109, 'D', 'uLabel');   // a tobacco tin
    box(958, 217, 97, 960, 240, 101, 'S', 'uPanel');                                                // the dead conduit above it
    // the cover: a plate with a pull, its one screw (top left), the holes of the other three
    const plate = box(958.5, 182, 87.5, 960, 217, 112.5, 'S', 'uPanel'), pull = box(957.5, 197, 97.5, 958.5, 202, 102.5, 'S', 'uFurnDark');
    const screw = box(958.25, 214.5, 88.5, 958.5, 215.5, 89.5, 'S', 'uCan');
    const holes = [[183, 88.5], [183, 110.5], [214.5, 110.5]].map(([y, z]) => box(958.375, y, z, 958.5, y + 1, z + 1, 'S', [0.06, 0.06, 0.06]));
    const cover = [plate, pull, screw].concat(holes);
    L.moving('the fuse box cover', cover);
    box(959.8, 195, 113.2, 960, 204, 116, 'D', [0.42, 0.40, 0.36]); box(959.8, 186, 84.5, 960, 191, 87, 'D', [0.42, 0.40, 0.36]);   // smudges
    box(926, 182, 66, 958, 182.05, 92, 'D', 'uDust'); box(926, 182, 108, 958, 182.05, 124, 'D', 'uDust');                     // dust, wiped away between
    L.movers.push({ name: 'the fuse box cover', verb: 'pull', sound: 'prise', text: 'The cover swings away on its last screw.', secret: 'In the old fuse box',
      parts: [{ boxes: cover, steps: [[-1.5, 0, 0, 0.25], [0, 0, -27, 0.75]] }],
      check: { use: [951, 182, 100, 90, 10], enter: [951, 182, 100, 90], frames: 45 } });
    const s = [960, 183.5, 89, 969, 215.5, 111];
    L.secrets.push({ name: 'In the old fuse box', box: s, loot: [{ kind: 'health', x: 964, y: 186.5, z: 93 }, { kind: 'ammo', x: 965, y: 186.5, z: 99 }, { kind: 'poison', x: 965.5, y: 189.6, z: 106.5 }] });
    zones.push(Z('In the old fuse box', ...s));
  }

  // names of places, the particular ones first
  zones.push(Z('In the dryer vent', 740, 0, -12, 752, 12, 0), Z('In the dryer vent', 760, 0, 1, 787, 12, 13), Z('In the dryer', 727, 0, 13, 795, 112, 82),
    Z('In the washer', 655, 0, 14, 723, 98, 82), Z('In the furnace', 713, 0, 136, 767, 112, 206), Z('Behind the water heater', 651, 0, 150, 713, 160, 213),
    Z('Behind the washer and dryer', 651, 0, 0, 795, 98, 14), Z('In the laundry basket', 735, 0, 88, 777, 30, 116), Z('In the mop bucket', 810, 0, 40, 840, 40, 64),
    Z('In the sink', 898, 56, 4, 950, 90, 58), Z('Under the shelves', 924, 0, 62, 958, 10, 150), Z('On the shelves', 924, 10, 62, 960, 240, 150));
  L.zones.unshift(...zones);
  L.nests.push({ x: 746, y: 1.5, z: -6, zone: 'In the dryer vent' }, { x: 658, y: 0, z: 205, zone: 'Behind the water heater' });
  L.vents.push({ x: 776, y: 1, z: 24, zone: 'In the dryer' }, { x: 941, y: 0, z: 106, zone: 'Under the shelves' });
  L.finds.push({ x: 718, y: 3, z: 196, tier: 3, foot: true }, { x: 655, y: 3, z: 176, tier: 2, foot: true }, { x: 745, y: 101, z: 60, tier: 3 });     // in the furnace, behind the water heater, on the dryer
  L.pickups.push({ kind: 'health', x: 690, y: 24, z: 48 }, { kind: 'health', x: 945, y: 141, z: 132 });                                              // in the washer's drum, on the shelves
  L.keep.push([714, 0, 118, 766, 24, 135.5],                  // in front of the furnace's open lower half
    [739, 0, 0.6, 760, 12, 13.5],                              // in front of the wall's vent and the hose's open end
    [708.2, 0, 160, 712.8, 8, 200], [651.2, 0, 148, 657.8, 8, 206],      // the ways behind the water heater
    [846, 1, 22, 874, 12, 36],                                 // over the old register
    [938, 182.5, 86, 958, 194, 114]);                          // on the top shelf, in front of the fuse box
  L.plan.rooms.utility.note = 'Dark, a little moon through the back window. Furnished (levels/house-utility.js): furnace over the duct opening, water heater, washer and dryer, sink, shelves, two secrets.';
})();
