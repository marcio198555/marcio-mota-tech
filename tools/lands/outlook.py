"""What one sees through the gate and the windows of the garage: a picture all round out of a real land of the races.
python3 tools/lands/outlook.py try OUT.jpg [land=mill at=20:5,80:-5,...]      strips from some places (metres along the lap : beside its middle)
python3 tools/lands/outlook.py make PLACE [land=mill turn=0 windows=180] -> game/assets/cars/garage.view.webp   (turn: degrees; what lies in the middle of the strip is seen through the gate; windows: the same for what is seen through the windows)
A strip goes from 20 degrees below the horizon to 40 above it."""
import sys, io, os, threading, http.server, functools, math; import numpy as np; from PIL import Image; from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); O = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); A = [a for a in sys.argv[1:] if '=' not in a]; LO, HI = -20., 40.
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def look(places, n):
    """Four square pictures per place: ahead, right, behind, left (90 degrees each)."""
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=O.get('dist', '/home/claude/wt/v5/game/dist'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); out = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_context(viewport=dict(width=n, height=n), device_scale_factor=float(O.get('dsf', 1))).new_page(); p.on('pageerror', lambda e: print('!!', str(e)[:300])); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&full&course={O.get("land", "mill")}&plain=1'); p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=900000)
        for s, u, h in places:
            F = []
            for k in range(4):
                p.evaluate("""([s, u, h, k]) => { const { o, land, show } = window.__course; show.stop(); const e = [...land.road.place(s, u, h, [0, 0, 0])], a = k * Math.PI / 2; o.eye = e; o.look = [e[0] + Math.sin(a), e[1], e[2] + Math.cos(a)]; o.focal = 0.5; show.step(0.02); show.step(0.02); }""", [s, u, h, k]); p.wait_for_timeout(200); F.append(np.asarray(Image.open(io.BytesIO(p.screenshot(timeout=240000))).convert('RGB'), 'f4'))
            out.append(F); print('seen', s, u, flush=True)
        b.close()
    return out
def strip(F, w, turn=0.):
    h = int(round(w * (HI - LO) / 360)); az, el = np.meshgrid(np.radians((np.arange(w) + .5) / w * 360 - 180 + turn), np.radians(HI - (np.arange(h) + .5) / h * (HI - LO))); d = np.stack([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)], -1); n = F[0].shape[0]; out = np.zeros((h, w, 3), 'f4')
    for k in range(4):                                       # (seen from inside: to the right of what lies ahead at +z is -x)
        a = k * math.pi / 2; f = np.array([math.sin(a), 0, math.cos(a)]); r = np.array([-math.cos(a), 0, math.sin(a)]); z = d @ f; x, y = d @ r / np.maximum(z, 1e-6), d[..., 1] / np.maximum(z, 1e-6); m = (z > 0) & (np.abs(x) <= 1.0001); i, j = np.clip((x * .5 + .5) * n - .5, 0, n - 1.001), np.clip((.5 - y * .5) * n - .5, 0, n - 1.001); i0, j0 = i.astype(int), j.astype(int); fi, fj = (i - i0)[..., None], (j - j0)[..., None]; G = F[k]; c = (G[j0, i0] * (1 - fi) + G[j0, i0 + 1] * fi) * (1 - fj) + (G[j0 + 1, i0] * (1 - fi) + G[j0 + 1, i0 + 1] * fi) * fj; out[m] = c[m]
    return Image.fromarray(np.clip(out + .5, 0, 255).astype('u1'))
P = lambda t: [tuple(float(x) for x in (q.split(':') + ['1.5'])[:3]) for q in t.split(',')]
if A[0] == 'try':
    places = P(O.get('at', '20:6,70:-6,120:6,170:-6,220:6,280:-6,340:6,400:-6')); L = [strip(F, 1800) for F in look(places, 460)]; I = Image.new('RGB', (1800, sum(i.size[1] for i in L))); y = 0
    for i in L: I.paste(i, (0, y)); y += i.size[1]
    I.save(A[1], quality=88); print(I.size)
else:
    F = look(P(A[1]), 1024)[0]; I = strip(F, 2048, float(O.get('turn', 0)))
    if 'windows' in O: I = np.array(I); I[:, :int(2048 * (180 - 48) / 360)] = np.array(strip(F, 2048, float(O['windows'])))[:, :int(2048 * (180 - 48) / 360)]; I = Image.fromarray(I)     # (the windows lie in the left wall, the gate in front: they need not fit together)
    f = os.path.join(HERE, '../../game/assets/cars/garage.view.webp'); I.save(f, quality=82, method=6); I.save('/tmp/cars/view.jpg', quality=90); print(I.size, os.path.getsize(f) // 1024, 'KB')
