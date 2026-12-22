// Avi's 3D avatar: the Pixar-style Blender model (models/avi/: a core file plus one file per outfit and hat,
// see aviParts.js), with outfits, hats and tints. Only the outfit and hat he is wearing are downloaded.
// Falls back to the simple shape-built avatar (avatarProcedural.js) if the model can't load.
// Used by the hub (look-at-the-card animation) and the Customize screen. Games can reuse it:
//   import { createAvatarView } from '../../avatar3d.js';
import * as THREE from './vendor/three.module.min.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { DRACOLoader } from './vendor/DRACOLoader.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { hasMaskTint, setMaskTint } from './avatarTint.js';
import { aviUrl, attachAviPart, AVI_BODY_BOX, AVI_CAP_BOX } from './aviParts.js';
import * as Fallback from './avatarProcedural.js';

const BASE = new URL('.', import.meta.url).href;
const SCALE = 1.95; // model is 1.25 m tall; scale to match the hub's camera framing

// unlock: which game must be finished to wear it (null = always available)
export const AVATAR_OPTIONS = {
  outfit: [
    { id: 'default', label: 'Everyday', unlock: null },
    { id: 'jedi', label: 'Jedi robes', unlock: 'jedi' },
    { id: 'greek', label: 'Greek hero', unlock: 'greece' },
    { id: 'explorer', label: 'Tomb explorer', unlock: 'egypt' },
    { id: 'roman', label: 'Charioteer', unlock: 'rome' }
  ],
  hat: [
    { id: 'none', label: 'No hat', unlock: null },
    { id: 'cap', label: 'Ball cap', unlock: null },
    { id: 'headband', label: 'Headband', unlock: null },
    { id: 'explorer', label: 'Explorer hat', unlock: 'egypt' },
    { id: 'laurel', label: 'Laurel crown', unlock: 'rome' },
    { id: 'nemes', label: 'Pharaoh', unlock: 'egypt' }
  ],
  // multiplied over the painted texture, so light tints work best (white = original colors)
  outfitColor: ['#ffffff', '#9ec5ff', '#ff9f9f', '#a8e6a1', '#ffe08a', '#d2b4ff', '#8fe3dc', '#b8b8b8'],
  hatColor: ['#ffffff', '#9ec5ff', '#ff9f9f', '#a8e6a1', '#ffe08a', '#d2b4ff']
};

export const AVATAR_DEFAULTS = { outfit: 'default', outfitColor: '#ffffff', hat: 'none', hatColor: '#ffffff', acc: {}, saber: null, capeColor: '#c43c2c' };

// ---------- placeholder accessories (until real models arrive) ----------
const toon = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0.1 }, extra || {}));
const METAL_HEX = { silver: '#c9ced6', brass: '#c8a24a', black: '#3a3c44', white: '#f2f2f2', copper: '#c27a4a', gold: '#e8c04a' };
function simpleSaber(p) {
  const g = new THREE.Group();
  const metal = toon(METAL_HEX[(p || {}).metal] || '#c9ced6', { metalness: 0.8, roughness: 0.3 });
  const dark = toon('#2a2a30');
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 16), (p || {}).grip === 'carved_wood' ? toon('#8a5a2b') : dark);
  grip.position.y = 0.1; g.add(grip);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 16), metal); body.position.y = 0.215; g.add(body);
  const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.033, 0.05, 16), metal); emitter.position.y = 0.285; g.add(emitter);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.034, 16, 12), metal); pommel.position.y = 0.015; g.add(pommel);
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.03, 0.02), toon('#ff4d4d')); sw.position.set(0, 0.215, 0.032); g.add(sw);
  return g;
}
let saberMod = null;
export async function buildSaberModel(p) {
  if (!saberMod) saberMod = import('./saber3d.js').catch(() => null); // load once; null until the Jedi thread ships it
  try { const mod = await saberMod; if (mod && mod.buildSaber) return await mod.buildSaber(p || {}, { lit: false }); } catch (e) { /* fall back */ }
  return simpleSaber(p);
}
function capeMesh(color, w, h) {
  const geo = new THREE.CylinderGeometry(w * 0.9, w * 1.25, h, 20, 1, true, Math.PI * 0.62, Math.PI * 0.76);
  geo.translate(0, -h / 2, 0);
  return new THREE.Mesh(geo, toon(color, { side: THREE.DoubleSide }));
}
function medusaHat(r) {
  const g = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2; if (Math.sin(a) > 0.75) continue; // keep the face clear
    const snake = new THREE.Mesh(new THREE.TorusGeometry(r * 0.22, r * 0.06, 8, 14, Math.PI * 1.3), toon(i % 2 ? '#4f9a3a' : '#6dbb4a'));
    snake.position.set(Math.cos(a) * r * 0.75, r * 0.15 + (i % 3) * r * 0.08, Math.sin(a) * r * 0.75);
    snake.rotation.set(Math.PI / 2, 0, -a);
    const head = new THREE.Mesh(new THREE.SphereGeometry(r * 0.09, 10, 8), toon('#3c7a2c'));
    head.position.set(r * 0.22, 0, 0); snake.add(head);
    g.add(snake);
  }
  return g;
}
function plumedHelmet(r, color) {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 1.02, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), toon('#d6a640', { metalness: 0.7, roughness: 0.35 }));
  g.add(dome);
  const crest = new THREE.Mesh(new THREE.BoxGeometry(r * 0.18, r * 0.5, r * 1.7), toon(color === '#ffffff' ? '#c43c2c' : color));
  crest.position.y = r * 1.05; g.add(crest);
  return g;
}
function paletteMesh() {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.015), toon('#e8d7a8')); g.add(board);
  [['#1c1c1c', -0.04], ['#c43c2c', 0.0]].forEach(([c, x]) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 12), toon(c)); d.rotation.x = Math.PI / 2; d.position.set(x, 0.005, 0.01); g.add(d); });
  return g;
}

const BODIES = ['default', 'jedi', 'greek', 'explorer', 'roman', 'scribe', 'sith', 'grey', 'hoplite'];
const HATS = ['cap', 'explorer', 'headband', 'laurel', 'nemes'];
const IDLE_CLIPS = ['Idle', 'Idle_Crossed', 'Idle_Think', 'Idle_Hips'];
// Headband stripe: navy on light bands, white on dark ones.
function stripeFor(hex) {
  const c = new THREE.Color(hex || '#ffffff');
  return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) > 0.45 ? '#1f2a5a' : '#ffffff';
}
const FULL_HATS = ['cap', 'explorer', 'nemes', 'plumed']; // jedi_hood is shaped around the natural hair: no HatHair
// Extra hats modelled in avi.glb's own model space, loaded on demand (plain GLB, no Draco).
const GLB_HATS = { plumed: 'models/hat_roman_helmet.glb', jedi_hood: 'models/hat_jedi_hood.glb', medusa: 'models/hat_medusa.glb', sunglasses: 'models/acc_sunglasses.glb' }; // sunglasses: face accessory, same model space as the hats
const hatCache = {};
function loadHat(id) {
  if (!hatCache[id]) hatCache[id] = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(BASE + 'vendor/draco/')).loadAsync(BASE + GLB_HATS[id]).catch((e) => { console.warn('hat model', id, e); return null; });
  return hatCache[id].then((g) => (g ? g.scene.clone(true) : null));
}

// Each file is fetched once; each view parses its own copy so it gets its own skeleton and materials.
let gltfLoader = null;
const partCache = {};
function loadPart(part) { // 'core', 'body_jedi', 'hat_cap'
  if (!gltfLoader) gltfLoader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(BASE + 'vendor/draco/'));
  if (!partCache[part]) {
    partCache[part] = fetch(aviUrl(BASE, part)).then((r) => { if (!r.ok) throw new Error('avatar ' + part + ' ' + r.status); return r.arrayBuffer(); });
    partCache[part].catch(() => { delete partCache[part]; }); // a failed download can be tried again
  }
  return partCache[part].then((buf) => gltfLoader.parseAsync(buf.slice(0), BASE + 'models/avi/'));
}

// Map the options onto the fallback avatar so it still reflects the choice.
function fallbackParams(p) {
  const shirt = { default: '#3d6fb5', jedi: '#c9b38a', greek: '#f4efe6', explorer: '#6b8f4e', roman: '#c43c2c', sith: '#2e2a33', grey: '#a8a8a8', hoplite: '#e8c46a' }[p.outfit] || '#3d6fb5';
  return { shirt, hat: p.hat === 'nemes' ? 'crown' : p.hat };
}

// Studio light: a soft room reflection (gives skin, cloth and metal their sheen) plus a warm key,
// a cool rim and a low fill. Neutral tone mapping keeps the outfit colours true.
function lights(scene, renderer) {
  if (renderer) {
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.05;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.55;
      pmrem.dispose();
    } catch (e) { /* no environment: lights alone still work */ }
  }
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x3d4a63, 0.9));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.1); key.position.set(2, 4, 3); scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.45); fill.position.set(-3, 1.5, 3); scene.add(fill);
  const rim = new THREE.DirectionalLight(0x9ec5ff, 1.3); rim.position.set(-3, 3, -2.5); scene.add(rim);
}

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const tmpQ = new THREE.Quaternion();

const HOOD_GAIN = 45; // hood texture: 1 / median linear luminance of its cloth (like the robes' shadeGain)
const NECK_K = 0.6; // fraction of the rest neck length kept (Julian: the neck looked too long)
function shortenNeck(m) {
  if (m && m.headBone && m.headY0 != null) m.headBone.position.y = m.headY0 * NECK_K;
}

// Each part's own "up" and "right" axes, so turns follow the viewer's axes whatever the rig's bone axes are.
function axesOf(o) {
  const inv = o.getWorldQuaternion(new THREE.Quaternion()).invert();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(inv).normalize();
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(inv).normalize();
  const a = [Math.abs(up.x), Math.abs(up.y), Math.abs(up.z)];
  return { q: o.quaternion.clone(), s: o.scale.clone(), up, right, vAxis: ['x', 'y', 'z'][a.indexOf(Math.max(...a))] };
}
// Outfits whose sleeves or robe hang wide: hold the arms out a little so the hands clear the cloth (radians).
const ARM_SPREAD = { jedi: 0.09 };
function fwdAxis(o) { return new THREE.Vector3(0, 0, 1).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize(); }

function turn(o, r, yaw, pitch) {
  if (!o || !r) return;
  o.quaternion.multiply(tmpQ.setFromAxisAngle(r.up, yaw)).multiply(tmpQ.setFromAxisAngle(r.right, pitch));
}

export function createAvatarView(canvas, params, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  lights(scene, renderer);
  const camera = new THREE.PerspectiveCamera(opts.fov || 30, 1, 0.1, 50);
  const camY = opts.camY ?? 1.25, camZ = opts.camZ ?? 6.2;
  camera.position.set(0, camY + 0.3, camZ);
  camera.lookAt(0, camY, 0);

  let current = Object.assign({}, AVATAR_DEFAULTS, params);
  const s = { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, spin: 0, tSpin: 0, t: 0, idleLookAt: 4, blinkAt: 2, pointing: false };
  let alive = true, mode = 'loading', fb = null, m = null;
  const root = new THREE.Group(); scene.add(root);

  function applyParams(partOnly) { // partOnly: an outfit or hat file just arrived; accessories are already in place
    if (mode === 'glb') {
      // outfits and hats arrive on demand; he keeps the last outfit on until the new one is ready
      needPart('bodies', BODIES.includes(current.outfit) ? current.outfit : 'default');
      if (HATS.includes(current.hat)) needPart('hats', current.hat);
      const wantBody = BODIES.includes(current.outfit) ? current.outfit : 'default';
      if (m.bodies[wantBody]) m.shownBody = wantBody;
      BODIES.forEach((b) => { if (m.bodies[b]) m.bodies[b].visible = m.shownBody === b; });
      HATS.forEach((h) => { if (m.hats[h]) m.hats[h].visible = current.hat === h; });
      const hm = m.headMesh;
      const morph = (name, v) => { if (hm && hm.morphTargetDictionary && name in hm.morphTargetDictionary) hm.morphTargetInfluences[hm.morphTargetDictionary[name]] = v; };
      morph('HatHair', FULL_HATS.includes(current.hat) ? 1 : 0);
      morph('BandHair', current.hat === 'headband' ? 1 : 0);
      morph('LaurelHair', current.hat === 'laurel' ? 1 : 0); // curls tucked under the leaves
      morph('MedusaHair', current.hat === 'medusa' ? 1 : 0); // flattened hair pushed inside the snake cap
      // Tint only the clothes: materials named *_tint or *_robe. Older bodies with one material get the whole tint.
      Object.values(m.bodies).forEach((b) => {
        if (!b) return;
        const mats = []; b.traverse((o) => { if (o.isMesh && o.material) mats.push(o.material); });
        const tintable = mats.filter((mt) => hasMaskTint(mt) || /_(tint|robe)$/i.test(mt.name || ''));
        const col = (current.outfitColor || '').toLowerCase();
        tintable.forEach((mt) => {
          // Dec 17 bodies: painted texture + per-pixel cloth mask (avatarTint.js); white = the painted colours
          if (hasMaskTint(mt)) { setMaskTint(mt, (!col || col === '#ffffff') ? null : new THREE.Color(col)); return; }
          if (!mt.userData.base) mt.userData.base = mt.color.clone(); // default colour lives in baseColorFactor (grey shading texture)
          if (!col || col === '#ffffff') mt.color.copy(mt.userData.base); else mt.color.set(col);
        });
      });
      const stripe = stripeFor(current.hatColor);
      Object.values(m.hats).forEach((h) => h && h.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        o.material.color.set(o.material.name === 'headband_stripe' ? stripe : current.hatColor);
      }));
      if (!partOnly) rebuildAccessories();
    } else if (mode === 'fallback') {
      root.remove(fb.root);
      fb = Fallback.buildAvatar(fallbackParams(current));
      root.add(fb.root);
    }
  }

  // Fetch an outfit ('bodies') or built-in hat ('hats') the first time it is worn, then show it.
  function addPart(kind, id, gltf) {
    const node = attachAviPart(m.sc, gltf.scene)[0] || null;
    if (node) node.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material = o.material.clone(); } });
    m[kind][id] = node;
    return node;
  }
  function needPart(kind, id) {
    if (m[kind][id] || m.pending[kind + id]) return;
    m.pending[kind + id] = loadPart((kind === 'bodies' ? 'body_' : 'hat_') + id).then((gltf) => {
      if (!alive) return;
      addPart(kind, id, gltf);
      applyParams(true);
    }).catch((e) => { console.warn('avatar part', id, e); setTimeout(() => { delete m.pending[kind + id]; }, 4000); });
  }

  // Placeholder accessories follow a bone: anchor = bone, offset measured at rest pose.
  let accToken = 0;
  // The Jedi hood follows the robe colour when worn with a Jedi robe (picked tint), the Sith cloak or the grey wanderer cape.
  function tintHood() {
    if (!m || !m.glbHat || current.hat !== 'jedi_hood') return;
    const col = (current.outfitColor || '').toLowerCase();
    const on = ['jedi', 'sith', 'grey'].includes(current.outfit) && col && col !== '#ffffff';
    m.glbHat.traverse((o) => { if (o.isMesh && hasMaskTint(o.material)) setMaskTint(o.material, on ? new THREE.Color(col) : null); });
  }

  function rebuildAccessories() {
    if (mode !== 'glb' || !m.anchors) return;
    const token = ++accToken;
    (m.acc || []).forEach((a) => { scene.remove(a.obj); });
    m.acc = [];
    const A = m.anchors, add = (obj, bone, offset, restQ) => { scene.add(obj); m.acc.push({ obj, bone, offset, restQ }); };
    if (m.glbHat) { m.glbHat.parent && m.glbHat.parent.remove(m.glbHat); m.glbHat = null; }
    if (GLB_HATS[current.hat] && m.headBone && m.hatRestLocal) {
      const want = current.hat, tint = current.hatColor;
      loadHat(want).then((hat) => {
        if (token !== accToken || !alive) return;
        if (!hat) { if (want === 'plumed') add(plumedHelmet(A.headR, tint), m.headBone, A.hatOffset, A.headQ); if (want === 'medusa') add(medusaHat(A.headR), m.headBone, A.hatOffset, A.headQ); return; }
        m.hatRestLocal.decompose(hat.position, hat.quaternion, hat.scale);
        hat.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.material && o.material.name === 'crest_red' && tint && tint.toLowerCase() !== '#ffffff') { o.material = o.material.clone(); o.material.color.set(tint); } } });
        if (want === 'jedi_hood') hat.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.userData.tintMask = 1; o.material.userData.shadeGain = HOOD_GAIN; } });
        m.headBone.add(hat); m.glbHat = hat;
        tintHood();
      });
    }
    if (m.glbGlasses) { m.glbGlasses.parent && m.glbGlasses.parent.remove(m.glbGlasses); m.glbGlasses = null; }
    if (current.acc && current.acc.glasses && m.headBone && m.hatRestLocal) {
      loadHat('sunglasses').then((g) => {
        if (!g || token !== accToken || !alive) return;
        m.hatRestLocal.decompose(g.position, g.quaternion, g.scale);
        g.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
        m.headBone.add(g); m.glbGlasses = g;
      });
    }
    const acc = current.acc || {};
    if (acc.cape && A.chest) add(capeMesh(current.capeColor || '#c43c2c', A.bodyW * 0.42, A.capeH), A.chest, A.capeOffset, A.chestQ);
    if (acc.palette && A.chest) { const pm = paletteMesh(); pm.rotation.z = 0.25; const g = new THREE.Group(); g.add(pm); add(g, A.chest, A.paletteOffset, A.chestQ); }
    if (acc.saber && A.hips) {
      buildSaberModel(current.saber).then((sab) => {
        if (token !== accToken || !alive) return;
        const g = new THREE.Group(); sab.scale.setScalar(SCALE * 0.8); sab.rotation.z = 0.25; sab.rotation.x = Math.PI; g.add(sab);
        add(g, A.hips, A.saberOffset, A.hipsQ);
      });
    }
  }
  const _v = new THREE.Vector3(), _q = new THREE.Quaternion(), _dq = new THREE.Quaternion();
  function followAccessories() {
    (m.acc || []).forEach((a) => {
      a.bone.getWorldPosition(_v); a.bone.getWorldQuaternion(_q);
      _dq.copy(_q).multiply(a.restQ);              // rotation since rest (includes body turn)
      a.obj.position.copy(a.offset).applyQuaternion(_dq).add(_v);
      a.obj.quaternion.copy(_dq);
    });
  }

  function useFallback(err) {
    if (err) console.warn('Using simple avatar:', err);
    mode = 'fallback';
    fb = Fallback.buildAvatar(fallbackParams(current));
    root.add(fb.root);
  }

  const firstBody = BODIES.includes(current.outfit) ? current.outfit : 'default';
  Promise.all([loadPart('core'), loadPart('body_' + firstBody).catch((e) => { console.warn('avatar outfit', firstBody, e); return null; })]).then(([gltf, bodyGltf]) => {
    if (!alive) return;
    const sc = gltf.scene;
    sc.scale.setScalar(SCALE);
    const find = (names, test) => { let f = null; sc.traverse((o) => { if (!f && names.includes(o.name) && test(o)) f = o; }); return f; };
    const isMesh = (o) => o.isMesh, isBone = (o) => o.isBone;
    m = {
      sc, pending: {}, shownBody: null,
      bodies: Object.fromEntries(BODIES.map((b) => [b, null])), // filled as outfits load: a mesh, or a group of meshes when split into materials
      hats: Object.fromEntries(HATS.map((h) => [h, null])), // a hat can be a mesh or a group of meshes (headband)
      headMesh: null,
      headBone: find(['Head'], isBone),
      neckBone: find(['Neck'], isBone),
      eyes: [find(['EyeL', 'Eye.L'], isMesh), find(['EyeR', 'Eye.R'], isMesh)].filter(Boolean),
      lidsUp: [find(['LidUpL', 'LidUp.L'], (o) => !o.isBone), find(['LidUpR', 'LidUp.R'], (o) => !o.isBone)].filter(Boolean)
    };
    // the head mesh is the one carrying the HatHair morph (its name can be renamed to Head_1)
    sc.traverse((o) => {
      if (o.isMesh) {
        o.frustumCulled = false;
        if (o.material) o.material = o.material.clone();
        if (!m.headMesh && o.morphTargetDictionary && 'HatHair' in o.morphTargetDictionary) m.headMesh = o;
      }
    });
    if (bodyGltf) addPart('bodies', firstBody, bodyGltf);
    root.add(sc);
    sc.updateMatrixWorld(true);
    m.eyeRest = m.eyes.map(axesOf);
    m.lidRest = m.lidsUp.map(axesOf);
    m.headRest = m.headBone ? axesOf(m.headBone) : null;
    m.neckRest = m.neckBone ? axesOf(m.neckBone) : null;
    m.arms = [['UpperArmL', 'UpperArm.L', 1], ['UpperArmR', 'UpperArm.R', -1]].map(([a, b, sgn]) => { const o = find([a, b], isBone); return o ? { o, axis: fwdAxis(o), sgn } : null; }).filter(Boolean);
    m.mixer = new THREE.AnimationMixer(sc);
    m.clips = Object.fromEntries(gltf.animations.map((c) => [c.name, c]));
    m.active = null;
    m.mixer.addEventListener('finished', (e) => { const n = e.action.getClip().name; if (n !== 'Point.L' && n !== 'Point.R') playIdle(0.35); });
    m.idles = IDLE_CLIPS.filter((n) => m.clips[n]); if (!m.idles.length) m.idles = ['Idle'];
    mode = 'glb';
    // anchors for placeholder accessories, measured in the rest pose
    {
      const box = new THREE.Box3(), wp = new THREE.Vector3(), wq = new THREE.Quaternion();
      const bone = (n) => { let f = null; sc.traverse((o) => { if (!f && o.isBone && o.name === n) f = o; }); return f; };
      const hips = bone('Hips'), chest = bone('Chest') || bone('Spine');
      // rest-pose bounds of the everyday outfit and the ball cap, measured once from the model (aviParts.js)
      const restBox = (b) => new THREE.Box3(new THREE.Vector3(...b.min), new THREE.Vector3(...b.max)).applyMatrix4(sc.matrixWorld);
      const bodyBox = restBox(AVI_BODY_BOX), capBox = restBox(AVI_CAP_BOX);
      const anchors = { hips, chest, bodyW: bodyBox.max.x - bodyBox.min.x };
      const restInv = (b) => b.getWorldQuaternion(wq).clone().invert();
      if (m.headBone) {
        m.headBone.getWorldPosition(wp);
        const c = capBox ? capBox.getCenter(new THREE.Vector3()) : wp.clone().add(new THREE.Vector3(0, 0.5, 0));
        anchors.headR = capBox ? (capBox.max.x - capBox.min.x) * 0.42 : 0.35;
        anchors.hatOffset = c.clone().sub(wp).add(new THREE.Vector3(0, -anchors.headR * 0.15, 0));
        anchors.headQ = restInv(m.headBone);
      }
      if (hips) { hips.getWorldPosition(wp); anchors.saberOffset = new THREE.Vector3(bodyBox.max.x * 0.6, 0.06, bodyBox.max.z * 0.05); anchors.hipsQ = restInv(hips); }
      if (chest) {
        chest.getWorldPosition(wp);
        anchors.capeH = Math.max(0.6, wp.y - bodyBox.min.y) * 0.62;
        anchors.capeOffset = new THREE.Vector3(0, (bodyBox.max.y - wp.y) * 0.35, bodyBox.min.z * 0.55);
        anchors.paletteOffset = new THREE.Vector3(-bodyBox.max.x * 0.25, -0.12, bodyBox.max.z * 0.95);
        anchors.chestQ = restInv(chest);
      }
      m.anchors = anchors; m.acc = [];
      if (m.headBone) m.hatRestLocal = m.headBone.matrixWorld.clone().invert().multiply(sc.matrixWorld); // avi model space -> head bone, at rest
    }
    // shorter neck: drop the head along the neck bone (the neck tube is skinned to Neck + Head, so it shortens with it).
    // Done after the rest-pose anchors above, so GLB hats still land on the lowered head.
    if (m.headBone) { m.headY0 = m.headBone.position.y; shortenNeck(m); }
    playIdle(0);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.005;
    root.add(shadow);
    applyParams();
    if (opts.debug) window.__avi = { m, play, s, names: (() => { const n = []; sc.traverse((o) => n.push((o.isBone ? 'B:' : o.isMesh ? 'M:' : 'O:') + o.name)); return n; })() };
    if (opts.onReady) opts.onReady('glb');
  }).catch((err) => { if (alive) { useFallback(err); if (opts.onReady) opts.onReady('fallback'); } });

  function play(name, { once = false, hold = false, fade = 0.25 } = {}) {
    if (mode !== 'glb' || !m.clips[name]) return false;
    const a = m.mixer.clipAction(m.clips[name]);
    if (m.active === a && !once) return true;
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);
    a.clampWhenFinished = hold;
    a.setEffectiveTimeScale(1).setEffectiveWeight(1);
    a.play();
    if (m.active && m.active !== a && fade > 0) m.active.crossFadeTo(a, fade, false);
    else if (m.active && m.active !== a) m.active.stop();
    m.active = a;
    return true;
  }

  // Relaxed idles: each plays one or two loops, then crossfades to a different one at random.
  function playIdle(fade = 1.2) {
    if (mode !== 'glb') return;
    const pool = m.idles.length > 1 ? m.idles.filter((n) => n !== s.idleName) : m.idles;
    const name = s.idleName && fade > 0.5 ? pool[Math.floor(Math.random() * pool.length)] : (s.idleName || m.idles[0]);
    s.idleName = name;
    if (!play(name, { fade })) return;
    const clip = m.clips[name];
    s.idleLeft = (clip ? clip.duration : 8) * (Math.random() < 0.5 ? 1 : 2);
  }
  const isIdle = () => m && m.active && m.idles.includes(m.active.getClip().name);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let last = performance.now(), raf = 0;
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (!canvas.offsetParent) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; s.t += dt;
    if (canvas.width !== Math.round(canvas.clientWidth * renderer.getPixelRatio())) resize();

    s.idleLookAt -= dt;
    if (s.idleLookAt < 0 && !s.pointing) {
      const k = s.idleName === 'Idle_Think' ? 0.3 : 1; // the Think clip looks up on its own
      s.tYaw = (Math.random() - 0.5) * 0.6 * k; s.tPitch = (Math.random() - 0.5) * 0.2 * k; s.idleLookAt = 2.5 + Math.random() * 3;
    }
    if (mode === 'glb' && !s.pointing && isIdle()) { s.idleLeft -= dt; if (s.idleLeft < 0) playIdle(1.2); }
    s.yaw = damp(s.yaw, s.tYaw, 7, dt);
    s.pitch = damp(s.pitch, s.tPitch, 7, dt);
    s.spin = damp(s.spin, s.tSpin, 6, dt);
    s.blinkAt -= dt;
    const blink = s.blinkAt < 0 && s.blinkAt > -0.14;
    const blinkAmt = blink ? 1 - Math.abs((-s.blinkAt - 0.07) / 0.07) : 0; // 0 open, 1 closed
    if (s.blinkAt < -0.14) s.blinkAt = 2.5 + Math.random() * 3;

    if (mode === 'glb') {
      // put turned bones back to rest; the animation then overwrites whatever it keys
      if (m.headRest) m.headBone.quaternion.copy(m.headRest.q);
      if (m.neckRest) m.neckBone.quaternion.copy(m.neckRest.q);
      m.mixer.update(dt);
      shortenNeck(m);
      const spread = ARM_SPREAD[current.outfit] || 0;
      if (spread) m.arms.forEach((a) => a.o.quaternion.multiply(tmpQ.setFromAxisAngle(a.axis, spread * a.sgn)));
      root.rotation.y = s.yaw * 0.45 + s.spin;
      turn(m.neckBone, m.neckRest, s.yaw * 0.25, s.pitch * 0.4);
      turn(m.headBone, m.headRest, s.yaw * 0.35, s.pitch * 0.6);
      root.updateMatrixWorld(true);
      followAccessories();
      m.eyes.forEach((e, i) => {
        const r = m.eyeRest[i];
        e.quaternion.copy(r.q);
        turn(e, r, s.yaw * 0.3, s.pitch * 0.3);
        e.scale.copy(r.s);
        if (!m.lidsUp.length && blink) e.scale[r.vAxis] *= 0.12; // models without eyelids squash the eye instead
      });
      // blink: swing the upper lids down over the eyes
      m.lidsUp.forEach((l, i) => { l.quaternion.copy(m.lidRest[i].q); if (blinkAmt > 0) l.quaternion.multiply(tmpQ.setFromAxisAngle(m.lidRest[i].right, 1.0 * blinkAmt)); });
    } else if (mode === 'fallback') {
      fb.head.rotation.y = s.yaw * 0.6;
      fb.head.rotation.x = s.pitch;
      fb.body.rotation.y = s.yaw * 0.5 + s.spin;
      const right = s.tYaw >= 0, armP = right ? fb.armR : fb.armL, armO = right ? fb.armL : fb.armR;
      const arm = s.pointing ? 1 : 0;
      armP.rotation.z = (right ? 1 : -1) * (0.18 + arm * 1.2);
      armP.rotation.x = -arm * 1.1;
      armO.rotation.z = (right ? -1 : 1) * 0.18; armO.rotation.x = 0;
      fb.eyes.forEach((e) => { e.scale.y = blink ? 0.12 : 1; });
    }
    renderer.render(scene, camera);
  }
  resize();
  raf = requestAnimationFrame(frame);
  window.addEventListener('resize', resize);

  function lookAtScreen(dx, dy, point = false) {
    const depth = canvas.clientWidth * 0.9 + 200;
    s.tYaw = Math.max(-1.3, Math.min(1.3, Math.atan2(dx, depth) * 1.5));
    s.tPitch = Math.max(-0.5, Math.min(0.5, Math.atan2(dy, depth) * 1.6));
    s.idleLookAt = 4;
    if (point) {
      s.pointing = true;
      // He faces the viewer, so a target on the screen's right is on his left.
      play(dx >= 0 ? 'Point.L' : 'Point.R', { once: true, hold: true, fade: 0.2 });
    }
  }

  return {
    mode: () => mode,
    params: () => Object.assign({}, current),
    setParams(p) { current = Object.assign({}, current, p); applyParams(); },
    lookAtScreen,
    point(dx, dy) { lookAtScreen(dx, dy, true); },
    rest() { s.pointing = false; s.tYaw = 0; s.tPitch = 0; playIdle(0.3); },
    hop() { play('Cheer', { once: true, fade: 0.15 }); },
    wave() { play('Wave', { once: true, fade: 0.2 }); },
    spinBy(rad) { s.tSpin += rad; },
    setSpin(rad) { s.tSpin = rad; s.spin = rad; },
    // Headshot as a PNG data URL (for the badge), rendered from this view's own model.
    snapshot(size = 192) {
      const target = new THREE.WebGLRenderTarget(size, size, { colorSpace: THREE.SRGBColorSpace });
      const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
      const head = new THREE.Vector3();
      const savedSpin = root.rotation.y;
      root.rotation.y = 0; root.updateMatrixWorld(true); if (mode === 'glb') followAccessories();
      if (mode === 'glb' && m.headBone) { m.headBone.getWorldPosition(head); head.y += (opts.headshotLift ?? 0.3); }
      else head.set(0, 1.95, 0);
      cam.position.set(head.x, head.y + 0.1, head.z + 3.2); cam.lookAt(head);
      const prevTarget = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0); renderer.clear();
      renderer.render(scene, cam);
      const px = new Uint8Array(size * size * 4);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, px);
      renderer.setRenderTarget(prevTarget);
      root.rotation.y = savedSpin; root.updateMatrixWorld(true); if (mode === 'glb') followAccessories();
      target.dispose();
      const c = document.createElement('canvas'); c.width = c.height = size;
      const ctx = c.getContext('2d'); const img = ctx.createImageData(size, size);
      for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4);
      ctx.putImageData(img, 0, 0);
      return c.toDataURL('image/png');
    },
    dispose() { alive = false; cancelAnimationFrame(raf); renderer.dispose(); window.removeEventListener('resize', resize); }
  };
}
