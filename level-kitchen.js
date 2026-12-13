// Level data for Tiny Bug Hunter. All positions are in tiles (16 px).
// Materials: W = grippy (suction gloves and the hook hold), S = slick (nothing holds), H = hot (hurts).
// A new room is a new file like this one: boxes for the solid things, a few carved-out hollows,
// then where the pickups and bugs go. "bg" can later name a photo to draw behind it all.
window.LEVEL = {
  name: 'Kitchen',
  w: 150, h: 64,
  bg: null,
  wallColor: '#d8cdb0',
  spawn: [128, 57],
  colors: {
    floor: '#6b4a2e', ceil: '#ece8df', tile: '#c5d3d6', wall: '#b9ad90',
    wood: '#96602f', shelf: '#7d4f25', counter: '#cfc8ba', steel: '#8e99a3',
    fridge: '#cfd6dc', glass: '#7cc7dd', hot: '#ff5a1f'
  },
  // ['fill', x, y, w, h, material, color]   ['carve', x, y, w, h, dark?]
  ops: [
    ['fill', 0, 58, 150, 6, 'W', 'floor'],
    ['fill', 0, 0, 150, 3, 'S', 'ceil'],
    ['fill', 0, 3, 3, 55, 'S', 'tile'],
    ['fill', 147, 3, 3, 55, 'W', 'wall'],
    // fridge, one tile off the floor
    ['fill', 5, 12, 18, 45, 'S', 'fridge'],
    // lower cabinets and counter (toe-kick gap underneath)
    ['fill', 26, 34, 68, 2, 'W', 'counter'],
    ['fill', 26, 36, 68, 20, 'W', 'wood'],
    ['carve', 28, 38, 20, 16, true],            // cabinet A
    ['fill', 28, 46, 14, 1, 'W', 'shelf'],
    ['carve', 50, 41, 14, 13, true],            // under the sink
    ['carve', 66, 38, 26, 16, true],            // cabinet C
    ['fill', 72, 46, 20, 1, 'W', 'shelf'],
    ['carve', 30, 54, 2, 2, true],              // crack: toe-kick up into A
    ['carve', 48, 52, 2, 2, true],              // A to under-sink
    ['carve', 64, 52, 2, 2, true],              // under-sink to C
    ['carve', 46, 34, 2, 4, true],              // A up through the counter
    ['carve', 66, 34, 2, 4, true],              // C up through the counter
    // sink and drain
    ['fill', 51, 34, 12, 7, 'S', 'steel'],
    ['carve', 52, 34, 10, 5, false],
    ['carve', 56, 39, 2, 2, true],
    ['fill', 56, 25, 2, 3, 'W', 'steel'],       // faucet spout: hook it
    // upper cabinets: glass on the left, wood on the right, window between
    ['fill', 26, 10, 24, 13, 'S', 'glass'],
    ['fill', 64, 10, 30, 13, 'W', 'wood'],
    ['carve', 66, 12, 26, 9, true],
    ['fill', 66, 16, 20, 1, 'W', 'shelf'],
    ['carve', 92, 18, 2, 3, true],              // crack in its right side
    // stove, hood and duct
    ['fill', 98, 36, 20, 21, 'S', 'steel'],
    ['fill', 101, 35, 4, 1, 'H', 'hot'],
    ['fill', 109, 35, 4, 1, 'H', 'hot'],
    ['fill', 98, 23, 20, 5, 'S', 'steel'],
    ['fill', 106, 3, 4, 20, 'S', 'steel'],
    // table
    ['fill', 124, 40, 19, 2, 'W', 'wood'],
    ['fill', 133, 42, 2, 16, 'W', 'wood']
  ],
  // plain rectangles for looks only
  decor: [
    { x: 26, y: 23, w: 68, h: 11, color: '#e6e1d2' },            // backsplash
    { x: 50, y: 8, w: 14, h: 14, color: '#f4efe2' },             // window frame
    { x: 50.5, y: 8.5, w: 13, h: 13, color: '#9fd4ee' },
    { x: 56.8, y: 8.5, w: 0.4, h: 13, color: '#f4efe2' },
    { x: 50.5, y: 14.8, w: 13, h: 0.4, color: '#f4efe2' },
    { x: 3, y: 56.5, w: 144, h: 1.5, color: '#c2b594' },
    { x: 52, y: 34, w: 10, h: 5, color: '#6f7a84' },             // sink basin         // baseboard
    { x: 53.5, y: 25.6, w: 3, h: 0.8, color: '#76828c', front: true },  // faucet neck
    { x: 53.2, y: 25.6, w: 0.8, h: 8.4, color: '#76828c', front: true },
    { x: 20.5, y: 18, w: 0.7, h: 12, color: '#98a2ab', front: true },   // fridge handles
    { x: 20.5, y: 34, w: 0.7, h: 16, color: '#98a2ab', front: true },
    { x: 5, y: 31.6, w: 18, h: 0.4, color: '#aab3ba', front: true },
    { x: 100, y: 38, w: 16, h: 0.5, color: '#5d6770', front: true },    // oven
    { x: 100, y: 41, w: 16, h: 12, color: '#3a4148', front: true },
    { x: 101, y: 37, w: 1, h: 0.6, color: '#22262a', front: true },
    { x: 105, y: 37, w: 1, h: 0.6, color: '#22262a', front: true },
    { x: 111, y: 37, w: 1, h: 0.6, color: '#22262a', front: true },
    { x: 115, y: 37, w: 1, h: 0.6, color: '#22262a', front: true }
  ],
  pickups: [
    { kind: 'gloves', x: 3.1, y: 56.5 },
    { kind: 'grapple', x: 30, y: 44.5 },
    { kind: 'scatter', x: 88, y: 32.5 },
    { kind: 'plasma', x: 138, y: 38.5 },
    { kind: 'jet', x: 89, y: 19.5 },
    { kind: 'health', x: 24.5, y: 56.5 },
    { kind: 'health', x: 116.5, y: 34.5 },
    { kind: 'health', x: 57, y: 52.5 },
    { kind: 'health', x: 40, y: 8.5 }
  ],
  enemies: [
    ['roach', 112, 57], ['roach', 84, 57], ['roach', 58, 57], ['roach', 38, 57],
    ['larva', 10, 57], ['larva', 17, 57],
    ['spitter', 40, 53], ['fly', 36, 41],
    ['roach', 58, 53],
    ['roach', 82, 53], ['fly', 76, 41], ['spitter', 86, 45],
    ['roach', 36, 33], ['fly', 38, 29],
    ['fly', 76, 29], ['fly', 86, 28], ['roach', 78, 33],
    ['spitter', 141, 39],
    ['brute', 78, 20], ['spitter', 72, 15],
    ['fly', 34, 6], ['fly', 44, 7],
    ['queen', 12, 8]
  ],
  boss: { minX: 7, maxX: 44, y: 5, wakeX: 50, wakeY: 12 },
  hints: [
    { x: 118, y: 50, w: 6, h: 8, need: 'gloves', text: 'Everything is too tall to jump. Something is rustling under the fridge, far left...' },
    { x: 94, y: 50, w: 4, h: 8, need: 'gloves', text: 'A gap between the cabinets and the stove. No way up without some grip.' },
    { x: 66, y: 28, w: 28, h: 6, need: 'grapple', text: 'The wall cabinets are way overhead. A hook could reach them. Check inside the lower cabinets.' },
    { x: 64, y: 4, w: 30, h: 6, need: 'jet', text: 'Too far to jump, and nothing sticks to glass.' }
  ]
};
