// Finger tracing on a scribe's board. The guide is the real Noto hieroglyph (never a hand-drawn copy),
// drawn faint; the player inks over it with a reed pen. A sign counts as written when most of the guide
// is covered and most of the ink stays on the guide.
import { g } from './data.js';
import { h } from './glyph.js';

const W = 640, H = 360;          // board size in CSS px
const CELL = 4;                  // scoring grid
const PEN = 15;                  // ink width
const NEAR = 15;                 // how far from the guide still counts
export const NEED_COVER = 0.68;  // share of the guide that must be inked
export const NEED_ON = 0.6;      // share of the ink that must sit on the guide

function guideCanvas(code) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  // fit the sign's real ink box into the board with a margin
  let size = 260; x.font = `${size}px EgyGlyphs`;
  const ch = g(code);
  let m = x.measureText(ch);
  const bw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, bh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  size = Math.min(size * (W - 120) / Math.max(bw, 1), size * (H - 60) / Math.max(bh, 1), 420);
  x.font = `${size}px EgyGlyphs`; m = x.measureText(ch);
  const ox = (W - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft)) / 2 - m.actualBoundingBoxLeft;
  const oy = (H - (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)) / 2 + m.actualBoundingBoxAscent;
  x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = 2; x.lineJoin = 'round';
  x.fillText(ch, ox, oy); x.strokeText(ch, ox, oy);
  return { c, size, ox, oy };
}

// boolean grid of cells that hold any dark pixel
function cells(ctx) {
  const d = ctx.getImageData(0, 0, W, H).data, gw = W / CELL, gh = H / CELL, out = new Uint8Array(gw * gh);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 60) out[((y / CELL) | 0) * gw + ((x / CELL) | 0)] = 1;
  return out;
}
function grow(grid, r) {
  const gw = W / CELL, gh = H / CELL, out = new Uint8Array(grid.length), R = Math.ceil(r / CELL);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (grid[y * gw + x]) {
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= gw || Y >= gh || dx * dx + dy * dy > R * R) continue; out[Y * gw + X] = 1;
    }
  }
  return out;
}

// traceBoard(parent, code, {onDone(), sound}) -> {score(), clear(), autoTrace()}
export function traceBoard(parent, code, { onDone, label = '' } = {}) {
  const wrap = h('div', 'trace-wrap');
  const board = h('div', 'trace-board');
  const bg = document.createElement('canvas'), ink = document.createElement('canvas'), fx = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  [bg, ink, fx].forEach((c) => { c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; c.getContext('2d').scale(dpr, dpr); board.appendChild(c); });
  ink.className = 'trace-ink'; board.appendChild(fx); board.insertBefore(ink, fx);
  if (label) board.appendChild(h('div', 'trace-label', label));
  wrap.appendChild(board); parent.appendChild(wrap);

  const G = guideCanvas(code);
  const guide = cells(G.c.getContext('2d'));
  const guideNear = grow(guide, NEAR);
  const total = guide.reduce((a, b) => a + b, 0) || 1;
  const drawGuide = (alpha = 0.22, dotted = true) => {
    const b = bg.getContext('2d'); b.clearRect(0, 0, W, H);
    b.save(); b.globalAlpha = alpha; b.fillStyle = '#5a3a14'; b.strokeStyle = '#5a3a14';
    b.font = `${G.size}px EgyGlyphs`; b.lineWidth = 2;
    if (dotted) b.setLineDash([6, 7]);
    b.fillText(g(code), G.ox, G.oy); b.strokeText(g(code), G.ox, G.oy); b.restore();
  };
  drawGuide();

  // the ink lives at 1x in a scoring canvas too
  const score = document.createElement('canvas'); score.width = W; score.height = H;
  const sx = score.getContext('2d'); sx.lineCap = 'round'; sx.lineJoin = 'round'; sx.lineWidth = PEN; sx.strokeStyle = '#000';
  const ix = ink.getContext('2d'); ix.lineCap = 'round'; ix.lineJoin = 'round'; ix.lineWidth = PEN; ix.strokeStyle = '#1d140c';
  const strokes = []; let cur = null; let done = false;

  const pos = (e) => { const r = ink.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const seg = (a, b) => { [ix, sx].forEach((c) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }); };
  const redraw = () => {
    ix.clearRect(0, 0, W, H); sx.clearRect(0, 0, W, H);
    strokes.forEach((s) => { if (s.length === 1) seg(s[0], s[0]); for (let i = 1; i < s.length; i++) seg(s[i - 1], s[i]); });
  };
  ink.addEventListener('pointerdown', (e) => {
    if (done) return; e.preventDefault(); ink.setPointerCapture(e.pointerId);
    cur = [pos(e)]; strokes.push(cur); seg(cur[0], cur[0]);
  });
  ink.addEventListener('pointermove', (e) => {
    if (!cur) return; e.preventDefault();
    const p = pos(e), q = cur[cur.length - 1];
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 2) return;
    cur.push(p); seg(q, p);
  });
  const end = () => { if (!cur) return; cur = null; check(false); };
  ink.addEventListener('pointerup', end); ink.addEventListener('pointercancel', end); ink.addEventListener('pointerleave', end);

  const measure = () => {
    const mine = cells(sx);
    const mineNear = grow(mine, NEAR);
    let cov = 0, inkN = 0, on = 0;
    for (let i = 0; i < guide.length; i++) {
      if (guide[i] && mineNear[i]) cov++;
      if (mine[i]) { inkN++; if (guideNear[i]) on++; }
    }
    return { cover: cov / total, on: inkN ? on / inkN : 0, mineNear };
  };
  // show which parts of the guide still need ink
  const showMissing = (mineNear) => {
    const f = fx.getContext('2d'); f.clearRect(0, 0, W, H); f.fillStyle = 'rgba(230,120,30,.55)';
    for (let i = 0; i < guide.length; i++) if (guide[i] && !mineNear[i]) { const gw = W / CELL; f.fillRect((i % gw) * CELL - 1, ((i / gw) | 0) * CELL - 1, CELL + 2, CELL + 2); }
    setTimeout(() => f.clearRect(0, 0, W, H), 1600);
  };
  const win = () => {
    done = true;
    const b = bg.getContext('2d'); b.clearRect(0, 0, W, H);
    ix.clearRect(0, 0, W, H);
    ix.save(); ix.fillStyle = '#1d140c'; ix.strokeStyle = '#1d140c'; ix.font = `${G.size}px EgyGlyphs`; ix.lineWidth = 2;
    ix.fillText(g(code), G.ox, G.oy); ix.strokeText(g(code), G.ox, G.oy); ix.restore();
    board.classList.add('traced');
    onDone && onDone();
  };
  function check(asked) {
    if (done) return null;
    const r = measure();
    if (r.cover >= NEED_COVER && r.on >= NEED_ON) { win(); return 'ok'; }
    if (asked) { showMissing(r.mineNear); return r.cover < NEED_COVER ? 'more' : 'messy'; }
    return null;
  }
  const api = {
    check: () => check(true),
    undo: () => { if (done) return; strokes.pop(); redraw(); },
    clear: () => { if (done) return; strokes.length = 0; redraw(); },
    show: () => { drawGuide(0.55, false); setTimeout(() => !done && drawGuide(), 1800); },
    measure,
    // test hook: ink along the guide itself
    autoTrace: () => { sx.drawImage(G.c, 0, 0); return check(true); }
  };
  return api;
}
