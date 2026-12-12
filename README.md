# When the Mountain Calls — an ASCII roguelike

[![CI](https://github.com/zaww-rz/makefun-mountain-ascii-roguelike/actions/workflows/verify.yml/badge.svg)](https://github.com/zaww-rz/makefun-mountain-ascii-roguelike/actions/workflows/verify.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zaww-rz/makefun-mountain-ascii-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/zaww-rz/makefun-mountain-ascii-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

One @ adventurer crosses a seeded mountain pass of nine connected ASCII
regions on keyboard turns. Each seed sets exactly one quest — recover the Sun
Relic, break the pass curse, or drive out the Old Yeti. A true clue stone
names the place and the gate; gear found in the pass (rope, crampons, lantern,
ward charm) gates the danger; and once the quest is done, avalanches and storm
wolves change the pass for the way back. Death ends the run with its outcome.

Entry for the make.fun bounty: https://make.fun/c/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890

## How to play

- **Arrows / WASD** move; bump a foe to strike. **B** brace · **T** throw stone ·
  **G** use gear · **E** interact · **.** wait · **M** nine-region map · **R** new run.
- Foes telegraph: `!` means it strikes next turn — sidestep, brace, hide in
  pines (`T`), take high ground (`h`, +2 damage), or kill it first. Ice (`~`) slides.
- Read the clue stone (`?`), carry the right gear past the gate, settle the
  quest in region 9, then return to the trailhead through the changed pass.

## Run it

Static files, no build step, no network requests, no dependencies:

```bash
node serve.ts        # then open http://localhost:8080
# or any static server over game/
```

`main.ts` (Node 22) hands the game in: it copies `game/` and `screenshots/`
to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
vendored `vendor/makefun-game.ts`, unchanged from the bounty kit.

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node test.mjs        # logic tests: generation, rules, full-run simulation
```

Screenshots in `screenshots/` are real browser renders of the game's own
deterministic scenes (`shots.json`, `?shot=…&seed=7`).

## Structure

- `game/src/pass.js` — seeded nine-region pass, one quest, true clue, gear-before-gate placement.
- `game/src/world.js` — turn rules, tactical encounters, the changed pass, outcomes.
- `game/src/render.js` — coloured ASCII, quest/clue/gear panels, overview map.
- `game/src/input.js`, `audio.js`, `shots.js`, `main.js`. All ASCII art is original; no external assets.

## License

MIT — see [LICENSE](LICENSE).
