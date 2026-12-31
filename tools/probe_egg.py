"""How long the egg takes until it can be touched (slow chip: many seconds are normal, never is a bug).
Usage: python3 tools/probe_egg.py"""
from playwright.sync_api import sync_playwright
from e2e_lib import Phone, errors

with sync_playwright() as pw:
    br = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    for style in ('pure', 'family'):
        p = Phone(br, {'level': 12, 'wins': 11, 'settings': {'style': style, 'view': '3d'}}, w=412, h=915)
        p.ev('() => { void __g.mode3.start(); }')
        for i in range(30):
            p.wait(5000)
            s = p.ev("() => { const g = __g.mode3.page, y = g && g.play; return y ? { open: y.open, intro: +y.intro.toFixed(2), landed: y.landed, clock: g.show && g.show.clock } : { play: false }; }")
            print(style, (i + 1) * 5, s, flush=True)
            if s.get('open'):
                break
        p.close()
    br.close()
print(errors[:5])
