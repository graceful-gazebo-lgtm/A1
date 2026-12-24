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

// ---------- history: [question, right, wrong1, wrong2, explanation, circuit (0-3, or -1 any), sources]
// Julian (Dec 7): only quiz history Avi has already met. Sources: fN = fact card N seen, s:key = story scene seen, w:word = word meaning seen.
const HISTORY = [
  ['What did the judge drop to start a race?', 'A white cloth', 'A big rock', 'A trumpet', 'The white cloth was called the mappa.', 0, ["f3", "s:r4"]],
  ['How many racing teams were there in Rome?', '4', '2', '10', 'Reds, Blues, Greens and Whites.', 0, ["f4", "s:faction"]],
  ['What did Romans call a chariot driver?', 'Auriga', 'Gladiator', 'Senator', 'Auriga means chariot driver.', 0, ["s:intro"]],
  ['What counted the laps on the spina?', 'Eggs and dolphins', 'Bells', 'Candles', 'Seven eggs and seven dolphins tipped down, one per lap.', 0, ["f0"]],
  ['A chariot crash was called a…', 'Shipwreck', 'Thunderbolt', 'Pancake', 'Romans called it a naufragium, a shipwreck.', 0, ["f5"]],
  ['How many horses pull a biga?', '2', '4', '6', 'Bi means two. A biga has two horses.', 0, ["f12"]],
  ['What did a winner get?', 'A palm branch', 'A pet lion', 'A new house', 'Winners got a palm branch, coins, and cheers.', 0, ["f9", "s:champion"]],
  ['What is the wall down the middle of the track?', 'The spina', 'The arena', 'The forum', 'Spina means backbone. It runs down the middle.', 1, ["f14"]],
  ['What were the turning posts called?', 'Metae', 'Columns', 'Gates', 'One meta, two metae. The turns there were the trickiest.', 1, ["f15", "s:n1"]],
  ['Alexandria had a famous tall…', 'Lighthouse', 'Pyramid', 'Volcano', 'The Pharos lighthouse was one of the Seven Wonders.', 1, ["s:villageDone"]],
  ['Alexandria is in which country today?', 'Egypt', 'Spain', 'France', 'Alexandria is on the coast of Egypt.', 1, ["s:a1"]],
  ['"Hippodrome" means a track for…', 'Horses', 'Hippos', 'Ships', 'Hippos is the Greek word for horse!', 1, ["s:villageDone"]],
  ['Why were chariots so light?', 'To go fast', 'To float', 'To fly', 'Wood and leather kept them light so horses could run fast.', 1, ["f18"]],
  ['How many horses pull a quadriga?', '4', '2', '3', 'Quad means four.', 2, ["f12", "s:n1"]],
  ['Where did chariots wait before a race?', 'Starting gates', 'A barn', 'A boat', 'The starting gates were called the carceres.', 2, ["f7"]],
  ['How many starting gates did the Circus Maximus have?', '12', '4', '100', 'Twelve gates sprang open at the same moment.', 2, ["f7"]],
  ['Why did drivers carry a small knife?', 'To cut the reins', 'To eat lunch', 'To fight', 'The reins were tied round their waist. In a crash they cut free.', 2, ["f11"]],
  ['Antioch is in which country today?', 'Turkey', 'Italy', 'Egypt', 'Ancient Antioch is the city of Antakya in Turkey.', 2, ["s:alexDone"]],
  ['Where did the best racehorses come from?', 'Spain and Africa', 'The moon', 'Iceland', 'Horses from Spain and North Africa were the most prized.', 2, ["f16"]],
  ['Which was the biggest building in the Roman Empire?', 'Circus Maximus', 'The Colosseum', 'The Pantheon', 'The Circus Maximus held about 150,000 people or more.', 3, ["f6", "s:antiochDone"]],
  ['Who was the greatest charioteer?', 'Diocles', 'Brutus', 'Caesar', 'Diocles won 1,462 races!', 3, ["f1", "s:r1", "s:legendIntro"]],
  ['How many laps was a race in Rome?', '7', '3', '20', 'Seven laps, about 5 kilometres.', 3, ["f2", "s:r4"]],
  ['What stood in the middle of the spina in Rome?', 'An obelisk', 'A windmill', 'A castle', 'A giant obelisk brought from Egypt.', 3, ["f14"]],
  ['Who watched from a special box?', 'The emperor', 'The baker', 'The horses', 'The emperor sat in the pulvinar.', 3, ["f17"]],
  ['A Roman coin was called a…', 'Sesterce', 'Dollar', 'Penny', 'Champions won millions of sesterces.', 3, ["w:sesterce"]],
  ['What language did the Romans speak?', 'Latin', 'English', 'Chinese', 'Latin! Many English words come from it.', -1, ["s:intro"]],
  ['What did fans throw to their favourite drivers?', 'Flowers and coins', 'Tomatoes', 'Snowballs', 'Happy fans threw flowers and coins.', -1, ["f10"]]
];
// Latin and racing words: short meanings that fit on a sign
const WORD_SIGNS = { auriga: 'Chariot driver', biga: '2-horse chariot', quadriga: '4-horse chariot', spina: 'Middle wall', meta: 'Turning post', mappa: 'Starting cloth', carceres: 'Starting gates', naufragium: 'A crash', emperor: 'Ruler of Rome', slipstream: 'Calm air behind', sesterce: 'Roman coin', pompous: 'Very proud' };

// ---------- maths (hard end of grade 2)
// Variety: every question type has a key. Keys asked lately (kept across warm-ups in localStorage) are avoided
// until everything else has had a turn.
const RKEY = 'rome.warmRecent';
let recent = []; try { recent = JSON.parse(localStorage.getItem(RKEY) || '[]'); } catch (e) { recent = []; }
function fresh(keys, keep) {
  const un = keys.filter((k) => !used.has(k)); const pool = un.filter((k) => !recent.includes(k));
  let k; if (pool.length) k = pick(pool); else { const order = (un.length ? un : keys).slice().sort((x, y) => recent.lastIndexOf(x) - recent.lastIndexOf(y)); k = order[0]; }
  used.add(k); recent = recent.filter((x) => x !== k); recent.push(k); if (recent.length > keep) recent = recent.slice(-keep);
  try { localStorage.setItem(RKEY, JSON.stringify(recent)); } catch (e) { /* private mode */ }
  return k;
}
const NAMES = ['Crumbus', 'Grumpia', 'Fabius', 'Pompilia', 'Septimus', 'Tiberius', 'Gaius', 'Brutus', 'Lucius'];
const f2 = (H, Mi) => `${H}:${String(Mi).padStart(2, '0')}`;
const MATHS = {
  add: () => { const a = R(26, 68), b = R(15, 99 - a), w = pick([`Brutus has ${a} fans. ${b} more arrive. How many fans now?`, `The stable has ${a} bales of hay. A cart brings ${b} more. How many bales now?`, `${a} people sit in the stands. ${b} more sit down. How many people now?`]); return mc(w, a + b, near(a + b), `${a} + ${b} = ${a + b}`, 'math'); },
  add3: () => { const a = R(11, 30), b = R(11, 30), c = R(5, 20); return mc(`Three carts carry ${a}, ${b} and ${c} melons. How many melons in all?`, a + b + c, near(a + b + c), `${a} + ${b} + ${c} = ${a + b + c}`, 'math'); },
  sub: () => { const a = R(52, 95), b = R(17, 48), w = pick([`There are ${a} apples. The horses eat ${b}. How many are left?`, `${a} flags hang in the circus. The wind blows ${b} away. How many are left?`, `Lucius has ${a} carrots. He gives away ${b}. How many does he keep?`]); return mc(w, a - b, near(a - b), `${a} − ${b} = ${a - b}`, 'math'); },
  missing: () => { const a = R(18, 55), t = a + R(12, 40); return mc(`${a} + ? = ${t}. What is the missing number?`, t - a, near(t - a), `${t} − ${a} = ${t - a}, so ${a} + ${t - a} = ${t}.`, 'math'); },
  groups: () => { const c = R(2, 5), h = pick([2, 4]); return mc(`${c} chariots each have ${h} horses. How many horses?`, c * h, near(c * h, h), `${c} groups of ${h} make ${c * h}.`, 'math'); },
  legs: () => { const n = R(3, 9); return mc(`A horse has 4 legs. How many legs do ${n} horses have?`, n * 4, near(n * 4, 4), `${n} groups of 4 make ${n * 4}.`, 'math'); },
  wheels: () => { const n = R(4, 10); return mc(`Each chariot has 2 wheels. How many wheels on ${n} chariots?`, n * 2, near(n * 2, 2), `Double ${n} is ${n * 2}.`, 'math'); },
  tens: () => { const n = R(3, 9), k = pick([5, 10]); return mc(`${n} bags each hold ${k} coins. How many coins?`, n * k, near(n * k, k), `Count by ${k}s, ${n} times: ${n * k}.`, 'math'); },
  share: () => { const k = pick([2, 3, 4, 5]), q = R(2, 9); return mc(`${k * q} carrots are shared equally between ${k} horses. How many does each horse get?`, q, near(q, 1).map((x) => Math.max(1, x)), `${k * q} shared between ${k} is ${q} each.`, 'math'); },
  half: () => { const n = R(6, 40) * 2; return mc(`What is half of ${n}?`, n / 2, near(n / 2), `${n / 2} + ${n / 2} = ${n}.`, 'math'); },
  double: () => { const n = R(13, 48); return mc(`What is double ${n}?`, n * 2, near(n * 2), `${n} + ${n} = ${n * 2}.`, 'math'); },
  quarter: () => { const n = R(2, 10) * 4; return mc(`A race has ${n} laps. You have done a quarter of them. How many laps is that?`, n / 4, [n / 2, n / 4 + 1], `A quarter means 4 equal parts. ${n} in 4 parts is ${n / 4}.`, 'math'); },
  place: () => { const h = R(1, 9), t = R(0, 9), o = R(1, 9); const n = h * 100 + t * 10 + o; return mc(`What number is ${h} hundreds, ${t} tens and ${o} ones?`, n, [h * 100 + o * 10 + t, h * 10 + t + o * 100].filter((x) => x !== n).concat([n + 100]), `${h} hundreds, ${t} tens, ${o} ones is ${n}.`, 'math'); },
  digit: () => { const h = R(1, 9), t = R(1, 9), o = R(1, 9); if (t === h || t === o || h === o) return MATHS.place(); /* three different digits, so both wrong answers are digits of the number */ return mc(`In the number ${h * 100 + t * 10 + o}, which digit is in the tens place?`, t, [h, o], `${h} hundreds, ${t} tens, ${o} ones.`, 'math'); },
  biggest: () => { const a = R(120, 880), s = [a, a + pick([9, 11, 18]), a - pick([10, 20, 100])]; return mc(`Which number is the biggest?`, Math.max(...s), s.filter((x) => x !== Math.max(...s)), `${Math.max(...s)} is the biggest of the three.`, 'math'); },
  round: () => { let n = R(12, 88); if (n % 10 === 5 || n % 10 === 0) n += 2; const r = Math.round(n / 10) * 10; return mc(`About ${n} people came. What is ${n} rounded to the nearest ten?`, r, [r === Math.floor(n / 10) * 10 ? r + 10 : r - 10, r + (r > n ? 10 : -10) || r + 20], `${n} is closest to ${r}.`, 'math'); },
  oddeven: () => { const s = shuffle([R(5, 24) * 2, R(5, 24) * 2 + 1, R(25, 44) * 2 + 1]), ev = s.find((x) => x % 2 === 0); return mc(`Which of these numbers is even?`, ev, s.filter((x) => x !== ev), `Even numbers end in 0, 2, 4, 6 or 8.`, 'math'); },
  money: () => { const p = pick([35, 45, 55, 65, 25, 75]); return mc(`A seat costs ${p} coins. You pay with 100 coins. How much change?`, 100 - p, near(100 - p, 10), `100 − ${p} = ${100 - p}`, 'math'); },
  shop: () => { const a = pick([12, 15, 18, 24]), b = pick([9, 14, 16, 21]); return mc(`A helmet costs ${a} coins and a whip costs ${b} coins. How much for both?`, a + b, near(a + b), `${a} + ${b} = ${a + b}`, 'math'); },
  time: () => { const hr = R(1, 5), m = pick([0, 15, 30]), add = pick([15, 30, 45]); const tm = m + add, h2 = hr + Math.floor(tm / 60), m2 = tm % 60; return mc(`The race starts at ${f2(hr, m)}. It lasts ${add} minutes. When does it end?`, f2(h2, m2), [f2(h2, (m2 + 15) % 60), f2(h2 + 1, m2)], `${f2(hr, m)} plus ${add} minutes is ${f2(h2, m2)}.`, 'math'); },
  minutes: () => { const h = R(1, 3), m = pick([10, 15, 20, 30]); return mc(`How many minutes are in ${h} hour${h > 1 ? 's' : ''} and ${m} minutes?`, h * 60 + m, [h * 100 + m, h * 60 + m + 10], `One hour is 60 minutes. ${h} × 60 + ${m} = ${h * 60 + m}.`, 'math'); },
  pattern: () => { const st = pick([5, 10, 25, 3, 4]), a = R(1, 6) * st; return mc(`What comes next? ${a}, ${a + st}, ${a + 2 * st}, …`, a + 3 * st, [a + 3 * st + 1, a + 4 * st], `The numbers go up by ${st} each time.`, 'math'); },
  down: () => { const st = pick([2, 5, 10]), a = R(8, 12) * st; return mc(`What comes next? ${a}, ${a - st}, ${a - 2 * st}, …`, a - 3 * st, [a - 3 * st - 1, a - 4 * st], `The numbers go down by ${st} each time.`, 'math'); },
  laps: () => { const lap = pick([20, 25, 30]), n = R(2, 4); return mc(`One lap takes ${lap} seconds. How long do ${n} laps take?`, lap * n, near(lap * n, 10), `${n} groups of ${lap} seconds = ${lap * n} seconds.`, 'math'); },
  twostep: () => { const a = R(20, 40), b = R(10, 25), c = R(5, 15); return mc(`A stable has ${a} horses. ${b} go out to race, then ${c} come back. How many horses are in the stable now?`, a - b + c, near(a - b + c), `${a} − ${b} = ${a - b}, then ${a - b} + ${c} = ${a - b + c}.`, 'math'); },
  twostep2: () => { const n = R(2, 4), p = pick([5, 10]), x = pick([3, 6, 8]); return mc(`You buy ${n} apples for ${p} coins each and one carrot for ${x} coins. How much do you pay?`, n * p + x, near(n * p + x), `${n} × ${p} = ${n * p}, and ${n * p} + ${x} = ${n * p + x}.`, 'math'); },
  measure: () => { const a = R(30, 60), b = R(15, 35); return mc(`The red track is ${a} metres long. The blue track is ${b} metres longer. How long is the blue track?`, a + b, near(a + b), `${a} + ${b} = ${a + b} metres.`, 'math'); },
  roman: () => { const n = pick([3, 4, 6, 7, 8, 9, 11, 12, 15, 16]), rn = { 3: 'III', 4: 'IV', 6: 'VI', 7: 'VII', 8: 'VIII', 9: 'IX', 11: 'XI', 12: 'XII', 15: 'XV', 16: 'XVI' }[n]; return mc(`Roman numbers: I is 1, V is 5, X is 10. A small one in front is taken away. What is ${rn}?`, n, [n + 1, n === 4 || n === 9 ? n + 2 : n - 1], `${rn} = ${n}.`, 'math'); }
};
function maths() { return MATHS[fresh(Object.keys(MATHS).map((k) => 'm:' + k), 20).slice(2)](); }

// ---------- logic
const LOGIC = {
  slowest: (a, b, c) => mc(`${a} is faster than ${b}. ${b} is faster than ${c}. Who is slowest?`, c, [a, b], `${a} beats ${b}, and ${b} beats ${c}, so ${c} is slowest.`, 'logic'),
  fastest: (a, b, c) => mc(`${a} is slower than ${b}. ${b} is slower than ${c}. Who is fastest?`, c, [a, b], `${c} beats ${b}, and ${b} beats ${a}.`, 'logic'),
  won: (a, b, c) => mc(`${a} finished before ${b}. ${c} finished last. Who won?`, a, [b, c], `${c} was last and ${a} beat ${b}, so ${a} won.`, 'logic'),
  tallest: (a, b, c) => mc(`${a} is taller than ${b}. ${c} is shorter than ${b}. Who is tallest?`, a, [b, c], `${c} is shortest, then ${b}, then ${a}.`, 'logic'),
  middle: (a, b, c) => mc(`${a} is older than ${b}. ${c} is older than ${a}. Who is in the middle?`, a, [b, c], `From youngest: ${b}, ${a}, ${c}.`, 'logic'),
  second: (a, b, c) => mc(`${a} came in just behind ${b}. ${c} came in last of the three. Who came second?`, a, [b, c], `${b} first, ${a} second, ${c} third.`, 'logic'),
  aab: () => { const col = shuffle(['Red', 'Blue', 'Green', 'White']); return mc(`What comes next? ${col[0]}, ${col[0]}, ${col[1]}, ${col[0]}, ${col[0]}, …`, col[1], [col[0], col[2]], `The pattern is ${col[0]}, ${col[0]}, ${col[1]}, again and again.`, 'logic'); },
  abc: () => { const col = shuffle(['Red', 'Blue', 'Green', 'White']); return mc(`What comes next? ${col[0]}, ${col[1]}, ${col[2]}, ${col[0]}, ${col[1]}, …`, col[2], [col[0], col[3]], `The pattern is ${col[0]}, ${col[1]}, ${col[2]}, again and again.`, 'logic'); },
  odd1: () => { const [q, r, w1, w2, ex] = pick([['Which one does not belong?', 'Carrot', 'Horse', 'Donkey', 'A carrot is a vegetable. The others are animals.'], ['Which one does not belong?', 'Wheel', 'Apple', 'Pear', 'A wheel is not a fruit.'], ['Which one does not belong?', 'Monday', 'Red', 'Blue', 'Monday is a day. The others are colours.'], ['Which one does not belong?', 'Triangle', 'Seven', 'Twelve', 'A triangle is a shape. The others are numbers.'], ['Which one does not belong?', 'Boat', 'Helmet', 'Sandal', 'You wear a helmet and a sandal. You do not wear a boat.']]); return mc(q, r, [w1, w2], ex, 'logic'); },
  analogy: () => { const [q, r, w1, w2, ex] = pick([['Bird is to nest as horse is to…', 'Stable', 'Saddle', 'River', 'A bird lives in a nest. A horse lives in a stable.'], ['Foot is to sandal as head is to…', 'Helmet', 'Glove', 'Belt', 'A sandal goes on a foot. A helmet goes on a head.'], ['Day is to sun as night is to…', 'Moon', 'Cloud', 'Rain', 'The sun shines by day, the moon by night.'], ['Boat is to water as chariot is to…', 'Track', 'Sky', 'Sea', 'A boat moves on water. A chariot moves on a track.'], ['Small is to big as slow is to…', 'Fast', 'Tiny', 'Late', 'They are opposites. The opposite of slow is fast.']]); return mc(q, r, [w1, w2], ex, 'logic'); },
  allbut: (a, b, c) => { const col = shuffle(['red', 'blue', 'green']); return mc(`${a}, ${b} and ${c} each wear a different colour: red, blue or green. ${a} wears ${col[0]}. ${b} does not wear ${col[1]}. What does ${c} wear?`, col[1][0].toUpperCase() + col[1].slice(1), [col[0], col[2]].map((x) => x[0].toUpperCase() + x.slice(1)), `${b} must wear ${col[2]}, so ${c} wears ${col[1]}.`, 'logic'); },
  days: () => { const d = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], i = R(0, 6), k = pick([2, 3]); return mc(`Today is ${d[i]}. The big race is in ${k} days. What day is the race?`, d[(i + k) % 7], [d[(i + k + 1) % 7], d[(i + k + 6) % 7]], `Count on ${k} days from ${d[i]}.`, 'logic'); },
  order4: (a, b, c) => { const d = pick(NAMES.filter((x) => ![a, b, c].includes(x))); return mc(`Four chariots finish. ${d} comes first. ${a} beats ${b}. ${c} comes after ${b}. Who comes third?`, b, [a, c], `First ${d}, then ${a}, then ${b}, then ${c}.`, 'logic'); },
  shakes: () => { const n = pick([3, 4, 5]), ans = n * (n - 1) / 2; return mc(`${n} drivers meet. Each driver shakes hands with every other driver once. How many handshakes?`, ans, [n, n * (n - 1)], n === 3 ? 'A-B, A-C, B-C: 3 handshakes.' : n === 4 ? 'The first shakes 3 hands, the next 2 new ones, then 1: 3 + 2 + 1 = 6.' : '4 + 3 + 2 + 1 = 10.', 'logic'); },
  farm: () => { const h = R(2, 4), k = R(1, 4), legs = h * 4 + k * 2; return mc(`In the stable yard there are horses and chickens. You count ${h + k} heads and ${legs} legs. How many horses?`, h, [h + 1, k === h ? h - 1 : k].filter((x) => x > 0), `${h} horses have ${h * 4} legs and ${k} chickens have ${k * 2}: ${legs} legs and ${h + k} heads.`, 'logic'); },
  ages: (a, b, c) => { const x = R(6, 9), up = R(2, 4), dn = R(1, up - 1 || 1); return mc(`${a} is ${up} years older than ${b}. ${b} is ${x}. ${c} is ${dn} year${dn > 1 ? 's' : ''} younger than ${a}. How old is ${c}?`, x + up - dn, [x + up, x - dn], `${a} is ${x} + ${up} = ${x + up}, so ${c} is ${x + up} − ${dn} = ${x + up - dn}.`, 'logic'); },
  triangle: () => mc(`What comes next? 1, 3, 6, 10, …`, 15, [14, 13], 'Add 2, then 3, then 4, then 5.', 'logic'),
  liar: (a, b) => mc(`${a} says, “${b} took the last apple.” ${b} says, “I didn’t!” Only one of them is telling the truth, and the apple was eaten by a horse. Who told the truth?`, b, [a, 'Both of them'], `A horse ate it, so ${b} didn’t take it. ${b} told the truth.`, 'logic'),
  grow: () => { const a = R(1, 3); return mc(`What comes next? ${a}, ${a * 2}, ${a * 4}, ${a * 8}, …`, a * 16, [a * 10, a * 12], 'Each number is double the one before.', 'logic'); }
};
function logic() {
  const [a, b, c] = shuffle(NAMES).slice(0, 3);
  return LOGIC[fresh(Object.keys(LOGIC).map((k) => 'l:' + k), 12).slice(2)](a, b, c);
}
// words whose meaning a story scene explains in plain words
const SCENE_WORDS = { intro: ['auriga'], a1: ['slipstream'], n1: ['quadriga', 'meta'], r4: ['mappa'], villageDone: [], champion: ['emperor'] };
let used = new Set();
function known(K, src) { return src.some((x) => x[0] === 'f' ? K.facts.has(+x.slice(1)) : x.startsWith('s:') ? K.scenes.has(x.slice(2)) : K.words.has(x.slice(2))); }
function history(K) {
  const pool = HISTORY.filter((h) => known(K, h[6]) && !used.has('h:' + h[0]));
  if (!pool.length) return null;
  const key = fresh(pool.map((h) => 'h:' + h[0]), 60), h = pool.find((x) => 'h:' + x[0] === key);
  return mc(h[0], h[1], [h[2], h[3]], h[4], 'history');
}
function word(K) {
  const keys = Object.keys(WORD_SIGNS).filter((w) => K.words.has(w) && !used.has('w:' + w));
  if (!keys.length) return null;
  const w = fresh(keys.map((k) => 'w:' + k), 60).slice(2);
  const others = Object.keys(WORD_SIGNS).filter((k) => k !== w);
  const wrong = shuffle(others).slice(0, 2).map((k) => WORD_SIGNS[k]);
  return mc(`What does "${w}" mean?`, WORD_SIGNS[w], wrong, `${w[0].toUpperCase() + w.slice(1)}: ${WORDS[w] ? WORDS[w].mean : WORD_SIGNS[w]}`, 'word');
}

// A warm-up: 5 questions. Two are history or words Avi has already met (fewer if he hasn't met enough yet),
// the rest are maths and logic. K = {facts: Set of fact indexes, scenes: Set of scene keys, words: Set of words}.
export function warmupSet(K) {
  used = new Set();
  K.words = new Set([...(K.words || []), ...[...K.scenes].flatMap((k) => SCENE_WORDS[k] || [])]);
  const set = [history(K) || logic(), maths(), logic(), (Math.random() < 0.5 ? word(K) : history(K)) || history(K) || word(K) || maths(), maths()];
  return shuffle(set.map((q, i) => Object.assign(q, { i }))).filter((q) => q.options.length === 3 && q.answer >= 0);
}
export const PASS_MARK = 4;
