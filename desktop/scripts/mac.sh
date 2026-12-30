#!/bin/bash
set -eu
: "${RCODESIGN:?Specify a local rcodesign binary}"
for arch in arm64 x64; do
  folder="out/AGORA-darwin-$arch"
  file=Apple-Silicon
  if [ "$arch" = x64 ]; then file=Intel; fi
  (
  cd "$folder"
  cp LICENSE AGORA.app/Contents/Resources/Electron-LICENSE
  cp LICENSES.chromium.html AGORA.app/Contents/Resources/
  "$RCODESIGN" sign --timestamp-url none AGORA.app
  "$RCODESIGN" print-signature-info AGORA.app/Contents/MacOS/AGORA
  zip -y -q -r -5 "../AGORA-2.0.0-Mac-$file.zip" AGORA.app
  )
done
