// Starship battle (decision 35 A, cockpit view): tap enemy fighters to fire stun bolts, shield the convoy,
// then the rival's ship with 3 weak spots to hit in order. Dark side ends with a tractor-beam timing game.
import { register } from '../minigames.js';
import { shell, wait, el, stagePoint } from './shell.js';
import { sfx, tone, sweep } from '../sfx.js';

register('starship', async (host, ctx) => {
  const dark = ctx.side === 'dark';
  const g = shell(host, {
    title: 'The Convoy Battle',
    how: dark ? 'Fly with the TIE squadron! Tap Rebel fighters to stun them. Use your shield when bolts fly at you. Then disable the boss ship by hitting its 3 weak spots in order.'
      : 'Protect the convoy! Tap enemy fighters to stun them. Press Shield to cover the convoy when they fire. Then stop the rival ship by hitting its 3 weak spots in order.',
    side: ctx.side
  });
  const sky = el('div', 'space ' + (dark ? 'dark' : 'light'));
  sky.innerHTML = '<div class="stars"></div><div class="planet"></div><div class="cockpit"></div><div class="xhair"></div>' +
    '<div class="sp-hud"><span class="lbl">' + (dark ? 'Your ship' : 'Convoy') + '</span><div class="hp"><div></div></div><span class="wave"></span></div>' +
    '<button class="btn sp-shield">Shield</button>';
  g.area.appendChild(sky);
  const xhair = sky.querySelector('.xhair'), hpFill = sky.querySelector('.hp div'), shieldBtn = sky.querySelector('.sp-shield'), waveEl = sky.querySelector('.wave');
  let hp = 100, shieldOn = false, shieldReady = true;
  const drawHp = () => { hpFill.style.width = hp + '%'; hpFill.style.background = hp > 50 ? '#5cff8a' : hp > 25 ? '#ffe14d' : '#ff5c5c'; };
  drawHp();
  sky.addEventListener('pointermove', (e) => { const p = stagePoint(e, sky); xhair.style.left = p.x + 'px'; xhair.style.top = p.y + 'px'; });
  shieldBtn.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); if (!shieldReady) return;
    shieldOn = true; shieldReady = false; sky.classList.add('shielded'); shieldBtn.disabled = true; tone(220, 0.4, 'sine', 0.12);
    setTimeout(() => { shieldOn = false; sky.classList.remove('shielded'); }, 3000);
    setTimeout(() => { shieldReady = true; shieldBtn.disabled = false; }, 7000);
  });
  const fireBolt = (x, y) => { const b = el('div', 'sp-bolt'); b.style.left = x + 'px'; b.style.top = y + 'px'; sky.appendChild(b); sweep(1200, 400, 0.12, 'square', 0.05); setTimeout(() => b.remove(), 260); };
  sky.addEventListener('pointerdown', (e) => { const p = stagePoint(e, sky); xhair.style.left = p.x + 'px'; xhair.style.top = p.y + 'px'; fireBolt(p.x, p.y); });

  const enemyIcon = dark ? '✈︎' : '⧓';
  // Ship art (J-74): fighters, the boss ship and the cargo pod. Text icons stay if a file is missing.
  const ENEMY_ART = dark ? ['jedi_ship_avi_light', 'jedi_ship_rival_sera'] : ['jedi_ship_enemy_a', 'jedi_ship_enemy_b'];
  const shipImg = (name, cls) => '<img class="' + cls + '" src="assets/final/' + name + '.webp" alt="" draggable="false" onerror="this.remove()">';
  let spawnCount = 0;
  if (!dark) sky.insertAdjacentHTML('beforeend', shipImg('jedi_ship_convoy', 'sp-convoy'));
  const runWave = (n, speed) => new Promise((resolve) => {
    let left = n, spawned = 0;
    const spawnOne = () => {
      if (spawned >= n) return; spawned++;
      const f = el('button', 'sp-enemy has-img', shipImg(ENEMY_ART[spawnCount++ % 2], 'sp-ship') + '<span class="sp-icon">' + enemyIcon + '</span>');
      const y0 = 60 + Math.random() * 260, dir = Math.random() < 0.5 ? 1 : -1;
      let t = 0, x = dir > 0 ? -60 : 1140, alive = true, fireIn = 2 + Math.random() * 2.5;
      sky.appendChild(f);
      const kill = (e) => { if (e) e.stopPropagation(); if (!alive) return; alive = false; fireBolt(x + 30, y0 + 30); f.classList.add('boom'); sfx.good(); setTimeout(() => f.remove(), 400); left--; if (!left) resolve(); else if (spawned < n) setTimeout(spawnOne, 500); };
      f.addEventListener('pointerdown', kill);
      let last = performance.now();
      const step = (now) => {
        if (!alive) return;
        const dt = Math.min(0.1, (now - last) / 1000); last = now; t += dt;
        x += dir * speed * dt; const y = y0 + Math.sin(t * 2.2) * 50;
        f.style.left = x + 'px'; f.style.top = y + 'px';
        fireIn -= dt;
        if (fireIn <= 0) {
          fireIn = 2.5 + Math.random() * 2;
          f.classList.add('firing'); setTimeout(() => f.classList.remove('firing'), 400);
          setTimeout(() => {
            if (!alive) return;
            if (shieldOn) { tone(900, 0.08, 'triangle', 0.08); }
            else { hp = Math.max(0, hp - 6); drawHp(); sfx.bad(); sky.classList.add('hit'); setTimeout(() => sky.classList.remove('hit'), 200); if (hp <= 0) { alive = false; resolve(); } }
          }, 500);
        }
        if (x < -80 || x > 1160) { x = dir > 0 ? -60 : 1140; } // loops back around
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    spawnOne(); setTimeout(spawnOne, 700); setTimeout(spawnOne, 1400);
  });

  await g.ready('Practice');
  g.status('Practice: tap the fighters');
  await runWave(2, 120); hp = 100; drawHp();
  await g.message('Here they come!', 'Three waves, then the boss ship. Keep the ' + (dark ? 'ship' : 'convoy') + ' safe with your shield.', 'Launch!');
  const waves = [[5, 150], [7, 180], [8, 210]];
  for (let i = 0; i < waves.length && hp > 0; i++) {
    waveEl.textContent = 'Wave ' + (i + 1) + ' of 3'; g.status('Wave ' + (i + 1));
    await runWave(waves[i][0], waves[i][1]);
    await wait(700);
  }
  // Boss: 3 weak spots, in order
  if (hp > 0) {
    waveEl.textContent = 'Boss ship'; g.status('Hit the weak spots: 1, 2, 3!');
    g.say(dark ? 'The freighter has three weak spots. Engines first!' : 'Kael\'s ship! Hit the glowing spots in order!');
    const boss = el('div', 'sp-boss', shipImg(dark ? 'jedi_ship_convoy' : 'jedi_ship_rival_kael', 'sp-boss-img')); sky.appendChild(boss);
    if (boss.querySelector('img')) boss.classList.add('has-img');
    const spots = [[90, 70], [250, 40], [410, 70]].map(([x, y], i) => { const s = el('button', 'sp-spot', String(i + 1)); s.style.left = x + 'px'; s.style.top = y + 'px'; boss.appendChild(s); return s; });
    let k = 0;
    await new Promise((resolve) => {
      const bossFire = setInterval(() => {
        if (shieldOn) return; hp = Math.max(0, hp - 5); drawHp(); sfx.bad();
        if (hp <= 0) { clearInterval(bossFire); resolve(); }
      }, 2600);
      spots.forEach((s, i) => s.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (i !== k) { sfx.bad(); s.classList.add('nope'); setTimeout(() => s.classList.remove('nope'), 300); return; }
        k++; s.classList.add('done'); sfx.good(); fireBolt(boss.offsetLeft + s.offsetLeft + 30, boss.offsetTop + s.offsetTop + 30);
        if (k === 3) { clearInterval(bossFire); boss.classList.add('beaten'); setTimeout(resolve, 900); }
      }));
    });
  }
  let win = hp > 0;
  // Dark side: tractor beam timing game
  if (win && dark) {
    await g.message('Tractor beam!', 'Hold the button to pull the cargo pod in. Let go when the red warning flashes, so debris does not hit the beam!', 'Ready');
    const box = el('div', 'tractor', '<div class="pod"><img src="assets/final/jedi_ship_cargopod.webp" alt="" onerror="this.replaceWith(\'📦\')"></div><div class="beam"></div><div class="warn">DEBRIS!</div><button class="btn primary">Hold to pull</button>');
    sky.appendChild(box);
    const pod = box.querySelector('.pod'), warn = box.querySelector('.warn'), btn = box.querySelector('button');
    let pos = 0, holding = false, danger = false, strikes = 0, dangerAt = 0;
    btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); holding = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((t) => btn.addEventListener(t, () => { holding = false; }));
    await new Promise((resolve) => {
      let last = performance.now(), nextDanger = 1.5;
      const step = (now) => {
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        nextDanger -= dt;
        if (nextDanger <= 0 && !danger) { danger = true; dangerAt = now; warn.classList.add('on'); tone(300, 0.2, 'square', 0.08); setTimeout(() => { danger = false; warn.classList.remove('on'); }, 1200); nextDanger = 2 + Math.random() * 1.5; }
        if (holding) { if (danger && now - dangerAt > 400) { strikes++; holding = false; sfx.bad(); pos = Math.max(0, pos - 15); } else if (!danger) pos += dt * 16; }
        box.classList.toggle('pulling', holding);
        pod.style.left = (900 - pos * 7) + 'px';
        if (pos >= 100) return resolve();
        if (strikes >= 4) { win = false; return resolve(); }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }
  return g.finish(win, dark ? 'The cargo pod is yours. Morvane will be thrilled.' : 'The convoy is safe!', dark ? 'The convoy slips away into the clouds!' : 'The convoy is in trouble!');
});

// ---------- Squad skirmishes (decision 40 C): push crystal sentinels into the chasms ----------
// Map: '#' wall, '.' floor, '~' chasm, 'A' Avi, 's' sentinel. Each push slides a sentinel until it hits something
// or drops into a chasm. After each push, every sentinel steps one square toward Avi (never into a chasm).
// A sentinel that reaches Avi costs a heart and bounces back.
export const SKIRMISH = {
  sentinels_1: { par: 3, map: ['#########', '#..s....#', '#.~~~~~.#', '#s.....s#', '#...A...#', '#########'] },
  sentinels_2: { par: 4, map: ['##########', '#s..~..s.#', '#...~....#', '#.~~...~.#', '#s...A..s#', '##########'] }
};
const D4 = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
export function skParse(map) {
  const grid = map.map((r) => r.replace(/[As]/g, '.').split('')); let avi = null; const sents = [];
  map.forEach((r, y) => r.split('').forEach((c, x) => { if (c === 'A') avi = [y, x]; if (c === 's') sents.push([y, x]); }));
  return { grid, avi, sents };
}
const occupied = (st, y, x, skip) => st.sents.some((s, i) => i !== skip && s && s[0] === y && s[1] === x);
export function skPush(st, i, dir) {
  const [dy, dx] = D4[dir]; let [y, x] = st.sents[i]; let fell = false, moved = false;
  for (;;) {
    const ny = y + dy, nx = x + dx, c = st.grid[ny] && st.grid[ny][nx];
    if (c === '~') { fell = true; moved = true; break; }
    if (c !== '.' || occupied(st, ny, nx, i) || (st.avi[0] === ny && st.avi[1] === nx)) break;
    y = ny; x = nx; moved = true;
  }
  if (!moved) return null;
  const n = { grid: st.grid, avi: st.avi, sents: st.sents.slice(), hearts: st.hearts };
  n.sents[i] = fell ? null : [y, x];
  return n;
}
export function skStep(st, frozen) {
  const n = { grid: st.grid, avi: st.avi, sents: st.sents.slice(), hearts: st.hearts };
  n.sents.forEach((s, i) => {
    if (!s || i === frozen) return;
    const [y, x] = s, dy = Math.sign(st.avi[0] - y), dx = Math.sign(st.avi[1] - x);
    const tries = Math.abs(st.avi[0] - y) >= Math.abs(st.avi[1] - x) ? [[dy, 0], [0, dx]] : [[0, dx], [dy, 0]];
    for (const [ty, tx] of tries) {
      if (!ty && !tx) continue;
      const ny = y + ty, nx = x + tx;
      if (ny === st.avi[0] && nx === st.avi[1]) { n.hearts--; break; } // bumps Avi, stays put
      if (st.grid[ny][nx] === '.' && !occupied(n, ny, nx, i)) { n.sents[i] = [ny, nx]; break; }
    }
  });
  return n;
}
export function skNext(st, i) { // the square a sentinel will step to next (for its arrow)
  const s = st.sents[i]; if (!s) return null;
  const t = skStep({ grid: st.grid, avi: st.avi, sents: st.sents.map((x, j) => (j === i ? x : null)), hearts: 9 }, -1);
  return t.sents[i];
}

function skirmish(id) {
  register(id, async (host, ctx) => {
    const dark = ctx.side === 'dark';
    const L = SKIRMISH[id];
    const g = shell(host, {
      title: id === 'sentinels_1' ? 'Crystal Sentinels' : 'The Sentinel Squad',
      how: 'Crystal sentinels are marching toward you! Swipe a sentinel to Force-push it: it slides until it hits something, or falls into a glowing chasm. After each push, every sentinel takes one step (the arrow shows where). Topple them all!',
      side: ctx.side
    });
    let st = Object.assign(skParse(L.map), { hearts: 3 });
    const history = []; let pushes = 0, helpUsed = false, frozen = -1;
    const H = st.grid.length, W = st.grid[0].length, cell = Math.min(96, Math.floor(900 / W), Math.floor(500 / H));
    const board = el('div', 'blk-board drift sk'); board.style.width = W * cell + 'px'; board.style.height = H * cell + 'px'; board.style.setProperty('--cell', cell + 'px');
    const tools = el('div', 'blk-tools');
    const undo = el('button', 'btn', '↶ Undo'), help = el('button', 'btn', dark ? 'Hex: freeze one' : 'Tibbo: lure one'), reset = el('button', 'btn ghost', 'Start again');
    tools.appendChild(undo); tools.appendChild(help); tools.appendChild(reset);
    g.area.appendChild(board); g.area.appendChild(tools);
    const ARROW = { '-1,0': '↑', '1,0': '↓', '0,-1': '←', '0,1': '→' };
    let helpMode = false;
    const draw = () => {
      board.innerHTML = '';
      st.grid.forEach((r, y) => r.forEach((c, x) => { const d = el('div', 'blk c' + ({ '#': 'wall', '.': 'floor', '~': 'gap' }[c])); d.style.left = x * cell + 'px'; d.style.top = y * cell + 'px'; board.appendChild(d); }));
      const a = el('div', 'blk walker', '<img src="assets/final/jedi_char_' + (dark ? 'avidark' : 'avi') + '_bust_determined.webp" alt="" onerror="this.replaceWith(\'🧑\')">'); a.style.left = st.avi[1] * cell + 'px'; a.style.top = st.avi[0] * cell + 'px'; board.appendChild(a);
      st.sents.forEach((s, i) => {
        if (!s) return;
        const kind = ['small', 'big', 'shield'][i % 3]; // sentinel art (J-73): three kinds, same rules
        const b = el('div', 'blk stone sentinel art-' + kind + (i === frozen ? ' frozen' : ''), '<img src="assets/final/jedi_enemy_sentinel_' + kind + '_ready.webp" alt="" draggable="false" onerror="this.replaceWith(\'💎\')">'); b.style.left = s[1] * cell + 'px'; b.style.top = s[0] * cell + 'px'; b.dataset.i = i;
        const nx = skNext(st, i);
        if (nx && i !== frozen) { const arr = el('span', 'sk-arrow', ARROW[(nx[0] - s[0]) + ',' + (nx[1] - s[1])] || ''); b.appendChild(arr); }
        board.appendChild(b);
      });
      g.status('Pushes: ' + pushes + ' (best ' + L.par + ') · ' + '♥'.repeat(Math.max(0, st.hearts)));
      help.disabled = helpUsed;
    };
    draw();
    g.hints(['Look for a sentinel lined up with a chasm. Push it straight at the chasm!', 'Sentinels stop when they bump into each other. Sometimes push the far one first.', 'Use your sidekick button once if a sentinel is about to reach you.']);
    await g.ready();
    help.onclick = () => { if (helpUsed) return; helpMode = true; g.say(dark ? 'Tap a sentinel and I will freeze it for one step. Bzzt.' : 'Chirp! Tap a sentinel and Tibbo will lure it one square toward him!'); };
    undo.onclick = () => { if (!history.length) return; const h = history.pop(); st = h.st; pushes = h.pushes; helpUsed = h.helpUsed; frozen = -1; draw(); };
    reset.onclick = () => { st = Object.assign(skParse(L.map), { hearts: 3 }); history.length = 0; pushes = 0; helpUsed = false; frozen = -1; draw(); };
    const result = await new Promise((resolve) => {
      let sp = null, picked = null;
      board.addEventListener('pointerdown', (e) => { const s = e.target.closest('.sentinel'); if (!s) return; picked = Number(s.dataset.i); sp = stagePoint(e, board); });
      const up = (e) => {
        if (picked == null) return;
        const i = picked; picked = null;
        const p = stagePoint(e, board), dx = p.x - sp.x, dy = p.y - sp.y;
        if (helpMode) { // sidekick power
          helpMode = false; helpUsed = true; history.push({ st, pushes, helpUsed: false });
          if (dark) { frozen = i; g.say('Frozen. You are welcome.'); }
          else { // lure: move it one square away from Avi if possible
            const s = st.sents[i]; const away = [[Math.sign(s[0] - st.avi[0]), 0], [0, Math.sign(s[1] - st.avi[1])]];
            for (const [ay, ax] of away) { if (!ay && !ax) continue; const ny = s[0] + ay, nx = s[1] + ax; if (st.grid[ny][nx] === '.' && !occupied(st, ny, nx, i)) { st = { grid: st.grid, avi: st.avi, sents: st.sents.slice(), hearts: st.hearts }; st.sents[i] = [ny, nx]; break; } }
            sfx.chirp();
          }
          draw(); return;
        }
        if (Math.hypot(dx, dy) < 25) return;
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        const n = skPush(st, i, dir);
        if (!n) { sfx.bad(); return; }
        history.push({ st, pushes, helpUsed }); pushes++;
        const fell = !n.sents[i];
        sfx.whoosh(); if (fell) setTimeout(() => sfx.block(), 200);
        st = n; draw();
        setTimeout(() => {
          if (st.sents.every((s) => !s)) { window.removeEventListener('pointerup', up); return resolve(true); }
          const before = st.hearts;
          st = skStep(st, frozen); frozen = -1;
          if (st.hearts < before) { sfx.bad(); g.say('Ouch! A sentinel bumped you.'); }
          draw();
          if (st.hearts <= 0) { window.removeEventListener('pointerup', up); return resolve(false); }
        }, 380);
      };
      window.addEventListener('pointerup', up);
    });
    return g.finish(result, 'Every sentinel is toppled!', 'The sentinels surround you...');
  });
}
skirmish('sentinels_1');
skirmish('sentinels_2');
