# Avi's Adventure Hub

A static web app (plain HTML/CSS/JS, no build step) for iPad in landscape.

## Passwords
- Unlock password (load screen): ask Julian
- Parent password: ask Julian
- Parent mode: press and hold the faint lock icon in the bottom-right corner for 2 seconds.
- Change either password in parent mode (saved on that iPad), or change the hashes in `config.js` for every device.
- Passwords ignore capital letters and extra spaces.
- Note: this keeps out casual visitors and curious kids; it is not real security, since the files are public.

## Files
- `config.js`: player name, password hashes, the list of games (title, tagline, art, link).
- `hub.js`: shared helpers. Games use `Hub.requireUnlock()`, `Hub.progress(id)`, `Hub.saveProgress(id, {stars: 3})`.
- `art/`: card pictures. To use your own, save e.g. `art/jedi.jpg` and change `art:` in `config.js`.
  - Size: 1200 x 800 (3:2), JPG or PNG, under ~400 KB each.
  - Keep the main subject in the middle 80%: edges get trimmed a little on some iPads.
  - No text in the image (the title is drawn under it).
- `avatar3d.js`: loads Avi's 3D model (`models/avi/`: `core.glb` plus one file per outfit and hat, put together by `aviParts.js`; made from the Blender export with `python3 tools/split_avi.py export.glb models/avi`, which also strips Blender's scene settings; Draco-compressed) with Three.js from `vendor/`. Outfits, hats, tints and which game unlocks each are in `AVATAR_OPTIONS`. Games can import `createAvatarView` to show the same character. If the model can't load, `avatarProcedural.js` draws a simple stand-in.
- Outfits and some hats unlock when a game saves `Hub.saveProgress('<game id>', { completed: true })`. Parent mode has "Unlock all outfits and hats".
- `avatar.svg`: fallback badge picture before Avi customizes his character.
- `games/<id>/index.html`: one folder per game (placeholders for now).

## Try it locally
`python3 -m http.server` in this folder, then open http://localhost:8000 (passwords need http(s), not file://).

## Host it free
- Netlify Drop: drag this folder onto https://app.netlify.com/drop
- Or GitHub Pages / Cloudflare Pages from a repository.
On the iPad, open the link in Safari, then Share > Add to Home Screen for a full-screen app icon.

## Shared hub API for games (Dec 6)
Load these in every game page, in this order: `../../catalog.js` then `../../hub.js`.
(hub.js works without catalog.js, but prices and earn rules come from the catalog.)

- Gems: `Hub.gems()`, `Hub.addGems(n, reason, game)`. The only shop is the hub Wardrobe; games never sell things.
- Trophies: `Hub.awardTrophy(game, id, {title, desc})`, ids are in `catalog.js` under `trophies.<game>`.
- Unlocks a game reports: `Hub.unlock(game, 'outfit:sailor' | 'hat:laurel' | 'acc:saber' | ...)`. Items that are earned by a progress flag (see `earn` in catalog.js) unlock automatically from `Hub.saveProgress(game, {...})`.
- Looks a game reads: `Hub.boat()`, `Hub.saber()`, `Hub.jediGear()`, `Hub.stable()`, `Hub.wardrobe()`.
- Parent settings a game must respect: `Hub.timerMode()` ('normal' | 'relaxed' | 'off'), `Hub.contentUnlocked(game)` (true = open every level/chamber/race).
- Break reminder runs on every page that loads hub.js. Listen for `window` event `hub:break` (`detail.on`) to pause your game.
