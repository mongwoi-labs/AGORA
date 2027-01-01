#!/usr/bin/env bash
# Run the native tests with a local Robolectric dependency directory. No signing credentials required.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_JAR:?Absolute path to android-35/android.jar}"
: "${ROBOLECTRIC_LIB:?Absolute path to a flat directory of Robolectric 4.15.1 dependencies}"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
source dependencies.sh
mkdir -p out/screenshots
if command -v javac >/dev/null; then compiler=(javac); else compiler=(java com.sun.tools.javac.Main); fi
src=tests/robolectric
libs="$out/webkit.jar:$out/core.jar"
for f in "$ROBOLECTRIC_LIB"/*.jar; do
    [[ "$f" == */android-all* ]] || libs="$libs:$f"
done
run_suite(){
    local bin="$out/$1" tests=() names=()
    shift
    mkdir -p "$bin/com/android/tools"
    printf '%s\n' "android_resource_apk=$PWD/../downloads/AGORA-2.5.0-Android.apk" \
      "android_merged_manifest=$PWD/AndroidManifest.xml" "android_custom_package=me.mongwoilabs.agora" > "$bin/com/android/tools/test_config.properties"
    if [[ "$bin" == */profiles ]]; then tests+=("$src"/doubles/androidx/webkit/*.java); fi
    for test in "$@"; do
        if [[ "$test" != BoardSmoke && "$test" != SessionSmoke ]]; then tests+=("$src/$test.java"); fi
        names+=("me.mongwoilabs.agora.$test")
    done
    "${compiler[@]}" -proc:none -nowarn -cp "$ANDROID_JAR:$libs" -d "$bin" \
        src/me/mongwoilabs/agora/*.java "$src/BoardSmoke.java" "$src/SessionSmoke.java" "${tests[@]}"
    java -Xmx1152m -Drobolectric.offline=true -Drobolectric.dependency.dir="$ROBOLECTRIC_LIB" \
        -cp "$bin:$libs:$ROBOLECTRIC_LIB/*" org.junit.runner.JUnitCore "${names[@]}"
}
run_suite native BoardSmoke SessionSmoke CopyReady UsageTest TeamRunTest
run_suite profiles ProfileFlow
run_suite render RenderScreen
