"""How much memory of the graphics chip the game holds, place by place, and whether it gives it back: python3 tools/view/mem.py [dist=…] [w=412 h=892 dpr=2.6] [lite=1] [places=home,level,egg,race:mill,race:reef,isle,duel,home]
rounds=4: all places so often; gb=2: a phone with so much memory. wait:60 as a place: nothing happens for so many seconds. by=12: after every place the twelve largest owners (who made it: useful with a page that was not minified), big=20: the twenty largest textures at the end of every place.
Counts every texture, buffer and renderbuffer that is made and taken away (bytes as the formats say; a phone may pack them differently)."""
import sys, json, threading, http.server, functools; from playwright.sync_api import sync_playwright
K = dict(a.split('=', 1) for a in sys.argv[1:] if '=' in a); DIST = K.get('dist', '/tmp/distM'); P = K.get('places', 'home,level,egg,home,race:mill,home,race:reef,home,isle,home,duel,home').split(',') * int(K.get('rounds', 1))
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); threading.Thread(target=srv.serve_forever, daemon=True).start()
HOOK = """(() => { const M = window.__mem = { tex: 0, buf: 0, rb: 0, ctx: 0, list: new Map() }; const G = WebGL2RenderingContext.prototype; const real = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (t, a) { const had = this.__c; const c = real.call(this, t, a); if (/webgl/.test(t) && c && !had) { this.__c = 1; M.ctx++; } return c; };
const B = { 6408: 4, 6407: 4, 6403: 1, 33319: 2, 6409: 1, 6410: 2, 6406: 1, 6402: 4, 34041: 4, 32856: 4, 32849: 4, 35907: 4, 35905: 4, 34842: 8, 34843: 8, 34836: 16, 35898: 4, 33321: 1, 33323: 2, 33325: 2, 33327: 4, 33326: 4, 33328: 8, 36012: 4, 33189: 2, 33190: 4, 35056: 4, 36013: 8, 32854: 2, 36194: 2, 32855: 2, 35901: 4 };
const bound = new WeakMap(), cur = (g, t) => { const m = bound.get(g) || {}; const k = t >= 34069 && t <= 34074 ? 34067 : t; return m[g.__unit | 0]?.[k]; };
const wrap = (n, f) => { const o = G[n]; G[n] = function (...a) { const r = o.apply(this, a); try { f.call(this, a, r); } catch (e) { M.err = String(e); } return r; }; };
wrap('activeTexture', function (a) { this.__unit = a[0] - 33984; }); wrap('bindTexture', function (a) { const m = bound.get(this) || {}; (m[this.__unit | 0] ||= {})[a[0]] = a[1]; bound.set(this, m); });
const put = (x, key, bytes, kind) => { if (!x) return; const l = x.__l ||= {}; const old = l[key] || 0; l[key] = bytes; x.__k = kind; M[kind] += bytes - old; };
wrap('texImage2D', function (a) { const x = cur(this, a[0]); let w, h, f = a[2], ty; if (a.length >= 9) { w = a[3]; h = a[4]; ty = a[7]; } else if (a.length === 6) { const s = a[5]; w = s.videoWidth || s.naturalWidth || s.width; h = s.videoHeight || s.naturalHeight || s.height; ty = a[4]; } else { w = a[3]; h = a[4]; ty = a[7]; } put(x, a[0] + ':' + a[1], w * h * (B[f] || 4), 'tex'); if (x && !a[1]) x.__size = w + 'x' + h + ' f' + f; });
wrap('texStorage2D', function (a) { const x = cur(this, a[0]); let b = 0, w = a[3], h = a[4]; for (let i = 0; i < a[1]; i++) { b += w * h * (B[a[2]] || 4); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } put(x, 's', b * (a[0] === 34067 ? 6 : 1), 'tex'); if (x) x.__size = a[3] + 'x' + a[4] + ' f' + a[2]; });
wrap('texImage3D', function (a) { put(cur(this, a[0]), a[1], a[3] * a[4] * a[5] * (B[a[2]] || 4), 'tex'); }); wrap('texStorage3D', function (a) { let b = 0, w = a[3], h = a[4]; for (let i = 0; i < a[1]; i++) { b += w * h * a[5] * (B[a[2]] || 4); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } put(cur(this, a[0]), 's', b, 'tex'); });
wrap('compressedTexImage2D', function (a) { const d = a[6]; put(cur(this, a[0]), a[0] + ':' + a[1], d && d.byteLength || 0, 'tex'); });
wrap('generateMipmap', function (a) { const x = cur(this, a[0]); if (!x || !x.__l || x.__l.s) return; let b = 0; for (const k in x.__l) if (/:0$/.test(k)) b += x.__l[k]; put(x, 'mips', b / 3, 'tex'); });
wrap('bindRenderbuffer', function (a) { this.__rb = a[1]; }); wrap('renderbufferStorage', function (a) { put(this.__rb, 0, a[2] * a[3] * (B[a[1]] || 4), 'rb'); }); wrap('renderbufferStorageMultisample', function (a) { put(this.__rb, 0, a[1] * a[3] * a[4] * (B[a[2]] || 4), 'rb'); });
wrap('bindBuffer', function (a) { (this.__b ||= {})[a[0]] = a[1]; }); wrap('bufferData', function (a) { const d = a[1]; put((this.__b || {})[a[0]], 0, typeof d === 'number' ? d : a[4] ? a[4] * (d.BYTES_PER_ELEMENT || 1) : d ? d.byteLength : 0, 'buf'); });
if (window.__by) for (const n of ['createTexture', 'createBuffer', 'createRenderbuffer']) wrap(n, function (a, r) { if (!r) return; r.__who = (new Error().stack || '').split('\\n').slice(2).map((l) => (/at (?:async )?(?:new )?([\\w.$<>]+)/.exec(l) || [])[1]).filter((x) => x && !/^(G\\.|http|wrap|<anon)/.test(x)).slice(0, 6).join(' < '); M.list.set(r, 1); });
M.owners = (k) => { const o = {}; for (const r of M.list.keys()) if (r.__l) { let b = 0; for (const i in r.__l) b += r.__l[i]; const w = r.__k + ' ' + r.__who; (o[w] ||= [0, 0])[0] += b; o[w][1]++; } return Object.entries(o).sort((a, b) => b[1][0] - a[1][0]).slice(0, k).map(([w, [b, n]]) => (b / 1e6).toFixed(1) + ' MB in ' + n + '  ' + w); };
M.big = (k) => [...M.list.keys()].filter((r) => r.__l && r.__k === 'tex').map((r) => { let b = 0; for (const i in r.__l) b += r.__l[i]; return [b, (r.__size || '') + '  ' + r.__who]; }).sort((a, b) => b[0] - a[0]).slice(0, k).map(([b, w]) => (b / 1e6).toFixed(2) + ' MB  ' + w);
for (const n of ['deleteTexture', 'deleteBuffer', 'deleteRenderbuffer']) wrap(n, function (a) { const x = a[0]; if (!x || !x.__l) return; for (const k in x.__l) M[x.__k] -= x.__l[k]; x.__l = null; });
})()"""
SAVE = {'v': 1, 'level': 60, 'wins': 59, 'born': 40, 'age': {'g': 3, 'at': 4e12}, 'settings': {'style': 'family', 'view': '2d', 'theme': 'dark'}, 'd3': {'family': {'level': 5, 'stars': {}}}, 'seen': {k: True for k in 'lock fog bomb zoom blocked peek offer3d ice ribbon vane'.split()} | {'review': 9}}
GO = {'home': "() => { __g.openScreen('home') }", 'level': "() => { __g.begin('level', 24, 0) }", 'egg': "() => { __g.mode3.start() }", 'isle': "() => { __g.openScreen('isle') }", 'duel': "() => { __g.openScreen('duel') }", 'kart': "() => { __g.openScreen('kart') }", 'little': "() => { __g.openScreen('little') }"}
def calm(p, was=None):
    if was is not None:
        try: p.wait_for_function("(w) => Math.abs(__mem.tex + __mem.buf + __mem.rb - w) > 5e6", arg=was, timeout=90000)
        except Exception: print('  (nothing new came)')
    seen, same = -1, 0
    for _ in range(90):
        m = p.evaluate("() => __mem.tex + __mem.buf + __mem.rb"); same = same + 1 if m == seen else 0; seen = m
        if same >= 5: return
        p.wait_for_timeout(1000)
mb = lambda v: f'{v / 1e6:7.1f}'
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': int(K.get('w', 412)), 'height': int(K.get('h', 892))}, device_scale_factor=float(K.get('dpr', 2.6)), has_touch=True, is_mobile=True, locale='fr'); c.add_init_script((f"Object.defineProperty(navigator, 'deviceMemory', {{ value: {K['gb']}, configurable: true }});" if K.get('gb') else '') + ('window.__by = 1;' if K.get('by') or K.get('big') else '') + HOOK); p = c.new_page(); E = []
    p.on('pageerror', lambda e: E.append(str(e)[:300])); u = f'http://127.0.0.1:{srv.server_address[1]}/index.html?debug&ads=off' + ('' if K.get('lite') else '&nolite'); p.goto(u); p.evaluate("s => { __g.store.flush = () => {}; __g.store.save = () => {}; localStorage.setItem('fletch.save.v1', s) }", json.dumps(SAVE)); p.goto(u); p.wait_for_timeout(2500)
    print('place            textures  buffers  renderb.  all MB   contexts   (js heap)')
    for x in P:
        n, _, a = x.partition(':')
        try:
            if n == 'race':
                p.evaluate(GO['kart']); p.wait_for_function("() => __g.kart.show && __g.kart.car && !document.querySelector('.kt-veil.on')", timeout=200000); p.wait_for_timeout(1500); m = p.evaluate("() => ({ ...window.__mem, heap: performance.memory && performance.memory.usedJSHeapSize })"); print(f'  garage         {mb(m["tex"])}  {mb(m["buf"])}  {mb(m["rb"])}  {mb(m["tex"] + m["buf"] + m["rb"])}     {m["ctx"]}   {mb(m["heap"] or 0)}', flush=True)
                p.evaluate("(c) => { void __g.kart.begin({ course: c, trial: false }) }", a)
                p.wait_for_function("() => __g.kart.view === 'race' || __g.kart.race", timeout=300000); p.wait_for_timeout(5000)
            elif n == 'wait': p.wait_for_timeout(int(float(a) * 1000))
            elif n in ('egg', 'isle', 'duel'): # (a crowded machine needs long: until something new is on the chip and nothing comes any more)
                was = p.evaluate("() => __mem.tex + __mem.buf + __mem.rb"); p.evaluate(GO[n]); calm(p, was)
            else: p.evaluate(GO[n]); p.wait_for_timeout(3500)
        except Exception as e: print('  !!', x, str(e)[:200])
        m = p.evaluate("() => ({ ...window.__mem, list: 0, heap: performance.memory && performance.memory.usedJSHeapSize })"); print(f'{x:15}  {mb(m["tex"])}  {mb(m["buf"])}  {mb(m["rb"])}  {mb(m["tex"] + m["buf"] + m["rb"])}     {m["ctx"]}   {mb(m["heap"] or 0)}', m.get('err', ''), flush=True)
        for k, f in (('by', 'owners'), ('big', 'big')):
            if K.get(k): print('\n'.join('      ' + l for l in p.evaluate(f'() => window.__mem.{f}({int(K[k])})')), flush=True)
    b.close()
print('errors', list(dict.fromkeys(E))[:5])
