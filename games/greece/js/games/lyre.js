// Apollo's lyre (Delos) and Cerberus's lullabies (bonus). 8 strings = real C major scale, C4 to C5,
// laid out like piano keys with low C on the left. All melodies are original.
(function () {
  const KEYS = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
  const LABELS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'];
  const TUNES = {
    1: [[0, 2, 4, 2], [4, 5, 4, 2], [7, 4, 2, 0], [0, 1, 2, 4], [5, 4, 3, 2], [2, 4, 7, 4]],
    2: [[0, 2, 4, 5, 4, 2], [7, 6, 5, 4, 2, 0], [4, 4, 5, 7, 5, 4], [2, 3, 4, 7, 4, 0], [0, 4, 3, 2, 1, 0]],
    3: [[0, 2, 4, 7, 5, 4, 2, 0], [4, 5, 7, 5, 4, 2, 1, 0], [7, 7, 5, 4, 5, 4, 2, 0]]
  };
  const LULLABIES = [ // big head, middle head, small head
    [4, 2, 0, 2, 4, 4, 4],
    [7, 5, 4, 5, 7, 4, 2, 0],
    [2, 4, 5, 4, 2, 1, 0, 0]
  ];

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function build(host, ctx, phrases, opts) {
    opts = opts || {};
    const wrap = document.createElement('div'); wrap.className = 'lyre-wrap';
    wrap.innerHTML =
      '<style>' +
      '.lyre-wrap{position:absolute;inset:0}' +
      '.lyre-top{position:absolute;left:30px;right:30px;top:20px;display:flex;align-items:center;gap:20px}' +
      '.lyre-top .char .ph-body{width:130px;height:130px}.lyre-top .char .ph-body span{font-size:72px}.lyre-top .char img{max-height:170px}.lyre-top .ph-name{display:none}' +
      '.lyre-keys{position:absolute;left:50%;bottom:40px;transform:translateX(-50%);display:flex;gap:10px;padding:22px 26px 26px;background:linear-gradient(#e0a526,#a0701a);border-radius:30px 30px 18px 18px;border:4px solid #6a4a10}' +
      '.lkey{width:108px;height:330px;border-radius:0 0 18px 18px;border:3px solid #6a4a10;background:linear-gradient(#fffaf0,#efe4cc);display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:18px;font:700 34px "Space Grotesk",sans-serif;color:#6a4a10;cursor:pointer;position:relative;transition:transform .06s}' +
      '.lkey:before{content:"";position:absolute;top:0;bottom:90px;left:50%;width:4px;margin-left:-2px;background:linear-gradient(#c8a050,#8a6a20)}' +
      '.lkey.glow{background:linear-gradient(#fff3b0,#ffd166);box-shadow:0 0 30px #ffd166;transform:translateY(6px)}' +
      '.lkey.press{transform:translateY(8px);background:linear-gradient(#d8f0ff,#a8d8f0)}' +
      '.lkey.hintme{animation:hintk 0.8s 2}@keyframes hintk{50%{box-shadow:0 0 0 8px #7fd4ff}}' +
      '.lyre-prog{display:flex;gap:8px;margin-left:auto}.lyre-prog i{width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.25);border:2px solid #fff}.lyre-prog i.on{background:#ffd166}' +
      '.cerb{display:flex;align-items:flex-end;gap:10px}.cerb img{height:190px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5))}.cerb .heads{flex-direction:column;gap:6px}' +
      '.cerb .heads span{width:44px;height:44px;border-radius:50%;background:#3a3040;border:3px solid #ffd166;font:700 20px "Space Grotesk",sans-serif;display:flex;align-items:center;justify-content:center}.cerb .heads span.sleep{background:#6a7a9a;border-color:#9fb0c0;filter:none}.cerb .heads span.sleep:after{content:"z";margin-left:2px;font-size:14px}' +
      '.heads{display:flex;gap:14px;font-size:64px}.heads span{transition:filter .3s}.heads span.sleep{filter:grayscale(1) brightness(.7)}.heads span.cur{transform:scale(1.15)}' +
      '</style>' +
      '<div class="lyre-top"><div class="who"></div><div class="mg-msg" id="lyMsg"></div><div class="lyre-prog" id="lyProg"></div></div>' +
      '<div class="lyre-keys" id="lyKeys"></div>';
    host.append(wrap);
    const who = wrap.querySelector('.who');
    const cerbArt = opts.heads && ctx.art.url('greece_char_cerberus');
    if (cerbArt) {
      who.className = 'cerb';
      who.innerHTML = '<img id="cerbImg" src="' + cerbArt + '" alt=""><div class="heads"><span>1</span><span>2</span><span>3</span></div>';
      ctx.art.img('greece_char_cerberus_alt');
    } else if (opts.heads) { who.className = 'heads'; who.innerHTML = '<span>🐕</span><span>🐶</span><span>🐩</span>'; }
    else who.append(ctx.art.char(opts.char || 'apollo'));
    const msg = wrap.querySelector('#lyMsg'), keysEl = wrap.querySelector('#lyKeys'), prog = wrap.querySelector('#lyProg');
    prog.innerHTML = phrases.map(() => '<i></i>').join('');
    const keys = KEYS.map((k, i) => {
      const b = document.createElement('div'); b.className = 'lkey'; b.textContent = opts.hideNames ? '' : LABELS[i];
      keysEl.append(b); return b;
    });
    let pi = 0, pos = 0, listening = false, timers = [], alive = true;
    const later = (fn, ms) => { const t = setTimeout(() => alive && fn(), ms); timers.push(t); };

    function playPhrase(slow) {
      listening = false; pos = 0;
      msg.textContent = opts.heads ? 'Listen to this head\'s lullaby...' : 'Listen...';
      const ph = phrases[pi], gap = slow ? 750 : 520;
      ph.forEach((n, i) => later(() => { ctx.note(KEYS[n]); keys[n].classList.add('glow'); later(() => keys[n].classList.remove('glow'), gap * 0.7); }, 500 + i * gap));
      later(() => { listening = true; msg.textContent = 'Your turn! Play it back.'; }, 500 + ph.length * gap);
    }
    keys.forEach((k, i) => k.addEventListener('pointerdown', () => {
      ctx.note(KEYS[i]); k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 160);
      if (!listening) return;
      const ph = phrases[pi];
      if (i === ph[pos]) {
        pos++;
        if (pos === ph.length) {
          listening = false;
          prog.children[pi].classList.add('on');
          if (opts.heads) { (cerbArt ? who.querySelector('.heads') : who).children[pi].classList.add('sleep'); }
          if (cerbArt && pi === phrases.length - 1) who.querySelector('#cerbImg').src = ctx.art.url('greece_char_cerberus_alt') || cerbArt;
          pi++;
          if (pi === phrases.length) { msg.textContent = opts.heads ? 'Zzzzz...' : 'Beautiful!'; later(() => ctx.done({}), 1300); }
          else { msg.textContent = opts.heads ? 'Zzz... one head asleep! Next head...' : 'Perfect! Next tune...'; ctx.sfx('good'); later(() => playPhrase(), 1500); }
        }
      } else {
        listening = false;
        ctx.sfx('bad');
        msg.textContent = opts.heads ? 'WOOF! Too loud! Let\'s hear it again.' : 'Almost! Let\'s hear it again.';
        later(() => playPhrase(true), 1300);
      }
    }));
    ctx.setHint(() => {
      if (!listening) return;
      const n = phrases[pi][pos]; keys[n].classList.remove('hintme'); void keys[n].offsetWidth; keys[n].classList.add('hintme');
      ctx.toast('Next note: <b>' + LABELS[n] + '</b>' + (opts.hideNames ? ' (the ' + ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n] + ' string)' : ''));
    });
    later(() => playPhrase(), 300);
    return () => { alive = false; timers.forEach(clearTimeout); };
  }

  G.games.lyre = {
    start(host, ctx) {
      const r = ctx.round;
      const phrases = shuffle(TUNES[r]).slice(0, r === 3 ? 2 : 3);
      return build(host, ctx, phrases, { hideNames: r === 3, char: 'apollo' });
    }
  };
  G.games.lullaby = {
    start(host, ctx) {
      const phrases = LULLABIES.slice(0, ctx.round);
      return build(host, ctx, phrases, { heads: true, hideNames: ctx.round === 3 });
    }
  };
})();
