"""Views of a circuit from anywhere: look5.py OUT.jpg id 'ex,ey,ez>lx,ly,lz@focal' … [w= h= dpr= cols=]   ('s:u,high,back,ahead' = from the road; a view may be followed by *n: n pictures half a second apart)"""
import sys, io, json, threading, http.server, functools; from PIL import Image; from playwright.sync_api import sync_playwright
OUT, ID = sys.argv[1], sys.argv[2]; O = dict(a.split('=') for a in sys.argv[3:] if '=' in a); V = [a for a in sys.argv[3:] if '=' not in a]; W, H, D, COLS = int(O.get('w', 560)), int(O.get('h', 420)), float(O.get('dpr', 1)), int(O.get('cols', 4))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory='/home/claude/wt/v5/game/dist')); threading.Thread(target=srv.serve_forever, daemon=True).start(); pics, E = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D).new_page(); p.on('pageerror', lambda e: E.append(str(e)[:900])); p.on('console', lambda m: E.append(m.text[:900]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&course={ID}'); p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=240000)
    for v in V:
        v, _, n = v.partition('*'); v, _, f = v.partition('@'); f = float(f or .82)
        if '>' in v: e, l = v.split('>'); js = f"() => {{ const o = window.__course.o; o.eye = [{e}]; o.look = [{l}]; o.focal = {f}; }}"
        else: s, _, r = v.partition(':'); u, hi, ba, ah = ([float(x) for x in r.split(',')] + [0, 1.7, 3.6, 7])[:4] if r else (0, 1.7, 3.6, 7); js = f"() => {{ const o = window.__course.o; o.eye = o.look = undefined; o.s = {s}; o.u = {u}; o.high = {hi}; o.back = {ba}; o.ahead = {ah}; o.focal = {f}; }}"
        p.evaluate(js); p.wait_for_timeout(700)
        for i in range(int(n or 1)): pics.append(Image.open(io.BytesIO(p.screenshot(timeout=120000))).convert('RGB')); p.wait_for_timeout(500)
    print(p.evaluate("() => JSON.stringify(window.__course.land.stats)")); b.close()
print(E[:4]); w, h = pics[0].size; n = min(COLS, len(pics)); I = Image.new('RGB', (w * n, h * -(-len(pics) // n)))
for i, q in enumerate(pics): I.paste(q, (i % n * w, i // n * h))
I.save(OUT, quality=90); print(I.size)
