// Game state: one run of the mountain. Pure data + log, no DOM,
// so the whole loop can be driven headlessly in tests.
import { generateWorld, regionOf } from './world.js';
import { ENEMY_TYPES, QUESTS, REGION_NAMES } from './config.js';
import { makeRng } from './random.js';

export function newGame(seed) {
  const world = generateWorld(seed);
  const state = {
    seed,
    world,
    tiles: [...world.tiles],
    questKind: world.questKind,
    quest: QUESTS[world.questKind],
    phase: 'climb', // climb -> return -> won | dead
    turn: 0,
    player: {
      x: world.start.x, y: world.start.y,
      hp: 12, maxHp: 12, rocks: 2, rations: 1, braced: false,
    },
    gear: new Set(),
    enemies: world.enemies.map((e, i) => ({
      id: i, type: e.type, x: e.x, y: e.y,
      hp: ENEMY_TYPES[e.type].hp, maxHp: ENEMY_TYPES[e.type].hp,
      state: 'idle', // idle | windup | winded | stunned
      tx: 0, ty: 0, wounds: 0,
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

export function log(state, msg) {
  state.log.push(msg);
  if (state.log.length > 40) state.log.shift();
}

export function playerRegion(state) {
  return regionOf(state.player.x, state.player.y);
}
export function regionLabel(state) {
  const r = playerRegion(state);
  return `Region ${r + 1}/9 — ${REGION_NAMES[r]}`;
}
export function enemyAt(state, x, y) {
  return state.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
}
export function outcome(state) {
  if (state.phase === 'won')
    return `You came down alive. ${state.quest.title}: done in ${state.turn} turns, ${state.kills} foes felled, ${state.player.hp} HP to spare.`;
  if (state.phase === 'dead')
    return `The pass keeps you. Died on turn ${state.turn} in ${REGION_NAMES[playerRegion(state)]}, quest unfinished: ${state.quest.title}.`;
  return '';
}
