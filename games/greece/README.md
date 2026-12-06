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

## Adding Julian's art
1. Drop images in `assets/raw/` named as in the plan (`greece_char_medusa.png`, `greece_bg_island_delos.png`, `greece_card_hydra.png`, ...).
2. Convert/resize into `assets/final/` (WebP) and add each file name to `assets/final/manifest.json`, e.g. `["greece_char_medusa.webp"]`.
3. Reload: anything listed replaces its placeholder. Anything missing keeps the placeholder.

## Testing shortcuts
In the browser console on the game page: `G.main.debugWin('delos', 1)` wins a round; `G.main.play('lerna', 3)` opens a round directly.
