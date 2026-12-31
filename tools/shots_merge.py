"""Screenshots after merging DYNAMIC into PROGRESS: home at four sizes, settings and the daily screen,
dark and light, into shots/merge/.  Usage: python3 tools/shots_merge.py [lang]"""
import os, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html') + '?debug&nolite&ads=off'
OUT = os.path.join(ROOT, 'shots', 'merge')
LANG = sys.argv[1] if len(sys.argv) > 1 else 'en'

SETUP = """(() => {
  const g = __g, d = g.store.data, today = g.today();
  d.level = 67; for (let n = 1; n < 67; n++) d.stars[n] = 1 + (n % 3);
  d.chests = { '1': true, '2': true, '3': true };
  Object.assign(d.seen, { lock: true, fog: true, bomb: true, zoom: true, blocked: true, peek: true, tap: true });
  d.daily.done = {}; for (let k = 2; k <= 9; k++) d.daily.done[today - k] = 3;
  d.daily.streak = 8; d.daily.best = 12; d.daily.last = today - 2; d.daily.shield = Math.floor((today + 2) / 7);
  d.rush.best = 64; d.rush.runs = 5;
  d.missions.list.forEach((m, i) => { if (i === 0) m.have = m.goal; });
  g.winterForce = true;
})()"""


def main():
    os.makedirs(OUT, exist_ok=True)
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for theme in ['dark', 'light']:
            for (w, h) in [(360, 640), (390, 844), (800, 1280), (915, 412)]:
                ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=LANG)
                page = ctx.new_page()
                page.goto(URL)
                page.wait_for_timeout(600)
                ev = page.evaluate
                ev(SETUP)
                ev("__g.store.data.settings.theme = '%s'; __g.applySettings(); __g.showHome()" % theme)
                tag = '%s-%s-%dx%d' % (theme, LANG, w, h)
                page.wait_for_timeout(1000)
                page.screenshot(path=os.path.join(OUT, 'home-%s.png' % tag))
                if (w, h) in [(390, 844), (360, 640)]:
                    ev("__g.openSettings()")
                    page.wait_for_timeout(400)
                    page.screenshot(path=os.path.join(OUT, 'settings-%s.png' % tag))
                    ev("__g.openDaily()")
                    page.wait_for_timeout(400)
                    page.screenshot(path=os.path.join(OUT, 'daily-%s.png' % tag))
                ctx.close()
        b.close()


main()
