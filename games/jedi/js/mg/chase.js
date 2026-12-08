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
    how: target + '! Swipe left or right to change lanes and dodge carts. Tap to Force-jump over low crates. At each fork in the road, pick a path quickly.',
    side: ctx.side
  });
  const road = el('div', 'chase');
  road.innerHTML = '<div class="chase-sky"></div><div class="chase-stalls"></div><div class="chase-road"><div class="lane-line l1"></div><div class="lane-line l2"></div></div>' +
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

  // obstacle art (J-75): jump the low ones, dodge the tall ones
  const OBST = [[art('jedi_prop_cart', '🛒'), 'cart', false], [art('jedi_prop_crates', '📦'), 'crate', true], [art('jedi_prop_awning', '⛺'), 'awning', false], [art('jedi_prop_dunebeast', '🦎'), 'lizard', true]];
  const obstacles = [];
  const spawn = () => {
    const [ic, name, low] = OBST[Math.floor(Math.random() * OBST.length)];
    const l = Math.floor(Math.random() * 3);
    const o = el('div', 'chase-obst' + (low ? ' low' : ''), ic); o.dataset.lane = l; o.dataset.low = low ? '1' : ''; o.style.visibility = 'hidden';
    road.appendChild(o); obstacles.push({ el: o, lane: l, low, y: 0 });
  };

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
  let racing = false, practicing = false, last = performance.now(), nextSpawn = 0, timeUp = false, elapsed = 0, finished = null;
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!paused && (racing || practicing)) {
      if (racing) { elapsed += dt; progress += dt * 2.1; } // about 48 seconds with no crashes; the clock stops at forks
      nextSpawn -= dt;
      if (racing && nextSpawn <= 0) { spawn(); nextSpawn = 0.9 + Math.random() * 0.6 - Math.min(0.35, elapsed / 120); }
    }
    if (!paused) for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i]; o.y += dt * 380;
      o.el.style.left = (540 + (LANE_X[o.lane] - 540) * (0.3 + 0.7 * Math.min(1, o.y / 400)) - 36) + 'px'; // lanes meet in the distance
      o.el.style.top = (120 + o.y) + 'px'; o.el.style.transform = 'scale(' + (0.5 + o.y / 700) + ')'; o.el.style.visibility = 'visible';
      if (o.y > 360 && o.y < 420 && !o.hit && o.lane === lane && !(o.low && jumping)) {
        o.hit = true; if (racing) { hits++; progress = Math.max(0, progress - 4); } sfx.bad(); road.classList.add('crash'); setTimeout(() => road.classList.remove('crash'), 300);
      }
      if (o.y > 560) { o.el.remove(); obstacles.splice(i, 1); }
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
  for (let i = 0; i < 3; i++) { spawn(); await wait(1300); }
  await wait(1600);
  practicing = false;
  await g.message('Ready?', 'Reach the docking bay within 60 seconds. Each crash slows you down.', 'Run!');
  await new Promise((resolve) => { finished = resolve; racing = true; });
  done = true;
  window.removeEventListener('keydown', keys);
  obstacles.forEach((o) => o.el.remove());
  return g.finish(!timeUp, 'You made it to the docking bay!', dark ? 'Sera is right behind you!' : 'Kael is getting away!');
});
