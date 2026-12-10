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
      else if (!opts.ghost) paintify(n, (opts.paint && opts.paint(m.name)) || (/^(Eye|Mouth|Nostril|Hoof)$/.test(m.name) ? { amt: 0.03, rim: 0.06 } : {}));
      n.name = m.name; return n;
    };
    o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material);
  });
}

// Soft painterly look for the flat Lambert materials: two layers of brush-stroke noise in the model's rest
// space (so it sticks to galloping legs), a warm rim light, and optional darker "points" on the lower legs.
// p: {grain: [x, y, z] stroke scale, amt, points: Color tint multiplier, rim}
const NOISE = `
varying vec3 vRest;
float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float vn(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
function paintify(mat, p) {
  const grain = p.grain || [5, 5, 5], amt = p.amt ?? 0.12, rim = p.rim ?? 0.3, pts = p.points || null, blaze = p.blaze ? 1 : 0;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGrain = { value: new THREE.Vector3(...grain) }; sh.uniforms.uAmt = { value: amt }; sh.uniforms.uRim = { value: rim };
    sh.uniforms.uPts = { value: pts ? pts.clone() : new THREE.Color(1, 1, 1) }; sh.uniforms.uHasPts = { value: pts ? 1 : 0 }; sh.uniforms.uBlaze = { value: blaze };
    sh.vertexShader = 'varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    sh.fragmentShader = 'uniform vec3 uGrain; uniform float uAmt; uniform float uRim; uniform vec3 uPts; uniform float uHasPts; uniform float uBlaze;\n' + NOISE + '\n' +
      sh.fragmentShader.replace('#include <opaque_fragment>', `
        float b1 = vn(vRest * uGrain), b2 = vn(vRest * uGrain * 4.3 + 7.1);
        outgoingLight *= 1.0 + ((b1 - 0.5) * 1.0 + (b2 - 0.5) * 0.5) * uAmt;
        if (uHasPts > 0.5) { float k = smoothstep(0.62, 0.36, vRest.y + (b1 - 0.5) * 0.08); outgoingLight = mix(outgoingLight, outgoingLight * uPts, k); }
        if (uBlaze > 0.5) {
          // face line of the horse model (rest space), forehead to nose
          vec3 P[6]; P[0] = vec3(0., 2.194, 1.187); P[1] = vec3(0., 2.151, 1.254); P[2] = vec3(0., 2.083, 1.291); P[3] = vec3(0., 1.995, 1.305); P[4] = vec3(0., 1.984, 1.41); P[5] = vec3(0., 1.941, 1.477);
          float d = 9.0;
          for (int i = 0; i < 5; i++) { vec3 ab = P[i + 1] - P[i]; float t = clamp(dot(vRest - P[i], ab) / dot(ab, ab), 0.0, 1.0); d = min(d, length(vRest - P[i] - ab * t) - (i < 2 ? 0.02 : 0.0)); }
          float w = smoothstep(0.05, 0.035, d + (b2 - 0.5) * 0.02);
          outgoingLight = mix(outgoingLight, vec3(0.93, 0.9, 0.84) * (0.55 + 0.45 * vColor.r), w);
        }
        float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
        outgoingLight += vec3(1.0, 0.9, 0.72) * rim * uRim;
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'paint' + grain.join(',') + amt + (pts ? 'p' : '') + blaze;
}

// ---------------------------------------------------------------- horse
// h: {coat, mane, small, big, blaze}; opts: {blanket, plume} colours. Returns a Group (faces +Z) with tick(dt, speed).
export async function buildHorseGLB(h, opts = {}) {
  const gltf = await load('horse');
  const g = new THREE.Group();
  const model = cloneSkinned(gltf.scene); g.add(model);
  const coat = C(h.coat || '#8a5a32'), mane = C(h.mane || '#2a1a10');
  const muzzle = coat.clone().lerp(C('#e8d4b8'), 0.35);
  // bays and dark-maned browns get black lower legs ("points"), like real bay horses
  const hsl = {}; coat.getHSL(hsl); const ml = mane.getHSL({}).l;
  const pts = (ml < 0.12 && hsl.l > 0.12 && hsl.l < 0.45 && hsl.h < 0.12) ? new THREE.Color(mane.r / coat.r, mane.g / coat.g, mane.b / coat.b).multiplyScalar(1.6) : null;
  lambertize(model, (n) => n === 'Coat' ? coat : n === 'Mane' ? mane : n === 'Muzzle' ? muzzle : null, Object.assign({}, opts, {
    paint: (n) => n === 'Coat' ? { grain: [7, 9, 3.5], amt: 0.16, rim: 0.28, points: pts, blaze: !!h.blaze } : n === 'Mane' ? { grain: [30, 3, 30], amt: 0.35, rim: 0.2 } : n === 'Eye' || n === 'Hoof' ? { amt: 0.03, rim: 0.08 } : { amt: 0.08, rim: 0.2 } }));
  const B = {}; model.traverse((o) => { if (o.isBone) B[o.name] = o; });
  const rest = {}; for (const k in B) rest[k] = B[k].quaternion.clone();
  const s = h.small ? 0.84 : h.big ? 1.08 : 1; g.scale.setScalar(s);
  // tack and markings ride on the bones
  // the white blaze is painted on in the shader (see paintify), so it follows the face exactly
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
  // ornaments get fancier with each upgrade: spirals and studs (3+), a horse head (4), an eagle and laurel leaves (5)
  const show = { Orn3: level >= 3, Orn4: level === 4, Orn5: level === 5, Orn5b: level === 5 };
  for (const k in show) { const o = model.getObjectByName(k); if (o) o.visible = show[k]; }
  const R = level === 1 ? 0.55 : 0.62;
  if (level > 1 && emblemTex) {
    const em = new THREE.Mesh(new THREE.CircleGeometry(0.19, 20), new THREE.MeshLambertMaterial({ map: emblemTex }));
    em.position.set(0, R + 0.5, 0.505); g.add(em);
  }
  g.userData.wheelR = R; g.userData.floorY = level === 1 ? 0.615 : 0.68; g.userData.wheels = wheels; g.userData.glb = true;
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

// ---------------------------------------------------------------- stadium kit (models/arena.glb)
// Pieces: Pier, Arch (one lane wide, 3.5 m), Door (leaf, hinge at x=0), Meta, Statue. Built across X, facing +Z.
// buildKit bakes each piece's material colour (or a tint by material name) into vertex colours and merges
// everything into ONE mesh, so a whole row of arches is a single draw call.
let kit = null;
export async function preloadKit() { try { kit = await load('arena'); } catch (e) { kit = null; } return !!kit; }
export function kitReady() { return !!kit; }
const kitMat = () => { const m = new THREE.MeshLambertMaterial({ vertexColors: true }); paintify(m, { grain: [1.3, 1.3, 1.3], amt: 0.16, rim: 0.1 }); return m; };
export function buildKit(parts) {
  const pos = [], nrm = [], col = [];
  const tmp = new THREE.Matrix4(), c = new THREE.Color();
  for (const p of parts) {
    const src = kit.scene.getObjectByName(p.name); if (!src) continue;
    src.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(src.matrixWorld).invert();
    src.traverse((o) => {
      if (!o.isMesh) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone());
      g.applyMatrix4(tmp.multiplyMatrices(p.m, tmp.clone().multiplyMatrices(inv, o.matrixWorld)));
      const mn = o.material.name, base = (p.tint && p.tint[mn]) ? c.set(p.tint[mn]) : c.copy(o.material.color);
      const P = g.attributes.position, N = g.attributes.normal, V = g.attributes.color;
      for (let i = 0; i < P.count; i++) {
        pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i));
        const k = V ? V.getX(i) : 1; col.push(base.r * k, base.g * k, base.b * k);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, kitMat()); m.userData.noMerge = true; return m;
}
export const kitMatrix = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz));
