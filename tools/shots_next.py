"""Screenshots of the 2.0.1 "dynamic" screens (Blitz, winter daily, fair taps, combo note, settings,
landscape, blast), dark and light, saved in shots/next/.

Usage: python3 tools/shots_next.py   (build first: cd game && npm run build)
"""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html') + '?debug&nolite&ads=off'
OUT = os.path.join(ROOT, 'shots', 'next')
os.makedirs(OUT, exist_ok=True)

DOUBT_SPOT = """(() => { const v = __g.view, l = __g.play.level, r = document.getElementById('board').getBoundingClientRect();
  for (let y = 0.25; y < l.h; y += 0.25) for (let x = 0.25; x < l.w; x += 0.25) {
    const px = v.sx(x), py = v.sy(y); const c = v.pickTap(px, py);
    if (c.alt >= 0) return [r.left + px, r.top + py]; } return null; })()"""


def shoot(page, name):
    page.screenshot(path=os.path.join(OUT, name + '.png'))
    print('  ' + name)


def session(pw, w, h, theme, sizes_tag):
    browser = pw.chromium.launch()
    ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale='en-US')
    page = ctx.new_page()
    page.goto(URL)
    page.wait_for_timeout(600)
    ev = page.evaluate
    ev("""(th) => { const s = __g.store.data; s.level = 47; s.wins = 46; s.rush.best = 38; s.hints = 3;
      Object.assign(s.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true, tap: false });
      for (let i = 1; i < 47; i++) s.stars[String(i)] = 3; __g.winterForce = true; __g.change({ theme: th }); __g.showHome(); }""", theme)
    page.wait_for_timeout(700)
    tag = f'{theme}_{sizes_tag}'
    shoot(page, f'home_{tag}')
    return browser, page, ev, tag


def main():
    with sync_playwright() as pw:
        for theme in ['dark', 'light']:
            browser, page, ev, tag = session(pw, 390, 844, theme, '390')

            def tap(aid):
                x, y = ev("""(id) => { const p = __g.play; const a = p.board.get(id); const w = p.level.w; const c = a.cells[a.cells.length - 1];
                  const r = document.getElementById('board').getBoundingClientRect(); return [r.left + __g.view.sx((c % w) + 0.5), r.top + __g.view.sy(Math.floor(c / w) + 0.5)]; }""", aid)
                page.touchscreen.tap(x, y)
                page.wait_for_timeout(110)

            # Blitz: countdown, a run going on, the last seconds, the results with a record.
            page.click('#a-rush')
            page.wait_for_timeout(330)
            shoot(page, f'blitz_count_{tag}')
            page.wait_for_timeout(3000)
            for _ in range(60):
                if ev("__g.play.rush.boards") >= 2:
                    break
                if not ev("__g.play.done"):
                    tap(ev("__g.play.board.bestHint()"))
                else:
                    page.wait_for_timeout(150)
            page.wait_for_timeout(450)
            for _ in range(5):
                tap(ev("__g.play.board.bestHint()"))
            shoot(page, f'blitz_run_{tag}')
            ev("__g.play.rush.left = 7400")
            page.wait_for_timeout(500)
            shoot(page, f'blitz_last10_{tag}')
            ev("__g.play.rush.score = 57; __g.play.rush.left = 150")
            page.wait_for_timeout(2300)
            shoot(page, f'blitz_results_{tag}')
            ev("__g.showHome()")
            page.wait_for_timeout(300)

            # Winter daily (20 December 2026 = day 353).
            ev("__g.begin('daily', 0, 353)")
            page.wait_for_timeout(1200)
            if page.is_visible('#modal'):
                page.keyboard.press('Escape')
            shoot(page, f'winter_daily_{tag}')
            ev("__g.begin('daily', 0, 351)")
            page.wait_for_timeout(1200)
            shoot(page, f'winter_daily2_{tag}')
            ev("__g.begin('daily', 0, 352)")
            page.wait_for_timeout(1200)
            shoot(page, f'winter_daily3_{tag}')

            # A doubtful touch: both arrows glow, the one-time banner.
            for lv in [30, 45, 60, 90]:
                ev("(n) => __g.begin('level', n, 0)", lv)
                page.wait_for_timeout(900)
                if page.is_visible('#modal'):
                    page.keyboard.press('Escape')
                spot = ev(DOUBT_SPOT)
                if spot:
                    page.touchscreen.tap(spot[0], spot[1])
                    page.wait_for_timeout(260)
                    shoot(page, f'doubt_tap_{tag}')
                    break

            # Combo note at ×5 on a world backdrop.
            ev("__g.begin('level', 7, 0)")
            page.wait_for_timeout(900)
            for _ in range(5):
                tap(ev("__g.play.board.bestHint()"))
            page.wait_for_timeout(120)
            shoot(page, f'combo5_{tag}')
            for _ in range(5):
                if ev("__g.play.done"):
                    break
                tap(ev("__g.play.board.bestHint()"))
            page.wait_for_timeout(120)
            shoot(page, f'combo10_{tag}')
            page.wait_for_timeout(1500)
            if page.is_visible('#modal'):
                page.keyboard.press('Escape')

            # Blast and padlock moments.
            ev("__g.begin('level', 61, 0)")
            page.wait_for_timeout(900)
            b = ev("__g.play.level.arrows.find(a => a.bomb !== undefined).id")
            ev(f"__g.view.explode({b})")
            page.wait_for_timeout(140)
            shoot(page, f'blast_{tag}')
            ev("__g.view.endBlast()")

            # Settings.
            ev("__g.showHome()")
            page.wait_for_timeout(200)
            page.click('#a-settings')
            page.wait_for_timeout(300)
            shoot(page, f'settings_{tag}')
            browser.close()

            # Landscape and tablet.
            browser, page, ev, tag = session(pw, 915, 412, theme, '915')
            ev("__g.begin('level', 61, 0)")
            page.wait_for_timeout(900)
            shoot(page, f'landscape_level61_{tag}')
            browser.close()
            browser, page, ev, tag = session(pw, 800, 1280, theme, '800')
            page.click('#a-rush')
            page.wait_for_timeout(3400)
            shoot(page, f'blitz_run_{tag}')
            browser.close()
            browser, page, ev, tag = session(pw, 360, 640, theme, '360')
            browser.close()


main()
