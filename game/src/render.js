// Rendering: the ASCII map plus a side panel that names, at a
// glance, the seed, the region, the quest, the true clue, the gear
// and — when a foe is winding up — the choice in front of you.

import { ENEMY_TYPES, GEAR, HELP_LINES, MAP_H, MAP_W } from './config.js';
import { outcome, regionLabel } from './state.js';
import { idx, regionOf } from './world.js';

// CSS class per tile glyph; anything unlisted is a piece of gear.
const TILE_CLASS = {
  '#': 'wall', '^': 'peak', '.': 'floor', ',': 'grass', '+': 'door',
  i: 'ice', '=': 'chasm', '~': 'water', ':': 'shrine', '>': 'exit',
  S: 'clue', '*': 'relic', C: 'curse', '%': 'supply', o: 'supply',
};

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

// The glyph and class one map cell shows: darkness first (the Lantern
// Dark without a lantern), then foes, then the ! mark, then @.
function cellView(state, x, y, dark, marks) {
  const p = state.player;
  if (x === p.x && y === p.y) return ['@', 'player'];
  if (dark && regionOf(x, y) === 4 && Math.abs(x - p.x) + Math.abs(y - p.y) > 3) {
    return [' ', 'dark'];
  }
  const foe = state.enemies.find((e) => e.hp > 0 && e.x === x && e.y === y);
  if (foe) {
    const glyph = foe.state === 'winded'
      ? 'z'
      : foe.state === 'stunned'
        ? 's'
        : ENEMY_TYPES[foe.type].glyph;
    let cls = foe.type === 'beast' || foe.type === 'revenant' ? 'boss' : 'foe';
    if (foe.state === 'windup') cls = 'foe windup';
    return [glyph, cls];
  }
  if (marks.has(`${x},${y}`)) return ['!', 'mark'];
  const tile = state.tiles[idx(x, y)];
  return [tile, TILE_CLASS[tile] || 'gear'];
}

function mapHtml(state) {
  const dark = regionOf(state.player.x, state.player.y) === 4
    && !state.gear.has('lantern');
  const marks = new Set(
    state.enemies
      .filter((e) => e.hp > 0 && e.state === 'windup')
      .map((e) => `${e.tx},${e.ty}`),
  );
  const rows = [];
  for (let y = 0; y < MAP_H; y++) {
    let row = '';
    for (let x = 0; x < MAP_W; x++) {
      const [glyph, cls] = cellView(state, x, y, dark, marks);
      row += `<span class="${cls}">${esc(glyph)}</span>`;
    }
    rows.push(row);
  }
  return rows.join('\n') + '\n';
}

function gearHtml(state) {
  return Object.entries(GEAR)
    .map(([key, info]) => {
      const cls = state.gear.has(key) ? 'have' : 'lack';
      return `<div class="${cls}">${info.glyph} ${info.name} — ${info.desc}</div>`;
    })
    .join('');
}

function choiceHtml(state) {
  const windup = state.enemies.find((e) => e.hp > 0 && e.state === 'windup');
  if (!windup) return '';
  return `<div class="choice">! ${ENEMY_TYPES[windup.type].name} strikes the marked tile next turn.<br>
       Sidestep it (winded foe, double damage) · B brace (half + counter) · T rock (stun)</div>`;
}

function endHtml(state) {
  if (state.phase !== 'won' && state.phase !== 'dead') return '';
  const headline = state.phase === 'won' ? '★ THE PASS IS CROSSED ★' : '† THE PASS KEEPS YOU †';
  return `<div class="end">${headline}<br>${esc(outcome(state))}<br>Press R to retry seed ${state.seed}, N for a new mountain.</div>`;
}

export function render(state, root) {
  const p = state.player;
  const hpBar = '█'.repeat(Math.max(0, p.hp)) + '░'.repeat(Math.max(0, p.maxHp - p.hp));
  const leg = state.phase === 'return' ? 'THE WAY BACK' : 'THE CLIMB';
  const clue = state.clueRead ? esc(state.quest.clue) : 'Unread — the signpost never lies.';
  const clueHead = state.clueRead ? '(read)' : '(find S in Signpost Hollow)';
  const logLines = state.log.slice(-7).map((line) => `<div>${esc(line)}</div>`).join('');

  root.innerHTML = `
  <header>WHEN THE MOUNTAIN CALLS <span>an ASCII roguelike of nine regions</span></header>
  ${state.banner ? `<div class="banner">${esc(state.banner)}</div>` : ''}
  <main>
    <pre id="map">${mapHtml(state)}</pre>
    <aside>
      <div class="seed">Seed ${state.seed} · Turn ${state.turn} · ${leg}</div>
      <div class="region">${regionLabel(state)}</div>
      <div class="hp">HP ${p.hp}/${p.maxHp} <span class="bar">${hpBar}</span></div>
      <div>rocks o×${p.rocks} · rations %×${p.rations}${p.braced ? ' · BRACED' : ''}</div>
      <h3>Quest: ${state.quest.title}</h3>
      <div>${state.quest.goal}</div>
      <h3>True clue ${clueHead}</h3>
      <div class="clue">${clue}</div>
      <h3>Gear gates the pass</h3>${gearHtml(state)}
      ${choiceHtml(state)}${endHtml(state)}
      <h3>Log</h3>
      <div class="log">${logLines}</div>
      <div class="keys">arrows/WASD move+attack · B brace · T rock · F bell · E eat · . wait · ? help · R restart · N new seed</div>
      ${state.showHelp ? `<div class="help">${HELP_LINES.map(esc).join('<br>')}</div>` : ''}
      <div class="credits">Art: original ASCII drawn in code by the author; no external assets. Type: system monospace.</div>
    </aside>
  </main>`;
}
