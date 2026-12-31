"""One board of every world: python3 worlds5.py OUT [levels=4,24,47,...] [theme=dark] [style=family] [cols=7] [w=390 h=844] [dsf=1.5] [crop=1]"""
import sys, json, threading, http.server, socketserver, io
from playwright.sync_api import sync_playwright
from PIL import Image
import os; D = os.environ.get('DIST5', '/home/claude/wt/v5/game/dist')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=D, **k)
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
K = dict(a.split('=', 1) for a in sys.argv[2:]); L = [int(a) for a in K['levels'].split(',')] if 'levels' in K else [4 + 20 * i for i in range(20)]; cols = int(K.get('cols', 7)); w, h = int(K.get('w', 390)), int(K.get('h', 844)); dsf = float(K.get('dsf', 1.5)); T = float(K.get('wait', 1700))
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    c = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=dsf, locale='fr', has_touch=True, is_mobile=True); p = c.new_page(); E = []; p.on('console', lambda m: E.append(m.text[:300]) if m.type == 'error' else None); p.on('pageerror', lambda e: E.append(str(e)[:300]))
    save = dict(v=1, level=420, wins=419, born=30, seen=dict(lock=True, fog=True, bomb=True, peek=True, zoom=True, blocked=True), settings=dict(style=K.get('style', 'family'), view='2d', hard=int(K.get('hard', 1)), theme=K.get('theme', 'dark')))
    p.add_init_script("if (!localStorage['fletch.save.v1']) localStorage['fletch.save.v1'] = " + json.dumps(json.dumps(save)))
    p.goto(f'http://127.0.0.1:{port}/index.html?debug&ads=off&nolite'); p.wait_for_function('() => window.__g'); p.wait_for_timeout(1200); I = []
    if K.get('plain'): p.evaluate("() => { __g.dress = () => {}; __g.applySettings(); }")
    for n in L:
        p.evaluate(f"() => __g.begin('level', {n}, 0)"); p.wait_for_timeout(T); I.append(Image.open(io.BytesIO(p.screenshot())).convert('RGB'))
    print(E[:4]); W, Hh = I[0].size; rows = -(-len(I) // cols); S = Image.new('RGB', (min(cols, len(I)) * (W + 6), rows * (Hh + 6)), '#777')
    for k, q in enumerate(I): S.paste(q, (k % cols * (W + 6), k // cols * (Hh + 6)))
    m = int(K.get('max', 2600))
    if S.width > m: S = S.resize((m, round(S.height * m / S.width)), Image.LANCZOS)
    S.save(sys.argv[1], quality=90); print(S.size)
