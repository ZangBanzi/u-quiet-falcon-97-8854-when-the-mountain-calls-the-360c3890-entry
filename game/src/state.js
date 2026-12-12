// Run state: everything about one attempt on the mountain, as plain
// data. No DOM in here, so tests can drive the whole loop headlessly
// and the renderer is the only file that touches the page.

import { ENEMY_TYPES, QUESTS, REGION_NAMES } from './config.js';
import { makeRng } from './random.js';
import { generateWorld, regionOf } from './world.js';

export function newGame(seed) {
  const world = generateWorld(seed);
  const state = {
    seed,
    world,
    // The run mutates its own copy of the tiles (pickups cleared,
    // doors buried); the generated world stays pristine underneath.
    tiles: [...world.tiles],
    questKind: world.questKind,
    quest: QUESTS[world.questKind],
    phase: 'climb', // climb -> return -> won | dead
    turn: 0,
    player: {
      x: world.start.x,
      y: world.start.y,
      hp: 12,
      maxHp: 12,
      rocks: 2,
      rations: 1,
      braced: false,
    },
    gear: new Set(),
    enemies: world.enemies.map((spawn, id) => ({
      id,
      type: spawn.type,
      x: spawn.x,
      y: spawn.y,
      hp: ENEMY_TYPES[spawn.type].hp,
      maxHp: ENEMY_TYPES[spawn.type].hp,
      state: 'idle', // idle | windup | winded | stunned
      tx: 0, // the marked tile while winding up
      ty: 0,
      wounds: 0,
    })),
    clueRead: false,
    objectiveDone: false,
    kills: 0,
    log: [],
    rng: makeRng(seed * 40503 + 17),
    showHelp: false,
    banner: '',
  };
  log(state, `The mountain calls. Seed ${seed}: ${state.quest.title}.`);
  log(state, state.quest.goal);
  log(state, 'A signpost (S) in Signpost Hollow holds a true clue.');
  return state;
}

// The log keeps the last forty lines; the panel shows seven.
export function log(state, message) {
  state.log.push(message);
  if (state.log.length > 40) state.log.shift();
}

export function playerRegion(state) {
  return regionOf(state.player.x, state.player.y);
}

export function regionLabel(state) {
  const region = playerRegion(state);
  return `Region ${region + 1}/9 — ${REGION_NAMES[region]}`;
}

export function enemyAt(state, x, y) {
  return state.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
}

// The run's epitaph, shown when it ends either way.
export function outcome(state) {
  if (state.phase === 'won') {
    return `You came down alive. ${state.quest.title}: done in ${state.turn} turns, ${state.kills} foes felled, ${state.player.hp} HP to spare.`;
  }
  if (state.phase === 'dead') {
    return `The pass keeps you. Died on turn ${state.turn} in ${REGION_NAMES[playerRegion(state)]}, quest unfinished: ${state.quest.title}.`;
  }
  return '';
}
