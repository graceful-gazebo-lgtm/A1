// Fallback cartoon avatar built from simple shapes. Used only if the Blender model (models/avi.glb) fails to load.
import * as THREE from './vendor/three.module.min.js';

export const AVATAR_OPTIONS = {
  skin: ['#ffdbb8', '#f2c48d', '#d9a066', '#b97a47', '#8d5a33', '#5e3a20'],
  hairStyle: [['short', 'Short'], ['spiky', 'Spiky'], ['curly', 'Curly'], ['mop', 'Mop top'], ['none', 'None']],
  hairColor: ['#1c1410', '#5a3a22', '#8a5a2b', '#d9a441', '#c4512a', '#3d6fb5', '#2a9d8f', '#e05297'],
  eyes: ['#3b2a1a', '#2f6fb0', '#3f8a4a', '#6b6b6b'],
  shirt: ['#3d6fb5', '#c43c2c', '#2a9d8f', '#f2b134', '#7b4bc4', '#2b2f36', '#f4efe6', '#e05297'],
  pants: ['#2b3157', '#4a3424', '#3a3f45', '#6b8f4e', '#c9b38a', '#1c1c1c'],
  hat: [['none', 'No hat'], ['cap', 'Ball cap'], ['explorer', 'Explorer'], ['laurel', 'Laurel crown'], ['headband', 'Headband'], ['crown', 'Pharaoh']],
  glasses: [['none', 'None'], ['round', 'Round'], ['goggles', 'Space goggles']]
};

export const AVATAR_DEFAULTS = {
  skin: '#f2c48d', hairStyle: 'short', hairColor: '#5a3a22', eyes: '#3b2a1a',
  shirt: '#3d6fb5', pants: '#2b3157', hat: 'none', glasses: 'none'
};

const mat = (color) => new THREE.MeshToonMaterial({ color });

function mesh(geo, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, typeof color === 'string' ? mat(color) : color);
  m.position.set(x, y, z);
  return m;
}

// Build the character. Returns { root, head, body, armL, armR, eyes:[...] }
export function buildAvatar(p) {
  p = Object.assign({}, AVATAR_DEFAULTS, p);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // legs + shoes
  for (const sx of [-1, 1]) {
    body.add(mesh(new THREE.CapsuleGeometry(0.13, 0.42, 6, 12), p.pants, sx * 0.17, 0.42, 0));
    const shoe = mesh(new THREE.BoxGeometry(0.24, 0.12, 0.34), '#2a2a2a', sx * 0.17, 0.08, 0.05);
    shoe.geometry.translate(0, 0, 0);
    body.add(shoe);
  }
  // torso
  body.add(mesh(new THREE.CapsuleGeometry(0.36, 0.38, 8, 16), p.shirt, 0, 1.0, 0));
  // arms (pivot at shoulder)
  const arms = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx * 0.44, 1.26, 0);
    const sleeve = mesh(new THREE.CapsuleGeometry(0.11, 0.36, 6, 12), p.shirt, 0, -0.26, 0);
    const hand = mesh(new THREE.SphereGeometry(0.11, 16, 12), p.skin, 0, -0.52, 0);
    pivot.add(sleeve, hand);
    pivot.rotation.z = sx * 0.18;
    body.add(pivot);
    arms.push(pivot);
  }

  // head (pivot at neck)
  const head = new THREE.Group();
  head.position.set(0, 1.5, 0);
  body.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.52, 32, 24), p.skin, 0, 0.45, 0);
  head.add(skull);
  for (const sx of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.11, 12, 10), p.skin, sx * 0.52, 0.42, 0));
  head.add(mesh(new THREE.SphereGeometry(0.06, 12, 10), p.skin, 0, 0.36, 0.52));

  const eyes = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(sx * 0.19, 0.5, 0.44);
    eye.add(mesh(new THREE.SphereGeometry(0.1, 16, 12), '#ffffff'));
    eye.add(mesh(new THREE.SphereGeometry(0.062, 16, 12), p.eyes, 0, 0, 0.06));
    eye.add(mesh(new THREE.SphereGeometry(0.025, 8, 8), '#111111', 0.015, 0.015, 0.11));
    head.add(eye);
    eyes.push(eye);
  }
  const smile = mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 20, Math.PI), '#5a2a1a', 0, 0.26, 0.48);
  smile.rotation.z = Math.PI;
  smile.rotation.x = -0.25;
  head.add(smile);

  addHair(head, p);
  addHat(head, p);
  addGlasses(head, p);

  // soft shadow
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.6, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.005;
  root.add(shadow);

  return { root, body, head, armL: arms[0], armR: arms[1], eyes, shadow };
}

function cap(r, thetaEnd, color, y = 0.45) {
  // top part of a sphere (thetaEnd radians from the top)
  return mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, thetaEnd), color, 0, y, 0);
}

function addHair(head, p) {
  const c = p.hairColor;
  if (p.hairStyle === 'none') return;
  // Under a full hat, only show hair that peeks out below it.
  if (['cap', 'explorer', 'crown'].includes(p.hat)) {
    const h = cap(0.55, p.hairStyle === 'mop' ? 1.75 : 1.25, c); h.rotation.x = p.hairStyle === 'mop' ? -0.6 : -0.35; head.add(h);
    return;
  }
  if (p.hairStyle === 'short') {
    const h = cap(0.55, 1.25, c); h.rotation.x = -0.35; head.add(h);
  } else if (p.hairStyle === 'spiky') {
    const h = cap(0.545, 1.1, c); h.rotation.x = -0.3; head.add(h);
    const spikes = [[0, 1.0, 0.1, 0], [0.22, 0.95, 0.05, -0.5], [-0.22, 0.95, 0.05, 0.5], [0.12, 0.92, -0.25, -0.3], [-0.12, 0.92, -0.25, 0.3], [0, 0.98, 0.32, 0], [0.3, 0.82, 0.25, -0.8], [-0.3, 0.82, 0.25, 0.8]];
    for (const [x, y, z, rz] of spikes) {
      const s = mesh(new THREE.ConeGeometry(0.11, 0.32, 10), c, x, y, z);
      s.rotation.z = rz; s.rotation.x = z * 1.2;
      head.add(s);
    }
  } else if (p.hairStyle === 'curly') {
    const h = cap(0.55, 1.3, c); h.rotation.x = -0.3; head.add(h);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, ring = i % 2 ? 0.75 : 1.05;
      const r = 0.5, y = 0.45 + Math.cos(ring) * r, rr = Math.sin(ring) * r;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (z > 0.3 && y < 0.85) continue; // keep the face clear
      head.add(mesh(new THREE.SphereGeometry(0.13, 12, 10), c, x, y, z));
    }
    head.add(mesh(new THREE.SphereGeometry(0.16, 12, 10), c, 0, 1.0, 0));
  } else if (p.hairStyle === 'mop') {
    const h = cap(0.58, 1.75, c); h.rotation.x = -0.6; head.add(h);
    const fringe = mesh(new THREE.CapsuleGeometry(0.1, 0.55, 6, 12), c, 0, 0.78, 0.4);
    fringe.rotation.z = Math.PI / 2;
    head.add(fringe);
  }
}

function addHat(head, p) {
  if (p.hat === 'cap') {
    const dome = cap(0.57, 1.3, '#c43c2c'); dome.rotation.x = -0.2; head.add(dome);
    const brim = mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24, 1, false, -Math.PI / 2, Math.PI), '#c43c2c', 0, 0.68, 0.38);
    brim.rotation.x = 0.15;
    head.add(brim);
  } else if (p.hat === 'explorer') {
    head.add(cap(0.6, 1.45, '#e8d6a8', 0.5));
    head.add(mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.04, 32), '#e8d6a8', 0, 0.62, 0));
    head.add(mesh(new THREE.CylinderGeometry(0.585, 0.585, 0.09, 32, 1, true), '#7a5a35', 0, 0.68, 0));
  } else if (p.hat === 'laurel') {
    const ring = new THREE.Group(); ring.position.set(0, 0.78, 0); ring.rotation.x = -0.15;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      if (Math.abs(Math.sin(a)) > 0.92 && Math.sin(a) > 0) continue; // gap at the front
      const leaf = mesh(new THREE.SphereGeometry(0.09, 10, 8), '#d9b44a', Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      leaf.scale.set(1, 0.5, 1.6); leaf.rotation.y = -a;
      ring.add(leaf);
    }
    head.add(ring);
  } else if (p.hat === 'headband') {
    const band = mesh(new THREE.TorusGeometry(0.53, 0.05, 10, 32), '#c43c2c', 0, 0.72, 0);
    band.rotation.x = Math.PI / 2 - 0.15;
    head.add(band);
    const knot = mesh(new THREE.ConeGeometry(0.08, 0.3, 8), '#c43c2c', 0.18, 0.62, -0.55);
    knot.rotation.x = 2.2; head.add(knot);
  } else if (p.hat === 'crown') {
    // nemes-style headdress: striped cloth plus a gold band
    const cloth = cap(0.6, 1.9, '#2f6fb0', 0.45); cloth.rotation.x = -0.5; head.add(cloth);
    for (let i = 0; i < 5; i++) {
      const stripe = mesh(new THREE.TorusGeometry(0.6 - i * 0.01, 0.025, 6, 32, Math.PI * 1.3), '#e8c34a', 0, 0.85 - i * 0.12, -0.05);
      stripe.rotation.set(Math.PI / 2 - 0.4, 0, Math.PI * 0.85);
      head.add(stripe);
    }
    const band = mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 32), '#e8c34a', 0, 0.72, 0);
    band.rotation.x = Math.PI / 2 - 0.25; head.add(band);
    head.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), '#e8c34a', 0, 0.86, 0.5));
  }
}

function addGlasses(head, p) {
  if (p.glasses === 'none') return;
  const color = p.glasses === 'goggles' ? '#7fd4ff' : '#222222';
  const t = p.glasses === 'goggles' ? 0.04 : 0.018;
  for (const sx of [-1, 1]) {
    const lens = mesh(new THREE.TorusGeometry(0.13, t, 8, 24), color, sx * 0.19, 0.5, 0.53);
    head.add(lens);
  }
  head.add(mesh(new THREE.BoxGeometry(0.12, 0.025, 0.02), color, 0, 0.52, 0.55));
  if (p.glasses === 'goggles') {
    const strap = mesh(new THREE.TorusGeometry(0.54, 0.035, 8, 32), '#2b2f36', 0, 0.5, 0);
    strap.rotation.x = Math.PI / 2; head.add(strap);
  }
}

function lights(scene) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 2.2);
  d.position.set(2, 4, 3);
  scene.add(d);
}

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// A live view on a canvas. Returns controls: setParams, lookAtScreen, pointAt, cheer, snapshot, dispose.
export function createAvatarView(canvas, params, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  lights(scene);
  const camera = new THREE.PerspectiveCamera(opts.fov || 30, 1, 0.1, 50);
  const camY = opts.camY ?? 1.25, camZ = opts.camZ ?? 6.2;
  camera.position.set(0, camY + 0.3, camZ);
  camera.lookAt(0, camY, 0);

  let av = buildAvatar(params);
  scene.add(av.root);
  let current = Object.assign({}, AVATAR_DEFAULTS, params);

  const s = { yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, arm: 0, tArm: 0, spin: 0, tSpin: 0, hop: 0, hopV: 0, blinkAt: 2, t: 0, idleLookAt: 4 };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  let last = performance.now(), raf = 0, alive = true;
  function frame(now) {
    if (!alive) return;
    raf = requestAnimationFrame(frame);
    if (!canvas.offsetParent) return; // hidden: skip work
    const dt = Math.min(0.05, (now - last) / 1000); last = now; s.t += dt;
    if (canvas.width !== Math.round(canvas.clientWidth * renderer.getPixelRatio())) resize();

    // wander the gaze a little when idle
    s.idleLookAt -= dt;
    if (s.idleLookAt < 0 && s.tArm === 0) { s.tYaw = (Math.random() - 0.5) * 0.6; s.tPitch = (Math.random() - 0.5) * 0.2; s.idleLookAt = 2.5 + Math.random() * 3; }

    s.yaw = damp(s.yaw, s.tYaw, 7, dt);
    s.pitch = damp(s.pitch, s.tPitch, 7, dt);
    s.arm = damp(s.arm, s.tArm, 9, dt);
    s.spin = damp(s.spin, s.tSpin, 6, dt);
    s.hopV -= 9.8 * dt; s.hop = Math.max(0, s.hop + s.hopV * dt); if (s.hop === 0) s.hopV = 0;

    av.head.rotation.y = s.yaw * 0.6;
    av.head.rotation.x = s.pitch;
    av.body.rotation.y = s.yaw * 0.5 + s.spin;
    av.body.position.y = s.hop + Math.sin(s.t * 2.2) * 0.015;
    av.shadow.scale.setScalar(1 - Math.min(0.4, s.hop));
    // pointing arm: raise toward the target side
    const pointRight = s.tYaw >= 0;
    const armP = pointRight ? av.armR : av.armL, armO = pointRight ? av.armL : av.armR;
    armP.rotation.z = (pointRight ? 1 : -1) * (0.18 + s.arm * 1.2);
    armP.rotation.x = -s.arm * (1.1 + s.pitch);
    armO.rotation.z = (pointRight ? -1 : 1) * 0.18 + Math.sin(s.t * 2.2) * 0.03;
    armO.rotation.x = 0;
    // blink
    s.blinkAt -= dt;
    const blink = s.blinkAt < 0 && s.blinkAt > -0.12;
    if (s.blinkAt < -0.12) s.blinkAt = 2.5 + Math.random() * 3;
    av.eyes.forEach((e) => { e.scale.y = blink ? 0.12 : 1; });

    renderer.render(scene, camera);
  }
  resize();
  raf = requestAnimationFrame(frame);
  window.addEventListener('resize', resize);

  return {
    params: () => Object.assign({}, current),
    setParams(p) {
      current = Object.assign({}, current, p);
      scene.remove(av.root);
      av.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      av = buildAvatar(current);
      scene.add(av.root);
    },
    // Look toward a point given in pixels relative to the canvas centre (x right, y down).
    lookAtScreen(dx, dy, point = false) {
      const depth = canvas.clientWidth * 0.9 + 200;
      s.tYaw = Math.max(-1.3, Math.min(1.3, Math.atan2(dx, depth) * 1.5));
      s.tPitch = Math.max(-0.5, Math.min(0.5, Math.atan2(dy, depth) * 1.6));
      s.tArm = point ? 1 : 0;
      s.idleLookAt = 4;
    },
    rest() { s.tArm = 0; s.tYaw = 0; s.tPitch = 0; },
    hop() { if (s.hop === 0) s.hopV = 3.2; },
    spinBy(rad) { s.tSpin += rad; },
    setSpin(rad) { s.tSpin = rad; s.spin = rad; },
    // Small headshot as a PNG data URL (for badges).
    snapshot(size = 192) {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
      const sc = new THREE.Scene(); lights(sc);
      const a = buildAvatar(current); a.shadow.visible = false; sc.add(a.root);
      const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
      cam.position.set(0, 1.95, 3.6); cam.lookAt(0, 1.8, 0);
      r.render(sc, cam);
      const url = c.toDataURL('image/png');
      a.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      r.dispose(); r.forceContextLoss();
      return url;
    },
    dispose() { alive = false; cancelAnimationFrame(raf); renderer.dispose(); window.removeEventListener('resize', resize); }
  };
}
