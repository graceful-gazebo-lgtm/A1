// Apollo's lyre (Delos) and Cerberus's lullabies (bonus). 8 strings = real C major scale, C4 to C5,
// laid out like piano keys with low C on the left. All melodies are original.
(function () {
  const KEYS = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
  const LABELS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'];
  // Round 1 (echo): watch the strings glow and listen, then play it back. Longer than a simple Simon game.
  const ECHO = [[0, 2, 4, 2, 0], [4, 5, 4, 2, 1], [7, 4, 2, 4, 0], [0, 1, 2, 4, 5, 4], [5, 4, 3, 2, 1, 0], [2, 4, 7, 5, 4, 2]];
  // Round 2 (read): the tune is written in letter names on a scroll. Round 3 (staff): written as real notes on a staff.
  // Public-domain tunes in C major (indexes into KEYS).
  const SONGS = [
    ['Frère Jacques', [0, 1, 2, 0, 0, 1, 2, 0]],
    ['Jingle Bells', [2, 2, 2, 2, 2, 2, 2, 4, 0, 1, 2]],
    ['Au Clair de la Lune', [0, 0, 0, 1, 2, 1, 0, 2, 1, 1, 0]],
    ['Lightly Row', [4, 2, 2, 3, 1, 1, 0, 1, 2, 3, 4, 4, 4]],
    ['London Bridge', [4, 5, 4, 3, 2, 3, 4]],
    ['Row, Row, Row Your Boat', [0, 0, 0, 1, 2, 2, 1, 2, 3, 4]],
    ['Ode to Joy', [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1]],
    ['Twinkle Twinkle', [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]],
    ['Mary Had a Little Lamb', [2, 1, 0, 1, 2, 2, 2, 1, 1, 1, 2, 4, 4]],
    ['the C major scale, going down', [7, 6, 5, 4, 3, 2, 1, 0]]
  ];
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
      '.lyre-score{position:absolute;left:50%;top:168px;transform:translateX(-50%);min-width:520px;max-width:1100px;background:linear-gradient(#fdf3d8,#efdcae);border:4px solid #8a6a20;border-radius:16px;padding:8px 18px;color:#3a2a10;display:flex;align-items:center;gap:14px;box-shadow:0 8px 20px rgba(0,0,0,.35)}' +
      '.lyre-score .ttl{font:700 16px "Space Grotesk",sans-serif;color:#8a5a10;writing-mode:vertical-rl;transform:rotate(180deg);max-height:90px;overflow:hidden}' +
      '.lyre-score .letters{display:flex;gap:8px;flex-wrap:wrap}.lyre-score .letters b{min-width:44px;height:52px;border-radius:10px;background:#fffaf0;border:2px solid #c8a050;display:flex;align-items:center;justify-content:center;font:700 30px "Space Grotesk",sans-serif}' +
      '.lyre-score .letters b.cur,.lyre-score svg .cur{background:#ffd166;fill:#d08a00}.lyre-score .letters b.done{opacity:.4}.lyre-score svg .done{opacity:.35}' +
      '.lyre-score .letters b.cur{box-shadow:0 0 0 3px #ffb020}.lyre-score .letters b.oops{animation:oops .35s}@keyframes oops{30%{transform:translateX(-6px);background:#ffb0a0}70%{transform:translateX(6px)}}' +
      '.lyre-score .hear{flex:none;min-height:52px;font-size:18px}' +
      '.lyre-wrap.reading .lkey{height:270px}' +
      '</style>' +
      '<div class="lyre-top"><div class="who"></div><div class="mg-msg" id="lyMsg"></div><div class="lyre-prog" id="lyProg"></div></div>' +
      '<div class="lyre-score" id="lyScore" hidden></div><div class="lyre-keys" id="lyKeys"></div>';
    host.append(wrap);
    const frame = ctx.art.url('greece_ui_lyre');
    if (frame) { const k = wrap.querySelector('#lyKeys'); k.style.cssText = 'background:none;border-style:solid;border-width:96px 70px 46px;border-image:url(' + frame + ') 46% 12% 19% 12% stretch;border-radius:0;padding:0 6px;bottom:24px'; }
    const who = wrap.querySelector('.who');
    const cerbArt = opts.heads && ctx.art.url('greece_char_cerberus');
    if (cerbArt) {
      who.className = 'cerb';
      who.innerHTML = '<img id="cerbImg" src="' + cerbArt + '" alt=""><div class="heads"><span>1</span><span>2</span><span>3</span></div>';
      ctx.art.img('greece_char_cerberus_alt');
    } else if (opts.heads) { who.className = 'heads'; who.innerHTML = '<span>🐕</span><span>🐶</span><span>🐩</span>'; }
    else who.append(ctx.art.char(opts.char || 'apollo'));
    const msg = wrap.querySelector('#lyMsg'), keysEl = wrap.querySelector('#lyKeys'), prog = wrap.querySelector('#lyProg'), score = wrap.querySelector('#lyScore');
    const mode = opts.mode || 'echo', reading = mode !== 'echo';
    if (reading) wrap.classList.add('reading');
    prog.innerHTML = phrases.map(() => '<i></i>').join('');
    const keys = KEYS.map((k, i) => {
      const b = document.createElement('div'); b.className = 'lkey'; b.textContent = opts.hideNames ? '' : LABELS[i];
      keysEl.append(b); return b;
    });
    let pi = 0, pos = 0, listening = false, timers = [], alive = true, slips = 0;
    const later = (fn, ms) => { const t = setTimeout(() => alive && fn(), ms); timers.push(t); };
    const tune = (k) => (phrases[k].notes || phrases[k]);

    // ----- written music: letter names (read) or notes on a treble staff (staff)
    function staffSVG(notes) {
      const gap = 14, step = gap / 2, x0 = 70, dx = Math.min(62, Math.max(40, 760 / notes.length)), w = x0 + notes.length * dx + 20, bottom = 78; // bottom line = E4
      const y = (n) => bottom - (n - 2) * step;
      let g = '<svg width="' + w + '" height="104" viewBox="0 0 ' + w + ' 104">';
      for (let l = 0; l < 5; l++) g += '<line x1="6" x2="' + (w - 6) + '" y1="' + (bottom - l * gap) + '" y2="' + (bottom - l * gap) + '" stroke="#5a4a20" stroke-width="2"/>';
      g += '<text x="8" y="' + (bottom + 10) + '" font-size="76" fill="#3a2a10" font-family="Bravura,\'Apple Symbols\',\'Noto Music\',\'Segoe UI Symbol\',serif">𝄞</text>';
      notes.forEach((n, i) => {
        const cx = x0 + i * dx + dx / 2, cy = y(n);
        g += '<g data-i="' + i + '">';
        if (n === 0) g += '<line x1="' + (cx - 16) + '" x2="' + (cx + 16) + '" y1="' + cy + '" y2="' + cy + '" stroke="#5a4a20" stroke-width="2"/>';
        g += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="9.5" ry="7" transform="rotate(-20 ' + cx + ' ' + cy + ')" fill="#2a1a08"/>';
        g += n >= 6 ? '<line x1="' + (cx - 8.5) + '" x2="' + (cx - 8.5) + '" y1="' + cy + '" y2="' + (cy + 40) + '" stroke="#2a1a08" stroke-width="2.4"/>'
          : '<line x1="' + (cx + 8.5) + '" x2="' + (cx + 8.5) + '" y1="' + cy + '" y2="' + (cy - 40) + '" stroke="#2a1a08" stroke-width="2.4"/>';
        g += '</g>';
      });
      return g + '</svg>';
    }
    function showScore() {
      if (!reading) return;
      const ph = phrases[pi], notes = tune(pi);
      score.hidden = false;
      score.innerHTML = '<div class="ttl">' + (ph.name ? ph.name : 'Tune ' + (pi + 1)) + '</div>' +
        (mode === 'staff' ? staffSVG(notes) : '<div class="letters">' + notes.map((n) => '<b>' + LABELS[n] + '</b>').join('') + '</div>') +
        '<button class="btn small hear">🔊 Hear it</button>';
      score.querySelector('.hear').onclick = () => { if (listening) playPhrase(false, true); };
      markScore();
    }
    function markScore() {
      if (!reading) return;
      const els = mode === 'staff' ? [...score.querySelectorAll('svg g[data-i]')] : [...score.querySelectorAll('.letters b')];
      els.forEach((e, i) => { e.classList.toggle('done', i < pos); e.classList.toggle('cur', i === pos); });
      if (mode === 'staff') els.forEach((e, i) => e.querySelectorAll('ellipse').forEach((el) => el.setAttribute('fill', i === pos ? '#d08a00' : '#2a1a08')));
    }
    function oops() {
      const els = mode === 'staff' ? [...score.querySelectorAll('svg g[data-i]')] : [...score.querySelectorAll('.letters b')];
      const e = els[pos]; if (!e) return; e.classList.remove('oops'); void e.getBoundingClientRect(); e.classList.add('oops');
    }

    function startTune() {
      pos = 0;
      if (reading) {
        showScore(); listening = true;
        msg.textContent = mode === 'staff' ? 'Read the notes on the staff and play them. Bottom line is E.' : 'Read the letters and play the tune!';
        if (opts.heads) msg.textContent = (mode === 'staff' ? 'Read this head\'s lullaby from the staff, ' : 'Read this head\'s lullaby, ') + 'then play it softly.';
      } else playPhrase();
    }
    // echo rounds glow the strings; "Hear it" in reading rounds plays the sound only
    function playPhrase(slow, soundOnly) {
      const wasListening = listening; listening = false; if (!soundOnly) pos = 0;
      if (!soundOnly) msg.textContent = opts.heads ? 'Listen to this head\'s lullaby...' : 'Listen...';
      const ph = tune(pi), gap = slow ? 750 : 520;
      ph.forEach((n, i) => later(() => { ctx.note(KEYS[n]); if (!soundOnly) { keys[n].classList.add('glow'); later(() => keys[n].classList.remove('glow'), gap * 0.7); } }, 300 + i * gap));
      later(() => { listening = true; if (!soundOnly) msg.textContent = 'Your turn! Play it back.'; else markScore(); }, 300 + ph.length * gap);
      if (soundOnly && !wasListening) listening = false;
    }
    keys.forEach((k, i) => k.addEventListener('pointerdown', () => {
      ctx.note(KEYS[i]); k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 160);
      if (!listening) return;
      const ph = tune(pi);
      if (i === ph[pos]) {
        pos++; markScore();
        if (pos === ph.length) {
          listening = false;
          prog.children[pi].classList.add('on');
          if (opts.heads) { (cerbArt ? who.querySelector('.heads') : who).children[pi].classList.add('sleep'); }
          if (cerbArt && pi === phrases.length - 1) who.querySelector('#cerbImg').src = ctx.art.url('greece_char_cerberus_alt') || cerbArt;
          pi++;
          if (pi === phrases.length) { msg.textContent = opts.heads ? 'Zzzzz...' : (reading ? 'Beautiful! You read music like a true musician!' : 'Beautiful!'); later(() => ctx.done({ perfect: slips === 0 }), 1500); }
          else {
            const named = reading && phrases[pi - 1].name ? 'That was ' + phrases[pi - 1].name + '! ' : '';
            msg.textContent = opts.heads ? 'Zzz... one head asleep! Next head...' : named + 'Next tune...'; ctx.sfx('good'); later(() => startTune(), 1700);
          }
        }
      } else {
        slips++; ctx.sfx('bad');
        if (reading) { oops(); msg.textContent = opts.heads ? 'Grrr... wrong note! Try that one again.' : 'Not that string. Look again at the ' + (mode === 'staff' ? 'note on the staff.' : 'letter.'); return; }
        listening = false;
        msg.textContent = opts.heads ? 'WOOF! Too loud! Let\'s hear it again.' : 'Almost! Let\'s hear it again.';
        later(() => playPhrase(true), 1300);
      }
    }));
    ctx.setHint(() => {
      if (!listening) return;
      const n = tune(pi)[pos]; keys[n].classList.remove('hintme'); void keys[n].offsetWidth; keys[n].classList.add('hintme');
      const where = mode === 'staff' ? (n === 0 ? ' (the note with its own little line, below the staff)' : n % 2 === 0 ? ' (a note sitting ON a line)' : ' (a note in a SPACE)') : '';
      ctx.toast('Next note: <b>' + LABELS[n] + '</b>' + where + (opts.hideNames ? ' (the ' + ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'][n] + ' string)' : ''));
    });
    later(() => startTune(), 300);
    return () => { alive = false; timers.forEach(clearTimeout); };
  }

  // Round 1: echo two-handed-length phrases. Round 2: read letter names. Round 3: read real notes on a staff.
  G.games.lyre = {
    start(host, ctx) {
      const r = ctx.round;
      if (r === 1) return build(host, ctx, shuffle(ECHO).slice(0, 3), { mode: 'echo', char: 'apollo' });
      const songs = shuffle(SONGS).slice(0, r === 2 ? 3 : 2).map(([name, notes]) => ({ name, notes }));
      return build(host, ctx, songs, { mode: r === 2 ? 'read' : 'staff', char: 'apollo' });
    }
  };
  G.games.lullaby = {
    start(host, ctx) {
      const r = ctx.round, phrases = LULLABIES.map((notes, k) => ({ name: ['Big head', 'Middle head', 'Small head'][k], notes }));
      return build(host, ctx, phrases, { heads: true, mode: r === 1 ? 'echo' : r === 2 ? 'read' : 'staff' });
    }
  };
})();
