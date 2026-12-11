const fs = require('node:fs');
const path = require('node:path');
const { PNG } = require('pngjs');

const root = path.resolve(__dirname, '..');
const size = 2732;
const splash = new PNG({ width: size, height: size });
for (let i = 0; i < splash.data.length; i += 4) splash.data[i + 3] = 255;
fs.mkdirSync(path.join(root, 'assets'), { recursive: true });
fs.writeFileSync(path.join(root, 'assets', 'splash.png'), PNG.sync.write(splash));
console.log(`Generated ${size}x${size} opaque black iOS launch splash.`);
