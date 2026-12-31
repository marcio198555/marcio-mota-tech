"""Cottages like in a picture book (5.0): a foot of field stones, bent roofs of shingles or straw whose ridge hangs through a little, timber in the walls, a round door with its lamp,
shutters, boxes of flowers, a chimney. The same place and size as the clay cottage of the island (walls 1.2 wide, foot on y = -1, the door looks to +z), so one can stand for the other.
home(...) gives a model; its `green` says where real flowers go (homes() in c_kit.py puts them there)."""
from carkit import *
import stuffs
from t_props_block import bars, panes, loft, mixc, plain, S, UP
def of(kind, c): stuffs.COLOURS[c.upper()] = kind; return c
WOOD, STONE = '#7A5236', '#B9AF9F'
def roof(t, w, d, y0, y1, c, at=(0, 0, 0), over=(.10, .13), thick=.050, sag=.050, bow=.055, turned=False, rim='#8A5F40', na=8, nb=13, seed=0):
    """Two slopes over w (along the ridge) x d, eaves at y0, ridge at y1. Gives the function: height of its lower side at a share of the way from ridge to eaves."""
    r = np.random.RandomState(seed + 3); L, D = w / 2 + over[0], d / 2 + over[1]; k = (y1 - y0) / (d / 2); f = lambda a: y1 - k * D * a - bow * np.sin(math.pi * np.clip(a, 0, 1)); g = lambda b: sag * np.abs(b) ** 2.2; wob = r.uniform(-.005, .005, (2, nb, na)); turn_ = (lambda p: np.stack([p[..., 2], p[..., 1], -p[..., 0]], -1)) if turned else (lambda p: p)
    for q, s in enumerate(S):
        a, b = np.linspace(0, 1, na), np.linspace(-1, 1, nb); A, B = np.meshgrid(a, b); P = np.stack([B * L * (1 + .02 * A), f(A) + g(B) + wob[q], s * A * D], -1); du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); N = nrm(np.cross(du, dv)); N *= np.sign(N[..., 1:2]); e = thick * np.minimum(1, .35 + 3 * np.minimum(1 - A, 1 - np.abs(B)))[..., None]; U = P - N * thick
        top_ = P - N * 0 ; G = quads(nb, na); V = turn_(P.reshape(-1, 3)) + V3(at); n = turn_(N.reshape(-1, 3)); t.add((V, n, oriented(V, n, G)), c=c, m=DULL); V2 = turn_(U.reshape(-1, 3)) + V3(at); t.add((V2, -n, oriented(V2, -n, G)), c=mixc(rim, '#3A2A20', .35), m=DULL)
        for i0, out in ((0, (-1, 0, 0)), (nb - 1, (1, 0, 0))):     # the edges at the gables: a board
            E0, E1 = P[i0] + V3((out[0] * .012, .012, 0)), U[i0] + V3((out[0] * .012, -.030, 0)); V3_ = np.stack([E0, E1], 1).reshape(-1, 3); n3 = np.tile(V3(out), (len(V3_), 1)).astype(float); v = turn_(V3_) + V3(at); t.add((v, turn_(n3), oriented(v, turn_(n3), quads(na, 2))), c=rim, m=DULL); I0 = np.stack([E0, E0 - V3((out[0] * .05, 0, 0))], 1).reshape(-1, 3); v = turn_(I0) + V3(at); nn = turn_(np.repeat(N[i0], 2, 0)); t.add((v, nn, oriented(v, nn, quads(na, 2))), c=rim, m=DULL)
        E0, E1 = P[:, -1], U[:, -1] - V3((0, .012, 0)); R_ = np.stack([E0, (E0 + E1) / 2 + V3((0, 0, s * .014)), E1], 1).reshape(-1, 3); nr = np.tile(np.stack([nrm(V3((0, .7, s))), V3((0, 0, s)), nrm(V3((0, -.7, s)))]), (nb, 1)); v, nr = turn_(R_) + V3(at), turn_(nr); t.add((v, nr, oriented(v, nr, quads(nb, 3))), c=mixc(c, '#3A2A28', .30), m=DULL)
    x = np.linspace(-1, 1, 11); t.tube(turn_(np.stack([x * L * 1.015, y1 + g(x) + .008, 0 * x], 1)) + V3(at), .038, mixc(c, '#FFFFFF', .10), DULL, 8); return lambda a, b=0: f(a) + g(b) - thick
def arch(w, h, n=9): a = np.linspace(0, math.pi, n); return np.array([(-w, -h), (w, -h)] + [(w * math.cos(x), h - w * .95 + w * .95 * math.sin(x)) for x in a])
def door(t, p, w, h, c, F_, frame=WOOD, lamp=True):
    p = V3(p); t.plate(arch(w, h), .03, p, F_, .008, c, DULL); q = arch(w + .018, h + .012, 11); q = np.vstack([q[1:], q[:1]]); t.tube([p + F_ @ V3((a, b, .02)) for a, b in q], .020, frame, DULL, 6); t.ball(p + F_ @ V3((w * .62, -.02, .035)), .015, '#F2C14E', PAINT, n=8); t.box(p + F_ @ V3((0, -h - .012, .07)), (w * 1.5, .022, .085), .014, F_, STONE, DULL)
    for y in (-.45, .25): t.box(p + F_ @ V3((0, h * y, .018)), (w * .92, .011, .006), .004, F_, '#4A4038', DULL)
    if lamp: o = p + F_ @ V3((-w - .075, h * .52, .055)); t.box(o, (.020, .028, .020), .008, F_, '#FFDFA0', LAMP); t.rev([(.026, .034), (.040, .026), (.060, .004), (.062, .0001)], o, UP, '#3A3A44', DULL, 8); t.box(o - (0, .034, 0), (.026, .006, .026), .003, F_, '#3A3A44', DULL); t.tube([o + (0, .055, 0), o + F_ @ V3((0, .075, -.03)), o + F_ @ V3((0, .06, -.06))], .006, '#3A3A44', DULL, 5)
def window(t, p, a, b, x, n, glass, m, trim, shut=None, box=None, arched=False):
    """A window with its frame, shutters, a box for flowers."""
    p, x, n = V3(p), V3(x), V3(n); u = V3(UP); panes(t, [(p + n * .010, a, b, x, n, arched)], glass, m); bars(t, [(p + u * (b + .016), a + .030, .016, .028, x, n), (p - u * (b + .014), a + .036, .014, .040, x, n), (p + x * (a + .012), .012, b, .020, x, n), (p - x * (a + .012), .012, b, .020, x, n)] if not arched else [(p - u * (b + .014), a + .036, .014, .040, x, n)], trim, soft=False)
    if shut: F_ = np.stack([x, u, n], 1); [(t.box(p + x * s * (a + .062) + n * .012, (.036, b * .98, .008), .005, F_, shut, DULL), bars(t, [(p + x * s * (a + .062) + n * .018 + u * b * y, .030, .008, .006, x, n) for y in (-.6, -.2, .2, .6)], mixc(shut, '#FFFFFF', .25), soft=False)) for s in S]
    if box: F_ = np.stack([x, u, n], 1); t.box(p - u * (b + .052) + n * .050, (a + .045, .024, .030), .010, F_, box, DULL); [t.green.append(('box', p - u * (b + .040) + n * .052 + x * q)) for q in ((-a * .7, 0, a * .7) if a > .07 else (-a * .5, a * .5))]
def home(kind='timber', wall='#FFF1DA', tiles='#D9604C', shut='#3E8E8A', doorc='#3E8E8A', wood=WOOD, seed=0, glow=False, gable=True, porch=False):
    """kind: timber (beams in white walls), plaster (coloured walls), stone, straw (a thick roof of straw). gable: its gable looks to the front."""
    t = Racer('block home'); t.green = []; r = np.random.RandomState(seed); plain(wall); of('stone', STONE); of('wood', wood); of('wood', doorc); straw = kind == 'straw'; of('straw' if straw else 'shingle', tiles); wl = of('stone', '#C4B8A4') if kind == 'stone' else wall
    w, d = (.96, 1.16) if gable else (1.18, .94); ye, yr = -.14, .50; glass, m = ('#FFD27A', LAMP) if glow else ('#41607C', PAINT); W, D = (w, d) if gable else (w, d)
    loft(t, [(.045, -1.06), (.045, -.90), (.030, -.872), (0, -.862)], w, d, .05, STONE, n=3); loft(t, [(0, -.868), (0, ye - .045)], w, d, .05, wl, n=3)      # (its upper edge stays inside the roof, which hangs through a little)
    rw, rd = (d, w) if gable else (w, d); low = roof(t, rw, rd, ye, yr, tiles, turned=gable, thick=.095 if straw else .048, bow=.030 if straw else .055, over=(.09, .13), rim=mixc(wood, '#FFFFFF', .10), seed=seed)
    # the gables
    a = np.linspace(-1, 1, 15); prof = [(x * rd / 2, float(low(abs(x) * (rd / 2) / (rd / 2 + .13), 1)) + .012) for x in a]
    for s in S:
        q = [(-rd / 2, ye - .02), (rd / 2, ye - .02)] + prof[::-1]; P = np.array([(x, y, s * rw / 2) if gable else (s * rw / 2, y, x) for x, y in q]); n = np.tile(V3((0, 0, s)) if gable else V3((s, 0, 0)), (len(P), 1)).astype(float); c = np.array([0, ye + .05, s * rw / 2]) if gable else np.array([s * rw / 2, ye + .05, 0]); V = np.vstack([P, c]); n = np.vstack([n, n[:1]]); k = len(P); T = np.array([(i, (i + 1) % k, k) for i in range(k)]); t.add((V, n, oriented(V, n, T)), c=wl, m=DULL)
    front, back, right, left = ((1, 0, 0), (0, 0, 1), d / 2), ((-1, 0, 0), (0, 0, -1), d / 2), ((0, 0, -1), (1, 0, 0), w / 2), ((0, 0, 1), (-1, 0, 0), w / 2); on = lambda f, x, y: V3(f[0]) * x + V3(f[1]) * f[2] + V3((0, y, 0)); F0 = np.eye(3)
    if kind in ('timber', 'straw'):                      # beams: corners, a sill, a head, braces
        for f, W_ in ((front, w), (back, w), (right, d), (left, d)):
            x, n = f[0], f[1]; B = [(on(f, s * (W_ / 2 - .035), -.50), .034, .36, .022, x, n) for s in S] + [(on(f, 0, -.845), W_ / 2, .026, .026, x, n), (on(f, 0, ye - .02), W_ / 2, .030, .026, x, n)]
            if f is not front: B += [(on(f, s * W_ * .17, -.50), .024, .34, .020, x, n) for s in S]
            bars(t, B, wood, soft=False); F_ = np.stack([V3(x), V3(UP), V3(n)], 1)
            for s in S: t.box(on(f, s * (W_ / 2 - .13), -.70) + V3(n) * .010, (.020, .17, .012), .004, F_ @ rotm((0, 0, -s * 34)), wood, DULL)
        for s in S:                                      # in the gable
            f = (front if s > 0 else back) if gable else (right if s > 0 else left); x, n = f[0], f[1]; F_ = np.stack([V3(x), V3(UP), V3(n)], 1); bars(t, [(on(f, 0, (ye + yr) / 2 - .02), .026, (yr - ye) / 2 - .06, .020, x, n), (on(f, 0, ye + .22), rd * .30, .022, .020, x, n)], wood, soft=False); [t.box(on(f, e * rd * .17, ye + .11) + V3(n) * .008, (.018, .13, .010), .004, F_ @ rotm((0, 0, e * 40)), wood, DULL) for e in S]
    # openings
    dx = 0 if gable and not porch else r.choice((-1, 1)) * w * (.0 if gable else .10); door(t, on(front, dx, -.655) + V3((0, 0, .012)), .115, .215, doorc, F0, wood)
    for x in ((-.335, .335) if gable else (-.40, .40)): window(t, on(front, x, -.50), .082, .115, *front[:2], glass, m, wood, shut, mixc(wood, '#FFFFFF', .12))
    for f, W_ in ((right, d), (left, d)): [window(t, on(f, x, -.50), .080, .110, *f[:2], glass, m, wood, shut if W_ > 1 else None, None) for x in ((-W_ * .24, W_ * .24) if W_ > 1 else (0,))]
    window(t, on(back, 0, -.50), .085, .115, *back[:2], glass, m, wood, shut)
    f = front if gable else right; window(t, on(f, 0, ye + .10) if kind not in ('timber', 'straw') else on(f, 0, ye + .115), .070, .095, *f[:2], glass, m, wood, None, mixc(wood, '#FFFFFF', .12) if gable else None, arched=True)
    def part(f, at):                                     # something made round the middle, put elsewhere
        c = Racer('c'); f(c); [t.parts.append((v + V3(at), n_, tt, cc, mm, ll)) for v, n_, tt, cc, mm, ll in c.parts]
    if not gable:                                        # a dormer with a small roof of its own
        e = .30 if dx <= 0 else -.30; zc = d / 2 - .20; part(lambda c: loft(c, [(0, ye - .10), (0, ye + .22)], .25, .30, .02, wl, n=2), (e, 0, zc)); window(t, V3((e, ye + .10, zc + .15)), .062, .080, (1, 0, 0), (0, 0, 1), glass, m, wood); lo = roof(t, .34, .25, ye + .19, ye + .36, tiles, at=(e, 0, zc - .03), over=(.03, .06), thick=.030, sag=.010, bow=.012, turned=True, rim=mixc(wood, '#FFFFFF', .10), na=5, nb=6, seed=seed + 2)
        V = np.array([(e - .125, ye + .18, zc + .148), (e + .125, ye + .18, zc + .148), (e, ye + .33, zc + .148)]); t.add((V, np.tile((0., 0, 1), (3, 1)), np.array([(0, 1, 2)])), c=wl, m=DULL)
    if porch or not gable:                               # a roof over the door
        z = d / 2; roof(t, .30, .40, -.36, -.24, tiles, at=(dx, 0, z + .13), over=(.04, .06), thick=.030, sag=.012, bow=.012, turned=True, rim=mixc(wood, '#FFFFFF', .10), na=5, nb=6, seed=seed + 1); [t.box((dx + s * .185, -.66, z + .25), (.018, .30, .018), .006, None, wood, DULL) for s in S]; t.box((dx, -.375, z + .25), (.215, .018, .018), .006, None, wood, DULL)
    x, z = (.24, -d * .20) if gable else (-w * .26, -.10); part(lambda c: (loft(c, [(0, -.05), (0, .66), (.020, .672), (.020, .716), (.004, .730)], .155, .155, .02, STONE, n=2), loft(c, [(.004, .730), (-.004, .730)], .155, .155, .02, '#5A5048', n=2, lid=True)), (x, 0, z)); t.rev([(.72, .034), (.80, .030), (.81, .036), (.83, .036), (.832, .0001)], (x, 0, z), UP, '#B4674A', DULL, 10)
    t.smoke = V3((x, .85, z)); return t
LOOKS = dict(cottage=dict(kind='timber', wall='#FFF1DA', tiles='#D9604C', shut='#3E8E8A', doorc='#2F8F88'), cottage2=dict(kind='plaster', wall='#CFE6F2', tiles='#3F6FC4', shut='#F4F0E6', doorc='#E0644C', gable=False), cottage3=dict(kind='timber', wall='#FFE7B0', tiles='#8A5CC0', shut='#C8504A', doorc='#C8443C', porch=True), straw=dict(kind='straw', wall='#FFF6E6', tiles='#D2A650', shut='#4F9A5C', doorc='#4F9A5C'), stone=dict(kind='stone', wall='#D8CDB8', tiles='#B65A48', shut='#4A7FB8', doorc='#3F74B0', gable=False))
