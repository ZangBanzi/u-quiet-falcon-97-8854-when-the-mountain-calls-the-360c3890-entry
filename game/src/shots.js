// Screenshot staging (?shot=start|play|return|end): real game states
// reached through the game's own actions, posed so each required
// element is readable — quest/clue/gear panel, a telegraphed
// encounter with a real choice, the changed pass, the run's end.
import { act } from './actions.js';
import { log } from './state.js';

export function stageShot(state, shot) {
  const p = state.player;
  if (shot === 'start') {
    // A few steps in, clue read, first gear in hand.
    p.x = state.world.clueSpot.x; p.y = state.world.clueSpot.y;
    act(state, { type: 'wait' });
    state.gear.add('lantern');
    log(state, 'Gear: Storm Lantern — see in the Lantern Dark.');
    return state;
  }
  if (shot === 'play') {
    // Ordinary encounter: a goat has telegraphed its charge.
    const goat = state.enemies.find((e) => e.type === 'goat');
    state.clueRead = true;
    state.gear.add('lantern'); state.gear.add('crampons');
    p.x = goat.x - 1; p.y = goat.y;
    act(state, { type: 'wait' }); // goat winds up on the player's tile
    return state;
  }
  if (shot === 'return') {
    // Objective done: avalanche, revenants, banner, way back.
    state.clueRead = true;
    for (const g of ['lantern', 'crampons', 'rope', 'bell', 'axe']) state.gear.add(g);
    p.x = state.world.objective.x; p.y = state.world.objective.y;
    if (state.questKind === 'beast') {
      const beast = state.enemies.find((e) => e.type === 'beast');
      p.x = beast.x - 1; p.y = beast.y;
      beast.wounds = 2; beast.hp = 3;
      act(state, { type: 'move', dx: 1, dy: 0 });
    } else {
      act(state, { type: 'wait' });
      // step off and back on to trigger the objective tile
      act(state, { type: 'move', dx: -1, dy: 0 });
      act(state, { type: 'move', dx: 1, dy: 0 });
    }
    return state;
  }
  if (shot === 'end') {
    state.clueRead = true;
    for (const g of ['lantern', 'crampons', 'rope', 'bell']) state.gear.add(g);
    state.objectiveDone = true;
    state.phase = 'return';
    state.turn = 87; state.kills = 5; p.hp = 7;
    p.x = state.world.start.x + 1; p.y = state.world.start.y;
    act(state, { type: 'move', dx: -1, dy: 0 }); // onto trailhead (>)
    return state;
  }
  return state;
}
