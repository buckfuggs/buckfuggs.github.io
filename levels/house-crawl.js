// The crawl space's things and its secret, a part of levels/house.js (its header has the recipe). On the dirt (y -68), under
// 55 of headroom: torn plastic sheeting, offcuts of lumber, old bricks, a broken flowerpot, a rusty paint can, a coiled hose,
// a lost ball and a toy truck, a sheet of plywood propped on bricks (a nest under it), a puddle under the leaking drain.
//
//   under the tin sheet   under the closet. A sheet of tin lies flat on the dirt (x 297-327, z 137-165) with a brick on it.
//                         Slide it aside: under it a hole somebody dug (x 300-324, z 140-162, 11 deep) with a cash box in it.
//                         The dirt cannot be cut, so this is the only way in. Tells: a heap of fresh dirt beside it with a trowel
//                         stuck in it, and knee and hand marks in the dirt from the foot of the closet's ladder to it; knocking
//                         on the sheet sounds hollow.
(function () {
  'use strict';
  const L = LEVELS.house, B = L.B, C = L.C, T = L.T, AUTO = L.AUTO, CUT = L.CUT;
  const box = (x0, y0, z0, x1, y1, z1, mat, color, pat) => B(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, mat, color, pat);
  const paint = (name, rgb, pat, cut) => { C[name] = rgb; if (pat) AUTO[name] = pat; if (cut) CUT[name] = cut; };
  paint('crTin', [0.50, 0.44, 0.36], T.metal); paint('crFresh', [0.30, 0.23, 0.16], T.dirt); paint('crMark', [0.22, 0.17, 0.12], T.plain);
  paint('crSteel', [0.60, 0.62, 0.62], T.metal); paint('crHandle', [0.52, 0.34, 0.18], T.wood, 2); paint('crCashBox', [0.24, 0.34, 0.42], T.metal);
  paint('crPlastic', [0.10, 0.10, 0.11], T.plaster, 1); paint('crScrap', [0.62, 0.50, 0.34], T.timber, 2); paint('crPlywood', [0.56, 0.46, 0.32], T.boards, 2);
  paint('crPot', [0.66, 0.36, 0.22], T.plain); paint('crRust', [0.46, 0.26, 0.14], T.metal); paint('crHose', [0.20, 0.42, 0.22], T.plain, 1);
  paint('crBall', [0.74, 0.16, 0.12], T.plain, 1); paint('crToy', [0.86, 0.66, 0.12], T.plain, 1); paint('crRubber', [0.08, 0.08, 0.08], T.plain, 1);
  paint('crPuddle', [0.10, 0.12, 0.14], T.glass);
  L.secrets = L.secrets || []; L.movers = L.movers || [];
  const Z = (name, b) => L.zones.unshift({ name, x0: b[0], y0: b[1], z0: b[2], x1: b[3], y1: b[4], z1: b[5] });
  const G = -68;                                                   // the dirt's top

  // ================= under the tin sheet =================
  const hole = [300, -79, 140, 324, G, 162];
  L.cutOut(hole, b => b.color === C.dirt);
  L.rooms.push(hole);                                              // a space a player can be in, under the dirt's top
  const sheet = box(297, G, 137, 327, G + 0.5, 165, 'S', 'crTin'), brick = box(315, G + 0.5, 149, 324, G + 5, 154, 'W', 'brick');
  L.moving('the tin sheet', [sheet, brick]);
  L.movers.push({ name: 'the tin sheet', verb: 'slide', sound: 'scrape', text: 'It scrapes aside. Somebody dug a hole here.', secret: 'Under the tin sheet',
    parts: [{ boxes: [sheet, brick], steps: [[-34, 0, 0, 0.9]] }],
    check: { use: [312, G, 169, 0, -40], enter: [312, G, 169, 0], frames: 40 } });
  box(303, -79, 143, 315, -73, 151, 'S', 'crCashBox'); box(303.5, -73, 143.5, 314.5, -72.8, 150.5, 'D', 'crTin');      // the cash box
  box(330, G, 141, 346, G + 4, 161, 'W', 'crFresh'); box(333, G + 4, 145, 343, G + 7, 157, 'W', 'crFresh');           // the dirt that came out of it
  box(337, G + 7, 150, 340, G + 11, 150.4, 'S', 'crSteel'); box(338, G + 11, 149.6, 339, G + 17, 150.8, 'W', 'crHandle');      // a trowel stuck in the heap
  for (let i = 0; i < 10; i++) {                                                                                   // knee and hand marks from the ladder
    const t = (i + 0.5) / 10, x = 376 - 60 * t, z = 26 + 106 * t, s = i % 2 ? 2.5 : -2.5;
    box(x + s - 1.5, G, z - 2, x + s + 1.5, G + 0.05, z + 2, 'D', 'crMark');
  }
  const s = [300, -80, 140, 324, -69, 162];
  L.secrets.push({ name: 'Under the tin sheet', box: s, loot: [{ kind: 'health', x: 319, y: -76, z: 145 }, { kind: 'ammo', x: 319, y: -76, z: 157 }, { kind: 'poison', x: 307, y: -76, z: 157 }] });
  Z('Under the tin sheet', [300, -80, 140, 324, G, 162]);

  // ================= the rest =================
  box(420, G, 300, 600, G + 0.1, 420, 'D', 'crPlastic'); box(140, G, 460, 300, G + 0.1, 600, 'D', 'crPlastic');   // torn plastic sheeting
  box(445, G, 160, 515, G + 4, 164, 'W', 'crScrap'); box(452, G, 170, 506, G + 4, 174, 'W', 'crScrap'); box(470, G + 4, 158, 474, G + 8, 176, 'W', 'crScrap');
  box(160, G, 600, 184, G + 6, 616, 'W', 'brick'); box(163, G + 6, 602, 181, G + 12, 614, 'W', 'brick');             // old bricks by the chimney's foot
  box(250, G, 520, 262, G + 10, 532, 'W', 'crPot'); box(264, G, 524, 270, G + 0.6, 530, 'D', 'crPot');                // a flowerpot, a shard of it
  box(700, G, 520, 712, G + 14, 532, 'S', 'crRust'); box(700.5, G + 14, 520.5, 711.5, G + 14.2, 531.5, 'D', 'crTin');
  box(560, G, 560, 590, G + 6, 590, 'W', 'crHose');
  box(820, G, 300, 830, G + 10, 310, 'W', 'crBall');
  // a toy truck with an open bed
  for (const [x, z] of [[401, 579], [413, 579], [401, 592], [413, 592]]) box(x, G, z, x + 5, G + 4, z + 1.5, 'W', 'crRubber');
  box(400, G + 4, 580.5, 418, G + 6, 592.5, 'W', 'crToy');
  box(400, G + 6, 580.5, 418, G + 10, 581.5, 'W', 'crToy'); box(400, G + 6, 591.5, 418, G + 10, 592.5, 'W', 'crToy'); box(400, G + 6, 581.5, 401, G + 10, 591.5, 'W', 'crToy');
  box(418, G + 4, 580.5, 426, G + 14, 592.5, 'W', 'crToy');
  // a sheet of plywood propped on two stacks of bricks: room under it
  box(82, G, 382, 90, G + 8, 418, 'W', 'brick'); box(130, G, 382, 138, G + 8, 418, 'W', 'brick'); box(80, G + 8, 380, 140, G + 9, 420, 'W', 'crPlywood');
  box(626, G, 60, 660, G + 0.05, 84, 'D', 'crPuddle');                                                             // under the leaking drain

  // ================= for the game =================
  L.nests.push({ x: 110, y: G, z: 400, zone: 'Under the plywood' });
  L.finds.push({ x: 409, y: G + 9, z: 586.5, tier: 3, foot: true });                  // in the toy truck's bed
  L.pickups.push({ kind: 'health', x: 172, y: G + 15, z: 608 });                      // on the bricks
  Z('Under the plywood', [90, G, 382, 130, G + 8, 418]);
})();
