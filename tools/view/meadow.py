"""Pictures of the meadow of the eggs (hidden page ?land=meadow): python3 meadow.py OUT.jpg 'what=box&yaw=20&pitch=8' 'night=1' ... [w= h= dpr= dist=]"""
import sys, io, threading, http.server, functools; from PIL import Image; from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; K = ('w', 'h', 'dpr', 'dist', 'cols', 'wait'); O = dict(a.split('=', 1) for a in sys.argv[2:] if a.split('=')[0] in K); V = [a for a in sys.argv[2:] if a.split('=')[0] not in K]
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=O.get('dist', __import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))) + '/game/dist'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); P = []; E = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_context(viewport={'width': int(O.get('w', 412)), 'height': int(O.get('h', 860))}, device_scale_factor=float(O.get('dpr', 1.25))).new_page(); p.on('pageerror', lambda e: E.append(str(e)[:900])); p.on('console', lambda m: E.append(m.text[:900]) if m.type == 'error' else None)
    for v in V:
        p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&land=meadow&{v}'); p.wait_for_timeout(int(float(O.get('wait', 14)) * 1000)); P.append(Image.open(io.BytesIO(p.screenshot(timeout=180000))).convert('RGB')); print(v, flush=True)
    b.close()
if E: print('ERRORS', E[:4])
w, h = P[0].size; n = min(int(O.get('cols', 6)), len(P)); I = Image.new('RGB', (w * n + 6 * (n - 1), (h + 6) * -(-len(P) // n) - 6))
for i, q in enumerate(P): I.paste(q, (i % n * (w + 6), i // n * (h + 6)))
I.save(OUT, quality=90); print(I.size)
