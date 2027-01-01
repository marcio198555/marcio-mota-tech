"""A rewarded video ends after the board was left (a link, a notification or a shortcut opened another page meanwhile):
the hints are given and none is spent on the board out of sight; the page shown now stays whole."""
import sys
from playwright.sync_api import sync_playwright
from serve import game_url
import os

FAKE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'e2e_native.py'), encoding='utf8').read().split('FAKE = """')[1].split('"""')[0]
# the video stays on the screen until the test ends it
HOLD = FAKE.replace("window.__open = 'daily';", "window.__open = '';") + "\nwindow.FletchNative.showRewarded = () => {};"
bad = []


def check(ok, what):
    print(('  ok   ' if ok else '  FAIL ') + what, flush=True)
    if not ok:
        bad.append(what)


WORDS = "() => [...document.querySelectorAll('.screen')].filter((e) => e.offsetParent !== null && getComputedStyle(e).opacity !== '0').map((e) => e.innerText.trim().length).reduce((a, b) => a + b, 0)"
with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader'])
    for where in ('gold', 'fans', 'daily', 'home'):
        c = br.new_context(viewport={'width': 412, 'height': 915}, has_touch=True, is_mobile=True, locale='ar')
        c.add_init_script(HOLD)
        g = c.new_page()
        errors = []
        g.on('pageerror', lambda e: errors.append(str(e)[:200]))
        g.goto(game_url() + '?debug&nolite')
        g.wait_for_function('window.__g && __g.ui && __g.ui.current', timeout=90000)
        g.evaluate("() => { __g.setSave({ level: 20, born: 30, hints: 0, settings: { lang: 'ar', style: 'family' } }); __g.begin('level', 20, 0); }")
        g.wait_for_timeout(1500)
        g.evaluate("() => { __g.play.freeHint = false; __g.hint(); }")
        g.wait_for_selector('#sheet .mbtn.primary', timeout=20000)
        g.evaluate("() => document.querySelector('#sheet .mbtn.primary').click()")
        g.wait_for_timeout(4000)  # the curtain closes, the video is on
        g.evaluate("(w) => window.fletchOpen(w)", where)
        g.wait_for_timeout(2000)
        g.evaluate("() => window.__fletch.rewardedDone(true)")
        g.wait_for_timeout(5000)
        s = g.evaluate("() => [__g.store.data.hints, __g.ui.current]")
        words = g.evaluate(WORDS)
        check(s[0] == 2 and s[1] != 'game', f'{where}: the hints are given, none spent, the page stays {s}')
        check(words > 0, f'{where}: the page has its words ({words})')
        check(not errors, f'{where}: no errors {errors[:2]}')
        c.close()
    br.close()
print(f'{len(bad)} failed')
sys.exit(1 if bad else 0)
