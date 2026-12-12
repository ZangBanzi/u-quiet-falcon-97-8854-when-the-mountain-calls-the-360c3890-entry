// Seeded world generation: the nine-region pass.
//
// Everything derives from the seed — quest, pillars, gear, supplies,
// who is waiting where — and the layout is built so every seed can be
// finished: each piece of gear lies on the snake route before the
// danger it gates (lantern before the Dark, crampons before the
// Icefall, rope before the Chasm, the bell before the cursed stone).

import { GEAR, MAP_H, MAP_W, QUESTS, REGION_H, REGION_W, ROUTE } from './config.js';
import { makeRng } from './random.js';

export function idx(x, y) {
  return y * MAP_W + x;
}

export function regionOf(x, y) {
  const col = Math.floor(x / REGION_W);
  const row = Math.floor(y / REGION_H);
  return row * 3 + col;
}

export function regionOrigin(region) {
  return {
    x: (region % 3) * REGION_W,
    y: Math.floor(region / 3) * REGION_H,
  };
}

const QUEST_KINDS = ['relic', 'curse', 'beast'];

// Where each piece of gear waits, by region index. Read against the
// snake route, every gate is met after its key.
const GEAR_PLAN = { lantern: 2, bell: 5, crampons: 3, axe: 4, rope: 6 };

// Ordinary encounters along the route: [region, enemy type].
const SPAWN_PLAN = [
  [2, 'goat'], [3, 'marmot'], [4, 'wisp'], [5, 'goat'],
  [6, 'wisp'], [7, 'goat'], [5, 'marmot'], [3, 'wisp'],
];

export function generateWorld(seed) {
  const rng = makeRng(seed * 2654435761);
  const questKind = QUEST_KINDS[seed % 3];
  const tiles = new Array(MAP_W * MAP_H).fill('#');
  const put = (x, y, ch = '.') => { tiles[idx(x, y)] = ch; };

  carveRegions(rng, put);
  const doors = carveDoors(put);

  // Placement below only ever lands on open floor, never twice on the
  // same tile, so nothing important hides under anything else.
  const taken = new Set();
  const freeSpot = (region) => {
    const origin = regionOrigin(region);
    for (let tries = 0; tries < 200; tries++) {
      const x = origin.x + rng.range(2, REGION_W - 3);
      const y = origin.y + rng.range(2, REGION_H - 3);
      const key = `${x},${y}`;
      if (tiles[idx(x, y)] === '.' && !taken.has(key)) {
        taken.add(key);
        return { x, y };
      }
    }
    return { x: origin.x + 2, y: origin.y + 2 };
  };

  const start = { x: 3, y: 5 };
  taken.add(`${start.x},${start.y}`);
  put(start.x, start.y, '>');

  const clueSpot = freeSpot(1);
  put(clueSpot.x, clueSpot.y, 'S');

  const gearSpots = {};
  for (const [gear, region] of Object.entries(GEAR_PLAN)) {
    const spot = freeSpot(region);
    gearSpots[gear] = spot;
    put(spot.x, spot.y, GEAR[gear].glyph);
  }

  const supplies = [];
  for (const region of ROUTE.slice(1, 8)) {
    const spot = freeSpot(region);
    const kind = rng.chance(0.5) ? 'ration' : 'rocks';
    put(spot.x, spot.y, kind === 'ration' ? '%' : 'o');
    supplies.push({ ...spot, kind });
  }

  // The summit: a shrine floor strip and the quest objective on it.
  const shrine = regionOrigin(8);
  const objective = { x: shrine.x + 16, y: shrine.y + 5 };
  put(objective.x, objective.y, QUESTS[questKind].objectiveGlyph);
  for (let y = 2; y < REGION_H - 2; y++) put(shrine.x + 13, shrine.y + y, ':');

  const enemies = SPAWN_PLAN.map(([region, type]) => {
    const spot = freeSpot(region);
    return { type, x: spot.x, y: spot.y };
  });
  if (questKind === 'beast') {
    enemies.push({ type: 'beast', x: objective.x - 3, y: objective.y });
  }

  return { seed, questKind, tiles, doors, start, clueSpot, gearSpots, supplies, objective, enemies };
}

// Each region is a walled room with seeded rock pillars and a flavour
// of its own: meltwater in the Steps, an ice sheet across the Icefall,
// broken bridge planks over the Chasm, grass on the ledges.
function carveRegions(rng, put) {
  for (let region = 0; region < 9; region++) {
    const { x: ox, y: oy } = regionOrigin(region);
    for (let y = 1; y < REGION_H - 1; y++) {
      for (let x = 1; x < REGION_W - 1; x++) put(ox + x, oy + y);
    }
    const pillars = rng.range(3, 6);
    for (let i = 0; i < pillars; i++) {
      const x = ox + rng.range(3, REGION_W - 4);
      const y = oy + rng.range(2, REGION_H - 3);
      put(x, y, rng.chance(0.5) ? '^' : '#');
    }
    if (region === 3) scatter(rng, put, ox, oy, 8, '~');
    if (region === 6) {
      for (let y = 1; y < REGION_H - 1; y++) {
        for (let x = 8; x < 15; x++) put(ox + x, oy + y, 'i');
      }
    }
    if (region === 7) {
      for (let y = 1; y < REGION_H - 1; y++) {
        for (let x = 9; x < 13; x++) put(ox + x, oy + y, '=');
      }
    }
    if (region === 2 || region === 5) scatter(rng, put, ox, oy, 6, ',');
  }
}

function scatter(rng, put, ox, oy, count, ch) {
  for (let i = 0; i < count; i++) {
    put(ox + rng.range(2, REGION_W - 3), oy + rng.range(2, REGION_H - 3), ch);
  }
}

// Doors in the shared walls, so all nine regions connect to their
// grid neighbours and the whole pass can be walked either way.
function carveDoors(put) {
  const doors = [];
  for (let region = 0; region < 9; region++) {
    const { x: ox, y: oy } = regionOrigin(region);
    if (region % 3 < 2) {
      const x = ox + REGION_W - 1;
      const y = oy + 5;
      put(x, y, '+');
      put(x + 1, y, '+');
      doors.push({ x, y, between: [region, region + 1] });
    }
    if (region < 6) {
      const x = ox + 11;
      const y = oy + REGION_H - 1;
      put(x, y, '+');
      put(x, y + 1, '+');
      doors.push({ x, y, between: [region, region + 3] });
    }
  }
  return doors;
}
