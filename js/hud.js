'use strict';
// Tiny Bug Hunter — what is drawn over the picture: hearts, weapon, tools, messages. Other files add to it with on('hud', (ctx, w, h) => ...).

// ================= HUD =================
function panel(x, y, w, h) { hx.fillStyle = 'rgba(10,10,14,0.78)'; hx.fillRect(x, y, w, h); hx.strokeStyle = 'rgba(255,255,255,0.25)'; hx.lineWidth = 1; hx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
// the red flash of a hit on him now (js/core.js flashHit): how strong at the edges (a), and the way to where it came from
// (ang: radians off straight ahead, clockwise, null when it came from nowhere); null when none shows
function hitFx() {
  const f = 1 - (time - p.hitAt) / HIT.t;
  if (!(f > 0 && f <= 1) || state !== 'play') return null;
  let ang = null;
  if (p.hitDir) { const dx = p.hitX - p.x, dz = p.hitZ - p.z, s = Math.sin(p.yaw), c = Math.cos(p.yaw); ang = Math.atan2(dx * c + dz * s, dx * s - dz * c); }
  return { a: 0.8 * p.hitK * f, ang };
}
function drawHud() {
  const w = hud.width, h = hud.height, cx = w / 2, cy = h / 2;
  hx.clearRect(0, 0, w, h);
  if (state === 'title') return;
  if (window.Killcam && Killcam.drawing) { Killcam.hud(hx, w, h); return; }      // (the replay has its own: js/killcam.js)
  if (window.Parts && Parts.lifting) { Parts.fade(hx, w, h); return; }      // (his ship going up: nothing over the picture but the fade)
  fire('lens', hx, w, h);
  const hit = hitFx();
  if (hit) {      // red at the edges, the middle clear; the arc toward the hit, past the crosshair
    const g = hx.createRadialGradient(cx, cy, Math.min(w, h) * 0.3, cx, cy, Math.hypot(w, h) / 2);
    g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(0.5, 'rgba(230,0,0,' + (hit.a * 0.45).toFixed(3) + ')'); g.addColorStop(1, 'rgba(200,0,0,' + hit.a.toFixed(3) + ')');
    hx.fillStyle = g; hx.fillRect(0, 0, w, h);
    if (hit.ang != null) { const c = hit.ang - Math.PI / 2; hx.strokeStyle = 'rgba(255,40,40,' + Math.min(1, hit.a * 1.5).toFixed(3) + ')'; hx.lineWidth = 9; hx.lineCap = 'round'; hx.beginPath(); hx.arc(cx, cy, Math.min(w, h) * 0.36, c - 0.35, c + 0.35); hx.stroke(); hx.lineCap = 'butt'; }
  }
  if (!(p.zoom > 1.6)) { hx.strokeStyle = '#fff'; hx.lineWidth = 2; hx.beginPath(); hx.moveTo(cx - 9, cy); hx.lineTo(cx - 3, cy); hx.moveTo(cx + 3, cy); hx.lineTo(cx + 9, cy); hx.moveTo(cx, cy - 9); hx.lineTo(cx, cy - 3); hx.moveTo(cx, cy + 3); hx.lineTo(cx, cy + 9); hx.stroke(); }      // (through a scope, it has its own)
  if (p.grapple && aimHit && aimHit.b.mat === 'W') { hx.strokeStyle = '#6f6'; hx.beginPath(); hx.arc(cx, cy, 14, 0, 6.283); hx.stroke(); }
  hx.textAlign = 'left'; hx.font = 'bold 14px monospace';
  panel(10, 10, 290, p.jet ? 66 : 50);
  for (let i = 0; i < Math.max(p.maxhp, Math.ceil(p.hp)); i++) { const f = clamp(p.hp - i, 0, 1), over = i >= p.maxhp; if (!over) { hx.fillStyle = '#422'; hx.fillRect(20 + i * 16, 18, 12, 12); } if (f > 0) { hx.fillStyle = over ? '#eef4ff' : '#f46';      // (over his own hearts, white: the Sugar Cube's, js/powerups.js)
    hx.fillRect(20 + i * 16, 18, Math.max(1, Math.round(12 * f)), 12); } }      // (part of a heart: the Deathmatch, js/deathmatch.js)
  const wd = WEAPONS[p.weapons[p.wi]]; hx.fillStyle = `rgb(${wd.color.map(v => v * 255 | 0)})`; hx.fillText(wd.name, 20, 50);
  let ix = 240; for (const [f, c] of [['gloves', '#3ad16b'], ['grapple', '#e8e2c0'], ['jet', '#f39a1d']]) { hx.fillStyle = p[f] ? c : '#333'; hx.fillRect(ix, 38, 14, 14); ix += 18; }
  hx.fillStyle = p.torch === false ? '#333' : '#fff2b0'; hx.beginPath(); hx.arc(227, 45, 6, 0, 6.283); hx.fill();      // his flashlight: lit, or switched off (X)
  if (p.jet) { hx.fillStyle = '#333'; hx.fillRect(20, 60, 270, 8); hx.fillStyle = '#f39a1d'; hx.fillRect(20, 60, 270 * clamp(p.fuel / p.maxFuel, 0, 1), 8); }
  if (crumbTotal) { panel(w - 160, 10, 150, 30); hx.fillStyle = '#ffd95a'; hx.fillText('Crumbs ' + p.crumbs + '/' + crumbTotal, w - 148, 30); }
  hx.textAlign = 'center';
  if (p.cling) { hx.fillStyle = '#3ad16b'; hx.fillText('CLIMBING', cx, cy + 40); }
  else if (p.creep) { hx.fillStyle = '#9fb0c8'; hx.font = 'bold 11px monospace'; hx.fillText('CROUCHED', cx, cy + 40); hx.font = 'bold 14px monospace'; }
  // his stamina, under the crosshair, only while he runs or gets his breath back: red and flashing while he is winded
  if (state === 'play' && (p.stam < 1 || p.winded > 0)) {
    const bw = 84, wd = p.winded > 0;
    hx.fillStyle = 'rgba(10,10,14,0.6)'; hx.fillRect(cx - bw / 2 - 1, cy + 20, bw + 2, 6);
    hx.fillStyle = wd ? (Math.sin(time * 16) > 0 ? '#ff5a4a' : '#7a2a22') : p.stam < 0.15 ? '#e0a040' : '#e8ecf4';
    hx.fillRect(cx - bw / 2, cy + 21, bw * (wd ? 1 - p.winded / 3 : p.stam), 4);
  }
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
