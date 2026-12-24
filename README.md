# Saffron Reach — Lanterns of the Wide Vale

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/fazri141114/saffron-reach-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/fazri141114/saffron-reach-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open-world game for the [make.fun best open world game bounty](https://make.fun/bounty/best-open-world-game-20261224-0000).
You are Wren, a lantern-cartographer crossing the Wide Vale — meadow, pinewood,
snow peak, ash slopes and saffron dunes — on foot or in Maren's sail-cart.
Follow the dotted golden route, meet the vale folk, gather twelve star shards
and relight the five beacons before the Festival of Returning Light.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network, no build step, no dependencies.

- **WASD / arrows** — walk or drive · **Shift** — sprint
- **E** — talk, climb into the sail-cart, hop down, light a beacon
- **Mouse** — aim the lantern, lean the camera · **click** — pin a waypoint
- **M** — parchment world map · **J** — journal · **F** — lantern
- **N** — sound · **P** — pause · **R** — journey again after the festival

## The world

Fourteen named places join by roads and the River Liss: Lantern Harbor,
Gullwatch Light, Bramblewick, Tansy Hill Windmill, Mirror Lake, Stonebridge,
Pineheart Forest, Frostspire Peak, Castle Aldermere, the Sunken Observatory,
Emberfall, the Saffron Dunes, Caravan Oasis and Firefly Meadow. Villagers
wander their greens, deer and foxes roam, balloons drift overhead, and the
day turns from dawn to starlit while your lantern earns its keep.

## Layout

- `game/index.html` + `game/style.css` — the page and title card
- `game/src/world.js` — landmarks, roads, river, seeded scatter, villagers
- `game/src/render.js` — terrain, landmarks, people, cart, minimap, map, HUD
- `game/src/quests.js` — the five-beacon quest, route, journal, festival score
- `game/src/audio.js` — procedural wind, birdsong, bells and beacon chimes
- `game/src/main.js` — game loop, movement, interaction, camera
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes the dossier)
- `vendor/makefun-game.ts` — the kit library, unchanged
- `screenshots/` — four real renders of the game in Chrome

MIT licensed; see `LICENSE`.
