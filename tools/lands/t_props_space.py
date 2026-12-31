"""What floats beside the road among the stars (5.0): asteroids with crystals, gates of light, a station, satellites, small worlds of grass, platforms. Real lengths, the middle at (0, 0, 0) unless said otherwise."""
from carkit import *
import toykit as K
from toykit import Toy, ell, ball, cone, cap, cut, half, keep
S = (1, -1); UP, FRONT = (0, 1, 0), (0, 0, 1)
CYAN, GOLD, PINK, VIOLET, WHITE = '#2FD0FF', '#FFC23A', '#FF5FB0', '#8E6BFF', '#EEF3FF'
def asteroid(seed=0, c='#A79A94', crystal=None):
    """A broken rock: lumps with flat broken sides, craters with a raised rim, darker in its hollows, pale dust on what looks up."""
    t = Toy('asteroid rock'); r = np.random.RandomState(seed + 3); lean = lambda d: (math.degrees(math.atan2(d[2], d[1])), 0, -math.degrees(math.atan2(d[0], math.hypot(d[1], d[2])))); D = [nrm(V3(r.normal(size=3)) * (1, .8, 1)) for _ in range(9)]
    Q = [((r.uniform(-.26, .26), r.uniform(-.20, .20), r.uniform(-.26, .26)), (r.uniform(.48, .72), r.uniform(.40, .60), r.uniform(.46, .68)), (r.uniform(-30, 30), r.uniform(0, 90), r.uniform(-30, 30))) for _ in range(5)]; W = [(d, r.uniform(.60, .76)) for d in D[:6]]; L = [ell(*q) for q in Q]; F_ = [keep(half(tuple(d * w), tuple(d)), .07) for d, w in W]; holes, rims, dark = [], [], []
    def skin(d):                                         # how far the rock reaches in a direction
        o = 0
        for p, e, a in Q:
            R = rotm(a); u, v = (R.T @ d) / V3(e), (R.T @ V3(p)) / V3(e); A, B, C_ = u @ u, u @ v, v @ v - 1; k = B * B - A * C_; o = max(o, (B + math.sqrt(k)) / A if k > 0 else 0)
        return min([o] + [w / (d @ n) for n, w in W if d @ n > .05])
    for i in range(8):
        a, b = i * 2.399963 + r.uniform(-.4, .4), 1 - 2 * (i + .5) / 8; q = math.sqrt(1 - b * b); d = V3((q * math.cos(a), b * .9, q * math.sin(a))); d = nrm(d); R_ = r.uniform(.12, .30) * (1.15 if i % 3 == 0 else .75); at = d * (skin(d) - .02)
        rims.append(ell(tuple(at - d * .075), (R_ * 1.22, .115, R_ * 1.22), lean(d))); holes.append(cut(ball(tuple(at + d * R_ * .42), R_), .035)); dark.append(ball(tuple(at - d * R_ * .30), R_ * .72))
    t.lump(c, *L, *F_, *rims, *holes, k=.12, rough=.060, freq=3.4, paint=[(mix_(c, '#4A3F5E', .55), dark, .10), (mix_(c, '#FFFFFF', .30), [ell((r.uniform(-.3, .3), .74, r.uniform(-.3, .3)), (.55, .30, .50))], .25), (mix_(c, '#5E4A48', .35), [ell((r.uniform(-.6, .6), -.30, r.uniform(-.6, .6)), (.42, .30, .42))], .20)])
    for i in range(5): d = nrm(V3(r.normal(size=3))); t.lump(mix_(c, '#3E3650', .25), ell(tuple(d * (skin(d) - .01)), (r.uniform(.05, .10), r.uniform(.05, .08), r.uniform(.05, .10))), rough=.03, freq=9)
    if crystal:
        for i in range(7): a = i * .9 + r.uniform(-.2, .2); d = nrm(V3((math.sin(a) * (.25 + .12 * (i % 3)), 1, math.cos(a) * (.25 + .12 * (i % 3))))); t.lump(crystal, cone(tuple(d * (skin(d) + .10)), .080 + .02 * (i % 2), .012, .20 + .09 * (i % 3), .015, lean(d)), rough=0, mat='light', solid=False)
    return t
def mix_(a, b, k): q = [(1 - k) * int(a[i:i + 2], 16) + k * int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#' + ''.join(f'{int(round(v)):02X}' for v in q)
def gate(R_=5.4, a=CYAN, b=GOLD):
    """A ring the road goes through; it looks along z."""
    t = Racer('gate'); t.ring((0, 0, 0), R_, .30, FRONT, WHITE, PAINT, 64, 12); [t.ring((0, 0, q * .24), R_ - .20, .075, FRONT, a, LAMP, 64, 6) for q in S]; t.ring((0, 0, 0), R_ + .30, .06, FRONT, b, LAMP, 64, 6)
    for i in range(12):
        w = i * math.tau / 12; d = V3((math.sin(w), math.cos(w), 0)); F_ = np.stack([np.cross(d, FRONT), d, V3(FRONT)], 1); t.box(d * R_, (.42, .36, .46), .10, F_, '#39408C' if i % 2 else '#4C55B4', PAINT); t.box(d * (R_ + .40), (.16, .10, .30), .04, F_, b, LAMP)
        for q in S: t.emblem(None, d * (R_ + .0) + V3((0, 0, q * .47)), (0, 0, q), .62, c=GOLD, m=LAMP, lift=.02, up=tuple(-d))
    return t
def wing(t, p, w, h, F_, n=6):
    """Cells for the light of the sun."""
    p = V3(p); t.box(p, (w, h, .035), .01, F_, '#C9D2F2', PAINT)
    for i in range(n): x = (i - (n - 1) / 2) * 2 * w / n; [t.box(p + F_ @ V3((x, 0, q * .042)), (w / n - .035, h - .07, .008), .003, F_, '#1B2F8F', PAINT) for q in S]
    [t.box(p + F_ @ V3((0, y, q * .052)), (w - .05, .010, .004), .002, F_, '#7FA0F5', DULL) for q in S for y in (-h / 2, 0, h / 2)]
def satellite():
    """2 high as a thing that stands there many times: it lies in the box from -1 to 1."""
    t = Racer('satellite'); t.box((0, 0, 0), (.20, .26, .20), .03, None, '#F0B73C', PAINT); [t.box((0, y, 0), (.21, .012, .21), .004, None, '#FFF0C0', PAINT) for y in (-.12, .12)]; t.rod((-.30, 0, 0), (.30, 0, 0), .022, c='#C9D2F2', m=PAINT, n=7); [wing(t, (q * .62, 0, 0), .30, .19, rotm((24, 0, 0)), 4) for q in S]
    t.rev([(.0, .02), (.05, .16), (.12, .25), (.13, .25), (.06, .14), (.03, .0001)], (0, .28, 0), (0.25, 1, .35), WHITE, PAINT, 18); t.rod((0, .30, 0), (.10, .62, .14), .012, c='#C9D2F2', m=PAINT, n=5); t.ball((.10, .63, .14), .035, '#FF5A5A', LAMP, n=7); t.ball((0, -.33, 0), .06, CYAN, LAMP, n=8); return t
def station():
    """A station: a long body with a ring that turns around it, wings, a dish, windows, a sign."""
    t = Racer('station'); X = (1, 0, 0); t.rev([(-6.2, .0001), (-6.0, .9), (-5.4, 1.25), (-2.2, 1.25), (-2.0, 1.55), (2.0, 1.55), (2.2, 1.25), (5.4, 1.25), (6.0, .8), (6.3, .8), (6.35, .0001)], (0, 0, 0), X, WHITE, PAINT, 26)
    for x, c in ((-5.4, '#3B46B8'), (-2.1, GOLD), (2.1, GOLD), (5.4, '#3B46B8')): t.rev([(x - .13, 1.27), (x - .10, 1.62 if abs(x) < 3 else 1.33), (x + .10, 1.62 if abs(x) < 3 else 1.33), (x + .13, 1.27)], (0, 0, 0), X, c, PAINT, 26)
    for i in range(16):                                  # windows all round the thick part and along the thin one
        w = i * math.tau / 16; d = V3((0, math.cos(w), math.sin(w))); F_ = np.stack([V3(X), d, np.cross(X, d)], 1); [t.box(d * 1.552 + V3((x, 0, 0)), (.24, .02, .17), .008, F_, '#FFE3A0' if (i + int(x * 2)) % 5 else '#9FE4FF', LAMP) for x in (-1.2, -.4, .4, 1.2)]
        if i % 2 == 0: [t.box(d * 1.252 + V3((x, 0, 0)), (.16, .02, .10), .008, F_, '#FFE3A0', LAMP) for x in (-4.6, -3.8, -3.0, 3.0, 3.8, 4.6)]
    t.ring((0, 0, 0), 5.2, .50, X, WHITE, PAINT, 56, 12); [t.ring((q * .30, 0, 0), 5.55, .05, X, CYAN, LAMP, 56, 5) for q in S]
    for i in range(4): w = i * math.tau / 4 + .4; d = V3((0, math.cos(w), math.sin(w))); t.rod(d * 1.5, d * 4.8, .20, c='#AEB8E6', m=PAINT, n=9)
    for i in range(28): w = i * math.tau / 28; d = V3((0, math.cos(w), math.sin(w))); F_ = np.stack([V3(X), d, np.cross(X, d)], 1); [t.box(V3((q * .505, 0, 0)) + d * 5.2, (.012, .17, .24), .004, F_, '#FFE3A0' if i % 4 else PINK, LAMP) for q in S]
    for x in (-4.3, 4.3):
        for q in S: t.rod((x, 0, 0), (x, 0, q * 6.2), .10, c='#AEB8E6', m=PAINT, n=8); wing(t, (x, 0, q * 4.4), 1.05, 2.4, rotm((90, 0, 0)) @ rotm((0, 0, 0)), 5)
    t.rod((0, 1.4, 0), (0, 3.0, 0), .10, c='#AEB8E6', m=PAINT, n=8); t.rev([(0, .10), (.35, 1.1), (.95, 1.75), (1.02, 1.75), (.45, 1.05), (.18, .0001)], (0, 3.0, 0), (.4, 1, .5), WHITE, PAINT, 30); t.ball((.45, 4.35, .56), .14, PINK, LAMP, n=9); return t
def platform(r=5.4, c='#4C55B4', light=CYAN):
    """A round floor that floats: its upper side at y = 0."""
    t = Racer('platform'); t.rev([(-2.3, .0001), (-2.2, r * .22), (-1.0, r * .62), (-.42, r * .97), (-.30, r), (-.05, r), (0, r * .985), (.0, .0001)], (0, 0, 0), UP, c, PAINT, 48); t.rev([(-.26, r + .02), (-.17, r + .06), (-.09, r + .02)], (0, 0, 0), UP, light, LAMP, 48); [t.rev([(y - .05, q - .02), (y, q + .05), (y + .05, q - .02)], (0, 0, 0), UP, k, LAMP, 36) for y, q, k in ((-1.0, r * .63, GOLD), (-1.75, r * .37, light))]
    t.rev([(-2.75, .0001), (-2.7, .35), (-2.25, r * .20)], (0, 0, 0), UP, light, LAMP, 20); return t
def islet(seed=0, r=3.2):
    """A small world of grass: flat above (y = 0), rock below."""
    t = Toy('islet'); q = np.random.RandomState(seed + 9); t.lump('#7C5B8E', cone((0, -.95, 0), r * .92, r * .16, 1.0 + .5 * (seed % 2), .5), *[ell((r * .55 * math.cos(a), -.9 + q.uniform(-.3, .2), r * .55 * math.sin(a)), (r * .36, q.uniform(.7, 1.2), r * .36)) for a in np.arange(5) * 1.26 + seed], k=.35, rough=.10, freq=1.3, paint=[('#A583B4', [K.box((0, -1.05, 0), (9, .16, 9), .05), K.box((0, -1.8, 0), (9, .12, 9), .05)], .2)])
    t.lump('#5CC05A', ell((0, -.16, 0), (r, .42, r)), *[ell((r * .72 * math.cos(a), -.22, r * .72 * math.sin(a)), (r * .36, .36, r * .36)) for a in np.arange(7) * .9], keep(half((0, .02, 0), (0, 1, 0)), .05), k=.2, rough=.03, freq=2.2, paint=[('#8BDC63', [ell((q.uniform(-1, 1), .2, q.uniform(-1, 1)), (r * .5, .5, r * .4))], .4)]); return t
def crystal(c=CYAN, d='#BFF3FF'):
    t = Toy('crystals')
    for i, (x, z, h, a, b) in enumerate(((0, 0, .95, 0, 0), (.34, .10, .62, -18, 8), (-.30, .16, .66, 16, 10), (.10, -.32, .56, -4, -20), (-.16, -.24, .44, 14, -16))): t.lump((c, d)[i % 2], cone((x, -1 + h * .62, z), .17 - .02 * i, .03, h * .62, .02, (b, 0, a)), rough=0, mat='light', solid=False)
    return t
def bulb(c=CYAN):
    """A lamp at the edge of the road: 1 high."""
    t = Racer('bulb'); t.rod((0, -.1, 0), (0, .52, 0), .05, .035, c='#AEB8E6', m=PAINT, n=7); t.ball((0, .60, 0), .11, c, LAMP, n=9); return t
