// Motion and depth for the menu screens (the race itself is 3D in race.js):
// slow camera pan across the painted yard, nudged by the finger or the iPad's tilt (parallax),
// sunbeams, drifting dust motes and olive leaves, portraits that breathe and hop when tapped,
// cards that tilt toward the finger, and confetti for wins.
const W = 1180, H = 820;
let cv, c, parts = [], last = 0, stage, on = true;
const calmScreens = new Set(['title', 'story', 'naming', 'factionScreen', 'stableScreen', 'teamScreen', 'preRace', 'results', 'freeScreen', 'puzzleScreen', 'scrollScreen']);
let px = 0, py = 0, tx = 0, ty = 0, idleT = 0, tilt = null;

function screenOn() { const s = [...document.querySelectorAll('.screen')].find((x) => !x.hidden); return s ? s.id : ''; }

export function init() {
  stage = document.getElementById('stage');
  if (matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) document.body.classList.add('calm');
  cv = document.createElement('canvas'); cv.id = 'fx'; cv.width = W * 1.5; cv.height = H * 1.5;
  stage.append(cv); c = cv.getContext('2d'); c.scale(1.5, 1.5);
  // the yard background on every menu screen gets the slow pan
  document.querySelectorAll('.screen').forEach((s) => { if (s.id !== 'race' && s.id !== 'trainScreen') s.classList.add('kb'); });
  // finger position sets the parallax target (eases back to the middle when idle)
  stage.addEventListener('pointermove', (e) => setTarget(e));
  stage.addEventListener('pointerdown', (e) => { setTarget(e); onTap(e); });
  // iPad tilt (only if the browser already allows motion events; we never ask here)
  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return;
    const land = Math.abs(window.orientation || 0) === 90 || innerWidth > innerHeight;
    const a = land ? e.beta : e.gamma, b = land ? e.gamma : e.beta;
    if (tilt == null) tilt = { a, b };
    tilt.a += (a - tilt.a) * 0.01; tilt.b += (b - tilt.b) * 0.01; // slowly re-centre on how he holds it
    tx = Math.max(-1, Math.min(1, (a - tilt.a) / 12)); ty = Math.max(-1, Math.min(1, (b - tilt.b) / 12)); idleT = 0;
  });
  // portraits: slide in when the speaker changes
  const sc = document.getElementById('storyChar');
  new MutationObserver(() => { sc.classList.remove('enter'); void sc.offsetWidth; sc.classList.add('enter'); }).observe(sc, { childList: true });
  const bub = document.getElementById('luciusText');
  new MutationObserver(() => { bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); }).observe(bub, { childList: true, characterData: true, subtree: true });
  // event cards: stagger in whenever the stable redraws them
  ['eventCards', 'horseList', 'factions', 'puzzleList'].forEach((id) => {
    const box = document.getElementById(id); if (!box) return;
    new MutationObserver(() => { [...box.children].forEach((ch, i) => { ch.style.animationDelay = (i * 0.06) + 's'; ch.classList.add('deal'); }); }).observe(box, { childList: true });
  });
  requestAnimationFrame(frame);
}

function setTarget(e) {
  const r = stage.getBoundingClientRect();
  tx = ((e.clientX - r.left) / r.width) * 2 - 1; ty = ((e.clientY - r.top) / r.height) * 2 - 1; idleT = 0;
}
function local(e) { const r = stage.getBoundingClientRect(), s = r.width / W; return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; }

function onTap(e) {
  const t = e.target;
  // portraits hop when tapped
  const face = t.closest('#storyChar, .lucius img, .horse-photo, .hpic, .faction-card .flag');
  if (face) { const el = face.closest('#storyChar') || face; el.classList.remove('react'); void el.offsetWidth; el.classList.add('react'); const [x, y] = local(e); burst(x, y, 12); return; }
  // cards lean toward the finger while pressed
  const card = t.closest('.event-card, .horse-card, .faction-card');
  if (card) {
    const r = card.getBoundingClientRect();
    const kx = ((e.clientX - r.left) / r.width) * 2 - 1, ky = ((e.clientY - r.top) / r.height) * 2 - 1;
    card.style.setProperty('--rx', (-ky * 9).toFixed(1) + 'deg'); card.style.setProperty('--ry', (kx * 11).toFixed(1) + 'deg');
    card.classList.add('press');
    const up = () => { card.classList.remove('press'); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    if (card.classList.contains('locked')) { card.classList.remove('nope'); void card.offsetWidth; card.classList.add('nope'); }
    else { const [x, y] = local(e); burst(x, y, 8, false, true); }
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
  const scr = screenOn(), calm = calmScreens.has(scr) && !document.body.classList.contains('calm');
  // parallax easing
  idleT += dt; if (idleT > 4) { tx *= 0.98; ty *= 0.98; }
  px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
  stage.style.setProperty('--px', px.toFixed(3)); stage.style.setProperty('--py', py.toFixed(3));
  c.clearRect(0, 0, W, H);
  if (calm) {
    // sunbeams from the upper right, gently swaying
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(now / 5200 + i * 2.1) * 40 - px * 30, x0 = 760 + i * 170 + sway;
      const a = 0.05 + 0.025 * Math.sin(now / 3100 + i * 1.7);
      const g = c.createLinearGradient(x0, 0, x0 - 420, H);
      g.addColorStop(0, `rgba(255,226,160,${a})`); g.addColorStop(1, 'rgba(255,226,160,0)');
      c.fillStyle = g; c.beginPath();
      c.moveTo(x0 - 30, -10); c.lineTo(x0 + 50 + i * 12, -10); c.lineTo(x0 - 360 + i * 20, H + 10); c.lineTo(x0 - 520, H + 10); c.closePath(); c.fill();
    }
    c.restore();
    const motes = parts.filter((p) => p.mote).length, leaves = parts.filter((p) => p.leaf).length;
    if (motes < 36 && Math.random() < 0.3) parts.push({ mote: true, x: Math.random() * W, y: H * (0.2 + Math.random() * 0.8), vx: 6 + Math.random() * 10, vy: -(4 + Math.random() * 10), r: 1 + Math.random() * 2.2, z: 0.4 + Math.random(), life: 0, max: 8 + Math.random() * 8 });
    if (leaves < 4 && Math.random() < 0.006) parts.push({ leaf: true, x: 760 + Math.random() * 420, y: -20, vx: -(10 + Math.random() * 20), vy: 26 + Math.random() * 18, r: 7 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 2, z: 1, life: 0, max: 30, ph: Math.random() * 6 });
  }
  parts.forEach((p) => {
    p.life += dt;
    if (p.mote || p.leaf) {
      if (!calm) { p.life = p.max; return; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.leaf) { p.x += Math.sin(now / 700 + p.ph) * 0.9; p.rot += p.vr * dt + Math.sin(now / 500 + p.ph) * 0.02; }
      else p.x += Math.sin(now / 1100 + p.r * 4) * 0.2;
    } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.vx *= 0.99; p.rot += p.vr * dt; }
    const a = p.mote ? Math.min(1, p.life, (p.max - p.life) / 2) * 0.55 : p.leaf ? Math.min(1, p.life, (p.max - p.life)) * 0.9 : Math.max(0, 1 - p.life / p.max);
    if (a <= 0) return;
    const ox = (p.mote || p.leaf) ? -px * 18 * (p.z || 1) : 0, oy = (p.mote || p.leaf) ? -py * 10 * (p.z || 1) : 0;
    c.globalAlpha = a;
    if (p.mote) {
      const g = c.createRadialGradient(p.x + ox, p.y + oy, 0, p.x + ox, p.y + oy, p.r * 3.5);
      g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(1, 'rgba(255,220,150,0)');
      c.fillStyle = g; c.beginPath(); c.arc(p.x + ox, p.y + oy, p.r * 3.5, 0, 7); c.fill();
    } else if (p.leaf) {
      c.save(); c.translate(p.x + ox, p.y + oy); c.rotate(p.rot); c.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(now / 600 + p.ph)));
      c.fillStyle = '#7a8a3a'; c.beginPath(); c.ellipse(0, 0, p.r, p.r * 0.38, 0, 0, 7); c.fill();
      c.strokeStyle = '#5a6a28'; c.lineWidth = 1; c.beginPath(); c.moveTo(-p.r, 0); c.lineTo(p.r, 0); c.stroke(); c.restore();
    } else {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col;
      if (p.star) { c.beginPath(); for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5, rr = i % 2 ? p.r * 0.45 : p.r; c.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } c.fill(); }
      else if (p.dust) { c.beginPath(); c.arc(0, 0, p.r, 0, 7); c.fill(); }
      else c.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
      c.restore();
    }
  });
  c.globalAlpha = 1;
  parts = parts.filter((p) => p.life < p.max && p.y > -40 && p.y < H + 60);
  requestAnimationFrame(frame);
}

const COLS = ['#ffd23a', '#fff1b8', '#e8c04a', '#c43c2c', '#2f8f4e', '#2f6fb0', '#ffffff'];
export function burst(x, y, n, big, dusty) {
  for (let i = 0; i < (n || 20); i++) {
    const a = Math.random() * Math.PI * 2, sp = (big ? 260 : dusty ? 70 : 140) + Math.random() * (big ? 320 : dusty ? 80 : 160);
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (big ? 220 : dusty ? 40 : 120), r: dusty ? 3 + Math.random() * 3 : 4 + Math.random() * (big ? 7 : 4), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
      col: dusty ? 'rgba(232,200,140,.9)' : COLS[i % COLS.length], star: !dusty && Math.random() < 0.5, dust: dusty, life: 0, max: dusty ? 0.6 : 1.1 + Math.random() * 0.8 });
  }
}
export function confetti() { burst(W * 0.3, H * 0.4, 40, true); setTimeout(() => burst(W * 0.7, H * 0.4, 40, true), 180); setTimeout(() => burst(W * 0.5, H * 0.3, 30, true), 420); }
