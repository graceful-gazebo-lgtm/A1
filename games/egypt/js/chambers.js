// The four chambers. Each puzzle picks its variant once per play and stores it in the
// chamber's flags, so reopening a panel never changes the answer mid-play.
import { SIGNS, SET1, SET2, SOUND_SIGNS, WORDS, CARTOUCHES, GODS, TRUE_SAYINGS, SILLY_SAYINGS, wordById, g } from './data.js';
import { h, signEl, lineEl, cartoucheEl, numberEl } from './glyph.js';
import { S, save, sfx, toast, talk, learnSigns, learnWord, discover, keypad, numpad, choices, trophy, timerMode, addGems, PORTRAITS } from './engine.js';
import { ITEMS, artOr, showBackdrop } from './scene.js';
import { ART } from './art.js';

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const once = (ctx, k, make) => { let v = ctx.flag(k); if (v === undefined) v = ctx.flag(k, make()); return v; };
const keysOf = (codes) => codes.map((c) => (c === 'D36' ? 'a' : SIGNS[c].key)); // both A signs accepted for A
const sameSounds = (codes, sounds) => codes.length === sounds.length && codes.every((c, i) => SIGNS[c].key === sounds[i] || (sounds[i] === 'a' && c === 'D36') || (sounds[i] === 'aa' && c === 'G1'));
const P = (text) => h('p', 'ptext', text);
// A painted figure or object on the left and the working part of the puzzle on the right. Returns [left, right].
function beside(body, key, cls = '') {
  const row = h('div', 'beside'), pic = h('div', 'bpic ' + cls), side = h('div', 'bside');
  if (key && ART[key]) pic.innerHTML = `<img src="${ART[key]}" alt="">`;
  row.append(pic, side); body.appendChild(row); return [pic, side];
}

// Shows a word the way a scribe wrote it, after Avi spells its sounds.
function revealWord(parent, w) {
  const r = h('div', 'reveal');
  r.appendChild(lineEl(w.glyphs, 60));
  r.appendChild(h('div', null, `<b>${w.say}</b> = ${w.mean}<br><small>${w.note}</small>`));
  parent.appendChild(r); learnWord(w.id);
}

// =====================================================================
// 1. ANTECHAMBER
// =====================================================================
export const C1 = {
  n: 1, name: 'Antechamber', puzzles: ['scrollcase', 'direction', 'doorpad'],
  intro: [
    { who: 'narrator', text: 'The stone door grinds shut behind you. It is very dark. Somewhere, something flutters.' },
    { who: 'avi', text: 'Hmm... is somebody in here?' },
    { who: 'ba', text: 'Oh! A visitor! After three thousand years! I am Ba, the spirit of Senu, the royal scribe who painted this whole tomb. Beautifully, I might add.' },
    { who: 'ba', text: 'The doors only open for someone who can read. Let\'s get some light in here first. Try those jars.' }
  ],
  hint(ctx) {
    if (!ctx.has('firedrill') && !ctx.flag('lit')) return 'Those storage jars might hold something useful. Tap them!';
    if (!ctx.flag('lit')) return 'Tap the fire-drill in your bag, then tap each torch.';
    if (!ctx.solved('scrollcase')) return 'See the niche in the wall? Senu kept his lesson scroll in there.';
    if (!ctx.solved('direction')) return 'Look at the line of signs painted on the wall.';
    return 'Now try the keypad on the door. Your journal has all the sounds.';
  },
  start: 'main',
  views: {
    main: {
      bg: (ctx) => (ctx.flag('lit') ? 'antechamber_lit' : 'antechamber_dark'),
      // where things sit once the painted room (E-02a) is in: on its niche, doorway and blank wall
      // where things sit on each painting: the dim room (E-02a) and the lit room (E-02b)
      artLayout: {
        antechamber_dark: {
          niche: { x: 312, y: 200, w: 120, h: 170 },
          door: { x: 500, y: 300, w: 180, h: 270, paintedOn: true },
          line: { x: 815, y: 470, w: 220, h: 90 },
          basket: { x: 270, y: 650, w: 100, h: 90 }
        },
        antechamber_lit: {
          torch1: { x: 0, y: 327, w: 150, h: 290, paintedOn: true },
          torch2: { x: 160, y: 327, w: 150, h: 290, paintedOn: true },
          jar0: { x: 0, y: 640, w: 130, h: 150, paintedOn: true },
          jar1: { x: 180, y: 640, w: 135, h: 150, paintedOn: true },
          jar2: { x: 405, y: 515, w: 115, h: 245, paintedOn: true },
          jar3: { x: 530, y: 556, w: 105, h: 205, paintedOn: true },
          niche: { x: 350, y: 180, w: 120, h: 230, paintedOn: true },
          door: { x: 745, y: 290, w: 235, h: 400, paintedOn: true },
          line: { x: 490, y: 250, w: 170, h: 100 },
          basket: { x: 985, y: 700, w: 95, h: 90 },
          secret: { x: 1110, y: 690, w: 50, h: 45 }
        }
      },
      decor(box, ctx) {
        if (!ctx.flag('lit')) box.appendChild(h('div', 'dark-veil' + (ctx.flag('torch1') || ctx.flag('torch2') ? ' half' : '')));
        // the wall of grey signs
        const wall = h('div', 'wall-signs');
        SET1.forEach((c) => wall.appendChild(signEl(c, { size: 34, grey: !S.learned[c] })));
        box.appendChild(wall);
        box.appendChild(h('div', 'door-slab'));
      },
      spots: [
        ...[0, 1, 2, 3].map((i) => ({
          id: 'jar' + i, x: 70 + i * 92, y: 440, w: 86, h: 120, face: '🏺', label: 'Jar', art: 'egypt_obj_jar_' + (i + 1),
          tap(ctx) {
            const drillJar = once(ctx, 'drillJar', () => rnd(0, 3));
            if (i === drillJar && !ctx.flag('gotDrill')) {
              ctx.flag('gotDrill', true); ctx.give('firedrill');
              talk(['A bow fire-drill! Spin the stick fast and it makes fire. Very handy for lighting torches.']);
            } else toast(['Dusty old grain.', 'Empty. A spider waves at you.', 'Smells like ancient onions.', 'Just sand.'][i]);
          }
        })),
        ...[1, 2].map((i) => ({
          id: 'torch' + i, x: i === 1 ? 120 : 960, y: 150, w: 90, h: 130,
          light: (ctx) => !!ctx.flag('torch' + i), art: (ctx) => (ctx.flag('torch' + i) ? 'egypt_obj_torch_lit' : 'egypt_obj_torch_unlit'),
          face: (ctx) => (ctx.flag('torch' + i) ? '🔥' : '🪔'), label: 'Torch',
          tap(ctx, sel) {
            if (ctx.flag('torch' + i)) { toast('It crackles warmly.'); return; }
            if (sel !== 'firedrill') { toast(ctx.has('firedrill') ? 'Tap the fire-drill in your bag first, then the torch.' : 'An unlit torch. If only you had fire...'); return; }
            ctx.flag('torch' + i, true); sfx('torch'); sfx('ok');
            if (ctx.flag('torch1') && ctx.flag('torch2')) {
              ctx.flag('lit', true); ctx.take('firedrill'); trophy('first_light');
              discover('fire', 'Fire-drills', 'Egyptians made fire by spinning a stick against wood with a bow. Tomb painters worked by lamplight, burning oil with a little salt so it wouldn\'t smoke.');
              ctx.refresh();
              talk(['Light! Ah, look at my paintings. Gorgeous. Now, the signs on that wall are grey because you can\'t read them yet.', 'My lesson scroll is in the niche over there. Fetch it, and I\'ll teach you.']);
            } else { ctx.refresh(); toast('One torch lit. One more!'); }
          }
        })),
        {
          id: 'niche', art: 'egypt_obj_scrollcase', x: 470, y: 140, w: 150, h: 130, face: '📦', label: 'Niche', when: (ctx) => ctx.flag('lit'),
          tap: (ctx) => ctx.puzzle(scrollPuzzle(ctx))
        },
        {
          id: 'line', x: 650, y: 300, w: 230, h: 110, face: () => lineEl(['G17', 'D58', 'G43', 'I9'], 34, 'ltr', { grey: true }), label: 'Painted line',
          when: (ctx) => ctx.solved('scrollcase'), tap: (ctx) => ctx.puzzle(directionPuzzle(ctx))
        },
        {
          id: 'door', x: 520, y: 330, w: 120, h: 210, art: 'egypt_ui_door_stone', face: '🚪', label: 'Sealed door', when: (ctx) => ctx.flag('lit'),
          tap(ctx) {
            if (!ctx.solved('scrollcase') || !ctx.solved('direction')) { talk(['The door has a keypad of signs. You\'ll need to learn them first. Find my scroll, and read the wall.']); return; }
            ctx.puzzle(doorPuzzle(ctx));
          }
        },
        { id: 'secret', secret: true, x: 1010, y: 560, w: 60, h: 50, art: 'egypt_obj_secret_scarab', face: '🪲', cls: 'tiny', hideLabel: true, when: (ctx) => ctx.flag('lit'),
          tap(ctx) { ctx.secret(); talk(['A scarab beetle! Egyptians thought scarabs rolled the sun across the sky, the way they roll balls of dung. You found this room\'s secret!']); discover('scarab', 'Scarabs', 'The scarab beetle stood for the sun god Khepri, the rising sun. Scarab charms were everywhere in Egypt.'); } },
        { id: 'basket', art: 'egypt_obj_basket', x: 820, y: 470, w: 90, h: 90, face: '🧺', label: 'Basket', when: (ctx) => ctx.flag('lit'),
          tap: () => toast('A reed basket full of dried figs. Three thousand years old. Better not.') }
      ]
    }
  }
};

// The lid pictures, painted flat like the tomb art. They must not look like the signs themselves, or there is no puzzle.
const LID = (() => {
  const s = (inner) => `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke="#42281a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">${inner}</g></svg>`;
  return {
    G17: s('<path d="M22 40C20 14 34 12 38 18h24c4-6 18-4 16 22 6 34-8 52-28 52S16 74 22 40z" fill="#b8743a"/><path d="M34 56c0 20 6 30 16 30s16-10 16-30z" fill="#f0d49a"/><path d="M42 62l4 5 4-5 4 5 4-5M42 73l4 5 4-5 4 5 4-5" stroke-width="3"/><circle cx="37" cy="37" r="13" fill="#fbeccb"/><circle cx="63" cy="37" r="13" fill="#fbeccb"/><circle cx="38" cy="38" r="5" fill="#42281a"/><circle cx="62" cy="38" r="5" fill="#42281a"/><path d="M45 45h10l-5 11z" fill="#e8a02c"/><path d="M38 92v5M46 92v5M54 92v5M62 92v5" stroke="#e8a02c"/>'),
    I9: s('<path d="M12 78c14 14 24-12 38-4s26 6 26-8-22-10-22-24 12-20 24-20" stroke-width="19"/><path d="M12 78c14 14 24-12 38-4s26 6 26-8-22-10-22-24 12-20 24-20" stroke="#5f9a55" stroke-width="12"/><path d="M27 80l6-5M44 72l6 6M62 78l3-7M56 52l7-4M56 36l7 3" stroke="#2f5f3a" stroke-width="4"/><path d="M68 14c10-6 24 0 24 9s-14 13-24 7z" fill="#5f9a55"/><path d="M72 13l-3-9M81 12l3-9" stroke-width="5"/><circle cx="80" cy="20" r="2.5" fill="#42281a"/><path d="M92 24l7 2" stroke="#b8332a"/>'),
    G43: s('<path d="M44 84v12M58 84v12M44 96h-8M44 96h7M58 96h-7M58 96h8" stroke="#d9822b" stroke-width="5"/><circle cx="50" cy="60" r="28" fill="#f3bf3c"/><circle cx="50" cy="28" r="20" fill="#f7cf58"/><path d="M50 8c-2-5 2-6 4-4M48 8c-6-4-6-6-5-7" /><circle cx="43" cy="26" r="3" fill="#42281a"/><circle cx="58" cy="26" r="3" fill="#42281a"/><path d="M45 34h11l-5 8z" fill="#d9822b"/><path d="M24 56c4 14 12 16 16 12M76 56c-4 14-12 16-16 12"/>'),
    D58: s('<path d="M30 92c-14 0-16-12-10-24 8-16 10-34 22-46 12-10 34-4 32 14-2 14-14 16-16 28s6 28-28 28z" fill="#c9793f"/><circle cx="38" cy="14" r="6.5" fill="#c9793f"/><circle cx="50" cy="8" r="6" fill="#c9793f"/><circle cx="62" cy="8" r="6.5" fill="#c9793f"/><circle cx="77" cy="14" r="9" fill="#c9793f"/><circle cx="27" cy="24" r="5.5" fill="#c9793f"/>'),
    D46: s('<path d="M28 58L14 42c-5-7 4-13 10-7l10 10V18c0-9 12-9 12 0V12c0-9 12-9 12 0v6c0-9 12-9 12 0v8c0-8 11-8 11 0v38c0 20-10 30-26 30S36 80 28 58z" fill="#c9793f"/><path d="M46 18v24M58 18v24M70 26v18M38 66c10-8 24-8 32 0"/>'),
    D21: s('<path d="M6 50c14-16 28-26 36-22 4 2 6 4 8 4s4-2 8-4c8-4 22 6 36 22-12 18-28 26-44 26S18 68 6 50z" fill="#b8432f"/><path d="M16 50c12-6 22-8 34-6 12-2 22 0 34 6-10 9-22 12-34 12S26 59 16 50z" fill="#fbeccb"/><path d="M34 45v13M50 44v18M66 45v13" stroke-width="2.5"/>'),
    Q3: s('<path d="M20 52l-8 42M80 52l8 42M34 52l-3 32M66 52l3 32" stroke-width="13"/><path d="M20 52l-8 42M80 52l8 42M34 52l-3 32M66 52l3 32" stroke="#8a5226" stroke-width="6"/><path d="M8 38h84v14H8z" fill="#a9652f"/><path d="M12 38c2-16 14-18 38-18s36 2 38 18z" fill="#2f5fa8"/><path d="M34 21v17M50 20v18M66 21v17" stroke="#e8a82c" stroke-width="6"/>'),
    X1: s('<path d="M6 66c0-26 20-38 44-38s44 12 44 38c0 10-6 14-14 14H20C12 80 6 76 6 66z" fill="#d99a48"/><path d="M28 40l10 16M46 35l10 18M65 38l9 16" stroke="#8a5226" stroke-width="6"/>')
  };
})();
const LID_SETS = [
  [['G17', '🦉', 'an owl'], ['I9', '🐍', 'a horned viper'], ['G43', '🐤', 'a quail chick']],
  [['D58', '🦶', 'a foot'], ['D46', '✋', 'a hand'], ['D21', '👄', 'a mouth']],
  [['Q3', '🪑', 'a stool'], ['V31', '🧺', 'a basket'], ['X1', '🍞', 'a loaf of bread']]
];
function scrollPuzzle(ctx) {
  const set = LID_SETS[once(ctx, 'lidSet', () => rnd(0, 2))];
  return {
    id: 'scrollcase', title: 'The scroll case', timer: 120,
    hints: () => [
      'Each picture on the lid matches one sign on the wall.',
      `Start with ${set[0][2]}. Find the sign shaped like it.`,
      `Tap them in order: ${set.map((s) => s[2]).join(', then ')}.`
    ],
    build(body, c) {
      body.appendChild(P('The lid has three pictures. Tap the matching signs on the wall, in the same order, to open it.'));
      const lid = h('div', 'lid');
      set.forEach((s) => lid.appendChild(h('div', 'lidpic', LID[s[0]] || `<img src="${ART.egypt_obj_basket}" alt="">`)));
      if (ART.egypt_item_scroll) lid.appendChild(h('div', 'lidscroll', `<img src="${ART.egypt_item_scroll}" alt="">`));
      body.appendChild(lid);
      let step = 0;
      const pool = shuffle(set.map((s) => s[0]).concat(shuffle(SET1.filter((x) => !set.some((s) => s[0] === x))).slice(0, 5)));
      const grid = h('div', 'signgrid');
      pool.forEach((code) => {
        const b = h('button', 'sbtn'); b.appendChild(signEl(code, { size: 64, grey: true }));
        b.onclick = () => {
          if (code === set[step][0]) {
            b.innerHTML = ''; b.appendChild(signEl(code, { size: 64 })); b.disabled = true;
            lid.children[step].classList.add('done'); step++; sfx('pick');
            if (step === 3) {
              c.solve('Click! The lid slides open.');
            }
          } else c.wrong('That one doesn\'t match the picture.');
        };
        grid.appendChild(b);
      });
      body.appendChild(grid);
    },
    onSolved() {
      ctx.give('scroll'); learnSigns(SET1);
      discover('scribes', 'Scribes', 'Only a few Egyptians could read and write. Scribes trained for years, copying signs on pieces of pottery and wooden boards.');
      talk([
        'My lesson scroll! Every sign in it stands for a sound, like a letter. The owl says m. The water ripple says n.',
        'I\'ve put all twelve in your journal. Tap the journal button any time. See how the wall signs are painted now? You can read them!',
        'Next, look at that line painted on the wall. Which end do you start reading from?'
      ]);
      ctx.refresh();
    }
  };
}

function directionPuzzle(ctx) {
  const rounds = once(ctx, 'dirRounds', () => {
    const a = rnd(0, 1) ? 'ltr' : 'rtl';
    return [{ dir: a, signs: shuffle(['G17', 'D58', 'G43', 'I9', 'D21']).slice(0, 4) }, { dir: a === 'ltr' ? 'rtl' : 'ltr', signs: shuffle(['G17', 'G43', 'I9', 'D46', 'S29']).slice(0, 4) }];
  });
  return {
    id: 'direction', title: 'Which way to read?', timer: 90,
    hints: ['Look at the owl, the chick and the snake. Which way are their faces pointing?', 'The animals face the START of the line, as if they are walking toward you.', `Round 1 starts on the ${rounds[0].dir === 'ltr' ? 'left' : 'right'}. Round 2 starts on the ${rounds[1].dir === 'ltr' ? 'left' : 'right'}.`],
    build(body, c) {
      let r = 0;
      const draw = () => {
        body.innerHTML = '';
        body.appendChild(P(`Egyptians could write left to right OR right to left. Tap the end of the line where reading starts. (${r + 1} of 2)`));
        const row = h('div', 'dirrow');
        const L = h('button', 'btn endbtn', '◀ Start here'); const R = h('button', 'btn endbtn', 'Start here ▶');
        row.append(L, lineEl(rounds[r].signs, 104, rounds[r].dir), R);
        body.appendChild(row);
        const ans = (side) => {
          if ((side === 'left') === (rounds[r].dir === 'ltr')) {
            sfx('pick'); r++;
            if (r < 2) { c.fb('Yes! The animals face the start.', 'good'); setTimeout(draw, 900); } else c.solve('Right both times! You read like a scribe.');
          } else c.wrong('Look at which way the animals face.');
        };
        L.onclick = () => ans('left'); R.onclick = () => ans('right');
      };
      draw();
    },
    onSolved() { discover('direction', 'Reading direction', 'Hieroglyphs can run left to right, right to left, or top to bottom. People and animals always face the start of the line.'); ctx.refresh(); }
  };
}

function doorPuzzle(ctx) {
  const ws = once(ctx, 'doorWords', () => shuffle(WORDS.filter((w) => w.set === 1)).slice(0, 2).map((w) => w.id));
  const steps = [{ eng: true, sounds: ['s', 'w', 'n'] }].concat(ws.map((id) => ({ w: wordById(id) })));
  return {
    id: 'doorpad', title: 'The door keypad', timer: 240,
    hints: () => {
      const s = steps[Math.min(ctx.flag('doorStep') || 0, 2)];
      const snd = s.eng ? s.sounds : s.w.sounds;
      return ['Each sound has its own sign. Your journal shows them all.', `The sounds are: ${snd.join(' + ')}. Find each one on the keypad.`, `Tap: ${snd.map((k) => SIGNS[SET1.find((c) => SIGNS[c].key === k)].pic).join(', then ')}.`];
    },
    build(body, c) {
      const draw = () => {
        const step = ctx.flag('doorStep') || 0;
        body.innerHTML = '';
        const s = steps[step];
        if (s.eng) body.appendChild(P('<b>Warm-up:</b> spell the English word <b>SUN</b> by its sounds: s + u + n. (The quail chick says w, oo or u.)'));
        else body.appendChild(P(`<b>Word ${step} of 2:</b> real scribes wrote Egyptian! Spell the Egyptian word for <b>${s.w.mean.toUpperCase()}</b>. It is said <b>${s.w.say}</b>: sounds ${s.w.sounds.join(' + ')}.`));
        const snd = s.eng ? s.sounds : s.w.sounds;
        const kp = keypad(body, SET1, {
          showKeys: true, slots: snd.length,
          onChange(codes) {
            if (codes.length < snd.length) return;
            if (sameSounds(codes, snd)) {
              sfx('pick');
              if (!s.eng) { const box = h('div'); body.appendChild(box); revealWord(box, s.w); }
              else c.fb('SUN! Ba claps his wings.', 'good');
              if (step < 2) { ctx.flag('doorStep', step + 1); setTimeout(draw, s.eng ? 1100 : 2600); }
              else { c.solve('The keypad glows. The door rumbles open!'); }
            } else { c.wrong('Those sounds don\'t spell it. Undo and try again.'); }
          }
        });
        if (!s.eng) kp.ctl.appendChild(h('span', 'muted small', 'Egyptian words are written the way scribes wrote them.'));
      };
      draw();
    },
    solveDelay: 2600,
    onSolved() { ctx.finish(); }
  };
}

// =====================================================================
// 2. HALL OF NAMES
// =====================================================================
export const C2 = {
  n: 2, name: 'Hall of Names', puzzles: ['fallen', 'name', 'champollion', 'boyking'],
  intro: [
    { who: 'narrator', text: 'A long hall of royal statues. At the far end, a stone guardian snores. Actually snores.' },
    { who: 'avi', text: 'Is that statue... snoring?' },
    { who: 'ba', text: 'The Hall of Names! Signs have fallen off the wall over the centuries. Put them back and you\'ll know every sound sign there is.' }
  ],
  hint(ctx) {
    if (!ctx.solved('fallen')) return 'Fallen sign tiles are lying under the wall. Tap the wall.';
    if (!ctx.solved('name')) return 'The guardian wakes for anyone who writes their own name. Tap him.';
    if (!ctx.solved('champollion')) return 'Two statues have name plates: Ptolemy and Cleopatra. Can you tell which cartouche is which?';
    if (!ctx.solved('boyking')) return 'There\'s one more statue: the boy king.';
    if (!ctx.flag('doorOpen')) return 'Use the ankh key on the door. Tap it in your bag, then tap the door.';
    return 'Through the door!';
  },
  views: {
    main: {
      bg: 'hall_names',
      artLayout: { hall_names: {
        wall: { x: 455, y: 222, w: 280, h: 90 },
        guardian: { x: 515, y: 330, w: 160, h: 235 },
        cleo: { x: 5, y: 250, w: 115, h: 195 },
        ptolemy: { x: 205, y: 255, w: 110, h: 195 },
        tut: { x: 1045, y: 250, w: 130, h: 195 },
        door: { x: 1050, y: 160, w: 82, h: 225, paintedOn: true, cls: 'label-top' },
        secret: { x: 860, y: 520, w: 50, h: 45 },
        _lights: [{ x: 280, y: 250, r: 340 }, { x: 907, y: 250, r: 340 }]
      } },
      decor(box) { box.appendChild(h('div', 'door-slab')); },
      spots: [
        { id: 'wall', x: 360, y: 90, w: 460, h: 120, face: () => lineEl(SET2.slice(0, 8), 30, 'ltr', { grey: true }), label: 'Wall of signs', tap: (ctx) => ctx.puzzle(fallenPuzzle(ctx)) },
        { id: 'guardian', art: (ctx) => (ctx.solved('name') ? 'egypt_char_guardian_awake' : 'egypt_char_guardian_asleep'), x: 960, y: 230, w: 150, h: 230, face: (ctx) => (ctx.solved('name') ? '🗿' : '😴'), label: (ctx) => (ctx.solved('name') ? 'Guardian (awake)' : 'Guardian (asleep)'),
          react: (ctx) => (ctx.solved('name') ? [['egypt_char_guardian_sneeze', 900]] : null),
          tap(ctx) {
            if (!ctx.solved('fallen')) { sfx('snore'); toast('Zzzz... The guardian is fast asleep.'); return; }
            if (!ctx.solved('name')) { ctx.puzzle(namePuzzle(ctx)); return; }
            if (!ctx.solved('champollion') || !ctx.solved('boyking')) { talk(['Guardian: "Hmph. Show me you know the names of the kings, and the key is yours."']); return; }
            if (!ctx.flag('gotKey')) { ctx.flag('gotKey', true); ctx.give('ankh'); setTimeout(() => sfx('sneeze'), 1200); talk(['Guardian: "You know your kings. Take the ankh key, the sign of life." He sneezes. Dust everywhere.']); return; }
            toast('The guardian gives you a dusty thumbs-up.');
          } },
        { id: 'ptolemy', art: 'egypt_char_statue_king', x: 120, y: 250, w: 130, h: 210, face: '🗿', label: 'PTOLEMY', when: (ctx) => ctx.solved('name'), tap: (ctx) => ctx.puzzle(champPuzzle(ctx)) },
        { id: 'cleo', art: 'egypt_char_statue_queen', x: 270, y: 250, w: 130, h: 210, face: '🗿', label: 'CLEOPATRA', when: (ctx) => ctx.solved('name'), tap: (ctx) => ctx.puzzle(champPuzzle(ctx)) },
        { id: 'tut', art: 'egypt_char_statue_boyking', x: 760, y: 250, w: 140, h: 210, face: '👑', label: 'The boy king', when: (ctx) => ctx.solved('champollion'), tap: (ctx) => ctx.puzzle(boyPuzzle(ctx)) },
        { id: 'door', x: 530, y: 330, w: 120, h: 210, art: 'egypt_ui_door_stone', face: '🚪', label: 'Door',
          tap(ctx, sel) {
            if (sel === 'ankh') { ctx.take('ankh'); ctx.flag('doorOpen', true); sfx('door'); talk(['The ankh key fits! The door swings open.']).then(() => ctx.finish()); return; }
            toast(ctx.has('ankh') ? 'Tap the ankh key in your bag, then the door.' : 'Locked. There\'s an ankh-shaped keyhole.');
          } },
        { id: 'secret', secret: true, x: 430, y: 470, w: 60, h: 50, art: 'egypt_obj_secret_doodle', face: '✏️', cls: 'tiny', hideLabel: true,
          tap(ctx) { ctx.secret(); talk(['Behind the statue: a doodle of a grumpy boss, scratched by a bored workman! Real tomb workers left doodles like this on bits of stone. You found the secret!']); discover('doodle', 'Workmen\'s doodles', 'Tomb workers sketched cats, kings and even their bosses on flakes of limestone called ostraca. Thousands have been found.'); } }
      ]
    }
  }
};

function fallenPuzzle(ctx) {
  const rounds = once(ctx, 'fallenRounds', () => { const s = shuffle(SET2); return [s.slice(0, 7), s.slice(7)]; });
  return {
    id: 'fallen', title: 'The fallen signs', timer: 300,
    hints: ['Each space on the wall says a sound and what its sign shows. Match the picture.', 'Tap a fallen tile, then tap the space whose picture name matches it.', 'Read the picture names slowly: a vulture, a forearm, a cobra... each tile is one of those pictures.'],
    build(body, c) {
      let r = ctx.flag('fallenR') || 0; let sel = null;
      const draw = () => {
        body.innerHTML = '';
        body.appendChild(P(`Tap a fallen sign, then tap the space where it belongs. (${r + 1} of 2)`));
        const wall = h('div', 'slots');
        const tiles = h('div', 'tiles');
        const left = new Set(rounds[r]);
        rounds[r].forEach((code) => {
          const s = h('button', 'slot');
          s.innerHTML = `<b>${SIGNS[code].key}</b><span>${SIGNS[code].pic}</span>`;
          s.onclick = () => {
            if (!sel) { toast('Pick a fallen tile first.'); return; }
            if (sel.code === code) {
              s.innerHTML = ''; s.appendChild(signEl(code, { size: 62 })); s.appendChild(h('span', null, SIGNS[code].key)); s.disabled = true;
              sel.el.remove(); left.delete(code); sel = null; learnSigns([code]); sfx('pick');
              if (!left.size) {
                r++; ctx.flag('fallenR', r);
                if (r < 2) { c.fb('The wall is half fixed!', 'good'); setTimeout(draw, 900); } else c.solve('Every sound sign is back on the wall!');
              }
            } else { c.wrong('That tile doesn\'t fit there.'); sel.el.classList.remove('sel'); sel = null; }
          };
          wall.appendChild(s);
        });
        shuffle(rounds[r]).forEach((code) => {
          const t = h('button', 'tile'); t.appendChild(signEl(code, { size: 62, grey: true }));
          t.onclick = () => { tiles.querySelectorAll('.tile').forEach((x) => x.classList.remove('sel')); t.classList.add('sel'); sel = { code, el: t }; sfx('tap'); };
          tiles.appendChild(t);
        });
        body.append(wall, tiles);
      };
      draw();
    },
    onSolved() { talk(['Wonderful! That\'s every sound sign scribes used. A few are sounds English doesn\'t even have. Don\'t worry, nobody alive is sure exactly how they sounded.', 'Now go and wake that lazy guardian. He opens up for anyone who writes their own name.']); ctx.refresh(); }
  };
}

function namePuzzle(ctx) {
  return {
    id: 'name', title: 'Write your name', timer: 150,
    hints: ['Your name has three sounds: A, V, I.', 'Egyptian had no V, so scribes used f, the horned viper. For A, use the vulture.', 'Tap: vulture, horned viper, reed leaf.'],
    build(body, c) {
      body.appendChild(P('Royal names were written inside a <b>cartouche</b>, a loop of rope. Write <b>A-V-I</b> in the cartouche. Egyptian had no V sound, so scribes used <b>f</b> instead.'));
      const kp = keypad(body, SOUND_SIGNS, {
        showKeys: false, slots: 3, size: 36,
        onChange(codes) {
          if (codes.length < 3) return;
          if (['G1', 'D36'].includes(codes[0]) && codes[1] === 'I9' && codes[2] === 'M17') {
            kp.out.innerHTML = ''; kp.out.appendChild(cartoucheEl(CARTOUCHES.avi.groups, 54));
            c.solve('AVI, in a real cartouche! The guardian stirs...');
          } else c.wrong('Not quite. A, then the f sign for V, then I. Check your journal.');
        }
      });
      kp.out.classList.add('in-cartouche');
    },
    solveDelay: 2000,
    onSolved() {
      trophy('name_in_stone');
      discover('cartouche', 'Cartouches', 'A cartouche is a loop of rope drawn around a king\'s or queen\'s name, to protect it forever. Egyptians had no V, so AVI uses the horned viper for f, the way later scribes spelled foreign names.');
      talk(['Guardian: "WHO WAKES ME? ...Avi? Never heard of you. But you write well." He yawns. "Prove you know the names of the kings, and I\'ll give you the key."', 'Ba: The statues of Ptolemy and Cleopatra lived about a thousand years after me. I\'ve had a lot of visitors. Go and match their names.']);
      ctx.refresh();
    }
  };
}

function champPuzzle(ctx) {
  const v = once(ctx, 'champ', () => ({ order: rnd(0, 1), q: pick([['P', 'Q3', 'stool'], ['L', 'E23', 'lion'], ['O', 'V4', 'lasso']]) }));
  return {
    id: 'champollion', title: 'Champollion\'s trick', timer: 200,
    hints: () => [
      (ctx.flag('champStep') || 0) === 0 ? 'Ptolemy starts with P. Which cartouche starts with the stool (p)?' : 'Find a sign that appears in BOTH cartouches.',
      (ctx.flag('champStep') || 0) === 0 ? 'Cleopatra starts with a K sound: the sandy hill. Ptolemy starts with the stool.' : `The ${v.q[0]} sound is the ${v.q[2]}.`,
      (ctx.flag('champStep') || 0) === 0 ? `Ptolemy is cartouche ${v.order === 0 ? 'A' : 'B'}.` : `Tap the ${v.q[2]}.`
    ],
    build(body, c) {
      const draw = () => {
        const step = ctx.flag('champStep') || 0;
        body.innerHTML = '';
        const names = v.order === 0 ? ['ptolemy', 'cleopatra'] : ['cleopatra', 'ptolemy'];
        const cart = h('div', 'cartrow');
        names.forEach((n, i) => { const b = h('div', 'cartbox'); b.appendChild(h('b', null, i ? 'B' : 'A')); b.appendChild(cartoucheEl(CARTOUCHES[n].groups, 52)); cart.appendChild(b); });
        if (step === 0) {
          body.appendChild(P('In 1822, Jean-François Champollion cracked hieroglyphs by comparing these two names. Which cartouche says <b>PTOLEMY</b>?'));
          body.appendChild(cart);
          choices(body, [{ html: 'Cartouche A', ok: v.order === 0 }, { html: 'Cartouche B', ok: v.order === 1 }], (o) => {
            if (o.ok) { sfx('pick'); ctx.flag('champStep', 1); c.fb('Yes! It starts with the stool, p.', 'good'); setTimeout(draw, 1000); } else c.wrong('Look at the first sign. What sound does PTOLEMY start with?');
          });
        } else {
          body.appendChild(P(`Both names share some sounds. Which sign says <b>${v.q[0]}</b> in both names?`));
          body.appendChild(cart);
          const opts = shuffle(['Q3', 'E23', 'V4', 'N29', 'S29', 'D46']);
          const grid = h('div', 'signgrid small');
          opts.forEach((code) => {
            const b = h('button', 'sbtn'); b.appendChild(signEl(code, { size: 46 }));
            b.onclick = () => (code === v.q[1] ? c.solve(`The ${v.q[2]}! Champollion spotted the same signs in the same sounds, and the code began to crack.`) : c.wrong('That sign isn\'t in both names.'));
            grid.appendChild(b);
          });
          body.appendChild(grid);
        }
      };
      draw();
    },
    solveDelay: 2400,
    onSolved() {
      if ((ctx.cs.meta.champollion || {}).wrong === 0) trophy('champollion');
      discover('champollion', 'Champollion', 'Jean-François Champollion decoded hieroglyphs in 1822 by comparing the names Ptolemy and Cleopatra. One surprise: T is a bread loaf in Ptolemy but a hand in Cleopatra. Two different signs for the same sound!');
      ctx.refresh();
    }
  };
}

function boyPuzzle(ctx) {
  return {
    id: 'boyking', title: 'The boy king', timer: 120,
    hints: ['Amun was the king of the gods.', 'Would a scribe put a god first, or last?', 'Out of respect: the god\'s name goes first.'],
    build(body, c) {
      body.appendChild(P('This is the cartouche of <b>Tutankhamun</b>, who became king at about 9 years old. His name is said <b>Tut-ankh-amun</b>, "living image of Amun". But look: the first signs spell <b>i-m-n</b>, Amun! Why is Amun written first?'));
      const [pic, side] = beside(body, 'egypt_char_statue_boyking', 'tall');
      const b = h('div', 'cartrow'); b.appendChild(cartoucheEl(CARTOUCHES.tut.groups, 70)); side.appendChild(b);
      choices(side, shuffle([
        { html: 'Out of respect: a god\'s name goes first', ok: true },
        { html: 'The scribe made a mistake', ok: false },
        { html: 'Tutankhamun didn\'t like his name', ok: false }
      ]), (o) => (o.ok ? c.solve('Exactly. Scribes moved a god\'s name to the front to honour it, even if it was said last.') : c.wrong('Hmm, scribes were very careful. Think about Amun being a god.')), 'stack');
    },
    solveDelay: 2400,
    onSolved() {
      discover('tut', 'Tutankhamun', 'Tutankhamun ruled about 3,300 years ago. His tomb in the Valley of the Kings was found almost untouched in 1922, full of gold.');
      talk(['Now the guardian owes you that key. Go and ask him!']); ctx.refresh();
    }
  };
}

// =====================================================================
// 3. TREASURY
// =====================================================================
export const C3 = {
  n: 3, name: 'Treasury', puzzles: ['count', 'ledger', 'trade', 'crew', 'fewest'],
  intro: [
    { who: 'narrator', text: 'Chests, jars, gold rings and sacks of grain, piled to the ceiling.' },
    { who: 'avi', text: 'Whoa! That\'s a LOT of treasure!' },
    { who: 'ba', text: 'The king\'s treasury! A scribe\'s real job was counting things. Bread, beer, grain, tools. Let me teach you Egyptian numbers.' }
  ],
  hint(ctx) {
    if (!ctx.solved('count')) return 'Start with the open chest of rings. Count them!';
    if (!ctx.solved('ledger')) return 'The scribe added things up on his tally board, but he made a mistake. Find it!';
    if (!ctx.solved('trade')) return 'A trader wants to swap. Tap the goat.';
    if (!ctx.solved('crew')) return 'The baker needs help paying the crew. Tap the bread.';
    return 'The treasure door has a number lock. Tap it.';
  },
  views: {
    main: {
      bg: 'treasury',
      artLayout: { treasury: {
        chest: { x: 1020, y: 365, w: 160, h: 255, paintedOn: true },
        great: { x: 0, y: 485, w: 215, h: 275, paintedOn: true },
        tally: { x: 690, y: 575, w: 260, h: 85, paintedOn: true },
        goat: { x: 345, y: 600, w: 110, h: 110 },
        bread: { x: 480, y: 600, w: 110, h: 110 },
        door: { x: 530, y: 170, w: 120, h: 140 },
        secret: { x: 590, y: 548, w: 45, h: 40 },
        _lights: [{ x: 10, y: 180, r: 380 }, { x: 1175, y: 180, r: 380 }]
      } },
      decor(box) { box.appendChild(h('div', 'door-slab')); },
      spots: [
        { id: 'chest', art: 'egypt_obj_chest_open', x: 90, y: 380, w: 150, h: 130, face: '🧰', label: 'Open chest', tap: (ctx) => ctx.puzzle(countPuzzle(ctx)) },
        { id: 'tally', art: 'egypt_obj_tallyboard', x: 300, y: 170, w: 160, h: 120, face: '📋', label: 'Tally board', when: (ctx) => ctx.solved('count'), tap: (ctx) => ctx.puzzle(ledgerPuzzle(ctx)) },
        { id: 'goat', art: 'egypt_item_goat', x: 760, y: 400, w: 120, h: 120, face: '🐐', label: 'Trader\'s goat', when: (ctx) => ctx.solved('ledger'), tap: (ctx) => ctx.puzzle(tradePuzzle(ctx)) },
        { id: 'bread', art: 'egypt_item_bread', x: 920, y: 400, w: 120, h: 120, face: '🍞', label: 'Baker\'s basket', when: (ctx) => ctx.solved('trade'), tap: (ctx) => ctx.puzzle(crewPuzzle(ctx)) },
        { id: 'door', x: 530, y: 330, w: 120, h: 210, art: 'egypt_obj_numberlock', face: '🔐', label: 'Number lock', tap(ctx) { if (!ctx.solved('crew')) { talk(['A number lock! Practice on the treasure first. Start with the open chest.']); return; } ctx.puzzle(fewestPuzzle(ctx)); } },
        { id: 'great', art: 'egypt_obj_great_chest', x: 1000, y: 150, w: 130, h: 120, face: '💰', label: 'Great chest', when: (ctx) => ctx.solved('ledger'), tap: (ctx) => ctx.puzzle(bigPuzzle(ctx)) },
        { id: 'secret', secret: true, x: 250, y: 560, w: 60, h: 50, art: 'egypt_obj_secret_mouse', face: '🐭', cls: 'tiny', hideLabel: true,
          tap(ctx) { ctx.secret(); talk(['A mouse, nibbling the king\'s grain! Egyptians kept cats partly to chase mice like this one. You found the secret!']); discover('mouse', 'Mice and cats', 'Grain stores attracted mice, which is one reason Egyptians loved cats. Some cats were even mummified.'); } }
      ]
    }
  }
};

const ANSWER = (c, pad, target, okMsg, check, where) => {
  const b = h('button', 'btn primary', 'Check'); b.onclick = () => (check ? check() : pad.value() === target) ? c.solve(okMsg) : c.wrong('Not that number. Count again!');
  (where || c.body).appendChild(b);
};

// Little drawn pieces for the treasury puzzles (no emoji next to the painted art).
const SACK = '<svg class="trade-pic" viewBox="0 0 40 44" aria-hidden="true"><path d="M13 12C3 20 2 40 8 42h24c6-2 5-22-5-30z" fill="#d8b478" stroke="#6a4218" stroke-width="2.5"/><path d="M12 12h16M14 4l3 8M26 4l-3 8M20 3v9" stroke="#6a4218" stroke-width="2.5" stroke-linecap="round"/><path d="M20 36V21M20 26l-5-4M20 26l5-4M20 32l-5-4M20 32l5-4" stroke="#9a6a1c" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>';
const tradePic = (key) => (ART[key] ? `<img class="trade-pic" src="${ART[key]}" alt="">` : '');

// Bags of rings are poured together as signs. Ten strokes can be tied into a hobble, and ten hobbles into a coil:
// the way a scribe really added, and the "carry" of modern sums. Two totals, the second one past a hundred.
function countPuzzle(ctx) {
  const jobs = once(ctx, 'ringBags', () => {
    const make = (lo, hi, past) => { for (;;) { const a = rnd(lo, hi), b = rnd(lo, hi), ones = a % 10 + b % 10; if (ones >= 11 && ones <= 16 && (past ? a + b > 105 : a + b < 96)) return [a, b]; } };
    return [make(16, 58, false), make(45, 78, true)];
  });
  const total = (j) => j[0] + j[1];
  return {
    id: 'count', title: 'Count the treasure', timer: 240,
    hints: () => {
      const j = jobs[Math.min(ctx.flag('ringJob') || 0, 1)], ones = j[0] % 10 + j[1] % 10;
      return ['Tap ten strokes, and they turn into one hobble. Ten hobbles turn into one coil.', `There are ${ones} strokes. Tie up ten, and ${ones - 10} are left over.`, `${j[0]} + ${j[1]} = ${total(j)}.`];
    },
    build(body, c) {
      const draw = () => {
        const n = ctx.flag('ringJob') || 0, j = jobs[n];
        body.innerHTML = '';
        body.appendChild(P(`Two bags of gold rings go into one chest (${n + 1} of 2). Tie the signs into bundles: <b>10 strokes</b> make a hobble${n ? ', and <b>10 hobbles</b> make a <b>coil</b> of rope, 100' : ''}. Then say how many rings there are in all.`));
        const bags = h('div', 'ringbags');
        j.forEach((v, i) => { const b = h('div', 'ringbag', tradePic('egypt_item_sack') || SACK); b.appendChild(h('b', null, `${v}<small>rings</small>`)); if (i) bags.appendChild(h('i', null, '+')); bags.appendChild(b); });
        if (ART.egypt_obj_chest_open) bags.append(h('i', null, '➜'), h('div', 'ringchest', `<img src="${ART.egypt_obj_chest_open}" alt="">`));
        body.appendChild(bags);
        const mat = h('div', 'ringmat'); body.appendChild(mat);
        const heap = { V1: 0, V20: Math.floor(j[0] / 10) + Math.floor(j[1] / 10), Z1: j[0] % 10 + j[1] % 10 }, UP = { Z1: 'V20', V20: 'V1' }, NAME = { V20: 'one hobble, 10', V1: 'one coil, 100' };
        const picked = { V20: new Set(), Z1: new Set() };
        const row = h('div', 'ringasks'); body.appendChild(row);
        const lay = (fresh) => {
          mat.innerHTML = '';
          ['V1', 'V20', 'Z1'].forEach((k) => {
            const grp = h('div', 'ringgrp ' + k);
            for (let i = 0; i < heap[k]; i++) {
              const b = h('button', 'ringsign' + (picked[k] && picked[k].has(i) ? ' on' : '') + (fresh === k && i === heap[k] - 1 ? ' fresh' : '')); b.dataset.k = k; b.appendChild(signEl(k, { size: 62 }));
              b.onclick = () => {
                if (!picked[k]) return;
                if (picked[k].has(i)) picked[k].delete(i); else picked[k].add(i);
                sfx('tap');
                if (picked[k].size === 10) { heap[k] -= 10; heap[UP[k]]++; picked[k].clear(); picked.V20.clear(); sfx('pick'); c.fb(`Ten tied up! They make ${NAME[UP[k]]}.`, 'good'); lay(UP[k]); }
                else { lay(); c.fb(`${picked[k].size} of 10 picked.`, 'info'); }
              };
              grp.appendChild(b);
            }
            mat.appendChild(grp);
          });
          const tidy = heap.Z1 < 10 && heap.V20 < 10;
          row.innerHTML = '';
          if (!tidy) { row.appendChild(h('div', 'muted', heap.Z1 >= 10 ? 'There are ten or more strokes. Tap ten of them to tie a bundle.' : 'Now there are ten or more hobbles. Tap ten of them to make a coil.')); return; }
          const t = total(j), swap = Math.floor(t / 100) * 100 + (t % 10) * 10 + Math.floor(t / 10) % 10;
          const opts = shuffle([...new Set([t, t - 10, swap, t + 10])].slice(0, 3));
          choices(row, opts.map((o) => ({ html: `${o} rings`, ok: o === t })), (o) => {
            if (!o.ok) { c.wrong('Read the bundles again: coils, then hobbles, then strokes.'); return; }
            if (n) { c.solve(`${t} rings! A scribe would be proud.`); return; }
            row.innerHTML = ''; ctx.flag('ringJob', 1); sfx('ok'); c.fb(`${t} rings! One more chest, and this one is bigger.`, 'good'); setTimeout(draw, 1300);
          });
        };
        lay();
      };
      if ((ctx.flag('ringJob') || 0) > 1) ctx.flag('ringJob', 0);
      draw();
    },
    onSolved() { ctx.refresh(); }
  };
}

// The tally board has three sums in signs, and the sleepy scribe got one wrong. Find it, then write the right number.
const GOODS = ['Bread', 'Beer jars', 'Grain sacks', 'Tools', 'Honey pots', 'Linen'];
function ledgerPuzzle(ctx) {
  const v = once(ctx, 'ledgerRows', () => {
    const names = shuffle(GOODS).slice(0, 3), bad = rnd(0, 2);
    const rows = names.map((name, i) => {
      for (;;) {
        const a = rnd(14, 57), b = rnd(12, 38), carry = a % 10 + b % 10 >= 11; if (a + b > 95 || !carry) continue;
        return { name, a, b, says: a + b + (i === bad ? pick([-10, -10, 10, -1]) : 0) };
      }
    });
    return { rows, bad };
  });
  const R = v.rows[v.bad], ans = R.a + R.b;
  return {
    id: 'ledger', title: 'The scribe\'s mistake', timer: 240,
    hints: ['Work out each row: read the two numbers, add them, then check the total.', `The mistake is in the ${R.name.toLowerCase()} row. It starts with ${R.a} and ${R.b}.`, `${R.a} + ${R.b} = ${ans}. That is ${Math.floor(ans / 10)} hobbles and ${ans % 10} strokes.`],
    build(body, c) {
      const find = () => {
        body.innerHTML = '';
        body.appendChild(P('The scribe added up the treasure yesterday, but he was very sleepy. One of his three totals is <b>wrong</b>. Read the signs, check his sums, and tap the wrong row.'));
        const board = h('div', 'ledger');
        ['', 'In the morning', 'Then came', 'He wrote'].forEach((t) => board.appendChild(h('small', null, t)));
        v.rows.forEach((r, i) => {
          const b = h('button', 'ledrow'); b.appendChild(h('b', null, r.name));
          [r.a, r.b, r.says].forEach((n, k) => { const s = h('span', k === 2 ? 'tot' : ''); s.appendChild(numberEl(n, 46)); b.appendChild(s); });
          b.onclick = () => { if (i !== v.bad) { c.wrong(`The ${r.name.toLowerCase()} row is right. Check another one.`); return; } sfx('pick'); c.fb('You found it! Now write the right total.', 'good'); fix(); };
          board.appendChild(b);
        });
        body.appendChild(board);
      };
      const fix = () => {
        body.innerHTML = '';
        body.appendChild(P(`<b>${R.name}:</b> these two numbers should make what total? Write it in signs.`));
        const sum = h('div', 'ledsum'); sum.append(numberEl(R.a, 54), h('i', null, '+'), numberEl(R.b, 54), h('i', null, '= ?')); body.appendChild(sum);
        const pad = numpad(body);
        ANSWER(c, pad, ans, `${ans}. The tally board is right again!`);
      };
      find();
    },
    onSolved() { discover('numbers', 'Egyptian numbers', 'Egyptians had signs for 1, 10, 100, 1,000 and more, and repeated each sign as many times as needed. There was no zero sign: you just left that sign out.'); ctx.refresh(); }
  };
}

const ANIMALS = [['goat', '', 5], ['milk goat', '', 6], ['fine goat', '', 8], ['prize goat', '', 12]]; // the goat is the animal painted in the room
function tradePuzzle(ctx) {
  const v = once(ctx, 'trade', () => { const a = pick(ANIMALS); const k = rnd(1, Math.floor((a[2] - 1) / 2)); return { a, k, ans: a[2] - 2 * k }; });
  const [name, , val] = v.a, emo = /goat/.test(name) ? tradePic('egypt_item_goat') : '';
  return {
    id: 'trade', title: 'The trader', timer: 200,
    hints: [`Work out what ${v.k} sacks are worth first.`, `${v.k} sacks × 2 deben = ${2 * v.k} deben. The ${name} is worth ${val}.`, `${val} − ${2 * v.k} = ${v.ans} loaves.`],
    build(body, c) {
      body.appendChild(P(`Egypt had no coins. Things were valued in <b>deben</b> of copper. You trade your ${name} for <b>${v.k} sack${v.k > 1 ? 's' : ''}</b> of grain. How many loaves should the trader give you to make it fair?`));
      const [prices, side] = beside(body, null, 'prices');
      [[emo, 'A ' + name, val], [tradePic('egypt_item_grain') || SACK, 'A sack of grain', 2], [tradePic('egypt_item_bread'), 'A loaf of bread', 1]]
        .forEach(([p, t, d]) => prices.appendChild(h('div', 'price', `${p}<span>${t}<b>${d} deben</b></span>`)));
      const pad = numpad(side);
      ANSWER(c, pad, v.ans, `${v.ans} loaves. A fair trade!`, null, side);
    },
    onSolved() { discover('deben', 'Deben', 'A deben was a weight of copper, about 91 grams. Prices were counted in deben even when people swapped goats for grain.'); ctx.refresh(); }
  };
}

function crewPuzzle(ctx) {
  const v = once(ctx, 'crew', () => { const crew = rnd(3, 9); const d = rnd(5, 25); return { crew, d, has: crew * 10 - d }; });
  return {
    id: 'crew', title: 'Pay the crew', timer: 200,
    hints: [`First work out how many loaves the whole crew needs.`, `${v.crew} workers × 10 loaves = ${v.crew * 10} loaves.`, `${v.crew * 10} − ${v.has} = ${v.d}.`],
    build(body, c) {
      body.appendChild(P(`Tomb workers were paid in bread and beer. The crew has <b>${v.crew} workers</b>, and each gets <b>10 loaves</b>. The baker has baked <b>${v.has}</b>. How many <b>more</b> loaves does the baker need to bake? Answer in signs.`));
      const [pic, side] = beside(body, 'egypt_item_bread');
      pic.appendChild(h('div', 'plaque', `<b>${v.has}</b> loaves baked`));
      const pad = numpad(side);
      ANSWER(c, pad, v.d, `${v.d} more loaves. Everyone gets paid!`, null, side);
    },
    onSolved() { discover('pay', 'Paid in bread', 'The workmen who built royal tombs lived in the village of Deir el-Medina and were paid in grain, bread and beer. When pay was late they went on strike, the first strike we know of in history.'); ctx.refresh(); }
  };
}

// The painted gold lock. Its three round windows show [text, class].
function lockPlate(windows) {
  const p = h('div', 'lockplate');
  windows.forEach(([t, cls], i) => p.appendChild(h('span', `win w${i} ${cls}`, t)));
  return p;
}
function fewestPuzzle(ctx) {
  const v = once(ctx, 'fewest', () => { const a = rnd(1, 4), b = rnd(1, 4), cc = rnd(1, 4); return { n: a * 100 + b * 10 + cc, k: a + b + cc }; });
  return {
    id: 'fewest', title: 'The number lock', timer: 200,
    hints: [`Use as few signs as possible: big signs first.`, `${v.n} is ${Math.floor(v.n / 100)} hundreds, ${Math.floor(v.n / 10) % 10} tens and ${v.n % 10} ones.`, `${Math.floor(v.n / 100)} coils, ${Math.floor(v.n / 10) % 10} hobbles, ${v.n % 10} strokes.`],
    build(body, c) {
      body.appendChild(P(`The lock says: <b>"Write ${v.n} using exactly ${v.k} signs."</b> The <b>coil of rope</b> means 100.`));
      const [plate, side] = beside(body, null);
      plate.appendChild(lockPlate(String(v.n).split('').map((d) => [d, 'num'])));
      const info = h('div', 'muted'); side.appendChild(info);
      const pad = numpad(side, { onChange: (e) => { info.textContent = `Signs used: ${e.length} of ${v.k}`; } });
      ANSWER(c, pad, v.n, 'Click, clunk, CLANK. The lock opens!', () => {
        if (pad.value() !== v.n) return false;
        if (pad.count() !== v.k) { c.fb(`Right number, but use exactly ${v.k} signs.`, 'info'); return false; }
        return true;
      }, side);
    },
    solveDelay: 1800,
    onSolved() {
      S.treasuryCode = v.n; save(); ctx.give('weights');
      talk([`Inside the lock: a set of copper deben weights! Keep them. And remember that number, ${v.n}. I wrote it in your journal.`]).then(() => {
        const cs = ctx.cs; const timerOn = timerMode() !== 'off';
        if (timerOn && C3.puzzles.every((id) => !(cs.meta[id] && cs.meta[id].timedOut))) trophy('royal_accountant');
        ctx.finish();
      });
    }
  };
}

function bigPuzzle(ctx) {
  const v = once(ctx, 'big', () => { const x = rnd(1101, 1999); return { x, opts: shuffle([x, x + 100, x - 10]) }; });
  return {
    id: 'big', title: 'The great chest', timer: 0,
    hints: ['The lotus means 1,000.', 'Add the lotus, then coils (100), hobbles (10) and strokes (1).', `It says ${v.x.toLocaleString()}.`],
    build(body, c) {
      body.appendChild(P('A bonus! The great chest is labelled with a huge number. The <b>lotus</b> means 1,000. How many beads are inside?'));
      const [, side] = beside(body, 'egypt_obj_chest_open', 'wide');
      const board = h('div', 'board'); board.appendChild(numberEl(v.x, 72)); side.appendChild(board);
      choices(side, v.opts.map((o) => ({ html: o.toLocaleString(), ok: o === v.x })), (o) => (o.ok ? c.solve(`${v.x.toLocaleString()} beads!`) : c.wrong('Add it up again.')));
    },
    onSolved() { trophy('big_numbers'); if (!S.seen.bigGems) { S.seen.bigGems = 1; addGems(5, 'Great chest'); } ctx.refresh(); }
  };
}

// =====================================================================
// 4. HALL OF THE GODS AND JUDGMENT
// =====================================================================
export const C4 = {
  n: 4, name: 'Hall of the Gods and Judgment', puzzles: ['gods', 'stars', 'judges', 'scales', 'door'],
  start: 'gallery',
  onStart(ctx) { if (!ctx.flag('gaveWeights')) { ctx.flag('gaveWeights', true); ctx.cs.inv.push('weights'); save(); } }, // carried over from the treasury
  intro: [
    { who: 'narrator', text: 'A huge pillared hall. Six empty niches line the walls. The ceiling is dark blue, painted with stars.' },
    { who: 'avi', text: 'Are those stars painted on the ceiling?' },
    { who: 'ba', text: 'The Hall of the Gods! And at the back, the Hall of Judgment, where every heart is weighed. This is the last door, Avi.' }
  ],
  hint(ctx) {
    if (!ctx.solved('gods')) return 'Put the god statues back in their niches. Tap the niches.';
    if (!ctx.solved('stars')) return 'Look up! The star ceiling has two dials.';
    if (!ctx.solved('judges')) return 'Go to the back of the hall and talk to the judges.';
    if (!ctx.solved('scales')) return 'Now the scales. Bring the deben weights and the feather.';
    return 'The great door. Three locks, one last time.';
  },
  views: {
    gallery: {
      bg: 'gallery_gods',
      artLayout: { gallery_gods: {
        niches: { x: 155, y: 276, w: 875, h: 210, paintedOn: true },
        ceiling: { x: 200, y: 0, w: 800, h: 140, paintedOn: true },
        secret: { x: 990, y: 640, w: 50, h: 45 }
      } },
      arrows: [{ side: 'right', label: 'Hall of Judgment', to: 'judgment' }],
      spots: [
        { id: 'niches', art: 'egypt_obj_niche', x: 200, y: 200, w: 520, h: 180, face: '🏛️', label: 'Six empty niches', tap: (ctx) => ctx.puzzle(godsPuzzle(ctx)) },
        { id: 'ceiling', art: 'egypt_obj_star_ceiling_panel', x: 760, y: 40, w: 300, h: 130, face: '✨', label: 'Star ceiling', when: (ctx) => ctx.solved('gods'), tap: (ctx) => ctx.puzzle(starsPuzzle(ctx)) },
        { id: 'secret', secret: true, x: 1080, y: 520, w: 60, h: 50, art: 'egypt_obj_secret_bastet', face: '🐈', cls: 'tiny', hideLabel: true,
          tap(ctx) { ctx.secret(); talk(['A little cat statue, hiding in the shadows: Bastet, goddess of cats, homes and protection! You found the secret!']); discover('bastet', 'Bastet', 'Bastet was a goddess shown as a cat or a woman with a cat\'s head. She protected homes, mothers and children.'); } }
      ]
    },
    judgment: {
      bg: 'hall_judgment',
      artLayout: { hall_judgment: {
        judges: { x: 915, y: 175, w: 265, h: 290, paintedOn: true },
        osiris: { x: 0, y: 330, w: 160, h: 260 },
        scales: { x: 270, y: 430, w: 170, h: 220 },
        ammit: { x: 790, y: 520, w: 130, h: 120 },
        door: { x: 455, y: 300, w: 285, h: 305, paintedOn: true },
        _lights: [{ x: 357, y: 260, r: 360 }, { x: 840, y: 260, r: 360 }]
      } },
      arrows: [{ side: 'left', label: 'Gallery', to: 'gallery' }],
      decor(box) { box.appendChild(h('div', 'door-slab')); },
      spots: [
        { id: 'judges', art: 'egypt_char_judge_1_seated', x: 60, y: 150, w: 260, h: 150, face: '🧑‍⚖️', label: 'The judges', tap: (ctx) => ctx.puzzle(judgesPuzzle(ctx)) },
        { id: 'scales', art: 'egypt_obj_scales', x: 360, y: 300, w: 170, h: 200, face: '⚖️', label: 'The scales',
          tap(ctx) {
            if (!ctx.solved('judges')) { talk(['First the judges must question you. Then the weighing.']); return; }
            if (!ctx.solved('stars')) { talk(['The feather of Ma\'at goes on the other pan. It\'s hidden in the star ceiling, back in the gallery.']); return; }
            ctx.puzzle(scalesPuzzle(ctx));
          } },
        { id: 'osiris', art: 'egypt_char_osiris_seated', x: 860, y: 170, w: 150, h: 200, face: '🌿', label: 'Osiris', tap: () => talk(['Osiris, lord of the afterlife, sits on his throne. His skin is green, the colour of new plants and new life. He nods at you, very slightly.']) },
        { id: 'ammit', art: 'egypt_char_ammit_sulk', react: [['egypt_char_ammit_hopeful', 2600], ['egypt_char_ammit_sigh', 2000]], x: 590, y: 420, w: 130, h: 110, face: '🐊', label: 'Ammit', tap: () => talk(['Ammit: crocodile head, lion front, hippo back. She eats the hearts of people who lived badly.', 'She hasn\'t eaten in three thousand years. She looks very hopeful. Sorry, Ammit.']) },
        { id: 'door', x: 1030, y: 300, w: 120, h: 220, art: 'egypt_ui_door_stone', face: '🚪', label: 'The great door',
          tap(ctx) { if (!ctx.solved('scales')) { talk(['The great door won\'t open until your heart is weighed.']); return; } ctx.puzzle(finalPuzzle(ctx)); } }
      ]
    }
  }
};

function godsPuzzle(ctx) {
  const v = once(ctx, 'gods', () => {
    for (let tries = 0; tries < 50; tries++) {
      const order = shuffle(GODS.map((x) => x.id));
      const ra = order.indexOf('ra'), ho = order.indexOf('horus');
      const swap = order.slice(); swap[ra] = 'horus'; swap[ho] = 'ra';
      const name = (id) => GODS.find((x) => x.id === id).name;
      const cands = [];
      const near = (o, id, other) => Math.abs(o.indexOf(id) - o.indexOf(other)) === 1;
      ['anubis', 'thoth', 'osiris', 'isis'].forEach((o) => {
        cands.push({ t: `${name(o)} stands beside Ra.`, f: (a) => near(a, 'ra', o) });
        cands.push({ t: `${name(o)} does not stand beside Horus.`, f: (a) => !near(a, 'horus', o) });
      });
      cands.push({ t: 'The falcon with the double crown is not at an end.', f: (a) => a.indexOf('horus') !== 0 && a.indexOf('horus') !== 5 });
      cands.push({ t: 'The falcon with the sun disk is at an end.', f: (a) => a.indexOf('ra') === 0 || a.indexOf('ra') === 5 });
      cands.push({ t: 'Ra stands somewhere to the left of Horus.', f: (a) => a.indexOf('ra') < a.indexOf('horus') });
      const good = shuffle(cands.filter((cd) => cd.f(order) && !cd.f(swap)));
      if (good.length) {
        const filler = shuffle(cands.filter((cd) => cd.f(order) && cd.f(swap)))[0];
        return { order, clues: shuffle([good[0].t, (filler || good[1] || good[0]).t]) };
      }
    }
    return { order: ['ra', 'anubis', 'thoth', 'horus', 'osiris', 'isis'], clues: ['Ra stands somewhere to the left of Horus.', 'Thoth stands beside Horus.'] };
  });
  return {
    id: 'gods', title: 'Gods in their niches', timer: 300,
    hints: ['Each niche shows a clue to its god. Two niches are faded, and both falcons look alike.', 'Ra wears the sun disk. Horus wears the double crown. Use the two written clues to choose between their faded niches.', `From left to right: ${v.order.map((id) => GODS.find((x) => x.id === id).name).join(', ')}.`],
    build(body, c) {
      body.appendChild(P('Tap a statue, then tap the niche it belongs in. Each niche shows a clue. Two niches have faded, so use the written clues too.'));
      const clueBox = h('div', 'clues'); v.clues.forEach((t) => clueBox.appendChild(h('div', 'clue', t))); body.appendChild(clueBox);
      const placed = {}; let sel = null;
      const nichesEl = h('div', 'niches'); const tray = h('div', 'tray');
      const draw = () => {
        nichesEl.innerHTML = ''; tray.innerHTML = '';
        v.order.forEach((id, i) => {
          const gd = GODS.find((x) => x.id === id);
          const faded = id === 'ra' || id === 'horus';
          const n = h('button', 'niche' + (faded ? ' faded' : ''));
          n.innerHTML = placed[i] ? `${artOr('egypt_char_god_' + placed[i], GODS.find((x) => x.id === placed[i]).emoji)}<b>${GODS.find((x) => x.id === placed[i]).name}</b>` : `<small>${faded ? 'faded...' : gd.niche}</small>`;
          n.onclick = () => {
            if (placed[i]) { delete placed[i]; sfx('tap'); draw(); return; }
            if (!sel) { toast('Pick a statue first.'); return; }
            placed[i] = sel; sel = null; sfx('pick'); draw();
            if (Object.keys(placed).length === 6) {
              const wrongs = v.order.map((x, j) => placed[j] !== x);
              if (!wrongs.some(Boolean)) c.solve('Every god is home! The hall hums softly.');
              else { wrongs.forEach((w, j) => { if (w) delete placed[j]; }); c.wrong(`${wrongs.filter(Boolean).length} statues slid back out. Check the clues!`); draw(); }
            }
          };
          nichesEl.appendChild(n);
        });
        GODS.filter((gd) => !Object.values(placed).includes(gd.id)).forEach((gd) => {
          const t = h('button', 'statue' + (sel === gd.id ? ' sel' : ''), `${artOr('egypt_char_god_' + gd.id, gd.emoji)}<b>${gd.name}</b><small>${gd.look}<br>god of ${gd.rules}</small>`);
          t.onclick = () => { sel = gd.id; sfx('tap'); draw(); };
          tray.appendChild(t);
        });
      };
      body.append(nichesEl, tray); draw();
    },
    onSolved() { GODS.forEach((gd) => discover('god_' + gd.id, '', '')); ctx.refresh(); talk(['The gods are home. Now look up at the star ceiling.']); }
  };
}

// The two star groups, drawn with the ceiling's own five-pointed gold stars.
const CONSTELLATION = (() => {
  const star = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; d += (i ? 'L' : 'M') + (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); } return `<path d="${d}z"/>`; };
  const svg = (lines, stars) => `<svg viewBox="0 0 100 150" aria-hidden="true"><path class="ray" d="M50 2L66 26H57L53 146H47L43 26H34z"/><path class="join" d="${lines}"/><g class="st">${stars}</g></svg>`;
  return {
    sah: svg('M24 34L40 72L22 112M76 30L60 66L80 108M40 72L60 66M24 34L76 30', [[24, 34, 11], [76, 30, 10], [40, 72, 8], [50, 69, 8], [60, 66, 8], [22, 112, 9], [80, 108, 11]].map((a) => star(...a)).join('')),
    sop: svg('', star(50, 62, 34) + star(24, 104, 7) + star(76, 100, 7))
  };
})();
function starsPuzzle(ctx) {
  const v = once(ctx, 'starsV', () => ({ a: rnd(1, 7), b: rnd(1, 7), q: pick(['flood']) }));
  return {
    id: 'stars', title: 'The star ceiling', timer: 200,
    hints: () => [(ctx.flag('starStep') || 0) === 0 ? 'Three gods stand on each rim, but only one owns those stars. Turn each arrow to the right one.' : 'Sopdet rising meant the river was about to rise too.', (ctx.flag('starStep') || 0) === 0 ? 'Sah, the hunter\'s stars, belongs to Osiris. Sopdet, the brightest star, belongs to Isis.' : 'The flood season is Akhet.', (ctx.flag('starStep') || 0) === 0 ? 'Point Sah at Osiris and Sopdet at Isis. Then tap Lock the stars.' : 'Tap Akhet.'],
    build(body, c) {
      const draw = () => {
        body.innerHTML = '';
        if ((ctx.flag('starStep') || 0) === 0) {
          body.appendChild(P('Egyptians named star groups after gods. <b>Sah</b> (Orion) belonged to <b>Osiris</b>. <b>Sopdet</b> (Sirius, the brightest star) belonged to <b>Isis</b>. Turn each arrow to its god, then tap <b>Lock the stars</b>.'));
          const row = h('div', 'dials');
          const pos = { sah: ctx.flag('dialSah') || 0, sop: ctx.flag('dialSop') || 0 };
          const target = { sah: v.a, sop: v.b };
          // Three gods stand on each rim, so he has to know which one the stars belong to (it used to be the only name there).
          // The two extra places are worked out from the right one, never the top (where the arrow starts) and never next to it.
          const dial = (k, label, god, others) => {
            const d = h('div', 'dialbox');
            const ring = h('div', 'ring');
            const free = [1, 2, 3, 4, 5, 6, 7].filter((i) => i !== target[k] && Math.abs(i - target[k]) !== 1);
            const who = { [target[k]]: god, [free[target[k] % free.length]]: others[0], [free[(target[k] + 2) % free.length]]: others[1] };
            for (let i = 0; i < 8; i++) {
              const m = h('span', 'rim' + (who[i] ? ' god' : ''), who[i] ? `${artOr('egypt_char_god_' + who[i].toLowerCase(), '')}<b>${who[i]}</b>` : '★');
              m.style.transform = `translate(-50%,-50%) rotate(${i * 45}deg) translate(0,${who[i] ? -172 : -134}px) rotate(${-i * 45}deg)`; ring.appendChild(m);
            }
            const arrow = h('button', 'needle', CONSTELLATION[k]); arrow.setAttribute('aria-label', 'Turn ' + label);
            arrow.style.transform = `rotate(${pos[k] * 45}deg)`;
            arrow.onclick = () => {
              pos[k] = (pos[k] + 1) % 8; ctx.flag(k === 'sah' ? 'dialSah' : 'dialSop', pos[k]); sfx('tap');
              arrow.style.transform = `rotate(${pos[k] * 45}deg)`;
            };
            ring.appendChild(arrow); d.append(ring, h('b', null, label)); return d;
          };
          row.append(dial('sah', 'Sah (Orion)', 'Osiris', ['Isis', 'Horus']), dial('sop', 'Sopdet (Sirius)', 'Isis', ['Osiris', 'Ra']));
          body.appendChild(row);
          const lock = h('button', 'btn primary starlock', 'Lock the stars');
          lock.onclick = () => {
            const okSah = pos.sah === target.sah, okSop = pos.sop === target.sop;
            if (okSah && okSop) { ctx.flag('starStep', 1); sfx('pick'); c.fb('Both star groups line up!', 'good'); lock.disabled = true; setTimeout(draw, 1100); }
            else c.wrong(okSah ? 'Sah is right. Sopdet is not pointing at its god yet.' : okSop ? 'Sopdet is right. Sah is not pointing at its god yet.' : 'Neither arrow is pointing at its god yet. Read the top line again.');
          };
          row.appendChild(lock);
        } else {
          body.appendChild(P('Every year, <b>Sopdet</b> rose just before the sun after months out of sight. Soon after, the Nile flooded and made the fields rich. Which season began then?'));
          choices(body, shuffle([{ html: season('flood') + 'Akhet<br><small>flood</small>', ok: true }, { html: season('growing') + 'Peret<br><small>growing</small>', ok: false }, { html: season('harvest') + 'Shemu<br><small>harvest</small>', ok: false }]),
            (o) => (o.ok ? c.solve('Akhet, the flood season! A panel slides open...') : c.wrong('Think: what was the river about to do?')), 'seasons');
        }
      };
      draw();
    },
    solveDelay: 1800,
    onSolved() {
      ctx.give('feather'); trophy('stargazer');
      discover('stars', 'Stars and seasons', 'Egypt\'s year had three seasons: Akhet (flood), Peret (growing) and Shemu (harvest). The rising of Sopdet, the star Sirius, told them the flood was coming.');
      talk(['The feather of Ma\'at, goddess of truth and fairness! Take it to the Hall of Judgment.']); ctx.refresh();
    }
  };
}

function judgesPuzzle(ctx) {
  const qs = once(ctx, 'judgeQs', () => {
    const learned = SOUND_SIGNS.filter((c) => S.learned[c]);
    const sign = pick(learned.length >= 3 ? learned : SET1);
    const keys = shuffle(SOUND_SIGNS.filter((c) => c !== sign && SIGNS[c].key !== SIGNS[sign].key)).slice(0, 2).map((c) => SIGNS[c].key);
    const cart = pick(['ptolemy', 'cleopatra', 'tut']);
    const num = rnd(101, 999); const sw = Number(String(num).split('').reverse().join(''));
    const god = pick(GODS);
    const season = pick([['Which season began when Sopdet rose before the sun?', 'Akhet'], ['In which season were the crops harvested?', 'Shemu'], ['In which season did the seeds grow in the wet fields?', 'Peret']]);
    return [
      { q: 'What sound does this sign make?', sign, opts: shuffle([SIGNS[sign].key, ...keys]), a: SIGNS[sign].key },
      { q: 'Whose name is in this cartouche?', cart, opts: shuffle(['Ptolemy', 'Cleopatra', 'Tutankhamun']), a: CARTOUCHES[cart].name },
      { q: 'What number is this?', num, opts: shuffle([...new Set([num, sw === num ? num + 10 : sw, num + 100 > 999 ? num - 100 : num + 100])]), a: num },
      { q: `Who is the god of ${god.rules}?`, opts: shuffle(GODS.filter((x) => x.id !== god.id)).slice(0, 2).map((x) => x.name).concat(god.name).sort(), a: god.name },
      { q: season[0], opts: ['Akhet', 'Peret', 'Shemu'], a: season[1] },
      { q: 'Which of these can a truthful, kind person say?', opts: shuffle([pick(TRUE_SAYINGS), ...shuffle(SILLY_SAYINGS).slice(0, 2)]), a: null }
    ];
  });
  return {
    id: 'judges', title: 'The six judges', timer: 300,
    hints: () => {
      const i = ctx.flag('judgeI') || 0; const q = qs[Math.min(i, 5)];
      return ['Every question is about something you learned in the tomb. Your journal can help!', i === 5 ? 'Which one is something you could say proudly to a judge?' : 'Check your journal: Signs, Numbers, Gods or Discoveries.', i === 5 ? 'The one from the Book of the Dead: "I have not..." something bad.' : `The answer is ${q.a}.`];
    },
    build(body, c) {
      const draw = () => {
        const i = ctx.flag('judgeI') || 0;
        body.innerHTML = '';
        const q = qs[i];
        const [, side] = beside(body, 'egypt_char_judge_' + (i % 3 + 1) + '_seated', 'judgepic');
        side.appendChild(h('div', 'judgesay', `<small>Judge ${i + 1} of 6</small>${q.q}`));
        if (q.sign) side.appendChild(signEl(q.sign, { size: 120 }));
        if (q.cart) side.appendChild(cartoucheEl(CARTOUCHES[q.cart].groups, 54));
        if (q.num) { const nb = h('div', 'board'); nb.appendChild(numberEl(q.num, 64)); side.appendChild(nb); }
        const opts = q.opts.map((o) => ({ html: String(o), ok: q.a === null ? TRUE_SAYINGS.includes(o) : o === q.a }));
        choices(side, opts, (o) => {
          if (o.ok) { sfx('pick'); if (i < 5) { ctx.flag('judgeI', i + 1); c.fb('The judge nods.', 'good'); setTimeout(draw, 900); } else c.solve('All six judges nod. "True of voice," they murmur.'); }
          else c.wrong(q.a === null ? 'Hmm. Would you say THAT to a judge? Ba giggles.' : 'The judge raises an eyebrow. Try again.');
        }, i === 5 ? 'stack' : '');
      };
      draw();
    },
    solveDelay: 2000,
    onSolved() { discover('judges', 'The 42 judges', 'In the Book of the Dead, a person\'s spirit met 42 judges and told each one a wrong thing they had NOT done, like "I have not stolen" or "I have not made anyone cry."'); ctx.refresh(); }
  };
}

// Little flat pictures for the three seasons.
function season(k) {
  const wave = (y, c) => `<path d="M0 ${y}q10-9 20 0t20 0 20 0 20 0 20 0V70H0z" fill="${c}"/>`;
  const stalk = (x, c, top) => `<path d="M${x} 62V${top}" stroke="${c}" stroke-width="4"/>`;
  const art = {
    flood: wave(24, '#6fa3d8') + wave(38, '#3f76bd') + wave(52, '#27508f'),
    growing: '<path d="M0 54h100v16H0z" fill="#7a4a24"/>' + [18, 40, 62, 84].map((x) => stalk(x, '#3f8a4c', 34) + `<path d="M${x} 44c-12 0-13-10-13-14 9 0 13 6 13 14zM${x} 40c12 0 13-10 13-14-9 0-13 6-13 14z" fill="#5aa85f"/>`).join(''),
    harvest: '<path d="M0 56h100v14H0z" fill="#b8762c"/>' + [16, 33, 50, 67, 84].map((x) => stalk(x, '#d99a2c', 26) + `<path d="M${x} 36c-9-3-9-12-4-24 3-6 5-6 8 0 5 12 5 21-4 24z" fill="#f0b93c" stroke="#a8691c" stroke-width="2"/>`).join('')
  };
  return `<svg class="seasonpic" viewBox="0 0 100 70" aria-hidden="true">${art[k]}</svg>`;
}
const TRAYS = [{ w: [10, 5, 2], hard: [13, 8, 3] }, { w: [10, 4, 1], hard: [13, 9, 6] }];
function scalesPuzzle(ctx) {
  const v = once(ctx, 'scales', () => ({ easy: rnd(6, 14), t: rnd(0, 1), hard: null }));
  if (v.hard === null) { v.hard = pick(TRAYS[v.t].hard); ctx.flag('scales', v); }
  return {
    id: 'scales', title: 'The weighing of the heart', timer: 300,
    hints: () => (ctx.flag('scaleR') || 0) === 0
      ? ['Put weights on the feather\'s pan until both sides are equal.', `The heart weighs ${v.easy} deben. Which weights add up to ${v.easy}?`, `Try ${[10, 5, 2, 2, 1, 1].reduce((acc, w) => { const s = acc.reduce((a, b) => a + b, 0); return s + w <= v.easy ? acc.concat(w) : acc; }, []).join(' + ')}.`]
      : ['This time you can\'t do it with the feather\'s pan alone. Try putting a weight on the HEART\'s pan too.', 'Weights on the heart\'s side add to the heart. Make both sides equal.', (() => { const w = TRAYS[v.t].w; for (const a of w) for (const b of w) for (const cc of w) if (a !== b && cc !== a && cc !== b && a + b - cc === v.hard) return `Heart side: heart + ${cc}. Feather side: ${a} + ${b}.`; for (const a of w) for (const cc of w) if (a !== cc && a - cc === v.hard) return `Heart side: heart + ${cc}. Feather side: ${a}.`; return ''; })()],
    build(body, c) {
      const draw = () => {
        const r = ctx.flag('scaleR') || 0;
        const H = r === 0 ? v.easy : v.hard;
        const trayW = r === 0 ? [10, 5, 2, 2, 1, 1] : TRAYS[v.t].w.slice();
        body.innerHTML = '';
        const say = P(r === 0
          ? `Your heart goes on the left pan. The feather of Ma'at goes on the right. Today your heart weighs <b>${H} deben</b>. Add weights to the feather's pan to balance it, then tap <b>Weigh</b>.`
          : `<b>Last weighing!</b> Now the heart weighs <b>${H} deben</b>, and you only have these weights. You may put weights on <b>either</b> pan.`);
        const state = { left: [], right: [], tray: trayW };
        let sel = null;
        const row = h('div', 'weigh'), sc = h('div', 'scale'), desk = h('div', 'weighside');
        const beam = h('img', 'beam'); beam.src = ART.egypt_obj_scales_beam; beam.alt = '';
        const stand = h('img', 'stand'); stand.src = ART.egypt_obj_scales_stand; stand.alt = '';
        const L = h('button', 'pan left'); const R = h('button', 'pan right'); const T = h('div', 'wtray');
        L.setAttribute('aria-label', 'Heart pan'); R.setAttribute('aria-label', 'Feather pan');
        const sum = (a) => a.reduce((x, y) => x + y, 0);
        const stone = (w) => `<img src="${ART['egypt_item_stone_' + (w >= 10 ? 10 : w >= 4 ? 5 : w)]}" alt=""><b>${w}</b>`;
        const paint = () => {
          const diff = (H + sum(state.left)) - sum(state.right);
          const ang = Math.max(-11, Math.min(11, -diff * 1.3)), dy = 169 * Math.sin(ang * Math.PI / 180); // the beam tips; the pans hang straight down from its ends
          beam.style.transform = `rotate(${ang}deg)`; L.style.transform = `translateY(${-dy}px)`; R.style.transform = `translateY(${dy}px)`;
          L.innerHTML = `<img class="onpan heart" src="${ART.egypt_item_heart}" alt=""><b class="hw">${H}</b><span class="load"></span>`;
          R.innerHTML = `<img class="onpan feather" src="${ART.egypt_item_feather}" alt=""><span class="load"></span>`;
          const wbtn = (w, from, i) => { const b = h('span', 'wt w' + w, stone(w)); b.onclick = (e) => { e.stopPropagation(); state[from].splice(i, 1); state.tray.push(w); sel = null; sfx('tap'); paint(); }; return b; };
          state.left.forEach((w, i) => L.lastChild.appendChild(wbtn(w, 'left', i)));
          state.right.forEach((w, i) => R.lastChild.appendChild(wbtn(w, 'right', i)));
          T.innerHTML = '';
          state.tray.sort((a, b) => b - a).forEach((w, i) => { const b = h('button', 'wt big w' + w + (sel === i ? ' sel' : ''), stone(w)); b.onclick = () => { sel = i; sfx('tap'); paint(); }; T.appendChild(b); });
        };
        const put = (side) => { if (sel === null) { toast('Tap a weight first.'); return; } const w = state.tray.splice(sel, 1)[0]; state[side].push(w); sel = null; sfx('pick'); paint(); };
        L.onclick = () => (r === 0 ? toast('In this weighing, weights go on the feather\'s pan.') : put('left'));
        R.onclick = () => put('right');
        sc.append(stand, beam, L, R); desk.append(say, h('small', 'wlabel', 'Your weights, in deben'), T); row.append(sc, desk); body.append(row);
        const weigh = h('button', 'btn primary', 'Weigh');
        weigh.onclick = () => {
          if (H + sum(state.left) === sum(state.right)) {
            sfx('pick');
            if (r === 0) { ctx.flag('scaleR', 1); c.fb('Perfectly balanced! One more weighing...', 'good'); setTimeout(draw, 1200); }
            else c.solve('The scales balance exactly. Your heart is as light as the feather!');
          } else c.wrong((H + sum(state.left)) > sum(state.right) ? 'The heart side is heavier. Ammit licks her lips...' : 'The feather side is heavier.');
        };
        desk.appendChild(weigh); paint();
      };
      draw();
    },
    solveDelay: 2200,
    onSolved() {
      if ((ctx.cs.meta.scales || {}).wrong === 0) trophy('light_as_a_feather');
      ctx.take('weights'); ctx.take('feather');
      talk(['Ammit sighs a very long, very hungry sigh. Osiris raises his crook. "True of voice," he says.', 'Now, Avi. The great door.']); ctx.refresh();
    }
  };
}

function finalPuzzle(ctx) {
  const v = once(ctx, 'final', () => {
    const known = WORDS.filter((w) => S.words[w.id]);
    const w = pick(known.length ? known : WORDS.filter((x) => x.set === 1));
    return { word: w.id, num: S.treasuryCode || rnd(111, 444) };
  });
  const w = wordById(v.word);
  return {
    id: 'door', title: 'The great door', timer: 300,
    hints: () => {
      const st = ctx.flag('finalStep') || 0;
      return [['Your name, in a cartouche, like in the Hall of Names.', `Big signs first: ${v.num} in coils, hobbles and strokes.`, `The word is said ${w.say}. Its sounds are in your journal under Words.`][st],
        ['A, then the viper for V, then I.', `${Math.floor(v.num / 100)} hundreds, ${Math.floor(v.num / 10) % 10} tens, ${v.num % 10} ones.`, `Sounds: ${w.sounds.join(' + ')}.`][st],
        ['Vulture, horned viper, reed leaf.', `${Math.floor(v.num / 100)} coils, ${Math.floor(v.num / 10) % 10} hobbles, ${v.num % 10} strokes.`, `Tap: ${w.sounds.map((k) => SIGNS[SOUND_SIGNS.find((cd) => SIGNS[cd].key === k)].pic).join(', then ')}.`][st]];
    },
    build(body, c) {
      const draw = () => {
        const st = ctx.flag('finalStep') || 0;
        body.innerHTML = '';
        const head = h('div', 'lockhead'); head.appendChild(lockPlate([0, 1, 2].map((i) => (i < st ? [g('S34'), 'open'] : [i + 1, i === st ? 'now' : ''])))); body.appendChild(head);
        const next = (msg) => { sfx('pick'); if (st < 2) { ctx.flag('finalStep', st + 1); c.fb(msg, 'good'); setTimeout(draw, 1100); } else c.solve('The last lock opens. Light pours in...'); };
        if (st === 0) {
          head.appendChild(P('<b>Lock 1:</b> "Who wishes to leave? Write your name."'));
          const kp = keypad(body, SOUND_SIGNS, { showKeys: false, slots: 3, size: 36, onChange: (cs) => { if (cs.length === 3) (['G1', 'D36'].includes(cs[0]) && cs[1] === 'I9' && cs[2] === 'M17') ? next('AVI. The first lock clicks.') : c.wrong('That isn\'t your name in signs.'); } });
          kp.out.classList.add('in-cartouche');
        } else if (st === 1) {
          head.appendChild(P(`<b>Lock 2:</b> "Write the treasury number, <b>${v.num}</b>, in signs."`));
          const pad = numpad(body);
          const b = h('button', 'btn primary', 'Check'); b.onclick = () => (pad.value() === v.num ? next('The second lock clicks.') : c.wrong('Not that number.')); body.appendChild(b);
        } else {
          head.appendChild(P(`<b>Lock 3:</b> "Write the word for <b>${w.mean.toUpperCase()}</b>." (It is said ${w.say}.)`));
          keypad(body, SOUND_SIGNS, { showKeys: false, slots: w.sounds.length, size: 36, onChange: (cs) => { if (cs.length === w.sounds.length) sameSounds(cs, w.sounds) ? (head.lastChild.remove(), revealWord(head, w), next('')) : c.wrong('Those sounds don\'t spell it. Check your journal\'s Words page.'); } });
        }
      };
      draw();
    },
    solveDelay: 2400,
    async onSolved() {
      showBackdrop('egypt_bg_sunrise');
      await talk([
        { who: 'narrator', text: 'The great door swings open. Sunrise pours over the hills of the Valley of the Kings.' },
        { who: 'ba', text: 'You did it, Avi. You read your way out, like a true scribe. Senu would be proud. I am proud. Very, very proud.' },
        { who: 'avi', text: 'We did it, Ba! Thank you!' },
        { who: 'ba', text: 'Take my palette. And now... I think I\'ll go and see the sun.' },
        { who: 'narrator', text: 'Ba spreads his wings and flies up, up, into the sunrise.' }
      ]);
      ctx.finish();
    }
  };
}
export const CHAMBERS = { 1: C1, 2: C2, 3: C3, 4: C4 };
export { revealWord, sameSounds, keysOf };

// ---------- tester jump list (used by ?puzzle=<id>): chamber, view, how to open it,
// and the earlier steps of that chamber to mark done so the scene matches.
const C1PRE = (ctx) => { ctx.flag('gotDrill', true); ctx.flag('torch1', true); ctx.flag('torch2', true); ctx.flag('lit', true); };
export const PUZZLES = {
  scrollcase: { n: 1, view: 'main', make: scrollPuzzle, before: [], prep: C1PRE },
  direction: { n: 1, view: 'main', make: directionPuzzle, before: ['scrollcase'], prep: (ctx) => { C1PRE(ctx); learnSigns(SET1); } },
  doorpad: { n: 1, view: 'main', make: doorPuzzle, before: ['scrollcase', 'direction'], prep: (ctx) => { C1PRE(ctx); learnSigns(SET1); } },
  fallen: { n: 2, view: 'main', make: fallenPuzzle, before: [] },
  name: { n: 2, view: 'main', make: namePuzzle, before: ['fallen'] },
  champollion: { n: 2, view: 'main', make: champPuzzle, before: ['fallen', 'name'] },
  boyking: { n: 2, view: 'main', make: boyPuzzle, before: ['fallen', 'name', 'champollion'] },
  count: { n: 3, view: 'main', make: countPuzzle, before: [] },
  ledger: { n: 3, view: 'main', make: ledgerPuzzle, before: ['count'] },
  trade: { n: 3, view: 'main', make: tradePuzzle, before: ['count', 'ledger'] },
  crew: { n: 3, view: 'main', make: crewPuzzle, before: ['count', 'ledger', 'trade'] },
  lock: { n: 3, view: 'main', make: fewestPuzzle, before: ['count', 'ledger', 'trade', 'crew'] },
  greatchest: { n: 3, view: 'main', make: bigPuzzle, before: ['count', 'ledger'] },
  gods: { n: 4, view: 'gallery', make: godsPuzzle, before: [] },
  stars: { n: 4, view: 'gallery', make: starsPuzzle, before: ['gods'] },
  judges: { n: 4, view: 'judgment', make: judgesPuzzle, before: ['gods', 'stars'], prep: (ctx) => ctx.give('feather') },
  scales: { n: 4, view: 'judgment', make: scalesPuzzle, before: ['gods', 'stars', 'judges'], prep: (ctx) => ctx.give('feather') },
  finaldoor: { n: 4, view: 'judgment', make: finalPuzzle, before: ['gods', 'stars', 'judges', 'scales'] }
};
