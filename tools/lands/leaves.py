"""The pictures of leaves for the plants of the lands (5.0): python3 tools/lands/leaves.py [sheet ...]   ->  game/assets/race/leaf-<sheet>.webp
Every picture is a small bunch of real leaves, needles, blades or blossoms, built here point by point and looked at with rays (leaves.c).
A sheet is 2048 wide, two halves below each other in the file: above red = light on the leaf (0.5 = as bright as its colour), green and blue =
which way it faces (x, y); for blossoms instead: how much petal, how much heart. Below: what is covered. CELLS says where a picture lies in its sheet."""
import ctypes, math, os, subprocess, sys, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../game/assets/race'); STORE = os.environ.get('LEAFSTORE', '/tmp/leafstore')
def lib():
    so, src = HERE + '/libleaves.so', HERE + '/leaves.c'
    if not os.path.exists(so) or os.path.getmtime(so) < max(os.path.getmtime(src), os.path.getmtime(HERE + '/rays.c')): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', src, '-o', so, '-lm'])
    return ctypes.CDLL(so)
PT, F = ctypes.c_void_p, ctypes.c_float; ptr = lambda a: a.ctypes.data_as(PT); f4 = lambda a: np.ascontiguousarray(a, 'f4'); i4 = lambda a: np.ascontiguousarray(a, 'i4')
def nrm(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def spin(axis, a): x, y, z = nrm(axis); c, s = math.cos(a), math.sin(a); return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s], [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s], [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]])
def ball(n): i = np.arange(n) + .5; y = 1 - 2 * i / n; r = np.sqrt(1 - y * y); a = i * 2.399963; return f4(np.stack([r * np.cos(a), y, r * np.sin(a)], 1))
def soft(d, w, n): d = nrm(d); x = nrm(np.cross((0, 1, .3), d)); y = np.cross(d, x); i = np.arange(n) + .5; r = w * np.sqrt(i / n); a = i * 2.399963; return f4(nrm(d + (r * np.cos(a))[:, None] * x + (r * np.sin(a))[:, None] * y))
OVAL = lambda t: np.sin(math.pi * np.clip(t, 0, 1) ** .78) ** .82            # half the width of a leaf along it
LANCE = lambda t: np.sin(math.pi * np.clip(t, 0, 1) ** .62) ** .95
BLADE = lambda t: (1 - t ** 2.2) * (.55 + .45 * np.minimum(1, t * 5))
PETAL = lambda t: np.sin(math.pi * np.clip(t * .93, 0, 1) ** 1.35) ** .62
class Bunch:
    """Leaves, stalks, petals as one mesh. a = (how bright its own colour is, petal, heart)."""
    def __init__(s, seed=1): s.V, s.N, s.T, s.A, s.n, s.r = [], [], [], [], 0, np.random.RandomState(seed)
    def add(s, v, n, t, a): v = np.asarray(v, float); a = np.asarray(a, float); s.V.append(v); s.N.append(np.asarray(n, float)); s.T.append(np.asarray(t, int) + s.n); s.A.append(np.tile(a, (len(v), 1)) if a.ndim == 1 else a); s.n += len(v)
    def strip(s, P, side, w, a=(1, 0, 0), fold=0., m=1, tone=None):
        """A blade along the points P; `side`: across; w: half its width at every point; fold: how far its halves are lifted; tone(t, x): own brightness."""
        P = np.asarray(P, float); k = len(P); side = nrm(np.broadcast_to(np.asarray(side, float), (k, 3))); d = nrm(np.gradient(P, axis=0)); up = nrm(np.cross(side, d)); x = np.linspace(-1, 1, 2 * m + 1); w = np.broadcast_to(np.asarray(w, float), (k,)); t = np.linspace(0, 1, k)
        v = P[:, None] + (side * w[:, None])[:, None] * x[None, :, None] + (up * w[:, None])[:, None] * (fold * np.abs(x))[None, :, None]; n = nrm(up[:, None] - side[:, None] * (fold * np.sign(x) * np.minimum(1, np.abs(x) * 3))[None, :, None] + 1e-9)
        i, j = np.meshgrid(np.arange(k - 1), np.arange(2 * m), indexing='ij'); q = (i * (2 * m + 1) + j).ravel(); T = np.vstack([np.stack([q, q + 1, q + 2 * m + 2], 1), np.stack([q, q + 2 * m + 2, q + 2 * m + 1], 1)]); A = np.tile(np.asarray(a, float), (k * (2 * m + 1), 1))
        if tone is not None: tt, xx = np.meshgrid(t, x, indexing='ij'); A[:, 0] *= tone(tt, xx).ravel()
        s.add(v.reshape(-1, 3), n.reshape(-1, 3), T, A)
    def leaf(s, at, d, up, l, w, bend=.25, fold=.22, prof=OVAL, n=9, m=2, a=(1, 0, 0), vein=.10, twist=0.):
        """One leaf: from `at` towards d, its upper side towards `up`."""
        d = nrm(d); side = nrm(np.cross(d, up)); up = nrm(np.cross(side, d)); t = np.linspace(0, 1, n); P = np.asarray(at, float) + d * (l * t)[:, None] - up * (bend * l * t ** 2)[:, None]; S = side if not twist else np.stack([spin(d, twist * u) @ side for u in t]); s.strip(P, S, w * prof(t) + 1e-4, a, fold, m, lambda T, X: 1 + vein * (1 - 3.2 * np.exp(-(X * 6) ** 2) * (T < .93)) + .10 * (T - .5))
    def rod(s, P, r, a=(.75, 0, 0), k=5):
        P = np.asarray(P, float); d = nrm(np.gradient(P, axis=0)); x = nrm(np.cross(d, (.13, .31, .94))); y = np.cross(d, x); b = np.arange(k) * math.tau / k; r = np.broadcast_to(np.asarray(r, float), (len(P),)); N = x[:, None] * np.cos(b)[None, :, None] + y[:, None] * np.sin(b)[None, :, None]; v = P[:, None] + N * r[:, None, None]
        i, j = np.meshgrid(np.arange(len(P) - 1), np.arange(k), indexing='ij'); q, q2 = (i * k + j).ravel(), (i * k + (j + 1) % k).ravel(); s.add(v.reshape(-1, 3), N.reshape(-1, 3), np.vstack([np.stack([q, q2, q2 + k], 1), np.stack([q, q2 + k, q + k], 1)]), a)
    def bead(s, at, r, a, flat=1.0, n=8, axis=(0, 0, 1)):
        u, v = np.meshgrid(np.linspace(0, math.pi, n), np.linspace(0, math.tau, 2 * n), indexing='ij'); p = np.stack([np.sin(u) * np.cos(v), np.sin(u) * np.sin(v), np.cos(u) * flat], -1).reshape(-1, 3); z = nrm(axis); x = nrm(np.cross((.2, 1, .1), z)); y = np.cross(z, x); M = np.stack([x, y, z]); i, j = np.meshgrid(np.arange(n - 1), np.arange(2 * n - 1), indexing='ij'); q = (i * 2 * n + j).ravel(); s.add(np.asarray(at, float) + (p * r) @ M, nrm(p / (1, 1, flat)) @ M, np.vstack([np.stack([q, q + 1, q + 2 * n + 1], 1), np.stack([q, q + 2 * n + 1, q + 2 * n], 1)]), a)
    def picture(s, W, H, box, ss=4, light=(0, .80, .62), wide=.30, nl=6, nd=22, reach=.30, flora=False, gain=1.0, floor=.30):
        """RGBA (0 to 1): light, x, y (or petal, heart), cover."""
        C = lib(); V, N, T, A = f4(np.vstack(s.V)), f4(nrm(np.vstack(s.N))), i4(np.vstack(s.T)), f4(np.vstack(s.A)); C.rays_build(ptr(V), ptr(T), len(T)); o = np.empty((H, W, 6 + A.shape[1]), 'f4'); zf = float(V[:, 2].max()) + .1; C.leaves_card(ptr(N), ptr(A), A.shape[1], ptr(f4(box)), W, H, ss, F(zf), ptr(soft(light, wide, nl)), nl, ptr(ball(97)), nd, F(reach), ptr(o))
        c = o[..., 0]; q = o / np.maximum(c, 1e-6)[..., None]; lit = (floor * q[..., 2] ** 1.25 + (1 - floor) * q[..., 1] * 1.22) * q[..., 6] * gain; n = q[..., 3:6] / np.maximum(np.linalg.norm(q[..., 3:6], axis=-1, keepdims=True), 1e-6); return np.stack([np.clip(lit * .72, 0, 1), *(np.clip(q[..., 7:9], 0, 1).transpose(2, 0, 1) if flora else (n[..., :2] * .5 + .5).transpose(2, 0, 1)), c], -1)
# ---- the bunches. Every one fills about x -1..1, y -1..1 (tall ones: x -.5..5 or less, y 0..1 times their height)
def broad(seed=1, twigs=15, per=7, l=.33, w=.135, prof=OVAL, spread=.66, droop=.16, fold=.18, long=.34):
    """Twigs with broad leaves, seen from outside the crown: they lie over each other like shingles."""
    b = Bunch(seed); r = b.r
    for i in range(twigs):
        a = i * 2.399963 + r.uniform(-.35, .35); q = spread * math.sqrt((i + .2) / twigs) * r.uniform(.88, 1.10); at = np.array([q * math.cos(a), q * math.sin(a), .50 * (1 - 1.15 * q * q) + r.uniform(-.07, .07)]); d = nrm((math.cos(a) * (.35 + q) + r.uniform(-.45, .45), math.sin(a) * (.35 + q) - droop + r.uniform(-.3, .3), .42 - .45 * q)); out = nrm((at[0] * 1.1, at[1] * 1.1 + .20, 1.0)); side = nrm(np.cross(d, out)); L = long * r.uniform(.85, 1.2); b.rod([at + d * L * t for t in (-.6, 0, .5, 1)], .009, (.55, 0, 0))
        for k in range(per):
            t = k / (per - 1); g = 1 if k % 2 else -1; last = k == per - 1; p = at + d * L * (t * 1.30 - .30); ang = 0 if last else (1.12 - .45 * t) * g + r.uniform(-.28, .28); e = nrm(d * math.cos(ang) + side * math.sin(ang) + out * r.uniform(-.06, .34) + (0, -droop, 0)); u = nrm(out + side * r.uniform(-.55, .55) + d * r.uniform(-.35, .35)); z = r.uniform(.74, 1.14) * (.86 + .28 * t); b.leaf(p, e, u, l * z, w * z, r.uniform(.05, .42), fold * r.uniform(.4, 1.4), prof, a=(r.uniform(.80, 1.20), 0, 0))
    return b
def needles(b, P, l, every, w, side, up, a=1.0, flat=.35, ang=.95, taper=lambda t: 1.0, lift=.25):
    """Needles on both sides (and on top) of a twig along P."""
    P = np.asarray(P, float); s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = max(2, int(s_[-1] / every)); r = b.r
    for i in range(n):
        t = (i + .5) / n; p = np.array([np.interp(t * s_[-1], s_, P[:, k]) for k in range(3)]); q = np.array([np.interp(min(1, t + .03) * s_[-1], s_, P[:, k]) for k in range(3)]); d = nrm(q - p) if t < .96 else nrm(P[-1] - P[-2]); sd = nrm(side - d * (side @ d)); k = l * taper(t) * r.uniform(.85, 1.12)
        for g in (1, -1):
            e = nrm(d * math.cos(ang) + sd * g * math.sin(ang) + up * r.uniform(-.1, lift)); m = np.linspace(0, 1, 4); b.strip(p + e * (k * m)[:, None] + d * (.22 * k * m ** 2)[:, None], np.cross(e, up), w * np.array([.8, 1, .75, .12]), (a * r.uniform(.82, 1.18), 0, 0), flat, 1, lambda T, X: .82 + .36 * T)
        if i % 2: e = nrm(d * .75 + up * .66 + sd * r.uniform(-.4, .4)); b.strip(p + e * (k * .8 * np.linspace(0, 1, 4))[:, None], sd, w * np.array([.8, 1, .75, .12]), (a * r.uniform(.95, 1.25), 0, 0), flat, 1, lambda T, X: .85 + .36 * T)
def bough(seed=1, n=11, l=.062, every=.0105, w=.0050, wide=.385, tip=.10):
    """A bough of a fir: base at (0, 0), tip at (0, 1), side twigs like the fingers of a feather, all of them full of needles."""
    b = Bunch(seed); r = b.r; up = np.array((0, 0, 1.)); t = np.linspace(0, 1, 12); S = np.stack([.020 * np.sin(t * 5 + seed), t, .10 * np.sin(math.pi * t)], 1); b.rod(S, .011 * (1.15 - t), (.42, 0, 0)); needles(b, S, l * 1.05, every, w, np.array((1., 0, 0)), up, 1.02, taper=lambda q: 1 - .25 * q)
    for i in range(n):
        for g in (1, -1):
            u = (i + .35 + .25 * g + r.uniform(-.14, .14)) / n * .90; p = np.array([np.interp(u, t, S[:, k]) for k in range(3)]); L = wide * (math.sin(math.pi * min(1, (u * .84 + .17)) ** .80) ** .72) * r.uniform(.80, 1.14) + tip * .3; m = np.linspace(0, 1, 7); a = .98 - .36 * u + r.uniform(-.06, .06); e = np.array((g * math.sin(a), math.cos(a), 0)); lift = r.uniform(-.05, .06); Q = p + e * (L * m)[:, None] + np.array((0, .20 * L, 0)) * (m ** 2)[:, None] - up * ((.05 + .22 * L) * m ** 2)[:, None] * .6 + up * lift
            b.rod(Q, .0060 * (1.2 - m), (.45, 0, 0), 4); needles(b, Q, l * r.uniform(.9, 1.1), every, w, nrm(np.cross(up, e)), up, r.uniform(.82, 1.14), taper=lambda q: 1 - .28 * q)
            if L > .20:                                  # and small ones on those
                for k in range(3): v = .30 + .22 * k; o = np.array([np.interp(v, m, Q[:, j]) for j in range(3)]); h = 1 if (k + i) % 2 else -1; c = nrm(e * .80 + np.cross(up, e) * h * .62); q = np.linspace(0, 1, 4); needles(b, o + c * (L * .30 * (1 - .35 * v) * q)[:, None] - up * (.02 * q)[:, None], l * .85, every * 1.1, w, nrm(np.cross(up, c)), up, r.uniform(.85, 1.12))
    return b
def frond(seed=1, pairs=34, l=.42, w=.020, droop=.35, prof=LANCE, ang=1.15, fold=.35, wide=lambda t: np.sin(math.pi * np.clip(.10 + .88 * t, 0, 1)) ** .62, rib=.013):
    """A leaf of a palm: base at (0, 0), tip at (0, 1), narrow leaflets on both sides."""
    b = Bunch(seed); r = b.r; t = np.linspace(0, 1, 14); S = np.stack([0 * t, t, .06 * np.sin(math.pi * t)], 1); b.rod(S, rib * (1.1 - .9 * t), (1.15, 0, 0))
    for i in range(pairs):
        for g in (1, -1):
            u = (i + .5 + .2 * g) / pairs * .97 + .02; p = np.array([0, u, .06 * math.sin(math.pi * u)]); a = ang - .55 * u + r.uniform(-.07, .07); L = l * float(wide(u)) * r.uniform(.92, 1.06); e = nrm((g * math.sin(a), math.cos(a), .10)); b.leaf(p, e, nrm((-g * .25, 0, 1)), L, w * (1.1 - .35 * u), droop * r.uniform(.6, 1.3), fold, prof, 8, 1, (r.uniform(.82, 1.15), 0, 0), .05)
    b.leaf((0, .97, .0), (0, 1, 0), (0, 0, 1), .16, w * .8, .1, fold, prof, 6, 1); return b
def fern(seed=1, pairs=17):
    """Base at (0, 0), tip at (0, 1); the leaflets have leaflets."""
    b = Bunch(seed); r = b.r; t = np.linspace(0, 1, 12); S = np.stack([.02 * np.sin(4 * t), t, .05 * np.sin(math.pi * t)], 1); b.rod(S, .010 * (1.1 - .9 * t), (.8, 0, 0))
    for i in range(pairs):
        for g in (1, -1):
            u = (i + .5 + .18 * g) / pairs * .95 + .04; p = np.array([np.interp(u, t, S[:, k]) for k in range(3)]); L = .40 * math.sin(math.pi * min(1, .20 + .80 * u)) ** .85 * (1 - .25 * u) * r.uniform(.94, 1.05); a = 1.18 - .38 * u; e = nrm((g * math.sin(a), math.cos(a), 0)); m = np.linspace(0, 1, 7); Q = p + e * (L * m)[:, None] + np.array((0, .10 * L, -.12 * L)) * (m ** 2)[:, None]; sd = nrm(np.cross((0, 0, 1), e)); k = max(4, int(L / .024)); tone = r.uniform(.86, 1.12); b.strip(Q, sd, .010 * (1.1 - m), (tone, 0, 0), .2)
            for j in range(k):
                q = (j + .5) / k; o = p + e * L * q + np.array((0, .10 * L, -.12 * L)) * q * q; z = .055 * (1 - q * .72) * (.75 + .5 * L)
                for h in (1, -1): b.leaf(o, nrm(sd * h * .92 + e * .52), (0, 0, 1), z, z * .30, .2, .2, OVAL, 5, 1, (tone * r.uniform(.92, 1.10), 0, 0), .04)
    return b
def banana(seed=1):
    """One big leaf: base at (0, 0), tip at (0, 1), ribs, and a few tears at its edges."""
    b = Bunch(seed); r = b.r; t = np.linspace(0, 1, 16); b.rod(np.stack([0 * t, t * .98, .035 + .06 * np.sin(math.pi * t)], 1), .013 * (1.1 - .85 * t), (1.35, 0, 0)); n = 26; cuts = {(g, k): r.uniform(.25, .9) if r.uniform() < .22 else 0 for g in (1, -1) for k in range(n)}
    for g in (1, -1):
        for k in range(n):
            u0, u1 = .05 + .93 * k / n, .05 + .93 * (k + 1) / n; m = np.linspace(0, 1, 9); hw = lambda u: .235 * math.sin(math.pi * min(1, .06 + .92 * u)) ** .55; gap = cuts[g, k]; tone = r.uniform(.93, 1.07); V, N = [], []
            for u, e in ((u0, 0), (u1, 1)): x = m * hw(u); V.append(np.stack([g * x, u + .10 * m + (-.012 if e else .012) * gap * m * (m > .3), .06 * np.sin(math.pi * u) - .10 * m ** 2 + .020 * m * (1 if e else -1) * (1 if k % 2 else -1)], 1)); N.append(np.stack([.25 * g * m, 0 * m + (.30 if (k + e) % 2 else -.30), 0 * m + 1], 1))
            q = np.arange(8); b.add(np.vstack(V), np.vstack(N), np.vstack([np.stack([q, q + 1, q + 10], 1), np.stack([q, q + 10, q + 9], 1)]), np.tile((tone, 0, 0), (18, 1)))
    return b
def tuft(seed=1, n=46, h=(.45, 1.0), w=.0165, lean=.20, wide=.40, ears=0, curl=.32):
    """Blades of grass from the ground up: x -.5..5, y 0..1."""
    b = Bunch(seed); r = b.r
    for i in range(n):
        x = r.uniform(-wide, wide); z = r.uniform(-.18, .18); H = r.uniform(*h) * (1 - .55 * (abs(x) / wide) ** 2.2); a = x / wide * lean + r.uniform(-.28, .28); k = r.uniform(.2, 1) * curl * (1 if a > 0 else -1); t = np.linspace(0, 1, 9); P = np.stack([x + H * (a * t * .75 + k * .34 * t ** 2.6), H * (t - .10 * abs(k) * t ** 3), z + .12 * r.uniform(-1, 1) * t ** 2], 1); yaw = r.uniform(-.9, .9); q = r.uniform(.72, 1.18); b.strip(P, (math.cos(yaw), 0, math.sin(yaw)), w * r.uniform(.75, 1.25) * BLADE(t) + 1e-4, (q, 0, 0), .30, 1, lambda T, X: .70 + .48 * T)
        if i < ears:
            e = P[-1]; d = nrm(P[-1] - P[-3])
            for j in range(16): q_ = j / 15; o = e - d * .02 + d * .13 * q_; g = 1 if j % 2 else -1; b.leaf(o, nrm(d + np.array((g * .55, 0, .3))), (0, 0, 1), .034 * (1 - .4 * q_), .0085, .1, .3, OVAL, 4, 1, (1.45, 0, 0))
    return b
def flower(b, at, d, r_, petals=11, w=.36, heart=.30, cup=.10, rows=1, tone=1.0, prof=PETAL, dome=.55, split=0):
    """A blossom that looks towards d."""
    z = nrm(d); x = nrm(np.cross((.1, 1, .2), z)); y = np.cross(z, x); r = b.r
    for q in range(rows):
        for i in range(petals):
            a = (i + .5 * q) * math.tau / petals + r.uniform(-.05, .05); e = nrm(x * math.cos(a) + y * math.sin(a) + z * (cup + .22 * q)); b.leaf(np.asarray(at) + e * r_ * .10, e, z, r_ * (1 - .22 * q) * r.uniform(.93, 1.05), r_ * w, .12 - cup * .6, .10, prof, 7, 2, (tone * r.uniform(.90, 1.06), 1, 0), .05)
    if heart: b.bead(np.asarray(at) + z * r_ * .06, r_ * heart, (1.02, 1, 1), dome, 9, z)
def plant(kind='daisy', seed=1):
    """Some flowers of one kind with their stalks and leaves: x -.5..5, y 0..1 (petals: colour of its own in the game)."""
    b = Bunch(seed); r = b.r; spots = dict(daisy=[(-.27, .70), (.05, .90), (.31, .62), (-.08, .50), (.20, .38)], poppy=[(-.22, .78), (.16, .90), (.33, .50)], bell=[(-.24, .82), (.10, .95), (.32, .70)], butter=[(-.30, .58), (-.10, .80), (.12, .62), (.31, .82), (.02, .40)], corn=[(-.25, .80), (.10, .92), (.32, .66), (-.02, .55)], clover=[(-.28, .55), (-.02, .74), (.27, .60), (.12, .40)], spike=[(-.30, .82), (-.10, .98), (.12, .86), (.32, .94)], tulip=[(-.24, .78), (.06, .92), (.31, .72)])[kind]
    for i, (x, y) in enumerate(spots):
        x += r.uniform(-.03, .03); y *= r.uniform(.95, 1.04); z = r.uniform(-.1, .12); f = x * .45 + r.uniform(-.05, .05); t = np.linspace(0, 1, 8); P = np.stack([f + (x - f) * t ** 1.4, y * t, z * t], 1); b.rod(P, .0085, (.80, 0, 0), 5); top = P[-1]; d = nrm((x * .5 + r.uniform(-.2, .2), .45 + r.uniform(-.1, .25), 1))
        if kind == 'daisy': flower(b, top, d, .118 * r.uniform(.88, 1.08), 13, .165, .34, .06, 1, 1.12)
        elif kind == 'poppy': flower(b, top, d, .165 * r.uniform(.9, 1.1), 5, .62, .20, .50, 1, 1.02, lambda t: np.sin(math.pi * np.clip(t * .86, 0, 1) ** 1.2) ** .5)
        elif kind == 'butter': flower(b, top, d, .092 * r.uniform(.9, 1.1), 5, .48, .26, .34, 1, 1.10)
        elif kind == 'corn': flower(b, top, d, .120 * r.uniform(.9, 1.1), 11, .15, .0, .25, 3, 1.05); b.bead(top + d * .02, .030, (.8, 1, .35), .8, 7, d)
        elif kind == 'clover':
            for j in range(44): g = j + .5; ph = math.acos(1 - 1.6 * g / 44); th = j * 2.39996; e = np.array((math.sin(ph) * math.cos(th), math.cos(ph), math.sin(ph) * math.sin(th))); b.leaf(top + e * .022, nrm(e + (0, .25, 0)), nrm((0, 1, .2)), .066, .0135, .15, .25, LANCE, 5, 1, (r.uniform(.85, 1.15), 1, .0 if ph > .7 else .35))
        elif kind == 'spike':
            for j in range(46): q = j / 45; o = np.array([np.interp(1 - q * .46, t, P[:, k]) for k in range(3)]); th = j * 2.39996; e = nrm((math.cos(th), .55, math.sin(th))); b.leaf(o, e, nrm((-math.cos(th) * .3, 1, .5)), .040 + .034 * math.sin(math.pi * min(1, q * .9 + .1)), .017, .15, .3, OVAL, 5, 1, (r.uniform(.8, 1.2), 1, 0))
        elif kind == 'tulip':
            for j in range(6): th = j * math.tau / 6 + .3; e = np.array((math.cos(th), 0, math.sin(th))); m = np.linspace(0, 1, 9); Q = top + e * (.066 * np.sin(math.pi * np.clip(m * .80 + .10, 0, 1)) ** .8)[:, None] * (1 if j % 2 else .84) + np.array((0, .19, 0)) * m[:, None]; b.strip(Q, np.cross((0, 1, 0), e), .056 * np.sin(math.pi * np.clip(.12 + .84 * m, 0, 1)) ** .7 + 1e-4, (r.uniform(.95, 1.1), 1, 0), -.25, 2, lambda T, X: .82 + .30 * T)
        else:
            for j in range(9): q = j / 8; o = np.array([np.interp(1 - q * .52, t, P[:, k]) for k in range(3)]); g = 1 if j % 2 else -1; e = nrm((g * .8, -.25, .55)); c = o + e * .050; [b.leaf(c, nrm(nrm((g * .15, -1, .30)) + .40 * np.array((math.cos(h), 0, math.sin(h)))), nrm((math.cos(h), .2, math.sin(h))), .105 * (.62 + .48 * q), .036 * (.62 + .48 * q), -.30, .15, PETAL, 6, 2, (r.uniform(.9, 1.1), 1, 0)) for h in np.arange(5) * math.tau / 5]
        for j in range(2 if kind not in ('tulip',) else 1):
            q = r.uniform(.12, .5); o = np.array([np.interp(q, t, P[:, k]) for k in range(3)]); g = r.choice((-1, 1)); b.leaf(o, nrm((g * .8, .75, .25)), nrm((-g * .3, .4, 1)), r.uniform(.16, .26) * (1.6 if kind == 'tulip' else 1), .030 * (1.3 if kind == 'tulip' else 1), .35, .3, LANCE, 8, 1, (r.uniform(.75, .95), 0, 0))
    for i in range(16): x = r.uniform(-.42, .42); H = r.uniform(.18, .42); t = np.linspace(0, 1, 7); k = r.uniform(-.5, .5); b.strip(np.stack([x + H * k * t ** 1.6, H * t, 0 * t + r.uniform(-.15, .15)], 1), (1, 0, r.uniform(-.6, .6)), .015 * BLADE(t) + 1e-4, (r.uniform(.62, .95), 0, 0), .3, 1, lambda T, X: .7 + .45 * T)
    return b
def snowy(seed=1, n=11):
    """The bough of a fir with snow on it (the snow is what a petal is elsewhere: colour of its own)."""
    b = bough(seed, n); r = b.r; up = np.array((0, 0, 1.)); t = np.linspace(0, 1, 12); S = np.stack([.020 * np.sin(t * 5 + seed), t, .10 * np.sin(math.pi * t)], 1)
    def pad(P, w, h):
        """A soft roll of snow along P."""
        k = len(P); a = np.linspace(0, math.pi, 7); d = nrm(np.gradient(P, axis=0)); sd = nrm(np.cross(up, d)); q = np.linspace(0, 1, k); u = np.sin(math.pi * np.clip(q * .94 + .05, 0, 1)) ** .5 * (1 + .30 * np.sin(q * 17 + r.uniform(0, 6)) + .18 * np.sin(q * 41 + r.uniform(0, 6))); V = P[:, None] + sd[:, None] * (np.cos(a)[None, :, None] * (w * u)[:, None, None]) + up * (np.sin(a)[None, :, None] * (h * u)[:, None, None]); N = nrm(sd[:, None] * np.cos(a)[None, :, None] + up * np.sin(a)[None, :, None] + 1e-6); i, j = np.meshgrid(np.arange(k - 1), np.arange(6), indexing='ij'); c = (i * 7 + j).ravel(); b.add(V.reshape(-1, 3), N.reshape(-1, 3), np.vstack([np.stack([c, c + 1, c + 8], 1), np.stack([c, c + 8, c + 7], 1)]), (1.28, 1, 0))
    fine = lambda P, m: np.stack([np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(P)), P[:, k]) for k in range(3)], 1); pad(fine(S[1:], 40) + up * .022, .036, .030); r2 = np.random.RandomState(seed + 40)
    for i in range(n):
        for g in (1, -1):
            u = (i + .35 + .25 * g) / n * .90; p = np.array([np.interp(u, t, S[:, k]) for k in range(3)]); L = .385 * (math.sin(math.pi * min(1, (u * .84 + .17)) ** .80) ** .72) * .92; m = np.linspace(0, 1, 7); a = .98 - .36 * u; e = np.array((g * math.sin(a), math.cos(a), 0)); Q = p + e * (L * m)[:, None] + np.array((0, .20 * L, 0)) * (m ** 2)[:, None] - up * ((.05 + .22 * L) * m ** 2)[:, None] * .6
            if r2.uniform() < .86: q0 = r2.uniform(.02, .2); pad(fine(Q, 30)[int(30 * q0):int(30 * r2.uniform(.80, 1))] + up * .030, r2.uniform(.026, .042), r2.uniform(.020, .034))
    return b
def tufts(seed=1, n=17, l=.36):
    """Pine needles in round bunches at the ends of twigs, seen from outside the crown."""
    b = Bunch(seed); r = b.r
    for i in range(n):
        a = i * 2.399963 + r.uniform(-.3, .3); q = .68 * math.sqrt((i + .2) / n); at = np.array([q * math.cos(a), q * math.sin(a), .40 * (1 - q * q) + r.uniform(-.08, .08)]); d = nrm((math.cos(a) * (.3 + q), math.sin(a) * (.3 + q) + .25, .62)); b.rod([at - d * .26, at - d * .1, at], .012, (.45, 0, 0), 4); tone = r.uniform(.80, 1.18)
        for j in range(62): h = 1 - 1.25 * (j + .5) / 62; c = math.sqrt(1 - h * h); th = j * 2.39996; x = nrm(np.cross(d, (.2, 1, .1))); y = np.cross(d, x); e = nrm(d * (h * .9 + .25) + (x * math.cos(th) + y * math.sin(th)) * c); L = l * r.uniform(.72, 1.05); m = np.linspace(0, 1, 5); b.strip(at + e * (L * m)[:, None] - np.array((0, .10 * L, 0)) * (m ** 2)[:, None], nrm(np.cross(e, (.3, .2, 1))), .0072 * np.array([.8, 1, 1, .8, .15]), (tone * r.uniform(.85, 1.15), 0, 0), .4, 1, lambda T, X: .74 + .46 * T)
    return b
def agave(seed=1, n=15):
    """A rosette of thick pointed leaves, seen from the side: x -.6...6, y 0..1."""
    b = Bunch(seed); r = b.r
    for i in range(n):
        t = (i + .5) / n; a = i * 2.399963; o = np.array((math.cos(a), 0, math.sin(a))); rise = .35 + 1.0 * t; L = (.62 + .34 * t) * r.uniform(.92, 1.08); m = np.linspace(0, 1, 12); P = np.array((0, .02, 0)) + (o * math.cos(rise * 1.15) + np.array((0, math.sin(rise * 1.15), 0))) * (L * m)[:, None] + np.array((0, .10, 0)) * (np.sin(math.pi * m) * (1 - t))[:, None]; b.strip(P, np.cross((0, 1, 0), o), .062 * (np.sin(math.pi * np.clip(.16 + .82 * m, 0, 1)) ** .55) * (1 - .15 * t) + 1e-4, (r.uniform(.88, 1.10), 0, 0), .38, 2, lambda T, X: (.74 + .40 * T) * (1 + .30 * np.exp(-((np.abs(X) - .92) * 9) ** 2)))
    return b
def fluff(seed=1, n=150):
    """Spun sugar: a cloud of very fine threads."""
    b = Bunch(seed); r = b.r
    for i in range(26): a = i * 2.399963; q = .62 * math.sqrt((i + .3) / 26); b.bead((q * math.cos(a), q * math.sin(a), .20 * (1 - q)), r.uniform(.20, .30), (r.uniform(.92, 1.08), 0, 0), 1, 9)
    for i in range(n * 9):
        a = r.uniform(0, 6.283); q = .80 * math.sqrt(r.uniform()); p = np.array((q * math.cos(a), q * math.sin(a), .42 * (1 - q * q) + .06)); d = nrm(np.array((-math.sin(a), math.cos(a), r.uniform(-.2, .5))) * r.choice((-1, 1)) + r.normal(size=3) * .45 + np.array((math.cos(a), math.sin(a), 0)) * .35 * q); L = r.uniform(.16, .34); m = np.linspace(0, 1, 6); c = r.normal(size=3) * .10; b.strip(p + d * (L * m)[:, None] + c * (m ** 2)[:, None], nrm(np.cross(d, (.1, .2, 1))), .0052 * np.array([.3, .9, 1, .9, .7, .2]), (r.uniform(.86, 1.30), 0, 0), 0, 1)
    return b
def sunflower(seed=1):
    """One tall sunflower: x -.4...4, y 0..1.3."""
    b = Bunch(seed); r = b.r; t = np.linspace(0, 1, 12); P = np.stack([.03 * np.sin(4 * t), 1.02 * t, .02 * t], 1); b.rod(P, .017 * (1.15 - .3 * t), (.95, 0, 0), 6)
    for i, (y, g) in enumerate(((.16, 1), (.27, -1), (.40, 1), (.52, -1), (.66, 1), (.78, -1))): o = np.array([np.interp(y, t, P[:, k]) for k in range(3)]); L = (.34, .36, .33, .30, .25, .19)[i]; b.leaf(o, nrm((g * .92, .34, .22)), nrm((-g * .25, .55, 1)), L, L * .42, .55, .22, lambda u: np.sin(math.pi * np.clip(u, 0, 1) ** .62) ** .70, 10, 2, (r.uniform(.80, 1.0), 0, 0))
    d = nrm((.08, .22, 1)); flower(b, P[-1] + (0, .05, .03), d, .235, 19, .150, 0, .10, 2, 1.12); b.bead(P[-1] + np.array((0, .05, .03)) + d * .018, .098, (.80, 1, .42), .42, 11, d); return b
def vine(seed=1, strands=6):
    """Hanging green: from y = 1 down to 0, x -.5..5."""
    b = Bunch(seed); r = b.r
    for i in range(strands):
        x = -.36 + .72 * (i + r.uniform(.2, .8)) / strands; H = r.uniform(.55, .97) if i % 2 else r.uniform(.35, .75); t = np.linspace(0, 1, 14); ph = r.uniform(0, 6); P = np.stack([x + .035 * np.sin(5 * t + ph), 1.02 - H * t, .05 * np.sin(4 * t + ph * 2)], 1); b.rod(P, .006, (.6, 0, 0), 4); n = int(H * 26)
        for j in range(n): q = (j + .5) / n; o = np.array([np.interp(q, t, P[:, k]) for k in range(3)]); g = 1 if j % 2 else -1; z = r.uniform(.075, .115) * (1.05 - .45 * q); b.leaf(o, nrm((g * .85, -.62, r.uniform(.0, .5))), nrm((g * .15, .35, 1)), z, z * .40, .25, .25, OVAL, 7, 1, (r.uniform(.78, 1.18), 0, 0))
    return b
def petals(seed=1, twigs=9, per=6, size=.128):
    """Twigs in blossom (cherry), seen from outside the crown: bunches with air between them, a few young leaves."""
    b = Bunch(seed); r = b.r
    for i in range(twigs):
        a = i * 2.399963 + r.uniform(-.3, .3); q = .60 * math.sqrt((i + .25) / twigs) * r.uniform(.9, 1.1); at = np.array([q * math.cos(a), q * math.sin(a), .40 * (1 - q * q) + r.uniform(-.08, .08)]); d = nrm((math.cos(a) * (.35 + q) + r.uniform(-.4, .4), math.sin(a) * (.35 + q) + r.uniform(-.3, .3), .35 - .4 * q)); L = r.uniform(.30, .42); b.rod([at + d * L * t for t in (-.8, -.2, .4, 1)], .010, (.34, 0, 0)); side = nrm(np.cross(d, (0, 0, 1.)))
        for k in range(per):
            t = k / (per - 1); p = at + d * L * (t * 1.25 - .25) + side * r.uniform(-.095, .095) * (1.2 - .7 * t) + (0, 0, r.uniform(.02, .10)); flower(b, p, nrm((p[0] * .8 + r.uniform(-.5, .5), p[1] * .8 + .25 + r.uniform(-.5, .5), .9)), size * r.uniform(.80, 1.12), 5, .46, .15, .22, 1, r.uniform(.84, 1.14))
        for g in (1, -1): b.leaf(at + d * L * r.uniform(.2, .9), nrm(d + side * g * .9), (0, 0, 1), .17 * r.uniform(.8, 1.2), .040, .2, .2, OVAL, 7, 1, (r.uniform(.95, 1.25), 0, 0))
    return b
def show(p, dark, light, bg=(.62, .80, .92), petal=None, heart=(1, .75, .1)):
    """How it looks in the game, roughly (for the eye that judges it)."""
    s = p[..., :1]; lin = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255; a, b = lin(dark) ** 2.2, lin(light) ** 2.2; c = (a * (1 - np.clip(s * 1.25 - .12, 0, 1)) + b * np.clip(s * 1.25 - .12, 0, 1)) * (.25 + 1.5 * s)
    if petal: q = lin(petal) ** 2.2 * (.30 + 1.45 * s); h = np.array(heart) ** 2.2 * (.3 + 1.45 * s); c = c * (1 - p[..., 1:2]) + (q * (1 - p[..., 2:3]) + h * p[..., 2:3]) * p[..., 1:2]
    return np.clip(c * p[..., 3:] + np.array(bg) ** 2.2 * (1 - p[..., 3:]), 0, 1) ** (1 / 2.2)
# ---- bark: no leaves, a relief worked out for every pixel (it is laid round a trunk and turned back at its edges: it needs no seam)
def rough(W, H, cx, cy, seed=0, octaves=4):
    """Soft unrest, -.5 to .5; cx, cy: how many bumps across and up."""
    r = np.random.RandomState(seed); o = np.zeros((H, W)); amp = .5
    for k in range(octaves):
        nx, ny = max(2, int(cx * 2 ** k)), max(2, int(cy * 2 ** k)); g = r.uniform(-1, 1, (ny + 2, nx + 2)); x, y = np.linspace(0, nx, W), np.linspace(0, ny, H); i, j = x.astype(int), y.astype(int); a, b = x - i, y - j; a, b = a * a * (3 - 2 * a), (b * b * (3 - 2 * b))[:, None]; o += amp * ((g[j][:, i] * (1 - a) + g[j][:, i + 1] * a) * (1 - b) + (g[j + 1][:, i] * (1 - a) + g[j + 1][:, i + 1] * a) * b); amp *= .5
    return o
def relief(h, depth, tone):
    """Height (0 to 1) -> light, x, y, cover."""
    import cv2
    gx, gy = np.gradient(h, axis=1) * depth, -np.gradient(h, axis=0) * depth; n = 1 / np.sqrt(1 + gx * gx + gy * gy); low = cv2.GaussianBlur(h.astype('f4'), (0, 0), h.shape[1] / 28); ao = np.clip(1 + 2.2 * (h - low), .25, 1.35); lit = np.clip(.5 * tone * ao * (.62 + .50 * np.clip(-gy * n * .6 + n * .75, 0, 1.4)), 0, 1); return np.stack([lit, -gx * n * .5 + .5, -gy * n * .5 + .5, np.ones_like(h)], -1)
def bark(kind, W, H, seed=3):
    x, y = np.meshgrid(np.linspace(0, 1, W), np.linspace(0, 1, H)); q = H / W
    if kind == 'oak':
        w = rough(W, H, 3, 3 * q, seed, 3); u = x * 9 + 2.2 * w + .35 * np.sin(y * q * 9); d = np.abs((u % 1) - .5) * 2; gap = rough(W, H, 5, 9 * q, seed + 1, 3); h = np.clip(1 - np.clip((d - .52 - .5 * gap) * 3.2, 0, 1), 0, 1) * (.75 + .5 * rough(W, H, 26, 9 * q, seed + 2, 3)); cr = np.abs(((y * q * 6 + 1.7 * np.floor(u) + 1.4 * w) % 1) - .5); h *= .55 + .45 * np.clip(cr * 9, 0, 1); return relief(h, W * .030, .92 + .5 * rough(W, H, 4, 5 * q, seed + 5, 3))
    if kind == 'birch':
        r = np.random.RandomState(seed); h = .8 + .10 * rough(W, H, 5, 40 * q, seed, 3); t = 1.22 + .22 * rough(W, H, 3, 5 * q, seed + 3, 3) + .10 * rough(W, H, 4, 60 * q, seed + 4, 2)
        for i in range(int(34 * q)):
            cx, cy, a, b = r.uniform(0, 1), r.uniform(0, 1), r.uniform(.05, .30) * r.choice((.5, 1, 1.2)), r.uniform(.0025, .010) / 1.0; e = ((x - cx) / a) ** 2 + ((y - cy + .012 * np.sin(x * 9 + i)) / b * (1 + .4 * rough(W, H, 20, 8, seed + 9, 2))) ** 2 if i < 60 else ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2; m = np.clip(1.25 - e, 0, 1); t = t * (1 - .86 * m); h = h - .28 * m
        return relief(np.clip(h, 0, 1), W * .022, t)
    if kind == 'fir':
        w = rough(W, H, 4, 4 * q, seed, 3); a, b = x * 7 + 1.4 * w, y * q * 5 + 1.6 * rough(W, H, 4, 4 * q, seed + 1, 3); i = np.floor(a); f = np.abs((a % 1) - .5) * 2; g = np.abs(((b + .5 * (i % 2)) % 1) - .5) * 2; h = np.clip(1.15 - np.maximum(f, g) ** 5 * 1.2, 0, 1) * (.8 + .5 * rough(W, H, 24, 24 * q, seed + 2, 3)); return relief(h, W * .026, .95 + .45 * rough(W, H, 3, 3 * q, seed + 5, 3))
    if kind == 'palm':
        a = y * q * 5.5 + .10 * np.sin(x * math.tau) + .12 * rough(W, H, 5, 6 * q, seed, 2); f = a % 1; h = np.clip(.35 + .65 * f ** 1.6 - np.clip((f - .93) * 14, 0, 1), 0, 1) * (.86 + .5 * rough(W, H, 44, 6 * q, seed + 2, 2)); return relief(h, W * .030, .95 + .4 * rough(W, H, 4, 5 * q, seed + 5, 3))
    raise ValueError(kind)
# ---- the sheets
TALL = (-.55, 0, .55, 1.1); FACE = (.10, .30, .95)
CELLS = dict(
    broad=(512, 512, lambda W, H: broad(1).picture(W, H, (-1.12, -1.17, 1.12, 1.07), 4)),
    clump=(512, 512, lambda W, H: broad(12, 58, 6, .165, .064, spread=.84, long=.22).picture(W, H, (-1.12, -1.15, 1.12, 1.09), 4)),
    birch=(384, 384, lambda W, H: broad(5, 40, 8, .165, .058, spread=.74, long=.28, droop=.30).picture(W, H, (-1.10, -1.20, 1.10, 1.00), 4)),
    willow=(384, 384, lambda W, H: broad(4, 24, 9, .26, .046, prof=LANCE, spread=.60, long=.40, droop=.42).picture(W, H, (-1.12, -1.22, 1.12, 1.02), 4)),
    fir=(320, 640, lambda W, H: bough(1).picture(W, H, (-.41, -.02, .41, 1.12), 4, FACE)),
    palm=(320, 768, lambda W, H: frond(1).picture(W, H, (-.40, -.01, .40, 1.13), 4, FACE)),
    fern=(256, 448, lambda W, H: fern(1).picture(W, H, (-.38, -.01, .38, 1.04), 4, FACE)),
    banana=(320, 640, lambda W, H: banana(1).picture(W, H, (-.27, -.01, .27, 1.09), 4, FACE)),
    vine=(256, 512, lambda W, H: vine(1).picture(W, H, (-.50, .02, .50, 1.03), 4)),
    petals=(384, 384, lambda W, H: petals(1).picture(W, H, (-1.02, -1.02, 1.02, 1.02), 4, flora=True, gain=1.1)),
    grass0=(320, 320, lambda W, H: tuft(1).picture(W, H, TALL, 5, gain=1.12)), grass1=(320, 256, lambda W, H: tuft(2, 64, (.36, .74), .0155, .3, .44).picture(W, H, (-.55, 0, .55, .88), 5, gain=1.12)),
    grass2=(320, 320, lambda W, H: tuft(3, 42, (.6, 1.0), .012, ears=9).picture(W, H, TALL, 5, gain=1.12)), grass3=(320, 320, lambda W, H: tuft(4, 78, (.5, 1.0), .0125, .25, .44).picture(W, H, TALL, 5, gain=1.12)),
    **{k: (240, 240, lambda W, H, k=k: plant(k).picture(W, H, TALL, 5, flora=True, gain=1.15)) for k in ('daisy', 'poppy', 'bell', 'butter', 'corn', 'clover', 'spike', 'tulip')},
    firsnow=(320, 640, lambda W, H: snowy(1).picture(W, H, (-.41, -.02, .41, 1.12), 4, FACE, flora=True, gain=1.12)),
    clumpsnow=(448, 448, lambda W, H: broad(12, 58, 6, .165, .064, spread=.84, long=.22).picture(W, H, (-1.12, -1.15, 1.12, 1.09), 4)),
    big=(512, 512, lambda W, H: broad(6, 12, 6, .44, .205, prof=lambda t: np.sin(math.pi * np.clip(t, 0, 1) ** .72) ** .70, spread=.58, long=.36, droop=.26, fold=.24).picture(W, H, (-1.14, -1.20, 1.14, 1.08), 4)),
    tufts=(448, 448, lambda W, H: tufts(1).picture(W, H, (-1.08, -1.00, 1.08, 1.16), 4)),
    agave=(384, 320, lambda W, H: agave(1).picture(W, H, (-.66, 0, .66, 1.10), 4)),
    fluff=(384, 384, lambda W, H: fluff(1).picture(W, H, (-1.04, -1.04, 1.04, 1.04), 4, reach=.18, gain=1.05)),
    sun=(240, 384, lambda W, H: sunflower(1).picture(W, H, (-.40, 0, .40, 1.28), 5, flora=True, gain=1.15)),
    **{'bark_' + k: (128, 384, lambda W, H, k=k: bark(k, W, H)) for k in ('oak', 'birch', 'fir', 'palm')},
    plain=(16, 16, lambda W, H: np.tile((.5, .5, .5, 1.0), (H, W, 1))))
SHEETS = dict(
    mill=('broad', 'clump', 'fir', 'fern', 'birch', 'petals', 'bark_oak', 'bark_birch', 'bark_fir', 'plain', 'grass0', 'grass2', 'grass3', 'grass1', 'daisy', 'poppy', 'bell', 'butter', 'corn', 'clover', 'spike', 'tulip', 'sun', 'vine'),
    jungle=('big', 'broad', 'clump', 'palm', 'fern', 'banana', 'vine', 'petals', 'bark_oak', 'bark_palm', 'grass0', 'grass1', 'grass3', 'butter', 'corn', 'bell', 'daisy', 'plain'),
    beach=('palm', 'broad', 'clump', 'tufts', 'agave', 'banana', 'petals', 'bark_palm', 'bark_oak', 'bark_fir', 'grass0', 'grass1', 'grass2', 'grass3', 'daisy', 'butter', 'poppy', 'clover', 'plain'),
    snow=('firsnow', 'fir', 'clumpsnow', 'birch', 'bark_fir', 'bark_birch', 'grass0', 'grass2', 'bell', 'daisy', 'plain'),
    canyon=('birch', 'broad', 'clump', 'tufts', 'agave', 'palm', 'petals', 'bark_oak', 'bark_palm', 'bark_fir', 'grass0', 'grass2', 'grass3', 'grass1', 'daisy', 'poppy', 'butter', 'plain'),
    sweet=('fluff', 'petals', 'broad', 'clump', 'bark_birch', 'bark_oak', 'grass0', 'grass1', 'grass3', 'daisy', 'tulip', 'corn', 'clover', 'butter', 'poppy', 'plain'),
    island=('broad', 'clump', 'fir', 'palm', 'petals', 'fern', 'vine', 'bark_oak', 'bark_palm', 'bark_fir', 'plain', 'grass0', 'grass1', 'grass2', 'grass3', 'daisy', 'poppy', 'bell', 'butter', 'clover', 'corn', 'tulip'),
    meadow=('broad', 'clump', 'petals', 'birch', 'bark_oak', 'bark_birch', 'plain', 'grass0', 'grass1', 'grass2', 'grass3', 'daisy', 'poppy', 'bell', 'butter', 'clover', 'corn'),
    city=('broad', 'clump', 'palm', 'petals', 'bark_oak', 'bark_palm', 'grass0', 'grass1', 'spike', 'daisy', 'tulip', 'butter', 'plain'))
WIDE, GAP = 2048, 8
def pack(names, W, H):
    """Best place for every picture, the large ones first (free rectangles that may overlap); None: too much for W x H."""
    spots = [(0, 0, W, H)]; out = {}
    for n in names:
        w, h = CELLS[n][0] + GAP, CELLS[n][1] + GAP; ok = [(min(a - w, b - h), y, x) for x, y, a, b in spots if a >= w and b >= h]
        if not ok: return None
        _, y, x = min(ok); out[n] = (x + GAP // 2, y + GAP // 2, w - GAP, h - GAP); new = []
        for X, Y, a, b in spots:
            if x >= X + a or x + w <= X or y >= Y + b or y + h <= Y: new.append((X, Y, a, b)); continue
            new += [q for q in ((X, Y, x - X, b), (x + w, Y, X + a - x - w, b), (X, Y, a, y - Y), (X, y + h, a, Y + b - y - h)) if q[2] > 8 and q[3] > 8]
        spots = [q for i, q in enumerate(new) if not any(j != i and p[0] <= q[0] and p[1] <= q[1] and p[0] + p[2] >= q[0] + q[2] and p[1] + p[3] >= q[1] + q[3] and (p != q or j < i) for j, p in enumerate(new))]
    return out
def layout(sheet):
    """Where the pictures lie: {name: (x, y, w, h)} in pixels, and the size of the sheet."""
    best = None
    for H in range(512, 2049, 64):
        for key in (lambda n: (-CELLS[n][1], -CELLS[n][0], n), lambda n: (-CELLS[n][0] * CELLS[n][1], n), lambda n: (-max(CELLS[n][:2]), -min(CELLS[n][:2]), n)):
            best = pack(sorted(SHEETS[sheet], key=key), WIDE, H)
            if best: return best, (WIDE, H)
    raise SystemExit(f'sheet {sheet}: too much')
def uv(sheet):
    """{name: (u0, v0, u1, v1)}: v0 = the upper edge of the picture."""
    L, (W, H) = layout(sheet); return {n: ((x + 1) / W, (y + 1) / H, (x + w - 1) / W, (y + h - 1) / H) for n, (x, y, w, h) in L.items()}
def cell(name):
    import hashlib, inspect
    W, H, f = CELLS[name]; src = open(os.path.abspath(__file__)).read(); code = src[src.index('class Bunch'):src.index('# ---- bark')] if not name.startswith('bark') else src[src.index('# ---- bark'):src.index('# ---- the sheets')]; line = inspect.getsource(f); key = hashlib.md5((name + str((W, H)) + code + line).encode()).hexdigest()[:10]; os.makedirs(STORE, exist_ok=True); p = f'{STORE}/{name}-{key}.npy'
    if not os.path.exists(p): t = time.time(); a = np.asarray(f(W, H), 'f4'); np.save(p, a); print(f'  {name}: {W} x {H}, light {(a[..., 0] * a[..., 3]).sum() / a[..., 3].sum():.2f}, cover {a[..., 3].mean():.2f}, {time.time() - t:.0f} s', flush=True)
    return np.load(p)
def grown(a, n=10):
    """Colours run on beyond the edges of what is covered: no dark rims."""
    import cv2
    w = a[..., 3:].astype('f4'); c = (a[..., :3] * w).astype('f4'); out = np.where(w > .02, a[..., :3], 0).astype('f4'); have = (w > .02).astype('f4')
    for k in range(n): r = 1.5 * 1.5 ** k; b, m = cv2.GaussianBlur(c, (0, 0), r), cv2.GaussianBlur(w, (0, 0), r); m = m[..., None] if m.ndim == 2 else m; new = b / np.maximum(m, 1e-6); fill = (have < .5) & (m > 1e-3); out = np.where(fill, new, out); have = np.where(fill, 1, have)
    return np.concatenate([out, a[..., 3:]], -1)
def sheet(name, out=OUT):
    import cv2
    L, (W, H) = layout(name); A = np.zeros((H, W, 4), 'f4'); A[..., :3] = .5
    for n, (x, y, w, h) in L.items():
        a = grown(cell(n)); g = GAP // 2; pad = cv2.copyMakeBorder(a, g, g, g, g, cv2.BORDER_REPLICATE)
        if n not in ('plain',) and not n.startswith('bark'): pad[:g, :, 3] = pad[:, :g, 3] = pad[:, -g:, 3] = 0; pad[-g:, :, 3] = pad[-g:, :, 3] if a[-1, :, 3].max() > .2 and n not in ('broad', 'clump') else 0
        A[y - g:y + h + g, x - g:x + w + g] = pad[:, :]
    P = np.vstack([A[..., :3], np.repeat(A[..., 3:], 3, 2)]); p = f'{out}/leaf-{name}.webp'; os.makedirs(out, exist_ok=True); cv2.imwrite(p, np.round(np.clip(P, 0, 1) * 255).astype('u1')[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90]); print(f'{name}: {os.path.getsize(p) // 1024} KB', flush=True); return A
FLORA = ('petals', 'firsnow', 'sun', 'daisy', 'poppy', 'bell', 'butter', 'corn', 'clover', 'spike', 'tulip')          # red = light, green = petal, blue = heart
def lifted(name, out=OUT, sizes=6):
    """For the game (foliage.ts, fuse): size of the sheet and [x, y, w, h, factors ...] of every picture: thin leaves would vanish from far away."""
    import cv2
    p = f'{out}/leaf-{name}.webp'
    if not os.path.exists(p): sheet(name, out)
    L, (W, H) = layout(name); a = cv2.imread(p)[H:, :, 1].astype('f4') / 255; R = {n: [x, y, w, h] for n, (x, y, w, h) in L.items()}; want = {n: float((a[y:y + h, x:x + w] > .5).mean()) for n, (x, y, w, h) in L.items()}
    for k in range(1, sizes):
        b = a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2).mean((1, 3)); o = b.copy()
        for n, (x, y, w, h) in L.items():
            q = b[y >> k:max((y + h) >> k, (y >> k) + 1), x >> k:max((x + w) >> k, (x >> k) + 1)]; f = 1.0
            if want[n] < .98: v = np.sort(q.ravel())[::-1]; t = v[min(len(v) - 1, int(want[n] * len(v)))]; f = float(np.clip(.5 / max(t, .05), 1.0, 2.6))
            R[n].append(round(f, 3)); X, Y = slice((x - 4) >> k, (x + w + 4) >> k), slice((y - 4) >> k, (y + h + 4) >> k); o[Y, X] = np.minimum(1, b[Y, X] * f)
        a = o
    return dict(name=name, w=W, h=H, cells=list(R.values()))
if __name__ == '__main__': [sheet(n) for n in (sys.argv[1:] or SHEETS)]
