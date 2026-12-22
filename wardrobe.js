// The hub wardrobe: every purchase in the whole app happens here (games have no shops).
// Tabs: Outfits, Hats, Extras (accessories + titles), Lightsaber, Jedi gear, Boat, Stable.
const C = () => window.HUB_CATALOG;
const GEM = '<img class="gem" src="art/gem.png" alt="" width="18" height="18">';
const LOCK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>';
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- avatar params from the wardrobe ----------
export function avatarLook() {
  const w = Hub.wardrobe().avatar || {}, old = Hub.avatar() || {};
  const look = {
    outfit: w.outfit || ({ default: 'outfit:everyday', jedi: 'outfit:jedi_robe', greek: 'outfit:sailor', explorer: 'outfit:explorer', roman: 'outfit:charioteer' }[old.outfit]) || 'outfit:everyday',
    hat: w.hat || (old.hat ? 'hat:' + old.hat : 'hat:none'),
    outfitColor: w.outfitColor || old.outfitColor || '#ffffff',
    hatColor: w.hatColor || old.hatColor || '#ffffff',
    acc: Object.assign({}, w.acc),
    title: w.title || null
  };
  if (!Hub.has(look.outfit)) look.outfit = 'outfit:everyday';
  if (!Hub.has(look.hat)) look.hat = 'hat:none';
  Object.keys(look.acc).forEach((k) => { if (look.acc[k] && !Hub.has('acc:' + accId(k))) look.acc[k] = false; });
  return look;
}
const accId = (slot) => ({ saber: 'saber', cape: 'faction_cape', palette: 'scribe_palette', glasses: 'sunglasses' }[slot]);
export function avatarParams(look) {
  look = look || avatarLook();
  const o = C().outfits.find((x) => x.id === look.outfit) || C().outfits[0];
  const h = C().hats.find((x) => x.id === look.hat) || C().hats[0];
  const rome = Hub.progress('rome');
  return {
    outfit: o.body,
    outfitColor: o.fixedColor ? o.tint : (look.outfitColor !== '#ffffff' ? look.outfitColor : (o.tint || '#ffffff')),
    hat: h.model, hatColor: h.id === 'hat:cap' ? '#ffffff' : look.hatColor,
    acc: { glasses: !!(look.acc && look.acc.glasses && Hub.has('acc:sunglasses')) },
    saber: Hub.saber(),
    capeColor: rome.factionColor || Hub.stable().paint || '#c43c2c'
  };
}

// ---------- 2D previews (placeholder art until Julian's images arrive) ----------
function bladeFill(b) { return b === 'rainbow' ? 'url(#rb)' : b; }

// 3D lightsaber preview (saber3d.js builds every part in the catalog; the SVG only knows the first few)
let sab3 = null, sabReq = 0;
async function saber3dPreview(host, params) {
  const req = ++sabReq;
  try {
    const [THREE, mod] = await Promise.all([import('./vendor/three.module.min.js'), import('./saber3d.js')]);
    const g = await mod.buildSaber(params, { lit: true });
    if (req !== sabReq || !host.isConnected) return;
    if (!sab3) {
      const cv = document.createElement('canvas'); cv.width = 600; cv.height = 900;
      const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.outputColorSpace = THREE.SRGBColorSpace;
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x445066, 1.6)); const k = new THREE.DirectionalLight(0xffffff, 2); k.position.set(2, 3, 4); sc.add(k);
      const cam = new THREE.OrthographicCamera(-0.2, 0.2, 0.3, -0.3, 0.1, 10); cam.position.set(0, 0, 3); cam.lookAt(0, 0, 0);
      sab3 = { cv, r, sc, cam, holder: null };
    }
    if (sab3.holder) sab3.sc.remove(sab3.holder);
    // upright, tilted a little; frame the hilt plus the bottom of the blade so the parts are big
    const holder = new THREE.Group(); g.rotation.y = 0.5; g.rotation.z = -0.12; holder.add(g); sab3.sc.add(holder); sab3.holder = holder;
    holder.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(g.getObjectByName('Hilt') || g);
    const lo = hb.min.y - 0.02, hi = hb.max.y + 0.22, h = hi - lo, half = h / 2;
    sab3.cam.top = (lo + hi) / 2 + half; sab3.cam.bottom = (lo + hi) / 2 - half; sab3.cam.left = -half * 600 / 900; sab3.cam.right = half * 600 / 900; sab3.cam.updateProjectionMatrix();
    sab3.r.render(sab3.sc, sab3.cam);
    sab3.cv.style.cssText = 'height:100%;max-height:640px;width:auto;display:block;margin:0 auto';
    host.innerHTML = ''; host.appendChild(sab3.cv);
  } catch (e) { /* keep the SVG drawing */ }
}

// 3D Stable preview: the real chariot and horses from the chariot game, in front of the painted stable yard.
let st3 = null, stReq = 0, stFeature = null;
// Portraits of each market horse for the shop tiles, drawn once from the real 3D model in its own coat.
const horseThumb = {}; let thumbsJob = null;
function horseThumbs(ids) {
  if (thumbsJob) return thumbsJob;
  return (thumbsJob = (async () => {
    const [THREE, G, D] = await Promise.all([import('./vendor/three.module.min.js'), import('./games/rome/js/glbmodels.js'), import('./games/rome/js/data.js')]);
    const cv = document.createElement('canvas'); cv.width = 360; cv.height = 300;
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4e0, 0x8a6a48, 1.6)); const k = new THREE.DirectionalLight(0xfff0d8, 2.2); k.position.set(4, 6, 5); sc.add(k);
    const cam = new THREE.PerspectiveCamera(22, 360 / 300, 0.1, 40); cam.position.set(4.6, 1.9, -3.4); cam.lookAt(0, 1.12, -0.1);
    for (const id of ids) {
      const g = new THREE.Group(), list = id === 'starter_pair' ? ['starter_b', 'starter_a'] : [id];
      for (let i = 0; i < list.length; i++) { if (!D.HORSES[list[i]]) continue; const h = await G.buildHorseGLB(D.HORSES[list[i]], {}); h.rotation.y = Math.PI; h.position.set(i * 0.75 - (list.length - 1) * 0.3, 0, i * 0.2); g.add(h); }
      if (!g.children.length) continue;
      sc.add(g); r.render(sc, cam); await new Promise((res) => requestAnimationFrame(res)); r.render(sc, cam);   // second pass once textures are up
      horseThumb[id] = cv.toDataURL('image/png'); sc.remove(g);
    }
    r.dispose();
  })().catch((e) => { console.warn('[hub] horse portraits', e); }));
}

async function stable3dPreview(host, st) {
  const req = ++stReq;
  try {
    const [THREE, G, D] = await Promise.all([import('./vendor/three.module.min.js'), import('./games/rome/js/glbmodels.js'), import('./games/rome/js/data.js')]);
    const col = { red: '#c43c2c', blue: '#2f6fb0', green: '#2f8f4e', white: '#f4efe6', gold: '#e8c04a', purple: '#7b4bc4' };
    // the two best horses Avi owns pull the chariot (the starter pair until he buys others)
    const sum = (id) => D.HORSES[id].spd + D.HORSES[id].sta + D.HORSES[id].han;
    // the team Avi picked in the game if he has one, else his two best; a horse he taps in the shop steps to the front
    const picked = ((Hub.progress('rome') || {}).teamBiga || []).filter((h) => D.HORSES[h]);
    let ids = (picked.length === 2 ? picked : (st.horses || []).filter((h) => D.HORSES[h]).sort((a, b) => sum(b) - sum(a))).concat(['starter_a', 'starter_b']).slice(0, 2);
    if (stFeature === 'starter_pair') ids = ['starter_a', 'starter_b'];
    else if (stFeature && D.HORSES[stFeature]) ids = [stFeature, ids.find((h) => h !== stFeature) || 'starter_a'].reverse();
    const g = await G.buildShowTeam({ team: ids.map((id) => D.HORSES[id]), level: st.chariotLevel || 1, paint: st.paint, emblem: st.emblem, plume: col[st.plume], blanket: col[st.blanket] });
    if (req !== stReq || !host.isConnected) return;
    if (!st3) {
      const cv = document.createElement('canvas'); cv.width = 900; cv.height = 900;
      const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.outputColorSpace = THREE.SRGBColorSpace;
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff4e0, 0x8a6a48, 1.5)); const k = new THREE.DirectionalLight(0xfff0d8, 2.2); k.position.set(4, 6, 5); sc.add(k);
      const cam = new THREE.PerspectiveCamera(29, 1, 0.1, 60); cam.position.set(8.6, 2.7, 6.6); cam.lookAt(0, 1.15, 2.15);
      // soft contact shadows: one blob under the horses and one under the chariot, fading out at the edges
      const sc2 = document.createElement('canvas'); sc2.width = sc2.height = 128; const sx = sc2.getContext('2d');
      const gr = sx.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(40,24,10,0.5)'); gr.addColorStop(0.55, 'rgba(40,24,10,0.22)'); gr.addColorStop(1, 'rgba(40,24,10,0)');
      sx.fillStyle = gr; sx.fillRect(0, 0, 128, 128);
      const shMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc2), transparent: true, depthWrite: false });
      for (const [x, z, w, l] of [[0, 3.0, 1.9, 3.1], [0, 0.1, 2.3, 2.3]]) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shMat); sh.rotation.x = -Math.PI / 2; sh.scale.set(w, l, 1); sh.position.set(x + 0.25, 0.01, z); sc.add(sh); }
      st3 = { cv, r, sc, cam, holder: null, raf: 0 };
      cv.style.cssText = 'width:100%;max-width:640px;aspect-ratio:1;display:block;margin:0 auto;border-radius:16px;background:url(games/rome/assets/stable_yard.jpg) center/cover';
    }
    if (st3.holder) st3.sc.remove(st3.holder);
    st3.sc.add(g); st3.holder = g;
    host.innerHTML = ''; host.appendChild(st3.cv);
    cancelAnimationFrame(st3.raf); let last = performance.now();
    const loop = (now) => {
      if (!st3.cv.isConnected || st3.holder !== g) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      (g.userData.horses || []).forEach((h) => { if (h.tick) h.tick(dt, 0); else if (h.userData.tick) h.userData.tick(dt, 0); });
      st3.r.render(st3.sc, st3.cam); st3.raf = requestAnimationFrame(loop);
    };
    loop(last);
  } catch (e) { console.warn('[hub] stable preview', e); /* keep the drawing */ }
}

export function saberSVG(sab) {
  const cat = C().saber, s = Object.assign({ emitter: 'classic_ring', switch: 'single_button', grip: 'ribbed_rubber', pommel: 'round_cap', accents: 'none', metal: 'silver', blade: 'blue' }, sab || {});
  const metal = (cat.metals.find((m) => m[0] === s.metal) || cat.metals[0])[2];
  const blade = (cat.blades.find((b) => b[0] === s.blade) || cat.blades[0])[2];
  const grip = { ribbed_rubber: '#2a2a30', wrapped_leather: '#6b4423', carved_wood: '#9a6a35', ridged_metal: metal }[s.grip] || '#2a2a30';
  const ribs = s.grip === 'ribbed_rubber' || s.grip === 'ridged_metal' ? [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${118 + i * 14}" y="148" width="6" height="44" fill="#000" opacity=".25"/>`).join('') : s.grip === 'wrapped_leather' ? [0, 1, 2, 3, 4].map((i) => `<path d="M${116 + i * 18} 192 l14 -44" stroke="#3d2614" stroke-width="4"/>`).join('') : '';
  const emitter = { classic_ring: `<rect x="290" y="140" width="40" height="60" rx="6" fill="${metal}"/>`, flared_shroud: `<path d="M290 146 L338 128 L338 212 L290 194z" fill="${metal}"/>`, curved_claw: `<path d="M290 144 L330 132 Q346 170 330 208 L290 196z" fill="${metal}"/><path d="M332 132 q14 -6 8 -16" stroke="${metal}" stroke-width="8" fill="none"/>`, vented_emitter: `<rect x="290" y="138" width="44" height="64" rx="4" fill="${metal}"/><rect x="298" y="146" width="6" height="48" fill="#222"/><rect x="312" y="146" width="6" height="48" fill="#222"/>` }[s.emitter] || '';
  const sw = { single_button: `<circle cx="250" cy="146" r="9" fill="#ff4d4d"/>`, double_slider: `<rect x="232" y="138" width="14" height="10" rx="3" fill="#ffcf4d"/><rect x="256" y="138" width="14" height="10" rx="3" fill="#4dd2ff"/>`, glowing_dial: `<circle cx="250" cy="146" r="11" fill="#9b6bff"/><circle cx="250" cy="146" r="5" fill="#e6dcff"/>` }[s.switch] || '';
  const pommel = { round_cap: `<circle cx="96" cy="170" r="26" fill="${metal}"/>`, spike: `<path d="M110 146 L60 170 L110 194z" fill="${metal}"/>`, ring: `<circle cx="88" cy="170" r="22" fill="none" stroke="${metal}" stroke-width="10"/>`, flat_disc: `<rect x="92" y="138" width="18" height="64" rx="5" fill="${metal}"/>`, tiny_droid_head: `<circle cx="94" cy="170" r="26" fill="#f2f2f2"/><circle cx="90" cy="162" r="7" fill="#2f6fb0"/><rect x="74" y="172" width="40" height="6" fill="${metal}"/>` }[s.pommel] || '';
  const acc = { none: '', gold_bands: `<rect x="212" y="142" width="8" height="56" fill="#e8c04a"/><rect x="276" y="142" width="8" height="56" fill="#e8c04a"/>`, belt_clip: `<rect x="160" y="196" width="36" height="14" rx="4" fill="${metal}"/>`, glowing_stripes: `<rect x="212" y="166" width="72" height="6" fill="${blade === 'rainbow' ? '#fff' : blade}"/>`, dangling_charm: `<path d="M120 194 q-4 30 6 40" stroke="#e8c04a" stroke-width="3" fill="none"/><circle cx="126" cy="240" r="9" fill="#ff6bd5"/>` }[s.accents] || '';
  const dots = s.blade === 'polka_dot' ? [0, 1, 2, 3, 4, 5, 6].map((i) => `<circle cx="${380 + i * 80}" cy="${160 + (i % 2) * 20}" r="8" fill="#fff"/>`).join('') : '';
  const kazoo = s.blade === 'kazoo' ? `<path d="M340 150 L900 160 L900 180 L340 190z" fill="${blade}"/><circle cx="905" cy="170" r="18" fill="#e8c04a"/>` : `<rect x="338" y="152" width="560" height="36" rx="18" fill="${bladeFill(blade)}" opacity=".35"/><rect x="338" y="160" width="556" height="20" rx="10" fill="${bladeFill(blade)}"/><rect x="338" y="165" width="552" height="10" rx="5" fill="#fff" opacity=".8"/>`;
  return `<svg viewBox="40 60 900 220" width="100%" role="img" aria-label="Lightsaber preview"><defs><linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#ff3b3b"/><stop offset=".25" stop-color="#ffe14d"/><stop offset=".5" stop-color="#3dff6e"/><stop offset=".75" stop-color="#3fa9ff"/><stop offset="1" stop-color="#b36bff"/></linearGradient></defs>
    ${kazoo}${dots}<rect x="106" y="146" width="100" height="48" rx="8" fill="${grip}"/>${ribs}<rect x="204" y="138" width="88" height="64" rx="8" fill="${metal}"/>${emitter}${sw}${pommel}${acc}</svg>`;
}
export function boatSVG(b) {
  const hullCol = { rowboat: '#8a5a2b', fishing: '#6b4423', bireme: '#4a2f1a', trireme: '#3a2414' }[b.hull] || '#8a5a2b';
  const len = { rowboat: 300, fishing: 380, bireme: 460, trireme: 520 }[b.hull] || 300;
  const x0 = 300 - len / 2, x1 = 300 + len / 2;
  const oars = { rowboat: 2, fishing: 0, bireme: 8, trireme: 12 }[b.hull] || 0;
  const pattern = { plain: '', waves: '<path d="M250 150 q15 -10 30 0 t30 0 t30 0" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/><path d="M250 180 q15 -10 30 0 t30 0 t30 0" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/>', greek_key: '<path d="M250 200 h20 v-14 h-10 v7 h14 v7 h20 v-14 h-10 v7 h14 v7 h20" stroke="#fff" stroke-width="4" fill="none"/>', owl_eyes: '<circle cx="280" cy="150" r="16" fill="#fff"/><circle cx="330" cy="150" r="16" fill="#fff"/><circle cx="280" cy="150" r="7" fill="#1c1c1c"/><circle cx="330" cy="150" r="7" fill="#1c1c1c"/>', stars: '<path d="M285 130 l5 12 13 1 -10 8 3 13 -11 -7 -11 7 3 -13 -10 -8 13 -1z" fill="#ffe14d"/><path d="M330 175 l4 9 10 1 -8 6 2 10 -8 -5 -8 5 2 -10 -8 -6 10 -1z" fill="#ffe14d"/>', stripes: '<rect x="250" y="125" width="110" height="14" fill="#fff" opacity=".85"/><rect x="250" y="165" width="110" height="14" fill="#fff" opacity=".85"/><rect x="250" y="205" width="110" height="10" fill="#fff" opacity=".85"/>' }[b.sailPattern] || '';
  const fig = { owl: '🦉', dolphin: 'D', pegasus: 'P', golden_ram: 'R', rubber_duck: 'Q', grumpy_goat: 'G', snail: 'S', hydra_shades: 'H' }[b.figurehead] || '';
  const figCol = { owl: '#a8763a', dolphin: '#6fa8c9', pegasus: '#f4efe6', golden_ram: '#e8c04a', rubber_duck: '#ffd23f', grumpy_goat: '#c9b38a', snail: '#c27a4a', hydra_shades: '#4f9a3a' }[b.figurehead] || '#a8763a';
  const flagMark = { meander: '<path d="M318 64 h8 v-6 h-5 v3 h7 v3 h8" stroke="#fff" stroke-width="2" fill="none"/>', wave: '<path d="M316 62 q6 -6 12 0 t12 0" stroke="#fff" stroke-width="3" fill="none"/>', sun: '<circle cx="330" cy="62" r="7" fill="#ffe14d"/>', trident: '<path d="M330 54 v16 M324 56 v6 h12 v-6" stroke="#ffe14d" stroke-width="2.5" fill="none"/>', owl: '<circle cx="326" cy="62" r="4" fill="#fff"/><circle cx="335" cy="62" r="4" fill="#fff"/>', laurel: '<path d="M322 68 q2 -12 8 -14 M338 68 q-2 -12 -8 -14" stroke="#a8e6a1" stroke-width="3" fill="none"/>' }[b.flag] || '';
  const oarLines = Array.from({ length: oars }, (_, i) => { const x = x0 + 60 + i * ((len - 120) / Math.max(1, oars - 1)); return `<path d="M${x} 262 l-24 50" stroke="#c9a46a" stroke-width="5"/>`; }).join('');
  return `<svg viewBox="0 0 600 360" width="100%" role="img" aria-label="Boat preview">
    <rect width="600" height="360" fill="#8fd3e8"/><rect y="290" width="600" height="70" fill="#1f6f9a"/>
    <rect x="296" y="50" width="8" height="215" fill="#5a3a22"/>
    <path d="M304 52 h44 v24 h-44z" fill="#c43c2c"/>${flagMark}
    <path d="M240 110 h130 q12 60 0 120 h-130 q-12 -60 0 -120z" fill="${b.sailColor}" stroke="#00000022" stroke-width="2"/>${pattern}
    ${oarLines}<path d="M${x0} 250 h${len} l-30 50 h-${len - 60}z" fill="${hullCol}"/><rect x="${x0}" y="246" width="${len}" height="10" fill="#c9a46a"/>
    <circle cx="${x1 + 8}" cy="236" r="26" fill="${figCol}" stroke="#3a2414" stroke-width="3"/><text x="${x1 + 8}" y="245" text-anchor="middle" font-size="24" font-family="Space Grotesk, sans-serif" fill="#3a2414">${fig === '🦉' ? 'O' : fig}</text>
    <text x="20" y="345" font-size="13" fill="#ffffffcc" font-family="Inter, sans-serif">Placeholder drawing: Julian's boat art goes here</text></svg>`;
}
export function stableSVG(st) {
  const plume = { none: null, red: '#c43c2c', blue: '#2f6fb0', green: '#2f8f4e', white: '#f4efe6', gold: '#e8c04a', purple: '#7b4bc4' };
  const em = { none: '', eagle: 'E', lion: 'L', dolphin: 'D', sun: 'S', owl: 'O', wolf: 'W' }[st.emblem] || '';
  const p = plume[st.plume], bl = plume[st.blanket];
  return `<svg viewBox="0 0 600 360" width="100%" role="img" aria-label="Chariot preview">
    <rect width="600" height="360" fill="#f3d9a4"/><rect y="280" width="600" height="80" fill="#e0b878"/>
    <ellipse cx="180" cy="200" rx="110" ry="46" fill="#8a5a2b"/><rect x="250" y="150" width="34" height="30" rx="10" fill="#8a5a2b"/><path d="M280 150 l40 -40 l16 10 l-30 46z" fill="#8a5a2b"/>
    ${[100, 140, 220, 260].map((x) => `<rect x="${x}" y="230" width="16" height="60" rx="6" fill="#6b4423"/>`).join('')}
    ${bl ? `<path d="M120 170 h120 v50 h-120z" fill="${bl}" opacity=".9"/>` : ''}${p ? `<path d="M318 108 q10 -40 30 -50 q-6 30 -14 56z" fill="${p}"/>` : ''}
    <path d="M330 140 h200 v100 h-200z" fill="${st.paint}" stroke="#3a2414" stroke-width="4"/><circle cx="430" cy="270" r="42" fill="none" stroke="#3a2414" stroke-width="10"/>
    ${em ? `<image href="games/rome/assets/emblems/${st.emblem}.webp" x="394" y="149" width="72" height="72"/>` : ''}
    <text x="350" y="130" font-size="22" font-family="Space Grotesk, sans-serif" fill="#3a2414">Level ${st.chariotLevel}</text>
    <text x="20" y="345" font-size="13" fill="#3a2414aa" font-family="Inter, sans-serif">Placeholder drawing: race models come with the chariot game</text></svg>`;
}
// Tibbo and Hex with their accessory: the game's own busts and accessory art (placed as in games/jedi/js/art.js ACCESSORIES)
const SIDEKICK_ACC = {
  party_hat: [1, { tibbo: [0.55, 0.33, 0.24, 'b', -10], hex: [0.38, 0.33, 0.22, 'b', 8] }, 240 / 407],
  bow_tie: [2, { tibbo: [0.5, 0.76, 0.3, 'c'], hex: [0.45, 0.74, 0.28, 'c'] }, 289 / 171],
  propeller: [4, { tibbo: [0.5, 0.36, 0.43, 'b'], hex: [0.45, 0.37, 0.46, 'b'] }, 309 / 286],
  chef_hat: [5, { tibbo: [0.5, 0.35, 0.38, 'b'], hex: [0.45, 0.34, 0.44, 'b'] }, 350 / 347],
  tiny_cape: [6, { tibbo: [0.5, 0.88, 0.95, 'c'], hex: [0.45, 0.66, 0.85, 'c'] }, 388 / 304]
};
const JEDI_ART = 'games/jedi/assets/final/';
// sidekicks with painted art of them wearing each accessory (games/jedi/assets/final/jedi_char_<who>_acc_<key>.webp)
const SIDEKICK_DRESSED = { tibbo: 445 / 606, hex: 426 / 632 }; // canvas aspect of each set
const accImg = (key) => SIDEKICK_ACC[key] ? JEDI_ART + 'jedi_prop_sidekickhat' + SIDEKICK_ACC[key][0] + '.webp' : null;
function jediSVG(g) {
  const one = (who, cx, aspect) => {
    const h = 260, w = h * aspect, x = cx - w / 2, y = 40;
    let acc = '';
    const spec = SIDEKICK_ACC[g[who]];
    if (spec && SIDEKICK_DRESSED[who]) {
      const dh = 300, dw = dh * SIDEKICK_DRESSED[who]; // dressed art: one canvas size, bottom-aligned like the plain bust
      return `<image href="${JEDI_ART}jedi_char_${who}_acc_${g[who]}.webp" x="${cx - dw / 2}" y="${y + h - dh}" width="${dw}" height="${dh}"/>`;
    }
    if (spec) {
      const p = spec[1][who], aw = p[2] * w, ah = aw / spec[2];
      const ax = x + p[0] * w - aw / 2, ay = y + p[1] * h - (p[3] === 'b' ? ah : ah / 2);
      acc = `<image href="${accImg(g[who])}" x="${ax}" y="${ay}" width="${aw}" height="${ah}"${p[4] ? ` transform="rotate(${p[4]} ${ax + aw / 2} ${ay + ah / 2})"` : ''}/>`;
    }
    const bust = `<image href="${JEDI_ART}jedi_char_${who}_bust_happy.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    return g[who] === 'tiny_cape' ? acc + bust : bust + acc; // the cape hangs behind
  };
  return `<svg viewBox="0 0 600 360" width="100%" role="img" aria-label="Sidekicks preview"><rect width="600" height="360" fill="#1a1f38"/>${one('tibbo', 170, 251 / 292)}${one('hex', 420, 273 / 311)}
    <text x="170" y="352" text-anchor="middle" fill="#eef0ff" font-size="20" font-family="Space Grotesk, sans-serif">Tibbo</text><text x="420" y="352" text-anchor="middle" fill="#eef0ff" font-size="20" font-family="Space Grotesk, sans-serif">Hex</text></svg>`;
}

// Tile pictures of outfits, hats and saber parts, rendered from the real 3D models by tools/wardrobe-thumbs.
const THUMB = (name) => 'art/wardrobe/' + name.replace(':', '_') + '.webp';

// ---------- the wardrobe controller ----------

// ---------- painted boat (same compositor as Voyage of the Gods: hull + figurehead art, mast/sail/flag in code) ----------
const BOAT_ART = 'games/greece/assets/final/';
const FIG = { owl: 'owl', dolphin: 'dolphin', pegasus: 'pegasus', golden_ram: 'ram', rubber_duck: 'duck', grumpy_goat: 'goat', snail: 'snail', hydra_shades: 'hydra' };
const HULL = { rowboat: { w: 0.66, mast: 2.3, mx: 0.46 }, fishing: { w: 0.78, mast: 2.5, mx: 0.45 }, bireme: { w: 0.92, mast: 2.6, mx: 0.47 }, trireme: { w: 1.0, mast: 2.7, mx: 0.47 } };
const imgCache = {};
function artImg(name) { if (!imgCache[name]) { const im = new Image(); im.src = BOAT_ART + name + '.webp'; imgCache[name] = im; } return imgCache[name]; }
const ready = (im) => im && im.complete && im.naturalWidth > 0;
function boatCanvas(boat, w, opts = {}) {
  boat = boat || {};
  const hullIm = artImg('greece_boat_hull_' + (HULL[boat.hull] ? boat.hull : 'rowboat'));
  const figIm = artImg('greece_boat_figurehead_' + (FIG[boat.figurehead] || 'owl'));
  const H = Math.round(w * 0.8), cv = document.createElement('canvas');
  cv.width = w * 2; cv.height = H * 2; cv.style.width = '100%'; cv.className = 'boat-canvas';
  const draw = () => {
    if (!ready(hullIm)) return;
    const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, w, H);
    const hb = HULL[boat.hull] || HULL.rowboat;
    const hw = w * 0.84 * hb.w, hh = hw * hullIm.naturalHeight / hullIm.naturalWidth;
    const hx = (w * 0.84 - hw) / 2 + w * 0.02, hy = H - hh - 2;
    const mx = hx + hw * hb.mx, mBase = hy + hh * 0.35, mTop = Math.max(4, mBase - hh * hb.mast), mh = mBase - mTop;
    c.strokeStyle = '#4a3020'; c.lineWidth = Math.max(3, w * 0.02); c.lineCap = 'round';
    c.beginPath(); c.moveTo(mx, mBase); c.lineTo(mx, mTop); c.stroke();
    const sw = Math.min(hw * 0.62, mh * 1.05), sTop = mTop + mh * 0.12, sh = mh * 0.62;
    c.lineWidth = Math.max(2, w * 0.012); c.beginPath(); c.moveTo(mx - sw / 2 - 4, sTop); c.lineTo(mx + sw / 2 + 4, sTop); c.stroke();
    c.beginPath(); c.moveTo(mx - sw / 2, sTop); c.lineTo(mx + sw / 2, sTop);
    c.quadraticCurveTo(mx + sw / 2 + sw * 0.1, sTop + sh / 2, mx + sw / 2, sTop + sh); c.lineTo(mx - sw / 2, sTop + sh);
    c.quadraticCurveTo(mx - sw / 2 + sw * 0.1, sTop + sh / 2, mx - sw / 2, sTop); c.closePath();
    c.fillStyle = boat.sailColor || '#f4efe4'; c.fill();
    const pat = sailPattern(c, boat.sailPattern, Math.max(10, sw / 6));
    if (pat) { c.save(); c.clip(); c.fillStyle = pat; c.fillRect(mx - sw, sTop, sw * 2, sh); c.restore(); }
    c.strokeStyle = 'rgba(40,24,12,.8)'; c.lineWidth = Math.max(1.5, w * 0.008); c.stroke();
    const fc = { meander: '#2a7ab0', wave: '#3fa0c0', sun: '#e0a526', trident: '#1f4a7a', owl: '#8a6d4b', laurel: '#4f8a5a' }[boat.flag] || '#2a7ab0';
    if (!opts.plain) { c.fillStyle = fc; c.beginPath(); c.moveTo(mx, mTop); c.quadraticCurveTo(mx + w * 0.07, mTop + w * 0.01, mx + w * 0.13, mTop + w * 0.035); c.lineTo(mx, mTop + w * 0.07); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(40,24,12,.8)'; c.lineWidth = 1; c.stroke(); }
    c.drawImage(hullIm, hx, hy, hw, hh);
    if (!opts.plain && ready(figIm)) {
      const fh = Math.min(hh * 1.25, w * 0.26), fw = fh * figIm.naturalWidth / figIm.naturalHeight;
      const fwC = Math.min(fw, w * 0.3), fhC = fwC * figIm.naturalHeight / figIm.naturalWidth;
      c.drawImage(figIm, hx + hw - fwC * 0.75, hy + hh * 0.45 - fhC, fwC, fhC);
    }
  };
  draw();
  [hullIm, figIm].forEach((im) => { if (!ready(im)) im.addEventListener('load', draw, { once: true }); });
  return { cv, ok: () => !(hullIm.complete && !hullIm.naturalWidth) };
}
  function sailPattern(c, id, s) {
    if (!id || id === 'plain') return null;
    const p = document.createElement('canvas'); p.width = p.height = Math.round(s * 2);
    const q = p.getContext('2d'); q.scale(2 * s / 20, 2 * s / 20);
    q.strokeStyle = q.fillStyle = 'rgba(140,60,30,.85)'; q.lineWidth = 2.2;
    if (id === 'waves') { q.beginPath(); q.moveTo(0, 10); q.quadraticCurveTo(5, 4, 10, 10); q.quadraticCurveTo(15, 16, 20, 10); q.stroke(); }
    else if (id === 'greek_key') { q.beginPath(); q.moveTo(2, 18); q.lineTo(2, 2); q.lineTo(18, 2); q.lineTo(18, 14); q.lineTo(8, 14); q.lineTo(8, 8); q.lineTo(12, 8); q.stroke(); }
    else if (id === 'owl_eyes') { q.beginPath(); q.arc(6, 10, 3.5, 0, 7); q.moveTo(17.5, 10); q.arc(14, 10, 3.5, 0, 7); q.stroke(); }
    else if (id === 'stars') { q.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 2.4 : 6; q.lineTo(10 + Math.cos(a) * r, 10 + Math.sin(a) * r); } q.fill(); }
    else if (id === 'stripes') { q.fillRect(0, 0, 20, 8); }
    else return null;
    const pat = c.createPattern(p, 'repeat');
    if (pat.setTransform && window.DOMMatrix) pat.setTransform(new DOMMatrix().scale(0.5));
    return pat;
  }


export function createWardrobe({ box, tabsBox, preview2d, canvasWrap, gemsEl, msgEl, onAvatarChange }) {
  let tab = 'outfits', look = avatarLook(), armed = null, armTimer = 0;
  const TABS = [['outfits', 'Outfits'], ['hats', 'Hats'], ['extras', 'Extras'], ['saber', 'Lightsaber'], ['jedi', 'Jedi gear'], ['boat', 'Boat'], ['stable', 'Stable']];

  function say(text) { msgEl.textContent = text; clearTimeout(say.t); say.t = setTimeout(() => { msgEl.textContent = ''; }, 3500); }
  function paintGems() { gemsEl.innerHTML = GEM + '<span>' + Hub.gems() + '</span>'; }

  // One tile per item. key = ownership key; equipped = boolean; onEquip = what to do once owned.
  function tile({ key, name, sub, equipped, onEquip, swatch, img, small }) {
    const b = document.createElement('button');
    b.className = 'tile' + (equipped ? ' on' : '');
    const owned = key ? Hub.has(key) : true;
    const price = key ? Hub.priceOf(key) : 0;
    let status;
    if (equipped) status = 'Wearing';
    else if (owned) status = 'Tap to use';
    else if (price != null) status = GEM + ' ' + price;
    else status = LOCK + ' Earn it';
    if (!owned && price == null) b.classList.add('locked');
    if (img) b.classList.add('has-img'); if (small) b.classList.add('img-s');
    b.innerHTML = (img ? `<img class="tile-img" src="${img}" alt="" onerror="this.remove()">` : '') + (swatch ? `<span class="tile-sw" style="background:${swatch}"></span>` : '') + `<b>${esc(name)}</b>` + (sub ? `<small>${esc(sub)}</small>` : '') + `<span class="tile-st">${status}</span>`;
    b.addEventListener('click', () => {
      if (Hub.has(key || '') || !key) { onEquip(); render(); return; }
      if (price == null) { say(Hub.earnInfo(key) ? 'Unlock it: ' + Hub.earnInfo(key) + '.' : 'Keep playing to unlock this!'); return; }
      if (armed !== key) { armed = key; clearTimeout(armTimer); armTimer = setTimeout(() => { armed = null; render(); }, 4000); render(); return; }
      if (Hub.gems() < price) { say('You need ' + (price - Hub.gems()) + ' more Gems. Play a game to earn some!'); armed = null; render(); return; }
      Hub.buy(key); armed = null; say('Bought ' + name + '!'); onEquip(); render();
    });
    if (armed === key && !owned) { b.classList.add('armed'); b.querySelector('.tile-st').innerHTML = 'Buy for ' + GEM + ' ' + price + '? Tap again'; }
    return b;
  }
  function swatches(colors, current, onPick, label) {
    const row = document.createElement('div'); row.className = 'swatches';
    colors.forEach((c) => {
      const b = document.createElement('button'); b.className = 'sw' + (c === current ? ' on' : ''); b.style.background = c; b.setAttribute('aria-label', label + ' ' + c);
      b.addEventListener('click', () => { onPick(c); render(); }); row.appendChild(b);
    });
    return row;
  }
  function section(title, nodes, grid = true) {
    const wrap = document.createElement('div'); wrap.className = 'opt';
    const h = document.createElement('h3'); h.textContent = title; wrap.appendChild(h);
    const g = document.createElement('div'); g.className = grid ? 'tiles' : '';
    nodes.forEach((n) => g.appendChild(n)); wrap.appendChild(g); box.appendChild(wrap);
  }
  function setLook(patch) { look = Object.assign({}, look, patch); Hub.setWardrobe('avatar', look); onAvatarChange(avatarParams(look)); }

  const builders = {
    outfits() {
      section('Outfits', C().outfits.map((o) => tile({ key: o.id, img: THUMB(o.id), name: o.name, sub: o.placeholder ? 'Stand-in look for now' : '', equipped: look.outfit === o.id, onEquip: () => setLook({ outfit: o.id }) })));
      const cur = C().outfits.find((x) => x.id === look.outfit) || {};
      if (!cur.fixedColor) section('Outfit color', [swatches(C().tints, look.outfitColor, (c) => setLook({ outfitColor: c }), 'Outfit color')], false);
    },
    hats() {
      section('Hats', C().hats.map((h) => tile({ key: h.id, img: THUMB(h.id), name: h.name, sub: h.placeholder ? 'Stand-in look for now' : '', equipped: look.hat === h.id, onEquip: () => setLook({ hat: h.id }) })));
      if (look.hat !== 'hat:cap') section('Hat color', [swatches(C().tints.slice(0, 6), look.hatColor, (c) => setLook({ hatColor: c }), 'Hat color')], false);
    },
    extras() {
      // 'Wear with any outfit' accessories removed (Julian, Dec 10: they looked bad on every outfit)
      // Sunglasses: the one wear-with-anything item Julian asked for (Dec 18), fitted to Avi's face
      section('Glasses', [tile({ name: 'No glasses', img: THUMB('hat:none'), equipped: !look.acc.glasses, onEquip: () => setLook({ acc: Object.assign({}, look.acc, { glasses: false }) }) }),
        tile({ key: 'acc:sunglasses', img: THUMB('acc:sunglasses'), name: 'Sunglasses', equipped: !!look.acc.glasses, onEquip: () => setLook({ acc: Object.assign({}, look.acc, { glasses: true }) }) })]);
      section('Title on your badge', [tile({ name: 'No title', equipped: !look.title, onEquip: () => setLook({ title: null }) })].concat(C().titles.map((t) => tile({ key: t.id, name: t.name, equipped: look.title === t.id, onEquip: () => setLook({ title: t.id }) }))));
    },
    saber() {
      const cat = C().saber, sab = Object.assign({ emitter: 'classic_ring', switch: 'single_button', grip: 'ribbed_rubber', pommel: 'round_cap', accents: 'none', metal: 'silver', blade: 'blue' }, Hub.saber() || {});
      if (!Hub.saber()) { const p = document.createElement('p'); p.className = 'muted note'; p.textContent = "You'll build your first saber in Jedi Trials. You can shop for parts and blades now."; box.appendChild(p); }
      const setS = (patch) => { if (Hub.saber()) Hub.setSaber(patch); else Hub.setWardrobe('saberDraft', patch); if (look.acc.saber) onAvatarChange(avatarParams(look)); };
      const cur = Object.assign({}, sab, Hub.saber() ? {} : (Hub.wardrobe().saberDraft || {}));
      section('Blade color', cat.blades.map((b) => tile({ key: 'blade:' + b[0], name: b[1], swatch: b[2] === 'rainbow' ? 'linear-gradient(90deg,#ff3b3b,#ffe14d,#3dff6e,#3fa9ff,#b36bff)' : b[2], equipped: cur.blade === b[0], onEquip: () => setS({ blade: b[0] }) })));
      Object.keys(cat.slots).forEach((slot) => section(cat.slotNames[slot], cat.slots[slot].map((r) => tile({ key: 'saber:' + slot + ':' + r[0], img: r[0] === 'none' ? undefined : THUMB('saber_' + slot + '_' + r[0]), small: true, name: r[1], equipped: cur[slot] === r[0], onEquip: () => setS({ [slot]: r[0] }) }))));
      section('Metal', cat.metals.map((mt) => tile({ key: 'metal:' + mt[0], name: mt[1], swatch: mt[2], equipped: cur.metal === mt[0], onEquip: () => setS({ metal: mt[0] }) })));
      preview2d.innerHTML = saberSVG(cur); saber3dPreview(preview2d, cur); // 3D replaces the drawing once loaded (it knows every part)
    },
    jedi() {
      const g = Hub.jediGear(), c = C().jediGear;
      section('Robes for your Jedi Trials hero', c.robes.map((r) => tile({ key: 'robe:' + r[0], img: 'art/robes/' + r[0] + '.png', name: r[1], sub: r[2] === 'light' ? 'Light side' : 'Dark side', equipped: g[r[2] === 'light' ? 'robeLight' : 'robeDark'] === r[0], onEquip: () => Hub.setWardrobe('jedi', { [r[2] === 'light' ? 'robeLight' : 'robeDark']: r[0] }) })));
      ['tibbo', 'hex'].forEach((who) => section((who === 'tibbo' ? 'Tibbo' : 'Hex') + "'s accessory", [tile({ name: 'Nothing', equipped: !g[who], onEquip: () => Hub.setWardrobe('jedi', { [who]: null }) })].concat(c.sidekick.map((a) => tile({ key: 'sidekick:' + a[0], name: a[1], sub: 'One purchase works for both', img: accImg(a[0]), equipped: g[who] === a[0], onEquip: () => Hub.setWardrobe('jedi', { [who]: a[0] }) })))));
      const jg = Hub.jediGear(), bust = (id, label) => `<figure><img src="art/robes/${id || 'robe_light_1'}.png" alt=""><figcaption>${label}</figcaption></figure>`;
      preview2d.innerHTML = `<div class="jedi-prev"><div class="busts">${bust(jg.robeLight, 'Light side')}${bust(jg.robeDark || 'robe_dark_1', 'Dark side')}</div>${jediSVG(jg)}</div>`;
    },
    boat() {
      const b = Hub.boat(), c = C().boat;
      // Whole boats only (Julian, Dec 10): no figurehead, sail or flag choices.
      section('Your boat', c.hull.map((r) => tile({ key: 'boat:hull:' + r[0], img: BOAT_ART + 'greece_boat_' + r[0] + '.webp', name: r[1], equipped: b.hull === r[0], onEquip: () => Hub.setWardrobe('boat', { hull: r[0] }) })));
      const hull = Hub.boat().hull;
      preview2d.innerHTML = '<div class="boat-scene"></div>';
      const scene = preview2d.firstChild;
      const whole = new Image(); whole.className = 'boat-whole'; whole.alt = '';
      whole.onload = () => { if (scene.isConnected) { scene.innerHTML = ''; scene.appendChild(whole); } };
      whole.src = BOAT_ART + 'greece_boat_' + hull + '.webp'; // Julian's whole-boat picture, once it exists
      const bc = boatCanvas({ hull, sailColor: '#f4efe4', sailPattern: 'plain' }, 360, { plain: true });
      scene.appendChild(bc.cv);
      setTimeout(() => { if (!bc.ok() && !whole.naturalWidth && scene.isConnected) preview2d.innerHTML = boatSVG({ hull }); }, 1500);
    },
    stable() {
      const st = Hub.stable(), c = C().stable;
      if (!thumbsJob) horseThumbs(c.horses.map((h) => h[0])).then(() => { if (tab === 'stable' && box.isConnected) render(); });
      section('Horses', c.horses.map((h) => tile({ key: 'stable:horse:' + h[0], name: h[1], sub: h[3], img: horseThumb[h[0]], equipped: false, onEquip: () => { stFeature = h[0]; say(h[1] + ' lives in your stable. Pick your team before a race.'); } })));
      const next = c.chariotLevels.find((l) => l[0] === st.chariotLevel + 1);
      const up = document.createElement('button'); up.className = 'tile' + (next ? '' : ' on');
      up.innerHTML = next ? `<b>Upgrade chariot to level ${next[0]}</b><small>Faster and sturdier</small><span class="tile-st">${GEM} ${next[1]}</span>` : '<b>Chariot level 5</b><small>The best in Rome!</small><span class="tile-st">Maxed out</span>';
      up.addEventListener('click', () => {
        if (!next) return;
        if (armed !== 'chariot') { armed = 'chariot'; render(); return; }
        armed = null;
        if (Hub.gems() < next[1]) { say('You need ' + (next[1] - Hub.gems()) + ' more Gems.'); render(); return; }
        Hub.addGems(-next[1], 'Chariot level ' + next[0], 'hub'); Hub.setWardrobe('stable', { chariotLevel: next[0] }); say('Your chariot is now level ' + next[0] + '!'); render();
      });
      if (armed === 'chariot' && next) { up.classList.add('armed'); up.querySelector('.tile-st').innerHTML = 'Buy for ' + GEM + ' ' + next[1] + '? Tap again'; }
      section('Chariot', [up]);
      const PLUME = { red: '#c43c2c', blue: '#2f6fb0', green: '#2f8f4e', white: '#f4efe6', gold: '#e8c04a', purple: '#7b4bc4' };
      const part = (k, list, title) => section(title, list.map((r) => tile({ key: 'stable:' + k + ':' + r[0], name: r[1], img: k === 'emblem' && r[0] !== 'none' ? 'games/rome/assets/emblems/' + r[0] + '.webp' : undefined, swatch: k !== 'emblem' && r[0] !== 'none' ? PLUME[r[0]] : undefined, equipped: st[k] === r[0], onEquip: () => Hub.setWardrobe('stable', { [k]: r[0] }) })));
      part('emblem', c.emblems, 'Chariot emblem');
      section('Chariot paint (free)', [swatches(c.paints, st.paint, (col) => { Hub.setWardrobe('stable', { paint: col }); if (look.acc.cape) onAvatarChange(avatarParams(look)); }, 'Paint')], false);
      part('plume', c.plumes, 'Horse plume'); part('blanket', c.blankets, 'Horse blanket');
      if (!(st3 && st3.cv.parentNode === preview2d)) preview2d.innerHTML = stableSVG(Hub.stable());
      stable3dPreview(preview2d, Hub.stable()); // the real 3D team replaces the drawing once loaded
    }
  };

  function render() {
    paintGems();
    tabsBox.innerHTML = '';
    TABS.forEach(([id, label]) => { const b = document.createElement('button'); b.className = 'tab' + (tab === id ? ' on' : ''); b.textContent = label; b.addEventListener('click', () => { tab = id; armed = null; box.scrollTop = 0; render(); }); tabsBox.appendChild(b); });
    const keep = box.scrollTop;
    box.innerHTML = '';
    const avatarTab = ['outfits', 'hats', 'extras'].includes(tab);
    canvasWrap.hidden = !avatarTab; preview2d.hidden = avatarTab;
    builders[tab]();
    box.scrollTop = keep;
  }
  return {
    open(startTab) { look = avatarLook(); tab = TABS.some((t) => t[0] === startTab) ? startTab : 'outfits'; armed = null; render(); onAvatarChange(avatarParams(look)); },
    look: () => look,
    render
  };
}
