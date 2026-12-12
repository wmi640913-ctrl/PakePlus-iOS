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

The legacy Electron build above uses no distribution signing credentials. Its Windows installers are unsigned and its macOS disk images are not notarized.

## Lightweight Tauri installers

Run **Build Calculator desktop** with **Use workflow from** and **source_branch** both set to `calculator-desktop`. The workflow builds the selected commit and publishes `Calculator-Light-*` as Actions Artifacts.

Download `Calculator-Light-macos-universal` for either Intel or Apple Silicon. Its single DMG contains the same calculator app and web assets for both architectures. The workflow checks both architectures in the executable mounted from the downloaded DMG. To build it locally on macOS, run `rustup target add aarch64-apple-darwin x86_64-apple-darwin` and `npm --prefix desktop run build:light -- --target universal-apple-darwin --bundles dmg` from the repository root.

Configure these values under **Settings → Secrets and variables → Actions**:

| Platform | Required secrets |
| --- | --- |
| Windows Authenticode | `WINDOWS_CERTIFICATE` contains a base64 export of a trusted code-signing PFX with private key. `WINDOWS_CERTIFICATE_PASSWORD` contains its export password. Set the optional repository variable `WINDOWS_TIMESTAMP_URL` to the provider's RFC 3161 endpoint. |
| macOS Developer ID | `APPLE_CERTIFICATE` contains a base64 export of a Developer ID Application P12 with private key. `APPLE_CERTIFICATE_PASSWORD` contains its export password. `APPLE_SIGNING_IDENTITY` is the full `Developer ID Application: Name (TEAMID)` identity. |
| macOS notarization | `APPLE_ID` is the Apple account email. `APPLE_PASSWORD` is its app-specific password. `APPLE_TEAM_ID` identifies the Developer ID team. |

For Windows keys managed by a hardware token or a cloud signing service, use the provider's supported Tauri custom signing command. That configuration differs from the PFX import path above.

The workflow downloads its uploaded installers and checks the Windows signature and timestamp with `Get-AuthenticodeSignature`. It checks the mounted Mac app's signature and identity with `codesign` and the DMG ticket with `stapler validate`. See the run summary for the results. Windows SmartScreen reputation is a separate check on a normal Windows client.
