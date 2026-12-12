import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sources = ['index.html', 'styles.css', 'calculator.js', 'redirects.js'];
const output = process.argv.includes('--desktop') ? 'desktop/www' : 'www';
const www = path.join(root, output);
fs.mkdirSync(www, { recursive: true });
for (const name of sources) {
  const from = path.join(root, name);
  if (!fs.existsSync(from)) throw new Error(`Website source is missing: ${name}`);
  fs.copyFileSync(from, path.join(www, name));
}
console.log(`Copied ${sources.length} original website files into ${output}/.`);
