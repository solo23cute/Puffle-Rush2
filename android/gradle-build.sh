#!/usr/bin/env bash
#
# Build the signed release APK and drop it in the project root under the
# versioned release name: SpriteHollow-v<versionName>-release.apk
#
# Usage: android/gradle-build.sh [extra gradle args...]
#   e.g. android/gradle-build.sh --offline
#
# Signing comes from android/keystore/keystore.properties (see app/build.gradle).
# Without it the build still runs, but produces an unsigned APK.
set -euo pipefail

ANDROID_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$ANDROID_DIR/.." && pwd)"
GRADLE_FILE="$ANDROID_DIR/app/build.gradle"

# This VM keeps the JDK and Android SDK outside the repo; reuse that toolchain
# when the caller has not exported one.
if [ -z "${ANDROID_HOME:-}" ] && [ -f /tmp/tc/env.sh ]; then
  # shellcheck disable=SC1091
  . /tmp/tc/env.sh
fi

if ! command -v java >/dev/null 2>&1; then
  echo "error: no java on PATH (set JAVA_HOME, or install a JDK)" >&2
  exit 1
fi
if [ -z "${ANDROID_HOME:-}" ] && [ -z "${ANDROID_SDK_ROOT:-}" ] && [ ! -f "$ANDROID_DIR/local.properties" ]; then
  echo "error: no Android SDK (set ANDROID_HOME, or add android/local.properties)" >&2
  exit 1
fi

VERSION_NAME="$(sed -n 's/^[[:space:]]*versionName[[:space:]]*"\([^"]*\)".*/\1/p' "$GRADLE_FILE" | head -n 1)"
if [ -z "$VERSION_NAME" ]; then
  echo "error: could not read versionName from $GRADLE_FILE" >&2
  exit 1
fi

OUTPUT_NAME="SpriteHollow-v${VERSION_NAME}-release.apk"

echo "==> web build"
cd "$ROOT_DIR"
npm run build

echo "==> capacitor sync"
npx cap sync android

echo "==> gradle assembleRelease"
cd "$ANDROID_DIR"
./gradlew assembleRelease "$@"

APK=""
for candidate in \
  "$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk" \
  "$ANDROID_DIR/app/build/outputs/apk/release/app-release-unsigned.apk"
do
  if [ -f "$candidate" ]; then APK="$candidate"; break; fi
done
if [ -z "$APK" ]; then
  echo "error: no release APK found under app/build/outputs/apk/release/" >&2
  exit 1
fi

cp -f "$APK" "$ROOT_DIR/$OUTPUT_NAME"
echo "==> $OUTPUT_NAME ($(wc -c < "$ROOT_DIR/$OUTPUT_NAME") bytes, version $VERSION_NAME)"
