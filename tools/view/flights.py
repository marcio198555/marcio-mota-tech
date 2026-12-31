"""The flight over a circuit before the race (three views, begin and end of each) and the podium: python3 flights.py OUT.jpg course …"""
import sys, io, threading, http.server, functools; from PIL import Image; from playwright.sync_api import sync_playwright
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory='/home/claude/wt/v5/game/dist')); threading.Thread(target=srv.serve_forever, daemon=True).start(); rows = []; E = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for c in sys.argv[2:]:
        p = b.new_page(viewport={'width': 260, 'height': 540}); p.on('pageerror', lambda e: E.append(str(e)[:400])); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&debug&lang=fr'); p.wait_for_function("() => window.__g", timeout=60000); p.evaluate("() => window.__g.openScreen('kart')"); p.wait_for_function("() => window.__g.kart.show && window.__g.kart.car && !document.querySelector('.kt-veil.on')", timeout=60000)
        p.evaluate("(c) => { const K = window.__g.kart; K.startCup('sun'); K.plan.course = c; }", c); p.wait_for_function("() => window.__g.kart.view === 'race'", timeout=110000); p.evaluate("() => window.__g.kart.show.stop()"); R = []
        for s in (.1, 1.7, .3, 1.5, .3, 1.5): p.evaluate("(s) => window.__g.kart.ff(s)", s); p.wait_for_timeout(200); R.append(Image.open(io.BytesIO(p.screenshot(timeout=100000))).convert('RGB'))
        p.evaluate("() => { const K = window.__g.kart; K.ff(6, true); K.tour.at = 4; K.tour.points[K.tour.grid.find((g) => g.person).toy] = 20; K.view = 'end'; K.nextRound(); }"); p.wait_for_function("() => document.querySelector('.kt-final') && !document.querySelector('.kt-veil.on')", timeout=60000); p.evaluate("() => window.__g.kart.ff(3)"); p.wait_for_timeout(500); R.append(Image.open(io.BytesIO(p.screenshot(timeout=100000))).convert('RGB')); rows.append(R); p.close(); print(c, flush=True)
    b.close()
print(E[:3]); I = Image.new('RGB', (260 * 7, 540 * len(rows))); [I.paste(q, (260 * i, 540 * j)) for j, R in enumerate(rows) for i, q in enumerate(R)]; I.save(sys.argv[1], quality=88)
