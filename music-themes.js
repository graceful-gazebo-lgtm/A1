// Original music for the hub and all four games, written as note data for audio.js.
// Every melody here was composed for this project (no borrowed themes).
// Notation: mel 'E5:2 G5:2' = note:length in eighth notes; chords 'C:4 G/B:4' = chord:beats.
(function () {
  const T = (name, fn) => AviAudio.theme(name, (B) => { const th = fn(B); return th.build ? th.build() : th; });
  const out = (b, extra) => Object.assign(b.build(), extra || {});

  // ================= HUB: cheerful adventure, marimba + celesta =================
  T('hub', (B) => {
    const b = new B(100);
    b.track('mar', 'marimba', 1, { pan: -0.15, send: 0.2 }).track('cel', 'celesta', 0.7, { pan: 0.3, send: 0.35 })
      .track('pad', 'pad', 0.75, { send: 0.4 }).track('bass', 'bass', 0.85, { send: 0.05 })
      .track('shk', 'shaker', 0.7, { pan: 0.25, send: 0.1 }).track('kick', 'kick', 0.5, { send: 0 }).track('clap', 'clap', 0.35, { send: 0.2 });
    const A = 'C:4 G/B:4 Am:4 F:4 C:4 G:4 F:4 G:4', Bc = 'F:4 G:4 Em:4 Am:4 Dm:4 G:4 C:4 C:4';
    const melA = 'E5:2 G5:2 C6:3 B5:1 A5:2 G5:2 D5:4 E5:2 A5:2 C6:2 B5:1 A5:1 G5:3 F5:1 E5:2 C5:2 E5:2 G5:2 C6:3 D6:1 E6:2 D6:2 B5:4 C6:2 A5:2 F5:2 A5:2 G5:6 r:2';
    const melB = 'A5:3 G5:1 F5:2 A5:2 B5:3 A5:1 G5:2 D6:2 E6:3 D6:1 B5:2 G5:2 A5:4 E5:4 F5:2 A5:2 D6:2 C6:2 B5:2 D6:2 G5:4 E5:2 G5:2 C6:4 r:8';
    const bed = (ch, full) => { b.chords('pad', ch); b.bass('bass', ch, 'x.....x.x.......'); b.beat('shk', '..o...o...o...oo', 8); if (full) { b.beat('kick', 'x.......x.......', 8); b.beat('clap', '....x.......x...', 8); } };
    b.section(8, () => { bed(A, false); b.arp('cel', A, [0, 1, 2, 3, 2, 1, 0, 1], { oct: 5, every: 2 }); });
    b.section(8, () => { bed(A, true); b.mel('mar', melA); });
    b.section(8, () => { bed(Bc, true); b.mel('mar', melB); b.arp('cel', Bc, [0, '.', 2, '.', 3, '.', 2, '.'], { oct: 5, every: 2, vel: 0.5 }); });
    b.section(8, () => { bed(A, true); b.mel('mar', melA); b.mel('cel', melA.replace(/(\d):/g, (m, o) => (+o + 1) + ':').replace(/r(\d)/g, 'r$1'), 2, { vel: 0.45 }); });
    return out(b, { gain: 0.9 });
  });

  // ================= JEDI =================
  // Light side: hopeful horn tune over strings and harp (D mixolydian colour).
  T('jedi_light', (B) => {
    const b = new B(84);
    b.track('horn', 'horn', 1, { send: 0.45 }).track('str', 'strings', 0.9, { send: 0.5 }).track('harp', 'harp', 0.7, { pan: 0.35, send: 0.4 })
      .track('choir', 'choir', 0.6, { send: 0.6 }).track('timp', 'timpani', 0.7, { send: 0.3 }).track('bass', 'bass', 0.6, { send: 0.1 }).track('sw', 'swell', 0.8, { send: 0.3 });
    const I = 'D:4 C:4 G:4 D:4', A = 'D:4 C:4 G:4 D:4 D:4 C:4 G:4 A:4', Bc = 'Bm:4 G:4 Em:4 A:4 Bm:4 G:4 A:4 D:4';
    const melA = 'A4:4 D5:2 E5:2 G5:3 E5:1 D5:2 C5:2 B4:4 D5:2 G5:2 F#5:6 r:2 A4:2 D5:2 F#5:2 A5:2 G5:3 E5:1 C5:4 D5:2 G5:2 B5:2 A5:2 A5:8';
    const melB = 'D5:2 F#5:2 B5:4 A5:2 G5:2 D5:4 E5:2 G5:2 B5:3 A5:1 A5:8 B5:3 A5:1 F#5:2 D5:2 G5:3 F#5:1 E5:2 D5:2 E5:2 F#5:2 G5:2 A5:2 F#5:8';
    const harp = (ch) => b.arp('harp', ch, [0, 1, 2, 3, 4, 3, 2, 1], { oct: 4, every: 2 });
    b.section(4, () => { b.chords('str', I, { oct: 3 }); harp(I); b.add('timp', 0, 'D2', 4, 0.8); b.add('sw', 48, null, 16, 1); });
    b.section(8, () => { b.chords('str', A, { oct: 3 }); harp(A); b.bass('bass', A, 'x.......x.......'); b.mel('horn', melA); b.add('timp', 0, 'D2', 4, 0.9); b.add('timp', 112, 'A1', 4, 0.7); });
    b.section(8, () => { b.chords('str', Bc, { oct: 3 }); harp(Bc); b.bass('bass', Bc, 'x.......x.......'); b.mel('horn', melB); b.chords('choir', Bc, { oct: 4, vel: 0.6 }); b.add('sw', 112, null, 16, 1); });
    b.section(8, () => { b.chords('str', A, { oct: 3 }); harp(A); b.bass('bass', A, 'x.......x.......'); b.mel('horn', melA); b.mel('str', melA.replace(/(\d):/g, (m, o) => (+o - 1) + ':'), 2, { vel: 0.5 }); b.chords('choir', A, { oct: 4, vel: 0.5 }); b.add('timp', 0, 'D2', 4, 1); });
    return out(b, { gain: 1 });
  });
  // Dark side: low choir, heavy drums, brooding brass in C minor (cartoon-spooky, not scary).
  T('jedi_dark', (B) => {
    const b = new B(70);
    b.track('brass', 'horn', 1, { send: 0.45 }).track('choir', 'choir', 0.8, { send: 0.6 }).track('ost', 'pizz', 0.9, { send: 0.25 })
      .track('taiko', 'taiko', 0.8, { send: 0.3 }).track('frame', 'frame', 0.4, { send: 0.2 }).track('drone', 'drone', 0.6, { send: 0.4 });
    const A = 'Cm:4 Db:4 Cm:4 Ab:4 Fm:4 Db:4 Ab:4 G:4';
    const mel = 'C4:4 Eb4:2 D4:2 Db4:6 r:2 G3:2 C4:2 Eb4:2 G4:2 Ab4:4 G4:2 Eb4:2 F4:4 Ab4:2 C5:2 Db5:4 C5:2 Ab4:2 Ab4:2 G4:2 F4:2 Eb4:2 G4:8';
    const bed = () => { b.arp('ost', A, [0, 0, 2, 0, 1, 0, 2, 1], { oct: 2, every: 2, vel: 0.8 }); b.beat('taiko', 'x.......o.......', 8); b.beat('frame', '......o.....o.o.', 8, null, 0.7); };
    b.section(8, () => { bed(); b.add('drone', 0, 'C2', 128, 0.8); b.chords('choir', A, { oct: 3, vel: 0.5 }); });
    b.section(8, () => { bed(); b.mel('brass', mel); b.chords('choir', A, { oct: 3, vel: 0.6 }); });
    b.section(8, () => { bed(); b.mel('brass', mel); b.mel('choir', mel.replace(/(\d):/g, (m, o) => (+o + 1) + ':'), 2, { vel: 0.5 }); b.add('drone', 0, 'C2', 128, 0.7); });
    return out(b, { gain: 0.95 });
  });
  // Battle (light and dark versions): driving strings, toms and brass hits in E minor.
  function battle(B, dark) {
    const b = new B(138);
    if (dark) b.transpose = -4;
    b.track('ost', 'pizz', 0.9, { send: 0.2, pan: -0.2 }).track('stab', 'brass', 0.8, { send: 0.3 }).track('horn', 'horn', 1, { send: 0.35 })
      .track('tom', 'tom', 0.7, { send: 0.2 }).track('snare', 'snare', 0.55, { send: 0.2 }).track('kick', 'kick', 0.7, { send: 0 })
      .track('bass', 'synbass', 0.8, { send: 0.05 }).track('choir', 'choir', 0.6, { send: 0.5 }).track('sw', 'swell', 0.7);
    const A = 'Em:4 C:4 D:4 B:4 Em:4 C:4 D:4 B:4', Bc = 'Am:4 Em:4 C:4 D:4 Am:4 B:4 Em:4 Em:4';
    const mel = 'E5:2 A5:2 C6:3 B5:1 B5:4 G5:2 E5:2 G5:3 A5:1 B5:2 C6:2 D6:4 A5:4 C6:3 B5:1 A5:2 E5:2 F#5:2 B5:2 D#6:4 E6:6 B5:2 E5:8';
    const drums = (n) => { b.beat('kick', 'x.....x...x.....', n); b.beat('snare', '....x.......x..o', n); b.beat('tom', '..o.....o.o...x.', n, 'E2'); };
    const ost = (ch) => { b.arp('ost', ch, [0, 0, 1, 0, 2, 0, 1, 0], { oct: 3, every: 1, len: 1, vel: 0.8 }); b.bass('bass', ch, 'x.x.x.x.x.x.x.x.', { len: 1 }); };
    b.section(8, () => { ost(A); drums(8); b.stabs('stab', A, 'x.....x.........', { oct: 4 }); });
    b.section(8, () => { ost(A); drums(8); b.stabs('stab', A, 'x.....x...x.....', { oct: 4 }); b.add('sw', 112, null, 16, 1); });
    b.section(8, () => { ost(Bc); drums(8); b.mel('horn', mel); b.stabs('stab', Bc, 'x...............', { oct: 3 }); });
    b.section(8, () => { ost(Bc); drums(8); b.mel('horn', mel); b.chords('choir', Bc, { oct: 4, vel: dark ? 0.8 : 0.5 }); b.stabs('stab', Bc, 'x.....x.........', { oct: 3 }); });
    return out(b, { gain: 0.8 });
  }
  T('jedi_battle', (B) => battle(B, false));
  T('jedi_battle_dark', (B) => battle(B, true));
  // Calm / Force: slow pads and bells for mind trials.
  T('jedi_calm', (B) => {
    const b = new B(62);
    b.track('pad', 'pad', 0.9, { send: 0.6, cut: 900, att: 2, rel: 3 }).track('bell', 'bell', 0.7, { send: 0.7, pan: 0.3 }).track('choir', 'choir', 0.4, { send: 0.7 });
    const A = 'Dmaj7:8 Bm7:8 Gmaj7:8 Asus2:8';
    b.section(8, () => { b.chords('pad', A, { oct: 3 }); b.arp('bell', A, [3, 2, 4, 1, 5, 3, 2, 4], { oct: 4, every: 4, prob: 0.55 }); });
    b.section(8, () => { b.chords('pad', A, { oct: 3 }); b.chords('choir', A, { oct: 4, vel: 0.5 }); b.arp('bell', A, [4, 3, 5, 2, 6, 4, 3, 1], { oct: 4, every: 4, prob: 0.6 }); });
    return out(b, { gain: 0.9, fadeIn: 2.5 });
  });
  // Trials and puzzles: curious, light sci-fi bounce in A dorian.
  T('jedi_trial', (B) => {
    const b = new B(108);
    b.track('cel', 'celesta', 1, { send: 0.35 }).track('arp', 'arp', 0.6, { send: 0.3, pan: -0.3 }).track('pizz', 'pizz', 0.9, { send: 0.15 })
      .track('hat', 'hat', 0.5, { pan: 0.3 }).track('kick', 'kick', 0.4).track('pad', 'pad', 0.5, { send: 0.4 });
    const A = 'Am7:4 D:4 Am7:4 D:4 Fmaj7:4 G:4 Em7:4 Am7:4';
    const mel = 'A5:1 C6:1 E6:2 D6:2 C6:2 B5:2 A5:2 F#5:4 A5:1 C6:1 E6:2 G6:2 E6:2 F#6:4 D6:4 C6:2 A5:2 E6:4 D6:2 B5:2 G5:4 E6:2 D6:2 B5:2 G5:2 A5:8';
    const bed = () => { b.arp('arp', A, [0, 2, 1, 3, 2, 1, 3, 2], { oct: 4, every: 2, vel: 0.6 }); b.bass('pizz', A, 'x...x..xx...x...', { oct: 2 }); b.beat('hat', '..o...o...o...o.', 8); b.beat('kick', 'x.......x.......', 8); b.chords('pad', A, { oct: 3, vel: 0.5 }); };
    b.section(8, () => { bed(); });
    b.section(8, () => { bed(); b.mel('cel', mel); });
    b.section(8, () => { bed(); b.mel('cel', mel); b.mel('pizz', mel.replace(/(\d):/g, (m, o) => (+o - 1) + ':'), 2, { vel: 0.5 }); });
    return out(b, { gain: 0.85 });
  });
  // Starship and space: synth pulse and soaring horn in G minor.
  T('jedi_space', (B) => {
    const b = new B(124);
    b.track('horn', 'horn', 1, { send: 0.4 }).track('arp', 'arp', 0.7, { send: 0.3, pan: 0.25 }).track('bass', 'synbass', 0.9, { send: 0.05 })
      .track('kick', 'kick', 0.6).track('snare', 'snare', 0.4, { send: 0.25 }).track('pad', 'strings', 0.6, { send: 0.4 }).amb('hum', 0.7);
    const A = 'Gm:4 Eb:4 Bb:4 F:4 Gm:4 Eb:4 Cm:4 D:4';
    const mel = 'D5:4 G5:2 A5:2 Bb5:4 G5:4 F5:2 G5:2 Bb5:2 D6:2 C6:8 D6:3 C6:1 Bb5:2 G5:2 G5:4 Bb5:4 C6:2 Bb5:2 G5:2 Eb5:2 F#5:8';
    const bed = (n) => { b.arp('arp', A, [0, 1, 2, 3, 2, 1, 2, 3], { oct: 4, every: 1, len: 1 }); b.bass('bass', A, 'x.x.x.x.x.x.x.x.', { len: 1 }); b.beat('kick', 'x...x...x...x...', n); b.beat('snare', '....x.......x...', n); };
    b.section(8, () => { bed(8); b.chords('pad', A, { oct: 3, vel: 0.6 }); });
    b.section(8, () => { bed(8); b.mel('horn', mel); b.chords('pad', A, { oct: 3, vel: 0.6 }); });
    return out(b, { gain: 0.8 });
  });

  // ================= GREECE: lyre, aulos and frame drum =================
  // Sea map: a lilting 6/8 voyage tune in D dorian with waves.
  T('greece_map', (B) => {
    const b = new B(176, 6, 2);
    b.track('lyre', 'pluck', 0.9, { send: 0.3, pan: -0.2 }).track('reed', 'reed', 0.8, { send: 0.35, pan: 0.15 }).track('flute', 'flute', 0.7, { send: 0.4 })
      .track('frame', 'frame', 0.6, { send: 0.15 }).track('tamb', 'tamb', 0.5, { pan: 0.3 }).track('bass', 'pluck', 0.7, { send: 0.1 }).amb('waves', 0.8);
    const A = 'Dm:6 C:6 Dm:6 Am:6 Bb:6 C:6 Dm:6 Dm:6', Bc = 'F:6 C:6 Dm:6 Am:6 Bb:6 C:6 A:6 Dm:6';
    const melA = 'A4:3 D5:1 E5:1 F5:1 G5:2 E5:1 C5:3 D5:1 E5:1 F5:1 A5:2 G5:1 E5:6 F5:2 G5:1 A5:2 Bb5:1 G5:3 E5:3 F5:2 E5:1 D5:2 C5:1 D5:6';
    const melB = 'C5:1 F5:1 A5:1 C6:3 Bb5:1 A5:1 G5:1 E5:3 F5:2 A5:1 D6:3 C6:2 B5:1 A5:3 D6:2 C6:1 Bb5:2 A5:1 G5:2 A5:1 Bb5:2 G5:1 A5:2 G5:1 E5:2 C#5:1 D5:6';
    const bed = (ch) => { b.arp('lyre', ch, [0, 1, 2, 3, 2, 1], { oct: 4, every: 2 }); b.bass('bass', ch, 'x.....f.....', { oct: 2 }); b.beat('frame', 'x.....o...o.', 8); b.beat('tamb', '......x.....', 8, null, 0.8); };
    b.section(8, () => { bed(A); });
    b.section(8, () => { bed(A); b.mel('reed', melA); });
    b.section(8, () => { bed(Bc); b.mel('flute', melB); });
    b.section(8, () => { bed(A); b.mel('reed', melA); b.mel('flute', melA.replace(/(\d):/g, (m, o) => (+o + 1) + ':'), 2, { vel: 0.5 }); });
    return out(b, { gain: 0.9 });
  });
  // Islands: playful G mixolydian tune for the mini-games.
  T('greece_island', (B) => {
    const b = new B(108);
    b.track('flute', 'flute', 1, { send: 0.35 }).track('lyre', 'pluck', 0.8, { send: 0.25, pan: -0.25 }).track('bass', 'pizz', 0.9, { send: 0.1 })
      .track('frame', 'frame', 0.5).track('tamb', 'tamb', 0.5, { pan: 0.3 });
    const A = 'G:4 F:4 C:4 G:4 G:4 F:4 C:4 D:4', Bc = 'Em:4 C:4 G:4 D:4 Em:4 C:4 D:4 G:4';
    const melA = 'D5:1 G5:1 B5:2 A5:2 G5:2 F5:2 A5:2 C6:4 E5:2 G5:2 C6:3 A5:1 B5:4 G5:4 D5:1 G5:1 B5:2 D6:2 B5:2 C6:2 A5:2 F5:4 G5:2 E5:2 C5:2 E5:2 F#5:4 A5:4';
    const melB = 'B5:3 A5:1 G5:2 E5:2 G5:2 E5:2 C5:4 D5:2 G5:2 B5:4 A5:6 r:2 B5:2 E6:2 D6:2 B5:2 C6:2 A5:2 E5:4 F#5:2 A5:2 D6:4 G5:6 r:2';
    const bed = (ch) => { b.arp('lyre', ch, [0, 2, 1, 2, 3, 2, 1, 2], { oct: 4, every: 2, vel: 0.6 }); b.bass('bass', ch, 'x.....x.f.......', { oct: 2 }); b.beat('frame', 'x.....x...o.....', 8); b.beat('tamb', '....x.......x.o.', 8); };
    b.section(8, () => { bed(A); });
    b.section(8, () => { bed(A); b.mel('flute', melA); });
    b.section(8, () => { bed(Bc); b.mel('flute', melB); });
    b.section(8, () => { bed(A); b.mel('flute', melA); });
    return out(b, { gain: 0.85 });
  });
  // Monsters (Cyclops, Medusa, Hydra, Minotaur, Scylla): sneaky A phrygian, low drums.
  T('greece_tense', (B) => {
    const b = new B(92);
    b.track('ost', 'pizz', 0.9, { send: 0.2 }).track('reed', 'reed', 0.8, { send: 0.4 }).track('drone', 'drone', 0.5, { send: 0.4 })
      .track('frame', 'frame', 0.6, { send: 0.2 }).track('taiko', 'taiko', 0.6, { send: 0.3 }).track('tek', 'tek', 0.4, { pan: 0.3 });
    const ost = 'A2:1 A2:1 E3:1 A2:1 Bb2:1 A2:1 E3:1 G2:1';
    const mel = 'r:4 E5:2 F5:2 E5:6 r:2 D5:2 C5:2 Bb4:2 A4:2 A4:8 r:4 G5:2 F5:2 E5:4 F5:2 E5:2 D5:2 E5:2 F5:2 Bb4:2 A4:8';
    const bed = () => { for (let i = 0; i < 8; i++) b.mel('ost', ost, 2, { at: i * 16, vel: 0.8 }); b.beat('taiko', 'x...............', 8); b.beat('frame', '...x..x.....x...', 8); b.beat('tek', '..o...o...o.o.o.', 8, null, 0.7); b.add('drone', 0, 'A1', 128, 0.8); };
    b.section(8, bed);
    b.section(8, () => { bed(); b.mel('reed', mel); });
    return out(b, { gain: 0.85 });
  });
  // Sail runs and storms: stormy D minor with crashing drums and wind.
  T('greece_storm', (B) => {
    const b = new B(126);
    b.track('ost', 'pizz', 0.9, { send: 0.2 }).track('horn', 'horn', 1, { send: 0.4 }).track('stab', 'brass', 0.7, { send: 0.3 })
      .track('taiko', 'taiko', 0.8, { send: 0.3 }).track('tom', 'tom', 0.6).track('choir', 'choir', 0.6, { send: 0.5 }).amb('waves', 1).amb('wind', 0.6);
    const A = 'Dm:4 Bb:4 C:4 Dm:4 Dm:4 Bb:4 Gm:4 A:4';
    const mel = 'D5:2 F5:2 A5:4 Bb5:2 A5:2 F5:4 G5:2 A5:2 Bb5:2 C6:2 A5:8 D6:3 C6:1 A5:2 F5:2 G5:3 F5:1 D5:4 Bb5:2 A5:2 G5:2 D5:2 E5:4 C#5:4';
    const bed = () => { b.arp('ost', A, [0, 1, 2, 1, 0, 1, 2, 3], { oct: 3, every: 1, len: 1, vel: 0.75 }); b.beat('taiko', 'x.....x...x.....', 8); b.beat('tom', '............x.x.', 8, 'D2'); b.stabs('stab', A, 'x...............', { oct: 3 }); };
    b.section(8, bed);
    b.section(8, () => { bed(); b.mel('horn', mel); });
    b.section(8, () => { bed(); b.mel('horn', mel); b.chords('choir', A, { oct: 4, vel: 0.6 }); });
    return out(b, { gain: 0.8 });
  });
  // Olympus feast: party time in C major.
  T('greece_feast', (B) => {
    const b = new B(120);
    b.track('flute', 'flute', 1, { send: 0.3 }).track('reed', 'reed', 0.6, { send: 0.3, pan: 0.2 }).track('lyre', 'pluck', 0.8, { send: 0.25, pan: -0.25 })
      .track('bass', 'pizz', 0.9).track('frame', 'frame', 0.55).track('tamb', 'tamb', 0.6, { pan: 0.3 }).track('clap', 'clap', 0.4, { send: 0.2 });
    const A = 'C:4 F:4 G:4 C:4 Am:4 F:4 G:4 C:4';
    const mel = 'G5:1 G5:1 E5:2 G5:2 C6:2 A5:2 C6:2 A5:2 F5:2 G5:2 B5:2 D6:2 B5:2 C6:4 G5:4 A5:2 C6:2 E6:2 C6:2 A5:2 F5:2 C6:4 B5:2 A5:2 G5:2 F5:2 E5:4 C5:4';
    const bed = () => { b.arp('lyre', A, [0, 1, 2, 1, 0, 1, 2, 3], { oct: 4, every: 2, vel: 0.6 }); b.bass('bass', A, 'x...f...x...f...', { oct: 2 }); b.beat('frame', 'x..x..x.x..x....', 8); b.beat('tamb', '..o...o...o...o.', 8); b.beat('clap', '....x.......x...', 8); };
    b.section(8, bed);
    b.section(8, () => { bed(); b.mel('flute', mel); });
    b.section(8, () => { bed(); b.mel('flute', mel); b.mel('reed', mel.replace(/(\d):/g, (m, o) => (+o - 1) + ':'), 2, { vel: 0.6 }); });
    return out(b, { gain: 0.85 });
  });

  // ================= EGYPT: harp, ney flute, wind and drips =================
  // Inside the tomb: mostly ambience, with a far-off harp and ney in D hijaz.
  T('egypt_tomb', (B) => {
    const b = new B(60);
    b.track('harp', 'harp', 0.8, { send: 0.6, pan: -0.3 }).track('ney', 'ney', 0.8, { send: 0.6, pan: 0.2 }).track('drone', 'drone', 0.55, { send: 0.5 })
      .track('frame', 'frame', 0.35, { send: 0.4 }).track('drip', 'drip', 0.7, { send: 0.8, pan: 0.4 }).amb('wind', 0.7).amb('rumble', 0.8);
    const harp = 'D4:1 Eb4:1 F#4:2 G4:4 r:8 A4:1 Bb4:1 A4:1 G4:1 F#4:4 r:8 G4:1 F#4:1 Eb4:2 D4:4 r:8 C4:1 D4:1 Eb4:1 F#4:1 D4:4 r:8';
    const ney = 'D5:4 Eb5:2 F#5:2 G5:6 F#5:2 Eb5:3 D5:1 Eb5:2 F#5:2 D5:8 A5:4 G5:2 F#5:2 G5:4 Eb5:4 F#5:2 Eb5:2 D5:4 D5:8';
    const bed = () => { b.add('drone', 0, 'D2', 128, 0.8); b.add('drone', 64, 'A2', 64, 0.4); b.beat('frame', 'x..o............', 8, null, 0.6);
      [7, 21, 38, 53, 70, 91, 102, 119].forEach((s, i) => b.add('drip', s, ['C7', 'G6', 'A6', 'D7'][i % 4], 1, 0.7, 0.45)); };
    b.section(8, () => { bed(); b.mel('harp', harp); });
    b.section(8, () => { bed(); b.mel('ney', ney, 2, { vel: 0.7 }); });
    b.section(8, () => { bed(); b.mel('harp', harp, 2, { prob: 0.7 }); });
    return out(b, { gain: 1, fadeIn: 3 });
  });
  // Title, dig site, map and Scribe School: warm desert tune with doumbek and sistrum.
  T('egypt_title', (B) => {
    const b = new B(84);
    b.track('harp', 'harp', 0.8, { send: 0.4, pan: -0.25 }).track('ney', 'ney', 1, { send: 0.45, pan: 0.15 }).track('dum', 'frame', 0.6, { send: 0.15 })
      .track('tek', 'tek', 0.5, { pan: 0.25 }).track('sis', 'sistrum', 0.6, { pan: 0.35, send: 0.3 }).track('bass', 'bass', 0.6).track('drone', 'drone', 0.4, { send: 0.4 }).amb('wind', 0.4);
    const A = 'D:4 Eb:4 D:4 Cm:4 Gm:4 Eb:4 D:4 D:4';
    const mel = 'A4:2 Bb4:1 A4:1 G4:2 F#4:2 G4:4 Bb4:2 A4:2 F#4:2 G4:2 A4:4 G4:2 Eb4:2 C4:4 D5:4 C5:2 Bb4:2 C5:2 Bb4:2 G4:4 A4:2 G4:1 F#4:1 Eb4:2 F#4:2 D4:8';
    const bed = () => { b.arp('harp', A, [0, 1, 2, 3, 2, 1, 0, 1], { oct: 3, every: 2, vel: 0.6 }); b.bass('bass', A, 'x.......x.......', { oct: 2 }); b.beat('dum', 'x.....x.x.......', 8); b.beat('tek', '...o.....o..o.o.', 8); b.beat('sis', '....x.......x...', 8, null, 0.8); b.add('drone', 0, 'D2', 128, 0.6); };
    b.section(8, bed);
    b.section(8, () => { bed(); b.mel('ney', mel); });
    b.section(8, () => { bed(); b.mel('ney', mel.replace(/(\d):/g, (m, o) => (+o + 1) + ':'), 2, { vel: 0.8 }); b.mel('harp', mel, 2, { vel: 0.5 }); });
    return out(b, { gain: 0.85 });
  });
  // Hall of Gods and the Judgment: solemn choir and timpani.
  T('egypt_judgment', (B) => {
    const b = new B(58);
    b.track('choir', 'choir', 1, { send: 0.6 }).track('ney', 'ney', 0.8, { send: 0.6 }).track('timp', 'timpani', 0.6, { send: 0.4 }).track('harp', 'harp', 0.6, { send: 0.5, pan: -0.3 }).amb('wind', 0.4);
    const A = 'Dm:8 Bb:8 Gm:8 A:8';
    const mel = 'D5:4 F5:4 A5:8 G5:4 F5:2 E5:2 D5:8 Bb4:4 D5:4 G5:6 F5:2 E5:4 C#5:4 A4:8';
    const bed = () => { b.chords('choir', A, { oct: 3, vel: 0.7 }); [0, 32, 64, 96].forEach((s, i) => b.add('timp', s, ['D2', 'Bb1', 'G1', 'A1'][i], 4, 0.8)); b.arp('harp', A, [0, 1, 2, 3], { oct: 3, every: 8, vel: 0.5 }); };
    b.section(8, bed);
    b.section(8, () => { bed(); b.mel('ney', mel, 2, { vel: 0.8 }); });
    return out(b, { gain: 1.4, fadeIn: 2.5 });
  });

  // ================= ROME: Circus Maximus =================
  // Stable and menus: friendly F major tune with lyre and flute.
  T('rome_stable', (B) => {
    const b = new B(100);
    b.track('flute', 'flute', 1, { send: 0.3 }).track('reed', 'reed', 0.5, { send: 0.3, pan: 0.2 }).track('lyre', 'pluck', 0.8, { send: 0.25, pan: -0.25 })
      .track('bass', 'pizz', 0.9).track('frame', 'frame', 0.5).track('tamb', 'tamb', 0.5, { pan: 0.3 });
    const A = 'F:4 C:4 Dm:4 Bb:4 F:4 Bb:4 C:4 F:4';
    const mel = 'C5:2 F5:2 A5:2 G5:1 F5:1 E5:2 G5:2 C6:4 D5:2 F5:2 A5:2 D6:2 C6:2 Bb5:2 F5:4 A5:2 F5:2 C5:2 F5:2 Bb5:3 A5:1 G5:2 F5:2 E5:2 G5:2 Bb5:2 G5:2 F5:6 r:2';
    const bed = () => { b.arp('lyre', A, [0, 1, 2, 1, 3, 1, 2, 1], { oct: 4, every: 2, vel: 0.6 }); b.bass('bass', A, 'x.......f.......', { oct: 2 }); b.beat('frame', 'x.....x...o.....', 8); b.beat('tamb', '....x.......x...', 8); };
    b.section(8, bed);
    b.section(8, () => { bed(); b.mel('flute', mel); });
    b.section(8, () => { bed(); b.mel('flute', mel); b.mel('reed', mel.replace(/(\d):/g, (m, o) => (+o - 1) + ':'), 2, { vel: 0.6 }); });
    return out(b, { gain: 0.85 });
  });
  // Race: triumphant fanfare with marching drums in D major.
  T('rome_race', (B) => {
    const b = new B(138);
    b.track('fan', 'brass', 1, { send: 0.35 }).track('horn', 'horn', 0.6, { send: 0.3, pan: -0.2 }).track('ost', 'pizz', 0.8, { send: 0.15, pan: 0.2 })
      .track('snare', 'snare', 0.55, { send: 0.2 }).track('taiko', 'taiko', 0.7, { send: 0.2 }).track('bass', 'bass', 0.8).track('stab', 'brass', 0.55, { send: 0.3 });
    const A = 'D:4 G:4 D:4 A:4 D:4 G:4 A:4 D:4', Bc = 'Bm:4 G:4 D:4 A:4 Bm:4 G:4 Em:4 A:4';
    const melA = 'A4:1 A4:1 D5:2 F#5:2 A5:2 B5:3 A5:1 G5:4 F#5:2 A5:2 D6:2 A5:2 E5:6 r:2 A4:1 A4:1 D5:2 F#5:2 A5:2 B5:2 D6:2 B5:2 G5:2 A5:2 G5:2 E5:2 C#5:2 D5:6 r:2';
    const melB = 'F#5:3 E5:1 D5:2 B4:2 D5:2 G5:2 B5:4 A5:3 G5:1 F#5:2 D5:2 E5:8 B5:2 A5:2 F#5:2 D5:2 G5:2 B5:2 D6:4 E6:2 D6:2 B5:2 G5:2 A5:6 r:2';
    const bed = (ch) => { b.arp('ost', ch, [0, 1, 2, 1], { oct: 3, every: 2, vel: 0.7 }); b.bass('bass', ch, 'x...x...x...x...', { oct: 2 }); b.beat('snare', 'x.oox.o.x.oox.xo', 8); b.beat('taiko', 'x.......x.......', 8); };
    b.section(8, () => { bed(A); b.mel('fan', melA); });
    b.section(8, () => { bed(Bc); b.mel('horn', melB); b.stabs('stab', Bc, 'x.......x.......', { oct: 3 }); });
    b.section(8, () => { bed(A); b.mel('fan', melA); b.mel('horn', melA.replace(/(\d):/g, (m, o) => (+o - 1) + ':'), 2, { vel: 0.6 }); });
    b.section(8, () => { bed(Bc); b.mel('fan', melB); b.stabs('stab', Bc, 'x...x...x...x...', { oct: 3 }); });
    return out(b, { gain: 0.75 });
  });
})();
