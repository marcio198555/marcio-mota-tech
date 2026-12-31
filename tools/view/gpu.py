"""What a picture costs the graphics chip, drawn here by the processor (SwiftShader): after every draw the program waits until it is finished and
adds the time to the shader that was used.   python3 tools/view/gpu.py SCENE [SCENE ...] [dist=/tmp/distM] [w=412 h=860 dsf=1] [frames=3] [land=meadow] [n=7]
Scenes: egg (a 3D level), pure (the same, sober), toy (a toy on its stage), home, garage, race:<track>, island, card.   The numbers compare shaders
and versions with each other; they are no phone times."""
import sys, json, time, http.server, functools, threading
from playwright.sync_api import sync_playwright
K = dict(a.split('=') for a in sys.argv[1:] if '=' in a); S = [a for a in sys.argv[1:] if '=' not in a] or ['egg']
D = K.get('dist', '/tmp/distM'); W, H = int(K.get('w', 412)), int(K.get('h', 860))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def copyfile(self, a, b):
        try: super().copyfile(a, b)
        except BrokenPipeError: pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=D)); threading.Thread(target=srv.serve_forever, daemon=True).start()
SPY = """(() => {
  const P = WebGL2RenderingContext.prototype, G = (window.__gpu = { on: false, tab: {}, frames: 0, raf: 0, src: [] }), px = new Uint8Array(4);
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => { G.raf++; f(t); });
  const o = {}; for (const k of ['shaderSource', 'attachShader', 'useProgram', 'viewport', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'bindFramebuffer']) o[k] = P[k];
  P.shaderSource = function (s, t) { s.__t = t; return o.shaderSource.call(this, s, t); };
  P.attachShader = function (p, s) { (p.__s = p.__s || []).push(s); return o.attachShader.call(this, p, s); };
  P.useProgram = function (p) { this.__p = p; return o.useProgram.call(this, p); };
  P.viewport = function (x, y, w, h) { this.__v = w + 'x' + h; return o.viewport.call(this, x, y, w, h); };
  P.bindFramebuffer = function (t, f) { if (t !== this.READ_FRAMEBUFFER) this.__f = f; return o.bindFramebuffer.call(this, t, f); };
  const id = (p) => { if (!p) return '-'; if (p.__id == null) { p.__id = G.src.length; G.src.push((p.__s || []).map((s) => s.__t || '').join('\\n//====\\n')); } return p.__id; };
  const wait = (gl) => { const r = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), b = gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING); if (b) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); o.bindFramebuffer.call(gl, gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); o.bindFramebuffer.call(gl, gl.READ_FRAMEBUFFER, r); if (b) gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); };
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) P[k] = function (...a) {
    if (!G.on) return o[k].apply(this, a);
    wait(this); const t = performance.now(); o[k].apply(this, a); wait(this); const d = performance.now() - t;
    const n = k.startsWith('drawArrays') ? a[2] : a[1], m = k.endsWith('Instanced') ? a[a.length - 1] : 1, q = id(this.__p) + ' ' + this.__v + (this.__f ? ' off' : ' SCREEN'), e = (G.tab[q] = G.tab[q] || { ms: 0, calls: 0, tris: 0 });
    e.ms += d; e.calls++; e.tris += (n / 3) * m; };
})()"""
def save(style='family', view='3d'):
    n = int(K.get('n', 7)); d = {'level': n, 'stars': {}}
    return {'v': 1, 'level': 64, 'wins': 63, 'born': 40, 'age': {'g': 3, 'at': 4e12}, 'seen': {'pic': True, 'picAsk': True, 'review': 9}, 'settings': {'style': style, 'view': view, 'sound': False}, 'd3': {'family': d, 'pure': d}}
def name(t):
    first = [l for l in t.split('\n') if l.startswith('//') and '====' not in l][:1]
    keys = [k for k in ('uFur', 'uShell', 'gtao', 'uAO', 'uShadow', 'shadowOf', 'uSun', 'uBlur', 'uDof', 'uBloom', 'uGrade', 'uFog', 'uEnv', 'uSky', 'uGround', 'uGrass', 'uWater', 'clay', 'glass', 'uBones', 'gl_InstanceID', 'dFdx', 'textureLod') if k in t]
    return f"{len(t):6d} ch  tex {t.count('texture(') + t.count('textureLod(') + t.count('texelFetch(')}  {' '.join(first)[:50]} {' '.join(keys)}"
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for sc in S:
        what, _, arg = sc.partition(':'); land = K.get('land', '')
        q = '?debug&ads=off&nolite' + (f'&eggland={land}' if land else '')
        c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=float(K.get('dsf', 1)), has_touch=True, is_mobile=True, locale='fr-CH'); c.add_init_script(SPY)
        p = c.new_page(); p.set_default_timeout(900000); url = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
        s = save('pure' if what == 'pure' else 'family', '3d' if what in ('egg', 'pure') else '2d')
        p.goto(url + q); p.wait_for_function('window.__g'); p.evaluate("s => { __g.store.flush = () => {}; __g.store.save = () => {}; localStorage.setItem('fletch.save.v1', s); }", json.dumps(s))
        if what == 'race': q = f'?course={arg or "mill"}&race=1&me=0'
        if what == 'garage': q = '?cars=' + (arg or 'kart') + '&toy=fox'
        if what == 'toy': q = '?toys=' + (arg or 'fox') + '&level=2'
        if what == 'island': q = '?island=' + (arg or '1')
        t0 = time.time(); p.goto(url + q)
        if what in ('egg', 'pure', 'home'): p.wait_for_function('window.__g'); p.wait_for_timeout(1500)
        if what in ('egg', 'pure'):
            p.evaluate('() => { void __g.mode3.start(); }'); p.wait_for_function("(() => { const q = __g.mode3.page && __g.mode3.page.play; return !!(q && q.open); })()")
        else: p.wait_for_timeout(int(K.get('wait', 12000)))
        t1 = time.time(); r0 = p.evaluate('__gpu.raf'); p.wait_for_timeout(int(K.get('watch', 15000))); r1 = p.evaluate('__gpu.raf'); t2 = time.time()
        n = int(K.get('frames', 3)); p.evaluate('() => { __gpu.r0 = __gpu.raf; __gpu.on = true; }'); p.wait_for_function(f'__gpu.raf >= __gpu.r0 + {n + 1}'); g = p.evaluate('() => { __gpu.on = false; return { tab: __gpu.tab, src: __gpu.src, raf: __gpu.raf - __gpu.r0 }; }')
        tot = sum(e['ms'] for e in g['tab'].values()); k = max(1, g['raf'])
        print(f"== {sc} {land} {W}x{H}: ready after {t1 - t0:.0f} s; {(r1 - r0) / (t2 - t1):.2f} pictures a second untouched; {tot / k:.0f} ms a picture, {sum(e['calls'] for e in g['tab'].values()) / k:.0f} draws, {sum(e['tris'] for e in g['tab'].values()) / k:.0f} triangles", flush=True)
        for q, e in sorted(g['tab'].items(), key=lambda x: -x[1]['ms'])[:14]:
            i = q.split(' ')[0]; print(f"  {e['ms'] / k:7.0f} ms {e['calls'] / k:5.1f} draws {e['tris'] / k:8.0f} tris  {q:22s} {name(g['src'][int(i)]) if i.isdigit() else ''}")
        if K.get('src'): import pathlib; [pathlib.Path(K['src'] + f'-{i}.glsl').write_text(t) for i, t in enumerate(g['src'])]
        c.close()
    b.close()
