#!/bin/bash
set -euo pipefail
[[ $(uname -s) == Darwin ]] || exit 1
cd "$(dirname "$0")/.."
team="${TEAM_ID:?Set TEAM_ID}"
identity="${SIGNING_IDENTITY:?Set SIGNING_IDENTITY}"
[[ "$identity" == "Developer ID Application: "*" ($team)" ]]
profile=calculator-notary
security find-identity -v -p codesigning | grep -F "$identity"
xcrun notarytool history --keychain-profile "$profile" >/dev/null
out=$(mktemp -d "$HOME/Calculator-release.XXXXXXXX")
echo "$out"
if [[ "${1:-}" != --compiled ]]; then
rustup target add aarch64-apple-darwin x86_64-apple-darwin
APPLE_SIGNING_IDENTITY="$identity" npm --prefix desktop run build:light -- --target universal-apple-darwin --bundles app
fi
app=desktop/src-tauri/target/universal-apple-darwin/release/bundle/macos/Calculator.app
verify_app() {
  codesign --verify --deep --strict --verbose=2 "$1"
  exe=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$1/Contents/Info.plist")
  lipo "$1/Contents/MacOS/$exe" -verify_arch arm64 x86_64
  for arch in arm64 x86_64; do
    details=$(codesign -d --arch "$arch" --verbose=4 "$1" 2>&1)
    grep -Fx "TeamIdentifier=$team" <<< "$details"
    grep -Fx "Authority=$identity" <<< "$details"
    grep -E 'flags=.*runtime' <<< "$details"
    grep '^Timestamp=' <<< "$details"
  done
}
notarize() {
  xcrun notarytool submit "$1" --keychain-profile "$profile" --wait --output-format json > "$2"
  [[ $(plutil -extract status raw "$2") == Accepted ]]
}
codesign --force --options runtime --timestamp --sign "$identity" "$app"
verify_app "$app"
ditto -c -k --keepParent "$app" "$out/Calculator.zip"
notarize "$out/Calculator.zip" "$out/app.json"
xcrun stapler staple "$app"
mkdir "$out/stage" "$out/mount"
ditto "$app" "$out/stage/Calculator.app"
ln -s /Applications "$out/stage/Applications"
dmg="$out/pending.dmg"
hdiutil create -volname Calculator -srcfolder "$out/stage" -format UDZO "$dmg"
codesign --timestamp --sign "$identity" "$dmg"
notarize "$dmg" "$out/dmg.json"
xcrun stapler staple "$dmg"
xcrun stapler validate "$dmg"
codesign --verify --strict "$dmg"
spctl -a -vv -t open --context context:primary-signature "$dmg"
hdiutil attach -readonly -nobrowse -mountpoint "$out/mount" "$dmg"
trap 'hdiutil detach "$out/mount"' EXIT
mounted="$out/mount/Calculator.app"
verify_app "$mounted"
xcrun stapler validate "$mounted"
spctl -a -vv -t execute "$mounted"
hdiutil detach "$out/mount"
trap - EXIT
mv "$dmg" "$out/Calculator-universal.dmg"
shasum -a 256 "$out/Calculator-universal.dmg"
if [[ "${1:-}" == --compiled ]]; then
  mkdir release
  cp "$out/Calculator-universal.dmg" release/
  echo "APP and DMG accepted, stapled and verified by Gatekeeper" >> "$GITHUB_STEP_SUMMARY"
fi
