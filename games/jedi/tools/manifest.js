// Writes assets/manifest.json from the files in assets/final. Run from the jedi folder: node tools/manifest.js
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'assets', 'final');
const files = fs.readdirSync(dir).filter((f) => /\.(webp|png|jpe?g|mp3|m4a|ogg)$/i.test(f)).sort();
fs.writeFileSync(path.join(__dirname, '..', 'assets', 'manifest.json'), JSON.stringify({ files }, null, 1) + '\n');
console.log(files.length + ' files listed');
