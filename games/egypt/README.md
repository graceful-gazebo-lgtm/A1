# Tomb of the Scribe (Egypt escape room)

Plain HTML, CSS and JavaScript modules. No build step. Open it from the hub, or go straight to `games/egypt/index.html` once the hub is unlocked (default password `sphinx`).

## What's here
- `index.html`: the game page. It loads `../../config.js`, `../../catalog.js` and `../../hub.js`, then `js/main.js`.
- `js/data.js`: every sign (Gardiner code and Unicode code point), the word bank, the royal cartouches with sources, the gods and the facts.
- `js/glyph.js`: draws signs, blocks, lines and cartouches with the Noto font. Hieroglyphs are always font text, never images.
- `js/engine.js`: save data, Gems, trophies, sounds and voice, puzzle panel, sand timer, hints, journal, star screen.
- `js/scene.js`: scenes, hotspots, inventory and chamber flow.
- `js/chambers.js`: the four chambers and their puzzles.
- `js/howto.js`: the "How to play" card for each puzzle (goal + steps), keyed by puzzle id. Shown the first time a puzzle opens (sand timer waits); the ? button in the puzzle bar shows it again.
- `assets/voice/`: recorded AI voice clips (Kokoro neural TTS) for the 🔊 read-aloud button: Ba (bm_fable), narrator/journal (bf_emma), Avi (am_puck, pitched up), guardian (am_onyx). File name = voiceKey(who, text) in engine.js; index.json lists them. Lines with no clip use the device's best built-in voice. To re-record after changing dialogue: `node tools/voice/extract.mjs` (writes static.json), then `python tools/voice/gen.py assets/voice` with kokoro-onnx + model files from github.com/thewh1teagle/kokoro-onnx releases (paths at the top of both scripts).
- `js/main.js`: title, dig intro, map, pause menu, Scribe School, Message Maker, explorer photo.
- `js/art.js`: list of finished art. Anything not listed shows a placeholder.
- `proof.html`: proof sheet of every sign, word and royal name, for checking.
- `fonts/`: Noto Sans Egyptian Hieroglyphs (SIL Open Font License, `OFL.txt`).
- `tools/check-signs.py`: run `python3 tools/check-signs.py js/data.js` after changing signs. It checks each code against its Unicode name.

## Adding art
1. Put the image in `assets/final/` (originals can go in `assets/raw/`).
2. Add a line to `js/art.js`, for example `egypt_bg_antechamber_lit: 'assets/final/egypt_bg_antechamber_lit.webp',`
3. Background keys: `egypt_bg_antechamber_dark`, `egypt_bg_antechamber_lit`, `egypt_bg_hall_names`, `egypt_bg_treasury`, `egypt_bg_gallery_gods`, `egypt_bg_hall_judgment`. Scenes are 1180 x 820.
4. Item keys: `egypt_item_firedrill`, `egypt_item_scroll`, `egypt_item_ankhkey`, `egypt_item_deben_10`, `egypt_item_feather` (transparent PNG or WebP, square).

## Hub hooks used
`Hub.requireUnlock`, `Hub.progress` / `Hub.saveProgress('egypt', …)` (flags `hat`, `completed`, `scribe`), `Hub.addGems`, `Hub.awardTrophy`, `Hub.timerMode`, `Hub.contentUnlocked`, and the `hub:break` event pauses the game.

## Test links (tester mode only)
These only work while tester mode or unlock all is on in the hub's parent mode, so Avi's own save can't be skipped ahead.
- `?chamber=1` to `?chamber=4` starts that chamber fresh.
- `?puzzle=<id>` opens one puzzle, with the steps before it in that chamber already done. Ids: chamber 1 `scrollcase`, `direction`, `doorpad`; chamber 2 `fallen`, `name`, `champollion`, `boyking`; chamber 3 `count`, `ledger`, `trade`, `crew`, `lock`, `greatchest`; chamber 4 `gods`, `stars`, `judges`, `scales`, `finaldoor`.
- `?screen=map`, `?screen=school`, `?screen=maker`.
