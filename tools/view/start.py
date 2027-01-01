"""What happens between the tap on the icon and the first picture one can touch: python3 tools/view/start.py [dist=…] [slow=6] [n=3]
A processor `slow` times slower (CDP). Says: script read (compile), script run, first picture, ready to touch, memory of the script, and how much of the script the home screen needs at all."""
import sys, json, threading, http.server, functools, statistics; from playwright.sync_api import sync_playwright
K = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); DIST = K.get('dist', '/tmp/distM'); SLOW = float(K.get('slow', 6)); N = int(K.get('n', 3))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class V(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass
srv = V(('127.0.0.1', 0), functools.partial(S, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start()
SAVE = {'v': 1, 'level': 60, 'wins': 59, 'born': 40, 'age': {'g': 3, 'at': 4e12}, 'settings': {'style': 'family', 'view': '2d', 'theme': 'dark'}, 'd3': {'family': {'level': 5, 'stars': {}}}, 'seen': {k: True for k in 'lock fog bomb zoom blocked peek offer3d ice ribbon vane'.split()} | {'review': 9}}
u = f'http://127.0.0.1:{srv.server_address[1]}/index.html?ads=off'
R = []
with sync_playwright() as pw:
    for i in range(N + 1):
        b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = b.new_context(viewport={'width': 412, 'height': 892}, device_scale_factor=1, has_touch=True, is_mobile=True, locale='fr')
        c.add_init_script("localStorage.getItem('fletch.save.v1') || localStorage.setItem('fletch.save.v1', %s); const seen = () => document.documentElement && document.documentElement.dataset.ready === '1' ? window.__at = performance.now() : setTimeout(seen, 5); seen();" % json.dumps(json.dumps(SAVE)))
        p = c.new_page(); q = c.new_cdp_session(p); q.send('Emulation.setCPUThrottlingRate', {'rate': SLOW})
        if i == N: q.send('Profiler.enable'); q.send('Profiler.startPreciseCoverage', {'callCount': False, 'detailed': True})
        ev = []; q.on('Tracing.dataCollected', lambda e: ev.extend(e['value'])); done = []; q.on('Tracing.tracingComplete', lambda e: done.append(1))
        if i < N: b.start_tracing(page=p, categories=['devtools.timeline', 'v8', 'disabled-by-default-v8.compile', 'blink.user_timing'])
        p.goto(u, wait_until='load'); p.wait_for_function('() => window.__at', timeout=120000); p.wait_for_timeout(3000)
        if i < N:
            t = json.loads(b.stop_tracing())['traceEvents']; s = lambda *n: sum(e.get('dur', 0) for e in t if e['name'] in n and e.get('ph') == 'X') / 1000
            m = p.evaluate("() => ({ ready: __at, fcp: performance.getEntriesByType('paint').map((x) => x.startTime).pop() || 0, dom: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd, heap: performance.memory.usedJSHeapSize / 1e6 })")
            m |= {'compile': s('v8.compile'), 'run': s('EvaluateScript'), 'html': s('ParseHTML'), 'style': s('UpdateLayoutTree', 'Layout'), 'longest': max([e.get('dur', 0) for e in t if e['name'] in ('RunTask', 'ThreadControllerImpl::RunTask') and e.get('ph') == 'X'] or [0]) / 1000}
            R.append(m); print({k: round(v) for k, v in m.items()}, flush=True)
        else:
            for f in q.send('Profiler.takePreciseCoverage')['result']:
                n = max(r['endOffset'] for g in f['functions'] for r in g['ranges'])
                if n < 500000: continue
                used = bytearray(b'\1') * n
                for g in f['functions']:
                    for r in g['ranges']: used[r['startOffset']:r['endOffset']] = (b'\1' if r['count'] else b'\0') * (r['endOffset'] - r['startOffset'])
                print(f'script {n / 1e6:.2f} MB, run by the home screen: {sum(used) / 1e6:.2f} MB')
        b.close()
print('middle', {k: round(statistics.median(r[k] for r in R)) for k in R[0]}, f'ms, processor {SLOW:g} times slower')
