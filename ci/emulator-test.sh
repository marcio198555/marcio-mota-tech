#!/usr/bin/env bash
# Runs on the build machine's Android emulator.
#   1. installs the test build and starts it; the game plays by itself
#   2. each time a full-screen ad shows up, takes a picture and closes it
#   3. restarts the game and asks for a rewarded video
#   4. leaves the app, comes back, presses the back button
#   5. shortcuts, reminder; 6. 2.1: play links, a shared picture, a player who comes from the browser
# Pictures and the device log are saved in $OUT/emulator. The verdict goes
# to $OUT/STATUS.txt. This script never fails the build.
set -uo pipefail

OUT_ROOT="$1"
APK="$2"
OUT="$OUT_ROOT/emulator"
PKG=com.motagames.arrows.dev
ACT=com.motagames.arrows.MainActivity
mkdir -p "$OUT"

log() { echo "[$(date -u +%T)] $*" | tee -a "$OUT/steps.txt"; }
# 5.0: « Pixel Launcher isn't responding »: the slow machine, not the game; its dialog covered every picture. « Wait » is tapped
# (only for other apps: a dialog about the game itself must be seen).
calm_dialog() {
  local w at
  w="$(adb shell dumpsys window windows 2>/dev/null | tr -d '\r' | grep -m1 'Window #.*Application Not Responding')"
  [ -n "$w" ] && [[ "$w" != *com.motagames* ]] || return 0
  adb shell uiautomator dump /data/local/tmp/ui.xml >/dev/null 2>&1
  at="$(adb shell cat /data/local/tmp/ui.xml 2>/dev/null | tr '>' '\n' | grep -m1 -E 'aerr_wait|text="Wait"' | grep -oE 'bounds="\[[0-9]+,[0-9]+\]\[[0-9]+,[0-9]+\]"' | grep -oE '[0-9]+' | xargs)"
  if [ -n "$at" ]; then set -- $at; adb shell input tap $((($1 + $3) / 2)) $((($2 + $4) / 2)); else adb shell am force-stop com.google.android.apps.nexuslauncher; fi
  log "a dialog about another app was sent away: ${w##*Application Not Responding: }"
  sleep 1
}
shot() {
  calm_dialog
  adb exec-out screencap -p > "$OUT/$1.png" 2>/dev/null
  [ -s "$OUT/$1.png" ] || rm -f "$OUT/$1.png"
}
# 3.0.1: into a variable first: a grep that stops early breaks the pipe, and with pipefail the answer would be "no"
top() { local all; all="$(adb shell dumpsys activity activities 2>/dev/null | tr -d '\r')"; grep -m1 -E 'topResumedActivity|mResumedActivity' <<< "$all"; }
on_ad() { local t; t="$(top)"; [[ "$t" == *AdActivity* ]]; }
# 3.0: the emulator itself can die (its video decoder): then every adb command would wait forever
adb() { timeout 60 adb "$@"; }
gone() { [ "$(adb get-state 2>/dev/null | tr -d '\r')" != device ]; }
stop_if_gone() {
  gone || return 0
  log "THE EMULATOR IS GONE ($1): nothing more can be tested here"
  { echo "emulator=died"; echo "emulator_at=$1"; } >> "$OUT_ROOT/STATUS.txt"
  # 5.0: right after a won board it was the game that killed it (the rays of light behind the stars): this must never pass quietly
  if grep -a "Fletch  *:.*page: " "$OUT/logcat-stream.txt" "$OUT/logcat-full.txt" 2>/dev/null | tail -3 | grep -q "won "; then
    log "!!!! THE PHONE DIED RIGHT AFTER A WIN: DO NOT RELEASE THIS BUILD (tools/view/bisect.sh finds the cause) !!!!"
    echo "FAILED=the emulator died right after a win" >> "$OUT_ROOT/STATUS.txt"
  fi
  exit 0
}
alive() { [ -n "$(adb shell pidof "$PKG" 2>/dev/null | tr -d '\r')" ]; }
# 4.0.1: Android's own record of why the last processes of a package ended, and the last lines of its crash log
why_gone() {
  adb shell dumpsys activity exit-info "$1" 2>/dev/null | tr -d '\r' | grep -E "timestamp=|reason=|description=" | head -6 | sed 's/^ */    /' | cut -c1-230 | tee -a "$OUT/steps.txt"
  adb logcat -d -b crash -t 30 2>/dev/null | tr -d '\r' | grep -v "^-----" | tail -14 | sed 's/^/    crash: /' | cut -c1-230 | tee -a "$OUT/steps.txt"
}
# 5.0: a tap beside the cross opens the browser over the ad: that is no closed ad (the way back leads to it again)
ad_left() {
  on_ad && return 1
  if [[ "$(top)" == *com.android.chrome* ]]; then
    log "the ad has opened the browser: back to it"
    adb shell input keyevent 4
    sleep 3
    if [[ "$(top)" == *com.android.chrome* ]]; then adb shell am force-stop com.android.chrome; sleep 2; fi
    on_ad && return 1
  fi
  return 0
}
close_ad() {
  # The close cross sits in the top right corner (in the left one on some end cards). Its height depends on the
  # ad layout, so three spots are tried, then the back button.
  local size w k
  size="$(adb shell wm size | tr -d '\r' | grep -oE '[0-9]+x[0-9]+' | tail -1)"
  w="${size%x*}"
  k=$((w * 58 / 1000))
  for attempt in 1 2 3 4 5; do
    adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
    adb shell input tap $((w - k)) $((w * 190 / 1000))
    sleep 2
    ad_left && return 0
    adb shell input tap $((w - k)) "$k"
    sleep 2
    ad_left && return 0
    # some end cards have their cross in the top left corner
    adb shell input tap $((k * 3 / 2)) $((w * 185 / 1000))
    sleep 2
    ad_left && return 0
    adb shell input keyevent 4
    sleep 2
    ad_left && return 0
  done
  return 1
}

verdict=ok
fail() {
  verdict=failed
  log "PROBLEM: $*"
}

command adb wait-for-device
adb shell input keyevent 82 >/dev/null 2>&1
# A brand new device explains full-screen mode with a panel that would cover
# the first ad; real phones have dismissed it long ago.
adb shell settings put secure immersive_mode_confirmations confirmed >/dev/null 2>&1
# Emulators on build machines are slow: keep "app isn't responding" panels
# of other apps (the launcher, mostly) from covering the game.
adb shell settings put global hide_error_dialogs 1 >/dev/null 2>&1
log "android $(adb shell getprop ro.build.version.release | tr -d '\r') (api $(adb shell getprop ro.build.version.sdk | tr -d '\r'))"
log "webview $(adb shell dumpsys package com.google.android.webview 2>/dev/null | tr -d '\r' | grep -m1 versionName | xargs)"
log "screen $(adb shell wm size | tr -d '\r' | xargs) $(adb shell wm density | tr -d '\r' | xargs)"

if ! adb install -r "$APK" 2>&1 | tee -a "$OUT/steps.txt" | grep -q Success; then
  fail "the app could not be installed"
  echo "emulator=failed" >> "$OUT_ROOT/STATUS.txt"
  exit 0
fi
# The emulator dies when a page plays a film (its video decoder needs a real graphics chip): here the films are switched
# off, which also tries the way without them. ci/film-test.sh looks at the films, on several versions of Android.
adb shell 'echo "webview --disable-accelerated-video-decode" > /data/local/tmp/webview-command-line' >/dev/null 2>&1
adb logcat -c
adb logcat -G 16M >/dev/null 2>&1
# 2.1: read along from the start: a dump at the end sometimes breaks off
command adb logcat -v threadtime > "$OUT/logcat-stream.txt" 2>/dev/null &
LOGPID=$!

# ---- 1. the game plays by itself ------------------------------------------
log "start: the game plays by itself"
adb shell "am start -W -n $PKG/$ACT --es q 'debug&live&autoplay=12&born=1990'" 2>&1 | tr -d '\r' | tee -a "$OUT/steps.txt"
sleep 7
shot 01-home
# The emulator draws with the processor. When the very first picture needs more than five seconds of that, Android
# closes the app (« it does not answer », main thread in nSyncAndDrawFrame: counted at the end of this file, no
# failure of the game). Then the game is started once more.
sleep 8
if ! alive; then
  stop_if_gone "at the first start"
  log "the app was closed at its first start (the emulator was slow to draw): one more start"
  adb shell "am start -W -n $PKG/$ACT --es q 'debug&live&autoplay=12&born=1990'" >/dev/null 2>&1
  sleep 9
  shot 01-home-again
fi
breaks=0
for i in $(seq 1 30); do
  sleep 5
  if on_ad; then
    breaks=$((breaks + 1))
    log "ad break on screen (#$breaks)"
    sleep 2
    shot "ad-break-$breaks"
    close_ad || fail "the ad break could not be closed"
  else
    shot "$(printf 'play-%02d' "$i")"
  fi
  if ! alive; then
    stop_if_gone "while the game plays by itself"
    fail "the app stopped while playing"
    break
  fi
done
log "ad breaks seen: $breaks"
stop_if_gone "after the game played by itself"
adb logcat -d -s Fletch:V 2>/dev/null | grep -q "age: answered" || fail "the age question was not answered: everything after level 5 is untested"
[ "$breaks" -gt 0 ] || fail "no ad break came in the boards of a grown-up"

# ---- 2. rewarded video ------------------------------------------------------
log "restart: ask for a rewarded video"
adb shell am force-stop "$PKG"
sleep 1
adb shell "am start -W -n $PKG/$ACT --es q 'debug&live&born=1990&video=5'" >/dev/null 2>&1
video=no
for i in $(seq 1 30); do
  sleep 3
  if on_ad; then
    video=yes
    break
  fi
done
if [ "$video" = yes ]; then
  log "rewarded video on screen"
  sleep 3
  shot video-1-start
  sleep 20
  shot video-2-middle
  sleep 20
  shot video-3-end
  close_ad || fail "the rewarded video could not be closed"
  sleep 3
  shot video-4-back-in-game
else
  log "no rewarded video appeared"
  shot video-none
fi

# ---- 2b. 3.0.1: back from an ad while the phone is short of memory -------------
# First the phone asks every part of the app to give memory back during the ad; then, a second time, it ends the page's
# process, as phones with little memory do. Both times the player must find the game again, not an empty screen.
after=ok
afail() {
  after=failed
  log "BACK FROM AN AD, PROBLEM: $*"
}
wait_ad() {
  local n
  for n in $(seq 1 25); do
    sleep 3
    on_ad && return 0
  done
  return 1
}
page_pid() { adb shell ps -A -o PID,NAME 2>/dev/null | tr -d '\r' | grep -i 'webview:sandboxed_process\|webview.*sandboxed' | awk '{print $1}'; }
adb root >/dev/null 2>&1
sleep 3
command adb wait-for-device
# 4.0.1: adbd has started again and the reading along with it had ended: what came after the ad rounds (links, share,
# the release build) was never in the log, so a crash there could not be seen. It goes on in the same file.
kill "$LOGPID" 2>/dev/null
command adb logcat -v threadtime -T 1 >> "$OUT/logcat-stream.txt" 2>/dev/null &
LOGPID=$!
for round in trim gone stuck; do
  stop_if_gone "before back from an ad: $round"
  log "back from an ad: $round"
  adb shell am force-stop "$PKG"
  sleep 1
  adb shell "am start -W -n $PKG/$ACT --es q 'debug&live&born=1990&video=5$([ "$round" = stuck ] && echo "&stuck")'" >/dev/null 2>&1
  if ! wait_ad; then
    log "no video appeared for this round ($round)"
    [ "$after" = ok ] && after=noad
    continue
  fi
  sleep 3
  shot "after-$round-0-ad"
  old="$(adb shell pidof "$PKG" 2>/dev/null | tr -d '\r')"
  if [ "$round" = trim ]; then
    adb shell am send-trim-memory "$PKG" RUNNING_CRITICAL 2>&1 | tee -a "$OUT/steps.txt"
  elif [ "$round" = gone ]; then
    pids="$(page_pid | xargs)"
    log "page processes: ${pids:-none}"
    [ -n "$pids" ] && adb shell kill -9 $pids
  fi
  if [ "$round" = gone ]; then
    sleep 1 # the ad has lost its process too: the game must come back by itself
  else
    sleep 25
    close_ad || afail "the ad could not be closed ($round)"
  fi
  for i in 1 2 3 4 5 6; do shot "after-$round-$i"; done
  sleep 6
  shot "after-$round-7-later"
  stop_if_gone "back from an ad"
  alive || afail "the app is not running any more ($round)"
  if on_ad; then afail "the ad is still there ($round)"; fi
  if [ "$round" = trim ]; then
    adb logcat -d -s Fletch:V 2>/dev/null | tr -d '\r' | grep "back in the game: well" | tail -1 | tee -a "$OUT/steps.txt" | grep -q well || afail "the game did not say that it is well again"
  fi
  if [ "$round" = stuck ]; then
    sleep 44 # 3.0.2: the ladder: a fresh page, a new web view, then the new process (4.0.2: 44 s, it was 34: a slow page gets more time)
    shot "after-stuck-8-new"
    now="$(adb shell pidof "$PKG" 2>/dev/null | tr -d '\r')"
    log "process before: $old, now: ${now:-none}"
    [ -n "$now" ] && [ "$now" != "$old" ] && log "the game started again in a new process" || afail "no new process"
    on_ad && afail "an ad is on the screen of the new game"
    [[ "$(top)" == *MainActivity* ]] || afail "the new game is not in front: $(top)"
  fi
  if [ "$round" = gone ]; then
    adb logcat -d -s Fletch:V 2>/dev/null | tr -d '\r' > "$OUT/.after.txt"
    if grep -q "page: its process is gone" "$OUT/.after.txt"; then
      grep "its process is gone" "$OUT/.after.txt" | tail -2 | tee -a "$OUT/steps.txt"
      grep -q "goes on with the board" "$OUT/.after.txt" && log "the game started again with the board of the player" || afail "the game did not go on with its board"
    else
      log "the page's process was not ended here: nothing to see"
    fi
  fi
done
# ---- 2c. 3.0.2: an ad break between two boards ---------------------------------
# After the ad the page is made new behind the game's own picture and goes on with the level of the player. A second
# time the page says that it is never well: then the ladder is climbed (a new web view, a new process).
for round in break ladder; do
  stop_if_gone "before the ad break: $round"
  log "ad break: $round"
  adb shell am force-stop "$PKG"
  sleep 1
  adb logcat -c 2>/dev/null
  adb shell "am start -W -n $PKG/$ACT --ei care 1 --es q 'debug&live&born=1990&break=5$([ "$round" = ladder ] && echo "&stuck")'" >/dev/null 2>&1
  if ! wait_ad; then
    log "no ad break appeared ($round)"
    [ "$after" = ok ] && after=noad
    continue
  fi
  sleep 8
  shot "break-$round-0-ad"
  old="$(adb shell pidof "$PKG" 2>/dev/null | tr -d '\r')"
  close_ad || afail "the ad of the break could not be closed ($round)"
  for i in 1 2 3 4; do shot "break-$round-$i"; done
  if [ "$round" = ladder ]; then sleep 42; else
    # 4.0.2: a slow host: the fresh page may take up to 16 s (MainActivity, SLOW_MS), and it is looked at for 2.5 s more
    for i in $(seq 1 24); do
      adb logcat -d -s Fletch:V 2>/dev/null | grep -q "the picture on the screen is right\|from now on" && break
      sleep 1
    done
    sleep 2
  fi
  shot "break-$round-5-later"
  stop_if_gone "after an ad break"
  adb logcat -d -s Fletch:V 2>/dev/null | tr -d '\r' > "$OUT/.break.txt"
  alive || afail "the app is not running any more ($round)"
  if on_ad; then afail "the ad is still there ($round)"; fi
  [[ "$(top)" == *MainActivity* ]] || afail "the game is not in front after the break ($round): $(top)"
  if [ "$round" = break ]; then
    grep -q "made new, rung 1" "$OUT/.break.txt" || afail "no fresh page after the break"
    grep "the new page is well" "$OUT/.break.txt" | tail -1 | tee -a "$OUT/steps.txt" | grep -q well || afail "the fresh page did not say that it is well"
    grep -q "goes on: level" "$OUT/.break.txt" || afail "the fresh page did not go on with the level"
    grep "look [0-9]" "$OUT/.break.txt" | tail -3 | tee -a "$OUT/steps.txt"
    grep -q "the picture on the screen is right" "$OUT/.break.txt" || afail "Android did not see a right picture"
    if grep -q "from now on" "$OUT/.break.txt"; then afail "a healthy phone climbed the ladder"; fi
  else
    for r in 2 3; do grep -q "rung $r from now on" "$OUT/.break.txt" || afail "the ladder did not reach rung $r"; done
    grep -q "this start is rung 3" "$OUT/.break.txt" || afail "no new process at the end of the ladder"
    now="$(adb shell pidof "$PKG" 2>/dev/null | tr -d '\r')"
    log "process before: $old, now: ${now:-none}"
    [ -n "$now" ] && [ "$now" != "$old" ] || afail "the ladder did not end in a new process"
    grep "the picture on the screen is right" "$OUT/.break.txt" | tail -1 | tee -a "$OUT/steps.txt"
  fi
  grep -c "" "$OUT/.break.txt" | sed "s/^/trail lines: /" | tee -a "$OUT/steps.txt"
done
log "back from an ad: $after"
echo "emulator_after_ad=$after" >> "$OUT_ROOT/STATUS.txt"

# ---- 2c2. 5.0: a child plays: no advertisement, no strangers ----------------------
stop_if_gone "before the child plays"
log "a child (born 2018) plays by itself"
adb shell am force-stop "$PKG"
adb shell pm clear "$PKG" >/dev/null 2>&1
adb logcat -c 2>/dev/null
adb shell "am start -W -n $PKG/$ACT --es q 'debug&live&autoplay=12&born=2018&doors=150'" >/dev/null 2>&1
child=ok
for n in $(seq 1 34); do
  sleep 5
  if on_ad; then child=failed; shot child-ad; fail "a child saw an advertisement"; break; fi
  adb logcat -d -s Fletch:V 2>/dev/null | grep -q "test doors:" && break
done
adb logcat -d -s Fletch:V 2>/dev/null | tr -d '\r' > "$OUT/.child.txt"
shot child
stop_if_gone "while a child played"
grep -q "age: answered" "$OUT/.child.txt" || { child=failed; fail "the child was not asked for the year of birth"; }
grep "test doors:" "$OUT/.child.txt" | tail -1 | tee -a "$OUT/steps.txt" | grep -q "group 1, advertisements asleep, doors to strangers 0" || { child=failed; fail "a door was open to a child (or nothing was said about it)"; }
if grep -E "ads: |consent|ad break: start" "$OUT/.child.txt" | head -3 | tee -a "$OUT/steps.txt" | grep -q .; then child=failed; fail "the advertisements woke up for a child"; fi
log "child: $child, boards won: $(grep -c "won level" "$OUT/.child.txt")"
echo "emulator_child=$child" >> "$OUT_ROOT/STATUS.txt"

# ---- 2d. 4.0: the 3D journey on a phone without a graphics chip ------------------
# This emulator draws with the processor. The game must see that (« live »: the real check, as in the shop), not open
# the 3D journey, say so, and go on flat: a 3D picture drawn by the processor freezes the whole phone. (The 3D journey
# itself is played by the browser tests, tools/e2e_modes.py; an emulator with a graphics chip would play it here too.)
three_d=ok
tfail() {
  three_d=failed
  log "3D PROBLEM: $*"
}
stop_if_gone "before the 3D journey"
log "3D journey asked on this emulator"
adb shell am force-stop "$PKG"
sleep 1
adb logcat -c 2>/dev/null
adb shell "am start -W -n $PKG/$ACT --es q 'debug&live&egg=pure'" >/dev/null 2>&1
for n in $(seq 1 9); do
  sleep 5
  adb logcat -d -s Fletch:V 2>/dev/null | tr -d '\r' > "$OUT/.egg.txt"
  grep -q "egg: " "$OUT/.egg.txt" && break
done
sleep 4
shot egg-1
stop_if_gone "after the 3D journey was asked"
adb logcat -d -s Fletch:V 2>/dev/null | tr -d '\r' > "$OUT/.egg.txt"
grep "egg: " "$OUT/.egg.txt" | sed 's/^.*egg: /egg: /' | head -6 | tee -a "$OUT/steps.txt"
alive || tfail "the app is not running any more"
if grep -q "egg: no 3D\|egg: the 3D page failed" "$OUT/.egg.txt"; then
  three_d=no3d
  log "no graphics chip: the game did not open 3D and went on flat, as it should"
elif grep -q "egg: pure level 1 is open" "$OUT/.egg.txt"; then
  # an emulator with a graphics chip: it plays by itself
  for n in $(seq 1 12); do
    sleep 10
    adb logcat -d -s Fletch:V 2>/dev/null | tr -d '\r' > "$OUT/.egg.txt"
    grep -q "egg: pure level 2 is open" "$OUT/.egg.txt" && break
  done
  shot egg-2
  grep -q "egg: pure level 1 won" "$OUT/.egg.txt" || tfail "level 1 was not won"
  grep -q "egg: pure level 2 is open" "$OUT/.egg.txt" || tfail "level 2 did not open after level 1"
else
  tfail "the game said nothing about its 3D journey"
fi
log "3D journey: $three_d"
echo "emulator_3d=$three_d" >> "$OUT_ROOT/STATUS.txt"
[ "$three_d" != failed ] || fail "the 3D journey has a problem"
# the next parts play the flat game, as they always did
adb shell am force-stop "$PKG"
sleep 1
adb shell "am start -W -n $PKG/$ACT --es q 'debug&live&egg=off'" >/dev/null 2>&1
sleep 8
shot egg-off

# ---- 3. leave, come back, back button ---------------------------------------
log "leave the app and come back"
adb shell input keyevent 3
sleep 3
adb shell "am start -n $PKG/$ACT" >/dev/null 2>&1
sleep 4
shot resume-1
alive || fail "the app did not survive leaving and coming back"
adb shell input keyevent 4
sleep 3
shot resume-2-after-back

# ---- 5. 2.0.1 native: splash, shortcuts, screens from outside, reminder, back --
# (outputs are saved to files first: grep -q in a pipe would break under pipefail)
log "2.0.1 native features"
native=ok
nfail() {
  native=failed
  log "NATIVE PROBLEM: $*"
}
pagelog() { adb logcat -d -v threadtime 2>/dev/null | tr -d '\r' > "$OUT/.native-log.txt"; grep -c "$1" "$OUT/.native-log.txt"; }
adb shell am force-stop "$PKG"
sleep 1
adb shell "am start -n $PKG/$ACT --es q 'debug&live'" >/dev/null 2>&1
sleep 0.4
shot native-1-splash
sleep 2.5
shot native-2-start
sleep 5
shot native-3-home
adb shell dumpsys shortcut 2>/dev/null | tr -d '\r' > "$OUT/.native-shortcuts.txt"
if grep -A60 "Package: $PKG" "$OUT/.native-shortcuts.txt" | grep -q "id=daily"; then
  log "app shortcuts published (daily, continue)"
else
  nfail "the app shortcuts are not published"
fi
# app running: the shortcut arrives through onNewIntent
before="$(pagelog 'open from outside: daily')"
adb shell "am start -n $PKG/$ACT -a android.intent.action.VIEW --es open daily" >/dev/null 2>&1
sleep 3
shot native-4-shortcut-daily
[ "$(pagelog 'open from outside: daily')" -gt "$before" ] && log "daily shortcut (app running): daily screen opened" \
  || nfail "the daily shortcut did not reach the running page"
# app stopped: the screen waits until the page is ready
adb shell am force-stop "$PKG"
sleep 1
before="$(pagelog 'open from outside: continue')"
adb shell "am start -n $PKG/$ACT -a android.intent.action.VIEW --es q 'debug&live' --es open continue" >/dev/null 2>&1
sleep 9
shot native-5-shortcut-continue-cold
[ "$(pagelog 'open from outside: continue')" -gt "$before" ] && log "continue shortcut (cold start): level opened" \
  || nfail "the continue shortcut did not reach the page after a cold start"
# reminder: permission granted by the test, reminder on and shown once (test builds only)
adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS >/dev/null 2>&1
adb shell am force-stop "$PKG"
sleep 1
adb shell "am start -W -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n $PKG/$ACT --ez reminder_test true" >/dev/null 2>&1
sleep 4
adb shell dumpsys notification --noredact 2>/dev/null | tr -d '\r' > "$OUT/.native-notif.txt"
if grep -q "pkg=$PKG .*id=1 " "$OUT/.native-notif.txt"; then
  log "the daily reminder notification is shown"
else
  nfail "no reminder notification"
fi
adb shell dumpsys alarm 2>/dev/null | tr -d '\r' > "$OUT/.native-alarm.txt"
grep -q "DAILY_REMINDER" "$OUT/.native-alarm.txt" && log "the next reminder alarm is set" || nfail "no reminder alarm"
adb shell cmd statusbar expand-notifications >/dev/null 2>&1
sleep 2
shot native-6-reminder
adb shell cmd statusbar collapse >/dev/null 2>&1
sleep 1
adb shell input keyevent 4
sleep 2
shot native-7-after-back-on-home
adb shell dumpsys activity activities 2>/dev/null | tr -d '\r' > "$OUT/.native-act.txt"
if grep -q "$PKG/$ACT" "$OUT/.native-act.txt"; then
  log "back on the home screen: the game went to the background (Android's own back behaviour)"
else
  log "back on the home screen: the game was closed"
fi
rm -f "$OUT"/.native-*.txt
adb shell am force-stop "$PKG"
echo "emulator_native=$native" >> "$OUT_ROOT/STATUS.txt"

# ---- 6. 2.1: play links, a picture to share, a player who comes from the browser ----
log "2.1 play links"
links=ok
lfail() {
  links=failed
  log "LINKS PROBLEM: $*"
}
# expect PATTERN NUMBER MEANING: the page wrote this line exactly that many times since the start of the test
expect() {
  local n
  n="$(pagelog "$1")"
  if [ "$n" -eq "$2" ]; then log "$3"; else lfail "$3: '$1' seen $n time(s) instead of $2"; fi
}
# The link as a messenger opens it: an address, no component. -p keeps it in the test build, which is
# not the app named in assetlinks.json (Android would open the browser).
play_link() {
  local code="$1"
  shift
  adb shell "am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'https://marcio198555.github.io/play/?c=$code' -p $PKG $*" >> "$OUT/steps.txt" 2>&1
}
from_icon() { adb shell "am start -a android.intent.action.MAIN -c android.intent.category.LAUNCHER -n $PKG/$ACT $*" >/dev/null 2>&1; }

adb shell pm get-app-links "$PKG" 2>/dev/null | tr -d '\r' | tee -a "$OUT/steps.txt"
seven="$(pagelog 'begin level 7:')"
twelve="$(pagelog 'begin level 12:')"
play_link L7-3-20 --es q "'debug&live'"
sleep 9
shot links-1-closed
expect 'link: level 7' 1 "link with the app closed: level 7 asked once"
expect 'begin level 7:' $((seven + 1)) "link with the app closed: level 7 on screen"
play_link L12-2-45
sleep 3
shot links-2-running
expect 'link: level 12' 1 "link with the app running: level 12 asked once"
expect 'begin level 12:' $((twelve + 1)) "link with the app running: level 12 on screen"
play_link D10-2-90
sleep 3
expect 'link: daily 9' 1 "link to a daily challenge"
play_link P12-3-72
sleep 3
shot links-3-picture
expect 'link: picture 12' 1 "link to a hidden picture"
play_link 'zzz'
sleep 2
shot links-4-unknown
expect 'link: no board' 1 "unknown code: refused, the game goes on"
alive || lfail "the app stopped after a play link"
# leave and come back by the icon, then again after Android has closed the app in the background
adb shell input keyevent 3
sleep 2
from_icon
sleep 3
adb shell input keyevent 3
sleep 2
adb shell am kill "$PKG"
sleep 2
from_icon --es q "'debug&live'"
sleep 8
shot links-5-back-later
expect '\] link: ' 5 "a link is never opened a second time (icon, app closed by Android)"
alive || lfail "the app did not come back"

log "2.1 a picture to share"
adb shell am force-stop "$PKG"
sleep 1
from_icon --es q "'debug&live&share=3'"
chooser=no
for i in $(seq 1 12); do
  sleep 2
  case "$(top)" in
    *[Cc]hooser* | *[Rr]esolver*)
      chooser=yes
      break
      ;;
  esac
done
sleep 2
shot links-6-share-picture
if [ "$chooser" = yes ]; then log "the share sheet opened with the picture"; else
  lfail "no share sheet for the picture"
  log "on top: $(top); app $(alive && echo running || echo NOT RUNNING)"
  adb logcat -d -s Fletch:V 2>/dev/null | tr -d '\r' | tail -25 | sed 's/^/    log: /' | cut -c1-230 | tee -a "$OUT/steps.txt"
  why_gone "$PKG"
fi
adb shell run-as "$PKG" ls -l cache/share 2>&1 | tr -d '\r' | tee -a "$OUT/steps.txt"
expect 'share: picture not written' 0 "the picture was written"
adb shell input keyevent 4
sleep 2
alive || lfail "the app stopped after sharing a picture"

log "2.1 a player who comes from the web version"
adb shell pm clear "$PKG" >/dev/null 2>&1
sleep 1
from_icon --es q "'debug&live'" --es referrer "'utm_source=web&utm_medium=game&lv=7'"
sleep 9
shot links-7-from-browser
expect 'from the browser: level 7' 1 "first launch: the game starts at level 7"
adb shell am force-stop "$PKG"
sleep 1
from_icon --es q "'debug&live'" --es referrer "'utm_source=web&utm_medium=game&lv=9'"
sleep 7
expect 'from the browser' 1 "later launches: the browser is not asked again"
rm -f "$OUT"/.native-*.txt
adb shell am force-stop "$PKG"
echo "emulator_links=$links" >> "$OUT_ROOT/STATUS.txt"

# ---- 4. the release build starts and opens a level ---------------------------
REL="${3:-}"
release=skipped
stopped=0 # 4.0.1: cold starts of the release build after which the app was not running
if [ -n "$REL" ] && [ -f "$REL" ]; then
  log "release build: install and start"
  if adb install -r "$REL" 2>&1 | grep -q Success; then
    size="$(adb shell wm size | tr -d '\r' | grep -oE '[0-9]+x[0-9]+' | tail -1)"
    w="${size%x*}"
    h="${size#*x}"
    for try in 1 2 3; do
      adb shell "am start -W -n com.motagames.arrows/$ACT" >/dev/null 2>&1
      sleep 9
      shot release-1-first-page
      # 4.0: the very first start asks for the style and the view; its button « Let's go » sits at about 72 % of the height.
      # (When the first tap has closed the page, the second one lands on the first board: harmless.)
      adb shell input tap $((w / 2)) $((h * 720 / 1000))
      sleep 2
      adb shell input tap $((w / 2)) $((h * 695 / 1000))
      sleep 6
      shot release-2-after-the-choice
      adb shell input keyevent 4
      sleep 3
      shot release-3-home
      # The Play button sits at about three quarters of the screen height.
      adb shell input tap $((w / 2)) $((h * 738 / 1000))
      sleep 5
      shot release-4-level
      if [ -n "$(adb shell pidof com.motagames.arrows 2>/dev/null | tr -d '\r')" ]; then release=ok; break; fi
      release=failed
      log "release build: not running any more after start $try"
    done
    [ "$release" = ok ] || fail "the release build stopped"
    # 3.0: the first second again and again: does it ever hang, and how long does it take?
    stopped=0
    for i in 1 2 3 4 5 6 7 8 9 10 11 12; do
      [ $((i % 4)) -eq 1 ] && adb shell pm clear com.motagames.arrows >/dev/null 2>&1
      adb shell am force-stop com.motagames.arrows; sleep 1
      total="$(timeout 60 adb shell "am start -W -n com.motagames.arrows/$ACT" 2>/dev/null | tr -d '\r' | sed -n 's/^TotalTime: //p')"
      sleep 7
      if [ -n "$(adb shell pidof com.motagames.arrows 2>/dev/null | tr -d '\r')" ]; then
        log "cold start $i: first picture after ${total:-?} ms, running"
      else
        log "cold start $i: first picture after ${total:-?} ms, STOPPED"
        stopped=$((stopped + 1))
        shot "release-stopped-$i"
        why_gone com.motagames.arrows
      fi
    done
  else
    release=failed
    fail "the release build could not be installed"
  fi
fi

# ---- device log and verdict -------------------------------------------------
adb logcat -d -b crash -v threadtime 2>/dev/null | tr -d '\r' | tail -400 > "$OUT/crash.txt"
{
  for pk in "$PKG" com.motagames.arrows; do
    echo "== $pk"
    adb shell dumpsys activity exit-info "$pk" 2>/dev/null | tr -d '\r' | head -120
  done
} > "$OUT/exit-info.txt" 2>/dev/null
adb logcat -d -v threadtime > "$OUT/logcat-full.txt" 2>/dev/null
kill "$LOGPID" 2>/dev/null
if [ "$(wc -l < "$OUT/logcat-stream.txt")" -gt "$(wc -l < "$OUT/logcat-full.txt")" ]; then mv -f "$OUT/logcat-stream.txt" "$OUT/logcat-full.txt"; else rm -f "$OUT/logcat-stream.txt"; fi
frozen="$(grep -c "ANR in com.motagames" "$OUT/logcat-full.txt")"
grep -E " [VDIWE] Fletch *:| [IWE] Ads *:|AndroidRuntime|FATAL EXCEPTION|UserMessagingPlatform|chromium.*Uncaught" \
  "$OUT/logcat-full.txt" | head -800 > "$OUT/logcat.txt"
gzip -9 -f "$OUT/logcat-full.txt"
# 3.0: what every thread was doing when the app hung
[ "$frozen" -eq 0 ] || timeout 60 adb shell dumpsys dropbox --print data_app_anr 2>/dev/null | tr -d '\r' | head -c 1500000 > "$OUT/anr.txt"

if grep -q "FATAL EXCEPTION" "$OUT/logcat.txt" && grep -A3 "FATAL EXCEPTION" "$OUT/logcat.txt" | grep -q "com.motagames"; then
  fail "the app crashed (see logcat.txt)"
fi
grep -q "\[fletch\] won level" "$OUT/logcat.txt" || fail "no level was finished"
# 3.0: the emulator draws with the processor. When the first picture needs more than five seconds of that, Android calls the app frozen
# although it only waits for its drawing (main thread in nSyncAndDrawFrame). A real phone has a chip for it: counted, but no failure.
waiting=0
if [ "$frozen" -gt 0 ] && [ -s "$OUT/anr.txt" ]; then
  waiting="$(python3 - "$OUT/anr.txt" <<'PY'
import re, sys
n = 0
for block in re.split(r'(?m)^(?=Process: )', open(sys.argv[1], errors='replace').read()):
    if not block.startswith('Process: com.motagames'):
        continue
    main = re.search(r'(?ms)^"main" prio=.*?^$', block)
    n += bool(main and 'nSyncAndDrawFrame' in main[0])
print(n)
PY
)"
  log "frozen $frozen time(s), $waiting of them waiting for the emulator to draw"
fi
[ "$frozen" -le "${waiting:-0}" ] || fail "Android found the app frozen $((frozen - waiting)) time(s)"
grep -q "page: .*line" "$OUT/logcat.txt" && grep " E Fletch" "$OUT/logcat.txt" | head -5 | tee -a "$OUT/steps.txt"
wins="$(grep -c "\[fletch\] won level" "$OUT/logcat.txt")"
log "levels finished: $wins, ad breaks shown: $breaks, rewarded video shown: $video"
{
  echo "emulator=$verdict"
  echo "emulator_levels=$wins"
  echo "emulator_frozen=$((frozen - ${waiting:-0}))"
  echo "emulator_waited_for_drawing=${waiting:-0}"
  echo "emulator_ad_breaks=$breaks"
  echo "emulator_video=$video"
  echo "emulator_release_build=$release"
  echo "emulator_cold_stops=$stopped"
} >> "$OUT_ROOT/STATUS.txt"
exit 0
