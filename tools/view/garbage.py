"""What a picture of a race costs the processor and how much garbage it leaves, without any graphics chip: python3 tools/view/garbage.py dist=<a page that was not minified> [course=mill] [n=900] [top=25] [what=race|egg|isle|board]"""
import sys, json, threading, http.server, functools, pathlib; from playwright.sync_api import sync_playwright
K = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); DIST = K.get('dist', '/tmp/distM'); N = int(K.get('n', 900)); TOP = int(K.get('top', 25))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class V(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass
srv = V(('127.0.0.1', 0), functools.partial(S, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start()
FAKE = (pathlib.Path(__file__).resolve().parent.parent / 'online/pretend_gpu.js').read_text()
SAVE = {'v': 1, 'level': 60, 'wins': 59, 'born': 40, 'age': {'g': 3, 'at': 4e12}, 'settings': {'style': 'family', 'view': '2d', 'theme': 'dark'}, 'd3': {'family': {'level': 5, 'stars': {}}}, 'seen': {'review': 9}}
def tree(node, out, who=()):
    f = node['callFrame']; name = f['functionName'] or f"(line {f['lineNumber'] + 1})"; out[name] = out.get(name, 0) + node['selfSize']
    for c in node.get('children', []): tree(c, out)
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--js-flags=--expose-gc']); c = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='fr'); c.add_init_script(FAKE); c.add_init_script("localStorage.getItem('fletch.save.v1') || localStorage.setItem('fletch.save.v1', %s)" % json.dumps(json.dumps(SAVE)))
    p = c.new_page(); E = []; p.on('pageerror', lambda e: E.append(str(e)[:300])); p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?debug&ads=off&nolite'); p.wait_for_timeout(2500); q = c.new_cdp_session(p)
    p.evaluate("() => { __g.openScreen('kart') }"); p.wait_for_function("() => __g.kart.show && __g.kart.car && !document.querySelector('.kt-veil.on')", timeout=200000)
    p.evaluate("(c) => { void __g.kart.begin({ course: c, trial: false }) }", K.get('course', 'mill')); p.wait_for_function("() => __g.kart.view === 'race'", timeout=300000)
    p.evaluate("() => { __g.kart.show.stop(); for (let i = 0; i < 900; i++) __g.kart.show.step(1 / 60); __g.kart.show.stop(); }")
    go = "(n) => { const s = __g.kart.show, t = performance.now(); for (let i = 0; i < n; i++) s.step(1 / 60); s.stop(); return performance.now() - t; }"
    p.evaluate(go, 200); q.send('HeapProfiler.enable'); q.send('HeapProfiler.startSampling', {'samplingInterval': 4096, 'includeObjectsCollectedByMajorGC': True, 'includeObjectsCollectedByMinorGC': True})
    p.evaluate(go, N); o = {}; tree(q.send('HeapProfiler.stopSampling')['profile']['head'], o); all_ = sum(o.values())
    print(f'garbage: {all_ / N / 1024:.1f} KB in a picture ({all_ / N * 60 / 1e6:.2f} MB a second at 60)')
    for k, v in sorted(o.items(), key=lambda x: -x[1])[:TOP]: print(f'  {v / N / 1024:7.2f} KB  {k}')
    q.send('Profiler.enable'); q.send('Profiler.setSamplingInterval', {'interval': 200}); q.send('Profiler.start'); ms = p.evaluate(go, N); r = q.send('Profiler.stop')['profile']; t = {}; w = {x['id']: x['callFrame']['functionName'] or f"(line {x['callFrame']['lineNumber'] + 1})" for x in r['nodes']}
    for i, d in zip(r['samples'], r['timeDeltas']): t[w[i]] = t.get(w[i], 0) + d
    print(f'processor: {ms / N:.2f} ms in a picture (without the graphics chip)')
    for k, v in sorted(t.items(), key=lambda x: -x[1])[:TOP]: print(f'  {v / N / 1000:7.3f} ms  {k}')
    b.close()
print('errors', list(dict.fromkeys(E))[:4])
