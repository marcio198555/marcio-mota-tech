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
D = json.load(open(K['shape'])); k = float(K.get('k', 1)); studio(int(1500 * k), int(640 * k), spp=int(K.get('spp', 192)), eye=(-.5, 1.6, 12), look=(0, .13, 0), span=2.86, key=.52, world=.74, rim=.55, warm='#FFEBD2', cool='#B4C8FF')
por = N('porcelain'); q = por.noise(1.6, 3, .5); por.link(por.ramp(q, [(.3, '#FFEFD8'), (.7, '#FFF9EE')]), por.b.inputs['Base Color']); por.set(Roughness=.34, Subsurface_Weight=.30, Subsurface_Radius=(.10, .06, .04), Subsurface_Scale=.5, Coat_Weight=.9, Coat_Roughness=.09, Coat_IOR=1.5); por = por.m
base = N('base'); q = base.noise(1.1, 3, .5); base.link(base.mix(base.ramp(q, [(.3, 0.), (.75, 1.)]), '#27309A', '#171C5E'), base.b.inputs['Base Color']); base.set(Roughness=.36, Coat_Weight=1., Coat_Roughness=.05, Coat_IOR=1.55); base = base.m; gold = stuff('gold')
for r in D['base']:
    if r['hole']: continue
    plate(r['pts'], .34, base, (0, 0, -.13), r=.11, seg=9, holes=[h['pts'] for h in D['base'] if h['hole'] and h['of'] == r['me'] and len(h['pts']) > 14]); tube([(x * .9965, y * .992, .012) for x, y in r['pts']], .011, gold, smooth=False, closed=True)
for r in D['letters']:
    if r['hole']: continue
    plate(r['pts'], .40, por, (0, 0, .14), r=.115, seg=12, holes=[h['pts'] for h in D['letters'] if h['hole'] and h['of'] == r['me']])
X = lambda px: (px - W / 2) / U; y = (H / 2 - 1240) / U; tube([(X(330), y, .10), (X(2640), y, .10)], .112, gold, smooth=False); ball(.182, gold, (X(330), y, .11)); puff(fillet([(0, .30), (.262, -.115), (-.262, -.115)], .055), .20, gold, (X(2700) - .035, y, .11), (0, 0, -90), res=.012, ridge=.30)
shoot(os.path.join(sys.argv[1], 'logo.png')); print('logo done', flush=True)
