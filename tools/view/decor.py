"""Pictures of a land of the races, one browser for all of them: view.py OUT.jpg id 's12' 's40' 'x,y,z>x,y,z@focal' ... [dist= w= h= dpr= cols= keep=1 race=0|1 q=extra t=secs]
's12': the race at 12 units along the road (view of the driver's camera); 'r12:u,high,back,ahead': from the road without karts; 'a>b': from anywhere"""
import sys, io, os, json, threading, http.server, functools; from PIL import Image, ImageDraw; from playwright.sync_api import sync_playwright
OUT, ID = sys.argv[1], sys.argv[2]; K = ('w', 'h', 'dpr', 'cols', 'keep', 'dist', 'race', 'q', 't', 'js', 'label'); O = dict(a.split('=', 1) for a in sys.argv[3:] if a.split('=')[0] in K); V = [a for a in sys.argv[3:] if a.split('=')[0] not in K]
W, H, D, COLS = int(O.get('w', 412)), int(O.get('h', 860)), float(O.get('dpr', 1)), int(O.get('cols', 6)); RACE = O.get('race', '1') == '1'
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=O.get('dist') or next(d for d in ('/home/claude/wt/t-decor/game/dist', '/home/claude/wt/v5/game/dist') if os.path.exists(d)))); threading.Thread(target=srv.serve_forever, daemon=True).start(); pics, E = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D).new_page(); p.on('pageerror', lambda e: E.append(str(e)[:1500])); p.on('console', lambda m: E.append(m.text[:1500]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off&course={ID}{"&race=1&me=0" if RACE else ""}{O.get("q", "")}')
    try: p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=240000)
    except Exception as e: print(E[:4]); raise
    if RACE: p.evaluate("() => { const R = window.__race; R.ff(4.2); R.cast.look('race'); }")
    if O.get('js'): p.evaluate(O['js'])
    def aim(v):
        if v[0] == 's': p.evaluate("(s) => { const R = window.__race, o = window.__course.o; o.eye = o.look = undefined; R.race.karts.forEach((k, i) => { k.s = s - (i ? i * 2.6 - 9 : 0); k.u = (i % 2 ? 1 : -1) * (i ? 1.2 : 0.3); k.v = 11; k.psi = 0; k.air = false; k.h = 0; k.vh = 0; }); R.cast.first = true; R.ff(0.55); }", float(v[1:]))
        elif v[0] == 't': p.evaluate("(i) => { const o = window.__course.o, t = window.__course.land.info.tour[i]; o.eye = t.slice(0, 3); o.look = t.slice(3, 6); o.focal = 0.82; if (window.__race) window.__race.ff(0); }", int(v[1:]))      # the flight before the race
        elif v[0] == 'r': s, _, r = v[1:].partition(':'); u, hi, ba, ah = ([float(x) for x in r.split(',')] + [0, 1.7, 3.6, 7][len(r.split(',')):])[:4] if r else (0, 1.7, 3.6, 7); p.evaluate(f"() => {{ const o = window.__course.o, P = window.__course.land.road; const e = [0,0,0], l = [0,0,0]; P.place({s} - {ba}, {u}, {hi}, e); P.place({s} + {ah}, {u}, 0.5, l); o.eye = e; o.look = l; o.focal = .82; {'window.__race.ff(0);' if RACE else ''} }}")
        else: v_, _, f = v.partition('@'); e, l = v_.split('>'); p.evaluate(f"() => {{ const o = window.__course.o; o.eye = [{e}]; o.look = [{l}]; o.focal = {float(f or .82)}; {'window.__race.ff(0);' if RACE else ''} }}")
    for v in V:
        try: aim(v)
        except Exception as e: print(v, 'FAILED', str(e)[:300], flush=True)
        p.wait_for_timeout(int(float(O.get('t', .35)) * 1000)); pics.append(Image.open(io.BytesIO(p.screenshot(timeout=180000))).convert('RGB'))
        print(v, p.evaluate("() => JSON.stringify(window.__course.land.stats)"), flush=True)
    b.close()
if E: print('ERRORS', E[:6])
w, h = pics[0].size; n = min(COLS, len(pics)); I = Image.new('RGB', (w * n + 6 * (n - 1), (h + 6) * -(-len(pics) // n) - 6), '#101a4a')
for i, q in enumerate(pics):
    if O.get('label', '1') == '1': ImageDraw.Draw(q).text((6, 4), f'{ID} {V[i]}'[:60], fill='white', stroke_width=2, stroke_fill='black')
    I.paste(q, (i % n * (w + 6), i // n * (h + 6)))
I.save(OUT, quality=90); print(I.size); [q.save(f'{OUT[:-4]}-{i}.png') for i, q in enumerate(pics)] if 'keep' in O else None
