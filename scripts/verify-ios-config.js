const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const expectedId = 'com.jisuanqi.webapp';
const configPath = path.join(root, 'capacitor.config.ts');
const workflowPath = path.join(root, 'codemagic.yaml');
const projectPath = path.join(root, 'ios', 'App', 'App.xcodeproj', 'project.pbxproj');
const config = fs.readFileSync(configPath, 'utf8');
const workflow = fs.readFileSync(workflowPath, 'utf8');

if (!new RegExp(`appId\\s*:\\s*['\"]${expectedId}['\"]`).test(config)) {
  throw new Error(`capacitor.config.ts must set appId to ${expectedId}.`);
}
for (const flag of ['CODE_SIGNING_ALLOWED=NO', 'CODE_SIGNING_REQUIRED=NO', 'CODE_SIGNING_IDENTITY=""']) {
  if (!workflow.includes(flag)) throw new Error(`Unsigned build flag missing from codemagic.yaml: ${flag}`);
}
if (/CODE_SIGNING_ALLOWED=YES|ios_signing:|distribution_type:|certificate:|provisioning_profile:/i.test(workflow)) {
  throw new Error('Codemagic workflow contains a signing or provisioning setting.');
}

if (!fs.existsSync(projectPath)) {
  if (process.argv.includes('--require-project')) {
    throw new Error('Xcode project is missing; run npm run prepare:ios before verification.');
  }
  console.log(`Capacitor appId is ${expectedId}; unsigned Codemagic flags are present. Xcode project is not generated on this machine and will be verified on Codemagic after generation.`);
  process.exit(0);
}
const project = fs.readFileSync(projectPath, 'utf8');
const identifiers = [...project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER\s*=\s*([^;]+);/g)]
  .map(match => match[1].trim().replace(/^['"]|['"]$/g, ''));
if (!identifiers.includes(expectedId)) {
  throw new Error(`Xcode project does not contain PRODUCT_BUNDLE_IDENTIFIER = ${expectedId}. Found: ${identifiers.join(', ') || '(none)'}`);
}
console.log(`Verified Capacitor appId and Xcode Bundle Identifier: ${expectedId}. Code signing and provisioning are disabled in the Codemagic workflow.`);
