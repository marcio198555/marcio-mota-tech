"""All cars at their best on one sheet, in one visit: python3 tools/view/beauty.py OUT.jpg [car/driver:yaw:pitch:far:y:x:steer ...] [w=1080 h=760 dsf=1.5 to=1200 cols=2 focal=1.5 blur=1.7 zone=1.1 wide=13 dist= keep=1]
(to: how wide each picture is on the sheet; without a list: the ten cars as in SHOTS)"""
import sys, io, http.server, threading, functools, time; from playwright.sync_api import sync_playwright; from PIL import Image
SHOTS = ['kart/fox:-33:6:2.42:-.54', 'formula/panda:35:7:2.55:-.60', 'gt/teddy:-33:6:2.50:-.54', 'duck/penguin:50:7:2.50:-.44', 'buggy/rabbit:-31:6:2.95:-.28', 'retro/rabbit:36:7:2.52:-.52', 'shark/fox:-40:5:2.55:-.52', 'monster/panda:31:5:3.05:-.24', 'rocketcar/teddy:-38:6:2.55:-.50', 'golden/penguin:36:9:2.50:-.58']
OUT = sys.argv[1]; K = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a); A = [a for a in sys.argv[2:] if '=' not in a] or SHOTS; w, h, to = int(K.get('w', 1080)), int(K.get('h', 760)), int(K.get('to', 1200)); I = []; E = []; t0 = time.time()
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=K.get('dist', '/home/claude/wt/v5/game/dist'))); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=float(K.get('dsf', 1.5))).new_page(); p.on('pageerror', lambda e: E.append(str(e)[:900])); c, _, d = A[0].split(':')[0].partition('/')
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&full&cars={c}&toy={d or "fox"}&focal={K.get("focal", 1.5)}&blur={K.get("blur", 1.7)}&zone={K.get("zone", 1.1)}&wide={K.get("wide", 13)}'); p.wait_for_function("() => document.documentElement.dataset.cars === 'on'", timeout=600000); print(f'ready {time.time() - t0:.0f} s', flush=True); p.evaluate("() => window.__cars.show.stop()")
    for a in A:
        s = a.split(':'); c, _, d = s[0].partition('/'); n = [float(x) if x else None for x in s[1:7]] + [None] * 6; yaw, pitch, far, y, x, st = [e if v is None else v for v, e in zip(n, (-34, 7, 3.1, -.5, 0, .34))]
        ok = p.evaluate("""async ([c, d, yaw, pitch, far, y, x, st]) => { const C = window.__cars; const ok = await C.swap(c, d, st * (yaw > 0 ? -1 : 1)); C.cam.set({ yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180, far, y, x }); const L = C.driver().life; L.look(yaw > 0 ? 0.8 : -0.8, 0.1, 9); L.laugh(); for (let i = 0; i < 110; i++) { L.blinkT = -1; L.step(1 / 60); } if (L.lids) L.lids.x = L.lids.v = 0; L.blinkT = -1;  C.show.step(0.016); C.show.step(0.016); return ok; }""", [c, d or 'fox', yaw, pitch, far, y, x, st]); p.wait_for_timeout(250); I.append(Image.open(io.BytesIO(p.screenshot(timeout=400000))).convert('RGB')); print(a, ok, f'{time.time() - t0:.0f} s', flush=True)
    b.close()
if E: print('ERRORS', list(dict.fromkeys(E))[:4])
hh = round(to * h / w); cols = min(int(K.get('cols', 2)), len(I)); S = Image.new('RGB', (cols * to, -(-len(I) // cols) * hh))
for i, m in enumerate(I): S.paste(m.resize((to, hh), Image.LANCZOS) if m.size != (to, hh) else m, (i % cols * to, i // cols * hh)); m.save(f'{OUT[:-4]}-{i}.jpg', quality=95, subsampling=0) if 'keep' in K else None
S.save(OUT, quality=93, subsampling=0); print(S.size)
