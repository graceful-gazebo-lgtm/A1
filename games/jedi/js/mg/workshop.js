// Chapter 1: pick a kyber crystal (story quest), then build the lightsaber in the workshop.
// The workshop preview is 2D for now (shared with the hub wardrobe); the 3D version replaces it in step 3.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { sfx, tone } from '../sfx.js';
import { KYBER } from './mind.js';
import { saberSVG } from '../../../../wardrobe.js';

// ---------- 3D preview (falls back to the 2D picture if WebGL or Three.js is unavailable) ----------
async function view3d(host) {
  try {
    const THREE = await import('../../../../vendor/three.module.min.js');
    const S = await import('../../../../saber3d.js');
    const W = 900, H = 220;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = ''; host.appendChild(renderer.domElement); renderer.domElement.style.touchAction = 'none';
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 20); cam.position.set(0, 0, 1.9);
    scene.add(new THREE.HemisphereLight('#ffffff', '#334', 1.6));
    const key = new THREE.DirectionalLight('#ffffff', 2.2); key.position.set(1, 2, 2); scene.add(key);
    const rim = new THREE.DirectionalLight('#7fd4ff', 1.2); rim.position.set(-2, -1, -1); scene.add(rim);
    const holder = new THREE.Group(); holder.rotation.z = -Math.PI / 2; scene.add(holder); // lying sideways, blade to the right
    let saber = null, spin = 0.4, drag = null, rot = 0, raf = 0, bladeAmt = 0, bladeTarget = 0, assembleT = -1;
    const el = renderer.domElement;
    el.addEventListener('pointerdown', (e) => { drag = e.clientX; });
    window.addEventListener('pointerup', () => { drag = null; });
    el.addEventListener('pointermove', (e) => { if (drag == null) return; rot += (e.clientX - drag) * 0.012; drag = e.clientX; spin = 0; });
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      rot += spin * dt; holder.rotation.x = rot;
      if (saber) {
        bladeAmt += (bladeTarget - bladeAmt) * Math.min(1, dt * 3.2); S.setBlade(saber, bladeAmt);
        holder.position.x = -((0.32 + 0.95 * bladeAmt) / 2 - 0.16); cam.position.z = 0.62 + 0.75 * bladeAmt; // keep it centered and filling the view
        if (assembleT >= 0) {
          assembleT += dt; const k = Math.min(1, assembleT / 1.3), e2 = 1 - Math.pow(1 - k, 3);
          saber.children[0].children.forEach((c, i) => { c.position.x = (1 - e2) * (i % 2 ? 0.35 : -0.35); c.position.z = (1 - e2) * 0.3 * (i - 2); c.rotation.y = (1 - e2) * 4; });
          spin = 0.4 + (1 - e2) * 6;
          if (k >= 1) assembleT = -1;
        }
        saber.traverse((o) => { if (o.userData && o.userData.sparkle) o.visible = Math.random() > 0.3; });
      }
      renderer.render(scene, cam); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return {
      async set(params) { const g = await S.buildSaber(params, { lit: false }); if (saber) holder.remove(saber); saber = g; g.position.y = -0.16; holder.add(g); S.setBlade(g, bladeAmt); },
      assemble() { assembleT = 0; },
      ignite(on) { bladeTarget = on ? 1 : 0; },
      dispose() { cancelAnimationFrame(raf); renderer.dispose(); }
    };
  } catch (e) { return null; }
}

const CAT = () => (window.HUB_CATALOG && HUB_CATALOG.saber) || null;
const DEFAULT = { emitter: 'classic_ring', switch: 'single_button', grip: 'ribbed_rubber', pommel: 'round_cap', accents: 'none', metal: 'silver', blade: 'blue' };

// ---------- Crystal pick: walk among six crystals and choose one ----------
register('crystal_pick', async (host, ctx) => {
  const dark = ctx.side === 'dark';
  const g = shell(host, { title: 'Choose Your Crystal', how: 'Tap a crystal to hold it and hear its song. When one feels right, choose it. It will be the heart of your lightsaber.', side: ctx.side });
  const row = el('div', 'crystals pick');
  const info = el('div', 'pick-info', '&nbsp;');
  const choose = el('button', 'btn primary pick-go', 'Choose this crystal'); choose.disabled = true;
  g.area.appendChild(row); g.area.appendChild(info); g.area.appendChild(choose);
  g.area.classList.add('music-area'); g.area.style.setProperty('--mbg', 'url("assets/final/jedi_bg_crystalcave_heart.webp")');
  let current = null;
  const WORDS = { blue: 'Calm and brave, like the sky over Thessa.', green: 'Wise and gentle, like a quiet forest.', yellow: 'Bright and watchful, like a guardian at dawn.', purple: 'Rare and mysterious, full of surprises.', orange: 'Warm and bold, like a desert sunset.', red: 'Fierce and powerful, like a fire in a storm.' };
  KYBER.forEach(([id, col, freq]) => {
    const b = el('button', 'crystal has-img'); b.style.setProperty('--c', col);
    b.innerHTML = '<img src="assets/final/jedi_crystal_' + id + '.webp" alt="' + id + ' crystal" draggable="false" onerror="this.parentNode.classList.remove(\'has-img\'); this.remove()">';
    b.addEventListener('click', () => {
      row.querySelectorAll('.crystal').forEach((x) => x.classList.remove('lit'));
      b.classList.add('lit'); current = id; choose.disabled = false;
      tone(freq, 0.5, 'sine', 0.2); tone(freq * 1.5, 0.6, 'sine', 0.08, 0.15);
      info.innerHTML = '<b>' + id.charAt(0).toUpperCase() + id.slice(1) + ' crystal.</b> ' + WORDS[id];
    });
    row.appendChild(b);
  });
  await g.ready('Enter the cavern');
  await new Promise((res) => choose.addEventListener('click', res, { once: true }));
  sfx.good();
  ctx.story.variablesState['crystal'] = current;
  const cur = Hub.saber() || {};
  Hub.saveProgress('jedi', { crystal: current, saber: Object.assign({}, DEFAULT, cur, { blade: current }) });
  // the saber accessory is unlocked once the saber is built, in the workshop
  await g.message('The ' + current + ' crystal', 'It feels warm in your hand. It hums, very quietly, just for you.', 'Take it to the workshop');
  return 'win';
});

// ---------- Workshop: five part slots, a metal, then assemble, ignite and name ----------
register('workshop', async (host, ctx) => {
  const cat = CAT();
  const dark = ctx.side === 'dark';
  const g = shell(host, { title: 'The Lightsaber Workshop', how: 'Pick one part for each slot and a metal finish. Every choice snaps onto your hilt. When you are happy, assemble it!', side: ctx.side });
  const saber = Object.assign({}, DEFAULT, Hub.saber() || {});
  const prior = Hub.saber();
  if (!prior || !prior.name) saber.blade = Hub.progress('jedi').crystal || ctx.story.variablesState['crystal'] || (dark ? 'red' : 'blue'); // first build: the crystal he just chose
  const owned = (slot, row) => row[2] === 0 || Hub.has('saber:' + slot + ':' + row[0]) || saber[slot] === row[0];
  const wrap = el('div', 'ws');
  const preview = el('div', 'ws-preview');
  const panel = el('div', 'ws-panel');
  const go = el('button', 'btn primary ws-go', '\u2714 Done! Assemble my saber');
  const hint = el('div', 'ws-hint');
  wrap.appendChild(preview); wrap.appendChild(hint); wrap.appendChild(panel); g.area.appendChild(wrap); g.area.appendChild(go);
  const v3 = await view3d(preview);
  const draw = () => { if (v3) v3.set(saber); else preview.innerHTML = saberSVG(saber); };
  preview.classList.add(v3 ? 'three' : 'unlit');
  const slots = cat ? Object.keys(cat.slots) : [];
  slots.forEach((slot) => {
    const sec = el('div', 'ws-row');
    sec.appendChild(el('div', 'ws-label', cat.slotNames[slot]));
    const btns = el('div', 'ws-btns');
    cat.slots[slot].filter((r) => owned(slot, r)).forEach((r) => {
      const mine = true;
      const earn = typeof r[2] === 'string' ? r[2].replace(/^earn:/, '') : '';
      const b = el('button', 'btn ws-part' + (saber[slot] === r[0] ? ' on' : '') + (mine ? '' : ' locked'), mine ? r[1] : '\u{1F512} ' + r[1] + (earn ? '' : ' \u00B7 ' + r[2] + '\u{1F48E}'));
      b.addEventListener('click', () => {
        if (!mine) { hint.textContent = earn ? r[1] + ': ' + earn + ' to unlock it.' : r[1] + ' is in the hub shop for ' + r[2] + ' Gems. Earn Gems on your quest!'; if (v3) v3.set(Object.assign({}, saber, { [slot]: r[0] })); sfx.tap(); return; }
        hint.textContent = ''; saber[slot] = r[0]; btns.querySelectorAll('.ws-part').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx.tap(); draw();
      });
      btns.appendChild(b);
    });
    sec.appendChild(btns); panel.appendChild(sec);
  });
  if (cat) {
    const sec = el('div', 'ws-row'); sec.appendChild(el('div', 'ws-label', 'Metal'));
    const btns = el('div', 'ws-btns');
    cat.metals.forEach(([id, name, col]) => {
      const b = el('button', 'ws-metal' + (saber.metal === id ? ' on' : '')); b.style.background = col; b.title = name; b.setAttribute('aria-label', name);
      b.addEventListener('click', () => { saber.metal = id; btns.querySelectorAll('.ws-metal').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx.tap(); draw(); });
      btns.appendChild(b);
    });
    sec.appendChild(btns); panel.appendChild(sec);
  }
  draw();
  await g.ready('Open the parts chest');
  await new Promise((res) => go.addEventListener('click', res, { once: true }));

  // Assemble: parts float together (simple 2D animation until the 3D workshop lands)
  panel.remove(); go.remove(); hint.remove(); draw();
  if (v3) v3.assemble(); else preview.classList.add('assemble');
  sfx.whoosh();
  await wait(1400);
  // Ignite: hold the switch
  preview.classList.remove('assemble');
  const hold = el('button', 'btn primary ws-hold', 'Press and hold to ignite');
  g.area.appendChild(hold);
  await new Promise((res) => {
    let t = 0;
    hold.addEventListener('pointerdown', () => { hold.textContent = 'Keep holding...'; t = setTimeout(res, 900); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => hold.addEventListener(e, () => { clearTimeout(t); hold.textContent = 'Press and hold to ignite'; }));
  });
  hold.remove();
  if (v3) v3.ignite(true); else { preview.classList.remove('unlit'); preview.classList.add('lit'); }
  sfx.ignite();
  await wait(1600);
  // Name it
  const nameBox = el('div', 'ws-name', '<label>Name your lightsaber</label><input maxlength="24" placeholder="' + (dark ? 'Nightfang' : 'Starfire') + '"><button class="btn primary">Done</button>');
  g.area.appendChild(nameBox);
  const input = nameBox.querySelector('input');
  await new Promise((res) => nameBox.querySelector('button').addEventListener('click', res, { once: true }));
  saber.name = (input.value || input.placeholder).trim().slice(0, 24);
  delete saber.lit;
  Hub.saveProgress('jedi', { saber: saber });
  if (Hub.unlock) Hub.unlock('jedi', 'acc:saber');
  if (v3) setTimeout(() => v3.dispose(), 100);
  return g.finish(true, saber.name + ' is ready. You can rebuild it any time, and it now hangs on your belt in the hub.');
});
