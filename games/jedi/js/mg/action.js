// Action trials: Catch the Scrap (prologue) and Saber Drills (rhythm saber engine).
import { register } from '../minigames.js';
import { shell, wait, el, stagePoint } from './shell.js';
import { sfx } from '../sfx.js';
import { createJediAvi } from '../avi3d.js';
import { createOrb } from '../orb3d.js';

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

// ---------- Saber Drills: a training orb flies around Avi and shoots laser bolts; block them ----------
const DIRS = ['left', 'up', 'right'];
// Where the orb can hover for each direction (inside the 760x560 ring), and where its bolt meets the saber
const SPOTS = {
  left: [[70, 170], [110, 290], [150, 110]],
  up: [[300, 40], [380, 20], [460, 40]],
  right: [[690, 170], [650, 290], [610, 110]]
};
const AIM = { left: [300, 300], up: [380, 190], right: [460, 300] };
function drills(id, opts) {
  register(id, async (host, ctx) => {
    const dark = ctx.side === 'dark';
    const botName = dark ? 'saber drone' : 'training orb';
    const g = shell(host, {
      title: opts.title || 'Saber Drills',
      how: opts.how || ('A ' + botName + ' zooms around you and fires laser bolts. When it glows, get ready. Swipe toward the bolt, or tap that side, so your saber is in the way when it arrives. Block right at the last moment and the bolt bounces back at the orb!'),
      side: ctx.side
    });
    const ring = el('div', 'drill-ring');
    ring.innerHTML = '<div class="drill-avi"><div class="drill-saber"></div></div>' +
      '<div class="drill-orb"><img src="assets/final/jedi_enemy_' + (dark ? 'drone' : 'remote') + '.webp" alt="" onerror="this.replaceWith(\'◎\')"><canvas class="orb-3d"></canvas><i class="charge"></i></div>' +
      '<div class="drill-pop" hidden></div>';
    g.area.classList.add('drill-area', dark ? 'dark' : 'light');
    g.area.appendChild(ring);
    const saber = ring.querySelector('.drill-saber'), orb = ring.querySelector('.drill-orb'), pop = ring.querySelector('.drill-pop');
    const blade = (window.Hub && Hub.saber && Hub.saber() && Hub.saber().blade) || (dark ? 'red' : 'blue');
    saber.dataset.blade = blade;
    const cv = el('canvas', 'drill-3d'); ring.appendChild(cv);
    let avi = null;
    createJediAvi(cv, { view: 'back', saber: true, side: ctx.side, blade }).then((a) => {
      if (!a || !cv.isConnected) { cv.remove(); return; }
      avi = a; ring.classList.add('has3d');
    });

    // 3D orb (light side: Julian's training orb); the 2D picture stays if WebGL can't start
    let orb3 = null;
    if (!dark) createOrb(orb.querySelector('.orb-3d'), {}).then((o) => { if (o && orb.isConnected) { orb3 = o; orb.classList.add('is3d'); orb3.face(380 - orbX, 470 - orbY); } });
    const orbMode = (m) => { orb.classList.toggle('glow', m === 'charge'); orb.classList.toggle('fire', m === 'fire'); if (orb3) orb3.glow(m); };
    let orbX = 380, orbY = 40, relaxT = 0, held = null, heldAt = 0, alive = true, inFlight = false, armedAt = 0;
    const moveOrb = (x, y, ms) => { orbX = x; orbY = y; orb.style.transition = 'left ' + ms + 'ms ease-in-out, top ' + ms + 'ms ease-in-out'; orb.style.left = (x - 55) + 'px'; orb.style.top = (y - 55) + 'px'; if (orb3) orb3.face(380 - x, 470 - y); };
    moveOrb(380, 40, 0);
    const block = (d) => {
      saber.className = 'drill-saber ' + d; held = d; heldAt = performance.now();
      if (avi) avi.pose(d);
      clearTimeout(relaxT); if (!inFlight && !armedAt) relax(700); // hold the saber up while a shot is coming
      sfx.whoosh();
    };
    // The saber stays where it was swung while a bolt is flying, then drops back to guard
    function relax(ms) { clearTimeout(relaxT); relaxT = setTimeout(() => { if (avi) avi.pose('guard'); saber.className = 'drill-saber'; held = null; }, ms); }
    // A tap blocks toward wherever you tapped, measured from Avi (so tapping the orb or the bolt always works)
    const AVI = [380, 330];
    const tapDir = (x, y) => { const dx = x - AVI[0], dy = y - AVI[1]; if (dy < 0 && Math.abs(dx) < -dy * 0.6) return 'up'; return dx < 0 ? 'left' : 'right'; };
    let sx = 0, sy = 0;
    ring.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = stagePoint(e, ring); sx = p.x; sy = p.y; block(tapDir(p.x, p.y)); });
    ring.addEventListener('pointerup', (e) => {
      const p = stagePoint(e, ring), dx = p.x - sx, dy = p.y - sy;
      if (Math.hypot(dx, dy) < 40) return;
      block(Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : 'up');
    });
    const keys = (e) => { const m = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right' }[e.key]; if (m) block(m); };
    window.addEventListener('keydown', keys);
    const showPop = (text, cls) => { pop.textContent = text; pop.className = 'drill-pop ' + cls; pop.hidden = false; clearTimeout(showPop.t); showPop.t = setTimeout(() => { pop.hidden = true; }, 650); };

    // One bolt flying from (x0,y0) to (x1,y1) over ms; resolves when it arrives
    const flyBolt = (x0, y0, x1, y1, ms, cls) => new Promise((resolve) => {
      const b = el('div', 'drill-bolt ' + (cls || '')); ring.appendChild(b);
      const ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
      const t0 = performance.now();
      const step = (now) => {
        if (!alive) { b.remove(); return; }
        const k = Math.min(1, (now - t0) / ms);
        b.style.transform = 'translate(' + (x0 + (x1 - x0) * k - 30) + 'px,' + (y0 + (y1 - y0) * k - 4) + 'px) rotate(' + ang + 'deg)';
        if (k < 1) requestAnimationFrame(step); else { b.remove(); resolve(); }
      };
      requestAnimationFrame(step);
    });

    // The orb flies to a spot on that side, glows (warn), then fires a bolt that takes `win` ms to reach Avi.
    // Blocked if the saber is held toward the bolt when it arrives. Blocking in the last 40% of its flight = perfect,
    // and the bolt bounces back into the orb.
    const shot = async (dir, warn, win, trick) => {
      const s = SPOTS[dir][Math.floor(Math.random() * 3)];
      moveOrb(s[0], s[1], 420); await wait(440);
      armedAt = performance.now(); held = null;
      if (trick) { // fake-out: glows on one side, then darts to the real one
        orbMode('charge'); sfx.tap(); await wait(warn * 0.6); orbMode('idle');
        const others = DIRS.filter((d) => d !== dir); const real = others[Math.floor(Math.random() * 2)]; dir = real;
        const s2 = SPOTS[dir][Math.floor(Math.random() * 3)]; moveOrb(s2[0], s2[1], 300); await wait(320);
      }
      orbMode('charge'); sfx.tap(); await wait(warn);
      orbMode('fire'); sfx.zap();
      const firedAt = performance.now(); inFlight = true; clearTimeout(relaxT);
      const [ax, ay] = AIM[dir];
      await flyBolt(orbX, orbY, ax, ay, win);
      orbMode('idle'); inFlight = false;
      const ok = held === dir && heldAt >= armedAt;
      armedAt = 0; relax(450);
      if (!ok) { sfx.bad(); ring.classList.add('hit-bad'); if (avi) avi.hit(false); showPop('Ouch!', 'bad'); setTimeout(() => ring.classList.remove('hit-bad'), 250); return { ok: false }; }
      const perfect = heldAt >= firedAt + win * 0.6;
      sfx.block(); ring.classList.add('hit-ok'); setTimeout(() => ring.classList.remove('hit-ok'), 250);
      if (perfect) {
        showPop('Perfect!', 'good');
        await flyBolt(ax, ay, orbX, orbY, 260, 'back');
        orb.classList.add('spin'); if (orb3) orb3.spin(); sfx.zap(); setTimeout(() => orb.classList.remove('spin'), 700);
      } else showPop('Blocked', 'ok');
      return { ok: true, perfect };
    };

    const baseRounds = opts.rounds || [
      { n: 5, warn: 1000, win: 1000, gap: 500 },
      { n: 5, warn: 800, win: 850, gap: 400, double: true },
      { n: 6, warn: 700, win: 750, gap: 350, double: true, tricks: true }
    ];
    const rounds = ctx.hard ? baseRounds.map((r) => Object.assign({}, r, { warn: r.warn * 0.75, win: r.win * 0.8, gap: r.gap * 0.8 })) : baseRounds;
    const total = rounds.reduce((a, r) => a + r.n, 0);
    const need = Math.ceil(total * 0.7);
    await g.ready('Practice');
    g.status('Practice');
    for (const d of ['left', 'right', 'up']) { await shot(d, 1300, 1400); await wait(400); }
    await g.message('Ready?', 'Now for real. Block ' + need + ' of ' + total + ' bolts. Watch out: later the ' + botName + ' fires two in a row, and then it starts playing tricks!', 'Start');
    let blocked = 0, perfect = 0, n = 0;
    const tally = () => g.status('Blocked ' + blocked + ' of ' + n + (perfect ? ' · Perfect ' + perfect : ''));
    for (let ri = 0; ri < rounds.length; ri++) {
      const r = rounds[ri];
      if (ri > 0) { g.status('Round ' + (ri + 1)); await wait(700); }
      let left = r.n;
      while (left > 0) {
        const d = DIRS[Math.floor(Math.random() * 3)];
        const trick = r.tricks && Math.random() < 0.35;
        let res = await shot(d, r.warn, r.win, trick);
        n++; left--; if (res.ok) blocked++; if (res.perfect) perfect++; tally();
        if (r.double && left > 0 && Math.random() < 0.4) { // quick second bolt from the next side over
          const d2 = DIRS[(DIRS.indexOf(d) + 1 + Math.floor(Math.random() * 2)) % 3];
          res = await shot(d2, r.warn * 0.6, r.win, false);
          n++; left--; if (res.ok) blocked++; if (res.perfect) perfect++; tally();
        }
        await wait(r.gap);
      }
    }
    alive = false;
    window.removeEventListener('keydown', keys);
    const won = blocked >= need;
    if (avi && won) { avi.cheer(); await wait(1200); }
    const extra = perfect ? ' ' + perfect + ' perfect blocks bounced back at the ' + botName + '!' : '';
    return g.finish(won, 'You blocked ' + blocked + ' of ' + total + ' bolts!' + extra, 'You blocked ' + blocked + ' of ' + total + '. Keep practicing.');
  });
}
drills('saber_drills', {});
drills('blaster_deflect', { title: 'Deflect the Bolts', how: 'Training droids fire bolts at you. When one glows, swipe toward it, or tap that side, so your saber is in the way. Block at the last moment to bounce the bolt back!', rounds: [{ n: 6, warn: 800, win: 850, gap: 400, double: true }, { n: 6, warn: 650, win: 700, gap: 350, double: true, tricks: true }] });
