// Lists every spoken line in the Jedi, Greek and chariot games as {who, text}, plus words for the clip maker.
// Usage: node tools/voice/extract.mjs <jedi|greece|rome> > lines.json      (text must match what the game shows)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const grab = (src, name) => { const m = new RegExp('const ' + name + ' = ([\\[{][\\s\\S]*?\\n?[\\]}]);\\n').exec(src); if (!m) throw new Error('no ' + name); return new Function('return ' + m[1])(); };
const out = [], add = (who, text) => out.push({ who: who.toLowerCase(), text });

function jedi() {
  const fill = { sith_name: grab(read('games/jedi/js/main.js'), 'SITH_NAMES'), crystal: ['blue', 'green', 'yellow', 'purple', 'orange', 'red'] };
  for (const f of ['jedi', 'light', 'dark']) for (const raw of read('games/jedi/story/' + f + '.ink').split('\n')) {
    const m = /^\s*([A-Z][A-Z ]{2,}): (.+)$/.exec(raw); if (!m) continue;
    const text = m[2].replace(/\s+#.*$/, '').trim(), v = /\{(\w+)\}/.exec(text);
    (v ? fill[v[1]].map((x) => text.replaceAll(v[0], x)) : [text]).forEach((t) => add(m[1], t));
  }
  const t = grab(read('games/jedi/js/mg/duel.js'), 'TAUNTS');
  for (const who in t) { Object.values(t[who].start).forEach((x) => add(who, x)); ['blocked', 'hit', 'half', 'lock'].forEach((k) => t[who][k].forEach((x) => add(who, x))); }
}
function greece() {
  globalThis.window = globalThis; new Function(read('games/greece/js/data.js'))();
  const G = globalThis.G;
  const pages = (ps) => ps.forEach((p) => { if (p.who !== 'narrator') add(p.who, p.text); (p.choices || []).forEach((c) => add(c.who || p.who, c.reply)); });
  [...G.ISLANDS, G.FEAST, G.BONUS].forEach((i) => { pages(i.story); if (!['strait', 'olympus', 'underworld'].includes(i.id)) add(i.char, i.win); }); // those three are narration
  pages(G.INTRO); pages(G.ENDING); G.GUESTS.forEach((g) => [...g.picks, g.any].forEach(pages));
}
async function rome() {
  const D = await import(pathToFileURL(path.join(ROOT, 'games/rome/js/data.js'))), B = await import(pathToFileURL(path.join(ROOT, 'games/rome/js/banter.js')));
  Object.values(D.SCENES).forEach((s) => s.forEach((l) => add(l.who, l.text)));
  for (const who in B.BANTER) Object.values(B.BANTER[who]).forEach((ls) => ls.forEach((t) => add(who, t)));
}
await { jedi, greece, rome }[process.argv[2]]();
console.log(JSON.stringify(out, null, 1));
