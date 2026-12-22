// Art loading with placeholders. Real art goes in assets/final/ as WebP or PNG,
// named jedi_bg_<id>.webp and jedi_char_<name>_bust_<mood>.webp.
// Until a file exists, a simple painted placeholder is drawn so nothing blocks.

const BG_TINTS = {
  thessa: ['#3f6b4a', '#c9a35c'], korvax: ['#2a1418', '#b2382f'], archive: ['#2c2350', '#8a6ad6'],
  brixx: ['#4a3a2a', '#c58a4a'], market: ['#a8743c', '#f0c27a'], chase: ['#a8743c', '#f0c27a'],
  hyperspace: ['#0b1030', '#9fd0ff'], oberix: ['#1a1030', '#e08a3c'], cockpit: ['#1c2230', '#5a6a80'],
  freighter: ['#3a3326', '#a08a62'], asteroid: ['#141824', '#6c7a9c'], heart: ['#1c2440', '#9ad0ff'],
  hoth: ['#a9c4dc', '#f4f8ff'], prologue_yard_night: ['#0e1430', '#4a5a9a'], prologue_vision: ['#1a1030', '#c0a0ff'], prologue: ['#8a6a4a', '#e8cf9a'],
  crystalcave: ['#16303a', '#7fd4ff'], vault: ['#200c10', '#ff6a3c'], trialhall: ['#2a2a3a', '#d9b77a'], end: ['#2a2238', '#ffcf7a']
};
const CHAR_COLORS = {
  avi: '#e0a46a', avikid: '#d99a5a', avidark: '#5a2430', oren: '#c9a35c', sera: '#e07a3c', kael: '#7a5ad6', tibbo: '#c79a6a', hex: '#3a3d48',
  morvane: '#6a1f2a', tolla: '#6b8a5a', brixx: '#9a6a3a', gub: '#d9a04a', nima: '#4a8ab0', guardian: '#8a8f9c', vader: '#111'
};

// assets/manifest.json lists the files in assets/final, so missing art never asks the server (no 404s).
// Regenerate it whenever art is added: node tools/manifest.js (or by hand: { "files": ["jedi_bg_market.webp", ...] }).
let manifest = null;
const manifestReady = fetch('assets/manifest.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((m) => { manifest = m && m.files ? new Set(m.files) : null; }).catch(() => {});

const cache = new Map();
function tryImage(all) {
  const key = all.join('|');
  if (cache.has(key)) return cache.get(key);
  const p = manifestReady.then(() => new Promise((resolve) => {
    const urls = manifest ? all.filter((u) => manifest.has(u.replace('assets/final/', ''))) : all;
    const next = (i) => {
      if (i >= urls.length) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(urls[i]);
      img.onerror = () => next(i + 1);
      img.src = urls[i];
    };
    next(0);
  }));
  cache.set(key, p);
  return p;
}

// newer scenes whose painting may not be in yet borrow a close one
const BG_STANDIN = { ship_night: 'hyperspace', shuttle_night: 'brixx_ship', temple_cavein: 'asteroid_innerdoor' };
export async function backgroundFor(id) {
  const names = [id].concat(BG_STANDIN[id] ? [BG_STANDIN[id]] : []);
  const url = await tryImage([].concat(...names.map((n) => ['assets/final/jedi_bg_' + n + '.webp', 'assets/final/jedi_bg_' + n + '.png', 'assets/final/jedi_bg_' + n + '.jpg'])));
  if (url) return 'url("' + url + '")';
  const key = Object.keys(BG_TINTS).filter((k) => id.startsWith(k)).sort((a, b) => b.length - a.length)[0] || 'thessa';
  const [a, b] = BG_TINTS[key];
  return 'radial-gradient(ellipse at 70% 20%, ' + b + ' 0%, transparent 55%), linear-gradient(170deg, ' + b + ' 0%, ' + a + ' 70%)';
}

// Art names: prologue Avi uses the Light busts until a kid version exists; moods without art fall back.
const NAME_ALIAS = {};
const NAME_FALLBACK = { avikid: 'avi' }; // used only if a file is missing
const MOOD_ALIAS = { angry: 'determined', sad: 'worried', scared: 'worried', excited: 'happy' };
// Characters with approved bust art (J-50 to J-62); speakers on this list appear in scenes automatically
export const ART_CHARS = ['avi', 'avidark', 'avikid', 'oren', 'morvane', 'sera', 'kael', 'tibbo', 'hex', 'tolla', 'brixx', 'gub', 'nima', 'guardian'];

export async function characterEl(name, mood) {
  const div = document.createElement('div');
  const label0 = name;
  name = NAME_ALIAS[name] || name; mood = MOOD_ALIAS[mood] || mood;
  const fb = NAME_FALLBACK[name] || name;
  const url = await tryImage(['assets/final/jedi_char_' + name + '_bust_' + mood + '.webp', 'assets/final/jedi_char_' + name + '_bust_neutral.webp',
    'assets/final/jedi_char_' + fb + '_bust_' + mood + '.webp', 'assets/final/jedi_char_' + fb + '_bust_neutral.webp']);
  if (url) { const img = new Image(); img.src = url; img.alt = name; div.appendChild(img); dressSidekick(div, img, name); return div; }
  const c = CHAR_COLORS[name] || '#888';
  const label = label0.charAt(0).toUpperCase() + label0.slice(1);
  div.innerHTML = '<svg viewBox="0 0 300 420" aria-label="' + label + '">' +
    '<path d="M30 420 C30 300 90 260 150 260 C210 260 270 300 270 420 Z" fill="' + c + '" opacity=".95"/>' +
    '<circle cx="150" cy="170" r="88" fill="' + c + '"/>' +
    '<circle cx="150" cy="170" r="88" fill="url(#shade)" opacity=".35"/>' +
    '<defs><radialGradient id="shade" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient></defs>' +
    '<text x="150" y="190" text-anchor="middle" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="54" fill="rgba(255,255,255,.85)">' + label.slice(0, 1) + '</text>' +
    '<text x="150" y="400" text-anchor="middle" font-family="Inter, sans-serif" font-size="22" fill="rgba(255,255,255,.8)">' + label + ' · ' + mood + '</text></svg>';
  return div;
}

// Sidekick accessories bought in the hub wardrobe (J-78): drawn on Tibbo's and Hex's busts.
// [file, { who: [centre x, y, width] as fractions of the bust image, 'b' = y is the bottom edge, 'c' = y is the centre }]
const ACCESSORIES = {
  party_hat: ['jedi_prop_sidekickhat1', { tibbo: [0.55, 0.33, 0.24, 'b', -10], hex: [0.38, 0.33, 0.22, 'b', 8] }],
  bow_tie: ['jedi_prop_sidekickhat2', { tibbo: [0.5, 0.76, 0.3, 'c'], hex: [0.45, 0.74, 0.28, 'c'] }],
  propeller: ['jedi_prop_sidekickhat4', { tibbo: [0.5, 0.36, 0.43, 'b'], hex: [0.45, 0.37, 0.46, 'b'] }],
  chef_hat: ['jedi_prop_sidekickhat5', { tibbo: [0.5, 0.35, 0.38, 'b'], hex: [0.45, 0.34, 0.44, 'b'] }],
  tiny_cape: ['jedi_prop_sidekickhat6', { tibbo: [0.5, 0.88, 0.95, 'c'], hex: [0.45, 0.66, 0.85, 'c'] }]
};
function dressSidekick(div, img, name) {
  if (name !== 'tibbo' && name !== 'hex') return;
  let item = null;
  try { item = ((window.Hub && Hub.jediGear && Hub.jediGear()) || {})[name]; } catch (e) { /* hub not loaded */ }
  const spec = item && ACCESSORIES[item]; if (!spec) return;
  // painted art of the sidekick really wearing it (J-110) beats drawing the item on top
  const dressed = 'jedi_char_' + name + '_acc_' + item + '.webp';
  if (manifest && manifest.has(dressed)) { img.src = 'assets/final/' + dressed; return; }
  const [file, pos] = spec; const p = pos[name];
  const acc = new Image(); acc.className = 'sk-acc'; acc.alt = ''; acc.src = 'assets/final/' + file + '.webp';
  const place = () => {
    // the bust is drawn "contain", bottom-centred in its box: work out where it actually is
    const W = div.clientWidth || 300, H = div.clientHeight || 420, s = Math.min(W / img.naturalWidth, H / img.naturalHeight);
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s, ix = (W - iw) / 2, iy = H - ih;
    const aw = p[2] * iw, ah = aw * acc.naturalHeight / acc.naturalWidth;
    acc.style.width = aw + 'px';
    acc.style.left = (ix + p[0] * iw - aw / 2) + 'px';
    acc.style.top = (iy + p[1] * ih - (p[3] === 'b' ? ah : ah / 2)) + 'px';
    if (p[4]) acc.style.transform = 'rotate(' + p[4] + 'deg)';
    if (item === 'tiny_cape') div.insertBefore(acc, img); else div.appendChild(acc); // the cape hangs behind
  };
  let n = 0; const go = () => { if (++n === 2) requestAnimationFrame(place); };
  if (img.complete) n++; else img.addEventListener('load', go);
  if (acc.complete) n++; else acc.addEventListener('load', go);
  if (n === 2) requestAnimationFrame(place);
}
