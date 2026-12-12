# Calculator desktop

The app uses the same four root web files as the iOS build. Update those files, then run **Build Calculator desktop** in GitHub Actions. Set **source_branch** to the branch with your updated files and desktop code. The workflow must be present on the default branch for GitHub to show **Run workflow**.

The workflow builds and smoke-tests three independent installers. Download them from the run's **Artifacts** section.

| Artifact | Installer |
|---|---|
| Calculator-windows-x64 | `Calculator-1.0.0-win-x64-Setup.exe` |
| Calculator-macos-arm64 | `Calculator-1.0.0-mac-arm64.dmg` |
| Calculator-macos-x64 | `Calculator-1.0.0-mac-x64.dmg` |

To build locally, run `npm install --prefix desktop` from the repository root. Run `npm run desktop:start` to preview, `npm run desktop:build:win` on Windows, or `npm run desktop:build:mac -- --arm64 --x64` on macOS. Windows installers go to `desktop/dist/windows/` and macOS disk images go to `desktop/dist/macos/`.

In the `Desktop\uy\build\ipa-desktop` checkout, local builds also copy the installers to `Desktop\uy\windows` and `Desktop\uy\macos`.

The workflow uses no distribution signing credentials. Windows installers are unsigned. macOS app bundles may receive an ad-hoc signature, and the disk images are not notarized. To enable distribution signing, configure your Windows signing service or certificate and macOS Developer ID certificate in the runner. Pass the corresponding electron-builder configuration and secrets to the packaging step. On macOS, also configure notarization credentials and enable signing identity discovery. See [electron-builder signing](https://www.electron.build/docs/features/code-signing/).
