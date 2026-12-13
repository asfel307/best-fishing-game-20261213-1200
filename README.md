# Dawnline Lake

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/asfel307/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/asfel307/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)

One day of fishing on a mountain lake, from first light at 05:30 to last
light at 19:30. Pick a spot, read the water and the hour, cast into the gold
zone, wait out the nibbles, hook the real bite, and play the fish in on a
tension line that can snap. Every catch is sold for coins, and coins buy
better rod, line and lure before the day target of 900 coins runs out.

## How to play

- Keys 1 to 4 (or click the tabs) change spot: Old Dock, Reed Bay, Deep
  Rocks and River Mouth. Depth and cover decide which species feed there.
- Hold Space or the mouse to charge the cast power meter, release in the
  gold zone for the longest cast. Far casts reach deeper fish.
- Nibbles only dip the bobber. When it sinks with a ripple and a big !,
  press Space or click at once to set the hook. Hooking a nibble scares
  the fish away.
- Hold to reel, release to give line. Keep tension in the green band:
  red snaps the line, and long slack shakes the hook free. Each species
  fights differently: runners, divers, jumpers and thrashers.
- Dawn and dusk bite best; midday favours carp and koi in the reeds.
- L opens the catch log and gear shop. H is help, P pauses, M mutes,
  R starts a new day.

## Features

- 10 original species painted on canvas with their own shapes and patterns:
  Silver Minnow, Sun Perch, Reed Carp, Stone Bass, Mist Trout, Ember Koi,
  Deep Catfish, Frost Salmon, Moon Eel and the legendary Crown Sturgeon.
- 4 spots with different depth and species, and a 4 phase day cycle
  (dawn, morning, midday, dusk) that changes sky, sun and feeding fish.
- Gear shop with 3 tracks and 3 tiers each: rods cast farther, line holds
  more tension, lures draw rarer fish.
- Catch log with species, weight, value and time, a day target quest,
  and an end of day summary panel.
- Synthesized WebAudio sounds (plop, bite alert, reel clicks, splash,
  coins) with a mute key. No files, no network, fully offline.

## Run it

Open `game/index.html` in a browser, or serve the folder with any static
server. The hand-in program copies `game/` and `screenshots/` to the output
directory and writes `dossier.json`:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

Screenshot setups are deterministic: `?shot=cover&seed=1`, `?shot=bite`,
`?shot=reel` and `?shot=logshop` stage each scene for `shots.json`.

## File structure

- `main.ts` - hand-in program: copies the game and screenshots, writes the dossier.
- `vendor/makefun-game.ts` - vendored make.fun dossier library, unchanged.
- `game/index.html` - page shell and canvas.
- `game/src/config-species.js` - constants, species table, gear catalog.
- `game/src/spots-and-time.js` - spots, day phases, which fish bite and why.
- `game/src/cast-and-bite.js` - power meter, cast flight, nibbles, bite window.
- `game/src/reel-tension.js` - the reel fight and per species surge patterns.
- `game/src/catch-log-shop.js` - catch bookkeeping, quest, shop purchases.
- `game/src/render-water-sky.js` - sky, mountains, water, dock and angler.
- `game/src/render-fish.js` - canvas fish painter with species patterns.
- `game/src/hud-panels.js` - HUD, meters, log and shop panel, help, summary.
- `game/src/sound.js` - synthesized WebAudio sounds.
- `game/src/main.js` - state, input, frame loop, screenshot setups.
- `screenshots/` - four PNG screenshots, cover first.
- `shots.json` - maps screenshot files to their staged scenes.
