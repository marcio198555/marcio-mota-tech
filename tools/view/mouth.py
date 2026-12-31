"""The mouth of a figure in fixed positions: python3 mouth.py KEY OUT [yaws=-14,35] [fur=14] [w=420] [h=560] [dsf=2] [eyes=1: also half and fully shut]"""
import sys, io, http.server, threading, functools; from playwright.sync_api import sync_playwright; from PIL import Image
KEY, OUT = sys.argv[1:3]; K = dict(a.split('=') for a in sys.argv[3:]); w, h = int(K.get('w', 420)), int(K.get('h', 560)); D = K.get('dist', '/tmp/distM'); C = [float(x) for x in K.get('crop', '.16,.14,.72,.56').split(',')]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=D)); threading.Thread(target=srv.serve_forever, daemon=True).start(); E = []; R = []
P = [(0, 0, 0, 0), (0, 0, 1, 0), (.35, 0, .3, 0), (.7, .55, .3, 0), (1, .1, .3, 0), (.6, -.9, .1, 0), (1.05, -.8, 0, 1)] if not K.get('poses') else [tuple(float(x) for x in p.split(',')) for p in K['poses'].split(';')]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport=dict(width=w, height=h + 60), device_scale_factor=float(K.get('dsf', 2))); p = c.new_page()
    p.on('pageerror', lambda e: E.append(str(e)[:900])); p.on('console', lambda m: E.append(m.text[:600]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?toys={KEY}&level=0')
    for _ in range(300):
        if E or p.evaluate("!!(window.__toys && __toys.show && __toys.show.toys.length && __toys.show.seen > 0)"): break
        p.wait_for_timeout(200)
    if E: print('ERRORS', E[:3]); sys.exit(1)
    p.evaluate("([fur]) => { const s = __toys.show, l = s.toys[0].life; cancelAnimationFrame(s.raf); s.raf = 1; s.stage.fur = fur; s.onFrame = () => {}; window.set_ = (yaw, o, w, m, e) => { l.home = yaw * Math.PI / 180; l.face(l.home); l.lips = () => { l.jaw = o; l.wide = w; l.smile = m; }; for (let i = 0; i < 40; i++) l.step(1 / 60); const st = l.lids.step; l.lids.x = e; l.lids.step = () => { l.lids.x = e; l.lids.v = 0; }; s.step(1 / 60); l.lids.step = st; return s.stage.canvas.toDataURL('image/jpeg', .95); } }", [int(K.get('fur', 14))])
    import base64
    for y in K.get('yaws', '-14,35').split(','):
        R.append([Image.open(io.BytesIO(base64.b64decode(p.evaluate("(a) => set_(...a)", [float(y), *q]).split(',', 1)[1]))).convert('RGB') for q in P])
    b.close()
if E: print('ERRORS', E[:3])
W, Hh = R[0][0].size; bx = (int(W * C[0]), int(Hh * C[1]), int(W * C[2]), int(Hh * C[3])); tw = int(K.get('tw', 330)); th = round(tw * (bx[3] - bx[1]) / (bx[2] - bx[0])); o = Image.new('RGB', (len(P) * (tw + 4), len(R) * (th + 4)))
for j, r in enumerate(R):
    for i, m in enumerate(r): o.paste(m.crop(bx).resize((tw, th), Image.LANCZOS), (i * (tw + 4), j * (th + 4)))
o.save(OUT, quality=93); print(o.size)
