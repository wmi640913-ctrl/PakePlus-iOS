const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const sources = ['index.html', 'styles.css', 'calculator.js', 'redirects.js'];
const www = path.join(root, 'www');
fs.mkdirSync(www, { recursive: true });
for (const name of sources) {
  const from = path.join(root, name);
  if (!fs.existsSync(from)) throw new Error(`Website source is missing: ${name}`);
  fs.copyFileSync(from, path.join(www, name));
}
console.log(`Copied ${sources.length} original website files into www/.`);
