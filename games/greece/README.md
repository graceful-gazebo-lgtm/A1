# Voyage of the Gods (Greek game)

Plain HTML/CSS/JS, no build step. Lives at `games/greece/` inside the hub and uses the hub's `config.js` and `hub.js`.

## Files
- `js/data.js`: islands, story text, Book of Beasts cards, trophies, Gem amounts. Story words in `[[word|definition]]` become tappable vocabulary.
- `js/main.js`: title and save slots, sea map, story scenes, rounds, results, Book of Beasts, pause menu.
- `js/hubapi.js`: talks to the hub (`Hub.boat`, `Hub.gems/addGems`, `Hub.unlock`, `Hub.awardTrophy`, `Hub.saveProgress`). Falls back to local storage if the hub doesn't have those yet.
- `js/sail.js`: the two sail runs (Poseidon's storm, the Sirens) and the shared lane runner.
- `js/games/`: one file per mini-game (lyre + Cerberus lullaby, riddles, pegasus, circe, cyclops, medusa, hydra, maze, strait, feast).
- `js/audio.js`: synthesized lyre (real C major scale) and sound effects. Music tracks are not in yet.
- `js/art.js`: uses real art when it is listed in `assets/final/manifest.json`, otherwise draws placeholders.

## Julian's art (wired in Dec 10)
All approved Greek art lives in the project files at `avi-art/greece/`. The web copies in `assets/final/` (WebP, about 8 MB) and the hub trophy shelf images in `art/trophies/greece/` are made by `greece_assets.py` (kept in the project files next to the art). Run it again after changing any image:
`python3 greece_assets.py games/greece .` from the hub root. It rewrites `assets/final/manifest.json`; anything listed replaces its placeholder.

How the art is used:
- Sea map: the real Aegean (`greece_bg_seamap`), stretched to the stage. Island marker spots are `x`/`y` in `js/data.js` (Ithaca is `G.HOME`). Mythic islands sit on real ones: Aeaea, Cyclops Isle and Gorgon's Isle in the north-east Aegean, the Strait on Santorini's ring, the Underworld Gate at Cape Taenarum.
- Boat: hull and figurehead pictures from the hub wardrobe choice, with the mast, sail color/pattern and flag drawn in code (`G.art.boatCanvas`).
- Story: Avi stands on the left (idle, point on choices, cheer after a choice, worried on scary lines); Glaukos picks talk/laugh/shocked from the line.
- Sail runs scroll the storm/sirens strips; the Strait uses its picture with the sea mirrored to fill the lanes.
- Mini-games: Polyphemus, Medusa (turns to stone on a hit), Hydra body + 5 head designs (surprised when hit), Cerberus (falls asleep), Minotaur and Avi sprites in the maze, Pegasus over Helicon, food dishes and god portraits at the feast.

## Testing shortcuts
Test links: `games/greece/?play=<islandId>&round=<1-3>` opens a mini-game directly (ids: delos, thebes, helicon, aeaea, cyclops, gorgon, lerna, crete, strait, olympus, underworld); `?sail=storm` or `?sail=sirens` runs a sail leg. These use save slot 1 but don't force a save until a round is won.
In the browser console on the game page: `G.main.debugWin('delos', 1)` wins a round; `G.main.play('lerna', 3)` opens a round directly.
