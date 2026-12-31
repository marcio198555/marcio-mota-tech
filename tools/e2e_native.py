"""End-to-end test of the 2.0.1 Android-only features, with a fake Android bridge in the browser:
screens opened from outside (app shortcuts, the reminder), the daily reminder offer and switch,
Google Play update prompts. Also checks that the web version shows none of it.
Exit code 1 on any failure.

Usage: python3 tools/e2e_native.py   (build first: cd game && npm run build)
"""
import os, re, sys
from playwright.sync_api import sync_playwright
from serve import game_url

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = game_url()
fails = []
errors = []
passed = 0

# A stand-in for MainActivity's bridge: records every call, answers like Android would.
FAKE = """
window.__calls = [];
window.__rem = { on: false, allowed: false, offered: false, hour: 18, minute: 0 };
window.__permit = 'on';
window.__open = 'daily';
const rec = (name, args) => window.__calls.push([name, ...args]);
const later = (f) => setTimeout(f, 30);
window.FletchNative = {
  showInterstitial() { rec('showInterstitial', []); later(() => window.__fletch.interstitialDone()); },
  showRewarded(tag) { rec('showRewarded', [tag]); later(() => window.__fletch.rewardedDone(true)); },
  rewardedReady() { return true; },
  haptic(k) {}, openUrl(u) { rec('openUrl', [u]); }, exitApp() { rec('exitApp', []); },
  appVersion() { return '2.0.1'; },
  saveState(j) { window.__save = j; }, loadState() { return window.__save || ''; },
  review() {}, adChoicesRequired() { return false; }, showAdChoices() {},
  setTheme(d) {}, setSound(on) {}, share(t) { rec('share', [t]); }, mail() {},
  takeOpen() { const s = window.__open; window.__open = ''; rec('takeOpen', [s]); return s; },
  reminderInfo() { return JSON.stringify(window.__rem); },
  reminderSet(on) {
    rec('reminderSet', [on]);
    window.__rem.offered = true;
    later(() => {
      let v = on ? window.__permit : 'off';
      window.__rem.on = v === 'on';
      window.__rem.allowed = v === 'on' || (v === 'off' && window.__rem.allowed);
      window.__fletch.event('reminder', v);
    });
  },
  reminderOffered() { rec('reminderOffered', []); window.__rem.offered = true; },
  reminderSync(lang, done) { rec('reminderSync', [lang, done]); },
  openNotificationSettings() { rec('openNotificationSettings', []); },
  updateStart() { rec('updateStart', []); },
  updateRestart() { rec('updateRestart', []); },
  shortcuts(ids) { rec('shortcuts', [ids]); },
};
"""


def check(cond, label):
    global passed
    if cond:
        passed += 1
        print('  ok   ' + label)
    else:
        fails.append(label)
        print('  FAIL ' + label)


def strings_complete():
    src = open(os.path.join(ROOT, 'game', 'src', 'strings-native.ts'), encoding='utf-8').read()
    blocks = re.findall(r"\n  (\w\w): \{(.*?)\n  \}", src, re.S)
    keys = {lang: set(re.findall(r"'(native\.[\w.]+)'", body)) for lang, body in blocks}
    return keys


def main():
    print('texts')
    keys = strings_complete()
    check(sorted(keys) == ['de', 'en', 'es', 'fr', 'it', 'pt'], 'native texts exist in the six languages')
    check(all(k == keys['en'] for k in keys.values()) and len(keys['en']) >= 15, 'every language has every native key')

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        ctx = browser.new_context(viewport={'width': 360, 'height': 640}, device_scale_factor=2,
                                  has_touch=True, is_mobile=True, locale='en-US')
        ctx.add_init_script(FAKE)
        page = ctx.new_page()
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
        page.goto(PAGE + '?debug')
        page.wait_for_timeout(800)
        ev = page.evaluate
        calls = lambda name: [c for c in ev('window.__calls') if c[0] == name]

        def win_current():
            left = ev("__g.play.board.remaining")
            for _ in range(left):
                ev("__g.tap(__g.play.board.bestHint())")
                page.wait_for_timeout(50)
            for _ in range(40):  # the win dialog comes after the last arrow has flown out
                page.wait_for_timeout(100)
                if ev("!document.querySelector('#modal').classList.contains('hidden')"):
                    break

        def sheet_title():
            return ev("(document.querySelector('#modal:not(.hidden) #sheet h2')||{}).textContent || ''")

        # ---- screens from outside -----------------------------------------------------------
        print('screens from outside')
        check(ev("__g.ui.current") == 'daily', 'a shortcut asked before the page was ready opens the daily screen')
        check(calls('takeOpen') == [['takeOpen', 'daily']], 'the page asks Android once for a pending screen')
        sync = calls('reminderSync')
        check(len(sync) >= 1 and sync[-1][1] == 'en' and sync[-1][2] is False, 'Android hears the language and that the daily is not done')
        ev("Object.assign(__g.store.data.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true })")
        ev("window.fletchOpen('continue')")
        page.wait_for_timeout(300)
        check(ev("__g.ui.current") == 'game' and ev("__g.play.kind") == 'level' and ev("__g.play.n") == ev("__g.store.data.level"), "'continue' starts the current level")
        ev("__g.tap(__g.play.board.bestHint())")
        page.wait_for_timeout(200)
        left = ev("__g.play.board.remaining")
        ev("window.fletchOpen('continue')")
        page.wait_for_timeout(200)
        check(ev("__g.play.board.remaining") == left, "'continue' while playing keeps the board")
        ev("window.fletchOpen('nothing'); window.fletchOpen('constructor'); window.fletchOpen('__proto__')")
        check(ev("__g.ui.current") == 'game', 'unknown screen names are ignored')
        ev("window.fletchOpen('home')")
        page.wait_for_timeout(200)
        check(ev("__g.ui.current") == 'home', "'home' opens the home screen")

        # ---- Blitz shortcut -------------------------------------------------------------------
        print('Blitz shortcut')
        page.wait_for_timeout(900)
        check(calls('shortcuts')[-1] == ['shortcuts', 'daily,continue'], 'no Blitz shortcut before level 6')
        ev("__g.begin('level', 3, 0)")
        page.wait_for_timeout(200)
        ev("window.fletchOpen('blitz')")
        page.wait_for_timeout(300)
        check(ev("__g.ui.current") == 'home', "'blitz' before level 6 opens the home screen")
        ev("__g.store.data.level = 6; __g.showHome()")
        page.wait_for_timeout(1000)
        check(calls('shortcuts')[-1] == ['shortcuts', 'daily,blitz,continue'], 'the Blitz shortcut appears once Blitz is unlocked')
        ev("window.fletchOpen('blitz')")
        page.wait_for_timeout(300)
        check(ev("__g.ui.current") == 'game' and ev("!!(__g.play && __g.play.rush)"), "'blitz' starts a Blitz run")
        ev("window.__run = __g.play")
        ev("window.fletchOpen('blitz'); window.fletchOpen('continue')")
        page.wait_for_timeout(300)
        check(ev("__g.play === window.__run"), "'blitz' or 'continue' during a run keeps the run")
        page.wait_for_timeout(3200)
        ev("window.fletchOpen('daily')")
        page.wait_for_timeout(400)
        check(ev("__g.ui.current") == 'daily' and not ev("__g.rushRunning") and not ev("__g.appRoot.classList.contains('rushing')"), "'daily' during a run stops its clock")
        ev("__g.store.data.level = 1; __g.showHome()")
        page.wait_for_timeout(1000)
        check(ev("__g.ui.current") == 'home' and ev("document.querySelector('#modal').classList.contains('hidden')"), 'back home after Blitz, no dialog left over')

        # ---- update offers wait for a calm moment -------------------------------------------
        print('Google Play updates')
        ev("__g.begin('level', 2, 0)")
        page.wait_for_timeout(300)
        ev("window.__fletch.event('update', 'available')")
        page.wait_for_timeout(900)
        check(calls('updateStart') == [], 'no update dialog while a board is played')
        ev("__g.showHome()")
        page.wait_for_timeout(1000)
        check(len(calls('updateStart')) == 1, "Play's update dialog is asked for on the home screen")
        ev("window.__fletch.event('update', 'ready')")
        page.wait_for_timeout(300)
        check(sheet_title() == 'Update ready', 'a downloaded update offers a restart')
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(200)
        check(len(calls('updateRestart')) == 1, 'restart installs the update')
        ev("window.__fletch.event('update', 'ready')")
        page.wait_for_timeout(300)
        check(sheet_title() == '', 'the restart offer is made once per session')

        # ---- the daily reminder offer -------------------------------------------------------
        print('daily reminder offer')
        # today's daily played as a friend challenge: its result dialog comes first, then the offer
        ev("__g.store.data.level = 2; __g.store.data.wins = 1; __g.store.data.stats.levels = 1")  # 2.1: a newcomer would get 'Keep playing' instead of 'Home'
        ev("__g.progress.h.playFriend({ kind: 'daily', n: __g.today(), stars: 3, secs: 5 })")
        page.wait_for_timeout(400)
        check(ev("!!(__g.play && __g.play.friend)"), "a friend's daily challenge is played")
        win_current()
        check(ev("__g.play.won") if ev("!!__g.play") else False, 'the daily challenge is won')
        check(calls('reminderSync')[-1][2] is True, 'Android hears that the daily is done')
        t1 = sheet_title()
        check(t1 != '' and 'reminder' not in t1.lower() and 'Daily challenge done' not in t1, 'the friend result comes first, not the offer: ' + t1)
        page.wait_for_timeout(1200)
        check(sheet_title() == t1, 'the offer never replaces the friend result')
        page.click('#sheet .mbtn:has-text("Home")')
        page.wait_for_timeout(1100)
        # 5.0: no emoji in the texts any more: the clock is a sign of clay above the title
        check(ev("__g.ui.current") == 'home' and sheet_title().strip() == 'Daily reminder?' and page.is_visible('#sheet .dl-sign img'), 'the reminder is offered on the home screen')
        check('6:00' in ev("document.querySelector('#sheet p').textContent"), 'the offer names the time (6:00 PM)')
        check(calls('reminderOffered') == [], 'the offer counts as made only once answered')
        page.click('#sheet .mbtn.primary')  # Yes
        page.wait_for_timeout(300)
        check(calls('reminderSet') == [['reminderSet', True]], 'yes turns the reminder on')
        check(ev("window.__rem.offered"), 'Android remembers the offer was made')
        check('Reminder on' in ev("document.getElementById('toast').textContent") and page.is_visible('#toast'), 'a toast confirms the reminder')
        ev("__g.begin('daily', 0, __g.today() - 1)")
        page.wait_for_timeout(400)
        win_current()
        ev("__g.showHome()")
        page.wait_for_timeout(1100)
        check(sheet_title() == '', 'the offer is never made twice')

        # ---- settings switch ----------------------------------------------------------------
        print('settings switch')
        ev("__g.openSettings()")
        page.wait_for_timeout(300)
        check(page.query_selector('#s-reminder') is not None, 'Settings has a Daily reminder switch')
        check(ev("document.getElementById('s-reminder').checked"), 'the switch shows the reminder is on')
        check('6:00' in page.inner_text('#scr-settings'), 'the switch tells the time')
        page.click('label:has(#s-reminder)')
        page.wait_for_timeout(200)
        check(calls('reminderSet')[-1] == ['reminderSet', False] and not ev("document.getElementById('s-reminder').checked"), 'the switch turns it off')
        ev("window.__permit = 'denied'")
        page.click('label:has(#s-reminder)')
        page.wait_for_timeout(200)
        check(not ev("document.getElementById('s-reminder').checked"), 'a refused permission puts the switch back off')
        check('No reminder' in ev("document.getElementById('toast').textContent"), 'a toast explains the refusal')
        ev("window.__permit = 'blocked'")
        page.click('label:has(#s-reminder)')
        page.wait_for_timeout(200)
        check(sheet_title() == 'Notifications are off', 'blocked notifications are explained')
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(100)
        check(len(calls('openNotificationSettings')) == 1, "'Open settings' opens the phone's notification settings")
        check(len(page.query_selector_all('#s-reminder')) == 1, 'the switch is never doubled')
        ev("__g.change({ lang: 'fr' })")
        page.wait_for_timeout(200)
        check('Rappel quotidien' in page.inner_text('#scr-settings') and len(page.query_selector_all('#s-reminder')) == 1, 'the switch follows the language (French)')
        check(calls('reminderSync')[-1][1] == 'fr', 'Android hears the new language')
        over = ev("""(() => { const r = document.getElementById('s-reminder').closest('label').getBoundingClientRect();
                     return r.right <= window.innerWidth + 0.5 && r.height >= 44; })()""")
        check(over, 'the switch row fits 360 px and is at least 44 px high')
        ev("__g.change({ lang: 'en' })")

        # ---- the web version ----------------------------------------------------------------
        print('web version')
        web = browser.new_context(viewport={'width': 360, 'height': 640}).new_page()
        web.on('pageerror', lambda e: errors.append('PAGEERROR web ' + str(e)))
        web.goto(PAGE + '?debug&ads=off')
        web.wait_for_timeout(700)
        web.evaluate("__g.openSettings()")
        web.wait_for_timeout(200)
        check(web.query_selector('#s-reminder') is None, 'no reminder switch on the web')
        web.evaluate("window.fletchOpen('daily')")
        web.wait_for_timeout(200)
        check(web.evaluate("__g.ui.current") == 'daily', 'window.fletchOpen works on the web too')
        browser.close()

    bad = [e for e in errors if 'favicon' not in e]
    check(not bad, 'no console errors' + (': ' + bad[0] if bad else ''))
    print(f'\n{passed} passed, {len(fails)} failed')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
