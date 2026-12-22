// Side-scrolling sail runs: 3 lanes, tap a lane (or drag) to steer.
// G.runner is shared by the two travel legs (G.sail) and the Strait of Messina mini-game.
(function () {
  const W = 1180, LANES = 3;
  const EMOJI_ART = { '🪨': 'greece_item_searock', '🪙': 'greece_item_coin', '🐬': 'greece_prop_dolphin' };

  function boatImage(boat) {
    const cv = G.art.boatCanvas(boat, 230);
    if (cv) { cv.complete = true; return cv; }
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(G.art.boat(boat, 230));
    return im;
  }

  // opts: {host, top, bottom, boat, speed, duration, theme, spawn(t, api) -> items, onHit(item, api), onCoin, onEnd(stats), hud(stats)}
  G.runner = function (opts) {
    const host = opts.host;
    const cv = document.createElement('canvas'); cv.className = 'mg';
    const H = host.clientHeight || 740;
    cv.width = W * 2; cv.height = H * 2; host.append(cv);
    const c = cv.getContext('2d'); c.scale(2, 2);
    const top = opts.top || 150, bottom = H - 70;
    const laneY = (i) => top + (bottom - top) * (i + 0.5) / LANES;
    const boatIm = boatImage(opts.boat);
    const bgIm = opts.bg ? G.art.img(opts.bg) : null;
    const st = { lane: 1, y: laneY(1), t: 0, coins: 0, hits: 0, items: [], over: false, pull: 0, shake: 0, flash: 0 };
    const speed = opts.speed || 330;
    let last = performance.now(), raf = 0, stopped = false;

    function setLaneFromY(py) {
      const r = cv.getBoundingClientRect();
      const y = (py - r.top) / r.height * H;
      st.lane = Math.max(0, Math.min(LANES - 1, Math.floor((y - top) / ((bottom - top) / LANES))));
    }
    const free = () => { if (st.stuck && st.lane !== st.stuckLane) { st.stuck = false; st.safe = 1.3 /* a moment of safe water after steering off */; G.audio.sfx('splash'); } };
    const down = (e) => { setLaneFromY(e.clientY); free(); if (!G.audio.kit('oar', { vol: 0.7 })) G.audio.sfx('tap'); };
    const move = (e) => { if (e.buttons || e.pointerType === 'touch') { setLaneFromY(e.clientY); free(); } };
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move);

    const api = {
      st, laneY, top, bottom, H,
      add(item) { st.items.push(item); },
      end() { if (st.over) return; st.over = true; setTimeout(() => { stop(); opts.onEnd && opts.onEnd(st); }, 500); },
      ctx: c
    };

    function frame(now) {
      if (stopped) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      // opts.stick (the two sail legs): a rock holds the boat until Avi steers into another lane, so the run cannot finish by itself
      if (!st.paused && !G.paused && !st.stuck) { st.t += dt; update(dt); } else if (st.stuck) st.stuckFor += dt;
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update(dt) {
      if (opts.spawn) opts.spawn(st.t, api, dt);
      // steer toward lane (Sirens pull adds drift)
      const target = laneY(st.lane) + st.pull;
      st.y += (target - st.y) * Math.min(1, dt * 9);
      const bx = 230, by = st.y;
      st.items.forEach((it) => {
        it.x -= (it.speed !== undefined ? it.speed : speed) * dt;
        if (it.update) it.update(dt, api);
        if (it.dead || it.hit) return;
        const near = Math.abs(it.x - bx) < (it.r || 40) && Math.abs(it.y - by) < (it.ry || 42);
        if (near && (it.active === undefined || it.active) && (it.kind === 'coin' || !(st.safe > 0))) {
          if (it.kind === 'coin') { it.dead = true; st.coins++; G.audio.sfx('coin'); }
          else { it.hit = true; st.hits++; st.shake = 0.4; G.audio.sfx(it.kind === 'head' ? 'scylla' : 'rock'); opts.onHit && opts.onHit(it, api); if (opts.stick) { st.stuck = true; st.stuckLane = st.lane; st.stuckFor = 0; } }
        }
      });
      st.items = st.items.filter((it) => it.x > -120 && !it.dead);
      st.safe = Math.max(0, (st.safe || 0) - dt); st.shake = Math.max(0, st.shake - dt); st.flash = Math.max(0, st.flash - dt);
      if (opts.duration && st.t >= opts.duration) api.end();
    }
    function draw() {
      const th = opts.theme || {};
      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, th.sky || '#8fd3e8'); g.addColorStop(top / H, th.sky2 || '#cfeaf5');
      g.addColorStop(top / H + 0.001, th.sea || '#2a7ab0'); g.addColorStop(1, th.sea2 || '#164a78');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (G.art.ready(bgIm)) {
        // the picture's waterline (opts.bgHorizon, 0..1 of its height) is lined up just above the top lane;
        // below the picture's bottom edge it continues as a mirrored copy of its own sea
        const sc = H / bgIm.naturalHeight; let tw = bgIm.naturalWidth * sc, dh = H;
        if (opts.bgStatic && tw < W) { dh = H * W / tw; tw = W; }
        const offY = opts.bgHorizon ? Math.min(0, top - 10 - opts.bgHorizon * dh) : 0;
        const off = opts.bgStatic ? (tw - W) / 2 : (st.t * speed * 0.3) % tw;
        const paint = () => { for (let x = -off; x < W; x += tw) c.drawImage(bgIm, x, offY, tw + 1, dh); };
        paint();
        // fill below with the picture's bottom band of open sea, mirrored back and forth
        const band = 0.2, sh = bgIm.naturalHeight * band, bh = dh * band;
        for (let y = offY + dh, k = 0; y < H; y += bh, k++) {
          for (let x = -off; x < W; x += tw) {
            if (k % 2 === 0) { c.save(); c.translate(0, 2 * y + bh); c.scale(1, -1); c.drawImage(bgIm, 0, bgIm.naturalHeight - sh, bgIm.naturalWidth, sh, x, y, tw + 1, bh); c.restore(); }
            else c.drawImage(bgIm, 0, bgIm.naturalHeight - sh, bgIm.naturalWidth, sh, x, y, tw + 1, bh);
          }
        }
      }
      if (opts.drawBack) opts.drawBack(c, st, api);
      // Three clear lanes (Dec 18, Julian: the boat didn't line up with the lanes). The old six wave rows
      // looked like six lanes; now each lane has one waterline that the boat and the rocks sit on,
      // faint dashed dividers between lanes, and a soft glow on the lane the boat is steering to.
      const laneH = (bottom - top) / LANES;
      c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, top + st.lane * laneH + 4, W, laneH - 8);
      c.strokeStyle = 'rgba(255,255,255,.42)'; c.lineWidth = 2.5; c.setLineDash([18, 22]); c.lineDashOffset = (st.t * speed * 0.6) % 40;
      for (let i = 1; i < LANES; i++) { const y = top + i * laneH; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.setLineDash([]);
      c.strokeStyle = bgIm ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.35)'; c.lineWidth = 3;
      for (let row = 0; row < LANES; row++) {
        const y = laneY(row) + 36;
        c.beginPath();
        for (let x = -40; x < W + 40; x += 40) {
          const ox = x - ((st.t * speed * 0.6) % 40);
          c.moveTo(ox, y); c.quadraticCurveTo(ox + 10, y - 7, ox + 20, y);
        }
        c.stroke();
      }
      st.items.forEach((it) => drawItem(it));
      // boat
      const sh = st.shake > 0 ? Math.sin(st.t * 80) * 6 : 0;
      const bob = Math.sin(st.t * 4) * 4;
      if (boatIm.complete) {
        const bw = 230, bh = boatIm.width && boatIm.height ? bw * boatIm.height / boatIm.width : 150;
        c.drawImage(boatIm, 230 - 115 + sh, st.y + 34 - bh + bob, bw, bh);
      }
      if (st.tug > 0) { c.globalAlpha = Math.min(1, st.tug); c.fillStyle = '#ffe9a8'; c.font = '700 40px sans-serif'; c.textAlign = 'center'; c.fillText('♪ ♫ ♪', 230, st.y - 120 - (1.2 - st.tug) * 30); c.globalAlpha = 1; c.textAlign = 'left'; }
      if (st.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + st.flash + ')'; c.fillRect(0, 0, W, H); }
      if (opts.drawFront) opts.drawFront(c, st, api);
      if (st.stuck) {
        const up = st.lane > 0 ? st.lane - 1 : 1, y = laneY(up), pulse = 0.55 + 0.35 * Math.sin(st.stuckFor * 6);
        c.fillStyle = 'rgba(255,209,102,' + (0.18 * pulse + 0.1) + ')'; c.fillRect(0, top + up * ((bottom - top) / LANES) + 4, W, (bottom - top) / LANES - 8);
        c.fillStyle = 'rgba(20,24,43,.9)'; roundRect(c, W / 2 - 330, y - 34, 660, 60, 18); c.fill();
        c.fillStyle = '#ffd166'; c.font = '700 26px "Space Grotesk", sans-serif'; c.textAlign = 'center'; c.fillText('Stuck on a rock! Tap another lane to steer off.', W / 2, y + 5); c.textAlign = 'left';
      }
      // hud
      c.fillStyle = 'rgba(20,24,43,.85)'; roundRect(c, W - 250, 14, 230, 52, 14); c.fill();
      c.fillStyle = '#fff'; c.font = '700 22px "Space Grotesk", sans-serif'; c.textAlign = 'left';
      const coinIm = G.art.img('greece_item_coin');
      if (!opts.hudText && G.art.ready(coinIm)) { c.drawImage(coinIm, W - 238, 22, 36, 36); c.fillText('' + st.coins, W - 192, 48); }
      else c.fillText((opts.hudText ? opts.hudText(st) : '🪙 ' + st.coins), W - 235, 48);
      if (opts.duration) {
        const p = Math.min(1, st.t / opts.duration);
        c.fillStyle = 'rgba(20,24,43,.7)'; roundRect(c, 20, 20, 400, 22, 11); c.fill();
        c.fillStyle = '#ffd166'; roundRect(c, 20, 20, 400 * p, 22, 11); c.fill();
        c.font = '22px sans-serif'; c.fillText('⛵', 20 + 400 * p - 14, 40);
      }
    }
    function drawItem(it) {
      if (it.draw) return it.draw(c, it, api);
      const art = G.art.img(EMOJI_ART[it.emoji]);
      if (G.art.ready(art)) {
        const s = (it.size || 60) * (it.kind === 'coin' ? 1.05 : 1.5), w = s * Math.min(1.6, art.naturalWidth / art.naturalHeight), h = w * art.naturalHeight / art.naturalWidth;
        c.globalAlpha = it.hit ? 0.4 : 1;
        c.save(); c.translate(it.x, it.y);
        if (it.kind === 'coin') c.scale(Math.cos(performance.now() / 260 + it.x / 90), 1); // spinning coin
        if (it.kind === 'deco') c.rotate(Math.sin(performance.now() / 300) * 0.25);
        c.drawImage(art, -w / 2, -h / 2, w, h); c.restore(); c.globalAlpha = 1; return;
      }
      c.font = (it.size || 60) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.globalAlpha = it.hit ? 0.4 : 1;
      c.fillText(it.emoji, it.x, it.y);
      c.globalAlpha = 1; c.textBaseline = 'alphabetic';
    }
    function stop() { stopped = true; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); }
    api.stop = stop;
    raf = requestAnimationFrame(frame);
    return api;
  };

  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  G.roundRect = roundRect;

  // Travel legs: always played on the two sail legs. No failing: bumps just cost a coin.
  G.sail = {
    start(host, o) {
      host.innerHTML = '';
      const kind = o.kind;
      const ts = o.timeScale || 1;
      const theme = kind === 'storm'
        ? { sky: '#3a4a60', sky2: '#6a7a90', sea: '#2a4a6a', sea2: '#10283f' }
        : { sky: '#f6b88a', sky2: '#ffd8b8', sea: '#2a7ab0', sea2: '#164a78' };
      const intro = document.createElement('div'); intro.className = 'mg-center';
      intro.innerHTML = '<div class="mg-msg">' + (kind === 'storm'
        ? '🌩️ Poseidon is still cross with Odysseus\'s sailors! Tap the top, middle or bottom of the sea to dodge the rocks.'
        : '🎶 The Sirens are singing! Now and then their song pulls your boat up one lane toward their rock. Tap a lane to steer back, and grab the drachmas.') +
        (o.again ? '<br><small>You have crossed this sea before, so this time the drachmas are mostly for fun: up to 5 Gems.</small>' : '') + '</div>';
      const go = document.createElement('button'); go.className = 'btn primary'; go.textContent = 'Set sail!';
      intro.append(go); host.append(intro);
      if (!G.art.scene(host, 'greece_bg_sail_' + kind)) host.style.background = theme.sea;
      go.onclick = () => {
        intro.remove(); G.audio.sfx('set_sail');
        let nextSpawn = 0.8, nextBolt = 3;
        G.runner({
          host, boat: o.boat, theme, duration: 30, stick: true, bg: 'greece_bg_sail_' + kind, bgHorizon: kind === 'sirens' ? 0.45 : 0, speed: ts ? 320 * Math.max(ts, 0.6) : 220,
          spawn(t, a, dt) {
            if (t > nextSpawn && t < 28) {
              nextSpawn = t + 0.9 + Math.random() * 0.6;
              const lane = Math.floor(Math.random() * 3);
              a.add({ kind: 'rock', emoji: '🪨', x: 1260, y: a.laneY(lane), size: 70 });
              const cl = (lane + 1 + Math.floor(Math.random() * 2)) % 3;
              for (let i = 0; i < 3; i++) a.add({ kind: 'coin', emoji: '🪙', x: 1260 + 60 + i * 70, y: a.laneY(cl), size: 38, r: 34 });
              if (kind === 'sirens' && Math.random() < 0.25) a.add({ kind: 'deco', emoji: '🐬', x: 1300, y: a.top - 20, size: 50, active: false });
            }
            if (kind === 'storm' && t > nextBolt) { nextBolt = t + 4 + Math.random() * 3; a.st.flash = 0.7; G.audio.sfx('lightning'); }
            if (kind === 'sirens') { // the song tugs the boat one whole lane toward the Sirens' rock now and then (never leaves it between lanes)
              if (a.st.nextTug === undefined) a.st.nextTug = 5;
              if (t > a.st.nextTug) { a.st.nextTug = t + 4.5 + Math.random() * 2.5; if (a.st.lane > 0) { a.st.lane--; a.st.tug = 1.2; G.audio.sfx('tap'); } }
              a.st.tug = Math.max(0, (a.st.tug || 0) - dt);
            }
          },
          onHit(it, a) { if (a.st.coins > 0) a.st.coins--; },
          drawBack(c, st, a) {
            if (kind === 'sirens') { c.textAlign = 'center'; if (!G.art.url('greece_bg_sail_sirens')) { c.font = '90px sans-serif'; c.fillText('🧜‍♀️', 1000 - (st.t * 20 % 1400), a.top - 10); } c.fillStyle = '#ffe6a8'; c.font = '34px sans-serif'; c.fillText('♪ ♫ ♪', 1000 - (st.t * 20 % 1400) + 40, a.top - 70 + Math.sin(st.t * 3) * 8); }
            const pz = kind === 'storm' && G.art.img('greece_char_poseidon');
            if (G.art.ready(pz)) { const ph = 330, pw = ph * pz.naturalWidth / pz.naturalHeight; c.globalAlpha = 0.5 + 0.2 * Math.sin(st.t * 0.7); c.drawImage(pz, 1180 - pw - 20, a.top + 40 - ph + Math.sin(st.t * 1.2) * 8, pw, ph); c.globalAlpha = 1; }
            if (kind === 'storm' && !G.art.url('greece_bg_sail_storm')) { c.font = '70px sans-serif'; c.textAlign = 'center'; c.fillText('🌩️', 300 + Math.sin(st.t * 0.3) * 200, 70); c.fillText('🔱', 900, a.top - 20 + Math.sin(st.t * 2) * 10); }
          },
          onEnd(st) { G.audio.sfx('star'); o.onDone({ coins: st.coins }); }
        });
      };
    }
  };
})();
