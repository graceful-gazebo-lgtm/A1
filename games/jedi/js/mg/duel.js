// Lightsaber duels (decision 34 A): the rival glows on the side they will strike from; swipe that way to block.
// After a few blocks the rival staggers and a target ring appears: tap it to knock their guard down a notch.
// Blocking charges the Force button. Duel 3 has a Force clash: tap fast to win it.
import { register } from '../minigames.js';
import { shell, wait, el, stagePoint } from './shell.js';
import { sfx, tone } from '../sfx.js';
import { makeFighter } from './duelart.js';

const DIRS = ['left', 'up', 'right'];
const ATTACK_POSE = { left: 'lunge', right: 'lunge', up: 'overhead', low: 'sweep' };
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
      how: 'Beat ' + rival + ' in a lightsaber duel! When ' + rival + ' gets ready to swing, a big glowing BLOCK button appears on that side: tap it fast to block.' + (cfg.low ? ' If it appears down by the feet, tap it to JUMP the low sweep.' : '') + ' After a few blocks, ' + rival + ' opens up and STRIKE buttons appear: tap one to hit. (Their shield covers the other side.) In a saber lock, tap as fast as you can! You can also swipe instead of tapping.',
      side: ctx.side
    });
    const arena = el('div', 'duel ' + (dark ? 'dark' : 'light'));
    arena.innerHTML =
      '<div class="duel-hud"><div class="duel-hearts"></div><div class="duel-time"></div><div class="duel-guard"><span>' + rival + "'s guard</span><div class=\"bar\"><div></div></div></div></div>" +
      '<div class="duel-rival"><div class="rv-body"></div><div class="rv-head"></div><div class="rv-blade"></div>' +
      DIRS.concat(['low']).map((d) => '<div class="rv-tell ' + d + '"></div>').join('') + DIRS.map((d) => '<div class="rv-guard ' + d + '"></div>').join('') + '</div>' +
      '<div class="duel-me"><div class="my-blade"></div></div>' +
      '<button class="duel-ring" hidden></button>' +
      ['left', 'up', 'right', 'low'].map((d) => '<button class="duel-btn ' + d + '" data-d="' + d + '" hidden><span class="ico"></span><b></b></button>').join('') +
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
    const rvPose = (d) => rv.set(d === 'none' ? 'idle' : d === 'up' ? 'block_high' : d === 'low' ? 'ready' : 'block_' + d);

    let forceTold = false;
    let hearts = 4, guard = cfg.guard, force = 0, hitsTaken = 0, timeLeft = cfg.seconds, running = false;
    const drawHud = () => {
      $('.duel-hearts').innerHTML = '♥'.repeat(hearts) + '<span class="lost">' + '♥'.repeat(4 - hearts) + '</span>';
      $('.duel-guard .bar div').style.width = (guard / cfg.guard * 100) + '%';
      $('.duel-time').textContent = Math.ceil(timeLeft) + 's';
      if (force >= 3 && forceBtn.disabled && running && !forceTold) { forceTold = true; g.say('Your Force is charged! Tap the ' + cfg.power(dark) + (cfg.shield && !dark ? ' button and it will block the next hit for you.' : ' button for a free strike.')); }
      forceBtn.disabled = force < 3; forceBtn.style.setProperty('--f', (Math.min(force, 3) / 3 * 100) + '%');
    };

    // input: blocks
    let pending = null;
    const block = (d) => {
      myBladeEl.className = 'my-blade ' + d;
      if (d === 'low') { me.set('jumpback', { ms: 500 }); me.el.classList.remove('hop'); void me.el.offsetWidth; me.el.classList.add('hop'); }
      else me.set(d === 'up' ? 'block_high' : 'block_' + d, { ms: 450 });
      if (pending) { const p = pending; pending = null; p(d); } else sfx.whoosh();
    };
    let sp = null;
    arena.addEventListener('pointerdown', (e) => { sp = stagePoint(e, arena); });
    arena.addEventListener('pointerup', (e) => {
      if (!sp) return; const p = stagePoint(e, arena), dx = p.x - sp.x, dy = p.y - sp.y; sp = null;
      if (Math.hypot(dx, dy) < 40) { block(p.y > 500 && p.x > 380 && p.x < 700 ? 'low' : p.x < 380 ? 'left' : p.x > 700 ? 'right' : 'up'); return; } // a tap blocks on that side
      block(Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : dy > 0 ? 'low' : 'up');
    });
    const keys = (e) => { const m = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'low' }[e.key]; if (m) block(m); };
    window.addEventListener('keydown', keys);
    // Big glowing buttons: BLOCK on the side the swing comes from, STRIKE on the open sides. Tapping one = blocking/striking that way.
    const pads = [...arena.querySelectorAll('.duel-btn')];
    pads.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); sp = null; block(b.dataset.d); }));
    const showPads = (dirs, kind) => pads.forEach((b) => {
      const on = dirs.includes(b.dataset.d); b.hidden = !on; if (!on) return;
      b.className = 'duel-btn ' + b.dataset.d + ' ' + kind;
      b.querySelector('b').textContent = kind === 'strike' ? 'STRIKE!' : b.dataset.d === 'low' ? 'JUMP!' : 'BLOCK!';
    });

    // one attack: tell, then a short window to block
    const attack = (warn, win, feint, force) => new Promise((resolve) => {
      const pool = cfg.low ? DIRS.concat(['low']) : DIRS;
      let dir = force || pool[Math.floor(Math.random() * pool.length)];
      const tell = (d) => { arena.querySelectorAll('.rv-tell').forEach((t) => t.classList.toggle('on', t.classList.contains(d))); rvPose(d); showPads(d === 'none' ? [] : [d], 'block'); };
      tell(dir); tone(dark ? 520 : 300, 0.12, 'triangle', 0.08);
      if (feint) setTimeout(() => { const others = pool.filter((x) => x !== dir); dir = others[Math.floor(Math.random() * others.length)]; tell(dir); sfx.tap(); }, warn * 0.55);
      setTimeout(() => {
        rivalEl.classList.add('strike-' + dir);
        rv.set(ATTACK_POSE[dir]);
        let done = false;
        pending = (d) => { if (done) return; done = true; finish(d === dir); };
        const finish = (ok) => {
          pending = null; tell('none'); rivalEl.classList.remove('strike-left', 'strike-up', 'strike-right', 'strike-low');
          if (ok) { sfx.block(); arena.classList.add('flash-ok'); force++; requestAnimationFrame(() => meet()); }
          else if (shieldOn) { shieldOn = false; arena.classList.remove('shielded'); sfx.block(); arena.classList.add('flash-ok'); g.say('Your Force Shield caught it!'); }
          else { sfx.bad(); arena.classList.add('flash-bad'); hearts--; hitsTaken++; zap(rv, me, me.el); setTimeout(() => me.set('knockback', { ms: 500 }), 120); }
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
      const end = (hit) => { if (done) return; done = true; ring.hidden = true; rivalEl.classList.remove('stagger'); rv.set('idle'); if (hit) { me.set('strike', { ms: 450 }); requestAnimationFrame(() => zap(me, rv, rv.el)); } resolve(hit); };
      ring.onpointerdown = (e) => { e.stopPropagation(); end(true); };
      setTimeout(() => end(false), ms);
    });
    // ATTACK: the rival guards one side (shield glow + guard pose). Swipe or tap a side they are NOT guarding.
    // n strikes in a row (each with its own guard) knock their guard down; one parry ends the chance.
    const openings = async (n, ms) => {
      rivalEl.classList.add('open'); g.status('Strike! Tap a STRIKE button');
      for (let i = 0; i < n; i++) {
        let gd = DIRS[Math.floor(Math.random() * 3)];
        const show = (d) => { arena.querySelectorAll('.rv-guard').forEach((t) => t.classList.toggle('on', t.classList.contains(d))); rv.set(d === 'up' ? 'block_high' : 'block_' + d); showPads(d === 'none' ? [] : DIRS.filter((x) => x !== d), 'strike'); };
        show(gd);
        const switchT = cfg.feints && i > 0 && Math.random() < 0.4 ? setTimeout(() => { gd = DIRS.filter((x) => x !== gd)[Math.floor(Math.random() * 2)]; show(gd); sfx.tap(); }, ms * 0.35) : 0;
        const r = await new Promise((resolve) => {
          let done = false;
          pending = (d) => { if (done || d === 'low') return; done = true; resolve(d !== gd); };
          setTimeout(() => { if (!done) { done = true; pending = null; resolve(null); } }, ms);
        });
        clearTimeout(switchT); pending = null; show('none');
        if (r) { me.set('lunge', { ms: 380 }); requestAnimationFrame(() => zap(me, rv, rv.el)); setTimeout(() => rv.set('knockback', { ms: 380 }), 110); rivalEl.classList.add('hit'); sfx.good(); setTimeout(() => rivalEl.classList.remove('hit'), 300); g.status('Hit ' + (i + 1) + ' of ' + n); await wait(380); }
        else { if (r === false) { me.set('lunge', { ms: 380 }); sfx.block(); requestAnimationFrame(() => meet(360)); g.say(rival + ' blocked that one! Tap a STRIKE button, not the shield.'); } else g.say('Too slow! The opening closed.'); rivalEl.classList.remove('open'); rv.set('idle'); g.status(''); return false; }
      }
      rivalEl.classList.remove('open'); g.status(''); return true;
    };
    // SABER LOCK: both blades lock; tap fast to win the push
    const lock = async () => {
      g.say('Saber lock!'); rivalEl.classList.add('locked'); me.el.classList.add('locked');
      $('.duel-clash').classList.add('lockmode');
      const lockT = setInterval(() => { const pt = clashPoint(40); if (!pt) return; pt.x += (Math.random() - 0.5) * 8; pt.y += (Math.random() - 0.5) * 8; me.aim(pt, arena, 80); rv.aim(pt, arena, 80); if (Math.random() < 0.35) spark(pt); }, 90);
      $('.duel-clash p').textContent = 'Saber lock! Tap tap tap to push!';
      const won = await clash('lock', cfg.lockPull || 0.55);
      clearInterval(lockT); me.aim(null); rv.aim(null); $('.duel-clash').classList.remove('lockmode');
      rivalEl.classList.remove('locked'); me.el.classList.remove('locked');
      $('.duel-clash p').textContent = 'Tap tap tap! Push with the Force!';
      if (won) { g.say('You win the lock!'); rv.set('knockback', { ms: 500 }); knock(); } else { g.say(rival + ' shoves you back!'); hearts--; hitsTaken++; me.set('knockback', { ms: 500 }); drawHud(); }
      return won;
    };
    // Blades meeting: both blades point at one spot between the fighters, with sparks
    const clashPoint = (lift = 50) => {
      const a = me.emitter(arena), b = rv.emitter(arena); if (!a || !b) return null;
      const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - lift;
      return { x: mx, y: my };
    };
    const spark = (pt) => {
      if (!pt) return; const sp = el('div', 'duel-spark'); sp.style.left = pt.x + 'px'; sp.style.top = pt.y + 'px';
      arena.appendChild(sp); setTimeout(() => sp.remove(), 450);
    };
    const meet = (ms = 320) => {
      const pt = clashPoint(20); if (!pt) return;
      me.aim(pt, arena, 75); rv.aim(pt, arena, 75); spark(pt); spark({ x: pt.x + 6, y: pt.y - 4 });
      sizzle(); arena.classList.remove('jolt'); void arena.offsetWidth; arena.classList.add('jolt');
      setTimeout(() => { me.aim(null); rv.aim(null); }, ms);
    };
    // where a fighter's chest is, in arena coordinates
    const torso = (node) => { const ar = arena.getBoundingClientRect(), sc = ar.width / arena.offsetWidth, r = node.getBoundingClientRect(); return { x: (r.left + r.width / 2 - ar.left) / sc, y: (r.top + r.height * 0.42 - ar.top) / sc }; };
    const sizzle = () => { tone(140, 0.18, 'sawtooth', 0.06); setTimeout(() => tone(95, 0.12, 'square', 0.04), 40); };
    // a saber strike lands: the attacker's blade reaches the target, sparks, the target buzzes and flashes
    const zap = (attacker, target, node) => {
      const pt = torso(node); attacker.aim(pt, arena, 30); spark(pt); sizzle();
      node.classList.remove('zapped'); void node.offsetWidth; node.classList.add('zapped');
      arena.classList.remove('shake'); void arena.offsetWidth; arena.classList.add('shake');
      setTimeout(() => attacker.aim(null), 260); setTimeout(() => node.classList.remove('zapped'), 520);
    };
    const knock = () => { guard--; sfx.good(); if (guard <= 0) { arena.classList.add('finale'); setTimeout(() => arena.classList.remove('finale'), 1400); } rivalEl.classList.add('knocked'); setTimeout(() => rivalEl.classList.remove('knocked'), 400); drawHud(); };
    forceBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (force < 3 || !running) return;
      force = 0; sfx.whoosh(); tone(90, 0.5, 'sawtooth', 0.12); me.set('push', { ms: 600 });
      arena.classList.add('force-wave'); setTimeout(() => arena.classList.remove('force-wave'), 500);
      if (cfg.shield && !dark) { shieldOn = true; arena.classList.add('shielded'); } else forcePending = true;
      drawHud();
    });
    let forcePending = false, shieldOn = false;

    const clash = (pose = 'push', pull = 0.55) => new Promise((resolve) => {
      const box = $('.duel-clash'), fill = box.querySelector('.clash-bar div'); box.hidden = false;
      rv.set(pose); me.set(pose);
      let v = 50; const t0 = performance.now();
      const tap = (e) => { e.preventDefault(); v = Math.min(100, v + 7); sfx.tap(); };
      box.addEventListener('pointerdown', tap);
      const tick = () => {
        v -= pull; fill.style.width = v + '%';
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
    g.say('Here comes a swing! Tap the glowing BLOCK button.');
    for (const d of ['left', 'up', 'right']) { await attack(1500, 1500, false, d); await wait(400); }
    if (cfg.low) { g.say('Watch out, a low sweep! Tap JUMP!'); await wait(900); await attack(1700, 1600, false, 'low'); await wait(400); }
    g.say('Their guard is open! Tap a STRIKE button!'); await wait(700);
    await openings(1, 3000);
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
        if (await openings(1, 2200)) knock();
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
      if (ok && cfg.lock && Math.random() < cfg.lock && guard > 1) { await wait(200); await lock(); combo = 0; await wait(cfg.gap); continue; }
      if (combo >= cfg.combo) { combo = 0; if (await openings(cfg.chain, cfg.openMs - lvl * 250)) knock(); }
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
duel('duel_1', { title: 'Duel 1', bg: 'market_street', guard: 3, seconds: 75, warn: 1100, window: 800, gap: 450, combo: 3, chain: 2, openMs: 1900, low: false, lock: 0.15, lockPull: 0.45, feints: false, clash: false, power: (d) => 'Push', winText: (r) => r + "'s saber goes flying!" });
duel('duel_2', { title: 'Duel 2', bg: 'asteroid_innerdoor', guard: 3, seconds: 75, warn: 1000, window: 760, gap: 400, combo: 3, chain: 3, openMs: 1700, low: true, lock: 0.2, lockPull: 0.55, feints: true, clash: false, power: (d) => 'Push', winText: (r) => r + ' tumbles backward!' });
duel('duel_3', { title: 'Final Duel', bg: 'heart_hall', guard: 4, seconds: 100, warn: 950, window: 720, gap: 380, combo: 3, chain: 3, openMs: 1500, low: true, lock: 0.25, lockPull: 0.65, feints: true, clash: true, shield: true, power: (d) => d ? 'Zap' : 'Shield', winText: (r) => r + ' slides across the floor, saber rolling away!' });
