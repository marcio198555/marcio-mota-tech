"""The Grand Prix page, as a player sees it: python3 kart5.py OUT.jpg step ... [w=412 h=860 dpr=1.5 cols=6 lang=fr save=JSON]
steps: garage | click:SELECTOR | wait:ms | begin[:trial] | ff:secs[:auto] | js:CODE   (a picture after every step whose name ends with !)"""
import sys, io, json, threading, http.server, functools; from PIL import Image; from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; K = ('w', 'h', 'dpr', 'cols', 'lang', 'save', 'keep', 'theme', 'dist'); A = [a for a in sys.argv[2:] if a.split('=')[0] not in K]; O = dict(a.split('=', 1) for a in sys.argv[2:] if a.split('=')[0] in K); W, H, D, COLS = int(O.get('w', 412)), int(O.get('h', 860)), float(O.get('dpr', 1.5)), int(O.get('cols', 6))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=O.get('dist', '/home/claude/wt/v5/game/dist'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); pics = []; E = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']); c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, locale=O.get('lang', 'fr'), has_touch=True); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)[:1500])); p.on('console', lambda m: E.append(m.text[:600]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&debug&lang={O.get("lang", "fr")}'); p.wait_for_function("() => window.__g", timeout=60000); p.wait_for_timeout(500)
    if 'save' in O: p.evaluate("(s) => window.__g.setSave(s)", json.loads(O['save'])); p.wait_for_timeout(300)
    for a in A:
        shot = a.endswith('!'); a = a.rstrip('!'); k, _, v = a.partition(':')
        if k == 'garage': p.evaluate("() => window.__g.openScreen('kart')"); p.wait_for_function("() => window.__g.kart.show && window.__g.kart.car && !document.querySelector('.kt-veil.on')", timeout=60000); p.wait_for_timeout(int(v or 2500))
        elif k == 'click': p.locator(v).first.click(timeout=8000)
        elif k == 'wait': p.wait_for_timeout(int(v))
        elif k == 'begin': p.evaluate("(t) => { void window.__g.kart.begin({ course: 'beach', trial: t }); }", v == 'trial'); p.wait_for_function("() => window.__g.kart.view === 'race'", timeout=110000); p.evaluate("() => window.__g.kart.show.stop()")
        elif k == 'ff': s, _, au = v.partition(':'); print(p.evaluate("([s, a]) => window.__g.kart.ff(s, a)", [float(s), bool(au)]))
        elif k == 'js': print(p.evaluate(v))
        elif k == 'race': p.wait_for_function("() => window.__g.kart.view === 'race'", timeout=110000); p.evaluate("() => window.__g.kart.show.stop()")
        if shot: p.wait_for_timeout(350); pics.append(Image.open(io.BytesIO(p.screenshot(timeout=120000))).convert('RGB'))
    b.close()
print(E[:6])
if pics:
    w, h = pics[0].size; n = min(COLS, len(pics)); I = Image.new('RGB', (w * n, h * -(-len(pics) // n)))
    for i, q in enumerate(pics): I.paste(q, (i % n * w, i // n * h)); q.save(f'{OUT[:-4]}-{i}.png') if 'keep' in O else None
    I.save(OUT, quality=90); print(I.size)
