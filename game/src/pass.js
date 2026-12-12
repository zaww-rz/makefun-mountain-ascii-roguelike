// The seeded mountain pass: nine connected regions (3x3), exactly one quest,
// one true clue, and gear placed before the gate that needs it.
import { REGION_W, REGION_H, GATES } from './config.js';
import { shuffle, pick, randInt } from './random.js';

const NAME_A = ['Howling', 'Frozen', 'Silent', 'Broken', 'Amber', 'Widow', 'Thunder', 'Pale', 'Iron'];
const NAME_B = ['Steps', 'Teeth', 'Saddle', 'Gallery', 'Chimney', 'Bowl', 'Stair', 'Veil', 'Crown'];
export const QUESTS = {
  relic: { title: 'Recover the Sun Relic', glyph: 'Ω',
           goal: 'Take the Sun Relic (Ω), then return to the trailhead (region 1).' },
  curse: { title: 'Break the Pass Curse', glyph: '†',
           goal: 'Reach the curse shrine (†) and break it with [E], then return to the trailhead.' },
  beast: { title: 'Drive Out the Beast', glyph: 'Y',
           goal: 'Slay the Old Yeti (Y), then return to the trailhead (region 1).' },
};

const idx = (x, y) => y * REGION_W + x;
export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= REGION_W || y >= REGION_H) return '#';
  return region.tiles[idx(x, y)];
}
export function setTile(region, x, y, glyph) { region.tiles[idx(x, y)] = glyph; }

function carvePath(region, x0, y0, x1, y1, rng) {
  let x = x0, y = y0;
  let guard = 0;
  while ((x !== x1 || y !== y1) && guard++ < 400) {
    if (region.tiles[idx(x, y)] === '#') region.tiles[idx(x, y)] = '.';
    if (x !== x1 && (y === y1 || rng() < 0.6)) x += Math.sign(x1 - x);
    else if (y !== y1) y += Math.sign(y1 - y);
  }
  region.tiles[idx(x1, y1)] = '.';
}

function generateRegion(rng, col, row, names) {
  const tiles = new Array(REGION_W * REGION_H).fill('#');
  const region = {
    col, row, index: row * 3 + col + 1, tiles, monsters: [], items: [],
    name: names[row * 3 + col], visited: false, changed: false,
    exits: {}, // dir -> [x,y] edge tile
  };
  // scatter terrain, then carve a web of paths between edge exits and centre
  const scatter = [['^', 0.05], ['T', 0.07], ['~', 0.04], [':', 0.05], ['h', 0.04], ['*', 0.10]];
  for (let y = 1; y < REGION_H - 1; y++) for (let x = 1; x < REGION_W - 1; x++) {
    let glyph = '.';
    const roll = rng();
    let acc = 0.58; // open snow-path
    for (const [g, p] of scatter) { acc += p; if (roll < acc) { glyph = g; break; } }
    if (roll >= acc) glyph = '#';
    tiles[idx(x, y)] = glyph;
  }
  const midX = Math.floor(REGION_W / 2), midY = Math.floor(REGION_H / 2);
  const edges = {
    west: [0, midY], east: [REGION_W - 1, midY],
    north: [midX, 0], south: [midX, REGION_H - 1],
  };
  if (col > 0) region.exits.west = edges.west;
  if (col < 2) region.exits.east = edges.east;
  if (row > 0) region.exits.north = edges.north;
  if (row < 2) region.exits.south = edges.south;
  for (const [x, y] of Object.values(region.exits)) {
    tiles[idx(x, y)] = '>';
    carvePath(region, x, y, midX, midY, rng);
  }
  carvePath(region, 2, 2, REGION_W - 3, REGION_H - 3, rng);
  carvePath(region, REGION_W - 3, 2, 2, REGION_H - 3, rng);
  return region;
}

function freeTiles(region, rng) {
  const out = [];
  for (let y = 1; y < REGION_H - 1; y++) for (let x = 1; x < REGION_W - 1; x++) {
    const g = tileAt(region, x, y);
    if (g === '.' || g === '*') out.push([x, y]);
  }
  return shuffle(rng, out);
}

const MONSTERS = [
  { glyph: 'w', name: 'ridge wolf', hp: 8, dmg: 3 },
  { glyph: 'g', name: 'scree goblin', hp: 10, dmg: 4 },
  { glyph: 's', name: 'snow serpent', hp: 12, dmg: 5 },
  { glyph: 'k', name: 'kestrel harrier', hp: 7, dmg: 4 },
];

export function generatePass(rng) {
  const names = shuffle(rng, NAME_A).map((a, i) => a + ' ' + NAME_B[i % NAME_B.length]);
  const regions = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++)
    regions.push(generateRegion(rng, col, row, names));
  const questType = pick(rng, Object.keys(QUESTS));
  const gateType = pick(rng, Object.keys(GATES));
  const gate = GATES[gateType];
  const questRegion = regions[8]; // far corner: the whole pass is the journey
  // Gate wall across the quest region's west approach, with a gate tile in it.
  for (let y = 1; y < REGION_H - 1; y++) setTile(questRegion, 6, y, '#');
  setTile(questRegion, 6, Math.floor(REGION_H / 2), gate.glyph);
  carvePath(questRegion, 7, Math.floor(REGION_H / 2), 20, Math.floor(REGION_H / 2), rng);
  // The gear that opens it waits in region 2 or 4 — always reachable first.
  const gearRegion = regions[pick(rng, [1, 3])];
  const [gx, gy] = freeTiles(gearRegion, rng)[0];
  gearRegion.items.push({ x: gx, y: gy, kind: 'gear', id: gate.gear, glyph: '!' });
  // Bonus gear and loot scattered on the way.
  const bonus = shuffle(rng, ['axe', 'cloak', 'lantern', 'rope', 'crampons', 'ward']
    .filter(id => id !== gate.gear)).slice(0, 2);
  bonus.forEach((id, i) => {
    const region = regions[[2, 5, 6, 7][i % 4]];
    const [x, y] = freeTiles(region, rng)[0];
    region.items.push({ x, y, kind: 'gear', id, glyph: '!' });
  });
  // True clue stone in region 1's neighbour: it names quest, place and gate.
  const clueRegion = regions[1];
  const [cx, cy] = freeTiles(clueRegion, rng)[0];
  clueRegion.items.push({ x: cx, y: cy, kind: 'clue', glyph: '?' });
  const clue = 'True clue: "' + QUESTS[questType].title + '" waits in ' + questRegion.name +
    ' (region 9), past ' + gate.name + '. The ' + gate.gearName + ' lies in ' + gearRegion.name + '.';
  // Quest objective in the far region, east of the gate.
  const objective = { x: 24, y: Math.floor(REGION_H / 2) };
  carvePath(questRegion, 20, objective.y, objective.x, objective.y, rng);
  if (questType === 'beast') {
    questRegion.monsters.push({ x: objective.x, y: objective.y, glyph: 'Y', name: 'the Old Yeti',
      hp: 34, maxHp: 34, dmg: 7, intent: 'stalk', blind: 0, boss: true });
  } else {
    questRegion.items.push({ x: objective.x, y: objective.y, kind: 'quest',
      glyph: QUESTS[questType].glyph });
  }
  // Ordinary monsters, herbs, stones and loot; denser deeper in.
  regions.forEach((region, i) => {
    const spots = freeTiles(region, rng);
    const count = i === 0 ? 1 : randInt(rng, 2, 3 + Math.floor(i / 3));
    for (let m = 0; m < count && spots.length; m++) {
      const [x, y] = spots.pop();
      const base = MONSTERS[Math.min(MONSTERS.length - 1, Math.floor(rng() * (1 + i / 2)))];
      region.monsters.push({ x, y, glyph: base.glyph, name: base.name, hp: base.hp,
        maxHp: base.hp, dmg: base.dmg, intent: 'stalk', blind: 0 });
    }
    if (spots.length) { const [x, y] = spots.pop(); region.items.push({ x, y, kind: 'herb', glyph: '+' }); }
    if (spots.length && rng() < 0.8) { const [x, y] = spots.pop(); region.items.push({ x, y, kind: 'loot', glyph: '$' }); }
    if (spots.length && rng() < 0.7) { const [x, y] = spots.pop(); region.items.push({ x, y, kind: 'stones', glyph: 'o' }); }
  });
  regions[0].visited = true;
  return { regions, questType, gateType, clue, questRegionIndex: 9 };
}
