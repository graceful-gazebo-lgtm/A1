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
const G = { blade: BLADES.blue }; // the current blade colour, for parts with a glowing crystal window
function pommel(id, M) {
  const g = new THREE.Group();
  if (id === 'spike') { const s = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 20), M); s.rotation.x = Math.PI; s.position.y = 0.0; g.add(s); g.add(cyl(0.032, 0.03, 0.02, M, 0.035)); }
  else if (id === 'ring') { const r = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 10, 24), M); r.position.y = 0.0; g.add(r); g.add(cyl(0.03, 0.03, 0.025, M, 0.035)); }
  else if (id === 'flat_disc') { g.add(cyl(0.038, 0.038, 0.012, M, 0.015)); g.add(cyl(0.03, 0.034, 0.03, M, 0.035)); }
  else if (id === 'faceted_gem') { g.add(cyl(0.031, 0.031, 0.024, M, 0.036)); const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026), mat(G.blade, { emissive: G.blade, emissiveIntensity: 0.7, metalness: 0.2, roughness: 0.15, flatShading: true })); gem.scale.y = 1.4; gem.position.y = 0.0; g.add(gem); }
  else if (id === 'stepped_cap') { g.add(cyl(0.036, 0.036, 0.012, M, 0.042)); g.add(cyl(0.03, 0.03, 0.012, M, 0.03)); g.add(cyl(0.023, 0.023, 0.012, M, 0.018)); g.add(cyl(0.015, 0.015, 0.012, M, 0.006)); }
  else if (id === 'lantern_cage') { g.add(cyl(0.032, 0.032, 0.012, M, 0.045)); g.add(cyl(0.032, 0.032, 0.008, M, -0.004)); const core = cyl(0.016, 0.016, 0.04, mat(G.blade, { emissive: G.blade, emissiveIntensity: 1.1 }), 0.02); g.add(core); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; const b = cyl(0.004, 0.004, 0.05, M, 0.02, 6); b.position.x = Math.cos(a) * 0.028; b.position.z = Math.sin(a) * 0.028; g.add(b); } }
  else if (id === 'wing_guard') { g.add(cyl(0.032, 0.034, 0.03, M, 0.03)); for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.012), M); w.position.set(sd * 0.045, 0.012, 0); w.rotation.z = sd * 0.5; g.add(w); } }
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
  } else if (id === 'diamond_knurl') {
    g.add(cyl(0.028, 0.028, h, M, y));
    const dm = mat('#2a2c33', { metalness: 0.6, roughness: 0.5 });
    for (let r = 0; r < 7; r++) for (let i = 0; i < 10; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.009, 0.006), dm); const a = i / 10 * Math.PI * 2 + (r % 2) * 0.31; d.position.set(Math.cos(a) * 0.029, y - h / 2 + 0.015 + r * 0.02, Math.sin(a) * 0.029); d.rotation.set(0, -a, Math.PI / 4); g.add(d); }
  } else if (id === 't_tracks') {
    g.add(cyl(0.027, 0.027, h, mat('#1c1d22', { roughness: 0.8 }), y));
    for (let i = 0; i < 6; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.008, h * 0.9, 0.01), M); const a = i / 6 * Math.PI * 2; t.position.set(Math.cos(a) * 0.029, y, Math.sin(a) * 0.029); t.rotation.y = -a; g.add(t); }
  } else if (id === 'braided_cord') {
    g.add(cyl(0.028, 0.028, h, mat('#1a2a44'), y));
    for (let i = 0; i < 10; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.005, 6, 24), mat(i % 2 ? '#d9b25a' : '#2f5fa8', { roughness: 0.8 })); t.rotation.x = Math.PI / 2 + (i % 2 ? 0.3 : -0.3); t.position.y = y - h / 2 + 0.01 + i * 0.015; g.add(t); }
  } else if (id === 'ivory_rings') {
    g.add(cyl(0.029, 0.029, h, mat('#efe6d2', { roughness: 0.55 }), y));
    for (let i = 0; i < 4; i++) g.add(cyl(0.031, 0.031, 0.006, mat('#3a2a1a'), y - 0.055 + i * 0.037));
  } else if (id === 'crystal_window') {
    g.add(cyl(0.028, 0.028, h, M, y));
    const w = mat(G.blade, { emissive: G.blade, emissiveIntensity: 1.0 });
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.008), w); const a = i / 3 * Math.PI * 2; b.position.set(Math.cos(a) * 0.027, y, Math.sin(a) * 0.027); b.rotation.y = -a; g.add(b); }
    g.add(cyl(0.031, 0.031, 0.01, M, y - 0.03)); g.add(cyl(0.031, 0.031, 0.01, M, y + 0.03));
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
  } else if (id === 'toggle_lever') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.03, 0.01), mat('#222')); base.position.set(0, y, 0.033); g.add(base);
    const lever = cyl(0.003, 0.003, 0.03, M, 0, 8); lever.position.set(0, y + 0.006, 0.045); lever.rotation.x = 0.6; g.add(lever);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.006, 10, 8), mat('#ff4d4d')); knob.position.set(0, y + 0.018, 0.055); g.add(knob);
  } else if (id === 'three_buttons') {
    ['#ff4d4d', '#4dd2ff', '#7dff6a'].forEach((c, i) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 12), mat(c, { emissive: c, emissiveIntensity: 0.4 })); b.rotation.x = Math.PI / 2; b.position.set(0, y - 0.02 + i * 0.02, 0.034); g.add(b); });
  } else if (id === 'gear_wheel') {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.008, 10), M); wheel.rotation.z = Math.PI / 2; wheel.position.set(0, y, 0.034); g.add(wheel);
    for (let i = 0; i < 10; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.005, 0.005), M); const a = i / 10 * Math.PI * 2; t.position.set(0, y + Math.sin(a) * 0.016, 0.034 + Math.cos(a) * 0.016); t.rotation.x = a; g.add(t); }
  } else if (id === 'activation_strip') {
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.06, 0.008), mat(G.blade, { emissive: G.blade, emissiveIntensity: 1.0 })); s2.position.set(0, y, 0.033); g.add(s2);
    g.add(cyl(0.034, 0.034, 0.006, M, y - 0.034)); g.add(cyl(0.034, 0.034, 0.006, M, y + 0.034));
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
  } else if (id === 'crown_prongs') {
    g.add(cyl(0.035, 0.034, 0.045, M, y - 0.005));
    for (let i = 0; i < 4; i++) { const pr = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.04, 0.008), M); const a = i / 4 * Math.PI * 2 + Math.PI / 4; pr.position.set(Math.cos(a) * 0.03, y + 0.035, Math.sin(a) * 0.03); pr.rotation.y = -a; g.add(pr); }
  } else if (id === 'slanted_cut') {
    const geo = new THREE.CylinderGeometry(0.036, 0.034, 0.07, 28); const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) if (pos.getY(i) > 0) pos.setY(i, pos.getY(i) + pos.getX(i) * 0.6);
    geo.computeVertexNormals(); const m2 = new THREE.Mesh(geo, M); m2.position.y = y; g.add(m2);
  } else if (id === 'double_ring') {
    g.add(cyl(0.034, 0.033, 0.055, M, y)); g.add(cyl(0.042, 0.042, 0.009, M, y + 0.024)); g.add(cyl(0.042, 0.042, 0.009, M, y - 0.008));
  } else if (id === 'side_vents') {
    g.add(cyl(0.036, 0.034, 0.055, M, y));
    for (const sd of [-1, 1]) { const v = cyl(0.009, 0.011, 0.03, M, 0, 10); v.rotation.z = Math.PI / 2; v.position.set(sd * 0.05, y, 0); g.add(v); const glow = cyl(0.006, 0.006, 0.002, mat(G.blade, { emissive: G.blade, emissiveIntensity: 1.2 }), 0, 10); glow.rotation.z = Math.PI / 2; glow.position.set(sd * 0.066, y, 0); g.add(glow); }
  } else if (id === 'tapered_nozzle') {
    g.add(cyl(0.024, 0.036, 0.075, M, y + 0.008)); g.add(cyl(0.026, 0.026, 0.006, mat('#222'), y + 0.044));
  } else if (id === 'crystal_window') {
    g.add(cyl(0.036, 0.034, 0.055, M, y)); g.add(cyl(0.037, 0.037, 0.018, mat(G.blade, { emissive: G.blade, emissiveIntensity: 1.0, transparent: true, opacity: 0.9 }), y));
  } else { g.add(cyl(0.038, 0.034, 0.05, M, y)); g.add(cyl(0.041, 0.041, 0.01, M, y + 0.022)); } // classic_ring
  g.add(cyl(0.016, 0.016, 0.004, mat('#222'), y + 0.03)); // blade hole
  return g;
}
function accents(id, M, bladeCol) {
  const g = new THREE.Group();
  if (id === 'gold_bands') { const gm = mat('#e8c04a', { metalness: 0.9, roughness: 0.25 }); g.add(cyl(0.034, 0.034, 0.01, gm, 0.19)); g.add(cyl(0.034, 0.034, 0.01, gm, 0.262)); }
  else if (id === 'glowing_stripes') { const em = mat(bladeCol, { emissive: bladeCol, emissiveIntensity: 1.2 }); for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.06, 0.006), em); const a = i / 3 * Math.PI * 2 + 0.5; s.position.set(Math.cos(a) * 0.033, 0.225, Math.sin(a) * 0.033); g.add(s); } }
  else if (id === 'belt_clip') { const c = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.012), M); c.position.set(0, 0.17, -0.034); g.add(c); }
  else if (id === 'crystal_studs') { for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.008), mat(bladeCol, { emissive: bladeCol, emissiveIntensity: 0.9, flatShading: true })); const a = (i + 0.5) / 4 * Math.PI * 2; st.position.set(Math.cos(a) * 0.035, 0.235, Math.sin(a) * 0.035); g.add(st); } }
  else if (id === 'copper_wire') { const cm = mat('#c27a4a', { metalness: 0.9, roughness: 0.3 }); const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 8; pts.push(new THREE.Vector3(Math.cos(a) * 0.034, 0.17 + i / 60 * 0.1, Math.sin(a) * 0.034)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.0025, 6), cm)); }
  else if (id === 'glow_rings') { const em = mat(bladeCol, { emissive: bladeCol, emissiveIntensity: 1.3 }); [0.06, 0.19, 0.262].forEach((yy) => g.add(cyl(0.0335, 0.0335, 0.004, em, yy))); }
  else if (id === 'leather_strap') { const lm = mat('#7a4a26', { roughness: 0.9 }); [0.075, 0.105, 0.135].forEach((yy) => { const b = cyl(0.0375, 0.0375, 0.016, lm, yy); b.rotation.z = 0.18; g.add(b); }); }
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
  const bladeCol = BLADES[p.blade] || BLADES.blue; G.blade = bladeCol;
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
