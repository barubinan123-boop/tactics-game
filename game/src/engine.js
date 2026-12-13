// Emberfall Tactics — rules engine: movement ranges, combat forecast, AI planning.
import { COLS, ROWS, TERRAIN, CLASSES, BEATS, HEROES, MISSIONS } from './data.js';

export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

let nextId = 1;
function makeUnit(side, cls, name, title, x, y, over = {}) {
  const c = CLASSES[cls];
  return {
    id: nextId++, side, cls, name, title: title || c.label, x, y,
    hp: over.hp ?? c.hp, maxhp: over.hp ?? c.hp,
    atk: over.atk ?? c.atk, def: c.def, spd: c.spd, skl: c.skl,
    move: c.move, range: c.range, weapon: c.weapon, icon: c.icon, col: c.col,
    acted: false, movedDist: 0, burn: 0, px: x, py: y,
  };
}

export function newGame(missionIdx) {
  nextId = 1;
  const m = MISSIONS[missionIdx];
  const units = [];
  HEROES.forEach((h, i) => units.push(makeUnit('player', h.cls, h.name, h.title, m.heroes[i][0], m.heroes[i][1])));
  m.enemies.forEach(e => units.push(makeUnit('enemy', e.cls, e.name, CLASSES[e.cls].label, e.x, e.y, e)));
  return {
    missionIdx, mission: m, map: m.map, units, turn: 1, phase: 'player',
    selected: null, hover: null, cursor: { x: m.heroes[0][0], y: m.heroes[0][1] },
    log: [{ t: m.intro, c: 'gold' }], floaters: [], kills: 0, losses: 0,
    over: null, reach: new Map(), attackTiles: new Set(), path: [],
  };
}

export const tileAt = (g, x, y) => TERRAIN[g.map[y][x]];
export const unitAt = (g, x, y) => g.units.find(u => u.hp > 0 && u.x === x && u.y === y);
export const alive = (g, side) => g.units.filter(u => u.hp > 0 && (!side || u.side === side));

// Dijkstra over terrain costs; enemies block, allies can be passed but not stopped on.
export function reachable(g, unit) {
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, from: null }]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const t = tileAt(g, x, y);
      if (t.cost > 90) continue;
      const occ = unitAt(g, x, y);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > unit.move) continue;
      const k = key(x, y);
      if (!best.has(k) || cost < best.get(k).cost) {
        best.set(k, { x, y, cost, from: key(cur.x, cur.y) });
        queue.push({ x, y, cost });
      }
    }
  }
  for (const [k, v] of [...best]) {
    const occ = unitAt(g, v.x, v.y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

export function pathTo(reach, x, y) {
  const path = [];
  let k = key(x, y);
  while (k && reach.has(k)) { const n = reach.get(k); path.unshift({ x: n.x, y: n.y }); k = n.from; }
  return path;
}

// Tiles this unit could strike after moving (red overlay), and foes it can hit right now.
export function attackTilesFrom(g, unit, reach) {
  const tiles = new Set();
  for (const node of reach.values()) {
    for (let dx = -unit.range[1]; dx <= unit.range[1]; dx++)
      for (let dy = -unit.range[1]; dy <= unit.range[1]; dy++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < unit.range[0] || d > unit.range[1]) continue;
        const x = node.x + dx, y = node.y + dy;
        if (inBounds(x, y)) tiles.add(key(x, y));
      }
  }
  return tiles;
}

function triangleBonus(a, d) {
  if (BEATS[a.weapon] === d.weapon) return 1;
  if (BEATS[d.weapon] === a.weapon) return -1;
  return 0;
}

export function forecast(g, att, def, fromX = att.x, fromY = att.y, movedDist = att.movedDist) {
  const tri = triangleBonus(att, def);
  const dTerr = tileAt(g, def.x, def.y), aTerr = tileAt(g, fromX, fromY);
  const flank = g.units.some(u => u.hp > 0 && u.side === att.side && u !== att && dist(u, def) === 1);
  let hit = 86 + (att.skl - def.spd) * 2 + tri * 15 - dTerr.avo;
  if (att.cls === 'archer' && g.map[fromY][fromX] === 'H') hit += 15;
  if (att.cls === 'brute') hit -= 10;
  hit = Math.max(5, Math.min(99, hit));
  const bulwark = def.cls === 'knight' && g.units.some(u => u.hp > 0 && u.side === def.side && u !== def && dist(u, def) === 1) ? 2 : 0;
  const defTotal = def.def + dTerr.def + bulwark;
  let dmg = att.atk + tri * 2 - (att.cls === 'mage' || att.cls === 'hexer' ? Math.floor(defTotal / 2) : defTotal);
  if (att.cls === 'cavalier' && movedDist >= 4) dmg += 3;
  if (att.cls === 'brute') dmg += 2;
  dmg = Math.max(1, dmg);
  let crit = 5 + Math.floor(att.skl / 2) + (att.cls === 'rogue' && flank ? 25 : 0);
  const d = Math.abs(fromX - def.x) + Math.abs(fromY - def.y);
  const canCounter = def.hp > 0 && d >= def.range[0] && d <= def.range[1] && !CLASSES[def.cls].heals;
  let counter = null;
  if (canCounter) {
    const back = forecastRaw(g, def, att, def.x, def.y, fromX, fromY);
    if (def.cls === 'warlord') back.dmg += 4;
    counter = back;
  }
  return { hit, dmg, crit, tri, flank, counter, kills: dmg >= def.hp, terrain: dTerr.name, avo: dTerr.avo };
}

function forecastRaw(g, att, def, ax, ay, dx, dy) {
  const tri = triangleBonus(att, def);
  const dTerr = tileAt(g, dx, dy);
  let hit = Math.max(5, Math.min(99, 86 + (att.skl - def.spd) * 2 + tri * 15 - dTerr.avo));
  let dmg = Math.max(1, att.atk + tri * 2 - (def.def + dTerr.def));
  return { hit, dmg, crit: 5 + Math.floor(att.skl / 2) };
}

// Resolve one strike; returns log lines + floaters. rng injectable for tests.
export function strike(g, att, def, rng = Math.random) {
  const events = [];
  const f = forecast(g, att, def);
  const roll = Math.floor(rng() * 100);
  if (roll >= f.hit) {
    events.push({ t: `${att.name} swings at ${def.name} — MISS (${f.hit}% hit, rolled ${roll})`, c: att.side === 'player' ? 'bad' : 'good' });
    g.floaters.push({ x: def.x, y: def.y, text: 'MISS', col: '#cfd8dc', t: 0 });
  } else {
    const crit = rng() * 100 < f.crit;
    const dmg = crit ? f.dmg * 2 : f.dmg;
    def.hp = Math.max(0, def.hp - dmg);
    if (att.cls === 'hexer' && def.hp > 0) def.burn = 2;
    events.push({ t: `${crit ? 'CRIT! ' : ''}${att.name} hits ${def.name} for ${dmg}${def.hp === 0 ? ' — SLAIN!' : ` (${def.hp}/${def.maxhp} HP)`}`, c: att.side === 'player' ? 'good' : 'bad' });
    g.floaters.push({ x: def.x, y: def.y, text: (crit ? 'CRIT ' : '') + '-' + dmg, col: crit ? '#ffd94a' : '#ff6a55', t: 0 });
    if (def.hp === 0) { if (def.side === 'enemy') g.kills++; else g.losses++; }
  }
  if (def.hp > 0 && f.counter) {
    const c = f.counter, croll = Math.floor(rng() * 100);
    if (croll >= c.hit) {
      events.push({ t: `${def.name} counters — MISS (${c.hit}%)`, c: def.side === 'player' ? 'bad' : 'good' });
      g.floaters.push({ x: att.x, y: att.y, text: 'MISS', col: '#cfd8dc', t: 0.35 });
    } else {
      const crit = rng() * 100 < c.crit;
      const dmg = crit ? c.dmg * 2 : c.dmg;
      att.hp = Math.max(0, att.hp - dmg);
      events.push({ t: `${def.name} counters ${att.name} for ${dmg}${att.hp === 0 ? ' — SLAIN!' : ''}`, c: def.side === 'player' ? 'good' : 'bad' });
      g.floaters.push({ x: att.x, y: att.y, text: '-' + dmg, col: '#ffb03a', t: 0.35 });
      if (att.hp === 0) { if (att.side === 'enemy') g.kills++; else g.losses++; }
    }
  }
  return events;
}

export function checkEnd(g) {
  const heroes = alive(g, 'player'), foes = alive(g, 'enemy');
  if (g.mission.boss && !foes.some(u => u.name === g.mission.boss)) return { win: true, why: `${g.mission.boss} has fallen. Emberfall is free!` };
  if (foes.length === 0) return { win: true, why: 'The field is yours. Every enemy routed!' };
  if (g.mission.seize && heroes.some(u => u.x === g.mission.seize.x && u.y === g.mission.seize.y))
    return { win: true, why: 'The chapel bell rings true again — fort seized!' };
  if (heroes.length === 0) return { win: false, why: 'The Ember Company has fallen…' };
  if (g.turn > g.mission.turnLimit) return { win: false, why: `Night fell on turn ${g.mission.turnLimit}. The enemy slips away.` };
  return null;
}

// Enemy AI: pick the reachable tile + target with the best expected value, else advance.
export function planEnemy(g, unit) {
  const reach = reachable(g, unit);
  const heroes = alive(g, 'player');
  let best = null;
  for (const node of reach.values()) {
    for (const h of heroes) {
      const d = Math.abs(node.x - h.x) + Math.abs(node.y - h.y);
      if (d < unit.range[0] || d > unit.range[1]) continue;
      const f = forecast(g, unit, h, node.x, node.y, node.cost);
      let score = f.dmg * f.hit / 100 + (f.kills ? 40 : 0) + (h.cls === 'cleric' ? 6 : 0) + (h.cls === 'mage' ? 4 : 0);
      if (f.counter) score -= f.counter.dmg * f.counter.hit / 140;
      score += tileAt(g, node.x, node.y).def * 1.5;
      if (!best || score > best.score) best = { score, x: node.x, y: node.y, cost: node.cost, target: h };
    }
  }
  if (best) return best;
  let bestMove = null;
  for (const node of reach.values()) {
    const nearest = Math.min(...heroes.map(h => Math.abs(node.x - h.x) + Math.abs(node.y - h.y)));
    const score = -nearest * 3 + tileAt(g, node.x, node.y).def * 2 - node.cost * 0.1;
    if (!bestMove || score > bestMove.score) bestMove = { score, x: node.x, y: node.y, cost: node.cost, target: null };
  }
  return bestMove;
}
