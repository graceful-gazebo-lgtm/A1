// 3D training orb for Saber Drills, built in code from Julian's turnaround sheet
// (texture baked from the front/side/back views onto a sphere: assets/final/jedi_orb_tex.webp).
// createOrb(canvas) -> { glow('idle'|'charge'|'fire'), face(dx, dy), spin(), dispose() } or null if WebGL fails.
const ROOT = new URL('../../../', import.meta.url).href;

export async function createOrb(canvas, opts = {}) {
  let THREE;
  try { THREE = await import(ROOT + 'vendor/three.module.min.js'); } catch (e) { return null; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3f55, 1.5));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(2, 3, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(opts.dark ? 0xff8a7a : 0x9ec5ff, 1.2); rim.position.set(-3, 2, -3); scene.add(rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20); camera.position.set(0, 0.25, 6.2); camera.lookAt(0, 0.12, 0);

  const tex = await new THREE.TextureLoader().loadAsync(new URL('../assets/final/jedi_orb_tex.webp', import.meta.url).href).catch(() => null);
  if (tex) { tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.offset.x = 0.25; tex.anisotropy = 4; }
  const metal = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, metalness: 0.35 });
  const glowMat = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });

  const orb = new THREE.Group(); scene.add(orb);
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0xc99a5a, roughness: 0.75, metalness: 0.15 }));
  orb.add(body);
  // top cap, antennas
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.62, 0.16, 40), metal(0xc9a160)); cap.position.y = 0.9; orb.add(cap);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 24), metal(0x6d5a48)); hub.position.y = 1.02; orb.add(hub);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.62, 10), metal(0x4a3d33)); ant.position.set(0, 1.35, 0); orb.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), metal(0xb08850)); tip.position.set(0, 1.67, 0); orb.add(tip);
  const stub = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.16, 4, 10), metal(0xb08850)); stub.position.set(-0.3, 1.1, 0.05); orb.add(stub);
  // side sensor pods with cyan lenses
  for (const s of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.2, 28), metal(0x8a8078)); pod.rotation.z = Math.PI / 2; pod.position.x = s * 0.96; orb.add(pod);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.13, 24), glowMat(0x6ff3ff)); lens.position.x = s * 1.065; lens.rotation.y = s * Math.PI / 2; orb.add(lens);
  }
  // bottom thruster ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 10, 32), glowMat(0x6ff3ff)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.97; orb.add(ring);
  // the eye's charge glow (a soft sprite in front of the red lens)
  const gcv = document.createElement('canvas'); gcv.width = gcv.height = 64;
  const gx = gcv.getContext('2d'); const grd = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.35, 'rgba(255,255,255,.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  gx.fillStyle = grd; gx.fillRect(0, 0, 64, 64);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gcv), color: 0xffe14d, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }));
  glow.position.set(0, 0.05, 1.08); glow.scale.set(0.9, 0.9, 1); orb.add(glow);

  let mode = 'idle', yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, spinT = 0, alive = true, last = performance.now();
  function frame(now) {
    if (!alive) return;
    if (!canvas.isConnected) { dispose(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (w && h && (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio()))) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    const k = 1 - Math.exp(-8 * dt);
    yaw += (tYaw - yaw) * k; pitch += (tPitch - pitch) * k;
    let spin = 0; if (spinT > 0) { spinT = Math.max(0, spinT - dt); spin = (1 - spinT / 0.8) * Math.PI * 4; }
    orb.rotation.set(pitch + Math.sin(now / 900) * 0.05, yaw + spin, Math.sin(now / 1300) * 0.06);
    const pulse = 0.5 + 0.5 * Math.sin(now / 60);
    if (mode === 'charge') { glow.material.color.set(0xffe14d); glow.material.opacity = 0.55 + 0.35 * pulse; glow.scale.setScalar(0.8 + 0.3 * pulse); }
    else if (mode === 'fire') { glow.material.color.set(0xff3b3b); glow.material.opacity = 1; glow.scale.setScalar(1.3); }
    else { glow.material.opacity = Math.max(0, glow.material.opacity - dt * 4); }
    ring.material.color.setHSL(0.52, 1, 0.62 + 0.1 * Math.sin(now / 200));
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function dispose() { if (!alive) return; alive = false; renderer.dispose(); }
  return {
    glow(m) { mode = m; },
    // dx, dy: where Avi is relative to the orb, in screen pixels; the orb turns its eye toward him
    face(dx, dy) { tYaw = Math.max(-1.1, Math.min(1.1, dx / 260)); tPitch = Math.max(-0.2, Math.min(0.5, dy / 700)); },
    spin() { spinT = 0.8; },
    dispose
  };
}
