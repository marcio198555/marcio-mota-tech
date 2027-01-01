#!/bin/bash
# The first 40 seconds of the app on an emulated phone (free machine only): memory of its processes and what the script did. In tools/work.todo: phone | bash tools/view/phone.sh [commit]   (commit: another version of the game than this one)
set -u; OUT=${OUT:-/tmp/phone}; mkdir -p "$OUT"; PKG=com.motagames.arrows.dev; HERE=$PWD; W=$PWD
export ANDROID_HOME=${ANDROID_HOME:-/usr/local/lib/android/sdk} JAVA_HOME=${JAVA_HOME_17_X64:-${JAVA_HOME:-}}; export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
adb() { timeout 45 "$ANDROID_HOME/platform-tools/adb" "$@"; } # (a phone that has died would be waited for without end)
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"
say() { echo "[$(date -u +%T)] $*"; }
if [ -n "${1:-}" ]; then git fetch -q --depth 1 origin "$1" && git worktree add -q -f /tmp/other FETCH_HEAD && W=/tmp/other && ln -s "$HERE/game/node_modules" $W/game/node_modules; fi
sed -i 's/ --minify / /' $W/game/build.sh; (cd $W/game && bash build.sh 2>&1 | tail -1); A=$W/android/app/src/main/assets; mkdir -p $A && cp $W/game/dist/index.html $A/ && rm -rf $A/assets && cp -rL $W/game/dist/assets $A/assets; chmod +x $W/android/gradlew; (cd $W/android && ./gradlew --no-daemon -q assembleDebug 2>&1 | tail -15); APK=$(ls $W/android/app/build/outputs/apk/debug/*.apk | head -1); say "app: $APK $(du -m "$APK" | cut -f1) MB of $(git -C $W log --oneline | head -1)"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
yes 2>/dev/null | sdkmanager --install "emulator" "platform-tools" "system-images;android-35;google_apis;x86_64" >/dev/null 2>&1
echo no | avdmanager create avd -n t -k "system-images;android-35;google_apis;x86_64" -d pixel_7 --force >/dev/null 2>&1
(ulimit -c 0; exec nohup emulator -avd t -no-window -no-audio -no-boot-anim -gpu ${GPU:-swangle_indirect} >"$OUT/emulator.log" 2>&1) & EMU=$!
for i in $(seq 1 8); do adb wait-for-device && break; done; for i in $(seq 1 100); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done; sleep 25; say "phone is up, $(adb shell cat /proc/meminfo | head -3 | tr -d '\r' | tr -s ' ' | tr '\n' ' ')"
adb install -r "$APK" >/dev/null
for round in 1 2; do say "== start $round"; adb logcat -c; timeout 200 $ANDROID_HOME/platform-tools/adb logcat -v time > "$OUT/logcat-$round.txt" 2>/dev/null &
( for i in $(seq 1 80); do s=$(timeout 5 $ANDROID_HOME/platform-tools/adb shell cat /proc/net/unix 2>/dev/null | tr -d '\r' | grep -oE 'webview_devtools_remote_[0-9]+' | head -1); [ -n "$s" ] && adb forward tcp:9333 localabstract:$s >/dev/null && break; sleep 0.1; done; timeout 120 node $HERE/tools/view/phone.mjs ${SECS:-60} > "$OUT/script-$round.txt" 2>&1 ) & L=$!
adb shell "am start -W -n $PKG/com.motagames.arrows.MainActivity --es q 'debug&live&autoplay=12${Q:-}'" | grep -E "Total|Status"
for i in $(seq 1 20); do say "$(adb shell dumpsys meminfo 2>/dev/null | tr -d '\r' | grep -E 'fletch|motagames|sandboxed' | grep -oE '^ *[0-9,]+K: [^ ]+' | sort -u | head -3 | tr '\n' ' ') free: $(adb shell cat /proc/meminfo | grep MemAvailable | tr -d '\r' | tr -s ' ' | cut -d' ' -f2) K"; if ! kill -0 $EMU 2>/dev/null; then say "THE EMULATOR ITSELF HAS DIED"; break; fi; echo "   host: emulator $(ps -o rss= -C qemu-system-x86_64-headless,qemu-system-x86_64 | tail -1) K, free $(free -m | awk 'NR==2{print $7}') MB"; sleep 2.5; done
kill -0 $EMU 2>/dev/null || kill $L 2>/dev/null; wait $L; cat "$OUT/script-$round.txt"; grep -a "Fletch  \|lowmemorykiller: Kill\|Fatal signal\|gralloc\|goldfish.*[Ee]rror" "$OUT/logcat-$round.txt" | cut -c1-170 | head -30; adb exec-out screencap -p > "$OUT/phone-$round.png"; if ! kill -0 $EMU 2>/dev/null; then wait $EMU; say "it ended with $?"; tail -40 "$OUT/emulator.log"; sudo dmesg | tail -8; break; fi; adb shell am force-stop $PKG; sleep 3; done
adb emu kill >/dev/null 2>&1; exit 0
