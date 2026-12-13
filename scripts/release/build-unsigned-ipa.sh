#!/usr/bin/env bash
# Builds the iOS app and packs it as an unsigned .ipa for sideloading.
#
# There is no Apple Developer Program account yet, so the CI job cannot sign.
# The .ipa this produces is the archive Apple would sign: Sideloadly, AltStore
# or any signing service picks it up and re-signs it with an Apple ID (a free
# one works, it expires after 7 days). It is not installable as it comes out.
#
# Requires macOS with Xcode and CocoaPods, plus EXPO_PUBLIC_API_URL in the
# environment: the API url is embedded in the JS bundle at build time and
# src/constants/config.ts aborts on startup when it is not https.
#
#   EXPO_PUBLIC_API_URL=https://api.pinolrent.com \
#     bash scripts/release/build-unsigned-ipa.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

if [ "$(uname -s)" != "Darwin" ]; then
  echo "iOS builds need macOS with Xcode. This host is $(uname -s)." >&2
  exit 1
fi

VERSION=$(node -p "require('./app.json').expo.version")
NAME=$(node -p "require('./app.json').expo.name")
OUT_DIR="${OUT_DIR:-$ROOT/ios-build}"
IPA="$ROOT/pinolrent-$VERSION.ipa"

if [ -z "${EXPO_PUBLIC_API_URL:-}" ]; then
  echo "EXPO_PUBLIC_API_URL is not set: the bundle would fall back to localhost." >&2
  exit 1
fi
case "$EXPO_PUBLIC_API_URL" in
  https://*) ;;
  *)
    echo "EXPO_PUBLIC_API_URL must start with https://" >&2
    exit 1
    ;;
esac

echo "==> prebuild (ios/$NAME, scheme $NAME, version $VERSION)"
npx expo prebuild --platform ios --clean

echo "==> archive (unsigned)"
rm -rf "$OUT_DIR"
xcodebuild \
  -workspace "ios/$NAME.xcworkspace" \
  -scheme "$NAME" \
  -configuration Release \
  -sdk iphoneos \
  -destination 'generic/platform=iOS' \
  -archivePath "$OUT_DIR/$NAME.xcarchive" \
  CODE_SIGN_IDENTITY="" \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGNING_ALLOWED=NO \
  archive

APP="$OUT_DIR/$NAME.xcarchive/Products/Applications/$NAME.app"
if [ ! -d "$APP" ]; then
  echo "Archive did not produce $APP" >&2
  exit 1
fi
if [ ! -f "$APP/main.jsbundle" ]; then
  echo "The JS bundle is missing from the archive: the app would open blank." >&2
  exit 1
fi

echo "==> package"
mkdir -p "$OUT_DIR/Payload"
cp -R "$APP" "$OUT_DIR/Payload/"
rm -f "$IPA"
(cd "$OUT_DIR" && zip -qry "$IPA" Payload)

echo "==> $IPA ($(du -h "$IPA" | cut -f1))"
