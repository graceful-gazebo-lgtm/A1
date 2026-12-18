// Procedural 3D models for Circus Maximus: chunky, matte, toy-like (decision R39).
// Horses, chariots (5 levels), rival drivers, props and arena landmarks, all built from simple shapes.
import * as THREE from '../../../vendor/three.module.min.js';
import { mergeGeometries } from '../../../vendor/BufferGeometryUtils.js';

// ---------------------------------------------------------------- merging
// Bakes plain coloured meshes into one vertex-coloured mesh per moving part, so the
// iPad draws a horse in about 11 calls instead of 40.
export const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const tmpM = new THREE.Matrix4();
export function collapse(root, keep) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const geos = [], remove = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.noMerge) return;
    let p = o.parent; while (p && p !== root && !keep.has(p)) p = p.parent;
    if (p !== root) return;
    const mt = o.material;
    if (!mt || !mt.color || mt.transparent || mt.map || mt.vertexColors || (mt.emissive && mt.emissive.getHex() !== 0) || mt.side === THREE.DoubleSide) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(tmpM.multiplyMatrices(inv, o.matrixWorld));
    const n = g.attributes.position.count, col = new Float32Array(n * 3), c = mt.color;
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g); remove.push(o);
  });
  remove.forEach((o) => o.parent.remove(o));
  if (geos.length) { const m = new THREE.Mesh(mergeGeometries(geos), vcMat); root.add(m); return m; }
  return null;
}
export function collapseTree(root, nodes) {
  const keep = new Set(nodes);
  collapse(root, keep);
  nodes.forEach((n) => collapse(n, keep));
  return root;
}

const matCache = new Map();
export function mat(color, opts) {
  const key = color + (opts ? JSON.stringify(opts) : '');
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial(Object.assign({ color: new THREE.Color(color) }, opts || {})));
  return matCache.get(key);
}
export function mesh(geo, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(geo, typeof color === 'string' || typeof color === 'number' ? mat(color, opts) : color);
  m.position.set(x, y, z);
  return m;
}
const add = (g, m, f) => { f(m); g.add(m); return m; };
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, s = 10) => new THREE.CylinderGeometry(rt, rb, h, s);
const sph = (r, ws = 12, hs = 8) => new THREE.SphereGeometry(r, ws, hs);
const shade = (hex, k) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); };

// ---------------------------------------------------------------- horse
// Faces +Z. Shoulder height about 1.25. Returns group with .tick(t, speed) for the gallop.
export function buildHorse(h, opts = {}) {
  const coat = h.coat || '#8a5a32', mane = h.mane || '#3a2414';
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const s = h.small ? 0.82 : h.big ? 1.1 : 1;
  const torso = mesh(new THREE.CapsuleGeometry(0.36, 0.95, 6, 12), coat, 0, 1.12, 0); torso.rotation.x = Math.PI / 2; body.add(torso);
  const belly = mesh(sph(0.37), shade(coat, 1.08), 0, 1.04, 0.05); belly.scale.set(1, 0.9, 1.6); body.add(belly);
  // neck + head
  const neck = new THREE.Group(); neck.position.set(0, 1.32, 0.62); body.add(neck);
  const neckM = mesh(cyl(0.2, 0.28, 0.8), coat, 0, 0.3, 0.12); neckM.rotation.x = 0.55; neck.add(neckM);
  const head = new THREE.Group(); head.position.set(0, 0.68, 0.36); neck.add(head);
  const skull = mesh(box(0.34, 0.36, 0.42), coat, 0, 0, 0); head.add(skull);
  const muzzle = mesh(box(0.3, 0.28, 0.36), shade(coat, 1.15), 0, -0.1, 0.32); head.add(muzzle);
  muzzle.rotation.x = 0.25;
  const nose = mesh(box(0.31, 0.12, 0.1), '#3a2a24', 0, -0.13, 0.5); head.add(nose);
  if (h.blaze) head.add(mesh(box(0.08, 0.3, 0.05), '#f4efe6', 0, 0, 0.24));
  for (const sx of [-1, 1]) {
    const eye = mesh(sph(0.055, 8, 6), '#ffffff', sx * 0.17, 0.06, 0.1); head.add(eye);
    head.add(mesh(sph(0.032, 8, 6), '#1c1410', sx * 0.2, 0.065, 0.13));
    const ear = mesh(new THREE.ConeGeometry(0.07, 0.2, 6), coat, sx * 0.11, 0.26, -0.1); ear.rotation.z = -sx * 0.25; head.add(ear);
  }
  // mane: chunky tufts along the neck
  for (let i = 0; i < 5; i++) {
    const tuft = mesh(box(0.1, 0.22, 0.18), mane, 0, 0.12 + i * 0.13, -0.04 - i * 0.07); tuft.rotation.x = 0.55; neck.add(tuft);
  }
  head.add(mesh(box(0.12, 0.14, 0.2), mane, 0, 0.22, 0.02)); // forelock
  // tail
  const tail = new THREE.Group(); tail.position.set(0, 1.25, -0.82); body.add(tail);
  const tailM = mesh(new THREE.ConeGeometry(0.14, 0.75, 7), mane, 0, -0.32, -0.12); tailM.rotation.x = Math.PI + 0.5; tail.add(tailM);
  // legs: pivot at the top, upper + lower segment + hoof
  const legs = [];
  const legPos = [[-0.2, 0.55], [0.2, 0.55], [-0.2, -0.5], [0.2, -0.5]];
  legPos.forEach(([x, z], i) => {
    const hip = new THREE.Group(); hip.position.set(x, 1.02, z); body.add(hip);
    hip.add(mesh(cyl(0.11, 0.085, 0.5, 8), coat, 0, -0.25, 0));
    const knee = new THREE.Group(); knee.position.set(0, -0.5, 0); hip.add(knee);
    knee.add(mesh(cyl(0.075, 0.07, 0.42, 8), coat, 0, -0.21, 0));
    knee.add(mesh(cyl(0.09, 0.1, 0.1, 8), '#2a2220', 0, -0.44, 0.01));
    legs.push({ hip, knee, front: i < 2, phase: [0, 0.12, 0.55, 0.67][i] });
  });
  // tack: blanket and plume (bought in the hub Stable tab)
  if (opts.blanket) { body.add(mesh(box(0.8, 0.06, 0.9), opts.blanket, 0, 1.48, -0.05)); for (const sx of [-1, 1]) body.add(mesh(box(0.05, 0.36, 0.9), opts.blanket, sx * 0.4, 1.32, -0.05)); }
  if (opts.plume) { const p = mesh(new THREE.ConeGeometry(0.08, 0.34, 6), opts.plume, 0, 0.38, -0.05); head.add(p); }
  // harness collar
  body.add(mesh(new THREE.TorusGeometry(0.3, 0.05, 6, 12), '#6b4423', 0, 1.3, 0.55));
  collapseTree(g, [body, neck, tail, ...legs.flatMap((L) => [L.hip, L.knee])]);
  g.scale.setScalar(s);
  g.userData = { legs, body, neck, head, tail };
  let ph = Math.random();
  g.tick = (dt, speed) => {
    const gait = Math.min(1, speed / 14); // 0 = standing, 1 = full gallop
    ph += dt * (0.6 + 1.9 * gait);
    for (const L of legs) {
      const a = (ph + L.phase) * Math.PI * 2;
      const swing = Math.sin(a) * (0.15 + 0.6 * gait);
      L.hip.rotation.x = L.front ? swing : -swing * 0.9;
      L.knee.rotation.x = L.front ? Math.max(0, -Math.cos(a)) * (0.2 + 1.0 * gait) : -Math.max(0, Math.cos(a)) * (0.2 + 0.9 * gait);
    }
    const a0 = ph * Math.PI * 2;
    body.position.y = Math.abs(Math.sin(a0)) * 0.08 * gait;
    body.rotation.x = Math.sin(a0) * 0.05 * gait;
    neck.rotation.x = -Math.sin(a0) * 0.12 * gait;
    tail.rotation.x = 0.3 * gait + Math.sin(a0 * 0.5) * 0.15;
  };
  return g;
}

// ---------------------------------------------------------------- emblem texture
const emblemCache = {};
export function emblemTexture(kind, paint) {
  const key = kind + paint;
  if (emblemCache[key]) return emblemCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = paint; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#f2d06a'; x.strokeStyle = '#f2d06a'; x.lineWidth = 8; x.lineCap = 'round'; x.lineJoin = 'round';
  x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); x.stroke();
  const draw = {
    eagle() { x.beginPath(); x.moveTo(20, 50); x.quadraticCurveTo(45, 80, 64, 60); x.quadraticCurveTo(83, 80, 108, 50); x.quadraticCurveTo(90, 95, 64, 92); x.quadraticCurveTo(38, 95, 20, 50); x.fill(); x.beginPath(); x.arc(64, 50, 10, 0, 7); x.fill(); },
    lion() { for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.arc(64 + Math.cos(a) * 26, 64 + Math.sin(a) * 26, 10, 0, 7); x.fill(); } x.fillStyle = paint; x.beginPath(); x.arc(64, 64, 20, 0, 7); x.fill(); x.fillStyle = '#f2d06a'; x.beginPath(); x.arc(64, 64, 15, 0, 7); x.fill(); },
    dolphin() { x.beginPath(); x.moveTo(24, 80); x.quadraticCurveTo(60, 20, 104, 52); x.quadraticCurveTo(70, 50, 52, 82); x.closePath(); x.fill(); x.beginPath(); x.moveTo(30, 82); x.lineTo(18, 98); x.lineTo(40, 92); x.fill(); },
    sun() { x.beginPath(); x.arc(64, 64, 18, 0, 7); x.fill(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; x.beginPath(); x.moveTo(64 + Math.cos(a) * 26, 64 + Math.sin(a) * 26); x.lineTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); x.stroke(); } },
    owl() { x.beginPath(); x.ellipse(64, 70, 30, 34, 0, 0, 7); x.fill(); x.fillStyle = paint; x.beginPath(); x.arc(52, 62, 9, 0, 7); x.arc(76, 62, 9, 0, 7); x.fill(); },
    wolf() { x.beginPath(); x.moveTo(36, 40); x.lineTo(50, 54); x.lineTo(78, 54); x.lineTo(92, 40); x.lineTo(88, 74); x.lineTo(64, 98); x.lineTo(40, 74); x.closePath(); x.fill(); }
  }[kind];
  if (draw) draw(); else { x.beginPath(); x.arc(64, 64, 14, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  // Julian's painted emblem replaces the drawn one as soon as it has loaded.
  if (draw) { const im = new Image(); im.onload = () => { x.clearRect(0, 0, 128, 128); x.fillStyle = paint; x.fillRect(0, 0, 128, 128); x.drawImage(im, 0, 0, 128, 128); t.needsUpdate = true; }; im.src = new URL('../assets/emblems/' + kind + '.webp', import.meta.url).href; }
  return (emblemCache[key] = t);
}

// ---------------------------------------------------------------- chariot
// level 1 = farm cart ... 5 = gold-trimmed champion chariot. Faces +Z, axle at z=0.
export function buildChariot(level = 1, paint = '#c43c2c', emblem = 'none') {
  const g = new THREE.Group();
  const wood = level === 1 ? '#8a5a2b' : '#a0703a';
  const trim = ['#6b4423', '#6b4423', '#c08a3a', '#8a8f98', '#f2c84a'][level - 1];
  const wheelR = level === 1 ? 0.55 : 0.62;
  // floor
  g.add(mesh(box(1.25, 0.08, 0.9), shade(wood, 0.85), 0, wheelR, 0.05));
  if (level === 1) {
    // farm cart: plank box sides
    g.add(mesh(box(1.25, 0.45, 0.08), wood, 0, wheelR + 0.26, 0.48));
    for (const sx of [-1, 1]) g.add(mesh(box(0.08, 0.4, 0.9), wood, sx * 0.6, wheelR + 0.24, 0.05));
    g.add(mesh(box(1.27, 0.06, 0.1), trim, 0, wheelR + 0.5, 0.48));
  } else {
    // racing chariot: curved front breastwork
    const front = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, level >= 4 ? 0.95 : 0.8, 16, 1, true, -Math.PI / 2.1, Math.PI / 1.05), mat(paint, { side: THREE.DoubleSide }));
    front.position.set(0, wheelR + (level >= 4 ? 0.5 : 0.42), -0.12); g.add(front);
    const arc = Math.PI / 1.05;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.045, 6, 18, arc), mat(trim));
    rim.rotation.order = 'YXZ'; rim.rotation.set(Math.PI / 2, arc / 2 - Math.PI / 2, 0);
    rim.position.set(0, wheelR + (level >= 4 ? 0.97 : 0.82), -0.12); g.add(rim);
    if (level >= 3) { const band = new THREE.Mesh(new THREE.CylinderGeometry(0.67, 0.67, 0.08, 16, 1, true, -Math.PI / 2.1, Math.PI / 1.05), mat(trim, { side: THREE.DoubleSide })); band.position.set(0, wheelR + 0.12, -0.12); g.add(band); }
    if (emblem && emblem !== 'none') {
      const em = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshLambertMaterial({ map: emblemTexture(emblem, paint) }));
      em.position.set(0, wheelR + 0.45, 0.56); g.add(em);
    }
  }
  // wheels
  for (const sx of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(sx * 0.72, wheelR, 0); g.add(w);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(wheelR - 0.05, level >= 4 ? 0.07 : 0.06, 6, 18), mat(level >= 4 ? '#5a5f68' : trim)); tire.rotation.y = Math.PI / 2; w.add(tire);
    const hub = mesh(cyl(0.1, 0.1, 0.16, 10), level === 5 ? '#f2c84a' : '#4a3424'); hub.rotation.z = Math.PI / 2; w.add(hub);
    const spokes = level === 1 ? 4 : 8;
    for (let i = 0; i < spokes; i++) { const sp = mesh(box(0.05, (wheelR - 0.08) * 2, 0.05), level === 1 ? '#6b4423' : wood); sp.rotation.x = i / spokes * Math.PI; w.add(sp); }
    w.userData.wheel = true;
  }
  add(g, mesh(cyl(0.05, 0.05, 1.6, 8), '#4a3424', 0, wheelR, 0), (o) => { o.rotation.z = Math.PI / 2; });
  // pole to the yoke
  const pole = mesh(box(0.08, 0.08, 2.5), '#6b4423', 0, wheelR + 0.15, 1.6); pole.rotation.x = -0.12; g.add(pole);
  g.userData.wheelR = wheelR;
  g.userData.wheels = g.children.filter((c) => c.userData.wheel);
  collapseTree(g, g.userData.wheels);
  return g;
}

// ---------------------------------------------------------------- simple cartoon driver (rivals)
export function buildDriver(r, colour) {
  const g = new THREE.Group();
  const ghost = r.ghost;
  const o = ghost ? { transparent: true, opacity: 0.55, emissive: new THREE.Color('#5fb8ff'), emissiveIntensity: 0.6 } : undefined;
  const M = (c) => mat(c, o);
  const tunic = mesh(cyl(0.2, 0.27, 0.62, 10), M(ghost ? '#dff2ff' : colour), 0, 0.62, 0); g.add(tunic);
  g.add(mesh(cyl(0.21, 0.21, 0.08, 10), M('#6b4423'), 0, 0.72, 0)); // belt (reins wrap)
  const head = mesh(sph(0.21), M(r.skin || '#f2c48d'), 0, 1.14, 0.02); g.add(head);
  for (const sx of [-1, 1]) g.add(mesh(sph(0.035, 6, 5), M('#1c1410'), sx * 0.08, 1.17, 0.2));
  g.add(mesh(box(0.1, 0.03, 0.02), M('#8a3a2a'), 0, 1.07, 0.2)); // smile
  if (r.laurel) {
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 14), M('#d9b23a')); wreath.rotation.x = Math.PI / 2; wreath.position.set(0, 1.26, 0); g.add(wreath);
    add(g, mesh(sph(0.2, 10, 6), M(r.hair || '#1c1410'), 0, 1.22, -0.03), (o) => { o.scale.set(1.05, 0.6, 1.05); });
  } else {
    // leather helmet
    const helm = mesh(new THREE.SphereGeometry(0.225, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(ghost ? '#ffffff' : '#7a5230'), 0, 1.16, 0); g.add(helm);
    g.add(mesh(box(0.06, 0.12, 0.3), M(ghost ? '#ffffff' : colour), 0, 1.38, 0));
  }
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * 0.25, 0.86, 0); g.add(sh);
    sh.add(mesh(cyl(0.06, 0.06, 0.42, 6), M(r.skin || '#f2c48d'), 0, -0.2, 0));
    sh.rotation.x = -1.0; sh.rotation.z = sx * 0.15; arms.push(sh);
  }
  g.add(mesh(cyl(0.09, 0.09, 0.4, 6), M(r.skin || '#f2c48d'), -0.1, 0.18, 0));
  g.add(mesh(cyl(0.09, 0.09, 0.4, 6), M(r.skin || '#f2c48d'), 0.1, 0.18, 0));
  g.userData.arms = arms;
  if (!ghost) collapseTree(g, arms);
  return g;
}

// ---------------------------------------------------------------- crowd figure (instanced)
export function crowdGeometry() {
  const b = new THREE.CylinderGeometry(0.22, 0.3, 0.75, 6); b.translate(0, 0.38, 0);
  const h = new THREE.SphereGeometry(0.2, 6, 5); h.translate(0, 0.95, 0);
  return { body: b, head: h };
}

// ---------------------------------------------------------------- props and landmarks
export function buildTree(kind = 'olive') {
  const g = new THREE.Group();
  if (kind === 'palm') {
    for (let i = 0; i < 6; i++) { const seg = mesh(cyl(0.18 - i * 0.015, 0.2 - i * 0.015, 1.1, 7), '#8a6a44', Math.sin(i * 0.3) * 0.2 * i, 0.55 + i * 1.05, 0); seg.rotation.z = -0.05 * i; g.add(seg); }
    for (let i = 0; i < 7; i++) { const leaf = mesh(box(0.35, 0.06, 2.4), '#4a8a3a', 1.2, 6.5, 0); leaf.geometry.translate(0, 0, 1.1); leaf.position.set(1.1, 6.4, 0); leaf.rotation.set(0.5, i / 7 * Math.PI * 2, 0); g.add(leaf); }
  } else if (kind === 'cypress') {
    g.add(mesh(cyl(0.12, 0.15, 1, 6), '#5a3a24', 0, 0.5, 0));
    g.add(mesh(new THREE.ConeGeometry(0.9, 6, 8), '#2e5a32', 0, 3.8, 0));
  } else {
    g.add(mesh(cyl(0.25, 0.35, 2.2, 7), '#6b5a44', 0, 1.1, 0));
    for (let i = 0; i < 4; i++) g.add(mesh(sph(1.1 + Math.random() * 0.4, 8, 6), i % 2 ? '#7a9a5a' : '#8aa86a', Math.cos(i * 1.6) * 0.9, 2.8 + Math.random() * 0.6, Math.sin(i * 1.6) * 0.9));
  }
  return g;
}
export function buildHay() { const g = new THREE.Group(); g.add(mesh(box(1.4, 0.8, 0.9), '#e2c46a', 0, 0.4, 0)); g.add(mesh(box(1.42, 0.06, 0.92), '#b8963a', 0, 0.45, 0)); return g; }
export function buildChicken(color = '#ffffff') {
  const g = new THREE.Group();
  add(g, mesh(sph(0.22, 8, 6), color, 0, 0.32, 0), (o) => { o.scale.set(1, 0.9, 1.25); });
  g.add(mesh(sph(0.12, 8, 6), color, 0, 0.56, 0.18));
  add(g, mesh(new THREE.ConeGeometry(0.04, 0.1, 4), '#f2a020', 0, 0.55, 0.32), (o) => { o.rotation.x = Math.PI / 2; });
  g.add(mesh(box(0.06, 0.08, 0.1), '#d02020', 0, 0.7, 0.18));
  for (const sx of [-1, 1]) g.add(mesh(cyl(0.015, 0.015, 0.2, 4), '#f2a020', sx * 0.08, 0.1, 0));
  return g;
}
export function buildGoat() {
  const g = new THREE.Group();
  g.add(mesh(box(0.45, 0.4, 0.8), '#e8e0d0', 0, 0.65, 0));
  g.add(mesh(box(0.28, 0.3, 0.34), '#e8e0d0', 0, 0.95, 0.5));
  for (const sx of [-1, 1]) { g.add(mesh(new THREE.ConeGeometry(0.04, 0.2, 5), '#8a7a6a', sx * 0.08, 1.15, 0.45)); for (const z of [-0.3, 0.3]) g.add(mesh(cyl(0.05, 0.05, 0.45, 5), '#c8c0b0', sx * 0.15, 0.22, z)); }
  g.add(mesh(box(0.08, 0.14, 0.06), '#c8c0b0', 0, 0.75, 0.66));
  return g;
}
export function buildCone() { const g = new THREE.Group(); g.add(mesh(new THREE.ConeGeometry(0.3, 0.9, 8), '#e86a2a', 0, 0.45, 0)); g.add(mesh(cyl(0.2, 0.25, 0.12, 8), '#ffffff', 0, 0.45, 0)); return g; }
export function buildWreath() {
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.12, 6, 16), mat('#4aa83a', { emissive: new THREE.Color('#1a5a14'), emissiveIntensity: 0.5 }));
  g.add(t); g.position.y = 1.6; return g;
}
export function buildDebris(kind) {
  const g = new THREE.Group();
  if (kind === 'wheel') { const w = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 6, 14), mat('#6b4423')); w.rotation.x = Math.PI / 2; w.position.y = 0.1; g.add(w); for (let i = 0; i < 4; i++) { const s = mesh(box(0.05, 0.05, 1.0), '#8a5a2b', 0, 0.1, 0); s.rotation.y = i * Math.PI / 4; g.add(s); } }
  else { g.add(mesh(cyl(0.4, 0.3, 0.5, 8), '#b8863a', 0, 0.25, 0)); for (let i = 0; i < 4; i++) g.add(mesh(sph(0.12, 6, 5), i % 2 ? '#d84a2a' : '#e8c04a', Math.cos(i) * 0.6, 0.12, Math.sin(i) * 0.6)); }
  return g;
}
export function buildTorch() {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.08, 0.1, 2.4, 6), '#4a3424', 0, 1.2, 0));
  g.add(mesh(cyl(0.22, 0.12, 0.25, 8), '#5a5f68', 0, 2.45, 0));
  const flame = mesh(new THREE.ConeGeometry(0.2, 0.6, 7), '#ffb040', 0, 2.8, 0, { emissive: new THREE.Color('#ff8020'), emissiveIntensity: 1 });
  g.add(flame); g.userData.flame = flame;
  return g;
}
export function buildLantern() {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.05, 0.05, 1.6, 5), '#8a6a3a', 0, 0.8, 0));
  g.add(mesh(box(0.4, 0.5, 0.4), '#ffd27a', 0, 1.8, 0, { emissive: new THREE.Color('#ffaa40'), emissiveIntensity: 1 }));
  add(g, mesh(new THREE.ConeGeometry(0.32, 0.25, 4), '#8a6a3a', 0, 2.18, 0), (o) => { o.rotation.y = Math.PI / 4; });
  return g;
}
export function buildObelisk(h = 14) {
  const g = new THREE.Group();
  g.add(mesh(box(2.4, 1.2, 2.4), '#d8cbb0', 0, 0.6, 0));
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, h, 4), mat('#c8a878')); shaft.rotation.y = Math.PI / 4; shaft.position.y = 1.2 + h / 2; g.add(shaft);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 4), mat('#f2c84a')); tip.rotation.y = Math.PI / 4; tip.position.y = 1.2 + h + 0.7; g.add(tip);
  return g;
}
// Lap counters: 7 eggs and 7 dolphins on a frame. setLaps(n) tips down that many.
export function buildLapCounter(kind) {
  const g = new THREE.Group();
  g.add(mesh(box(5.6, 0.3, 0.5), '#d8cbb0', 0, 3.3, 0));
  for (const sx of [-1, 1]) g.add(mesh(box(0.35, 3.3, 0.35), '#d8cbb0', sx * 2.7, 1.65, 0));
  const items = [];
  for (let i = 0; i < 7; i++) {
    const piv = new THREE.Group(); piv.position.set(-2.4 + i * 0.8, 3.45, 0); g.add(piv);
    if (kind === 'egg') { const e = mesh(sph(0.26, 10, 8), '#f4efe6', 0, 0.35, 0); e.scale.set(0.8, 1.15, 0.8); piv.add(e); }
    else { const d = mesh(new THREE.CapsuleGeometry(0.12, 0.45, 4, 8), '#c08a3a', 0, 0.3, 0); d.rotation.z = 0.5; piv.add(d); piv.add(mesh(new THREE.ConeGeometry(0.12, 0.2, 4), '#c08a3a', 0.2, 0.62, 0)); }
    items.push(piv);
  }
  g.userData.items = items;
  g.setLaps = (n) => items.forEach((p, i) => { p.userData.target = i < n ? -Math.PI / 2 : 0; });
  g.tick = (dt) => items.forEach((p) => { const t = p.userData.target || 0; p.rotation.z += (t - p.rotation.z) * Math.min(1, dt * 5); });
  return g;
}
export function buildMeta() {
  // three cones on a half-round base
  const g = new THREE.Group();
  g.add(mesh(cyl(2.2, 2.4, 1.2, 16), '#d8cbb0', 0, 0.6, 0));
  for (let i = -1; i <= 1; i++) { g.add(mesh(new THREE.ConeGeometry(0.5, 4.2, 10), '#c8a050', i * 1.2, 3.2, 0)); g.add(mesh(sph(0.25, 8, 6), '#f2c84a', i * 1.2, 5.35, 0)); }
  return g;
}
export function buildLighthouse() {
  const g = new THREE.Group();
  g.add(mesh(box(14, 14, 14), '#e8e2d4', 0, 7, 0));
  g.add(mesh(cyl(4.5, 5.5, 18, 8), '#e8e2d4', 0, 23, 0));
  g.add(mesh(cyl(2.6, 3, 10, 12), '#e8e2d4', 0, 37, 0));
  g.add(mesh(sph(2.6, 10, 8), '#ffe6a0', 0, 43.5, 0, { emissive: new THREE.Color('#ffcc66'), emissiveIntensity: 0.8 }));
  return g;
}
export function buildBanner(color) {
  const g = new THREE.Group();
  g.add(mesh(cyl(0.06, 0.06, 4.5, 5), '#6b4423', 0, 2.25, 0));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0, 6, 1), mat(color, { side: THREE.DoubleSide }));
  flag.position.set(0.72, 3.9, 0); g.add(flag); g.userData.flag = flag;
  return g;
}
