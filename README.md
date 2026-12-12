# u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/ZangBanzi/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/ZangBanzi/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890-entry/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

**When the Mountain Calls** — an original ASCII roguelike. A seeded pass of nine connected regions, one `@` adventurer on keyboard turns, and exactly one quest per seed: recover the Sun Relic, break the pass curse, or drive out the summit beast. A signpost holds a true clue; gear found in the pass (crampons, rope, storm lantern, ward bell, ice axe) gates the ice, the chasm and the dark. Foes telegraph their strikes with `!` — sidestep and they end winded (double damage), brace to halve and counter, or throw a rock to stun. Finish the quest and the pass changes on the way back: an avalanche seals a door and revenants walk the route home. Death ends the run, and the run reports its outcome.

Art: original ASCII drawn in code by the author; no external assets.

## Run it

```sh
node serve.ts   # then open http://localhost:8080 (add ?seed=7 for a chosen mountain)
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
node test.mjs   # headless tests of the game loop
```

Node.js 22.18 or later, standard library only; the game itself is static files under `game/` and plays offline.

---

<sub>Entered on [make.fun](https://make.fun/?ref=h7gr7nzg&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
