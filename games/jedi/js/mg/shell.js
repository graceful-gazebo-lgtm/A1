// Shared frame for every trial and battle: intro card, play area, result card, sidekick hints.
import { sfx } from '../sfx.js';

export function sidekickName(side) { return side === 'dark' ? 'Hex' : 'Tibbo'; }

// Opens the frame. Returns helpers. `opts`: { title, how, side, practice }
// Painted scene behind each trial (light, dark). Trials with their own full-screen art are left out.
const SCENES = {
  riddles_tolla: 'archive_stacks', scroll_index: 'archive_vault', guard_trick: 'archive_exterior', bargain_brixx: 'brixx_ship',
  hyperspace: ['cockpit_light', 'cockpit_dark'], logic_tibbo: 'freighter', logic_hex: 'korvax_hangar', guardian: 'heart_hall',
  bridge_stones: ['thessa_bridge', 'korvax_lava'], drifting_gate: 'asteroid_gate_west', sentinels_1: 'asteroid_gate_east', sentinels_2: 'asteroid_innerdoor',
  workshop: ['thessa_forge', 'korvax_forge'], crystal_pick: 'crystalcave_heart', crystal_call: 'crystalcave_heart', echo_lock: 'asteroid_innerdoor'
};
// Slow drift plus a little tilt toward the finger / device tilt, so the painting feels deep.
function addScene(root, id, side) {
  const sc = SCENES[id]; if (!sc) return;
  const name = Array.isArray(sc) ? sc[side === 'dark' ? 1 : 0] : sc;
  const layer = document.createElement('div'); layer.className = 'mg-scene';
  layer.innerHTML = '<div class="mg-scene-img"></div><div class="mg-scene-dust"></div><div class="mg-scene-shade"></div>';
  layer.firstChild.style.backgroundImage = 'url("assets/final/jedi_bg_' + name + '.webp")';
  root.insertBefore(layer, root.firstChild); root.classList.add('has-scene');
  const set = (x, y) => { root.style.setProperty('--tx', (x * -14).toFixed(1) + 'px'); root.style.setProperty('--ty', (y * -10).toFixed(1) + 'px'); };
  root.addEventListener('pointermove', (e) => { const r = root.getBoundingClientRect(); set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
  const tilt = (e) => { if (!root.isConnected) { window.removeEventListener('deviceorientation', tilt); return; } if (e.gamma != null) set(Math.max(-1, Math.min(1, e.gamma / 30)) / 2, Math.max(-1, Math.min(1, (e.beta - 40) / 30)) / 2); };
  window.addEventListener('deviceorientation', tilt);
}

// What winning means, shown as a "Goal" line on each trial's intro card.
const GOALS = {
  catch_scrap: 'Catch at least 40 of the 55 falling pieces.',
  saber_drills: 'Block the bolts and get through every round.',
  blaster_deflect: 'Block the bolts and get through every round.',
  duel: 'Knock your rival\'s guard bar down to zero before you run out of hearts or time.',
  bridge_stones: (d) => d ? 'Make a path of stepping stones across the lava and reach the far side.' : 'Fill the gaps in the bridge and walk across to the far side.',
  drifting_gate: 'Fill the gaps with floating blocks and reach the gate.',
  calm_mind: 'Set the stone down gently on the stand.',
  focus_fire: 'Set the stone down gently on the stand.',
  mirror_cave: 'Set your crystal down gently on the mirror stand.',
  logic: 'Use every clue to work out where each thing goes.',
  crystal_call: 'Play back every tune, right to the last round.',
  echo_lock: 'Play back every tune, right to the last round.',
  riddles_tolla: 'Answer all of Tolla\'s riddles.',
  scroll_index: 'Find the one scroll on each shelf that fits every clue.',
  bargain_brixx: 'Make sure you get the right change, all four times.',
  guard_trick: 'Find the answer that fools the droid without breaking a rule.',
  hyperspace: 'Find the route that burns exactly all your fuel.',
  guardian: 'Open all three seals.',
  crystal_pick: 'Choose the crystal for your lightsaber.',
  workshop: 'Build your lightsaber, then tap Done.',
  market_chase: 'Keep up the chase all the way to the end.',
  starship: (d) => d ? 'Stun the Rebel fighters, then disable the boss ship.' : 'Keep the convoy safe, then stop the rival ship.',
  sentinels: 'Topple every crystal sentinel.'
};
function goalFor(id, side) {
  const key = id in GOALS ? id : /^duel_/.test(id) ? 'duel' : /^logic_/.test(id) ? 'logic' : /^sentinels_/.test(id) ? 'sentinels' : null;
  const g = key && GOALS[key]; return typeof g === 'function' ? g(side === 'dark') : g;
}

// The intro card: the first sentence sets the scene, the rest become a short "How to play" list.
function rulesCard(how, goal) {
  const parts = String(how || '').split(/(?<=[.!?])\s+(?=[A-Z"'])/).map((x) => x.trim()).filter(Boolean);
  const lead = document.createElement('p'); lead.className = 'lead'; lead.textContent = parts.shift() || '';
  const out = [lead];
  if (goal) { const gl = document.createElement('p'); gl.className = 'goal'; gl.innerHTML = '<b>Goal:</b> '; gl.append(goal); out.push(gl); }
  if (!parts.length) return out;
  const h = document.createElement('h3'); h.textContent = 'How to play';
  const ul = document.createElement('ul');
  parts.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
  return out.concat([h, ul]);
}

export function shell(host, opts) {
  host.innerHTML =
    '<div class="mg ' + (opts.side === 'dark' ? 'dark' : 'light') + '">' +
    '<div class="mg-head"><h2></h2><div class="mg-status"></div><button class="btn ghost mg-hint" hidden>Hint</button></div>' +
    '<div class="mg-area"></div>' +
    '<div class="mg-card"><div class="panel"><h2 class="t"></h2><div class="how"></div><button class="btn primary go">Start</button></div></div>' +
    '<div class="mg-bubble" hidden></div>' +
    '</div>';
  const root = host.firstElementChild;
  addScene(root, host.dataset.mg, opts.side);
  root.querySelector('.mg-head h2').textContent = opts.title;
  root.querySelector('.mg-card .t').textContent = opts.title;
  root.querySelector('.mg-card .how').replaceChildren(...rulesCard(opts.how, opts.goal || goalFor(host.dataset.mg || '', opts.side)));
  const area = root.querySelector('.mg-area');
  const card = root.querySelector('.mg-card');
  const status = root.querySelector('.mg-status');
  const hintBtn = root.querySelector('.mg-hint');
  const bubble = root.querySelector('.mg-bubble');
  let bubbleT = 0;

  const api = {
    root, area,
    status(html) { status.innerHTML = html; },
    // Waits for the Start tap on the intro card.
    ready(label) {
      return new Promise((res) => {
        const go = card.querySelector('.go'); go.textContent = label || 'Start';
        card.hidden = false;
        go.addEventListener('click', () => { sfx.tap(); card.hidden = true; res(); }, { once: true });
      });
    },
    // Shows a message card with one button, resolves on tap.
    message(title, text, label) {
      return new Promise((res) => {
        card.querySelector('.t').textContent = title;
        card.querySelector('.how').textContent = text;
        const go = card.querySelector('.go'); go.textContent = label || 'Continue';
        card.hidden = false;
        go.addEventListener('click', () => { sfx.tap(); card.hidden = true; res(); }, { once: true });
      });
    },
    say(text, ms = 2600) {
      bubble.textContent = sidekickName(opts.side) + ': ' + text; bubble.hidden = false;
      clearTimeout(bubbleT); bubbleT = setTimeout(() => { bubble.hidden = true; }, ms);
      (opts.side === 'dark' ? sfx.beep : sfx.chirp)();
    },
    hush() { clearTimeout(bubbleT); bubble.hidden = true; }, // drop a hint that belongs to the last round
    // hints: array of up to 3 strings or functions; free, never cost stars.
    hintsUsed: 0,
    hints(list) {
      let i = 0;
      hintBtn.hidden = !list || !list.length;
      hintBtn.onclick = () => {
        api.hintsUsed++;
        const h = list[Math.min(i, list.length - 1)]; i++;
        if (typeof h === 'function') h(); else api.say(h, 5000);
        hintBtn.textContent = i >= list.length ? 'Hint (shown)' : 'Hint ' + (i + 1);
      };
      hintBtn.textContent = 'Hint';
    },
    async finish(win, winText, loseText) {
      hintBtn.hidden = true;
      (win ? sfx.win : sfx.lose)();
      await api.message(win ? 'You did it!' : 'Not this time', win ? (winText || 'Trial complete.') : (loseText || 'The story goes on anyway.'), 'Continue');
      return win ? 'win' : 'lose';
    }
  };
  return api;
}

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
// Stage-space pointer position (the stage is CSS-scaled).
export function stagePoint(e, ref) {
  const r = ref.getBoundingClientRect(); const s = r.width / ref.offsetWidth;
  return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s };
}
