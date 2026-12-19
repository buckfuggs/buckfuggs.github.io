// Tiny Bug Hunter — js/controls.js: the controls page. One list of every binding, keyboard and controller side by side, made from
// the game's own tables so it cannot go stale: KEYMAP (js/core.js, and what other parts add to it), Pad.acts and Pad.names
// (js/pad.js), each action's words from ACTION_TEXT (js/core.js). A new key or button shows up here by itself once it has words.
//   in the menu   the Controls box (index.html's #keys) is filled from it
//   in the game   H (the pad's Select) opens it over the picture and the game waits; H or Select again goes back. The controller
//                 is drawn (an SN30 Pro's outline) with each button's job by it, and the buttons held now lit up.
//   Controls.rows()   [{ keys, pad, does }]: the list     Controls.text()   the same as lines of text     Controls.open
//   Controls.poll()   js/main.js calls it once a frame (the game's own step does not run while the page is open)
// tools/test-controls.js checks every key and button has words, and that no controller button does two things.
(function () {
  'use strict';
  const C = window.Controls = { open: false, rows, text, poll };
  // what no key says: how to stay hidden from the big one loose in the house (js/stealth.js), and how to read the two signs for
  // it. Shown under the list in the menu, and either side of the controller's picture in the game.
  const HIDE = ['HIDING FROM THE BIG ONE', 'It sees you by the light on you:', 'switch the flashlight off (X / R3).', 'It hears you: crouching (C) is',
    'quiet, running is loud, and so is', 'walking into cans, bowls and bags.', 'In a box, a boot or a bag it cannot', 'reach you: it waits at the mouth.', 'A bottle cap thrown draws it off.'];
  const SIGNS = ['THE SIGNS', 'The eye at the top: grey, it is', 'roaming; amber, it is looking for', 'you; red, it has you. A red flash', 'and a "!": it has just seen you.', 'It freezes a moment: run or hide.', 'The gem by your hearts: how lit',
    'you are. The ring round it: how', 'loud. The tracker shows it only', 'while it moves, or just after', 'you hear it. Hunting you close', 'by, it goes quiet: no sound, no', 'blip. The silence is the warning.'];
  C.tips = HIDE.concat(SIGNS);
  // keys that are one job: shown as one line. (An action not named here gets a line of its own.)
  const GROUPS = [
    { acts: ['w', 'a', 's', 'd'], keys: 'W A S D', pad: 'left stick', does: 'move (the stick pushed half way: slower, quieter)' },
    { acts: ['lookU', 'lookD', 'lookL', 'lookR'], keys: 'Mouse, arrows', pad: 'right stick', does: 'look' },
    { acts: ['w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'w9'], keys: '1 to 9', pad: '', does: 'pick a weapon (the Hunt and the Deathmatch: again for the next on that key)' }
  ];
  const MOUSE = { fire: 'Click', hook: 'Right-click' };      // what the mouse does besides (js/core.js's mousedown)
  const ORDER = ['fire', 'hook', 'jump', 'run', 'creep', 'grab', 'torch', 'next', 'prev', 'use', 'map', 'trap', 'controls'];
  const SHORT = { jump: 'jump', trap: 'glue', use: 'use', map: 'map', prev: 'prev', next: 'next', grab: 'grab', hook: 'hook', fire: 'fire', run: 'run', torch: 'torch', creep: 'crouch', controls: 'help', scores: 'score' };
  const keyName = code => code.replace(/^Key|^Digit/, '').replace(/^Shift(Left|Right)$/, 'Shift').replace(/^Arrow/, '').replace(/^Space$/, 'SPACE');
  const words = a => (typeof ACTION_TEXT !== 'undefined' && ACTION_TEXT[a]) || '';

  function rows() {
    const out = [], acts = Pad.acts || {}, names = Pad.names || [], seen = {};
    for (const g of GROUPS) { out.push({ keys: g.keys, pad: g.pad, does: g.does }); for (const a of g.acts) seen[a] = true; }
    const all = ORDER.concat(Object.values(KEYMAP), Object.keys(acts));
    for (const a of all) {
      if (seen[a]) continue;
      seen[a] = true;
      const ks = [];
      if (MOUSE[a]) ks.push(MOUSE[a]);
      for (const code in KEYMAP) if (KEYMAP[code] === a && !ks.includes(keyName(code))) ks.push(keyName(code));
      const bs = (acts[a] || []).map(i => names[i] || 'button ' + i);
      if (!words(a) || (!ks.length && !bs.length)) continue;
      out.push({ act: a, keys: ks.join(', '), pad: bs.join(', '), does: words(a) });
    }
    out.push({ keys: 'Esc', pad: 'Start', does: 'pause (Start also plays, from any menu)' });
    return out;
  }
  function text() {
    const pad = (s, n) => (s + ' '.repeat(n)).slice(0, Math.max(n, s.length));
    const out = [pad('KEYS', 15) + pad('CONTROLLER', 26) + 'WHAT IT DOES'];
    for (const r of rows()) out.push(pad(r.keys || '-', 15) + pad(r.pad || '-', 26) + r.does);
    out.push('', 'Controller sticks: Mode ' + (S.sticks || 4) + ' (the box above). In the game, H (Select) shows this page.');
    if (window.Stealth && Stealth.on) out.push('', HIDE[0] + ': ' + HIDE.slice(1).join(' '), SIGNS[0] + ': ' + SIGNS.slice(1).join(' '));
    return out.join('\n');
  }

  // the menu's box
  let shownFor = null;
  function fill() {
    const key = (S.sticks || 4) + '|' + Object.keys(KEYMAP).length;
    if (key === shownFor) return;
    shownFor = key;
    try { const el = document.getElementById('keys'); if (el) el.textContent = text(); } catch (e) {}
  }
  function poll() {
    fill();
    if (state !== 'play') { C.open = false; return; }
    if (C.open && !(locked || Pad.inUse || Touch.inUse || params.has('play'))) C.open = false;      // (Esc, or the mouse took the game back: the menu shows instead)
    else if (J.controls) { C.open = !C.open; J.controls = false; }
  }

  // ---- in the game: the page over the picture ----
  // the pad's buttons, by standard number: where each sits in the picture (in a box 380 by 210), and which side its words go
  const AT = { 0: [282, 128, 1], 1: [304, 106, 1], 2: [260, 106, -1], 3: [282, 84, 1], 4: [96, 40, -1], 5: [284, 40, 1], 6: [96, 18, -1], 7: [284, 18, 1], 8: [168, 88, -1], 9: [212, 88, 1],
    10: [150, 150, -1], 11: [230, 150, 1], 12: [98, 84, -1], 13: [98, 128, -1], 14: [76, 106, -1], 15: [120, 106, 1] };
  function padPicture(c, x, y) {
    const acts = Pad.acts || {}, down = Pad.down || [], job = {};
    for (const a in acts) { const b = Pad.swap ? Pad.swap(a) : a; for (const i of acts[a]) job[i] = SHORT[b] || b; }      // (in the mode in play: GAME.pad)
    job[Pad.start === undefined ? 9 : Pad.start] = 'play';
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5; c.fillStyle = 'rgba(40,42,52,0.9)';
    // the body: a bar with two grips
    c.beginPath(); c.moveTo(x + 60, y + 60); c.lineTo(x + 320, y + 60); c.quadraticCurveTo(x + 356, y + 64, x + 352, y + 120); c.quadraticCurveTo(x + 346, y + 190, x + 300, y + 176);
    c.quadraticCurveTo(x + 280, y + 150, x + 250, y + 176); c.lineTo(x + 130, y + 176); c.quadraticCurveTo(x + 100, y + 150, x + 80, y + 176); c.quadraticCurveTo(x + 34, y + 190, x + 28, y + 120);
    c.quadraticCurveTo(x + 24, y + 64, x + 60, y + 60); c.fill(); c.stroke();
    c.font = '11px monospace';
    for (const k in AT) {
      const q = AT[k], i = +k, px = x + q[0], py = y + q[1], on = !!down[i], stick = i === 10 || i === 11, top = i >= 4 && i <= 7;
      c.fillStyle = on ? '#ffe45a' : stick ? '#555a68' : '#8a90a0';
      c.beginPath();
      if (top) c.rect(px - 22, py - 7, 44, 14); else c.arc(px, py, stick ? 15 : i === 8 || i === 9 ? 6 : 9, 0, 6.283);
      c.fill(); c.stroke();
      if (!job[i]) continue;
      c.fillStyle = on ? '#ffe45a' : '#e8ecf4';
      if (top) { c.textAlign = q[2] < 0 ? 'right' : 'left'; c.fillText(job[i], px + q[2] * 28, py + 4); }
      else if (stick) { c.textAlign = 'center'; c.fillText(job[i], px, py + 30); }
      else if (i === 8 || i === 9) { c.textAlign = 'center'; c.fillText(job[i], px, py - 10); }
      else { c.textAlign = 'center'; c.fillStyle = on ? '#000' : '#10131a'; c.font = 'bold 8px monospace'; c.fillText(job[i].slice(0, 5), px, py + 3); c.font = '11px monospace'; }
    }
    c.textAlign = 'center'; c.fillStyle = '#9fb0c8';
    c.fillText('left stick: move        right stick: look', x + 190, y + 204);
  }
  on('hud', (c, w, h) => {
    if (!C.open || state !== 'play') return;
    const rs = rows(), pw = Math.min(900, w - 24), ph = Math.min(h - 24, 96 + rs.length * 17 + 220), x = (w - pw) / 2, y = (h - ph) / 2;
    c.fillStyle = 'rgba(8,8,12,0.93)'; c.fillRect(x, y, pw, ph); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
    c.textAlign = 'center'; c.font = 'bold 20px monospace'; c.fillStyle = '#ff6'; c.fillText('CONTROLS', w / 2, y + 30);
    c.font = '12px monospace'; c.fillStyle = '#9fb0c8'; c.fillText('The game is waiting. H' + (Pad.swap && Pad.swap('controls') !== 'controls' ? '' : ', or Select on the controller,') + ' goes back.', w / 2, y + 48);
    c.textAlign = 'left'; c.font = 'bold 12px monospace'; c.fillStyle = '#ffd95a';
    const c1 = x + 24, c2 = x + 24 + pw * 0.17, c3 = x + 24 + pw * 0.42;
    c.fillText('KEYS', c1, y + 72); c.fillText('CONTROLLER', c2, y + 72); c.fillText('WHAT IT DOES', c3, y + 72);
    c.font = '12px monospace';
    let ry = y + 90;
    for (const r of rs) {
      if (ry > y + ph - 226) break;
      c.fillStyle = '#fff'; c.fillText(r.keys || '-', c1, ry); c.fillStyle = '#9fd6a8'; c.fillText(r.pad || '-', c2, ry); c.fillStyle = '#cde'; c.fillText(r.does, c3, ry);
      ry += 17;
    }
    padPicture(c, w / 2 - 190, y + ph - 218);
    if (window.Stealth && Stealth.on && pw >= 860) for (const [lines, tx] of [[HIDE, x + 20], [SIGNS, w / 2 + 200]]) {
      c.textAlign = 'left';
      lines.forEach((s, i) => { c.font = (i ? '' : 'bold ') + '11px monospace'; c.fillStyle = i ? '#b8c4d6' : '#ffd95a'; c.fillText(s, tx, y + ph - 196 + i * 15 + (i ? 4 : 0)); });
    }
  });
  on('reset', () => { C.open = false; });
  fill();
})();
