"""The garage as the game draws it: python3 room.py OUT.png [cars=formula] [yaw=-36] [pitch=12] [far=6.2] [w=800] [h=800] [dpr=1.5] [toy=fox] …"""
import sys, threading, http.server, functools; from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; O = dict(a.split('=', 1) for a in sys.argv[2:]); W, H, D = int(O.pop('w', 800)), int(O.pop('h', 800)), float(O.pop('dpr', 1.5))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory='/home/claude/wt/v5/game/dist')); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D); p = c.new_page(); E = []
    p.on('pageerror', lambda e: E.append(str(e)[:900])); p.on('console', lambda m: E.append(m.text[:900]) if m.type in ('error', 'warning') else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&' + '&'.join(f'{k}={v}' for k, v in O.items()))
    try: p.wait_for_function("() => document.documentElement.dataset.cars === 'on'", timeout=60000)
    except Exception as e: E.append(str(e)[:200])
    p.wait_for_timeout(5000); p.screenshot(path=OUT, timeout=120000); print(p.evaluate("() => window.__cars ? JSON.stringify(window.__cars.room.stats) : ''"), E[:6]); b.close()
