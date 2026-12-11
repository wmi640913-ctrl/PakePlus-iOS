# Calculator iOS wrapper

This repository contains the original static Calculator website plus a Capacitor wrapper. The four source files at the repository root remain the website of record; the build copies them to `www/` without editing them.

## Build in Codemagic

1. Push this folder to a GitHub repository.
2. In Codemagic, connect GitHub, add the repository, and select the `calculator-ios-unsigned` workflow from `codemagic.yaml`.
3. Start a build. No Apple Developer certificate or provisioning profile is used.
4. Download `Calculator.ipa` and `Calculator-ios-project.zip` from the successful build's Artifacts.

The workflow installs npm dependencies on macOS, stages the website, generates the app icon and Capacitor Xcode project, verifies the Bundle ID and unsigned settings, builds for iPhone with code signing disabled, and packages `Payload/Calculator.app` as an unsigned IPA. It also exports the generated iOS project and its build scripts as a ZIP. An unsigned IPA cannot be installed on a device until it is signed later.

## Build again after website edits

Commit changes to `index.html`, `styles.css`, `calculator.js`, or `redirects.js` and start the same Codemagic workflow. `npm run prepare:web` copies the latest root files into the app bundle before each build. Do not edit the generated `www/` copy directly.

## Local preparation

On macOS with Node.js/npm installed, run `npm install`, then `node scripts/generate-icon.js` and `npm run prepare:ios`. This creates `ios/App/App.xcodeproj`; the Codemagic workflow does these steps automatically.
