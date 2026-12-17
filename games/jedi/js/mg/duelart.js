// Duel sprites (J-64a-d): Avi (light/dark), Kael and Sera in 8 poses. The art shows unlit hilts,
// so the game draws each lit blade from the hilt: ANCHORS gives the emitter (ex, ey) and the pommel (px, py)
// as fractions of that sprite's own width and height (measured by hand from the sprite sheets).
const ANCHORS = {
  kael: {
    idle: [0.13, 0.66, 0.17, 0.52], block_left: [0.29, 0.21, 0.12, 0.35], block_right: [0.74, 0.21, 0.86, 0.37], block_high: [0.51, 0.01, 0.30, 0.14],
    strike: [0.55, 0.37, 0.27, 0.38], push: [0.03, 0.59, 0.20, 0.53], stagger: [0.04, 0.34, 0.12, 0.49], victory: [0.22, 0.01, 0.03, 0.11],
    // Dec 10 side-view sheet (J-67)
    ready: [0.22, 0.27, 0.22, 0.50], lunge: [0.05, 0.19, 0.21, 0.38], overhead: [0.42, 0.04, 0.08, 0.12], sweep: [0.73, 0.80, 0.84, 0.67], lock: [0.08, 0.19, 0.22, 0.39], duck: [0.52, 0.14, 0.85, 0.06], jumpback: [0.18, 0.19, 0.13, 0.36], knockback: [0.43, 0.05, 0.30, 0.15]
  },
  sera: {
    idle: [0.12, 0.65, 0.18, 0.57], block_left: [0.19, 0.13, 0.21, 0.27], block_right: [0.76, 0.14, 0.75, 0.26], block_high: [0.51, 0.01, 0.31, 0.08],
    strike: [0.21, 0.43, 0.35, 0.38], push: [0.06, 0.58, 0.15, 0.49], stagger: [0.20, 0.18, 0.22, 0.33], victory: [0.25, 0.01, 0.07, 0.08],
    // Dec 10 side-view sheet (J-67)
    ready: [0.28, 0.22, 0.29, 0.44], lunge: [0.05, 0.17, 0.14, 0.33], overhead: [0.42, 0.04, 0.05, 0.12], sweep: [0.66, 0.76, 0.80, 0.62], lock: [0.09, 0.19, 0.17, 0.36], duck: [0.53, 0.11, 0.80, 0.04], jumpback: [0.21, 0.20, 0.17, 0.36], knockback: [0.40, 0.02, 0.33, 0.19]
  },
  avi_light: {
    idle: [0.86, 0.69, 0.90, 0.60], block_left: [0.14, 0.26, 0.31, 0.46], block_right: [0.84, 0.26, 0.67, 0.46], block_high: [0.44, 0.01, 0.12, 0.14],
    strike: [0.09, 0.47, 0.25, 0.41], push: [0.02, 0.65, 0.18, 0.57], stagger: [0.37, 0.33, 0.24, 0.49], victory: [0.58, 0.01, 0.86, 0.12],
    // Dec 10 side-view sheet (J-67)
    ready: [0.91, 0.28, 0.79, 0.47], lunge: [0.97, 0.22, 0.85, 0.41], overhead: [0.28, 0.02, 0.66, 0.12], sweep: [0.87, 0.75, 0.67, 0.72], lock: [0.87, 0.22, 0.94, 0.40], duck: [0.57, 0.52, 0.27, 0.57], jumpback: [0.56, 0.30, 0.42, 0.45], knockback: [0.48, 0.31, 0.27, 0.46]
  },
  avi_dark: {
    idle: [0.86, 0.73, 0.90, 0.63], block_left: [0.14, 0.25, 0.27, 0.47], block_right: [0.83, 0.27, 0.75, 0.47], block_high: [0.40, 0.01, 0.12, 0.15],
    strike: [0.17, 0.48, 0.33, 0.42], push: [0.03, 0.68, 0.15, 0.61], stagger: [0.34, 0.32, 0.20, 0.48], victory: [0.62, 0.01, 0.85, 0.12],
    // Dec 10 side-view sheet (J-67)
    ready: [0.74, 0.24, 0.74, 0.52], lunge: [0.98, 0.27, 0.78, 0.40], overhead: [0.43, 0.02, 0.76, 0.17], sweep: [0.70, 0.88, 0.61, 0.80], lock: [0.93, 0.18, 0.94, 0.46], duck: [0.53, 0.76, 0.31, 0.67], jumpback: [0.14, 0.26, 0.07, 0.46], knockback: [0.08, 0.07, 0.04, 0.28]
  }
};
const STATES = ['idle', 'block_left', 'block_right', 'block_high', 'strike', 'push', 'stagger', 'victory'];
// Extra side-view poses (Dec 10 sheets). Loaded when present (their anchors go in ANCHORS);
// until then each one shows the closest original pose.
const EXTRA = { lunge: 'strike', overhead: 'strike', sweep: 'strike', lock: 'push', duck: 'idle', jumpback: 'idle', knockback: 'stagger', ready: 'idle' };

let manifest = null;
const manifestReady = fetch('assets/manifest.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((m) => { manifest = m && m.files ? new Set(m.files) : null; }).catch(() => {});

// A fighter: an absolutely positioned box (the sprite at a fixed height) with a lit blade.
// ready resolves true once every pose has loaded, false if the art is missing (keep the old shapes).
export function makeFighter(who, { height = 460, color = '#3fa9ff', bladeLen = 0.4 } = {}) {
  const el = document.createElement('div'); el.className = 'fighter';
  el.style.height = height + 'px';
  const img = document.createElement('img'); img.alt = ''; img.draggable = false;
  const blade = document.createElement('div'); blade.className = 'f-blade';
  blade.style.setProperty('--bc', color);
  const len = Math.round(height * bladeLen);
  blade.style.height = len + 'px';
  el.appendChild(img); el.appendChild(blade);
  const imgs = {};
  let state = 'idle', mirror = false, back = 0, aimPt = null, aimEl = null, aimOver = 28;

  const ready = manifestReady.then(() => {
    const file = (s) => 'jedi_' + who + '_duel_' + s + '.webp';
    if (manifest && !STATES.every((s) => manifest.has(file(s)))) return false;
    return Promise.all(STATES.map((s) => new Promise((res) => {
      const im = new Image(); im.onload = () => { imgs[s] = im; res(true); }; im.onerror = () => res(false); im.src = 'assets/final/' + file(s);
    }))).then((r) => {
      if (!r.every(Boolean)) return false;
      apply();
      Object.keys(EXTRA).forEach((s) => { if (ANCHORS[who][s] && (!manifest || manifest.has(file(s)))) { const im = new Image(); im.onload = () => { imgs[s] = im; }; im.src = 'assets/final/' + file(s); } });
      return true;
    });
  });

  function apply() {
    const want = state === 'idle' && imgs.ready ? 'ready' : state;
    const st = imgs[want] ? want : (EXTRA[want] || 'idle');
    const im = imgs[st]; if (!im) return;
    const a = ANCHORS[who][st];
    const w = height * im.naturalWidth / im.naturalHeight;
    el.style.width = w + 'px'; el.dataset.state = st;
    img.src = im.src;
    el.style.transform = 'translateX(-50%)' + (mirror ? ' scaleX(-1)' : '');
    let dx = (a[0] - a[2]) * w, dy = (a[1] - a[3]) * height, L = len;
    if (aimPt && aimEl && !mirror) {
      // point the blade at a spot in the arena (two blades meeting in a block or a saber lock)
      const ar = aimEl.getBoundingClientRect(), sc = ar.width / aimEl.offsetWidth, r = el.getBoundingClientRect();
      const ex = (r.left - ar.left) / sc + a[0] * w, ey = (r.top - ar.top) / sc + a[1] * height;
      dx = aimPt.x - ex; dy = aimPt.y - ey; L = Math.max(40, Math.min(len * 1.9, Math.hypot(dx, dy) + aimOver)); // past the point, so the blades cross
    }
    blade.style.height = L + 'px';
    blade.style.left = (a[0] * 100) + '%';
    blade.style.top = 'calc(' + (a[1] * 100) + '% - ' + L + 'px)';
    blade.style.transform = 'rotate(' + Math.atan2(dx, -dy) + 'rad)';
  }

  // where this fighter's emitter is, in arena coordinates
  function emitter(arena) {
    const want = state === 'idle' && imgs.ready ? 'ready' : state;
    const st = imgs[want] ? want : (EXTRA[want] || 'idle'); const im = imgs[st]; if (!im) return null;
    const a = ANCHORS[who][st], w = height * im.naturalWidth / im.naturalHeight;
    const ar = arena.getBoundingClientRect(), sc = ar.width / arena.offsetWidth, r = el.getBoundingClientRect();
    return { x: (r.left - ar.left) / sc + a[0] * w, y: (r.top - ar.top) / sc + a[1] * height, len };
  }
  return {
    el, ready, emitter,
    aim(pt, arena, over = 28) { aimPt = pt; aimEl = arena; aimOver = over; apply(); },
    // set a pose; ms = go back to idle after that long
    set(s, opts = {}) {
      clearTimeout(back);
      state = s; mirror = !!opts.mirror; apply();
      if (opts.ms) back = setTimeout(() => { state = 'idle'; mirror = false; apply(); }, opts.ms);
    }
  };
}
