// Avi drives: the hub's 3D model (models/avi/, see aviParts.js) restyled to fit the race (decision R40).
// Matte materials like the rest of the arena, charioteer tunic, a leather helmet, arms out holding the reins.
// If the model can't load, the caller falls back to a simple cartoon driver.
import * as THREE from '../../../vendor/three.module.min.js';
import { GLTFLoader } from '../../../vendor/GLTFLoader.js';
import { DRACOLoader } from '../../../vendor/DRACOLoader.js';
import * as G from './glbmodels.js';
import { hasMaskTint, setMaskTint } from '../../../avatarTint.js';
import { loadAvi, aviUrl, attachAviPart, AVI_BOX } from '../../../aviParts.js';

const ROOT = new URL('../../../', import.meta.url).href;
// Only the parts the race shows are downloaded: the core, the charioteer tunic, and the laurel crown once he has won it.
let cache = null, laurelCache = null, loader = null;
function load(laurel) {
  if (!loader) loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(ROOT + 'vendor/draco/'));
  if (!cache) { cache = loadAvi(loader, ROOT, ['body_roman']); cache.catch(() => { cache = null; }); }
  if (!laurel) return cache;
  if (!laurelCache) laurelCache = cache.then((gltf) => loader.loadAsync(aviUrl(ROOT, 'hat_laurel')).then((h) => { attachAviPart(gltf.scene, h.scene); gltf.scene.updateMatrixWorld(true); return gltf; }, () => gltf));
  return laurelCache;
}

// Returns {group, tick(dt, lean, bounce, urge), cheer()} or null.
export async function buildAviDriver(opts = {}) {
  try { await G.preloadProps(['helmet']); } catch (e) { /* plain helmet instead */ }
  let gltf;
  try { gltf = await load(!!opts.laurel); } catch (e) { return null; }
  const sc = gltf.scene.clone ? cloneSkinned(gltf.scene) : gltf.scene;
  const box0 = new THREE.Box3(new THREE.Vector3(...AVI_BOX.min), new THREE.Vector3(...AVI_BOX.max)); // whole-model rest bounds, as when it was one file
  const H = box0.max.y - box0.min.y || 1.25;
  const tunic = new THREE.Color(opts.tunic || '#c43c2c');
  sc.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      const old = o.material;
      const make = (m) => {
        const n = new THREE.MeshLambertMaterial({ color: m.color ? m.color.clone() : new THREE.Color('#ffffff'), map: m.map || null, transparent: false });
        if (hasMaskTint(m)) n.userData = { tintMask: 1, shadeGain: m.userData.shadeGain };
        if (opts.ghost) { n.transparent = true; n.opacity = 0.5; n.emissive = new THREE.Color('#5fb8ff'); n.emissiveIntensity = 0.5; }
        return n;
      };
      o.material = Array.isArray(old) ? old.map(make) : make(old);
    }
    if (/^Body_/.test(o.name)) o.visible = o.name.startsWith('Body_roman');
    if (/^Hat_/.test(o.name)) o.visible = opts.laurel ? o.name === 'Hat_laurel' : false;
    if (o.isMesh && o.morphTargetDictionary && 'HatHair' in o.morphTargetDictionary) o.morphTargetInfluences[o.morphTargetDictionary.HatHair] = opts.laurel ? 1 : 1;
  });
  // tint the charioteer tunic toward his faction colour
  sc.traverse((o) => {
    if (!(o.isMesh && o.name.startsWith('Body_roman') && o.material.color)) return;
    if (hasMaskTint(o.material)) setMaskTint(o.material, tunic.clone().lerp(new THREE.Color('#ffffff'), 0.15)); // Dec 17 model: tunic only, belts and skin keep their paint
    else o.material.color.copy(tunic).lerp(new THREE.Color('#ffffff'), 0.35);
  });
  const holder = new THREE.Group(); holder.add(sc);
  const bone = (n) => { const m = n.replace('.', ''); let f = null; sc.traverse((o) => { if (!f && o.isBone && (o.name === n || o.name === m)) f = o; }); return f; };
  const B = {};
  ['UpperArm.L', 'LowerArm.L', 'Hand.L', 'UpperArm.R', 'LowerArm.R', 'Hand.R', 'Chest', 'Spine', 'Head', 'Hips', 'UpperLeg.L', 'UpperLeg.R', 'LowerLeg.L', 'LowerLeg.R'].forEach((n) => { B[n] = bone(n); });
  const headY0 = B.Head ? B.Head.position.y : 0;
  // leather helmet on the head bone (unless he wears the laurel crown)
  if (!opts.laurel && B.Head) {
    let helm;
    const sculpt = G && G.propGeo ? G.propGeo('helmet') : null;
    if (sculpt) {
      // the helmet sculpted from Julian's picture: bronze shell, crest dyed in the team colour
      const mat = new THREE.MeshLambertMaterial({ map: sculpt.map, side: THREE.DoubleSide }), dye = new THREE.Color(opts.tunic || '#c43c2c');
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uDye = { value: dye };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vHp = position;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHp; uniform vec3 uDye;')
          .replace('#include <map_fragment>', '#include <map_fragment>\n { vec3 c_ = diffuseColor.rgb; float l_ = dot(c_, vec3(0.3, 0.6, 0.1)); float rd_ = c_.r - max(c_.g, c_.b); float red_ = max(smoothstep(0.04, 0.12, rd_) * step(0.72, vHp.y), smoothstep(0.16, 0.34, rd_) * step(0.58, vHp.y)) * step(abs(vHp.x), 0.09); vec3 bronze = vec3(1.0, 0.56, 0.13) * (0.16 + 1.5 * max(l_, 0.22)); diffuseColor.rgb = mix(bronze, uDye * (0.55 + 2.6 * l_), red_); }');
      };
      helm = new THREE.Group();
      const hm = new THREE.Mesh(sculpt.geometry, mat); hm.scale.set(0.575, 0.56, 0.6); hm.position.set(0, -0.272, -0.012); helm.add(hm);
    } else {
      helm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8a5a32' }));
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.24), new THREE.MeshLambertMaterial({ color: opts.tunic || '#c43c2c' }));
      crest.position.y = 0.16; helm.add(crest);
    }
    helm.userData.isHelmet = true;
    B.Head.add(helm);
    // place it on top of the skull in head-bone space, sized to his head
    holder.updateMatrixWorld(true);
    const hp = new THREE.Vector3(); B.Head.getWorldPosition(hp);
    const top = new THREE.Vector3(hp.x, box0.max.y - H * 0.13, hp.z);
    helm.position.copy(B.Head.worldToLocal(top.clone()));
    const wq = B.Head.getWorldQuaternion(new THREE.Quaternion()).invert(); helm.quaternion.copy(wq);
    const ws = new THREE.Vector3(); B.Head.getWorldScale(ws); helm.scale.setScalar((H / 1.25) * 1.05 / ws.x);
  }
  const mixer = new THREE.AnimationMixer(sc);
  const idle = gltf.animations.find((a) => a.name === 'Idle'), cheerClip = gltf.animations.find((a) => a.name === 'Cheer');
  let cheering = 0;
  if (idle) mixer.clipAction(idle).play();

  const tA = new THREE.Vector3(), tB = new THREE.Vector3(), tC = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion();
  function aim(b, child, world) {
    if (!b || !child) return;
    b.getWorldPosition(tA); child.getWorldPosition(tB);
    const from = tB.sub(tA).normalize(), to = tC.copy(world).sub(tA).normalize();
    if (from.lengthSq() < 1e-6 || to.lengthSq() < 1e-6) return;
    q.setFromUnitVectors(from, to);
    b.getWorldQuaternion(wq); wq.premultiply(q);
    b.parent.getWorldQuaternion(pq).invert();
    b.quaternion.copy(pq.multiply(wq)); b.updateMatrixWorld(true);
  }
  const vT = [0, 1, 2, 3].map(() => new THREE.Vector3()); let vI = 0, urgeK = 0;
  const V = (x, y, z) => holder.localToWorld(vT[vI++ & 3].set(x * H, y * H, z * H));
  return {
    group: holder, height: H,
    tick(dt, lean = 0, bounce = 0, urge = false) {
      mixer.update(dt);
      if (B.Head) B.Head.position.y = headY0 * 0.6; // shorter neck, same as the hub (avatar3d.js NECK_K)
      if (cheering > 0) { cheering -= dt; holder.updateMatrixWorld(true); return; }
      holder.rotation.z = -lean * 0.25;
      sc.position.y = Math.abs(Math.sin(bounce)) * 0.03;
      holder.updateMatrixWorld(true);
      // reins: both hands forward at waist height, reaching further when urging
      urgeK += ((urge ? 1 : 0) - urgeK) * (1 - Math.exp(-9 * dt));   // arms ease forward and back instead of snapping
      const reach = 0.3 + 0.12 * urgeK, y = 0.52 + 0.06 * urgeK;
      aim(B['UpperArm.L'], B['LowerArm.L'], V(0.12, y + 0.06, reach * 0.55));
      aim(B['LowerArm.L'], B['Hand.L'], V(0.09, y, reach));
      aim(B['UpperArm.R'], B['LowerArm.R'], V(-0.12, y + 0.06, reach * 0.55));
      aim(B['LowerArm.R'], B['Hand.R'], V(-0.09, y, reach));
    },
    cheer() { if (cheerClip) { const a = mixer.clipAction(cheerClip); a.reset(); a.setLoop(THREE.LoopRepeat, 3); a.play(); cheering = 3; } }
  };
}

// Skinned meshes need their skeletons rebound when cloned.
function cloneSkinned(src) {
  const clone = src.clone(true);
  const srcBones = {}, cloneBones = {};
  src.traverse((o) => { if (o.isBone) srcBones[o.name] = o; });
  clone.traverse((o) => { if (o.isBone) cloneBones[o.name] = o; });
  clone.traverse((o) => {
    if (o.isSkinnedMesh) {
      const sk = o.skeleton;
      const bones = sk.bones.map((b) => cloneBones[b.name]);
      o.bind(new THREE.Skeleton(bones, sk.boneInverses), o.matrixWorld);
    }
  });
  return clone;
}
