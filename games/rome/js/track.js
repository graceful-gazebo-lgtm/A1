// Arena builder for the Roman circus (sky, track, spina, stands, crowd, props).
import * as THREE from '../../../vendor/three.module.min.js';
import * as M from './models.js';
import * as G from './glbmodels.js';
import { Track } from './path.js';
export { Track };

// ---------------------------------------------------------------- sky
function skyTexture(top, mid, bottom) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bottom);
  x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function noiseTexture(base, spots, n = 1800, size = 256, r = 3) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, size, size);
  for (let i = 0; i < n; i++) { x.fillStyle = spots[i % spots.length]; x.globalAlpha = 0.25 + Math.random() * 0.4; x.beginPath(); x.arc(Math.random() * size, Math.random() * size, Math.random() * r + 0.5, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function crowdTexture(colours) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#7a6a58'; x.fillRect(0, 0, 512, 128);
  for (let row = 0; row < 6; row++) for (let i = 0; i < 40; i++) {
    const cx = i * 13 + (row % 2) * 6 + Math.random() * 3, cy = 118 - row * 20;
    x.fillStyle = colours[(Math.random() * colours.length) | 0]; x.fillRect(cx - 4, cy - 10, 8, 10);
    x.fillStyle = ['#f2c48d', '#d9a066', '#b97a47', '#8d5a33'][(Math.random() * 4) | 0]; x.beginPath(); x.arc(cx, cy - 14, 3.6, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export const TIMES = {
  noon: { sky: ['#5aa8e8', '#a8d4f2', '#f0ead8'], fog: '#e8e2cc', sun: '#fff4e0', sunI: 2.2, hemi: ['#d8ecff', '#a08860'], hemiI: 1.4, sunPos: [60, 120, 40] },
  afternoon: { sky: ['#4a9ad8', '#9cd0ec', '#f6e2c0'], fog: '#efe0c4', sun: '#ffe8c0', sunI: 2.2, hemi: ['#d8ecff', '#a89070'], hemiI: 1.3, sunPos: [-80, 90, 60] },
  night: { sky: ['#06081a', '#141a40', '#2a2050'], fog: '#1a1838', sun: '#9fb4ff', sunI: 0.7, hemi: ['#5060a0', '#302018'], hemiI: 0.9, sunPos: [-40, 100, -60] },
  golden: { sky: ['#3a6ab0', '#f0a868', '#ffd9a0'], fog: '#f2c890', sun: '#ffc880', sunI: 2.4, hemi: ['#ffe0c0', '#906040'], hemiI: 1.3, sunPos: [-120, 60, 80] }
};

// ---------------------------------------------------------------- arena
// Builds the whole arena. Static parts are merged into a few meshes; animated bits are returned.
export function buildArena(scene, track, arenaId, opts = {}) {
  const t = TIMES[opts.night ? 'night' : ({ village: 'noon', alexandria: 'afternoon', antioch: 'night', rome: 'golden' }[arenaId])];
  const { L, R, W } = track;
  const root = new THREE.Group(); scene.add(root);
  const keep = [];
  const anim = { flags: [], flames: [], counters: [], chickens: [], goats: [], gates: [], judge: null, lanterns: [] };

  // sky dome + fog
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), new THREE.MeshBasicMaterial({ map: skyTexture(...t.sky), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.userData.noMerge = true; scene.add(sky);
  scene.fog = new THREE.Fog(t.fog, 160, 720);
  scene.background = new THREE.Color(t.sky[2]);
  if (arenaId === 'antioch' || opts.night) {
    // stars
    const g = new THREE.BufferGeometry(), n = 500, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.random() * 1.2; p[i * 3] = Math.cos(th) * Math.cos(ph) * 850; p[i * 3 + 1] = Math.sin(ph) * 850 + 40; p[i * 3 + 2] = Math.sin(th) * Math.cos(ph) * 850; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false })));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(22, 16, 10), new THREE.MeshBasicMaterial({ color: '#f4f0dc', fog: false })); moon.position.set(-300, 380, -560); scene.add(moon);
  }
  // lights
  const hemi = new THREE.HemisphereLight(t.hemi[0], t.hemi[1], t.hemiI); scene.add(hemi);
  const sun = new THREE.DirectionalLight(t.sun, t.sunI); sun.position.set(...t.sunPos); scene.add(sun);

  // ground
  const groundCol = { village: '#8aa860', alexandria: '#e2cc98', antioch: '#5a5848', rome: '#c8b07a' }[arenaId];
  const ground = new THREE.Mesh(new THREE.CircleGeometry(800, 40), (arenaId === 'village' ? paintedGround('grass', '#f2f6e4', 110, 110) : paintedGround('dirt', groundCol, 90, 90)) || new THREE.MeshLambertMaterial({ map: noiseTexture(groundCol, [shadeHex(groundCol, 1.12), shadeHex(groundCol, 0.85)], 900, 256, 4) }));
  if (!groundTex) ground.material.map.repeat.set(60, 60); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; root.add(ground);

  // track surface ribbon
  const sandCol = { village: '#c8a070', alexandria: '#e8d4a0', antioch: '#9a8a70', rome: '#dcc28a' }[arenaId];
  const trackTex = noiseTexture(sandCol, ['#a07848', '#f4e2b8', '#8a6a44'], 2600, 256, 2.5);
  const ribbon = (d0, d1, y, mat, step = 2) => {
    const n = Math.ceil(track.P / step), pos = [], uv = [], idx = [], v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const s = i * track.P / n;
      track.pos(s, d0, v); pos.push(v.x, y, v.z); uv.push(0, s / 12);
      track.pos(s, d1, v); pos.push(v.x, y, v.z); uv.push((d1 - d0) / 12, s / 12);
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // normals point up for a flat ribbon
    const nrm = g.attributes.normal; for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
    return new THREE.Mesh(g, mat);
  };
  root.add(ribbon(-W / 2 - 1.5, W / 2 + 1, 0.0, paintedGround('dirt', sandCol, 1, 1) || new THREE.MeshLambertMaterial({ map: trackTex })));
  // white start / finish line across the track
  const sl = new THREE.Mesh(new THREE.PlaneGeometry(W + 2, 0.7), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  { const p = track.pos(track.startS, 0); sl.position.set(p.x, 0.03, p.z); sl.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + track.heading(track.startS)); root.add(sl); }
  // golden racing line (always on: decision R21)
  {
    const n = Math.ceil(track.P / 1.5), pos = [], idx = [], v = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      const s = i * track.P / n, d = track.lineD(s);
      track.pos(s, d - 0.3, v); pos.push(v.x, 0.04, v.z); track.pos(s, d + 0.3, v); pos.push(v.x, 0.04, v.z);
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const line = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: arenaId === 'antioch' ? 0.75 : 0.55, depthWrite: false }));
    line.userData.noMerge = true; root.add(line); anim.line = line;
  }

  // inner curb and the spina
  const stone = { village: '#a08a6a', alexandria: '#f0eadc', antioch: '#b8ac98', rome: '#efe6d2' }[arenaId];
  const wallH = arenaId === 'village' ? 0 : 0.7;
  const innerR = R - W / 2 - 1.5;
  if (arenaId === 'village') {
    // wooden rail around the infield
    for (let s = 0; s < track.P; s += 4) { const p = track.pos(s, -W / 2 - 1.6); root.add(M.mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), '#7a5230', p.x, 0.5, p.z)); }
    root.add(fenceRibbon(track, -W / 2 - 1.6, 0.85, 0.12, '#9a6a3a'));
  } else root.add(fenceRibbon(track, -W / 2 - 1.6, wallH, 0.5, stone));
  // spina: a long raised platform with a water channel
  const spLen = L + 2 * innerR - 8, spW = arenaId === 'village' ? 3 : 7;
  const rcSpina = arenaId === 'village' ? null : G.rcPiece('rc_spina'), SPY = 0.8, spTop = rcSpina ? 2.3 * SPY : 1.6;
  const vIsland = arenaId === 'village' ? G.propGeo('visland') : null;
  if (vIsland) {
    // the village's homemade centre island (log rail, hay, scarecrow, egg rack, trough), an even number end to end
    vIsland.geometry.computeBoundingBox(); const il = vIsland.geometry.boundingBox.max.x - vIsland.geometry.boundingBox.min.x;
    const n = Math.max(2, Math.round(spLen / (il + 1.5) / 2) * 2), pitch = (spLen + 4) / n, sx = Math.min(1.25, (pitch - 1.6) / il);
    for (let i = 0; i < n; i++) { const m = G.prop('visland'); m.scale.set(sx, 1, 1); m.position.set((i - (n - 1) / 2) * pitch, 0, 0); if (i % 2) m.rotation.y = Math.PI; root.add(m); }
  } else if (arenaId === 'village') {
    root.add(M.mesh(new THREE.BoxGeometry(spLen, 0.6, spW), '#8a7a5a', 0, 0.3, 0));
  } else if (rcSpina) {
    // sculpted centre barrier: sections of about 31 m, tiled end to end (every other one turned round)
    const sg = rcSpina.geometry; sg.computeBoundingBox(); const mlen = sg.boundingBox.max.x - sg.boundingBox.min.x;
    const n = Math.max(1, Math.round(spLen / mlen)), mat = G.rcStone(rcSpina.material.map);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(sg, mat); m.scale.set(spLen / n / mlen, SPY, 1); m.position.set(-spLen / 2 + (i + 0.5) * spLen / n, 0, 0); if (i % 2) m.rotation.y = Math.PI;
      m.userData.noMerge = true; root.add(m);
    }
    // a plain stone block bridges each joint; the lap counters stand on two of them
    for (let j = 1; j < n; j++) root.add(M.mesh(new THREE.BoxGeometry(5, spTop, 4.6), '#d9c3a0', -spLen / 2 + j * spLen / n, spTop / 2, 0));
  } else {
    { const bt = blockTexture(stone); bt.repeat.set(spLen / 6, 0.8); const sp = new THREE.Mesh(new THREE.BoxGeometry(spLen, 1.6, spW), new THREE.MeshLambertMaterial({ map: bt })); sp.position.y = 0.8; sp.userData.noMerge = true; root.add(sp); }
    root.add(M.mesh(new THREE.BoxGeometry(spLen + 0.5, 0.22, spW + 0.5), shadeHex(stone, 0.88), 0, 1.55, 0));
    root.add(M.mesh(new THREE.BoxGeometry(spLen + 0.6, 0.3, spW + 0.6), shadeHex(stone, 0.8), 0, 0.15, 0));
    root.add(M.mesh(new THREE.BoxGeometry(spLen - 4, 0.12, spW - 3), arenaId === 'antioch' ? '#2a4a7a' : '#4a9ac8', 0, 1.7, 0));
  }
  // metae (turning posts) at each end
  for (const sx of [-1, 1]) {
    const mx = sx * (L / 2 + innerR - 3);
    if (arenaId !== 'village' && G.kitReady()) { root.add(G.buildKit([{ name: 'Meta', m: G.kitMatrix(mx, 0, 0), tint: { Stone: stone } }])); continue; }
    if (vIsland) continue;
    const m = arenaId === 'village' ? villagePost() : M.buildMeta();
    m.position.set(mx, 0, 0); root.add(m);
  }
  // spina decorations
  if (arenaId === 'rome' || arenaId === 'antioch' || arenaId === 'alexandria') {
    const nSp = rcSpina ? Math.max(1, Math.round(spLen / 31.2)) : 0, jx = nSp > 1 ? spLen / nSp * (nSp / 2 - 1) : 0;   // outermost joints
    if (!rcSpina) { const ob = M.buildObelisk(arenaId === 'rome' ? 18 : 11); ob.position.set(0, 1.6, 0); root.add(ob); }
    const eggs = M.buildLapCounter('egg'); eggs.position.set(rcSpina ? -jx - (nSp === 2 ? 0 : 0) : -L * 0.3, spTop, rcSpina && nSp <= 2 ? -1.2 : 0); root.add(eggs);
    const dol = M.buildLapCounter('dolphin'); dol.position.set(rcSpina ? jx : L * 0.3, spTop, rcSpina && nSp <= 2 ? 1.2 : 0); root.add(dol);
    anim.counters.push(eggs, dol); keep.push(...eggs.userData.items, ...dol.userData.items);
    if (rcSpina) { /* the sculpted sections carry their own shrines and statues */ }
    else if (G.kitReady()) root.add(G.buildKit([-L * 0.15, L * 0.15].map((x) => ({ name: 'Statue', m: G.kitMatrix(x, 1.6, 0, Math.PI / 2) }))));
    else for (const x of [-L * 0.15, L * 0.15]) { const st = statue(); st.position.set(x, 1.6, 0); root.add(st); }
  }
  if (arenaId === 'village') {
    if (vIsland) root.add(M.mesh(new THREE.CylinderGeometry(0.5, 0.56, 1.1, 12), '#9a6a3a', 0, 0.55, 0));
    const eggs = M.buildLapCounter('egg'); eggs.position.set(0, vIsland ? 1.1 : 0.6, 0); eggs.scale.setScalar(0.8); root.add(eggs); anim.counters.push(eggs); keep.push(...eggs.userData.items);
  }

  // outer wall + stands + crowd
  const outerD = W / 2 + 1;
  const crowdCols = ['#c43c2c', '#2f6fb0', '#2f8f4e', '#f4efe6', '#e8c04a', '#8a5a9a', '#d87a3a'];
  if (arenaId === 'village') {
    for (let s = 0; s < track.P; s += 3.5) { const p = track.pos(s, outerD + 0.3); root.add(M.mesh(new THREE.BoxGeometry(0.2, 1.1, 0.2), '#7a5230', p.x, 0.55, p.z)); }
    root.add(fenceRibbon(track, outerD + 0.3, 0.95, 0.12, '#9a6a3a'));
    root.add(fenceRibbon(track, outerD + 0.3, 0.5, 0.12, '#9a6a3a'));
    // grassy hill on the near side for villagers
    addCrowd(root, track, { d0: outerD + 3, rows: 3, step: 1.4, rise: 0.6, segs: [0, track.L], density: 0.5, cols: crowdCols });
    // cottages, trees, hay
    const rnd = mulberry(7);
    for (let i = 0; i < 26; i++) { const k = rnd(); const tr = G.prop(k < 0.3 ? 'tree_cypress' : k < 0.6 ? 'tree_pine' : 'tree_olive', 1.3 + rnd() * 0.5) || M.buildTree(k < 0.3 ? 'cypress' : 'olive'); tr.rotation.y = rnd() * 6; const a = rnd() * Math.PI * 2, r = 120 + rnd() * 120; tr.position.set(Math.cos(a) * r * 1.3, 0, Math.sin(a) * r * 0.8); root.add(tr); }
    for (let i = 0; i < 6; i++) { const h = G.prop(i % 3 === 2 ? 'barn' : 'farmhouse', 1.5) || cottage(); const a = 0.4 + i * 0.25; h.position.set(-60 + i * 26, 0, -R - W - 30 - (i % 2) * 14); h.rotation.y = rnd() * 0.4; root.add(h); }
    for (let i = 0; i < 8; i++) { const hb = G.prop(['haystack', 'sheaves', 'bush', 'boulders', 'vines', 'amphorae', 'well', 'sheaves'][i]) || M.buildHay(); const p = track.pos(i * track.P / 8 + 10, outerD + 5 + rnd() * 3); hb.position.copy(p); hb.rotation.y = rnd() * 3; root.add(hb); }
    if (!vIsland) for (let i = 0; i < 4; i++) { const hb = M.buildHay(); hb.position.set(-30 + i * 18, 0, (i % 2 ? 1 : -1) * 6); root.add(hb); }
    // hills
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; const hill = M.mesh(new THREE.SphereGeometry(90 + (i % 3) * 30, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? '#7a9a50' : '#8aa860', Math.cos(a) * 520, -20, Math.sin(a) * 520); hill.scale.y = 0.45; root.add(hill); }
  } else {
    const wallCol = arenaId === 'rome' ? '#c8b896' : stone;
    root.add(fenceRibbon(track, outerD + 0.4, 1.4, 0.6, wallCol));
    { const pw = texWall(track, outerD + 0.08, 0, 1.42, podiumTexture(wallCol), 9, THREE.DoubleSide); root.add(pw); }
    root.add(ribbonBlock(track, outerD - 0.04, outerD + 0.8, 1.56, shadeHex(wallCol, 1.04), 1.4));
    const rcStand = G.rcPiece('rc_stand');
    if (rcStand) {
      // sculpted grandstand sections bent round the whole track: arcades below, seats, an upper arcade and awnings
      const yS = arenaId === 'rome' ? 1.12 : arenaId === 'antioch' ? 0.96 : 0.86, d0 = outerD + 0.9;
      rcStands(root, track, rcStand, d0, yS);
      addCrowd(root, track, { d0: d0 + 1.2, rows: 8, step: 0.98, rise: 0.42 * yS, base: 6.5 * yS, density: arenaId === 'rome' ? 0.9 : arenaId === 'antioch' ? 0.8 : 0.6, cols: crowdCols });
    } else {
    const tiers = arenaId === 'rome' ? 6 : arenaId === 'antioch' ? 5 : 4;
    for (let i = 0; i < tiers; i++) root.add(ribbonBlock(track, outerD + 1.4 + i * 1.6, outerD + 1.4 + (i + 1) * 1.6, 1.0 + i * 0.8, i % 2 ? shadeHex(wallCol, 0.92) : wallCol));
    addCrowd(root, track, { d0: outerD + 2.1, rows: tiers, step: 1.6, rise: 0.8, base: 1.0, density: arenaId === 'rome' ? 0.9 : arenaId === 'antioch' ? 0.8 : 0.55, cols: crowdCols });
    // painted crowd on the high back stands
    const backD = outerD + 1.4 + tiers * 1.6;
    const back = ribbonWall(track, backD, 1.0 + tiers * 0.8, 1.0 + tiers * 0.8 + (arenaId === 'rome' ? 9 : 6), backD + 6, new THREE.MeshLambertMaterial({ map: crowdTexture(crowdCols), side: THREE.DoubleSide }));
    back.material.map.repeat.set(Math.round(track.P / 14), 1); back.userData.noMerge = true; root.add(back);
    // arches along the top
    const topY = 1.0 + tiers * 0.8 + (arenaId === 'rome' ? 9 : 6);
    // an arcade along the top (sky shows through the arches) and striped awnings over the upper rows
    root.add(texWall(track, backD + 6.4, topY, topY + 4.2, arcadeTexture(wallCol), 7, THREE.DoubleSide, true));
    { const aw = ribbonWall(track, backD + 6.2, topY + 4.4, topY + 2.4, backD + 0.5, new THREE.MeshLambertMaterial({ map: awningTexture(), side: THREE.DoubleSide, alphaTest: 0.5 })); aw.material.map.repeat.set(Math.round(track.P / 8), 1); aw.userData.noMerge = true; root.add(aw); }
    for (let s = 0; s < track.P; s += 16) { const p = track.pos(s, backD + 0.7); root.add(M.mesh(new THREE.CylinderGeometry(0.12, 0.14, topY - 4 + 2.6 - (1.0 + tiers * 0.8) + 4, 6), '#7a5230', p.x, (topY + 2.4 + 1.0 + tiers * 0.8) / 2, p.z)); }
    root.add(ribbonBlock(track, backD + 5.6, backD + 7.2, topY + 4.8, shadeHex(wallCol, 0.95), topY + 4));
    }
    // banners in the four faction colours
    for (let s = 6, i = 0; s < track.P; s += 22, i++) { const b = M.buildBanner(['#c43c2c', '#2f6fb0', '#2f8f4e', '#f4efe6'][i % 4]); const p = track.pos(s, outerD + 0.5); b.position.set(p.x, 1.4, p.z); b.rotation.y = track.heading(s); root.add(b); anim.flags.push(b.userData.flag); keep.push(b.userData.flag); }
  }
  if (arenaId === 'alexandria') {
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(2000, 700), new THREE.MeshLambertMaterial({ color: '#3a9ac0' })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.02, -480); sea.userData.noMerge = true; root.add(sea);
    const lh = M.buildLighthouse(); lh.position.set(180, 0, -330); root.add(lh);
    const rnd = mulberry(3);
    for (let i = 0; i < 30; i++) { const p = M.buildTree('palm'); const a = rnd() * Math.PI * 2; p.position.set(Math.cos(a) * (130 + rnd() * 60) * 1.2, 0, Math.sin(a) * (80 + rnd() * 40)); if (p.position.z > -110) root.add(p); }
    for (let i = 0; i < 5; i++) { const ship = sailShip(); ship.position.set(-200 + i * 110, 0, -260 - (i % 2) * 80); ship.rotation.y = i; root.add(ship); }
  }
  if (arenaId === 'antioch') {
    for (let s = 0; s < track.P; s += 16) { const tch = M.buildTorch(); const p = track.pos(s, outerD + 0.2); tch.position.set(p.x, 1.4, p.z); root.add(tch); anim.flames.push(tch.userData.flame); keep.push(tch.userData.flame); }
    for (let x = -spLen / 2 + 6; x < spLen / 2 - 4; x += 12) for (const z of [-spW / 2 + 0.6, spW / 2 - 0.6]) { const ln = M.buildLantern(); ln.position.set(x, 1.6, z); root.add(ln); }
    // city silhouette
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, r = 330 + (i % 5) * 20; const b = M.mesh(new THREE.BoxGeometry(18 + (i % 3) * 10, 20 + (i % 7) * 10, 18), '#2a2a44', Math.cos(a) * r, 10, Math.sin(a) * r); root.add(b); }
  }
  if (arenaId === 'rome') {
    // the emperor's box on the near side
    const p = track.pos(track.L * 0.55, outerD + 3);
    const box = new THREE.Group();
    box.add(M.mesh(new THREE.BoxGeometry(14, 7, 6), '#efe6d2', 0, 3.5, 0));
    box.add(M.mesh(new THREE.BoxGeometry(15, 0.8, 7), '#c43c2c', 0, 7.4, 0));
    for (let i = -2; i <= 2; i++) box.add(M.mesh(new THREE.CylinderGeometry(0.4, 0.4, 5, 8), '#ffffff', i * 3, 10, -2));
    box.add(M.mesh(new THREE.BoxGeometry(15, 1, 7), '#e8c04a', 0, 12.8, -1));
    box.position.set(p.x, 0, p.z + 4); root.add(box);
    // the palace on the hill behind the far stands
    const hill = M.mesh(new THREE.SphereGeometry(140, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#7a8a50', 0, -30, -260); hill.scale.set(2.4, 0.5, 0.8); root.add(hill);
    for (let i = 0; i < 7; i++) { const pal = palace(); pal.position.set(-150 + i * 50, 30 + (i % 2) * 6, -250 - (i % 3) * 12); root.add(pal); }
    const rnd = mulberry(11);
    for (let i = 0; i < 26; i++) { const tr = M.buildTree('cypress'); tr.position.set(-260 + rnd() * 520, 18 + rnd() * 10, -200 - rnd() * 60); root.add(tr); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const hl = M.mesh(new THREE.SphereGeometry(100, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#8a9a60', Math.cos(a) * 560, -24, Math.sin(a) * 560); hl.scale.y = 0.4; root.add(hl); }
  }

  // starting gates (carceres): one arch per lane, doors swing open at the start
  {
    const gs = track.startS - 2.6, h = track.heading(gs);
    const lanes = 4, lw = W / lanes;
    const vg = arenaId === 'village' ? G.propGeo('vgates') : null, rcGates = vg ? { geometry: vg.geometry, material: { map: vg.map } } : G.rcPiece('rc_gates');
    if (rcGates) {
      // sculpted carceres: the banner front faces the waiting teams, the stalls run on ahead of the doors
      const p = track.pos(gs, 0), gm = new THREE.Mesh(rcGates.geometry, G.rcStone(rcGates.material.map));
      gm.position.set(p.x, 0, p.z); gm.rotation.y = h + Math.PI; gm.scale.set(W / 14, 1, 1); gm.userData.noMerge = true; gm.userData.s = gs; root.add(gm); anim.rcGate = gm; keep.push(gm);
    }
    if (G.kitReady()) {
      // arched stone stalls from the Blender kit, one per lane, with red lattice doors that swing open forward
      const ry = h, parts = [], village = arenaId === 'village';
      const tint = village ? { Stone: '#b08a5a', Trim: '#8a6a44', Paint: '#c43c2c' } : { Stone: stone, Trim: shadeHex(stone, 0.86) };
      const fac = ['#c43c2c', '#2f6fb0', '#2f8f4e', '#f4efe6'];
      for (let i = 0; i <= lanes; i++) { const p = track.pos(gs, -W / 2 + i * lw); parts.push({ name: 'Pier', m: G.kitMatrix(p.x, 0, p.z, ry), tint }); }
      for (let i = 0; i < lanes; i++) { const p = track.pos(gs, -W / 2 + (i + 0.5) * lw); parts.push({ name: 'Arch', m: G.kitMatrix(p.x, 0, p.z, ry, lw / 3.5, 1, 1), tint: Object.assign({}, tint, { Paint: fac[i] }) }); }
      if (!rcGates) root.add(G.buildKit(parts));
      const leaf = (lw - 0.8) / 2 / 1.33;
      for (let i = 0; i < lanes; i++) for (const side of [0, 1]) {
        const d = -W / 2 + i * lw + (side ? lw - 0.4 : 0.4), p = track.pos(gs, d);
        const piv = new THREE.Group(); piv.position.set(p.x, 0, p.z); piv.rotation.y = ry;
        const door = G.buildKit([{ name: 'Door', m: G.kitMatrix(0, 0, 0, side ? Math.PI : 0, leaf, 1, 1), tint: village ? { DoorPaint: '#a0703a' } : null }]);
        const hold = new THREE.Group(); hold.add(door); piv.add(hold);
        piv.userData.side = side; piv.userData.glb = true; root.add(piv); anim.gates.push(piv); keep.push(piv);
      }
    } else {
    const frame = new THREE.Group();
    for (let i = 0; i <= lanes; i++) {
      const d = -W / 2 + i * lw, p = track.pos(gs, d);
      frame.add(M.mesh(new THREE.BoxGeometry(0.6, 3.4, 0.6), arenaId === 'village' ? '#7a5230' : stone, p.x, 1.7, p.z));
    }
    { const p = track.pos(gs, 0); const top = M.mesh(new THREE.BoxGeometry(W + 0.6, 0.7, 0.8), arenaId === 'village' ? '#8a5a2b' : stone, p.x, 3.6, p.z); top.rotation.y = h + Math.PI / 2; frame.add(top); }
    root.add(frame);
    for (let i = 0; i < lanes; i++) for (const side of [0, 1]) {
      const d = -W / 2 + i * lw + (side ? lw : 0), p = track.pos(gs, d);
      const piv = new THREE.Group(); piv.position.set(p.x, 0, p.z); piv.rotation.y = h + Math.PI / 2;
      const door = M.mesh(new THREE.BoxGeometry(lw / 2 - 0.1, 2.6, 0.12), arenaId === 'village' ? '#a0703a' : '#8a3a2a', (side ? -1 : 1) * (lw / 4), 1.4, 0);
      piv.add(door); piv.userData.side = side; root.add(piv); anim.gates.push(piv); keep.push(piv);
    }
    }
    // judge's box with the white cloth (mappa)
    const jp = track.pos(track.startS, outerD + 2.5);
    const judge = new THREE.Group(); judge.position.set(jp.x, 0, jp.z);
    judge.add(M.mesh(new THREE.BoxGeometry(3, 5, 3), arenaId === 'village' ? '#8a5a2b' : stone, 0, 2.5, 0));
    const person = M.buildDriver({ skin: '#e0b090', laurel: true, hair: '#ddd' }, '#f4efe6'); person.position.set(0, 5, 0); person.rotation.y = h - Math.PI / 2; judge.add(person);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }));
    cloth.position.set(0, 7.2, 0); judge.add(cloth);
    root.add(judge); anim.judge = { cloth, person }; keep.push(cloth, person);
  }

  // village animals
  if (arenaId === 'village') {
    for (let i = 0; i < 4; i++) { const ch = G.prop('chicken', 1.25, i % 3 ? '#ffffff' : '#e0a878') || M.buildChicken(i % 3 ? '#ffffff' : '#c87a3a'); root.add(ch); anim.chickens.push(ch); keep.push(ch); }
    { const gt = G.prop('goat') || M.buildGoat(); root.add(gt); anim.chickens.push(gt); keep.push(gt); }   // the fifth wandering animal is a goat
    for (let i = 0; i < 2; i++) { const gt = G.prop('goat') || M.buildGoat(); gt.position.set(-20 + i * 40, 0, 4 * (i ? 1 : -1)); gt.rotation.y = i * 2; root.add(gt); anim.goats.push(gt); keep.push(gt); }
  }

  M.collapseTree(root, keep);
  return { root, anim, sun, hemi, sky, time: t };
}


// ---------- hand-painted canvas textures for the stadium (soft colour, rounded shapes, no hard noise)
const canvasTex = (w, h, draw, rep = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const blot = (x, cx, cy, r, col, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col.replace(')', `,${a})`).replace('rgb', 'rgba')); g.addColorStop(1, col.replace(')', ',0)').replace('rgb', 'rgba')); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
const rgb = (hex, k = 1) => { const c = new THREE.Color(hex).convertLinearToSRGB(); return `rgb(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0})`; };
function blockTexture(stone) {
  return canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = rgb(stone); x.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) blot(x, Math.random() * w, Math.random() * h, 10 + Math.random() * 26, rgb(stone, Math.random() < 0.5 ? 0.9 : 1.06), 0.35);
    x.strokeStyle = rgb(stone, 0.78); x.lineWidth = 2.5; x.lineCap = 'round';
    for (let r = 0; r < 4; r++) { const y = r * 32; x.beginPath(); x.moveTo(0, y + 1); x.lineTo(w, y + 1); x.stroke(); for (let k = 0; k < 4; k++) { const bx = k * 64 + (r % 2) * 32; x.beginPath(); x.moveTo(bx, y + 2); x.lineTo(bx, y + 31); x.stroke(); } }
    x.strokeStyle = rgb(stone, 1.12); x.lineWidth = 1.5; for (let r = 0; r < 4; r++) { x.beginPath(); x.moveTo(0, r * 32 + 4); x.lineTo(w, r * 32 + 4); x.stroke(); }
  });
}
function podiumTexture(stone) {
  // the low wall in front of the crowd: plinth, framed painted panels, a red band and a rounded coping
  return canvasTex(512, 128, (x, w, h) => {
    x.fillStyle = rgb(stone); x.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) blot(x, Math.random() * w, Math.random() * h, 14 + Math.random() * 30, rgb(stone, Math.random() < 0.5 ? 0.92 : 1.05), 0.35);
    x.fillStyle = rgb(stone, 0.8); x.fillRect(0, 104, w, 24);
    x.fillStyle = '#b8402e'; x.fillRect(0, 14, w, 12); x.fillStyle = rgb(stone, 1.1); x.fillRect(0, 0, w, 10);
    for (let k = 0; k < 4; k++) {
      const px = k * 128 + 14; x.fillStyle = 'rgba(70,40,20,0.12)'; x.fillRect(px + 3, 37, 100, 60);
      x.fillStyle = rgb(stone, 1.06); x.fillRect(px, 34, 100, 60); x.strokeStyle = '#c8923e'; x.lineWidth = 3; x.strokeRect(px + 5, 39, 90, 50);
      x.strokeStyle = '#5a8a3a'; x.lineWidth = 5; x.beginPath(); x.moveTo(px + 14, 50); x.quadraticCurveTo(px + 50, 84, px + 86, 50); x.stroke();
      x.fillStyle = '#6aa040'; for (let j = 0; j < 7; j++) { const t = j / 6, lx = px + 14 + t * 72, ly = 50 + Math.sin(t * Math.PI) * 17; x.beginPath(); x.ellipse(lx, ly, 6, 3, t * 2 - 1, 0, 7); x.fill(); }
      x.fillStyle = '#c43c2c'; x.beginPath(); x.arc(px + 50, 67, 4, 0, 7); x.fill();
    }
  });
}
function awningTexture() {
  return canvasTex(256, 64, (x, w, h) => {
    for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#f4ead6' : '#c8463a'; x.fillRect(k * 32, 0, 32, h); }
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(0.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,20,10,0.25)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    // scalloped hem: cut half-circles out of the bottom edge
    x.globalCompositeOperation = 'destination-out'; for (let k = 0; k <= 16; k++) { x.beginPath(); x.arc(k * 16, h + 3, 8, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over';
  });
}
function arcadeTexture(stone) {
  // a row of round arches with the sky showing through (alpha cut-outs)
  return canvasTex(256, 128, (x, w, h) => {
    x.fillStyle = rgb(stone); x.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) blot(x, Math.random() * w, Math.random() * h, 14 + Math.random() * 20, rgb(stone, Math.random() < 0.5 ? 0.9 : 1.05), 0.35);
    x.fillStyle = rgb(stone, 0.82); x.fillRect(0, 0, w, 10); x.fillRect(0, h - 12, w, 12);
    for (let k = 0; k < 2; k++) { const cx = k * 128 + 64; x.strokeStyle = rgb(stone, 0.8); x.lineWidth = 8; x.beginPath(); x.arc(cx, 60, 38, Math.PI, 0); x.lineTo(cx + 38, 112); x.moveTo(cx - 38, 112); x.lineTo(cx - 38, 60); x.stroke(); }
    x.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 2; k++) { const cx = k * 128 + 64; x.beginPath(); x.arc(cx, 60, 34, Math.PI, 0); x.lineTo(cx + 34, 116); x.lineTo(cx - 34, 116); x.closePath(); x.fill(); }
    x.globalCompositeOperation = 'source-over';
  });
}
// a vertical wall face along the track at offset d with a texture repeated every `rep` metres (faces the track)
function texWall(track, d, y0, y1, tex, rep, side = THREE.FrontSide, alpha = false) {
  const n = Math.ceil(track.P / 2), pos = [], uv = [], idx = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = i * track.P / n; track.pos(s, d, v);
    pos.push(v.x, y0, v.z, v.x, y1, v.z); uv.push(s / rep, 0, s / rep, 1);
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: tex, side, alphaTest: alpha ? 0.5 : 0, transparent: false }));
  m.userData.noMerge = true; return m;
}

// Tile one sculpted grandstand section round the track. Section coordinates: x along the wall, y up, -z = depth.
// Every vertex goes through track.pos(), so sections follow the straights and wrap the curves without gaps.
function rcStands(root, track, piece, d0, yS) {
  const src = piece.geometry; src.computeBoundingBox(); const bb = src.boundingBox, mw = bb.max.x - bb.min.x;
  const sp = src.attributes.position, su = src.attributes.uv, si = src.index, nv = sp.count;
  // front-wall length as a function of s (longer than the centre line on the curves)
  const tab = [0], a = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.z = z; return this; } }; let px, pz;
  for (let s = 0; s <= track.P; s++) { track.pos(s, d0, a); if (s) tab.push(tab[s - 1] + Math.hypot(a.x - px, a.z - pz)); px = a.x; pz = a.z; }
  const Lf = tab[tab.length - 1], N = Math.round(Lf / mw), seg = Lf / N;
  const sOf = (l) => { l = ((l % Lf) + Lf) % Lf; let lo = 0, hi = tab.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (tab[m] <= l) lo = m; else hi = m; } return lo + (l - tab[lo]) / Math.max(1e-6, tab[hi] - tab[lo]); };
  // which way round keeps the faces pointing out of the stone
  const p0 = track.pos(10, 0), p1 = track.pos(11, 0), p2 = track.pos(10, 1), flip = ((p1.z - p0.z) * (p2.x - p0.x) - (p1.x - p0.x) * (p2.z - p0.z)) < 0;
  const mat = G.rcStone(piece.material.map), CH = 4, per = Math.ceil(N / CH);
  for (let c = 0; c < CH; c++) {
    const i0 = c * per, i1 = Math.min(N, i0 + per); if (i1 <= i0) break;
    const n = i1 - i0, pos = new Float32Array(n * nv * 3), uv = new Float32Array(n * nv * 2), idx = new Uint32Array(n * si.count);
    for (let k = 0; k < n; k++) {
      for (let v = 0; v < nv; v++) {
        let fx = (sp.getX(v) - bb.min.x) / mw; if (flip) fx = 1 - fx;
        track.pos(sOf((i0 + k + fx) * seg), d0 - sp.getZ(v), a);
        const o = (k * nv + v) * 3; pos[o] = a.x; pos[o + 1] = sp.getY(v) * yS; pos[o + 2] = a.z;
        uv[(k * nv + v) * 2] = su.getX(v); uv[(k * nv + v) * 2 + 1] = su.getY(v);
      }
      for (let j = 0; j < si.count; j++) idx[k * si.count + j] = si.getX(j) + k * nv;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals(); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.userData.noMerge = true; root.add(m);
  }
}
function shadeHex(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// a thin wall following the track at offset d
function fenceRibbon(track, d, h, thick, col) {
  return ribbonBlock(track, d - thick / 2, d + thick / 2, h, col, 0);
}
// a solid band (seating tier) between offsets d0 and d1, top at height h
function ribbonBlock(track, d0, d1, h, col, y0 = 0) {
  if (h <= 0) return new THREE.Group();
  const n = Math.ceil(track.P / 3), pos = [], idx = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = i * track.P / n;
    track.pos(s, d0, v); pos.push(v.x, y0, v.z, v.x, h, v.z);
    track.pos(s, d1, v); pos.push(v.x, h, v.z, v.x, y0, v.z);
    if (i < n) { const a = i * 4, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2, a + 2, b + 2, a + 3, a + 3, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const ng = g.toNonIndexed(); ng.computeVertexNormals();
  return new THREE.Mesh(ng, M.mat(col, { side: THREE.DoubleSide }));
}
// a sloped wall from (d0, y0) up to (d1, y1)
function ribbonWall(track, d0, y0, y1, d1, material) {
  const n = Math.ceil(track.P / 3), pos = [], uv = [], idx = [], v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const s = i * track.P / n;
    track.pos(s, d0, v); pos.push(v.x, y0, v.z); uv.push(s / track.P, 0);
    track.pos(s, d1, v); pos.push(v.x, y1, v.z); uv.push(s / track.P, 1);
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}
// Spectators: painted cut-outs of Julian's four crowd characters (assets/crowd_atlas.png), drawn as instanced
// sprites that turn to face the camera. Their off-white clothes take a per-person colour through crowd_mask.png.
// Falls back to the old peg figures if the pictures fail to load.
let crowdTex = null;
let groundTex = null;
export function preloadGround() {
  if (groundTex) return Promise.resolve(true);
  const ld = new THREE.TextureLoader(), base = new URL('../assets/', import.meta.url).href;
  return Promise.all(['tex_dirt.jpg', 'tex_grass.jpg'].map((f) => ld.loadAsync(base + f))).then(([d, g]) => { groundTex = { dirt: d, grass: g }; return true; }).catch(() => false);
}
// Julian's painted ground: the dirt is neutral grey so each arena tints it with its own sand colour
function paintedGround(kind, col, rx, ry) {
  if (!groundTex) return null;
  const t = groundTex[kind].clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(rx, ry); t.needsUpdate = true;
  const c = new THREE.Color(col); if (kind === 'dirt') c.multiplyScalar(1.5);
  return new THREE.MeshLambertMaterial({ map: t, color: c });
}
export function preloadCrowd() {
  if (crowdTex) return Promise.resolve(true);
  const ld = new THREE.TextureLoader(), base = new URL('../assets/', import.meta.url).href;
  return Promise.all(['crowd_atlas.png', 'crowd_mask.png'].map((f) => ld.loadAsync(base + f))).then(([a, m]) => {
    a.colorSpace = THREE.SRGBColorSpace; a.generateMipmaps = true; a.minFilter = THREE.LinearMipmapLinearFilter; m.minFilter = THREE.LinearMipmapLinearFilter;
    crowdTex = { atlas: a, mask: m }; return true;
  }).catch(() => false);
}
// frame: [height in metres, bob] for man, woman, child, seated old man
const CROWD_FRAMES = [[1.38, 1], [1.34, 0.7], [1.0, 1.3], [1.05, 0.25]];
function addCrowdSprites(root, track, o, spots) {
  const n = spots.length, geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setIndex([0, 1, 2, 0, 2, 3]); geo.instanceCount = n;
  const at = new Float32Array(n * 3), inf = new Float32Array(n * 4), tint = new Float32Array(n * 3), p = new THREE.Vector3(), col = new THREE.Color();
  spots.forEach(([s, d, y], i) => {
    track.pos(s, d, p);
    const r = Math.random(), f = r < 0.36 ? 0 : r < 0.68 ? 1 : r < 0.86 ? 2 : 3, k = 0.92 + Math.random() * 0.2;
    at.set([p.x, y - 0.04, p.z], i * 3); inf.set([f, CROWD_FRAMES[f][0] * k, Math.random() * 6.283, CROWD_FRAMES[f][1]], i * 4);
    col.set(o.cols[(Math.random() * o.cols.length) | 0]); tint.set([col.r, col.g, col.b], i * 3);
  });
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 3)); geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(inf, 4)); geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tint, 3));
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), U = { uAtlas: { value: crowdTex.atlas }, uMask: { value: crowdTex.mask }, uTime: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec3 aAt; attribute vec4 aInfo; attribute vec3 aTint; uniform float uTime; varying vec2 vCUv; varying vec3 vCTint;\n' + sh.vertexShader
      .replace('#include <project_vertex>', `
      vec4 mvPosition = viewMatrix * vec4(aAt, 1.0);
      vec3 upV = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), rightV = normalize(cross(upV, vec3(0.0, 0.0, 1.0)));
      float bob = abs(sin(uTime * 3.2 + aInfo.z)) * 0.07 * aInfo.w;
      mvPosition.xyz += rightV * position.x * aInfo.y * 0.5 + upV * (position.y * aInfo.y + bob);
      gl_Position = projectionMatrix * mvPosition;
      vCUv = vec2((uv.x + aInfo.x) * 0.25, uv.y); vCTint = aTint;`);
    sh.fragmentShader = 'uniform sampler2D uAtlas; uniform sampler2D uMask; varying vec2 vCUv; varying vec3 vCTint;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `
      vec4 ct = texture2D(uAtlas, vCUv); if (ct.a < 0.5) discard;
      float cm = texture2D(uMask, vCUv).r, cl = dot(ct.rgb, vec3(0.3, 0.6, 0.1));
      diffuseColor.rgb = mix(ct.rgb, vCTint * cl * 1.15, cm) * 1.15;`);
  };
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.userData.noMerge = true;
  m.onBeforeRender = () => { U.uTime.value = performance.now() / 1000; };
  root.add(m); root.userData.crowd = (root.userData.crowd || []).concat([m]);
}
function addCrowd(root, track, o) {
  const spots = [];
  for (let r = 0; r < o.rows; r++) for (let s = 0; s < track.P; s += 1.1) {
    if (o.segs && (s < o.segs[0] || s > o.segs[1])) continue;
    if (Math.random() > o.density) continue;
    spots.push([s + Math.random() * 0.4, o.d0 + r * o.step + Math.random() * 0.3, (o.base || 0) + r * o.rise]);
  }
  if (crowdTex) return addCrowdSprites(root, track, o, spots);
  const { body, head } = M.crowdGeometry();
  const n = spots.length;
  const mb = new THREE.InstancedMesh(body, new THREE.MeshLambertMaterial(), n), mh = new THREE.InstancedMesh(head, new THREE.MeshLambertMaterial(), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), col = new THREE.Color();
  const skins = ['#f2c48d', '#d9a066', '#b97a47', '#8d5a33', '#ffdbb8'];
  spots.forEach(([s, d, y], i) => {
    track.pos(s, d, p); p.y = y; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), track.heading(s) - Math.PI / 2);
    const k = 0.9 + Math.random() * 0.25; sc.set(k, k, k);
    m4.compose(p, q, sc); mb.setMatrixAt(i, m4); mh.setMatrixAt(i, m4);
    mb.setColorAt(i, col.set(o.cols[(Math.random() * o.cols.length) | 0])); mh.setColorAt(i, col.set(skins[(Math.random() * skins.length) | 0]));
  });
  mb.userData.noMerge = mh.userData.noMerge = true;
  root.add(mb, mh);
  root.userData.crowd = (root.userData.crowd || []).concat([mb, mh]);
}
function villagePost() { const g = new THREE.Group(); g.add(M.mesh(new THREE.CylinderGeometry(1.2, 1.4, 1.0, 10), '#8a8478', 0, 0.5, 0)); g.add(M.mesh(new THREE.CylinderGeometry(0.25, 0.3, 3.5, 8), '#7a5230', 0, 2.2, 0)); g.add(M.mesh(new THREE.SphereGeometry(0.4, 8, 6), '#c43c2c', 0, 4.1, 0)); return g; }
function statue() { const g = new THREE.Group(); g.add(M.mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), '#d8cbb0', 0, 0.7, 0)); g.add(M.mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.2, 8), '#e8dcc4', 0, 2.5, 0)); g.add(M.mesh(new THREE.SphereGeometry(0.35, 8, 6), '#e8dcc4', 0, 3.9, 0)); return g; }
function cottage() { const g = new THREE.Group(); g.add(M.mesh(new THREE.BoxGeometry(8, 4.5, 6), '#efe2c4', 0, 2.25, 0)); const roof = M.mesh(new THREE.ConeGeometry(6.2, 3, 4), '#c4583a', 0, 6, 0); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.75); g.add(roof); g.add(M.mesh(new THREE.BoxGeometry(1.4, 2.4, 0.2), '#6b4423', 0, 1.2, 3.05)); return g; }
function sailShip() { const g = new THREE.Group(); g.add(M.mesh(new THREE.BoxGeometry(14, 2, 4), '#6b4423', 0, 1, 0)); g.add(M.mesh(new THREE.CylinderGeometry(0.2, 0.2, 10, 6), '#5a3a24', 0, 6, 0)); g.add(M.mesh(new THREE.BoxGeometry(0.2, 6, 7), '#f4efe6', 0.3, 7, 0)); return g; }
function palace() { const g = new THREE.Group(); g.add(M.mesh(new THREE.BoxGeometry(36, 16, 20), '#efe6d2', 0, 8, 0)); g.add(M.mesh(new THREE.BoxGeometry(38, 2, 22), '#c4583a', 0, 17, 0)); for (let i = -4; i <= 4; i++) g.add(M.mesh(new THREE.BoxGeometry(1.4, 12, 1.4), '#ffffff', i * 4, 6, 10.5)); return g; }
