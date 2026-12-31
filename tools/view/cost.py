"""What a picture of a race costs, in two versions of the game: python3 cost.py 'course=beach&race=1&me=0' NAME=dist-folder [NAME=dist-folder ...] [w=412 h=860 dpr=1 n=10]
(a machine without a graphics chip counts points and pixels alike, so this is only good for comparing)"""
import sys, json, threading, http.server, functools; from playwright.sync_api import sync_playwright
Q = sys.argv[1]; O = dict(a.split('=', 1) for a in sys.argv[2:]); K = {k: float(O.pop(k, d)) for k, d in (('w', 412), ('h', 860), ('dpr', 1), ('n', 10))}
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
with sync_playwright() as pw:
    for name, dist in O.items():
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=dist)); threading.Thread(target=srv.serve_forever, daemon=True).start()
        b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_context(viewport={'width': int(K['w']), 'height': int(K['h'])}, device_scale_factor=K['dpr']).new_page(); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&{Q}'); p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=900000)
        for secs, view in ((0.3, 'grid'), (6, 'race'), (4, 'race'), (5, 'race')):
            r = p.evaluate("""([secs, view, n]) => { const R = window.__race, gl = R.stage.gl, px = new Uint8Array(4); R.cast.look(view); R.ff(secs); const T = []; for (let i = 0; i < n; i++) { const t = performance.now(); R.ff(1 / 60); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(performance.now() - t); } T.sort((a, b) => a - b); return { ms: Math.round(T[n >> 1]), cars: R.cast.fleet.stats, land: window.__course.land.stats }; }""", [secs, view, int(K['n'])]); print(name, view, json.dumps(r), flush=True)
        b.close()
