#!/bin/bash
set -euo pipefail
[[ $(uname -s) == Darwin ]] || exit 1
cd "$(dirname "$0")/.."
team="${TEAM_ID:?Set TEAM_ID}"
identity="${SIGNING_IDENTITY:?Set SIGNING_IDENTITY}"
[[ "$identity" == "Developer ID Application: "*" ($team)" ]]
profile=calculator-notary
auth=(--keychain-profile "$profile")
if [[ -n "${NOTARY_KEYCHAIN:-}" ]]; then
  auth+=(--keychain "$NOTARY_KEYCHAIN")
fi
security find-identity -v -p codesigning | grep -Fq "\"$identity\""
phase="signing application"
trap 'echo "::error::macOS failure during $phase at line $LINENO"' ERR
set -E
out=$(mktemp -d "$HOME/Calculator-release.XXXXXXXX")
echo "$out"
if [[ "${1:-}" != --compiled ]]; then
rustup target add aarch64-apple-darwin x86_64-apple-darwin
APPLE_SIGNING_IDENTITY="$identity" npm --prefix desktop run build:light -- --target universal-apple-darwin --bundles app
fi
app=desktop/src-tauri/target/universal-apple-darwin/release/bundle/macos/Calculator.app
work="$out/submissions"
if [[ "${1:-}" == --compiled ]]; then work="$PWD/notary-work"; fi
mkdir -p "$work"
verify_app() {
  codesign --verify --deep --strict --verbose=2 "$1"
  exe=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$1/Contents/Info.plist")
  lipo "$1/Contents/MacOS/$exe" -verify_arch arm64 x86_64
  for arch in arm64 x86_64; do
    details=$(codesign -d --arch "$arch" --verbose=4 "$1" 2>&1)
    grep -Fxq "TeamIdentifier=$team" <<< "$details"
    grep -Fxq "Authority=$identity" <<< "$details"
    grep -Eq 'flags=.*runtime' <<< "$details"
    grep -q '^Timestamp=' <<< "$details"
  done
}
deadline=$((SECONDS + 7200))
notarize() {
  local file="$1" kind="$2" id status result="$out/$2.json"
  phase="submitting $kind"
  if [[ ! -f "$work/$kind.id" ]]; then
    xcrun notarytool submit "$file" "${auth[@]}" --output-format json > "$result" 2>/dev/null
    id=$(plutil -extract id raw "$result")
    [[ "$id" =~ ^[0-9a-fA-F-]{36}$ ]]
    printf '%s\n' "$id" > "$work/$kind.id"
    echo "::notice::Calculator notary $kind submitted"
  fi
  id=$(cat "$work/$kind.id")
  [[ "$id" =~ ^[0-9a-fA-F-]{36}$ ]]
  phase="waiting for Apple on $kind"
  local failures=0
  while true; do
    if ! xcrun notarytool info "$id" "${auth[@]}" --output-format json > "$result" 2>/dev/null; then
      failures=$((failures + 1))
      if (( failures >= 4 )); then echo "::error::Cannot read Apple status for $kind"; exit 1; fi
      sleep 30
      continue
    fi
    failures=0
    status=$(plutil -extract status raw "$result")
    case "$status" in
      Accepted) echo "::notice::Calculator notary $kind Accepted"; return 0 ;;
      "In Progress")
        if (( SECONDS >= deadline )); then
          echo "::notice::Calculator notary $kind In Progress"
          if [[ -n "${GITHUB_ACTIONS:-}" ]]; then
            echo "pending=$kind" >> "$GITHUB_OUTPUT"
            exit 0
          fi
        fi
        echo "Apple processing $kind, checking again in 60 seconds"
        sleep 60 ;;
      *) echo "::error::Apple did not accept $kind"; exit 1 ;;
    esac
  done
}
if [[ -f "$work/app.id" ]]; then
  ditto -x -k "$work/Calculator.zip" "$out"
  app="$out/Calculator.app"
else
  codesign --force --options runtime --timestamp --sign "$identity" "$app"
  ditto -c -k --keepParent "$app" "$work/Calculator.zip"
fi
verify_app "$app"
notarize "$work/Calculator.zip" app
phase="stapling application"
xcrun stapler staple "$app"
xcrun stapler validate "$app"
phase="creating and signing DMG"
mkdir "$out/stage" "$out/mount"
ditto "$app" "$out/stage/Calculator.app"
ln -s /Applications "$out/stage/Applications"
dmg="$work/pending.dmg"
if [[ ! -f "$work/dmg.id" ]]; then
  hdiutil create -volname Calculator -srcfolder "$out/stage" -format UDZO "$dmg"
  codesign --timestamp --sign "$identity" "$dmg"
fi
codesign --verify --strict "$dmg"
notarize "$dmg" dmg
phase="stapling and verifying DMG"
xcrun stapler staple "$dmg"
xcrun stapler validate "$dmg"
codesign --verify --strict "$dmg"
spctl -a -t open --context context:primary-signature "$dmg" >/dev/null 2>&1
phase="checking mounted application"
hdiutil attach -readonly -nobrowse -mountpoint "$out/mount" "$dmg"
trap 'hdiutil detach "$out/mount"' EXIT
mounted="$out/mount/Calculator.app"
verify_app "$mounted"
xcrun stapler validate "$mounted"
spctl -a -t execute "$mounted" >/dev/null 2>&1
hdiutil detach "$out/mount"
trap - EXIT
mv "$dmg" "$out/Calculator-universal.dmg"
shasum -a 256 "$out/Calculator-universal.dmg"
if [[ "${1:-}" == --compiled ]]; then
  mkdir release
  cp "$out/Calculator-universal.dmg" release/
  echo 'verified=true' >> "$GITHUB_OUTPUT"
  echo "::notice::Verified Universal DMG bytes=$(stat -f %z "$out/Calculator-universal.dmg") SHA256=$(shasum -a 256 "$out/Calculator-universal.dmg" | cut -d ' ' -f1)"
  echo "APP and DMG accepted, stapled and verified by Gatekeeper" >> "$GITHUB_STEP_SUMMARY"
fi
