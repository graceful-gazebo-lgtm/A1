// The Sphinx's riddle duel. 5 riddles per round, 3 choices each. The first choice listed is the answer.
(function () {
  const POOL = {
    1: [
      { q: 'What has hands but cannot clap?', a: ['A clock', 'A crab', 'A glove'], clue: 'It tells you something all day long.' },
      { q: 'What gets wetter the more it dries?', a: ['A towel', 'The sea', 'A sponge cake'], clue: 'You use it after a bath.' },
      { q: 'What has a neck but no head?', a: ['A bottle', 'A snake', 'A giraffe'], clue: 'You might pour olive oil from it.' },
      { q: 'What comes next? 7, 10, 13, 16, ...', a: ['19', '18', '20'], clue: 'Each number is 3 more than the one before.' },
      { q: 'Which one does not belong? Owl, Eagle, Dolphin, Sparrow', a: ['Dolphin', 'Owl', 'Sparrow'], clue: 'Three of them have feathers.' },
      { q: 'What has one eye but cannot see?', a: ['A needle', 'A Cyclops', 'A potato'], clue: 'Thread goes through it.' },
      { q: 'What is full of holes but still holds water?', a: ['A sponge', 'A net', 'A bucket'], clue: 'You squeeze it.' },
      { q: 'What comes next? 50, 45, 40, 35, ...', a: ['30', '25', '34'], clue: 'Count back by fives.' },
      { q: 'What goes up but never comes down?', a: ['Your age', 'A ball', 'A bird'], clue: 'It changes on your birthday.' },
      { q: 'Which one does not belong? Zeus, Athena, Apollo, Medusa', a: ['Medusa', 'Athena', 'Apollo'], clue: 'Three of them live on Mount Olympus.' },
      { q: 'I have keys but open no locks. What am I?', a: ['A piano', 'A jailer', 'A treasure chest'], clue: 'You play music on me.' },
      { q: 'What can you catch but not throw?', a: ['A cold', 'A ball', 'A fish'], clue: 'Achoo!' }
    ],
    2: [
      { q: 'The more you take, the more you leave behind. What are they?', a: ['Footsteps', 'Cookies', 'Coins'], clue: 'You make them when you walk on sand.' },
      { q: 'What comes next? 1, 2, 4, 8, ...', a: ['16', '10', '12'], clue: 'Each number doubles.' },
      { q: 'What has a head and a tail but no body?', a: ['A coin', 'A snake', 'A comet'], clue: 'You might flip it to decide.' },
      { q: 'Which one does not belong? 12, 18, 24, 31', a: ['31', '18', '24'], clue: 'Three of them are even numbers.' },
      { q: 'What can travel around the world while staying in a corner?', a: ['A stamp', 'A spider', 'A shadow'], clue: 'It goes on a letter.' },
      { q: 'What word is spelled wrong in every dictionary?', a: ['"Wrong"', '"Dictionary"', '"Spelled"'], clue: 'Read the question very, very carefully.' },
      { q: 'What comes next? 2, 5, 11, 23, ...', a: ['47', '35', '46'], clue: 'Double the number, then add 1.' },
      { q: 'What has many teeth but cannot bite?', a: ['A comb', 'A shark', 'A Hydra'], clue: 'It goes through your hair.' },
      { q: 'What runs but never walks, has a mouth but never talks?', a: ['A river', 'A horse', 'A clock'], clue: 'Boats float on it.' },
      { q: 'I am an odd number. Take away one letter and I become even. What am I?', a: ['Seven', 'Nine', 'Three'], clue: 'Take away the first letter.' },
      { q: 'Avi has 3 apples. Glaukos takes away 2. How many apples does GLAUKOS have?', a: ['2', '1', '3'], clue: 'Who has the apples he took?' },
      { q: 'What can fill a room but takes up no space?', a: ['Light', 'Air', 'Water'], clue: 'Apollo is the god of it.' }
    ],
    3: [
      { q: 'What walks on four legs in the morning, two legs at noon, and three legs in the evening?', a: ['A person', 'A dog', 'A table'], clue: 'Morning is being a baby. Evening is being very old, with a cane.' },
      { q: 'What comes next? 1, 1, 2, 3, 5, 8, ...', a: ['13', '11', '16'], clue: 'Add the two numbers before.' },
      { q: 'A father is 30 and his son is 5. In how many years will the father be twice as old?', a: ['20', '10', '25'], clue: 'Try 20 years: father 50, son 25.' },
      { q: 'Forward I am heavy, backward I am not. What am I?', a: ['Ton', 'Rock', 'Bag'], clue: 'Spell it backward.' },
      { q: 'Which one does not belong? 16, 25, 36, 40', a: ['40', '25', '36'], clue: '4×4, 5×5, 6×6...' },
      { q: 'What has cities but no houses, rivers but no water, forests but no trees?', a: ['A map', 'A dream', 'A painting'], clue: 'Glaukos is holding one right now.' },
      { q: 'If you have me, you want to share me. If you share me, you no longer have me. What am I?', a: ['A secret', 'A cake', 'A toy'], clue: 'Shhh!' },
      { q: 'What comes next? 100, 90, 81, 73, ...', a: ['66', '65', '64'], clue: 'Take away 10, then 9, then 8, then...' },
      { q: 'I am taken from a mine and shut in a wooden case, and almost everyone uses me. What am I?', a: ['Pencil lead', 'Gold', 'Coal'], clue: 'You write with me.' },
      { q: 'Three sailors share 27 drachmas equally. Then one finds 4 more. How many does that sailor have?', a: ['13', '9', '31'], clue: '27 shared by 3 is 9 each. Then add 4.' },
      { q: 'What can you hold in your left hand but never in your right hand?', a: ['Your right elbow', 'A shield', 'A sword'], clue: 'Try it with your own arms!' },
      { q: 'The day before yesterday was Thursday. What day is the day after tomorrow?', a: ['Monday', 'Sunday', 'Saturday'], clue: 'If the day before yesterday was Thursday, today is Saturday.' }
    ]
  };
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  G.games.riddles = {
    start(host, ctx) {
      const list = shuffle(POOL[ctx.round]).slice(0, 5);
      const wrap = document.createElement('div'); wrap.className = 'mg-center';
      wrap.innerHTML = '<style>.rid-q{width:900px;background:rgba(20,24,43,.94);border:3px solid #c8763a;border-radius:18px;padding:26px 32px;font:400 30px/1.4 Literata,Georgia,serif;text-align:center}.rid-a{display:flex;gap:18px}.rid-a .btn{min-width:240px;min-height:80px;font-size:24px;white-space:normal}.rid-a .btn.wrong{opacity:.4}.rid-a .btn.right{background:#2a8a4a;border-color:#2a8a4a}.rid-top{display:flex;align-items:center;gap:18px}.rid-top .char .ph-body{width:120px;height:120px}.rid-top .char .ph-body span{font-size:64px}.rid-top .char img{max-height:160px}.rid-top .ph-name{display:none}</style>' +
        '<div class="rid-top"><div class="who"></div><div class="mg-msg" id="ridMsg"></div></div><div class="rid-q" id="ridQ"></div><div class="rid-a" id="ridA"></div>';
      host.append(wrap);
      wrap.querySelector('.who').append(ctx.art.char('sphinx'));
      const msg = wrap.querySelector('#ridMsg'), qEl = wrap.querySelector('#ridQ'), aEl = wrap.querySelector('#ridA');
      let i = 0, firstTry = true, allFirst = true, alive = true, answered = false;
      function ask() {
        const r = list[i]; firstTry = true; answered = false;
        msg.textContent = 'Riddle ' + (i + 1) + ' of 5';
        qEl.textContent = r.q; aEl.innerHTML = '';
        shuffle(r.a.map((t, k) => ({ t, ok: k === 0 }))).forEach((o) => {
          const b = document.createElement('button'); b.className = 'btn'; b.textContent = o.t;
          b.onclick = () => {
            if (answered || b.classList.contains('wrong')) return; // a second tap on the right answer must not skip the next riddle
            if (o.ok) {
              answered = true;
              b.classList.add('right'); ctx.sfx('good');
              msg.textContent = ['Hmph. Correct.', 'Lucky guess. Or is it?', 'Correct! (She looks impressed.)', 'Right again!'][i % 4];
              i++;
              setTimeout(() => { if (!alive) return; if (i < list.length) ask(); else { if (allFirst) ctx.trophy('riddle_master'); ctx.done({ perfect: allFirst }); } }, 1100);
            } else {
              b.classList.add('wrong'); ctx.sfx('bad'); firstTry = false; allFirst = false;
              msg.textContent = 'Not quite. Clue: ' + r.clue;
            }
          };
          aEl.append(b);
        });
      }
      ctx.setHint(() => { if (!answered) msg.textContent = 'Clue: ' + list[i].clue; });
      ask();
      return () => { alive = false; };
    }
  };
})();
