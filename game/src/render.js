// ASCII rendering on canvas: coloured glyphs, side panels for seed, region,
// quest, clue and gear — everything the brief asks for, readable at a glance.
import { VIEW_W, VIEW_H, REGION_W, REGION_H, COLORS, GEAR, GATES } from './config.js';
import { QUESTS, tileAt } from './pass.js';
import { region, encounterHint, hasGear } from './world.js';

const FONT = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
const MONO = '"DejaVu Sans Mono", "Liberation Mono", Consolas, monospace';
export function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function wrap(ctx, str, x, y, maxW, size, color, lineH = 23, align = 'left') {
  ctx.font = '600 ' + size + 'px ' + FONT;
  const words = str.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line.trim(), x, yy, size, color, align, 600);
      line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, yy, size, color, align, 600);
  return yy + lineH;
}

const GLYPH_COLOR = {
  '#': COLORS.rock, '^': '#dbeafe', '.': '#4a6d8c', '*': COLORS.snow,
  'T': COLORS.pine, '~': COLORS.ice, ':': COLORS.scree, 'h': COLORS.high,
  '>': COLORS.good, '=': '#f0abfc', 'I': COLORS.ice, 'D': '#a78bfa', '%': '#f472b6',
};

function drawTopBar(ctx, run) {
  ctx.fillStyle = COLORS.panel; ctx.fillRect(0, 0, VIEW_W, 56);
  ctx.fillStyle = COLORS.panelEdge; ctx.fillRect(0, 54, VIEW_W, 2);
  text(ctx, 'WHEN THE MOUNTAIN CALLS', 22, 28, 23, COLORS.accent);
  const reg = region(run);
  text(ctx, 'Region ' + reg.index + '/9 · ' + reg.name, 430, 28, 20, COLORS.text);
  text(ctx, '♥ ' + run.player.hp + '/' + run.player.maxHp, 880, 28, 21, '#ff8fa3');
  text(ctx, 'Turn ' + run.turns, 1010, 28, 19, COLORS.dim);
  text(ctx, 'Seed ' + run.seed, VIEW_W - 22, 28, 17, COLORS.dim, 'right', 600);
}

function drawMap(ctx, run, now) {
  const reg = region(run);
  const tile = 27;
  const ox = 26, oy = 76;
  ctx.fillStyle = '#0d141c';
  roundRect(ctx, ox - 8, oy - 8, REGION_W * tile + 16, REGION_H * tile + 16, 12); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  ctx.font = '700 24px ' + MONO;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let y = 0; y < REGION_H; y++) for (let x = 0; x < REGION_W; x++) {
    const g = tileAt(reg, x, y);
    ctx.fillStyle = GLYPH_COLOR[g] || COLORS.dim;
    ctx.fillText(g, ox + (x + 0.5) * tile, oy + (y + 0.5) * tile + 1);
  }
  for (const item of reg.items) {
    ctx.fillStyle = item.kind === 'quest' ? COLORS.quest : COLORS.loot;
    ctx.font = '900 25px ' + MONO;
    ctx.fillText(item.glyph, ox + (item.x + 0.5) * tile, oy + (item.y + 0.5) * tile + 1);
  }
  for (const m of reg.monsters) {
    if (m.hp <= 0) continue;
    const cx = ox + (m.x + 0.5) * tile, cy = oy + (m.y + 0.5) * tile;
    if (m.intent === 'strike') { // telegraphed: this foe hits next turn
      ctx.fillStyle = 'rgba(255,80,80,0.30)';
      ctx.beginPath(); ctx.arc(cx, cy, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COLORS.danger;
      ctx.font = '900 20px ' + FONT;
      ctx.fillText('!', cx + 14, cy - 16);
    }
    ctx.fillStyle = m.boss ? '#ff4757' : COLORS.monster;
    ctx.font = '900 26px ' + MONO;
    ctx.fillText(m.glyph, cx, cy + 1);
  }
  const p = run.player;
  const px = ox + (p.x + 0.5) * tile, py = oy + (p.y + 0.5) * tile;
  const pulse = 15 + Math.sin(now / 240) * 2;
  ctx.strokeStyle = COLORS.player; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(px, py, pulse, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = COLORS.player;
  ctx.font = '900 28px ' + MONO;
  ctx.fillText('@', px, py + 1);
  // legend under the map
  text(ctx, '@ you · # rock · ^ peaks · T pines (cover) · h high ground · ~ ice (slides) · : scree · > pass exit',
       ox, oy + REGION_H * tile + 34, 15.5, COLORS.dim, 'left', 600);
}

function drawSidePanel(ctx, run) {
  const x = 884, w = VIEW_W - x - 22;
  let y = 84;
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, x - 10, 68, w + 20, 556, 12); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  const quest = QUESTS[run.pass.questType];
  text(ctx, 'QUEST', x, y, 15, COLORS.dim, 'left', 900); y += 30;
  y = wrap(ctx, (run.questDone ? '✓ ' : '') + quest.title, x, y, w, 22, run.questDone ? COLORS.good : COLORS.accent, 27);
  y = wrap(ctx, run.questDone ? 'Done. Return to region 1 through the changed pass.' : quest.goal, x, y + 2, w, 16.5, COLORS.text, 22);
  y += 10;
  text(ctx, 'CLUE', x, y, 15, COLORS.dim, 'left', 900); y += 26;
  y = wrap(ctx, run.clueKnown ? run.pass.clue.replace('True clue: ', '') : 'Unread — find the clue stone (?) in region 2.',
           x, y, w, 16, run.clueKnown ? COLORS.good : COLORS.dim, 21);
  y += 10;
  text(ctx, 'GEAR (gates danger)', x, y, 15, COLORS.dim, 'left', 900); y += 27;
  if (!run.player.gear.length) { text(ctx, '— none yet. Gear (!) opens the pass.', x, y, 16, COLORS.dim); y += 24; }
  for (const id of run.player.gear) {
    text(ctx, '• ' + GEAR[id].name, x, y, 17, COLORS.loot); y += 23;
  }
  const gate = GATES[run.pass.gateType];
  text(ctx, (hasGear(run, gate.gear) ? '✓ ' : '✗ ') + gate.gearName + ' for ' + gate.name,
       x, y + 2, 15.5, hasGear(run, gate.gear) ? COLORS.good : COLORS.danger, 'left', 700);
  y += 34;
  text(ctx, 'Stones [T]: ' + run.player.stones + ' · Loot: ' + run.loot + ' · Slain: ' + run.slain,
       x, y, 16, COLORS.text, 'left', 600);
  y += 36;
  text(ctx, 'THE PASS (M for full map)', x, y, 15, COLORS.dim, 'left', 900); y += 16;
  run.pass.regions.forEach((reg, i) => {
    const gx = x + reg.col * 62, gy = y + reg.row * 44;
    ctx.fillStyle = i === run.regionIndex ? '#27435f' : COLORS.bg;
    roundRect(ctx, gx, gy, 54, 36, 7); ctx.fill();
    ctx.strokeStyle = i === run.regionIndex ? COLORS.player : COLORS.panelEdge;
    ctx.lineWidth = i === run.regionIndex ? 3 : 1.5; ctx.stroke();
    text(ctx, (i === run.regionIndex ? '@ ' : '') + reg.index + (reg.index === 9 ? ' Ω' : ''),
         gx + 27, gy + 19, 16, reg.visited ? COLORS.text : COLORS.dim, 'center', 900);
  });
  text(ctx, '1 trailhead → 9 quest', x + 196, y + 62, 15, COLORS.dim, 'left', 600);
}

function drawBottom(ctx, run) {
  const y0 = 586;
  ctx.fillStyle = 'rgba(255,107,107,0.13)';
  roundRect(ctx, 18, y0, 838, 44, 10); ctx.fill();
  wrap(ctx, encounterHint(run), 34, y0 + 13, 810, 17, '#ffd9d9', 21);
  let ly = y0 + 64;
  run.log.slice(0, 3).forEach((line, i) => {
    ly = wrap(ctx, line, 26, ly, 830, 16.5, i === 0 ? COLORS.text : COLORS.dim, 21) + 4;
  });
  text(ctx, 'Arrows/WASD move (bump = strike) · B brace · T stone · G gear · E interact · . wait · M nine-region map · R new run',
       26, VIEW_H - 22, 15.5, COLORS.dim, 'left', 600);
  text(ctx, 'All ASCII art original — no external assets.', VIEW_W - 22, VIEW_H - 22, 14, COLORS.dim, 'right', 600);
}

export function drawGame(ctx, run, now) {
  ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBar(ctx, run);
  if (run.changed) {
    ctx.fillStyle = 'rgba(255,160,60,0.16)'; ctx.fillRect(0, 56, VIEW_W, 0);
  }
  drawMap(ctx, run, now);
  drawSidePanel(ctx, run);
  drawBottom(ctx, run);
  if (run.changed && !run.questDone) { /* unreachable, kept simple */ }
}

export function drawOverview(ctx, run) {
  ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawTopBar(ctx, run);
  text(ctx, 'THE PASS — nine connected regions', VIEW_W / 2, 96, 30, COLORS.accent, 'center', 900);
  const cw = 300, ch = 168, ox = VIEW_W / 2 - cw * 1.5 - 24, oy = 140;
  run.pass.regions.forEach((reg, i) => {
    const x = ox + reg.col * (cw + 24), y = oy + reg.row * (ch + 24);
    const here = i === run.regionIndex;
    ctx.fillStyle = here ? '#1d2f42' : COLORS.panel;
    roundRect(ctx, x, y, cw, ch, 14); ctx.fill();
    ctx.strokeStyle = here ? COLORS.player : COLORS.panelEdge;
    ctx.lineWidth = here ? 4 : 2; ctx.stroke();
    text(ctx, 'Region ' + reg.index + (reg.index === 9 ? ' — QUEST' : reg.index === 1 ? ' — TRAILHEAD' : ''),
         x + cw / 2, y + 36, 17, reg.index === 9 ? COLORS.quest : COLORS.dim, 'center', 900);
    text(ctx, reg.visited ? reg.name : 'unvisited', x + cw / 2, y + 74, 22,
         reg.visited ? COLORS.text : COLORS.dim, 'center', 800);
    const marks = [];
    if (here) marks.push('@ YOU ARE HERE');
    if (reg.changed) marks.push('⚠ changed by avalanche');
    if (reg.monsters.some(m => m.hp > 0)) marks.push(reg.monsters.filter(m => m.hp > 0).length + ' foe(s)');
    if (reg.items.some(it => it.kind === 'gear')) marks.push('! gear');
    marks.forEach((m, j) => text(ctx, m, x + cw / 2, y + 108 + j * 26, 16,
      m.startsWith('@') ? COLORS.player : COLORS.dim, 'center', 700));
  });
  text(ctx, run.clueKnown ? run.pass.clue : 'Quest: ' + QUESTS[run.pass.questType].title + ' — read the clue stone (?) for the true way.',
       VIEW_W / 2, VIEW_H - 64, 18, COLORS.good, 'center', 700);
  text(ctx, 'Press M or click to return to the trail', VIEW_W / 2, VIEW_H - 30, 16, COLORS.dim, 'center', 600);
}

function overlay(ctx, title, color, lines, footer) {
  ctx.fillStyle = 'rgba(5,9,13,0.84)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.panel; roundRect(ctx, 270, 140, 740, 520, 18); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, title, VIEW_W / 2, 216, 42, color, 'center', 900);
  lines.forEach((line, i) => wrap(ctx, line, VIEW_W / 2, 282 + i * 46, 660, 21, COLORS.text, 27, 'center'));
  text(ctx, footer, VIEW_W / 2, 606, 23, COLORS.accent, 'center', 900);
}

export function drawTitle(ctx, run) {
  drawGame(ctx, run, 1000);
  overlay(ctx, 'WHEN THE MOUNTAIN CALLS', COLORS.accent, [
    'An ASCII roguelike: nine seeded regions, one @, one quest.',
    'Quest this seed: ' + QUESTS[run.pass.questType].title + '.',
    'A true clue points the way. Gear gates the danger.',
    'And the pass will not be the same on the way back.',
    'Arrows/WASD · B brace · T stone · G gear · M map',
  ], 'Press ENTER or click to set out');
}

export function drawOutcome(ctx, run) {
  drawGame(ctx, run, 1000);
  const won = run.outcome && run.outcome.won;
  overlay(ctx, won ? 'THE MOUNTAIN LETS YOU GO' : 'THE MOUNTAIN KEEPS YOU',
    won ? COLORS.good : COLORS.danger, [
      won ? 'Quest complete: ' + QUESTS[run.pass.questType].title + '.'
          : 'Death ends the run — ' + (run.outcome ? run.outcome.cause : 'the cold') + ' in ' + region(run).name + '.',
      'Turns ' + run.turns + ' · Foes slain ' + run.slain + ' · Loot ' + run.loot,
      'Regions visited ' + run.pass.regions.filter(r => r.visited).length + '/9 · HP ' + run.player.hp + '/' + run.player.maxHp,
      'Gear carried: ' + (run.player.gear.length ? run.player.gear.map(id => GEAR[id].name).join(', ') : 'none'),
      'Seed ' + run.seed + ' — same seed, same mountain.',
    ], 'Press ENTER or R for a new run');
}
