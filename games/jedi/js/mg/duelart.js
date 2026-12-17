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

  // which pose to show: while aiming, swap to the loaded pose whose hilt already points closest to the target
  const AIM_POSES = ['lock', 'lunge', 'strike', 'push', 'sweep', 'block_high', 'overhead', 'block_left', 'block_right'];
  const shown = (s) => { const want = s === 'idle' && imgs.ready ? 'ready' : s; return imgs[want] ? want : (EXTRA[want] || 'idle'); };
  const geo = (st) => { const im = imgs[st], a = ANCHORS[who][st]; const w = height * im.naturalWidth / im.naturalHeight; return { im, a, w, ang: Math.atan2((a[0] - a[2]) * w, -(a[1] - a[3]) * height) }; };
  const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
  const MAX_TILT = 0.3; // radians the whole body may lean to bring the blade onto the target

  function apply() {
    let st = shown(state); if (!imgs[st]) return;
    let g = geo(st), tilt = 0, L = len, step = 0;
    if (aimPt && aimEl && !mirror) {
      // The blade always comes straight out of the hilt. To reach a spot (a block, a lock, a hit),
      // pick the pose whose hilt points nearest to it, then lean the body (about the hand) to close the gap.
      el.style.rotate = ''; el.style.translate = ''; // measure the upright box, where it stands
      const ar = aimEl.getBoundingClientRect(), sc = ar.width / aimEl.offsetWidth, r = el.getBoundingClientRect();
      const base = { x: (r.left - ar.left) / sc + r.width / sc / 2, y: (r.top - ar.top) / sc }; // box top-centre, unaffected by pose width
      const want = (gg) => { const hx = base.x - gg.w / 2 + gg.a[2] * gg.w, hy = base.y + gg.a[3] * height; const ex = base.x - gg.w / 2 + gg.a[0] * gg.w, ey = base.y + gg.a[1] * height; return { hx, hy, d: Math.hypot(aimPt.x - ex, aimPt.y - ey), ang: Math.atan2(aimPt.x - hx, -(aimPt.y - hy)) }; };
      let best = st, bw = want(g), bd = Math.abs(wrap(bw.ang - g.ang));
      AIM_POSES.forEach((p) => { if (!imgs[p] || p === st) return; const gg = geo(p), w2 = want(gg), d2 = Math.abs(wrap(w2.ang - gg.ang)); if (d2 < bd - 0.15) { best = p; bd = d2; bw = w2; } });
      if (best !== st) { st = best; g = geo(st); }
      tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, wrap(bw.ang - g.ang)));
      L = Math.max(40, Math.min(len * 1.9, bw.d + aimOver)); // past the point, so the blades cross
      // too far for the blade: step in toward the target (a lunge) so the blade really reaches
      const short = bw.d + Math.min(aimOver, 20) - len * 1.9;
      if (short > 0) step = Math.sign(aimPt.x - bw.hx) * short;
    }
    const { im, a, w } = g;
    el.style.width = w + 'px'; el.dataset.state = st;
    if (img.src !== new URL(im.src, location.href).href) img.src = im.src;
    el.style.transform = 'translateX(-50%)' + (mirror ? ' scaleX(-1)' : '');
    el.style.transformOrigin = (a[2] * 100) + '% ' + (a[3] * 100) + '%';
    el.style.rotate = tilt ? tilt + 'rad' : '';
    el.style.translate = step ? Math.round(step) + 'px 0' : '';
    blade.style.height = L + 'px';
    blade.style.left = (a[0] * 100) + '%';
    blade.style.top = 'calc(' + (a[1] * 100) + '% - ' + L + 'px)';
    blade.style.transform = 'rotate(' + g.ang + 'rad)';
  }

  // where this fighter's emitter is, in arena coordinates
  function emitter(arena) {
    const st = shown(state); const im = imgs[st]; if (!im) return null;
    const a = ANCHORS[who][st], w = height * im.naturalWidth / im.naturalHeight;
    const rot = el.style.rotate; el.style.rotate = '';
    const ar = arena.getBoundingClientRect(), sc = ar.width / arena.offsetWidth, r = el.getBoundingClientRect();
    el.style.rotate = rot;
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
