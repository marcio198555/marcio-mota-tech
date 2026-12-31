"""Real touches in a race: does the kart do what the finger says? python3 finger.py"""
import sys, io, json, threading, http.server, functools; from playwright.sync_api import sync_playwright
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory='/home/claude/wt/v5/game/dist')); threading.Thread(target=srv.serve_forever, daemon=True).start(); E = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, locale='fr', has_touch=True, is_mobile=True); p = c.new_page(); p.on('pageerror', lambda e: E.append(str(e)[:900]))
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&debug&lang=fr'); p.wait_for_function("() => window.__g", timeout=60000); p.evaluate("() => window.__g.openScreen('kart')"); p.wait_for_function("() => window.__g.kart.show && window.__g.kart.car && !document.querySelector('.kt-veil.on')", timeout=60000)
    p.evaluate("() => { void window.__g.kart.begin({ course: 'beach', trial: false }); }"); p.wait_for_function("() => window.__g.kart.view === 'race'", timeout=110000); p.evaluate("() => window.__g.kart.show.stop()")
    cdp = c.new_cdp_session(p); touch = lambda k, pts: cdp.send('Input.dispatchTouchEvent', {'type': k, 'touchPoints': [{'x': x, 'y': y, 'id': i} for i, x, y in pts]})
    st = lambda: p.evaluate("() => { const K = window.__g.kart, k = K.cast.me.kart; return JSON.stringify({ t: +K.race.t.toFixed(2), v: +k.v.toFixed(2), u: +k.u.toFixed(2), psi: +k.psi.toFixed(3), slide: k.slide, steer: +K.input.steer.toFixed(2), drift: K.input.drift, stick: !!K.stick, item: k.item, level: k.level }); }"); ff = lambda s: p.evaluate("(s) => window.__g.kart.ff(s)", s)
    ff(10.3); ff(1.5); print('straight  ', st())
    touch('touchStart', [(1, 120, 600)]); ff(.1); print('down      ', st()); touch('touchMove', [(1, 150, 600)]); ff(.4); print('30 right  ', st()); touch('touchMove', [(1, 90, 600)]); ff(.4); print('30 left   ', st()); touch('touchMove', [(1, 120, 600)]); ff(.3); print('middle    ', st()); touch('touchEnd', []); ff(.2); print('up        ', st())
    r = p.evaluate("() => { const r = document.querySelector('.kt-slide').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }"); print('button', r)
    touch('touchStart', [(1, 120, 600)]); touch('touchMove', [(1, 175, 600)]); touch('touchStart', [(1, 175, 600), (2, r[0], r[1])]); ff(.6); print('slide btn ', st()); ff(.7); print('more      ', st()); touch('touchEnd', [(1, 175, 600)]); ff(.2); print('let go    ', st()); touch('touchEnd', []); ff(.2); print('end       ', st())
    p.evaluate("() => { const K = window.__g.kart; K.cast.me.kart.item = 'turbo'; K.cast.me.kart.wait = 0; }"); ff(.1); q = p.evaluate("() => { const r = document.querySelector('.kt-item').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }"); touch('touchStart', [(3, q[0], q[1])]); touch('touchEnd', []); ff(.2); print('item used ', st())
    # both thumbs in the left half
    touch('touchStart', [(1, 100, 650)]); touch('touchMove', [(1, 46, 650)]); touch('touchStart', [(1, 46, 650), (2, 200, 400)]); ff(.5); print('2 fingers ', st()); touch('touchEnd', []); ff(.1); print('end       ', st())
    # keys
    p.keyboard.down('ArrowRight'); ff(.3); print('key right ', st()); p.keyboard.up('ArrowRight'); ff(.2); print('key up    ', st())
    # the page goes to the back, comes again
    p.evaluate("() => window.__g.kart.hide()"); print('paused    ', p.evaluate("() => window.__g.kart.paused")); p.locator('[data-do=goon]').click(); print('goes on   ', p.evaluate("() => !window.__g.kart.paused"))
    b.close()
print(E[:4])
