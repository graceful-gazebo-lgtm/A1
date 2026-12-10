// Cheap motion: screen fades, slow camera pan on painted scenes, floating golden motes, sparkle bursts,
// characters that breathe and react to taps, and a light parallax that follows the finger.
(function () {
  const W = 1180, H = 820;
  let cv, c, parts = [], motes = true, raf = 0, last = 0;
  function init() {
    const stage = document.getElementById('stage');
    cv = document.createElement('canvas'); cv.id = 'fx'; cv.width = W * 2; cv.height = H * 2;
    stage.append(cv); c = cv.getContext('2d'); c.scale(2, 2);
    // parallax: finger/mouse position sets --px / --py (-1..1)
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      stage.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      stage.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
    // characters react to taps
    stage.addEventListener('pointerdown', (e) => {
      const ch = e.target.closest('.char');
      if (!ch || e.target.closest('button')) return;
      ch.classList.remove('react'); void ch.offsetWidth; ch.classList.add('react');
      const r = stage.getBoundingClientRect(), s = r.width / W;
      burst((e.clientX - r.left) / s, (e.clientY - r.top) / s, 14);
      G.audio && G.audio.sfx('tap');
    });
    raf = requestAnimationFrame(frame);
  }
  function screenOn() { const s = [...document.querySelectorAll('.screen')].find((x) => !x.hidden); return s ? s.id : ''; }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const scr = screenOn(), calm = scr === 'story' || scr === 'rounds' || scr === 'results' || scr === 'title' || scr === 'map';
    if (motes && calm && parts.filter((p) => p.mote).length < (scr === 'map' ? 22 : 34) && Math.random() < 0.25) {
      parts.push({ mote: true, x: Math.random() * W, y: H + 10, vx: (Math.random() - 0.5) * 10, vy: -(14 + Math.random() * 22), r: 1.2 + Math.random() * 2.4, life: 0, max: 9 + Math.random() * 8, hue: 38 + Math.random() * 14 });
    }
    c.clearRect(0, 0, W, H);
    parts.forEach((p) => {
      p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.mote) { p.vy += 380 * dt; p.vx *= 0.99; p.rot += p.vr * dt; }
      else p.x += Math.sin(now / 900 + p.r * 3) * 0.25;
      const a = p.mote ? Math.min(1, p.life, (p.max - p.life) / 2) * 0.7 : Math.max(0, 1 - p.life / p.max);
      if (a <= 0) return;
      c.globalAlpha = a;
      if (p.mote) {
        const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, 'hsla(' + p.hue + ',100%,80%,1)'); g.addColorStop(1, 'hsla(' + p.hue + ',100%,60%,0)');
        c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r * 4, 0, 7); c.fill();
      } else {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col;
        if (p.star) { c.beginPath(); for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5, rr = i % 2 ? p.r * 0.45 : p.r; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.fill(); }
        else c.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
        c.restore();
      }
    });
    c.globalAlpha = 1;
    parts = parts.filter((p) => (p.mote ? p.life < p.max && p.y > -20 : p.life < p.max));
    raf = requestAnimationFrame(frame);
  }
  const COLS = ['#ffd166', '#fff3b0', '#f2b84b', '#7fd4ff', '#ff9a8a', '#ffffff'];
  function burst(x, y, n, big) {
    for (let i = 0; i < (n || 20); i++) {
      const a = Math.random() * Math.PI * 2, sp = (big ? 260 : 140) + Math.random() * (big ? 320 : 160);
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (big ? 220 : 120), r: 4 + Math.random() * (big ? 7 : 4), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, col: COLS[i % COLS.length], star: Math.random() < 0.5, life: 0, max: 1.1 + Math.random() * 0.8 });
    }
  }
  function confetti() { burst(W * 0.3, H * 0.45, 40, true); setTimeout(() => burst(W * 0.7, H * 0.45, 40, true), 180); }
  G.fx = { init, burst, confetti };
})();
