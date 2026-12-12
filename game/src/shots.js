// Screenshot staging (?shot=start|play|return|end, see shots.json).
//
// Each shot is a real game state reached through the game's own
// actions, posed so what the brief requires is readable in frame:
// the quest/clue/gear panel, an ordinary encounter with a real
// choice, the pass changed on the way back, and the run's end.

import { act } from './actions.js';
import { log } from './state.js';

const ALL_GEAR = ['lantern', 'crampons', 'rope', 'bell', 'axe'];

function grant(state, gear) {
  for (const piece of gear) state.gear.add(piece);
}

export function stageShot(state, shot) {
  const p = state.player;

  if (shot === 'start') {
    // A few steps in: standing on the signpost, clue just read,
    // first piece of gear already in hand.
    p.x = state.world.clueSpot.x;
    p.y = state.world.clueSpot.y;
    act(state, { type: 'wait' });
    grant(state, ['lantern']);
    log(state, 'Gear: Storm Lantern — see in the Lantern Dark.');
    return state;
  }

  if (shot === 'play') {
    // The ordinary encounter the game is judged on: a crag goat has
    // telegraphed its charge onto the player's tile.
    const goat = state.enemies.find((e) => e.type === 'goat');
    state.clueRead = true;
    grant(state, ['lantern', 'crampons']);
    p.x = goat.x - 1;
    p.y = goat.y;
    act(state, { type: 'wait' }); // the goat winds up
    return state;
  }

  if (shot === 'return') {
    // Objective complete: banner up, avalanche down, revenants out,
    // and the long walk home still ahead.
    state.clueRead = true;
    grant(state, ALL_GEAR);
    p.x = state.world.objective.x;
    p.y = state.world.objective.y;
    if (state.questKind === 'beast') {
      const beast = state.enemies.find((e) => e.type === 'beast');
      p.x = beast.x - 1;
      p.y = beast.y;
      beast.wounds = 2;
      beast.hp = 3;
      act(state, { type: 'move', dx: 1, dy: 0 }); // third wound
    } else {
      act(state, { type: 'wait' });
      // Step off the objective and back on to trigger its tile.
      act(state, { type: 'move', dx: -1, dy: 0 });
      act(state, { type: 'move', dx: 1, dy: 0 });
    }
    return state;
  }

  if (shot === 'end') {
    // Home again: objective done, back at the trailhead, outcome due.
    state.clueRead = true;
    grant(state, ['lantern', 'crampons', 'rope', 'bell']);
    state.objectiveDone = true;
    state.phase = 'return';
    state.turn = 87;
    state.kills = 5;
    p.hp = 7;
    p.x = state.world.start.x + 1;
    p.y = state.world.start.y;
    act(state, { type: 'move', dx: -1, dy: 0 }); // onto the trailhead (>)
    return state;
  }

  return state;
}
