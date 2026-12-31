"""A toy as the game draws it: python3 toyview.py OUT key[:yaw[:level[:what]]] ... [w=420] [h=560] [dsf=2] [fur=14]   what: sing, shut, or nothing. Pictures side by side."""
import sys, os, io, json, http.server, threading, functools; from playwright.sync_api import sync_playwright; from PIL import Image, ImageDraw
A = [a for a in sys.argv[2:] if '=' not in a]; K = dict(a.split('=') for a in sys.argv[2:] if '=' in a); w, h = int(K.get('w', 420)), int(K.get('h', 560)); D = K.get('dist', '/home/claude/wt/v5/game/dist')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=D)); threading.Thread(target=srv.serve_forever, daemon=True).start(); I = []; last = None
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=float(K.get('dsf', 2))); p = c.new_page(); E = []
    p.on('pageerror', lambda e: E.append(str(e)[:900])); p.on('console', lambda m: E.append(m.text[:300]) if m.type == 'error' else None)
    for a in A:
        q = (a.split(':') + ['', '', ''])[:4]; key, yaw, lev, what = q[0], float(q[1] or 0), q[2] or '0', q[3]
        if (key, lev) != last:
            p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?toys={key}&level={lev}'); last = (key, lev)
            for _ in range(200):
                if p.evaluate("!!(window.__toys && __toys.show && __toys.show.toys.length)"): break
                p.wait_for_timeout(200)
            if E: print(E[:3])
        p.evaluate("([yaw, what, fur]) => { const s = __toys.show; const l = s.toys[0].life; l.home = yaw * Math.PI / 180; l.face(l.home); if (fur) s.stage.fur = fur; window.__what = what; s.onFrame = (dt) => { l.sing(what === 'sing' ? 0.9 : 0); if (what === 'shut') l.sleep(true); }; }", [yaw, what, int(K.get('fur', 0))]); p.wait_for_timeout(int(K.get('ms', 1800))); i = Image.open(io.BytesIO(p.screenshot())).convert('RGB'); i = i.crop((0, 0, i.width, round(i.height * .82))); I.append(i)
    b.close()
if E: print('ERRORS', E[:4])
S = Image.new('RGB', (sum(i.width for i in I) + 6 * len(I), I[0].height)); x = 0
for i in I: S.paste(i, (x, 0)); x += i.width + 6
if S.width > 2600: S = S.resize((2600, round(S.height * 2600 / S.width)), Image.LANCZOS)
S.save(sys.argv[1], quality=92); print(S.size)
