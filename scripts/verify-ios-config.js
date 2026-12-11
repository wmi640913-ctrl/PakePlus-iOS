const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const expectedId = 'com.jisuanqi.webapp';
const configPath = path.join(root, 'capacitor.config.ts');
const workflowPath = path.join(root, 'codemagic.yaml');
const projectPath = path.join(root, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj');
const htmlPath = path.join(root, 'index.html');
const cssPath = path.join(root, 'styles.css');
const jsPath = path.join(root, 'calculator.js');
const config = fs.readFileSync(configPath, 'utf8');
const workflow = fs.readFileSync(workflowPath, 'utf8');
const html = fs.readFileSync(htmlPath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');
const js = fs.readFileSync(jsPath, 'utf8');

if (!new RegExp(`appId\\s*:\\s*['\"]${expectedId}['\"]`).test(config)) {
  throw new Error(`capacitor.config.ts must set appId to ${expectedId}.`);
}
for (const flag of ['CODE_SIGNING_ALLOWED=NO', 'CODE_SIGNING_REQUIRED=NO', 'CODE_SIGNING_IDENTITY=""']) {
  if (!workflow.includes(flag)) throw new Error(`Unsigned build flag missing from codemagic.yaml: ${flag}`);
}
if (/CODE_SIGNING_ALLOWED=YES|ios_signing:|distribution_type:|certificate:|provisioning_profile:/i.test(workflow)) {
  throw new Error('Codemagic workflow contains a signing or provisioning setting.');
}
if (!/webDir\s*:\s*['"]www['"]/.test(config)) throw new Error('Capacitor must package the staged www directory.');
if (!/backgroundColor\s*:\s*['"]#000000['"]/.test(config) || !/ios\s*:\s*\{[^}]*backgroundColor\s*:\s*['"]#000000['"]/s.test(config)) {
  throw new Error('Capacitor and the iOS WKWebView backgrounds must be #000000.');
}
if (!/contentInset\s*:\s*['"]never['"]/.test(config)) throw new Error('iOS content inset must be managed by the app safe-area CSS.');
if (!html.includes('background:#000000') || !html.includes("sha256-tV/9fCBQ5oyw17Fx78Tm57R4lVE+bzoZOYrs7w5GnT4=")) {
  throw new Error('The pre-CSS HTML background or its CSP hash is missing.');
}
if (!css.includes('grid-template-rows: repeat(5, var(--button-size))') || !css.includes('align-content: end')) {
  throw new Error('The keypad must keep its five button sized rows compact against the safe bottom edge.');
}
if (!css.includes('calc(var(--safe-bottom)') || !css.includes('grid-template-rows: clamp(2.8rem, 7cqh, 4rem) minmax(0, 1fr) auto')) {
  throw new Error('The layout must reserve safe-area bottom space and let the keypad size itself.');
}
for (const event of ["'pageshow'", "'visibilitychange'", "'resize'"]) {
  if (!js.includes(event)) throw new Error(`Viewport relayout handler is missing for ${event}.`);
}
if (!js.includes('visualViewport') || !js.includes('updateButtonSize')) throw new Error('Viewport and keypad size recalculation is missing.');

if (!fs.existsSync(projectPath)) {
  if (process.argv.includes('--require-project')) {
    throw new Error('Xcode project is missing; run npm run prepare:ios before verification.');
  }
  console.log(`Capacitor appId is ${expectedId}; unsigned Codemagic flags are present. Xcode project is not generated on this machine and will be verified on Codemagic after generation.`);
  process.exit(0);
}
const launchScreenPath = path.join(root, 'ios', 'App', 'App', 'Base.lproj', 'LaunchScreen.storyboard');
const splashImagesPath = path.join(root, 'ios', 'App', 'App', 'Assets.xcassets', 'Splash.imageset');
if (!fs.existsSync(launchScreenPath) || !fs.existsSync(splashImagesPath) || fs.readdirSync(splashImagesPath).length === 0) {
  throw new Error('The generated iOS project must contain the black launch storyboard splash image.');
}
const project = fs.readFileSync(projectPath, 'utf8');
const identifiers = [...project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER\s*=\s*([^;]+);/g)]
  .map(match => match[1].trim().replace(/^['"]|['"]$/g, ''));
if (!identifiers.includes(expectedId)) {
  throw new Error(`Xcode project does not contain PRODUCT_BUNDLE_IDENTIFIER = ${expectedId}. Found: ${identifiers.join(', ') || '(none)'}`);
}
console.log(`Verified Capacitor appId and Xcode Bundle Identifier: ${expectedId}. Code signing and provisioning are disabled in the Codemagic workflow.`);
