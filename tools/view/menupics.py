"""The pictures of the menus that are taken out of the game itself, so that they always show the game as it is:
python3 menupics.py OUTDIR [parts=race,load,cars,isle,raft,seek,little,egg,ball] [course=beach,mill,…] [cars=kart,gt,…] [dist=…]   → OUTDIR/<name>-<n>.png (some to choose from) and OUTDIR/_<name>.jpg
python3 menupics.py put OUTDIR race=2 isle=0 …                           → the chosen ones into game/assets (sizes and names in PUT)
Run it again whenever toys, cars or lands look different."""
import sys, io, json, os, threading, http.server, functools, pathlib, traceback, time
from PIL import Image, ImageDraw, ImageFilter
R = pathlib.Path(__file__).resolve().parents[2]; AS = R / 'game/assets'
PUT = dict(race=('pics/k/home.webp', (1080, 480), 84), isle=('ui/isle.webp', (690, 600), 82), night=('ui/isle-night.webp', (690, 600), 82), raft=('ui/game-raft.webp', (960, 460), 82), seek=('ui/game-seek.webp', (960, 460), 82), little=('ui/game-little.webp', (960, 460), 82), egg=('ui/mode-3d-family.webp', (640, 720), 84), ball=('ui/mode-3d-pure.webp', (640, 720), 84))
for c in 'kart formula gt retro buggy duck monster shark rocketcar golden'.split(): PUT['car-' + c] = (f'pics/k/car-{c}.webp', (480, 320), 86)
LANDS = 'beach mill snow city canyon sweet jungle space reef manor castle clouds'.split()
for c in LANDS: PUT['load-' + c] = (f'race/{c}.webp', (720, 1280), 82); PUT['small-' + c] = (f'pics/k/c-{c}.webp', (480, 300), 84)
if sys.argv[1] == 'put':
    D = pathlib.Path(sys.argv[2])
    for a in sys.argv[3:]:
        n, k = a.split('='); f, (w, h), q = PUT[n]
        if n.startswith('car-'): Image.open(D / f'{n}-{k}.png').convert('RGBA').resize((w, h), Image.LANCZOS).save(AS / f, quality=q, alpha_quality=92, method=6); print(f, (AS / f).stat().st_size); continue
        i = Image.open(D / f'{n}-{k}.png').convert('RGB'); s = max(w / i.width, h / i.height); i = i.resize((round(i.width * s), round(i.height * s)), Image.LANCZOS); x, y = (i.width - w) // 2, (i.height - h) // 2
        i = i.crop((x, y, x + w, y + h)).filter(ImageFilter.UnsharpMask(.7, 40, 1))
        if n.startswith('load-'):                                                   # the name of the circuit is written over the lower third: the start line stands above it (the road below is its own mirror, under the dark of the card)
            up = round(h * float(os.environ.get('LOAD_UP', .12))); j = Image.new('RGB', (w, h)); j.paste(i.crop((0, up, w, h)), (0, 0)); j.paste(i.crop((0, h - up, w, h)).transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(3)), (0, h - up)); i = j
        i.save(AS / f, quality=q, method=6); print(f, (AS / f).stat().st_size)
    sys.exit()
from playwright.sync_api import sync_playwright
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); K = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a); DIST = K.get('dist', str(R / 'game/dist'))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def copyfile(self, s, o):
        try: super().copyfile(s, o)
        except (BrokenPipeError, ConnectionResetError): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
GL = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
def sheet(name, I):
    if not I: return
    w = 640; h = round(I[0].height * w / I[0].width); n = 3; Z = Image.new('RGB', (n * (w + 6), -(-len(I) // n) * (h + 6)), '#777')
    for k, i in enumerate(I): i.save(OUT / f'{name}-{k}.png'); j = i.resize((w, h), Image.LANCZOS); ImageDraw.Draw(j).text((8, 6), f'{name} {k}', fill='#fff', stroke_width=2, stroke_fill='#000'); Z.paste(j, (k % n * (w + 6), k // n * (h + 6)))
    Z.save(OUT / f'_{name}.jpg', quality=88); print(name, len(I), flush=True)
def page(b, w, h, dsf, url, save=None):
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, has_touch=True, locale='en'); p = c.new_page(); p.errs = []; p.on('pageerror', lambda e: p.errs.append(str(e)[:400]))
    if save: p.add_init_script("localStorage['fletch.save.v1'] = " + json.dumps(json.dumps(save)))
    p.goto(BASE + url); return p
def snap(p, ms=350): p.wait_for_timeout(ms); return Image.open(io.BytesIO(p.screenshot(timeout=240000))).convert('RGB')

# the wedge: the fox in front, the others left and right behind him; the camera low before them, looking back at them
WEDGE = """([s0, C]) => { const R = window.__race, D = window.__course, o = D.o, road = D.land.road, F = R.cast.fx, W = [[0, 0], [-2.0, -2.1], [-2.3, 2.1], [-4.3, -.4], [-5.0, -3.4], [-5.2, 3.3], [-7.0, 1.5], [-7.6, -2.0]];
  R.race.karts.forEach((k, i) => Object.assign(k, { s: road.wrap(s0 + W[i][0]), u: W[i][1], v: 11, psi: (i % 2 ? 1 : -1) * .05 * (i > 0), air: false, h: 0, vh: 0 })); R.cast.look('race'); R.ff(.1); F.clear(); R.ff(.13);       // they drive on from their places, so what flies about stays behind them
  const me = R.race.karts[0], e = [0, 0, 0], l = [0, 0, 0], [ahead, side, high, back, aim, focal] = C; road.place(me.s + ahead, me.u + side, high, e); road.place(me.s - back, me.u, aim, l); o.eye = e; o.look = l; o.focal = focal;
  const own = () => { Object.assign(R.cast.cam, { eye: e, look: l, focal }); D.land.aim(R.cast.cam, innerWidth / innerHeight); }; R.cast.mode = 'end'; own(); D.land.sees = () => true; R.ff(1 / 60); own();   // the scene is seen from here, not from behind the first of them
  for (const b of R.cast.bodies) { const L = b.toy && b.toy.life; if (!L) continue; for (let i = 0; i < 90; i++) L.step(1 / 60); Object.assign(L, { blinkT: -1, nextBlink: 99, giggleT: -1 }); L.look && L.look(0, .1, .2); L.step(1 / 60); }
  for (const b of R.cast.bodies) { Object.assign(b.car, { on: true, gone: 0, level: 0 }); b.toy && Object.assign(b.toy, { hidden: false, gone: 0, level: 0 }); }       // (without this only those are drawn whom the camera of the race had seen)
  R.ff(0); }"""
def race(b):
    I = []
    for course, spots in ((K.get('course', 'beach'), (8, 60)),):
        p = page(b, 720, 320, 1.5, f'?ads=off&course={course}&race=1&me=0&toys=fox,panda,lion,rabbit,frog,penguin,teddy,koala&cars=formula,kart,gt,retro,buggy,duck,monster,shark'); p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=900000); print('land there', flush=True); p.evaluate("() => window.__race.ff(4.2)")
        for s in spots:
            for cam in ((3.9, -1.0, .85, 3.0, 1.0, 1.0), (3.4, 1.15, .72, 3.2, 1.05, .92)): p.evaluate("([s, C, W]) => (eval(W))([window.__course.land.info.start + s, C])", [s, list(cam), WEDGE]); I.append(snap(p, 500))
        print(course, p.errs[:2], flush=True)
    sheet('race', I)
def load(b):
    """The picture while a circuit loads, and its card (parts=load course=beach,mill,…): the start, upright → load-<course>-<n>.png; its views of the flight, nobody on the road → small-<course>-<n>.png"""
    for course in K.get('course', 'beach').split(','):
        I = []; t = time.time(); p = page(b, 360, 640, 2, f'?ads=off&course={course}&race=1&me=0&toys=fox,panda,lion,rabbit,frog,penguin,teddy,koala&cars=kart,formula,gt,retro,buggy,duck,monster,shark'); p.wait_for_function("() => document.documentElement.dataset.course === 'on'", timeout=900000); print(course, 'there', round(time.time() - t), 's', flush=True)
        p.evaluate("() => window.__race.ff(4.2)")
        for cam in ((4.8, -.5, 1.25, 6.0, 1.4, .98), (4.3, .75, 1.05, 5.0, 1.45, .92), (5.6, -.9, 1.7, 7.0, 1.35, 1.1)): p.evaluate("([s, C, W]) => (eval(W))([window.__course.land.info.start + s, C])", [float(K.get('at', 4)), list(cam), WEDGE]); I.append(snap(p, 500))
        sheet('load-' + course, I); I = []; p.set_viewport_size({'width': 480, 'height': 300}); p.wait_for_timeout(700)
        V = p.evaluate("() => { for (const b of window.__race.cast.bodies) { b.car.on = false; b.toy && (b.toy.hidden = true); } window.__race.cast.mode = 'fly'; return (window.__course.land.info.tour || []).map((v) => [[v[0], v[1], v[2]], [v[3], v[4], v[5]]]); }")
        for eye, look in V[:5]: p.evaluate("([e, l]) => { const o = window.__course.o; o.eye = e; o.look = l; o.focal = 1.05; window.__race.ff(0); }", [eye, look]); I.append(snap(p, 500))
        print(course, len(V), 'views', p.errs[:2], round(time.time() - t), 's', flush=True); sheet('small-' + course, I); p.context.close()
CARS = 'kart formula gt retro buggy duck monster shark rocketcar golden'.split()
def cars(b):
    """Every car alone, cut out (the lists of the results): taken twice, before black and before white; what differs is the ground → car-<name>-0.png"""
    import numpy as np
    from PIL import ImageChops
    for name in (K['cars'].split(',') if 'cars' in K else CARS):
        p = page(b, 480, 320, 2, f'?ads=off&cars={name}&bare=1&plain=1&steer=.26'); p.wait_for_function("() => document.documentElement.dataset.cars === 'on'", timeout=300000)
        p.evaluate("""() => { const C = window.__cars, gl = C.room.gl, own = gl.clearColor.bind(gl), fly = C.room.draw.bind(C.room); window.__bg = 0; gl.clearColor = () => own(window.__bg, window.__bg, window.__bg, 1); C.room.set = () => {}; C.room.before = () => {}; C.room.seenNow = false; const line = gl.drawArrays.bind(gl); C.room.draw = (...a) => { gl.drawArrays = () => {}; fly(...a); gl.drawArrays = line; };
          C.cam.set({ yaw: -38 * Math.PI / 180, pitch: 13 * Math.PI / 180, far: 3.6, y: -.62, x: 0, z: 0 }); }"""); I = []
        for g in (0, 1): p.evaluate('(g) => { window.__bg = g; }', g); I.append(np.asarray(snap(p, 900), float))
        al = 1 - np.clip((I[1] - I[0]).mean(2) / 255., 0, 1); al = np.where(al > .985, 1, np.where(al < .02, 0, al)); rgb = np.where(al[..., None] > .02, I[0] / np.maximum(al[..., None], .02), 0).clip(0, 255); rgb = 255 * np.clip(1.12 * (rgb / 255) ** .74, 0, 1); im = Image.fromarray(np.dstack([rgb, al * 255]).astype('uint8'), 'RGBA'); box = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
        if not box or box[2] - box[0] > 950: print('!!', name, 'no clear ground', box, p.errs[:2], flush=True); p.context.close(); continue
        im = im.crop(box); q = min(912 / im.width, 608 / im.height); im = im.resize((round(im.width * q), round(im.height * q)), Image.LANCZOS); Z = Image.new('RGBA', (960, 640)); Z.paste(im, ((960 - im.width) // 2, 620 - im.height)); Z.save(OUT / f'car-{name}-0.png'); print('car', name, box, p.errs[:1], flush=True); p.context.close()
SV = {'v': 1, 'level': 60, 'wins': 59, 'born': 40, 'pics': {str(i): 3 for i in range(1, 30)}, 'settings': {'style': 'family', 'view': '2d', 'theme': 'light', 'clock': False}, 'seen': {'offer3d': True, 'isle': True}, 'isle': {'told': 3}}
CLEAN = ".is-ui, .is-page > *:not(canvas):not(.is-view), .is-hud, .is-tip, .is-bar { opacity: 0 !important }"
def island(p):
    p.wait_for_function('() => window.__g', timeout=60000); p.evaluate("() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }"); p.evaluate("async () => { const h = Object.keys(await (await fetch('assets/toys/toys.json')).json()); __g.store.data.isle.here = h.slice(0, 40); __g.openScreen('isle'); }"); p.wait_for_function("() => __g.isle.life && document.querySelector('.is-page.on')", timeout=240000)
    p.evaluate("() => { const I = __g.isle; window.ff = (secs, dt = 1 / 30) => { const s = I.show.stage, d = s.draw; s.draw = () => {}; for (let i = 0; i < Math.round(secs / dt); i++) I.show.step(dt); s.draw = d; I.show.step(.0001); I.show.stop(); }; I.show.stop(); }")
def isle(b):
    p = page(b, 460, 400, 1.5, '?debug&nolite&ads=off', SV); island(p); p.add_style_tag(content=CLEAN)
    for name, hour, dark in (('isle', 'day', 0), ('night', 'night', 1)): p.evaluate("([h, d]) => { __g.isle.hour = h; __g.isle.dark = d; ff(3); }", [hour, dark]); sheet(name, [snap(p, 500)])
    print(p.errs[:2])
def game(kind, n, secs, cams, before='', pose=''):
    """cams: how the camera stands for the picture: (distance as a part of the usual one, degrees from above, degrees to the side, how much higher it looks);
    before: what the save says before the game begins; pose: what has happened in it (G: the game)."""
    def f(b):
        p = page(b, 640, 307, 1.5, '?debug&nolite&ads=off', SV); island(p); p.evaluate(f"async () => {{ __g.isle.hour = 'day'; __g.isle.dark = 0; ff(1); __g.isle.show.play(); {before} await __g.isle.play('{kind}', {n}); }}"); p.wait_for_timeout(2500); p.add_style_tag(content=CLEAN); I = []
        if pose: p.evaluate("() => { __g.isle.show.stop(); ff(1); const G = __g.isle.game.game; " + pose + " }")
        p.evaluate("(s) => { __g.isle.show.stop(); ff(s); const c = __g.isle.cam; window.__cam = { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch, far: c.far }; }", secs)
        for far, pitch, side, up in cams: p.evaluate("([f, a, s, u]) => { const c = __g.isle.cam, o = window.__cam, r = Math.PI / 180; ff(.6); c.set({ x: o.x, z: o.z, y: o.y + u, yaw: o.yaw + s * r, pitch: a * r, far: o.far * f }); __g.isle.show.step(.0001); __g.isle.show.stop(); }", [far, pitch, side, up]); I.append(snap(p, 400))
        print(kind, p.errs[:2]); sheet(kind, I)
    return f
def egg(style, level):
    def f(b):                                                                      # an egg (or a ball of stone) that opens arrow by arrow: the picture is chosen from its moments
        name = 'egg' if style == 'family' else 'ball'; sv = json.loads(json.dumps(SV)); sv['settings'].update(style=style, view='3d'); sv['d3'] = {style: {'level': level, 'stars': {}}}; p = page(b, 400, 640, 2, '?debug&nolite&ads=off', sv); p.wait_for_function('() => window.__g', timeout=60000); p.evaluate("() => { __g.store.data.settings.hard = 1; __g.mode3.start(); }")
        p.wait_for_function("() => { const q = __g.mode3.page && __g.mode3.page.play; return !!(q && q.open); }", timeout=120000); p.wait_for_timeout(1500); p.add_style_tag(content='.box-page > *:not(canvas):not(:has(canvas)) { opacity: 0 !important } .box-top, .box-names, .box-foot, .box-bar, .box-hint, .box-fx { opacity: 0 !important }'); I = []
        for k in range(16):
            n = p.evaluate("() => { const q = __g.mode3.page && __g.mode3.page.play; if (!q) return 0; const f = q.board.frees(); if (f.length) q.tap(f[0]); return f.length; }"); p.wait_for_timeout(420)
            if k >= 3 and k % 2: I.append(snap(p, 900))
            if not n: break
        print(name, p.errs[:2]); sheet(name, I)
    return f
P = dict(race=race, load=load, cars=cars, isle=isle, raft=game('raft', 6, 4, ((.52, 20, -22, .7), (.44, 19, -26, .5), (.46, 22, 24, .45))),
         seek=game('seek', 1, 3, ((.40, 12, -16, .12), (.36, 10, 14, .14), (.44, 15, -34, .1), (.40, 12, 30, .12)), pose="const H = G.seek.hero, Y = __g.isle.cam.yaw, at = (r, a) => [H.x + Math.sin(Y + a) * r, H.z + Math.cos(Y + a) * r]; H.yaw = Y + .25; G.seek.hiders.slice(0, 4).forEach((h, i) => { [h.x, h.z] = at([1.25, 1.5, 2.3, 2.1][i], [2.45, -2.5, 2.95, -3.0][i]); h.yaw = Y; });"),
         little=game('little', 4, 4, ((.72, 26, 18, .3), (.60, 20, -14, .4), (.66, 24, 12, .2)), before="__g.store.data.isle.little = { boards: 12, step: 4, calm: 0, toys: 30, on: false };", pose="G.bag = ['rabbit', 'panda', 'teddy', 'penguin']; [0, 1, 3].forEach((n) => G.happened({ what: 'pop', x: 0, z: 0, n }));"), egg=egg('family', 6), ball=egg('pure', 5))
with sync_playwright() as pw:
    b = pw.chromium.launch(args=GL)
    for k in K.get('parts', ','.join(P)).split(','):
        t = time.time()
        try: P[k](b)
        except Exception as e:
            print('!!', k, str(e).split('\n')[0][:200], flush=True)
            for c in b.contexts:
                for q in c.pages:
                    print('   errors of the page:', getattr(q, 'errs', [])[:3])
                    try: q.screenshot(path=str(OUT / f'failed-{k}.png'), timeout=30000)
                    except Exception: pass
        for c in list(b.contexts): c.close()
        print(k, round(time.time() - t), 's', flush=True)
    b.close()
