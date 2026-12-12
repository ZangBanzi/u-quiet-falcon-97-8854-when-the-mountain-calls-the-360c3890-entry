// Keyboard + mouse input. Every key is one turn (except help/restart).
const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n: [1, 1],
};

export function bindInput(onAction, onMeta) {
  window.addEventListener('keydown', (ev) => {
    const key = ev.key;
    if (key === '?') { onMeta('help'); return; }
    if (key === 'R') { onMeta('restart'); return; }
    if (key === 'N') { onMeta('new-seed'); return; }
    if (key === 'B') { onAction({ type: 'brace' }); return; }
    if (key === 'T' || key === 't') { onAction({ type: 'throw' }); return; }
    if (key === 'F' || key === 'f') { onAction({ type: 'bell' }); return; }
    if (key === 'E' || key === 'e') { onAction({ type: 'eat' }); return; }
    if (key === '.' || key === ' ') { onAction({ type: 'wait' }); ev.preventDefault(); return; }
    const move = MOVES[key] || MOVES[key.toLowerCase()];
    if (move) {
      onAction({ type: 'move', dx: move[0], dy: move[1] });
      ev.preventDefault();
    }
  });
}
