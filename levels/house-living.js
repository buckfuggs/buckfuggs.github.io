// The living room's furniture, a part of levels/house.js (its header has the recipe). Real sizes, in cm: the upright piano on the
// west wall with its bench, a sofa on the east wall, a coffee table on a rug, a bookshelf by the archway, an armchair by the lamp.
//
// The piano stands 16 off the west wall: x 16-94, z 320-470, the case 128 high, the lid on top at 131-133. It is built to be got into:
//   under it      on casters: 8 clear under its bottom board, open on every side
//   behind it     the gap to the wall; the mouse hole into the west wall (z 370-378) opens there
//   lower case    x 26-68, y 12-62, under the keybed: in through the slot of the missing middle pedal (z 390-400, y 12-24) or the
//                 gnawed hole in the bottom board (x 58-66, z 338-348). Pedal levers and rods, a nest of shredded paper.
//   strings       the iron plate and the strings at the back. Where bass strings have snapped (z 421-434) a crack in the soundboard
//                 behind them (z 424-431, y 18-52) goes through to the back of the piano.
//   string shaft  between the strings and the hammers (x 32.6-37.5), from the bottom board up to the lid. The treble (z 330-380)
//                 has no dampers, so there it is open all the way.
//   the action    hammers, rails and brackets; in front of it a shaft over the backs of the keys (x 58-72), which the keyboard
//                 leads into under the fallboard
//   the top       the front half of the lid is folded back: open over x 46-72. A metronome and a photo stand on the lid.
// The keys (52 white, their tops at y 68.5, 36 black at 70.5) are listed in L.piano for js/piano.js, which plays them when walked on.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const fr = v => v - Math.floor(v);
  // this part's textures (patterns 11 + their place in L.textures). paint() runs in the renderer, where h2 and fbm are; values stay under 1.
  const tex = t => 11 + L.textures.push(t) - 1;
  T.wires = tex({ rep: 10, size: 128, paint: u => { const s = fr(u * 7); return s < 0.3 ? 0.95 - s : 0.16 + 0.06 * h2(Math.floor(u * 7), 0, 131); } });       // strings, upright
  T.pins = tex({ rep: 8, size: 128, paint: (u, v) => {                                                                                                         // tuning pins in staggered rows
    const du = fr(u * 4) - 0.5, dv = fr(v * 4 + 0.5 * (Math.floor(u * 4) & 1)) - 0.5, r = du * du + dv * dv;
    return r < 0.05 ? 0.98 : r < 0.09 ? 0.4 : 0.7 + 0.12 * fbm(u, v, 4, 4, 133, 2); } });
  T.slats = tex({ rep: 14.773, size: 128, paint: (u, v) => fr(u * 10) < 0.16 ? 0.32 : 0.76 + 0.18 * fbm(u, v, 10, 2, 137, 2) });                           // one part per key, across a face (x faces: along z)
  T.rows = tex({ rep: 14.773, size: 128, paint: (u, v) => fr(v * 10) < 0.5 ? 0.22 : 0.84 + 0.1 * fbm(u, v, 2, 10, 139, 2) });                              // the same, on a level face (along z): the hammer shanks
  T.rug = tex({ rep: 128, size: 256, paint: (u, v, x, y) => {                                                                                                  // one whole rug a copy: border bands, a medallion
    const d = Math.min(u, 1 - u, v, 1 - v), m = Math.abs(u - 0.5) + Math.abs(v - 0.5), n = 0.86 + 0.14 * fbm(u, v, 16, 16, 141, 3) + 0.05 * (h2(x, y, 143) - 0.5);
    const gold = [0.80, 0.62, 0.30], navy = [0.16, 0.20, 0.38], red = [0.56, 0.13, 0.10];
    const c = d < 0.03 ? [0.86, 0.80, 0.66] : d < 0.09 ? (fr(d * 50) < 0.5 ? gold : navy) : d < 0.11 ? gold : m < 0.07 ? gold : m < 0.17 ? navy : m > 0.31 && m < 0.35 ? gold : red;
    return [c[0] * n, c[1] * n, c[2] * n]; } });
  // colors, with their pattern and what the cutter makes of them (1 soft, 2 wood, none: it cannot cut it)
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('pianoCase', [0.32, 0.17, 0.10], T.wood, 2); paint('pianoWood', [0.66, 0.52, 0.34], T.beam, 2); paint('spruce', [0.86, 0.72, 0.48], T.timber, 2);
  paint('maple', [0.80, 0.68, 0.48], T.wood, 2); paint('iron', [0.74, 0.58, 0.26], T.metal); paint('steelWire', [0.82, 0.82, 0.80], T.wires);
  paint('copperWire', [0.80, 0.52, 0.30], T.wires); paint('ivory', [0.94, 0.92, 0.86], 0, 2); paint('ebony', [0.09, 0.08, 0.08], 0, 2);
  paint('felt', [0.90, 0.88, 0.80], T.plaster, 1); paint('redFelt', [0.58, 0.12, 0.13], T.weave, 1); paint('paper', [0.93, 0.91, 0.84], 0, 1);
  paint('walnut', [0.42, 0.27, 0.16], T.wood, 2); paint('leather', [0.24, 0.10, 0.07], T.weave, 1); paint('sofa', [0.38, 0.44, 0.30], T.weave, 1);
  paint('chair', [0.62, 0.36, 0.22], T.weave, 1); paint('rug', [0.95, 0.92, 0.90], T.rug, 1); paint('dust', [0.55, 0.54, 0.52], T.weave);

  // ================= the piano =================
  const PZ0 = 320, PZ1 = 470, KZ0 = 330, KZ1 = 460;          // the case, and the keyboard, along z
  // under and round the outside
  for (const z of [326, 458]) box(18, 0, z, 24, 8, z + 6, 'S', 'brass');                          // the back casters
  for (const z of [321, 461]) box(84, 0, z, 92, 62, z + 8, 'W', 'pianoCase');                     // the front legs, under the keyboard's ends
  const HOLE = [58, 66, 338, 348];                                                                 // gnawed through the bottom board
  box(16, 8, 324, 72, 12, HOLE[2], 'W', 'pianoWood'); box(16, 8, HOLE[3], 72, 12, 466, 'W', 'pianoWood');
  box(16, 8, HOLE[2], HOLE[0], 12, HOLE[3], 'W', 'pianoWood'); box(HOLE[1], 8, HOLE[2], 72, 12, HOLE[3], 'W', 'pianoWood');
  for (const z of [PZ0, PZ1 - 4]) box(16, 8, z, 76, 128, z + 4, 'W', 'pianoCase');                // the cheeks (sides)
  for (const z of [324, 390, 456]) box(16, 12, z, 24, 128, z + 10, 'W', 'pianoWood');             // the back posts
  // the soundboard, cracked behind the snapped strings
  box(24, 12, 324, 26, 126, 424, 'W', 'spruce'); box(24, 12, 431, 26, 126, 466, 'W', 'spruce');
  box(24, 12, 424, 26, 18, 431, 'W', 'spruce'); box(24, 52, 424, 26, 126, 431, 'W', 'spruce');
  // the iron plate: a frame with two big windows, the tuning pins along its top
  box(26, 12, 324, 31, 18, 466, 'W', 'iron'); box(26, 104, 324, 31, 126, 466, 'W', 'iron', T.pins);
  for (const z of [324, 392, 458]) box(26, 18, z, 31, 104, z + (z === 392 ? 6 : 8), 'W', 'iron');
  // the strings: steel in the treble, copper-wound in the bass, a few of those snapped
  box(32, 18, 332, 32.6, 124, 410, 'S', 'steelWire'); box(32, 18, 410, 32.6, 124, 421, 'S', 'copperWire'); box(32, 18, 434, 32.6, 124, 458, 'S', 'copperWire');
  box(32, 112, 421, 32.6, 124, 423, 'S', 'copperWire'); box(32, 18, 432, 32.6, 30, 434, 'S', 'copperWire');      // ends of the snapped ones, still on their pins
  // the keybed, the kneeboard below it (with the pedals' slots), the arms either side of the keys
  box(38, 62, 324, 76, 66, 466, 'W', 'pianoWood'); box(76, 62, PZ0, 94, 66, PZ1, 'W', 'pianoCase');
  const PED = [[381, 385], [405, 409]], SLOT = [390, 400];                                         // the sustain and soft pedals; the middle one is gone
  let z0 = 324;
  for (const s of [[379, 387, 17], [SLOT[0], SLOT[1], 24], [403, 411, 17]]) { box(68, 12, z0, 71, 62, s[0], 'W', 'pianoCase'); box(68, s[2], s[0], 71, 62, s[1], 'W', 'pianoCase'); z0 = s[1]; }
  box(68, 12, z0, 71, 62, 466, 'W', 'pianoCase');
  for (const pz of PED) box(66, 12, pz[0], 87, 14, pz[1], 'S', 'brass');
  for (const z of [PZ0, KZ1]) box(76, 66, z, 94, 80, z + 10, 'W', 'pianoCase');
  box(92.5, 66, KZ0, 94, 69.5, KZ1, 'W', 'pianoCase');                                             // the key slip, in front of the keys
  // inside the lower case: pedal levers along the bottom board, rods up past the back of the keybed, a nest of shredded paper
  for (const pz of PED) box(34, 12, pz[0] + 1, 66, 15, pz[1] - 1, 'W', 'pianoWood');
  box(34, 15, 382, 36, 99, 384, 'W', 'maple'); box(34, 15, 406, 36, 86, 408, 'W', 'maple');
  for (const s of [[38, 436, 46, 452, 3, 'paper'], [58, 438, 66, 450, 2, 'redFelt'], [44, 452, 60, 460, 1.5, 'paper'], [46, 430, 58, 439, 1, 'felt']]) box(s[0], 12, s[1], s[2], 12 + s[4], s[3], 'W', s[5]);
  // the keys: from the bass at the south end (high z: the player faces west to play) to the treble; a black one after A, C, D, F, G
  const keys = [], WK = (KZ1 - KZ0) / 52;
  let note = 1;
  for (let i = 0; i < 52; i++) {
    const z1 = KZ1 - i * WK;
    keys.push({ b: box(58, 66, z1 - WK + 0.1, 92.5, 68.5, z1 - 0.1, 'S', 'ivory'), n: note++ });
    if (i < 51 && 'ACDFG'.includes('ABCDEFG'[i % 7])) keys.push({ b: box(62, 68.5, z1 - WK - 0.7, 84, 70.5, z1 - WK + 0.7, 'S', 'ebony'), n: note++ });
  }
  // above the keys: the fallboard (pushed back, 9.5 clear over the white keys), the upper front panel, the music desk with a piece on it
  box(72, 78, KZ0, 80, 82, KZ1, 'W', 'pianoCase'); box(80, 79, 388, 80.3, 81, 402, 'S', 'brass');
  box(72, 82, 324, 75, 126, 466, 'W', 'pianoCase');
  box(75, 96, 340, 83, 98, 450, 'W', 'pianoCase'); box(75, 98, 368, 75.6, 122, 422, 'W', 'paper');
  // the action, from the strings forward: hammers, hammer rail under the shanks, the wippens, brackets, the rails on top; dampers in the
  // bass and middle only
  const HP = (KZ1 - KZ0) / 88;
  for (let j = 0; j < 88; j++) { const z1 = KZ1 - j * HP; box(37.5, 86, z1 - HP + 0.14, 42, 95, z1 - 0.14, 'W', 'felt'); }
  box(42, 90, KZ0, 49, 91, KZ1, 'W', 'maple', T.rows); box(43.5, 87, KZ0, 46.5, 90, KZ1, 'W', 'redFelt');
  box(49, 71, KZ0, 56, 96, KZ1, 'W', 'maple', T.slats);
  for (const z of [333, 371, 417, 455]) box(56, 66, z, 58, 108, z + 2, 'W', 'iron');
  box(49, 108, KZ0, 58, 110, KZ1, 'W', 'maple');
  box(32.6, 100, 380, 35, 106, KZ1, 'W', 'felt', T.slats); box(35, 106, 380, 49, 108, KZ1, 'W', 'maple');
  // the lid: the back half on the case, the front half folded back onto it; on top a metronome and a photo
  box(14, 128, PZ0 - 2, 46, 131, PZ1 + 2, 'W', 'pianoCase'); box(16, 131, PZ0 - 1, 44, 133, PZ1 + 1, 'W', 'pianoCase');
  [[21, 35, 133, 137], [23, 33, 137, 147], [25, 31, 147, 157], [26.5, 29.5, 157, 163]].forEach(t => box(t[0], t[2], 446 - (t[1] - t[0]) / 2, t[1], t[3], 446 + (t[1] - t[0]) / 2, 'W', 'walnut'));
  box(35, 137, 445.6, 35.4, 160, 446.4, 'S', 'pipe'); box(35.4, 150, 444.5, 36.8, 153, 447.5, 'S', 'brass');
  box(22, 133, 340, 24.5, 151, 362, 'W', 'walnut'); box(24.5, 135, 342, 24.7, 149, 360, 'S', [0.52, 0.48, 0.40]);
  L.piano = { keys, box: [58, 66, KZ0, 92.5, 70.5, KZ1] };

  // the bench, sheet music on it
  for (const x of [105, 135]) for (const z of [363, 423]) box(x, 0, z, x + 4, 40, z + 4, 'W', 'walnut');
  box(104, 40, 362, 140, 45, 428, 'W', 'walnut'); box(104, 45, 362, 140, 50, 428, 'W', 'leather'); box(112, 50, 380, 132, 50.6, 410, 'W', 'paper');

  // ================= the sofa on the east wall: 12 clear under it, cracks 6 wide between its seat cushions =================
  for (const x of [386, 464]) for (const z of [382, 552]) box(x, 0, z, x + 6, 12, z + 6, 'W', 'walnut');
  box(384, 12, 392, 471, 34, 548, 'W', 'sofa');
  for (const z of [380, 548]) box(384, 12, z, 471, 62, z + 12, 'W', 'sofa');
  box(450, 34, 392, 471, 90, 548, 'W', 'sofa');
  const CW = (548 - 392 - 12) / 3;
  for (let i = 0; i < 3; i++) { const za = 392 + i * (CW + 6); box(386, 34, za, 450, 46, za + CW, 'W', 'sofa'); box(438, 46, za, 450, 86, za + CW, 'W', 'sofa'); }
  box(420, 0, 500, 426, 0.4, 506, 'S', 'brass');                                                   // lost under it: a coin, some dust
  box(400, 0, 450, 410, 4, 458, 'D', 'dust'); box(440, 0, 520, 447, 3, 526, 'D', 'dust');

  // ================= the rug and the coffee table on it =================
  box(256, 0, 384, 384, 0.6, 512, 'W', 'rug');
  for (const x of [288, 349]) for (const z of [434, 503]) box(x, 0.6, z, x + 3, 38, z + 3, 'W', 'walnut');
  box(286, 38, 432, 354, 42, 508, 'W', 'walnut'); box(291, 12, 434, 349, 14, 506, 'W', 'walnut');
  // a yardstick leaning on the table's west edge, a way up (a slope: js/core.js); it cannot be cut
  paint('yardstick', [0.86, 0.72, 0.38], T.wood);
  box(205, 0, 466, 286, 42, 469.5, 'W', 'yardstick').planes = [MeshKit.slope(0, 205, 0, 286, 42, true), MeshKit.slope(0, 205, -0.676, 286, 41.324, false)];
  box(300, 42, 450, 305, 48, 455, 'S', 'trim'); box(318, 42, 470, 340, 42.6, 500, 'W', 'paper'); box(330, 42, 445, 334, 44, 462, 'S', [0.10, 0.10, 0.11]);

  // ================= the bookshelf east of the archway: five shelves of books =================
  let seed = 11;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const BOOK = [[0.55, 0.12, 0.10], [0.16, 0.24, 0.45], [0.18, 0.36, 0.22], [0.70, 0.58, 0.36], [0.12, 0.11, 0.10], [0.62, 0.40, 0.16], [0.42, 0.18, 0.36], [0.80, 0.76, 0.66]];
  const book = (x0, y0, z0, x1, y1, z1) => { const c = BOOK[rnd() * BOOK.length | 0], k = 0.85 + 0.3 * rnd(); box(x0, y0, z0, x1, y1, z1, 'W', [c[0] * k, c[1] * k, c[2] * k]).cut = 1; };
  for (const x of [326, 399]) box(x, 0, 308, x + 3, 182, 338, 'W', 'walnut');
  box(329, 0, 308, 399, 182, 309.5, 'W', 'walnut'); box(329, 0, 309.5, 399, 6, 338, 'W', 'walnut'); box(326, 182, 308, 402, 185, 339, 'W', 'walnut');
  const SH = [6, 44.5, 82.5, 120.5, 158.5];
  for (let s = 1; s < SH.length; s++) box(329, SH[s] - 2.5, 309.5, 399, SH[s], 338, 'W', 'walnut');
  SH.forEach((y, s) => {
    const room = (s + 1 < SH.length ? SH[s + 1] - 2.5 : 182) - y;
    let x = 329.5;
    if (s === 0) {                                                                                 // the bottom shelf: board games, then books
      box(330, 6, 310, 366, 10, 336, 'W', [0.70, 0.20, 0.16]).cut = 1; box(331, 10, 311, 364, 13.5, 335, 'W', [0.20, 0.34, 0.56]).cut = 1; x = 369;
    }
    while (x < 396) {
      const r = rnd();
      if (r < 0.1 && 398.5 - x > 16) {                                                             // a pile lying flat
        const w = 12 + rnd() * 3; let yy = y;
        for (let n = 2 + (rnd() * 3 | 0); n > 0; n--) { const t = 2 + rnd() * 2; book(x, yy, 311, x + w, yy + t, 328 + rnd() * 6); yy += t; }
        x += w + 0.5; continue;
      }
      if (r < 0.18) { x += 4 + rnd() * 5; continue; }                                              // a gap
      const t = 2.5 + rnd() * 3.5, h = Math.min(room - 3, 18 + rnd() * 14);
      if (x + t > 398.5) break;
      book(x, y, 309.5, x + t, y + h, 326 + rnd() * 9);
      x += t + 0.15;
    }
  });

  // ================= the armchair by the lamp, facing the room =================
  for (const x of [338, 409]) for (const z of [564, 627]) box(x, 0, z, x + 5, 10, z + 5, 'W', 'walnut');
  box(336, 10, 562, 416, 34, 616, 'W', 'chair'); box(336, 10, 616, 416, 86, 634, 'W', 'chair');
  for (const x of [336, 404]) box(x, 34, 562, x + 12, 58, 616, 'W', 'chair');
  box(348, 34, 564, 404, 42, 616, 'W', 'chair');

  // ================= what the game needs to know =================
  const Z = (name, x0, y0, z0, x1, y1, z1) => ({ name, x0, y0, z0, x1, y1, z1 });
  L.zones.unshift(Z('Inside the piano', 16, 12, 324, 76, 128, 466), Z('Under the piano', 16, -1, 320, 94, 12, 470), Z('Behind the piano', 0, -1, 320, 16, 140, 470),
    Z('Under the sofa', 384, -1, 380, 471, 12, 560), Z('In the sofa', 384, 12, 380, 471, 90, 560));
  L.nests.push({ x: 52, y: 12, z: 445, zone: 'Inside the piano' }, { x: 428, y: 0, z: 470, zone: 'Under the sofa' });
  L.vents.push({ x: 62, y: 12, z: 400, zone: 'Inside the piano' }, { x: 420, y: 0, z: 530, zone: 'Under the sofa' });
  L.finds.push({ x: 250, y: 3, z: 345, tier: 2, foot: true }, { x: 320, y: 45.6, z: 470, tier: 2 }, { x: 160, y: 3, z: 560, tier: 2, foot: true }, { x: 50, y: 15, z: 360, tier: 3, foot: true });     // by the archway, the coffee table, the hearth, inside the piano
  L.pickups.push({ kind: 'health', x: 40, y: 136, z: 400 }, { kind: 'health', x: 420, y: 37, z: 443 }, { kind: 'health', x: 364, y: 188, z: 322 });
  L.keep.push([72, 0, 388, 98, 24, 402], [0, 0, 320, 16, 126, 470]);                               // in front of the empty pedal slot; behind the piano
})();
