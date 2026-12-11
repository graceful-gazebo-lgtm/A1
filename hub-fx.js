// Hub motion and depth: drifting background shapes and twinkling sparkles at different depths
// (parallax with the finger or the iPad's tilt), game cards that float, lean toward the finger
// and catch the light, slow pans across each card's art, and Avi hopping when tapped.
(function () {
  const $ = (id) => document.getElementById(id);
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let back, bc, front, fc, W = 0, H = 0, dpr = 1, stars = [], bursts = [], last = 0;
  let px = 0, py = 0, tx = 0, ty = 0, idleT = 0, tilt = null;

  function init() {
    const stage = $('stage'), hub = $('hub');
    if (!stage || !hub) return;
    if (reduce) document.body.classList.add('calm');
    back = document.createElement('canvas'); back.id = 'hubFxBack'; back.setAttribute('aria-hidden', 'true');
    document.querySelector('svg.bg').after(back); bc = back.getContext('2d');
    front = document.createElement('canvas'); front.id = 'hubFxFront'; front.width = 1180 * 2; front.height = 820 * 2; front.setAttribute('aria-hidden', 'true');
    stage.append(front); fc = front.getContext('2d'); fc.scale(2, 2);
    resize(); window.addEventListener('resize', resize);
    for (let i = 0; i < 46; i++) stars.push(newStar(true));

    const setT = (e) => { tx = (e.clientX / innerWidth) * 2 - 1; ty = (e.clientY / innerHeight) * 2 - 1; idleT = 0; };
    document.addEventListener('pointermove', setT);
    document.addEventListener('pointerdown', (e) => { setT(e); onDown(e); });
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null) return;
      const land = innerWidth > innerHeight, a = land ? e.beta : e.gamma, b = land ? e.gamma : e.beta;
      if (tilt == null) tilt = { a, b };
      tilt.a += (a - tilt.a) * 0.01; tilt.b += (b - tilt.b) * 0.01;
      tx = Math.max(-1, Math.min(1, (a - tilt.a) / 12)); ty = Math.max(-1, Math.min(1, (b - tilt.b) / 12)); idleT = 0;
    });
    // cards deal in each time the hub draws them
    new MutationObserver(() => {
      document.querySelectorAll('#grid .card').forEach((c, i) => {
        if (c.dataset.fx) return; c.dataset.fx = '1';
        c.style.setProperty('--d', (i * 0.09).toFixed(2) + 's'); c.style.setProperty('--f', (-i * 1.7).toFixed(1) + 's');
        c.classList.add('deal'); setTimeout(() => c.classList.remove('deal'), 900 + i * 90);
      });
    }).observe($('grid'), { childList: true, subtree: true });
    requestAnimationFrame(frame);
  }

  function resize() { dpr = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; back.width = W * dpr; back.height = H * dpr; bc.setTransform(dpr, 0, 0, dpr, 0, 0); }
  const HUES = [200, 205, 45, 48, 280, 190];
  function newStar(any) {
    const z = 0.3 + Math.random() * 1.2;
    return { x: Math.random() * (W || 1180), y: any ? Math.random() * (H || 820) : (H || 820) + 10, z, r: 0.8 + z * 1.6, vy: -(3 + z * 7), ph: Math.random() * 6, hue: HUES[(Math.random() * HUES.length) | 0], tw: 0.6 + Math.random() * 1.6 };
  }
  function local(e) { const r = $('stage').getBoundingClientRect(), s = r.width / 1180; return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; }

  function onDown(e) {
    if ($('hub').hidden) return;
    const card = e.target.closest('#grid .card');
    if (card) {
      const r = card.getBoundingClientRect();
      const kx = ((e.clientX - r.left) / r.width) * 2 - 1, ky = ((e.clientY - r.top) / r.height) * 2 - 1;
      card.style.setProperty('--rx', (-ky * 8).toFixed(1) + 'deg'); card.style.setProperty('--ry', (kx * 10).toFixed(1) + 'deg');
      card.style.setProperty('--gx', ((kx + 1) * 50).toFixed(0) + '%'); card.style.setProperty('--gy', ((ky + 1) * 50).toFixed(0) + '%');
      card.classList.add('press');
      const up = () => { card.classList.remove('press'); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
      const [x, y] = local(e); burst(x, y, 16);
      return;
    }
    if (e.target.closest('#hubAvatar')) {
      const [x, y] = local(e); burst(x, y, 22, true);
      clearTimeout(onDown.t); onDown.t = setTimeout(() => { const v = window.__hubView; if (v && v.hop) v.hop(); }, 60);
    }
  }

  const COLS = ['#7fd4ff', '#ffd166', '#ffffff', '#c8b6ff', '#9ff0d0', '#ffcf4a'];
  function burst(x, y, n, big) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (big ? 180 : 110) + Math.random() * (big ? 220 : 120);
      bursts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, r: 3 + Math.random() * (big ? 6 : 4), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, col: COLS[i % COLS.length], life: 0, max: 0.8 + Math.random() * 0.6 });
    }
  }
  function sparkle(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r * 2.4); c.quadraticCurveTo(x, y, x + r * 2.4, y); c.quadraticCurveTo(x, y, x, y + r * 2.4); c.quadraticCurveTo(x, y, x - r * 2.4, y); c.quadraticCurveTo(x, y, x, y - r * 2.4); c.fill(); }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const onHub = !$('hub').hidden, calm = document.body.classList.contains('calm');
    idleT += dt; if (idleT > 4) { tx *= 0.985; ty *= 0.985; }
    px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
    document.documentElement.style.setProperty('--px', px.toFixed(3)); document.documentElement.style.setProperty('--py', py.toFixed(3));
    bc.clearRect(0, 0, W, H);
    if (onHub && !calm) {
      stars.forEach((s, i) => {
        s.y += s.vy * dt; s.x += Math.sin(now / 2400 + s.ph) * 0.08 * s.z;
        if (s.y < -20) stars[i] = newStar(false);
        const a = (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(now / 1000 * s.tw + s.ph))) * Math.min(1, s.z);
        const x = s.x - px * 26 * s.z, y = s.y - py * 16 * s.z;
        bc.globalAlpha = a; bc.fillStyle = 'hsl(' + s.hue + ',90%,78%)';
        if (s.z > 1.1) sparkle(bc, x, y, s.r * 0.7); else { bc.beginPath(); bc.arc(x, y, s.r, 0, 7); bc.fill(); }
      });
      bc.globalAlpha = 1;
    }
    fc.clearRect(0, 0, 1180, 820);
    bursts.forEach((p) => {
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 360 * dt; p.vx *= 0.985; p.rot += p.vr * dt;
      const a = Math.max(0, 1 - p.life / p.max); if (!a) return;
      fc.globalAlpha = a; fc.fillStyle = p.col; fc.save(); fc.translate(p.x, p.y); fc.rotate(p.rot); sparkle(fc, 0, 0, p.r * 0.6); fc.restore();
    });
    fc.globalAlpha = 1;
    bursts = bursts.filter((p) => p.life < p.max);
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
