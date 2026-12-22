// Lightsaber duels, arcade style (Dec 20, Julian: "old TMNT arcade style, just a block and attack button").
// Two fixed buttons: BLOCK (left thumb) and ATTACK (right thumb), plus a Force move once it is charged.
// The rival flashes red and shows "!" before every swing: press BLOCK in time and they are left wide open.
// ATTACK lands when the rival is open; it bounces off when they are guarding or winding up.
// Knock the rival's energy bar to zero before your hearts or the clock run out.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { sfx, tone } from '../sfx.js';
import { makeFighter } from './duelart.js';

const BLADES = { blue: '#3fa9ff', red: '#ff3b3b', green: '#3dff6e', yellow: '#ffe14d', purple: '#b36bff', orange: '#ff8a1f', rainbow: '#ffffff', sparkle: '#e6f6ff', polka_dot: '#ff6bd5', kazoo: '#ffd23f' };
const SWINGS = ['lunge', 'overhead', 'sweep'];
const HEARTS = 5;
// What the rival says mid-fight. Shown in a small bubble beside them and spoken (clips in assets/voice, see ../../voice.js).
export const TAUNTS = {
  kael: {
    start: { duel_1: 'Nice saber. Did it come with instructions?', duel_2: 'I have been practicing. A LOT.', duel_3: 'This time, I am not going to lose.' },
    blocked: ['Stop DOING that!', 'How are you blocking EVERYTHING?'],
    hit: ['Too slow!', 'Ha! You did not see that coming!'],
    half: ['That was luck! Just luck!', 'I am not even tired!'],
    lock: ['You will never push ME over!']
  },
  sera: {
    start: { duel_1: 'Nice hood. Can you even see in there?', duel_2: 'You again? And I was having such a good day.', duel_3: 'I can do this all night. Can you?' },
    blocked: ['Okay, that was a good block. Do not tell anyone I said so.', 'Who taught you THAT?'],
    hit: ['Tag! Your turn!', 'Watch your feet, hood boy!'],
    half: ['You are better than you pretend to be.', 'Not bad for someone who works for Morvane!'],
    lock: ['Push all you like. I eat my vegetables!']
  }
};

function duel(id, base) {
  register(id, async (host, ctx) => {
    const cfg = ctx.hard ? Object.assign({}, base, { warn: base.warn * 0.85, hp: base.hp + 2 }) : base; // Trial Hall hard mode
    const dark = ctx.side === 'dark';
    const rival = dark ? 'Sera' : 'Kael';
    const power = dark ? 'Force Zap' : 'Force Push';
    const saber = (window.Hub && Hub.saber && Hub.saber()) || {};
    const myBlade = saber.blade || (dark ? 'red' : 'blue');
    const g = shell(host, {
      title: cfg.title + ': ' + rival,
      how: 'Beat ' + rival + ' in a lightsaber duel! You only need two buttons. When ' + rival + ' flashes RED, a swing is coming: tap BLOCK. After a good block, ' + rival + ' is wide open: tap ATTACK again and again to land hits. Each block also charges your ' + power + ': when it glows, tap it for a big hit. Watch out: attacks bounce off while ' + rival + ' is guarding.',
      goal: 'Empty ' + rival + "'s energy bar before you lose all your hearts.",
      side: ctx.side
    });
    const arena = el('div', 'duel arcade ' + (dark ? 'dark' : 'light'));
    arena.innerHTML =
      '<div class="duel-hud"><div class="duel-hearts"></div><div class="duel-time"></div><div class="duel-guard"><span>' + rival + '</span><div class="bar"><div></div></div></div></div>' +
      '<div class="duel-rival"><div class="rv-alert">!</div><div class="rv-open">OPEN!</div></div><div class="rv-say"></div>' +
      '<button class="duel-act block"><span class="ico"></span><b>BLOCK</b></button>' +
      '<button class="duel-act attack"><span class="ico"></span><b>ATTACK</b></button>' +
      '<button class="btn duel-force" disabled><img class="force-ico" src="assets/final/jedi_icon_' + (dark ? 'zap' : 'push') + '.webp" alt="" onerror="this.remove()">' + power + '</button>' +
      '<div class="duel-clash" hidden><div class="clash-bar"><div></div></div><p>Saber lock! Tap ATTACK fast!</p></div>';
    g.area.appendChild(arena);
    if (cfg.bg) { const u = 'assets/final/jedi_bg_' + cfg.bg + '.webp'; const im = new Image(); im.onload = () => { arena.style.setProperty('--duel-bg', 'url("' + u + '")'); arena.classList.add('has-bg'); }; im.src = u; }
    arena.style.setProperty('--my', BLADES[myBlade] || '#3fa9ff');
    arena.style.setProperty('--rv', dark ? '#3fa9ff' : '#ff3b3b');
    const $ = (s) => arena.querySelector(s);
    const rivalEl = $('.duel-rival'), forceBtn = $('.duel-force'), blockBtn = $('.duel-act.block'), attackBtn = $('.duel-act.attack');
    const rv = makeFighter(dark ? 'sera' : 'kael', { height: 470, color: dark ? '#3fa9ff' : '#ff3b3b' });
    const me = makeFighter(dark ? 'avi_dark' : 'avi_light', { height: 360, color: BLADES[myBlade] || '#3fa9ff' });
    rv.el.classList.add('f-rival'); me.el.classList.add('f-me');
    rivalEl.appendChild(rv.el); arena.appendChild(me.el);
    Promise.all([rv.ready, me.ready]).then(([a, b]) => { if (a && b) arena.classList.add('has-art'); });

    let hearts = HEARTS, hp = cfg.hp, force = 0, hitsTaken = 0, timeLeft = cfg.seconds, running = false, forceTold = false;
    // what the rival is doing: 'idle' (open), 'guard' (attacks bounce), 'windup' (about to swing), 'swing', 'open' (after your block: wide open)
    let rstate = 'idle', practice = false, openT = 0, aiNudge = false;
    const setR = (s) => { rstate = s; arena.dataset.rv = s; rivalEl.classList.toggle('windup', s === 'windup'); rivalEl.classList.toggle('wide', s === 'open'); };
    const drawHud = () => {
      $('.duel-hearts').innerHTML = '♥'.repeat(Math.max(0, hearts)) + '<span class="lost">' + '♥'.repeat(HEARTS - Math.max(0, hearts)) + '</span>';
      $('.duel-guard .bar div').style.width = (Math.max(0, hp) / cfg.hp * 100) + '%';
      $('.duel-time').textContent = Math.ceil(timeLeft) + 's';
      if (force >= 3 && forceBtn.disabled && running && !forceTold) { forceTold = true; g.say('Your ' + power + ' is charged! Tap it for a big hit.'); }
      forceBtn.disabled = force < 3; forceBtn.style.setProperty('--f', (Math.min(force, 3) / 3 * 100) + '%');
    };

    // ---- the rival talks: at most one line every few seconds, never the same line twice, and never in the way of a button ----
    const talk = TAUNTS[dark ? 'sera' : 'kael'], saidLines = new Set();
    let lastSay = -1e9, sayT = 0, streak = 0;
    const taunt = (kind, gap = 6500) => {
      if (!running || performance.now() - lastSay < gap) return;
      const text = [].concat(kind === 'start' ? talk.start[id] || [] : talk[kind]).find((l) => !saidLines.has(l));
      if (!text) return;
      saidLines.add(text); lastSay = performance.now();
      const b = $('.rv-say'); b.textContent = text; b.classList.add('show');
      clearTimeout(sayT); sayT = setTimeout(() => b.classList.remove('show'), 3200);
      if (window.AviVoice) AviVoice.say([{ who: rival, text }]);
    };

    // ---- effects (blades really meet / reach the body) ----
    const clashPoint = (lift = 50) => { const a = me.emitter(arena), b = rv.emitter(arena); if (!a || !b) return null; return { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - lift }; };
    const spark = (pt) => { if (!pt) return; const sp = el('div', 'duel-spark'); sp.style.left = pt.x + 'px'; sp.style.top = pt.y + 'px'; arena.appendChild(sp); setTimeout(() => sp.remove(), 450); };
    const jolt = () => { arena.classList.remove('jolt'); void arena.offsetWidth; arena.classList.add('jolt'); };
    const meet = (ms = 320) => {
      const pt = clashPoint(20); if (!pt) return;
      me.aim(pt, arena, 75); rv.aim(pt, arena, 75); spark(pt); spark({ x: pt.x + 6, y: pt.y - 4 }); jolt();
      setTimeout(() => { me.aim(null); rv.aim(null); }, ms);
    };
    const torso = (node) => { const ar = arena.getBoundingClientRect(), sc = ar.width / arena.offsetWidth, r = node.getBoundingClientRect(); return { x: (r.left + r.width / 2 - ar.left) / sc, y: (r.top + r.height * 0.42 - ar.top) / sc }; };
    const zap = (attacker, node) => {
      const pt = torso(node); attacker.aim(pt, arena, 30); spark(pt);
      node.classList.remove('zapped'); void node.offsetWidth; node.classList.add('zapped');
      arena.classList.remove('shake'); void arena.offsetWidth; arena.classList.add('shake');
      setTimeout(() => attacker.aim(null), 260); setTimeout(() => node.classList.remove('zapped'), 520);
    };
    const hurtRival = (n) => {
      const before = hp; hp -= n; if (before > cfg.hp / 2 && hp <= cfg.hp / 2 && hp > 0) taunt('half', 3500);
      sfx.kit ? sfx.kit('saber_hit') : sfx.good();
      if (hp <= 0) { arena.classList.add('finale'); setTimeout(() => arena.classList.remove('finale'), 1400); }
      rivalEl.classList.add('knocked'); setTimeout(() => rivalEl.classList.remove('knocked'), 300); drawHud();
    };

    // ---- the two buttons ----
    let openHits = 0, guarded = false, blockUntil = 0, attackReady = 0, inClash = null;
    const press = (b) => { b.classList.remove('pressed'); void b.offsetWidth; b.classList.add('pressed'); };
    const doBlock = () => {
      if (inClash) return; press(blockBtn);
      blockUntil = performance.now() + cfg.blockMs;
      if (rstate === 'windup' || rstate === 'swing') guarded = true; // any BLOCK press during the red flash counts
      me.set('block_high', { ms: cfg.blockMs });
      if (rstate !== 'windup') sfx.whoosh();
    };
    const doAttack = () => {
      if (inClash) { inClash(); return; }
      const now = performance.now(); if (now < attackReady) return; attackReady = now + 260; press(attackBtn);
      blockUntil = 0; guarded = false;
      me.set('lunge', { ms: 300 });
      if (rstate === 'idle' || rstate === 'open') {
        requestAnimationFrame(() => zap(me, rv.el));
        rv.set('knockback', { ms: 280 });
        const wasOpen = rstate === 'open';
        hurtRival(wasOpen ? 1 : 0.5);
        if (!wasOpen) { aiNudge = true; setR('guard'); } // a sneaky hit: the rival raises their guard at once
        else if (++openHits >= cfg.openHits) { openT = 0; setR('guard'); } // the opening closes after a few hits
      } else {
        requestAnimationFrame(() => meet(260)); sfx.kit ? sfx.kit('saber_clash', { vol: 0.6 }) : sfx.block();
        if (rstate === 'guard') g.say(rival + ' is guarding! Wait for the red flash, then BLOCK.', 1800);
      }
    };
    const onPress = (b, fn) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (running || practice) fn(); });
    onPress(blockBtn, doBlock); onPress(attackBtn, doAttack);
    const keys = (e) => {
      if (!(running || practice)) return;
      if (['ArrowLeft', 'ArrowDown', 'b', 'B', 'z', 'Z'].includes(e.key)) doBlock();
      else if (['ArrowRight', 'ArrowUp', ' ', 'a', 'A', 'x', 'X'].includes(e.key)) { e.preventDefault(); doAttack(); }
      else if (e.key === 'f' || e.key === 'F') useForce();
    };
    window.addEventListener('keydown', keys);
    const useForce = () => {
      if (force < 3 || !running || inClash) return;
      force = 0; sfx.whoosh(); tone(90, 0.5, 'sawtooth', 0.12); me.set('push', { ms: 600 });
      arena.classList.add('force-wave'); setTimeout(() => arena.classList.remove('force-wave'), 500);
      rivalEl.classList.add('pushed'); setTimeout(() => rivalEl.classList.remove('pushed'), 500);
      rv.set('knockback', { ms: 600 }); hurtRival(2); setR('open'); openHits = 0; openT = performance.now() + 900;
      drawHud();
    };
    forceBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); useForce(); });

    // ---- saber lock: mash ATTACK ----
    const lockFight = () => new Promise((resolve) => {
      const box = $('.duel-clash'), fill = box.querySelector('.clash-bar div'); box.hidden = false; box.classList.add('lockmode');
      g.say('Saber lock! Tap ATTACK as fast as you can!', 2200);
      taunt('lock', 3000);
      rivalEl.classList.add('locked'); me.el.classList.add('locked'); rv.set('lock'); me.set('lock');
      const lockT = setInterval(() => { const pt = clashPoint(40); if (!pt) return; pt.x += (Math.random() - 0.5) * 8; pt.y += (Math.random() - 0.5) * 8; me.aim(pt, arena, 80); rv.aim(pt, arena, 80); if (Math.random() < 0.35) spark(pt); }, 90);
      let v = 50; const t0 = performance.now();
      inClash = () => { v = Math.min(100, v + 8); press(attackBtn); sfx.tap(); };
      const tick = () => {
        v -= cfg.lockPull; fill.style.width = v + '%';
        if (v >= 100 || v <= 0 || performance.now() - t0 > 5000) {
          inClash = null; clearInterval(lockT); me.aim(null); rv.aim(null); box.hidden = true; box.classList.remove('lockmode');
          rivalEl.classList.remove('locked'); me.el.classList.remove('locked'); rv.set('idle'); me.set('idle');
          resolve(v >= 50); return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    // ---- one rival swing: flash red + "!" then strike; BLOCK in time to stop it ----
    const swing = async (warn, opts = {}) => {
      guarded = performance.now() < blockUntil; setR('windup'); rv.set('ready'); tone(dark ? 520 : 300, 0.12, 'triangle', 0.08);
      await wait(warn);
      if (!(running || practice)) return null;
      setR('swing'); rv.set(SWINGS[Math.floor(Math.random() * SWINGS.length)]);
      await wait(90);
      const blocked = guarded || performance.now() < blockUntil;
      if (blocked) {
        requestAnimationFrame(() => meet()); sfx.kit ? sfx.kit('saber_clash') : sfx.block(); force++;
        if (running && ++streak % 3 === 0) taunt('blocked'); arena.classList.add('flash-ok'); setTimeout(() => arena.classList.remove('flash-ok'), 220);
        rv.set('stagger'); setR('open'); openHits = 0; openT = performance.now() + cfg.openMs;
      } else {
        sfx.bad(); arena.classList.add('flash-bad'); setTimeout(() => arena.classList.remove('flash-bad'), 220);
        if (!opts.noDamage) { hearts--; hitsTaken++; streak = 0; if (hearts > 0) taunt('hit'); }
        requestAnimationFrame(() => zap(rv, me.el)); setTimeout(() => me.set('knockback', { ms: 450 }), 120);
        setR('idle'); rv.set('idle');
      }
      drawHud(); return blocked;
    };

    drawHud();
    // ---- guided practice: nothing counts ----
    await g.ready('Practice');
    practice = true; g.status('Practice');
    g.say('When ' + rival + ' flashes RED, tap BLOCK!', 4000);
    blockBtn.classList.add('hint');
    let blocks = 0;
    for (let tries = 0; tries < 6 && blocks < 2; tries++) { await wait(900); if (await swing(1500, { noDamage: true })) { blocks++; await wait(500); setR('idle'); rv.set('idle'); } else g.say('Tap BLOCK while ' + rival + ' is glowing red!', 3000); }
    blockBtn.classList.remove('hint'); attackBtn.classList.add('hint');
    g.say('Great block! Now ' + rival + ' is wide open. Tap ATTACK!', 4000);
    await wait(300); setR('open'); rv.set('stagger');
    const hp0 = hp; const tp = performance.now();
    while (hp0 - hp < 2 && performance.now() - tp < 8000) await wait(80);
    attackBtn.classList.remove('hint'); setR('idle'); rv.set('idle');
    practice = false; hearts = HEARTS; force = 0; hitsTaken = 0; hp = cfg.hp; drawHud();
    await g.message('Ready?', 'Block the red flash, then ATTACK! Empty ' + rival + "'s energy bar to win.", 'Fight!');
    g.status('');

    // ---- the fight ----
    running = true; taunt('start');
    const t0 = performance.now();
    const clock = setInterval(() => { timeLeft = Math.max(0, cfg.seconds - (performance.now() - t0) / 1000); drawHud(); }, 250);
    const alive = () => hp > 0 && hearts > 0 && timeLeft > 0;
    let locked = 0;
    while (alive()) {
      const lvl = 1 - hp / cfg.hp; // faster as their energy drops
      // after a block they stay open for a moment
      while (alive() && rstate === 'open' && performance.now() < openT) await wait(50);
      if (!alive()) break;
      // a short calm (open, but only half damage), sometimes a guard
      if (rstate !== 'guard') { setR('idle'); rv.set('idle'); }
      const calm = cfg.calm * (1 - lvl * 0.35) * (0.7 + Math.random() * 0.6);
      const tc = performance.now(); aiNudge = false;
      while (alive() && performance.now() - tc < calm && !aiNudge) await wait(50);
      if (!alive()) break;
      if (aiNudge || rstate === 'guard' || Math.random() < cfg.guardChance) { setR('guard'); rv.set('block_high'); await wait(700 + Math.random() * 500); if (!alive()) break; }
      // the swing (sometimes two in a row later on)
      const warn = cfg.warn * (1 - lvl * 0.3);
      const ok = await swing(warn);
      if (ok && cfg.lock && locked < cfg.maxLocks && hp > 2 && Math.random() < cfg.lock) {
        locked++; await wait(150); const won = await lockFight();
        if (won) { g.say('You win the lock!'); rv.set('knockback', { ms: 500 }); hurtRival(1.5); setR('open'); openHits = 0; openT = performance.now() + cfg.openMs * 0.8; }
        else { g.say(rival + ' shoves you back!'); hearts--; hitsTaken++; me.set('knockback', { ms: 500 }); setR('idle'); drawHud(); }
      } else if (!ok && cfg.combo && lvl > 0.4 && Math.random() < 0.5 && alive()) { await wait(250); await swing(warn * 0.85); }
    }
    running = false; clearInterval(clock); $('.rv-say').classList.remove('show'); window.removeEventListener('keydown', keys);
    const win = hp <= 0;
    if (win) { rv.set('stagger'); me.set('victory'); } else { rv.set('victory'); me.set('stagger'); }
    await wait(1000);
    if (win && hitsTaken === 0 && ctx.trophy) ctx.trophy('untouchable');
    if (win && myBlade === 'kazoo' && ctx.trophy) ctx.trophy('kazoo_knight');
    return g.finish(win, cfg.winText(rival), hearts <= 0 ? rival + ' knocks your saber away!' : 'Time is up!');
  });
}
duel('duel_1', { title: 'Duel 1', bg: 'market_street', hp: 8, openHits: 2, seconds: 90, warn: 1100, blockMs: 550, openMs: 1700, calm: 1300, guardChance: 0.15, lock: 0.15, maxLocks: 1, lockPull: 0.4, combo: false, winText: (r) => r + "'s saber goes flying!" });
duel('duel_2', { title: 'Duel 2', bg: 'asteroid_innerdoor', hp: 10, openHits: 2, seconds: 90, warn: 950, blockMs: 500, openMs: 1500, calm: 1150, guardChance: 0.25, lock: 0.2, maxLocks: 2, lockPull: 0.5, combo: true, winText: (r) => r + ' tumbles backward!' });
duel('duel_3', { title: 'Final Duel', bg: 'heart_hall', hp: 12, openHits: 2, seconds: 110, warn: 850, blockMs: 480, openMs: 1400, calm: 1000, guardChance: 0.3, lock: 0.25, maxLocks: 2, lockPull: 0.6, combo: true, winText: (r) => r + ' slides across the floor, saber rolling away!' });
