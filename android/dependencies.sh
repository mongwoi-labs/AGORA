# Source from build.sh. Accept pre-downloaded AARs for fully offline builds.
cache="${ANDROID_DEP_CACHE:-$PWD/out/cache}"
mkdir -p "$cache" "$out/assets"
aar(){
    local name="$1" version="$2" sum="$3" file="$cache/$1.aar"
    if ! test -f "$file"; then
        curl --fail --location --proto '=https' --retry 2 -o "$file.part" \
          "https://dl.google.com/dl/android/maven2/androidx/$name/$name/$version/$name-$version.aar"
        mv "$file.part" "$file"
    fi
    echo "$sum  $file" | sha256sum --check --status || { echo "Incorrect digest for $name" >&2; exit 1; }
    unzip -p "$file" classes.jar > "$out/$name.jar"
}
aar webkit 1.18.0 f15a0bd7d51f4bb8dffdd3a2cf5829f9a7de9ad4ba2682fa85d619032050581f
aar core 1.1.0 76c7cfbe596fe3c09a6983bf1c89e889299c08ac9a3b52ce5182a088d056647e
# AndroidX WebKit needs just these Core classes at runtime.
(cd "$out" && unzip -q core.jar androidx/core/content/pm/PackageInfoCompat.class \
  androidx/core/util/{Pair,ObjectsCompat,Preconditions}.class && zip -qr compat.jar androidx)
unzip -p "$cache/webkit.aar" META-INF/androidx/webkit/webkit/LICENSE.txt > "$out/assets/Apache-2.0.txt"
echo 'AndroidX WebKit 1.18.0 and selected AndroidX Core 1.1.0 classes, Copyright The Android Open Source Project. Licensed under Apache-2.0.' > "$out/assets/NOTICE.txt"
