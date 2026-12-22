"""Clay dioramas behind the board. Unit = width of the picture; it is 2 units high (1:2).
usage: world.py name... | all   ->  /home/claude/art/worlds/<name>.png"""
import sys, math, time, random
import cairocffi as cairo
from claylib import *
from math import sin, cos, pi

def shine_sky(h, alb, gloss, sky, L, W, k=4):
    """Same light, but the empty sky (smooth) is worked out on a grid four times coarser, away from the edges."""
    R = max(6, W // 85); far = cv2.distanceTransform(sky.astype(np.uint8), cv2.DIST_L2, 5); near = far < R
    D, S = shine(h, alb, gloss, near, L); H = h.shape[0]; w2, h2 = W // k, H // k; r = lambda a: cv2.resize(a, (w2, h2), interpolation=cv2.INTER_AREA)
    L2 = type(L).from_buffer_copy(L); L2.maxdist = L.maxdist / k; L2.nkey, L2.nsky, L2.nspec = L.nkey * 2, L.nsky * 2, L.nspec * 2
    D2, S2 = shine(r(h) / k, r(alb), r(gloss), np.ones((h2, w2), np.uint8), L2); a = np.clip((far - R * .45) / (R * .5), 0, 1)[..., None]
    up = lambda q: cv2.resize(blur(q, .8), (W, H), interpolation=cv2.INTER_LINEAR)
    return D * (1 - a) + up(D2) * a, S * (1 - a) + up(S2) * a
DAY = os.environ.get('DAY') == '1'   # light theme: the same place in the morning
def pale(h, k=.40, v=.97):
    import colorsys
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)); a, s_, _ = colorsys.rgb_to_hsv(r, g, b); return '#' + ''.join('%02X' % int(round(c * 255)) for c in colorsys.hsv_to_rgb(a, s_ * k, v))
class Scene:
    def __init__(s, W, top, bot, mood=(1, 1, 1), power=1.0, amb=(1, 1, 1), sky=None, glow=None):
        if DAY:
            top, bot, sky = pale(top, .36, .93), pale(bot, .26, 1.0), [(a, pale(b, .30, .96 + .04 * a)) for a, b in sky] if sky else None
            mood, power, amb = tuple(.5 + .5 * c for c in mood), .92, (1.0, 1.0, 1.02); glow = [(x, y, r, c, k * .35) for x, y, r, c, k in glow or []]
        s.W, s.H = W, 2 * W; s.who = np.zeros((s.H, s.W), np.int32); s.base = np.zeros((s.H, s.W), np.float32); s.n = 1; s.who[:] = 1
        s.puff, s.cap = [0, 0], [1, 1]; s.gloss = np.full((s.H, s.W), 0.30, np.float32); s.emit = np.zeros((s.H, s.W, 3), np.float32)
        v = np.linspace(0, 1, s.H, dtype=np.float32)[:, None]; stops = sky or [(0, top), (1, bot)]
        col = np.stack([np.interp(v[:, 0], [a for a, _ in stops], [hexlin(b)[c] for _, b in stops]) for c in range(3)], -1).astype(np.float32)
        s.alb = np.repeat(col[:, None], s.W, 1); s.mood, s.power, s.ambc, s.halo = mood, power, amb, []
        if glow:                                     # soft light in the sky: (x, y, radius, colour, strength)
            for g in glow: s.halo.append(g)
    def mask(s, draw):
        f = cairo.ImageSurface(cairo.FORMAT_A8, s.W, s.H); c = cairo.Context(f); c.scale(s.W, s.W); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); draw(c); f.flush()
        return np.frombuffer(bytes(f.get_data()), np.uint8).reshape(s.H, f.get_stride())[:, :s.W] > 127
    def add(s, draw, col, z=0.02, puff=1.0, cap=0.03, gloss=0.5, col2=None, emit=0.0, clip=None):
        m = s.mask(draw)
        if clip is not None: m &= (s.who == clip) if np.isscalar(clip) else np.isin(s.who, clip)
        if not m.any(): return s.n
        s.n += 1; s.who[m] = s.n; s.base[m] = z * s.W; s.puff.append(puff); s.cap.append(cap * s.W); s.gloss[m] = gloss
        a = hexlin(col)
        if col2:
            ys = np.where(m.any(1))[0]; t = np.clip((np.arange(s.H) - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1)[:, None]; g = (a * (1 - t) + hexlin(col2) * t).astype(np.float32); s.alb[m] = np.repeat(g[:, None], s.W, 1)[m]
        else: s.alb[m] = a
        s.emit[m] = s.alb[m] * emit; return s.n
    def paint(s, draw, col, emit=0.0, on=None):      # colour only, no relief of its own
        m = s.mask(draw)
        if on is not None: m &= np.isin(s.who, on)
        s.alb[m] = hexlin(col); s.emit[m] = hexlin(col) * emit
    def render(s, out):
        lump = inflate(s.who, size=900); cap = np.array(s.cap, np.float32)[s.who]; puff = np.array(s.puff, np.float32)[s.who]
        h = blur(s.base, s.W * 0.0022) + blur(puff * cap * np.tanh(lump / cap), s.W * 0.0012)
        p = s.power; L = light(key=(-0.55, -0.78, 0.62), keycol=tuple(1.75 * p * c for c in s.mood), keyrad=0.40, fillcol=tuple(0.40 * p * c for c in (0.7, 0.85, 1.2)), top=tuple(0.55 * c for c in s.ambc), horiz=tuple(0.42 * c for c in s.ambc),
                             low=tuple(0.22 * c for c in s.ambc), nkey=9, nsky=14, nspec=5, maxdist=s.W * 0.5)
        # the wall of a part has the colour of the part, not of the sky behind it
        dist, near = cv2.distanceTransformWithLabels((s.who == 1).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); rim = (dist > 0) & (dist < s.W * .0021)
        if rim.any():
            ys, xs = np.where(s.who != 1); at = np.zeros(near.max() + 1, np.int64); at[near[ys, xs]] = ys.astype(np.int64) * s.W + xs; s.alb[rim] = s.alb.reshape(-1, 3)[at[near[rim]]]
        D, Sp = shine_sky(h, s.alb, s.gloss, s.who == 1, L, s.W)
        D = cv2.bilateralFilter(D, 9, 0.10, 3.2); Sp = cv2.bilateralFilter(Sp, 7, 0.10, 2.4); m = (s.who == 1)[..., None]; D = np.where(m, cv2.bilateralFilter(D, 15, 0.12, 7), D)
        rgb = finish(s.alb, D, Sp, np.ones_like(s.who, np.float32), sss=s.W * 0.003) + s.emit
        yy, xx = np.mgrid[0:s.H, 0:s.W].astype(np.float32) / s.W
        for (x, y, r, c, k) in s.halo:
            g = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (r * r)) * k; rgb = rgb + g[..., None] * hexlin(c) * np.where(s.who == 1, 1.0, 0.55)[..., None]
        if s.emit.any():
            q = cv2.resize(s.emit, (s.W // 4, s.H // 4), interpolation=cv2.INTER_AREA); b = sum(k * np.dstack([blur(q[..., c], s.W / 4 * r) for c in range(3)]) for r, k in ((0.008, 0.7), (0.03, 0.8), (0.09, 0.9)))
            rgb = rgb + cv2.resize(b, (s.W, s.H), interpolation=cv2.INTER_LINEAR)
        rgb = cv2.resize(rgb, (OUTW, 2 * OUTW), interpolation=cv2.INTER_AREA); im = lin2srgb(rgb); im = im + (np.random.default_rng(1).random(im.shape) - 0.5) * 1.4   # no bands in the sky
        cv2.imwrite(out, im[..., ::-1].clip(0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 3])

# ---- outlines -------------------------------------------------------------------------------
def circle(x, y, r): return lambda c: (c.arc(x, y, r, 0, 2 * pi), c.fill())
def blobs(l):
    def d(c):
        for x, y, r in l: c.arc(x, y, r, 0, 2 * pi); c.close_path(); c.new_sub_path()
        c.fill()
    return d
def oval(x, y, rx, ry, a=0):
    def d(c): c.save(); c.translate(x, y); c.rotate(a); c.scale(rx, ry); c.arc(0, 0, 1, 0, 2 * pi); c.restore(); c.fill()
    return d
def poly(pts, r=0.0):
    def d(c):
        c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path()
        if r: c.set_line_width(2 * r); c.fill_preserve(); c.stroke()
        else: c.fill()
    return d
def spline(pts, n=14):
    P = [pts[0]] + list(pts) + [pts[-1]]; o = []
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / n; a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
            o.append(tuple(0.5 * ((2 * b[j]) + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t ** 3) for j in (0, 1)))
    return o + [pts[-1]]
def snake(pts, r0, r1=None, n=14):
    q = spline(pts, n); r1 = r0 if r1 is None else r1
    def d(c):
        for i in range(len(q) - 1):
            c.set_line_width(2 * (r0 + (r1 - r0) * i / max(1, len(q) - 2))); c.move_to(*q[i]); c.line_to(*q[i + 1]); c.stroke()
    return d
def many(l): return lambda c: [d(c) for d in l]
def ridge(y, amp, seed, k=1.0, x0=-0.05, x1=1.05):
    R = random.Random(seed); w = [(R.uniform(2.2, 4.5) * k, R.uniform(0, 6.3), R.uniform(0.5, 1)) for _ in range(3)]
    f = lambda x: y + amp * sum(a * sin(b * x * 2 + c) for b, c, a in w) / 2
    return f, poly([(x0, 2.1)] + [(x0 + (x1 - x0) * i / 90, f(x0 + (x1 - x0) * i / 90)) for i in range(91)] + [(x1, 2.1)])
def leaf(x, y, l, w, a):
    def d(c): c.save(); c.translate(x, y); c.rotate(a); c.move_to(0, 0); c.curve_to(l * .3, -w, l * .75, -w * .8, l, 0); c.curve_to(l * .75, w * .8, l * .3, w, 0, 0); c.restore(); c.fill()
    return d

# ---- things ---------------------------------------------------------------------------------
def tuft(S, x, y, s, z, col, R, n=5):
    for i in range(n):
        a = -pi / 2 + (i - (n - 1) / 2) * 0.27 + R.uniform(-.08, .08); l = s * R.uniform(.7, 1.1); b = a + (0.35 if i > n / 2 else -0.35) * R.uniform(.5, 1)
        S.add(snake([(x + (i - n / 2) * s * .07, y), (x + cos(a) * l * .55, y + sin(a) * l * .55), (x + cos(b) * l, y + sin(b) * l * .98)], s * .062, s * .018), col, z + 0.002 * i, 1.0, s * .08, 0.45)
def flower(S, x, y, s, z, col, mid='#FFC94A', stem='#3E8F4E', h=None, n=5, a0=0.0):
    h = h or s * 2.2
    S.add(snake([(x, y), (x + s * .15, y - h * .5), (x, y - h)], s * .075), stem, z, 1, s * .1); S.add(leaf(x + s * .05, y - h * .32, s * .75, s * .2, -.6), stem, z + .004, 1, s * .14)
    for i in range(n): a = a0 + 2 * pi * i / n; S.add(oval(x + cos(a) * s * .42, y - h + sin(a) * s * .42, s * .40, s * .29, a), col, z + .012 + .001 * (i % 2), 1.0, s * .2, 0.5)
    S.add(circle(x, y - h, s * .24), mid, z + .012 + s * .13, 1.1, s * .2, 0.6)
def tree(S, x, y, s, z, col, trunk='#6B4A36'):
    S.add(snake([(x, y), (x - s * .02, y - s * .4), (x + s * .01, y - s * .75)], s * .085, s * .05), trunk, z, 1, s * .08)
    S.add(blobs([(x, y - s * 1.12, s * .34), (x - s * .27, y - s * .86, s * .27), (x + s * .28, y - s * .84, s * .26), (x, y - s * .78, s * .27)]), col, z + .012, 1.25, s * .22, 0.45)
def fir(S, x, y, s, z, col, trunk='#5A4232', snow=None):
    S.add(poly([(x - s * .06, y), (x + s * .06, y), (x + s * .05, y - s * .3), (x - s * .05, y - s * .3)], s * .01), trunk, z, 1, s * .06)
    for i, (yy, w, hh) in enumerate(((.18, .40, .52), (.48, .32, .48), (.78, .23, .44))):
        t = [(x - s * w, y - s * yy), (x + s * w, y - s * yy), (x, y - s * (yy + hh))]; S.add(poly(t, s * .055), col, z + .010 + .012 * i, 1.2, s * .13, 0.4)
        if snow: S.add(poly([(x - s * w * .42, y - s * (yy + hh * .55)), (x - s * w * .1, y - s * (yy + hh * .47)), (x + s * w * .16, y - s * (yy + hh * .56)), (x + s * w * .42, y - s * (yy + hh * .5)), (x, y - s * (yy + hh))], s * .05), snow, z + .016 + .012 * i, 1.0, s * .07, 0.45)
def cactus(S, x, y, s, z, col='#4FA36A', bloom='#FF7FA8'):
    S.add(many([snake([(x, y), (x, y - s)], s * .15), snake([(x, y - s * .38), (x - s * .30, y - s * .40), (x - s * .33, y - s * .72)], s * .092), snake([(x, y - s * .28), (x + s * .29, y - s * .30), (x + s * .32, y - s * .58)], s * .088)]), col, z, 1.15, s * .15, 0.5)
    for (dx, y0, y1) in ((-.055, .08, .95), (.055, .08, .95)): S.paint(snake([(x + s * dx, y - s * y0), (x + s * dx, y - s * y1)], s * .010), '#3A8455', on=[S.n])
    for i in range(5): a = 2 * pi * i / 5; S.add(oval(x + cos(a) * s * .06, y - s * 1.14 + sin(a) * s * .05, s * .065, s * .05, a), bloom, z + s * .14, 1, s * .05)
    S.add(circle(x, y - s * 1.14, s * .04), '#FFD56B', z + s * .17, 1, s * .04)
def mushroom(S, x, y, s, z, col='#E8504A', glow=0.0):
    S.add(poly([(x - s * .13, y), (x + s * .13, y), (x + s * .09, y - s * .5), (x - s * .09, y - s * .5)], s * .05), '#F3E4CC', z, 1.1, s * .1)
    def cap(c): c.save(); c.translate(x, y - s * .45); c.scale(s * .46, s * .44); c.arc(0, 0, 1, pi, 2 * pi); c.curve_to(.9, .22, -.9, .22, -1, 0); c.restore(); c.fill()
    n = S.add(cap, col, z + .014, 1.25, s * .22, 0.62, emit=glow)
    for dx, dy, r in ((-.2, .62, .07), (.08, .72, .085), (.26, .56, .055), (-.02, .53, .05)): S.add(circle(x + s * dx, y - s * dy, s * r), '#FFF3E2', z + .014 + s * .13, 1, s * .05)
def rock(S, x, y, rx, ry, z, col, gl=0.45): S.add(blobs([(x, y, ry), (x - rx * .45, y + ry * .15, ry * .78), (x + rx * .5, y + ry * .2, ry * .72)]), col, z, 1.2, ry * .8, gl)
def cloud(S, x, y, s, z, col, em=0):
    if DAY: col = pale(col, .22, 1.0)
    S.add(blobs([(x, y - s * .12, s * .30), (x - s * .32, y, s * .21), (x + s * .33, y - s * .01, s * .22), (x - s * .56, y + s * .07, s * .13), (x + s * .56, y + s * .06, s * .14), (x, y + s * .04, s * .18)]), col, z, 1.25, s * .18, 0.35, emit=em)
def moon(S, x, y, r, z, col='#F4EBD2', em=0.55, spots=True):
    em *= .3
    if DAY: col, spots, em = '#FFD772', False, .12
    n = S.add(circle(x, y, r), col, z, 1.0, r * .55, 0.4, emit=em)
    if spots:
        for dx, dy, k in ((-.3, -.2, .2), (.25, .1, .26), (-.1, .45, .14), (.35, -.45, .12)): S.add(circle(x + r * dx, y + r * dy, r * k), '#DCCFB0', z + r * .30, -0.55, r * .12, 0.3, emit=em * .8)
def crescent(S, x, y, r, z, col='#FFE7A8', em=0.6):
    def d(c): c.arc(x, y, r, 0, 2 * pi); c.new_sub_path(); c.arc_negative(x + r * .48, y - r * .22, r * .84, 2 * pi, 0); c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.fill()
    m1, m2 = circle(x, y, r), circle(x + r * .48, y - r * .22, r * .84); a = S.mask(m1) & ~S.mask(m2); S.n += 1; S.who[a] = S.n; S.base[a] = z * S.W; S.puff.append(1.1); S.cap.append(r * .4 * S.W); S.gloss[a] = .5; S.alb[a] = hexlin(col); S.emit[a] = hexlin(col) * em * .45
def stars(S, R, n, y1=1.3, col='#FFF4D6', em=0.8, rr=(.0025, .006)):
    if DAY: return
    for _ in range(n): S.add(circle(R.uniform(.02, .98), R.uniform(.03, y1), R.uniform(*rr)), col, 0.002, 1, .004, .4, emit=em * R.uniform(.5, 1))
def star5(x, y, r, a=-pi / 2, k=.5, soft=.18): return poly([(x + cos(a + pi * i / 5) * r * (1 if i % 2 == 0 else k), y + sin(a + pi * i / 5) * r * (1 if i % 2 == 0 else k)) for i in range(10)], r * soft)
def palm_leaf(S, x, y, a, l, z, col, R, droop=.5, n=9):
    """One frond cut out of a sheet of clay: a curved blade with a notched edge and a rib."""
    N = 48; P = [(x + cos(a + droop * t * t) * l * t, y + sin(a + droop * t * t) * l * t) for t in [i / N for i in range(N + 1)]]
    up, lo = [], []
    for i, (px, py) in enumerate(P):
        t = i / N; b = a + droop * t * t * 1.6; w = l * .20 * sin(pi * min(1, t * .80 + .20)) ** .8 * (1 - t) ** .35; saw = (t * n) % 1; cut = 1 - .52 * saw ** 1.6 * min(1, t * 5)
        nx, ny = -sin(b), cos(b); back = l * .045 * saw
        up.append((px + nx * w * cut - cos(b) * -back, py + ny * w * cut - sin(b) * -back)); lo.append((px - nx * w * cut - cos(b) * -back, py - ny * w * cut - sin(b) * -back))
    S.add(poly(up + lo[::-1], l * .008), col, z, 1.0, l * .055, 0.5)
    S.add(snake([P[i] for i in range(0, N - 3, 5)], l * .014, l * .005), '#8FD07A', z + .012, 1, l * .014)
def crystal(S, x, y, w, h, z, col, light_, dark, tilt=0.0, em=0.05):
    T = lambda px, py: (x + cos(tilt) * px - sin(tilt) * py, y + sin(tilt) * px + cos(tilt) * py)
    A, B, C, D, E, F_ = T(-w * .5, 0), T(-w * .5, -h * .72), T(-w * .08, -h), T(w * .5, -h * .66), T(w * .5, 0), T(w * .06, -h * .70)
    S.add(poly([A, B, C, D, E], w * .05), col, z, 0.9, w * .30, 0.78, emit=em)
    G = T(w * .10, 0); S.add(poly([A, B, F_, G], w * .015), light_, z + w * .16, .55, w * .14, 0.8, emit=em); S.add(poly([F_, D, E, G], w * .015), dark, z + w * .12, .45, w * .12, 0.8, emit=em * .5)
OUTW = 1440
from scenes import SCENES  # noqa: E402
if __name__ == '__main__':
    ks = list(SCENES) if sys.argv[1] == 'all' else [a for a in sys.argv[1:] if not a.startswith('w=')]; w = [int(a[2:]) for a in sys.argv if a.startswith('w=')]
    for k in ks:
        t = time.time(); W = w[0] if w else (1530 if DAY else 2040); OUTW = W if w else (1080 if DAY else 1440)
        SCENES[k](W).render(f'/home/claude/art/worlds/{k}{"-day" if DAY else ""}{"-t" if w else ""}.png'); print(k, round(time.time() - t, 1), flush=True)
