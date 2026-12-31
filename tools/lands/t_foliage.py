"""Plants of real leaves (5.0): crowns, boughs, fronds and bushes made of the pictures in a sheet (leaves.py), light and shade as in a soft cloud of
leaves. A plant is 2 high and stands on y = -1, like every prop. In a circuit:

    import t_foliage as G
    C.green('mill')                                              the sheet of pictures of this land (leaves.py, SHEETS)
    C.plant('oak', G.oak(1)); C.scatter('oak', 90, ok, (1.6, 2.7), .5, 1.9)       and then like every other prop

Every maker below gives a function f(b, k): it fills the Body b for the size k (0 near, 1 in the middle, 2 far away)."""
from land import *
import leaves as LV
nrm = LV.nrm; UP = np.array((0., 1., 0.))
def lerp(a, b, t): return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
def fib(n, seed=0): i = np.arange(n) + .5; y = 1 - 2 * i / n; r = np.sqrt(1 - y * y); a = i * 2.399963 + seed; return np.stack([r * np.cos(a), y, r * np.sin(a)], 1)
class Body:
    """What a plant is made of: cards and strips with pictures, tubes for wood, and the lumps (ellipsoids) that its leaves fill: they give it its light."""
    def __init__(s, sheet, k=0): s.uv, s.k = {n: (u0 + 2 * (n in LV.FLORA), v0, u1 + 2 * (n in LV.FLORA), v1) for n, (u0, v0, u1, v1) in LV.uv(sheet).items()}, k; s.V, s.N, s.D, s.U, s.C, s.F, s.H, s.W, s.T, s.n = [], [], [], [], [], [], [], [], [], 0; s.lumps = []; s.spots = []; s.thick = 2.6
    def add(s, v, n, d, u, c, f, h, t, wood=0):
        """points, their directions (light), which way the picture is up, place in the sheet, colour, how loose it hangs, how much light it lets through, triangles"""
        m = len(v); one = lambda a: np.broadcast_to(np.asarray(a, float), (m,)); s.V.append(np.asarray(v, float)); s.N.append(nrm(np.broadcast_to(n, (m, 3)))); s.D.append(nrm(np.broadcast_to(d, (m, 3)))); s.U.append(np.asarray(u, float)); s.C.append(np.broadcast_to(np.asarray(c, float), (m, 3))); s.F.append(one(f)); s.H.append(one(h)); s.W.append(one(wood)); s.T.append(np.asarray(t, int) + s.n); s.n += m
    def lump(s, c, r, dense=1.0): s.lumps.append((np.asarray(c, float), np.broadcast_to(np.asarray(r, float), (3,)).copy(), dense))
    def inside(s, p, skip=-1):
        """How deep points lie in the lumps (about 1 in the middle of one, 0 at its skin, below 0 outside)."""
        o = np.full(len(p), -9.0)
        for i, (c, r, _) in enumerate(s.lumps):
            if i != skip: o = np.maximum(o, 1 - np.linalg.norm((p - c) / r, axis=1))
        return o
    def face(s, p):
        """Which way the skin of all lumps together looks at points: soft over the gaps between them."""
        w = np.zeros((len(p), 1)); n = np.zeros((len(p), 3))
        for c, r, _ in s.lumps: q = (p - c) / r; l = np.linalg.norm(q, axis=1, keepdims=True); k = np.exp(-np.maximum(l - .9, 0) * 6) * r.mean(); n += k * nrm(q / r) * np.minimum(l, 1.2); w += k
        mid = np.mean([c for c, _, _ in s.lumps], 0); return nrm(n / np.maximum(w, 1e-9) + .35 * nrm(p - mid))
    def card(s, at, n, up, w, h, cell, c, loose=.5, thin=.8, bulge=.16, roll=0., mid=None):
        """A picture that looks towards n, a little domed (4 triangles). `mid`: colour of its middle."""
        at, n = np.asarray(at, float), nrm(n); x = nrm(np.cross(up, n)); y = np.cross(n, x); cr, sr = math.cos(roll), math.sin(roll); x, y = x * cr + y * sr, y * cr - x * sr; u0, v0, u1, v1 = s.uv[cell]; q = np.array([(-1, -1), (1, -1), (1, 1), (-1, 1), (0, 0)], float); v = at + x * (q[:, :1] * w / 2) + y * (q[:, 1:] * h / 2) + n * (np.array([-1, -1, -1, -1, .35]) * bulge * (w + h) / 2)[:, None]
        N = s.face(v) if s.lumps else np.tile(n, (5, 1)); N = nrm(N + .25 * n); C = np.vstack([np.tile(c, (4, 1)), [c if mid is None else mid]]); s.add(v, N, y, np.stack([u0 + (u1 - u0) * (q[:, 0] * .5 + .5), v1 + (v0 - v1) * (q[:, 1] * .5 + .5)], 1), C, np.array([1, 1, 1, 1, .7]) * loose, thin, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])
        if s.k == 0:
            r = np.random.RandomState(int(abs(at @ (971, 1277, 733))) % 2 ** 31)
            for _ in range(3): a, b, z = r.uniform(-.34, .34), r.uniform(-.34, .34), r.uniform(0, 6.28); s.spots.append([at + x * (a + .17 * math.cos(z + e)) * w + y * (b + .17 * math.sin(z + e)) * h for e in (0, 2.09, 4.19)])
    def strip(s, P, side, w, cell, c, loose=(0, 1), thin=.8, fold=0., normal=None, halves=2, tip=None, every=2):
        """A picture along the points P (its foot at the first one); side: across; w: half its width; fold: how far its edges hang below its middle."""
        P = np.asarray(P, float); k = len(P); d = nrm(np.gradient(P, axis=0)); side = nrm(np.broadcast_to(np.asarray(side, float), (k, 3))); side = nrm(side - d * (side * d).sum(1, keepdims=True)); up = nrm(np.cross(side, d)); up = up * np.sign(up[:, 1:2] + 1e-9) if normal is None else up; X = np.array((-1, 0, 1.)) if halves == 2 else np.array((-1., 1.)); m = len(X); w = np.broadcast_to(np.asarray(w, float), (k,)); t = np.linspace(0, 1, k); u0, v0, u1, v1 = s.uv[cell]
        v = P[:, None] + side[:, None] * (X[None, :, None] * w[:, None, None]) - up[:, None] * (np.abs(X)[None, :, None] * w[:, None, None] * fold); N = up[:, None] + side[:, None] * (X * fold * .7)[None, :, None] if normal is None else np.broadcast_to(np.asarray(normal, float)[:, None] if np.ndim(normal) == 2 else normal, (k, m, 3)); u = np.stack([np.broadcast_to(u0 + (u1 - u0) * (X * .5 + .5), (k, m)), np.broadcast_to((v1 + (v0 - v1) * t)[:, None], (k, m))], -1); C = lerp(np.asarray(c)[None], np.asarray(c if tip is None else tip)[None], t[:, None]); C = np.repeat(C[:, None], m, 1)
        i, j = np.meshgrid(np.arange(k - 1), np.arange(m - 1), indexing='ij'); q = (i * m + j).ravel(); T = np.vstack([np.stack([q, q + 1, q + m + 1], 1), np.stack([q, q + m + 1, q + m], 1)]); s.add(v.reshape(-1, 3), nrm(N.reshape(-1, 3)), np.repeat(d[:, None], m, 1).reshape(-1, 3), u.reshape(-1, 2), C.reshape(-1, 3), np.repeat(lerp(loose[0], loose[1], t ** 1.5), m), thin, T)
        if s.k == 0:
            n = max(3, k * every)
            for i in range(n):
                a = (i + .5) / n; p, x, e, ww = (np.array([np.interp(a, t, A[:, q_]) for q_ in range(3)]) for A in (P, side, d, np.stack([w] * 3, 1))); L = np.linalg.norm(P[-1] - P[0]) / n
                for g in (1, -1): s.spots.append([p, p + x * g * ww[0] * .92 + e * L * .9, p + e * L * .75])
    def tube(s, P, r, cell, c, k=7, turn_=2, top=None, every=None):
        """Wood along P. The picture of the bark goes round it `turn_` half times (there and back: no seam) and up it as long as it is wide."""
        P = np.asarray(P, float); m = len(P); r = np.broadcast_to(np.asarray(r, float), (m,)); d = nrm(np.gradient(P, axis=0)); x = nrm(np.cross(d, (.21, .13, .97))); y = np.cross(d, x); a = np.arange(k + 1) * math.tau / k; N = x[:, None] * np.cos(a)[None, :, None] + y[:, None] * np.sin(a)[None, :, None]; v = P[:, None] + N * r[:, None, None]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u0, v0, u1, v1 = s.uv[cell]; tri = lambda z: 1 - np.abs((z % 2) - 1); q = every or 3.0 * math.pi * float(r.mean()) / turn_ * 2
        U = np.stack([np.broadcast_to(u0 + (u1 - u0) * tri(np.arange(k + 1) * turn_ / k), (m, k + 1)), np.broadcast_to((v0 + (v1 - v0) * tri(l / q))[:, None], (m, k + 1))], -1); C = lerp(np.asarray(c)[None], np.asarray(c if top is None else top)[None], (l / l[-1])[:, None]); C = np.repeat(C[:, None], k + 1, 1)
        i, j = np.meshgrid(np.arange(m - 1), np.arange(k), indexing='ij'); o = (i * (k + 1) + j).ravel(); T = np.vstack([np.stack([o, o + k + 1, o + k + 2], 1), np.stack([o, o + k + 2, o + 1], 1)]); s.add(v.reshape(-1, 3), N.reshape(-1, 3), np.repeat(d[:, None], k + 1, 1).reshape(-1, 3), U.reshape(-1, 2), C.reshape(-1, 3), 0, 0, T, wood=1)
        if s.k == 0:
            for a_, b_, ra, rb in zip(P[:-1], P[1:], r[:-1], r[1:]):
                for h in range(3): e, f = (np.array((math.cos(h * 1.047), 0, math.sin(h * 1.047))) * z for z in (ra, rb)); s.spots += [[a_ - e, a_ + e, b_ + f], [a_ - e, b_ + f, b_ - f]]
    def rings(s, P, r, most=.10):
        """More points along a trunk, so that its bark turns back where it should."""
        P = np.asarray(P, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, int(round(l[-1] / most)) + 1); x = np.linspace(0, l[-1], n); return np.stack([np.interp(x, l, P[:, i]) for i in range(3)], 1), np.interp(x, l, np.broadcast_to(np.asarray(r, float), (len(P),)))
    def bead(s, at, r, c, n=6, gloss=0):
        """A fruit, a berry."""
        u, v = np.meshgrid(np.linspace(0, math.pi, n), np.linspace(0, math.tau, n + 3), indexing='ij'); p = np.stack([np.sin(u) * np.cos(v), np.cos(u), np.sin(u) * np.sin(v)], -1).reshape(-1, 3); m = n + 3; i, j = np.meshgrid(np.arange(n - 1), np.arange(m - 1), indexing='ij'); q = (i * m + j).ravel(); a = s.uv['plain']; mid = np.array([(a[0] + a[2]) / 2, (a[1] + a[3]) / 2]); s.add(np.asarray(at) + p * r, p, UP, np.tile(mid, (len(p), 1)), c, .3, 0, np.vstack([np.stack([q, q + 1, q + m + 1], 1), np.stack([q, q + m + 1, q + m], 1)]), wood=2)
    # ---- light
    def through(s, p, dirs):
        """How much light comes to points (n, 3) from directions (m, 3) through the leaves: (n, m)."""
        o = np.zeros((len(p), len(dirs)))
        for c, r, dense in s.lumps:
            a, b = (p - c) / r, np.asarray(dirs) / r; B = a @ b.T; A = (b * b).sum(1)[None]; D = B * B - A * ((a * a).sum(1)[:, None] - 1); ok = D > 0; q = np.sqrt(np.maximum(D, 0)); t0, t1 = (-B - q) / A, (-B + q) / A; o += np.where(ok, np.maximum(t1, 0) - np.maximum(t0, 0), 0) * dense
        return np.exp(-s.thick * o)
    def done(s, height):
        V, N, D, U, C, F_, H, W, T = (np.concatenate(a) for a in (s.V, s.N, s.D, s.U, s.C, s.F, s.H, s.W, s.T)); wood = W > 0; S = np.stack([sun_dir(360 * i / SUNS, height) for i in range(SUNS)]); th = s.through(V + N * .02, S); c = N @ S.T
        sun = np.where(wood[:, None], th * np.clip((c + .15) / 1.15, 0, 1), th * (.34 + .66 * np.clip((c + .45) / 1.45, 0, 1))); B = ball_dirs(160); Bu = B[B[:, 1] > 0]; m = nrm(N + np.where(wood, 0, .35)[:, None] * UP); w = np.clip(m @ Bu.T + .10, 0, None); all_ = np.clip(m @ B.T + .10, 0, None).sum(1); q = s.through(V + N * .02, Bu) * w; sky = q.sum(1) / all_; high = (q * np.clip(Bu[:, 1] / .8, 0, 1)).sum(1) / all_; low = np.clip(1 - w.sum(1) / all_, 0, 1) * np.clip((V[:, 1] + 1.25) / .9, .25, 1) * np.clip(.35 + .65 * q.sum(1) / np.maximum(w.sum(1), 1e-6), 0, 1); a = 2 * np.pi * np.arange(SUNS) / SUNS
        co = np.stack([sun.mean(1), 2 * (sun * np.cos(a)).mean(1), 2 * (sun * np.sin(a)).mean(1), 2 * (sun * np.cos(2 * a)).mean(1), 2 * (sun * np.sin(2 * a)).mean(1)], 1); return dict(v=V, n=N, d=D, u=U, c=np.clip(C, 0, 1), loose=F_, thin=H * (.35 + .65 * np.clip(1 + s.inside(V) * -1.4, 0, 1)) if s.lumps else H, wood=W, t=T.astype('i4'), co=co, sky=np.clip(sky, 0, 1), high=np.clip(high, 0, 1), floor=low, m=np.zeros(len(V)))
class Plant:
    """Stands in a land many times, like a Prop, but its leaves are pictures. see: how large on the screen (half its height, half the picture = 1) it must be for the sizes 0 and 1."""
    leafy = True
    def __init__(s, name, sheet, make, height=36, move='tree', sizes=3, see=(.24, .085)): s.name, s.sheet, s.make, s.height, s.move, s.tris, s.see, s.lods = name, sheet, make, height, move, [0] * sizes, see, {}
    def body(s, k): b = Body(s.sheet, k); s.make(b, k); return b
    def lod(s, k):
        if k not in s.lods: b = s.body(k); s.lods[k] = m = b.done(s.height); print(f'  {s.name}.{k}: {len(m["t"])} triangles, {len(m["v"])} points', flush=True); s.lumps = b.lumps if k == 0 else getattr(s, 'lumps', []); s.spots = b.spots if k == 0 else getattr(s, 'spots', []); s.wide_ = float(np.abs(m['v'][:, [0, 2]]).max()) if k == 0 else getattr(s, 'wide_', 1); s.top_ = float(m['v'][:, 1].max()) if k == 0 else getattr(s, 'top_', 1)
        return s.lods[k]
    wide = property(lambda s: (s.lod(0), s.wide_)[1]); top = property(lambda s: (s.lod(0), s.top_)[1])
    def foot(s): return .10
    def shade(s):
        """Triangles that throw its shade: small spots like leaves, so that light falls through."""
        s.lod(0); q = np.array(s.spots, float).reshape(-1, 3); return q, np.arange(len(q), dtype='i4').reshape(-1, 3)
    def probe(s):
        """Points at which a land asks how much light comes to this plant, and what they would get if it stood alone."""
        if hasattr(s, 'probe_'): return s.probe_
        m = s.lod(0); P, N = [], []
        for c, r, _ in s.lumps or [(np.array((0, -.4, 0)), np.array((.5, .6, .5)), 1)]: d = fib(max(10, 90 // max(1, len(s.lumps)))); p = c + d * r * 1.04; n = nrm(d / r); P.append(p); N.append(n)
        P, N = np.vstack(P), np.vstack(N); b = Body(s.sheet); b.lumps = s.lumps; ok = (b.inside(P) < .02) & (P[:, 1] > -.92) if s.lumps else P[:, 1] > -.95; P, N = P[ok], N[ok]; i = np.linspace(0, len(P) - 1, min(56, len(P))).astype(int); P, N = f4(P[i]), f4(N[i]); v, t = s.shade(); g = 40.; q = f4([(-g, -1.002, -g), (g, -1.002, -g), (g, -1.002, g), (-g, -1.002, g)]); n = len(v); R = Rays(np.vstack([f4(v), q]), np.vstack([t, [(n, n + 2, n + 1), (n, n + 3, n + 2)]])); fl = np.zeros((n + 4, 1), 'f4'); fl[n:] = 1
        S = np.stack([R.sun(P, N, disc(sun_dir(360 * k / SUNS, s.height), .12, 20), .012, .22) for k in range(SUNS)], 1); q = R.gather(P, N, ball_dirs(400), .012, fl); a = 2 * np.pi * np.arange(SUNS) / SUNS; co = np.stack([S.mean(1), 2 * (S * np.cos(a)).mean(1), 2 * (S * np.sin(a)).mean(1), 2 * (S * np.cos(2 * a)).mean(1), 2 * (S * np.sin(2 * a)).mean(1)], 1); s.probe_ = dict(v=P, n=N, c=np.tile(m['c'][m['wood'] < 1].mean(0) if (m['wood'] < 1).any() else m['c'].mean(0), (len(P), 1)), t=np.zeros((0, 3), 'i4'), m=np.zeros(len(P)), co=co, sky=q[:, 0], high=q[:, 1], floor=q[:, 2]); return s.probe_
# ---- how leaves are spread over a crown
def cover(b, r, size, gap, cell, dark, light, depth=.10, jitter=.45, fill=.35, flat=0., loose=.55, thin=.9, sun=(.35, .85, .3), aspect=1.0, roll=.6, skip=None, bulge=.16, stand=.42):
    """Cards all over the lumps of b, `gap` apart, `size` wide; dark inside and below, light at the tips above. stand: share of those that stick out instead of lying on the
    crown (they make a leafy outline); fill: how many more stand deeper inside, so that nobody looks through."""
    pts = []
    for i, (c, q, _) in enumerate(b.lumps):
        n = int(4 * math.pi * float(q.mean()) ** 2 / gap ** 2 * 3) + 6; d = fib(n, r.uniform(0, 6)); p = c + d * q * (1 - depth * r.uniform(-.5, 1, (n, 1))); ok = b.inside(p, i) < .10; pts.append(p[ok])
    P = np.vstack(pts); P = P[r.permutation(len(P))]; keep_ = []
    for p in P:                                              # one after the other, never closer than `gap`
        if not keep_ or np.min(np.linalg.norm(np.array(keep_) - p, axis=1)) > gap: keep_.append(p)
    P = np.array(keep_); mid = np.mean([c for c, _, _ in b.lumps], 0); lo, hi = P[:, 1].min(), P[:, 1].max(); sun = nrm(sun); N = b.face(P)
    if skip is not None: ok = ~skip(P, N); P, N = P[ok], N[ok]
    order = np.argsort(-np.linalg.norm(P - mid, axis=1))     # from outside to inside: what is hidden costs less
    for p, n in zip(P[order], N[order]):
        t = np.clip(.42 + .33 * (n @ sun) + .28 * (p[1] - lo) / (hi - lo) - .12 + r.uniform(-.16, .16), 0, 1); c = lerp(dark, light, t) * r.uniform(.90, 1.10); hue = 1 + r.uniform(-.07, .07); c = c * (hue, 1, 2 - hue); z = size * r.uniform(.82, 1.18)
        if r.uniform() < stand: q = nrm(np.cross(n, r.normal(size=3))); b.card(p + n * z * .16, nrm(q + n * r.uniform(-.25, .45)), n + UP * .55 + .25 * r.normal(size=3), z * aspect * .92, z * .92, cell, c, loose * 1.15, thin, bulge * .5, r.uniform(-roll, roll) * .6)
        else: b.card(p, nrm(n + r.normal(size=3) * jitter * .5 + (0, .15 - flat, 0)), UP + .3 * r.normal(size=3), z * aspect, z, cell, c, loose, thin, bulge, r.uniform(-roll, roll))
    k = int(len(P) * fill)
    for p, n in zip(P[r.permutation(len(P))[:k]], N): q = mid + (p - mid) * r.uniform(.45, .72); c = np.asarray(dark, float) * r.uniform(.55, .75); b.card(q, nrm(p - mid + r.normal(size=3) * .3), UP + .3 * r.normal(size=3), size * 1.25, size * 1.25, cell, c, loose * .5, .15, .05, r.uniform(-3, 3))
    return len(P) + k
def limb(b, A, B, r0, r1, cell, c, bend=.08, k=5, seed=0, n=5, top=None):
    r = np.random.RandomState(seed); t = np.linspace(0, 1, n); A, B = np.asarray(A, float), np.asarray(B, float); q = r.normal(size=3) * bend; P = A + (B - A) * t[:, None] + q * np.sin(math.pi * t)[:, None]; b.tube(P, lerp(r0, r1, t), cell, c, k, 2, top)
def trunk(b, h, r0, r1, cell, c, lean=(0, 0), flare=1.9, k=9, bend=.03, seed=0, y0=-1.06, top=None, most=.12):
    """From the roots up to the height h; gives a function: the point at a share of its height."""
    r = np.random.RandomState(seed); t = np.linspace(0, 1, 9); w = r.uniform(-1, 1, 2) * bend; X = lean[0] * t ** 1.5 + w[0] * np.sin(math.pi * t * 1.3); Z = lean[1] * t ** 1.5 + w[1] * np.sin(math.pi * t * 1.1); P = np.stack([X, y0 + (h - y0) * t, Z], 1); R_ = lerp(r0, r1, t) * (1 + (flare - 1) * np.exp(-t * (h - y0) / .13)); P2, R2 = b.rings(P, R_, most if b.k == 0 else .3 if b.k == 1 else .7); b.tube(P2, R2, cell, c, k if b.k == 0 else 6 if b.k == 1 else 4, 2, top); return lambda u: np.array([np.interp(u, t, P[:, i]) for i in range(3)])
L_ = lambda c: lin(c)
# ---- trees and bushes
CLOUDS = ((.02, .58, .00, .37), (-.42, .20, .10, .30), (.42, .32, -.08, .29), (.06, .10, .40, .27), (-.10, .26, -.42, .29), (.30, -.10, .24, .19))
def oak(seed=1, dark='#2A5830', light='#A2BB4A', cell='broad', far='clump', bark='#8A6A4C', cb='bark_oak', wide=1.0, high=1.0, size=.36, clouds=CLOUDS, stand=.42, fill=.30, thick=3.2):
    """A round tree: its crown is some clouds of leaves (x, y, z, radius) on their boughs, sky between them."""
    def f(b, k):
        r = np.random.RandomState(seed); a0 = seed * 1.9; c0, s0 = math.cos(a0), math.sin(a0); b.thick = thick; mains = []
        for x, y, z, q in clouds:
            x, z = (x * c0 - z * s0) * wide * r.uniform(.9, 1.12), (x * s0 + z * c0) * wide * r.uniform(.9, 1.12); m = np.array((x, y * high + r.uniform(-.05, .05), z)); q *= r.uniform(.92, 1.08); mains.append((m, q)); b.lump(m, (q * 1.02, q * .86, q * 1.02))
            for i in range(3 if q > .22 else 1): a = i * 2.1 + r.uniform(0, 6); b.lump(m + np.array((math.cos(a) * .55, r.uniform(-.28, .42), math.sin(a) * .55)) * q, np.array((.62, .54, .62)) * q * r.uniform(.9, 1.15))
        at = trunk(b, .30, .080, .042, cb, L_(bark), (r.uniform(-.06, .06), r.uniform(-.06, .06)), seed=seed)
        if k < 2: [limb(b, at(np.clip(.50 + .35 * (m[1] + .1), .45, .9)), m + (0, -q * .1, 0), .036, .012, cb, L_(bark) * .8, .05, 6 if k == 0 else 4, i, 5 if k == 0 else 3) for i, (m, q) in enumerate(mains)]
        s_, g = ((size, size * .50), (size * 1.22, size * .70), (size * 1.75, size * 1.10))[k]; cover(b, r, s_, g, cell if k == 0 else far, L_(dark), L_(light), fill=fill * (1, .8, 1)[k], stand=stand)
    return f
def poplar(seed=1, dark='#2E6231', light='#A9C64C', bark='#A89A84'):
    """Tall and slender, stands in rows beside roads and canals."""
    def f(b, k):
        r = np.random.RandomState(seed)
        for i in range(9): t = i / 8; b.lump((r.uniform(-.025, .025), -.66 + 1.42 * t, r.uniform(-.025, .025)), np.array((.215, .24, .215)) * (math.sin(math.pi * (.16 + .76 * t ** .9)) ** .75) * r.uniform(.95, 1.05))
        b.thick = 4.0; trunk(b, .3, .045, .02, 'bark_oak', L_(bark), seed=seed, k=7); cover(b, r, (.185, .25, .40)[k], (.090, .135, .235)[k], 'clump', L_(dark), L_(light), jitter=.30, fill=.28, flat=-.45, roll=.30, stand=.22)
    return f
def birch(seed=1, dark='#4A7A34', light='#C2D058', stems=1, leaf='birch'):
    """White bark with dark marks, a light crown that lets the sun through."""
    def f(b, k):
        r = np.random.RandomState(seed); tops = []
        for i in range(stems):
            a = i * math.tau / max(1, stems) + seed; e = np.array((math.cos(a), math.sin(a))) * (.16 if stems > 1 else .03); at = trunk(b, .74 - .1 * i, .058 / stems ** .3, .016, 'bark_birch', L_('#EFE9DC'), tuple(e * 1.4), 1.5, 9, .04, seed + i, top=L_('#D8D0C0')); tops.append(at)
        for i in range(9): t = .36 + .60 * i / 8; a = i * 2.399963 + seed; p = tops[i % stems](t); q = .30 * math.sin(math.pi * min(1, .25 + .75 * (1 - i / 8) ** .9)) ** .8 + .04; b.lump(p + (q * math.cos(a), .04, q * math.sin(a)), (.21 + .08 * (1 - t), .20, .21 + .08 * (1 - t)), .75)
        b.thick = 2.2
        if k < 2: [limb(b, tops[i % stems](.30 + .07 * i), c, .016, .005, 'bark_birch', L_('#C9BFAF'), .03, 4 if k == 0 else 3, i, 3) for i, (c, _, _) in enumerate(b.lumps[:7])]
        cover(b, r, (.30, .38, .56)[k], (.150, .215, .36)[k], leaf, L_(dark), L_(light), .25, .6, .10, thin=1.0, loose=.8, roll=.5)
    return f
def fir(seed=1, dark='#163A30', light='#7CA450', rows=16, wide=.50, slim=1.0, bark='#7A5A42', cell='fir', top=1.0, hang=.80, egg=.62, snow=0):
    """Boughs in rows, one over the other like feathers, hanging: a soft egg with a tip. egg: how round it is (1: a cone)."""
    def f(b, k):
        r = np.random.RandomState(seed); y0, y1 = -.70, .86 * top; prof = lambda t: wide * slim * (1 - t) ** egg * (1 - .22 * math.exp(-t * 10)) + .035; b.thick = 3.4
        for i in range(8): t = i / 7.6; R_ = prof(t) * .84; b.lump((0, y0 - .10 + (y1 - y0) * t, 0), (R_, .17, R_))
        trunk(b, .55, .058, .016, 'bark_fir', L_(bark), seed=seed, bend=.012, flare=1.7, k=8); n = (rows, max(6, int(rows * .62)), max(4, int(rows * .42)))[k]; many = (14, 11, 9)[k]; seg = (4, 3, 3)[k]
        for j in range(n - 1, -1, -1):
            t = (j + r.uniform(.25, .5)) / n; R_ = prof(t); y = y0 + (y1 - y0) * t; m = max(4, int(round(many * (.40 + .60 * R_ / prof(0)))))
            for i in range(m):
                a = (i + .5 * (j % 2) + r.uniform(-.2, .2)) * math.tau / m; o = np.array((math.cos(a), 0, math.sin(a))); L = (R_ * .92 + .10) * r.uniform(.94, 1.16) * (1.0, 1.10, 1.26)[k]; u = np.linspace(0, 1, seg); drop = hang * (1.08 - .40 * t) * r.uniform(.88, 1.12); P = np.array((0, y + .16 * (1 - t) + .06, 0)) + o * (R_ * .12 + L * (u * (1 - .24 * u)))[:, None] + UP * (L * (.14 * u - drop * u ** 1.6 + .14 * u ** 5))[:, None]
                z = .5 + .5 * (o @ nrm((.35, 0, .3))); w = L * (.35, .40, .50)[k] * np.interp(u, (0, .25, 1), (.75, 1, .90)); q = r.uniform(-.12, .12); c = lerp(L_(dark), L_(light), np.clip(.03 + .14 * t + q, 0, 1)) * r.uniform(.85, 1.1); tip = lerp(L_(dark), L_(light), np.clip(.24 + .26 * t + .18 * z + q, 0, 1)); nm = nrm(o + UP * .55 - np.outer(1 - u, o) * .25); b.strip(P, np.cross(UP, o) + UP * r.uniform(-.16, .16), w, cell, c * .55, (.05, .75), .60, .30, nm, 2 if k < 2 else 1, tip)
        for i in range((5, 4, 3)[k]): a = i * math.tau / (5, 4, 3)[k] + .4; o = np.array((math.cos(a), 0, math.sin(a))); u = np.linspace(0, 1, 3); b.strip(np.array((0, y1 - .16, 0)) + o * (.02 + .050 * u)[:, None] + UP * (.30 * u)[:, None], np.cross(UP, o), .075, cell, lerp(L_(dark), L_(light), .5), (.2, .5), .6, .2, nrm(np.tile(o, (3, 1)) + UP * .5), 1, lerp(L_(dark), L_(light), .85))
    return f
def bush(seed=1, dark='#2C5F30', light='#9FC046', cell='broad', far='clump', wide=1.0, bloom=None, share=.35, size=.42, berry=None):
    """Low and round, leaves down to the ground. bloom: the colour of its blossoms (picture `petals`)."""
    def f(b, k):
        r = np.random.RandomState(seed); b.lump((0, -.62, 0), (.46 * wide, .42, .46 * wide))
        for i in range(6): a = i * 1.047 + seed; b.lump((.36 * wide * math.cos(a), -.72 + r.uniform(-.05, .09), .36 * wide * math.sin(a)), np.array((.27, .27, .27)) * r.uniform(.85, 1.15))
        b.thick = 3.0; s_, g = ((size, size * .48), (size * 1.2, size * .70), (size * 1.7, size * 1.15))[k]; low = lambda p, n: (p[:, 1] < -.90) & (n[:, 1] < -.1); cover(b, r, s_, g, cell if k == 0 else far, L_(dark), L_(light), fill=.25, skip=low, loose=.4)
        if bloom:
            for c in ([bloom] if isinstance(bloom, str) else bloom): cover(b, np.random.RandomState(seed + 9 + len(c)), s_ * .62, g * (1.0 / max(share, .05)) ** .5, 'petals', L_(c) * .8, L_(c), -.16, .5, 0, skip=lambda p, n: (p[:, 1] < -.80) | (n[:, 1] < -.1), loose=.45, thin=.7, bulge=.2)
        if berry and k < 2:
            d = fib(34 if k == 0 else 14, seed); P = np.vstack([c + d[i::len(b.lumps)] * q * 1.02 for i, (c, q, _) in enumerate(b.lumps)]); [b.bead(p, .034, L_(berry), 5 if k == 0 else 4) for p in P if b.inside(p[None])[0] < .02 and p[1] > -.86]
    return f
def cherry(seed=1, c='#FFC2D8', d='#D9779F', **k):
    """A round tree in blossom: air between its bunches."""
    return oak(seed, d, c, 'petals', 'petals', '#6E5248', **{**dict(size=.40, stand=.55, fill=.12, thick=2.2), **k})
def fernery(seed=1, dark='#2A6236', light='#76A644', n=11, cell='fern', long=.98, w=.24):
    """Fronds that rise and bow in all directions."""
    def f(b, k):
        r = np.random.RandomState(seed); m = (n, max(6, n - 4), 5)[k]; seg = (6, 4, 3)[k]; b.lump((0, -.78, 0), (.55, .26, .55), .6); b.thick = 2.0
        for i in range(m):
            a = i * 2.399963 + seed; o = np.array((math.cos(a), 0, math.sin(a))); L = long * r.uniform(.80, 1.08); h = r.uniform(.55, .95) * (1 if i % 3 else 1.25); u = np.linspace(0, 1, seg); P = np.array((0, -1.02, 0)) + o * (L * u ** 1.15)[:, None] + UP * (h * np.sin(math.pi * .74 * u ** .85))[:, None]; t = r.uniform(0, 1); b.strip(P, np.cross(UP, o), w * r.uniform(.9, 1.15) * (1 if k < 2 else 1.4), cell, lerp(L_(dark), L_(light), .25 + .3 * t) * .85, (.1, 1), .9, .22, None, 2 if k == 0 else 1, lerp(L_(dark), L_(light), .55 + .45 * t))
    return f
def palm(seed=1, dark='#2C7434', light='#A6D048', n=17, bark='#A98B66', lean=.30, long=.92, w=.24, nuts=True, cell='palm'):
    """A bent trunk with rings, a head of fronds with narrow leaflets, coconuts."""
    def f(b, k):
        r = np.random.RandomState(seed); a0 = r.uniform(0, 6.28); at = trunk(b, .46, .072, .046, 'bark_palm', L_(bark), (lean * math.cos(a0), lean * math.sin(a0)), 1.8, 9, .02, seed, most=.10); top = at(1.0); b.lump(top + (0, .02, 0), (.46, .20, .46), .5); b.thick = 2.2; m = (n, max(9, n - 6), 8)[k]; seg = (8, 5, 4)[k]
        for i in range(m):
            t = (i + .5) / m; a = i * 2.399963 + seed; o = np.array((math.cos(a), 0, math.sin(a))); rise = 1.05 - 1.35 * t; L = long * r.uniform(.88, 1.08) * (1 - .22 * max(0, rise - .5)); u = np.linspace(0, 1, seg); P = top + o * (L * u * (1 - .10 * u))[:, None] + UP * (L * (rise * u * .72 - (.62 + .35 * t) * u ** 2.1))[:, None]; q = np.clip(.75 - .7 * t + r.uniform(-.1, .1), 0, 1); b.strip(P, np.cross(UP, o), w * r.uniform(.92, 1.1) * (1 if k < 2 else 1.25), cell, lerp(L_(dark), L_(light), q) * .80, (.05, 1), .85, .45, None, 2 if k < 2 else 1, lerp(L_(dark), L_(light), min(1, q + .3)), 1)
        if nuts and k < 2: [b.bead(top + (.075 * math.cos(i * 2.1), -.055 - .02 * (i % 2), .075 * math.sin(i * 2.1)), .052, L_('#7A5230'), 7 if k == 0 else 5) for i in range(5)]
    return f
def bananas(seed=1, dark='#2E8038', light='#B4DA54', n=8):
    """A plant with a few very large leaves."""
    def f(b, k):
        r = np.random.RandomState(seed); m = (n, n - 2, 5)[k]; seg = (8, 5, 4)[k]; trunk(b, -.25, .085, .06, 'plain', L_('#9DB45A'), flare=1.3, k=8, seed=seed); b.lump((0, .05, 0), (.45, .45, .45), .5); b.thick = 1.6
        for i in range(m):
            a = i * 2.399963 + seed; o = np.array((math.cos(a), 0, math.sin(a))); t = i / m; L = r.uniform(.95, 1.2); h = lerp(1.15, .55, t); u = np.linspace(0, 1, seg); P = np.array((0, -.32, 0)) + o * (L * .78 * u ** 1.35)[:, None] + UP * (L * h * np.sin(math.pi * .66 * u))[:, None]; q = r.uniform(.3, 1); b.strip(P, np.cross(UP, o), .23 * r.uniform(.9, 1.15), 'banana', lerp(L_(dark), L_(light), q * .6), (.02, .8), 1.0, .28, None, 2, lerp(L_(dark), L_(light), q), 1)
    return f
def vines(seed=1, dark='#2C6E30', light='#9CCB48', wide=1.0, n=3):
    """Hangs down from y = 1 to -1, in the plane x, y (looks to +z)."""
    def f(b, k):
        r = np.random.RandomState(seed); m = n if k == 0 else max(1, n - 1)
        for i in range(m): x = (i - (m - 1) / 2) * .62 * wide / max(1, m - 1) * 1.3 + r.uniform(-.06, .06); z = .06 * (i % 2); H = r.uniform(1.6, 2.0); u = np.linspace(0, 1, (4, 3, 2)[k]); P = np.stack([x + 0 * u, 1 - H + H * u, z + .05 * np.sin(u * 3)], 1); q = r.uniform(.3, .9); b.strip(P, (1., 0, 0), .5 * wide * r.uniform(.85, 1.1), 'vine', lerp(L_(dark), L_(light), q), (.9, .05), .7, 0., (0, .35, 1), 1, lerp(L_(dark), L_(light), q) * .8)
    return f
def giant(seed=1, dark='#1F5230', light='#8DB544', cell='broad', far='clump', bark='#7A624A', wide=1.0, vines_=9, size=.32, clouds=7):
    """A giant of the rain forest: roots like walls, a high bare trunk, a wide roof of leaves, green ropes that hang from it."""
    def f(b, k):
        r = np.random.RandomState(seed); b.thick = 3.4; C_ = []
        for i in range(clouds): a = i * 2.399963 + seed; q = .56 * wide * math.sqrt((i + .1) / clouds); C_.append((np.array((q * math.cos(a), .62 + .20 * (1 - (q / .6) ** 2) + r.uniform(-.07, .05), q * math.sin(a))), r.uniform(.25, .33)))
        for m, q in C_:
            b.lump(m, (q, q * .52, q))
            for i in range(2): a = r.uniform(0, 6.28); b.lump(m + np.array((math.cos(a) * .6, r.uniform(-.05, .30), math.sin(a) * .6)) * q, np.array((.60, .36, .60)) * q)
        at = trunk(b, .52, .082, .050, 'bark_oak', L_(bark), (r.uniform(-.05, .05), r.uniform(-.05, .05)), 1.25, 10, .03, seed, most=.12)
        for i in range(5 if k == 0 else 3 if k == 1 else 0):  # roots
            a = i * math.tau / 5 + seed; o = np.array((math.cos(a), 0, math.sin(a))); b.tube([o * .05 + UP * -.46, o * .11 + UP * -.70, o * .20 + UP * -.90, o * .33 + UP * -1.04], (.036, .050, .046, .022), 'bark_oak', L_(bark) * .9, 5 if k == 0 else 3)
        if k < 2: [limb(b, at(r.uniform(.72, .95)), m + (0, -q * .25, 0), .036, .012, 'bark_oak', L_(bark) * .85, .05, 5 if k == 0 else 3, i, 4 if k == 0 else 3) for i, (m, q) in enumerate(C_)]
        s_, g = ((size, size * .56), (size * 1.25, size * .78), (size * 1.8, size * 1.18))[k]; cover(b, r, s_, g, cell if k == 0 else far, L_(dark), L_(light), fill=(.22, .18, .2)[k], stand=.40)
        for i in range((vines_, vines_ * 2 // 3, vines_ // 3)[k]):
            m, q = C_[i % len(C_)]; a = r.uniform(0, 6.28); p = m + np.array((math.cos(a) * .75, -.38, math.sin(a) * .75)) * q; H = r.uniform(.30, .85); u = np.linspace(0, 1, 3); o = nrm((math.cos(a), 0, math.sin(a))); b.strip(np.stack([p[0] + 0 * u, p[1] - H * (1 - u), p[2] + 0 * u], 1), np.cross(UP, o), (.085, .11, .15)[k], 'vine', lerp(L_(dark), L_(light), .45), (.9, .05), .7, 0., nrm(o + UP * .3), 1, lerp(L_(dark), L_(light), .3))
    return f
def stonepine(seed=1, dark='#23503A', light='#9DBE5C', bark='#A87450', wide=1.0, high=1.0):
    """A pine of the sea: a bent reddish trunk, a crown like an umbrella of needles."""
    U = ((.00, .62, .00, .34), (-.46, .50, .10, .28), (.44, .54, -.10, .28), (.10, .48, .44, .27), (-.14, .52, -.44, .27), (.36, .30, .34, .17))
    def f(b, k):
        r = np.random.RandomState(seed); a0 = seed * 2.3; c0, s0 = math.cos(a0), math.sin(a0); b.thick = 3.0; mains = []
        for x, y, z, q in U: x, z = (x * c0 - z * s0) * wide * r.uniform(.9, 1.15), (x * s0 + z * c0) * wide * r.uniform(.9, 1.15); m = np.array((x, y * high + r.uniform(-.05, .05), z)); q *= r.uniform(.92, 1.1); mains.append((m, q)); b.lump(m, (q * 1.05, q * .50, q * 1.05)); a = r.uniform(0, 6.28); b.lump(m + np.array((math.cos(a) * .55, .10, math.sin(a) * .55)) * q, np.array((.62, .36, .62)) * q)
        at = trunk(b, .34, .072, .040, 'bark_fir', L_(bark), (r.uniform(-.16, .16), r.uniform(-.16, .16)), 1.5, 9, .05, seed)
        if k < 2: [limb(b, at(r.uniform(.72, .95)), m + (0, -q * .28, 0), .032, .012, 'bark_fir', L_(bark) * .85, .05, 5 if k == 0 else 3, i, 5 if k == 0 else 3) for i, (m, q) in enumerate(mains)]
        cover(b, r, (.34, .44, .62)[k], (.155, .235, .40)[k], 'tufts', L_(dark), L_(light), fill=(.25, .2, .25)[k], stand=.50, thin=.6, loose=.45)
    return f
def agave(seed=1, c='#8FB49A', n=5, tall=1.7, wide=2.0):
    """A rosette of thick pointed leaves."""
    def f(b, k):
        r = np.random.RandomState(seed); m = (n, 3, 2)[k]; b.lump((0, -.7, 0), (.5, .35, .5), .6); b.thick = 2.0
        for i in range(m): a = i * math.pi / m + r.uniform(-.1, .1); o = np.array((math.sin(a), 0, math.cos(a))); h = tall * r.uniform(.86, 1.05); b.card((0, -1.04 + h / 2, 0), o, UP, wide * r.uniform(.9, 1.08), h, 'agave', L_(c) * r.uniform(.9, 1.1), .12, .35, .05, 0)
    return f
def floss(seed=1, c='#FF9CCB', d='#E8609F', stick='#FFF3E4', wide=1.0):
    """A tree of spun sugar on a white stick: soft clouds of fine threads."""
    U = ((.02, .50, .00, .42), (-.34, .22, .08, .30), (.34, .28, -.06, .31), (.04, .16, .32, .28), (-.04, .22, -.32, .29))
    def f(b, k):
        r = np.random.RandomState(seed); a0 = seed * 1.7; c0, s0 = math.cos(a0), math.sin(a0); b.thick = 1.9
        for x, y, z, q in U: x, z = (x * c0 - z * s0) * wide, (x * s0 + z * c0) * wide; m = np.array((x, y + r.uniform(-.04, .04), z)); q *= r.uniform(.94, 1.08); b.lump(m, (q, q * .90, q)); a = r.uniform(0, 6.28); b.lump(m + np.array((math.cos(a) * .5, r.uniform(-.1, .4), math.sin(a) * .5)) * q, np.array((.66, .60, .66)) * q)
        trunk(b, .2, .055, .040, 'plain', L_(stick), flare=1.2, k=9, bend=.02, seed=seed); cover(b, r, (.46, .58, .84)[k], (.225, .33, .55)[k], 'fluff', L_(d), L_(c), fill=.35, stand=.12, thin=1.0, loose=.35, roll=3.1, jitter=.6, bulge=.20)
    return f
# ---- low things in rows and bunches
def row(cell, c, long=6.0, n=6, tall=2.0, wide=2.1, stem='#4F8A3A', turn_=.55, seed=1):
    """A row of flowers (tulips, lavender) along x, `long` from end to end; c: one colour, or some that take turns."""
    cs = [c] if isinstance(c, str) else list(c)
    def f(b, k):
        r = np.random.RandomState(seed); m = (n, max(2, int(n * .6)), max(1, int(n * .34)))[k]; w = wide * (1, 1.3, long / max(1, int(n * .34)) / wide * 1.05)[k]; b.lump((0, -.9, 0), (long * .5, .5, .5), .5); b.thick = 1.6
        for i in range(m): x = ((i + .5) / m - .5) * long; a = (turn_ * (1 if i % 2 else -1) + r.uniform(-.15, .15)) * (1 if k < 2 else .2); o = np.array((math.sin(a), 0, math.cos(a))); h = tall * r.uniform(.92, 1.08); b.card((x, -1.04 + h / 2, r.uniform(-.12, .12)), o, UP, w, h, cell, L_(cs[i % len(cs)]) * r.uniform(.9, 1.1), .7, .7, 0, 0)
    return f
def clump(cell, c, n=5, tall=2.0, wide=1.6, spread=.35, tails=0, seed=1, top=None):
    """High grass, reeds, sunflowers: some pictures that stand across each other. tails: bulrushes among them."""
    cs = [c] if isinstance(c, str) else list(c)
    def f(b, k):
        r = np.random.RandomState(seed); m = (n, max(2, n - 2), 2)[k]; b.lump((0, -.6, 0), (.5, .6, .5), .5); b.thick = 1.4
        for i in range(m): a = i * math.pi / m + r.uniform(-.2, .2); o = np.array((math.sin(a), 0, math.cos(a))); p = r.uniform(-spread, spread, 2) * (m > 1); h = tall * r.uniform(.80, 1.06); b.card((p[0], -1.04 + h / 2, p[1]), o, UP, wide * (1, 1.15, 1.5)[k], h, cell, L_(cs[i % len(cs)]) * r.uniform(.88, 1.1), .9, .8, 0, 0)
        if k < 2:
            for i in range(tails): a = i * 2.4 + seed; x, z = .30 * math.cos(a), .30 * math.sin(a); h = r.uniform(.35, .85); b.tube([(x * .7, -1, z * .7), (x, h, z)], (.016, .012), 'plain', L_('#7C9A48'), 3); b.tube([(x, h - .02, z), (x * 1.01, h + .02, z), (x * 1.03, h + .26, z), (x * 1.03, h + .30, z)], (.02, .050, .050, .015), 'plain', L_('#6E4428'), 6 if k == 0 else 4)
    return f
def hedge(seed=1, dark='#24502B', light='#8DB044', long=2.0, bloom=None):
    """A piece of a hedge along x, 2 `long`, leaves down to the ground."""
    def f(b, k):
        r = np.random.RandomState(seed); m = int(long * 4)
        for i in range(m): x = ((i + .5) / m - .5) * 2 * long; b.lump((x, -.55 + r.uniform(-.05, .08), r.uniform(-.05, .05)), (.44, .50, .40))
        b.thick = 3.0; cover(b, r, (.42, .54, .80)[k], (.24, .36, .62)[k], 'broad' if k == 0 else 'clump', L_(dark), L_(light), fill=.15, skip=lambda p, n: (p[:, 1] < -.92) & (n[:, 1] < -.1), loose=.35)
        if bloom: cover(b, np.random.RandomState(seed + 5), (.30, .42, .62)[k], (.44, .62, .95)[k], 'petals', L_(bloom) * .8, L_(bloom), -.16, .5, 0, skip=lambda p, n: (p[:, 1] < -.80) | (n[:, 1] < -.1), loose=.45, thin=.7)
    return f
