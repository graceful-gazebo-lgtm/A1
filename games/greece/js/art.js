// Art: real images from assets/final/ when listed in assets/final/manifest.json,
// otherwise simple placeholders drawn in code (emoji badges, gradient scenes, an SVG boat).
(function () {
  let have = {}; const cache = {};
  const EXT = ['webp', 'png', 'jpg'];

  const BG = { // placeholder scene colors: sky, sea/ground, accent
    ithaca: ['#f6c48a', '#2a7ab0', '#e8dcc4'], delos: ['#ffe2a8', '#3a8ac0', '#ffffff'], thebes: ['#f3c98b', '#c9955a', '#8a5a3a'],
    helicon: ['#9fd0f0', '#ffffff', '#c8e0f0'], aeaea: ['#d6b8e8', '#4f8a5a', '#7a4fa0'], cyclops: ['#7a6a5a', '#5a4a3a', '#d8d0c0'],
    gorgon: ['#a8b8a0', '#6a7a6a', '#c0c0b8'], lerna: ['#8aa070', '#3f5a3a', '#6a8a4a'], crete: ['#e8c890', '#a07050', '#c84a3a'],
    strait: ['#5a7aa0', '#1f4a7a', '#e0f0ff'], olympus: ['#ffd88a', '#f4efe4', '#e0a526'], underworld: ['#3a2a4a', '#1a1424', '#7a3a5a'],
    sea: ['#8fd3e8', '#2a7ab0', '#ffffff'], storm: ['#4a5a70', '#1f3a5a', '#c0d0e0'], sirens: ['#f0b8a0', '#2a6a9a', '#ffe0d0']
  };

  const Art = {
    async init() {
      try {
        const r = await fetch('assets/final/manifest.json', { cache: 'no-cache' });
        if (r.ok) (await r.json()).forEach((f) => { have[f.replace(/\.(webp|png|jpg)$/, '')] = 'assets/final/' + f; });
      } catch (e) { /* no manifest yet: placeholders everywhere */ }
      // warm up the pieces the boat and map need
      ['rowboat', 'fishing', 'bireme', 'trireme'].forEach((h) => Art.img('greece_boat_hull_' + h));
      ['rowboat', 'fishing', 'bireme', 'trireme'].forEach((h) => Art.img('greece_boat_' + h));
      await Promise.all(Object.keys(cache).map((k) => cache[k].decode ? cache[k].decode().catch(() => {}) : null));
    },
    url(name) { return have[name] || null; },
    // Cached <img> for canvas drawing (null when the art isn't there).
    img(name) {
      const u = Art.url(name); if (!u) return null;
      if (!cache[name]) { const im = new Image(); im.src = u; cache[name] = im; }
      return cache[name];
    },
    ready(im) { return !!(im && im.complete && im.naturalWidth); },
    // Character file name: Avi and Glaukos come in several poses.
    charName(id, pose) {
      if (id === 'avi') return 'greece_char_avi_' + (pose && pose !== 'alt' ? pose : 'idle');
      if (id === 'hydra' && !pose) return 'greece_char_hydra_body';
      if (id === 'glaukos') return 'greece_char_glaukos_' + (pose && pose !== 'alt' ? pose : 'talk');
      return 'greece_char_' + id + (pose ? '_' + pose : '');
    },

    // A character standing figure. pose: '' or 'alt' (or a named pose for Avi / Glaukos).
    char(id, pose) {
      const name = Art.charName(id, pose);
      const u = Art.url(name) || (pose ? Art.url(Art.charName(id)) : null);
      const wrap = document.createElement('div');
      wrap.className = 'char';
      if (u) { const im = new Image(); im.src = u; im.alt = ''; wrap.appendChild(im); return wrap; }
      const c = G.CHARS[id] || { emoji: '❓', color: '#555', name: id };
      wrap.classList.add('ph');
      wrap.innerHTML = '<div class="ph-body" style="--c:' + c.color + '"><span>' + c.emoji + '</span></div>' + (c.name ? '<div class="ph-name">' + c.name + '</div>' : '');
      if (pose === 'alt') wrap.classList.add('alt');
      return wrap;
    },
    emoji(id) { return (G.CHARS[id] || {}).emoji || '❓'; },

    // Paints a scene background onto an element.
    bg(el, id) {
      const u = Art.url('greece_bg_island_' + id) || Art.url('greece_bg_' + id);
      if (u) {
        if (id === 'seamap') { el.style.background = '#000 url(' + u + ') center/100% 100% no-repeat'; el.classList.remove('kb'); return; }
        el.style.background = '#000 url(' + u + ') no-repeat'; el.style.backgroundSize = 'auto 108%'; el.classList.add('kb'); return;
      }
      const [sky, ground, acc] = BG[id] || BG.sea;
      el.style.background =
        'radial-gradient(ellipse 60% 30% at 70% 22%, ' + acc + '55, transparent 70%),' +
        'linear-gradient(180deg, ' + sky + ' 0%, ' + sky + ' 55%, ' + ground + ' 56%, ' + shade(ground, -25) + ' 100%)';
    },

    // Paints one exact picture behind a mini-game's own cards. Leaves the background alone if the picture is missing.
    scene(el, key) {
      const u = Art.url(key); if (!u) return false;
      el.classList.remove('kb'); el.style.background = '#000 url(' + u + ') center/cover no-repeat'; return true;
    },

    // Side-view boat as an SVG string. boat = {hull, figurehead, sailColor, sailPattern, flag}
    boat(boat, w) {
      w = w || 220;
      const hulls = {
        rowboat: { len: 120, h: 26, mast: 70, oars: 1 },
        fishing: { len: 150, h: 30, mast: 90, oars: 0 },
        bireme: { len: 180, h: 32, mast: 105, oars: 2 },
        trireme: { len: 200, h: 36, mast: 120, oars: 3 }
      };
      const hb = hulls[boat.hull] || hulls.rowboat;
      const L = hb.len, H = hb.h, cx = 110, base = 120;
      const x0 = cx - L / 2, x1 = cx + L / 2;
      const hull = 'M' + (x0 - 8) + ' ' + (base - H) + ' Q' + cx + ' ' + (base + H * 0.5) + ' ' + (x1 + 10) + ' ' + (base - H - 6) +
        ' L' + (x1 - 6) + ' ' + (base - H + 2) + ' L' + (x0 + 4) + ' ' + (base - H + 2) + 'Z';
      const mastX = cx - 6, mastTop = base - H - hb.mast;
      const sailW = Math.min(90, L * 0.55), sailH = hb.mast * 0.62;
      const pat = patternDef(boat.sailPattern, boat.sailColor);
      let oars = '';
      for (let i = 0; i < hb.oars * 4; i++) {
        const ox = x0 + 18 + i * ((L - 30) / Math.max(1, hb.oars * 4 - 1));
        oars += '<line x1="' + ox + '" y1="' + (base - H + 8) + '" x2="' + (ox - 10) + '" y2="' + (base + 12) + '" stroke="#6b4a2b" stroke-width="3" stroke-linecap="round"/>';
      }
      const fig = figEmoji(boat.figurehead);
      return '<svg viewBox="0 0 230 150" width="' + w + '" height="' + (w * 150 / 230) + '" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' + pat.def + '</defs>' + oars +
        '<line x1="' + mastX + '" y1="' + (base - H + 4) + '" x2="' + mastX + '" y2="' + mastTop + '" stroke="#5a3d22" stroke-width="5"/>' +
        '<rect x="' + (mastX - sailW / 2) + '" y="' + (mastTop + 10) + '" width="' + sailW + '" height="' + sailH + '" rx="4" fill="' + pat.fill + '" stroke="#3b2a1a" stroke-width="2"/>' +
        flagSVG(boat.flag, mastX, mastTop) +
        '<path d="' + hull + '" fill="#8a5a33" stroke="#3b2a1a" stroke-width="3"/>' +
        '<path d="M' + (x0 + 2) + ' ' + (base - H + 9) + ' Q' + cx + ' ' + (base + H * 0.15) + ' ' + (x1 + 2) + ' ' + (base - H + 3) + '" fill="none" stroke="#c08a50" stroke-width="3"/>' +
        '<text x="' + (x1 + 6) + '" y="' + (base - H - 4) + '" font-size="26" text-anchor="middle">' + fig + '</text>' +
        '</svg>';
    }
  };

  // Hub figurehead ids -> art file names
  const FIG = { owl: 'owl', dolphin: 'dolphin', pegasus: 'pegasus', golden_ram: 'ram', rubber_duck: 'duck', grumpy_goat: 'goat', snail: 'snail', hydra_shades: 'hydra' };
  const HULL = { // share of the boat width, mast height (x hull height), mast spot along the hull
    rowboat: { w: 0.66, mast: 2.3, mx: 0.46 }, fishing: { w: 0.78, mast: 2.5, mx: 0.45 },
    bireme: { w: 0.92, mast: 2.6, mx: 0.47 }, trireme: { w: 1.0, mast: 2.7, mx: 0.47 }
  };
  // Painted boat (hull + figurehead art, mast/sail/flag drawn in code). Returns a canvas, or null without hull art.
  // Logical size w x w*0.8. Use canvas.width/height (2x) for drawing; CSS size is set.
  // Avi picks one of a few whole boats (Hub.boat().hull). A complete painted boat (greece_boat_<id>) is used
  // when it exists; until then the hull picture gets a plain mast and sail. No figureheads, sail colors or flags.
  Art.boatCanvas = function (boat, w) {
    boat = boat || {};
    const id = HULL[boat.hull] ? boat.hull : 'rowboat';
    const whole = Art.img('greece_boat_' + id);
    const hullIm = whole || Art.img('greece_boat_hull_' + id);
    if (!hullIm) return null;
    const H = Math.round(w * 0.8), cv = document.createElement('canvas');
    cv.width = w * 2; cv.height = H * 2; cv.style.width = w + 'px'; cv.style.height = H + 'px';
    const draw = () => {
      const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, w, H);
      const hb = HULL[id];
      if (whole) { // fit the whole painted boat, bottom-aligned
        if (!Art.ready(whole)) return;
        const s = Math.min(w * hb.w / whole.naturalWidth, H / whole.naturalHeight), dw = whole.naturalWidth * s, dh = whole.naturalHeight * s;
        c.drawImage(whole, (w - dw) / 2, H - dh, dw, dh); return;
      }
      const hw = w * 0.9 * hb.w, hh = hullIm.naturalWidth ? hw * hullIm.naturalHeight / hullIm.naturalWidth : hw * 0.3;
      const hx = (w - hw) / 2, hy = H - hh - 2;
      const mx = hx + hw * hb.mx, mBase = hy + hh * 0.35, mTop = Math.max(4, mBase - hh * hb.mast), mh = mBase - mTop;
      c.strokeStyle = '#4a3020'; c.lineWidth = Math.max(3, w * 0.02); c.lineCap = 'round';
      c.beginPath(); c.moveTo(mx, mBase); c.lineTo(mx, mTop); c.stroke();
      const sw = Math.min(hw * 0.55, mh * 0.95), sTop = mTop + mh * 0.08, sh = mh * 0.6;
      c.lineWidth = Math.max(2, w * 0.012); c.beginPath(); c.moveTo(mx - sw / 2 - 4, sTop); c.lineTo(mx + sw / 2 + 4, sTop); c.stroke();
      c.beginPath(); c.moveTo(mx - sw / 2, sTop); c.lineTo(mx + sw / 2, sTop);
      c.quadraticCurveTo(mx + sw / 2 + sw * 0.12, sTop + sh / 2, mx + sw / 2, sTop + sh); c.lineTo(mx - sw / 2, sTop + sh);
      c.quadraticCurveTo(mx - sw / 2 + sw * 0.12, sTop + sh / 2, mx - sw / 2, sTop); c.closePath();
      const g = c.createLinearGradient(mx - sw / 2, 0, mx + sw / 2, 0); g.addColorStop(0, '#d9c9a3'); g.addColorStop(0.6, '#efe2c2'); g.addColorStop(1, '#c9b48a');
      c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(40,24,12,.85)'; c.lineWidth = Math.max(1.5, w * 0.008); c.stroke();
      c.drawImage(hullIm, hx, hy, hw, hh);
    };
    if (!Art.ready(hullIm)) hullIm.addEventListener('load', draw, { once: true });
    draw();
    return cv;
  };
  function sailPattern(c, id, s) {
    if (!id || id === 'plain') return null;
    const p = document.createElement('canvas'); p.width = p.height = Math.round(s * 2);
    const q = p.getContext('2d'); q.scale(2 * s / 20, 2 * s / 20);
    q.strokeStyle = q.fillStyle = 'rgba(140,60,30,.85)'; q.lineWidth = 2.2;
    if (id === 'waves') { q.beginPath(); q.moveTo(0, 10); q.quadraticCurveTo(5, 4, 10, 10); q.quadraticCurveTo(15, 16, 20, 10); q.stroke(); }
    else if (id === 'greek_key') { q.beginPath(); q.moveTo(2, 18); q.lineTo(2, 2); q.lineTo(18, 2); q.lineTo(18, 14); q.lineTo(8, 14); q.lineTo(8, 8); q.lineTo(12, 8); q.stroke(); }
    else if (id === 'owl_eyes') { q.beginPath(); q.arc(6, 10, 3.5, 0, 7); q.moveTo(17.5, 10); q.arc(14, 10, 3.5, 0, 7); q.stroke(); }
    else if (id === 'stars') { q.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.4 : 6; q.lineTo(10 + Math.cos(a) * r, 10 + Math.sin(a) * r); } q.fill(); }
    else if (id === 'stripes') { q.fillRect(0, 0, 20, 8); }
    else return null;
    const pat = c.createPattern(p, 'repeat');
    if (pat.setTransform && window.DOMMatrix) pat.setTransform(new DOMMatrix().scale(0.5));
    return pat;
  }

  function figEmoji(id) {
    return { owl: '🦉', dolphin: '🐬', pegasus: '🪽', golden_ram: '🐏', rubber_duck: '🦆', grumpy_goat: '🐐', snail: '🐌', hydra_shades: '🐲' }[id] || '🦉';
  }
  function flagSVG(id, x, top) {
    const col = { meander: '#2a7ab0', wave: '#3fa0c0', sun: '#e0a526', trident: '#1f4a7a', owl: '#8a6d4b', laurel: '#4f8a5a' }[id] || '#2a7ab0';
    return '<path d="M' + x + ' ' + top + ' l26 6 l-26 8z" fill="' + col + '" stroke="#3b2a1a" stroke-width="1.5"/>';
  }
  function patternDef(id, color) {
    const c = color || '#f4efe4', d = '#9a4a2a';
    const P = (inner, s) => ({ def: '<pattern id="sp" width="' + s + '" height="' + s + '" patternUnits="userSpaceOnUse"><rect width="' + s + '" height="' + s + '" fill="' + c + '"/>' + inner + '</pattern>', fill: 'url(#sp)' });
    switch (id) {
      case 'waves': return P('<path d="M0 10 q5 -6 10 0 t10 0" fill="none" stroke="' + d + '" stroke-width="2"/>', 20);
      case 'greek_key': return P('<path d="M2 18 V2 H18 V14 H8 V8 H12" fill="none" stroke="' + d + '" stroke-width="2.5"/>', 20);
      case 'owl_eyes': return P('<circle cx="7" cy="10" r="4" fill="none" stroke="' + d + '" stroke-width="2"/><circle cx="17" cy="10" r="4" fill="none" stroke="' + d + '" stroke-width="2"/>', 24);
      case 'stars': return P('<path d="M10 3 l2 5 5 0 -4 3 2 5 -5 -3 -5 3 2 -5 -4 -3 5 0z" fill="' + d + '"/>', 20);
      case 'stripes': return P('<rect width="20" height="8" fill="' + d + '"/>', 20);
      default: return { def: '', fill: c };
    }
  }
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amt)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt));
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }
  Art.shade = shade;
  G.art = Art;
})();
