// Lightsaber duels (decision 34 A): the rival glows on the side they will strike from; swipe that way to block.
// After a few blocks the rival staggers and a target ring appears: tap it to knock their guard down a notch.
// Blocking charges the Force button. Duel 3 has a Force clash: tap fast to win it.
import { register } from '../minigames.js';
import { shell, wait, el, stagePoint } from './shell.js';
import { sfx, tone } from '../sfx.js';
import { makeFighter } from './duelart.js';

const DIRS = ['left', 'up', 'right'];
const BLADES = { blue: '#3fa9ff', red: '#ff3b3b', green: '#3dff6e', yellow: '#ffe14d', purple: '#b36bff', orange: '#ff8a1f', rainbow: '#ffffff', sparkle: '#e6f6ff', polka_dot: '#ff6bd5', kazoo: '#ffd23f' };

function duel(id, base) {
  register(id, async (host, ctx) => {
    const cfg = ctx.hard ? Object.assign({}, base, { warn: base.warn * 0.85, window: base.window * 0.88, guard: base.guard + 1 }) : base; // Trial Hall hard mode
    const dark = ctx.side === 'dark';
    const rival = dark ? 'Sera' : 'Kael';
    const saber = (window.Hub && Hub.saber && Hub.saber()) || {};
    const myBlade = saber.blade || (dark ? 'red' : 'blue');
    const g = shell(host, {
      title: cfg.title + ': ' + rival,
      how: rival + ' will glow on the side they are about to strike from: left, right or overhead. Swipe that way (or tap that side) to block. After a few blocks they stagger: tap the glowing ring to strike! Blocking charges your Force button.',
      side: ctx.side
    });
    const arena = el('div', 'duel ' + (dark ? 'dark' : 'light'));
    arena.innerHTML =
      '<div class="duel-hud"><div class="duel-hearts"></div><div class="duel-time"></div><div class="duel-guard"><span>' + rival + "'s guard</span><div class=\"bar\"><div></div></div></div></div>" +
      '<div class="duel-rival"><div class="rv-body"></div><div class="rv-head"></div><div class="rv-blade"></div>' +
      DIRS.map((d) => '<div class="rv-tell ' + d + '"></div>').join('') + '</div>' +
      '<div class="duel-me"><div class="my-blade"></div></div>' +
      '<button class="duel-ring" hidden></button>' +
      '<button class="btn duel-force" disabled><img class="force-ico" src="assets/final/jedi_icon_' + cfg.power(dark).toLowerCase() + '.webp" alt="" onerror="this.remove()">Force ' + (cfg.power(dark)) + '</button>' +
      '<div class="duel-clash" hidden><div class="clash-bar"><div></div></div><p>Tap tap tap! Push with the Force!</p></div>' +
      '';
    g.area.appendChild(arena);
    if (cfg.bg) { const u = 'assets/final/jedi_bg_' + cfg.bg + '.webp'; const im = new Image(); im.onload = () => { arena.style.setProperty('--duel-bg', 'url("' + u + '")'); arena.classList.add('has-bg'); }; im.src = u; }
    arena.style.setProperty('--my', BLADES[myBlade] || '#3fa9ff');
    arena.style.setProperty('--rv', dark ? '#3fa9ff' : '#ff3b3b');
    const $ = (s) => arena.querySelector(s);
    const myBladeEl = $('.my-blade'), rivalEl = $('.duel-rival'), ring = $('.duel-ring'), forceBtn = $('.duel-force');
    // Sprite art (J-64): the rival in the middle, Avi in the front left. Shapes stay if the art is missing.
    const rv = makeFighter(dark ? 'sera' : 'kael', { height: 470, color: dark ? '#3fa9ff' : '#ff3b3b' });
    const me = makeFighter(dark ? 'avi_dark' : 'avi_light', { height: 360, color: BLADES[myBlade] || '#3fa9ff' });
    rv.el.classList.add('f-rival'); me.el.classList.add('f-me');
    rivalEl.appendChild(rv.el); arena.appendChild(me.el);
    Promise.all([rv.ready, me.ready]).then(([a, b]) => { if (a && b) arena.classList.add('has-art'); });
    const rvPose = (d) => rv.set(d === 'none' ? 'idle' : d === 'up' ? 'block_high' : 'block_' + d);

    let hearts = 4, guard = cfg.guard, force = 0, hitsTaken = 0, timeLeft = cfg.seconds, running = false;
    const drawHud = () => {
      $('.duel-hearts').innerHTML = '♥'.repeat(hearts) + '<span class="lost">' + '♥'.repeat(4 - hearts) + '</span>';
      $('.duel-guard .bar div').style.width = (guard / cfg.guard * 100) + '%';
      $('.duel-time').textContent = Math.ceil(timeLeft) + 's';
      forceBtn.disabled = force < 3; forceBtn.style.setProperty('--f', (Math.min(force, 3) / 3 * 100) + '%');
    };

    // input: blocks
    let pending = null;
    const block = (d) => {
      myBladeEl.className = 'my-blade ' + d;
      me.set(d === 'up' ? 'block_high' : 'block_' + d, { ms: 450 });
      if (pending) { const p = pending; pending = null; p(d); } else sfx.whoosh();
    };
    let sp = null;
    arena.addEventListener('pointerdown', (e) => { sp = stagePoint(e, arena); });
    arena.addEventListener('pointerup', (e) => {
      if (!sp) return; const p = stagePoint(e, arena), dx = p.x - sp.x, dy = p.y - sp.y; sp = null;
      if (Math.hypot(dx, dy) < 40) { block(p.x < 380 ? 'left' : p.x > 700 ? 'right' : 'up'); return; } // a tap blocks on that side
      block(Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : 'up');
    });
    const keys = (e) => { const m = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right' }[e.key]; if (m) block(m); };
    window.addEventListener('keydown', keys);

    // one attack: tell, then a short window to block
    const attack = (warn, win, feint) => new Promise((resolve) => {
      let dir = DIRS[Math.floor(Math.random() * 3)];
      const tell = (d) => { arena.querySelectorAll('.rv-tell').forEach((t) => t.classList.toggle('on', t.classList.contains(d))); rvPose(d); };
      tell(dir); tone(dark ? 520 : 300, 0.12, 'triangle', 0.08);
      if (feint) setTimeout(() => { const nd = DIRS.filter((x) => x !== dir)[Math.floor(Math.random() * 2)]; dir = nd; tell(dir); sfx.tap(); }, warn * 0.55);
      setTimeout(() => {
        rivalEl.classList.add('strike-' + dir);
        rv.set('strike', { mirror: dir === 'right' });
        let done = false;
        pending = (d) => { if (done) return; done = true; finish(d === dir); };
        const finish = (ok) => {
          pending = null; tell('none'); rivalEl.classList.remove('strike-left', 'strike-up', 'strike-right');
          if (ok) { sfx.block(); arena.classList.add('flash-ok'); force++; }
          else if (shieldOn) { shieldOn = false; arena.classList.remove('shielded'); sfx.block(); arena.classList.add('flash-ok'); g.say('Your Force Shield caught it!'); }
          else { sfx.bad(); arena.classList.add('flash-bad'); hearts--; hitsTaken++; me.set('stagger', { ms: 500 }); }
          setTimeout(() => arena.classList.remove('flash-ok', 'flash-bad'), 220);
          drawHud(); resolve(ok);
        };
        setTimeout(() => { if (!done) { done = true; finish(false); } }, win);
      }, warn);
    });
    // stagger: a ring appears, tap it in time
    const strikeChance = (ms) => new Promise((resolve) => {
      rivalEl.classList.add('stagger'); rv.set('stagger');
      ring.style.left = (380 + Math.random() * 260) + 'px'; ring.style.top = (120 + Math.random() * 160) + 'px';
      ring.hidden = false; ring.style.animationDuration = ms + 'ms';
      let done = false;
      const end = (hit) => { if (done) return; done = true; ring.hidden = true; rivalEl.classList.remove('stagger'); rv.set('idle'); if (hit) me.set('strike', { ms: 450 }); resolve(hit); };
      ring.onpointerdown = (e) => { e.stopPropagation(); end(true); };
      setTimeout(() => end(false), ms);
    });
    const knock = () => { guard--; sfx.good(); rivalEl.classList.add('knocked'); setTimeout(() => rivalEl.classList.remove('knocked'), 400); drawHud(); };
    forceBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (force < 3 || !running) return;
      force = 0; sfx.whoosh(); tone(90, 0.5, 'sawtooth', 0.12); me.set('push', { ms: 600 });
      arena.classList.add('force-wave'); setTimeout(() => arena.classList.remove('force-wave'), 500);
      if (cfg.shield && !dark) { shieldOn = true; arena.classList.add('shielded'); } else forcePending = true;
      drawHud();
    });
    let forcePending = false, shieldOn = false;

    const clash = () => new Promise((resolve) => {
      const box = $('.duel-clash'), fill = box.querySelector('.clash-bar div'); box.hidden = false;
      rv.set('push'); me.set('push');
      let v = 50; const t0 = performance.now();
      const tap = (e) => { e.preventDefault(); v = Math.min(100, v + 7); sfx.tap(); };
      box.addEventListener('pointerdown', tap);
      const tick = () => {
        v -= 0.55; fill.style.width = v + '%';
        if (v >= 100 || v <= 0 || performance.now() - t0 > 6000) { box.hidden = true; rv.set('idle'); me.set('idle'); box.removeEventListener('pointerdown', tap); resolve(v >= 60); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    drawHud();
    // Practice (about 20 seconds): slow attacks that don't count
    await g.ready('Practice');
    g.status('Practice');
    const keepH = hearts;
    for (let i = 0; i < 3; i++) { await attack(1500, 1500, false); await wait(400); }
    await strikeChance(2200);
    hearts = keepH; force = 0; hitsTaken = 0; guard = cfg.guard; drawHud();
    await g.message('Ready?', 'Knock down ' + rival + "'s guard " + cfg.guard + ' times before the timer runs out. You can take 3 hits.', 'Fight!');
    g.status('');

    running = true;
    const t0 = performance.now();
    const clock = setInterval(() => { timeLeft = Math.max(0, cfg.seconds - (performance.now() - t0) / 1000); drawHud(); }, 250);
    let combo = 0, clashed = false;
    while (guard > 0 && hearts > 0 && timeLeft > 0) {
      if (forcePending) {
        forcePending = false;
        rivalEl.classList.add('pushed'); await wait(450); rivalEl.classList.remove('pushed');
        if (await strikeChance(1800)) knock();
        continue;
      }
      if (cfg.clash && !clashed && guard === 1) {
        clashed = true; g.say('Both of you push with the Force at once!');
        await wait(600);
        if (await clash()) knock(); else { hearts--; drawHud(); }
        continue;
      }
      const lvl = 1 - guard / cfg.guard; // gets faster as the guard drops
      const ok = await attack(cfg.warn - lvl * 250, cfg.window - lvl * 120, cfg.feints && Math.random() < 0.35);
      combo = ok ? combo + 1 : 0;
      if (combo >= cfg.combo) { combo = 0; if (await strikeChance(1500 - lvl * 300)) knock(); }
      await wait(cfg.gap);
    }
    running = false; clearInterval(clock); window.removeEventListener('keydown', keys);
    const win = guard <= 0;
    if (win) { rv.set('stagger'); me.set('victory'); } else { rv.set('victory'); me.set('stagger'); }
    await wait(1000);
    if (win && hitsTaken === 0 && ctx.trophy) ctx.trophy('untouchable');
    if (win && myBlade === 'kazoo' && ctx.trophy) ctx.trophy('kazoo_knight');
    return g.finish(win, cfg.winText(rival), hearts <= 0 ? rival + ' knocks your saber away!' : 'Time is up!');
  });
}
duel('duel_1', { title: 'Duel 1', bg: 'market_street', guard: 3, seconds: 60, warn: 1100, window: 800, gap: 450, combo: 3, feints: false, clash: false, power: (d) => 'Push', winText: (r) => r + "'s saber goes flying!" });
duel('duel_2', { title: 'Duel 2', bg: 'asteroid_innerdoor', guard: 3, seconds: 45, warn: 1000, window: 760, gap: 400, combo: 2, feints: true, clash: false, power: (d) => 'Push', winText: (r) => r + ' tumbles backward!' });
duel('duel_3', { title: 'Final Duel', bg: 'heart_hall', guard: 4, seconds: 75, warn: 950, window: 720, gap: 380, combo: 3, feints: true, clash: true, shield: true, power: (d) => d ? 'Zap' : 'Shield', winText: (r) => r + ' slides across the floor, saber rolling away!' });
