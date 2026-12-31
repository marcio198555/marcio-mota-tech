"""The island from places of my choice: python3 isle.py OUT.jpg 'yaw,pitch,far,x,z[,night]' ... or 'home' 'night' 'toy:teddy' 'toy:fox,night' [w= h= dpr= dist= cols= sober=1: without buttons, thin=2: as on a slow phone]   (degrees; x to the right, z towards the viewer)"""
import sys, json, os, io
K = ('w', 'h', 'dpr', 'dist', 'cols', 'sober', 'q', 'thin'); A = sys.argv[1:]; OUT = A[0]; O = dict(a.split('=', 1) for a in A[1:] if a.split('=')[0] in K); V = [a for a in A[1:] if a.split('=')[0] not in K]
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = O.get('dist', ROOT + '/game/dist'); os.environ['DIST5'] = D; os.environ['DSF'] = O.get('dpr', '1.25'); sys.argv = ['x']; sys.path.insert(0, ROOT + '/tools/view')
src = open(ROOT + '/tools/view/gallery.py').read().split("if __name__ == '__main__'")[0]; ns = {'__name__': 'g'}; exec(compile(src, 'g', 'exec'), ns); from PIL import Image
HERE = list(json.load(open(ROOT + '/game/assets/toys/toys.json'))); g = ns['G']('isle', w=int(O.get('w', 412)), h=int(O.get('h', 860)), lang='fr-CH', save={'level': 60, 'pics': {str(i): 3 for i in range(1, 30)}, 'isle': {'told': 3, 'here': HERE}}); ev, p, P = g.ev, g.p, []
ev('() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }'); ev("__g.openScreen('isle')")
try: p.wait_for_function("() => __g.isle.life && document.querySelector('.is-page.on')", timeout=120000); p.wait_for_timeout(1500)
except Exception: print('the island does not come:', g.errs[:6], ev("() => { const l = __g.isle.land; return l && JSON.stringify({ id: l.id, ready: l.ready, stats: l.stats }); }")); raise SystemExit(1)
ev("""() => { const I = __g.isle; I.hour = 'day'; I.dark = 0; I.show.stop(); window.ff = (secs, dt = 1 / 30) => { const s = I.show.stage, d = s.draw; s.draw = () => {}; for (let i = 0; i < Math.round(secs / dt); i++) I.show.step(dt); s.draw = d; I.show.stop(); }; }""")
if 'thin' in O: ev('(n) => { for (let i = 0; i < n; i++) __g.isle.land.thinner(); }', int(O['thin']))
if O.get('sober', '1') == '1': p.add_style_tag(content='.is-page > *:not(canvas):not(.is-view):not(.is-stage), .is-top, .is-bar, .is-card, .is-name { opacity: 0 !important }')
for v in V:
    dark = v.endswith('night'); v_ = v.replace(',night', ''); ev("(n) => { const I = __g.isle; I.star && I.release && I.release(); I.hour = n ? 'night' : 'day'; I.dark = n; ff(.4); }", 1 if dark else 0)
    if v_ in ('home', 'night'): ev("() => { const I = __g.isle; I.cam.set({ far: I.homeFar ? I.homeFar() : 38, yaw: 0, pitch: .44, x: 0, y: -1, z: 0 }); ff(.2); }")
    elif v_.startswith('toy:'): ev("(k) => { __g.isle.visit(k); ff(2.5); }", v_[4:])
    else: y, q, f, x, z = map(float, v_.split(',')); ev("([yaw, pitch, far, x, z]) => { const I = __g.isle; I.cam.set({ yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180, far, x, y: -.7, z }); I.cam.rate = 7; ff(.1); I.cam.set({ yaw: yaw * Math.PI / 180, pitch: pitch * Math.PI / 180, far, x, y: -.7, z }); }", [y, q, f, x, z])
    ev('() => { const I = __g.isle; I.show.step(.0001); I.show.stop(); }'); p.wait_for_timeout(150); P.append(Image.open(io.BytesIO(p.screenshot(timeout=180000))).convert('RGB')); print(v, ev("() => { const s = __g.isle.show.stage.land3.stats; return JSON.stringify({ tri: Math.round(s.triangles / 1000) + 'k', calls: s.calls, MB: +(s.bytes / 1048576).toFixed(1), longest: Math.round(s.longest) }); }"), flush=True)
print([e for e in g.errs if '404' not in str(e)][:4]); g.br.close(); g.pw.stop(); w, h = P[0].size; n = min(int(O.get('cols', 6)), len(P)); I = Image.new('RGB', (w * n + 6 * (n - 1), (h + 6) * -(-len(P) // n) - 6), '#101a4a')
for i, q in enumerate(P): I.paste(q, (i % n * (w + 6), i // n * (h + 6)))
I.save(OUT, quality=90); print(I.size)
