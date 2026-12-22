// AviVoice: recorded character voices for the story games (clips made ahead of time, nothing is sent anywhere).
// Each game keeps its clips in assets/voice/<key>.mp3 with a list in assets/voice/index.json.
// The key is a hash of "speaker|words", so if a line is edited its old clip simply stops matching and the line
// stays silent until tools/voice/make.py is run again. There is never a robotic stand-in voice.
// Clips play through AviAudio, so the parent's sound switch and volume apply, and the music dips while someone talks.
(function () {
  if (window.AviVoice) return;
  const BASE = 'assets/voice/', GAP = 0.28, LEVEL = 1.25;
  let have = null, turn = 0, playing = null;

  // The words as they are heard: no [[word|meaning]] or [word] markup, no tags, single spaces.
  function norm(t) {
    return String(t).replace(/\[\[([^|\]]+)(\|[^\]]*)?\]\]/g, '$1').replace(/\[([^\]]+)\]/g, '$1').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }
  function key(who, text) {
    let h = 5381;
    for (const ch of String(who).toLowerCase() + '|' + norm(text)) h = (Math.imul(h, 33) ^ ch.codePointAt(0)) >>> 0;
    return h.toString(16).padStart(8, '0');
  }
  const list = fetch(BASE + 'index.json').then((r) => (r.ok ? r.json() : [])).then((a) => { have = new Set(a); }).catch(() => { have = new Set(); });

  function settings() { try { return Hub.settings(); } catch (e) { return {}; } }
  const on = () => settings().voices !== false && settings().sound !== false;

  function stop() {
    turn++;
    if (playing) { try { playing.onended = null; playing.stop(); } catch (e) {} playing = null; }
    if (window.AviAudio) AviAudio.talking(false);
  }

  async function clip(k) {
    const r = await fetch(BASE + k + '.mp3');
    if (!r.ok) throw new Error('voice clip ' + k + ': ' + r.status);
    const data = await r.arrayBuffer(), ctx = AviAudio.ctx();
    return new Promise((res, rej) => ctx.decodeAudioData(data, res, rej));
  }

  // Speaks [{who, text}, ...] in order. Anything still talking stops first. Lines without a clip are skipped.
  async function say(lines) {
    stop();
    const mine = turn;
    if (!window.AviAudio || !on()) return;
    await list;
    const keys = lines.map((l) => key(l.who, l.text)).filter((k) => have.has(k));
    if (mine !== turn || !keys.length) return;
    let next = clip(keys[0]);
    try {
      for (let i = 0; i < keys.length; i++) {
        const buf = await next;
        if (mine !== turn) return;
        if (i + 1 < keys.length) { next = clip(keys[i + 1]); next.catch(() => {}); }
        const ctx = AviAudio.ctx(), src = ctx.createBufferSource(), g = ctx.createGain();
        g.gain.value = LEVEL; src.buffer = buf; src.connect(g).connect(AviAudio.fx());
        AviAudio.talking(true); playing = src;
        await new Promise((res) => { src.onended = res; src.start(ctx.currentTime + (i ? GAP : 0.12)); });
        if (mine !== turn) return;
      }
    } catch (e) { console.warn(e); }
    if (mine === turn) { playing = null; AviAudio.talking(false); }
  }

  // The little speaker button for story screens. onOn() runs when voices are switched back on (to replay the page).
  const ICON = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path d="M5 12v8h6l8 6V6l-8 6z" fill="currentColor"/>';
  function button(onOn) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'voice-btn';
    const paint = () => {
      const v = settings().voices !== false;
      b.innerHTML = ICON + (v ? '<path d="M23 11c3 3 3 7 0 10M26 8c5 5 5 11 0 16" ' : '<path d="M23 12l7 8M30 12l-7 8" ') + 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
      b.setAttribute('aria-label', v ? 'Turn character voices off' : 'Turn character voices on'); b.setAttribute('aria-pressed', String(v));
    };
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const v = settings().voices === false; Hub.setSetting('voices', v); paint();
      if (v) { if (onOn) onOn(); } else stop();
    });
    paint(); return b;
  }

  const css = document.createElement('style');
  css.textContent = '.voice-btn{width:56px;height:56px;flex:none;border-radius:50%;border:2px solid rgba(255,255,255,.45);background:rgba(12,16,34,.6);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}.voice-btn[aria-pressed=false]{color:rgba(255,255,255,.55)}';
  document.head.appendChild(css);
  window.addEventListener('pagehide', stop);

  window.AviVoice = { say, stop, button, key, norm, on, list, has: (who, text) => !!have && have.has(key(who, text)) };
})();
