// Static design tables: regions, quests, gear, beasts.
// The pass is nine connected regions in a 3x3 grid, walked in a
// snake: trailhead -> ... -> summit shrine, then back again.
export const REGION_W = 22;
export const REGION_H = 11;
export const MAP_W = REGION_W * 3;
export const MAP_H = REGION_H * 3;

export const REGION_NAMES = [
  'Trailhead Pines', 'Signpost Hollow', 'Goat Ledge',
  'Meltwater Steps', 'Lantern Dark', 'Wind Chapel',
  'Icefall', 'Chasm Bridge', 'Summit Shrine',
];
// Snake route through the 3x3 grid (region indices in walking order).
export const ROUTE = [0, 1, 2, 5, 4, 3, 6, 7, 8];

export const QUESTS = {
  relic: {
    title: 'Recover the Sun Relic',
    goal: 'Take the Sun Relic (*) from the Summit Shrine, then return to the trailhead (>).',
    clue: 'The signpost carving is true: the relic rests unguarded, but the pass resents thieves — the way back will not be the way up.',
    objectiveGlyph: '*',
    objectiveName: 'Sun Relic',
  },
  curse: {
    title: 'Break the Pass Curse',
    goal: 'Ring the Ward Bell at the cursed stone (C) in the Summit Shrine, then return to the trailhead (>).',
    clue: 'The signpost carving is true: only the Ward Bell, rung at the stone itself, breaks the curse. Steel will not.',
    objectiveGlyph: 'C',
    objectiveName: 'Cursed Stone',
  },
  beast: {
    title: 'Drive Out the Beast',
    goal: 'Drive the summit beast (B) from the pass: wound it three times, then return to the trailhead (>).',
    clue: 'The signpost carving is true: the beast charges in a straight line and is winded after a miss — sidestep, then strike.',
    objectiveGlyph: 'B',
    objectiveName: 'Summit Beast',
  },
};

export const GEAR = {
  crampons: { glyph: 'c', name: 'Crampons', desc: 'cross ice (i) without slipping' },
  rope: { glyph: 'r', name: 'Climbing Rope', desc: 'cross the chasm (~)' },
  lantern: { glyph: 'l', name: 'Storm Lantern', desc: 'see in the Lantern Dark' },
  bell: { glyph: 'b', name: 'Ward Bell', desc: 'breaks curses; stuns wisps when rung (F)' },
  axe: { glyph: 'a', name: 'Ice Axe', desc: '+1 damage; smash cracked ice (x)' },
};

export const ENEMY_TYPES = {
  goat: { glyph: 'g', name: 'crag goat', hp: 4, dmg: 2, style: 'charger' },
  wisp: { glyph: 'w', name: 'pass wisp', hp: 3, dmg: 2, style: 'spitter' },
  marmot: { glyph: 'm', name: 'brigand marmot', hp: 3, dmg: 1, style: 'biter' },
  revenant: { glyph: 'R', name: 'revenant', hp: 6, dmg: 3, style: 'charger' },
  beast: { glyph: 'B', name: 'summit beast', hp: 9, dmg: 3, style: 'charger' },
};

export const HELP_LINES = [
  'Move / attack: arrows, WASD or vi keys (bump a foe to strike)',
  'B brace: halve the next hit and counter for 1',
  'T throw a rock (range 4, stuns)    F ring the Ward Bell',
  'E eat a ration (+4 HP)    . wait a turn',
  'Foes telegraph with ! — sidestep the marked tile and they',
  'end up winded (z): your next hit on them deals double.',
  'R restart this seed    N new seed    ? this help',
];
