// Tiny Bug Hunter — js/toast.js: the pickup cards. One place for every "you picked that up" notice: a small card at the right edge
// of the screen, under the crumb / nest panel, newest at the bottom (the old Half-Life pickup history), so a pickup never wipes
// the big message at the bottom or sits on the hearts, the poison bar or the crosshair.
//   Toast.add({ key, title, sub, color, n, bar, grey })
//     key     cards of one key picked up within Toast.tune.merge seconds become one card ("+16 pins  x2") and its time starts again
//     title   the name, in capitals ("PIN RIFLE")        color   [r, g, b] 0..1 (PICK_COLOR[kind]) for the chip and the title
//     sub     the second line: a string, or a function (card) => string, asked each frame (card.n: how many were added up,
//             card.times: how many pickups it stands for)   n   what this pickup adds to card.n (8 pins)
//     bar     [was, now] 0..1: a small bar, how full before and after (merged cards keep the first 'was')
//     grey    a refusal ("PINS FULL"): grey, never counted up
//   Toast.first(kind)   true the first time it is asked for that kind since the page loaded (in Deathmatch never): the long how-to text goes in the
//                       bottom panel (say()) only then; the card carries the short version every time
//   Toast.cards         the cards showing now, oldest first (the tests read it)
// Every number is in Toast.tune. tools/test-toast.js tests it.
(function () {
  'use strict';
  const T = {
    life: 3.2, fade: 0.4,     // seconds a card stays, and how long it takes to fade out after
    slide: 0.18,              // seconds it takes to slide in from the right
    most: 4,                  // cards at once: one more and the oldest starts fading early
    merge: 2.5,               // the same thing again within this long joins its card
    w: 236, h: 40, gap: 6,    // a card's size on the screen, and the gap between two
    top: { campaign: 50, sandbox: 140 }      // where the first card sits: under the Crumbs panel, under the sandbox's panel and its points
  };
  const cards = [], told = new Set();
  const TO = window.Toast = { tune: T, cards, add, first };

  function first(kind) { if (MODE === 'deathmatch' || told.has(kind)) return false; told.add(kind); return true; }      // (Deathmatch: never, its cards say enough; Greg 12-20)
  function add(o) {
    const old = o.key && cards.find(c => c.key === o.key && c.t < T.merge && c.t < T.life);
    if (old) {
      old.t = Math.min(old.t, T.slide);          // (its time starts again; it does not slide in again)
      old.title = o.title || old.title; old.sub = o.sub === undefined ? old.sub : o.sub; old.color = o.color || old.color;
      if (!o.grey) { old.n += o.n || 0; old.times++; }
      if (o.bar && old.bar) old.bar[1] = o.bar[1]; else if (o.bar) old.bar = o.bar.slice();
      return old;
    }
    const c = { key: o.key || '', title: o.title || '', sub: o.sub === undefined ? '' : o.sub, color: o.color || [1, 1, 1], n: o.n || 0, times: 1, bar: o.bar ? o.bar.slice() : null, grey: !!o.grey, t: 0 };
    cards.push(c);
    const live = cards.filter(c => c.t < T.life);
    for (let i = 0; i < live.length - T.most; i++) live[i].t = T.life;      // too many: the oldest fade now
    return c;
  }
  const line = c => typeof c.sub === 'function' ? c.sub(c) : c.sub;
  TO.text = c => [c.title, line(c)];

  on('update', dt => { for (let i = cards.length - 1; i >= 0; i--) if ((cards[i].t += dt) >= T.life + T.fade) cards.splice(i, 1); });
  on('reset', () => { cards.length = 0; });
  on('hud', (c, w, h) => {
    if (!cards.length || state === 'title') return;
    let y = S.mode === 'campaign' ? T.top.campaign : T.top.sandbox + (window.Parts && Parts.on ? 30 : 0);      // (the parts' row: js/parts.js)
    for (const k of cards) {
      const a = k.t > T.life ? 1 - (k.t - T.life) / T.fade : 1, in_ = Math.min(1, k.t / T.slide), x = w - 10 - T.w + (1 - in_) * (T.w + 10);
      const rgb = k.grey ? '150,154,164' : k.color.map(v => v * 255 | 0).join();
      c.globalAlpha = Math.max(0, a);
      c.fillStyle = 'rgba(10,10,14,0.78)'; c.fillRect(x, y, T.w, T.h); c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1; c.strokeRect(x + 0.5, y + 0.5, T.w - 1, T.h - 1);
      c.fillStyle = 'rgb(' + rgb + ')'; c.fillRect(x + 8, y + 8, 6, T.h - 16);                  // the chip, in the thing's own colour
      c.textAlign = 'left'; c.font = 'bold 13px monospace'; c.fillText(k.title, x + 22, y + 17);
      c.font = '11px monospace'; c.fillStyle = k.grey ? '#8a8e98' : '#dde4ee'; c.fillText(String(line(k) || '').slice(0, 30), x + 22, y + 32);
      if (k.bar) {                                                                              // how full: what it was, and what was added
        const bw = 48, bx = x + T.w - bw - 10, by = y + 10;
        c.fillStyle = '#2a2d36'; c.fillRect(bx, by, bw, 5);
        c.fillStyle = '#fff'; c.fillRect(bx, by, bw * clamp(k.bar[1], 0, 1), 5);
        c.fillStyle = 'rgb(' + rgb + ')'; c.fillRect(bx, by, bw * clamp(k.bar[0], 0, 1), 5);
      }
      y += (T.h + T.gap) * Math.min(1, a * 2);                                                  // (a fading card gives its place up as it goes)
    }
    c.globalAlpha = 1; c.textAlign = 'left';
  });
})();
