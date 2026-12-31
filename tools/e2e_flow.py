"""3.0: the way through the game, from the first start on (Playwright). The clock of the page is moved by hand, so every
time below is exact, whatever else the machine is doing.  python3 tools/e2e_flow.py [--3d]"""
import json
import os
import sys

from playwright.sync_api import sync_playwright
from serve import game_url

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
URL = game_url()
passed, fails, errors = 0, [], []


def check(ok, label):
    global passed
    if ok:
        passed += 1
        print('  ok   ' + label)
    else:
        fails.append(label)
        print('  FAIL ' + label)


# Time stands still until __step(ms).
CLOCK = """(() => {
  let now = 0, id = 1, raf = [], timers = [];
  const D = Date, base = new D(2026, 11, 25, 9, 0, 0).getTime();
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(base + now); } static now() { return base + now; } };
  performance.now = () => now;
  window.requestAnimationFrame = (f) => { raf.push([id, f]); return id++; };
  window.cancelAnimationFrame = (k) => { raf = raf.filter((x) => x[0] !== k); };
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id, t: now + (ms || 0), f, a }); return id++; };
  window.setInterval = (f, ms = 0, ...a) => { timers.push({ id, t: now + ms, f, a, every: Math.max(1, ms) }); return id++; };
  window.clearTimeout = window.clearInterval = (k) => { timers = timers.filter((x) => x.id !== k); };
  window.__step = async (dt) => {
    for (const end = now + dt; now < end;) {
      const to = Math.min(end, now + 10);
      for (;;) {
        timers.sort((a, b) => a.t - b.t || a.id - b.id);
        const x = timers[0];
        if (!x || x.t > to) break;
        now = Math.max(now, x.t);
        if (x.every) x.t += x.every; else timers.shift();
        if (typeof x.f === 'function') x.f(...x.a);
        await null; await null; await null;
      }
      now = to;
      const q = raf; raf = [];
      for (const [, f] of q) f(now);
      await null; await null; await null;
    }
  };
})();"""

# An Android shell that writes down what the game asks for. `question`: Google's consent question is loaded and waits.
SHELL = """(() => {
  const note = (what) => window.__calls.push([what, window.__g && __g.play ? __g.play.kind + ' ' + __g.play.n : '', window.__g ? __g.store.data.wins : -1, performance.now()]);
  window.__calls = []; window.__question = true; let store = '';
  const later = (f) => setTimeout(f, 5);
  window.FletchNative = {
    startAds() { note('wake'); }, askConsent() { const q = window.__question; note(q ? 'question' : 'ask'); window.__question = false; later(() => __fletch.consentDone(q)); },
    showInterstitial() { note('ad'); later(() => __fletch.interstitialDone()); }, showRewarded() { note('video'); later(() => __fletch.rewardedDone(true)); }, rewardedReady() { return false; },
    haptic() {}, openUrl() {}, exitApp() {}, appVersion() { return 'test'; }, saveState(j) { store = j; }, loadState() { return window.__save || ''; },
    review() {}, adChoicesRequired() { return false; }, showAdChoices() {}, setTheme() {}, setSound() {}, share(t) { note('share'); window.__shared = t; },
  };
})();"""

# The next moment a touch on the board counts.
LISTENS = """() => { const v = __g.view, p = __g.play, n = performance.now();
  return !!p && !p.done && !__g.ui.modalOpen && n >= v.deaf && !(v.introT0 > n + 60) && !(v.slideT0 && n - v.slideT0 < 190); }"""

XY = """(id) => { const p = __g.play, a = p.board.get(id), w = p.level.w, c = a.cells[a.cells.length >> 1], r = document.getElementById('board').getBoundingClientRect();
  return [r.left + __g.view.sx((c % w) + 0.5), r.top + __g.view.sy(Math.floor(c / w) + 0.5)]; }"""

SEEN = {'lock': True, 'fog': True, 'bomb': True, 'zoom': True, 'blocked': True, 'peek': True, 'tap': True, 'review': 9, 'pic': True, 'picAsk': True}


class Player:
    def __init__(self, browser, save=None, shell=False, lang='en-US', size=(360, 640), **more):
        self.ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=1, has_touch=True, is_mobile=True, locale=lang, **more)
        self.page = self.ctx.new_page()
        self.page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        self.page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
        self.page.add_init_script(CLOCK + (SHELL if shell else ''))
        if save:
            self.page.add_init_script("if (!sessionStorage.once) { sessionStorage.once = 1; localStorage.setItem('fletch.save.v1', %s); }" % json.dumps(json.dumps(save)))
        self.ev = self.page.evaluate
        self.start()

    def start(self):
        self.page.goto(URL + '?ads=off&debug')
        self.step(50)

    def step(self, ms):
        self.ev('(ms) => __step(ms)', ms)

    def until(self, js, most=8000, by=10):
        """Moves the clock until `js` is true. The time it took, or None."""
        t = 0
        while not self.ev(js):
            if t >= most:
                return None
            self.step(by)
            t += by
        return t

    def touch(self, sel):
        b = self.page.query_selector(sel).bounding_box()
        self.page.touchscreen.tap(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)
        self.step(20)

    def press(self, sel):
        """A button of a dialog (its box still moves in real time, so no finger here)."""
        self.ev('(s) => document.querySelector(s).click()', sel)
        self.step(20)

    def clear(self):
        """Frees every arrow but the last one, then the last one with a finger. Leaves the clock at that touch."""
        self.ev("() => { const p = __g.play; let k = 999; while (p.board.remaining > 1 && k--) __g.tap(p.board.bestHint()); }")
        self.step(900)
        x, y = self.ev(XY, self.ev('() => __g.play.board.bestHint()'))
        self.page.touchscreen.tap(x, y)

    @property
    def board(self):
        return self.ev("() => (__g.ui.current === 'game' && __g.play ? __g.play.kind + ' ' + __g.play.n : __g.ui.current)")

    @property
    def dialog(self):
        return self.page.inner_text('#sheet') if self.ev('() => __g.ui.modalOpen') else ''

    def level(self, n, **more):
        """A player who stands at level `n` and has painted every picture that is open."""
        base = {'v': 1, 'level': n, 'born': 30, 'wins': n - 1, 'age': {'g': 3, 'at': 4e12}, 'stars': {'1': 3}, 'pics': {'1': 3}, 'seen': SEEN}
        base.update(more)
        self.ev('(s) => __g.setSave(s)', base)
        self.step(100)

    def close(self):
        self.ctx.close()


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if '--3d' in sys.argv else [])

        print('the first start')
        p = Player(browser)
        ev, page = p.ev, p.page
        # 4.0.2: a new player starts on level 1 (five arrows); the heart comes by itself after level 2
        check(p.board == 'level 1' and not p.dialog, 'a new player stands before level 1 at once, without a dialog')
        check(page.inner_text('#banner').strip() != '' and ev('() => __g.view.pointer && __g.view.hint >= 0'), 'one line of text, and a hand on a free arrow')
        check(ev('() => __g.play.total') <= 6, 'a small board to learn on: %d arrows' % ev('() => __g.play.total'))
        t = p.until(LISTENS)
        check(t is not None and t < 700, 'the board listens after %s ms' % (50 + (t or 0)))
        x, y = ev(XY, ev('() => __g.view.hint'))
        left = ev('() => __g.play.board.remaining')
        page.touchscreen.tap(x, y)
        p.step(400)
        check(ev('() => __g.play.board.remaining') == left - 1, 'the first touch frees an arrow')

        print('from board to board')
        gaps = []

        def level_done(n):
            """Level n is cleared: the next level comes by itself, its result stands in the top bar."""
            p.until(LISTENS)
            p.clear()
            seen = []
            t = 0
            while not (p.board == 'level %d' % (n + 1) and ev(LISTENS)) and t < 5000:
                p.step(10)
                t += 10
                if p.dialog:
                    seen.append(t)
            gaps.append(t)
            # 4.0.1: 1700 (was 1500): the win has a moment of its own now (stars and a word, 950 ms instead of 600)
            # 5.0: 2050: the player's toy jumps for joy under the stars (flow.ts STARS_MS 1300 instead of 950)
            check(not seen and t < 2050, 'level %d is done: no dialog, the next one can be played after %d ms' % (n, t))
            check(ev("() => document.querySelector('.hud-row').classList.contains('stripped')") and len(page.query_selector_all('#strip .st-stars i.on')) == 3 and ('Level %d' % n) in page.inner_text('#strip'), 'its stars and time are in the top bar')

        level_done(1)
        p.until(LISTENS)
        p.clear()
        t = p.until("() => __g.play.kind === 'picture'")
        check(p.board == 'picture 1' and not p.dialog, 'after level 2 the heart comes by itself, without a dialog')
        t2 = p.until(LISTENS)
        check(t + t2 < 2100, 'it can be played after %d ms' % (t + t2))  # (two times, each up to a step too long)
        check(not page.is_visible('#banner'), 'without the hand: the two levels have taught the rule')
        ev('() => __g.tap(__g.play.board.bestHint())')
        p.step(400)
        check(ev('() => __g.view.paint.tiles') > 0, 'its first arrow paints already')
        p.clear()
        t = p.until('() => __g.ui.modalOpen')
        check(t is not None and 'A heart!' in p.dialog and 'Level 3' in p.dialog, 'the finished picture has its dialog (%s ms)' % t)
        p.press('#sheet .mbtn.primary')
        check(p.board == 'level 3', 'then level 3')
        level_done(3)
        p.until(LISTENS)
        p.clear()
        t = p.until("() => __g.play.kind === 'picture'")
        check(p.board == 'picture 2' and not p.dialog, 'after level 4 the second picture comes by itself, without a dialog')
        t2 = p.until(LISTENS)
        check(t + t2 < 2100, 'it can be played after %d ms' % (t + t2))  # (two times, each up to a step too long)
        check(ev("() => !document.getElementById('b-skip').classList.contains('ghosted')"), 'a button leaves it for later')
        ev('() => __g.tap(__g.play.board.bestHint())')
        check(ev("() => document.getElementById('b-skip').classList.contains('ghosted')"), 'until its first arrow is out')

        print('the strip')
        p.level(12, pics={str(k): 3 for k in range(1, 6)})
        ev("() => __g.begin('level', 12, 0)")
        p.until(LISTENS)
        p.clear()
        p.until("() => __g.play.n === 13")
        p.until(LISTENS)
        row = ev("() => { const r = document.querySelector('.hud-row').getBoundingClientRect(), s = document.getElementById('strip').getBoundingClientRect(), v = __g.view; return [s.top >= r.top - 1, s.bottom <= r.bottom + 1, s.bottom <= v.sy(0)]; }")
        check(all(row), 'it stands in the place of the top bar, above the board')
        open_ = "() => __g.strip.open"
        p.step(2200)  # 4.0.1: the result stays 3.2 s (it was 5): the name of the level and the hearts are back sooner
        check(ev(open_), 'it is still there after two seconds')
        x, y = ev(XY, ev('() => __g.play.board.bestHint()'))
        left = ev('() => __g.play.board.remaining')
        page.touchscreen.tap(x, y)
        check(ev('() => __g.play.board.remaining') == left - 1, 'the board can be played under it')
        # 4.0.2: the first arrow of the new board takes the old result away (it was the second one)
        p.step(300)
        check(not ev(open_) and page.is_visible('#h-hearts'), 'and his first arrow brings the title and the hearts back')
        ev("() => __g.begin('level', 12, 0)")
        p.until(LISTENS)
        p.clear()
        p.until("() => __g.play.n === 13")
        p.until(LISTENS)
        p.step(3400)
        check(not ev(open_) and page.is_visible('#h-hearts'), 'left alone it goes by itself after three seconds')
        left = ev('() => __g.play.board.remaining') + 1  # (one arrow of this board is gone already)
        secs = ev('() => Date.now() - __g.play.start')
        p.touch('#b-pause')
        check(ev(open_) and 'Level 13' in page.inner_text('#strip'), 'the pause button opens it with the name and the time of this level')
        p.step(60000)
        check(ev(open_), 'it stays as long as the pause')
        x, y = ev(XY, ev('() => __g.play.board.bestHint()'))
        page.touchscreen.tap(x, y)
        now = ev('() => Date.now() - __g.play.start')
        check(not ev(open_) and now - secs < 200 and ev('() => __g.play.board.remaining') == left - 1, 'a touch on the paused board only goes on, no arrow leaves; the clock stood still (%d ms)' % (now - secs))
        page.touchscreen.tap(x, y)
        check(ev('() => __g.play.board.remaining') == left - 2, 'the next one plays again')
        p.touch('#b-pause')
        p.touch('#strip [data-do="resume"]')
        check(not ev(open_), 'its first button goes on too')
        p.touch('#b-pause')
        check(ev("() => [...document.querySelectorAll('#strip [data-do]')].map((e) => e.dataset.do).join()") == 'resume,settings,home', 'a pause has the settings and the way home')
        p.touch('#strip [data-do="settings"]')
        check(p.board == 'settings', 'the settings open')
        p.touch('#scr-settings [data-back]')
        p.until(LISTENS)
        check(p.board == 'level 13' and ev('() => __g.play.board.remaining') == left - 2, 'and lead back to the board as it was')
        ev("() => { __g.showHome(); __g.begin('level', 13, 0); }")
        p.until(LISTENS)
        check(ev('() => __g.play.board.remaining') == left - 2, 'a board that was left halfway goes on')
        ev("() => __g.restart()")
        p.until(LISTENS)
        check(ev('() => __g.play.board.remaining === __g.play.total && __g.store.data.runs.length === 0'), 'the button under the board starts it again')
        ev("() => __g.begin('level', 12, 0)")
        p.until(LISTENS)
        p.clear()
        p.until("() => __g.play.n === 13")
        p.until(LISTENS)
        p.touch('#strip [data-do="replay"]')
        check(p.board == 'level 12' and not ev(open_), 'play again')
        p.clear()
        p.until("() => __g.play.n === 13")
        p.until(LISTENS)
        ev('() => { __g.tap(__g.play.board.bestHint()); }')
        check(not ev(open_), 'who plays on sees the hearts again after his first arrow')
        ev("() => { __g.restart(); __g.begin('level', 12, 0); }")
        p.until(LISTENS)
        p.clear()
        p.until("() => __g.play.n === 13")
        p.until(LISTENS)
        ev('() => { window.__shared = ""; __g.native.share = (t) => { window.__shared = t; }; }')
        p.touch('#strip [data-do="share"]')
        # 5.0: first the film of the board that solves itself (show.ts); its button « challenge » sends the link
        p.until("() => !!document.querySelector('.show [data-b=\"0\"]')")
        ev("() => document.querySelector('.show [data-b=\"0\"]').click()")
        check('L12-' in ev('() => window.__shared'), 'challenge a friend: the link of that level')
        ev("() => document.querySelector('.show .show-x').click()")
        check(not ev("() => !!document.querySelector('.show')") and ev(open_), 'the film goes away, the result is still there')
        b = ev("() => { const b = __g.play.board; return b.arrows.find((a) => a && !b.canLeave(a.id)).id; }")
        ev('(id) => __g.tap(id)', b)
        check(not ev(open_), 'a lost heart takes it away at once')
        p.touch('#b-pause')
        p.touch('#strip [data-do="home"]')
        check(p.board == 'home', 'home')
        p.close()

        print('players with a save')
        old = {'v': 1, 'level': 37, 'wins': 36, 'hints': 5, 'stars': {str(k): 3 for k in range(1, 37)}, 'settings': {'theme': 'light'}, 'daily': {'done': {'300': 3}, 'streak': 4, 'best': 9, 'last': 300}}
        p = Player(browser, old)
        check(p.board == 'home', 'a save of 2.0 at level 37 goes home')
        d = p.ev('() => __g.store.data')
        check(d['level'] == 37 and d['wins'] == 36 and d['hints'] == 5 and len(d['stars']) == 36 and d['daily']['best'] == 9 and d['settings']['theme'] == 'light' and d['born'] == 0, 'and keeps everything')
        p.ev("() => { Object.assign(__g.store.data.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true }); __g.begin('level', 37, 0); }")
        p.until(LISTENS)
        p.clear()
        p.until('() => __g.play.n !== 37')
        check(p.board == 'level 38' and not p.dialog and p.page.query_selector('#strip [data-do="picture"]') is not None, 'the pictures are pointed at in the strip, once; the levels go on')
        p.close()
        p = Player(browser, {'v': 1, 'level': 1, 'born': 21})
        check(p.board == 'home', 'a save of 2.1 without a finished level goes home too')
        p.close()
        p = Player(browser)
        p.until(LISTENS)
        p.ev('() => __g.tap(__g.view.hint)')
        p.step(600)
        p.ev('() => __g.store.flush()')
        p.start()
        check(p.board == 'level 1' and p.ev('() => __g.play.total - __g.play.board.remaining') == 1, 'who leaves in the middle of the first board finds it as it was (%s, %s gone)' % (p.board, p.ev('() => __g.play ? __g.play.total - __g.play.board.remaining : -1')))
        p.close()

        print('consent and ads')
        p = Player(browser, shell=True)
        ev = p.ev
        road = []
        for _ in range(26):
            p.until(LISTENS)
            road.append(p.board)
            ev("() => { const p = __g.play; let k = 999; while (p.board.remaining && k--) __g.tap(p.board.bestHint()); }")
            for _ in range(900):
                p.step(20)
                if ev("() => !!document.querySelector('.age-box')"):  # 5.0: the year of birth, once, before anything of an advertisement; no advertisement right after it
                    for k in '1985': ev("(k) => document.querySelector(`.age-box [data-k='${k}']`).click()", k); p.step(40)
                    ev("() => { const b = document.querySelector('.age-box [data-k=ok]'); b && b.click(); }"); p.step(400)
                if p.dialog:
                    p.press('#sheet .mbtn.primary')
                if p.board != road[-1] and ev(LISTENS):
                    break
            ev('() => { __g.store.data.ads.lastAt -= 100000; }')  # slow players: the breaks are farther apart in time
        calls = [c for c in ev('() => __calls') if c[0] != 'share']
        print('       ' + ', '.join(road))
        print('       ' + ', '.join('%s after %s' % (c[0], c[1]) for c in calls if c[0] != 'ask'))
        first = lambda what: next((c for c in calls if c[0] == what), None)
        q, ad, wake = first('question'), first('ad'), first('wake')
        check(wake and wake[2] >= 5, 'the ads wake up after level 5, in silence')
        check(q and q[2] >= 6 and q[1].startswith('level'), "Google's question comes after level 6 at the earliest: %s" % q)
        check(ad and ad[2] >= 8 and ad[1].startswith('level'), 'the first ad after level 8 at the earliest: %s' % ad)
        check(calls.index(wake) < calls.index(q) < calls.index(ad), 'no ad is asked for before the question is answered')
        after = {road[i]: road[i + 1] for i in range(len(road) - 1)}
        check(all(c[1].startswith('level') and after.get(c[1], 'level').startswith('level') for c in calls if c[0] in ('ad', 'question')), 'never before or after a picture')
        ads = [c for c in calls if c[0] == 'ad']
        check(all(b[2] - a[2] >= 3 for a, b in zip(ads, ads[1:])), 'at least three levels between two ads (%s)' % [c[2] for c in ads])
        check(not any(c[0] == 'question' for c in calls[calls.index(q) + 1:]), 'the question comes once')
        p.close()
        p = Player(browser, {'v': 1, 'level': 40, 'born': 21, 'wins': 39, 'age': {'g': 3, 'at': 4e12}, 'stars': {'1': 3}, 'pics': {'1': 3}, 'seen': SEEN, 'ads': {'lastAt': 0, 'since': 9}}, shell=True)
        p.ev("() => __g.begin('level', 40, 0)")
        p.until(LISTENS)
        p.clear()
        p.until("() => __g.play.n === 41")
        calls = [c[0] for c in p.ev('() => __calls')]
        check(calls.count('question') == 1 and 'ad' not in calls, 'the question and an ad never come in the same break')
        p.close()

        print('one dialog says everything')
        p = Player(browser)
        p.level(20, wins=19, stars={str(k): 3 for k in range(1, 20)}, pics={str(k): 3 for k in range(1, 8)}, hints=2)
        p.ev("() => { window.__n = 0; const m = __g.ui.modal.bind(__g.ui); __g.ui.modal = (o) => { __n++; m(o); }; __g.begin('level', 20, 0); }")
        p.until(LISTENS)
        p.clear()
        p.until('() => __g.ui.modalOpen')
        p.step(1500)
        d = p.dialog
        check(p.page.is_visible('.chest-stage') and p.page.is_visible('.pic-shadow') and 'Meadow complete' in d and 'hidden picture' in d and 'Reveal it' in d and 'Next level' in d, 'the end of a world: chest and new picture in one')
        b = p.ev("() => { const b = document.querySelector('#sheet .mbtn.primary').getBoundingClientRect(); return b.bottom <= innerHeight; }")
        check(b, 'its main button is in sight on a small phone')
        p.press('#sheet .mbtn.primary')
        p.step(300)
        check(p.board == 'picture 8' and p.ev('() => __n') == 1, '"Reveal it" goes straight to the picture')
        p.level(10, wins=9, stars={}, pics={str(k): 3 for k in range(1, 5)})
        p.ev("() => { __n = 0; __g.begin('level', 10, 0); }")
        p.until(LISTENS)
        p.clear()
        p.until('() => __g.ui.modalOpen')
        check('10 levels' in p.dialog, 'a trophy is a real event: ' + p.dialog.replace('\n', ' | ')[:90])
        p.close()

        print('calm')
        p = Player(browser, reduced_motion='reduce')
        ev = p.ev
        p.level(3)
        ev("() => __g.begin('level', 3, 0)")
        p.until(LISTENS)
        p.clear()
        t = p.until("() => __g.play.n === 4")
        check(ev('() => __g.view.slideT0') == 0 and ev(LISTENS), 'the next board is simply there (%d ms)' % t)
        check(t < 1500 and ev(open_) and 'Level 3' in p.page.inner_text('#strip') and len(p.page.query_selector_all('#strip .ibtn')) == 3, 'with the same information')
        ev('() => __g.tap(__g.play.board.bestHint())')
        p.step(60)
        check(ev('() => __g.view.exits.length === 1 && __g.view.dips.length === 0'), 'arrows leave without rising')
        p.close()

        print('right to left')
        p = Player(browser, lang='ar')
        p.level(5, pics={'1': 3, '2': 3})
        p.ev("() => __g.begin('level', 5, 0)")
        p.until(LISTENS)
        p.clear()
        p.until("() => __g.play.n === 6")
        p.step(30)
        order = p.ev("() => [...document.querySelectorAll('#strip .st-res, #strip .ibtn')].map((e) => e.getBoundingClientRect().left)")
        check(order == sorted(order, reverse=True), 'the strip reads from right to left')
        p.close()

        print('lift-off')
        p = Player(browser)
        ev = p.ev
        p.level(12)
        ev("() => __g.begin('level', 12, 0)")
        p.until(LISTENS)
        ev('() => { const b = __g.play.board; for (let i = 0; i < 6; i++) __g.tap(b.bestHint()); }')
        late = ev('() => __g.view.exits.every((e) => e.dur === Math.min(620, 230 + e.total * 17))')
        check(late and ev('() => __g.play.total - __g.play.board.remaining') == 6, 'six quick touches free six arrows; the flight takes no longer than before')
        p.step(700)
        check(ev('() => __g.view.exits.length') == 0, 'and they are gone')
        p.close()
        browser.close()

    check(not errors, 'no console error: ' + '; '.join(errors[:3]))
    print(f'{passed} passed, {len(fails)} failed')
    for f in fails:
        print('FAILED: ' + f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
