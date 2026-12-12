// Turn logic. The tactical heart: foes telegraph a strike on a
// marked tile (!). Sidestep and they end winded (double damage
// taken); brace and you halve it and counter; throw a rock to stun;
// or just trade blows. Gear gates the pass: ice, chasm, dark.
import { idx, regionOf } from './world.js';
import { GEAR, ENEMY_TYPES } from './config.js';
import { log, enemyAt } from './state.js';

const BLOCKING = new Set(['#', '^']);
export function tileAt(state, x, y) {
  if (x < 0 || y < 0 || x >= 66 || y >= 33) return '#';
  return state.tiles[idx(x, y)];
}
function passable(state, x, y, who = 'player') {
  const t = tileAt(state, x, y);
  if (BLOCKING.has(t)) return false;
  if (who === 'player') {
    if (t === 'i' && !state.gear.has('crampons')) return 'ice';
    if (t === '=' && !state.gear.has('rope')) return 'chasm';
    if (t === 'x' && !state.gear.has('axe')) return 'cracked';
  }
  return true;
}

export function act(state, action) {
  if (state.phase === 'won' || state.phase === 'dead') return state;
  state.banner = '';
  const p = state.player;
  let spent = false;
  if (action.type === 'move') spent = tryMove(state, action.dx, action.dy);
  else if (action.type === 'brace') {
    p.braced = true; spent = true;
    log(state, 'You brace behind your pack, watching for the strike.');
  } else if (action.type === 'wait') { spent = true; log(state, 'You catch your breath.'); }
  else if (action.type === 'eat') {
    if (p.rations > 0 && p.hp < p.maxHp) {
      p.rations--; p.hp = Math.min(p.maxHp, p.hp + 4); spent = true;
      log(state, `You eat a ration. HP ${p.hp}/${p.maxHp}.`);
    } else log(state, p.rations ? 'Already full of health.' : 'No rations left.');
  } else if (action.type === 'throw') spent = throwRock(state);
  else if (action.type === 'bell') spent = ringBell(state);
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

function tryMove(state, dx, dy) {
  const p = state.player;
  const nx = p.x + dx, ny = p.y + dy;
  const foe = enemyAt(state, nx, ny);
  if (foe) { strike(state, foe); return true; }
  const ok = passable(state, nx, ny);
  if (ok !== true) {
    if (ok === 'ice') log(state, 'Bare ice. Without crampons (c) you would slide to your death.');
    else if (ok === 'chasm') log(state, 'A chasm. The old bridge planks need a climbing rope (r).');
    else if (ok === 'cracked') log(state, 'Cracked ice (x). An ice axe (a) could smash through.');
    else log(state, 'Rock. No way through.');
    return false;
  }
  p.x = nx; p.y = ny;
  onEnterTile(state);
  return true;
}

function onEnterTile(state) {
  const p = state.player;
  const t = tileAt(state, p.x, p.y);
  const set = (ch) => { state.tiles[idx(p.x, p.y)] = ch; };
  for (const [gear, info] of Object.entries(GEAR)) {
    if (t === info.glyph && !state.gear.has(gear)) {
      state.gear.add(gear); set('.');
      log(state, `Gear: ${info.name} — ${info.desc}.`);
      return;
    }
  }
  if (t === '%') { p.rations++; set('.'); log(state, 'Picked up a ration (%). Eat with E.'); }
  else if (t === 'o') { p.rocks += 2; set('.'); log(state, 'Picked up 2 throwing rocks (o). Throw with T.'); }
  else if (t === 'S' && !state.clueRead) {
    state.clueRead = true;
    log(state, `True clue: ${state.quest.clue}`);
  } else if (t === '*' && state.questKind === 'relic' && !state.objectiveDone) {
    set('.'); completeObjective(state, 'You take the Sun Relic. It is warm, and heavier than gold.');
  } else if (t === 'C' && state.questKind === 'curse' && !state.objectiveDone) {
    if (state.gear.has('bell')) { set('.'); completeObjective(state, 'You ring the Ward Bell at the stone. The curse breaks like ice on a lake.'); }
    else log(state, 'The cursed stone hums. Only the Ward Bell (b), rung here, breaks it.');
  } else if (t === '>' && state.phase === 'return') {
    state.phase = 'won';
    log(state, 'Trailhead. Pine smoke, a kettle, and the mountain behind you.');
  }
  if (regionOf(p.x, p.y) === 4 && !state.gear.has('lantern') && state.turn % 3 === 0)
    log(state, 'The Lantern Dark: you feel your way. A storm lantern (l) would help.');
}

// The pass changes on the way back: avalanche, meltwater, revenants.
function completeObjective(state, msg) {
  state.objectiveDone = true;
  state.phase = 'return';
  state.banner = 'THE PASS HAS CHANGED — get back to the trailhead (>)';
  log(state, msg);
  log(state, 'Somewhere above, snow lets go. The way back is not the way up.');
  // Avalanche seals the Wind Chapel <-> Icefall shortcut door.
  const door = state.world.doors.find((d) => d.between.includes(5) && d.between.includes(6));
  if (door) {
    state.tiles[idx(door.x, door.y)] = '#';
    state.tiles[idx(door.x, door.y + 1)] = '#';
    log(state, 'An avalanche seals the Wind Chapel–Icefall door. Find another way down.');
  }
  // Meltwater spreads in the Steps; revenants rise on the route home.
  let id = state.enemies.length;
  for (const region of [3, 5, 1]) {
    const spot = state.world.supplies.find((s) => regionOf(s.x, s.y) === region);
    const x = spot ? spot.x + 2 : 10, y = spot ? spot.y : 10;
    state.enemies.push({
      id: id++, type: 'revenant', x, y, hp: ENEMY_TYPES.revenant.hp,
      maxHp: ENEMY_TYPES.revenant.hp, state: 'idle', tx: 0, ty: 0, wounds: 0,
    });
  }
  log(state, 'Revenants (R) walk the pass now. They telegraph like goats — sidestep them.');
}

function strike(state, foe) {
  const base = state.gear.has('axe') ? 3 : 2;
  const dmg = foe.state === 'winded' ? base * 2 : base;
  foe.hp -= dmg;
  foe.wounds++;
  log(state, `You strike the ${ENEMY_TYPES[foe.type].name} for ${dmg}${foe.state === 'winded' ? ' (winded — double!)' : ''}.`);
  if (foe.state === 'winded') foe.state = 'idle';
  if (foe.type === 'beast' && foe.wounds >= 3 && !state.objectiveDone) {
    foe.hp = 0;
    completeObjective(state, 'Wounded thrice, the beast breaks and flees over the ridge. The pass is yours.');
  } else if (foe.hp <= 0) {
    state.kills++;
    log(state, `The ${ENEMY_TYPES[foe.type].name} is down.`);
  }
}

function throwRock(state) {
  const p = state.player;
  if (p.rocks <= 0) { log(state, 'No rocks left.'); return false; }
  const foes = state.enemies.filter((e) => e.hp > 0 &&
    Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 4);
  if (!foes.length) { log(state, 'No foe within rock range (4).'); return false; }
  foes.sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) -
    (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
  const foe = foes[0];
  p.rocks--;
  foe.hp -= 1; foe.state = 'stunned'; foe.wounds++;
  log(state, `Rock to the head: the ${ENEMY_TYPES[foe.type].name} is stunned (s) for a turn.`);
  if (foe.hp <= 0) { state.kills++; log(state, `The ${ENEMY_TYPES[foe.type].name} is down.`); }
  return true;
}

function ringBell(state) {
  if (!state.gear.has('bell')) { log(state, 'You have no bell to ring.'); return false; }
  const p = state.player;
  let hit = 0;
  for (const e of state.enemies) {
    if (e.hp > 0 && e.type === 'wisp' && Math.abs(e.x - p.x) + Math.abs(e.y - p.y) <= 5) {
      e.state = 'stunned'; hit++;
    }
  }
  log(state, hit ? `The Ward Bell tolls: ${hit} wisp(s) stunned.` : 'The Ward Bell tolls over empty rock.');
  return true;
}

function enemyTurn(state) {
  const p = state.player;
  for (const foe of state.enemies) {
    if (foe.hp <= 0 || state.phase === 'dead' || state.phase === 'won') continue;
    const dist = Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y);
    const sameRegion = regionOf(foe.x, foe.y) === regionOf(p.x, p.y);
    if (foe.state === 'stunned') { foe.state = 'idle'; continue; }
    if (foe.state === 'winded') { foe.state = 'idle'; continue; }
    if (foe.state === 'windup') {
      // The telegraphed strike lands on the marked tile.
      if (p.x === foe.tx && p.y === foe.ty) {
        let dmg = ENEMY_TYPES[foe.type].dmg;
        if (p.braced) {
          dmg = Math.ceil(dmg / 2);
          foe.hp -= 1; foe.wounds++;
          log(state, `Braced: the ${ENEMY_TYPES[foe.type].name} hits for ${dmg}, and your counter wounds it.`);
          if (foe.hp <= 0) { state.kills++; log(state, `The ${ENEMY_TYPES[foe.type].name} is down.`); }
        } else {
          log(state, `The ${ENEMY_TYPES[foe.type].name} strikes you for ${dmg}. Sidestep the ! next time.`);
        }
        p.hp -= dmg;
        foe.state = 'idle';
      } else {
        foe.state = 'winded';
        log(state, `The ${ENEMY_TYPES[foe.type].name} lunges at empty rock — winded (z), strike it now for double!`);
      }
      continue;
    }
    if (!sameRegion || dist > 9) continue;
    const style = ENEMY_TYPES[foe.type].style;
    const range = style === 'spitter' ? 4 : 1;
    if (dist <= range && (style !== 'spitter' || foe.x === p.x || foe.y === p.y)) {
      foe.state = 'windup'; foe.tx = p.x; foe.ty = p.y;
      log(state, `! The ${ENEMY_TYPES[foe.type].name} winds up — sidestep, brace (B), or stun it (T).`);
    } else {
      // Step toward the player (greedy, seeded tie-break).
      const options = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ x: foe.x + dx, y: foe.y + dy }))
        .filter((c) => passable(state, c.x, c.y, 'enemy') === true &&
          !enemyAt(state, c.x, c.y) && !(c.x === p.x && c.y === p.y))
        .sort((a, b) => (Math.abs(a.x - p.x) + Math.abs(a.y - p.y)) -
          (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
      if (options.length && Math.abs(options[0].x - p.x) + Math.abs(options[0].y - p.y) < dist) {
        foe.x = options[0].x; foe.y = options[0].y;
      }
    }
  }
}
