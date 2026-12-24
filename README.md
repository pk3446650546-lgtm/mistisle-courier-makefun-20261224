# Mistisle Courier

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun rank](https://make.fun/badge/best-open-world-game-20261224-0000/pk3446650546-lgtm/mistisle-courier-makefun-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![make.fun reward](https://make.fun/badge/best-open-world-game-20261224-0000/pk3446650546-lgtm/mistisle-courier-makefun-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

A dusk open-world delivery ride across a five-island archipelago. You are the
evening courier of Mistisle: ride your little red scooter (or run on foot)
over forked bridges between Harbor Town, Maple Bridge Isle, Snowpeak Isle,
Ember Volcano Isle and Lighthouse Reef, deliver five letters, and relight
three dark lighthouses before the sky goes fully dark.

Everything is procedural and offline: a hand-written low-poly Canvas renderer,
synthesised WebAudio sound, no libraries, no network requests, no asset files.

## How to play

Open `game/index.html` through any static file server (for example
`python3 -m http.server` in this directory, then visit the game page), or play
the hosted copy from the competition page.

- **WASD / arrow keys** — walk or ride (camera-relative)
- **Shift** — run / scooter boost
- **Space** — jump / hop
- **E** — get on or off the scooter
- **Mouse drag** — look around; **wheel** — camera distance
- **M** — archipelago map
- **R** — ride the route again after finishing

Follow the golden beacon, the HUD direction arrow and the minimap. The route
forks: the Ember Span is steep and short, the South Fork is long and flat.
Twelve glowing drift bottles hide along the shores for couriers who detour.
Finish with a grade from S (Dusk Legend) to C (Night Owl).

## The world

- Five colour-coded islands — the map and minimap use the exact colours of
  the terrain, so navigation by landmark always agrees with the map.
- Landmarks to steer by: a turning windmill, a clock tower and market, a
  snow observatory with a cable car, a smoking ember volcano, hot-air
  balloons, gull flocks, sailboats, and three striped lighthouses whose
  beams sweep the sea once lit.
- Living details: islanders stroll their plazas, letter recipients wait with
  a floating envelope, the sky slides from golden dusk to starlit night, and
  the scooter kicks up dust with a puttering synthesised engine.

## Screenshots

The four images in `screenshots/` are real browser renders of the game
(`?shot=cover`, `?shot=route`, `?shot=map`, `?shot=night` preset the camera
and route state; nothing is edited or composited):

1. `1-cover.jpg` — riding Sunset Bridge toward Maple Isle at golden dusk.
2. `2-route.jpg` — the fork east: Ember volcano, bridges and lighthouses.
3. `3-map.jpg` — the full archipelago map with route markers.
4. `4-night.jpg` — the Great Reef Lighthouse lit under a starlit sky.

## Source layout

One job per file under `game/src/`: `world.js` (islands, bridges, sky),
`landmarks.js` (lighthouses, windmill, volcano), `player.js` (courier and
scooter), `camera.js` (follow camera and projection), `quests.js` (the
letter-and-lighthouse route), `npc.js` (islanders), `hud.js` (tracker,
minimap, map), `audio.js` (synthesised sound), `geometry.js` (low-poly face
builder) and `main.js` (game loop and screenshot presets).

`main.ts` at the repository root is the entry program: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored library in `vendor/makefun-game.ts`.

## License

MIT — see `LICENSE`.
