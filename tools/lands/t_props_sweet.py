"""The land of sugar (5.0): canes, lollipops, trees of candy floss, jelly drops, biscuits, houses of gingerbread, a ring of dough over the road, wafers. Feet on y = -1."""
from carkit import *
import toykit as K
from toykit import Toy, ell, ball, cone, cap, cyl, tor, tube, curve, cut, half, keep
S = (1, -1); UP, FRONT = (0, 1, 0), (0, 0, 1)
PINK, MINT, LEMON, SKY, LILAC, RED, CREAM, CHOC, DOUGH = '#FF7DB5', '#8FE8C8', '#FFE07A', '#8FD3FF', '#C6A2FF', '#F0405E', '#FFF6E6', '#6B3A22', '#D9954E'
def twist(t, P, r, turns, cs, n=12, m=PAINT, ends=True, per=14):
    """A bent rod with stripes that wind around it, `per` rings on every turn: round, no facets."""
    P = np.array(P, float); r = np.broadcast_to(r, (len(P),)); want = max(len(P), int(turns * per) + 1); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; at = np.linspace(0, l[-1], want); r = np.interp(at, l, r); P = np.array(curve([(*p, 0) for p in P], 12))[:, :3] if len(P) > 4 else P; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; P = np.stack([np.interp(np.linspace(0, l[-1], want), l, P[:, i]) for i in range(3)], 1); d = np.gradient(P, axis=0); d = nrm(d); up = nrm(np.cross(d[0], (0.31, 0.12, .94))); F = []
    for i in range(len(P)): up = nrm(up - d[i] * (up @ d[i])); F.append((up, np.cross(d[i], up)))
    k = len(P); r = np.broadcast_to(r, (k,)); a = lambda i, j: math.tau * j / n + math.tau * turns * i / (k - 1)
    for q, c in enumerate(cs):
        V, N_, T_ = [], [], []; w = n // len(cs)
        for i in range(k):
            for j in range(q * w, (q + 1) * w + 1): x = a(i, j); o = F[i][0] * math.cos(x) + F[i][1] * math.sin(x); V.append(P[i] + o * r[i]); N_.append(o)
        g = w + 1
        for i in range(k - 1):
            for j in range(w): T_ += [(i * g + j, i * g + j + 1, (i + 1) * g + j + 1), (i * g + j, (i + 1) * g + j + 1, (i + 1) * g + j)]
        V, N_ = np.array(V), np.array(N_); t.add((V, N_, oriented(V, N_, np.array(T_))), c=c, m=m)
    if ends: [t.ball(P[i], r[i] * 1.0, cs[0], m, n=max(8, n)) for i in (0, -1)]
def cane(c=RED, d='white', h=1.55, lean=1):
    """Two high, the hook to the right."""
    t = Racer('cane'); P = [(0, -1.05 + h * i / 9, 0) for i in range(9)] + [(lean * (.30 - .30 * math.cos(a)), -1.05 + h + .30 * math.sin(a) * 1.15, 0) for a in np.linspace(0, math.pi * 1.08, 11)]; twist(t, P, .10, 3.2, (c, d), 12); return t
def disc(t, p, r, cs, h=.13, turns=.85, n=32):
    """A round sweet with a whirl, seen from both sides."""
    p = V3(p); R_ = np.linspace(0, 1, 13) ** .8; w = n // len(cs) // 2
    for side in S:
        for q in range(len(cs) * 2):
            V, N_, T_ = [], [], []
            for i, x in enumerate(R_):
                for j in range(w + 1): b = math.tau * ((q * w + j) / n + side * turns * x * .6); z = h * math.sqrt(max(0, 1 - x ** 2.6)); V.append(p + V3((r * x * math.cos(b), r * x * math.sin(b), side * z))); N_.append(nrm(V3((x ** 1.6 * math.cos(b), x ** 1.6 * math.sin(b), side * max(.12, 1 - x ** 1.6)))))
            g = w + 1
            for i in range(len(R_) - 1):
                for j in range(w): T_ += [(i * g + j, i * g + j + 1, (i + 1) * g + j + 1), (i * g + j, (i + 1) * g + j + 1, (i + 1) * g + j)]
            V, N_, T_ = np.array(V), np.array(N_), np.array(T_); ok = np.linalg.norm(np.cross(V[T_[:, 1]] - V[T_[:, 0]], V[T_[:, 2]] - V[T_[:, 0]]), axis=1) > 1e-7; t.add((V, N_, oriented(V, N_, T_[ok])), c=cs[q % len(cs)], m=PAINT)
def lolly(cs=(PINK, 'white'), bow=MINT):
    t = Racer('lolly'); t.rod((0, -1.05, 0), (0, .30, 0), .045, c='white', m=PAINT, n=7); disc(t, (0, .46, 0), .54, cs); [t.ball((q * .13, -.12, .05), (.12, .075, .04), bow, PAINT, n=8) for q in S]; t.ball((0, -.12, .07), .05, bow, PAINT, n=8); return t
def floss(c=PINK, d='#FFB7D8'):
    t = Toy('floss'); t.lump('white', cap((0, -1.02, 0), (0, -.10, 0), .085, .065), rough=0, paint=[(RED, [K.box((0, -.95 + .2 * i, 0), (.3, .045, .3), .01, (0, 0, 24)) for i in range(5)], .008)])
    t.lump(c, ball((0, .32, 0), .50), ball((-.36, .12, .12), .33), ball((.38, .10, .04), .34), ball((.05, .02, .36), .30), ball((-.05, .06, -.36), .31), ball((.16, .62, .08), .30), k=.12, rough=.045, freq=5, paint=[(d, [ell((-.1, .72, .15), (.6, .3, .6))], .18)]); return t
def drop(c=MINT):
    t = Toy('drop'); t.lump(c, cone((0, -.40, 0), .62, .34, .55, .24), k=.05, rough=.018, freq=16, mat='gloss'); return t
def cookie():
    t = Toy('cookie'); r = np.random.RandomState(5); t.lump(DOUGH, cyl((0, -.78, 0), .92, .17, .13), rough=.02, freq=6)
    for i in range(11): a = i * 2.4; q = .22 + .066 * i; t.lump(CHOC, ell((q * math.cos(a), -.60, q * math.sin(a)), (.12, .06, .10), (0, i * 40, 0)), rough=.01)
    return t
def mallow(c='white'):
    t = Toy('mallow'); t.lump(c, cyl((0, -.42, 0), .62, .56, .26), rough=.012, freq=4); return t
def wafer():
    """A fence of wafer rolls, 2 long along x."""
    t = Racer('wafer'); [twist(t, [(x, -1.05, 0), (x, -.3, 0), (x, .42 + .12 * (i % 2), 0)], .105, .9, ('#E8AE62', '#8A4B28'), 8) for i, x in enumerate(np.linspace(-.84, .84, 7))]; [t.box((0, y, .10), (1.0, .06, .04), .02, None, CREAM, PAINT) for y in (-.45, .12)]; return t
def ginger(roof=PINK, trim='white', seed=0):
    """A house of gingerbread. Real lengths: 4.4 wide, 5 high, it looks to +z."""
    t = Racer('ginger'); w, d, h = 2.1, 1.8, 2.5; y0 = -1; P = [(-w, y0), (w, y0), (w, y0 + h), (0, y0 + h + 1.9), (-w, y0 + h)]; t.plate(P, d, (0, 0, 0), None, .05, '#B86F35', DULL)
    for q in S:
        a, b = V3((q * (w + .42), y0 + h - .32, 0)), V3((0, y0 + h + 2.02, 0)); v = b - a; L_ = np.linalg.norm(v) / 2; F_ = turnto(FRONT, np.cross(FRONT, v * -q)); up = F_[:, 1] if F_[1, 1] > 0 else -F_[:, 1]; F2 = np.stack([nrm(v) * q, up, np.cross(nrm(v) * q, up)], 1); t.box((a + b) / 2 + up * .10, (L_, .14, d + .38), .10, F2, roof, PAINT)
        for i in range(4):
            for z in np.linspace(-d * .75, d * .75, 4): o = a + v * ((i + .5) / 4) + up * .25 + V3((0, 0, z + .2 * (i % 2))); t.ball(o, (.17, .10, .17), (MINT, LEMON, SKY, RED, LILAC)[(i * 4 + int(z * 3) + seed) % 5], PAINT, n=8)
        for s in S: A, B = V3((q * (w + .40), y0 + h - .28, s * (d + .40))), V3((0, y0 + h + 2.06, s * (d + .40))); t.tube([A + (B - A) * k + V3((0, -.10 * abs(math.sin(k * 15.7)), 0)) for k in np.linspace(0, 1, 26)], .13, trim, PAINT, 6)
        [t.tube([(q * w, y0, s * d), (q * w, y0 + h, s * d)], .12, trim, PAINT, 6) for s in S]
    for s in (1,):
        t.box((0, y0 + .85, s * (d + .04)), (.52, .85, .05), .04, None, CHOC, DULL); t.tube([(-.60, y0, d + .10), (-.60, y0 + 1.5, d + .10), (-.32, y0 + 1.95, d + .10), (.32, y0 + 1.95, d + .10), (.60, y0 + 1.5, d + .10), (.60, y0, d + .10)], .09, trim, PAINT, 6, 4); t.ball((.32, y0 + .85, d + .13), .07, LEMON, PAINT, n=8)
        for x in (-1.32, 1.32): t.box((x, y0 + 1.35, d + .04), (.40, .44, .05), .03, None, '#FFE3A0', LAMP); t.tube([(x - .44, y0 + .87, d + .10), (x + .44, y0 + .87, d + .10), (x + .44, y0 + 1.83, d + .10), (x - .44, y0 + 1.83, d + .10)], .075, trim, PAINT, 6, close=True); t.box((x, y0 + 1.35, d + .10), (.03, .44, .02), .01, None, trim, PAINT); t.box((x, y0 + 1.35, d + .10), (.40, .03, .02), .01, None, trim, PAINT)
    t.ball((0, y0 + h + .75, d + .06), (.30, .30, .10), RED, PAINT, n=12); t.box((1.15, y0 + h + 1.6, -.6), (.30, .62, .30), .06, None, '#B86F35', DULL); t.ball((1.15, y0 + h + 2.25, -.6), (.42, .20, .42), trim, PAINT, n=10)
    for i in range(7): x = -w + .5 + i * (2 * w - 1) / 6; t.ball((x, y0 + h - .16, d + .05), .13, (RED, MINT, LEMON, SKY)[(i + seed) % 4], PAINT, n=8)
    return t
def ringcake(c=PINK, seed=0):
    """A ring of dough with icing: the road goes through it. In the box from -1 to 1, it looks along z."""
    t = Toy('ringcake'); R_, r = .775, .215; r0 = np.random.RandomState(seed + 1); t.lump('#E0A05A', tor((0, 0, 0), R_, r, (90, 0, 0)), rough=.008, freq=5, paint=[('#C07F3E', [tor((0, 0, 0), R_, r * .55, (90, 0, 0))], .02)])
    A = np.linspace(0, math.tau, 41)[:-1]; t.lump(c, *[ell(((R_ + .035 * math.sin(7 * a)) * math.cos(a), (R_ + .035 * math.sin(7 * a)) * math.sin(a), q * .115), (.135 + .025 * math.sin(5 * a + q), .135 + .025 * math.sin(5 * a + q), .125)) for a in A for q in S], k=.06, rough=.006, mat='gloss')
    for i in range(64): a = r0.uniform(0, 6.28); b = r0.uniform(-.09, .09); q = S[i % 2]; p = V3(((R_ + b) * math.cos(a), (R_ + b) * math.sin(a), q * (.235 - 2.2 * b * b))); v = V3((math.cos(i * 1.7), math.sin(i * 1.7), 0)) * .030; t.lump((LEMON, SKY, 'white', MINT, RED)[i % 5], cap(tuple(p - v), tuple(p + v), .014), rough=0)
    return t
def cream():
    """A heap of whipped cream with a cherry."""
    t = Toy('cream'); L = []
    for i in range(46): k = i / 45; a = i * .62; q = .62 * (1 - k) ** .9; L.append((q * math.cos(a), -.82 + 1.45 * k, q * math.sin(a), .27 * (1 - k) + .07))
    t.lump('#FFFBF4', tube(L, .03), k=.03, rough=.006); t.lump(RED, ball((0, .76, 0), .19), rough=.004, mat='gloss'); t.lump('leaf', tube(curve([(0, .90, 0, .02), (.05, 1.02, .02, .016), (.14, 1.10, .03, .012)])), rough=0); return t
def sprinkle(c=RED): t = Toy('sprinkle'); t.lump(c, cap((-.55, -.80, 0), (.55, -.80, 0), .20), rough=0, mat='gloss'); return t
