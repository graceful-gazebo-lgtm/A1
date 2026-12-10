// Market chase (decision 42): auto-run through the market, swipe between 3 lanes, tap to Force-jump,
// and at 3 timed forks pick a path within 6 seconds (one is a shortcut, one passes Gub's soup cart).
import { register } from '../minigames.js';
import { shell, wait, el, stagePoint } from './shell.js';
import { sfx } from '../sfx.js';

// An art image with a text fallback if the file is missing
const art = (name, fallback) => '<img class="ch-art" src="assets/final/' + name + '.webp" alt="" draggable="false" onerror="this.replaceWith(\'' + fallback + '\')">';

register('market_chase', async (host, ctx) => {
  const dark = ctx.side === 'dark';
  const vars = ctx.vars || {};
  const target = dark ? 'Escape Sera and reach the docking bay' : 'Catch Kael at the docking bay';
  const g = shell(host, {
    title: 'The Market Chase',
    how: target + '! Swipe left or right to change lanes and dodge carts and stalls. When crates or a dune lizard block the WHOLE road, tap Jump (or tap the road) to Force-jump over them. At each fork in the road, pick a path quickly.',
    side: ctx.side
  });
  const road = el('div', 'chase');
  road.innerHTML = '<div class="chase-sky"></div><div class="chase-stalls"></div><div class="chase-ground"><div class="plane"></div></div><div class="chase-haze"></div>' +
    '<div class="chase-runner">' + art(dark ? 'jedi_char_avidark_pose_walk' : 'jedi_char_avi_pose_walk', '🏃') + '</div><div class="chase-quarry">' + art(dark ? 'jedi_char_sera_pose_walk' : 'jedi_char_kael_pose_walk', dark ? '👧' : '👦') + '</div>' +
    '<div class="chase-bar"><div></div><span>' + (dark ? 'Docking bay' : 'Docking bay') + '</span></div><div class="chase-fork" hidden></div>';
  g.area.appendChild(road);
  const runner = road.querySelector('.chase-runner'), bar = road.querySelector('.chase-bar div'), fork = road.querySelector('.chase-fork');
  let lane = 1, jumping = false, progress = 0, hits = 0;
  const LANE_X = [300, 540, 780];
  const placeRunner = () => { runner.style.left = (LANE_X[lane] - 40) + 'px'; };
  placeRunner();
  let sp = null;
  road.addEventListener('pointerdown', (e) => { sp = stagePoint(e, road); });
  road.addEventListener('pointerup', (e) => {
    if (!sp || !fork.hidden) { sp = null; return; }
    const p = stagePoint(e, road), dx = p.x - sp.x, dy = p.y - sp.y; sp = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { lane = Math.max(0, Math.min(2, lane + (dx > 0 ? 1 : -1))); placeRunner(); sfx.tap(); }
    else if (Math.hypot(dx, dy) < 30 || dy < -40) jump();
  });
  const keys = (e) => { if (e.key === 'ArrowLeft') { lane = Math.max(0, lane - 1); placeRunner(); } if (e.key === 'ArrowRight') { lane = Math.min(2, lane + 1); placeRunner(); } if (e.key === ' ' || e.key === 'ArrowUp') jump(); };
  window.addEventListener('keydown', keys);
  // a jump button too (tapping the road still works)
  const jb = el('button', 'btn chase-jump', art('jedi_icon_jump', '⤒') + '<span>Jump</span>');
  jb.addEventListener('pointerdown', (e) => { e.stopPropagation(); jump(); }); jb.addEventListener('pointerup', (e) => e.stopPropagation());
  road.appendChild(jb);
  function jump() { if (jumping) return; jumping = true; runner.classList.add('jump'); sfx.whoosh(); setTimeout(() => { jumping = false; runner.classList.remove('jump'); }, 650); }

  // Perspective: things at distance z (1 = where Avi runs) are drawn at y = HZ + 380 / z, shrinking with distance.
  const HZ = 200, VX = 540;
  const proj = (laneW, z) => ({ x: VX + laneW * 240 / z, y: HZ + 380 / z, s: 1 / z });
  // obstacle art (J-75): tall ones (dodge to another lane), low ones (jump). Some rows block every lane.
  const TALL = [[art('jedi_prop_cart', '🛒'), 'cart'], [art('jedi_prop_awning', '⛺'), 'awning']];
  const LOW = [[art('jedi_prop_crates', '📦'), 'crate'], [art('jedi_prop_dunebeast', '🦎'), 'lizard']];
  const PATTERNS = [
    ['T', '', ''], ['', 'T', ''], ['', '', 'T'],          // one tall: change lanes
    ['T', 'T', ''], ['', 'T', 'T'], ['T', '', 'T'],      // two tall: find the open lane
    ['L', 'L', 'L'], ['L', 'L', 'L'],                    // the whole road blocked low: jump!
    ['L', 'T', 'L'], ['T', 'L', 'L'], ['L', 'L', 'T']    // mixed: jump, or move AND jump
  ];
  const obstacles = [], dashes = [];
  const spawn = (pat) => {
    const P = pat || PATTERNS[Math.floor(Math.random() * PATTERNS.length)];
    const low = P.every((c) => c === 'L') ? LOW[Math.floor(Math.random() * LOW.length)] : null; // a full row uses one kind
    P.forEach((c, l) => {
      if (!c) return;
      const [ic] = c === 'T' ? TALL[Math.floor(Math.random() * TALL.length)] : (low || LOW[Math.floor(Math.random() * LOW.length)]);
      const o = el('div', 'chase-obst' + (c === 'L' ? ' low' : ''), ic); o.style.visibility = 'hidden';
      o.dataset.lane = l; o.dataset.low = c === 'L' ? '1' : '';
      road.appendChild(o); obstacles.push({ el: o, lane: l, low: c === 'L', z: 12 });
    });
  };
  const spawnDash = (z) => { for (const lw of [-0.5, 0.5]) { const d = el('div', 'chase-dash'); road.appendChild(d); dashes.push({ el: d, lw, z }); } };
  for (let z = 1; z < 12; z += 1.2) spawnDash(z);
  // market stalls lining both sides of the street (scenery, never in the way)
  const DECOR = ['jedi_prop_soupcart', 'jedi_prop_awning', 'jedi_prop_soupcart'];
  const decor = [];
  const spawnDecor = (z) => { for (const side of [-1, 1]) { const d = el('div', 'chase-decor', art(DECOR[Math.floor(Math.random() * DECOR.length)], '')); if (side > 0) d.classList.add('flip'); road.appendChild(d); decor.push({ el: d, lw: side * (3.3 + Math.random() * 0.6), z }); } };
  for (let z = 1.5; z < 12; z += 1.6) spawnDecor(z);
  let decorGap = 0;

  // Forks happen at 25%, 50% and 75% of the way.
  const forks = [
    { at: 25, opts: [['Spice alley (shortcut)', 12], ['Main street', 0]] },
    { at: 50, opts: [["Past Gub's soup cart", vars.gub_helped ? 10 : -4], ['Over the rooftops', 4]] },
    { at: 75, opts: [['Under the big awnings', 0], ['Through the dune lizard pen', 10]] }
  ];
  let forkIdx = 0, paused = false;
  const doFork = (F) => new Promise((res) => {
    paused = true; fork.hidden = false; fork.innerHTML = '<p>A fork in the road! Pick a path!</p><div class="fork-t"><div></div></div>';
    const opts = el('div', 'fork-opts'); fork.appendChild(opts);
    let done = false;
    const pick = (bonus, label) => {
      if (done) return; done = true; fork.hidden = true; paused = false;
      progress = Math.max(0, progress + bonus); sfx.good();
      if (/Gub/.test(label)) g.say(vars.gub_helped ? 'Gub waves you through with a soup ladle! A shortcut!' : 'Gub is still mopping up soup. You slip and slow down!');
      else if (bonus > 0) g.say('A shortcut!'); res();
    };
    F.opts.forEach(([label, bonus]) => { const b = el('button', 'btn', label); b.addEventListener('click', () => pick(bonus, label)); opts.appendChild(b); });
    fork.querySelector('.fork-t div').style.animation = 'forkT 6s linear forwards';
    setTimeout(() => pick(0, ''), 6000);
  });

  // One animation loop for both the practice run and the real race.
  let racing = false, practicing = false, last = performance.now(), nextSpawn = 0, timeUp = false, elapsed = 0, finished = null, scroll = 0, dashGap = 0;
  const plane = road.querySelector('.plane');
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!paused && (racing || practicing)) {
      if (racing) { elapsed += dt; progress += dt * 2.1; } // about 48 seconds with no crashes; the clock stops at forks
      nextSpawn -= dt;
      if (racing && nextSpawn <= 0) { spawn(); nextSpawn = 1.15 + Math.random() * 0.5 - Math.min(0.35, elapsed / 120); }
    }
    const speed = (racing || practicing) && !paused ? 7 : 0; // world units per second
    scroll += speed * dt; plane.style.backgroundPositionY = (scroll * 120) + 'px';
    dashGap += speed * dt; if (dashGap >= 1.2) { dashGap -= 1.2; spawnDash(12); }
    decorGap += speed * dt; if (decorGap >= 1.6) { decorGap -= 1.6; spawnDecor(12); }
    for (let i = decor.length - 1; i >= 0; i--) {
      const d = decor[i]; d.z -= speed * dt;
      if (d.z < 0.5) { d.el.remove(); decor.splice(i, 1); continue; }
      const p = proj(d.lw, d.z);
      d.el.style.left = (p.x - 80) + 'px'; d.el.style.top = (p.y - 150) + 'px'; d.el.style.transform = 'scale(' + (p.s * 1.4) + ')' + (d.lw > 0 ? ' scaleX(-1)' : ''); d.el.style.zIndex = Math.round(100 - d.z * 5);
      d.el.style.opacity = Math.min(1, (12 - d.z) / 1.5);
    }
    for (let i = dashes.length - 1; i >= 0; i--) {
      const d = dashes[i]; d.z -= speed * dt;
      if (d.z < 0.55) { d.el.remove(); dashes.splice(i, 1); continue; }
      const p = proj(d.lw, d.z), p2 = proj(d.lw, d.z + 0.45);
      d.el.style.left = p.x + 'px'; d.el.style.top = p2.y + 'px'; d.el.style.height = Math.max(2, p.y - p2.y) + 'px'; d.el.style.width = Math.max(2, 10 * p.s) + 'px';
      d.el.style.transform = 'translateX(-50%) skewX(' + (-Math.atan2(p.x - p2.x, p.y - p2.y) * 180 / Math.PI) + 'deg)';
    }
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i]; const z0 = o.z; o.z -= speed * dt;
      const p = proj(o.lane - 1, Math.max(0.3, o.z));
      o.el.style.left = (p.x - 42) + 'px'; o.el.style.top = (p.y - 84) + 'px'; o.el.style.transform = 'scale(' + Math.min(1.6, p.s * 1.25) + ')'; o.el.style.zIndex = Math.round(100 - o.z * 5); o.el.style.visibility = 'visible';
      o.el.style.opacity = Math.min(1, (12 - o.z) / 1.5); o.el.dataset.z = o.z.toFixed(2);
      if (z0 > 1 && o.z <= 1 && !o.hit && o.lane === lane && !(o.low && jumping)) {
        o.hit = true; if (racing) { hits++; progress = Math.max(0, progress - 4); } sfx.bad(); road.classList.add('crash'); setTimeout(() => road.classList.remove('crash'), 300);
      }
      if (o.z < 0.45) { o.el.remove(); obstacles.splice(i, 1); }
    }
    bar.style.width = Math.min(100, progress) + '%';
    if (racing) {
      g.status(Math.max(0, Math.ceil(60 - elapsed)) + 's left · Crashes: ' + hits);
      if (forkIdx < forks.length && progress >= forks[forkIdx].at && !paused) doFork(forks[forkIdx++]);
      if (progress >= 100) { racing = false; finished(); }
      else if (elapsed >= 60) { racing = false; timeUp = true; finished(); }
    }
    if (!done) requestAnimationFrame(frame);
  };
  let done = false;
  requestAnimationFrame(frame);

  await g.ready('Practice');
  g.status('Practice: swipe to dodge, tap to jump');
  practicing = true;
  g.say('Carts and stalls are tall: swipe to another lane.'); spawn(['', 'T', '']); await wait(2200);
  g.say('Two lanes blocked? Find the open one!'); spawn(['T', '', 'T']); await wait(2200);
  g.say('Crates across the WHOLE road: tap Jump!'); spawn(['L', 'L', 'L']); await wait(2200);
  await wait(1600);
  practicing = false;
  await g.message('Ready?', 'Reach the docking bay within 60 seconds. Each crash slows you down.', 'Run!');
  await new Promise((resolve) => { finished = resolve; racing = true; });
  done = true;
  window.removeEventListener('keydown', keys);
  obstacles.forEach((o) => o.el.remove()); dashes.forEach((d) => d.el.remove()); decor.forEach((d) => d.el.remove());
  return g.finish(!timeUp, 'You made it to the docking bay!', dark ? 'Sera is right behind you!' : 'Kael is getting away!');
});
