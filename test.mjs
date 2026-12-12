// Logic tests (node test.mjs): nine regions, exactly one quest, a true clue,
// gear placed before its gate, the pass changes, and death ends the run.
import assert from 'node:assert';
import { createRun, startRun, changeThePass, waitTurn } from './game/src/world.js';

for (let seed = 1; seed <= 30; seed++) {
  const run = createRun(seed);
  assert(run.pass.regions.length === 9, 'nine regions');
  assert(['relic', 'curse', 'beast'].includes(run.pass.questType), 'one quest');
  assert(run.pass.clue.includes('region 9'), 'clue points to region 9');
  const gearRegions = run.pass.regions.filter(r => r.items.some(i => i.kind === 'gear'));
  assert(gearRegions.length >= 3, 'gear placed in the pass');
  assert(gearRegions.every(r => r.index < 9), 'gear waits before the quest region');
}
const run = createRun(3);
startRun(run);
changeThePass(run);
assert(run.changed && run.pass.regions[1].changed, 'pass changes on the way back');
run.player.hp = 1;
run.pass.regions[0].monsters = [{ x: run.player.x + 1, y: run.player.y, glyph: 'w',
  name: 'wolf', hp: 8, maxHp: 8, dmg: 9, intent: 'strike', blind: 0 }];
waitTurn(run);
assert(run.screen === 'outcome' && !run.outcome.won, 'death ends the run with outcome');
console.log('mountain tests pass: 30 seeded passes valid, changed pass + death verified');
