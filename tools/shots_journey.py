"""Screenshots of the journey screens at 390x844 into shots/journey/. Usage: python3 tools/shots_journey.py"""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html') + '?debug&nolite&ads=off'
OUT = os.path.join(ROOT, 'shots', 'journey')


def main():
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, locale='fr-FR')
        page = ctx.new_page()
        page.goto(URL)
        page.wait_for_timeout(700)
        ev = page.evaluate

        def shot(name, wait=450):
            page.wait_for_timeout(wait)
            page.screenshot(path=os.path.join(OUT, name + '.png'))

        ev("""(() => { const d = __g.store.data; d.level = 57; for (let n = 1; n < 57; n++) d.stars[n] = 1 + (n % 3); __g.winterForce = true; Object.assign(d.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true }); __g.showHome(); })()""")
        shot('01-home-dark', 800)
        ev("__g.openLevels()"); shot('02-map')
        ev("__g.ui.renderLevels(__g.store.data, 3)"); shot('03-world-levels')
        ev("__g.begin('level', 81, 0)"); shot('04-backdrop-glacier', 900)
        ev("__g.begin('level', 101, 0)"); shot('05-backdrop-volcano', 900)
        ev("__g.openSettings()"); shot('06-settings')
        ev("__g.store.data.settings.theme = 'light'; __g.applySettings(); __g.showHome()"); shot('07-home-light', 800)
        ev("__g.begin('level', 141, 0)"); shot('08-backdrop-light', 900)
        b.close()


main()
