"""Cars in the garage, many looks in one browser: python3 shots.py OUT.jpg car[/toy|/-]:yaw:pitch:far:y[:x][:js] ... [dist= w=620 h=520 dsf=1 cols=4 ms=1500 q=extra&query]   ('-' = no driver)"""
import sys, io, http.server, threading, functools, json; from playwright.sync_api import sync_playwright; from PIL import Image
OUT = sys.argv[1]; KEYS = ('dist', 'w', 'h', 'dsf', 'cols', 'ms', 'q', 'keep', 'level', 'lite'); A = [a for a in sys.argv[2:] if a.split('=')[0] not in KEYS]; K = dict(a.split('=', 1) for a in sys.argv[2:] if a.split('=')[0] in KEYS)
w, h = int(K.get('w', 620)), int(K.get('h', 520))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=K.get('dist', '/home/claude/wt/v5/game/dist'))); threading.Thread(target=srv.serve_forever, daemon=True).start(); I = []; E = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=float(K.get('dsf', 1))); last = None; p = None
    for a in A:
        s = a.split(':'); name, _, toy = s[0].partition('/'); toy = toy or 'fox'; n = [float(x) if x else None for x in s[1:6]] + [None] * 5; yaw, pitch, far, y, x = [d if v is None else v for v, d in zip(n, (-36, 12, 3.9, -.62, 0))]; js = ':'.join(s[6:])
        if (name, toy) != last:
            if p: p.close()
            p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)[:900])); p.on('console', lambda m: E.append(m.text[:600]) if m.type == 'error' and 'ERR_' not in m.text else None)
            p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off{"" if "lite" in K else "&full"}&cars={name}' + ('&bare=1' if toy == '-' else f'&toy={toy}') + ('&' + K['q'] if 'q' in K else '')); p.wait_for_function("() => document.documentElement.dataset.cars === 'on'", timeout=90000); last = (name, toy)
        p.evaluate("([a, b, f, y, x, js]) => { const C = window.__cars; C.cam.set({ yaw: a * Math.PI / 180, pitch: b * Math.PI / 180, far: f, y, x }); if (js) new Function('C', js.replace(/~/g, '='))(C); }", [yaw, pitch, far, y, x, js]); p.wait_for_timeout(int(K.get('ms', 1500))); I.append(Image.open(io.BytesIO(p.screenshot(timeout=120000))).convert('RGB'))
    b.close()
if E: print('ERRORS', list(dict.fromkeys(E))[:4])
W, Hh = I[0].size; cols = min(int(K.get('cols', 4)), len(I)); S = Image.new('RGB', (cols * W, -(-len(I) // cols) * Hh))
for i, m in enumerate(I): S.paste(m, (i % cols * W, i // cols * Hh))
S.save(OUT, quality=90); [m.save(f'{OUT[:-4]}-{i}.png') for i, m in enumerate(I)] if 'keep' in K else None; print(S.size)
