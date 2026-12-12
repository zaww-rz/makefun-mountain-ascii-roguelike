// Deterministic screenshot scenes (?shot=cover|overview|changed|outcome&seed=N):
// real run states — clue read, gear carried, an encounter mid-decision.
import { createRun, startRun, say, changeThePass } from './world.js';
import { GATES } from './config.js';

function equipForQuest(run) {
  const gate = GATES[run.pass.gateType];
  run.player.gear = [gate.gear, 'axe'];
  run.clueKnown = true;
}

export function shotScene(name, seed) {
  const run = createRun(seed);
  startRun(run);
  if (name === 'overview') {
    equipForQuest(run);
    run.pass.regions.forEach((r, i) => { if (i < 6) r.visited = true; });
    run.regionIndex = 4;
    run.turns = 87;
    run.screen = 'overview';
    return run;
  }
  if (name === 'changed') {
    equipForQuest(run);
    run.questDone = true;
    run.regionIndex = 4;
    run.pass.regions.forEach((r, i) => { if (i < 8) r.visited = true; });
    run.player.x = 14; run.player.y = 8;
    run.player.hp = 13; run.turns = 164; run.slain = 6; run.loot = 75;
    changeThePass(run);
    run.log = run.log.slice(0, 1);
    say(run, 'Quest done — but avalanches have rewritten the trail home.');
    return run;
  }
  if (name === 'outcome') {
    equipForQuest(run);
    run.questDone = true;
    run.changed = true;
    run.turns = 231; run.slain = 9; run.loot = 125;
    run.player.hp = 9;
    run.pass.regions.forEach(r => { r.visited = true; });
    run.outcome = { won: true };
    run.screen = 'outcome';
    return run;
  }
  // cover: mid-pass encounter — a foe telegraphing its strike beside the @
  equipForQuest(run);
  run.regionIndex = 4;
  run.pass.regions.forEach((r, i) => { if (i <= 4) r.visited = true; });
  const reg = run.pass.regions[4];
  run.player.x = 14; run.player.y = 8;
  run.player.hp = 17; run.turns = 96; run.slain = 3; run.loot = 50;
  reg.monsters = reg.monsters.filter(m => m.hp > 0).slice(0, 2);
  if (!reg.monsters.length) reg.monsters.push({ x: 15, y: 8, glyph: 'w', name: 'ridge wolf', hp: 8, maxHp: 8, dmg: 3, intent: 'strike', blind: 0 });
  const foe = reg.monsters[0];
  foe.x = 15; foe.y = 8; foe.intent = 'strike';
  if (reg.monsters[1]) { reg.monsters[1].x = 19; reg.monsters[1].y = 5; reg.monsters[1].intent = 'stalk'; }
  run.log = [];
  say(run, 'Region 5/9 — ' + reg.name + '. The ' + foe.name + ' bares its teeth.');
  say(run, run.pass.clue);
  return run;
}
