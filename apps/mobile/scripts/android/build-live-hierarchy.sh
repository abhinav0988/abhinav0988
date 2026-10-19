#!/usr/bin/env bash
set -euo pipefail
SC_ANDROID_SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
SC_SOURCE="$(cd "$(dirname "$0")" && pwd)"
SC_BUILD="${1:-/tmp/sc-uiautomator}"
mkdir -p "$SC_BUILD/classes" "$SC_BUILD/dex"
SC_PLATFORM="$SC_ANDROID_SDK/platforms/android-35"
javac --release 8 -cp "$SC_PLATFORM/android.jar:$SC_PLATFORM/uiautomator.jar:$SC_PLATFORM/optional/android.test.base.jar" -d "$SC_BUILD/classes" "$SC_SOURCE/DumpLiveHierarchy.java" "$SC_SOURCE/RepetitiveTest.java"
"$SC_ANDROID_SDK/build-tools/35.0.0/d8" --lib "$SC_PLATFORM/android.jar" --classpath "$SC_PLATFORM/uiautomator.jar" --classpath "$SC_PLATFORM/optional/android.test.base.jar" --output "$SC_BUILD/dex" "$SC_BUILD/classes/com/progressstack/qa/DumpLiveHierarchy.class" "$SC_BUILD/classes/android/test/RepetitiveTest.class"
jar cf "$SC_BUILD/dump-live.jar" -C "$SC_BUILD/dex" classes.dex
adb push "$SC_BUILD/dump-live.jar" /data/local/tmp/dump-live.jar
