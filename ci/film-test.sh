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
run() { # name, query, number of pictures, fresh start?
  [ "${4:-}" = fresh ] && a shell pm clear "$PKG" >/dev/null 2>&1
  a shell am force-stop "$PKG"; sleep 1
  log "$1: $2"
  a shell "am start -W -n $PKG/$ACT --es q '$2'" >/dev/null 2>&1
  for k in $(seq -w 1 "$3"); do
    timeout 20 adb exec-out screencap -p > "$OUT/$1-$k.png" 2>/dev/null
    [ -s "$OUT/$1-$k.png" ] || rm -f "$OUT/$1-$k.png"
  done
  if [ "$(a get-state 2>/dev/null | tr -d '\r')" != device ]; then log "$1: THE EMULATOR DIED"; return 1; fi
  [ -n "$(a shell pidof "$PKG" 2>/dev/null | tr -d '\r')" ] || log "$1: the app is gone"
  return 0
}
# without a graphics chip (what the released app does on an emulator); a film all the same; at last the clay toy in 3D, drawn by the processor
run plain 'debug&live&ads=off&autoplay=1' 24 fresh && run film 'debug&ads=off&film&world=3' 16 && run toy 'debug&ads=off&autoplay=1' 24 fresh
grep -oE "(film [a-z]+: .*|won [a-z]+ [0-9]+.*|begin [a-z]+ [0-9]+)" "$OUT/logcat.txt" | tee -a "$OUT/steps.txt"
grep -E " [VDIWE] Fletch *:|FATAL|chromium.*(ERROR|Uncaught)" "$OUT/logcat.txt" | head -200 > "$OUT/messages.txt"
gzip -9 -f "$OUT/logcat.txt"
exit 0
