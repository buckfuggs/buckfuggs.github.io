'use strict';
// Tiny Bug Hunter — what is drawn over the picture: hearts, weapon, tools, messages. Other files add to it with on('hud', (ctx, w, h) => ...).

// ================= HUD =================
function panel(x, y, w, h) { hx.fillStyle = 'rgba(10,10,14,0.78)'; hx.fillRect(x, y, w, h); hx.strokeStyle = 'rgba(255,255,255,0.25)'; hx.lineWidth = 1; hx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
function drawHud() {
  const w = hud.width, h = hud.height, cx = w / 2, cy = h / 2;
  hx.clearRect(0, 0, w, h);
  if (state === 'title') return;
  fire('lens', hx, w, h);
  if (p.inv > 0.6 && state === 'play') { hx.fillStyle = 'rgba(255,0,0,' + Math.min(0.4, (p.inv - 0.6) * 0.8) + ')'; hx.fillRect(0, 0, w, h); }
  if (!(p.zoom > 1.6)) { hx.strokeStyle = '#fff'; hx.lineWidth = 2; hx.beginPath(); hx.moveTo(cx - 9, cy); hx.lineTo(cx - 3, cy); hx.moveTo(cx + 3, cy); hx.lineTo(cx + 9, cy); hx.moveTo(cx, cy - 9); hx.lineTo(cx, cy - 3); hx.moveTo(cx, cy + 3); hx.lineTo(cx, cy + 9); hx.stroke(); }      // (through a scope, it has its own)
  if (p.grapple && aimHit && aimHit.b.mat === 'W') { hx.strokeStyle = '#6f6'; hx.beginPath(); hx.arc(cx, cy, 14, 0, 6.283); hx.stroke(); }
  hx.textAlign = 'left'; hx.font = 'bold 14px monospace';
  panel(10, 10, 290, p.jet ? 66 : 50);
  for (let i = 0; i < p.maxhp; i++) { hx.fillStyle = i < p.hp ? '#f46' : '#422'; hx.fillRect(20 + i * 16, 18, 12, 12); }
  const wd = WEAPONS[p.weapons[p.wi]]; hx.fillStyle = `rgb(${wd.color.map(v => v * 255 | 0)})`; hx.fillText(wd.name, 20, 50);
  let ix = 240; for (const [f, c] of [['gloves', '#3ad16b'], ['grapple', '#e8e2c0'], ['jet', '#f39a1d']]) { hx.fillStyle = p[f] ? c : '#333'; hx.fillRect(ix, 38, 14, 14); ix += 18; }
  if (p.jet) { hx.fillStyle = '#333'; hx.fillRect(20, 60, 270, 8); hx.fillStyle = '#f39a1d'; hx.fillRect(20, 60, 270 * clamp(p.fuel / p.maxFuel, 0, 1), 8); }
  if (crumbTotal) { panel(w - 160, 10, 150, 30); hx.fillStyle = '#ffd95a'; hx.fillText('Crumbs ' + p.crumbs + '/' + crumbTotal, w - 148, 30); }
  hx.textAlign = 'center';
  if (p.cling) { hx.fillStyle = '#3ad16b'; hx.fillText('CLIMBING', cx, cy + 40); }
  if (queen && queen.awake && !queen.dead) { panel(cx - 200, 10, 400, 26); hx.fillStyle = '#d9a520'; hx.fillRect(cx - 194, 16, 388 * Math.max(0, queen.hp) / queen.maxhp, 14); hx.fillStyle = '#000'; hx.font = 'bold 12px monospace'; hx.fillText((BUGNAME[queen.type] || 'Boss').toUpperCase(), cx, 28); }
  if (msg) { panel(cx - 470, h - 120, 940, 70); hx.fillStyle = '#ff6'; hx.font = 'bold 20px monospace'; hx.fillText(msg.title, cx, h - 92); hx.fillStyle = '#eee'; hx.font = '13px monospace';
    // a line too long for the bar goes on two
    const sub = msg.sub || '', ws = sub.split(' '); let k = ws.length;
    while (k > 1 && hx.measureText(ws.slice(0, k).join(' ')).width > 920) k--;
    if (k === ws.length) hx.fillText(sub, cx, h - 66); else { hx.fillText(ws.slice(0, k).join(' '), cx, h - 70); hx.fillText(ws.slice(k).join(' '), cx, h - 55); }
  }
  else if (hint) { panel(cx - 430, h - 90, 860, 40); hx.fillStyle = '#cde'; hx.font = '13px monospace'; hx.fillText(hint, cx, h - 65); }
  fire('hud', hx, w, h);
}
