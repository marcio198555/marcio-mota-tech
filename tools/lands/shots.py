"""Small pictures of the cars and of the items for buttons and lists (5.0): python3 tools/lands/shots.py [items|cars]  ->  game/assets/pics/k/*.webp (needs a built game/dist)"""
import sys, io, os, base64, threading, http.server, functools; from PIL import Image, ImageFilter; from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); G = HERE + '/../../game'; OUT = G + '/assets/pics/k'; os.makedirs(OUT, exist_ok=True); what = sys.argv[1:] or ['items', 'cars']
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=G + '/dist')); threading.Thread(target=srv.serve_forever, daemon=True).start()
C = dict(yaw=24, pitch=20, far=6, y=0, focal=2.4)
ITEMS = dict(turbo=([['i_turbo', 0, .06, 0, .92, -18]], C), turbo3=([['i_turbo', -.62, -.10, 0, .66, 16], ['i_turbo', .62, -.10, 0, .66, -16], ['i_turbo', 0, .16, 0, .74, 0]], C), arrow=([['i_arrow', 0, 0, 14, 1.0]], dict(C, yaw=34, pitch=36)), arrow3=([['i_blue', -.72, -.18, 14, .70], ['i_blue', .72, -.18, 14, .70], ['i_blue', 0, .32, 14, .78]], dict(C, yaw=24, pitch=38)), boomer=([['i_boomer', 0, 0, 20, 1.02]], dict(C, yaw=14, pitch=58)), paint=([['i_paint', 0, -.04, 0, .98]], dict(C, pitch=10)), whirl=([['i_whirl', 0, .02, 0, 1.0]], dict(C, pitch=16)), snow=([['i_snow', 0, 0, 20, .88]], C), honey=([['i_pot', 0, 0, 0, .98]], C), bubble=([['i_bubble', 0, 0, 24, 1.0]], C), spring=([['i_spring', 0, 0, 0, 1.0, -14]], C), magnet=([['i_magnet', 0, 0, 0, 1.15]], dict(C, yaw=20, pitch=58)), cloud=([['i_cloud', 0, .12, 0, 1.02]], dict(C, pitch=6)), gold=([['i_gold', 0, .60, 24, .72]], dict(C, yaw=24, pitch=44)), coin=([['i_coin', 0, 0, 8, 1.02]], dict(C, pitch=8)), ball=([['i_ball', 0, .06, 0, .98]], dict(C, pitch=6)))
CARS = ['kart', 'duck', 'buggy', 'formula', 'gt', 'retro', 'shark', 'monster', 'rocketcar', 'golden']
def trim(im, size, pad=.03):
    b = im.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox(); im = im.crop(b); w, h = im.size; W, H = size; k = min(W * (1 - 2 * pad) / w, H * (1 - 2 * pad) / h); im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS); o = Image.new('RGBA', size, (0, 0, 0, 0)); o.paste(im, ((W - im.width) // 2, (H - im.height) // 2)); return o
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_page(viewport={'width': 400, 'height': 400}); p.on('pageerror', lambda e: print('ERROR', str(e)[:900])); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&shot=1'); p.wait_for_function("() => document.documentElement.dataset.shot", timeout=60000)
    def shot(name, l, cam, w, h, size):
        u = p.evaluate("([l, c, w, h]) => window.__shot(l, c, w, h)", [l, cam, w, h]); im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); im = trim(im, size); im.save(f'{OUT}/{name}.webp', quality=88, method=6); print(name, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB', flush=True)
    if 'items' in what: [shot(n, l, c, 1000, 1000, (224, 224)) for n, (l, c) in ITEMS.items()]
    if 'cars' in what: [shot('car-' + n, [[n, 0, 0, 0, 1.0]], dict(yaw=38, pitch=15, far=8.5, y=-.35, focal=2.6), 1400, 1000, (480, 320)) for n in CARS]
    b.close()
