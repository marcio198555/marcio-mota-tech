"""Screenshots of the special arrows (dark theme) into shots/play/. Usage: python3 tools/shots_play.py"""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'game', 'dist', 'index.html') + '?debug'
OUT = os.path.join(ROOT, 'shots', 'play')
os.makedirs(OUT, exist_ok=True)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True, locale='en-US')
    p = c.new_page()
    p.goto(URL)
    p.wait_for_timeout(600)
    ev = p.evaluate
    snap = lambda name: p.screenshot(path=os.path.join(OUT, name + '.png'))

    def begin(n):
        ev("__g.begin('level', %d, 0)" % n)
        p.wait_for_timeout(900)

    def step(k):
        for _ in range(k):
            ev("(() => { const g = __g; const id = g.play.board.bestHint(); if (id >= 0) g.tap(id); })()")
            p.wait_for_timeout(120)

    begin(21)
    snap('tutorial-card-lock')
    p.click('#sheet .mbtn.primary')
    p.wait_for_timeout(300)
    snap('lock-level')
    begin(41)
    p.click('#sheet .mbtn.primary')
    p.wait_for_timeout(300)
    step(3)
    p.wait_for_timeout(700)
    snap('mystery-level')
    begin(61)
    p.click('#sheet .mbtn.primary')
    p.wait_for_timeout(300)
    # Spend moves on arrows that do not help until the bomb count is low.
    ev("""(() => { const g = __g; const b = g.play.board; const B = g.play.level.arrows.find(a => a.bomb !== undefined).id;
      let k = 0; while (b.bombLeft[B] > 4 && k++ < 60) { const f = b.freeArrows().filter(i => i !== B); if (!f.length) break; g.tap(f[0]); } })()""")
    p.wait_for_timeout(900)
    snap('bomb-level')
    ev("""(() => { const g = __g; const b = g.play.board; const B = g.play.level.arrows.find(a => a.bomb !== undefined).id;
      let k = 0; while (!g.play.over && k++ < 60) { const f = b.freeArrows().filter(i => i !== B); if (!f.length) break; g.tap(f[0]); } })()""")
    p.wait_for_timeout(1500)
    snap('bomb-fail-modal')
    b.close()
print('shots in', OUT)
