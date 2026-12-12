// Entry: build a seeded run, wire input to actions, render each turn.
import { newGame } from './state.js';
import { act } from './actions.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { seedFromUrl } from './random.js';
import { stageShot } from './shots.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
let seed = seedFromUrl(location.search);
let state = newGame(seed);
const shot = params.get('shot');
if (shot) stageShot(state, shot);
render(state, root);

bindInput(
  (action) => { act(state, action); render(state, root); },
  (meta) => {
    if (meta === 'help') state.showHelp = !state.showHelp;
    if (meta === 'restart') state = newGame(seed);
    if (meta === 'new-seed') { seed = (seed * 1103515245 + 12345) % 100000; state = newGame(seed); }
    render(state, root);
  },
);
