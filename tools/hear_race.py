"""python3 hear_race.py OUT course[,course …] [secs=45] [car=…]   races by itself on these circuits, in the time of the clock but without pictures, and
records everything one hears: OUT/<course>.wav, with a log of what was played (which file, which sound, when)."""
import base64, functools, http.server, json, os, subprocess, sys, threading, time
from playwright.sync_api import sync_playwright
OUT, COURSES = sys.argv[1], sys.argv[2].split(',')
o = dict(a.split('=', 1) for a in sys.argv[3:] if '=' in a)
DIST = o.get('dist', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../game/dist'))
os.makedirs(OUT, exist_ok=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=DIST))
threading.Thread(target=srv.serve_forever, daemon=True).start()
SPY = """(() => { const real = AudioNode.prototype.connect; window.__tapes = [];
 AudioNode.prototype.connect = function (to, ...r) { const x = real.call(this, to, ...r);
  if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext) && !this.context.__tape) { const c = this.context; c.__tape = c.createMediaStreamDestination(); window.__tapes.push(c); real.call(this, c.__tape); }
  return x; };
 window.__roll = (c) => { const m = new MediaRecorder(c.__tape.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000 }); c.__chunks = []; m.ondataavailable = (e) => c.__chunks.push(e.data); c.__rec = m; m.start(1000); };
 window.__cut = async (c) => { c.__rec.stop(); await new Promise((r) => setTimeout(r, 500)); const a = new Uint8Array(await new Blob(c.__chunks).arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
 window.__asked = []; const f = window.fetch.bind(window); window.fetch = (u, ...r) => { __asked.push(String(u)); return f(u, ...r); }; })()"""
errors, missing = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    page = b.new_context(viewport={'width': 320, 'height': 480}, has_touch=True, is_mobile=True, locale='fr-FR').new_page()
    page.add_init_script(SPY)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('response', lambda r: missing.append(r.url) if r.status >= 400 else None)
    page.goto('http://127.0.0.1:%d/index.html?debug&ads=off&nolite' % srv.server_address[1])
    page.wait_for_function('window.__g && __g.ui.current', timeout=90000)
    ev = page.evaluate
    ev("(car) => { __g.store.data.kart = { ...(__g.store.data.kart || {}), coins: 100, seen: ['cups'] }; __g.unlock(); __g.openScreen('kart'); }", o.get('car', 'kart'))
    page.wait_for_function("__g.kart.active && __g.kart.view === 'garage' && !!document.querySelector('.kt-dock') && !document.querySelector('.kt-veil.on')", timeout=240000)
    for course in COURSES:
        t0 = time.time()
        ev("(c) => { __g.kart.begin({ course: c, trial: false }); }", course)
        page.wait_for_function("__g.kart.view === 'race' && !document.querySelector('.kt-veil.on')", timeout=300000)
        log = ev("""() => { const k = __g.kart, c = __tapes[0], bank = __g.sfx.bank, log = window.__log = []; k.show.stop(); k.show.step = () => {};
          for (const f of ['play', 'loop']) { const old = Object.getPrototypeOf(bank)[f]; bank[f] = function (s, n, ...r) { const x = old.call(this, s, n, ...r); if (f === 'play' || x) __log.push([+(c.currentTime - __from).toFixed(2), f, s, n, !!x, f === 'play' && r[0] ? r[0] : 0]); return x; }; }
          window.__from = c.currentTime; __roll(c); let last = c.currentTime;
          window.__go = setInterval(() => { const now = c.currentTime, d = Math.min(1.5, now - last); if (d < 0.02) return; last += d; k.ff(d, true); }, 25); return c.state; }""")
        page.wait_for_timeout(int(float(o.get('secs', 45)) * 1000))
        st = ev("() => { clearInterval(__go); const k = __g.kart; return { view: k.view, t: k.race.t, lap: k.cast.me.kart.lap, song: k.song, sets: ['race', 'wheels', 'air-' + k.plan.course].map((s) => __g.sfx.bank.has(s)) }; }")
        tape = ev("() => __cut(__tapes[0])")
        log = ev("() => __log")
        w = '%s/%s' % (OUT, course)
        open(w + '.webm', 'wb').write(base64.b64decode(tape))
        try:
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w + '.webm', '-ar', '44100', w + '.wav'])
        except FileNotFoundError:
            pass  # the tape stays as it was recorded (webm)
        json.dump(dict(state=st, log=log), open(w + '.json', 'w'))
        print(course, st, len(log), 'sounds, %.0f s' % (time.time() - t0), flush=True)
        ev("() => { delete __g.sfx.bank.play; delete __g.sfx.bank.loop; delete __g.kart.show.step; __g.kart.toGarage(); }")
        page.wait_for_timeout(1500)
    asked = [a for a in ev('() => __asked') if 'sound' in a]
    b.close()
print('errors', errors[:8], 'missing', missing[:8])
print('sound files asked for:', sorted(set(asked)))
