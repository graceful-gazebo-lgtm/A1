// Lucius's warm-up in 3D: Avi's own team canters down a training lane; three banner gates (A, B, C) come towards
// him and he drives through the one with the right answer. main.js keeps the question logic and calls render().
import * as THREE from '../../../vendor/three.module.min.js';
import * as M from './models.js';
import * as G from './glbmodels.js';
import { buildAviDriver } from './avi.js';

const LANE = 3.0, FAR = 64, NEAR = 3.2;
export const GATE_COLS = ['#c43c2c', '#2f6fb0', '#2f8f4e'];
function sandTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#d9b47a'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { x.fillStyle = ['rgba(120,84,44,.22)', 'rgba(255,236,190,.25)', 'rgba(150,108,60,.18)'][i % 3]; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * 3, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function grassTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#86b45a'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) { x.fillStyle = ['rgba(60,110,40,.3)', 'rgba(190,220,120,.3)'][i % 2]; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 4); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function skyTexture() {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#5aa6e6'); g.addColorStop(0.55, '#a8d4f4'); g.addColorStop(0.8, '#ffe9c4'); g.addColorStop(1, '#ffe2b0'); x.fillStyle = g; x.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function bannerTexture(letter, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = col; x.fillRect(0, 0, 256, 160);
  x.strokeStyle = '#f2d27a'; x.lineWidth = 12; x.strokeRect(10, 10, 236, 140);
  x.fillStyle = '#fff6e0'; x.font = '900 120px Cinzel, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter, 128, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function createWarmView(canvas, cfg) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.fog = new THREE.Fog('#ffe9c4', 60, 190);
  const camera = new THREE.PerspectiveCamera(52, canvas.width / canvas.height, 0.3, 600);
  renderer.setSize(canvas.width, canvas.height, false);
  scene.add(new THREE.HemisphereLight('#fff4e0', '#9a8058', 1.7)); const sun = new THREE.DirectionalLight('#fff0d0', 2.1); sun.position.set(-30, 50, -20); scene.add(sun);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 16, 12), new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false })); scene.add(sky);
  // ground: grass, a sandy lane that scrolls, chalk lane lines
  const grass = grassTexture(); grass.repeat.set(60, 60);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ map: grass })); gm.rotation.x = -Math.PI / 2; scene.add(gm);
  const sand = sandTexture(); sand.repeat.set(3, 60);
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(LANE * 3 + 1.6, 300), new THREE.MeshLambertMaterial({ map: sand })); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.02, 110); scene.add(lane);
  const dashes = [];
  for (const sx of [-0.5, 0.5]) for (let i = 0; i < 26; i++) { const d = M.mesh(new THREE.BoxGeometry(0.16, 0.02, 2.2), '#fff8e8', sx * LANE, 0.04, i * 6); scene.add(d); dashes.push(d); }
  // things that drift past: fence posts and rails, trees, hay, cheering villagers
  const movers = [];
  const add = (o, x, z, span) => { o.position.set(x, o.position.y, z); o.userData.span = span; scene.add(o); movers.push(o); };
  for (const sx of [-1, 1]) {
    const ex = sx * (LANE * 1.5 + 1.3);
    for (let i = 0; i < 30; i++) add(M.mesh(new THREE.BoxGeometry(0.22, 1.15, 0.22), '#7a5230', 0, 0.57, 0), ex, i * 5, 150);
    for (const y of [0.55, 0.98]) { const r = M.mesh(new THREE.BoxGeometry(0.1, 0.14, 160), '#9a6a3a', ex, y, 70); scene.add(r); }
    for (let i = 0; i < 7; i++) add(M.buildTree(i % 3 === 2 ? 'cypress' : 'olive'), sx * (11 + (i * 7) % 9), i * 26 + (sx > 0 ? 9 : 0), 182);
    for (let i = 0; i < 4; i++) { const h = M.buildHay(); h.rotation.y = i; add(h, sx * (7.4 + (i % 2)), i * 41 + 12 + (sx > 0 ? 20 : 0), 164); }
  }
  // villagers (Julian's spectator paintings) along the fence
  try {
    const ld = new THREE.TextureLoader(), at = await ld.loadAsync(new URL('../assets/crowd_atlas.png', import.meta.url).href); at.colorSpace = THREE.SRGBColorSpace;
    for (let i = 0; i < 14; i++) {
      const f = i % 4, t = at.clone(); t.repeat.set(0.25, 1); t.offset.set(f * 0.25, 0); t.needsUpdate = true;
      const h = [1.5, 1.45, 1.1, 1.15][f], sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, alphaTest: 0.5 })); sp.scale.set(h / 2, h, 1); sp.center.set(0.5, 0); sp.position.y = 0; sp.userData.bob = i;
      add(sp, (i % 2 ? 1 : -1) * (LANE * 1.5 + 2.2 + (i % 3) * 0.5), i * 13 + 5, 182);
    }
  } catch (e) { /* no villagers */ }
  for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225, hill = M.mesh(new THREE.SphereGeometry(70 + (i % 3) * 25, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? '#7a9a50' : '#8aa860', Math.sin(a) * 330, -18, Math.cos(a) * 330); hill.scale.y = 0.4; scene.add(hill); }

  // ---- the team
  const team = new THREE.Group(); scene.add(team);
  const tryG = async (f, fb) => { try { return await f(); } catch (e) { return fb(); } };
  const chariot = await tryG(() => G.buildChariotGLB(cfg.level || 1, cfg.paint, 'none', null, 0), () => M.buildChariot(cfg.level || 1, cfg.paint, 'none')); team.add(chariot);
  const horses = [], n = cfg.team.length, spc = 0.86;
  for (let i = 0; i < n; i++) { const h = await tryG(() => G.buildHorseGLB(cfg.team[i], { plume: cfg.plume, blanket: cfg.blanket }), () => M.buildHorse(cfg.team[i], {})); h.position.set((i - (n - 1) / 2) * spc, 0, 2.95); team.add(h); horses.push(h); }
  team.add(M.mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), '#6b4423', 0, 1.25, 3.55)); team.add(M.mesh(new THREE.BoxGeometry(0.08, 0.08, 2.6), '#6b4423', 0, 0.95, 2.3));
  const floorY = chariot.userData.floorY || 0.65, driver = await buildAviDriver({ tunic: cfg.tunic, laurel: cfg.laurel });
  if (driver) { driver.group.position.set(0, floorY, chariot.userData.driverZ == null ? -0.05 : chariot.userData.driverZ); team.add(driver.group); }
  const reins = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.12, floorY + 0.75, 0.3), new THREE.Vector3(-0.43, 1.6, 2.5), new THREE.Vector3(0.12, floorY + 0.75, 0.3), new THREE.Vector3(0.43, 1.6, 2.5)]), new THREE.LineBasicMaterial({ color: '#3a2414' })); team.add(reins);

  // ---- three banner gates
  const gates = ['A', 'B', 'C'].map((L, i) => {
    const g = new THREE.Group(), x0 = (1 - i) * LANE;   // the camera looks along +Z, so +X is on the left of the screen
    for (const sx of [-1, 1]) { g.add(M.mesh(new THREE.CylinderGeometry(0.11, 0.14, 4.6, 8), '#7a5230', sx * (LANE / 2 - 0.22), 2.3, 0)); g.add(M.mesh(new THREE.SphereGeometry(0.2, 10, 8), '#e8c04a', sx * (LANE / 2 - 0.22), 4.7, 0)); }
    const mat = new THREE.MeshLambertMaterial({ map: bannerTexture(L, GATE_COLS[i]), side: THREE.DoubleSide });
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(LANE - 0.6, 1.55, 6, 1), mat); flag.position.set(0, 3.7, 0); flag.rotation.y = Math.PI; g.add(flag);
    g.position.set(x0, 0, FAR); scene.add(g);
    return { g, flag, mat };
  });
  const confetti = (() => {
    const N = 70, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), vel = [];
    for (let i = 0; i < N; i++) { const c = new THREE.Color(['#e8c04a', '#c43c2c', '#2f6fb0', '#2f8f4e', '#ffffff'][i % 5]); col.set([c.r, c.g, c.b], i * 3); vel.push(new THREE.Vector3()); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true })); pts.visible = false; pts.frustumCulled = false; scene.add(pts);
    return { pts, pos, vel, t: 9, burst(x, y, z) { this.t = 0; pts.visible = true; for (let i = 0; i < N; i++) { pos.set([x, y, z], i * 3); vel[i].set((Math.random() - 0.5) * 7, 3 + Math.random() * 6, (Math.random() - 0.5) * 4 + 4); } },
      tick(dt) { if (this.t > 2.2) { pts.visible = false; return; } this.t += dt; for (let i = 0; i < N; i++) { vel[i].y -= 12 * dt; pos[i * 3] += vel[i].x * dt; pos[i * 3 + 1] = Math.max(0.05, pos[i * 3 + 1] + vel[i].y * dt); pos[i * 3 + 2] += vel[i].z * dt; } geo.attributes.position.needsUpdate = true; } };
  })();

  let px = 0, dist = 0, time = 0, lastPhase = '', lean = 0;
  const v3 = new THREE.Vector3();
  return {
    ok: true,
    // st: { lane 0-2, t 0..1 (gate approach), phase 'read'|'move'|'feedback', answer, chosen, speed }
    render(dt, st) {
      time += dt;
      const speed = st.phase === 'feedback' ? 5 : 9 + (st.rush ? 14 : 0); dist += speed * dt;
      const tx = (1 - st.lane) * LANE, dx = tx - px; px += dx * Math.min(1, dt * 7); lean += (Math.max(-1, Math.min(1, dx * 0.8)) - lean) * Math.min(1, dt * 8);
      team.position.x = px; team.rotation.y = lean * 0.16; chariot.rotation.z = lean * 0.05;
      horses.forEach((h, i) => { h.tick && h.tick(dt, speed * 1.3); });
      (chariot.userData.wheels || []).forEach((w) => { w.rotation.x += speed / (chariot.userData.wheelR || 0.5) * dt; });
      if (driver) driver.tick(dt, -lean, time * 9, st.rush);
      sand.offset.y = -(dist / 5) % 1;
      dashes.forEach((d, i) => { d.position.z = (((i % 26) * 6 - dist) % 156 + 156) % 156 - 6; });
      movers.forEach((o) => { const s = o.userData.span; o.position.z = (((o.userData.z0 ?? (o.userData.z0 = o.position.z)) - dist) % s + s) % s - 12; if (o.isSprite) o.position.y = Math.abs(Math.sin(time * 5 + o.userData.bob)) * 0.12; });
      // gates: come from far away to the horses' noses, then sweep past during the feedback
      const e = st.t, gz = st.phase === 'feedback' ? NEAR - (st.ft || 0) * 9 : FAR + (NEAR - FAR) * (e * (2 - e) * 0.45 + e * 0.55);
      gates.forEach((G_, i) => {
        G_.g.position.z = gz; G_.g.visible = gz > -9;
        const pick = st.phase !== 'feedback' && i === st.lane, right = st.phase === 'feedback' && i === st.answer, wrong = st.phase === 'feedback' && i === st.chosen && i !== st.answer;
        G_.mat.color.set(right ? '#fff2a8' : wrong ? '#8a8a8a' : st.phase === 'feedback' ? '#b0b0b0' : '#ffffff');
        G_.mat.emissive.set(pick ? '#3a3000' : right ? '#4a4000' : '#000000');
        G_.flag.position.y = 3.7 + (pick ? Math.sin(time * 6) * 0.06 : 0); G_.flag.rotation.x = Math.sin(time * 2.4 + i) * 0.05 + (wrong ? 0.5 : 0);
        G_.g.scale.setScalar(pick ? 1.06 : 1);
      });
      if (st.phase === 'feedback' && lastPhase !== 'feedback' && st.chosen === st.answer) { confetti.burst((1 - st.answer) * LANE, 3.4, NEAR + 1); if (driver && driver.cheer) driver.cheer(); }
      lastPhase = st.phase; confetti.tick(dt);
      camera.position.set(px * 0.55, 4.3, -7.6); camera.lookAt(px * 0.35, 2.0, 12);
      renderer.render(scene, camera);
    },
    dispose() { renderer.dispose(); scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); renderer.forceContextLoss && renderer.forceContextLoss(); }
  };
}
