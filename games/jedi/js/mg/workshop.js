// Chapter 1: pick a kyber crystal (story quest), then build the lightsaber in the workshop.
// The workshop preview is 2D for now (shared with the hub wardrobe); the 3D version replaces it in step 3.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { sfx, tone } from '../sfx.js';
import { KYBER } from './mind.js';
import { saberSVG } from '../../../../wardrobe.js';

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
  let current = null;
  const WORDS = { blue: 'Calm and brave, like the sky over Thessa.', green: 'Wise and gentle, like a quiet forest.', yellow: 'Bright and watchful, like a guardian at dawn.', purple: 'Rare and mysterious, full of surprises.', orange: 'Warm and bold, like a desert sunset.', red: 'Fierce and powerful, like a fire in a storm.' };
  KYBER.forEach(([id, col, freq]) => {
    const b = el('button', 'crystal'); b.style.setProperty('--c', col);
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
  if (!saber.blade) saber.blade = ctx.story.variablesState['crystal'] || (dark ? 'red' : 'blue');
  const owned = (slot, row) => row[2] === 0 || (typeof row[2] === 'string') === false && Hub.has('saber:' + slot + ':' + row[0]);
  const wrap = el('div', 'ws');
  const preview = el('div', 'ws-preview');
  const panel = el('div', 'ws-panel');
  const go = el('button', 'btn primary ws-go', 'Assemble my saber');
  wrap.appendChild(preview); wrap.appendChild(panel); g.area.appendChild(wrap); g.area.appendChild(go);
  const draw = () => { preview.innerHTML = saberSVG(Object.assign({}, saber, { blade: saber.lit ? saber.blade : saber.blade })); preview.classList.toggle('unlit', true); };
  const slots = cat ? Object.keys(cat.slots) : [];
  slots.forEach((slot) => {
    const sec = el('div', 'ws-row');
    sec.appendChild(el('div', 'ws-label', cat.slotNames[slot]));
    const btns = el('div', 'ws-btns');
    cat.slots[slot].filter((r) => owned(slot, r)).forEach((r) => {
      const b = el('button', 'btn ws-part' + (saber[slot] === r[0] ? ' on' : ''), r[1]);
      b.addEventListener('click', () => { saber[slot] = r[0]; btns.querySelectorAll('.ws-part').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx.tap(); draw(); });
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
  panel.remove(); go.remove();
  preview.classList.add('assemble'); sfx.whoosh();
  await wait(1400);
  // Ignite: hold the switch
  preview.classList.remove('assemble');
  const hold = el('button', 'btn primary ws-hold', 'Press and hold to ignite');
  g.area.appendChild(hold);
  await new Promise((res) => {
    let t = 0;
    hold.addEventListener('pointerdown', () => { hold.textContent = 'Keep holding...'; t = setTimeout(res, 900); });
    ['pointerup', 'pointerleave'].forEach((e) => hold.addEventListener(e, () => { clearTimeout(t); hold.textContent = 'Press and hold to ignite'; }));
  });
  hold.remove();
  preview.classList.remove('unlit'); preview.classList.add('lit'); sfx.ignite();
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
  return g.finish(true, saber.name + ' is ready. You can rebuild it any time, and it now hangs on your belt in the hub.');
});
