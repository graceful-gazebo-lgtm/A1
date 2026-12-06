// Path Map (decision 30): the big choice of each chapter, with the paths Avi took lit up and the ones he missed greyed out.
// Saved per side in sides[side].forks = { 2: { 'true': true }, ... } and sides[side].endings.
import { KYBER } from './mg/mind.js';

export const FORKS = {
  light: {
    1: { var: 'crystal', crystal: true, label: 'Your kyber crystal' },
    2: { var: 'tolla_honest', opts: [[true, 'Told Tolla the truth'], [false, 'Pretended to be a scroll inspector']] },
    3: { var: 'gub_helped', opts: [[true, 'Stopped to help Gub'], [false, 'Kept chasing Kael']] },
    4: { var: 'nima_trust', opts: [[1, "Trusted Nima's storm plan"], [0, 'Fought the cruiser']] },
    5: { var: 'mirror_good', opts: [[true, 'Went back for Sera'], [false, 'Took the shortcut alone']] },
    6: { var: 'rival_spared', opts: [[true, 'Helped Kael up'], [false, 'Told Kael he lost']] }
  },
  dark: {
    1: { var: 'crystal', crystal: true, label: 'Your kyber crystal' },
    2: { var: 'brixx_kept', opts: [[true, 'Kept the deal with Brixx'], [false, 'Sneaked the credits back']] },
    3: { var: 'gub_helped', opts: [[true, 'Helped Gub'], [false, 'Ran while Sera was busy']] },
    4: { var: 'nima_trust', opts: [[1, 'Let Nima go'], [0, 'Captured Nima']] },
    5: { var: 'mirror_good', opts: [[true, 'Went back to Kael'], [false, 'Sealed the cave']] },
    6: { var: 'rival_spared', opts: [[true, 'Helped Sera up'], [false, 'Left Sera on the floor']] }
  }
};
export const ENDINGS = {
  light: [['light_hero', 'The Hero ending'], ['light_tempted', 'The Tempted ending']],
  dark: [['dark_triumph', 'The Triumph ending'], ['dark_redemption', 'The Redemption ending']]
};
const CHAPTERS = {
  light: ['The Calling', 'The First Map Piece', 'The Market Chase', 'The Convoy', 'The Asteroid Temple', 'The Heartstone'],
  dark: ['The Summons', 'The First Map Piece', 'The Market Chase', 'The Convoy', 'The Asteroid Temple', 'The Heartstone']
};
const key = (v) => String(typeof v === 'boolean' ? Number(v) : Number(v));

// The value picked in chapter n this run, as a save key (or null if the choice hasn't come up).
export function forkValue(side, n, vars, crystal) {
  const f = FORKS[side] && FORKS[side][n]; if (!f) return null;
  if (f.crystal) return crystal || null;
  const v = vars[f.var];
  if (v === undefined || v === null || v === -1) return null;
  return key(v);
}

function node(text, on, now, extra) {
  const d = document.createElement('div');
  d.className = 'pm-node' + (on ? ' on' : ' off') + (now ? ' now' : '') + (extra ? ' ' + extra : '');
  d.textContent = text;
  return d;
}

// One chapter's fork as a column of nodes. now = the value picked this run (lit with a ring).
function forkNodes(side, n, forks, now) {
  const f = FORKS[side][n], seen = forks[n] || {}, out = [];
  if (f.crystal) {
    KYBER.forEach(([id, color]) => {
      const d = node('', !!seen[id], now === id, 'pm-gem');
      d.style.setProperty('--c', color); d.title = id;
      out.push(d);
    });
    const row = document.createElement('div'); row.className = 'pm-crystals'; out.forEach((d) => row.appendChild(d));
    return [row];
  }
  return f.opts.map(([v, label]) => node(label, !!seen[key(v)], now === key(v)));
}

// Full map for the side screen (opts.now: { chapter: value } for the run in progress)
export function renderPathMap(side, sd, opts = {}) {
  const wrap = document.createElement('div'); wrap.className = 'pm-map';
  const forks = sd.forks || {};
  for (let n = 1; n <= 6; n++) {
    const col = document.createElement('div'); col.className = 'pm-col' + ((sd.chapter || 0) >= n || forks[n] ? '' : ' locked');
    col.innerHTML = '<div class="pm-ch">Chapter ' + n + '</div><div class="pm-name">' + CHAPTERS[side][n - 1] + '</div>';
    forkNodes(side, n, forks, (opts.now || {})[n]).forEach((d) => col.appendChild(d));
    wrap.appendChild(col);
  }
  const ends = document.createElement('div'); ends.className = 'pm-ends';
  ENDINGS[side].forEach(([id, label]) => ends.appendChild(node(label, !!(sd.endings || {})[id], false, 'ending')));
  const box = document.createElement('div'); box.className = 'pm-box'; box.appendChild(wrap); box.appendChild(ends);
  const found = countFound(side, sd), total = countTotal(side);
  const note = document.createElement('p'); note.className = 'pm-note';
  note.textContent = found >= total ? 'You have found every path on this side!' : 'You have found ' + found + ' of ' + total + ' paths. The grey ones are still waiting for you.';
  box.appendChild(note);
  return box;
}

// Small strip for the chapter-end panel
export function renderChapterStrip(side, sd, n, now) {
  const f = FORKS[side] && FORKS[side][n]; if (!f) return null;
  const d = document.createElement('div'); d.className = 'pm-strip';
  d.innerHTML = '<div class="pm-strip-t">' + (f.crystal ? 'Your crystal' : 'Your path') + '</div>';
  const row = document.createElement('div'); row.className = 'pm-strip-row';
  forkNodes(side, n, sd.forks || {}, now).forEach((x) => row.appendChild(x));
  d.appendChild(row);
  return d;
}

function countTotal(side) { return Object.values(FORKS[side]).reduce((a, f) => a + (f.crystal ? 0 : f.opts.length), 0) + ENDINGS[side].length; }
function countFound(side, sd) {
  const forks = sd.forks || {};
  let k = 0;
  Object.entries(FORKS[side]).forEach(([n, f]) => { if (!f.crystal) f.opts.forEach(([v]) => { if ((forks[n] || {})[key(v)]) k++; }); });
  ENDINGS[side].forEach(([id]) => { if ((sd.endings || {})[id]) k++; });
  return k;
}
