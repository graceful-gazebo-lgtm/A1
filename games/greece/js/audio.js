// Sound: a plucked-string lyre (real pitches) and simple effects, all synthesized.
// Safari needs a tap before audio starts; G.audio.unlock() is called on the first tap.
(function () {
  let ctx = null, master = null;
  const cache = {};
  const NOTES = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G3: 196.0, A3: 220.0 };

  function off() { return window.AviAudio && !AviAudio.soundOn(); }
  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = window.AviAudio ? AviAudio.ctx() : new AC(); // shared context + parent-mode volume
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(window.AviAudio ? AviAudio.fx() : ctx.destination);
    return ctx;
  }

  // Karplus-Strong plucked string, rendered once per pitch.
  function pluckBuffer(freq) {
    const key = Math.round(freq * 100);
    if (cache[key]) return cache[key];
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.6);
    const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    const period = Math.round(sr / freq), ring = new Float32Array(period);
    for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const next = (idx + 1) % period;
      const v = 0.5 * (ring[idx] + ring[next]) * 0.996;
      d[i] = ring[idx];
      ring[idx] = v; idx = next;
    }
    // soften the attack a touch
    for (let i = 0; i < 200; i++) d[i] *= i / 200;
    cache[key] = buf;
    return buf;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, vol, filterFreq) {
    if (!ensure()) return;
    const sr = ctx.sampleRate, buf = ctx.createBuffer(1, Math.floor(sr * dur), sr), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = filterFreq || 800; g.gain.value = vol || 0.3;
    s.buffer = buf; s.connect(f); f.connect(g); g.connect(master); s.start();
  }

  G.audio = {
    NOTES,
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume(); },
    note(name, vol) {
      if (!ensure() || off()) return;
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = pluckBuffer(NOTES[name] || name); g.gain.value = vol || 0.7;
      s.connect(g); g.connect(master); s.start();
    },
    sfx(name) {
      if (off()) return;
      switch (name) {
        case 'tap': tone(660, 0.06, 'triangle', 0.12); break;
        case 'good': tone(523, 0.12, 'triangle', 0.18); setTimeout(() => tone(784, 0.18, 'triangle', 0.18), 90); break;
        case 'bad': tone(220, 0.25, 'sawtooth', 0.08, 150); break;
        case 'bonk': tone(300, 0.3, 'square', 0.08, 80); noise(0.15, 0.15, 400); break;
        case 'coin': tone(988, 0.08, 'square', 0.07); setTimeout(() => tone(1319, 0.15, 'square', 0.07), 70); break;
        case 'star': [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.15), i * 90)); break;
        case 'win': ['C4', 'E4', 'G4', 'C5', 'G4', 'C5'].forEach((n, i) => setTimeout(() => G.audio.note(n, 0.6), i * 140)); break;
        case 'splash': noise(0.4, 0.25, 1200); break;
        case 'whoosh': noise(0.3, 0.2, 2500); break;
        case 'hiss': noise(0.5, 0.15, 5000); break;
        case 'stone': noise(0.6, 0.35, 300); tone(90, 0.5, 'sine', 0.2); break;
        case 'baa': tone(330, 0.35, 'sawtooth', 0.06, 300); break;
        case 'grunt': tone(110, 0.3, 'sawtooth', 0.12, 70); break;
        case 'moo': tone(140, 0.7, 'sawtooth', 0.1, 100); break;
        case 'page': noise(0.12, 0.08, 3000); break;
      }
    }
  };
})();
