// Makes art/wardrobe/*.webp, the small pictures on the hub wardrobe tiles.
// Run from the repo root:  python3 -m http.server 8765 &  then  node tools/wardrobe-thumbs/gen.js
// Needs Playwright (Chromium) and ffmpeg. Re-run after an outfit, hat or saber part model changes.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = path.join(__dirname, '../../art/wardrobe');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('PAGE ERROR', String(e)));
  await p.goto('http://localhost:8765/tools/wardrobe-thumbs/'); await p.waitForFunction('window.ready');
  const cat = await p.evaluate(() => window.HUB_CATALOG);
  const only = process.argv[2]; // optional: outfit | hat | acc | saber
  const shot = async (name, kind, params) => {
    if (only && !name.startsWith(only)) return;
    await p.evaluate(([k, q]) => window.avatar(k, q), [kind, params]);
    await p.waitForFunction(() => window.view.mode() !== 'loading', null, { timeout: 60000 });
    await p.waitForTimeout(4500); // the outfit or hat file arrives after the core model
    const png = path.join(out, name + '.png');
    await p.locator('#av').screenshot({ path: png, omitBackground: true });
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', 'scale=300:300', '-quality', '85', path.join(out, name + '.webp')]); fs.unlinkSync(png);
    console.log(name);
  };
  for (const o of cat.outfits) await shot('outfit_' + o.id.split(':')[1], 'body', { outfit: o.body, outfitColor: o.tint || '#ffffff' });
  for (const h of cat.hats) await shot('hat_' + h.id.split(':')[1], 'head', { hat: h.model });
  await shot('acc_sunglasses', 'head', { acc: { glasses: true } });
  for (const slot of Object.keys(cat.saber.slots)) for (const r of cat.saber.slots[slot]) {
    if (r[0] === 'none' || (only && only !== 'saber')) continue;
    const url = await p.evaluate(([s, id]) => window.saberPart(s, id), [slot, r[0]]);
    fs.writeFileSync(path.join(out, 'saber_' + slot + '_' + r[0] + '.webp'), Buffer.from(url.split(',')[1], 'base64')); console.log(slot, r[0]);
  }
  await b.close();
})();
