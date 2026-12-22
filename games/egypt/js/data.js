// Tomb of the Scribe: all hieroglyph data in one place.
// Every sign is a Unicode character drawn by the Noto Sans Egyptian Hieroglyphs font.
// `cp` is the Unicode code point; `tools/check-signs.py` checks each one against its
// official Unicode name (EGYPTIAN HIEROGLYPH <gardiner>), so a typo can't slip in.

// key   = what the keypad and game call the sound (kid-friendly, never a scholar's letter)
// say   = how Ba says it out loud
// pic   = what the picture shows
// set   = 1 learned in chamber 1, 2 learned in chamber 2, 0 = special sign (not a sound sign)
export const SIGNS = {
  // ---- chamber 1: the first 12 sound signs
  G17: { cp: 0x13153, key: 'm', say: 'm', pic: 'owl', set: 1, fact: 'Most animal signs are drawn from the side. The owl is special: it turns its face to look straight at you.' },
  N35: { cp: 0x13216, key: 'n', say: 'n', pic: 'water ripple', set: 1, fact: 'Three of these stacked up mean "water".' },
  D21: { cp: 0x1308B, key: 'r', say: 'r', pic: 'mouth', set: 1, fact: 'Egyptian had no L sound of its own, so the mouth sometimes stood in for L.' },
  D58: { cp: 0x130C0, key: 'b', say: 'b', pic: 'foot', set: 1, fact: 'A foot and a leg. The toes point toward the start of the line, just like the animals\' faces.' },
  X1: { cp: 0x133CF, key: 't', say: 't', pic: 'bread loaf', set: 1, fact: 'A round loaf. Tomb builders were paid in bread!' },
  Q3: { cp: 0x132AA, key: 'p', say: 'p', pic: 'stool', set: 1, fact: 'A little reed mat or stool.' },
  I9: { cp: 0x13191, key: 'f', say: 'f', pic: 'horned viper', set: 1, fact: 'A desert snake with two little horns. Egyptian had no V, so it can stand in for V.' },
  M17: { cp: 0x131CB, key: 'i', say: 'ee', pic: 'reed leaf', set: 1, fact: 'A flowering reed from the riverbank.' },
  G43: { cp: 0x13171, key: 'w', say: 'w or oo', pic: 'quail chick', set: 1, fact: 'A fluffy baby quail. It says w, or oo, or o.' },
  D46: { cp: 0x130A7, key: 'd', say: 'd', pic: 'hand', set: 1, fact: 'A flat hand, palm down.' },
  V31: { cp: 0x133A1, key: 'k', say: 'k', pic: 'basket with a handle', set: 1, fact: 'A woven basket. It says k, and can stand in for a hard C.' },
  S29: { cp: 0x132F4, key: 's', say: 's', pic: 'folded cloth', set: 1, fact: 'A folded piece of linen cloth.' },
  // ---- chamber 2: the rest of the sound signs
  G1: { cp: 0x1313F, key: 'a', say: 'ah (a soft stop)', pic: 'Egyptian vulture', set: 2, fact: 'A sound English does not have: a tiny catch in the throat. We say it like "ah".' },
  D36: { cp: 0x1309D, key: 'aa', say: 'aah (from deep in the throat)', pic: 'forearm', set: 2, fact: 'Another A sound English does not have, made deep in the throat.' },
  M17A: { cp: 0x131CC, key: 'y', say: 'y or ee', pic: 'two reed leaves', set: 2, fact: 'Two reeds side by side say y.' },
  O4: { cp: 0x13254, key: 'h', say: 'h', pic: 'reed shelter', set: 2, fact: 'A shelter made of reeds, seen from the side.' },
  V28: { cp: 0x1339B, key: 'hh', say: 'a strong, breathy h', pic: 'twisted flax wick', set: 2, fact: 'A lamp wick made of twisted flax. A breathier H than ours.' },
  Aa1: { cp: 0x1340D, key: 'kh', say: 'kh, like clearing your throat', pic: 'sieve or placenta', set: 2, fact: 'Scholars still argue about what this circle shows!' },
  F32: { cp: 0x13121, key: 'hy', say: 'a soft hy sound', pic: 'animal belly', set: 2, fact: 'The belly and tail of an animal.' },
  O34: { cp: 0x13283, key: 'z', say: 'z', pic: 'door bolt', set: 2, fact: 'The bolt that slid across to lock a door.' },
  N37: { cp: 0x13219, key: 'sh', say: 'sh', pic: 'pool of water', set: 2, fact: 'A garden pool, seen from above.' },
  N29: { cp: 0x1320E, key: 'q', say: 'q, a k from the back of the throat', pic: 'sandy hill slope', set: 2, fact: 'A hill of sand. It begins Cleopatra\'s name.' },
  W11: { cp: 0x133BC, key: 'g', say: 'g', pic: 'jar stand', set: 2, fact: 'A ring stand that kept round-bottomed jars from tipping over.' },
  V13: { cp: 0x1337F, key: 'ch', say: 'ch, as in "chip"', pic: 'tethering rope', set: 2, fact: 'A rope for tying up animals.' },
  I10: { cp: 0x13193, key: 'j', say: 'j', pic: 'cobra', set: 2, fact: 'A rearing cobra. The cobra also guarded the king\'s crown.' },
  // ---- numbers
  Z1: { cp: 0x133E4, pic: 'stroke', num: 1, set: 0, fact: 'One stroke means 1.' },
  V20: { cp: 0x13386, pic: 'cattle hobble (often called a heel bone)', num: 10, set: 0, fact: 'A rope loop for hobbling cattle means 10.' },
  V1: { cp: 0x13362, pic: 'coil of rope', num: 100, set: 0, fact: 'A coil of measuring rope means 100.' },
  M12: { cp: 0x131BC, pic: 'lotus plant', num: 1000, set: 0, fact: 'A lotus plant means 1,000. Lotuses covered the Nile marshes.' },
  D50: { cp: 0x130AD, pic: 'finger', num: 10000, set: 0, fact: 'A raised finger means 10,000.' },
  I8: { cp: 0x13190, pic: 'tadpole', num: 100000, set: 0, fact: 'A tadpole means 100,000, because frogs laid so many eggs.' },
  C11: { cp: 0x13068, pic: 'the god Heh with raised arms', num: 1000000, set: 0, fact: 'The god Heh with his arms up means a million, or "so many you can\'t count".' },
  // ---- special signs (words, names, gods)
  E23: { cp: 0x130ED, pic: 'lying lion', set: 0, key: 'l', fact: 'Late scribes used the lion for the L in Greek names like Ptolemy and Cleopatra.' },
  V4: { cp: 0x1336F, pic: 'lasso', set: 0, fact: 'A lasso. It says wa, and stood for the O in Greek names.' },
  Aa15: { cp: 0x1341D, pic: 'side', set: 0, fact: 'Another way to write m, used in Ptolemy\'s name.' },
  H8: { cp: 0x13187, pic: 'egg', set: 0, fact: 'An egg after a name shows it belongs to a woman or goddess.' },
  S34: { cp: 0x132F9, pic: 'ankh', set: 0, fact: 'The ankh says ankh and means life.' },
  Y5: { cp: 0x133E0, pic: 'game board', set: 0, fact: 'A board for the game senet. It says men.' },
  F35: { cp: 0x13124, pic: 'heart and windpipe', set: 0, fact: 'It says nefer, good or beautiful. Queen Nefertiti\'s name begins with it.' },
  F34: { cp: 0x13123, pic: 'heart', set: 0, fact: 'Egyptians thought you did your thinking with your heart.' },
  O1: { cp: 0x13250, pic: 'house plan', set: 0, fact: 'A house seen from above, with a doorway gap. It says per.' },
  N5: { cp: 0x131F3, pic: 'sun', set: 0, fact: 'The sun disk, the sign of the god Ra.' },
  G39: { cp: 0x1316D, pic: 'pintail duck', set: 0, fact: 'A pintail duck. It says sa, son.' },
  R4: { cp: 0x132B5, pic: 'loaf on an offering mat', set: 0, fact: 'Bread on a reed mat. It says hotep: peace, or an offering.' },
  R8: { cp: 0x132B9, pic: 'flag on a pole', set: 0, fact: 'Flags flew outside temples, so this sign means god.' },
  D28: { cp: 0x13093, pic: 'raised arms', set: 0, fact: 'Two raised arms: the ka, a person\'s life-spirit.' },
  R11: { cp: 0x132BD, pic: 'djed pillar', set: 0, fact: 'The djed pillar means steady and lasting. It was linked to Osiris\'s backbone.' },
  Y3: { cp: 0x133DE, pic: 'scribe\'s kit', set: 0, fact: 'A palette, a water pot and a pen case: everything a scribe needed.' },
  A1: { cp: 0x13000, pic: 'seated man', set: 0, fact: 'A seated man after a word shows it is about a man.' },
  D2: { cp: 0x13077, pic: 'face', set: 0, fact: 'A face, seen from the front. It says her.' },
  V30: { cp: 0x1339F, pic: 'basket', set: 0, fact: 'A basket without a handle. It says neb: lord, or every.' },
  N14: { cp: 0x131FC, pic: 'star', set: 0, fact: 'A five-pointed star, painted by the hundreds on tomb ceilings.' },
  G5: { cp: 0x13143, pic: 'falcon', set: 0, fact: 'The falcon is Horus, god of the sky and protector of the king.' },
  G26: { cp: 0x1315D, pic: 'sacred ibis', set: 0, fact: 'The ibis, bird of Thoth, god of writing.' },
  E15: { cp: 0x130E2, pic: 'lying jackal', set: 0, fact: 'A jackal lying down, ears up: Anubis, guardian of tombs.' },
  Q1: { cp: 0x132A8, pic: 'throne', set: 0, fact: 'A throne. Isis\'s name begins with it, and she wears it on her head.' },
  A40: { cp: 0x1302D, pic: 'seated god', set: 0, fact: 'A seated god after a name shows the name belongs to a god.' },
  H6: { cp: 0x13184, pic: 'ostrich feather', set: 0, fact: 'The feather of Ma\'at, goddess of truth.' },
  D10: { cp: 0x13080, pic: 'Eye of Horus', set: 0, fact: 'The Eye of Horus, a charm for protection and healing.' },
  V10: { cp: 0x13377, pic: 'cartouche', set: 0, fact: 'A loop of rope around a royal name: a cartouche.' }
};

export const g = (code) => String.fromCodePoint(SIGNS[code].cp);
export const SOUND_SIGNS = Object.keys(SIGNS).filter((k) => SIGNS[k].set === 1 || SIGNS[k].set === 2);
export const SET1 = Object.keys(SIGNS).filter((k) => SIGNS[k].set === 1);
export const SET2 = Object.keys(SIGNS).filter((k) => SIGNS[k].set === 2);
export const byKey = (key) => SOUND_SIGNS.find((k) => SIGNS[k].key === key);

// Real Egyptian words, written the standard way (sign by sign, picture clues included).
// sounds = the sound signs he taps on the keypad; glyphs = how a scribe actually wrote it.
// say = an everyday way to pronounce it (Egyptologists add an "e" between consonants).
// Every entry is on the proof sheet (proof.html) for checking.
export const WORDS = [
  { id: 'rn', sounds: ['r', 'n'], glyphs: ['D21', 'N35'], say: 'ren', mean: 'name', set: 1,
    note: 'The mouth and the water ripple: r + n.' },
  { id: 'pr', sounds: ['p', 'r'], glyphs: ['O1', 'Z1'], say: 'per', mean: 'house', set: 1,
    note: 'The house plan says per all by itself. The stroke means "this sign means what it shows."' },
  { id: 'ib', sounds: ['i', 'b'], glyphs: ['M17', 'D58', 'F34'], say: 'ib', mean: 'heart', set: 1,
    note: 'Reed + foot, then a heart picture as a clue to the meaning.' },
  { id: 'mn', sounds: ['m', 'n'], glyphs: ['Y5', 'N35'], say: 'men', mean: 'to stay, to last', set: 1,
    note: 'The game board sign says men by itself. The water ripple is a helper.' },
  { id: 'nfr', sounds: ['n', 'f', 'r'], glyphs: ['F35', 'I9', 'D21'], say: 'nefer', mean: 'good, beautiful', set: 1,
    note: 'The heart-and-windpipe sign says nefer by itself. The viper and mouth are helpers.' },
  { id: 'jmn', sounds: ['i', 'm', 'n'], glyphs: ['M17', 'Y5', 'N35', 'A40'], say: 'Amun', mean: 'Amun, the hidden god', set: 1,
    note: 'Reed + game board + water, and a seated god at the end because it is a god\'s name.' },
  { id: 'anx', sounds: ['aa', 'n', 'kh'], glyphs: ['S34', 'N35', 'Aa1'], say: 'ankh', mean: 'life', set: 2,
    note: 'The ankh says ankh by itself. The water ripple and the sieve are helpers.' },
  { id: 'ra', sounds: ['r', 'aa'], glyphs: ['D21', 'D36', 'N5', 'Z1'], say: 'Ra', mean: 'the sun, the god Ra', set: 2,
    note: 'Mouth + forearm, then the sun disk as a picture clue.' },
  { id: 'sa', sounds: ['s', 'a'], glyphs: ['G39', 'Z1'], say: 'sa', mean: 'son', set: 2,
    note: 'The pintail duck says sa. Kings called themselves "son of Ra".' },
  { id: 'htp', sounds: ['hh', 't', 'p'], glyphs: ['R4', 'X1', 'Q3'], say: 'hotep', mean: 'peace, an offering', set: 2,
    note: 'The offering mat says hotep. The bread and stool are helpers.' },
  { id: 'ntr', sounds: ['n', 'ch', 'r'], glyphs: ['R8'], say: 'netjer', mean: 'god', set: 2,
    note: 'One sign, a temple flag, says the whole word.' },
  { id: 'ka', sounds: ['k', 'a'], glyphs: ['D28', 'Z1'], say: 'ka', mean: 'life-spirit', set: 2,
    note: 'Two raised arms: the ka, a person\'s spirit double.' },
  { id: 'dd', sounds: ['j', 'd'], glyphs: ['R11'], say: 'djed', mean: 'steady, lasting', set: 2,
    note: 'The djed pillar says the whole word.' },
  { id: 'ss', sounds: ['s', 'sh'], glyphs: ['Y3', 'A1'], say: 'sesh', mean: 'scribe', set: 2,
    note: 'The scribe\'s kit, then a seated man because a scribe is a person.' },
  { id: 'sba', sounds: ['s', 'b', 'a'], glyphs: ['S29', 'D58', 'G1', 'N14'], say: 'seba', mean: 'star', set: 2,
    note: 'Cloth + foot + vulture, then a star as a picture clue.' },
  { id: 'hr', sounds: ['hh', 'r'], glyphs: ['D2', 'Z1'], say: 'her', mean: 'face', set: 2,
    note: 'A face, seen from the front.' },
  { id: 'nb', sounds: ['n', 'b'], glyphs: ['V30'], say: 'neb', mean: 'lord, every', set: 2,
    note: 'One basket says the whole word.' }
];
export const wordById = (id) => WORDS.find((w) => w.id === id);

// Royal names, copied sign by sign from published readings (see proof.html for sources).
// groups: each inner array is stacked top-to-bottom in one block; blocks run left to right.
export const CARTOUCHES = {
  ptolemy: {
    name: 'Ptolemy', groups: [['Q3', 'X1'], ['V4'], ['E23', 'Aa15'], ['M17'], ['M17'], ['S29']],
    reads: 'p-t-o-l-m-ee-s', source: 'Rosetta Stone short form: p:t-wA-l:M-i-i-s (ptwlmjs)'
  },
  cleopatra: {
    name: 'Cleopatra', groups: [['N29'], ['E23'], ['M17'], ['V4'], ['Q3'], ['G1'], ['D46'], ['D21'], ['G1'], ['X1', 'H8']],
    reads: 'k-l-e-o-p-a-d-r-a, then t and an egg', source: 'Philae obelisk reading used by Champollion (q-l-i-wA-p-A-d-r-A-t-H8)'
  },
  tut: {
    name: 'Tutankhamun', groups: [['M17'], ['Y5', 'N35'], ['X1', 'G43', 'X1'], ['S34']],
    reads: 'i-mn-n (Amun) first, then t-w-t, then ankh', source: 'Birth name i-mn:n-t&w&t-anx (twt-ankh-imn)'
  },
  avi: { name: 'Avi', groups: [['G1'], ['I9'], ['M17']], reads: 'a-f-i', source: 'Modern name, spelled the Ptolemaic way' }
};

export const GODS = [
  { id: 'ra', name: 'Ra', sign: 'N5', emoji: '☀️', look: 'falcon head with a sun disk', rules: 'the sun', niche: 'a sun disk' },
  { id: 'anubis', name: 'Anubis', sign: 'E15', emoji: '🐺', look: 'jackal head', rules: 'tombs and mummies', niche: 'an embalming table' },
  { id: 'thoth', name: 'Thoth', sign: 'G26', emoji: '🪶', look: 'ibis head', rules: 'writing and wisdom', niche: 'a scribe\'s palette' },
  { id: 'horus', name: 'Horus', sign: 'G5', emoji: '🦅', look: 'falcon head with the double crown', rules: 'the sky and the king', niche: 'the double crown' },
  { id: 'osiris', name: 'Osiris', sign: 'R11', emoji: '🌿', look: 'green skin, crook and flail', rules: 'the afterlife', niche: 'a crook and flail' },
  { id: 'isis', name: 'Isis', sign: 'Q1', emoji: '🪑', look: 'throne on her head', rules: 'magic and protection', niche: 'a throne' }
];

// Statements adapted from the "declaration of innocence" in the Book of the Dead, spell 125.
export const TRUE_SAYINGS = [
  'I have not stolen.',
  'I have not told lies.',
  'I have not made anyone cry.',
  'I have not taken milk from the mouths of children.'
];
export const SILLY_SAYINGS = [
  'I have hidden my vegetables under the table.',
  'I have fibbed about brushing my teeth.',
  'I have eaten my sister\'s dessert when she wasn\'t looking.',
  'I have blamed the cat for things I did.',
  'I have used my brother\'s pillow as a footrest.'
];

// Spelling rules for English names and messages (Message Maker, Secret Notes).
export const LETTER_MAP = [
  ['sh', 'N37'], ['ch', 'V13'], ['kh', 'Aa1'], ['th', 'X1'], ['ph', 'I9'], ['ee', 'M17A'], ['oo', 'G43'],
  ['a', 'G1'], ['b', 'D58'], ['c', 'V31'], ['d', 'D46'], ['e', 'M17'], ['f', 'I9'], ['g', 'W11'], ['h', 'O4'],
  ['i', 'M17'], ['j', 'I10'], ['k', 'V31'], ['l', 'E23'], ['m', 'G17'], ['n', 'N35'], ['o', 'G43'], ['p', 'Q3'],
  ['q', 'N29'], ['r', 'D21'], ['s', 'S29'], ['t', 'X1'], ['u', 'G43'], ['v', 'I9'], ['w', 'G43'], ['x', ['V31', 'S29']],
  ['y', 'M17A'], ['z', 'O34']
];
export function spellEnglish(text) {
  const out = []; // array of words; each word = array of sign codes
  for (const word of text.toLowerCase().split(/\s+/).filter(Boolean)) {
    const signs = []; let i = 0; let last = '';
    const w = word.replace(/[^a-z]/g, '');
    while (i < w.length) {
      if (w[i] === last && !'aeiou'.includes(w[i])) { i++; continue; } // doubled consonants written once
      let hit = null;
      for (const [k, v] of LETTER_MAP) if (w.startsWith(k, i)) { hit = [k, v]; break; }
      if (!hit) { i++; continue; }
      [].concat(hit[1]).forEach((c) => signs.push(c));
      last = w[i + hit[0].length - 1]; i += hit[0].length;
    }
    if (signs.length) out.push(signs);
  }
  return out;
}
