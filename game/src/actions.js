// Turn logic: what one keypress does, and what the pass does back.
//
// The tactical heart is the telegraph. A foe in range spends a turn
// winding up on the tile you stand on, marked !. Then you choose:
// sidestep and it lunges at empty rock, ending winded (z) and taking
// double damage; brace (B) to halve the hit and counter; throw a
// rock (T) to stun it; or stay and trade blows. Gear gates movement:
// ice wants crampons, the chasm a rope, cracked ice an axe.

import { ENEMY_TYPES, GEAR, MAP_H, MAP_W } from './config.js';
import { enemyAt, log } from './state.js';
import { idx, regionOf } from './world.js';

const SOLID = new Set(['#', '^']);

// What each gear gate says when you try it empty-handed.
const GATE_WORDS = {
  ice: 'Bare ice. Without crampons (c) you would slide to your death.',
  chasm: 'A chasm. The old bridge planks need a climbing rope (r).',
  cracked: 'Cracked ice (x). An ice axe (a) could smash through.',
};

export function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return '#';
  return state.tiles[idx(x, y)];
}

// True when the tile can be entered, false for rock, or the name of
// the gate that stops the player. Foes ignore gear gates; they live
// here, the ice is theirs.
function entry(state, x, y, who) {
  const tile = tileAt(state, x, y);
  if (SOLID.has(tile)) return false;
  if (who === 'player') {
    if (tile === 'i' && !state.gear.has('crampons')) return 'ice';
    if (tile === '=' && !state.gear.has('rope')) return 'chasm';
    if (tile === 'x' && !state.gear.has('axe')) return 'cracked';
  }
  return true;
}

const foeName = (foe) => ENEMY_TYPES[foe.type].name;
const distance = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// One player action. Returns the state; a refused action (rock wall,
// empty rock pouch) costs no turn and the foes do not move.
export function act(state, action) {
  if (state.phase === 'won' || state.phase === 'dead') return state;
  state.banner = '';
  const p = state.player;
  let spent = false;

  switch (action.type) {
    case 'move':
      spent = tryMove(state, action.dx, action.dy);
      break;
    case 'brace':
      p.braced = true;
      spent = true;
      log(state, 'You brace behind your pack, watching for the strike.');
      break;
    case 'wait':
      spent = true;
      log(state, 'You catch your breath.');
      break;
    case 'eat':
      spent = eatRation(state);
      break;
    case 'throw':
      spent = throwRock(state);
      break;
    case 'bell':
      spent = ringBell(state);
      break;
    default:
      break;
  }

  if (!spent) return state;
  state.turn++;
  enemyTurn(state);
  if (p.hp <= 0) {
    state.phase = 'dead';
    log(state, 'Darkness. The mountain keeps its own.');
  }
  if (action.type !== 'brace') p.braced = false;
  return state;
}

function eatRation(state) {
  const p = state.player;
  if (p.rations <= 0) {
    log(state, 'No rations left.');
    return false;
  }
  if (p.hp >= p.maxHp) {
    log(state, 'Already full of health.');
    return false;
  }
  p.rations--;
  p.hp = Math.min(p.maxHp, p.hp + 4);
  log(state, `You eat a ration. HP ${p.hp}/${p.maxHp}.`);
  return true;
}

// Bump-to-attack: stepping into a foe strikes it instead of moving.
function tryMove(state, dx, dy) {
  const p = state.player;
  const nx = p.x + dx;
  const ny = p.y + dy;
  const foe = enemyAt(state, nx, ny);
  if (foe) {
    strike(state, foe);
    return true;
  }
  const gate = entry(state, nx, ny, 'player');
  if (gate !== true) {
    log(state, GATE_WORDS[gate] ?? 'Rock. No way through.');
    return false;
  }
  p.x = nx;
  p.y = ny;
  onEnterTile(state);
  return true;
}

// Pickups, the clue, the objective and home, all read off the tile
// under the player's boots.
function onEnterTile(state) {
  const p = state.player;
  const tile = tileAt(state, p.x, p.y);
  const clear = () => { state.tiles[idx(p.x, p.y)] = '.'; };

  for (const [gear, info] of Object.entries(GEAR)) {
    if (tile === info.glyph && !state.gear.has(gear)) {
      state.gear.add(gear);
      clear();
      log(state, `Gear: ${info.name} — ${info.desc}.`);
      return;
    }
  }

  if (tile === '%') {
    p.rations++;
    clear();
    log(state, 'Picked up a ration (%). Eat with E.');
  } else if (tile === 'o') {
    p.rocks += 2;
    clear();
    log(state, 'Picked up 2 throwing rocks (o). Throw with T.');
  } else if (tile === 'S' && !state.clueRead) {
    state.clueRead = true;
    log(state, `True clue: ${state.quest.clue}`);
  } else if (tile === '*' && state.questKind === 'relic' && !state.objectiveDone) {
    clear();
    completeObjective(state, 'You take the Sun Relic. It is warm, and heavier than gold.');
  } else if (tile === 'C' && state.questKind === 'curse' && !state.objectiveDone) {
    if (state.gear.has('bell')) {
      clear();
      completeObjective(state, 'You ring the Ward Bell at the stone. The curse breaks like ice on a lake.');
    } else {
      log(state, 'The cursed stone hums. Only the Ward Bell (b), rung here, breaks it.');
    }
  } else if (tile === '>' && state.phase === 'return') {
    state.phase = 'won';
    log(state, 'Trailhead. Pine smoke, a kettle, and the mountain behind you.');
  }

  if (regionOf(p.x, p.y) === 4 && !state.gear.has('lantern') && state.turn % 3 === 0) {
    log(state, 'The Lantern Dark: you feel your way. A storm lantern (l) would help.');
  }
}

// The quest is done and the pass answers: an avalanche seals the
// Wind Chapel–Icefall shortcut and revenants rise along the way home,
// so the return journey is not the climb played backwards.
function completeObjective(state, message) {
  state.objectiveDone = true;
  state.phase = 'return';
  state.banner = 'THE PASS HAS CHANGED — get back to the trailhead (>)';
  log(state, message);
  log(state, 'Somewhere above, snow lets go. The way back is not the way up.');

  const door = state.world.doors.find(
    (d) => d.between.includes(5) && d.between.includes(6),
  );
  if (door) {
    state.tiles[idx(door.x, door.y)] = '#';
    state.tiles[idx(door.x, door.y + 1)] = '#';
    log(state, 'An avalanche seals the Wind Chapel–Icefall door. Find another way down.');
  }

  let nextId = state.enemies.length;
  for (const region of [3, 5, 1]) {
    const near = state.world.supplies.find((s) => regionOf(s.x, s.y) === region);
    state.enemies.push({
      id: nextId++,
      type: 'revenant',
      x: near ? near.x + 2 : 10,
      y: near ? near.y : 10,
      hp: ENEMY_TYPES.revenant.hp,
      maxHp: ENEMY_TYPES.revenant.hp,
      state: 'idle',
      tx: 0,
      ty: 0,
      wounds: 0,
    });
  }
  log(state, 'Revenants (R) walk the pass now. They telegraph like goats — sidestep them.');
}

function fell(state, foe) {
  state.kills++;
  log(state, `The ${foeName(foe)} is down.`);
}

function strike(state, foe) {
  const wasWinded = foe.state === 'winded';
  const damage = (state.gear.has('axe') ? 3 : 2) * (wasWinded ? 2 : 1);
  foe.hp -= damage;
  foe.wounds++;
  log(state, `You strike the ${foeName(foe)} for ${damage}${wasWinded ? ' (winded — double!)' : ''}.`);
  if (wasWinded) foe.state = 'idle';
  if (foe.type === 'beast' && foe.wounds >= 3 && !state.objectiveDone) {
    foe.hp = 0;
    completeObjective(state, 'Wounded thrice, the beast breaks and flees over the ridge. The pass is yours.');
  } else if (foe.hp <= 0) {
    fell(state, foe);
  }
}

function throwRock(state) {
  const p = state.player;
  if (p.rocks <= 0) {
    log(state, 'No rocks left.');
    return false;
  }
  const inRange = state.enemies
    .filter((e) => e.hp > 0 && distance(e, p) <= 4)
    .sort((a, b) => distance(a, p) - distance(b, p));
  if (inRange.length === 0) {
    log(state, 'No foe within rock range (4).');
    return false;
  }
  const foe = inRange[0];
  p.rocks--;
  foe.hp -= 1;
  foe.state = 'stunned';
  foe.wounds++;
  log(state, `Rock to the head: the ${foeName(foe)} is stunned (s) for a turn.`);
  if (foe.hp <= 0) fell(state, foe);
  return true;
}

function ringBell(state) {
  if (!state.gear.has('bell')) {
    log(state, 'You have no bell to ring.');
    return false;
  }
  let stunned = 0;
  for (const foe of state.enemies) {
    if (foe.hp > 0 && foe.type === 'wisp' && distance(foe, state.player) <= 5) {
      foe.state = 'stunned';
      stunned++;
    }
  }
  log(state, stunned
    ? `The Ward Bell tolls: ${stunned} wisp(s) stunned.`
    : 'The Ward Bell tolls over empty rock.');
  return true;
}

// Every living foe takes its turn after the player: resolve a wound-up
// strike, shake off stun or wind, wind up if in range, else close in.
function enemyTurn(state) {
  for (const foe of state.enemies) {
    if (foe.hp <= 0 || state.phase === 'won' || state.phase === 'dead') continue;
    if (foe.state === 'stunned' || foe.state === 'winded') {
      foe.state = 'idle';
      continue;
    }
    if (foe.state === 'windup') {
      resolveStrike(state, foe);
      continue;
    }
    hunt(state, foe);
  }
}

function resolveStrike(state, foe) {
  const p = state.player;
  if (p.x !== foe.tx || p.y !== foe.ty) {
    foe.state = 'winded';
    log(state, `The ${foeName(foe)} lunges at empty rock — winded (z), strike it now for double!`);
    return;
  }
  let damage = ENEMY_TYPES[foe.type].dmg;
  if (p.braced) {
    damage = Math.ceil(damage / 2);
    foe.hp -= 1;
    foe.wounds++;
    log(state, `Braced: the ${foeName(foe)} hits for ${damage}, and your counter wounds it.`);
    if (foe.hp <= 0) fell(state, foe);
  } else {
    log(state, `The ${foeName(foe)} strikes you for ${damage}. Sidestep the ! next time.`);
  }
  p.hp -= damage;
  foe.state = 'idle';
}

function hunt(state, foe) {
  const p = state.player;
  const dist = distance(foe, p);
  const sameRegion = regionOf(foe.x, foe.y) === regionOf(p.x, p.y);
  if (!sameRegion || dist > 9) return;

  const style = ENEMY_TYPES[foe.type].style;
  const reach = style === 'spitter' ? 4 : 1;
  const linedUp = style !== 'spitter' || foe.x === p.x || foe.y === p.y;
  if (dist <= reach && linedUp) {
    foe.state = 'windup';
    foe.tx = p.x;
    foe.ty = p.y;
    log(state, `! The ${foeName(foe)} winds up — sidestep, brace (B), or stun it (T).`);
    return;
  }

  // Greedy step toward the player, never through rock, a packmate,
  // or the player's own tile.
  const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dx, dy]) => ({ x: foe.x + dx, y: foe.y + dy }))
    .filter((cell) => entry(state, cell.x, cell.y, 'enemy') === true
      && !enemyAt(state, cell.x, cell.y)
      && !(cell.x === p.x && cell.y === p.y))
    .sort((a, b) => distance(a, p) - distance(b, p));
  if (steps.length > 0 && distance(steps[0], p) < dist) {
    foe.x = steps[0].x;
    foe.y = steps[0].y;
  }
}
