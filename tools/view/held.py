"""What the start and the first won board hold: python3 tools/view/held.py [dist=…] [slow=1] [secs=40] [q=debug&ads=off&autoplay=5] [save=1] [gb=2] [prof=1]
Second by second: memory of the processes of the page (MB), unpacked sound, decoded pictures, 2D canvases, graphics chip; then what the largest are, what was fetched, and what stood in the way of the pictures."""
import sys, os, json, re, threading, http.server, functools, pathlib; from playwright.sync_api import sync_playwright
K = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); DIST = K.get('dist', '/tmp/distM')
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class V(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass
srv = V(('127.0.0.1', 0), functools.partial(S, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start()
HOOK = re.search(r'HOOK = """(.*?)"""', (pathlib.Path(__file__).parent / 'mem.py').read_text(), re.S)[1].replace('\\\\n', '\\n').replace('\\\\w', '\\w').replace('\\\\.', '\\.')
OWN = r"""(() => { const H = window.__held = { sound: [], pics: new Map(), bitmaps: [], canv: [], gaps: [], late: [] }; const R = window.fetch; const from = new WeakMap();
for (const [P, n] of [[BaseAudioContext.prototype, 'decodeAudioData']]) { const o = P[n]; P[n] = function (raw, ok, no) { const kb = Math.round(raw.byteLength / 1024), src = from.get(raw) || '?', t = performance.now(); const say = (b) => H.sound.push({ mb: b.length * b.numberOfChannels * 4 / 1e6, src: kb + ' KB', s: Math.round(b.duration * 10) / 10, rate: b.sampleRate, ch: b.numberOfChannels, at: Math.round(t), ref: new WeakRef(b) }); return o.call(this, raw, (b) => { say(b); ok && ok(b); }, no); }; }
const I = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...I, set(v) { I.set.call(this, v); this.addEventListener('load', () => H.pics.set(String(v).slice(0, 90), this.naturalWidth * this.naturalHeight * 4 / 1e6), { once: true }); } });
const cb = window.createImageBitmap; window.createImageBitmap = async (...a) => { const b = await cb(...a); H.bitmaps.push([b.width * b.height * 4 / 1e6, b.width + 'x' + b.height]); return b; };
const G = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (t === '2d' && !this.__h) { this.__h = 1; this.__who = (new Error().stack || '').split('\n').slice(2).map((l) => (/at (?:async )?(?:new )?([\w.$<>]+)/.exec(l) || [])[1]).filter((x) => x && !/^http/.test(x)).slice(0, 4).join(' < '); H.canv.push(new WeakRef(this)); } return G.call(this, t, ...a); };
let last = performance.now(); const f = () => { const n = performance.now(); if (n - last > 700) H.gaps.push([Math.round(last), Math.round(n - last)]); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
H.sum = () => { const c = H.canv.map((r) => r.deref()).filter(Boolean); const g = window.__mem; return { sound: H.sound.reduce((s, b) => s + (b.ref.deref() ? b.mb : 0), 0), pics: [...H.pics.values()].reduce((a, b) => a + b, 0), canv: c.reduce((s, x) => s + x.width * x.height * 4 / 1e6, 0), chip: g ? (g.tex + g.buf + g.rb) / 1e6 : 0, heap: performance.memory.usedJSHeapSize / 1e6 }; }; })()"""
def rss(pids):
    out = {}
    for p in pids:
        try: t = open(f'/proc/{p}/smaps_rollup').read(); cmd = open(f'/proc/{p}/cmdline').read()
        except OSError: continue
        k = 'page' if '--type=renderer' in cmd else 'chip' if '--type=gpu-process' in cmd else None
        if k: out[k] = out.get(k, 0) + int(re.search(r'Private_Dirty:\s+(\d+)', t)[1]) / 1000
    return out
def kids(pid):
    L = [pid]
    for x in os.listdir('/proc'):
        if x.isdigit():
            try:
                if int(open(f'/proc/{x}/stat').read().rsplit(')', 1)[1].split()[1]) == pid: L += kids(int(x))
            except OSError: pass
    return L
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
    c = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=2.625, has_touch=True, is_mobile=True, locale='en')
    if K.get('gb'): c.add_init_script(f"Object.defineProperty(navigator, 'deviceMemory', {{ value: {K['gb']}, configurable: true }})")
    if K.get('save'): c.add_init_script("localStorage.getItem('fletch.save.v1') || localStorage.setItem('fletch.save.v1', %s)" % json.dumps(json.dumps({'v': 1, 'level': 60, 'wins': 59, 'born': 40, 'age': {'g': 3, 'at': 4e12}, 'seen': {'review': 9}})))
    c.add_init_script(HOOK); c.add_init_script(OWN); p = c.new_page(); got = []; E = []; p.on('response', lambda r: got.append(r)); p.on('pageerror', lambda e: E.append(str(e)[:200])); q = c.new_cdp_session(p); q.send('Emulation.setCPUThrottlingRate', {'rate': float(K.get('slow', 1))})
    if K.get('prof'): q.send('Profiler.enable'); q.send('Profiler.setSamplingInterval', {'interval': 1000}); q.send('Profiler.start')
    me = kids(os.getpid()); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?' + K.get('q', 'debug&ads=off&autoplay=5'), wait_until='commit')
    print('  s   page  chip |  sound pictures canvases webgl  heap  (MB)')
    import time; t0 = time.time(); top = 0
    while time.time() - t0 < float(K.get('secs', 40)):
        p.wait_for_timeout(1500)
        try: m = p.evaluate('() => window.__held && __held.sum()')
        except Exception as e: print(str(e)[:100]); continue
        r = rss(kids(os.getpid())); top = max(top, sum(r.values()))
        print(f"{time.time() - t0:5.1f} {r.get('page', 0):5.0f} {r.get('chip', 0):5.0f} | {m['sound']:6.1f} {m['pics']:6.1f} {m['canv']:6.1f} {m['chip']:6.1f} {m['heap']:6.1f}", flush=True)
    print(f'highest {top:.0f} MB'); print('gaps (from, ms):', p.evaluate('() => __held.gaps'))
    print('sound:'); [print(f"  {x['mb']:6.1f} MB  {x['src']}  {x['s']} s  {x['rate']} Hz x{x['ch']}  at {x['at']} ms") for x in sorted(p.evaluate('() => __held.sound.map(({ ref, ...x }) => x)'), key=lambda x: -x['mb'])[:10]]
    print('canvases:'); print(p.evaluate("""() => { const o = {}; for (const r of __held.canv) { const c = r.deref(); if (!c) continue; const k = c.width + 'x' + c.height + ' ' + (c.isConnected ? 'shown ' : '') + c.__who; (o[k] ||= [0, 0])[0]++; o[k][1] += c.width * c.height * 4 / 1e6; } return Object.entries(o).sort((a, b) => b[1][1] - a[1][1]).slice(0, 22).map(([k, [n, m]]) => '  ' + m.toFixed(1) + ' MB  ' + n + ' x ' + k).join('\\n'); }"""))
    print('pictures:'); [print(f'  {v:6.1f} MB  {k}') for k, v in sorted(p.evaluate('() => [...__held.pics]'), key=lambda x: -x[1])[:14]]
    print('bitmaps:', sorted(p.evaluate('() => __held.bitmaps'), reverse=True)[:8])
    S_ = []
    for r in got:
        try: S_.append((int(r.headers.get('content-length', 0)), r.url.split('/', 3)[-1][:90]))
        except Exception: pass
    print(f'fetched {sum(a for a, _ in S_) / 1e6:.1f} MB in {len(S_)}:'); [print(f'  {a / 1e6:6.2f} MB  {u}') for a, u in sorted(S_, reverse=True)[:16]]
    if K.get('prof'):
        r = q.send('Profiler.stop')['profile']; N = {x['id']: x for x in r['nodes']}; up = {c_: x['id'] for x in r['nodes'] for c_ in x.get('children', [])}; own, whole = {}, {}
        nm = lambda i: N[i]['callFrame']['functionName'] or f"(line {N[i]['callFrame']['lineNumber'] + 1})"
        for i, d in zip(r['samples'], r['timeDeltas']):
            own[nm(i)] = own.get(nm(i), 0) + d; seen = set(); j = i
            while j: seen.add(nm(j)); j = up.get(j)
            for s in seen: whole[s] = whole.get(s, 0) + d
        print('own time:', ', '.join(f'{k} {v / 1000:.0f}' for k, v in sorted(own.items(), key=lambda x: -x[1])[:18])); print('with all below:', ', '.join(f'{k} {v / 1000:.0f}' for k, v in sorted(whole.items(), key=lambda x: -x[1])[:45]))
    b.close()
print('errors', E[:4])
