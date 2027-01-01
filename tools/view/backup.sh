#!/bin/bash
# Does the save come back on a new phone? For a free machine (tools/work.todo: backup | bash tools/view/backup.sh): builds the test app, starts an emulated phone, plays to level 77, backs up, takes the app away, installs it anew, looks.
set -u
OUT=${OUT:-/tmp/backup}; mkdir -p "$OUT"; PKG=com.motagames.arrows.dev; ACT=$PKG/com.motagames.arrows.MainActivity
export ANDROID_HOME=${ANDROID_HOME:-/usr/local/lib/android/sdk} JAVA_HOME=${JAVA_HOME_17_X64:-${JAVA_HOME:-}}
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
adb() { timeout 45 "$ANDROID_HOME/platform-tools/adb" "$@"; } # (a phone that has died would be waited for without end)
export ANDROID_AVD_HOME=$HOME/.android/avd; mkdir -p "$ANDROID_AVD_HOME"
say() { echo "[$(date -u +%T)] $*"; }
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm4all.rules >/dev/null; sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
A=android/app/src/main/assets; mkdir -p $A && cp game/dist/index.html $A/ && rm -rf $A/assets && cp -rL game/dist/assets $A/assets; chmod +x android/gradlew; (cd android && ./gradlew --no-daemon -q assembleDebug 2>&1 | tail -15); APK=$(ls android/app/build/outputs/apk/debug/*.apk | head -1); say "app: $APK"
yes 2>/dev/null | sdkmanager --install "emulator" "platform-tools" "system-images;android-${API:-35};google_apis;x86_64" >/dev/null 2>&1
echo no | avdmanager create avd -n t -k "system-images;android-${API:-35};google_apis;x86_64" --force >/dev/null 2>&1
nohup emulator -avd t -no-window -no-audio -no-boot-anim -gpu ${GPU:-swangle_indirect} -memory 3072 >"$OUT/emulator.log" 2>&1 &
for i in $(seq 1 8); do adb wait-for-device && break; done; for i in $(seq 1 90); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 3; done; say "phone is up"
level() { adb shell run-as $PKG cat shared_prefs/fletch.xml 2>/dev/null | tr -d '\r' | sed 's/&quot;/"/g' | grep -oE '"(level|wins|wrote)":[0-9]+' | head -3 | tr '\n' ' '; }
adb install -r "$APK" >/dev/null && adb shell am start -W -n $ACT | tail -2; sleep 40; say "first start: $(level)"
adb shell am force-stop $PKG; sleep 2
adb shell run-as $PKG cat shared_prefs/fletch.xml > /tmp/f.xml; python3 - <<'PY'
import re, html, json
s = open('/tmp/f.xml').read(); m = re.search(r'(<string name="save">)(.*?)(</string>)', s, re.S); d = json.loads(html.unescape(m[2])); d['level'] = 77; d['wins'] = 76; d['wrote'] = 5000
open('/tmp/f.xml', 'w').write(s[:m.start(2)] + html.escape(json.dumps(d), quote=True) + s[m.end(2):])
PY
adb push /tmp/f.xml /data/local/tmp/f.xml >/dev/null; adb shell "run-as $PKG sh -c 'cat /data/local/tmp/f.xml > shared_prefs/fletch.xml'"; say "written: $(level)"
adb shell am start -W -n $ACT | tail -1; sleep 40; say "THE NEWER COPY COUNTS (page had an older one of its own): $(level)"; adb shell input keyevent KEYCODE_HOME; sleep 6
adb shell bmgr enable true; adb shell bmgr transport com.android.localtransport/.LocalTransport; adb shell settings put secure backup_local_transport_parameters 'is_encrypted=true'; adb shell bmgr init com.android.localtransport/.LocalTransport 2>/dev/null
adb shell bmgr backupnow $PKG | tail -4; adb shell dumpsys backup | grep -iE "ancestral|current:|token" | head -5
adb uninstall $PKG; say "the app is gone: [$(level)]"; adb install "$APK" >/dev/null; sleep 5; say "installed anew, before its first start: [$(level)]"
T=$(adb shell bmgr list sets | grep -oE '^ *[0-9a-f]+' | head -1 | tr -d ' '); [ -z "$(level)" ] && { say "restore asked for by hand (set $T)"; adb shell bmgr restore "$T" $PKG | tail -3; say "after it: [$(level)]"; }
adb shell am start -W -n $ACT | tail -1; sleep 40; say "A NEW PHONE, after its first start: $(level)"; adb exec-out screencap -p > "$OUT/backup.png"
# Android asks for memory, and kills the process of the page
adb shell am send-trim-memory $PKG RUNNING_CRITICAL; sleep 2; pid=$(adb shell ps -A | grep -E "sandboxed_process.*$PKG|webview.*sandboxed" | awk '{print $2}' | head -1); say "page process $pid is killed"; adb root >/dev/null 2>&1; sleep 3; [ -n "$pid" ] && adb shell kill -9 "$pid"; sleep 40; say "afterwards: $(level) app alive: $(adb shell pidof $PKG)"; adb logcat -d | grep -iE "trail|fletch" | tail -15 | cut -c1-200
adb emu kill >/dev/null 2>&1; exit 0
