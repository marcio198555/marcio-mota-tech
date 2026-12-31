"""The name of the game as the title of a film: letters of warm porcelain on a base of deep blue enamel with a fine rim of gold, the arrow of gold. The shapes are those of the
first logo (tools/clay/brand3d.py: Fredoka Bold, SIL Open Font License; the same places, the same arrow).
1. python3 logo.py outline OUT.json [font=/home/claude/fonts/Fredoka.ttf]   2. blender/venv/bin/python logo.py OUTDIR shape=OUT.json [k=1] [spp=192]   3. python3 logo.py put OUTDIR/logo.png"""
import sys, os, json, math
K = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a)
W, H, U = 3200, 1560, 500.                                                          # the sheet of the first logo; U of its points are one unit here
FONT = K.get('font', '/home/claude/fonts/Fredoka.ttf')
if sys.argv[1] == 'outline':
    import numpy as np, cv2
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('L', (W, H)); f = ImageFont.truetype(FONT, 1010); f.set_variation_by_axes([700, 100]); ImageDraw.Draw(im).text((W // 2, 600), 'Fletch', font=f, fill=255, anchor='mm'); t = np.array(im)
    a = np.zeros((H, W), np.uint8); lw, cs = 330 * .40, 330; cv2.line(a, (330, 1240), (2700, 1240), 255, int(lw), cv2.LINE_AA); cv2.circle(a, (330, 1240), int(lw * .82), 255, -1, cv2.LINE_AA); tip = (2700 + cs * .46, 1240); b = 2700 - cs * .12; cv2.fillConvexPoly(a, np.array([tip, (b, 1240 + cs * .35), (b, 1240 - cs * .35)], np.int32), 255, cv2.LINE_AA)
    def rings(m, soft=9, step=6):
        m = cv2.GaussianBlur(m, (0, 0), soft); C, h = cv2.findContours((m > 127).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); out = []
        for k, c in enumerate(C):
            c = c[:, 0].astype(float); n = len(c)
            if n < 60: continue
            q = np.stack([np.convolve(np.r_[c[-12:, i], c[:, i], c[:12, i]], np.ones(13) / 13, 'same')[12:-12] for i in (0, 1)], 1)[::step]; out.append(dict(hole=int(h[0][k][3] >= 0), of=int(h[0][k][3]), me=k, pts=[[round((x - W / 2) / U, 4), round((H / 2 - y) / U, 4)] for x, y in q]))
        return out
    grow = lambda m, r: cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))); both = np.maximum(t, a); json.dump(dict(base=rings(grow(both, 58)), letters=rings(t, 5, 4)), open(sys.argv[2], 'w')); print('ok'); sys.exit()
if sys.argv[1] == 'put':
    from PIL import Image, ImageFilter
    i = Image.open(sys.argv[2]).convert('RGBA'); b = i.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); i = i.crop(b); w = 960; i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS); f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', 'assets', 'ui', 'logo.webp'); i.save(f, quality=90, alpha_quality=95, method=6); print(i.size, os.path.getsize(f)); sys.exit()
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film import *
def balloon(rings, R0, thick, m, loc, res=.0125):
    """Letters blown up like balloons: round over their whole width, holes stay holes."""
    E = [(np.array(r['pts'], float), np.roll(np.array(r['pts'], float), -1, 0)) for r in rings]; A, B = np.concatenate([e[0] for e in E]), np.concatenate([e[1] for e in E]); lo, hi = A.min(0) - 2 * res, A.max(0) + 2 * res
    nx, ny = (int(math.ceil((hi[i] - lo[i]) / res)) + 1 for i in (0, 1)); X, Y = np.meshgrid(lo[0] + np.arange(nx) * res, lo[1] + np.arange(ny) * res); d = np.full(X.shape, 9.); ins = np.zeros(X.shape, bool)
    for a, b in zip(A, B):
        e = b - a; t = np.clip(((X - a[0]) * e[0] + (Y - a[1]) * e[1]) / (e @ e + 1e-12), 0, 1); d = np.minimum(d, np.hypot(X - a[0] - t * e[0], Y - a[1] - t * e[1])); c = (a[1] > Y) != (b[1] > Y)
        if c.any(): ins ^= c & (X < (b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1] + 1e-12) + a[0])
    k = np.where(ins, np.sqrt(np.clip(1 - (1 - np.minimum(d / R0, 1)) ** 2, 0, 1)), 0.)
    for _ in range(10): v = k.copy(); v[1:-1, 1:-1] = .4 * k[1:-1, 1:-1] + .15 * (k[2:, 1:-1] + k[:-2, 1:-1] + k[1:-1, 2:] + k[1:-1, :-2]); k = np.where(ins & (d > res * 1.6), v, k)
    def f(bm):
        V = {}; S = B - A; L2 = (S * S).sum(1) + 1e-12
        def at(i, j, sg):
            key = (i, j, sg if ins[j, i] else 0)
            if key not in V:
                x, y, h = X[j, i], Y[j, i], thick * k[j, i]
                if not ins[j, i]: q = np.array([x, y]); t = np.clip(((q - A) * S).sum(1) / L2, 0, 1); H = A + S * t[:, None]; n = np.argmin(((H - q) ** 2).sum(1)); x, y = H[n]; h = 0
                V[key] = bm.verts.new((x, -sg * h, y))
            return V[key]
        for sg in (1, -1):
            for j in range(ny - 1):
                for i in range(nx - 1):
                    c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                    if not any(ins[y, x] for x, y in c): continue
                    v = [at(x, y, sg) for x, y in c]; v = [x for n_, x in enumerate(v) if x not in v[:n_]]
                    if len(v) > 2:
                        try: bm.faces.new(v if sg > 0 else v[::-1])
                        except ValueError: pass
    o = obj(bm_mesh(f), m, mat4(loc)); o.modifiers.clear(); sm = o.modifiers.new('s', 'SMOOTH'); sm.factor = .5; sm.iterations = 7; sb = o.modifiers.new('u', 'SUBSURF'); sb.levels = sb.render_levels = 1; return o
D = json.load(open(K['shape'])); k = float(K.get('k', 1)); studio(int(1500 * k), int(640 * k), spp=int(K.get('spp', 192)), eye=(-.5, 1.6, 12), look=(0, .13, 0), span=2.86, key=.98, world=.95, rim=.6, warm='#FFF3E2', cool='#C4D4FF')
por = N('porcelain'); q = por.noise(1.6, 3, .5); por.link(por.ramp(q, [(.3, '#FFFCF4'), (.7, '#FFFFFF')]), por.b.inputs['Base Color']); por.set(Roughness=.32, Subsurface_Weight=.05, Subsurface_Radius=(.04, .036, .03), Subsurface_Scale=.3, Coat_Weight=.9, Coat_Roughness=.08, Coat_IOR=1.45, Emission_Color='#FFFAF0', Emission_Strength=.24); por = por.m
base = N('base'); q = base.noise(1.1, 3, .5); base.link(base.mix(base.ramp(q, [(.3, 0.), (.75, 1.)]), '#3846C4', '#232C93'), base.b.inputs['Base Color']); base.set(Roughness=.34, Coat_Weight=.9, Coat_Roughness=.10, Coat_IOR=1.45); base = base.m; gold = stuff('gold')
for r in D['base']:
    if r['hole']: continue
    plate(r['pts'], .34, base, (0, 0, -.13), r=.11, seg=9, holes=[h['pts'] for h in D['base'] if h['hole'] and h['of'] == r['me'] and len(h['pts']) > 14]); tube([(x * .9965, y * .992, .012) for x, y in r['pts']], .011, gold, smooth=False, closed=True)
for r in D['letters']:
    if not r['hole']: balloon([r] + [h for h in D['letters'] if h['hole'] and h['of'] == r['me']], .150, .20, por, (0, 0, .12), res=.0095 if k > .7 else .0125)
X = lambda px: (px - W / 2) / U; y = (H / 2 - 1240) / U; tube([(X(330), y, .10), (X(2640), y, .10)], .112, gold, smooth=False); ball(.182, gold, (X(330), y, .11)); puff(fillet([(0, .30), (.262, -.115), (-.262, -.115)], .055), .20, gold, (X(2700) - .035, y, .11), (0, 0, -90), res=.012, ridge=.30)
shoot(os.path.join(sys.argv[1], 'logo.png')); print('logo done', flush=True)
