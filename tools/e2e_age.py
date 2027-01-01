"""5.0: the year of birth (game/src/age.ts): asked once between two boards before any advertisement can wake up, and at the
doors of the online games; a child has no advertisement, free help and no door to strangers. python3 tools/e2e_age.py [folder for pictures]"""
import sys, pathlib
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, check, done
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
if OUT: OUT.mkdir(parents=True, exist_ok=True)
SHELL = """window.__calls = []; window.FletchNative = {
  startAds() { __calls.push('wake'); }, startAdsYoung() { __calls.push('young'); }, askConsent() { __calls.push('ask'); setTimeout(() => __fletch.consentDone(false), 5); },
  showInterstitial() { __calls.push('ad'); setTimeout(() => __fletch.interstitialDone(), 5); }, showRewarded() { __calls.push('video'); setTimeout(() => __fletch.rewardedDone(true), 5); }, rewardedReady() { return false; },
  haptic() {}, openUrl() {}, exitApp() {}, appVersion() { return 'test'; }, saveState() {}, loadState() { return ''; }, review() {}, adChoicesRequired() { return false; }, showAdChoices() {}, setTheme() {}, setSound() {}, share() {} };"""
SAVE = {'v': 1, 'level': 5, 'born': 50, 'wins': 4, 'stars': {'1': 3}, 'pics': {'1': 3, '2': 3}, 'seen': {'pic': True, 'picAsk': True, 'review': 9, 'tap': True, 'peek': True, 'zoom': True, 'blocked': True}, 'settings': {'style': 'family', 'view': '2d', 'sound': False}}
BREAK = "() => { window.__over = 0; void __g.adBreak({ kind: 'level', n: 6, day: 0 }).then(() => (window.__over = 1)); }"


def keys(p, year):
    for k in year: p.ev("(k) => document.querySelector(`.age-keys [data-k='${k}']`).click()", k)


def there(p): return p.ev("() => !!document.querySelector('.age-veil:not(.off)')")


ONLY = sys.argv[2] if len(sys.argv) > 2 else ''
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox'])

    print('in the app, between two boards')
    p = Phone(b, {**SAVE, 'wins': 3, 'level': 4}, init=SHELL)
    p.ev(BREAK); p.page.wait_for_timeout(200)
    check(not there(p) and p.ev('window.__over') == 1, 'three levels won: no question yet')
    p.ev("() => { __g.store.data.wins = 4; }"); p.ev(BREAK); p.page.wait_for_timeout(300)
    check(there(p) and p.ev('window.__over') == 0 and p.ev('window.__calls') == [], 'four levels won: the year of birth, before anything of an advertisement wakes up')
    if OUT: p.page.screenshot(path=str(OUT / 'age-1.png'))
    check(p.ev("() => document.querySelector('.age-keys .ok').disabled"), 'nothing is chosen beforehand')
    keys(p, '1890'); check(p.ev("() => document.querySelector('.age-keys .ok').disabled"), 'a year that cannot be is not taken')
    for _ in range(4): keys(p, 'b')
    keys(p, '2016')
    if OUT: p.page.screenshot(path=str(OUT / 'age-2.png'))
    keys(p, ['ok']); p.page.wait_for_timeout(400)
    check(not there(p) and p.ev('window.__over') == 1 and p.ev('() => __g.store.data.age.g') == 1, 'a child: the game goes on')
    check('2016' not in p.ev("() => localStorage.getItem('fletch.save.v1')"), 'the year is not kept')
    p.ev("() => { const s = __g.store.data; s.wins = 60; s.ads.since = 60; s.ads.lastAt = 0; }")
    for _ in range(3): p.ev(BREAK); p.page.wait_for_timeout(120)
    check(p.ev('window.__calls') == [] and not there(p), 'no advertisement, no question of Google, and never asked again')
    check(p.ev("() => __g.native.rewardedReady('heart')") and p.ev("() => __g.native.rewarded('heart')") and p.ev('window.__calls') == [], 'the help of a video costs a child nothing')
    p.ev("() => __g.openScreen('duel')"); p.page.wait_for_timeout(500)
    check(p.ev("() => !document.querySelector('[data-do=\"net\"]') && !!document.querySelector('[data-do=\"pair\"]')"), 'the duel has no door to strangers')
    p.ev('() => __g.store.reset()'); check(p.ev('() => __g.store.data.age.g') == 1, 'erasing everything is no second try')
    p.ctx.close()

    print('a grown-up, somebody of fourteen, and somebody who closes it')
    p = Phone(b, {**SAVE, 'wins': 9, 'level': 10}, init=SHELL)
    p.ev(BREAK); p.page.wait_for_timeout(250)
    for k in '1985': p.page.keyboard.press(k)
    p.page.keyboard.press('Enter'); p.page.wait_for_timeout(300)
    check(p.ev('() => __g.store.data.age.g') == 3 and p.ev('window.__calls') == ['wake'], 'typed on real keys: the ads wake up in silence, and none comes right now')
    p.ev(BREAK); p.page.wait_for_timeout(300); check(p.ev('window.__calls') == ['wake'], 'not right after the age question: two boards lie between two questions')
    p.ev('() => { __g.store.data.wins += 2 }')
    p.ev(BREAK); p.page.wait_for_timeout(300); check(p.ev('window.__calls') == ['wake', 'ask'], 'Google\'s own question comes two boards later')
    p.ctx.close()
    p = Phone(b, {**SAVE, 'wins': 9, 'level': 10}, init=SHELL)
    y = p.ev('() => new Date().getFullYear()'); p.ev(BREAK); p.page.wait_for_timeout(250); keys(p, str(y - 15)); keys(p, ['ok']); p.page.wait_for_timeout(300)
    check(p.ev('() => __g.store.data.age.g') == 2 and p.ev('window.__calls') == ['young'], 'fourteen: only advertisements for the young')
    p.ctx.close()
    p = Phone(b, SAVE, init=SHELL)
    p.ev(BREAK); p.page.wait_for_timeout(250); check(p.ev('() => window.__fletch.back()') is not False and not there(p), 'the way back of the phone closes it')
    p.page.wait_for_timeout(300); check(p.ev('window.__over') == 1 and p.ev('() => __g.store.data.age.g') == 0 and p.ev('window.__calls') == [], 'no answer: no advertisement')
    p.ev(BREAK); p.page.wait_for_timeout(250); check(not there(p), 'and not again on the same day')
    p.ctx.close()

    print('the doors of the online games')
    p = Phone(b, {**SAVE, 'level': 24, 'wins': 23})
    p.ev(BREAK); p.page.wait_for_timeout(250); check(not there(p), 'on the web nothing is asked between two boards')
    p.ev("() => __g.openScreen('duel')"); p.page.wait_for_timeout(500)
    p.page.click('[data-do="net"]'); p.page.wait_for_timeout(300); check(there(p), 'the online duel asks first')
    keys(p, '2017'); keys(p, ['ok']); p.page.wait_for_timeout(500)
    check(p.ev("() => !document.querySelector('[data-do=\"net\"]') && !!document.querySelector('[data-do=\"cup\"]')"), 'a child stays at the page of the duel, without that door')
    if OUT: p.page.screenshot(path=str(OUT / 'age-3.png'))
    p.ctx.close()
    p = Phone(b, {**SAVE, 'level': 24, 'wins': 23})
    p.ev("() => __g.openScreen('duel')"); p.page.wait_for_timeout(500); p.page.click('[data-do="net"]'); p.page.wait_for_timeout(300); keys(p, '1990'); keys(p, ['ok']); p.page.wait_for_timeout(600)
    check(p.ev("() => !!document.querySelector('.du-page, [data-do=\"yes\"]')") and not there(p), 'a grown-up comes in')
    p.ctx.close()

    print('the settings, and every size and language')
    p = Phone(b, {**SAVE, 'age': {'g': 1, 'at': 1.8e12}})
    p.ev('() => __g.openSettings()'); p.page.wait_for_timeout(300)
    p.page.click('#s-age'); check(bool(p.page.wait_for_selector('#grown-t')), 'the row asks for a grown-up first')
    p.grown(right=False); check(not there(p) and not p.ev("!!document.querySelector('#grown-t')"), 'a wrong sum closes it, no question')
    p.page.click('#s-age'); p.back(); check(not p.ev("!!document.querySelector('.age-veil')"), 'the back key closes the sum')
    p.page.click('#s-age'); p.grown(); check(there(p), 'the right sum: the question again')
    p.page.click('.age-x'); p.page.wait_for_timeout(300); check(p.ev('() => __g.store.data.age.g') == 1, 'closed: what was known stays')
    p.page.click('#s-age'); p.grown(); keys(p, '1980'); keys(p, ['ok']); p.page.wait_for_timeout(400)
    check(p.ev('() => __g.store.data.age.g') == 3, 'a grown-up sets right what a child answered')
    p.ctx.close()
    p = Phone(b, {**SAVE, 'wins': 9, 'level': 10, 'age': {'g': 0, 'at': 1, 'n': 2}}, init=SHELL)
    p.ev(BREAK); p.page.wait_for_timeout(300)
    check(there(p) and not p.ev("!!document.querySelector('.age-x')"), 'closed twice before: the third time there is no cross')
    p.back(); check(there(p), 'and the back key does not send it away')
    p.ctx.close()
    for (w, h) in ((320, 568), (412, 860), (780, 360)):
        bad = []
        for lang in ('fr-CH', 'en-US', 'pt-PT', 'es-ES', 'de-CH', 'it-IT', 'ja-JP', 'ko-KR', 'zh-CN', 'zh-TW', 'ru-RU', 'uk-UA', 'pl-PL', 'tr-TR', 'nl-NL', 'hi-IN', 'id-ID', 'vi-VN', 'th-TH', 'ar-EG'):
            p = Phone(b, SAVE, w=w, h=h, lang=lang, init=SHELL)
            p.ev(BREAK); p.page.wait_for_timeout(350)
            m = p.ev("""() => { const x = document.querySelector('.age-box'), r = x.getBoundingClientRect(), all = [...x.querySelectorAll('h2, p, .age-year, .age-keys button, .age-x')].map((e) => e.getBoundingClientRect());
              return { over: x.scrollHeight - x.clientHeight, wide: x.scrollWidth - x.clientWidth, out: all.some((e) => e.left < r.left - 1 || e.right > r.right + 1 || e.top < r.top - 1 || e.bottom > r.bottom + 1), small: [...x.querySelectorAll('.age-keys button, .age-x')].some((e) => e.offsetHeight < 47), top: r.top < 0 || r.bottom > innerHeight }; }""")
            if m['over'] > 1 or m['wide'] > 1 or m['out'] or m['small'] or m['top']: bad.append((lang, m))
            if OUT and lang in ('fr-CH', 'ar-EG', 'de-CH'): p.page.screenshot(path=str(OUT / f'age-{w}-{lang[:2]}.png'))
            p.ctx.close()
        check(not bad, f'{w} x {h}: everything in its place in 20 languages {bad[:3]}')
    b.close()
done()
