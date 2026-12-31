"""Several looks at cars in one go: python3 trio.py OUT.jpg car[:yaw:pitch:far:y] ... [toy=fox] [w=720] [h=560]  (one page, the pictures side by side)"""
import sys, io, threading, http.server, functools; from PIL import Image; from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; A = [a for a in sys.argv[2:] if '=' not in a]; O = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a); W, H, D, COLS = int(O.pop('w', 720)), int(O.pop('h', 560)), float(O.pop('dpr', 1.25)), int(O.pop('cols', 2))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory='/home/claude/wt/v5/game/dist')); threading.Thread(target=srv.serve_forever, daemon=True).start(); pics = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D); last = None
    for a in A:
        name, *n = a.split(':'); yaw, pitch, far, y = [float(x) for x in n] + [-36, 12, 3.9, -.62][len(n):]
        name, _, toy = name.partition('/')
        if (name, toy) != last:
            if last: p.close()
            p = c.new_page(); p.on('pageerror', lambda e: print('ERROR', str(e)[:900])); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&cars={name}&' + '&'.join(f'{k}={v}' for k, v in {**O, **({'toy': toy} if toy else {})}.items())); p.wait_for_function("() => document.documentElement.dataset.cars === 'on'", timeout=60000); last = (name, toy)
        p.evaluate("([a, b, f, y]) => Object.assign(window.__cars.cam, { yaw: a * Math.PI / 180, pitch: b * Math.PI / 180, far: f, y })", [yaw, pitch, far, y]); p.evaluate("() => window.__cars.cam.set && window.__cars.cam.set({ yaw: window.__cars.cam.yaw, pitch: window.__cars.cam.pitch, far: window.__cars.cam.far, y: window.__cars.cam.y })"); p.wait_for_timeout(2500); pics.append(Image.open(io.BytesIO(p.screenshot(timeout=120000))).convert('RGB'))
    b.close()
w, h = pics[0].size; n = min(COLS, len(pics)); I = Image.new('RGB', (w * n, h * -(-len(pics) // n)))
for i, q in enumerate(pics): I.paste(q, (i % n * w, i // n * h))
I.save(OUT, quality=92); [q.save(f'{OUT[:-4]}-{i}.png') for i, q in enumerate(pics)] if 'keep' in O else None; print(I.size)
