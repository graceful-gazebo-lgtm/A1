// Art: real images from assets/final/ when listed in assets/final/manifest.json,
// otherwise simple placeholders drawn in code (emoji badges, gradient scenes, an SVG boat).
(function () {
  let have = {};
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
    },
    url(name) { return have[name] || null; },

    // A character standing figure. pose: '' or 'alt'.
    char(id, pose) {
      const name = 'greece_char_' + id + (pose ? '_' + pose : '');
      const u = Art.url(name) || (pose ? Art.url('greece_char_' + id) : null);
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
      if (u) { el.style.background = '#000 url(' + u + ') center/cover no-repeat'; return; }
      const [sky, ground, acc] = BG[id] || BG.sea;
      el.style.background =
        'radial-gradient(ellipse 60% 30% at 70% 22%, ' + acc + '55, transparent 70%),' +
        'linear-gradient(180deg, ' + sky + ' 0%, ' + sky + ' 55%, ' + ground + ' 56%, ' + shade(ground, -25) + ' 100%)';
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
