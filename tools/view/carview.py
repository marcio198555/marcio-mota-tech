"""A driver in a car, in the garage of the game: python3 carview.py OUT car:toy:yaw:pitch:far[:y[:extra]] ... [w=620 h=520 dsf=1 ms=2500 dist=]"""
import sys, io, http.server, threading, functools; from playwright.sync_api import sync_playwright; from PIL import Image
A = [a for a in sys.argv[2:] if '=' not in a.split(':')[0]]; K = dict(a.split('=') for a in sys.argv[2:] if '=' in a.split(':')[0]); w, h = int(K.get('w', 620)), int(K.get('h', 520))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=K.get('dist', '/home/claude/wt/v5/game/dist'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); I = []; E = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=float(K.get('dsf', 1))).new_page()
    p.on('pageerror', lambda e: E.append(str(e)[:900])); p.on('console', lambda m: E.append(m.text[:300]) if m.type == 'error' else None)
    for a in A:
        q = (a.split(':') + [''] * 7)[:7]; car, toy, yaw, pitch, far, y, extra = q
        p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?cars={car}&toy={toy}&yaw={yaw or -36}&pitch={pitch or 12}&far={far or 4.6}&y={y or -.5}{"&" + extra if extra else ""}')
        for _ in range(300):
            if p.evaluate("document.documentElement.dataset.cars === 'on'"): break
            p.wait_for_timeout(200)
        p.wait_for_timeout(int(K.get('ms', 2500))); I.append(Image.open(io.BytesIO(p.screenshot())).convert('RGB'))
    b.close()
if E: print('ERRORS', E[:4])
cols = int(K.get('cols', 3)); S = Image.new('RGB', (cols * I[0].width, -(-len(I) // cols) * I[0].height))
for i, m in enumerate(I): S.paste(m, (i % cols * m.width, i // cols * m.height))
S.save(sys.argv[1], quality=90); print(S.size)
