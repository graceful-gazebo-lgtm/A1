// Cheap motion for the tomb: layered parallax, flickering torchlight, drifting dust,
// dust puffs on taps and gold sparks on solves. One canvas over the scene, one rAF loop.
let cv, cx, W = 1180, H = 820;
let lights = [];        // {x, y, r, hue}
let dust = [];          // drifting motes
let bits = [];          // short-lived puffs and sparks
let tx = 0, ty = 0, px = 0, py = 0, t0 = performance.now();
let running = false, paused = false, dim = 1;

export function initFx() {
  const scene = document.getElementById('scene');
  cv = document.createElement('canvas'); cv.id = 'fx'; cv.width = W; cv.height = H;
  scene.insertBefore(cv, scene.querySelector('.topbar'));
  cx = cv.getContext('2d');
  for (let i = 0; i < 46; i++) dust.push(newMote(true));
  // parallax input: finger or mouse position, and tilting the iPad
  scene.addEventListener('pointermove', (e) => { const r = scene.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; });
  window.addEventListener('deviceorientation', (e) => { if (e.gamma == null) return; tx = Math.max(-1, Math.min(1, e.gamma / 20)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 20)); });
  document.addEventListener('visibilitychange', () => { paused = document.hidden; });
  if (!running) { running = true; requestAnimationFrame(loop); }
}

// iOS asks permission for tilt; call from a tap.
export function askTilt() {
  try { if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (e) { /* ignore */ }
}

export function setLights(list, darkness = 1) { lights = list || []; dim = darkness; }

function newMote(anywhere) {
  return { x: Math.random() * W, y: anywhere ? Math.random() * H : H + 10, r: 0.8 + Math.random() * 2.2, vx: (Math.random() - 0.5) * 0.15, vy: -0.08 - Math.random() * 0.22, a: 0.15 + Math.random() * 0.35, ph: Math.random() * 6.3 };
}

export function puff(x, y, n = 14) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = 0.6 + Math.random() * 2.2; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.8, life: 1, r: 2 + Math.random() * 4, kind: 'dust' }); }
}
export function sparks(x, y, n = 36) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = 2 + Math.random() * 5; bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, life: 1, r: 1.5 + Math.random() * 2.5, kind: 'spark' }); }
}

function loop(now) {
  requestAnimationFrame(loop);
  if (paused || !cv || cv.offsetParent === null) return;
  const t = (now - t0) / 1000;
  // parallax: ease toward the input, plus a slow idle sway so the room breathes on its own
  px += ((tx + Math.sin(t * 0.25) * 0.25) - px) * 0.06;
  py += ((ty + Math.cos(t * 0.21) * 0.18) - py) * 0.06;
  document.querySelectorAll('#view [data-depth]').forEach((el) => {
    const d = +el.dataset.depth;
    el.style.transform = `translate3d(${(-px * 14 * d).toFixed(2)}px, ${(-py * 9 * d).toFixed(2)}px, 0)`;
  });
  cx.clearRect(0, 0, W, H);
  // torchlight: warm glows that flicker
  cx.globalCompositeOperation = 'lighter';
  lights.forEach((L, i) => {
    const f = 0.82 + 0.1 * Math.sin(t * 9 + i * 2.1) + 0.08 * Math.sin(t * 23 + i * 5.3) + 0.05 * (Math.random() - 0.5);
    const r = L.r * (0.95 + 0.06 * f);
    const g = cx.createRadialGradient(L.x, L.y, 0, L.x, L.y, r);
    g.addColorStop(0, `rgba(255,190,90,${0.38 * f})`); g.addColorStop(0.4, `rgba(255,140,40,${0.16 * f})`); g.addColorStop(1, 'rgba(255,120,30,0)');
    cx.fillStyle = g; cx.fillRect(L.x - r, L.y - r, r * 2, r * 2);
  });
  // dust motes, brighter inside the light
  dust.forEach((m, i) => {
    m.x += m.vx + Math.sin(t * 0.6 + m.ph) * 0.12 - px * 0.05; m.y += m.vy;
    if (m.y < -10 || m.x < -10 || m.x > W + 10) dust[i] = newMote(false);
    let lit = 0.35; lights.forEach((L) => { const d = Math.hypot(m.x - L.x, m.y - L.y); if (d < L.r) lit = Math.max(lit, 1 - d / L.r); });
    cx.fillStyle = `rgba(255,230,180,${(m.a * lit * dim).toFixed(3)})`;
    cx.beginPath(); cx.arc(m.x, m.y, m.r, 0, 6.3); cx.fill();
  });
  // puffs and sparks
  cx.globalCompositeOperation = 'source-over';
  bits = bits.filter((b) => b.life > 0);
  bits.forEach((b) => {
    b.x += b.vx; b.y += b.vy; b.vx *= 0.94; b.vy = b.vy * 0.94 + (b.kind === 'spark' ? 0.12 : -0.02);
    b.life -= b.kind === 'spark' ? 0.022 : 0.03;
    if (b.kind === 'spark') { cx.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},90,${b.life})`; }
    else { cx.fillStyle = `rgba(220,190,140,${b.life * 0.5})`; b.r += 0.25; }
    cx.beginPath(); cx.arc(b.x, b.y, b.r, 0, 6.3); cx.fill();
  });
}
