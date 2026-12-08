// The trophy shelf: Pixar-style shiny 3D trophies, one shelf per game.
// Earned trophies are gold and slowly turn; ones still to win are dark silhouettes; secret ones show "???".
import * as THREE from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { buildSaberModel } from './avatar3d.js';

const GAME_COLOR = { jedi: '#3fa9ff', greece: '#2a9d8f', egypt: '#e8a33d', rome: '#c43c2c' };
const SHAPES = { jedi: ['cup', 'star', 'saber', 'medal'], greece: ['amphora', 'cup', 'star', 'medal'], egypt: ['obelisk', 'cup', 'pyramid', 'medal'], rome: ['wheel', 'cup', 'star', 'laurel'] };

function lathe(points, mat) {
  return new THREE.Mesh(new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 40), mat);
}
function trophyTop(shape, gold, accent) {
  const g = new THREE.Group();
  if (shape === 'cup') {
    g.add(lathe([[0, 0], [0.09, 0], [0.09, 0.02], [0.03, 0.05], [0.025, 0.16], [0.05, 0.2], [0.16, 0.26], [0.2, 0.42], [0.19, 0.44], [0.15, 0.3], [0.0, 0.26]], gold));
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 12, 24, Math.PI * 1.2), gold); h.position.set(sx * 0.19, 0.34, 0); h.rotation.z = sx > 0 ? -Math.PI * 0.6 : Math.PI * 1.6; g.add(h); }
  } else if (shape === 'star') {
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.08 : 0.19, a = (i / 10) * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath();
    const star = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 4 }), gold); star.position.set(0, 0.3, -0.03); g.add(star);
    g.add(lathe([[0, 0], [0.025, 0], [0.025, 0.12], [0, 0.12]], gold));
  } else if (shape === 'medal') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 40), gold); disc.rotation.x = Math.PI / 2; disc.position.y = 0.26; g.add(disc);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 40), accent); inner.rotation.x = Math.PI / 2; inner.position.y = 0.26; g.add(inner);
    for (const sx of [-1, 1]) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.02), accent); rib.position.set(sx * 0.05, 0.08, 0); rib.rotation.z = sx * 0.3; g.add(rib); }
  } else if (shape === 'saber') {
    for (const [col, rz] of [['#3fa9ff', 0.5], ['#ff3b3b', -0.5]]) {
      const s = new THREE.Group(); s.rotation.z = rz; s.position.y = 0.05;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 16), gold); hilt.position.y = 0.06; s.add(hilt);
      const blade = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.3, 6, 12), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 })); blade.position.y = 0.28; s.add(blade);
      g.add(s);
    }
  } else if (shape === 'amphora') {
    g.add(lathe([[0, 0], [0.07, 0], [0.06, 0.03], [0.12, 0.12], [0.15, 0.22], [0.11, 0.33], [0.05, 0.37], [0.05, 0.43], [0.08, 0.45], [0, 0.45]], gold));
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 10, 20, Math.PI), gold); h.position.set(sx * 0.1, 0.38, 0); h.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h); }
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.012, 8, 40), accent); band.rotation.x = Math.PI / 2; band.position.y = 0.22; g.add(band);
  } else if (shape === 'obelisk') {
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.07, 0.38, 4), gold); ob.rotation.y = Math.PI / 4; ob.position.y = 0.19; g.add(ob);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 4), accent); tip.rotation.y = Math.PI / 4; tip.position.y = 0.42; g.add(tip);
  } else if (shape === 'pyramid') {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.3, 4), gold); p.rotation.y = Math.PI / 4; p.position.y = 0.15; g.add(p);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.075, 4), accent); cap.rotation.y = Math.PI / 4; cap.position.y = 0.29; g.add(cap);
  } else if (shape === 'wheel') {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 12, 40), gold); rim.position.y = 0.24; g.add(rim);
    for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8), gold); sp.position.y = 0.24; sp.rotation.z = (i / 4) * Math.PI; g.add(sp); }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), accent); hub.position.y = 0.24; g.add(hub);
    g.add(lathe([[0, 0], [0.03, 0], [0.03, 0.1], [0, 0.1]], gold));
  } else if (shape === 'laurel') {
    for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.1 + (i / 13) * Math.PI * 1.2 - Math.PI * 0.1; const side = i < 7 ? -1 : 1; const t = (i % 7) / 6;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), gold); leaf.scale.set(0.6, 1.6, 0.4);
      leaf.position.set(side * (0.06 + Math.sin(t * Math.PI * 0.9) * 0.1), 0.1 + t * 0.3, 0); leaf.rotation.z = -side * (0.4 + t); g.add(leaf); }
    g.add(lathe([[0, 0], [0.03, 0], [0.03, 0.1], [0, 0.1]], gold));
  }
  return g;
}
// Painted trophy art (transparent WebP at art/trophies/<game>/<id>.webp) replaces the 3D stand-in when it exists.
const artCache = {};
const texLoader = new THREE.TextureLoader();
function trophyArt(game, id) {
  const url = 'art/trophies/' + game + '/' + id + '.webp';
  if (!(url in artCache)) artCache[url] = new Promise((res) => texLoader.load(url, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; res(tex); }, undefined, () => res(null)));
  return artCache[url];
}
function artTrophy(tex, earned) {
  const g = new THREE.Group();
  const img = tex.image, aspect = img && img.width ? img.width / img.height : 1;
  const h = 0.5, w = h * aspect;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, color: earned ? 0xffffff : 0x14122a, toneMapped: false });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); plane.position.y = h / 2 + 0.01; g.add(plane);
  if (!earned) { const rim = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.04, h * 1.04), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, color: 0x6a64a8, toneMapped: false })); rim.position.set(0, h / 2 + 0.01, -0.002); g.add(rim); }
  return g;
}

function trophy(shape, color, earned) {
  const t = new THREE.Group();
  const gold = earned ? new THREE.MeshPhysicalMaterial({ color: '#ffcf4a', metalness: 1, roughness: 0.22, clearcoat: 0.6 }) : new THREE.MeshStandardMaterial({ color: '#2b3157', roughness: 0.8 });
  const accent = earned ? new THREE.MeshPhysicalMaterial({ color, metalness: 0.2, roughness: 0.3, clearcoat: 1 }) : gold;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 32), earned ? new THREE.MeshPhysicalMaterial({ color: '#3b2a1e', roughness: 0.4, clearcoat: 0.5 }) : gold);
  base.position.y = 0.04; t.add(base);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.025, 32), accent); band.position.y = 0.05; t.add(band);
  const top = trophyTop(shape, gold, accent); top.position.y = 0.08; t.add(top);
  return t;
}

export function createTrophyShelf(canvas, { onPick }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a2a20, 0.6));
  const key = new THREE.DirectionalLight(0xfff2dd, 1.4); key.position.set(1.5, 3, 4); scene.add(key);
  const camera = new THREE.PerspectiveCamera(28, 2, 0.1, 50);
  camera.position.set(0, 0.62, 4.6); camera.lookAt(0, 0.55, 0);

  // shelf furniture
  const wood = new THREE.MeshPhysicalMaterial({ color: '#7a4f2e', roughness: 0.55, clearcoat: 0.3 });
  const back = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.9, 0.05), new THREE.MeshStandardMaterial({ color: '#2a2148', roughness: 0.9 })); back.position.set(0, 0.55, -0.35); scene.add(back);
  [-0.12, 0.62].forEach((y) => { const plank = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.06, 0.6), wood); plank.position.set(0, y, -0.05); scene.add(plank); });
  const items = new THREE.Group(); scene.add(items);
  let pickables = [], spinning = [], selected = null;

  let showToken = 0;
  function show(game, list, saber) {
    showToken++;
    items.clear(); pickables = []; spinning = []; selected = null;
    const per = Math.ceil(list.length / 2), color = GAME_COLOR[game];
    list.forEach((tr, i) => {
      const row = i < per ? 0 : 1, col = row ? i - per : i, n = row ? list.length - per : per;
      const t = trophy(SHAPES[game][i % 4], color, tr.earned);
      const spacing = Math.min(0.55, 3.9 / n);
      t.position.set((col - (n - 1) / 2) * spacing, row ? -0.09 : 0.65, 0);
      t.rotation.y = tr.earned ? (i * 0.7) % 1 - 0.5 : 0;
      t.userData = tr; items.add(t);
      t.traverse((o) => { if (o.isMesh) { o.userData = tr; pickables.push(o); } });
      if (tr.earned) spinning.push(t);
      const token = showToken;
      trophyArt(game, tr.id).then((tex) => {
        if (!tex || token !== showToken) return;
        t.clear(); t.rotation.y = 0;
        const a = artTrophy(tex, tr.earned); t.add(a);
        a.traverse((o) => { if (o.isMesh) { o.userData = tr; pickables.push(o); } });
        pickables = pickables.filter((o) => { for (let p = o; p; p = p.parent) if (p === items) return true; return false; }); // drop the removed 3D parts
        spinning = spinning.filter((x) => x !== t); t.userData.art = true;
      });
    });
    if (saber) {
      buildSaberModel(saber).then((s) => {
        const stand = new THREE.Group(); s.rotation.z = Math.PI / 2; s.position.set(0.15, 0.06, 0); stand.add(s);
        stand.position.set(1.95, -0.09, 0.12); stand.scale.setScalar(1.3); stand.userData.baseScale = 1.3; items.add(stand);
      });
    }
  }
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (hit) {
      let obj = hit.object; while (obj.parent && obj.parent !== items) obj = obj.parent;
      selected = obj; onPick(hit.object.userData);
    }
  });
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 1.9 ? 32 : 28; camera.updateProjectionMatrix();
  }
  let last = performance.now(), alive = true;
  function frame(now) {
    if (!alive) return; requestAnimationFrame(frame);
    if (!canvas.offsetParent) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (canvas.width !== Math.round(canvas.clientWidth * renderer.getPixelRatio())) resize();
    spinning.forEach((t) => { t.rotation.y += dt * 0.5; });
    items.children.forEach((t, i) => { if (t.userData.art) t.rotation.y = Math.sin(now / 1400 + i) * 0.12; });
    items.children.forEach((t) => { const base = t.userData.baseScale || 1, target = t === selected ? base * 1.25 : base; t.scale.setScalar(t.scale.x + (target - t.scale.x) * Math.min(1, dt * 10)); });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { show, resize };
}

// Trophy list for one game, merged with what has been earned.
export function trophyList(game) {
  const earned = Hub.trophies();
  return (window.HUB_CATALOG.trophies[game] || []).map(([id, name, desc, secret]) => {
    const e = earned[game + '.' + id];
    return { game, id, name: e && e.title ? e.title : name, desc: e && e.desc ? e.desc : desc, secret: !!secret, earned: !!e, at: e ? e.at : null };
  });
}
