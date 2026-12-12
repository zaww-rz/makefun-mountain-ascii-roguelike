// When the Mountain Calls — tuning: canvas, region size, palette, gear gates.
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const REGION_W = 30;
export const REGION_H = 17;
export const REGIONS_ACROSS = 3; // 3x3 = nine connected regions

export const COLORS = {
  bg: '#0a0f14', panel: '#101820', panelEdge: '#2c4256',
  text: '#e8f1f8', dim: '#8fb0c4', accent: '#ffd166', danger: '#ff6b6b',
  good: '#2ee6a8', rock: '#5b7a94', path: '#33506b', snow: '#cfe8f5',
  pine: '#3fae6a', ice: '#9be7ff', scree: '#c9a86a', high: '#f4e3b2',
  player: '#ffd166', monster: '#ff8fa3', loot: '#ffe66d', quest: '#2ee6a8',
};

// Each gate needs one piece of gear found earlier in the pass.
export const GATES = {
  cliff: { glyph: '=', name: 'a sheer cliff', gear: 'rope', gearName: 'Climbing Rope' },
  icewall: { glyph: 'I', name: 'a wall of blue ice', gear: 'crampons', gearName: 'Crampons' },
  dark: { glyph: 'D', name: 'a lightless cave mouth', gear: 'lantern', gearName: 'Storm Lantern' },
  mist: { glyph: '%', name: 'curse-mist', gear: 'ward', gearName: 'Ward Charm' },
};
export const GEAR = {
  rope: { name: 'Climbing Rope', use: 'Cross cliffs. [G] haul: pull a foe adjacent.' },
  crampons: { name: 'Crampons', use: 'Cross ice walls; never slide on ice.' },
  lantern: { name: 'Storm Lantern', use: 'Enter dark caves. [G] flare: blind nearby foes.' },
  ward: { name: 'Ward Charm', use: 'Walk curse-mist unharmed; break curses.' },
  axe: { name: 'Ice Axe', use: 'Strike deals +3 damage.' },
  cloak: { name: 'Wolf Cloak', use: 'Take 1 less damage from every hit.' },
};
