# Gearbloom Defense

**Turn the seasons. Grow the defense.**

Gearbloom Defense is a desktop browser strategy game made for OpenGame Game Jam #1. Plant clockwork flowers along the pest road, rotate Spring, Summer, Autumn, and Winter, and defend the Heartwood Core through fifteen waves.

## The hook

Every flower blooms in one season, dealing much more damage while that season is active. Every pest carries a seasonal ward: it resists damage from its own season and takes amplified damage from the opposite season. The Chrono Dial turns automatically, but you can rotate it early when a wave's wards demand a different garden.

## Features

- 15 hand-shaped waves ending with the Rustbound King
- 4 clockwork flowers: Sprocket Slinger, Sunpetal Mortar, Frostcap Sprayer, and Thorn Dynamo
- 3 upgrade levels per flower, plus selling and replanting
- 6 pest types, including healing Mender Spores and Foundry Brutes
- Seasonal bloom, dormancy, and ward interactions
- Mouse and full keyboard play
- Pause, 1×/2×/3× speed, help, mute, local best score
- Fully offline static build with procedurally drawn art and synthesized sound

## Controls

- Mouse: choose, plant, select, upgrade, and sell
- `1`–`4`: choose a flower
- Arrow keys: move the planting cursor
- `Enter`: plant/select or start the next wave
- `Space`: rotate the season
- `U`: upgrade selected flower
- `X`: sell selected flower
- `P`: pause
- `F`: change speed
- `H`: help
- `M`: mute

## Run locally

Open `game/index.html` in a desktop browser, or serve the `game` folder with any static file server.

## Test

```bash
node test-harness.mjs
```

The harness loads the shipped script with a canvas stub, plays Wave 1, runs a scripted full-game balance probe, and draws the title, game, and help screens at OpenGame's five desktop sizes.
