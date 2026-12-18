// First-person scenes: a painted background, tappable hotspots, an inventory strip,
// a Ba button for "what do I do next?", and the chamber's finish logic.
import { $, S, chamberSave, save, sfx, toast, talk, openPuzzle, openJournal, addGems, starScreen, timerMode, trophy, totalStars } from './engine.js';
import { h, signEl } from './glyph.js';
import { ART, STANDIN } from './art.js';
import { setLights, puff } from './fx.js';

export const ITEMS = {
  firedrill: { name: 'Fire-drill', emoji: '🪵', art: 'egypt_item_firedrill' },
  scroll: { name: 'Senu\'s lesson scroll', emoji: '📜', art: 'egypt_item_scroll' },
  ankh: { name: 'Ankh key', sign: 'S34', art: 'egypt_item_ankhkey' },
  weights: { name: 'Deben weights', emoji: '⚖️', art: 'egypt_item_deben_10' },
  feather: { name: 'Feather of Ma\'at', sign: 'H6', art: 'egypt_item_feather' }
};

let cur = null; // {def, view, selected}

// A picture if its art exists, else the placeholder emoji.
export function artOr(key, emoji, cls = 'god-emoji') {
  return ART[key] ? `<img class="${cls} art" src="${ART[key]}" alt="">` : `<span class="${cls}">${emoji}</span>`;
}

export function itemIcon(id, size = 40) {
  const it = ITEMS[id];
  if (it.art && ART[it.art]) { const i = h('img', 'art-img'); i.src = ART[it.art]; i.alt = it.name; i.style.width = i.style.height = (size + 12) + 'px'; i.style.objectFit = 'contain'; return i; }
  if (it.sign) return signEl(it.sign, { size });
  return h('span', 'emo', it.emoji);
}

export function makeCtx(def) {
  const cs = chamberSave(def.n);
  const ctx = {
    cs, def,
    flag: (k, v) => { if (v === undefined) return cs.flags[k]; cs.flags[k] = v; save(); return v; },
    has: (id) => cs.inv.includes(id),
    give: (id) => { if (!cs.inv.includes(id)) { cs.inv.push(id); save(); sfx('pick'); toast(`Added to your bag: ${ITEMS[id].name}`); renderInv(); } },
    take: (id) => { cs.inv = cs.inv.filter((x) => x !== id); if (cur.selected === id) cur.selected = null; save(); renderInv(); },
    selected: () => cur && cur.selected,
    solved: (id) => !!cs.solved[id],
    puzzle: (p) => openPuzzle(Object.assign({ chamber: def.n }, p)),
    talk,
    go: (view) => { cur.view = view; renderScene(); },
    refresh: () => renderScene(),
    finish: () => finishChamber(def),
    secret: () => findSecret(def)
  };
  return ctx;
}

export function startChamber(def, onExit, jump) {
  const cs = chamberSave(def.n);
  if (jump) { // tester link: start this chamber fresh, optionally partway through
    Object.assign(cs, { solved: {}, meta: {}, inv: [], flags: {}, inProgress: true });
    if (jump.puzzle) cs.flags.introSeen = true;
    save();
  }
  if (cs.done && !cs.inProgress) { // a replay: fresh puzzles, new variants, stars kept
    Object.assign(cs, { solved: {}, meta: {}, inv: [], flags: {}, inProgress: true });
    save();
  }
  cs.inProgress = true; save();
  cur = { def, view: def.start || 'main', selected: null, onExit, ctx: makeCtx(def) };
  showScreen('scene');
  $('sceneTitle').textContent = `${def.n}. ${def.name}`;
  if (def.onStart) def.onStart(cur.ctx);
  if (jump && jump.puzzle) {
    const P = jump.puzzle;
    P.before.forEach((id) => { cs.solved[id] = true; });
    if (P.prep) P.prep(cur.ctx);
    cur.view = P.view; save();
  }
  renderScene();
  window.__afterPanel = () => renderScene();
  if (jump && jump.puzzle) { cur.ctx.puzzle(jump.puzzle.make(cur.ctx)); return; }
  if (!cs.flags.introSeen) { cs.flags.introSeen = true; save(); def.intro && talk(def.intro); }
}

// A full-screen painting with nothing on it (the dig, the sunrise), behind dialogue.
export function showBackdrop(key) {
  if (!ART[key]) return;
  showScreen('dig');
  const v = document.querySelector('#dig .view'); v.className = 'view'; v.style.backgroundImage = `url(${ART[key]})`;
}

export function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== id; });
}

// Each view is three layers that drift apart a little (parallax): the painted room at the back,
// the objects you can tap in the middle, and a foreground frame of columns and rubble at the front.
const FG = { // foreground pieces per background; drawn only once their art exists
  default: [{ art: 'egypt_fg_column', x: -70, y: -20, w: 190, h: 880 }, { art: 'egypt_fg_column', x: 1060, y: -20, w: 190, h: 880, flip: true }, { art: 'egypt_fg_rubble', x: -40, y: 690, w: 520, h: 150 }]
};
let lastView = '';
export function renderScene() {
  if (!cur) return;
  const { def, ctx } = cur;
  const view = def.views[cur.view];
  const bgName = typeof view.bg === 'function' ? view.bg(ctx) : view.bg;
  const box = $('view'); box.innerHTML = '';
  box.className = 'view layered room-' + bgName;
  const key = def.n + '/' + cur.view;
  if (key !== lastView) { box.classList.add('enter'); lastView = key; }
  // back layer
  const bg = h('div', 'lyr bgl bg-' + bgName); bg.dataset.depth = '0.5';
  const artKey = 'egypt_bg_' + bgName;
  const bgArt = ART[artKey] || ART[STANDIN[artKey]];
  if (bgArt) { bg.style.backgroundImage = `url(${bgArt})`; bg.classList.add('has-art'); box.classList.add('has-paint'); if (!ART[artKey]) bg.classList.add('standin'); }
  box.appendChild(bg);
  // middle layer: decor and the tappable things
  const mid = h('div', 'lyr midl'); mid.dataset.depth = '1';
  box.appendChild(mid);
  if (view.decor) view.decor(mid, ctx);
  const lights = [];
  const painted = !!bgArt && view.artLayout && (view.artLayout[bgName] || (Object.values(view.artLayout)[0].x !== undefined ? view.artLayout : null));
  view.spots.forEach((sp0) => {
    const sp = painted && painted[sp0.id] ? Object.assign({}, sp0, painted[sp0.id]) : sp0;
    if (sp.when && !sp.when(ctx)) return;
    const b = h('button', 'spot ' + (sp.cls || ''));
    Object.assign(b.style, { left: sp.x + 'px', top: sp.y + 'px', width: sp.w + 'px', height: sp.h + 'px', animationDelay: (-Math.random() * 4).toFixed(2) + 's' });
    const face = typeof sp.face === 'function' ? sp.face(ctx) : sp.face;
    const art = typeof sp.art === 'function' ? sp.art(ctx) : sp.art;
    if (sp.paintedOn) b.classList.add('painted');
    else if (art && ART[art]) { const i = h('img', 'art-img'); i.src = ART[art]; i.alt = ''; b.appendChild(i); b.classList.add('has-art'); }
    else if (face instanceof Node) b.appendChild(face);
    else if (face) b.appendChild(h('span', 'emo', face));
    if (sp.paintedOn && face instanceof Node) b.appendChild(face);
    if (sp.label && !sp.hideLabel) b.appendChild(h('span', 'slabel', typeof sp.label === 'function' ? sp.label(ctx) : sp.label));
    if (!S.seen[def.n + sp.id] && !sp.secret) b.classList.add('sparkle');
    if (sp.light && (typeof sp.light !== 'function' || sp.light(ctx))) { lights.push({ x: sp.x + sp.w / 2, y: sp.y + sp.h * 0.25, r: 330 }); b.classList.add('flame'); }
    b.onclick = () => {
      sfx('tap'); S.seen[def.n + sp.id] = 1;
      b.classList.remove('sparkle');
      b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
      puff(sp.x + sp.w / 2, sp.y + sp.h * 0.8, sp.secret ? 22 : 12);
      const sel = cur.selected;
      cur.selected = null; // an item is used once per tap; tap it again in the bag to reuse
      sp.tap(ctx, sel);
      renderInv();
      const seq = typeof sp.react === 'function' ? sp.react(ctx) : sp.react;
      const img = b.querySelector('img.art-img');
      if (seq && img && b.isConnected) {
        const back = img.src; let t = 0;
        seq.forEach(([key, ms]) => { if (!ART[key]) return; setTimeout(() => { img.src = ART[key]; }, t); t += ms; });
        setTimeout(() => { if (b.isConnected) img.src = back; }, t);
      }
    };
    mid.appendChild(b);
  });
  // front layer
  const fg = h('div', 'lyr fgl'); fg.dataset.depth = '1.8';
  (view.fg || FG[bgName] || FG.default).forEach((f) => {
    if (!ART[f.art]) return;
    const i = h('img', 'fgpiece' + (f.flip ? ' flip' : '')); i.src = ART[f.art]; i.alt = '';
    Object.assign(i.style, { left: f.x + 'px', top: f.y + 'px', width: f.w + 'px', height: f.h + 'px' });
    fg.appendChild(i);
  });
  box.appendChild(fg);
  box.appendChild(h('div', 'vignette'));
  // light: torches that are lit, or the room's own lamps
  const dark = bgName === 'antechamber_dark';
  if (painted && painted._lights) painted._lights.forEach((l) => lights.push(l));
  else if (!lights.length && !dark) lights.push({ x: 160, y: 120, r: 420 }, { x: 1020, y: 120, r: 420 });
  (view.lights ? view.lights(ctx) : []).forEach((l) => lights.push(l));
  setLights(lights, dark ? 0.5 : 1);
  // view arrows
  (view.arrows || []).forEach((a) => {
    const b = h('button', 'arrow ' + a.side, a.side === 'left' ? '◀ ' + a.label : a.label + ' ▶');
    b.onclick = () => { sfx('tap'); ctx.go(a.to); };
    box.appendChild(b);
  });
  renderInv();
}

export function renderInv() {
  if (!cur) return;
  const strip = $('inv'); strip.innerHTML = '';
  const cs = chamberSave(cur.def.n);
  for (let i = 0; i < 6; i++) {
    const id = cs.inv[i];
    const slot = h('button', 'islot' + (id && cur.selected === id ? ' sel' : ''));
    if (id) {
      slot.appendChild(itemIcon(id, 38));
      slot.title = ITEMS[id].name;
      slot.onclick = () => {
        sfx('tap'); cur.selected = cur.selected === id ? null : id; renderInv();
        if (cur.selected) toast(`${ITEMS[id].name}: now tap where to use it`);
      };
    } else slot.disabled = true;
    strip.appendChild(slot);
  }
}

export function sceneHint() {
  if (!cur) return;
  const t = cur.def.hint ? cur.def.hint(cur.ctx) : 'Look around and tap anything interesting.';
  talk([t]);
}

function findSecret(def) {
  const cs = chamberSave(def.n);
  if (cs.flags.secret) { toast('You already found this secret.'); return; }
  cs.flags.secret = true; S.secrets[def.n] = true; sfx('star'); save();
  talk([{ who: 'avi', text: 'Ooh! A hidden secret!' }]);
  if (cs.done && !cs.stars[2]) { cs.stars[2] = true; addGems(20, 'Secret star'); save(); }
  if ([1, 2, 3, 4].every((n) => S.secrets[n])) trophy('secret_keeper');
  if (totalStars() >= 12) trophy('royal_scribe');
}

async function finishChamber(def) {
  const cs = chamberSave(def.n);
  const ids = def.puzzles;
  const off = timerMode() === 'off';
  const paceOk = ids.every((id) => cs.solved[id] && (off ? (cs.meta[id] ? cs.meta[id].wrong <= 2 : true) : !(cs.meta[id] && cs.meta[id].timedOut)));
  const earned = [true, paceOk, !!cs.flags.secret];
  const before = cs.stars.filter(Boolean).length;
  const firstClear = !cs.done;
  cs.stars = cs.stars.map((s, i) => s || earned[i]);
  const newStars = cs.stars.filter(Boolean).length - before;
  cs.done = true; cs.inProgress = false; cs.clears = (cs.clears || 0) + 1;
  save();
  const gems = (firstClear ? 40 : 5) + newStars * 20; // about 500 Gems for a full run, like every game
  sfx('door');
  await starScreen(def.n, earned, newStars, gems);
  addGems(gems, `${def.name} cleared`);
  if (totalStars() >= 12) trophy('royal_scribe');
  def.onFinish && await def.onFinish(cur.ctx);
  if (cur.onExit) cur.onExit(def.n);
}
