import fs from 'fs';
const G = '/tmp/A1/games/egypt/js/';
const out = new Map(); // key who|text
const add = (who, text) => { text = text.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); if (text) out.set(who + '|' + text, { who, text }); };
for (const f of ['chambers.js', 'main.js', 'scene.js', 'engine.js']) {
  const s = fs.readFileSync(G + f, 'utf8');
  const re = /talk\(\[|intro: \[/g; let m;
  while ((m = re.exec(s))) {
    let i = m.index + m[0].length, d = 1, j = i;
    // bracket match, skipping strings
    while (d > 0 && j < s.length) {
      const c = s[j];
      if (c === "'" || c === '`' || c === '"') { const q = c; j++; while (s[j] !== q) { if (s[j] === '\\') j++; j++; } }
      else if (c === '[') d++; else if (c === ']') d--;
      j++;
    }
    const body = s.slice(i, j - 1);
    const sre = /(?:who: '(\w+)', text: )?(['`"])((?:\\.|(?!\2).)*)\2/g; let k;
    while ((k = sre.exec(body))) {
      let t = k[3];
      if (k[2] === '`' && t.includes('${')) continue;
      if (/^(ba|avi|narrator)$/.test(t)) continue;
      t = t.replace(/\\'/g, "'").replace(/\\"/g, '"');
      if (t.length < 4) continue;
      add(k[1] || 'ba', t);
    }
  }
}
fs.copyFileSync(G + 'data.js', '/tmp/data.mjs');
fs.writeFileSync('/tmp/glyph.js', 'export const g=()=>"";'); // in case
const D = await import('/tmp/data.mjs').catch((e) => { console.error(e.message); return {}; });
if (D.SIGNS) for (const c in D.SIGNS) { const x = D.SIGNS[c]; if (x.pic && x.fact) add('narrator', `${x.pic}. Says ${x.say}. ${x.fact}`); }
if (D.WORDS) for (const w of D.WORDS) add('narrator', `${w.say}. ${w.mean}`);
fs.writeFileSync('static.json', JSON.stringify([...out.values()], null, 1));
console.log(out.size, [...out.values()].filter(v=>v.who!=='narrator'||!v.text.includes('Says')).length);
