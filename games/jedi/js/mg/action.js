// Action trials: Catch the Scrap (prologue) and Saber Drills (rhythm saber engine).
import { register } from '../minigames.js';
import { shell, wait, el, stagePoint } from './shell.js';
import { sfx } from '../sfx.js';
import { createJediAvi } from '../avi3d.js';

// ---------- Catch the Scrap: tap falling tools to stop them with the Force ----------
register('catch_scrap', async (host, ctx) => {
  const g = shell(host, { title: 'Catch the Scrap', how: 'Tools are falling! Tap each one to stop it in midair with the Force. Catch 7 of 10.', side: ctx.side });
  g.area.classList.add('scrap-area');
  const kid = el('img', 'scrap-kid'); kid.src = 'assets/final/jedi_char_avikid_pose_reach.webp'; kid.alt = ''; kid.onerror = () => kid.remove();
  g.area.appendChild(kid);
  let kidT = 0;
  const kidCatch = () => { kid.src = 'assets/final/jedi_char_avikid_pose_catch.webp'; clearTimeout(kidT); kidT = setTimeout(() => { kid.src = 'assets/final/jedi_char_avikid_pose_reach.webp'; }, 700); };
  await g.ready();
  const ICONS = ['🔧', '🔩', '⚙️', '🪛', '🔋', '🛞', '🧰', '🔧', '⚙️', '🔩'];
  let caught = 0, missed = 0, done = 0;
  g.status('Caught 0 of 10');
  await new Promise((resolve) => {
    ICONS.forEach((ic, i) => setTimeout(() => {
      const it = el('button', 'scrap', ic);
      const x = 80 + Math.random() * 980; it.style.left = x + 'px';
      const dur = 3400 - i * 120;
      it.style.animationDuration = dur + 'ms';
      g.area.appendChild(it);
      let over = false;
      const end = (got) => {
        if (over) return; over = true; done++;
        if (got) { caught++; sfx.good(); kidCatch(); it.classList.add('held'); it.style.top = getComputedStyle(it).top; it.style.animation = 'none'; setTimeout(() => it.remove(), 700); }
        else { missed++; sfx.bad(); it.remove(); }
        g.status('Caught ' + caught + ' of 10');
        if (done === ICONS.length) resolve();
      };
      it.addEventListener('pointerdown', () => end(true));
      it.addEventListener('animationend', () => end(false));
    }, i * 1100));
  });
  await wait(500);
  return g.finish(caught >= 7, 'You caught ' + caught + ' tools without touching them!', 'You caught ' + caught + '. The Force is still waking up in you.');
});

// ---------- Saber Drills: block zaps from 3 directions ----------
const DIRS = ['left', 'up', 'right'];
function drills(id, opts) {
  register(id, async (host, ctx) => {
    const dark = ctx.side === 'dark';
    const g = shell(host, {
      title: opts.title || 'Saber Drills',
      how: opts.how || ('A ' + (dark ? 'saber drone' : 'training remote') + ' will zap you from the left, the top or the right. It glows on that side first. Swipe that way, or tap that side, to block.'),
      side: ctx.side
    });
    const ring = el('div', 'drill-ring');
    ring.innerHTML = '<div class="drill-avi"><div class="drill-saber"></div></div>' +
      DIRS.map((d) => '<div class="drill-src ' + d + '"><div class="bot"><img class="bot-img" src="assets/final/jedi_enemy_' + (dark ? 'drone' : 'remote') + '.webp" alt="" onerror="this.replaceWith(\'' + (dark ? '◉' : '◎') + '\')"></div></div><button class="drill-pad ' + d + '" data-d="' + d + '"></button>').join('');
    g.area.appendChild(ring);
    const saber = ring.querySelector('.drill-saber');
    const blade = (window.Hub && Hub.saber && Hub.saber() && Hub.saber().blade) || (dark ? 'red' : 'blue');
    saber.dataset.blade = blade;
    // 3D Avi from behind (falls back to the 2D shape if the model can't load)
    const cv = el('canvas', 'drill-3d'); ring.appendChild(cv);
    let avi = null;
    createJediAvi(cv, { view: 'back', saber: true, side: ctx.side, blade }).then((a) => {
      if (!a || !cv.isConnected) { cv.remove(); return; }
      avi = a; ring.classList.add('has3d');
    });
    let relaxT = 0;

    let pending = null; // { dir, deadline, resolve }
    const block = (d) => {
      saber.className = 'drill-saber ' + d;
      if (avi) { avi.pose(d); clearTimeout(relaxT); relaxT = setTimeout(() => avi && avi.pose('guard'), 450); }
      if (pending && pending.dir === d) { const p = pending; pending = null; p.resolve(true); }
      else sfx.whoosh();
    };
    ring.querySelectorAll('.drill-pad').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); block(b.dataset.d); }));
    let sx = 0, sy = 0;
    ring.addEventListener('pointerdown', (e) => { const p = stagePoint(e, g.area); sx = p.x; sy = p.y; });
    ring.addEventListener('pointerup', (e) => {
      const p = stagePoint(e, g.area), dx = p.x - sx, dy = p.y - sy;
      if (Math.hypot(dx, dy) < 40) return;
      block(Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : 'up');
    });
    const keys = (e) => { const m = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right' }[e.key]; if (m) block(m); };
    window.addEventListener('keydown', keys);

    const zap = (dir, warn, window_) => new Promise((resolve) => {
      const src = ring.querySelector('.drill-src.' + dir);
      src.classList.add('glow'); sfx.tap();
      setTimeout(() => {
        src.classList.remove('glow'); src.classList.add('fire'); sfx.zap();
        let settled = false;
        pending = { dir, resolve: (ok) => { if (settled) return; settled = true; finish(ok); } };
        const finish = (ok) => {
          src.classList.remove('fire');
          if (ok) { sfx.block(); ring.classList.add('hit-ok'); } else { sfx.bad(); ring.classList.add('hit-bad'); if (avi) avi.hit(false); }
          setTimeout(() => ring.classList.remove('hit-ok', 'hit-bad'), 250);
          resolve(ok);
        };
        setTimeout(() => { if (!settled) { settled = true; pending = null; finish(false); } }, window_);
      }, warn);
    });

    const baseRounds = opts.rounds || [
      { n: 5, warn: 1100, win: 900, gap: 700 }, { n: 5, warn: 900, win: 800, gap: 550 }, { n: 5, warn: 750, win: 700, gap: 450 }
    ];
    // Trial Hall hard mode: shorter warnings and windows
    const rounds = ctx.hard ? baseRounds.map((r) => ({ n: r.n, warn: r.warn * 0.75, win: r.win * 0.8, gap: r.gap * 0.8 })) : baseRounds;
    const total = rounds.reduce((a, r) => a + r.n, 0);
    // practice: 3 slow zaps that don't count
    await g.ready('Practice');
    g.status('Practice');
    for (const d of ['left', 'right', 'up']) { await zap(d, 1400, 1400); await wait(500); }
    await g.message('Ready?', 'Now for real. Block ' + Math.ceil(total * 0.7) + ' of ' + total + ' zaps.', 'Start');
    let blocked = 0, n = 0;
    for (const r of rounds) {
      for (let i = 0; i < r.n; i++) {
        const d = DIRS[Math.floor(Math.random() * 3)];
        if (await zap(d, r.warn, r.win)) blocked++;
        n++; g.status('Blocked ' + blocked + ' of ' + n);
        await wait(r.gap);
      }
    }
    window.removeEventListener('keydown', keys);
    if (avi && blocked >= Math.ceil(total * 0.7)) { avi.cheer(); await wait(1200); }
    return g.finish(blocked >= Math.ceil(total * 0.7), 'You blocked ' + blocked + ' of ' + total + ' zaps!', 'You blocked ' + blocked + ' of ' + total + '. Keep practicing.');
  });
}
drills('saber_drills', {});
drills('blaster_deflect', { title: 'Deflect the Bolts', how: 'Training droids fire bolts at you. Watch which side glows, then swipe or tap that way to deflect.', rounds: [{ n: 6, warn: 850, win: 750, gap: 450 }, { n: 6, warn: 700, win: 650, gap: 380 }] });
