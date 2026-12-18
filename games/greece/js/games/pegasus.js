// Pegasus sky flight (Mount Helicon): chase view from behind; drag left/right to steer into the cloud with the right answer.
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
      // Chase view (Dec 17, Julian: "fly into the gates"): Pegasus seen from behind near the bottom,
      // answer clouds rise from the horizon and rush toward the screen in 3 lanes. Drag/tap left-right to steer.
      const cv = document.createElement('canvas'); cv.className = 'mg';
      const H = host.clientHeight || 740; cv.width = W * 2; cv.height = H * 2; host.append(cv);
      const c = cv.getContext('2d'); c.scale(2, 2);
      const need = 5, ts = ctx.timeScale || 0.6;
      const FAR = 14, NEAR = 1, HY = H * 0.36, PY = H * 0.74, LANE = 330;  // horizon y, Pegasus y, lane spacing at z=1
      const zSpeed = 2.6 * (ts === 0 ? 0.6 : Math.max(ts, 0.6)) * (ctx.round === 3 ? 1.1 : 1);
      const proj = (x, z, lift = 0) => { const k = 1 / z; return { x: W / 2 + x * LANE * k, y: HY + (PY - HY - lift) * k, k }; };
      const st = { x: 0, tx: 0, vx: 0, t: 0, leaves: 0, correct: 0, items: [], q: null, nextGate: 2.5, nextLeaf: 0.8, msg: 'Drag left and right to steer!', msgT: 3 };
      let raf = 0, last = performance.now(), alive = true;
      const setX = (e) => { const r = cv.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * W; st.tx = Math.max(-1.25, Math.min(1.25, (px - W / 2) / LANE)); };
      // Dec 18 (Julian: clouds came too fast to do the sum): answer clouds fly in, then WAIT at a readable
      // distance. They only rush in when the player taps one (or after a long, generous wait).
      const HOLD = 1.7, holdFor = ctx.timeScale === 0 ? 1e9 : ctx.round === 1 ? 20 : ctx.round === 2 ? 30 : 40;
      cv.addEventListener('pointerdown', (e) => {
        setX(e);
        const gates = st.items.filter((g) => g.kind === 'gate' && !g.done && g.z <= HOLD + 0.01);
        if (!gates.length || st.go) return;
        const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H;
        const hit = gates.find((g) => { const p = proj(g.x, g.z, 120); return Math.abs(px - p.x) < 150 * p.k + 30 && Math.abs(py - p.y) < 110 * p.k + 30; });
        if (hit) { st.tx = hit.x; st.go = true; ctx.sfx('tap'); }
      });
      cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') setX(e); });
      // scenery clouds drift past on both sides
      const scen = Array.from({ length: 10 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (2.2 + Math.random() * 2.5), z: 1 + Math.random() * FAR, lift: -80 + Math.random() * 380, n: i % 3 + 1 }));

      function spawnGate() {
        st.q = question(ctx.round);
        // thinking time: the sum shows first, the answer clouds appear on the horizon a few seconds later
        st.q.gateAt = st.t + (ctx.timeScale === 0 ? 5 : ctx.round === 1 ? 1.5 : 2.5);
      }
      function update(dt) {
        st.t += dt;
        const ox = st.x; st.x += (st.tx - st.x) * Math.min(1, dt * 7); st.vx = (st.x - ox) / Math.max(dt, 0.001);
        scen.forEach((k) => { k.z -= zSpeed * 0.8 * dt; if (k.z < 0.6) { k.z = FAR + Math.random() * 3; k.x = (Math.random() < 0.5 ? 1 : -1) * (2.2 + Math.random() * 2.5); } });
        if (!st.q && st.t > st.nextGate) spawnGate();
        if (st.q && st.q.gateAt && st.t > st.q.gateAt) { st.q.opts.forEach((v, i) => st.items.push({ kind: 'gate', v, x: i - 1, z: FAR })); st.q.gateAt = 0; st.go = false; st.holdT = 0; }
        if (st.t > st.nextLeaf) { st.nextLeaf = st.t + 0.7 + Math.random() * 0.8; st.items.push({ kind: 'leaf', x: rnd(-1, 1), z: FAR, lift: rnd(0, 90) }); }
        const lane = Math.max(-1, Math.min(1, Math.round(st.x)));
        let gateResolved = false;
        st.items.forEach((it) => {
          if (it.kind === 'gate' && !it.done && !st.go) { // fly in fast, then hover and wait for a tap
            it.z = Math.max(HOLD, it.z - zSpeed * 2.2 * dt);
            if (it.z <= HOLD) { st.holdT += dt / 3; if (st.holdT > holdFor) st.go = true; }
            return;
          }
          it.z -= zSpeed * (it.kind === 'gate' ? 1.3 : 1) * dt;
          if (it.done) return;
          if (it.kind === 'leaf' && it.z < 1.15) { it.done = true; if (it.x === lane) { it.got = true; st.leaves++; ctx.sfx('leaf'); } }
          if (it.kind === 'gate' && it.z < 1.15 && !gateResolved) {
            const gates = st.items.filter((g) => g.kind === 'gate' && !g.done);
            const hit = gates.find((g) => g.x === lane);
            gates.forEach((g) => { g.done = true; g.flash = g === hit ? (hit.v === st.q.ans ? 'good' : 'bad') : (g.v === st.q.ans ? 'show' : ''); });
            gateResolved = true;
            if (hit && hit.v === st.q.ans) { st.correct++; ctx.sfx('good'); G.fx && G.fx.burst && G.fx.burst(W / 2, PY - 60); st.msg = ['Yes!', 'Neeeigh! Correct!', 'Great flying!', 'Right on!'][st.correct % 4]; }
            else { ctx.sfx('bad'); st.msg = 'Oops! ' + (st.q.text.includes('?') ? st.q.text.replace('?', st.q.ans) : st.q.text + ' = ' + st.q.ans); }
            st.msgT = 2; st.q = null; st.nextGate = st.t + 2.2;
            if (st.correct >= need) { st.msg = 'Pegasus does a happy loop!'; setTimeout(() => { if (!alive) return; if (ctx.round === 3) ctx.trophy('cloud_rider'); ctx.done({}); }, 1200); alive = 'ending'; }
          }
        });
        st.items = st.items.filter((it) => it.z > 0.45);
        st.msgT -= dt;
      }
      function cloudImg(n, x, y, w, alpha) {
        const ci = ctx.art.img('greece_cloud_' + n);
        c.globalAlpha = alpha;
        if (ctx.art.ready(ci)) { const h = w * ci.naturalHeight / ci.naturalWidth; c.drawImage(ci, x - w / 2, y - h / 2, w, h); }
        else { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, w / 2, w / 3, 0, 0, Math.PI * 2); c.fill(); }
        c.globalAlpha = 1;
      }
      function draw() {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5aa8e0'); g.addColorStop(1, '#cfe8f8');
        c.fillStyle = g; c.fillRect(0, 0, W, H);
        const bgi = ctx.art.img('greece_bg_island_helicon');
        if (ctx.art.ready(bgi)) {
          // the mountain sways gently as Pegasus banks
          const sc = Math.max(W / bgi.naturalWidth, H / bgi.naturalHeight) * 1.12, bw = bgi.naturalWidth * sc, bh = bgi.naturalHeight * sc;
          c.save(); c.translate(W / 2, H / 2); c.rotate(-st.vx * 0.012); c.drawImage(bgi, -bw / 2 - st.x * 40, -bh / 2, bw, bh); c.restore();
          c.fillStyle = 'rgba(255,240,220,.12)'; c.fillRect(0, 0, W, H);
        }
        c.textAlign = 'center'; c.textBaseline = 'middle';
        // everything with depth, far to near
        const all = scen.map((k) => ({ s: 1, k })).concat(st.items.map((it) => ({ s: 0, k: it }))).sort((a, b) => b.k.z - a.k.z);
        all.forEach(({ s, k }) => {
          const fade = Math.min(1, (FAR + 1 - k.z) / 3);
          if (s) { const p = proj(k.x, k.z, k.lift); cloudImg(k.n, p.x, p.y, 420 * p.k, 0.85 * fade); return; }
          if (k.kind === 'leaf') {
            if (k.got) return;
            const p = proj(k.x, k.z, 150 + k.lift), sz = 90 * p.k, li = ctx.art.img('greece_item_laurel');
            c.globalAlpha = fade;
            if (ctx.art.ready(li)) { c.save(); c.translate(p.x, p.y); c.rotate(Math.sin(st.t * 3 + k.x) * 0.4); c.drawImage(li, -sz / 2, -sz / 2, sz, sz * 0.93); c.restore(); }
            else { c.font = sz + 'px sans-serif'; c.fillText('🌿', p.x, p.y); }
            c.globalAlpha = 1; return;
          }
          // answer cloud gate
          const p = proj(k.x, k.z, 120 + (k.done || st.go ? 0 : Math.sin(st.t * 2 + k.x * 2) * 14)), w = 300 * p.k, gi = ctx.art.img('greece_cloud_2');
          c.globalAlpha = fade * (k.z < 1.3 ? Math.max(0, (k.z - 0.45) / 0.85) : 1);
          if (ctx.art.ready(gi)) c.drawImage(gi, p.x - w / 2, p.y - w * gi.naturalHeight / gi.naturalWidth / 2, w, w * gi.naturalHeight / gi.naturalWidth);
          else { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(p.x, p.y, w / 2, w / 3, 0, 0, Math.PI * 2); c.fill(); }
          if (k.flash) { c.fillStyle = k.flash === 'good' ? '#7fe0a0' : k.flash === 'bad' ? '#ff9a8a' : '#ffe08a'; c.globalAlpha *= 0.55; c.beginPath(); c.ellipse(p.x, p.y, w * 0.38, w * 0.25, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = fade; }
          c.fillStyle = '#1f3a5a'; c.font = '700 ' + Math.round(68 * p.k) + 'px "Space Grotesk", sans-serif'; c.fillText(k.v, p.x, p.y + 4 * p.k);
          c.globalAlpha = 1;
        });
        // Pegasus from behind (wings flap between two frames when the back-view art exists)
        // The two back-view frames share one canvas (rump at 50% x, 53.3% y), so swapping them flaps the wings in place.
        const ph0 = (st.t * 1.5) % 1, flap = ph0 < 0.55;   // wings up a little longer than down
        const px = W / 2 + st.x * LANE, bank = Math.max(-0.35, Math.min(0.35, st.vx * 0.05)), bob = (flap ? 6 : -8) + Math.sin(st.t * 3) * 3;
        const back = ctx.art.img(flap ? 'greece_char_pegasus_back' : 'greece_char_pegasus_back2');
        const back1 = ctx.art.img('greece_char_pegasus_back');
        ctx.art.img('greece_char_pegasus_back2');
        const im = ctx.art.ready(back) ? back : ctx.art.ready(back1) ? back1 : ctx.art.img('greece_char_pegasus');
        c.save(); c.translate(px, PY + bob); c.rotate(bank);
        if (ctx.art.ready(im)) {
          const isBack = im !== ctx.art.img('greece_char_pegasus'), ph = isBack ? 400 : 190, pw = ph * im.naturalWidth / im.naturalHeight;
          if (isBack) c.drawImage(im, -pw / 2, -ph * 0.533, pw, ph);
          else { c.scale(1, 1 + (flap ? 0.03 : -0.03)); c.drawImage(im, -pw / 2, -ph * 0.6, pw, ph); }
        } else { c.font = '110px sans-serif'; c.fillText('🐎', 0, 0); }
        c.restore();
        c.textBaseline = 'alphabetic';
        // banner
        c.fillStyle = 'rgba(20,24,43,.9)'; G.roundRect(c, W / 2 - 260, 14, 520, 64, 16); c.fill();
        c.fillStyle = '#fff'; c.font = '700 34px "Space Grotesk", sans-serif'; c.textAlign = 'center';
        c.fillText(st.q ? (st.q.text.includes('?') ? st.q.text : st.q.text + ' = ?') : 'Fly through the right cloud!', W / 2, 58);
        c.fillStyle = 'rgba(20,24,43,.85)'; G.roundRect(c, W - 250, 14, 230, 64, 14); c.fill();
        c.fillStyle = '#ffd166'; c.font = '700 24px "Space Grotesk", sans-serif';
        c.fillText('☁️ ' + st.correct + '/' + need + '   🌿 ' + st.leaves, W - 135, 55);
        if (st.q && !st.q.gateAt && !st.go && st.items.some((g) => g.kind === 'gate' && !g.done && g.z <= HOLD + 0.01)) { c.fillStyle = 'rgba(20,24,43,.85)'; G.roundRect(c, W / 2 - 250, 96, 500, 50, 14); c.fill(); c.fillStyle = '#ffd166'; c.font = '700 23px "Space Grotesk", sans-serif'; c.fillText('Take your time. Tap the right cloud to fly into it!', W / 2, 129); }
        if (!st.q && st.msgT > 0 && st.t > 0.5) { c.fillStyle = 'rgba(20,24,43,.85)'; G.roundRect(c, W / 2 - 230, 96, 460, 56, 14); c.fill(); c.fillStyle = '#fff'; c.font = '700 26px "Space Grotesk", sans-serif'; c.fillText(st.msg, W / 2, 134); }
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
