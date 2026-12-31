"""Looks at a race: python3 race.py OUT.jpg 'course=beach&race=1' 'ff=5' 'ff=3;view=grid' 'ff=1;me=3' ... [w=412 h=860 dpr=1.5 cols=4]   every other argument: seconds forward, then what to change"""
import sys, io, json, threading, http.server, functools; from PIL import Image; from playwright.sync_api import sync_playwright
OUT = sys.argv[1]; K = ('w', 'h', 'dpr', 'cols', 'keep', 'dist'); A = [a for a in sys.argv[2:] if a.split('=')[0] not in K or '&' in a or ';' in a]; O = dict(a.split('=') for a in sys.argv[2:] if a not in A); W, H, D, COLS = int(O.get('w', 412)), int(O.get('h', 860)), float(O.get('dpr', 1.5)), int(O.get('cols', 4))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=O.get('dist', '/home/claude/wt/v5/game/dist'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); pics = []; E = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)[:1500])); p.on('console', lambda m: E.append(m.text[:1500]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&{A[0]}')
    try: p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=240000)
    except Exception as e: E.append(str(e)[:200])
    for a in A[1:]:
        q = dict(x.split('=', 1) for x in a.split(';')); r = p.evaluate("""(q) => { const R = window.__race, o = window.__course.o; if (!R) return 'no race'; if (q.view) R.cast.look(q.view); if (q.me) { R.cast.me = R.cast.bodies[+q.me]; R.cast.first = true; } if (q.do) new Function('R', q.do.replace(/~/g, '=').replace(/\\|/g, ';'))(R); for (const k of ['eye', 'look']) if (q[k]) o[k] = q[k].split(',').map(Number); else delete o[k]; if (q.cam) { const c = q.cam.split(',').map(Number), P = R.cast.land.road; o.eye = [...P.place(c[0], c[1], c[2], [0, 0, 0])]; o.look = [...P.place(c[3], c[4], c[5], [0, 0, 0])]; if (c[6]) o.focal = c[6]; } return R.ff(Number(q.ff || 0)); }""", q); print(r)
        p.wait_for_timeout(300); pics.append(Image.open(io.BytesIO(p.screenshot(timeout=120000))).convert('RGB')); print(p.evaluate("() => JSON.stringify([window.__course.land.stats, window.__race && window.__race.cast.fleet.stats, window.__race && window.__race.race.t.toFixed(2)])"))
    b.close()
print(E[:4]); w, h = pics[0].size; n = min(COLS, len(pics)); I = Image.new('RGB', (w * n, h * -(-len(pics) // n)))
for i, q in enumerate(pics): I.paste(q, (i % n * w, i // n * h))
I.save(OUT, quality=90); print(I.size); [q.save(f'{OUT[:-4]}-{i}.png') for i, q in enumerate(pics)] if 'keep' in O else None
