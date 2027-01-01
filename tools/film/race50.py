"""race50.py SCENE v|h [stills t,t,...] : one scene of the film of the races (5.0), picture by picture from the real game, with its own sounds.
SCENE: start | garage | podium | race:<course>:<s>:<seconds>[:<what>]   what: slide, item=arrow3@1.0, place=3 … joined with +
SHARP: pixels for one of the page (3 = 1080 x 1920 standing). OUT: folder, DIST: a built game. Writes <scene>-<shape>.mp4 and .wav (no music in it)."""
import sys, os, json, base64, subprocess, time, threading, http.server, functools, wave
import numpy as np
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); SCENE, WIDE = sys.argv[1], sys.argv[2] == 'h'; STILLS = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
DIST = os.environ.get('DIST', os.path.normpath(HERE + '/../../game/dist')); OUT = os.environ.get('OUT', '/tmp/race50'); os.makedirs(OUT, exist_ok=True)
FPS = 30; W, H = (800, 450) if WIDE else (360, 640); D = float(os.environ.get('SHARP', '2.4' if WIDE else '3')); TAG = SCENE.replace(':', '-').replace('=', '').replace('@', '_').replace('+', '_') + ('-h' if WIDE else '-v'); LANG = os.environ.get('FILM_LANG', 'fr')
CHIP = open(f'{HERE}/../e2e_back.py', encoding='utf8').read().split('CHIP = """')[1].split('"""')[0]
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start(); BASE = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
K = '__g.kart'
DRIVER = """(o) => { const K = __g.kart, race = K.race, cast = K.cast; if (!race || !cast || K.view !== 'race') return ''; const k = cast.me.kart; if (race.t <= 0) return 'wait';
  const look = 4 + k.v * 0.36, bend = (d) => race.road.bend(k.s + d); let want = Math.atan2(race.best(k.s + look) - k.u, look * 0.8);
  const slide = o.slide && Math.abs(bend(3)) > 0.040 && k.v > 7 && !k.air && !k.spin;
  if (slide && !K.holds.size) { K.hop = true; K.holds.add(-9); K.__side = Math.sign(bend(3)); }
  if (K.holds.size && (Math.abs(bend(2)) < 0.018 || Math.sign(bend(2)) !== K.__side)) K.holds.clear();
  let w = Math.max(-1, Math.min(1, (want - k.psi) * 2.4 + (bend(1.5) * k.v * 0.45) / 1.95)); if (K.holds.size && k.slide) w = Math.max(-1, Math.min(1, K.__side * 0.45 + (want - k.psi) * 1.6));
  K.stick = { id: -9, x0: 0, x: Math.sign(w) * Math.abs(w) ** 0.8 * 54, y: 0 };
  for (const it of o.items || []) if (!it.done && race.t >= o.t0 + it.at - 0.9 && !it.got) { it.got = true; k.item = it.what; k.many = 3; }
  for (const it of o.items || []) if (it.got && !it.done && race.t >= o.t0 + it.at) { if (!k.item) it.done = true; else if (!it.last || race.t - it.last > 0.42) { K.use = true; it.last = race.t; if (!String(it.what).endsWith('3')) it.done = true; } }
  return [race.t.toFixed(2), k.s.toFixed(1), k.u.toFixed(2), k.v.toFixed(1), k.place, k.item, k.slide, k.rough].join(' '); }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('CHANNEL') or None, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--hide-scrollbars'])
    c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, locale=LANG, has_touch=True, is_mobile=True); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e)[:400])); ev = pg.evaluate; pg.set_default_timeout(180000)
    cdp = c.new_cdp_session(pg); shot = lambda q=95: base64.b64decode(cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': q, 'optimizeForSpeed': True, 'clip': dict(x=0, y=0, width=W, height=H, scale=1)})['data'])
    pg.add_init_script(CHIP); pg.add_init_script('window.__soundLength=60'); pg.add_init_script(path=f'{HERE}/clock30.js'); pg.add_init_script(path=f'{HERE}/fakeaudio.js'); pg.goto(BASE + f'?ads=off&debug&nolite&lang={LANG}')
    def quiet(ms, real=300, step=40):
        for _ in range(int(ms // step)): ev(f'() => __step({step})')
        pg.wait_for_timeout(real)
    def until(js, secs=170, step=33):
        t = time.time()
        while not ev(f'() => !!({js})'):
            ev(f'() => __step({step})'); pg.wait_for_timeout(15); assert time.time() - t < secs, (js, er[:3], ev(f'() => {K}.view'))
    st = dict(n=0, t0=time.time())
    ff = None if STILLS else subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', f'{OUT}/{TAG}.mp4'], stdin=subprocess.PIPE)
    def frame(o=None):
        now = st['n'] / FPS
        if o is not None: st['say'] = ev(DRIVER, o)
        ev(f'() => __step({1000 / FPS})')
        if ff: ff.stdin.write(shot())
        elif any(abs(s - now) < .5 / FPS for s in STILLS): open(f'{OUT}/{TAG}-{now:05.2f}.jpg', 'wb').write(shot(90)); print(f'{now:.2f}', st.get('say', ''), f'{time.time() - st["t0"]:.0f} s', flush=True)
        st['n'] += 1
    until('window.__g'); quiet(400, 500)
    ev("""(l) => { __g.setSave({ level: 60, wins: 59, born: 30, pics: { 1: 3, 2: 3, 3: 3, 4: 3 }, seen: { lock: true, fog: true, bomb: true, zoom: true, duel: true }, settings: { sound: true, melody: true, music: false, haptics: false, lang: l, style: 'family' }, kart: { coins: 640, races: 12, wins: 4, car: 'formula', cars: ['kart', 'gt', 'retro', 'formula', 'shark', 'buggy', 'monster', 'duck', 'golden'], seen: ['steer', 'start', 'slide', 'item', 'cups', 'hop', 'trick', 'auto'], help: false, auto: true, speed: 2 } }); }""", LANG)
    quiet(200, 300); ev('() => { __g.unlock && __g.unlock(); __g.sfx.unlock && __g.sfx.unlock(); }'); what = SCENE.split(':')
    def pick(car, toy='fox'): ev(f"([c, t]) => {{ const S = __g.store.data.kart; S.car = c; S.toy = t; }}", [car, toy])
    CARS = dict(beach='formula', mill='retro', snow='buggy', city='gt', canyon='monster', sweet='duck', jungle='shark', space='golden')
    if what[0] == 'race' or what[0] == 'start': pick(CARS.get(what[1] if len(what) > 1 else 'beach', 'formula'))
    a = 0
    if what[0] == 'isle':  # 5.0: the island of the toys, as it opens
        ev("() => { const S = __g.store.data; S.isle = Object.assign(S.isle || {}, { told: 255, here: (S.isle && S.isle.here || []).concat(['fox', 'heart', 'catface', 'dogface', 'teddy', 'bee', 'whale']) }); __g.openScreen('isle'); }"); until("document.querySelector('.is-page.on') && __g.isle.active", 170); quiet(float(what[2]) * 1000 if len(what) > 2 else 2400, 800); a = ev('() => __now()')
        for _ in range(int(float(what[1]) * FPS) if len(what) > 1 else 150): frame()
    else: ev("() => __g.openScreen('kart')"); until(f"{K}.view === 'garage' && document.querySelector('.kt-dock') && {K}.car && !document.querySelector('.kt-veil.on')"); quiet(1500, 600)
    if what[0] == 'garage':
        a = ev('() => __now()'); beat = 60 / 112 * 2
        for i in range(int(6.6 * FPS)):
            if i and i % round(beat * FPS) == 0: ev("() => { const b = document.querySelector('.kt-page [data-do=next], .kt-page [data-do=right], .kt-arrow.r, .kt-nav.r'); if (b) b.click(); }")
            frame()
    elif what[0] in ('start', 'race'):
        course = what[1] if len(what) > 1 else 'beach'; ev(f"(c) => {{ void {K}.begin({{ course: c, trial: false }}); }}", course); until(f"{K}.view === 'race' && {K}.race && !document.querySelector('.kt-veil.on')")
        if what[0] == 'start':
            a = ev('() => __now()'); o = dict(slide=True)
            for _ in range(int(float(what[2]) * FPS) if len(what) > 2 else 330):
                frame(o)
                if 'go' not in st and ev(f'() => {K}.race.t > 0'): st['go'] = st['n'] / FPS
        else:
            s0, secs = float(what[2]), float(what[3]); o = dict(slide=False, items=[], t0=1e9)
            for w in (what[4].split('+') if len(what) > 4 else []):
                if w == 'slide': o['slide'] = True
                elif w.startswith('item='): n, _, t = w[5:].partition('@'); o['items'].append(dict(what=n, at=float(t or .6)))
                elif w.startswith('u='): o['u'] = float(w[2:])
            ev(f"() => {{ {K}.left = 0.05; {K}.cast.look('race'); }}"); until(f'{K}.race.t > 0.2')
            ev(f"""([s0, back]) => {{ const R = {K}.race, me = {K}.cast.me.kart, L = R.road.L; const others = R.karts.filter((k) => k !== me); const put = (k, d, u) => {{ const way = s0 + d - {K}.land.info.start; k.way = way; k.s = ((s0 + d) % L + L) % L; k.u = u; k.v = 12.5; k.psi = 0; k.air = false; k.h = k.vh = 0; k.spin = 0; }};
              put(me, 0, 0.2); [[5.2, -1.1], [8.4, 1.2], [11.5, -0.4], [15, 1.0], [-2.6, 1.3], [-4.6, -1.0], [22, 0]].forEach(([d, u], i) => others[i] && put(others[i], d, u)); {K}.cast.first = true; for (const b of {K}.cast.bodies) {{ b.s0 = b.kart.s; b.u0 = b.kart.u; }} }}""", [s0 - 14, 0])
            if os.environ.get('CLOCK'): ev(f"(t) => {{ {K}.show.clock = t; }}", float(os.environ['CLOCK']) - 34 / FPS)
            for _ in range(34): ev(DRIVER, o); ev(f'() => __step({1000 / FPS})')
            o['t0'] = ev(f'() => {K}.race.t'); a = ev('() => __now()')
            for _ in range(int(secs * FPS)): frame(o)
    elif what[0] == 'podium':
        ev(f"() => {{ {K}.startCup('sun'); }}"); until(f"{K}.view === 'race'"); ev(f"() => {{ const K = {K}; K.sound.stop(); K.tour.at = 4; const me = K.tour.grid.find((g) => g.person).toy; K.tour.grid.forEach((g, i) => (K.tour.points[g.toy] = g.toy === me ? 48 : 40 - i * 4)); K.nextRound(); }}"); until("document.querySelector('.kt-final')"); a = ev('() => __now()')
        for _ in range(int(6.5 * FPS)): frame()
    if ff:
        ff.stdin.close(); ff.wait(); raw = ev('() => __sound()')
        if raw: q = np.frombuffer(base64.b64decode(raw), np.int16).reshape(-1, 2)[round(a * 48):round((a + st['n'] / FPS * 1000) * 48)]; w = wave.open(f'{OUT}/{TAG}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(q.tobytes()); w.close()
    if 'go' in st: json.dump(dict(go=st['go']), open(f'{OUT}/{TAG}.json', 'w'))
    print(TAG, st['n'], 'pictures', f'{time.time() - st["t0"]:.0f} s', er[:3]); b.close()
