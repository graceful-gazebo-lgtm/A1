// Shared 3D lightsaber, owned by the Jedi game and used by the hub (belt and trophy shelf).
//   import { buildSaber, setBlade } from './saber3d.js';
//   const g = await buildSaber({ emitter, switch, grip, pommel, accents, metal, blade }, { lit: true });
// Returns a THREE.Group. The hilt stands along +Y from the pommel (y = 0) to the emitter (about y = 0.32),
// about the size the hub avatar expects. An empty named "Belt" marks where it hangs from the hips.
// Parts are built in code for now. When models/saber_parts.glb exists (Blender parts named Emitter_classic_ring,
// Grip_wrapped_leather, ...), matching parts are taken from it instead.
import * as THREE from './vendor/three.module.min.js';

const METALS = { silver: '#c9ced6', brass: '#c8a24a', black: '#3a3c44', white: '#f2f2f2', copper: '#c27a4a', gold: '#e8c04a' };
const BLADES = { blue: '#3fa9ff', red: '#ff3b3b', green: '#3dff6e', yellow: '#ffe14d', purple: '#b36bff', orange: '#ff8a1f', sparkle: '#e6f6ff', polka_dot: '#ff6bd5', kazoo: '#ffd23f', rainbow: '#ffffff' };
export const DEFAULT_SABER = { emitter: 'classic_ring', switch: 'single_button', grip: 'ribbed_rubber', pommel: 'round_cap', accents: 'none', metal: 'silver', blade: 'blue' };
export const BLADE_LENGTH = 0.95;

const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.45, metalness: 0.1 }, o || {}));
const metalMat = (id) => mat(METALS[id] || METALS.silver, { metalness: 0.85, roughness: 0.28 });
const cyl = (rt, rb, h, m, y, seg = 24) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); g.position.y = y; return g; };

// ---- optional Blender parts ----
let glbParts = null;
async function loadParts() {
  if (glbParts !== null) return glbParts;
  glbParts = false;
  try {
    const url = new URL('./models/saber_parts.glb', import.meta.url).href;
    const head = await fetch(url, { method: 'HEAD' });
    if (!head.ok) return glbParts;
    const { GLTFLoader } = await import('./vendor/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(url);
    glbParts = {}; gltf.scene.traverse((o) => { if (o.name) glbParts[o.name.toLowerCase()] = o; });
  } catch (e) { glbParts = false; }
  return glbParts;
}
function fromGlb(slot, id, metal) {
  if (!glbParts) return null;
  const src = glbParts[(slot + '_' + id).toLowerCase()];
  if (!src) return null;
  const c = src.clone(true);
  c.traverse((o) => { if (o.isMesh && o.material && o.material.name && /metal/i.test(o.material.name)) o.material = metalMat(metal); });
  return c;
}

// ---- parts built in code (same ids as catalog.js saber.slots) ----
function pommel(id, M) {
  const g = new THREE.Group();
  if (id === 'spike') { const s = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 20), M); s.rotation.x = Math.PI; s.position.y = 0.0; g.add(s); g.add(cyl(0.032, 0.03, 0.02, M, 0.035)); }
  else if (id === 'ring') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 10, 24), M); r.position.y = 0.0; g.add(r); g.add(cyl(0.03, 0.03, 0.025, M, 0.035)); }
  else if (id === 'flat_disc') { g.add(cyl(0.038, 0.038, 0.012, M, 0.015)); g.add(cyl(0.03, 0.034, 0.03, M, 0.035)); }
  else { const s = new THREE.Mesh(new THREE.SphereGeometry(0.034, 20, 14), M); s.position.y = 0.022; g.add(s); } // round_cap
  return g;
}
function grip(id, M) {
  const g = new THREE.Group(); const y = 0.12, h = 0.15;
  if (id === 'wrapped_leather') {
    g.add(cyl(0.029, 0.029, h, mat('#6b4423', { roughness: 0.8 }), y));
    for (let i = 0; i < 7; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.0295, 0.004, 6, 24), mat('#3d2614', { roughness: 0.9 })); t.rotation.x = Math.PI / 2 + 0.25; t.position.y = y - h / 2 + 0.012 + i * 0.021; g.add(t); }
  } else if (id === 'carved_wood') {
    g.add(cyl(0.03, 0.028, h, mat('#9a6a35', { roughness: 0.7 }), y));
    for (let i = 0; i < 3; i++) g.add(cyl(0.031, 0.031, 0.006, mat('#5a3a1a'), y - 0.05 + i * 0.05));
  } else if (id === 'ridged_metal') {
    g.add(cyl(0.028, 0.028, h, M, y));
    for (let i = 0; i < 8; i++) g.add(cyl(0.032, 0.032, 0.008, M, y - h / 2 + 0.01 + i * 0.019));
  } else { // ribbed_rubber
    g.add(cyl(0.028, 0.028, h, mat('#2a2a30', { roughness: 0.9 }), y));
    for (let i = 0; i < 9; i++) g.add(cyl(0.031, 0.031, 0.007, mat('#18181c', { roughness: 0.9 }), y - h / 2 + 0.01 + i * 0.017));
  }
  return g;
}
function body(id, M) { // switch section
  const g = new THREE.Group(); const y = 0.225;
  g.add(cyl(0.032, 0.032, 0.075, M, y));
  if (id === 'double_slider') {
    [[-0.012, '#ffcf4d'], [0.014, '#4dd2ff']].forEach(([dy, c]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.014), mat(c, { emissive: c, emissiveIntensity: 0.3 })); b.position.set(0, y + dy, 0.034); g.add(b); });
  } else if (id === 'glowing_dial') {
    const d = cyl(0.012, 0.012, 0.01, mat('#9b6bff', { emissive: '#9b6bff', emissiveIntensity: 0.9 }), 0); d.rotation.x = Math.PI / 2; d.position.set(0, y, 0.034); g.add(d);
  } else {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.026, 0.014), mat('#ff4d4d', { emissive: '#ff2020', emissiveIntensity: 0.3 })); b.position.set(0, y, 0.034); g.add(b);
  }
  return g;
}
function emitter(id, M) {
  const g = new THREE.Group(); const y = 0.29;
  if (id === 'flared_shroud') { g.add(cyl(0.046, 0.033, 0.06, M, y)); g.add(cyl(0.03, 0.03, 0.062, mat('#111'), y + 0.002)); }
  else if (id === 'curved_claw') {
    g.add(cyl(0.036, 0.033, 0.05, M, y - 0.005));
    for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.05, 8), M); const a = i / 3 * Math.PI * 2; c.position.set(Math.cos(a) * 0.033, y + 0.035, Math.sin(a) * 0.033); c.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(c); }
  } else if (id === 'vented_emitter') {
    g.add(cyl(0.037, 0.035, 0.065, M, y));
    for (let i = 0; i < 6; i++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.045, 0.01), mat('#151515')); const a = i / 6 * Math.PI * 2; v.position.set(Math.cos(a) * 0.036, y, Math.sin(a) * 0.036); v.rotation.y = -a; g.add(v); }
  } else { g.add(cyl(0.038, 0.034, 0.05, M, y)); g.add(cyl(0.041, 0.041, 0.01, M, y + 0.022)); } // classic_ring
  g.add(cyl(0.016, 0.016, 0.004, mat('#222'), y + 0.03)); // blade hole
  return g;
}
function accents(id, M, bladeCol) {
  const g = new THREE.Group();
  if (id === 'gold_bands') { const gm = mat('#e8c04a', { metalness: 0.9, roughness: 0.25 }); g.add(cyl(0.034, 0.034, 0.01, gm, 0.19)); g.add(cyl(0.034, 0.034, 0.01, gm, 0.262)); }
  else if (id === 'glowing_stripes') { const em = mat(bladeCol, { emissive: bladeCol, emissiveIntensity: 1.2 }); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.06, 0.006), em); const a = i / 3 * Math.PI * 2 + 0.5; s.position.set(Math.cos(a) * 0.033, 0.225, Math.sin(a) * 0.033); g.add(s); } }
  else if (id === 'belt_clip') { const c = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.012), M); c.position.set(0, 0.17, -0.034); g.add(c); }
  else if (id === 'dangling_charm') { const cord = cyl(0.002, 0.002, 0.05, mat('#e8c04a'), -0.025, 6); g.add(cord); const ch = new THREE.Mesh(new THREE.SphereGeometry(0.01, 12, 8), mat('#ff6bd5', { emissive: '#ff6bd5', emissiveIntensity: 0.3 })); ch.position.y = -0.055; g.add(ch); }
  return g;
}

// ---- blade ----
function rainbowTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d');
  const gr = x.createLinearGradient(0, 64, 0, 0); ['#ff3b3b', '#ff8a1f', '#ffe14d', '#3dff6e', '#3fa9ff', '#b36bff'].forEach((col, i) => gr.addColorStop(i / 5, col));
  x.fillStyle = gr; x.fillRect(0, 0, 4, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function blade(id) {
  const col = BLADES[id] || BLADES.blue;
  const g = new THREE.Group(); g.name = 'Blade';
  const L = BLADE_LENGTH;
  const coreGeo = new THREE.CylinderGeometry(0.011, 0.012, L, 16); coreGeo.translate(0, L / 2, 0);
  const core = new THREE.Mesh(coreGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.011, 12, 8), core.material); tip.position.y = L;
  const glowMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  if (id === 'rainbow') { glowMat.map = rainbowTexture(); glowMat.color = new THREE.Color('#ffffff'); }
  const glowGeo = new THREE.CylinderGeometry(0.024, 0.026, L + 0.02, 16, 1, true); glowGeo.translate(0, L / 2, 0);
  const glow = new THREE.Mesh(glowGeo, glowMat);
  const outerGeo = new THREE.CylinderGeometry(0.045, 0.05, L + 0.05, 16, 1, true); outerGeo.translate(0, L / 2, 0);
  const outer = new THREE.Mesh(outerGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, map: glowMat.map || null }));
  g.add(core, tip, glow, outer);
  if (id === 'polka_dot') for (let i = 0; i < 9; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' })); const a = i * 2.1; d.position.set(Math.cos(a) * 0.022, 0.08 + i * 0.1, Math.sin(a) * 0.022); g.add(d); }
  if (id === 'sparkle') for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.012), new THREE.MeshBasicMaterial({ color: '#ffffff' })); const a = i * 1.7; s.position.set(Math.cos(a) * 0.04, 0.05 + i * 0.065, Math.sin(a) * 0.04); s.userData.sparkle = true; g.add(s); }
  if (id === 'kazoo') { const k = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#e8c04a', metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide })); k.position.y = L + 0.04; k.rotation.x = Math.PI; g.add(k); }
  const light = new THREE.PointLight(col, 0.8, 1.6); light.position.y = L * 0.4; g.add(light);
  return g;
}

/** Extends or retracts the blade: amount 0 (off) to 1 (fully lit). */
export function setBlade(group, amount) {
  const b = group && group.userData && group.userData.blade; if (!b) return;
  b.visible = amount > 0.001; b.scale.y = Math.max(0.001, amount);
}

export async function buildSaber(params, opts) {
  const p = Object.assign({}, DEFAULT_SABER, params || {});
  const lit = !!(opts && opts.lit);
  await loadParts();
  const M = metalMat(p.metal);
  const bladeCol = BLADES[p.blade] || BLADES.blue;
  const g = new THREE.Group(); g.name = 'Saber';
  const part = (slot, id, fn) => fromGlb(slot, id, p.metal) || fn();
  const hilt = new THREE.Group(); hilt.name = 'Hilt';
  hilt.add(part('Pommel', p.pommel, () => pommel(p.pommel, M)));
  hilt.add(part('Grip', p.grip, () => grip(p.grip, M)));
  hilt.add(part('Switch', p.switch, () => body(p.switch, M)));
  hilt.add(part('Emitter', p.emitter, () => emitter(p.emitter, M)));
  hilt.add(part('Accents', p.accents, () => accents(p.accents, M, bladeCol)));
  g.add(hilt);
  const bl = blade(p.blade); bl.position.y = 0.318; g.add(bl);
  g.userData.blade = bl; g.userData.params = p;
  setBlade(g, lit ? 1 : 0);
  const belt = new THREE.Object3D(); belt.name = 'Belt'; belt.position.set(0, 0.17, -0.035); g.add(belt);
  return g;
}
