// Sculpted race models made in Blender (games/rome/models/*.glb), cozy stylized look.
// Each builder returns the same interface as the old procedural builders in models.js,
// and the caller falls back to those if a file fails to load.
import * as THREE from '../../../vendor/three.module.min.js';
import { GLTFLoader } from '../../../vendor/GLTFLoader.js';

const BASE = new URL('../models/', import.meta.url).href;
const cache = {};
const loader = new GLTFLoader();
export function preload(names) { return Promise.all(names.map((n) => load(n).catch(() => null))); }
function load(name) { if (!cache[name]) cache[name] = loader.loadAsync(BASE + name + '.glb'); return cache[name]; }
export function loaded(name) { return cache[name] && cache[name].__done ? cache[name].__gltf : null; }

function cloneSkinned(src) {
  const clone = src.clone(true);
  const cb = {}; clone.traverse((o) => { if (o.isBone) cb[o.name] = o; });
  clone.traverse((o) => { if (o.isSkinnedMesh) { const sk = o.skeleton; o.bind(new THREE.Skeleton(sk.bones.map((b) => cb[b.name]), sk.boneInverses), o.matrixWorld); } });
  return clone;
}
const C = (c) => new THREE.Color(c);
function lambertize(root, tint, opts = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = false; o.frustumCulled = false;
    const conv = (m) => {
      const col = tint(m.name, m.color) || m.color.clone();
      const n = new THREE.MeshLambertMaterial({ color: col, vertexColors: !!o.geometry.attributes.color, map: m.map || null });
      if (opts.ghost) { n.transparent = true; n.opacity = 0.4; n.depthWrite = false; n.emissive = C('#5fb8ff'); n.emissiveIntensity = 0.5; }
      if (m.name === 'Shine') { n.emissive = C('#ffffff'); }
      n.name = m.name; return n;
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
}

// ---------------------------------------------------------------- horse
// h: {coat, mane, small, big, blaze}; opts: {blanket, plume} colours. Returns a Group (faces +Z) with tick(dt, speed).
export async function buildHorseGLB(h, opts = {}) {
  const gltf = await load('horse');
  const g = new THREE.Group();
  const model = cloneSkinned(gltf.scene); g.add(model);
  const coat = C(h.coat || '#8a5a32'), mane = C(h.mane || '#2a1a10');
  const muzzle = coat.clone().lerp(C('#e8d4b8'), 0.35);
  lambertize(model, (n) => n === 'Coat' ? coat : n === 'Mane' ? mane : n === 'Muzzle' ? muzzle : null, opts);
  const B = {}; model.traverse((o) => { if (o.isBone) B[o.name] = o; });
  const rest = {}; for (const k in B) rest[k] = B[k].quaternion.clone();
  const s = h.small ? 0.84 : h.big ? 1.08 : 1; g.scale.setScalar(s);
  // tack and markings ride on the bones
  if (h.blaze && B.Head) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.03, 0.34), new THREE.MeshLambertMaterial({ color: '#f4efe6' })); attachAt(B.Head, m, new THREE.Vector3(0, 1.93, -1.36), model); }
  if (opts.blanket && B.Body) attachAt(B.Body, blanketMesh(opts.blanket), new THREE.Vector3(0, 1.24, 0.0), model);
  if (opts.plume && B.Head) {
    const pl = new THREE.Group(), pm = new THREE.MeshLambertMaterial({ color: opts.plume });
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), pm); f.scale.set(0.8, 1.6, 0.8); f.position.set((i - 1.5) * 0.03, 0.1 + (i % 2) * 0.03, i * 0.03); f.rotation.x = -0.3 - i * 0.12; pl.add(f); }
    attachAt(B.Head, pl, new THREE.Vector3(0, 2.18, -0.98), model);
  }
  let ph = Math.random();
  const q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const set = (n, ax, a) => { const b = B[n]; if (!b) return; b.quaternion.copy(rest[n]).multiply(q.setFromAxisAngle(ax, a)); };
  const OFF = { FL: 0.0, FR: 0.12, HL: 0.52, HR: 0.64 };
  g.tick = (dt, v) => {
    const k = Math.min(1, v / 8); // 0 standing .. 1 full gallop
    ph = (ph + dt * (0.5 + v * 0.1)) % 1;
    for (const L in OFF) {
      const a = (ph + OFF[L]) * Math.PI * 2, front = L[0] === 'F';
      const swing = Math.sin(a) * (front ? 0.55 : 0.5) * k;
      const lift = Math.max(0, Math.cos(a)) * k;
      set(`Leg${L}_U`, X, swing);
      set(`Leg${L}_L`, X, front ? -lift * 1.1 : lift * 0.9);
      set(`Leg${L}_H`, X, front ? lift * 0.6 : -lift * 0.5);
    }
    const a0 = ph * Math.PI * 2;
    set('Body', X, Math.sin(a0 * 2) * 0.04 * k);
    set('Neck', X, Math.sin(a0 * 2 + 1) * 0.08 * k);
    set('Head', X, -Math.sin(a0 * 2 + 1) * 0.05 * k);
    set('Tail1', Z, Math.sin(performance.now() / 300) * 0.15 + 0.3 * k);
    model.position.y = Math.abs(Math.sin(a0 * 2)) * 0.06 * k;
  };
  g.userData.glb = true;
  return g;
}
function blanketMesh(col) {
  const geo = new THREE.CylinderGeometry(0.43, 0.43, 0.75, 20, 1, true, Math.PI * 0.55, Math.PI * 0.9);
  geo.rotateX(Math.PI / 2); // tube along Z (the horse's length), open underneath
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide }));
}
// attach a mesh to a bone at a rest-pose point written as (x, height, Blender y), where negative Blender y = forward
function attachAt(bone, mesh, p, model) {
  model.updateMatrixWorld(true);
  const w = new THREE.Vector3(p.x, p.y, -p.z).applyMatrix4(model.matrixWorld);
  bone.add(mesh); mesh.position.copy(bone.worldToLocal(w));
  mesh.quaternion.copy(bone.getWorldQuaternion(new THREE.Quaternion()).invert());
}

// ---------------------------------------------------------------- chariots
// level 1 = the village farm cart; 2-5 = racing chariot with trim that gets fancier (wood, bronze, silver, gold).
const TRIM = { 2: '#9a6a3a', 3: '#c8923e', 4: '#c4c8d0', 5: '#f2c84a' };
export async function buildChariotGLB(level = 1, paint = '#c43c2c', emblem = 'none', emblemTex = null) {
  const gltf = await load(level === 1 ? 'cart' : 'chariot');
  const g = new THREE.Group();
  const model = gltf.scene.clone(true); g.add(model);
  const trim = C(TRIM[level] || '#c8923e');
  lambertize(model, (n) => n === 'Paint' ? C(paint) : n === 'Trim' ? trim : null);
  const wheels = [];
  model.traverse((o) => { if (/^Wheel[LR]$/.test(o.name)) wheels.push(o); });
  const R = level === 1 ? 0.55 : 0.62;
  if (level > 1 && emblemTex) {
    const em = new THREE.Mesh(new THREE.CircleGeometry(0.19, 20), new THREE.MeshLambertMaterial({ map: emblemTex }));
    em.position.set(0, R + 0.5, 0.505); g.add(em);
  }
  g.userData.wheelR = R; g.userData.wheels = wheels; g.userData.glb = true;
  return g;
}
export async function buildViewChariot(q) { return buildChariotGLB(+(q.get('lvl') || 3), '#2f6fb0', 'none'); }

// ---------------------------------------------------------------- rival drivers
// def: a RIVALS entry {skin, hair, hairStyle, laurel, ghost}; colour = tunic. Same shape as models.buildDriver:
// a Group (faces +Z, feet at 0) with userData.arms = [left, right] shoulder pivots.
export async function buildDriverGLB(def = {}, colour = '#c43c2c') {
  const gltf = await load('driver');
  const g = new THREE.Group();
  const model = gltf.scene.clone(true); g.add(model);
  const ghost = !!def.ghost;
  const skin = C(def.skin || '#f2c48d'), hair = C(def.hair || '#2a1a10'), tunic = C(ghost ? '#dff2ff' : colour);
  lambertize(model, (n) => n === 'Skin' ? skin : n === 'Hair' ? hair : n === 'Tunic' ? tunic : null, { ghost });
  const style = def.hairStyle || 'short', helmet = ghost || def.helmet;
  for (const s of ['short', 'curly', 'mop', 'spiky']) { const o = model.getObjectByName('Hair_' + s); if (o) o.visible = !helmet && s === style; }
  const lau = model.getObjectByName('Hat_laurel'), hel = model.getObjectByName('Hat_helmet');
  if (lau) lau.visible = !!def.laurel && !helmet;
  if (hel) hel.visible = !!helmet;
  const arms = ['ArmL', 'ArmR'].map((n) => model.getObjectByName(n)).filter(Boolean);
  arms.forEach((a, i) => { a.rotation.x = -1.0; a.rotation.z = (i ? -1 : 1) * 0.12; });
  g.userData.arms = arms; g.userData.glb = true;
  return g;
}
export async function buildViewDriver(q) {
  const D = { brutus: { skin: '#e0a878', hair: '#1c1410', hairStyle: 'curly', laurel: true }, crumbus: { skin: '#f2c48d', hair: '#d9a441', hairStyle: 'mop' }, fabius: { skin: '#ffdbb8', hair: '#c4512a', hairStyle: 'spiky' }, grumpia: { skin: '#d9a066', hair: '#5a3a22', hairStyle: 'short' }, diocles: { skin: '#bfe6ff', hair: '#e6f6ff', ghost: true } };
  const g = new THREE.Group(); const names = (q.get('who') || 'brutus').split(',');
  for (let i = 0; i < names.length; i++) { const d = await buildDriverGLB(D[names[i]], ['#2f8f4e', '#e8e4dc', '#c43c2c', '#2f6fb0', '#fff'][i % 5]); d.position.x = (i - (names.length - 1) / 2) * 0.7; g.add(d); }
  return g;
}
