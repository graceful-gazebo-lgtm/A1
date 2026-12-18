// 3D Avi for the Jedi trials (decision 81): the hub's Blender model in Jedi robes, posed in code.
// Saber Drills: seen from behind, two-handed saber, poses guard / left / up / right.
// Force Blocks: seen from the front, one hand reaching out with the Force.
// Returns null-safe controls; if three.js or the model can't load, onReady('fail') and the caller keeps its 2D art.
const ROOT = new URL('../../../', import.meta.url).href; // site/

export async function createJediAvi(canvas, opts = {}) {
  let THREE, GLTFLoader, DRACOLoader, saberMod;
  try {
    THREE = await import(ROOT + 'vendor/three.module.min.js');
    ({ GLTFLoader } = await import(ROOT + 'vendor/GLTFLoader.js'));
    ({ DRACOLoader } = await import(ROOT + 'vendor/DRACOLoader.js'));
    saberMod = opts.saber ? await import(ROOT + 'saber3d.js').catch(() => null) : null;
  } catch (e) { return null; }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(2, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(opts.side === 'dark' ? 0xff7a7a : 0x9ec5ff, 1.4); rim.position.set(-3, 3, -2); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 30);

  let gltf, loadAvi, AVI_BOX;
  try {
    const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(ROOT + 'vendor/draco/'));
    ({ loadAvi, AVI_BOX } = await import(ROOT + 'aviParts.js'));
    gltf = await loadAvi(loader, ROOT, ['body_jedi']); // the core plus the Jedi robes only
  } catch (e) { renderer.dispose(); return null; }

  const sc = gltf.scene;
  const box0 = new THREE.Box3(new THREE.Vector3(...AVI_BOX.min), new THREE.Vector3(...AVI_BOX.max)); // whole-model rest bounds, as when it was one file
  const H = box0.max.y - box0.min.y || 1.25;
  const holder = new THREE.Group(); holder.add(sc); scene.add(holder);
  const back = opts.view === 'back';
  holder.rotation.y = back ? Math.PI : (opts.turn || 0);

  // Jedi robes on, hats off; robes tinted dark on the dark side
  const av = (window.Hub && Hub.avatar && Hub.avatar()) || {};
  sc.traverse((o) => {
    if (o.isMesh) { o.frustumCulled = false; if (o.material) o.material = o.material.clone(); }
    if (/^Body_/.test(o.name)) o.visible = o.name.startsWith('Body_jedi');
    if (/^Hat_/.test(o.name)) o.visible = false;
    if (o.isMesh && o.morphTargetDictionary && 'HatHair' in o.morphTargetDictionary) o.morphTargetInfluences[o.morphTargetDictionary.HatHair] = 0;
  });
  const { hasMaskTint, setMaskTint } = await import(ROOT + 'avatarTint.js');
  sc.traverse((o) => {
    if (!(o.isMesh && o.name.startsWith('Body_jedi') && o.material)) return;
    const t = robeTint();
    if (hasMaskTint(o.material)) setMaskTint(o.material, t.toLowerCase() === '#ffffff' ? null : new THREE.Color(t)); // Dec 17 model: tint the robe only
    else o.material.color.set(t);
  });
  // GLTFLoader drops the dots from names (UpperArm.R becomes UpperArmR)
  // the robe he equipped in the hub wardrobe tints the 3D robes (ids from catalog.js)
  function robeTint() {
    const gear = (window.Hub && Hub.jediGear && Hub.jediGear()) || {};
    const ROBES = { robe_light_1: '#8fb4ff', robe_light_2: '#fff4dc', robe_dark_1: '#4a2a30', robe_dark_2: '#9a86c8' };
    const id = opts.side === 'dark' ? gear.robeDark : gear.robeLight;
    return ROBES[id] || (opts.side === 'dark' ? '#5a4a52' : (av.outfit === 'jedi' && av.outfitColor) || '#ffffff');
  }
  const bone = (n) => { const m = n.replace('.', ''); let f = null; sc.traverse((o) => { if (!f && o.isBone && (o.name === n || o.name === m)) f = o; }); return f; };
  const B = {};
  ['UpperArm.L', 'LowerArm.L', 'Hand.L', 'UpperArm.R', 'LowerArm.R', 'Hand.R', 'Shoulder.L', 'Shoulder.R', 'Chest', 'Hips'].forEach((n) => { B[n] = bone(n); });

  const head = bone('Head'); const headY0 = head ? head.position.y : 0;
  const mixer = new THREE.AnimationMixer(sc);
  const clips = Object.fromEntries(gltf.animations.map((c) => [c.name, c]));
  let active = null;
  function play(name, once) {
    if (!clips[name]) return;
    const a = mixer.clipAction(clips[name]);
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = !!once; a.play();
    if (active && active !== a) active.crossFadeTo(a, 0.2, false);
    active = a;
  }
  play('Idle');
  mixer.addEventListener('finished', () => play('Idle'));

  // camera framing
  const mid = H * (back ? 0.55 : 0.6);
  if (back) { camera.position.set(H * 0.35, H * 1.15, H * 2.5); camera.lookAt(0, mid + H * 0.12, 0); }
  else { camera.position.set(0, H * 0.7, H * 2.2); camera.lookAt(0, H * 0.52, 0); }

  // saber
  let saber = null, saberLen = 0;
  if (saberMod && saberMod.buildSaber) {
    try {
      const params = Object.assign({}, (window.Hub && Hub.saber && Hub.saber()) || {});
      if (!params.blade) params.blade = opts.blade || (opts.side === 'dark' ? 'red' : 'blue');
      saber = await saberMod.buildSaber(params, { lit: true });
      const s = (H * 0.6) / (0.32 + 0.95); // a kid-sized saber: hilt plus blade about 60% of his height saber.scale.setScalar(s); saberLen = s;
      holder.add(saber);
    } catch (e) { saber = null; }
  }

  // Poses are in the model's own space: it faces +Z, his left hand is +X. H = his height.
  const V = (x, y, z) => new THREE.Vector3(x * H, y * H, z * H);
  const D = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
  const POSES = {
    guard: { hilt: V(-0.07, 0.5, 0.24), dir: D(-0.22, 1, 0.3) },
    left: { hilt: V(0.2, 0.62, 0.22), dir: D(1, 0.4, 0.2) },
    right: { hilt: V(-0.2, 0.62, 0.22), dir: D(-1, 0.4, 0.2) },
    up: { hilt: V(0.02, 0.8, 0.18), dir: D(1, 0.12, 0.15) },
    // Force: right hand reaches out (target is where the hand goes); no saber
    force: { reach: V(-0.32, 0.62, 0.38), other: null },
    forceL: { reach: V(0.42, 0.66, 0.3) },
    forceUp: { reach: V(-0.18, 0.95, 0.3) },
    forceDown: { reach: V(-0.25, 0.4, 0.42) }
  };
  const cur = { hilt: POSES.guard.hilt.clone(), dir: POSES.guard.dir.clone(), reach: POSES.force.reach.clone(), w: 0 };
  let target = opts.saber ? 'guard' : null, armsOn = !!opts.saber, cheerUntil = 0, shake = 0;

  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion(), wq = new THREE.Quaternion();
  // turn a bone so that its child moves toward a world point
  function aim(b, child, world) {
    if (!b || !child) return;
    b.getWorldPosition(tmpA); child.getWorldPosition(tmpB);
    const from = tmpB.sub(tmpA).normalize(), to = tmpC.copy(world).sub(tmpA).normalize();
    if (from.lengthSq() < 1e-6 || to.lengthSq() < 1e-6) return;
    q.setFromUnitVectors(from, to);
    b.getWorldQuaternion(wq); wq.premultiply(q);
    b.parent.getWorldQuaternion(pq).invert();
    b.quaternion.copy(pq.multiply(wq));
    b.updateMatrixWorld(true);
  }
  function arm(side, handWorld, out) {
    const up = B['UpperArm.' + side], lo = B['LowerArm.' + side], ha = B['Hand.' + side];
    if (!up || !lo || !ha) return;
    up.getWorldPosition(tmpA);
    const elbow = tmpA.clone().lerp(handWorld, 0.5).add(holder.localToWorld(new THREE.Vector3(out * H * 0.08, -H * 0.08, -H * 0.02)).sub(holder.localToWorld(new THREE.Vector3())));
    aim(up, lo, elbow);
    aim(lo, ha, handWorld);
  }

  let alive = true, last = performance.now();
  const damp = (k, dt) => 1 - Math.exp(-k * dt);
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function frame(now) {
    if (!alive) return;
    requestAnimationFrame(frame);
    if (!canvas.isConnected) { dispose(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (canvas.width !== Math.round(canvas.clientWidth * renderer.getPixelRatio())) resize();
    mixer.update(dt);
    if (head) head.position.y = headY0 * 0.6; // shorter neck, same as the hub (avatar3d.js NECK_K); the body collars no longer follow the head bone
    const cheering = now < cheerUntil;
    cur.w += ((armsOn && !cheering ? 1 : 0) - cur.w) * damp(10, dt);
    shake = Math.max(0, shake - dt * 3);
    holder.position.x = Math.sin(now / 25) * shake * H * 0.04;
    scene.updateMatrixWorld(true);
    if (target && POSES[target]) {
      const P = POSES[target];
      if (P.hilt) { cur.hilt.lerp(P.hilt, damp(22, dt)); cur.dir.lerp(P.dir, damp(22, dt)).normalize(); }
      if (P.reach) cur.reach.lerp(P.reach, damp(12, dt));
    }
    if (cur.w > 0.02) {
      if (saber) {
        // both hands on the grip, right hand below the left
        const lowH = holder.localToWorld(cur.hilt.clone().addScaledVector(cur.dir, -H * 0.03));
        const highH = holder.localToWorld(cur.hilt.clone().addScaledVector(cur.dir, H * 0.03));
        const saved = ['UpperArm.L', 'LowerArm.L', 'UpperArm.R', 'LowerArm.R'].map((n) => B[n] && B[n].quaternion.clone());
        arm('R', lowH, -1); arm('L', highH, 1);
        if (cur.w < 0.98) ['UpperArm.L', 'LowerArm.L', 'UpperArm.R', 'LowerArm.R'].forEach((n, i) => { if (B[n] && saved[i]) B[n].quaternion.copy(saved[i].slerp(B[n].quaternion.clone(), cur.w)); });
      } else {
        // reach with the hand on that side (his left is +X)
        const sd = cur.reach.x > 0 ? 'L' : 'R', names = ['UpperArm.' + sd, 'LowerArm.' + sd];
        const saved = names.map((n) => B[n] && B[n].quaternion.clone());
        arm(sd, holder.localToWorld(cur.reach.clone()), sd === 'L' ? 1 : -1);
        if (cur.w < 0.98) names.forEach((n, i) => { if (B[n] && saved[i]) B[n].quaternion.copy(saved[i].slerp(B[n].quaternion.clone(), cur.w)); });
      }
      sc.updateMatrixWorld(true);
    }
    if (saber) {
      saber.visible = cur.w > 0.3;
      saber.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cur.dir);
      saber.position.copy(cur.hilt).addScaledVector(cur.dir, -0.16 * saberLen);
    }
    renderer.render(scene, camera);
  }
  resize();
  requestAnimationFrame(frame);
  function dispose() { if (!alive) return; alive = false; renderer.dispose(); }

  return {
    pose(name) { target = name; armsOn = true; },
    relax() { armsOn = false; },
    hit(ok) { if (!ok) shake = 1; },
    cheer() { armsOn = false; cheerUntil = performance.now() + 2500; play('Cheer', true); },
    dispose
  };
}
