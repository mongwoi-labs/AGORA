#!/usr/bin/env bash
# Build the native Android workspace using Android SDK 35. No signing material in the source tree.
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_JAR:?Set ANDROID_JAR to platforms/android-35/android.jar}"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
mkdir -p "$out"/{classes,dex,res/drawable-nodpi} out
source dependencies.sh
cp -R ../public/api-chat "$out/assets/"
mkdir -p "$out/assets/brand"
cp ../public/brand/symbol.svg "$out/assets/brand/"
cp ../src/domain/{library,libraryExamples}.json "$out/assets/"
python3 library-assets.py "$out"
cp fonts/*.ttf ../public/fonts/*-LICENSE.txt "$out/assets/"
cp -R res/. "$out/res/"
aapt2 compile --dir "$out/res" -o "$out/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A "$out/assets" -o "$out/base.apk" "$out/res.zip"
if command -v javac >/dev/null; then compiler=(javac); else compiler=(java com.sun.tools.javac.Main);fi
"${compiler[@]}" -source 8 -target 8 -bootclasspath "$(dirname "$(command -v d8)")/core-lambda-stubs.jar:$ANDROID_JAR" -cp "$out/webkit.jar:$out/compat.jar" -d "$out/classes" src/me/mongwoilabs/agora/*.java
d8 --min-api 26 --lib "$ANDROID_JAR" --output "$out/dex" "$out/webkit.jar" "$out/compat.jar" "$out"/classes/me/mongwoilabs/agora/*.class
(cd "$out/dex" && zip -q "$out/base.apk" classes.dex)
zipalign -f 4 "$out/base.apk" "$out/aligned.apk"
if [[ "${1:-}" == --unsigned ]]; then
    cp "$out/aligned.apk" out/AGORA-2.7.0-unsigned.apk
    zipalign -c 4 out/AGORA-2.7.0-unsigned.apk
    exit 0
fi
: "${AGORA_KEYSTORE:?Set AGORA_KEYSTORE to your signing keystore path}"
: "${AGORA_PASS_FILE:?Set AGORA_PASS_FILE to a private password file}"
apk=out/AGORA-2.7.0-Android.apk
apksigner sign --ks "$AGORA_KEYSTORE" --ks-key-alias agora --ks-pass "file:$AGORA_PASS_FILE" --v4-signing-enabled false --out "$apk" "$out/aligned.apk"
apksigner verify --verbose --print-certs "$apk"
zipalign -c 4 "$apk"
aapt dump badging "$apk" | head -n 14 || true
sha256sum "$apk"
