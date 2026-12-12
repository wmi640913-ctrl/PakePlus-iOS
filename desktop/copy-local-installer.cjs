const fs = require('node:fs');
const path = require('node:path');

const checkout = path.dirname(__dirname);
const buildDirectory = path.dirname(checkout);
const [platform, extension] = process.argv.slice(2);

// Keep normal checkouts and Actions artifacts self-contained.
if (!process.env.CI && path.basename(checkout) === 'ipa-desktop' && path.basename(buildDirectory) === 'build') {
  const output = path.join(path.dirname(buildDirectory), platform);
  fs.mkdirSync(output, { recursive: true });
  const installers = path.join(__dirname, 'dist', platform);
  for (const file of fs.readdirSync(installers)) {
    if (path.extname(file) === extension) {
      fs.copyFileSync(path.join(installers, file), path.join(output, file));
    }
  }
  console.log(`Installers copied to ${output}`);
}
