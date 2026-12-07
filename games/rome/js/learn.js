// Lucius's warm-up questions: Roman history, Latin words, maths and logic.
// Maths is the hard end of grade 2 (adding and taking away with regrouping, place value to 1000, money, time, simple groups).
// Every question has three short answers (they are painted on signs in Answer Lane) and a one-line explanation.
import { WORDS } from './data.js';

const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function mc(q, right, wrong, explain, kind) {
  let w = [...new Set(wrong.map(String).filter((x) => x !== String(right)))];
  if (typeof right === 'number') { let k = 1; while (w.length < 2) { const c = String(right + k * 10); if (!w.includes(c) && c !== String(right)) w.push(c); k = k > 0 ? -k : -k + 1; } }
  const opts = shuffle([String(right), ...w.slice(0, 2)]);
  return { q, options: opts, answer: opts.indexOf(String(right)), explain, kind };
}
function shuffle(a) { a = [...new Set(a)]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function near(n, spread = 10) { const s = new Set(); while (s.size < 2) { const d = pick([-spread, spread, -1, 1, -2 * spread, 2 * spread, -9, 9, 11, -11]); if (n + d > 0 && n + d !== n) s.add(n + d); } return [...s]; }

// ---------- history: [question, right, wrong1, wrong2, explanation, circuit (0-3, or -1 any)]
const HISTORY = [
  ['What did the judge drop to start a race?', 'A white cloth', 'A big rock', 'A trumpet', 'The white cloth was called the mappa.', 0],
  ['How many racing teams were there in Rome?', '4', '2', '10', 'Reds, Blues, Greens and Whites.', 0],
  ['What did Romans call a chariot driver?', 'Auriga', 'Gladiator', 'Senator', 'Auriga means chariot driver.', 0],
  ['What counted the laps on the spina?', 'Eggs and dolphins', 'Bells', 'Candles', 'Seven eggs and seven dolphins tipped down, one per lap.', 0],
  ['A chariot crash was called a…', 'Shipwreck', 'Thunderbolt', 'Pancake', 'Romans called it a naufragium, a shipwreck.', 0],
  ['How many horses pull a biga?', '2', '4', '6', 'Bi means two. A biga has two horses.', 0],
  ['What did a winner get?', 'A palm branch', 'A pet lion', 'A new house', 'Winners got a palm branch, coins, and cheers.', 0],
  ['What is the wall down the middle of the track?', 'The spina', 'The arena', 'The forum', 'Spina means backbone. It runs down the middle.', 1],
  ['What were the turning posts called?', 'Metae', 'Columns', 'Gates', 'One meta, two metae. The turns there were the trickiest.', 1],
  ['Alexandria had a famous tall…', 'Lighthouse', 'Pyramid', 'Volcano', 'The Pharos lighthouse was one of the Seven Wonders.', 1],
  ['Alexandria is in which country today?', 'Egypt', 'Spain', 'France', 'Alexandria is on the coast of Egypt.', 1],
  ['"Hippodrome" means a track for…', 'Horses', 'Hippos', 'Ships', 'Hippos is the Greek word for horse!', 1],
  ['Why were chariots so light?', 'To go fast', 'To float', 'To fly', 'Wood and leather kept them light so horses could run fast.', 1],
  ['How many horses pull a quadriga?', '4', '2', '3', 'Quad means four.', 2],
  ['Where did chariots wait before a race?', 'Starting gates', 'A barn', 'A boat', 'The starting gates were called the carceres.', 2],
  ['How many starting gates did the Circus Maximus have?', '12', '4', '100', 'Twelve gates sprang open at the same moment.', 2],
  ['Why did drivers carry a small knife?', 'To cut the reins', 'To eat lunch', 'To fight', 'The reins were tied round their waist. In a crash they cut free.', 2],
  ['Antioch is in which country today?', 'Turkey', 'Italy', 'Egypt', 'Ancient Antioch is the city of Antakya in Turkey.', 2],
  ['Where did the best racehorses come from?', 'Spain and Africa', 'The moon', 'Iceland', 'Horses from Spain and North Africa were the most prized.', 2],
  ['Which was the biggest building in the Roman Empire?', 'Circus Maximus', 'The Colosseum', 'The Pantheon', 'The Circus Maximus held about 150,000 people or more.', 3],
  ['Who was the greatest charioteer?', 'Diocles', 'Brutus', 'Caesar', 'Diocles won 1,462 races!', 3],
  ['How many laps was a race in Rome?', '7', '3', '20', 'Seven laps, about 5 kilometres.', 3],
  ['What stood in the middle of the spina in Rome?', 'An obelisk', 'A windmill', 'A castle', 'A giant obelisk brought from Egypt.', 3],
  ['Who watched from a special box?', 'The emperor', 'The baker', 'The horses', 'The emperor sat in the pulvinar.', 3],
  ['A Roman coin was called a…', 'Sesterce', 'Dollar', 'Penny', 'Champions won millions of sesterces.', 3],
  ['What language did the Romans speak?', 'Latin', 'English', 'Chinese', 'Latin! Many English words come from it.', -1],
  ['What did fans throw to their favourite drivers?', 'Flowers and coins', 'Tomatoes', 'Snowballs', 'Happy fans threw flowers and coins.', -1]
];
// Latin and racing words: short meanings that fit on a sign
const WORD_SIGNS = { auriga: 'Chariot driver', biga: '2-horse chariot', quadriga: '4-horse chariot', spina: 'Middle wall', meta: 'Turning post', mappa: 'Starting cloth', carceres: 'Starting gates', naufragium: 'A crash', emperor: 'Ruler of Rome', slipstream: 'Calm air behind', sesterce: 'Roman coin', pompous: 'Very proud' };

// ---------- maths (hard end of grade 2)
function maths(level) {
  const kinds = ['add', 'sub', 'groups', 'place', 'money', 'time', 'pattern', 'laps'];
  const k = pick(kinds);
  if (k === 'add') { const a = R(26, 68), b = R(15, 99 - a); return mc(`Brutus has ${a} fans. ${b} more arrive. How many fans now?`, a + b, near(a + b), `${a} + ${b} = ${a + b}`, 'math'); }
  if (k === 'sub') { const a = R(52, 95), b = R(17, 48); return mc(`There are ${a} apples. The horses eat ${b}. How many are left?`, a - b, near(a - b), `${a} − ${b} = ${a - b}`, 'math'); }
  if (k === 'groups') { const c = R(2, 5), h = pick([2, 4]); return mc(`${c} chariots each have ${h} horses. How many horses?`, c * h, near(c * h, h), `${c} groups of ${h} make ${c * h}.`, 'math'); }
  if (k === 'place') { const h = R(1, 9), t = R(0, 9), o = R(1, 9); const n = h * 100 + t * 10 + o; return mc(`What number is ${h} hundreds, ${t} tens and ${o} ones?`, n, [h * 100 + o * 10 + t, h * 10 + t + o * 100].filter((x) => x !== n).concat([n + 100]), `${h} hundreds is ${h * 100}, plus ${t * 10}, plus ${o}.`, 'math'); }
  if (k === 'money') { const p = pick([35, 45, 55, 65, 25, 75]); return mc(`A seat costs ${p} coins. You pay with 100 coins. How much change?`, 100 - p, near(100 - p, 10), `100 − ${p} = ${100 - p}`, 'math'); }
  if (k === 'time') {
    const hr = R(1, 5), m = pick([0, 15, 30]), add = pick([15, 30, 45]); const tm = m + add, h2 = hr + Math.floor(tm / 60), m2 = tm % 60;
    const f = (H, Mi) => `${H}:${String(Mi).padStart(2, '0')}`;
    return mc(`The race starts at ${f(hr, m)}. It lasts ${add} minutes. When does it end?`, f(h2, m2), [f(h2, (m2 + 15) % 60), f(h2 + 1, m2)], `${f(hr, m)} plus ${add} minutes is ${f(h2, m2)}.`, 'math');
  }
  if (k === 'pattern') { const st = pick([5, 10, 25, 3, 4]), a = R(1, 6) * st; return mc(`What comes next? ${a}, ${a + st}, ${a + 2 * st}, …`, a + 3 * st, [a + 3 * st + 1, a + 4 * st], `The numbers go up by ${st} each time.`, 'math'); }
  const lap = pick([20, 25, 30]), n = R(2, 4); return mc(`One lap takes ${lap} seconds. How long do ${n} laps take?`, lap * n, near(lap * n, 10), `${n} groups of ${lap} seconds = ${lap * n} seconds.`, 'math');
}

// ---------- logic
function logic() {
  const names = shuffle(['Crumbus', 'Grumpia', 'Fabius', 'Pompilia', 'Septimus', 'Tiberius', 'Gaius']).slice(0, 3);
  const [a, b, c] = names;
  const k = R(0, 3);
  if (k === 0) return mc(`${a} is faster than ${b}. ${b} is faster than ${c}. Who is slowest?`, c, [a, b], `${a} beats ${b}, and ${b} beats ${c}, so ${c} is slowest.`, 'logic');
  if (k === 1) return mc(`${a} finished before ${b}. ${c} finished last. Who won?`, a, [b, c], `${c} was last and ${a} beat ${b}, so ${a} won.`, 'logic');
  if (k === 2) { const col = shuffle(['Red', 'Blue', 'Green', 'White']); return mc(`What comes next? ${col[0]}, ${col[1]}, ${col[0]}, ${col[1]}, …`, col[0], [col[1], col[2]], 'The colours take turns.', 'logic'); }
  return mc(`${a} is taller than ${b}. ${c} is shorter than ${b}. Who is tallest?`, a, [b, c], `${c} < ${b} < ${a}.`, 'logic');
}
function history(circuit) {
  const pool = HISTORY.filter((h) => h[5] === -1 || h[5] <= circuit);
  const h = pick(pool);
  return mc(h[0], h[1], [h[2], h[3]], h[4], 'history');
}
function word() {
  const keys = Object.keys(WORD_SIGNS), w = pick(keys);
  const wrong = shuffle(keys.filter((k) => k !== w)).slice(0, 2).map((k) => WORD_SIGNS[k]);
  return mc(`What does "${w}" mean?`, WORD_SIGNS[w], wrong, `${w[0].toUpperCase() + w.slice(1)}: ${WORDS[w] ? WORDS[w].mean : WORD_SIGNS[w]}`, 'word');
}

// A warm-up: 5 questions, mixing history, a word, maths and logic.
export function warmupSet(circuit = 0) {
  const set = [history(circuit), maths(), logic(), Math.random() < 0.5 ? word() : history(circuit), maths()];
  return shuffle(set.map((q, i) => Object.assign(q, { i }))).filter((q) => q.options.length === 3 && q.answer >= 0);
}
export const PASS_MARK = 4;
