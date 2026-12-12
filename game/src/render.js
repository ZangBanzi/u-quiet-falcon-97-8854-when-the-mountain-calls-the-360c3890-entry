// Rendering: ASCII map (coloured spans) + legible side panel naming
// seed, region, quest, clue, gear and the tactical choice at hand.
import { MAP_W, MAP_H, GEAR, ENEMY_TYPES, HELP_LINES } from './config.js';
import { idx, regionOf } from './world.js';
import { regionLabel, outcome } from './state.js';

const TILE_CLASS = {
  '#': 'wall', '^': 'peak', '.': 'floor', ',': 'grass', '+': 'door',
  'i': 'ice', '=': 'chasm', '~': 'water', ':': 'shrine', '>': 'exit',
  'S': 'clue', '*': 'relic', 'C': 'curse', '%': 'supply', 'o': 'supply',
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function render(state, root) {
  const p = state.player;
  const dark = regionOf(p.x, p.y) === 4 && !state.gear.has('lantern');
  const marks = new Map();
  for (const e of state.enemies) {
    if (e.hp > 0 && e.state === 'windup') marks.set(`${e.tx},${e.ty}`, '!');
  }
  let map = '';
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      let ch = state.tiles[idx(x, y)];
      let cls = TILE_CLASS[ch] || 'gear';
      if (dark && regionOf(x, y) === 4 && Math.abs(x - p.x) + Math.abs(y - p.y) > 3) {
        ch = ' '; cls = 'dark';
      }
      const foe = state.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
      if (foe && ch !== ' ') {
        ch = foe.state === 'winded' ? 'z' : foe.state === 'stunned' ? 's' : ENEMY_TYPES[foe.type].glyph;
        cls = foe.type === 'beast' || foe.type === 'revenant' ? 'boss' : 'foe';
        if (foe.state === 'windup') cls = 'foe windup';
      }
      if (marks.has(`${x},${y}`) && !(x === p.x && y === p.y)) { ch = '!'; cls = 'mark'; }
      if (x === p.x && y === p.y) { ch = '@'; cls = 'player'; }
      map += `<span class="${cls}">${esc(ch)}</span>`;
    }
    map += '\n';
  }
  const gearList = Object.entries(GEAR).map(([key, info]) =>
    `<div class="${state.gear.has(key) ? 'have' : 'lack'}">${info.glyph} ${info.name} — ${info.desc}</div>`).join('');
  const hpBar = '█'.repeat(Math.max(0, p.hp)) + '░'.repeat(Math.max(0, p.maxHp - p.hp));
  const windup = state.enemies.find((e) => e.hp > 0 && e.state === 'windup');
  const choice = windup
    ? `<div class="choice">! ${ENEMY_TYPES[windup.type].name} strikes the marked tile next turn.<br>
       Sidestep it (winded foe, double damage) · B brace (half + counter) · T rock (stun)</div>`
    : '';
  const end = (state.phase === 'won' || state.phase === 'dead')
    ? `<div class="end">${state.phase === 'won' ? '★ THE PASS IS CROSSED ★' : '† THE PASS KEEPS YOU †'}<br>${esc(outcome(state))}<br>Press R to retry seed ${state.seed}, N for a new mountain.</div>`
    : '';
  root.innerHTML = `
  <header>WHEN THE MOUNTAIN CALLS <span>an ASCII roguelike of nine regions</span></header>
  ${state.banner ? `<div class="banner">${esc(state.banner)}</div>` : ''}
  <main>
    <pre id="map">${map}</pre>
    <aside>
      <div class="seed">Seed ${state.seed} · Turn ${state.turn} · ${state.phase === 'return' ? 'THE WAY BACK' : 'THE CLIMB'}</div>
      <div class="region">${regionLabel(state)}</div>
      <div class="hp">HP ${p.hp}/${p.maxHp} <span class="bar">${hpBar}</span></div>
      <div>rocks o×${p.rocks} · rations %×${p.rations}${p.braced ? ' · BRACED' : ''}</div>
      <h3>Quest: ${state.quest.title}</h3>
      <div>${state.quest.goal}</div>
      <h3>True clue ${state.clueRead ? '(read)' : '(find S in Signpost Hollow)'}</h3>
      <div class="clue">${state.clueRead ? esc(state.quest.clue) : 'Unread — the signpost never lies.'}</div>
      <h3>Gear gates the pass</h3>${gearList}
      ${choice}${end}
      <h3>Log</h3>
      <div class="log">${state.log.slice(-7).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      <div class="keys">arrows/WASD move+attack · B brace · T rock · F bell · E eat · . wait · ? help · R restart · N new seed</div>
      ${state.showHelp ? `<div class="help">${HELP_LINES.map(esc).join('<br>')}</div>` : ''}
      <div class="credits">Art: original ASCII drawn in code by the author; no external assets. Type: system monospace.</div>
    </aside>
  </main>`;
}
