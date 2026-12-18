// Head count (Lerna): reach exactly zero heads.
// CLUB: 3 heads off, 1 grows back (−2), needs 3 or more heads. TORCH: 1 head off for good (−1), uses a torch.
// SWORD: 1 head off, 2 grow back (+1). Plan the moves like a math problem.
(function () {
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  function optimal(h, t) { // BFS over (heads, torches)
    const seen = new Set([h + ',' + t]), q = [[h, t, 0]];
    while (q.length) {
      const [x, y, d] = q.shift();
      if (x === 0) return d;
      const next = [];
      if (x >= 3) next.push([x - 2, y]);
      if (y > 0 && x >= 1) next.push([x - 1, y - 1]);
      if (x < 45) next.push([x + 1, y]);
      for (const [a, b] of next) { const k = a + ',' + b; if (!seen.has(k)) { seen.add(k); q.push([a, b, d + 1]); } }
    }
    return Infinity;
  }
  function puzzle(r) {
    for (;;) {
      const h = r === 1 ? rnd(5, 9) : r === 2 ? rnd(10, 17) : rnd(18, 31);
      const t = r === 3 ? 1 : rnd(1, 2);
      const best = optimal(h, t);
      if (best < Infinity) return { h, t, best };
    }
  }
  G.hydraData = { optimal };

  G.games.hydra = {
    start(host, ctx) {
      // Dec 18 rework (Julian: keep the puzzle, make it clear): every swing plays out on screen. Heads fall,
      // new ones pop up, and the sum is written as it happens (9 − 3 = 6, then 6 + 1 = 7). Round 1 opens with a guided swing.
      const r = ctx.round, list = [puzzle(r), puzzle(r), puzzle(r)];
      let i = 0, heads, torches, moves, alive = true, allBest = true, busy = false, guide = r === 1, gen = 0;
      const ic = (n, e) => { const u = ctx.art.url('greece_item_' + n); return u ? '<img src="' + u + '" alt="" style="height:58px;filter:drop-shadow(0 3px 3px rgba(0,0,0,.5))">' : e; };
      const wrap = document.createElement('div'); wrap.className = 'mg-center'; wrap.style.gap = '10px';
      wrap.innerHTML = '<style>' +
        '.hy-heads{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:6px;width:900px;min-height:170px;font-size:60px;background:rgba(30,50,30,.75);border-radius:24px;padding:14px}' +
        '.hy-heads span{display:inline-block;animation:sway 1.6s ease-in-out infinite}.hy-heads span:nth-child(2n){animation-delay:.4s}@keyframes sway{50%{transform:rotate(8deg) translateY(-4px)}}' +
        '.hy-heads.art span{width:var(--hw,72px);height:calc(var(--hw,72px)*1.14);background-size:100% auto;background-position:center top;background-repeat:no-repeat;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))}' +
        '.hy-heads span.cut{animation:hyCut .55s ease-in forwards}@keyframes hyCut{20%{transform:scale(1.25) rotate(-10deg);filter:brightness(2) sepia(1) hue-rotate(-40deg) saturate(5)}100%{transform:translateY(90px) rotate(70deg) scale(.4);opacity:0}}' +
        '.hy-heads span.burn{animation:hyBurn .6s ease-in forwards}@keyframes hyBurn{30%{transform:scale(1.2);filter:brightness(2.2) sepia(1) saturate(6)}100%{transform:scale(.1);opacity:0;filter:brightness(.2)}}' +
        '.hy-heads span.grow{animation:hyGrow .5s cubic-bezier(.3,1.6,.5,1) both;box-shadow:0 0 0 4px #9ff0a8;border-radius:14px}@keyframes hyGrow{0%{transform:scale(0) translateY(40px)}100%{transform:scale(1)}}' +
        '.hy-body{position:absolute;left:6px;bottom:0;height:300px;pointer-events:none;filter:drop-shadow(0 8px 12px rgba(0,0,0,.5))}' +
        '.hy-top{display:flex;align-items:center;gap:22px}.hy-count{font:700 62px "Space Grotesk",sans-serif;text-shadow:0 3px 0 #1a3a1a;min-width:250px;text-align:center}.hy-count small{font-size:26px;font-weight:600;display:block;margin-top:-8px}' +
        '.hy-count.bump{animation:hyBump .3s}@keyframes hyBump{50%{transform:scale(1.25)}}' +
        '.hy-math{font:700 34px "Space Grotesk",sans-serif;background:rgba(20,24,43,.92);border:3px solid #6fae78;border-radius:16px;padding:10px 20px;min-width:330px;min-height:66px;text-align:center}.hy-math .off{color:#ff9a8a}.hy-math .on{color:#9ff0a8}.hy-math .dim{opacity:.55;font-size:22px;font-weight:500}' +
        '.hy-side{font:700 22px "Space Grotesk",sans-serif;background:rgba(20,24,43,.85);border-radius:14px;padding:10px 16px;text-align:center}' +
        '.hy-moves{display:flex;gap:18px}.hy-moves .btn{min-width:250px;min-height:112px;flex-direction:column;gap:2px;font-size:26px}.hy-moves .btn small{font-size:17px;font-weight:500;line-height:1.25}.hy-moves .btn b{color:#ffd166}' +
        '.hy-moves .btn.pulse{animation:hyPulse 1s ease-in-out infinite;border-color:#ffd166}@keyframes hyPulse{50%{transform:scale(1.07);box-shadow:0 0 0 8px rgba(255,209,102,.35)}}' +
        '</style>' +
        '<div class="mg-msg" id="hyMsg"></div>' +
        '<div class="hy-top"><div class="hy-side" id="hyTorches"></div><div class="hy-count" id="hyCount"></div><div class="hy-math" id="hyMath"></div></div>' +
        '<div class="hy-heads" id="hyHeads"></div>' +
        '<div class="hy-moves"><button class="btn" id="hyClub">' + ic('club', '🏏') + ' Club<small>Knocks off 3 heads,<br>then 1 grows back. <b>2 fewer</b></small></button>' +
        '<button class="btn" id="hyTorch">' + ic('torch', '🔥') + ' Torch<small>Burns 1 head.<br>Nothing grows back. <b>1 fewer</b></small></button>' +
        '<button class="btn" id="hySword">' + ic('sword', '🗡️') + ' Sword<small>Cuts off 1 head,<br>then 2 grow back. <b>1 more</b></small></button></div>' +
        '<div class="row center"><button class="btn ghost small" id="hyReset">↺ Start this Hydra again</button></div>';
      host.append(wrap);
      const $ = (id) => wrap.querySelector('#' + id);
      const A = ctx.art, headArt = A.url('greece_char_hydra_head1');
      if (A.url('greece_char_hydra_body')) { const b = new Image(); b.className = 'hy-body'; b.src = A.url('greece_char_hydra_body'); b.alt = ''; host.append(b); }
      if (headArt) { $('hyHeads').classList.add('art'); for (let k = 1; k <= 5; k++) { A.img('greece_char_hydra_head' + k); A.img('greece_char_hydra_head' + k + '_surprised'); } }
      const box = $('hyHeads');
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      let headN = 0;
      function mkHead() {
        const sp = document.createElement('span'); sp.dataset.k = (headN++ % 5) + 1;
        if (headArt) sp.style.backgroundImage = 'url(' + A.url('greece_char_hydra_head' + sp.dataset.k) + ')'; else sp.textContent = '🐍';
        return sp;
      }
      const live = () => [...box.children].filter((x) => !x.classList.contains('cut') && !x.classList.contains('burn'));
      function fit() { const n = Math.max(heads, live().length); box.style.setProperty('--hw', (n <= 12 ? 72 : n <= 22 ? 62 : 52) + 'px'); }
      function face(sur) { if (headArt) live().forEach((sp) => { sp.style.backgroundImage = 'url(' + A.url('greece_char_hydra_head' + sp.dataset.k + (sur ? '_surprised' : '')) + ')'; }); }
      function count(n) { const el = $('hyCount'); el.innerHTML = n + '<small>head' + (n === 1 ? '' : 's') + '</small>'; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
      function hud() {
        $('hyTorches').innerHTML = (torches ? '🔥'.repeat(torches) : '—') + '<br>' + torches + ' torch' + (torches === 1 ? '' : 'es') + ' left' + (r === 3 ? '<br>' + moves + ' of ' + (list[i].best + 1) + ' moves' : '');
        $('hyClub').disabled = busy || heads < 3; $('hyTorch').disabled = busy || torches < 1 || heads < 1; $('hySword').disabled = busy; $('hyReset').disabled = busy;
        $('hyClub').classList.toggle('pulse', guide && !busy && heads >= 3);
      }
      function load() {
        gen++; busy = false;
        const p = list[i]; heads = p.h; torches = p.t; moves = 0; headN = 0;
        box.innerHTML = ''; for (let k = 0; k < heads; k++) box.append(mkHead());
        fit(); count(heads);
        $('hyMath').innerHTML = '<span class="dim">Goal: exactly 0 heads</span>';
        $('hyMsg').textContent = guide ? 'This Hydra has ' + heads + ' heads. Tap the Club and watch what happens!'
          : 'Hydra ' + (i + 1) + ' of 3' + (r === 3 ? ': get to 0 heads in ' + (p.best + 1) + ' moves or fewer!' : ': get to exactly 0 heads. Save a torch for the last head!');
        hud();
      }
      async function chop(n, cls) { // the last n heads fall
        const hs = live().slice(-n); hs.forEach((sp) => sp.classList.add(cls)); await wait(600); hs.forEach((sp) => sp.remove());
      }
      async function grow(n) { for (let k = 0; k < n; k++) { const sp = mkHead(); sp.classList.add('grow'); box.append(sp); ctx.sfx('head_grow'); await wait(380); } setTimeout(() => box.querySelectorAll('.grow').forEach((x) => x.classList.remove('grow')), 900); }
      async function act(kind) {
        if (busy || !alive) return;
        const my = gen, was = heads, p = list[i], off = kind === 'club' ? 3 : 1, back = kind === 'club' ? 1 : kind === 'sword' ? 2 : 0;
        busy = true; moves++; if (kind === 'torch') torches--; hud();
        const M = $('hyMath');
        // step 1: heads come off
        ctx.sfx(kind === 'torch' ? 'whoosh' : 'club'); face(true);
        M.innerHTML = was + ' <span class="off">− ' + off + '</span> = ' + (was - off);
        $('hyMsg').textContent = kind === 'club' ? 'BONK! 3 heads fall off...' : kind === 'torch' ? 'WHOOSH! 1 head burned away for good.' : 'SLICE! 1 head falls off...';
        await chop(off, kind === 'torch' ? 'burn' : 'cut'); if (my !== gen || !alive) return;
        count(was - off); face(false);
        // step 2: heads grow back
        if (back) {
          await wait(350); if (my !== gen || !alive) return;
          $('hyMsg').textContent = '...but ' + back + (back === 1 ? ' new head grows' : ' new heads grow') + ' back!';
          M.innerHTML = (was - off) + ' <span class="on">+ ' + back + '</span> = ' + (was - off + back);
          await grow(back); if (my !== gen || !alive) return;
          count(was - off + back);
        }
        heads = was - off + back; fit();
        await wait(250); if (my !== gen || !alive) return;
        const net = back - off;
        M.innerHTML = was + ' <span class="off">− ' + off + '</span>' + (back ? ' <span class="on">+ ' + back + '</span>' : '') + ' = ' + heads + '<br><span class="dim">' + (net < 0 ? -net + ' fewer than before' : net + ' more than before') + '</span>';
        if (heads === 0) {
          $('hyMsg').textContent = 'The Hydra is out of heads! (It sulks into the swamp.)'; ctx.sfx('good');
          if (moves > p.best) allBest = false;
          guide = false;
          setTimeout(() => { if (!alive || my !== gen) return; i++; if (i < list.length) load(); else { if (allBest) ctx.trophy('hydra_tamer'); ctx.done({ perfect: allBest }); } }, 1600);
          return;
        }
        if (torches === 0) { ctx.bonk('No torch left for the last head! The Hydra grows back. Try again.'); setTimeout(() => alive && my === gen && load(), 1500); return; }
        if (r === 3 && moves > p.best + 1) { ctx.bonk('Too many moves! The Hydra regrows.'); setTimeout(() => alive && my === gen && load(), 1500); return; }
        busy = false;
        if (guide) { guide = false; $('hyMsg').textContent = 'See? The club makes 2 fewer each time. Now plan: you must land on exactly 0. Only the torch can burn the very last head!'; }
        else $('hyMsg').textContent = heads === 1 ? 'One head left. Which weapon takes off exactly 1?' : heads === 2 ? '2 heads left. The club needs 3 heads to swing at. Hmm...' : kind === 'sword' ? 'Now there is 1 more head. Sometimes that sets up the perfect club swing.' : heads + ' heads to go. Plan your next swing.';
        hud();
      }
      $('hyClub').onclick = () => act('club'); $('hyTorch').onclick = () => act('torch'); $('hySword').onclick = () => act('sword');
      $('hyReset').onclick = () => { ctx.sfx('tap'); load(); };
      ctx.setHint(() => {
        // best next move by BFS
        const opts = [];
        if (heads >= 3) opts.push(['Club', heads - 2, torches]);
        if (torches > 0) opts.push(['Torch', heads - 1, torches - 1]);
        opts.push(['Sword', heads + 1, torches]);
        opts.sort((a, b) => optimal(a[1], a[2]) - optimal(b[1], b[2]));
        ctx.toast('Try: <b>' + opts[0][0] + '</b>. Save your torch for the very end, when 1 head is left.');
      });
      load();
      return () => { alive = false; };
    }
  };
})();
