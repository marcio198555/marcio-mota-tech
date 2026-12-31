"""How much is drawn along a lap: python3 tris.py course …"""
import sys, json, threading, http.server, functools; from playwright.sync_api import sync_playwright
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=next((a[5:] for a in sys.argv if a.startswith('dist=')), '/home/claude/wt/v5/game/dist'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for c in [a for a in sys.argv[1:] if not a.startswith('dist=')]:
        p = b.new_page(viewport={'width': 110, 'height': 230}); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&course={c}&race=1&me=0'); p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=110000)
        r = p.evaluate("""async () => { const R = window.__race, L = window.__course.land; R.ff(5.2); R.cast.look('race'); const out = []; for (let s = 6; s < L.info.L; s += 14) { R.jump(s); R.cast.first = true; R.ff(0.05); await new Promise((r) => setTimeout(r, 30)); out.push([Math.round(s), L.stats.triangles, L.stats.calls, L.stats.copies, R.cast.fleet.stats.triangles]); } return out; }""")
        t = [x[1] + x[4] for x in r]; m = max(range(len(t)), key=lambda i: t[i]); print(c, 'land+cars max', t[m], 'at', r[m][0], 'mean', sum(t) // len(t), 'calls max', max(x[2] for x in r), 'copies max', max(x[3] for x in r), flush=True); p.close()
    b.close()
