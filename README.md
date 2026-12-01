# rawa-abu-survival

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/alie121/rawa-abu-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/alie121/rawa-abu-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Rawa Abu — a top-down survival game in vanilla canvas, rendered 2.5D (oblique projection, painter's algorithm, extruded sprites, sun shadows, zoomed camera). You are Aru, the last survivor of an ash marsh after an eruption. Gather wood, stone, berries and fiber; craft torches, spears and campfires; keep your hunger up; and survive the night, when the Shadows — liquid dark that fears fire and cannot be killed, only driven off — come hunting. A 90-second day/night cycle, fear meter, stamina sprinting, neutral wildlife (Ash Boars to hunt, Ash Crane birds), treasure chests, and one relic: the Heart of the Marsh.

## Systems

- Day/night cycle (90 s) with dusk, night siege, and dawn fog.
- First Night quest chain: gather, craft, build, survive.
- Gathering (wood, stone, berries, fiber) and 3-tab crafting.
- Buildings: campfire, furnace, beacon, walls, spikes.
- Shadows that fear fire and stalk the firelight edge.
- Hunger, stamina, fear; Ash Boar and Ash Crane wildlife.
- Treasure chests and the Heart of the Marsh relic.
- 2.5D oblique render: painter's algorithm, extruded sprites.

| Brief requirement | File | Screenshot |
|---|---|---|
| Character on a world | game/js/sprites.js | 01-cover-golden-hour.jpg |
| Day and night | game/js/daynight.js | 01-cover-golden-hour.jpg, 02-night-siege.jpg |
| Health and hunger readouts | game/js/render.js | 01-cover-golden-hour.jpg |
| Small inventory | game/js/render.js | 01-cover-golden-hour.jpg |
| Something gathered and built | game/js/player.js, game/js/building.js | 01-cover-golden-hour.jpg, 03-crafting.jpg |
| A threat on screen | game/js/shadow-creatures.js | 04-combat-gather.jpg |

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

WASD move · Shift sprint · E gather · Space/click attack · Q crafting · F place building · 1-3 eat. No build step, no network requests: open game/index.html and play.

---

<sub>Entered on [make.fun](https://make.fun/?ref=0p8fnd32&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
