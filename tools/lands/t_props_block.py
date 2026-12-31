"""Houses of a town with a character (5.0). One profile runs round each of them (plinth, ledges, set-backs, crown) over a plan with round corners, so nothing is a box;
rows of windows with rooms behind them (the game draws those: STUFF in course3d.ts, kinds 9 to 11), lintels, piers, balconies with green, shops with striped awnings;
tanks, gardens, domes and spires on the roofs. Real lengths: foot on y = -1, front to +z. house(...) gives a model, `front`, `roof` say where signs and plants may go."""
from carkit import *
import stuffs
S = (1, -1); UP, FRONT = (0, 1, 0), (0, 0, 1)
SIDES = (((1, 0, 0), (0, 0, 1)), ((0, 0, -1), (1, 0, 0)), ((0, 0, 1), (-1, 0, 0)), ((-1, 0, 0), (0, 0, -1)))      # (along, out): front, right, left, back
def mixc(a, b, k): q = [(1 - k) * int(a[i:i + 2], 16) + k * int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#' + ''.join(f'{int(round(v)):02X}' for v in q)
def brick(c): stuffs.COLOURS[c.upper()] = 'brick'; return c
def stone(c): stuffs.COLOURS[c.upper()] = 'stone'; return c
def plain(c): stuffs.COLOURS[c.upper()] = 'plaster'; return c
def outline(w, d, r, n=4):
    """w x d with round corners: points and directions (x, z), 4 (n + 1) of them, round from the right side over the front."""
    r = max(.01, min(r, w / 2 - .01, d / 2 - .01)); a = (np.arange(4)[:, None] + np.arange(n + 1)[None] / n).ravel() * math.pi / 2; k = np.repeat(np.arange(4), n + 1); D = np.stack([np.cos(a), np.sin(a)], 1); C = np.array([(1, 1), (-1, 1), (-1, -1), (1, -1)])[k] * (w / 2 - r, d / 2 - r); return C + D * r, D
PARTS = [4]
def loft(t, prof, w, d, r, c, m=DULL, n=None, crease=32, lid=False):
    """prof: (how far out, height) from below to above. lid: closed above."""
    n = n or PARTS[0]; P = np.array(prof, float); k = len(P) - 1; T2 = nrm(P[1:] - P[:-1]); N2 = np.stack([T2[:, 1], -T2[:, 0]], 1); lim = math.cos(math.radians(crease)); V, N, T = [], [], []; b = 0
    ring = lambda o: outline(w + 2 * o, d + 2 * o, max(.03, r + o) if o > 0 else min(r, min(w, d) / 2 + o - .02), n)
    for i in range(k):
        for j, q in ((i, i - 1), (i + 1, i + 1)):
            nn = nrm(N2[i] + N2[q]) if 0 <= q < k and N2[i] @ N2[q] > lim else N2[i]; p, D = ring(P[j, 0]); V.append(np.stack([p[:, 0], np.full(len(p), P[j, 1]), p[:, 1]], 1)); N.append(np.stack([D[:, 0] * nn[0], np.full(len(p), nn[1]), D[:, 1] * nn[0]], 1))
        s = len(p); e = np.arange(s); f = (e + 1) % s; T += [np.stack([b + e, b + s + e, b + s + f], 1), np.stack([b + e, b + s + f, b + f], 1)]; b += 2 * s
    if lid: p, D = ring(P[-1, 0]); s = len(p); V += [np.stack([p[:, 0], np.full(s, P[-1, 1]), p[:, 1]], 1), [[0, P[-1, 1], 0]]]; N.append(np.tile((0., 1, 0), (s + 1, 1))); e = np.arange(s); T.append(np.stack([b + e, np.full(s, b + s), b + (e + 1) % s], 1))
    V, N = np.vstack(V), np.vstack(N); t.add((V, N, oriented(V, N, np.vstack(T))), c=c, m=m)
def panes(t, Q, c, m):
    """Windows in one go: (middle, half width, half height, along, out, arched)."""
    if not Q: return
    V, N, T = [], [], []
    for p, a, b, x, n, arch in Q:
        k = len(V); p, x, n = V3(p), V3(x), V3(n); u = V3(UP)
        if arch: q = [(-a, -b), (a, -b), (a, b - a * .9)] + [(a * math.cos(w), b - a * .9 + a * .9 * math.sin(w)) for w in np.linspace(0, math.pi, 7)[1:-1]] + [(-a, b - a * .9)]
        else: q = [(-a, -b), (a, -b), (a, b), (-a, b)]
        V += [p + x * i + u * j for i, j in q]; N += [n] * len(q); T += [(k, k + i, k + i + 1) for i in range(1, len(q) - 1)]
    V, N = np.array(V), np.array(N, float); t.add((V, N, oriented(V, N, np.array(T))), c=c, m=m)
def bars(t, Q, c, m=DULL, e=.035, soft=True):
    """Things that stand out of a wall: (middle on the wall, half width, half height, how far out, along, out). Five sides, soft edges."""
    if not Q: return
    V, N, T = [], [], []
    for p, a, b, o, x, n in Q:
        p, x, n = V3(p), V3(x), V3(n); u = V3(UP); g = min(e, a * .8, b * .8, o * .8) if soft else 0
        for A, B, C, h, k, z in ((x, u, n, a - g, b - g, o), (-u, x, n, o - g, a - g, b), (u, x, n, o - g, a - g, b), (x, n, u, 0, 0, 0)):
            if z == 0: break
            i = len(V)
            if A is x: q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; V += [p + x * s * h + u * v * k + n * z for s, v in q]; N += [n] * 4
            else: V += [p + A * z + x * s * k + n * (v * h) for s, v in ((-1, 0), (1, 0), (1, 1), (-1, 1))]; N += [A] * 4
            T += [(i, i + 1, i + 2), (i, i + 2, i + 3)]
        for s in S: i = len(V); V += [p + x * s * a + u * j * (b - g) + n * l * (o - g) for j, l in ((-1, 0), (1, 0), (1, 1), (-1, 1))]; N += [x * s] * 4; T += [(i, i + 1, i + 2), (i, i + 2, i + 3)]
        for s in S if soft else ():                      # the soft edges in front
            i = len(V); V += [p + x * s * (a - g) - u * (b - g) + n * o, p + x * s * a - u * (b - g) + n * (o - g), p + x * s * a + u * (b - g) + n * (o - g), p + x * s * (a - g) + u * (b - g) + n * o]; N += [n, x * s, x * s, n]; T += [(i, i + 1, i + 2), (i, i + 2, i + 3)]
            i = len(V); V += [p + u * s * (b - g) - x * (a - g) + n * o, p + u * s * b - x * (a - g) + n * (o - g), p + u * s * b + x * (a - g) + n * (o - g), p + u * s * (b - g) + x * (a - g) + n * o]; N += [n, u * s, u * s, n]; T += [(i, i + 1, i + 2), (i, i + 2, i + 3)]
    V, N = np.array(V), np.array(N, float); t.add((V, N, oriented(V, N, np.array(T))), c=c, m=m)
WARM = ('#FFD08A', '#FFE2AE', '#FFBE6A', '#FFD9C0', '#BFE2FF', '#FFB0D6'); CHOICE = (.36, .26, .18, .08, .07, .05)
class Town:
    """What the houses of one night have in common."""
    def __init__(s, lit=.52, dark='#18214C', warm=WARM, light=LAMP): s.lit, s.dark, s.warm, s.light = lit, dark, warm, light
def windows(t, town, r, w, d, rc, y0, y1, floor=1.22, col=1.0, size=(.33, .42), arch=False, lintel=None, sill=None, pier=None, faces=(0, 1, 2, 3), out=0., skip=None, trims=(0, 1, 2)):
    """Rows of them on the flat parts of a storey w x d; gives the places (face, column, floor, point, along, out)."""
    on, off, L, B, P, O = {}, [], [], [], [], []; fl = max(1, int((y1 - y0) / floor + .25)); fh = (y1 - y0) / fl
    for f in faces:
        x, n = SIDES[f]; W, D = (w, d) if f in (0, 3) else (d, w); use = W - 2 * rc + .12; k = max(1, int(use / col + .12)); g = use / k; a = min(size[0] * col, g * .40)
        for j in range(fl):
            band = r.uniform() < .10; asleep = r.uniform() < .08
            for i in range(k):
                p = V3(n) * (D / 2 + out + .012) + V3(x) * ((i - (k - 1) / 2) * g) + V3((0, y0 + (j + .47) * fh, 0)); O.append((f, i, j, p, V3(x), V3(n)))
                if skip and skip(f, i, j, k, fl): continue
                q = (p, a, size[1] * fh, x, n, arch or (arch is None and j == fl - 1)); (on.setdefault(town.warm[r.choice(len(town.warm), p=CHOICE)], []) if r.uniform() < (.95 if band else .06 if asleep else town.lit) else off).append(q); b = size[1] * fh
                if lintel and f in trims: L.append((p + V3((0, b + .055, 0)) - V3(n) * .012, a + .07, .055, .06, x, n))
                if sill and f in trims: B.append((p - V3((0, b + .035, 0)) - V3(n) * .012, a + .06, .035, .09, x, n))
        if pier: P += [(V3(n) * (D / 2 + out) + V3(x) * ((i - k / 2) * g) + V3((0, (y0 + y1) / 2, 0)), pier[0], (y1 - y0) / 2 + pier[2], pier[1], x, n) for i in range(k + 1)]
    [panes(t, q, c, town.light) for c, q in on.items()]; panes(t, off, town.dark, PAINT)
    if L: bars(t, L, lintel, soft=False)
    if B: bars(t, B, sill, soft=False)
    if P: bars(t, P, pier[3], soft=pier[0] > .07)
    return O
def awning(t, w, y, z, c, c2='#FFF1DC', deep=.62, n=None):
    """Striped cloth over a shop window, with a scalloped edge."""
    n = n or max(5, int(w / .26) | 1); a = w / n; V, N, C = [[], []], [[], []], [[], []]
    for i in range(n):
        q = i % 2; x0, x1 = -w / 2 + i * a, -w / 2 + (i + 1) * a; v, nn, tt = V[q], N[q], C[q]; b = len(v); up = nrm(V3((0, deep, .30)))
        v += [V3((x0, y, z)), V3((x1, y, z)), V3((x1, y - .15, z + deep * .55)), V3((x0, y - .15, z + deep * .55)), V3((x1, y - .34, z + deep)), V3((x0, y - .34, z + deep))]; nn += [nrm(V3((0, 1, .25)))] * 2 + [up] * 2 + [nrm(V3((0, .8, .9)))] * 2; tt += [(b, b + 1, b + 2), (b, b + 2, b + 3), (b + 3, b + 2, b + 4), (b + 3, b + 4, b + 5)]
        b = len(v); m = 5; v += [V3((x0 + (x1 - x0) * u, y - .34, z + deep)) for u in np.linspace(0, 1, m)] + [V3((x0 + (x1 - x0) * u, y - .43 - .06 * math.sin(math.pi * u), z + deep + .01)) for u in np.linspace(0, 1, m)]; nn += [V3((0, 0, 1))] * (2 * m); tt += [q_ for e in range(m - 1) for q_ in ((b + e, b + m + e, b + m + e + 1), (b + e, b + m + e + 1, b + e + 1))]
    for q, k in ((0, c), (1, c2)): v, nn = np.array(V[q]), np.array(N[q]); tt = oriented(v, nn, np.array(C[q])); t.add((np.vstack([v, v - nn * .012]), np.vstack([nn, -nn]), np.vstack([tt, tt[:, ::-1] + len(v)])), c=k, m=DULL)
def shop(t, town, w, d, c, r, wood='#3A2A4A', y0=-1.0, high=2.0):
    """The street floor: a wide window with things in it, a door, posts, an awning."""
    z = d / 2; W = w - .7; door = r.choice((-1, 1)); dw = .46; x0, x1 = -W / 2, W / 2
    if door < 0: xd = x0 + dw; a, b = x0 + 2 * dw + .12, x1
    else: xd = x1 - dw; a, b = x0, x1 - 2 * dw - .12
    k = max(1, round((b - a) / 1.5)); g = (b - a) / k; lamp_ = town.warm[r.randint(3)]
    panes(t, [((a + g * (i + .5), y0 + .32 + (high - .72) / 2, z + .03), g / 2 - .05, (high - .72) / 2, (1, 0, 0), FRONT, False) for i in range(k)], lamp_, town.light); panes(t, [((xd, y0 + .12 + (high - .46) / 2, z + .03), dw - .08, (high - .46) / 2, (1, 0, 0), FRONT, True)], town.warm[r.randint(3)], town.light)
    bars(t, [((x, y0 + high / 2 - .06, z), .06, high / 2 - .06, .10, (1, 0, 0), FRONT) for x in sorted({round(q, 3) for q in [x0 - .06, x1 + .06, a - .05, b + .05] + [a + g * i for i in range(1, k)]})] + [(((a + b) / 2, y0 + .16, z), (b - a) / 2, .15, .12, (1, 0, 0), FRONT), ((0, y0 + high - .10, z), W / 2 + .16, .13, .14, (1, 0, 0), FRONT)], wood); awning(t, W + .1, y0 + high - .16, z + .10, c)
def balcony(t, p, x, n, a=.55, c='#2A2F5A', deep=.42, green=None):
    p, x, n = V3(p), V3(x), V3(n); F_ = np.stack([x, V3(UP), n], 1); o = p - V3(UP) * .56; t.box(o + n * deep / 2, (a, .045, deep / 2), .03, F_, c, DULL); [t.rod(o + n * deep + x * u + V3(UP) * .04, o + n * deep + x * u + V3(UP) * .40, .014, c=c, m=DULL, n=3, ends=False) for u in np.linspace(-a + .03, a - .03, 6)]
    for s in S: t.rod(o + x * s * (a - .03) + V3(UP) * .40, o + n * deep + x * s * (a - .03) + V3(UP) * .40, .022, c=c, m=DULL, n=4, ends=False)
    t.rod(o + n * deep - x * (a - .01) + V3(UP) * .41, o + n * deep + x * (a - .01) + V3(UP) * .41, .026, c=c, m=DULL, n=5, ends=False)
def tank(t, x, y, z, q=1.0, c='#8A5F48'):
    t.rev([(y + .42 * q, .0001), (y + .42 * q, .60 * q), (y + .50 * q, .64 * q), (y + 1.52 * q, .60 * q), (y + 1.56 * q, .70 * q), (y + 1.62 * q, .70 * q), (y + 2.10 * q, .05 * q), (y + 2.14 * q, .0001)], (x, 0, z), UP, c, DULL, 12, crease=30); [t.rev([(y + h * q - .03, .60 * q), (y + h * q, .655 * q), (y + h * q + .03, .60 * q)], (x, 0, z), UP, '#3A3550', DULL, 12) for h in (.78, 1.25)]
    for a in (.8, 2.4, 3.9, 5.5): t.rod((x + .46 * q * math.cos(a), y - .05, z + .46 * q * math.sin(a)), (x + .46 * q * math.cos(a), y + .46 * q, z + .46 * q * math.sin(a)), .045 * q, c='#3A3550', m=DULL, n=5)
def house(style='brick', w=5.0, d=5.0, h=10, wall='#8A4654', trim='#E8CDB0', glow='#25D9FF', seed=0, shopc=None, top=None, town=None, fine=True):
    """style: brick (old town), deco (a tower with set-backs and piers), round (bands of light and glass), slab (floors that stand out, terraces). fine=False: one that stands behind others."""
    PARTS[0] = 4 if fine else 2; town = town or Town(); t = Racer('block ' + style); r = np.random.RandomState(seed + 5); H = h - 1; t.front, t.roof, t.green = [], [], []; dk = mixc(wall, '#141836', .45); g = 1.0 if shopc else -.55
    if style == 'brick':
        rc = .22; brick(wall); plain(trim); base = plain(mixc(trim, '#3A2E50', .62)); loft(t, [(.10, -1), (.10, -.80), (.05, -.74), (.05, g - .06)], w, d, rc, base); loft(t, [(.05, g - .06), (.16, g), (.18, g + .06), (.16, g + .12), (.02, g + .17)], w, d, rc, trim); T_ = H - .62; loft(t, [(0, g + .17), (0, T_)], w, d, rc, wall)
        loft(t, [(0, T_), (.05, T_ + .03), (.05, T_ + .12), (.02, T_ + .15), (.02, H - .30), (.10, H - .24), (.13, H - .14), (.30, H - .06), (.34, H + .02), (.34, H + .10), (.22, H + .14)], w, d, rc, trim); loft(t, [(.22, H + .14), (.06, H + .14), (.06, H + .46), (.09, H + .48), (.09, H + .56), (-.10, H + .56), (-.10, H + .16)], w, d, rc, dk); loft(t, [(-.10, H + .16), (-.12, H + .16)], w, d, rc, plain(mixc(dk, '#6A6A90', .3)), lid=True)
        Q = []
        for x, n in SIDES:
            W, D = (w, d) if n[2] else (d, w); k = int((W - .5) / .52); Q += [(V3(n) * D / 2 + V3(x) * ((i - (k - 1) / 2) * (W - .5) / k) + V3((0, H - .33, 0)), .055, .13, .17, x, n) for i in range(k)]
        fine and bars(t, Q, trim, soft=False); O = windows(t, town, r, w, d, rc, g + .34, T_ - .06, 1.22, .98, (.31, .355), None, trim if fine else None, trim if fine else None); fronts = [o for o in O if o[0] == 0]; cols = 1 + max(o[1] for o in fronts); c0 = r.randint(cols)
        for f, i, j, p, x, n in fronts:
            if fine and j > 0 and (i == c0 or cols > 3 and i == (c0 + 2) % cols): balcony(t, p, x, n, .46); t.green.append(p - V3(UP) * .50 + n * .34)
        flat_ = H + .16
    elif style == 'deco':
        rc = .34; plain(wall); plain(trim); pier = plain(mixc(wall, '#C9C4F0', .28)); lev = [(0, g + .1, H * .56), (-.42, H * .56, H * .80), (-.86, H * .80, H)]; loft(t, [(.12, -1), (.12, -.5), (.05, -.42), (.05, g + .02), (.14, g + .06), (.14, g + .16), (0, g + .20)], w, d, rc, dk)
        for i, (o, a, b) in enumerate(lev):
            W, D = w + 2 * o, d + 2 * o
            if min(W, D) < 1.1: b = a; break
            loft(t, [(0, a), (0, b - .10)], W, D, rc, wall); loft(t, [(0, b - .10), (.09, b - .05), (.09, b + .05), (.0, b + .09), (-.10, b + .09)], W, D, rc, trim); loft(t, [(-.10, b + .09), (-.12, b + .09)], W, D, rc, dk, lid=True); windows(t, town, r, W, D, rc, a + .20, b - .20, 1.16, .86, (.27, .36), False, None, None, (.085, .16, .30, pier) if fine else None); loft(t, [(.10, b - .02), (.125, b), (.10, b + .02)], W, D, rc, glow, LAMP)
        flat_ = b + .09; q = min(W, D) * .5
        t.rev([(flat_, q * .80), (flat_ + .5, q * .74), (flat_ + .55, q * .60), (flat_ + 1.0, q * .52), (flat_ + 1.05, q * .38), (flat_ + 1.6, q * .26), (flat_ + 1.7, .10), (flat_ + 3.6, .02), (flat_ + 3.62, .0001)], (0, 0, 0), UP, trim, DULL, 16 if fine else 9, crease=30); [t.rev([(flat_ + y - .035, q * k), (flat_ + y, q * k + .04), (flat_ + y + .035, q * k)], (0, 0, 0), UP, glow, LAMP, 16 if fine else 9) for y, k in ((.52, .74), (1.02, .52))]; t.ball((0, flat_ + 3.66, 0), .10, '#FF5A5A', LAMP, n=8); top = 'none'
    elif style == 'round':
        rc = min(w, d) * .48; plain(wall); n = 7 if fine else 4; fl = max(2, int((H - g) / 1.18)); fh = (H - g) / fl; P, D = outline(w - .10, d - .10, rc, n); s = len(P); on, off = {}, []; loft(t, [(.10, -1), (.10, -.6), (.02, -.5), (.02, g)], w, d, rc, dk, n=n)
        for j in range(fl):
            y = g + j * fh; loft(t, [(0, y), (.12, y + .03), (.15, y + .10), (.12, y + .17), (0, y + .20), (-.05, y + .22)], w, d, rc, wall, n=n); band = r.uniform() < .2
            if j % 2 == 0: loft(t, [(.14, y + .075), (.165, y + .10), (.14, y + .125)], w, d, rc, glow, LAMP, n=n)
            for i in range(s):
                a, b = P[i], P[(i + 1) % s]; L_ = np.linalg.norm(b - a); q = max(1, int(L_ / 1.1 + .4))
                for e in range(q):
                    if L_ < .05: continue
                    m0, m1 = a + (b - a) * e / q, a + (b - a) * (e + 1) / q; mid = (m0 + m1) / 2; o = nrm(V3((m1[1] - m0[1], 0, m0[0] - m1[0]))); o = o if o[0] * mid[0] + o[2] * mid[1] > 0 else -o; x = V3((o[2], 0, -o[0])); Q = ((mid[0], y + .22 + (fh - .22) / 2, mid[1]), np.linalg.norm(m1 - m0) / 2 - .015, (fh - .22) / 2, x, o, False); (on.setdefault(town.warm[r.choice(len(town.warm), p=CHOICE)], []) if r.uniform() < (.95 if band else town.lit) else off).append(Q)
        [panes(t, q, c, town.light) for c, q in on.items()]; panes(t, off, town.dark, PAINT); loft(t, [(-.05, H), (.16, H + .03), (.20, H + .12), (.16, H + .22), (-.05, H + .26)], w, d, rc, wall, n=n); loft(t, [(.19, H + .095), (.215, H + .12), (.19, H + .145)], w, d, rc, glow, LAMP, n=n); loft(t, [(-.05, H + .26), (-.06, H + .26)], w, d, rc, dk, lid=True, n=n); flat_ = H + .26
    else:
        rc = .55; plain(wall); plain(trim); fl = max(2, int((H - g) / 1.30)); fh = (H - g) / fl; loft(t, [(.05, -1), (.05, g)], w - .3, d - .3, rc, dk); loft(t, [(-.2, g), (-.2, H)], w - .3, d - .3, rc, dk)
        for j in range(fl + 1): y = g + j * fh; o = (.0, .16, .05)[(j + seed) % 3]; loft(t, [(-.3, y - .10), (o + .06, y - .09), (o + .12, y - .02), (o + .12, y + .06), (o + .06, y + .12), (-.3, y + .13)], w, d, rc, wall if j % 2 else trim)
        windows(t, town, r, w - .7, d - .7, rc, g + .10, H - .08, fh, 1.32, (.42, .40), False, None, None, (.045, .05, 0, trim))
        for j in range(1, fl):
            if (j + seed) % 3 == 1: y = g + j * fh + .12; loft(t, [(.20, y), (.20, y + .34)], w, d, rc, '#7FB4E8', GLASS); loft(t, [(.17, y + .33), (.22, y + .34), (.22, y + .38), (.17, y + .39)], w, d, rc, trim); t.green += [V3((x, y - .02, d / 2 - .02)) for x in np.arange(-w / 2 + .8, w / 2 - .5, 1.1)]
        loft(t, [(-.3, H + .13), (-.31, H + .13)], w, d, rc, dk, lid=True); flat_ = H + .13
    if shopc: shop(t, town, w, d + .1, shopc, r, plain(mixc(dk, trim, .18)))
    top = top or ('tank', 'garden', 'shed', 'mast')[r.randint(4)]; hw, hd = w / 2 - .7, d / 2 - .7
    if top == 'tank': tank(t, hw * .35, flat_, -hd * .3, min(1.1, min(w, d) * .2)); t.box((-hw * .55, flat_ + .24, hd * .4), (.42, .26, .34), .05, None, mixc(dk, '#8FA0E8', .3), DULL)
    elif top == 'shed': loft(t, [(0, flat_ - .1), (0, flat_ + .95), (.10, flat_ + 1.0), (.10, flat_ + 1.10), (.02, flat_ + 1.14)], w * .42, d * .40, .15, wall); loft(t, [(.02, flat_ + 1.14), (0, flat_ + 1.14)], w * .42, d * .40, .15, dk, lid=True); panes(t, [((0, flat_ + .48, d * .20 + .012), .24, .36, (1, 0, 0), FRONT, False)], town.warm[1], town.light); t.box((hw * .75, flat_ + .2, hd * .5), (.32, .22, .45), .05, None, mixc(dk, '#8FA0E8', .3), DULL)
    elif top == 'mast': t.rod((0, flat_ - .1, 0), (0, flat_ + 2.8, 0), .06, .02, c='#8FA0E8', m=PAINT, n=6); [t.rod((-u, flat_ + y, 0), (u, flat_ + y, 0), .018, c='#8FA0E8', m=PAINT, n=4) for y, u in ((1.5, .38), (2.0, .26), (2.4, .16))]; t.ball((0, flat_ + 2.86, 0), .09, '#FF5A5A', LAMP, n=8); t.box((hw * .5, flat_ + .24, hd * .3), (.46, .26, .36), .05, None, mixc(dk, '#8FA0E8', .3), DULL)
    elif top == 'garden':
        [t.box((x, flat_ + .13, z), (a, .15, b), .04, None, '#6A4A48', DULL) for x, z, a, b in ((-hw * .1, hd, hw * .8, .20), (hw, -hd * .1, .20, hd * .7))]; t.green += [V3((x, flat_ + .24, hd)) for x in np.arange(-hw * .8, hw * .7, .62)] + [V3((hw, flat_ + .24, z)) for z in np.arange(-hd * .7, hd * .6, .62)]; C_ = [(-hw, -hd), (hw * .8, -hd), (hw * .8, hd * .75), (-hw, hd * .75)]; [t.rod((x, flat_, z), (x, flat_ + 1.25, z), .025, c='#3A3550', m=DULL, n=4) for x, z in C_]
        for a, b in zip(C_, C_[1:] + C_[:1]):            # a chain of lights
            for u in np.linspace(.08, .92, 6 if fine else 3): t.ball((a[0] + (b[0] - a[0]) * u, flat_ + 1.23 - .22 * 4 * u * (1 - u), a[1] + (b[1] - a[1]) * u), .042, '#FFE08A', LAMP, n=4)
    PARTS[0] = 4; t.flat = flat_; return t
