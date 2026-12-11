const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const ios = path.join(root, 'ios');
if (fs.existsSync(ios)) {
  if (!fs.existsSync(path.join(ios, 'App', 'App.xcodeproj', 'project.pbxproj'))) {
    throw new Error('ios/ exists but is not a Capacitor Xcode project; refusing to overwrite it.');
  }
} else {
  const result = spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['cap', 'add', 'ios'], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
  if (result.status !== 0) process.exit(result.status || 1);
}
