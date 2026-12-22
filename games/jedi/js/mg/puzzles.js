// Thinking trials: Words (riddles, tricks), Numbers (keypad answers), Logic grid.
import { register } from '../minigames.js';
import { shell, wait, el } from './shell.js';
import { sfx } from '../sfx.js';

// ---------- One question at a time; each question allows 2 tries ----------
// Question kinds:
//   { q, choices: [a, b, c], answer: index, hints: [..] }    3 answer buttons
//   { q, number: 42, hints: [..] }                            keypad answer
export async function askAll(g, questions, allowedMisses, art) {
  let misses = 0; g.firstTry = 0;
  for (let n = 0; n < questions.length; n++) {
    const Q = questions[n];
    g.status('Question ' + (n + 1) + ' of ' + questions.length);
    g.hints(Q.hints || []);
    g.area.innerHTML = '';
    const box = el('div', 'quiz');
    const qEl = el('div', 'quiz-q'); qEl.innerHTML = (g.quizIcon ? '<img class="quiz-ico" src="assets/final/' + g.quizIcon + '.webp" alt="" onerror="this.remove()">' : '') + Q.q; box.appendChild(qEl);
    const ans = el('div', 'quiz-a'); box.appendChild(ans);
    const fb = el('div', 'quiz-fb'); box.appendChild(fb);
    g.area.appendChild(box);
    let artEl = null;
    if (art) { const a = el('img', 'quiz-art idle'); a.src = 'assets/final/' + art + '.webp'; a.alt = ''; a.onerror = () => a.remove(); g.area.appendChild(a); artEl = a; }
    // characters react: happy bounce on a right answer, worried wobble on a wrong one (busts come in 5 moods)
    const react = (mood) => {
      if (!artEl || !/_bust_/.test(art)) return;
      artEl.src = 'assets/final/' + art.replace(/_bust_\w+$/, '_bust_' + mood) + '.webp';
      artEl.classList.remove('yay', 'oops'); void artEl.offsetWidth; artEl.classList.add(mood === 'happy' ? 'yay' : 'oops');
      clearTimeout(react.t); react.t = setTimeout(() => { artEl.src = 'assets/final/' + art + '.webp'; artEl.classList.remove('yay', 'oops'); }, 1400);
    };
    let tries = 0;
    const ok = await new Promise((res) => {
      const wrong = (btn) => {
        tries++; sfx.bad(); react('worried'); if (btn) btn.classList.add('wrong');
        if (tries >= 2) { fb.textContent = 'The answer was ' + reveal(Q) + '.'; setTimeout(() => res(false), 2200); }
        else { fb.textContent = 'Not quite. Try again!'; g.say(Q.nudge || 'Hmm, read it one more time.'); }
      };
      const right = (btn) => { if (tries === 0) g.firstTry++; sfx.good(); react('happy'); if (btn) btn.classList.add('right'); fb.textContent = Q.yay || 'Yes!'; setTimeout(() => res(true), 1100); };
      if (Q.choices) {
        Q.choices.forEach((c, i) => {
          const b = el('button', 'btn quiz-choice'); b.innerHTML = c;
          b.addEventListener('click', () => { if (b.classList.contains('wrong')) return; i === Q.answer ? right(b) : wrong(b); });
          ans.appendChild(b);
        });
      } else if (Q.number != null) {
        const disp = el('div', 'keypad-disp', '&nbsp;'); ans.appendChild(disp);
        const pad = el('div', 'keypad'); ans.appendChild(pad);
        let v = '';
        const draw = () => { disp.innerHTML = v || '&nbsp;'; };
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach((k) => {
          const b = el('button', 'btn key' + (k === 'OK' ? ' primary' : ''), k);
          b.addEventListener('click', () => {
            sfx.tap();
            if (k === '⌫') v = v.slice(0, -1);
            else if (k === 'OK') { if (!v) return; if (Number(v) === Q.number) right(); else { wrong(); v = ''; } }
            else if (v.length < 4) v += k;
            draw();
          });
          pad.appendChild(b);
        });
      }
    });
    if (!ok) misses++;
    if (misses > allowedMisses) return false;
  }
  return true;
}
function reveal(Q) { return Q.choices ? '"' + Q.choices[Q.answer].replace(/<[^>]+>/g, '') + '"' : Q.number; }

function quiz(id, cfg) {
  register(id, async (host, ctx) => {
    const c = typeof cfg === 'function' ? cfg(ctx) : cfg;
    const g = shell(host, { title: c.title, how: c.how, side: ctx.side });
    await g.ready();
    g.quizIcon = c.icon;
    const win = await askAll(g, c.questions, c.allowedMisses == null ? 1 : c.allowedMisses, c.art);
    // Riddle Master: a riddle trial with every answer right first time and no hints
    if (win && c.riddle && g.firstTry === c.questions.length && !g.hintsUsed && ctx.trophy) ctx.trophy('riddle_master');
    return g.finish(win, c.winText, c.loseText);
  });
}

// ----- Chapter 2, Light: Tolla's riddles (reading, Standard) -----
quiz('riddles_tolla', {
  title: "Tolla's Riddles", riddle: true, art: 'jedi_char_tolla_bust_neutral',
  how: 'Archivist Tolla will give you the map piece if you answer her riddles. Read each one carefully, then tap your answer.',
  questions: [
    { q: '"I have pages but I am not a tree. I have a spine but I am not a person. Open me and I will tell you a story. What am I?"', choices: ['A book', 'A starship', 'A droid'], answer: 0, hints: ['Look around the archive. What has pages?', 'You are reading one right now, in a way!'], yay: 'Tolla nods slowly. "Correct, young one."' },
    { q: '"The more of me you take, the more you leave behind. What am I?"', choices: ['Soup', 'Footsteps', 'Credits'], answer: 1, hints: ['Think about walking across a sandy beach.', 'What do you leave behind you in the sand?'], yay: 'Tolla smiles. "Footsteps. Very good."' },
    { q: '"I am always in front of you, but you can never see me. I am waiting for you, but you can never reach me. What am I?"', choices: ['Your nose', 'The future', 'Yesterday'], answer: 1, hints: ['It is about time.', 'It has not happened yet.'], yay: '"The future," Tolla whispers. "Always in motion."' }
  ],
  winText: 'Tolla hands you the first piece of the map.', loseText: 'Tolla chuckles. "Close enough. I like you anyway."'
});

// ----- Chapter 2, Dark: guard trick (inference, Standard) -----
quiz('guard_trick', {
  title: 'The Mind Trick', art: 'jedi_enemy_guarddroid', icon: 'jedi_icon_mindtrick',
  how: 'A guard droid blocks the archive door. It follows its rules exactly. Read every rule carefully, then pick the answer that fools it without breaking a single rule.',
  questions: [
    { q: 'GUARD DROID: "HALT. Rule 1: Archive keepers wear grey robes. Rule 2: Keepers never run." Hex whispers: "Your robe is brown, but there is a grey dust sheet on that crate." What do you do?', choices: ['Wrap the grey sheet round you and walk up slowly', 'Run past the droid as fast as you can', 'Show the droid your brown robe'], answer: 0, hints: ['Check each answer against both rules.', 'Running breaks Rule 2, and a brown robe breaks Rule 1.'], yay: 'GUARD DROID: "Grey robe. Walking calmly. Keeper detected."' },
    { q: 'GUARD DROID: "Rule 3: Keepers know the password. Today the password is the number of moons of Tessar, plus 3." Hex: "Tessar has twice as many moons as Kadu, and Kadu has 4 moons." What number do you say?', number: 11, hints: ['First work out how many moons Tessar has: twice as many as 4.', 'Tessar has 8 moons. Now add 3.'], yay: 'GUARD DROID: "Eleven. Password accepted."' },
    { q: 'GUARD DROID: "Rule 4: Keepers arrive at sunrise or at sunset. It is now midday. When did you arrive?" Which answer breaks no rule?', choices: ['"At sunrise. I have been dusting scrolls all morning."', '"I just got here this minute."', '"At midnight, when it was dark."'], answer: 0, hints: ['It is midday now. Which answers are not sunrise or sunset?', 'Only one answer is a time the rule allows.'], yay: 'GUARD DROID: "Enjoy your dusting." The door slides open.' }
  ],
  winText: 'The droid waves you through. Hex is speechless, for once.', loseText: 'The droid gets confused and short-circuits. Close enough.'
});

// ---------- Logic grid ----------
// rows: things to place; cols: places; clues: strings; solution: col index per row.
function logic(id, cfgFn) {
  register(id, async (host, ctx) => {
    const cfg = cfgFn(ctx);
    const g = shell(host, { title: cfg.title, how: cfg.how, side: ctx.side });
    await g.ready();
    let fails = 0;
    for (let p = 0; p < cfg.puzzles.length; p++) {
      const P = cfg.puzzles[p];
      g.status('Puzzle ' + (p + 1) + ' of ' + cfg.puzzles.length);
      g.area.innerHTML = '';
      const wrap = el('div', 'logic');
      const clues = el('ol', 'logic-clues'); P.clues.forEach((c) => clues.appendChild(el('li', '', c)));
      const grid = el('div', 'logic-grid'); grid.style.gridTemplateColumns = '190px repeat(' + P.cols.length + ', 110px)';
      grid.appendChild(el('div', ''));
      P.cols.forEach((c) => grid.appendChild(el('div', 'logic-col', c)));
      const marks = P.rows.map(() => P.cols.map(() => 0)); // 0 blank, 1 yes, 2 no
      P.rows.forEach((r, ri) => {
        grid.appendChild(el('div', 'logic-row', r));
        P.cols.forEach((c, ci) => {
          const b = el('button', 'logic-cell');
          b.addEventListener('click', () => { marks[ri][ci] = (marks[ri][ci] + 1) % 3; b.dataset.m = marks[ri][ci]; b.textContent = ['', '✓', '✕'][marks[ri][ci]]; sfx.tap(); });
          grid.appendChild(b);
        });
      });
      const check = el('button', 'btn primary logic-check', 'Check my answer');
      const side = el('div', 'logic-side'); side.appendChild(clues); side.appendChild(el('p', 'logic-tip', 'Tap a square once for ✓ (yes), twice for ✕ (no).')); side.appendChild(check);
      wrap.appendChild(side); wrap.appendChild(grid); g.area.appendChild(wrap);
      g.hints([P.hints[0], P.hints[1], () => {
        P.solution.forEach((ci, ri) => { const cell = grid.querySelectorAll('.logic-cell')[ri * P.cols.length + ci]; cell.classList.add('hinted'); });
        g.say('Here is where everything goes!');
      }]);
      const ok = await new Promise((res) => {
        check.addEventListener('click', function onCheck() {
          const right = P.solution.every((ci, ri) => marks[ri][ci] === 1 && marks[ri].filter((m) => m === 1).length === 1);
          if (right) { check.removeEventListener('click', onCheck); sfx.good(); g.say(P.yay || 'You found it!'); setTimeout(() => res(true), 1400); }
          else { sfx.bad(); fails++; g.say('Not yet. Each row needs exactly one ✓. Check each clue again.'); if (fails >= 4) { check.removeEventListener('click', onCheck); setTimeout(() => res(false), 1500); } }
        });
      });
      if (!ok) return g.finish(false, '', cfg.loseText);
    }
    return g.finish(true, cfg.winText);
  });
}
logic('logic_tibbo', () => ({
  title: 'Find the Stowaway',
  how: 'Something is squeaking in the cargo hold! Use the clues to work out what is hiding in each crate.',
  puzzles: [
    { rows: ['Tibbo', 'The soup pot', 'The toolbox'], cols: ['Red crate', 'Blue crate', 'Green crate'],
      clues: ['Tibbo is not in the red crate.', 'The soup pot is not in the green crate.', 'The toolbox is not in the blue crate or the green crate.'],
      solution: [2, 1, 0], hints: ['Start with the toolbox. It is not blue and not green, so it must be...', 'The toolbox is red. Now the soup pot cannot be green, and red is taken.'], yay: 'A furry face pops out of the green crate. "Chirp!"' },
    { rows: ['Tibbo', 'The spare part', 'The snack bag', 'The blanket'], cols: ['Crate 1', 'Crate 2', 'Crate 3', 'Crate 4'],
      clues: ['The spare part is in an odd-numbered crate, but not crate 3.', 'Tibbo is not in crate 2.', 'Tibbo is right next to the snack bag.', 'The blanket is in a higher-numbered crate than the snack bag.'],
      solution: [2, 0, 1, 3], hints: ['Odd numbers are 1 and 3. So the spare part is in crate 1.', 'Tibbo must be in 3 or 4. Try Tibbo in crate 4: the snack bag would be in 3, and then where could the blanket go?'], yay: 'Tibbo was cuddled up next to the blanket all along!' }
  ],
  winText: 'You found the stowaway! Tibbo licks your nose.', loseText: 'Tibbo gets bored of hiding and pops out on his own.'
}));
logic('logic_hex', () => ({
  title: 'Fix Hex',
  how: 'Hex took a hit and his wires are scrambled! Use the clues to work out which wire goes to which light.',
  puzzles: [
    { rows: ['Red wire', 'Blue wire', 'Yellow wire'], cols: ['Eye light', 'Voice light', 'Engine light'],
      clues: ['The blue wire does not go to the eye light.', 'The yellow wire does not go to the eye light or the engine light.', 'The red wire does not go to the voice light.'],
      solution: [0, 2, 1], hints: ['Start with yellow. It is not the eye and not the engine.', 'Yellow is the voice. Blue is not the eye, so blue is the engine.'], yay: 'HEX: "I can see! Wow, you need a haircut."' },
    { rows: ['Red wire', 'Blue wire', 'Yellow wire', 'Green wire'], cols: ['Eye', 'Voice', 'Engine', 'Sarcasm'],
      clues: ['The green wire goes to a light at one end of the row (Eye or Sarcasm).', 'The blue wire goes to the light just to the left of the red wire\'s light.', 'The yellow wire goes right next to the green wire\'s light.', 'The red wire does not go to Sarcasm.'],
      solution: [1, 0, 2, 3], hints: ['Blue and red sit side by side, blue on the left. Red is not Sarcasm.', 'Try green on Sarcasm: yellow is then Engine, and blue + red fit in Eye + Voice.'], yay: 'HEX: "All systems working. Including sarcasm. Especially sarcasm."' }
  ],
  winText: 'Hex spins in a happy circle. He will never admit you saved him.', loseText: 'You give Hex a good thump. Somehow, that fixes him.'
}));
