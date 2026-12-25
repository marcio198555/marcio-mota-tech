#!/usr/bin/env bash
# 3.0: do the films of the worlds play inside the app? Runs on an emulator of its own, because some emulators die here.
#   bash ci/film-test.sh <folder for the results> <test apk>
set -uo pipefail
OUT="$1"; APK="$2"; PKG=com.motagames.arrows.dev; ACT=com.motagames.arrows.MainActivity
mkdir -p "$OUT"
a() { timeout 60 adb "$@"; }
log() { echo "[$(date -u +%T)] $*" | tee -a "$OUT/steps.txt"; }
timeout 120 adb wait-for-device
a shell settings put secure immersive_mode_confirmations confirmed >/dev/null 2>&1
a shell settings put global hide_error_dialogs 1 >/dev/null 2>&1
log "api $(a shell getprop ro.build.version.sdk | tr -d '\r'), webview $(a shell dumpsys package com.google.android.webview 2>/dev/null | tr -d '\r' | grep -m1 versionName | xargs)"
a install -r "$APK" 2>&1 | tail -1 | tee -a "$OUT/steps.txt"
timeout 600 adb logcat -v threadtime > "$OUT/logcat.txt" 2>/dev/null &
for w in 3 1; do
  a shell am force-stop "$PKG"; sleep 1
  a shell "am start -W -n $PKG/$ACT --es q 'debug&ads=off&world=$w'" >/dev/null 2>&1
  for k in 01 02 03 04 05 06 07 08 09 10 11 12 13 14; do
    timeout 20 adb exec-out screencap -p > "$OUT/w$w-$k.png" 2>/dev/null
    [ -s "$OUT/w$w-$k.png" ] || rm -f "$OUT/w$w-$k.png"
  done
  if [ "$(a get-state 2>/dev/null | tr -d '\r')" != device ]; then log "world $w: THE EMULATOR DIED"; break; fi
  grep -oE "film [a-z]+: .*" "$OUT/logcat.txt" | tail -2 | sed "s/^/world $w: /" | tee -a "$OUT/steps.txt"
done
grep -E " [VDIWE] Fletch *:|FATAL|chromium.*(ERROR|Uncaught)" "$OUT/logcat.txt" | head -200 > "$OUT/messages.txt"
gzip -9 -f "$OUT/logcat.txt"
exit 0
