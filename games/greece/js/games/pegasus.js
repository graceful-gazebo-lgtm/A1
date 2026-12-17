// Pegasus sky flight (Mount Helicon): drag to steer, collect laurel leaves, fly through the cloud with the right answer.
(function () {
  const W = 1180;
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  // Hard end of grade 2 and up (Dec 11 audit): no more single-digit sums.
  // Round 1: crossing a ten and adding/taking tens. Round 2: two-digit with regrouping, missing numbers.
  // Round 3: hundreds, doubles and halves, small times tables.
  function question(r) {
    let text, ans;
    const kind = rnd(0, 3);
    if (r === 1) {
      if (kind === 0) { const a = rnd(2, 6) * 10 + rnd(3, 9), b = rnd(11 - (a % 10), 9); text = a + ' + ' + b; ans = a + b; }
      else if (kind === 1) { const a = rnd(3, 8) * 10 + rnd(0, 7), b = rnd((a % 10) + 1, 9); text = a + ' − ' + b; ans = a - b; }
      else if (kind === 2) { const a = rnd(12, 59), b = rnd(2, 4) * 10; text = a + ' + ' + b; ans = a + b; }
      else { const a = rnd(45, 98), b = rnd(2, 4) * 10; text = a + ' − ' + b; ans = a - b; }
    } else if (r === 2) {
      if (kind === 0) { const a = rnd(2, 5) * 10 + rnd(4, 9), b = rnd(1, 3) * 10 + rnd(11 - (a % 10), 9); text = a + ' + ' + b; ans = a + b; }
      else if (kind === 1) { let a = rnd(52, 94), b = rnd(17, a - 12); if (a % 10 >= b % 10) b = Math.min(a - 10, b + (a % 10 - b % 10) + 1); text = a + ' − ' + b; ans = a - b; }
      else if (kind === 2) { const a = rnd(15, 48), t = a + rnd(13, 39); text = a + ' + ? = ' + t; ans = t - a; }
      else { const t = rnd(31, 80), b = rnd(12, t - 10); text = '? − ' + b + ' = ' + (t - b); ans = t; }
    } else {
      if (kind === 0) { const a = rnd(2, 9) * 100 + rnd(1, 9) * 10, b = rnd(3, 9) * 10; const plus = Math.random() < 0.5 || a - b < 100; text = a + (plus ? ' + ' : ' − ') + b; ans = plus ? a + b : a - b; }
      else if (kind === 1) { const n = rnd(16, 49); if (Math.random() < 0.5) { text = 'double ' + n; ans = n * 2; } else { text = 'half of ' + (n * 2); ans = n; } }
      else if (kind === 2) { const a = rnd(2, 5), b = rnd(3, 10), m = [2, 5, 10][rnd(0, 2)]; const x = Math.random() < 0.5 ? m : a; text = x + ' × ' + b; ans = x * b; }
      else { const b = rnd(23, 77); text = '100 − ' + b; ans = 100 - b; }
    }
    const wrong = new Set();
    while (wrong.size < 2) { const d = [1, 2, 10, -1, -2, -10][rnd(0, 5)]; const w = ans + d; if (w > 0 && w !== ans) wrong.add(w); }
    return { text, ans, opts: [ans, ...wrong].sort(() => Math.random() - 0.5) };
  }

  G.games.pegasus = {
    start(host, ctx) {
      const cv = document.createElement('canvas'); cv.className = 'mg';
      const H = host.clientHeight || 740; cv.width = W * 2; cv.height = H * 2; host.append(cv);
      const c = cv.getContext('2d'); c.scale(2, 2);
      const need = 5, ts = ctx.timeScale || 0.6;
      const speed = 260 * (ts === 0 ? 0.6 : Math.max(ts, 0.6)) * (ctx.round === 3 ? 1.1 : 1);
      const lanes = [H * 0.25, H * 0.52, H * 0.79];
      const st = { y: H / 2, ty: H / 2, t: 0, leaves: 0, correct: 0, items: [], q: null, gateX: null, nextGate: 3, nextLeaf: 1, msg: 'Drag up and down to fly!', msgT: 3 };
      let raf = 0, last = performance.now(), alive = true;
      const setY = (e) => { const r = cv.getBoundingClientRect(); st.ty = Math.max(60, Math.min(H - 50, (e.clientY - r.top) / r.height * H)); };
      cv.addEventListener('pointerdown', setY);
      cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') setY(e); });
      const clouds = Array.from({ length: 8 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.4 + Math.random() * 0.6 }));

      function spawnGate() {
        st.q = question(ctx.round);
        // thinking time: the sum shows first, the answer clouds arrive a few seconds later
        st.q.gateAt = st.t + (ctx.timeScale === 0 ? 6 : ctx.round === 1 ? 2.5 : 3.5);
        st.msg = st.q.text.includes('?') ? st.q.text + '   (what is ?)' : st.q.text + ' = ?'; st.msgT = 99;
      }
      function update(dt) {
        st.t += dt;
        st.y += (st.ty - st.y) * Math.min(1, dt * 8);
        clouds.forEach((k) => { k.x -= speed * 0.3 * k.s * dt; if (k.x < -150) { k.x = W + 100; k.y = Math.random() * H; } });
        if (!st.q && st.t > st.nextGate) spawnGate();
        if (st.q && st.q.gateAt && st.t > st.q.gateAt) { st.q.opts.forEach((v, i) => st.items.push({ kind: 'gate', v, x: W + 120, y: lanes[i] })); st.q.gateAt = 0; }
        if (st.t > st.nextLeaf) { st.nextLeaf = st.t + 0.5 + Math.random() * 0.6; st.items.push({ kind: 'leaf', x: W + 40, y: rnd(70, H - 60) }); }
        let gateResolved = false;
        st.items.forEach((it) => {
          it.x -= speed * dt;
          if (it.done) return;
          if (it.kind === 'leaf' && Math.abs(it.x - 230) < 40 && Math.abs(it.y - st.y) < 45) { it.done = true; st.leaves++; ctx.sfx('coin'); }
          if (it.kind === 'gate' && it.x < 240 && !gateResolved) {
            // decide which gate he flew through: the nearest lane
            const lane = lanes.reduce((bi, y, i) => (Math.abs(y - st.y) < Math.abs(lanes[bi] - st.y) ? i : bi), 0);
            const gates = st.items.filter((g) => g.kind === 'gate' && !g.done);
            const hit = gates.find((g) => g.y === lanes[lane]);
            gates.forEach((g) => { g.done = true; g.flash = g === hit ? (hit.v === st.q.ans ? 'good' : 'bad') : (g.v === st.q.ans ? 'show' : ''); });
            gateResolved = true;
            if (hit && hit.v === st.q.ans) { st.correct++; ctx.sfx('good'); st.msg = ['Yes!', 'Neeeigh! Correct!', 'Great flying!', 'Right on!'][st.correct % 4]; }
            else { ctx.sfx('bad'); st.msg = 'Oops! ' + (st.q.text.includes('?') ? st.q.text.replace('?', st.q.ans) : st.q.text + ' = ' + st.q.ans); }
            st.msgT = 1.8; st.q = null; st.nextGate = st.t + 3.5;
            if (st.correct >= need) { st.msg = 'Pegasus does a happy loop!'; setTimeout(() => { if (!alive) return; if (ctx.round === 3) ctx.trophy('cloud_rider'); ctx.done({}); }, 1200); alive = 'ending'; }
          }
        });
        st.items = st.items.filter((it) => it.x > -120);
        st.msgT -= dt;
      }
      function draw() {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5aa8e0'); g.addColorStop(1, '#cfe8f8');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        const bgi = ctx.art.img('greece_bg_island_helicon');
        if (ctx.art.ready(bgi)) { const sc = Math.max(W / bgi.naturalWidth, H / bgi.naturalHeight), bw = bgi.naturalWidth * sc, bh = bgi.naturalHeight * sc; c.drawImage(bgi, (W - bw) / 2, (H - bh) / 2, bw, bh); c.fillStyle = 'rgba(255,240,220,.12)'; c.fillRect(0, 0, W, H); }
        c.font = '90px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        clouds.forEach((k, ki) => { const ci = ctx.art.img('greece_cloud_' + (ki % 3 + 1)); if (ctx.art.ready(ci)) { const w = 120 + 160 * k.s, h = w * ci.naturalHeight / ci.naturalWidth; c.globalAlpha = 0.85; c.drawImage(ci, k.x - w / 2, k.y - h / 2, w, h); } else { c.globalAlpha = 0.6; c.font = (80 * k.s + 40) + 'px sans-serif'; c.fillText('☁️', k.x, k.y); } });
        c.globalAlpha = 1;
        st.items.forEach((it) => {
          if (it.kind === 'leaf') { if (!it.done) { const li = ctx.art.img('greece_item_laurel'); if (ctx.art.ready(li)) { c.save(); c.translate(it.x, it.y); c.rotate(Math.sin(st.t * 3 + it.x / 50) * 0.3); c.drawImage(li, -28, -26, 56, 52); c.restore(); } else { c.font = '40px sans-serif'; c.fillText('🌿', it.x, it.y); } } return; }
          c.fillStyle = it.flash === 'good' ? '#7fe0a0' : it.flash === 'bad' ? '#ff9a8a' : it.flash === 'show' ? '#ffe08a' : '#ffffff';
          const gi = ctx.art.img('greece_cloud_2');
          if (ctx.art.ready(gi)) { const w = 210, h = w * gi.naturalHeight / gi.naturalWidth; c.drawImage(gi, it.x - w / 2, it.y - h / 2 - 6, w, h); if (it.flash) { c.globalAlpha = 0.55; c.beginPath(); c.ellipse(it.x, it.y, 80, 52, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; } }
          else { c.beginPath(); c.ellipse(it.x, it.y, 85, 62, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#8ab0d0'; c.lineWidth = 4; c.stroke(); }
          c.fillStyle = '#1f3a5a'; c.font = '700 44px "Space Grotesk", sans-serif'; c.fillText(it.v, it.x, it.y + 2);
        });
        // Pegasus
        const u = ctx.art.url('greece_char_pegasus');
        if (u && !st.img) { st.img = new Image(); st.img.src = u; }
        if (st.img && st.img.complete && st.img.naturalWidth) { const ph = 170, pw = ph * st.img.naturalWidth / st.img.naturalHeight; c.drawImage(st.img, 235 - pw / 2, st.y - ph * 0.6 + Math.sin(st.t * 6) * 4, pw, ph); }
        else { c.font = '90px sans-serif'; c.save(); c.translate(230, st.y + Math.sin(st.t * 8) * 4); c.scale(-1, 1); c.fillText('🐎', 0, 0); c.restore(); c.font = '50px sans-serif'; c.fillText('🪽', 225, st.y - 40 + Math.sin(st.t * 12) * 6); }
        c.textBaseline = 'alphabetic';
        // banner
        c.fillStyle = 'rgba(20,24,43,.9)'; G.roundRect(c, W / 2 - 260, 14, 520, 64, 16); c.fill();
        c.fillStyle = '#fff'; c.font = '700 34px "Space Grotesk", sans-serif'; c.textAlign = 'center';
        c.fillText(st.q ? (st.q.text.includes('?') ? st.q.text : st.q.text + ' = ?') : 'Fly through the right cloud!', W / 2, 58);
        c.fillStyle = 'rgba(20,24,43,.85)'; G.roundRect(c, W - 250, 14, 230, 64, 14); c.fill();
        c.fillStyle = '#ffd166'; c.font = '700 24px "Space Grotesk", sans-serif';
        c.fillText('☁️ ' + st.correct + '/' + need + '   🌿 ' + st.leaves, W - 135, 55);
        if (!st.q && st.msgT > 0 && st.t > 0.5) { c.fillStyle = 'rgba(20,24,43,.85)'; G.roundRect(c, W / 2 - 230, H - 90, 460, 56, 14); c.fill(); c.fillStyle = '#fff'; c.font = '700 26px "Space Grotesk", sans-serif'; c.fillText(st.msg, W / 2, H - 52); }
      }
      function frame(now) {
        if (!alive) return;
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (!G.paused) update(dt); draw(); raf = requestAnimationFrame(frame);
      }
      const tip = (t) => t.includes('×') ? 'Times means groups: ' + t.replace(' × ', ' groups of ') + '. Count by that number.'
        : t.startsWith('double') ? 'Double means add it to itself. Double the tens, then double the ones, then put them together.'
        : t.startsWith('half') ? 'Half means 2 equal parts. Halve the tens, then halve the ones.'
        : t.startsWith('100') ? 'Count up from the small number to the next ten, then jump by tens to 100.'
        : t.includes('?') ? 'Missing number: count up from the smaller number to the bigger one.'
        : t.includes('+') ? 'Add the tens first, then the ones. If the ones make more than 10, carry a ten.'
        : 'Take away the tens first, then the ones. Need more ones? Break a ten into ten ones.';
      ctx.setHint(() => { if (st.q) ctx.toast('Hint: ' + tip(st.q.text)); else ctx.toast('Grab the 🌿 leaves while you wait for the next sum.'); });
      raf = requestAnimationFrame(frame);
      return () => { alive = false; cancelAnimationFrame(raf); };
    }
  };
})();
