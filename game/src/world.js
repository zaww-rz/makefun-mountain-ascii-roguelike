// Turn rules: movement and terrain, tactical encounters with telegraphed
// intents, gear gates, the quest, the changed pass on the way back, death.
import { REGION_W, REGION_H, GATES, GEAR } from './config.js';
import { makeRng } from './random.js';
import { generatePass, tileAt, setTile, QUESTS } from './pass.js';

export function createRun(seed) {
  const rng = makeRng(seed);
  const pass = generatePass(rng);
  return {
    seed, rng, screen: 'title', // title|play|overview|outcome
    pass, regionIndex: 0,
    player: { x: 3, y: Math.floor(REGION_H / 2), hp: 22, maxHp: 22, gear: [], stones: 3 },
    questDone: false, clueKnown: false, changed: false, outcome: null,
    turns: 0, slain: 0, loot: 0, braced: false, log: [],
  };
}

export function region(run) { return run.pass.regions[run.regionIndex]; }
export function say(run, text) {
  run.log.unshift(text);
  run.log = run.log.slice(0, 5);
}
function monsterAt(run, x, y) {
  return region(run).monsters.find(m => m.hp > 0 && m.x === x && m.y === y);
}
export function hasGear(run, id) { return run.player.gear.includes(id); }

const BLOCKING = new Set(['#', '^']);
function gateAt(run, x, y) {
  const g = tileAt(region(run), x, y);
  return Object.values(GATES).find(gate => gate.glyph === g) || null;
}

export function startRun(run) {
  run.screen = 'play';
  say(run, 'The mountain calls. Quest: ' + QUESTS[run.pass.questType].title + '.');
  say(run, 'Find the clue stone (?) in the next region. [M] map of the nine regions.');
}

/** One player action = one turn. Returns an event name for sound. */
export function playerMove(run, dx, dy) {
  const p = run.player, reg = region(run);
  const nx = p.x + dx, ny = p.y + dy;
  // walking off an edge exit crosses into the neighbouring region
  if (nx < 0 || ny < 0 || nx >= REGION_W || ny >= REGION_H) return crossRegion(run, dx, dy);
  const foe = monsterAt(run, nx, ny);
  if (foe) return strike(run, foe); // bump to attack
  const gate = gateAt(run, nx, ny);
  if (gate && !hasGear(run, gate.gear)) {
    say(run, 'Blocked by ' + gate.name + '. You need the ' + gate.gearName + '.');
    return 'denied';
  }
  const tile = tileAt(reg, nx, ny);
  if (BLOCKING.has(tile)) { say(run, tile === '^' ? 'Too steep. Find a path around.' : 'Solid rock.'); return 'bump'; }
  p.x = nx; p.y = ny;
  let event = 'step';
  if (tile === '~' && !hasGear(run, 'crampons')) {
    // ice slides you one extra tile — position is a decision here
    const sx = nx + dx, sy = ny + dy;
    if (!BLOCKING.has(tileAt(reg, sx, sy)) && !monsterAt(run, sx, sy)
        && sx > 0 && sy > 0 && sx < REGION_W - 1 && sy < REGION_H - 1) {
      p.x = sx; p.y = sy; say(run, 'You slide across the ice!');
      event = 'slide';
    }
  }
  if (tile === ':' && run.rng() < 0.5) say(run, 'Scree clatters — everything nearby heard that.');
  if (tile === '%' && !hasGear(run, 'ward')) { hurt(run, 2, 'curse-mist'); event = 'hurt'; }
  pickup(run);
  return finishTurn(run, event);
}

function crossRegion(run, dx, dy) {
  const reg = region(run);
  const col = reg.col + dx, row = reg.row + dy;
  if (col < 0 || col > 2 || row < 0 || row > 2) return 'bump';
  run.regionIndex = row * 3 + col;
  const next = region(run);
  next.visited = true;
  run.player.x = dx === 1 ? 1 : dx === -1 ? REGION_W - 2 : run.player.x;
  run.player.y = dy === 1 ? 1 : dy === -1 ? REGION_H - 2 : run.player.y;
  say(run, 'Region ' + next.index + '/9 — ' + next.name + (next.changed ? ' (changed!)' : ''));
  if (run.questDone && run.regionIndex === 0) return winRun(run);
  return finishTurn(run, 'cross');
}

function pickup(run) {
  const reg = region(run), p = run.player;
  const i = reg.items.findIndex(it => it.x === p.x && it.y === p.y);
  if (i === -1) return;
  const item = reg.items[i];
  if (item.kind === 'gear') {
    reg.items.splice(i, 1);
    p.gear.push(item.id);
    say(run, 'Gear found: ' + GEAR[item.id].name + ' — ' + GEAR[item.id].use);
  } else if (item.kind === 'clue') {
    run.clueKnown = true;
    say(run, run.pass.clue);
  } else if (item.kind === 'herb') {
    reg.items.splice(i, 1);
    p.hp = Math.min(p.maxHp, p.hp + 6);
    say(run, 'Bitter herbs. +6 HP.');
  } else if (item.kind === 'loot') {
    reg.items.splice(i, 1);
    run.loot += 25;
    say(run, 'A dead climber\'s purse: +25 loot.');
  } else if (item.kind === 'stones') {
    reg.items.splice(i, 1);
    p.stones += 3;
    say(run, 'Pocketed 3 throwing stones [T].');
  } else if (item.kind === 'quest') {
    if (run.pass.questType === 'relic') {
      reg.items.splice(i, 1);
      completeQuest(run, 'The Sun Relic is yours — warm as a held coal. Now get back!');
    } else {
      say(run, 'The curse shrine hums. Press [E] to break the curse' +
        (hasGear(run, 'ward') ? '.' : ' — without a Ward Charm it will bite.'));
    }
  }
}

export function interact(run) {
  const reg = region(run), p = run.player;
  const shrine = reg.items.find(it => it.kind === 'quest' && it.x === p.x && it.y === p.y);
  if (shrine && run.pass.questType === 'curse') {
    reg.items.splice(reg.items.indexOf(shrine), 1);
    if (!hasGear(run, 'ward')) hurt(run, 6, 'the curse');
    completeQuest(run, 'The curse breaks like ice on a lake. Now get back!');
    return finishTurn(run, 'quest');
  }
  say(run, 'Nothing to do here. [F] strike · [B] brace · [T] throw stone · [G] use gear.');
  return null;
}

function completeQuest(run, text) {
  run.questDone = true;
  say(run, text);
  changeThePass(run);
}

/** The way back is not the way in: avalanches, storm-spawned hunters, cracked ice. */
export function changeThePass(run) {
  run.changed = true;
  for (const reg of run.pass.regions) {
    if (reg.index === 9) continue;
    reg.changed = true;
    let dropped = 0;
    for (let tries = 0; tries < 60 && dropped < 7; tries++) {
      const x = 2 + Math.floor(run.rng() * (REGION_W - 4));
      const y = 2 + Math.floor(run.rng() * (REGION_H - 4));
      const g = tileAt(reg, x, y);
      if ((g === '.' || g === '*') && !(reg === region(run) && x === run.player.x && y === run.player.y)) {
        setTile(reg, x, y, '#'); // avalanche rubble
        dropped++;
      }
    }
    if (reg.visited && reg.monsters.filter(m => m.hp > 0).length < 3) {
      reg.monsters.push({ x: REGION_W - 4, y: 3, glyph: 'w', name: 'storm wolf',
        hp: 9, maxHp: 9, dmg: 4, intent: 'stalk', blind: 0 });
    }
  }
  say(run, 'THE PASS HAS CHANGED: avalanches behind you, storm wolves on the trail.');
}

export function strike(run, foe) {
  const p = run.player;
  let dmg = 5 + (hasGear(run, 'axe') ? 3 : 0);
  if (tileAt(region(run), p.x, p.y) === 'h') { dmg += 2; say(run, 'High ground! +2 damage.'); }
  foe.hp -= dmg;
  say(run, 'You strike the ' + foe.name + ' for ' + dmg + (foe.hp <= 0 ? ' — slain!' : ' (' + foe.hp + ' HP left).'));
  if (foe.hp <= 0) {
    run.slain++;
    if (foe.boss) completeQuest(run, 'The Old Yeti falls. The pass is quiet — get back!');
  }
  return finishTurn(run, 'hit');
}

export function brace(run) {
  run.braced = true;
  say(run, 'You brace behind your pack. Next hit is halved.');
  return finishTurn(run, 'brace');
}

export function throwStone(run) {
  const p = run.player;
  if (p.stones <= 0) { say(run, 'No stones left.'); return 'denied'; }
  const foes = region(run).monsters.filter(m => m.hp > 0)
    .sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.y - p.y) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
  const foe = foes[0];
  if (!foe || Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y) > 4) {
    say(run, 'No foe within stone range (4).'); return 'denied';
  }
  p.stones--;
  foe.hp -= 4;
  say(run, 'Stone cracks the ' + foe.name + ' for 4' + (foe.hp <= 0 ? ' — slain!' : '.'));
  if (foe.hp <= 0) {
    run.slain++;
    if (foe.boss) completeQuest(run, 'The Old Yeti falls. The pass is quiet — get back!');
  }
  return finishTurn(run, 'throw');
}

export function useGear(run) {
  const p = run.player;
  if (hasGear(run, 'lantern')) {
    let blinded = 0;
    for (const m of region(run).monsters) {
      if (m.hp > 0 && Math.abs(m.x - p.x) + Math.abs(m.y - p.y) <= 3) { m.blind = 2; blinded++; }
    }
    say(run, blinded ? 'Lantern flare! ' + blinded + ' foe(s) blinded for 2 turns.' : 'The lantern flares at nobody.');
    return finishTurn(run, 'flare');
  }
  if (hasGear(run, 'rope')) {
    const foe = region(run).monsters.filter(m => m.hp > 0)
      .sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.y - p.y) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)))[0];
    if (foe && Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y) <= 3) {
      foe.x = p.x + Math.sign(foe.x - p.x); foe.y = p.y + Math.sign(foe.y - p.y);
      say(run, 'Rope haul! The ' + foe.name + ' is dragged beside you.');
      return finishTurn(run, 'haul');
    }
  }
  say(run, 'No usable gear trick here. Gear works by being carried, mostly.');
  return null;
}

function hurt(run, amount, source) {
  let dmg = amount;
  if (run.braced) { dmg = Math.ceil(dmg / 2); run.braced = false; }
  if (tileAt(region(run), run.player.x, run.player.y) === 'T') dmg = Math.max(1, dmg - 2);
  if (hasGear(run, 'cloak')) dmg = Math.max(1, dmg - 1);
  run.player.hp -= dmg;
  say(run, source + ' hurts you for ' + dmg + '.');
  if (run.player.hp <= 0) {
    run.player.hp = 0;
    run.outcome = { won: false, cause: source };
    run.screen = 'outcome';
  }
  return dmg;
}

function winRun(run) {
  run.outcome = { won: true };
  run.screen = 'outcome';
  return 'victory';
}

/** Monsters act after you. Intent is telegraphed: '!' means it strikes next. */
function finishTurn(run, event) {
  if (run.screen !== 'play') return event;
  run.turns++;
  const p = run.player;
  for (const m of region(run).monsters) {
    if (m.hp <= 0) continue;
    const dist = Math.abs(m.x - p.x) + Math.abs(m.y - p.y);
    if (m.blind > 0) { m.blind--; m.intent = 'blind'; continue; }
    if (dist === 1) {
      if (m.intent === 'strike') {
        hurt(run, m.dmg, 'The ' + m.name);
        m.intent = 'stalk';
        if (run.screen !== 'play') return 'dead';
      } else {
        m.intent = 'strike'; // telegraph: sidestep, brace, or kill it first
      }
    } else if (dist <= 7) {
      m.intent = 'stalk';
      const dx = Math.sign(p.x - m.x), dy = Math.sign(p.y - m.y);
      const options = Math.abs(p.x - m.x) >= Math.abs(p.y - m.y)
        ? [[m.x + dx, m.y], [m.x, m.y + dy]] : [[m.x, m.y + dy], [m.x + dx, m.y]];
      for (const [nx, ny] of options) {
        const g = tileAt(region(run), nx, ny);
        if (!BLOCKING.has(g) && !gateAt(run, nx, ny) && !monsterAt(run, nx, ny)
            && !(nx === p.x && ny === p.y)) { m.x = nx; m.y = ny; break; }
      }
    } else {
      m.intent = 'stalk';
    }
  }
  return event;
}

export function waitTurn(run) {
  say(run, 'You hold still, breathing mountain air.');
  return finishTurn(run, 'wait');
}

/** The tactical read shown to the player: what the nearest foe will do. */
export function encounterHint(run) {
  const p = run.player;
  const foes = region(run).monsters.filter(m => m.hp > 0)
    .sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.y - p.y) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
  const foe = foes[0];
  if (!foe) return 'No foes in this region. Breathe.';
  const dist = Math.abs(foe.x - p.x) + Math.abs(foe.y - p.y);
  if (foe.intent === 'strike')
    return '⚠ The ' + foe.name + ' STRIKES next turn (' + foe.dmg + ' dmg). Sidestep, [B] brace, hide in pines (T), or kill it first.';
  if (dist <= 4) return 'The ' + foe.name + ' closes in (' + foe.hp + ' HP). [T] stone, high ground (h) +2 dmg, pines (T) soften hits.';
  return 'A ' + foe.name + ' stalks this region (' + foe.hp + ' HP).';
}
