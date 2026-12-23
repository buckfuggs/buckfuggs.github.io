// Tiny Bug Hunter — the house's blueprint (key M, again to put it away): a builder's plan of the floor the player is on, drawn the
// way a plan is drawn, as a cut through the house at one height. What the cut passes through (walls, their studs, the furniture
// that tall) is drawn solid; what stands lower on that floor is outlined. Doors show as the gaps they are, and a space that no
// door reaches shows as one. On it: where the player is and which way he faces, the rooms' names, the secrets found this game
// (js/secrets.js), the nests destroyed and other parts' pins (Blueprint.pins: his dropped things, js/remains.js). The game goes on while it is up.
//   Blueprint.open      whether it is showing.   Blueprint.floor()   the floor shown: 0 crawl space, 1 the house, 2 the attic.
//   Blueprint.sheet(i)  that floor's drawing: { cut: [[x0, z0, x1, z1], ...], low: [...] } (for tests).
// Only a level with a plan (L.plan: a house) has one. The plan may give its own floors (plan.floors: [{ name, cut, lo, hi }, ...], lowest first: a room
// is named on the floor its box stands on) and what the drawing takes in (plan.edge: [x0, z0, x1, z1]); without them it is the bungalow's three.
(function () {
  'use strict';
  if (!L.plan) return;
  KEYMAP.KeyM = 'map';
  const OWN = L.plan.floors, FLOORS = OWN || [
    { name: 'Crawl space', cut: -40, lo: -68, hi: -13 },
    { name: 'The house', cut: 120, lo: -0.5, hi: 240 },
    { name: 'Attic', cut: 262, lo: 240, hi: 420 }
  ];
  const EDGE = L.plan.edge || [-12, -12, 972, 652];     // what the drawing takes in: x0, z0, x1, z1
  const INK = '#e9f1ff', PALE = 'rgba(190,215,255,0.55)', PAPER = '#123f78', GRID = 'rgba(255,255,255,0.06)', GOLD = '#ffd75a';
  const BP = { open: false, floor, sheet, pins: [], left };      // pins: functions other parts add, each giving [{ x, y, z, color, text }] to mark on the sheet now (js/remains.js)
  window.Blueprint = BP;
  let sheets = [], kills = [];
  // (own floors: the highest one whose floor is not over the feet)
  const floor3 = y => { if (!OWN) return y < -1 ? 0 : y > 241 ? 2 : 1; let f = 0; for (let i = 1; i < OWN.length; i++) if (y >= OWN[i].lo - 1) f = i; return f; };
  function floor() { return floor3(p.y); }
  // a floor's drawing, made when first asked for and again after the world changes
  function sheet(i) {
    if (sheets[i]) return sheets[i];
    const F = FLOORS[i], cut = [], low = [];
    for (const b of L.boxes) {
      if (b.mat === 'D' || b.x1 < EDGE[0] || b.x0 > EDGE[2] || b.z1 < EDGE[1] || b.z0 > EDGE[3]) continue;
      if (b.y0 <= F.cut && b.y1 > F.cut) cut.push([b.x0, b.z0, b.x1, b.z1]);
      else if (b.y1 <= F.cut && b.y1 > F.lo + 0.6 && b.y0 >= F.lo - 1 && (b.x1 - b.x0) * (b.z1 - b.z0) > 6) low.push([b.x0, b.z0, b.x1, b.z1]);
    }
    return (sheets[i] = { cut, low });
  }
  on('world', () => { sheets = []; });
  on('reset', () => { sheets = []; kills = []; BP.open = false; });
  on('died', e => { if (e.type === 'nest') { const m = mid(e); kills.push([m[0], m[1], m[2]]); } });
  on('update', () => { if (J.map && state === 'play') BP.open = !BP.open; });

  const scale = (w, h) => Math.min(w * 0.86 / (EDGE[2] - EDGE[0]), (h - 196) / (EDGE[3] - EDGE[1]));      // pixels a cm, on a screen w by h
  function left(w, h) { return (w - (EDGE[2] - EDGE[0]) * scale(w, h)) / 2 - 24; }      // where the sheet's left side is on it (js/parts.js puts its clues beside it)
  on('hud', (c, w, h) => {
    if (!BP.open || state !== 'play') return;
    const f = floor(), F = FLOORS[f], sh = sheet(f);
    // the sheet sits under the HUD's panels (they end 60 down): its title in the margin over the plan, the key under it
    const spanX = EDGE[2] - EDGE[0], spanZ = EDGE[3] - EDGE[1], k = scale(w, h);
    const ox = (w - spanX * k) / 2 - EDGE[0] * k, oz = 136 + (h - 196 - spanZ * k) / 2 - EDGE[1] * k;
    const X = x => ox + x * k, Zp = z => oz + z * k;
    c.save();
    // the sheet, with a margin, and a grid every 40 (where the studs and joists stand)
    c.fillStyle = PAPER; c.globalAlpha = 0.94; c.fillRect(X(EDGE[0]) - 24, Zp(EDGE[1]) - 60, spanX * k + 48, spanZ * k + 100); c.globalAlpha = 1;
    c.strokeStyle = GRID; c.lineWidth = 1; c.beginPath();
    for (let x = 0; x <= EDGE[2] - 12; x += 40) { c.moveTo(X(x), Zp(EDGE[1])); c.lineTo(X(x), Zp(EDGE[3])); }
    for (let z = 0; z <= EDGE[3] - 12; z += 40) { c.moveTo(X(EDGE[0]), Zp(z)); c.lineTo(X(EDGE[2]), Zp(z)); }
    c.stroke();
    // lower things outlined, then the cut solid
    c.strokeStyle = PALE; c.lineWidth = 0.8; c.beginPath();
    for (const r of sh.low) c.rect(X(r[0]), Zp(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k);
    c.stroke();
    c.fillStyle = INK;
    for (const r of sh.cut) c.fillRect(X(r[0]), Zp(r[1]), Math.max(0.8, (r[2] - r[0]) * k), Math.max(0.8, (r[3] - r[1]) * k));
    // the rooms' names, on the floor they are on
    c.font = '600 ' + Math.max(10, Math.round(13 * k)) + 'px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(220,235,255,0.8)';
    for (const key in L.plan.rooms) {
      const r = L.plan.rooms[key], b = r.box;
      if (OWN) { if (floor3(b[1] + 1) === f) c.fillText(r.name.toUpperCase(), X((b[0] + b[3]) / 2), Zp((b[2] + b[5]) / 2)); continue; }
      if (f === 1 ? b[1] !== 0 : (f === 0 ? key !== 'crawl' : key !== 'attic')) continue;
      if (f !== 1) { c.fillText(r.name.toUpperCase(), X(480), Zp(f ? 150 : 140)); continue; }
      c.fillText(r.name.toUpperCase(), X((b[0] + b[3]) / 2), Zp((b[2] + b[5]) / 2));
    }
    // the secrets found, and the nests destroyed
    c.font = Math.max(9, Math.round(11 * k)) + 'px monospace';
    if (window.Secrets) for (const s of Secrets.list) {
      if (!Secrets.found.includes(s.name) || floor3(s.box[1] + 1) !== f) continue;
      const x = X((s.box[0] + s.box[3]) / 2), z = Zp((s.box[2] + s.box[5]) / 2);
      star(c, x, z, 7, GOLD); c.fillStyle = GOLD; c.fillText(s.name, x, z - 14);
    }
    c.strokeStyle = '#ff6a5a'; c.lineWidth = 2.5;
    for (const n of kills) if (floor3(n[1]) === f) { const x = X(n[0]), z = Zp(n[2]); c.beginPath(); c.moveTo(x - 6, z - 6); c.lineTo(x + 6, z + 6); c.moveTo(x + 6, z - 6); c.lineTo(x - 6, z + 6); c.stroke(); }
    for (const fn of BP.pins) for (const m of fn() || []) {      // other parts' pins: a ring and its words, on the floor it is on
      if (floor3(m.y) !== f) continue;
      const x = X(m.x), z = Zp(m.z); c.strokeStyle = c.fillStyle = m.color || GOLD; c.lineWidth = 2.5; c.beginPath(); c.arc(x, z, 7 + Math.sin(time * 5), 0, 6.283); c.stroke(); c.fillText(m.text || '', x, z - 14);
    }
    // the player: an arrow the way he faces, pulsing
    const px = X(p.x), pz = Zp(p.z), fx = Math.sin(p.yaw), fz = -Math.cos(p.yaw), s = 9 + 2 * Math.sin(time * 6);
    c.fillStyle = GOLD; c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.5; c.beginPath();
    c.moveTo(px + fx * s, pz + fz * s); c.lineTo(px - fx * s * 0.6 - fz * s * 0.55, pz - fz * s * 0.6 + fx * s * 0.55); c.lineTo(px - fx * s * 0.25, pz - fz * s * 0.25); c.lineTo(px - fx * s * 0.6 + fz * s * 0.55, pz - fz * s * 0.6 - fx * s * 0.55);
    c.closePath(); c.fill(); c.stroke();
    // the title block, and the floors
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = INK; c.font = '700 16px monospace';
    c.fillText('BLUEPRINT  ·  ' + F.name.toUpperCase(), X(EDGE[0]), Zp(EDGE[1]) - 34);
    c.font = '12px monospace'; c.fillStyle = 'rgba(220,235,255,0.8)';
    const tally = window.Secrets && Secrets.total ? 'Secrets found ' + Secrets.found.length + ' of ' + Secrets.total + '   ' : '';
    c.fillText(tally + (kills.length ? 'Nests destroyed ' + kills.length : ''), X(EDGE[0]), Zp(EDGE[3]) + 26);
    c.textAlign = 'right';
    c.fillText('cut at ' + F.cut + ' cm   M  put it away', X(EDGE[2]), Zp(EDGE[3]) + 26);
    c.fillText(FLOORS.map((q, i) => i === f ? '[' + q.name + ']' : q.name).reverse().join('  '), X(EDGE[2]), Zp(EDGE[1]) - 36);
    c.restore();
  });
  function star(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i & 1 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    c.closePath(); c.fill();
  }
})();
