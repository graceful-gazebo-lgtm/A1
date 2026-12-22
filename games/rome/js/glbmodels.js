// Sculpted race models made in Blender (games/rome/models/*.glb), cozy stylized look.
// Each builder returns the same interface as the old procedural builders in models.js,
// and the caller falls back to those if a file fails to load.
import * as THREE from '../../../vendor/three.module.min.js';
import { GLTFLoader } from '../../../vendor/GLTFLoader.js';

const BASE = new URL('../models/', import.meta.url).href;
const cache = {};
const loader = new GLTFLoader();
export function preload(names) { return Promise.all(names.map((n) => load(n).catch(() => null))); }
// painted textures stay crisp when seen at a slant (the track side of a chariot, a horse's flank from behind)
const crisp = (g) => { g.scene.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m && m.map) m.map.anisotropy = 4; }); return g; };
function load(name) { if (!cache[name]) cache[name] = loader.loadAsync(BASE + name + '.glb').then(crisp); return cache[name]; }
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
// Recolours the AI-sculpted bay horse texture: the orange coat takes the coat colour, the dark mane, tail and
// lower legs take the mane colour, and the painted shading and hair strokes of the texture are kept.
function horseMaterial(map, coat, mane, ghost) {
  const m = new THREE.MeshLambertMaterial({ map });
  if (ghost) { m.transparent = true; m.opacity = 0.4; m.depthWrite = false; m.emissive = C('#5fb8ff'); m.emissiveIntensity = 0.5; }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCoat = { value: coat }; sh.uniforms.uMane = { value: mane };
    sh.fragmentShader = 'uniform vec3 uCoat; uniform vec3 uMane;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 t = diffuseColor.rgb; float lum = dot(t, vec3(0.3, 0.6, 0.1));
        float red = (t.r - t.b) / (t.r + 0.001);
        float k = smoothstep(0.035, 0.09, lum) * smoothstep(0.55, 0.8, red);
        float white = smoothstep(0.3, 0.5, lum) * (1.0 - smoothstep(0.3, 0.6, red));
        vec3 co = uCoat * clamp(lum / 0.17, 0.35, 1.7);
        float keep = max(smoothstep(0.012, 0.004, lum), (1.0 - smoothstep(0.15, 0.4, red)) * (1.0 - white));
        vec3 ma = mix(uMane * clamp(lum / 0.03, 0.3, 2.2), t, keep);
        diffuseColor.rgb = mix(mix(ma, co, k), t, white); }`).replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
      outgoingLight += vec3(1.0, 0.9, 0.72) * rim * 0.22;
      #include <opaque_fragment>`);
  };
  return m;
}
export async function buildHorseGLB(h, opts = {}) {
  let gltf, sculpt = true;
  try { gltf = opts.lod ? await load('horse2_lod').catch(() => load('horse2')) : await load('horse2'); } catch (e) { gltf = await load('horse'); sculpt = false; }
  const g = new THREE.Group(); let hasTack = false;
  const model = cloneSkinned(gltf.scene); g.add(model);
  const coat = C(h.coat || '#8a5a32'), mane = C(h.mane || '#2a1a10');
  if (sculpt) {
    // the fitted tack (models built by blender/rtack.py) is skinned with the horse: leather harness and gold discs always,
    // the saddle cloth only when Avi has picked a blanket colour
    const tack = { TackLeather: '#6a3c1e', TackGold: '#e6b548', TackCloth: opts.blanket, TackClothTrim: opts.blanket ? '#e6b548' : null };
    model.traverse((o) => {
      if (!o.isMesh) return; o.frustumCulled = false;
      const n = o.material.name;
      if (n in tack) { if (!tack[n]) { o.visible = false; return; } o.material = tackMaterial(tack[n], n === 'TackGold' || n === 'TackClothTrim'); hasTack = true; }
      else o.material = horseMaterial(o.material.map, coat, mane, opts.ghost);
    });
  } else {
  const muzzle = coat.clone().lerp(C('#e8d4b8'), 0.35);
  const hsl = {}; coat.getHSL(hsl); const ml = mane.getHSL({}).l;
  const pts = (ml < 0.12 && hsl.l > 0.12 && hsl.l < 0.45 && hsl.h < 0.12) ? new THREE.Color(mane.r / coat.r, mane.g / coat.g, mane.b / coat.b).multiplyScalar(1.6) : null;
  lambertize(model, (n) => n === 'Coat' ? coat : n === 'Mane' ? mane : n === 'Muzzle' ? muzzle : null, Object.assign({}, opts, {
    paint: (n) => n === 'Coat' ? { grain: [7, 9, 3.5], amt: 0.16, rim: 0.28, points: pts, blaze: !!h.blaze } : n === 'Mane' ? { grain: [30, 3, 30], amt: 0.35, rim: 0.2 } : n === 'Eye' || n === 'Hoof' ? { amt: 0.03, rim: 0.08 } : { amt: 0.08, rim: 0.2 } }));
  }
  const B = {}; model.traverse((o) => { if (o.isBone) B[o.name] = o; });
  const rest = {}; for (const k in B) rest[k] = B[k].quaternion.clone();
  const s = h.small ? 0.84 : h.big ? 1.08 : 1; g.scale.setScalar(s);
  // tack and markings ride on the bones
  // the white blaze is painted on in the shader (see paintify), so it follows the face exactly
  if (opts.blanket && B.Body && !hasTack) { const bl = blanketMesh(opts.blanket); if (sculpt) bl.scale.set(0.8, 0.82, 0.9); attachAt(B.Body, bl, new THREE.Vector3(0, sculpt ? 1.23 : 1.24, sculpt ? 0.08 : 0.0), model); }
  if (opts.plume && B.Head) {
    const pl = new THREE.Group(), pm = new THREE.MeshLambertMaterial({ color: opts.plume });
    for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), pm); f.scale.set(0.8, 1.6, 0.8); f.position.set((i - 1.5) * 0.03, 0.1 + (i % 2) * 0.03, i * 0.03); f.rotation.x = -0.3 - i * 0.12; pl.add(f); }
    if (sculpt) pl.scale.setScalar(0.6);
    attachAt(B.Head, pl, sculpt ? new THREE.Vector3(0, 2.1, -0.7) : new THREE.Vector3(0, 2.18, -0.98), model);
  }
  // ---- gaits. Each leg runs a cycle: stance (hoof on the ground, sweeping back) then swing (fold, reach forward).
  // The horse walks, trots or gallops by speed; an out-of-breath team is told to trot whatever its speed.
  let ph = Math.random(), clock = Math.random() * 20, tossAt = 3 + Math.random() * 6, toss = 0, pawAt = 5 + Math.random() * 8, paw = 0;
  const wG = [0, 0, 0];   // smoothed weights of walk, trot, gallop
  const q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const set = (n, ax, a) => { const b = B[n]; if (!b) return; b.quaternion.copy(rest[n]).multiply(q.setFromAxisAngle(ax, a)); };
  const LEGS = ['FL', 'FR', 'HL', 'HR'];
  const GAITS = [
    { off: { HL: 0, FL: 0.25, HR: 0.5, FR: 0.75 }, duty: 0.62, reach: 0.26, fold: 0.5 },    // walk: four even beats
    { off: { HL: 0, FR: 0.03, HR: 0.5, FL: 0.53 }, duty: 0.44, reach: 0.4, fold: 0.85 },    // trot: diagonal pairs
    { off: { HL: 0, HR: 0.1, FL: 0.36, FR: 0.47 }, duty: 0.3, reach: 0.62, fold: 1.15 }     // gallop: hind, hind, fore, fore, then all four in the air
  ];
  const ease = (x) => x * x * (3 - 2 * x);
  const acc = {}; let tailPh = Math.random() * 6;
  g.tick = (dt, v, forceTrot) => {
    clock += dt;
    const k = Math.min(1, v / 6);
    // which gait: blend weights follow the speed, quickly but without popping
    const tw = forceTrot ? [0, 1, 0] : [1 - ease(Math.min(1, Math.max(0, (v - 2.2) / 1.4))), 0, ease(Math.min(1, Math.max(0, (v - 6.2) / 1.6)))];
    if (!forceTrot) tw[1] = Math.max(0, 1 - tw[0] - tw[2]);
    for (let i = 0; i < 3; i++) wG[i] += (tw[i] - wG[i]) * (1 - Math.exp(-6 * dt));
    const moving = Math.min(1, v / 0.8);
    ph = (ph + dt * Math.min(2.75, 0.75 + v * 0.135) * (0.25 + 0.75 * moving)) % 1;
    for (const L of LEGS) { acc[L + 'u'] = 0; acc[L + 'l'] = 0; acc[L + 'h'] = 0; }
    let pitch = 0, lift = 0, nod = 0;
    for (let gi = 0; gi < 3; gi++) {
      const w = wG[gi] * moving; if (w < 0.002) continue;
      const G_ = GAITS[gi];
      for (const L of LEGS) {
        const u = (ph + 1 - G_.off[L]) % 1, front = L[0] === 'F';
        let sw, fold;
        if (u < G_.duty) { sw = 1 - 2 * (u / G_.duty); fold = 0; }                       // stance: straight leg sweeps back
        else { const s_ = (u - G_.duty) / (1 - G_.duty); sw = -1 + 2 * ease(s_); fold = Math.sin(Math.PI * Math.pow(s_, 0.75)); }   // swing: fold early, reach late
        const reach = G_.reach * (front ? 1 : 0.9);
        acc[L + 'u'] += w * (-sw * reach + (front ? -fold * 0.42 : fold * 0.1) * G_.fold);
        acc[L + 'l'] += w * (front ? fold * 1.25 : fold * 0.78) * G_.fold;   // a horse's front knee folds the cannon back under the forearm
        acc[L + 'h'] += w * (front ? fold * 0.6 : -fold * 0.55) * G_.fold;
      }
      const a0 = ph * Math.PI * 2;
      if (gi === 2) { pitch += w * Math.sin(a0 - 2.0) * 0.075; lift += w * (0.03 + 0.1 * Math.pow(Math.max(0, Math.sin(a0 - 4.1)), 1.5)); nod += w * Math.sin(a0 - 2.9) * 0.15; }
      else if (gi === 1) { pitch += w * Math.sin(a0 * 2) * 0.012; lift += w * Math.abs(Math.sin(a0 * 2 + 0.6)) * 0.055; nod += w * Math.sin(a0 * 2 + 1) * 0.03; }
      else { pitch += w * Math.sin(a0 * 2) * 0.01; lift += w * Math.abs(Math.sin(a0 * 2)) * 0.012; nod += w * Math.sin(a0 * 2 + 0.5) * 0.075; }
    }
    // standing still: breathing, a head toss now and then, one hoof pawing the sand, a lazy tail
    const idle = 1 - moving;
    if (clock > tossAt) { toss = 1; tossAt = clock + 4 + Math.random() * 7; }
    if (clock > pawAt) { paw = 1; pawAt = clock + 6 + Math.random() * 9; }
    toss = Math.max(0, toss - dt * 1.4); paw = Math.max(0, paw - dt * 0.55);
    const tossA = Math.sin((1 - toss) * Math.PI) * (toss > 0 ? 1 : 0), pawA = paw > 0 ? Math.max(0, Math.sin((1 - paw) * Math.PI * 3)) * Math.sin((1 - paw) * Math.PI) : 0;
    acc.FLu += idle * pawA * -0.45; acc.FLl += idle * pawA * 0.9; acc.FLh += idle * pawA * 0.5;
    for (const L of LEGS) { set(`Leg${L}_U`, X, acc[L + 'u']); set(`Leg${L}_L`, X, acc[L + 'l']); set(`Leg${L}_H`, X, acc[L + 'h']); }
    const breath = Math.sin(clock * 1.7) * 0.012 * idle;
    set('Body', X, pitch + breath);
    set('Neck', X, nod + 0.3 * wG[2] * moving + idle * (Math.sin(clock * 0.9) * 0.03 - tossA * 0.22) - pitch * 0.6);
    set('Head', X, -nod * 0.55 + idle * (tossA * 0.3 + Math.sin(clock * 1.3 + 1) * 0.03));
    // the tail lifts and streams back with speed, and swishes when standing
    const stream = Math.min(1, v / 11);
    set('Tail1', X, stream * 0.8 + lift * 1.2);
    tailPh += dt * (2.2 + stream * 9);   // the swish speeds up smoothly; multiplying the clock made the tail jump whenever the speed changed
    b_tail(stream);
    model.position.y = lift;
  };
  const b_tail = (stream) => {
    const t1 = B.Tail1, t2 = B.Tail2;
    if (t1) t1.quaternion.multiply(q.setFromAxisAngle(Z, Math.sin(tailPh) * (0.16 - stream * 0.08)));
    if (t2) t2.quaternion.copy(rest.Tail2).multiply(q.setFromAxisAngle(X, stream * 0.5 + Math.sin(tailPh - 1.2) * 0.1)).multiply(q.setFromAxisAngle(Z, Math.sin(tailPh - 0.9) * 0.2));
  };
  g.userData.glb = true;
  return g;
}
const tackMats = {};
function tackMaterial(col, shiny) {
  const k = col + (shiny ? 's' : '');
  if (tackMats[k]) return tackMats[k];
  const m = new THREE.MeshLambertMaterial({ color: col, side: THREE.DoubleSide });
  // soft painted look: darker underneath, a warm rim, and a little glow on the gold so it reads as metal
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTN; varying vec3 vTV;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvTN = normalize(normalMatrix * objectNormal); vTV = normalize(-mvPosition.xyz);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTN; varying vec3 vTV;').replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float tr = pow(1.0 - abs(dot(normalize(vTN), normalize(vTV))), 2.5);
      gl_FragColor.rgb += vec3(1.0, 0.85, 0.6) * tr * ${shiny ? '0.35' : '0.14'};
      ${shiny ? 'gl_FragColor.rgb += vec3(0.25, 0.18, 0.05) * pow(max(dot(normalize(vTN), normalize(vTV + vec3(0.3, 0.7, 0.2))), 0.0), 12.0);' : ''}`);
  };
  return (tackMats[k] = m);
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
// Chariots sculpted from Julian's concept art (models/rc_*.glb): one fused, textured body plus WheelL/WheelR and a
// "Floor" empty where the driver stands. The painted panels are re-coloured in the shader (any strongly coloured,
// non-wood, non-gold texel takes the team paint), so one model serves every faction.
function chariotMaterial(map, paint, tint, gold) {
  const m = new THREE.MeshLambertMaterial({ map });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPaint = { value: paint }; sh.uniforms.uTint = { value: tint ? 1 : 0 }; sh.uniforms.uGold = { value: gold ? 1 : 0 };
    sh.fragmentShader = 'uniform vec3 uPaint; uniform float uTint; uniform float uGold;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c0 = diffuseColor.rgb; vec3 c = pow(c0, vec3(0.4545)); float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn;   // hue test in sRGB: red paint and brown wood sit further apart there
        float s = mx > 0.0 ? d / mx : 0.0, h = 0.0;
        if (d > 0.0001) { if (mx == c.r) h = mod((c.g - c.b) / d, 6.0); else if (mx == c.g) h = (c.b - c.r) / d + 2.0; else h = (c.r - c.g) / d + 4.0; h /= 6.0; }
        float wood = smoothstep(0.03, 0.05, h) * (1.0 - smoothstep(0.17, 0.22, h));
        float cool = smoothstep(0.25, 0.35, h) * (1.0 - smoothstep(0.8, 0.9, h));
        float k = uTint * smoothstep(mix(0.35, 0.12, cool), mix(0.5, 0.22, cool), s) * (1.0 - wood) * smoothstep(0.08, 0.16, mx); c = c0; mx = max(c.r, max(c.g, c.b));
        vec3 lit = c * 1.25 + vec3(0.06, 0.035, 0.0) * wood * s;   // lift the wood and gold a little: the source was lit for PBR
        float pale = uGold * (1.0 - smoothstep(0.3, 0.42, s)) * smoothstep(0.04, 0.1, s) * smoothstep(0.12, 0.3, mx);
        lit = mix(lit, vec3(1.0, 0.72, 0.26) * clamp(mx * 1.9, 0.3, 1.2), pale * 0.85);
        diffuseColor.rgb = mix(lit, uPaint * clamp(mx * 2.2, 0.25, 1.25), k); }`).replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
      outgoingLight += vec3(1.0, 0.9, 0.72) * rim * 0.16;
      #include <opaque_fragment>`);
  };
  return m;
}
const RC_SCALE = 0.82;
async function buildChariotRC(level, paint, emblemTex, rival) {
  // rivals drive the painted level-3 chariot in their faction colour (Brutus the gold-trimmed level 4);
  // the sculpt made from the turnaround sheet came out with a closed back, so it is not used
  const lv = level === 1 ? 1 : rival === 2 ? 4 : rival ? 3 : level, name = lv === 1 ? 'rc_cart' : 'rc_lvl' + lv;
  const gltf = await load(name);
  if (name === 'rc_lvl3' && !gltf.userData.wheelFixed) {   // this sculpt lost half of its left wheel when the wheels were cut off: mirror the right one
    gltf.userData.wheelFixed = true;
    const bad = gltf.scene.getObjectByName('WheelL'), good = gltf.scene.getObjectByName('WheelR');
    if (bad && good && bad.isMesh && good.isMesh) {
      bad.geometry = good.geometry; bad.position.set(bad.position.x, good.position.y, good.position.z);   // kept on its own axle so it covers what is left of the old rim
      bad.quaternion.copy(good.quaternion); bad.scale.set(-good.scale.x, good.scale.y, good.scale.z);
      // tidy the copy: the cut left ragged flaps at the rim and on the open inner side, so pull stray points back
      // onto the rim's radius and onto a flat inner plane
      { const geo = good.geometry.clone(), P = geo.attributes.position, rs = [];
        for (let k = 0; k < P.count; k++) rs.push(Math.hypot(P.getY(k), P.getZ(k)));
        const Rrim = rs.slice().sort((p, q) => p - q)[Math.floor(rs.length * 0.9)], xs = []; for (let k = 0; k < P.count; k++) xs.push(P.getX(k));
        const out = Math.sign(good.position.x), xmax = Math.max(...xs.map((x) => x * out)), xcap = xmax - 0.26;   // outer face at xmax; a wheel is about 0.26 thick
        for (let k = 0; k < P.count; k++) {
          if (rs[k] > Rrim) { const f = Rrim / rs[k]; P.setY(k, P.getY(k) * f); P.setZ(k, P.getZ(k) * f); }
          if (P.getX(k) * out < xcap) P.setX(k, xcap * out);
        }
        geo.computeVertexNormals(); bad.geometry = geo; }
      // what is left of the old, bent rim is still in the body mesh: drop the body triangles out in the wheel's plane
      const body = gltf.scene.getObjectByName('Chariot');
      if (body && body.isMesh && body.geometry.index) {
        good.geometry.computeBoundingBox(); const sz = good.geometry.boundingBox.getSize(new THREE.Vector3());
        const R = Math.max(sz.y, sz.z) / 2 * 1.3, c = bad.position, sx = Math.sign(c.x), xin = Math.abs(c.x) - 0.07;
        body.updateMatrix(); const P = body.geometry.attributes.position, ix = body.geometry.index, v = new THREE.Vector3(), keep = [];
        const inside = (i) => { v.fromBufferAttribute(P, i).applyMatrix4(body.matrix); return v.x * sx > xin && Math.hypot(v.y - c.y, v.z - c.z) < R; };
        for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), d = ix.getX(i + 2); if (inside(a) + inside(b) + inside(d) < 2) keep.push(a, b, d); }
        body.geometry.setIndex(keep);
      }
    }
  }
  const g = new THREE.Group();
  const model = gltf.scene.clone(true); model.scale.setScalar(RC_SCALE); g.add(model);
  let mat = null; const wheels = [];
  model.traverse((o) => {
    if (o.isMesh) { o.frustumCulled = false; mat = mat || chariotMaterial(o.material.map, C(paint), lv > 1, lv === 4); o.material = mat; }
    if (/^Wheel[LR]$/.test(o.name)) wheels.push(o);
  });
  if (wheels.length !== 2) throw new Error('rc wheels');
  const fl = model.getObjectByName('Floor');
  const R = wheels[0].position.y * RC_SCALE;
  const floorY = (fl ? fl.position.y : R / RC_SCALE + 0.08) * RC_SCALE + 0.01;
  if (lv > 1 && emblemTex && !rival) {
    // painted emblem disc on the curved front panel: find the panel with a ray from the front
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model), y = floorY + (box.max.y - floorY) * 0.5;
    const r = (box.max.y - floorY) * 0.34, rc = new THREE.Raycaster(), dir = new THREE.Vector3(0, 0, -1);
    // the panel is curved: sample its depth across the disc and fit z = a - b x^2, so the disc hugs it
    let sz = 0, sx2 = 0, sx4 = 0, szx2 = 0, n = 0;
    for (let k = -4; k <= 4; k++) {
      const x = k / 4 * r; let z = -1e9;
      for (const dy of [-0.5, 0, 0.5]) { rc.set(new THREE.Vector3(x, y + dy * r, box.max.z + 1), dir); const h = rc.intersectObject(model, true)[0]; if (h) z = Math.max(z, h.point.z); }
      if (z > -1e8) { const x2 = x * x; sz += z; sx2 += x2; sx4 += x2 * x2; szx2 += z * x2; n++; }
    }
    if (n >= 5) {
      const b = (n * szx2 - sx2 * sz) / (n * sx4 - sx2 * sx2), a = (sz - b * sx2) / n;
      const geo = new THREE.RingGeometry(0.0001, r, 32, 5), P = geo.attributes.position;
      for (let v = 0; v < P.count; v++) P.setZ(v, Math.min(0, b) * P.getX(v) * P.getX(v));
      geo.computeVertexNormals();
      const em = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: emblemTex }));
      em.position.set(0, y, a + 0.02); g.add(em);
    }
  }
  g.userData.wheelR = R; g.userData.floorY = floorY; g.userData.wheels = wheels; g.userData.glb = true; g.userData.rc = true; g.userData.driverZ = lv === 1 ? -0.05 : 0.12;
  return g;
}
export async function buildChariotGLB(level = 1, paint = '#c43c2c', emblem = 'none', emblemTex = null, rival = false) {
  try { return await buildChariotRC(level, paint, emblemTex, rival); } catch (e) { console.warn('[rome] rc chariot fallback', e); }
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
export async function buildViewChariot(q) { return buildChariotGLB(+(q.get('lvl') || 3), q.get('p') ? '#' + q.get('p') : '#2f6fb0', q.get('em') || 'none', q.get('em') ? (await import('./models.js')).emblemTexture(q.get('em'), '#' + (q.get('p') || '2f6fb0')) : null, +(q.get('rival') || 0)); }

// ---------------------------------------------------------------- rival drivers
// def: a RIVALS entry {skin, hair, hairStyle, laurel, ghost}; colour = tunic. Same shape as models.buildDriver:
// a Group (faces +Z, feet at 0) with userData.arms = [left, right] shoulder pivots.
// Drivers sculpted from Julian's concept art (models/rc_brutus|rc_boy|rc_girl.glb): one textured skinned mesh with
// arm bones. The tunic takes the faction colour in the shader (Brutus: his green cloth; the others: their white cloth).
function driverMaterial(map, tunic, skin, mode, H, ghost, bodyIdx) {
  const m = new THREE.MeshLambertMaterial({ map });
  if (ghost) { m.transparent = true; m.opacity = 0.4; m.depthWrite = false; m.emissive = C('#5fb8ff'); m.emissiveIntensity = 0.5; }
  const ratio = skin.clone(); const base = C('#f0b98c'); ratio.r /= base.r; ratio.g /= base.g; ratio.b /= base.b;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTunic = { value: tunic }; sh.uniforms.uSkin = { value: ratio }; sh.uniforms.uMode = { value: mode }; sh.uniforms.uH = { value: H }; sh.uniforms.uBody = { value: bodyIdx };
    sh.vertexShader = 'varying float vRcY; varying float vArm; uniform float uBody;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vRcY = position.y; vArm = 0.0;
      #ifdef USE_SKINNING
      vArm = dot(skinWeight, vec4(notEqual(skinIndex, vec4(uBody))));
      #endif`);
    sh.fragmentShader = 'uniform vec3 uTunic; uniform vec3 uSkin; uniform float uMode; uniform float uH; varying float vRcY; varying float vArm;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn;
        float s = mx > 0.0 ? d / mx : 0.0, h = 0.0;
        if (d > 0.0001) { if (mx == c.r) h = mod((c.g - c.b) / d, 6.0); else if (mx == c.g) h = (c.b - c.r) / d + 2.0; else h = (c.r - c.g) / d + 4.0; h /= 6.0; }
        float yy = vRcY / uH, arm = smoothstep(0.3, 0.7, vArm);
        float sleeve = arm * smoothstep(0.58, 0.62, yy) * (1.0 - smoothstep(0.45, 0.6, s));   // the cap sleeve sits on the arm
        float band = smoothstep(0.2, 0.23, yy) * (1.0 - smoothstep(0.71, 0.75, yy)) * max(1.0 - arm, sleeve);
        float soft = 1.0 - smoothstep(0.8, 0.88, s);                 // not leather, not gold
        float green = smoothstep(0.17, 0.2, h) * (1.0 - smoothstep(0.45, 0.5, h)) * smoothstep(0.2, 0.35, s);
        float k = band * mix(soft * smoothstep(0.05, 0.12, mx), green, uMode);
        float lum = dot(c, vec3(0.3, 0.6, 0.1));
        vec3 cloth = uTunic * mix(clamp(lum * 1.5, 0.22, 1.12), clamp(mx * 2.6, 0.3, 1.2), uMode);
        float skinlike = smoothstep(0.45, 0.55, s) * (1.0 - smoothstep(0.84, 0.9, s)) * smoothstep(0.2, 0.32, mx) * (1.0 - smoothstep(0.11, 0.14, h));
        float sk = skinlike * max(arm, max(smoothstep(0.76, 0.79, yy), 1.0 - smoothstep(0.2, 0.23, yy)));
        c *= mix(vec3(1.0), uSkin, sk * 0.0);   // skin tones are left as sculpted: a colour mask on the face came out patchy
        diffuseColor.rgb = mix(c, cloth, k); }`).replace('#include <opaque_fragment>', `
      float rim = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
      outgoingLight += vec3(1.0, 0.9, 0.72) * rim * 0.18;
      #include <opaque_fragment>`);
  };
  return m;
}
const GIRLS = /Grumpia|Pompilia/;
async function buildDriverRC(def, colour) {
  const ghost = !!def.ghost, isBrutus = /Brutus/.test(def.short || ''), name = isBrutus ? 'rc_brutus' : GIRLS.test(def.short || '') ? 'rc_girl' : 'rc_boy';
  const gltf = await load(name);
  const g = new THREE.Group();
  const model = cloneSkinned(gltf.scene); g.add(model);
  let H = 1.46;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; o.geometry.computeBoundingBox(); H = o.geometry.boundingBox.max.y;
    const bi = o.skeleton ? o.skeleton.bones.findIndex((b) => b.name === 'Body') : 0;
    o.material = driverMaterial(o.material.map, C(ghost ? '#dff2ff' : colour), C(ghost ? '#f0b98c' : def.skin || '#f0b98c'), isBrutus ? 1 : 0, H, ghost, bi);
  });
  g.updateMatrixWorld(true);
  const X = new THREE.Vector3(1, 0, 0), q = new THREE.Quaternion(), d = new THREE.Quaternion();
  const arms = ['L', 'R'].map((s) => {
    const u = model.getObjectByName('UpperArm' + s), l = model.getObjectByName('LowerArm' + s);
    if (!u || !l) throw new Error('rc driver bones');
    return { u, l, qu: u.quaternion.clone(), ql: l.quaternion.clone(), pw: u.parent.getWorldQuaternion(new THREE.Quaternion()), uw: u.getWorldQuaternion(new THREE.Quaternion()) };
  });
  // swing arm i forward by `a` radians at the shoulder (same sign as the old model: negative = forward and up) and bend the elbow
  const turn = (bone, rest, frame, ang) => { d.setFromAxisAngle(X, ang); q.copy(frame).invert().multiply(d).multiply(frame).multiply(rest); bone.quaternion.copy(q); };
  g.userData.poseArm = (i, a, elbow = -0.55) => { const A = arms[i]; turn(A.u, A.qu, A.pw, a * 0.8); turn(A.l, A.ql, A.uw, elbow); };
  g.userData.poseArm(0, -1.0); g.userData.poseArm(1, -1.0);
  g.userData.arms = []; g.userData.glb = true; g.userData.rc = true;
  return g;
}
export async function buildDriverGLB(def = {}, colour = '#c43c2c') {
  try { return await buildDriverRC(def, colour); } catch (e) { console.warn('[rome] rc driver fallback', e); }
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
  const D = { boy2: { short: 'Gaius', skin: '#8d5a33' }, pompilia: { short: 'Pompilia', skin: '#f2c48d' }, brutus: { short: 'Brutus', skin: '#e0a878', hair: '#1c1410', hairStyle: 'curly', laurel: true }, crumbus: { short: 'Crumbus', skin: '#f2c48d', hair: '#d9a441', hairStyle: 'mop' }, fabius: { skin: '#ffdbb8', hair: '#c4512a', hairStyle: 'spiky' }, grumpia: { short: 'Grumpia', skin: '#d9a066', hair: '#5a3a22', hairStyle: 'short' }, diocles: { short: 'Diocles', skin: '#bfe6ff', hair: '#e6f6ff', ghost: true } };
  const g = new THREE.Group(); const names = (q.get('who') || 'brutus').split(',');
  for (let i = 0; i < names.length; i++) { const d = await buildDriverGLB(D[names[i]], ['#2f8f4e', '#e8e4dc', '#c43c2c', '#2f6fb0', '#fff'][i % 5]); d.position.x = (i - (names.length - 1) / 2) * 0.8; g.add(d); if (q.get('arm') && d.userData.poseArm) { d.userData.poseArm(0, +q.get('arm')); d.userData.poseArm(1, +q.get('arm')); } }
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
export async function buildViewTeam(q) {
  const g = new THREE.Group(); const lv = +(q.get('lvl') || 3), col = '#' + (q.get('p') || '2f6fb0');
  const ch = await buildChariotGLB(lv, col, 'none', null, +(q.get('rival') || 1)); g.add(ch);
  const d = await buildDriverGLB({ short: q.get('who') || 'Crumbus' }, col); d.position.set(0, ch.userData.floorY, ch.userData.driverZ || -0.05); d.scale.setScalar(d.userData.rc ? 0.95 : 0.85); g.add(d);
  return g;
}

// dev viewer: every horse in data.js side by side (view.html?m=ViewHerd)
export async function buildViewHerd() {
  const D = await import('./data.js'), g = new THREE.Group(), ids = Object.keys(D.HORSES);
  for (let i = 0; i < ids.length; i++) { const h = await buildHorseGLB(D.HORSES[ids[i]], {}); h.position.set((i - (ids.length - 1) / 2) * 1.0, 0, 0); h.rotation.y = 0.5; g.add(h); }
  return g;
}

// The wooden yoke that rests on the horses' neck collars, and the pole back to the chariot. n horses, sp apart, standing
// at z = hz in front of the pole's foot at z = 0 (so the group can hang from the team's pivot).
export function buildYoke(n, sp, hz = 1.95) {
  const g = new THREE.Group(), wood = tackMaterial('#8a5a2e', false), gold = tackMaterial('#e6b548', true);
  const zY = hz + 0.6, yTop = 1.93, half = (n - 1) / 2 * sp, pts = [];
  // a gentle arch over each neck, dipping between the horses
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * sp;
    if (i === 0) pts.push(new THREE.Vector3(x - 0.3, yTop - 0.1, zY));
    pts.push(new THREE.Vector3(x - 0.14, yTop - 0.01, zY), new THREE.Vector3(x, yTop + 0.02, zY), new THREE.Vector3(x + 0.14, yTop - 0.01, zY));
    if (i < n - 1) pts.push(new THREE.Vector3(x + sp / 2, yTop - 0.12, zY));
    else pts.push(new THREE.Vector3(x + 0.3, yTop - 0.1, zY));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16 * n, 0.045, 8), wood));
  for (const sx of [-1, 1]) { const k = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), gold); k.position.set(sx * (half + 0.3), yTop - 0.1, zY); g.add(k); }
  // the pole rises from the chariot floor to the middle of the yoke
  const a = new THREE.Vector3(0, 0.82, -0.25), b = new THREE.Vector3(0, yTop - 0.14 + (n % 2 ? 0.14 : 0), zY), d = b.clone().sub(a);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, d.length(), 8), wood);
  pole.position.copy(a).addScaledVector(d, 0.5); pole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.add(pole);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), gold); cap.position.copy(b); g.add(cap);
  return g;
}

// The player's chariot and horses with no driver, for the hub wardrobe's Stable preview.
// o: { team: [horse defs], level, paint, emblem, plume, blanket } (colours as hex strings). userData.horses can be ticked.
export async function buildShowTeam(o) {
  const g = new THREE.Group(), em = o.emblem || 'none', paint = o.paint || '#c43c2c';
  const tex = em !== 'none' ? (await import('./models.js')).emblemTexture(em, paint) : null;
  g.add(await buildChariotGLB(o.level || 1, paint, em, tex, 0));
  const n = o.team.length, sp = n === 4 ? 0.68 : 0.86, horses = [];
  for (let i = 0; i < n; i++) { const h = await buildHorseGLB(o.team[i], { plume: o.plume, blanket: o.blanket }); h.position.set((i - (n - 1) / 2) * sp, 0, 2.95); g.add(h); horses.push(h); }
  const yk = buildYoke(n, sp); yk.position.z = 1.0; g.add(yk);
  g.userData.horses = horses;
  return g;
}

// ---------------------------------------------------------------- stadium pieces sculpted from Julian's concept art
// rc_gates (4 arched stalls, door plane at z = 0, banners face +Z), rc_stand (one grandstand section, front wall at
// z = 0, depth towards -Z), rc_spina (one 31 m centre-barrier section along X). track.js bends and tiles them.
const rcArena = {};
export async function preloadArenaRC() {
  for (const n of ['rc_gates', 'rc_stand', 'rc_spina']) {
    try { const g = await load(n); let mesh = null; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; }); rcArena[n] = mesh; } catch (e) { rcArena[n] = null; }
  }
}
export function rcPiece(name) { return rcArena[name] || null; }
export function rcStone(map, tint = '#ffffff') {
  const m = new THREE.MeshLambertMaterial({ map, color: C(tint) });
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 1.18;'); };
  return m;
}

// ---- village and warm-up props sculpted from Julian's sheets (models/rp_<name>.glb): one mesh each, base at y = 0
const rpProps = {};
export const PROP_NAMES = ['visland', 'vgates', 'chicken', 'goat', 'tree_pine', 'tree_cypress', 'tree_olive', 'farmhouse', 'well', 'barn', 'haystack', 'sheaves', 'bush', 'boulders', 'vines', 'amphorae', 'agate', 'laurel', 'obs_wheel', 'obs_basket', 'obs_barrel', 'obs_crates', 'obs_sacks', 'obs_column'];
export async function preloadProps(names = PROP_NAMES) {
  await Promise.all(names.map(async (n) => {
    if (n in rpProps) return;
    try { const g = await load('rp_' + n); let mesh = null; g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { if (o.isMesh && !mesh) mesh = o; }); rpProps[n] = { geometry: mesh.geometry, map: mesh.material.map, mats: {} }; } catch (e) { rpProps[n] = null; }
  }));
}
export function propGeo(name) { return rpProps[name] || null; }
export function prop(name, scale = 1, tint = '#ffffff') {
  const p = rpProps[name]; if (!p) return null;
  const m = p.mats[tint] || (p.mats[tint] = rcStone(p.map, tint));
  const o = new THREE.Mesh(p.geometry, m); o.scale.setScalar(scale); return o;
}
export async function buildViewAvi(q) { const { buildAviDriver } = await import('./avi.js'); const d = await buildAviDriver({ tunic: '#' + (q.get('p') || 'c43c2c') }); const o = d.group || d.root || d.holder || d.object; o.scale.multiplyScalar(+(q.get('k') || 2.2)); o.position.y = +(q.get('y') || 0); return o; }
// the golden laurel wreath Avi collects: the sculpt stood upright across the lane, glowing a little so it reads from far away
export function buildWreathRC() {
  const p = rpProps.laurel; if (!p) return null;
  const mat = p.mats.gold || (p.mats.gold = new THREE.MeshLambertMaterial({ map: p.map, color: new THREE.Color('#ffd46a').multiplyScalar(1.9), emissive: new THREE.Color('#6a4a00'), emissiveIntensity: 0.6 }));
  const m = new THREE.Mesh(p.geometry, mat); p.geometry.computeBoundingBox(); const b = p.geometry.boundingBox;
  if (b.max.y - b.min.y < b.max.z - b.min.z) m.rotation.x = Math.PI / 2;   // lying flat in the file: stand it up
  m.scale.setScalar(1.5);
  const g = new THREE.Group(); g.add(m); g.position.y = 1.6; return g;
}
