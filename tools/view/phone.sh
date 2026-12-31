#!/bin/bash
# The first 40 seconds of the app on an emulated phone (free machine only): memory of its processes and what the script did. In tools/work.todo: phone | bash tools/view/phone.sh [commit]   (commit: another version of the game than this one)
set -u; OUT=${OUT:-/tmp/phone}; mkdir -p "$OUT"; PKG=com.motagames.arrows.dev; HERE=$PWD; W=$PWD
export ANDROID_HOME=${ANDROID_HOME:-/usr/local/lib/android/sdk} JAVA_HOME=${JAVA_HOME_17_X64:-${JAVA_HOME:-}}; export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
say() { echo "[$(date -u +%T)] $*"; }
if [ -n "${1:-}" ]; then git fetch -q --depth 1 origin "$1" && git worktree add -q -f /tmp/other FETCH_HEAD && W=/tmp/other && ln -s "$HERE/game/node_modules" $W/game/node_modules; fi
sed -i 's/ --minify / /' $W/game/build.sh; (cd $W/game && bash build.sh 2>&1 | tail -1); A=$W/android/app/src/main/assets; mkdir -p $A && cp $W/game/dist/index.html $A/ && rm -rf $A/assets && cp -rL $W/game/dist/assets $A/assets; chmod +x $W/android/gradlew; (cd $W/android && ./gradlew --no-daemon -q assembleDebug 2>&1 | tail -15); APK=$(ls $W/android/app/build/outputs/apk/debug/*.apk | head -1); say "app: $APK $(du -m "$APK" | cut -f1) MB of $(git -C $W log --oneline | head -1)"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
yes 2>/dev/null | sdkmanager --install "emulator" "platform-tools" "system-images;android-35;google_apis;x86_64" >/dev/null 2>&1
echo no | avdmanager create avd -n t -k "system-images;android-35;google_apis;x86_64" -d pixel_7 --force >/dev/null 2>&1
nohup emulator -avd t -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect >"$OUT/emulator.log" 2>&1 &
timeout 400 adb wait-for-device; for i in $(seq 1 100); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done; sleep 25; say "phone is up, $(adb shell cat /proc/meminfo | head -3 | tr -d '\r' | tr -s ' ' | tr '\n' ' ')"
adb install -r "$APK" >/dev/null
for round in 1 2; do say "== start $round"; adb logcat -c
( for i in $(seq 1 80); do s=$(adb shell cat /proc/net/unix 2>/dev/null | tr -d '\r' | grep -oE 'webview_devtools_remote_[0-9]+' | head -1); [ -n "$s" ] && adb forward tcp:9333 localabstract:$s >/dev/null && break; sleep 0.1; done; node $HERE/tools/view/phone.mjs 38 > "$OUT/script-$round.txt" 2>&1 ) & L=$!
adb shell "am start -W -n $PKG/com.motagames.arrows.MainActivity --es q 'debug&live&autoplay=12'" | grep -E "Total|Status"
for i in $(seq 1 11); do say "$(adb shell dumpsys meminfo 2>/dev/null | tr -d '\r' | grep -E 'fletch|motagames|sandboxed' | grep -oE '^ *[0-9,]+K: [^ ]+' | sort -u | head -3 | tr '\n' ' ') free: $(adb shell cat /proc/meminfo | grep MemAvailable | tr -d '\r' | tr -s ' ' | cut -d' ' -f2) K"; sleep 2.5; done
wait $L; cat "$OUT/script-$round.txt"; adb logcat -d | grep " Fletch  :\|lowmemorykiller: Kill" | cut -c1-170 | head -30; adb exec-out screencap -p > "$OUT/phone-$round.png"; adb shell am force-stop $PKG; sleep 3; done
adb emu kill >/dev/null 2>&1; exit 0
