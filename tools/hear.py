"""python3 hear.py OUT [level=1] [secs=60] [pace=900] [melodies=1] [slips=0] [dist=...]   plays the game with a finger and records everything one hears (webm -> wav),
with a log of what the band did.  For the ears of a machine: hear.json, hear.wav, hear.png."""
import functools, http.server, json, os, subprocess, sys, threading, time, base64
from playwright.sync_api import sync_playwright
OUT = sys.argv[1]
o = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a)
DIST = o.get('dist', '/home/claude/wt/t-sound/game/dist')
os.makedirs(OUT, exist_ok=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=DIST))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%d/index.html?debug&ads=off&toys=off%s' % (srv.server_address[1], o.get('q', ''))
SPY = """(() => { const real = AudioNode.prototype.connect; window.__tapes = [];
 AudioNode.prototype.connect = function (to, ...r) { const x = real.call(this, to, ...r);
  if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) { const c = this.context;
   if (!c.__tape) { c.__tape = c.createMediaStreamDestination(); window.__tapes.push(c); const m = new MediaRecorder(c.__tape.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000 });
     c.__chunks = []; m.ondataavailable = (e) => c.__chunks.push(e.data); c.__rec = m; m.start(1000); c.__t = performance.now(); }
   real.call(this, c.__tape); } return x; }; })()"""
errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(viewport={'width': 360, 'height': 640}, has_touch=True, is_mobile=True, locale='fr-FR')
    page = c.new_page()
    page.add_init_script(SPY)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(url)
    page.wait_for_function('window.__g && __g.ui.current', timeout=60000)
    ev = page.evaluate
    lv = int(o.get('level', 25))
    ev("""(a) => { __g.winterForce = false; __g.setSave({ level: a[0], born: 21, wins: a[0], settings: { lang: 'fr', praise: false, effects: a[2] !== 1, melodies: a[1] !== 0 }, seen: { pic: true, picAsk: true, lock: true, bomb: true, fog: true, zoom: true, peek: true, tap: true, blocked: true, review: 9 } }); }""", [lv, int(o.get('melodies', 1)), int(o.get('calm', 1))])
    ev("() => { __g.unlock(); __g.showHome(); }")
    log = []
    t0 = time.time()
    st = lambda what='': log.append([round(time.time() - t0, 2), what, ev("() => ({ ...__g.music.state, live: __g.music.live, scr: __g.ui.current, t: __g.sfx.ctx ? __g.sfx.ctx.currentTime : 0 })")])
    home = float(o.get('home', 14))
    while time.time() - t0 < home:
        page.wait_for_timeout(700)
        st('home')
    ev("(n) => { __g.unlock(); __g.begin('level', n, 0); }", lv)
    page.wait_for_timeout(2500)
    st('board')
    pace = float(o.get('pace', 900))
    slips = int(o.get('slips', 0))
    k = 0
    end = time.time() + float(o.get('secs', 60))
    while time.time() < end:
        r = ev("""(bad) => { const g = __g, p = g.play; if (!p || p.done || p.over) return 'wait'; if (g.ui.modalOpen) { g.ui.closeModal(false); return 'modal'; }
          if (bad) { const a = p.level.arrows.find((x) => p.board.get(x.id) && !p.board.probe(x.id).free); if (a) { g.tap(a.id); return 'slip'; } }
          const id = p.board.bestHint(); if (id == null) return 'none'; g.tap(id); return 'tap ' + p.board.remaining; }""", slips and k % slips == slips - 1)
        k += r.startswith('tap')
        st(r)
        page.wait_for_timeout(pace * (0.6 + 0.8 * ((k * 7919) % 13) / 13))
    st('end')
    page.screenshot(path=OUT + '/end.png')
    tapes = ev("""async () => { const out = []; for (const c of __tapes) { c.__rec.stop(); await new Promise((r) => setTimeout(r, 400)); const b = new Blob(c.__chunks); const a = new Uint8Array(await b.arrayBuffer());
      let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); out.push(btoa(s)); } return out; }""")
    b.close()
for i, t in enumerate(tapes):
    open('%s/tape%d.webm' % (OUT, i), 'wb').write(base64.b64decode(t))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '%s/tape%d.webm' % (OUT, i), '-ar', '44100', '%s/tape%d.wav' % (OUT, i)])
json.dump(dict(log=log, errors=errors), open(OUT + '/hear.json', 'w'), indent=0)
print(len(tapes), 'tapes', len(log), 'notes in the log; errors:', errors[:6])
last = None
for t, w, s in log:
    now = (s['piece'], tuple(s['layers']))
    if now != last:
        print('%6.1f s  %-8s %-10s bar %3d  heat %.2f  %s' % (t, w, s['piece'], s['bar'], s['heat'], ' '.join(s['layers'])))
        last = now
