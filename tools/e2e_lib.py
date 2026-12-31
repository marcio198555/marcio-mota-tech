"""What the 5.0 tests share (e2e_fans, e2e_duel, e2e_isle): the checks, a phone-sized page with a save put into it
before the game starts, and real touches on a board."""
import json, sys
from serve import game_url

fails = []
errors = []
passed = 0


def check(cond, label):
    global passed
    if cond:
        passed += 1
        print('  ok   ' + label, flush=True)
    else:
        fails.append(label)
        print('  FAIL ' + label, flush=True)
    return bool(cond)


def done():
    check(not errors, 'no console error' + ('' if not errors else ': ' + json.dumps(errors[:5], ensure_ascii=False)))
    print(f'\n{passed} passed, {len(fails)} failed')
    for f in fails:
        print('  - ' + f)
    sys.exit(1 if fails else 0)


class Phone:
    """One phone with one save. `save`: what is kept when the game starts (settings and seen are merged by the game)."""

    def __init__(self, browser, save=None, w=390, h=844, lang='fr-CH', query='?debug&ads=off', init=None):
        self.ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True, locale=lang)
        if init:
            self.ctx.add_init_script(init)
        self.page = self.ctx.new_page()
        self.page.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' else None)
        self.page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)[:300]))
        self.url = game_url() + query
        self.page.goto(self.url)
        self.page.wait_for_function('window.__g', timeout=60000)
        data = {'v': 1, 'level': 64, 'wins': 63, 'born': 40, 'seen': {'pic': True, 'picAsk': True}, 'settings': {'style': 'family', 'view': '2d'}}
        data.update(save or {})
        # (the running page must not write over it on its way out)
        self.page.evaluate("s => { __g.store.flush = () => {}; __g.store.save = () => {}; localStorage.setItem('fletch.save.v1', s); }", json.dumps(data))
        self.reload()

    def reload(self):
        self.page.reload()
        self.page.wait_for_function('window.__g', timeout=60000)
        self.page.wait_for_timeout(700)

    def ev(self, js, arg=None):
        return self.page.evaluate(js, arg)

    def wait(self, ms):
        self.page.wait_for_timeout(ms)

    def until(self, js, label=None, timeout=20000):
        """Waits for a condition; with a label it is a check of its own."""
        try:
            self.page.wait_for_function(js, timeout=timeout)
            ok = True
        except Exception:
            ok = False
        return check(ok, label) if label else ok

    def tap(self, selector):
        """A real touch on the middle of an element (scrolled into view first)."""
        el = self.page.locator(selector).first
        el.wait_for(state='visible', timeout=20000)
        try:
            el.scroll_into_view_if_needed(timeout=3000)  # (waits until the element stands still)
        except Exception:
            el.evaluate('e => e.scrollIntoViewIfNeeded()')  # (a button that pulses never does: it is touched where it is)
        b = el.bounding_box()
        self.page.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)

    def grown(self, right=True):
        """Answers the sum that only a grown-up is meant to know."""
        self.page.wait_for_selector('#grown-t', timeout=20000)
        a, b = self.ev("document.querySelector('#grown-t').dataset.sum").split()
        for k in str(int(a) * int(b) + (0 if right else 1)):
            self.page.click(f'.grown [data-k="{k}"]')
        self.page.click('.grown [data-k="ok"]')
        self.wait(300)

    def back(self):
        self.page.keyboard.press('Escape')
        self.wait(350)

    def close(self):
        self.ctx.close()
