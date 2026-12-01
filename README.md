# Emberfall Hollow

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/alpha-working/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/alpha-working/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

![Emberfall Hollow dusk camp](screenshots/1-cover-dusk-camp.jpg)

A complete original survival game for the make.fun “Make the best survival game” bounty. Mira is stranded in a rain-dark ashwood hollow: gather ember pine, basalt, sedge, berries, and glowcap resin; craft tools and meals; build a campfire, thorn walls, and a signal pyre; then survive the Gloomhounds that hunt after dusk.

## Play

```sh
node serve.ts
```

Open the printed local address in a desktop browser. The game itself is static files under `game/` and needs no network request.

Controls: WASD or arrow keys move, mouse aims, click or E gathers/fights, Shift sprints, Space dashes, Q eats, F uses a bandage, R feeds a nearby fire, and 1–7 or the craft panel crafts/builds.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Source layout

- `game/src/config.js` — items, recipes, phases, world constants
- `game/src/world.js` — resource world, collisions, structure queries
- `game/src/survival.js` — needs, crafting, building, fire/light rules
- `game/src/entities.js` — player, beasts, pickups, effects
- `game/src/render.js` — canvas world rendering
- `game/src/hud.js` — vitals, inventory, craft panel, minimap
- `game/src/shots.js` — deterministic screenshot scenes built through game systems
- `game/src/main.js` — boot, clock, weather, spawning, game loop

MIT licensed. See `LICENSE`.
