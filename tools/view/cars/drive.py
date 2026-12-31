"""Looks at a circuit: python3 drive.py OUT.jpg 'course=beach&s=10' 's=60' ... [w=412 h=860 dpr=1.5 cols=4]   (one page; every other argument changes __course.o)"""
import sys, io, json, threading, http.server, functools; from PIL import Image; from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; A = sys.argv[2:]; O = {k: v for k, v in (a.split('=') for a in A if a.split('=')[0] in ('w', 'h', 'dpr', 'cols', 'wait') and '&' not in a)}; A = [a for a in A if a.split('=')[0] not in O or '&' in a]; W, H, D, COLS = int(O.get('w', 412)), int(O.get('h', 860)), float(O.get('dpr', 1.5)), int(O.get('cols', 4))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory='/home/claude/wt/v5/game/dist')); threading.Thread(target=srv.serve_forever, daemon=True).start(); pics = []; E = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)[:1500])); p.on('console', lambda m: E.append(m.text[:1500]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&{A[0]}')
    try: p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=60000)
    except Exception as e: E.append(str(e)[:200])
    for i, a in enumerate(A):
        if i: p.evaluate("(s) => { const o = window.__course.o; delete o.eye; delete o.look; for (const q of s.split('&')) { const [k, v] = q.split('='); o[k] = v.includes(',') ? v.split(',').map(Number) : Number(v); } }", a)
        p.wait_for_timeout(int(O.get('wait', 2200))); pics.append(Image.open(io.BytesIO(p.screenshot(timeout=120000))).convert('RGB'))
    try: print(p.evaluate("() => JSON.stringify(window.__course.land.stats)"))
    except Exception as e: print(str(e)[:200])
    b.close()
print(E[:4]); w, h = pics[0].size; n = min(COLS, len(pics)); I = Image.new('RGB', (w * n, h * -(-len(pics) // n)))
for i, q in enumerate(pics): I.paste(q, (i % n * w, i // n * h))
I.save(OUT, quality=90); print(I.size)
