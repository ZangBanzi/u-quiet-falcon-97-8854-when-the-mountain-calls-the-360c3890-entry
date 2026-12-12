// Keyboard input. Every key is one turn, except help, restart and
// new-seed, which are free. Movement accepts arrows, WASD and the
// vi keys with their diagonals, because roguelike hands differ.

const MOVES = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
  k: [0, -1],
  j: [0, 1],
  h: [-1, 0],
  l: [1, 0],
  y: [-1, -1],
  u: [1, -1],
  b: [-1, 1],
  n: [1, 1],
};

// Single-key actions. Uppercase B/T/F/E are the documented keys;
// lowercase t/f/e work too, while lowercase b/n stay vi diagonals.
const ACTIONS = {
  B: 'brace',
  T: 'throw',
  t: 'throw',
  F: 'bell',
  f: 'bell',
  E: 'eat',
  e: 'eat',
};

const META = {
  '?': 'help',
  R: 'restart',
  N: 'new-seed',
};

export function bindInput(onAction, onMeta) {
  window.addEventListener('keydown', (event) => {
    const key = event.key;

    if (META[key]) {
      onMeta(META[key]);
      return;
    }
    if (ACTIONS[key]) {
      onAction({ type: ACTIONS[key] });
      return;
    }
    if (key === '.' || key === ' ') {
      onAction({ type: 'wait' });
      event.preventDefault();
      return;
    }
    const move = MOVES[key] ?? MOVES[key.toLowerCase()];
    if (move) {
      onAction({ type: 'move', dx: move[0], dy: move[1] });
      event.preventDefault();
    }
  });
}
