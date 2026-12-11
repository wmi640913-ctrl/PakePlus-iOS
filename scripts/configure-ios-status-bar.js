const fs = require('node:fs');
const path = require('node:path');

const app = path.resolve(__dirname, '../ios/App/App');
const scenePath = path.join(app, 'SceneDelegate.swift');
const plistPath = path.join(app, 'Info.plist');
let scene = fs.readFileSync(scenePath, 'utf8');
let plist = fs.readFileSync(plistPath, 'utf8');

// Capacitor 8's SwiftPM template creates the active window in SceneDelegate.
const generatedController = 'window?.rootViewController = CAPBridgeViewController()';
const calculatorController = 'window?.rootViewController = CalculatorBridgeViewController()';
if (scene.includes(generatedController)) {
  scene = scene.replace('import Capacitor', 'import Capacitor\nimport WebKit');
  scene = scene.replace(generatedController, `window?.backgroundColor = .black
        ${calculatorController}`);
  scene = `${scene.trimEnd()}

private final class CalculatorBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        webView?.underPageBackgroundColor = .black
    }
}
`;
}
if (!scene.includes(calculatorController) || !scene.includes('window?.backgroundColor = .black') ||
    !scene.includes('webView?.underPageBackgroundColor = .black')) {
  throw new Error('Unsupported Capacitor SceneDelegate template. Check how the app creates its window and WebView.');
}

const rootDictionary = /<plist[^>]*>\s*<dict>/;
if (!rootDictionary.test(plist)) throw new Error('Expected the generated Info.plist to be XML.');
for (const [key, value] of [
  ['UIViewControllerBasedStatusBarAppearance', '<true/>'],
  ['UIStatusBarHidden', '<false/>'],
  ['UIStatusBarStyle', '<string>UIStatusBarStyleLightContent</string>']
]) {
  const entry = `<key>${key}</key>\n\t${value}`;
  const existing = new RegExp(`<key>${key}</key>\\s*(?:<string>[^<]*</string>|<(?:true|false)\\s*/>)`);
  if (existing.test(plist)) plist = plist.replace(existing, entry);
  else plist = plist.replace(rootDictionary, match => `${match}\n\t${entry}`);
}

fs.writeFileSync(scenePath, scene);
fs.writeFileSync(plistPath, plist);
console.log('Configured a black iOS window and WebView backdrop with light status bar content.');
