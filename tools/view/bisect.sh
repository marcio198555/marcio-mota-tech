#!/bin/bash
# What kills the emulated phone after a win? One thing is taken out of the page, the game wins two boards, does the phone live? In tools/work.todo: cut1 | bash tools/view/bisect.sh none stars anim   (names: cut.mjs; free machine only)
set -u; OUT=${OUT:-/tmp/bisect}; mkdir -p "$OUT"; PKG=com.motagames.arrows.dev; HERE=$PWD
export ANDROID_HOME=${ANDROID_HOME:-/usr/local/lib/android/sdk} JAVA_HOME=${JAVA_HOME_17_X64:-${JAVA_HOME:-}} ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"; export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
adb() { timeout 45 "$ANDROID_HOME/platform-tools/adb" "$@"; }; say() { echo "[$(date -u +%T)] $*"; }
A=android/app/src/main/assets; mkdir -p $A && cp game/dist/index.html $A/ && rm -rf $A/assets && cp -rL game/dist/assets $A/assets; chmod +x android/gradlew; (cd android && ./gradlew --no-daemon -q assembleDebug 2>&1 | grep -v "^Note\|warning" | tail -5); APK=$(ls android/app/build/outputs/apk/debug/*.apk | head -1)
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
yes 2>/dev/null | sdkmanager --install "emulator" "platform-tools" "system-images;android-35;google_apis;x86_64" >/dev/null 2>&1; echo no | avdmanager create avd -n t -k "system-images;android-35;google_apis;x86_64" -d pixel_7 --force >/dev/null 2>&1
EMU=0; up() { kill -0 $EMU 2>/dev/null && [ $EMU != 0 ] && return; (exec emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect >"$OUT/emulator-$1.log" 2>&1) & EMU=$!; for i in 1 2 3 4; do adb wait-for-device && break; done; for i in $(seq 1 80); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done; sleep 15; }
BAD=0; n=0; for c in "$@"; do n=$((n+1)); [ $EMU != 0 ] && { kill $EMU; wait $EMU; EMU=0; } 2>/dev/null; up "$c-$n"; # (a new phone for each: one that has warmed up lives longer)
 adb install -r "$APK" >/dev/null 2>&1; adb shell pm clear $PKG >/dev/null; adb logcat -c; timeout 170 $ANDROID_HOME/platform-tools/adb logcat -v time > "$OUT/log-$c-$n.txt" 2>/dev/null & LP=$!
adb shell "am start -W -n $PKG/com.motagames.arrows.MainActivity --es q 'debug&live&autoplay=${WAIT:-22}'" >/dev/null
for i in $(seq 1 100); do s=$(timeout 5 $ANDROID_HOME/platform-tools/adb shell cat /proc/net/unix 2>/dev/null | tr -d '\r' | grep -oE 'webview_devtools_remote_[0-9]+' | head -1); [ -n "$s" ] && break; sleep 0.2; done; adb forward --remove-all; adb forward tcp:9333 localabstract:$s >/dev/null; C=$(timeout 45 node tools/view/cut.mjs "$c"); echo "$C"; [[ "$C" == *"-> "* && "$C" != *FAILED* ]] || say "INVALID: the cut did not reach the page"
end=dead; for i in $(seq 1 ${SECS:-70}); do kill -0 $EMU 2>/dev/null || break; sleep 1; [ $i = ${SECS:-70} ] && end=ALIVE; done
wins=$(grep -ac "won " "$OUT/log-$c-$n.txt"); [ $end = ALIVE ] && adb exec-out screencap -p > "$OUT/end-$c-$n.png"
if [ $end = dead ]; then wait $EMU; code=$?; EMU=0; w=; [ $wins -gt 0 ] && w="AFTER A WIN" && [ "$c" = none ] && BAD=1; [ $wins -gt 0 ] || w="before a win"; say "RESULT $c: THE PHONE DIED $w (exit $code, wins $wins)"; else say "RESULT $c: alive, wins $wins"; adb shell am force-stop $PKG; kill $LP 2>/dev/null; fi
grep -a "Fletch  " "$OUT/log-$c-$n.txt" | grep -a "begin\|won\|picture for\|error" | tail -5 | cut -c1-140; done
[ $EMU != 0 ] && kill $EMU 2>/dev/null; exit $BAD
