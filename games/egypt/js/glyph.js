// Drawing hieroglyphs with the font. The game lays out blocks itself (no Unicode
// format controls), because iPad Safari doesn't reliably support them.
import { SIGNS, g } from './data.js';

export function h(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

// One sign. opts: {size, mirror, grey, painted, label}
export function signEl(code, opts = {}) {
  const s = h('span', 'glyph');
  s.textContent = g(code);
  s.dataset.code = code;
  if (opts.size) s.style.fontSize = opts.size + 'px';
  if (opts.mirror) s.classList.add('mirror');
  if (opts.grey) s.classList.add('grey');
  else s.classList.add('paint-' + paintFor(code));
  return s;
}

// Tomb painters coloured signs by what they show: blue/green for many animals and water,
// red for wood and bread, ochre for people and baskets. A simple, consistent palette.
function paintFor(code) {
  const blue = ['N35', 'N37', 'G17', 'G43', 'G1', 'I9', 'I10', 'E23', 'G39', 'G5', 'G26', 'N14', 'Aa1'];
  const green = ['M17', 'M17A', 'V28', 'F35', 'M12', 'I8', 'O4'];
  const red = ['D21', 'X1', 'D36', 'D46', 'D58', 'F34', 'F32', 'D28', 'N5', 'D2', 'R4'];
  if (blue.includes(code)) return 'blue';
  if (green.includes(code)) return 'green';
  if (red.includes(code)) return 'red';
  return 'ochre';
}

// A block: signs stacked top to bottom, sized to share the block height.
export function blockEl(codes, size, opts = {}) {
  const b = h('span', 'gblock');
  const per = codes.length > 1 ? Math.round(size * (codes.length === 2 ? 0.58 : 0.42)) : size;
  if (codes.length === 3 && opts.row) { // e.g. t-w-t side by side, small
    b.classList.add('row');
    codes.forEach((c) => b.appendChild(signEl(c, { size: Math.round(size * 0.55), mirror: opts.mirror, grey: opts.grey })));
    return b;
  }
  codes.forEach((c) => b.appendChild(signEl(c, { size: per, mirror: opts.mirror, grey: opts.grey })));
  return b;
}

// A line of signs. dir 'ltr' (signs face left, read from the left) or 'rtl' (mirrored).
export function lineEl(codes, size = 56, dir = 'ltr', opts = {}) {
  const l = h('span', 'gline ' + dir);
  const list = dir === 'rtl' ? [...codes].reverse() : codes;
  list.forEach((c) => {
    if (Array.isArray(c)) l.appendChild(blockEl(c, size, { mirror: dir === 'rtl', grey: opts.grey }));
    else l.appendChild(signEl(c, { size, mirror: dir === 'rtl', grey: opts.grey }));
  });
  return l;
}

// A cartouche: an oval rope loop with a bar at the end, drawn with CSS.
export function cartoucheEl(groups, size = 54, opts = {}) {
  const c = h('span', 'cartouche' + (opts.vertical ? ' vertical' : ''));
  const inner = h('span', 'cart-inner');
  groups.forEach((grp) => {
    const isTwt = grp.length === 3 && grp[0] === 'X1' && grp[1] === 'G43';
    inner.appendChild(blockEl(grp, size, { row: isTwt }));
  });
  c.appendChild(inner);
  return c;
}

// Egyptian numbers: lotus 1000, coil 100, hobble 10, stroke 1. Largest first.
export function numberSigns(n) {
  const out = [];
  [[1000, 'M12'], [100, 'V1'], [10, 'V20'], [1, 'Z1']].forEach(([v, c]) => {
    const k = Math.floor(n / v); n -= k * v;
    for (let i = 0; i < k; i++) out.push(c);
  });
  return out;
}
export function numberEl(n, size = 44) {
  const wrap = h('span', 'gnum');
  [[1000, 'M12'], [100, 'V1'], [10, 'V20'], [1, 'Z1']].forEach(([v, c]) => {
    const k = Math.floor(n / v); n -= k * v;
    if (!k) return;
    // scribes grouped repeated signs in neat rows of up to 4 or 5
    const grp = h('span', 'ngroup');
    const rows = k > 4 ? 2 : 1;
    const perRow = Math.ceil(k / rows);
    for (let r = 0; r < rows; r++) {
      const row = h('span', 'nrow');
      for (let i = 0; i < perRow && r * perRow + i < k; i++) row.appendChild(signEl(c, { size: rows > 1 ? size * 0.7 : size }));
      grp.appendChild(row);
    }
    wrap.appendChild(grp);
  });
  return wrap;
}
export function valueOf(codes) { return codes.reduce((a, c) => a + (SIGNS[c].num || 0), 0); }
