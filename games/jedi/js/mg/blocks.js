// Force blocks engine: push stone blocks into the gaps to make a path from S to G.
// Level map: '#' wall, '.' floor, '~' gap, 'B' block, 'S' start, 'G' goal.
// mode 'step': a block moves one square per swipe. mode 'slide' (low gravity): it drifts until it hits something.
import { register } from '../minigames.js';
import { shell, wait, el, stagePoint } from './shell.js';
import { sfx } from '../sfx.js';
import { createJediAvi } from '../avi3d.js';

export const LEVELS = {
  ground: [ // Dec 10 (Julian: too easy): harder sets, pars from a BFS solver (/tmp/bridge/gen.js)
    { par: 7, map: ['S.~#..', '##~.BG', '..~...', '.B~.B.'] },
    { par: 10, map: ['SB~~~#G', '##~~~B.', '.#~~~B.', '.#~~~B.'] },
    { par: 14, map: ['S.#..~.G', '.##.#~.#', '..B#.~#.', '...#.~..', '.B...~..'] },
    { par: 17, map: ['#B.~~~~.', '.#.~~~~.', '.B.~~~~.', 'SBB~~~~#', '#B.~~~~G'] }
  ],
  drift: [
    { par: 3, map: ['#########', '#.#.~.#.#', '#B..~#.B#', '#S..~..G#', '#########'] },
    { par: 4, map: ['##########', '#S.~.#~BB#', '#..~#B~.G#', '##.~..~..#', '##########'] },
    { par: 5, map: ['##########', '#S.~.#~B.#', '#..~.B~B##', '#..~..~#G#', '##.~..~..#', '##########'] }
  ]
};

const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

export function parse(map) { return map.map((r) => r.split('')); }
export function pathExists(g) {
  const H = g.length, W = g[0].length; let s;
  g.forEach((r, y) => r.forEach((c, x) => { if (c === 'S') s = [y, x]; }));
  const seen = new Set([s.join()]), q = [s];
  while (q.length) {
    const [y, x] = q.shift();
    if (g[y][x] === 'G') return true;
    for (const [dy, dx] of Object.values(DIRS)) {
      const ny = y + dy, nx = x + dx;
      if (ny < 0 || nx < 0 || ny >= H || nx >= W) continue;
      const c = g[ny][nx];
      if ((c === '.' || c === 'G' || c === 'F') && !seen.has(ny + ',' + nx)) { seen.add(ny + ',' + nx); q.push([ny, nx]); }
    }
  }
  return false;
}
// Returns the new grid, or null if the block cannot move that way.
export function move(g, y, x, dir, mode) {
  const [dy, dx] = DIRS[dir]; const H = g.length, W = g[0].length;
  let cy = y, cx = x;
  for (;;) {
    const ny = cy + dy, nx = cx + dx;
    if (ny < 0 || nx < 0 || ny >= H || nx >= W) break;
    const c = g[ny][nx];
    if (c === '~') { cy = ny; cx = nx; break; }
    if (c !== '.' && c !== 'F') break;
    cy = ny; cx = nx;
    if (mode === 'step') break;
  }
  if (cy === y && cx === x) return null;
  const n = g.map((r) => r.slice());
  n[y][x] = '.';
  n[cy][cx] = g[cy][cx] === '~' ? 'F' : 'B'; // F = gap filled by a block, now walkable
  return { grid: n, to: [cy, cx] };
}

function blocks(id, cfg) {
  register(id, async (host, ctx) => {
    const dark = ctx.side === 'dark';
    const verb = cfg.verb ? cfg.verb(dark) : (dark ? 'pull' : 'lift');
    const g = shell(host, { title: cfg.title(dark), how: cfg.how(dark, verb), side: ctx.side });
    const levels = LEVELS[cfg.set];
    await g.ready();
    for (let li = 0; li < levels.length; li++) {
      const L = levels[li];
      let grid = parse(L.map); const history = [];
      let moves = 0;
      const H = grid.length, W = grid[0].length, cell = Math.min(110, Math.floor(760 / W), Math.floor(560 / H));
      g.area.innerHTML = '';
      const board = el('div', 'blk-board ' + cfg.set + (dark ? ' dark' : ''));
      board.style.width = W * cell + 'px'; board.style.height = H * cell + 'px'; board.style.setProperty('--cell', cell + 'px');
      const tools = el('div', 'blk-tools');
      const undo = el('button', 'btn', '↶ Undo'), reset = el('button', 'btn ghost', 'Start again');
      tools.appendChild(undo); tools.appendChild(reset);
      const wrap = el('div', 'blk-wrap'); wrap.appendChild(board);
      g.area.appendChild(wrap); g.area.appendChild(tools);
      // 3D Avi beside the board, reaching out with the Force when a stone is picked
      const cv = el('canvas', 'blk-3d'); wrap.insertBefore(cv, board);
      let avi = null;
      createJediAvi(cv, { view: 'front', turn: 0.45, side: ctx.side }).then((a) => { if (!a || !cv.isConnected) { cv.remove(); return; } avi = a; });
      const draw = () => {
        board.innerHTML = '';
        grid.forEach((r, y) => r.forEach((c, x) => {
          const d = el('div', 'blk c' + ({ '#': 'wall', '.': 'floor', '~': 'gap', B: 'floor', S: 'start', G: 'goal', F: 'filled' }[c]));
          d.style.left = x * cell + 'px'; d.style.top = y * cell + 'px';
          board.appendChild(d);
          if (c === 'B') { const b = el('div', 'blk stone'); b.style.left = x * cell + 'px'; b.style.top = y * cell + 'px'; b.dataset.y = y; b.dataset.x = x; board.appendChild(b); }
          if (c === 'S') { const a = el('div', 'blk walker', dark ? '🧑‍🚀' : '🧑');
            a.innerHTML = '<img src="assets/final/jedi_char_' + (dark ? 'avidark' : 'avi') + '_bust_determined.webp" alt="" onerror="this.replaceWith(\'' + (dark ? '🧑‍🚀' : '🧑') + '\')">'; a.style.left = x * cell + 'px'; a.style.top = y * cell + 'px'; board.appendChild(a); }
        }));
        g.status('Puzzle ' + (li + 1) + ' of ' + levels.length + ' · Moves: ' + moves + ' (best ' + L.par + ')');
      };
      draw();
      g.hints([
        'Find the gap closest to a stone. Which way would it need to ' + verb + '?',
        cfg.set === 'drift' ? 'In low gravity, stones keep drifting until they bump into something or drop into a gap.' : 'Sometimes a stone needs to move around a corner: ' + verb + ' it one way, then the other.',
        'Tap "Start again" if you get stuck. Every puzzle can be solved in ' + L.par + ' moves.'
      ]);
      let start = null, picked = null;
      board.addEventListener('pointerdown', (e) => {
        const s = e.target.closest('.stone'); if (!s) return;
        picked = s; start = stagePoint(e, board); s.classList.add('picked'); sfx.tap();
        if (avi) avi.pose('forceL');
      });
      const solved = new Promise((res) => {
        const up = (e) => {
          if (!picked) return;
          const p = stagePoint(e, board), dx = p.x - start.x, dy = p.y - start.y;
          const s = picked; picked = null; s.classList.remove('picked');
          if (avi) { const a = avi; setTimeout(() => a.relax(), 500); }
          if (Math.hypot(dx, dy) < 25) return;
          const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
          const r = move(grid, Number(s.dataset.y), Number(s.dataset.x), dir, cfg.set === 'drift' ? 'slide' : 'step');
          if (!r) { sfx.bad(); s.classList.add('nudge'); setTimeout(() => s.classList.remove('nudge'), 300); return; }
          history.push(grid); grid = r.grid; moves++;
          sfx.whoosh();
          s.style.left = r.to[1] * cell + 'px'; s.style.top = r.to[0] * cell + 'px';
          setTimeout(() => {
            draw();
            if (grid[r.to[0]][r.to[1]] === 'F') sfx.block();
            if (pathExists(grid)) { window.removeEventListener('pointerup', up); res(); }
          }, 260);
        };
        window.addEventListener('pointerup', up);
        undo.onclick = () => { if (!history.length) return; grid = history.pop(); moves = Math.max(0, moves - 1); sfx.tap(); draw(); };
        reset.onclick = () => { grid = parse(L.map); history.length = 0; moves = 0; sfx.tap(); draw(); };
      });
      await solved;
      // the walker crosses
      const walker = board.querySelector('.walker');
      if (walker) { walker.classList.add('cheer'); }
      if (avi) avi.cheer();
      sfx.good();
      g.say(moves <= L.par ? 'Perfect! The fewest moves possible!' : 'You made a path!');
      await wait(1600);
    }
    return g.finish(true, cfg.winText(dark));
  });
}

blocks('bridge_stones', {
  set: 'ground',
  title: (d) => d ? 'Pillar Pull' : 'Bridge of Stones',
  how: (d, v) => d ? 'Pull the stone pillars into the lava to make stepping stones. Swipe a pillar to move it one square.' : 'Lift the fallen stones into the gaps to fix the bridge. Swipe a stone to move it one square.',
  winText: (d) => d ? 'A path of pillars stands in the lava. Morvane almost smiles.' : 'The bridge is whole again. Master Oren claps slowly, then trips over Tibbo.'
});
blocks('drifting_gate', {
  set: 'drift',
  verb: () => 'push',
  title: () => 'The Drifting Gate',
  how: () => 'Inside the asteroid there is almost no gravity! Swipe a floating block and it drifts until it hits something, or drops into a gap and fills it.',
  winText: () => 'The great stone gate rumbles open.'
});
