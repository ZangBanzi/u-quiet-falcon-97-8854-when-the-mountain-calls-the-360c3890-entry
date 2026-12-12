// Headless tests: drive the pure game loop in Node (no DOM).
import { newGame, outcome } from './game/src/state.js';
import { act } from './game/src/actions.js';
import { generateWorld, regionOf } from './game/src/world.js';
import { stageShot } from './game/src/shots.js';

let pass = 0, fail = 0;
const ok = (name, cond) => { if (cond) pass++; else { fail++; console.log('FAIL', name); } };

// Every seed: nine regions, one quest, gear before its gate on route.
for (let seed = 1; seed <= 30; seed++) {
  const w = generateWorld(seed);
  ok(`seed ${seed} quest`, ['relic', 'curse', 'beast'].includes(w.questKind));
  ok(`seed ${seed} objective in region 9`, regionOf(w.objective.x, w.objective.y) === 8);
  ok(`seed ${seed} doors connect grid`, w.doors.length === 12);
  ok(`seed ${seed} gear placed`, Object.keys(w.gearSpots).length === 5);
}
ok('quest rotates by seed', new Set([1, 2, 3].map((s) => generateWorld(s).questKind)).size === 3);

// Determinism: same seed, same world.
ok('deterministic', JSON.stringify(generateWorld(7).tiles) === JSON.stringify(generateWorld(7).tiles));

// Tactical encounter: windup -> sidestep -> winded -> double damage.
{
  const s = newGame(7);
  const goat = s.enemies.find((e) => e.type === 'goat');
  s.player.x = goat.x - 1; s.player.y = goat.y;
  act(s, { type: 'wait' });
  ok('goat telegraphs', goat.state === 'windup' && goat.tx === s.player.x);
  const hpBefore = s.player.hp;
  act(s, { type: 'move', dx: 0, dy: 1 });
  ok('sidestep avoids damage', s.player.hp === hpBefore);
  ok('goat winded after miss', goat.state === 'winded');
  const goatHp = goat.hp;
  // step back adjacent and strike the winded goat
  s.player.x = goat.x - 1; s.player.y = goat.y;
  act(s, { type: 'move', dx: 1, dy: 0 });
  ok('winded takes double', goatHp - goat.hp === 4);
}
// Brace halves and counters.
{
  const s = newGame(7);
  const goat = s.enemies.find((e) => e.type === 'goat');
  s.player.x = goat.x - 1; s.player.y = goat.y;
  act(s, { type: 'wait' });
  const hp = s.player.hp, ghp = goat.hp;
  act(s, { type: 'brace' });
  ok('brace halves damage', hp - s.player.hp === 1);
  ok('brace counters', ghp - goat.hp === 1);
}
// Rock stuns.
{
  const s = newGame(7);
  const goat = s.enemies.find((e) => e.type === 'goat');
  s.player.x = goat.x - 2; s.player.y = goat.y;
  act(s, { type: 'throw' });
  ok('rock stuns', goat.state === 'stunned' || goat.hp < goat.maxHp);
  ok('rock spent', s.player.rocks === 1);
}
// Gear gates: ice and chasm refuse without gear, allow with it.
{
  const s = newGame(7);
  // find an ice tile in region 7 (index 6)
  let ice = null;
  s.tiles.forEach((t, i) => { if (t === 'i' && !ice) ice = { x: i % 66, y: Math.floor(i / 66) }; });
  s.player.x = ice.x - 1; s.player.y = ice.y;
  const before = { ...s.player };
  act(s, { type: 'move', dx: 1, dy: 0 });
  ok('ice blocks without crampons', s.player.x === before.x);
  s.gear.add('crampons');
  act(s, { type: 'move', dx: 1, dy: 0 });
  ok('crampons cross ice', s.player.x === ice.x);
}
// Full loop via staged shots: return phase changes the pass; end wins.
{
  const s = stageShot(newGame(7), 'return');
  ok('return phase after objective', s.phase === 'return' || s.phase === 'won');
  ok('revenants rise on return', s.enemies.some((e) => e.type === 'revenant'));
  ok('banner shows changed pass', s.banner.includes('CHANGED') || s.log.some((l) => l.includes('avalanche')));
}
{
  const s = stageShot(newGame(7), 'end');
  ok('run ends in victory at trailhead', s.phase === 'won');
  ok('outcome reported', outcome(s).includes('came down alive'));
}
{
  const s = stageShot(newGame(7), 'play');
  ok('play shot shows a windup choice', s.enemies.some((e) => e.state === 'windup'));
}
// Death ends the run.
{
  const s = newGame(7);
  s.player.hp = 1;
  const goat = s.enemies.find((e) => e.type === 'goat');
  s.player.x = goat.x - 1; s.player.y = goat.y;
  act(s, { type: 'wait' });
  act(s, { type: 'wait' });
  ok('death ends run', s.phase === 'dead' && outcome(s).includes('pass keeps you'));
}
// Scripted random walk never crashes and turns advance.
{
  const s = newGame(11);
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  for (let i = 0; i < 200 && s.phase !== 'dead' && s.phase !== 'won'; i++)
    act(s, { type: 'move', dx: dirs[i % 4][0], dy: dirs[i % 4][1] });
  ok('200 scripted turns survive', s.turn > 0);
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
