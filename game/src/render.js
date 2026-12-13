// Emberfall Tactics — canvas renderer: painted terrain, cloaked units, overlays, minimap.
import { COLS, ROWS, TILE, TERRAIN } from './data.js';
import { key, tileAt } from './engine.js';

const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 974634) >>> 0; h = (h ^ (h >> 13)) * 1274126177 >>> 0; return ((h ^ (h >> 16)) >>> 0) / 4294967295; };

function drawTile(ctx, g, x, y, time) {
  const ch = g.map[y][x], t = TERRAIN[ch], px = x * TILE, py = y * TILE;
  ctx.fillStyle = (x + y) % 2 ? t.col : t.col2;
  ctx.fillRect(px, py, TILE, TILE);
  // speckled ground texture, deterministic per tile
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = hash(x, y, i) > 0.5 ? 'rgba(255,255,230,0.10)' : 'rgba(0,0,0,0.10)';
    ctx.fillRect(px + 4 + hash(x, y, i + 20) * 54, py + 4 + hash(x, y, i + 40) * 54, 3, 2);
  }
  if (ch === '.' || ch === 'R') for (let i = 0; i < 4; i++) {
    const gx = px + 8 + hash(x, y, i + 60) * 48, gy = py + 10 + hash(x, y, i + 80) * 44;
    ctx.strokeStyle = 'rgba(46,90,34,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 7); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 8); ctx.stroke();
    if (hash(x, y, i + 90) > 0.72) { ctx.fillStyle = '#ffd94a'; ctx.beginPath(); ctx.arc(gx + 8, gy - 4, 2.4, 0, 7); ctx.fill(); }
  }
  if (ch === 'F') for (let i = 0; i < 3; i++) drawTree(ctx, px + 14 + i * 18 + hash(x, y, i) * 6, py + 20 + (i % 2) * 22);
  if (ch === 'H') {
    ctx.fillStyle = '#8a6c42';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 50); ctx.lineTo(px + 32, py + 14); ctx.lineTo(px + 56, py + 50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath(); ctx.moveTo(px + 25, py + 25); ctx.lineTo(px + 32, py + 14); ctx.lineTo(px + 39, py + 25); ctx.lineTo(px + 32, py + 30); ctx.closePath(); ctx.fill();
  }
  if (ch === '~') {
    ctx.strokeStyle = 'rgba(220,245,255,0.75)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18 + Math.sin(time / 500 + x + i) * 2;
      ctx.beginPath(); ctx.moveTo(px + 6, wy);
      ctx.quadraticCurveTo(px + 20, wy - 5, px + 32, wy);
      ctx.quadraticCurveTo(px + 44, wy + 5, px + 58, wy); ctx.stroke();
    }
  }
  if (ch === 'B') {
    ctx.fillStyle = '#7d7261'; ctx.fillRect(px, py + 10, TILE, 44);
    ctx.strokeStyle = '#5d5344'; ctx.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(px + i * 16, py + 10); ctx.lineTo(px + i * 16, py + 54); ctx.stroke(); }
    ctx.fillStyle = '#a89a82'; ctx.fillRect(px, py + 8, TILE, 5); ctx.fillRect(px, py + 51, TILE, 5);
  }
  if (ch === 'V') drawHouse(ctx, px + 32, py + 34, '#b45f3a');
  if (ch === 'T') drawFort(ctx, px, py);
  if (ch === 'R') {
    ctx.fillStyle = 'rgba(120,90,50,0.35)';
    ctx.fillRect(px + 6, py + 28, 14, 4); ctx.fillRect(px + 28, py + 36, 16, 4); ctx.fillRect(px + 46, py + 24, 12, 4);
  }
  ctx.strokeStyle = 'rgba(40,26,12,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawTree(ctx, cx, cy) {
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(cx - 2, cy + 6, 4, 8);
  ctx.fillStyle = '#2c5527';
  ctx.beginPath(); ctx.moveTo(cx, cy - 16); ctx.lineTo(cx + 11, cy + 8); ctx.lineTo(cx - 11, cy + 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a6e33';
  ctx.beginPath(); ctx.moveTo(cx, cy - 20); ctx.lineTo(cx + 8, cy - 2); ctx.lineTo(cx - 8, cy - 2); ctx.closePath(); ctx.fill();
}

function drawHouse(ctx, cx, cy, roof) {
  ctx.fillStyle = '#e6d3ac'; ctx.fillRect(cx - 15, cy - 8, 30, 20);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(cx - 19, cy - 8); ctx.lineTo(cx, cy - 24); ctx.lineTo(cx + 19, cy - 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(cx - 4, cy, 8, 12);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(cx + 7, cy - 3, 6, 6);
}

function drawFort(ctx, px, py) {
  ctx.fillStyle = '#6e665a'; ctx.fillRect(px + 6, py + 16, 52, 42);
  ctx.fillStyle = '#837a6c';
  for (let i = 0; i < 4; i++) ctx.fillRect(px + 6 + i * 14, py + 8, 9, 12);
  ctx.fillStyle = '#4a4238'; ctx.fillRect(px + 25, py + 34, 14, 24);
  ctx.fillStyle = '#c93a2a';
  ctx.beginPath(); ctx.moveTo(px + 32, py + 2); ctx.lineTo(px + 46, py + 7); ctx.lineTo(px + 32, py + 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3a332a'; ctx.beginPath(); ctx.moveTo(px + 32, py + 2); ctx.lineTo(px + 32, py + 18); ctx.stroke();
}

const WEAPON_DRAW = {
  sword(ctx, x, y) { ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 13, y - 15); ctx.stroke(); ctx.strokeStyle = '#8a5a28'; ctx.beginPath(); ctx.moveTo(x - 3, y + 3); ctx.lineTo(x + 4, y - 4); ctx.stroke(); },
  lance(ctx, x, y) { ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 4, y + 10); ctx.lineTo(x + 12, y - 18); ctx.stroke(); ctx.fillStyle = '#e8eef4'; ctx.beginPath(); ctx.moveTo(x + 12, y - 22); ctx.lineTo(x + 16, y - 12); ctx.lineTo(x + 8, y - 13); ctx.closePath(); ctx.fill(); },
  axe(ctx, x, y) { ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x + 10, y - 14); ctx.stroke(); ctx.fillStyle = '#c8d2dc'; ctx.beginPath(); ctx.arc(x + 12, y - 14, 8, -1.2, 1.4); ctx.fill(); },
  bow(ctx, x, y) { ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 4, y - 4, 14, -1.25, 1.25); ctx.stroke(); ctx.strokeStyle = '#eee'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 8.5, y - 17); ctx.lineTo(x + 8.5, y + 9); ctx.stroke(); },
  tome(ctx, x, y) { ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.arc(x + 10, y - 12, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd94a'; ctx.beginPath(); ctx.arc(x + 10, y - 12, 3, 0, 7); ctx.fill(); },
  dagger(ctx, x, y) { ctx.strokeStyle = '#e8eef4'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10, y - 10); ctx.stroke(); },
  staff(ctx, x, y) { ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 6, y + 12); ctx.lineTo(x + 10, y - 16); ctx.stroke(); ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x + 10, y - 18, 5, 0, 7); ctx.fill(); },
};

function drawUnit(ctx, u, time, selected) {
  const cx = u.px * TILE + 32, cy = u.py * TILE + 36;
  const bob = Math.sin(time / 420 + u.id * 1.7) * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 17, 6, 0, 0, 7); ctx.fill();
  // side ring
  ctx.strokeStyle = u.side === 'player' ? '#57b6ff' : '#ff5a45';
  ctx.lineWidth = selected ? 4 : 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + 19, selected ? 21 + Math.sin(time / 160) * 2 : 19, 7.5, 0, 0, 7); ctx.stroke();
  const dim = u.acted && u.side === 'player';
  ctx.save();
  if (dim) ctx.globalAlpha = 0.55;
  // cloak
  ctx.fillStyle = u.col;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 18 + bob); ctx.lineTo(cx + 14, cy + 18); ctx.lineTo(cx + 6, cy + 14);
  ctx.lineTo(cx, cy + 19); ctx.lineTo(cx - 6, cy + 14); ctx.lineTo(cx - 14, cy + 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.moveTo(cx, cy - 18 + bob); ctx.lineTo(cx + 7, cy + 16); ctx.lineTo(cx - 2, cy + 16); ctx.closePath(); ctx.fill();
  // belt + head + hood/helm
  ctx.fillStyle = '#3a2812'; ctx.fillRect(cx - 9, cy + 4 + bob, 18, 4);
  ctx.fillStyle = '#f0c49a'; ctx.beginPath(); ctx.arc(cx, cy - 20 + bob, 9, 0, 7); ctx.fill();
  ctx.fillStyle = u.cls === 'warlord' ? '#2a2a2a' : u.col;
  ctx.beginPath(); ctx.arc(cx, cy - 23 + bob, 9.5, Math.PI, 0); ctx.fill();
  if (u.cls === 'warlord') { ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center'; ctx.fillText('♛', cx, cy - 30 + bob); }
  if (u.cls === 'cavalier' || u.cls === 'raider') { ctx.fillStyle = '#6a4a2a'; ctx.fillRect(cx - 16, cy + 10, 32, 8); ctx.beginPath(); ctx.arc(cx + 16, cy + 8, 6, 0, 7); ctx.fill(); }
  (WEAPON_DRAW[u.weapon] || WEAPON_DRAW.sword)(ctx, cx + 9, cy - 2 + bob);
  ctx.restore();
  // name + HP bar
  ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  const label = u.name.replace('Warlord ', '').replace('Captain ', 'Cpt. ');
  ctx.fillRect(cx - ctx.measureText(label).width / 2 - 3, cy - 44, ctx.measureText(label).width + 6, 12);
  ctx.fillStyle = u.side === 'player' ? '#bfe3ff' : '#ffc4b8';
  ctx.fillText(label, cx, cy - 34.5);
  const w = 40, frac = Math.max(0, u.hp / u.maxhp);
  ctx.fillStyle = '#20140a'; ctx.fillRect(cx - w / 2 - 1, cy + 24, w + 2, 7);
  ctx.fillStyle = frac > 0.5 ? '#57c84a' : frac > 0.25 ? '#e8b23a' : '#e03a2a';
  ctx.fillRect(cx - w / 2, cy + 25, w * frac, 5);
  ctx.font = 'bold 9px Verdana'; ctx.fillStyle = '#fff';
  ctx.fillText(u.hp + '', cx, cy + 30.5);
  if (dim) { ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Verdana'; ctx.fillText('✓', cx + 17, cy - 24); }
  if (u.burn > 0) { ctx.font = '13px Verdana'; ctx.fillText('🔥', cx - 18, cy - 22); }
}

export function drawBoard(ctx, g, time) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, g, x, y, time);
  // place-name labels
  ctx.font = 'italic bold 12px Georgia'; ctx.textAlign = 'left';
  for (const l of g.mission.labels) {
    const px = l.x * TILE + 5, py = l.y * TILE + 15;
    ctx.fillStyle = 'rgba(30,18,6,0.62)'; ctx.fillRect(px - 3, py - 11, ctx.measureText(l.t).width + 7, 15);
    ctx.fillStyle = '#ffe9bb'; ctx.fillText(l.t, px, py);
  }
  if (g.mission.seize) {
    const s = g.mission.seize;
    ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3;
    ctx.strokeRect(s.x * TILE + 4, s.y * TILE + 4, TILE - 8, TILE - 8);
    ctx.fillStyle = '#ffd94a'; ctx.font = 'bold 11px Verdana'; ctx.textAlign = 'center';
    ctx.fillText('SEIZE', s.x * TILE + 32, s.y * TILE + 60);
  }
  // attack overlay first (red), then movement (blue) so blue stays readable
  if (g.selected && g.phase === 'player') {
    ctx.fillStyle = 'rgba(235,45,30,0.48)';
    for (const k of g.attackTiles) {
      if (g.reach.has(k)) continue;
      const [x, y] = k.split(',').map(Number);
      ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
    }
    ctx.fillStyle = 'rgba(60,140,255,0.42)';
    for (const node of g.reach.values()) ctx.fillRect(node.x * TILE + 2, node.y * TILE + 2, TILE - 4, TILE - 4);
    ctx.strokeStyle = 'rgba(190,225,255,0.9)'; ctx.lineWidth = 2;
    for (const node of g.reach.values()) ctx.strokeRect(node.x * TILE + 2.5, node.y * TILE + 2.5, TILE - 5, TILE - 5);
    // path preview dots
    ctx.fillStyle = '#fff';
    for (const p of g.path) { ctx.beginPath(); ctx.arc(p.x * TILE + 32, p.y * TILE + 32, 5, 0, 7); ctx.fill(); }
  }
  // hover / cursor frame
  const cur = g.hover || g.cursor;
  if (cur) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    const px = cur.x * TILE, py = cur.y * TILE, c = 13;
    for (const [sx, sy, dx, dy] of [[0, 0, 1, 1], [1, 0, -1, 1], [0, 1, 1, -1], [1, 1, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + sx * TILE + dx * 2, py + sy * TILE + dy * c);
      ctx.lineTo(px + sx * TILE + dx * 2, py + sy * TILE + dy * 2);
      ctx.lineTo(px + sx * TILE + dx * c, py + sy * TILE + dy * 2);
      ctx.stroke();
    }
  }
  const sorted = [...g.units].filter(u => u.hp > 0).sort((a, b) => a.py - b.py);
  for (const u of sorted) drawUnit(ctx, u, time, g.selected === u);
  // floating combat text
  ctx.textAlign = 'center'; ctx.font = 'bold 21px Verdana';
  g.floaters = g.floaters.filter(f => f.t < 1.25);
  for (const f of g.floaters) {
    f.t += 0.016;
    const a = Math.max(0, 1 - f.t / 1.25);
    ctx.globalAlpha = a;
    ctx.strokeStyle = '#1a0d04'; ctx.lineWidth = 4;
    const fx = f.x * TILE + 32, fy = f.y * TILE + 8 - f.t * 34;
    ctx.strokeText(f.text, fx, fy); ctx.fillStyle = f.col; ctx.fillText(f.text, fx, fy);
    ctx.globalAlpha = 1;
  }
}

export function drawMinimap(ctx, g) {
  const s = 12;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    ctx.fillStyle = tileAt(g, x, y).col;
    ctx.fillRect(x * s, y * s, s - 1, s - 1);
  }
  for (const u of g.units) {
    if (u.hp <= 0) continue;
    ctx.fillStyle = u.side === 'player' ? '#57b6ff' : '#ff5a45';
    ctx.beginPath(); ctx.arc(u.x * s + 6, u.y * s + 6, g.selected === u ? 5 : 4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke();
  }
}
