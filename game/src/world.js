// World generation: nine connected regions, seeded. Gear is placed
// before the danger it gates along the snake route, so every seed is
// solvable: lantern before the Dark, crampons before the Icefall,
// rope before the Chasm, bell before the cursed stone.
import { REGION_W, REGION_H, MAP_W, MAP_H, ROUTE, QUESTS, GEAR } from './config.js';
import { makeRng } from './random.js';

export const idx = (x, y) => y * MAP_W + x;
export const regionOf = (x, y) =>
  Math.floor(y / REGION_H) * 3 + Math.floor(x / REGION_W);
export const regionOrigin = (r) => ({
  x: (r % 3) * REGION_W, y: Math.floor(r / 3) * REGION_H,
});

export function generateWorld(seed) {
  const rng = makeRng(seed * 2654435761);
  const questKind = ['relic', 'curse', 'beast'][seed % 3];
  const tiles = new Array(MAP_W * MAP_H).fill('#');
  const carve = (x, y, ch = '.') => { tiles[idx(x, y)] = ch; };

  // Carve each region as a walled room with seeded rock pillars.
  for (let r = 0; r < 9; r++) {
    const { x: ox, y: oy } = regionOrigin(r);
    for (let y = 1; y < REGION_H - 1; y++)
      for (let x = 1; x < REGION_W - 1; x++) carve(ox + x, oy + y);
    const pillars = rng.range(3, 6);
    for (let i = 0; i < pillars; i++) {
      const x = ox + rng.range(3, REGION_W - 4);
      const y = oy + rng.range(2, REGION_H - 3);
      carve(x, y, rng.chance(0.5) ? '^' : '#');
    }
    // Region flavour tiles.
    if (r === 3) for (let i = 0; i < 8; i++) carve(ox + rng.range(2, REGION_W - 3), oy + rng.range(2, REGION_H - 3), '~');
    if (r === 6) for (let y = 1; y < REGION_H - 1; y++) for (let x = 8; x < 15; x++) carve(ox + x, oy + y, 'i');
    if (r === 7) for (let y = 1; y < REGION_H - 1; y++) for (let x = 9; x < 13; x++) carve(ox + x, oy + y, '=');
    if (r === 2 || r === 5) for (let i = 0; i < 6; i++) carve(ox + rng.range(2, REGION_W - 3), oy + rng.range(2, REGION_H - 3), ',');
  }
  // Doors between grid neighbours (all nine regions connected).
  const doors = [];
  for (let r = 0; r < 9; r++) {
    const { x: ox, y: oy } = regionOrigin(r);
    if (r % 3 < 2) { const x = ox + REGION_W - 1, y = oy + 5; carve(x, y, '+'); carve(x + 1, y, '+'); doors.push({ x, y, between: [r, r + 1] }); }
    if (r < 6) { const x = ox + 11, y = oy + REGION_H - 1; carve(x, y, '+'); carve(x, y + 1, '+'); doors.push({ x, y, between: [r, r + 3] }); }
  }

  const freeSpot = (region, taken) => {
    const { x: ox, y: oy } = regionOrigin(region);
    for (let tries = 0; tries < 200; tries++) {
      const x = ox + rng.range(2, REGION_W - 3);
      const y = oy + rng.range(2, REGION_H - 3);
      const key = `${x},${y}`;
      if (tiles[idx(x, y)] === '.' && !taken.has(key)) { taken.add(key); return { x, y }; }
    }
    return { x: ox + 2, y: oy + 2 };
  };

  const taken = new Set();
  const start = { x: 3, y: 5 };
  taken.add(`${start.x},${start.y}`);
  carve(start.x, start.y, '>');
  const clueSpot = freeSpot(1, taken);
  carve(clueSpot.x, clueSpot.y, 'S');

  // Gear placement along the route, before its gate.
  const gearSpots = {};
  const gearPlan = { lantern: 2, bell: 5, crampons: 3, axe: 4, rope: 6 };
  for (const [gear, region] of Object.entries(gearPlan)) {
    const spot = freeSpot(region, taken);
    gearSpots[gear] = spot;
    carve(spot.x, spot.y, GEAR[gear].glyph);
  }
  // Supplies: rations and rocks scattered on the route.
  const supplies = [];
  for (const region of ROUTE.slice(1, 8)) {
    const spot = freeSpot(region, taken);
    const kind = rng.chance(0.5) ? 'ration' : 'rocks';
    carve(spot.x, spot.y, kind === 'ration' ? '%' : 'o');
    supplies.push({ ...spot, kind });
  }
  // Cracked ice shortcut in the Icefall (axe), objective at the summit.
  const shrine = regionOrigin(8);
  const objective = { x: shrine.x + 16, y: shrine.y + 5 };
  carve(objective.x, objective.y, QUESTS[questKind].objectiveGlyph);
  for (let y = 2; y < REGION_H - 2; y++) carve(shrine.x + 13, shrine.y + y, ':');

  const enemies = [];
  const spawnPlan = [
    [2, 'goat'], [3, 'marmot'], [4, 'wisp'], [5, 'goat'],
    [6, 'wisp'], [7, 'goat'], [5, 'marmot'], [3, 'wisp'],
  ];
  for (const [region, type] of spawnPlan) {
    const spot = freeSpot(region, taken);
    enemies.push({ type, x: spot.x, y: spot.y });
  }
  if (questKind === 'beast') enemies.push({ type: 'beast', x: objective.x - 3, y: objective.y });

  return {
    seed, questKind, tiles, doors, start, clueSpot, gearSpots,
    supplies, objective, enemies,
  };
}
