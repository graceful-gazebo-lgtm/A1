// First-person scenes: a painted background, tappable hotspots, an inventory strip,
// a Ba button for "what do I do next?", and the chamber's finish logic.
import { $, S, chamberSave, save, sfx, toast, talk, openPuzzle, openJournal, addGems, starScreen, timerMode, trophy, totalStars } from './engine.js';
import { h, signEl } from './glyph.js';
import { ART } from './art.js';

export const ITEMS = {
  firedrill: { name: 'Fire-drill', emoji: '🪵', art: 'egypt_item_firedrill' },
  scroll: { name: 'Senu\'s lesson scroll', emoji: '📜', art: 'egypt_item_scroll' },
  ankh: { name: 'Ankh key', sign: 'S34', art: 'egypt_item_ankhkey' },
  weights: { name: 'Deben weights', emoji: '⚖️', art: 'egypt_item_deben_10' },
  feather: { name: 'Feather of Ma\'at', sign: 'H6', art: 'egypt_item_feather' }
};

let cur = null; // {def, view, selected}

export function itemIcon(id, size = 40) {
  const it = ITEMS[id];
  if (it.art && ART[it.art]) { const i = h('img', 'art-img'); i.src = ART[it.art]; i.alt = it.name; return i; }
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

export function startChamber(def, onExit) {
  const cs = chamberSave(def.n);
  if (cs.done && !cs.inProgress) { // a replay: fresh puzzles, new variants, stars kept
    Object.assign(cs, { solved: {}, meta: {}, inv: [], flags: {}, inProgress: true });
    save();
  }
  cs.inProgress = true; save();
  cur = { def, view: def.start || 'main', selected: null, onExit, ctx: makeCtx(def) };
  showScreen('scene');
  $('sceneTitle').textContent = `${def.n}. ${def.name}`;
  if (def.onStart) def.onStart(cur.ctx);
  renderScene();
  window.__afterPanel = () => renderScene();
  if (!cs.flags.introSeen) { cs.flags.introSeen = true; save(); def.intro && talk(def.intro); }
}

export function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => { s.hidden = s.id !== id; });
}

export function renderScene() {
  if (!cur) return;
  const { def, ctx } = cur;
  const view = def.views[cur.view];
  const box = $('view'); box.innerHTML = '';
  box.className = 'view bg-' + (typeof view.bg === 'function' ? view.bg(ctx) : view.bg);
  const artKey = 'egypt_bg_' + (typeof view.bg === 'function' ? view.bg(ctx) : view.bg);
  if (ART[artKey]) box.style.backgroundImage = `url(${ART[artKey]})`; else box.style.backgroundImage = '';
  if (view.decor) view.decor(box, ctx);
  view.spots.forEach((sp) => {
    if (sp.when && !sp.when(ctx)) return;
    const b = h('button', 'spot ' + (sp.cls || ''));
    Object.assign(b.style, { left: sp.x + 'px', top: sp.y + 'px', width: sp.w + 'px', height: sp.h + 'px' });
    const face = typeof sp.face === 'function' ? sp.face(ctx) : sp.face;
    if (sp.art && ART[sp.art]) { const i = h('img', 'art-img'); i.src = ART[sp.art]; b.appendChild(i); }
    else if (face instanceof Node) b.appendChild(face);
    else if (face) b.appendChild(h('span', 'emo', face));
    if (sp.label && !sp.hideLabel) b.appendChild(h('span', 'slabel', typeof sp.label === 'function' ? sp.label(ctx) : sp.label));
    if (!S.seen[def.n + sp.id] && !sp.secret) b.classList.add('sparkle');
    b.onclick = () => {
      sfx('tap'); S.seen[def.n + sp.id] = 1;
      b.classList.remove('sparkle');
      const sel = cur.selected;
      cur.selected = null; // an item is used once per tap; tap it again in the bag to reuse
      sp.tap(ctx, sel);
      renderInv();
    };
    box.appendChild(b);
  });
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
