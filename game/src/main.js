// Emberfall Tactics — game flow, HUD panels, mouse + keyboard input, screenshot staging.
import { COLS, ROWS, TILE, CLASSES, MISSIONS } from './data.js';
import { newGame, reachable, attackTilesFrom, pathTo, forecast, strike, checkEnd, planEnemy, unitAt, tileAt, alive, key, dist } from './engine.js';
import { drawBoard, drawMinimap } from './render.js';
import { sfx, setSound } from './audio.js';

const $ = id => document.getElementById(id);
const board = $('board'), bctx = board.getContext('2d');
const mini = $('minimap'), mctx = mini.getContext('2d');
let g = newGame(0), busy = false, soundOn = true;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function log(t, c = '') { g.log.push({ t, c }); if (g.log.length > 40) g.log.shift(); renderLog(); }
function renderLog() { $('log').innerHTML = g.log.slice(-5).map(l => `<li class="${l.c}">${l.t}</li>`).join(''); }

function select(unit) {
  g.selected = unit;
  if (unit) {
    g.reach = reachable(g, unit);
    g.attackTiles = attackTilesFrom(g, unit, g.reach);
    g.cursor = { x: unit.x, y: unit.y };
    sfx.select();
  } else { g.reach = new Map(); g.attackTiles = new Set(); g.path = []; }
  updateHUD();
}

function unitPanel(u) {
  if (!u) return 'Select a blue hero. Blue tiles = movement range, red tiles = strike range after moving. Terrain matters: forests +20 avoid, hills +2 DEF, forts heal.';
  const c = CLASSES[u.cls], t = tileAt(g, u.x, u.y);
  const frac = Math.round(100 * u.hp / u.maxhp);
  return `<div class="unitHead"><div class="portrait" style="background:${u.col}">${u.icon}</div>
    <div><div class="unitName">${u.name}</div><div>${c.label} · ${u.title}</div>
    <div>${u.side === 'player' ? '🟦 Ember Company' : '🟥 Enemy'} · on ${t.name}${t.def ? ` (+${t.def} DEF)` : ''}${t.avo ? ` (+${t.avo} avoid)` : ''}</div></div></div>
    <div class="hpbar ${frac <= 30 ? 'low' : ''}"><i style="width:${frac}%"></i></div>
    <div>HP <b>${u.hp}/${u.maxhp}</b> · Move ${u.move} · Range ${u.range[0]}–${u.range[1]} · Weapon ${u.weapon}${u.acted ? ' · ✓ acted' : ''}${u.burn ? ' · 🔥 burning' : ''}</div>
    <div class="statGrid"><span>ATK <b>${u.atk}</b></span><span>DEF <b>${u.def}</b></span><span>SPD <b>${u.spd}</b></span><span>SKL <b>${u.skl}</b></span></div>
    <div class="ability">✦ ${c.ability}</div>`;
}

function forecastHTML(att, def) {
  const f = forecast(g, att, def);
  const triTxt = f.tri > 0 ? '▲ triangle advantage' : f.tri < 0 ? '▼ triangle disadvantage' : '— neutral triangle';
  const counter = f.counter
    ? `<div class="vs"><span>↩ ${def.name} counter</span><span><span class="big">${f.counter.dmg}</span> dmg · ${f.counter.hit}% hit</span></div>`
    : `<div class="vs"><span>↩ counter</span><span class="safe">none — out of range!</span></div>`;
  return `<div class="vs"><span><b>${att.name}</b> → <b>${def.name}</b></span><span class="${f.kills ? 'kill' : ''}">${f.kills ? '☠ LETHAL' : def.hp + ' HP left after: ' + Math.max(0, def.hp - f.dmg)}</span></div>
    <div class="vs"><span>Damage</span><span><span class="big">${f.dmg}</span> × ${f.hit}% hit · ${f.crit}% crit (×2)</span></div>
    ${counter}
    <div>${triTxt} · ${def.name} on ${f.terrain}${f.avo ? ` (+${f.avo} avoid)` : ''}${f.flank ? ' · flanking ally!' : ''}</div>
    <div>Click the enemy to strike.</div>`;
}

function updateHUD() {
  $('phaseLabel').textContent = g.over ? (g.over.win ? 'VICTORY' : 'DEFEAT') : g.phase === 'player' ? 'PLAYER PHASE' : 'ENEMY PHASE';
  $('phaseLabel').className = g.phase === 'enemy' ? 'enemy' : '';
  $('turnLabel').textContent = `Turn ${Math.min(g.turn, g.mission.turnLimit)} / ${g.mission.turnLimit} · ${alive(g, 'enemy').length} foes left`;
  $('missionTabs').innerHTML = MISSIONS.map((m, i) =>
    `<button data-m="${i}" class="${i === g.missionIdx ? 'on' : ''}">${i + 1}. ${m.name}</button>`).join('');
  document.querySelectorAll('#missionTabs button').forEach(b => b.onclick = () => startMission(+b.dataset.m));
  // initiative bar: every living unit by speed
  const order = [...alive(g)].sort((a, b) => b.spd - a.spd);
  $('initiative').innerHTML = '<span class="cap">TURN ORDER ▸</span>' + order.map(u =>
    `<span class="init ${u.side === 'player' ? 'p' : 'e'} ${u.acted ? 'done' : ''} ${g.selected === u ? 'sel' : ''}"><span class="dot" style="background:${u.col}">${u.icon}</span>${u.name.split(' ').pop()} ${u.hp}♥</span>`).join('');
  const foes = alive(g, 'enemy').length, heroes = alive(g, 'player').length;
  $('objectiveTitle').textContent = `⚑ Mission ${g.missionIdx + 1} — ${g.mission.name}`;
  const bonusDone = g.missionIdx === 0 ? g.losses === 0 : g.missionIdx === 1 ? (g.over?.win && g.turn <= 10) : g.kills >= 9;
  $('objectiveList').innerHTML =
    `<li class="${g.over?.win ? 'done' : 'todo'}">${g.over?.win ? '☑' : '☐'} ${g.mission.objective}</li>
     <li class="${bonusDone ? 'done' : 'todo'}">${bonusDone ? '☑' : '☐'} ${g.mission.bonus}</li>
     <li class="todo">☐ Finish by turn ${g.mission.turnLimit} (now turn ${Math.min(g.turn, g.mission.turnLimit)})</li>`;
  $('scoreRow').textContent = `Heroes ${heroes}/6 · Enemies ${foes}/${g.mission.enemies.length} · Slain ${g.kills} · Fallen ${g.losses} · Score ${g.kills * 100 + heroes * 25 - g.turn * 5}`;
  const focus = (g.hover && unitAt(g, g.hover.x, g.hover.y)) || g.selected;
  $('unitBody').innerHTML = unitPanel(focus);
  const sel = g.selected;
  if (sel && focus && focus.side === 'enemy' && dist(sel, focus) >= sel.range[0] && dist(sel, focus) <= sel.range[1] && !sel.acted)
    $('forecastBody').innerHTML = forecastHTML(sel, focus);
  else if (sel && !sel.acted)
    $('forecastBody').innerHTML = `${sel.name} ready: move on blue, then click a foe in red range (${sel.range[0]}–${sel.range[1]} tiles) for a full forecast. ${CLASSES[sel.cls].ability}`;
  const cur = g.hover || g.cursor;
  if (cur) {
    const t = tileAt(g, cur.x, cur.y);
    $('terrainInfo').innerHTML = `<b>${t.name}</b> (${cur.x + 1},${cur.y + 1})<br>move cost ${t.cost > 90 ? 'impassable' : t.cost} · +${t.def} DEF · +${t.avo} avoid${t.heal ? ` · heals ${t.heal}/turn` : ''}`;
  }
  $('legend').textContent = '🌲 forest +avoid · ⛰ hill +DEF · 🏠 village heals · 🏰 fort +3 DEF';
  $('waitBtn').disabled = !sel || sel.acted || busy || g.phase !== 'player';
  $('healBtn').disabled = !(sel && CLASSES[sel.cls].heals && !sel.acted && !busy && g.phase === 'player');
  $('endBtn').disabled = busy || g.phase !== 'player' || !!g.over;
  renderLog();
}

async function animateMove(unit, path) {
  for (const step of path.slice(1)) {
    const sx = unit.px, sy = unit.py;
    for (let i = 1; i <= 6; i++) { unit.px = sx + (step.x - sx) * i / 6; unit.py = sy + (step.y - sy) * i / 6; await sleep(24); }
    unit.px = step.x; unit.py = step.y;
  }
  unit.x = unit.px; unit.y = unit.py;
}

function afterAction() {
  const end = checkEnd(g);
  if (end && !g.over) {
    g.over = end;
    if (end.win) sfx.win(); else sfx.lose();
    log(end.why, end.win ? 'gold' : 'bad');
    const next = g.missionIdx < 2 && end.win;
    $('banner').innerHTML = `<div class="card"><h1>${end.win ? '⚑ VICTORY' : '☠ DEFEAT'}</h1>
      <p>${end.why}<br>Turn ${Math.min(g.turn, g.mission.turnLimit)} · ${g.kills} slain · ${g.losses} fallen · score ${g.kills * 100 + alive(g, 'player').length * 25 - g.turn * 5}</p>
      <button id="bannerBtn">${next ? 'Next mission ▸ ' + MISSIONS[g.missionIdx + 1].name : 'Play again ↺'}</button></div>`;
    $('banner').classList.remove('hidden');
    $('bannerBtn').onclick = () => startMission(next ? g.missionIdx + 1 : g.missionIdx);
  }
  updateHUD();
  return !!end;
}

async function playerAttack(att, def) {
  busy = true; updateHUD();
  const before = def.hp;
  for (const e of strike(g, att, def)) log(e.t, e.c);
  if (def.hp === 0) sfx.death(); else if (def.hp < before) sfx.hit(); else sfx.miss();
  att.acted = true;
  await sleep(650);
  busy = false;
  select(alive(g, 'player').find(u => !u.acted) || null);
  if (!afterAction()) maybeAutoEnd();
}

function maybeAutoEnd() {
  if (g.phase === 'player' && !g.over && alive(g, 'player').every(u => u.acted)) endTurn();
}

async function handleTile(x, y) {
  if (busy || g.over || g.phase !== 'player') return;
  g.cursor = { x, y };
  const clicked = unitAt(g, x, y);
  const sel = g.selected;
  if (sel && !sel.acted && clicked && clicked.side === 'enemy' &&
      dist(sel, clicked) >= sel.range[0] && dist(sel, clicked) <= sel.range[1]) {
    return playerAttack(sel, clicked);
  }
  if (clicked && clicked.side === 'player') { select(clicked); return; }
  if (sel && !sel.acted && g.reach.has(key(x, y)) && !(x === sel.x && y === sel.y)) {
    busy = true;
    const path = pathTo(g.reach, x, y);
    sel.movedDist = g.reach.get(key(x, y)).cost;
    sfx.move();
    await animateMove(sel, path);
    busy = false;
    log(`${sel.name} moves to ${tileAt(g, x, y).name} (${x + 1},${y + 1}). Now strike, heal or Wait.`);
    select(sel);
    afterAction();
    return;
  }
  if (clicked) { g.hover = { x, y }; updateHUD(); }
}

async function endTurn() {
  if (busy || g.over || g.phase !== 'player') return;
  busy = true; g.phase = 'enemy'; g.selected = null; g.reach = new Map(); g.attackTiles = new Set();
  log(`— Enemy phase, turn ${g.turn} —`, 'bad'); sfx.turn(); updateHUD();
  await sleep(600);
  for (const foe of alive(g, 'enemy')) {
    if (g.over) break;
    const plan = planEnemy(g, foe);
    if (plan && (plan.x !== foe.x || plan.y !== foe.y)) {
      const reach = reachable(g, foe);
      foe.movedDist = plan.cost;
      await animateMove(foe, pathTo(reach, plan.x, plan.y));
    }
    if (plan?.target && plan.target.hp > 0 && dist(foe, plan.target) >= foe.range[0] && dist(foe, plan.target) <= foe.range[1]) {
      for (const e of strike(g, foe, plan.target)) log(e.t, e.c);
      sfx.hit();
      await sleep(620);
    } else await sleep(220);
    updateHUD();
    if (afterAction()) break;
  }
  if (!g.over) {
    g.turn++; g.phase = 'player';
    for (const u of alive(g)) {
      u.acted = false; u.movedDist = 0;
      const t = tileAt(g, u.x, u.y);
      if (t.heal && u.hp < u.maxhp) { u.hp = Math.min(u.maxhp, u.hp + t.heal); log(`${u.name} rests at ${t.name}: +${t.heal} HP.`, 'good'); }
      if (u.burn > 0) { u.hp = Math.max(1, u.hp - u.burn); log(`${u.name} burns for ${u.burn}.`, 'bad'); u.burn = 0; }
    }
    log(`— Player phase, turn ${g.turn} —`, 'gold'); sfx.turn();
    select(alive(g, 'player')[0] || null);
    afterAction();
  }
  busy = false; updateHUD();
}

function startMission(idx) {
  g = newGame(idx); busy = false;
  $('banner').classList.add('hidden');
  select(alive(g, 'player')[0]);
  updateHUD();
}

// ---- input ----
function tileFromEvent(e) {
  const r = board.getBoundingClientRect();
  const x = Math.floor((e.clientX - r.left) / r.width * COLS);
  const y = Math.floor((e.clientY - r.top) / r.height * ROWS);
  return (x >= 0 && y >= 0 && x < COLS && y < ROWS) ? { x, y } : null;
}
board.addEventListener('mousemove', e => {
  const t = tileFromEvent(e);
  if (!t) return;
  g.hover = t; g.cursor = t;
  g.path = (g.selected && g.reach.has(key(t.x, t.y))) ? pathTo(g.reach, t.x, t.y) : [];
  updateHUD();
});
board.addEventListener('click', e => { const t = tileFromEvent(e); if (t) handleTile(t.x, t.y); });
$('endBtn').onclick = endTurn;
$('restartBtn').onclick = () => startMission(g.missionIdx);
$('waitBtn').onclick = () => {
  if (!g.selected) return;
  g.selected.acted = true; log(`${g.selected.name} waits, guard up.`);
  select(alive(g, 'player').find(u => !u.acted) || null); maybeAutoEnd();
};
$('healBtn').onclick = () => {
  const sel = g.selected; if (!sel) return;
  const hurt = alive(g, 'player').filter(u => u !== sel && u.hp < u.maxhp && dist(sel, u) <= 2)
    .sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0];
  if (!hurt) { log('No wounded ally within 2 tiles of Odette.', 'bad'); return; }
  hurt.hp = Math.min(hurt.maxhp, hurt.hp + 12);
  g.floaters.push({ x: hurt.x, y: hurt.y, text: '+12', col: '#7ae87a', t: 0 });
  log(`Odette mends ${hurt.name} for 12 HP (${hurt.hp}/${hurt.maxhp}).`, 'good'); sfx.heal();
  sel.acted = true;
  select(alive(g, 'player').find(u => !u.acted) || null); maybeAutoEnd();
};
$('soundBtn').onclick = () => { soundOn = !soundOn; setSound(soundOn); $('soundBtn').textContent = soundOn ? '♪ Sound on' : '♪ Sound off'; };

document.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft') g.cursor.x = Math.max(0, g.cursor.x - 1);
  else if (k === 'arrowright') g.cursor.x = Math.min(COLS - 1, g.cursor.x + 1);
  else if (k === 'arrowup') g.cursor.y = Math.max(0, g.cursor.y - 1);
  else if (k === 'arrowdown') g.cursor.y = Math.min(ROWS - 1, g.cursor.y + 1);
  else if (k === 'enter') { handleTile(g.cursor.x, g.cursor.y); return; }
  else if (k === 'escape') { select(null); return; }
  else if (k === 'e') { endTurn(); return; }
  else if (k === ' ') { e.preventDefault(); $('waitBtn').click(); return; }
  else if (k === 'tab') {
    e.preventDefault();
    const ready = alive(g, 'player').filter(u => !u.acted);
    if (ready.length) select(ready[(ready.indexOf(g.selected) + 1) % ready.length]);
    return;
  } else return;
  e.preventDefault();
  g.hover = { ...g.cursor };
  g.path = (g.selected && g.reach.has(key(g.cursor.x, g.cursor.y))) ? pathTo(g.reach, g.cursor.x, g.cursor.y) : [];
  updateHUD();
});

// ---- screenshot staging: real game states, mid-battle, for the dossier cover ----
function stage(shot) {
  const set = (name, x, y, hp, acted = false) => {
    const u = g.units.find(u => u.name === name);
    if (u) { u.x = u.px = x; u.y = u.py = y; if (hp) u.hp = hp; u.acted = acted; }
    return u;
  };
  if (shot === '1') {
    g.turn = 3; g.kills = 1;
    set('Kael', 6, 3, 24); set('Thorne', 5, 4, 27); set('Mira', 6, 1, 22);
    set('Sera', 4, 5, 17); set('Wren', 7, 5, 19); set('Odette', 4, 3, 21, true);
    set('Ghor', 8, 3, 18); set('Vex', 9, 4, 26); set('Skit', 9, 1, 14);
    set('Marr', 9, 7, 25); set('Ullo', 8, 6, 32); set('Nyssa', 10, 5, 19);
    set('Captain Rook', 10, 3, 29);
    g.log = [
      { t: 'Raiders burned the mill at dawn. Hold Sarn Bridge!', c: 'gold' },
      { t: 'Mira hits Skit for 8 from Ashen Hill (92% hit)', c: 'good' },
      { t: 'Ghor hits Kael for 6 — bridge held (24/30 HP)', c: 'bad' },
      { t: 'Wren backstabs a raider — SLAIN! (crit ×2)', c: 'good' },
      { t: 'Odette mends Sera for 12 HP (17/20).', c: 'good' },
      { t: '— Player phase, turn 3 —', c: 'gold' },
    ];
    select(g.units.find(u => u.name === 'Mira'));
    g.hover = { x: 9, y: 1 }; g.cursor = { x: 9, y: 1 };
    g.path = pathTo(g.reach, 7, 2);
  } else if (shot === '2') {
    startMission(1);
    g.turn = 5; g.kills = 3;
    set('Kael', 7, 5, 19); set('Thorne', 5, 6, 22); set('Mira', 5, 3, 15);
    set('Sera', 8, 3, 20); set('Wren', 8, 4, 12); set('Odette', 6, 4, 18, true);
    set('Hask', 8, 5, 21); set('Pell', 9, 3, 26); set('Mother Vail', 10, 2, 18);
    set('Cinder', 8, 2, 19); set('Boro', 10, 6, 32); set('Fenwick', 9, 8, 25);
    set('Ivo', 11, 4, 21); set('Sable', 11, 7, 26);
    g.log = [
      { t: 'Hexers ring the chapel bell backwards — silence them.', c: 'gold' },
      { t: 'Sera emberbursts Cinder for 11 (ignores half DEF)', c: 'good' },
      { t: 'Hask hits Kael for 7 at Bell Causeway', c: 'bad' },
      { t: 'Thorne charges 5 tiles: +3 damage, Lancer slain!', c: 'good' },
      { t: 'Wren is burning 🔥 — Odette, mend her!', c: 'bad' },
      { t: '— Player phase, turn 5 — seize the fort (T)', c: 'gold' },
    ];
    const wren = g.units.find(u => u.name === 'Wren'); if (wren) wren.burn = 2;
    select(g.units.find(u => u.name === 'Sera'));
    g.hover = { x: 8, y: 2 }; g.cursor = { x: 8, y: 2 };
  } else if (shot === '3' || shot === '4') {
    startMission(2);
    g.turn = 8; g.kills = 6;
    set('Kael', 9, 1, 21); set('Thorne', 8, 3, 16); set('Mira', 7, 2, 22);
    set('Sera', 8, 5, 13); set('Wren', 10, 3, 18); set('Odette', 8, 4, 20, true);
    set('Warlord Kharzun', 10, 1, 27); set('Gatewarden Osk', 8, 2, 11);
    set('Yara', 11, 3, 21); set('Ashmother', 9, 0, 9); set('Mireille', 10, 5, 26);
    set('Karg', 9, 7, 20);
    for (const n of ['Durg', 'Vandal', 'Tommas']) { const u = g.units.find(u => u.name === n); if (u) u.hp = 0; }
    g.log = [
      { t: 'Kharzun lit the sky over Emberfall. Take the keep!', c: 'gold' },
      { t: 'Mira hits Ashmother for 9 from the Ember Road', c: 'good' },
      { t: 'Kharzun counters Thorne for 11 — boss hits hard!', c: 'bad' },
      { t: 'Sera emberbursts the gate: Gatewarden at 11 HP', c: 'good' },
      { t: 'Odette mends Kael for 12 HP (21/30).', c: 'good' },
      { t: '— Player phase, turn 8 — slay the Warlord!', c: 'gold' },
    ];
    select(g.units.find(u => u.name === 'Kael'));
    g.hover = { x: 10, y: 1 }; g.cursor = { x: 10, y: 1 };
    if (shot === '4') {
      const boss = g.units.find(u => u.name === 'Warlord Kharzun'); boss.hp = 0; g.kills = 9;
      for (const u of alive(g, 'enemy')) u.hp = 0;
      log('CRIT! Kael hits Warlord Kharzun for 22 — SLAIN!', 'good');
      afterAction();
    }
  }
  updateHUD();
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stage(shot); else { select(alive(g, 'player')[0]); updateHUD(); }

function frame(time) {
  drawBoard(bctx, g, time);
  drawMinimap(mctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
