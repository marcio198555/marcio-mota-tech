"""End-to-end test of the hidden pictures of Fletch 2.1: the first minute of a new player, the unlocking,
the painting, the win, the album, friends' pictures, sharing, the home screen that grows, calm mode, the
light theme, old saves, and the layout of every new screen in six languages on four screen sizes.
Exit code 1 on any failure.

Usage: python3 tools/e2e_pictures.py   (build first: cd game && npm run build)
"""
import sys
import base64, json, os, struct, sys, time
from playwright.sync_api import sync_playwright
from qa import OVERFLOW

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html') + '?debug&ads=off&toys=off'  # 3.0: the finale without clay toys; tools/e2e_toys.py tests the one with them
LANGS = ['en', 'fr', 'pt', 'es', 'de', 'it']
SIZES = [(320, 568), (360, 640), (412, 915), (844, 390)]
fails = []
errors = []
passed = 0


def check(cond, label):
    global passed
    if cond:
        passed += 1
        print('  ok   ' + label)
    else:
        fails.append(label)
        print('  FAIL ' + label)


# Counts the frames asked for, so that a loop that never stops shows up.
INIT = """window.__raf = 0; (() => { const r = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => { window.__raf++; return r(f); }; })();"""

SPY = """(() => { window.__shared = []; window.__cards = []; window.__review = 0; window.__ads = 0;
  __g.native.share = (t) => { __shared.push(t); };
  __g.native.shareImage = (u, t) => { __cards.push([u, t]); };
  __g.native.review = () => { __review++; };
  __g.native.interstitial = () => { __ads++; return Promise.resolve(); };
  __g.winterForce = false; })()"""

SEEN = {'lock': True, 'fog': True, 'bomb': True, 'zoom': True, 'blocked': True, 'peek': True, 'tap': True, 'review': 9, 'pic': True, 'picAsk': True}

# Colour of the middle (or of the corner) of a cell on the board canvas.
PIXEL = """([c, at]) => { const g = __g, p = g.view.paint.pic, top = document.getElementById('board'), d = top.width / top.clientWidth;
  const x = Math.round(g.view.sx((c % p.w) + at) * d), y = Math.round(g.view.sy(Math.floor(c / p.w) + at) * d);
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const k = cv.getContext('2d');
  for (const id of ['under', 'clay', 'board']) { const e = document.getElementById(id), q = e.width / top.width; k.drawImage(e, x * q, y * q, q, q, 0, 0, 1, 1); }
  return '#' + [...k.getImageData(0, 0, 1, 1).data].slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase(); }"""

def near(a, b, tol=46):
    """Two colours that look the same (tiles and arrows have light and shade now)."""
    pa, pb = ([int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in (a, b))
    return max(abs(x - y) for x, y in zip(pa, pb)) <= tol


XY = """([id, head]) => { const p = __g.play; const a = p.board.get(id); const w = p.level.w;
  const c = head ? a.cells[a.cells.length - 1] : a.cells[a.cells.length >> 1];
  const r = document.getElementById('board').getBoundingClientRect();
  return [r.left + __g.view.sx((c % w) + 0.5), r.top + __g.view.sy(Math.floor(c / w) + 0.5)]; }"""

VISIBLE = """(sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }"""

# 5.0: the family's home: Blitz moved behind the tile of the fan modes (a-fans); the duel and the island are new.
HOME = ['a-play', 'a-duel', 'a-daily', 'a-pictures', 'a-fans', 'a-levels', 'a-isle', 'a-missions', 'a-trophies', 'a-stats']


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--allow-file-access-from-files'] + (['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] if '--3d' in sys.argv else []))  # the page reads its own pictures back, as it can online

        def context(w=412, h=915, lang='en-US', **more):
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=lang, **more)
            page = ctx.new_page()
            page.add_init_script(INIT)
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            page.on('request', lambda r: errors.append('REQUEST ' + r.url) if not r.url.startswith(('file:', 'data:', 'blob:')) else None)
            return ctx, page

        def tools(page):
            ev = page.evaluate

            def load(save=None):
                """The game with a stored save (or as a new player)."""
                page.goto(URL)
                page.wait_for_timeout(150)
                ev("__g.store.flush = () => {}; __g.store.save = () => {}")  # the running game must not write over it
                if save is None:
                    ev("localStorage.clear()")
                else:
                    ev("s => localStorage.setItem('fletch.save.v1', s)", json.dumps(save))
                page.goto(URL)
                page.wait_for_timeout(350)
                ev(SPY)

            def dialog(timeout=6500):
                page.wait_for_selector('#modal:not(.hidden) #sheet h2', timeout=timeout)
                page.wait_for_timeout(120)
                return page.inner_text('#sheet')

            def clear():
                """Plays the board to the end without a mistake."""
                ev("(() => { const p = __g.play; let g = 999; while (p.board.remaining && g--) __g.tap(p.board.bestHint()); })()")

            return ev, load, dialog, clear

        shown = lambda page: [i for i in HOME if page.evaluate(VISIBLE, '#' + i)]
        button = lambda page, text: page.click('#sheet .mbtn:has-text("%s")' % text)

        # ---- the first minute ------------------------------------------------------------------
        print('first minute of a new player')
        ctx, page = context()
        ev, load, dialog, clear = tools(page)
        page.goto(URL)
        page.wait_for_function("window.__g && __g.play")
        ms = ev("new Promise((ok) => { const look = () => { const e = performance.getEntriesByName('first-contentful-paint')[0]; e ? ok(e.startTime) : setTimeout(look, 20); }; look(); })")  # of the page itself: a busy machine does not count
        # 4.0.2: a new player starts on level 1 (five arrows); the heart waits in the album and comes by itself after level 2
        check(ev("__g.play.kind === 'level' && __g.play.n === 1 && __g.ui.current === 'game'") and ms < 1500, 'first launch: level 1 is on screen at once (%d ms)' % ms)
        ev(SPY)
        check(not page.is_visible('#modal') and page.inner_text('#banner').strip() != '', 'the guide is a line of text, no dialog')
        check(ev("__g.view.pointer") is True, 'a hand shows where to tap')
        page.wait_for_timeout(400)  # a board that has just appeared does not listen for a moment
        for _ in range(2):
            x, y = ev(XY, [ev("__g.play.board.bestHint()"), True])
            page.touchscreen.tap(x, y)
            page.wait_for_timeout(120)
        check(ev("__g.play.total - __g.play.board.remaining") == 2 and not ev("__g.view.pointer"), 'two touches free two arrows, then the hand goes away')
        page.keyboard.press('Escape')
        page.wait_for_timeout(250)
        check(shown(page) == ['a-play', 'a-daily', 'a-pictures'] and ev(VISIBLE, '#a-pictures .h5-dot'), 'home of a beginner: play, daily challenge, pictures with a gold dot')
        check(not ev(VISIBLE, '.ribbon') and page.is_hidden('#snow, .snow'), 'no ribbon and no snow yet')
        page.click('#a-pictures')
        page.wait_for_timeout(250)
        page.click('.al-next')
        page.wait_for_timeout(450)
        check(ev("__g.play.kind") == 'picture' and ev("__g.play.n") == 1 and ev("__g.play.board.remaining === __g.play.total") and not page.is_visible('#modal'), 'the heart opens from the album, without any explanation')
        check(page.inner_text('#h-name').strip() == 'Mystery picture' and not page.is_visible('#h-diff'), 'its title says that it is a picture, a mystery one (%s)' % page.inner_text('#h-name').strip())
        page.wait_for_timeout(400)
        x, y = ev(XY, [ev("__g.play.board.bestHint()"), True])
        page.touchscreen.tap(x, y)
        page.wait_for_timeout(300)
        check(ev("__g.view.paint.tiles") > 0, 'its first arrow has painted already')
        clear()
        txt = dialog()
        check('A heart!' in txt and 'Level 1' in txt, 'the finished picture has its dialog, and level 1 comes next')
        button(page, 'Level 1')
        page.wait_for_timeout(300)
        check(ev("__g.play.kind === 'level' && __g.play.n === 1 && __g.play.total - __g.play.board.remaining === 2"), 'level 1 goes on where he had left it')
        for n in (1, 2, 3):
            check(ev("__g.play.kind === 'level' && __g.play.n") == n and not page.is_visible('#modal'), 'level %d' % n)
            clear()
            page.wait_for_function("__g.play.n !== %d" % n, timeout=6000)
        clear()
        page.wait_for_function("__g.play.kind === 'picture'", timeout=6000)
        check(ev("__g.play.n") == 2 and not page.is_visible('#modal') and not ev("document.getElementById('b-skip').classList.contains('ghosted')"), 'after level 4 the second picture comes by itself, with a button to leave it for later')
        page.click('#b-skip')
        page.wait_for_timeout(500)
        check(ev("__g.play.kind === 'level' && __g.play.n") == 5 and ev("document.getElementById('b-skip').classList.contains('ghosted')"), 'and that button goes on with level 5')
        ctx.close()

        # ---- a beginner of 2.1 ----------------------------------------------------------------------
        print('a beginner of 2.1')
        ctx, page = context()
        ev, load, dialog, clear = tools(page)
        load({'v': 1, 'level': 2, 'born': 21, 'stars': {'1': 3}, 'wins': 1})
        check(ev("__g.ui.current") == 'home' and ev("__g.store.data.level") == 2, 'a save goes home, never back to the start')
        ev("__g.begin('level', 2, 0)")
        clear()
        page.wait_for_function("__g.play.kind === 'picture'", timeout=6000)
        check(ev("__g.play.n") == 1 and not page.is_visible('#modal'), 'the heart comes after the next level, without a word')
        page.click('#b-skip')
        page.wait_for_timeout(400)
        check(ev("__g.play.kind === 'level' && __g.play.n === 3"), '"Later" goes on with level 3')
        clear()
        page.wait_for_function("__g.play.n === 4", timeout=6000)
        check(page.query_selector('#strip [data-do="picture"]') is None, 'nothing insists after the next level')
        page.keyboard.press('Escape')
        page.wait_for_timeout(200)
        page.click('#a-pictures')
        page.wait_for_timeout(300)
        check(ev("__g.ui.current") == 'album', 'the pictures card opens the album')
        page.click('.al-next')
        page.wait_for_timeout(500)
        check(ev("__g.play.n === 1 && __g.play.kind === 'picture'") and not page.is_visible('#modal'), 'the first picture starts at once: its first arrow explains it')

        # ---- painting ----------------------------------------------------------------------------------
        print('painting')
        info = ev("""(() => { const p = __g.view.paint.pic; return { cells: Array.from(p.cells), colors: p.colors, w: p.w, share: __g.view.paint.share, tile: __g.view.theme.tile, ink: __g.view.theme.ink }; })()""")
        inked = [i for i, c in enumerate(info['cells']) if c]
        page.wait_for_timeout(500)
        corner = {ev(PIXEL, [c, 0.24]) for c in inked[::9]}
        check(info['share'] == 0 and all(near(c, info['tile']) for c in corner), 'at the start every tile is grey: %s' % sorted(corner))
        check(ev("__g.view.paint.tiles") == 0, 'nothing is painted yet')
        first = ev("(() => { const a = __g.play.board.get(__g.play.board.bestHint()); return { id: a.id, cells: a.cells }; })()")
        check(near(ev(PIXEL, [first['cells'][0], 0.5]), info['ink']), 'arrows are ivory')
        blocked = ev("(() => { const b = __g.play.board; for (const a of b.arrows) if (a && !b.canLeave(a.id)) return a.id; })()")
        ev("id => __g.tap(id)", blocked)
        page.wait_for_timeout(500)
        check(ev("__g.play.hearts") == 2 and ev("__g.view.paint.share") == 0, 'a blocked arrow costs a heart and paints nothing')
        x, y = ev(XY, [first['id'], True])
        page.touchscreen.tap(x, y)
        page.wait_for_timeout(1100)
        good = [near(ev(PIXEL, [c, 0.5]), info['colors'][info['cells'][c] - 1]) for c in first['cells']]
        check(all(good) and ev("__g.view.paint.tiles") == len(first['cells']), 'the arrow leaves its %d tiles painted in the right colours' % len(good))
        rest = [c for c in inked if c not in first['cells']]
        check(all(not near(ev(PIXEL, [c, 0.24]), info['colors'][info['cells'][c] - 1], 60) for c in rest[::3]), 'and no other tile')  # the shadow of an arrow may darken a grey tile
        page.wait_for_timeout(400)
        n0 = ev("__raf")
        page.wait_for_timeout(500)
        n1 = ev("__raf") - n0
        check(n1 <= 40, 'the board rests between two moves (%d frames)' % n1)  # the backdrop alone moves
        ev("(() => { const p = __g.play; while (__g.view.paint.share < 0.5) __g.tap(p.board.bestHint()); })()")
        page.wait_for_timeout(200)
        share = ev("__g.view.paint.share")
        check(0.5 <= share < 0.62 and ev("__g.play.board.remaining") > 0, 'half painted (%.2f)' % share)
        ev("__g.hint()")
        page.wait_for_timeout(150)
        check(ev("(() => { const v = __g.view, id = v.hint ?? v.hintId; return id >= 0 && __g.play.board.canLeave(id); })()"), 'a hint shows an arrow that can leave')
        left = ev("__g.view.paint.share")
        ev("__g.showHome()")
        page.wait_for_timeout(200)
        ev("__g.begin('picture', 1, 0)")
        page.wait_for_timeout(200)
        check(abs(ev("__g.view.paint.share") - left) < 0.001 and ev("__g.play.hearts") == 2, 'left halfway, it goes on where it was, with its hearts')
        page.click('#b-restart')
        page.wait_for_timeout(200)
        check(page.is_visible('#modal') and '%' in page.inner_text('#sheet'), 'starting over asks first')
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(150)
        check(abs(ev("__g.view.paint.share") - left) < 0.001 and not page.is_visible('#modal'), 'and "keep playing" changes nothing')
        ev("__g.restart()")
        page.wait_for_timeout(200)
        check(ev("__g.view.paint.share") == 0 and ev("__g.play.hearts") == 3, 'restart: grey again')

        # ---- the win ---------------------------------------------------------------------------------------
        print('the win')
        ev("Object.assign(__g.store.data, { hints: 3 }); __g.store.data.seen.review = 9; __g.store.data.ads = { lastAt: 0, since: 0 }")
        wins = ev("__g.store.data.wins")
        levels = ev("__g.store.data.stats.levels")
        ev("__g.solve(1)")
        page.wait_for_function("__g.view.paint.closing", timeout=3000)
        check(ev("__g.store.data.pics['1']") == 3 and not page.is_visible('#modal'), 'the picture is saved before the finale is over')
        page.wait_for_timeout(900)
        want = [info['colors'][info['cells'][c] - 1].upper() for c in inked[::7]]
        seen = [False] * len(want)  # a light sweeps over the picture: each point must show its colour at some moment
        for _ in range(12):
            seen = [ok or near(ev(PIXEL, [c, 0.5]), w, 70) for ok, c, w in zip(seen, inked[::7], want)]
            if all(seen):
                break
            page.wait_for_timeout(50)
        check(sum(seen) >= len(want) * 0.9, 'the whole picture is there (%d of %d points)' % (sum(seen), len(want)))
        txt = dialog()
        check('A heart!' in txt and 'Page 1' in txt and '1/6' in txt, 'the dialog names the picture: ' + txt.replace('\n', ' | ')[:90])
        full = [ev(PIXEL, [c, 0.5]) for c in inked[::7]]
        check(page.is_visible('#sheet canvas[data-pic="1"]'), 'and shows it')
        labels = [b.inner_text().strip() for b in page.query_selector_all('#sheet .mbtn')]
        check(labels[0].startswith('Level') and 'Challenge a friend' in labels and 'Album' in labels, 'no picture waits: next is the level (%s)' % labels)
        d = ev("__g.store.data")
        check(d['wins'] == wins and d['stats']['levels'] == levels and d['ads']['since'] == 1, 'it counts for the ad breaks like a level, and for nothing else')
        check(d['picBest'].get('1', 0) >= 1 and page.is_visible('#sheet img.cs[src$="/trophy.webp"]'), 'time kept, first trophy won')  # 5.0: a sign of clay for the emoji
        ev("__cards.length = 0")
        button(page, 'Challenge')
        page.wait_for_timeout(400)
        cards = ev("__cards")
        check(len(cards) == 1 and page.is_visible('#modal'), 'sharing keeps the dialog open')
        png = base64.b64decode(cards[0][0].split(',')[1])
        check(struct.unpack('>II', png[16:24]) == (1080, 1350) and len(png) < 900000, 'the card is a 1080x1350 picture of %d kB' % (len(png) // 1024))
        check('https://marcio198555.github.io/play/?c=P1-3-' in cards[0][1], 'with a link to the same picture: ' + cards[0][1].replace('\n', ' '))
        button(page, 'Level')
        page.wait_for_timeout(300)
        check(ev("__g.play.kind === 'level' && __g.play.n === __g.store.data.level"), 'then the levels go on')

        # ---- a new one with the levels, next picture, the ad break -------------------------------------------
        print('new pictures come with the levels')
        load({'v': 1, 'level': 11, 'born': 21, 'stars': {str(k): 3 for k in range(1, 11)}, 'wins': 10, 'pics': {'1': 3, '2': 2, '4': 3}, 'seen': SEEN})
        ev("__g.store.data.stars = { 1: 3 }; __g.begin('level', 11, 0)")
        clear()
        page.wait_for_function("__g.play.n === 12", timeout=6000)
        page.wait_for_timeout(250)
        check('hidden picture' in page.inner_text('#h-note').lower() and page.is_visible('#strip [data-do="picture"]'), 'who left a picture out is only pointed at the new one, in the top bar')
        ev("__g.store.data.ads = { lastAt: 0, since: 3 }; window.__ads = 0")
        page.click('#strip [data-do="picture"]')
        page.wait_for_timeout(400)
        check(ev("__g.play.kind") == 'picture' and ev("__g.play.n") == 3 and ev("__ads") == 0, 'its button starts the first picture that waits, and never an ad before a picture')
        ev("__g.solve(1)")
        txt = dialog()
        check('Next picture' in txt, 'picture 5 still waits: "Next picture"')
        ev("__g.store.data.ads = { lastAt: 0, since: 9 }")
        button(page, 'Next picture')
        page.wait_for_timeout(300)
        check(ev("__g.play.kind") == 'picture' and ev("__g.play.n") == 5 and ev("__ads") == 0, 'never an ad right after a picture')

        # ---- tap to go on, leaving -----------------------------------------------------------------------------
        print('during the finale')
        ev("__g.solve(1)")
        page.wait_for_function("__g.view.paint.closing", timeout=3000)
        page.wait_for_function("!!__g.pics.hurry", timeout=4000)
        t0 = time.time()
        page.touchscreen.tap(206, 460)
        dialog()
        check(time.time() - t0 < 0.75, 'a tap on the finished picture goes straight to the dialog')
        ev("__g.picture(2); __g.solve(1)")
        page.wait_for_function("__g.view.paint.closing", timeout=3000)
        page.wait_for_timeout(1050)
        page.keyboard.press('Escape')
        page.wait_for_timeout(200)
        check(ev("__g.ui.current") == 'home' and ev("__g.store.data.pics['2']") == 3, 'leaving during the finale keeps the win')
        page.touchscreen.tap(206, 200)
        page.wait_for_timeout(2300)
        check(ev("__g.ui.current") == 'home' and not page.is_visible('#modal'), 'and no late dialog comes over the home screen')

        # ---- mistakes, hearts, zen --------------------------------------------------------------------------------
        print('mistakes')
        ev("__g.picture(1)")
        page.wait_for_timeout(200)
        ev("(() => { const b = __g.play.board; for (let k = 0; k < 3; k++) for (const a of b.arrows) if (a && !b.canLeave(a.id)) { __g.tap(a.id); break; } })()")
        txt = dialog()
        check('heart' in txt.lower() or 'again' in txt.lower(), 'three mistakes: out of hearts, as on a level')
        ev("__g.ui.closeModal(false); __g.restart()")
        page.wait_for_timeout(150)
        ev("(() => { const b = __g.play.board; for (const a of b.arrows) if (a && !b.canLeave(a.id)) { __g.tap(a.id); break; } })()")
        ev("__g.solve(1)")
        dialog()
        check(ev("__g.store.data.pics['1']") == 3 and ev("document.querySelectorAll('#sheet .stars i.on').length") == 2, 'one mistake: two stars, the best result stays')
        ev("__g.ui.closeModal(false)")

        # ---- the rating request -------------------------------------------------------------------------------------
        print('rating request')
        load({'v': 1, 'level': 20, 'born': 21, 'wins': 19, 'stars': {'1': 3}, 'pics': {'1': 3}, 'seen': dict(SEEN, review=0)})

        def paint(id, slip=False):
            ev("id => __g.picture(id)", id)
            if slip:
                ev("(() => { const b = __g.play.board; for (const a of b.arrows) if (a && !b.canLeave(a.id)) { __g.tap(a.id); break; } })()")
            ev("__g.solve(1)")
            dialog()
            page.wait_for_timeout(1700)

        paint(2)
        check(ev("__review") == 0, 'not after the second picture')
        paint(3, True)
        check(ev("__review") == 0, 'not after a picture with a mistake')
        paint(4)
        check(ev("__review") == 1 and ev("__g.store.data.seen.review") == 1, 'once, after a picture without a mistake')
        paint(5)
        check(ev("__review") == 1, 'not again with the next one')
        ev("__g.store.data.pics = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 7: 3, 8: 3, 9: 3, 10: 3 }")
        paint(11)
        check(ev("__review") == 2 and ev("__g.store.data.seen.review") == 2, 'a second time after the tenth')
        paint(12)
        check(ev("__review") == 2, 'never a third time')

        # ---- a finished page ------------------------------------------------------------------------------------------------
        print('a finished page')
        five = {str(k): 3 for k in range(1, 6)}
        load({'v': 1, 'level': 20, 'born': 21, 'hints': 4, 'wins': 19, 'stars': {'1': 3}, 'pics': five, 'seen': SEEN})
        ev("__g.picture(6); __g.solve(1)")
        txt = dialog()
        check('A rocket!' in txt and 'Page complete' in txt and len(page.query_selector_all('#sheet .pic-strip canvas')) == 6, 'the sixth picture: its dialog also celebrates the page, with all six')
        check(ev("__g.store.data.hints") == 7 and ev("__g.store.data.picPages['0']") is True and '+3' in txt, 'three hints')
        ev("__g.picture(6); __g.solve(1)")
        txt = dialog()
        check('A rocket!' in txt and 'Page complete' not in txt and '6/6' in txt and ev("__g.store.data.hints") == 7, 'the celebration comes only once: ' + ' / '.join(txt.split('\n')[:3]))
        ev("__g.ui.closeModal(false)")

        # ---- the album -----------------------------------------------------------------------------------------------------
        print('album')
        load({'v': 1, 'level': 24, 'born': 21, 'wins': 23, 'stars': {'1': 3}, 'pics': {'1': 3, '2': 2, '4': 1}, 'picBest': {'1': 41}, 'picSeen': 6, 'seen': SEEN})
        ev("__g.album()")
        page.wait_for_timeout(300)
        states = ev("Array.from(document.querySelectorAll('.pcard')).reduce((o, c) => { o[c.dataset.state] = (o[c.dataset.state] || 0) + 1; return o; }, {})")
        check(states == {'done': 3, 'open': 6, 'locked': 51}, 'painted, open and locked cards: %s' % states)
        check(ev("Array.from(document.querySelectorAll('.pcard.is-new')).map((c) => c.dataset.id).sort().join()") == '7,8,9', 'the three latest are marked as new')
        heads = ev("Array.from(document.querySelectorAll('.al-set h3')).map((h) => h.innerText.replace(/\\s+/g, ' ').trim())")
        check(len(heads) == 10 and heads[0].startswith('Page 1 3/6'), 'ten pages with their count: %s' % heads[:3])
        check(ev("Array.from(document.querySelectorAll('.pcard.is-open')).every((c) => !/fox|melon/i.test(c.innerText))"), 'an open picture keeps its secret')
        page.click('.pcard[data-id="60"]')
        page.wait_for_timeout(200)
        check(page.is_visible('#toast') and '177' in page.inner_text('#toast'), 'a locked one says when it opens')
        page.evaluate("document.querySelector('.pcard[data-id=\"1\"]').scrollIntoView()")
        page.click('.pcard[data-id="1"]')
        txt = dialog()
        check('A heart' in txt and '0:41' in txt and 'Play again' in txt and 'Challenge' in txt, 'a painted one opens big: ' + txt.replace('\n', ' | ')[:80])
        button(page, 'Challenge')
        page.wait_for_timeout(300)
        check('P1-3-41' in ev("__cards[0][1]"), 'and can be shared with its best time')
        button(page, 'Play again')
        page.wait_for_timeout(300)
        check(ev("__g.play.kind === 'picture' && __g.play.n === 1"), 'or played again')
        ev("__g.album()")
        page.wait_for_timeout(200)
        check(len(page.query_selector_all('.pcard.is-new')) == 0, 'seen once, a card is no longer new')
        page.click('.pcard[data-id="3"]')
        page.wait_for_timeout(300)
        check(ev("__g.play.kind === 'picture' && __g.play.n === 3"), 'an open one starts')
        ev("__g.album()")
        page.wait_for_timeout(900)  # the board just left finishes its entrance first
        n0 = ev("__raf")
        page.wait_for_timeout(500)
        n1 = ev("__raf") - n0
        check(n1 <= 2, 'the album does not keep the phone busy (%d frames)' % n1)
        ev("__g.setSave({ level: 200, pics: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [i + 1, 3])) }); __g.album()")
        page.wait_for_timeout(300)
        check(len(page.query_selector_all('.pcard.is-done')) == 60 and page.query_selector('.al-next.rest') is not None, 'a full album')
        ev("__g.showHome()")
        page.wait_for_timeout(200)
        check('60/60' in page.inner_text('#a-pictures') and not ev(VISIBLE, '#a-pictures .h5-dot'), 'the home card shows 60/60, no dot')

        # ---- a friend's picture ------------------------------------------------------------------------------------------------
        print("a friend's picture")
        load({'v': 1, 'level': 2, 'born': 21, 'wins': 1, 'stars': {'1': 3}, 'seen': SEEN})
        ev("__g.openDaily()")
        page.fill('#d-code', 'Look! https://marcio198555.github.io/play/?c=P12-3-72')
        page.click('#d-code-form button')
        page.wait_for_timeout(400)
        check(ev("__g.play && __g.play.kind === 'picture' && __g.play.n === 12"), 'a picture from a friend can be played at any level')
        check(page.inner_text('#banner').strip() != '' and '1:12' in page.inner_text('#banner'), 'the line at the top tells the score to beat')
        ev("__g.play.start = Date.now() - 65000; __g.solve(1)")
        txt = dialog()
        check(page.is_visible('#sheet canvas[data-pic="12"]') and '1:12' in txt and page.is_visible('#sheet img.cs[src$="/gift.webp"]'), 'the result against the friend, with the picture on top: ' + txt.replace('\n', ' | ')[:110])
        check(ev("__g.store.data.pics['12']") == 3 and ev("__g.store.data.level") == 2, 'it stays in the album')
        ev("__cards.length = 0; __shared.length = 0")
        page.click('#sheet .mbtn.primary')
        page.wait_for_timeout(300)
        check(len(ev("__cards")) == 1 and 'P12-3-' in ev("__cards[0][1]"), 'the answer to the friend is the picture card')
        ev("__g.showHome(); __g.openDaily()")
        page.fill('#d-code', 'P99-3-10')
        page.click('#d-code-form button')
        page.wait_for_timeout(300)
        check(ev("__g.play === null && __g.ui.current === 'daily'") and page.is_visible('#toast'), 'a number without a picture only says so')
        ev("__g.album()")
        page.wait_for_timeout(200)
        check(ev("document.querySelector('.pcard[data-id=\"12\"]').dataset.state") == 'done' and ev("document.querySelector('.pcard[data-id=\"1\"]').dataset.state") == 'open' and ev("document.querySelector('.pcard[data-id=\"2\"]').dataset.state") == 'locked', 'the gift is in the album, the heart is open from the start, the others wait for their level')

        # ---- a save of 2.0.1 ------------------------------------------------------------------------------------------------------
        print('a player of 2.0.1')
        old = {'v': 1, 'level': 39, 'stars': {str(k): 3 for k in range(1, 37)}, 'hints': 6, 'wins': 36,
               'settings': {'sound': True, 'haptics': True, 'theme': 'dark', 'colors': 'multi', 'palette': 'ocean', 'lang': 'en', 'zen': False, 'music': False, 'special': True, 'effects': True, 'praise': True},
               'daily': {'done': {'300': 3}, 'streak': 4, 'best': 9, 'last': 300, 'shield': 42, 'kept': [298], 'fixed': [], 'lost': [], 'score': {'300': [3, 61]}},
               'seen': {'blocked': True, 'zoom': True, 'review': 2, 'peek': True, 'lock': True, 'bomb': True, 'fog': True, 'tap': True},
               'ads': {'lastAt': 5, 'since': 0}, 'chests': {'1': True}, 'rush': {'best': 71, 'runs': 5}}
        load(old)
        check(ev("__g.ui.current") == 'home' and shown(page) == HOME, 'the game opens on the home screen with everything they had, and the pictures')
        d = ev("__g.store.data")
        old['settings'].update(melodies=True, clock=d['settings']['clock'])  # 3.0: the new settings
        check(d['settings']['clock'] is True, 'day and night follow the clock from now on (only who had chosen the day keeps it)')
        check(all(d[k] == old[k] for k in ('level', 'stars', 'hints', 'wins', 'settings', 'daily', 'chests', 'rush')) and d['pics'] == {} and d['born'] == 0, 'nothing of the save is lost')
        check(ev(VISIBLE, '#a-pictures .h5-dot') and ev("document.querySelectorAll('.pcard').length") == 0, 'pictures are waiting for them')
        ev("__g.begin('level', 39, 0)")
        clear()
        page.wait_for_function("__g.play.n === 40", timeout=6000)
        page.wait_for_timeout(300)
        check('hidden picture' in page.inner_text('#h-note').lower() and page.is_visible('#strip [data-do="picture"]') and not page.is_visible('#modal'), 'their next win points at the pictures, in the top bar')
        clear()
        page.wait_for_function("__g.play.n !== 40 || __g.ui.modalOpen", timeout=6000)
        check(page.query_selector('#strip [data-do="picture"]') is None, 'told only once')
        ev("__g.ui.closeModal(false)")
        load(dict(old, level=2, stars={'1': 3}, wins=1))
        check(shown(page) == HOME, 'even a beginner from 2.0.1 keeps the whole home screen')

        # ---- home at several levels -------------------------------------------------------------------------------------------------
        print('home grows')
        base = {'v': 1, 'born': 21, 'stars': {'1': 3}, 'seen': SEEN}
        grow = {1: ['a-play', 'a-daily', 'a-pictures'], 2: ['a-play', 'a-daily', 'a-pictures'],  # 3.0: the heart is open from the start
                3: ['a-play', 'a-duel', 'a-daily', 'a-pictures', 'a-fans', 'a-levels', 'a-isle', 'a-trophies', 'a-stats'],
                6: HOME, 20: HOME, 60: HOME}
        for lv, ids in grow.items():
            load(dict(base, level=lv, stars={} if lv == 1 else {'1': 3}))
            check(ev("__g.ui.current") == 'home' and shown(page) == ids, 'level %d: %s' % (lv, ' '.join(i[2:] for i in shown(page))))
        check(ev("(() => { const g = (i) => document.getElementById(i).getBoundingClientRect(); const row = (a, b) => Math.abs(g(a).top - g(b).top) < 1; return ['a-duel', 'a-pictures', 'a-fans'].every((i) => row('a-daily', i)) && ['a-missions', 'a-trophies', 'a-stats'].every((i) => row('a-levels', i)) && g('a-play').bottom < g('a-isle').top && g('a-isle').bottom < g('a-daily').top && g('a-daily').bottom < g('a-levels').top; })()"),
              'play, then the island as a picture, the ways to play in one row, the places in one row')
        page.click('#a-fans')
        page.wait_for_timeout(300)
        check(ev(VISIBLE, '#scr-fans [data-go="blitz"]'), 'Blitz is behind the tile of the fan modes')

        # ---- settings, statistics, trophies --------------------------------------------------------------------------------------------
        print('settings, statistics, trophies')
        ev("__g.openSettings()")
        page.wait_for_timeout(200)
        check('Noto Emoji' in page.inner_text('#s-credits') and 'Apache License 2.0' in page.inner_text('#s-credits'), 'credits in the settings')
        ev("__g.setSave({ pics: { 1: 3, 2: 2 } }); __g.openStats()")
        page.wait_for_timeout(200)
        check('2/60' in page.inner_text('#scr-stats').replace(' ', ''), 'pictures in the statistics')
        ev("__g.showHome(); __g.openTrophies()")
        page.wait_for_timeout(200)
        txt = page.inner_text('#scr-stats')  # 5.0: the trophies are a page of their own
        check('2/10' in txt and '/20' in txt, 'picture trophies with their progress')
        ctx.close()

        # ---- calm mode -------------------------------------------------------------------------------------------------------------------
        print('calm mode')
        ctx, page = context(reduced_motion='reduce')
        ev, load, dialog, clear = tools(page)
        load(dict(base, level=9))
        page.wait_for_timeout(400)
        n0 = ev("__raf")
        page.wait_for_timeout(1200)
        check(ev("__raf") - n0 <= 2, 'home: nothing moves')
        ev("__g.picture(1)")
        page.wait_for_timeout(200)
        a = ev("(() => { const a = __g.play.board.get(__g.play.board.bestHint()); __g.tap(a.id); return a.cells; })()")
        check(ev("__g.view.paint.tiles") == len(a), 'tiles take their colour at once')
        page.wait_for_timeout(900)
        n0 = ev("__raf")
        page.wait_for_timeout(600)
        check(ev("__raf") - n0 <= 2, 'the board is still')
        t0 = time.time()
        ev("__g.solve(1)")
        txt = dialog()
        check('A heart!' in txt and time.time() - t0 < 2.4, 'the finished picture and its dialog come without a show')
        ctx.close()

        # ---- light theme ---------------------------------------------------------------------------------------------------------------------
        print('light theme')
        ctx, page = context()
        ev, load, dialog, clear = tools(page)
        load(dict(base, level=9, settings={'theme': 'light'}))
        ev("__g.picture(1)")
        page.wait_for_timeout(700)
        look = ev("({ tile: __g.view.theme.tile, ink: __g.view.theme.ink })")
        c0 = ev("__g.play.board.arrows[0].cells[0]")
        light = lambda c: sum(int(c[i:i + 2], 16) for i in (1, 3, 5)) / 3
        # 5.0: the tiles are raised studs of clay with a shadow of the arrow, a shade darker than their colour
        tile, ink = ev(PIXEL, [c0, 0.24]), ev(PIXEL, [c0, 0.5])
        check(look['ink'] == '#232B45' and near(tile, look['tile'], 60) and near(ink, look['ink']) and light(tile) - light(ink) > 80, 'dark arrows on light tiles (%s on %s)' % (ink, tile))
        ev("__g.solve(1)")
        check('A heart!' in dialog(), 'the same win')
        ctx.close()

        # ---- share texts and cards in six languages ----------------------------------------------------------------------------------------------
        print('share texts')
        ctx, page = context()
        ev, load, dialog, clear = tools(page)
        load(dict(base, level=9))
        texts = set()
        for lang in LANGS:
            ev("l => { __g.setSave({ settings: { lang: l } }); __cards.length = 0; __g.pics.share(8, 2, 95); }", lang)
            u, txt = ev("__cards[0]")
            texts.add(txt)
            ok = txt.endswith('https://marcio198555.github.io/play/?c=P8-2-95') and u.startswith('data:image/png') and '{' not in txt
            check(ok and 'code' not in txt.lower(), '%s: %s' % (lang, txt.replace('\n', ' ')))
        check(len(texts) == 6, 'six different texts')
        ctx.close()

        # ---- layout: four sizes, six languages --------------------------------------------------------------------------------------------------------
        print('layout')
        two = {'1': 3, '2': 2}
        for (w, h) in SIZES:
            ctx, page = context(w, h)
            ev, load, dialog, clear = tools(page)
            load(dict(base, level=24, pics=two))
            bad = []

            def look_at(name, lang, sheet=False):
                page.wait_for_timeout(450 if sheet else 60)  # 5.0: a dialog slides up: measure it where it stops
                for b in ev(OVERFLOW):
                    bad.append('%s [%s] %s' % (lang, name, b))
                # 3.0: the dialogs that say several things at once keep their button in sight on every upright phone
                tight = name in ('page', 'chest') and h > w
                if sheet and not ev("""(tight) => { const b = document.querySelector('#sheet .mbtn.primary').getBoundingClientRect(), s = document.getElementById('sheet');
                    return b.bottom <= innerHeight + 1 || (!tight && s.scrollHeight > s.clientHeight); }""", tight):
                    bad.append('%s [%s] the main button is out of reach' % (lang, name))

            for lang in LANGS:
                for lv, born, winter in ((1, 21, False), (3, 21, True), (6, 21, True), (60, 0, True)):
                    ev("([l, b, w, lang]) => { __g.winterForce = w; __g.setSave({ level: l, born: b, pics: l < 4 ? {} : { 1: 3, 2: 2 }, settings: { lang } }); }", [lv, born, winter, lang])
                    look_at('home %d' % lv, lang)
                    fit = ev("""(() => { const q = (s) => document.querySelector(s), r = (s) => q(s).getBoundingClientRect(), h = q('#scr-home .h5'), sheet = q('.h5-sheet'), a = r('.h5-sheet'), b = r('.h5-brand .logo');
                        return [Math.round(q('.h5-nav') ? r('.h5-nav').bottom : a.bottom), Math.max(h.scrollHeight - h.clientHeight, sheet.scrollHeight - sheet.clientHeight), Math.round(b.top), Math.round(a.top - b.bottom)]; })()""")  # 5.0: the home screen is .h5
                    if fit[0] > h or fit[1] > 1 or fit[2] < 0 or (h > w and fit[3] < 0):
                        bad.append('%s home %d does not fit: %s' % (lang, lv, fit))
                ev("__g.winterForce = false; __g.setSave({ level: 24, pics: { 1: 3, 2: 2, 4: 1, 6: 3 } }); __g.album()")
                look_at('album', lang)
                ev("__g.pics.big(2)")
                look_at('big picture', lang, True)
                ev("__g.pics.open(3)")
                look_at('board', lang)
                ev("__g.play.won = true; __g.pics.dialog(__g.play, 2, 83, [__g.pics.offer ? '🏆 ' + document.title : ''], '')")
                look_at('win', lang, True)
                ev("__g.pics.dialog(__g.play, 3, 83, [], '', true)")
                look_at('page', lang, True)
                # 3.0: the most that one dialog may have to say: a chest, a trophy and a new picture
                ev("""(() => { const o = __g.pics.offer(8); __g.pics.show(__g.progress.withChest({ title: 'x', stars: 3, art: o.art, cls: 'has-pic', lines: ['🏆 ' + document.title + ' '.repeat(3), o.line], actions: [o.action, { label: 'Next', run() {} }], onDismiss() {} }, { w: 1, hints: 3 })); })()""")
                look_at('chest', lang, True)
                ev("""(() => { __g.ui.closeModal(false); __g.last = { n: 188, stars: 3, secs: 725, gain: '💡+1', picture: 3, palette: '' }; __g.showLast(0); })()""")
                look_at('strip', lang)
                if not ev("(() => { const e = document.querySelector('.st-res small'), r = document.querySelector('.hud-row').getBoundingClientRect(), b = [...document.querySelectorAll('#strip .ibtn')].pop().getBoundingClientRect(); return b.right <= r.right + 1 && b.left >= r.left - 1; })()"):
                    bad.append('%s strip: a button is cut off' % lang)
                ev("""(() => { const p = __g.play; p.friend = { kind: 'picture', n: 3, day: 0, stars: 3, secs: 61 }; __g.pics.dialog(p, 2, 83, ['🎁 x'], ''); p.friend = null; __g.ui.closeModal(false); p.friend = { kind: 'picture', n: 3, stars: 3, secs: 61 }; __g.pics.dialog(p, 2, 83, [], ''); })()""")
                look_at('friend result', lang, True)
                ev("__g.showHome()")
            for b in sorted(set(bad))[:12]:
                print('       ' + b)
            check(not bad, '%dx%d: home, album, cards and dialogs fit in six languages' % (w, h))
            ctx.close()
        browser.close()

    check(not errors, 'no console error and no network request: ' + '; '.join(errors[:3]))
    print(f'{passed} passed, {len(fails)} failed')
    for f in fails:
        print('FAILED: ' + f)
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
