"""Circuits for the kart races (5.0): python3 tools/lands/circuit.py beach [--out folder]   ->  game/assets/race/<id>.bin and pictures.
Axes as in the game: x right, y up, z towards who looks at the map from below; lengths in units (a car is 1.6 long).
A circuit is a closed line with a road on it. The land goes along with the road, everything stands in finished light (rays.c): the ground as
one picture from above, the road as a picture unrolled along the line, single things per point; what stands there many times gets how much of
the sun and of the sky reaches it. game/src/course-data.ts reads the file, course3d.ts draws it, kart.ts drives on it."""
from land import *
from carkit import *
import carkit as KIT
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
import cv2
OUT = os.path.join(HERE, '../../game/assets/race')
UPV = V3((0, 1, 0))
def S_(a, b, x): return step(a, b, x)                    # 0 at a, 1 at b
def noise(x, z, f, seed=0):
    """Smooth unrest from 0 to 1, about 1 / f wide."""
    r = np.random.RandomState(seed); q = np.zeros(np.shape(x))
    for i in range(3): a, b, c = r.uniform(0, 6.28, 3); k = f * (1, 2.1, 4.3)[i] * 6.28; t = r.uniform(0, 3.14); u, v = x * math.cos(t) + z * math.sin(t), z * math.cos(t) - x * math.sin(t); q = q + (.5, .3, .2)[i] * np.sin(u * k + a + 1.7 * np.sin(v * k * .63 + b)) * np.sin(v * k * .83 + c + 1.3 * np.sin(u * k * .55 + a))
    return np.clip(.5 + .62 * q, 0, 1)
class Track:
    """The line: points (x, z, height, half width). Everything per sample, `ds` apart."""
    def __init__(s, pts, ds=.5, soft=2.2, bank=2.4, most=.20):
        P = np.array([(*p, 3.0)[:4] if len(p) == 3 else p[:4] for p in pts], float); Q = np.vstack([P, P[:1]]); u = np.r_[0, np.cumsum(np.hypot(*np.diff(Q[:, :2], axis=0).T) ** .75)]; f = CubicSpline(u, Q, bc_type='periodic'); q = f(np.linspace(0, u[-1], 8001))[:-1]
        for _ in range(3):                               # the same distance everywhere, then smooth
            c = np.vstack([q, q[:1]]); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c[:, :3], axis=0), axis=1))]; n = int(round(l[-1] / ds)); e = np.linspace(0, l[-1], n + 1)[:-1]; q = np.stack([np.interp(e, l, c[:, k]) for k in range(4)], 1); q = np.stack([gaussian_filter1d(q[:, k], (soft, soft, soft * 1.6, 3)[k] / ds, mode='wrap') for k in range(4)], 1) if _ < 2 else q
        c = np.vstack([q, q[:1]]); s.L = float(np.linalg.norm(np.diff(c[:, :3], axis=0), axis=1).sum()); s.n, s.ds = len(q), s.L / len(q); s.p = np.stack([q[:, 0], q[:, 2], q[:, 1]], 1); s.hw = q[:, 3]; s.at = u[:-1]; s.free = False
        s.frames(bank, most); n = s.n; s.on = np.ones(n); s.kind = np.zeros(n); s.left, s.right = np.full(n, 3.2), np.full(n, 3.2); s.tree = None; s.knots = [int(np.argmin(np.hypot(s.p[:, 0] - a, s.p[:, 2] - b))) * s.ds for a, b in P[:, :2]]
    def frames(s, bank, most):
        T = nrm(np.roll(s.p, -1, 0) - np.roll(s.p, 1, 0)); R = nrm(np.cross(T, UPV)); N = np.cross(R, T); h = np.unwrap(np.arctan2(T[:, 0], -T[:, 2])); k = (np.roll(h, -1) - np.roll(h, 1)); k = (k + np.pi) % (2 * np.pi) - np.pi; s.k = gaussian_filter1d(k / (2 * s.ds), 2.0 / s.ds, mode='wrap'); s.bank = gaussian_filter1d(np.clip(s.k * bank, -most, most), 3.0 / s.ds, mode='wrap')
        c, d = np.cos(s.bank)[:, None], np.sin(s.bank)[:, None]; s.T, s.R, s.N = T, R * c - N * d, N * c + R * d
    def loop(s, a, r=6.2, shift=8.2, blend=24.0):
        """A looping at a: tight above, wide below; the road comes out beside where it went in (shift > 0: to the right). Before `on`, `kind` … are set."""
        i0, ds = s.i(a), s.ds; T0 = nrm(s.T[i0] * (1, 0, 1)); R0 = nrm(np.cross(T0, UPV)); th = np.linspace(0, math.tau, 2001); rho = r * (1.28 + .62 * np.cos(th)); d = th[1]; cum = lambda f: np.r_[0, np.cumsum((f[1:] + f[:-1]) / 2 * d)]
        X, Y, l = cum(np.cos(th) * rho), cum(np.sin(th) * rho), cum(rho); m = int(l[-1] / ds); q = np.linspace(0, l[-1], m + 1)[1:-1]; t = np.interp(q, l, th); X_, Y_ = np.interp(q, l, X), np.interp(q, l, Y); i1 = i0 + int(round(X[-1] / ds)); n = s.n; U = np.tile(UPV, (n, 1)) if not hasattr(s, 'up') else s.up
        idx = np.arange(n); away = idx * ds; side = np.where(idx <= i0, -.5 * S_(blend, 0, (i0 - idx) * ds), np.where(idx >= i1, .5 * S_(blend, 0, (idx - i1) * ds), 0)); base = s.p + R0 * (side * shift)[:, None]; rise = s.p[i1 % n, 1] - s.p[i0, 1]
        lp = s.p[i0] + T0 * X_[:, None] + UPV * (Y_ + rise * t / math.tau)[:, None] + R0 * (shift * (S_(0, 1, t / math.tau) - .5))[:, None]; lu = UPV * np.cos(t)[:, None] - T0 * np.sin(t)[:, None]
        P = np.vstack([base[:i0 + 1], lp, base[i1:]]); U = np.vstack([U[:i0 + 1], lu, U[i1:]]); hw = np.r_[s.hw[:i0 + 1], np.interp(t, [0, math.tau], [s.hw[i0], s.hw[i1 % n]]), s.hw[i1:]]; old = np.r_[np.arange(i0 + 1), np.full(len(lp), np.nan), np.arange(i1, n)]; lo = np.r_[np.zeros(i0 + 1), np.ones(len(lp)), np.zeros(n - i1)]
        for k in range(2):                               # the same distance everywhere, soft where it bends
            c = np.vstack([P, P[:1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]; N_ = int(round(L[-1] / ds)); e = np.linspace(0, L[-1], N_ + 1)[:-1]; ip = lambda A: np.stack([np.interp(e, L, np.r_[A[:, j], A[0, j]]) for j in range(A.shape[1])], 1); one = lambda A: np.interp(e, L, np.r_[A, A[0]])
            if k == 0: L0, all0 = L[:-1], L[-1]
            P, U, hw, lo = ip(P), ip(U), one(hw), one(lo); P = gaussian_filter1d(P, 1.1 / ds, axis=0, mode='wrap'); U = nrm(gaussian_filter1d(U, 1.6 / ds, axis=0, mode='wrap'))
        ok_ = ~np.isnan(old); at = [float(np.interp(k_ / ds, old[ok_], L0[ok_])) for k_ in s.knots]; air = np.r_[s.air[:i0 + 1], np.ones(len(lp)), s.air[i1:]] if hasattr(s, 'air') else None
        s.p, s.up, s.hw = P, U, hw; c = np.vstack([P, P[:1]]); s.L = float(np.linalg.norm(np.diff(c, axis=0), axis=1).sum()); s.n, s.ds = len(P), s.L / len(P); s.air = lo if air is None else np.interp(np.arange(s.n) / s.n * all0, L0, air); s.knots = [k_ * s.L / all0 for k_ in at]; s.free = True; s.del_(); s.around(); n = s.n; s.on = np.ones(n); s.kind = np.zeros(n); s.left, s.right = np.full(n, 3.2), np.full(n, 3.2); return s
    def del_(s): s.tree = None
    def roll(s, a, b, turns=1):
        """The road turns round its own middle between a and b (turns: how often; > 0: to the right)."""
        n, ds = s.n, s.ds; U = np.tile(UPV, (n, 1)) if not hasattr(s, 'up') else s.up.copy(); x = ((np.arange(n) * ds - a) % s.L); l = (b - a) % s.L; t = np.where(x <= l, x / l, 0); w = turns * math.tau * (t - np.sin(math.tau * t) / math.tau * .55); T = nrm(np.roll(s.p, -1, 0) - np.roll(s.p, 1, 0)); R = nrm(np.cross(T, U)); N = np.cross(R, T)
        s.up = nrm(N * np.cos(w)[:, None] + R * np.sin(w)[:, None]); s.air = np.maximum(getattr(s, 'air', np.zeros(n)), (x <= l) * 1.0); s.free = True; s.around(); return s
    def around(s, bank=2.4, most=.20):
        """Frames of a road that may stand on its head: s.up says where its upper side is."""
        T = nrm(np.roll(s.p, -1, 0) - np.roll(s.p, 1, 0)); R = nrm(np.cross(T, s.up)); N = np.cross(R, T); k = ((np.roll(T, -1, 0) - np.roll(T, 1, 0)) * R).sum(1) / (2 * s.ds); s.k = gaussian_filter1d(k, 2.0 / s.ds, mode='wrap'); s.bank = gaussian_filter1d(np.clip(s.k * bank, -most, most), 3.0 / s.ds, mode='wrap'); c, d = np.cos(s.bank)[:, None], np.sin(s.bank)[:, None]; s.T, s.R, s.N = T, R * c - N * d, N * c + R * d
    def i(s, a): return int(round(a / s.ds)) % s.n
    def span(s, a, b, soft=0):
        """1 between a and b (along the line, it may go over the start), soft at both ends."""
        x = (np.arange(s.n) * s.ds - a) % s.L; l = (b - a) % s.L; o = np.where(x <= l, 1.0, 0); d = np.minimum(np.where(x <= l, 0, x - l), np.where(x <= l, 0, s.L - x)); return np.maximum(o, 1 - S_(0, soft, d)) if soft else o
    def pose(s, a, u=0, h=0):
        """Place, and a frame (right, up, against the way: x, y, z of a thing that looks at who comes)."""
        f = (a / s.ds) % s.n; i = int(f); j = (i + 1) % s.n; t = f - i; m = lambda A: A[i] * (1 - t) + A[j] * t; T, R = nrm(m(s.T)), nrm(m(s.R)); N = nrm(np.cross(R, T)); return m(s.p) + R * u + N * h, np.stack([R, N, -T], 1)
    trees = property(lambda s: s.__dict__.setdefault('trees_', {}))
    def near(s, x, z, ground=True):
        """For points on the map: distance beside the middle (right > 0), sample (float), of the road that lies on the ground."""
        key = (ground, s.n, float(s.on.sum()), float(s.p[:, 0].sum()), float(s.p[:, 1].sum()))
        if key not in s.trees: ok = np.where(s.on > .02)[0] if ground and (s.on > .02).any() else np.arange(s.n); s.trees[key] = ok, cKDTree(s.p[ok][:, [0, 2]])
        ok, t = s.trees[key]; q = np.stack([np.ravel(x), np.ravel(z)], 1); _, i = t.query(q); i = ok[i]; d = q - s.p[i][:, [0, 2]]; T2 = nrm(s.T[i][:, [0, 2]]); a = (d * T2).sum(1); u = d[:, 0] * -T2[:, 1] + d[:, 1] * T2[:, 0]; return u.reshape(np.shape(x)), ((i + a / s.ds) % s.n).reshape(np.shape(x))
    def lin_(s, A, f): i = np.floor(f).astype(int) % s.n; j = (i + 1) % s.n; t = f - np.floor(f); t = t[..., None] if A.ndim > 1 else t; return A[i] * (1 - t) + A[j] * t
def plain(car, soft=3000, hard=1e9, h=.016):
    """A model of the kit as one mesh (for things that stand in a land)."""
    S = [shell_mesh(q, h) for q in car.shells]; tot = sum(len(a[2]) * q['share'] for a, q in zip(S, car.shells)) or 1; S = [fewer(a, max(40, int(soft * len(a[2]) * q['share'] / tot))) for a, q in zip(S, car.shells)]; P = [(v, n, t, np.tile(lin(c), (len(v), 1)), np.full(len(v), m)) for v, n, t, c, m, l in car.parts]
    for g in car.signs:
        q_ = car.shells[g['on']]; sv, _, st = S[g['on']][:3]; R_ = Rays(sv, st); v_, t_ = finer(g['v'], g['t'], g['e'] * 2); z = g['F'][:, 2]; w = v_ @ g['F'].T + g['p'] + z * g['reach']; d = R_.thick(w, np.tile(z, (len(w), 1)), 0, 2 * g['reach']); hit = d < 1.98 * g['reach']; w = w - z * d[:, None]; n_ = nrm(np.stack([ev(q_['ops'], q_['P'], w + x) - ev(q_['ops'], q_['P'], w - x) for x in np.eye(3) * .004], 1)); w = w + n_ * g['lift'] * 2; t_ = t_[hit[t_].all(1)]; P.append((w, n_, oriented(w, n_, t_), np.tile(lin(g['c']), (len(w), 1)), np.full(len(w), g['m'])))
    v, n, t, c, m = stick(S + P)
    if hard < len(t): v, n, t, c, m = fewer((v, n, t, c, m), int(hard), .02, .25)
    return dict(v=v, n=n, c=c, t=t, m=m)
def few(m, most):
    """A clay model with fewer triangles."""
    if len(m['t']) <= most: return m
    att = np.hstack([m['n'] * .035, srgb(m['c']) * .12, (m['m'] == 2)[:, None] * .2]); o, t, _ = simplify(m['v'], m['t'], att, most); return dict(v=m['v'][o], n=m['n'][o], c=m['c'][o], m=m['m'][o], t=t)
def lamp_m(m): return np.where(m == LAMP, 2, np.where(np.isin(m, (PAINT, CHROME, WEAVE)), 1, 0))      # stuff of the kit -> clay, glossy, light
LIES = ('tyres', 'logs', 'log', 'cart', 'fence', 'wafer')          # what lies along a slope
class Course:
    """name: for the file; light: a Light (one for this circuit); box: (x0, z0, x1, z1) of the map; sea: height of the water or None."""
    def __init__(s, id, track, light, box, sea=None, fog=(150, 1.5), seed=5): s.id, s.t, s.light, s.box, s.sea, s.fog = id, track, light, box, sea, fog; s.props, s.copies, s.solids = {}, [], []; s.pads, s.soles, s.solid_auto = [], {}, []; s.things = Racer('things'); s.rnd = np.random.RandomState(seed); s.info = {}; s.taken = []; s.halos = []; s.lamps = []; s.share = .20; s.void = False      # void: no land at all, the road hangs in the sky
    # ---- the land
    skirt, rim = (2.6, 1.7), False      # how the land comes down beside the road; rim: flat as far as the kart can go
    def natural(s, x, z): return np.zeros(np.shape(x))
    def height(s, x, z, road=True):
        if s.void: return np.full(np.shape(x), -90.0)
        x, z = np.asarray(x, float), np.asarray(z, float); h = s.natural(x, z); T = s.t; u, f = T.near(x, z); g = np.floor(f).astype(int) % T.n; hw = T.lin_(T.hw, f); y = T.lin_(T.p, f)[..., 1]; r = T.lin_(T.R, f)[..., 1]; on = T.lin_(T.on, f); e = np.abs(u) - hw; edge = y + r * np.clip(u, -hw - .5, hw + .5); wide = s.skirt[0] + s.skirt[1] * np.abs(h - edge); vg = np.where(u < 0, T.lin_(T.left, f), T.lin_(T.right, f)); e0 = np.maximum(1.0, vg if s.rim else 1.0 + vg - 3.6); w = (1 - S_(e0, e0 + wide, e)) * S_(.25, .75, on); k = S_(.3, .0, e) * (.13 if road else 0) + .03
        h = h * (1 - w) + (edge - k) * w
        if s.rim: h = np.where((e < .4) & (on > .02), np.minimum(h, edge - k), h)      # no rock comes up through the road
        return s.level_(x, z, h, e)
    def level_(s, x, z, h, e):
        """Terraces: the land is level under what stands there (see solid), never on the road."""
        if not s.pads: return h
        sh = np.shape(h); x, z, h, e = (np.ravel(a) for a in (x, z, h, e)); W, L, D = np.zeros(len(h)), np.zeros(len(h)), np.zeros(len(h))
        for px, pz, X, Z, hx, hz, lv, soft in s.pads:
            r = math.hypot(hx, hz) + soft; i = np.where((np.abs(x - px) < r) & (np.abs(z - pz) < r))[0]
            if not len(i): continue
            dx, dz = x[i] - px, z[i] - pz; a, b = np.abs(dx * X[0] + dz * X[1]) - hx, np.abs(dx * Z[0] + dz * Z[1]) - hz; w = 1 - S_(0, soft, np.hypot(np.maximum(a, 0), np.maximum(b, 0))); W[i] = np.maximum(W[i], w); w = w ** 4; L[i] += w * lv; D[i] += w
        k = W * S_(.5, 1.6, e); return (h * (1 - k) + np.where(D > 0, L / np.maximum(D, 1e-9), h) * k).reshape(sh)
    def gr(s, x, z): return float(s.height(np.array([x]), np.array([z]))[0])
    def feet(s, r, q):
        """Where a single thing touches the ground: (x0, x1, z0, z1) in its own axes; and how far its feet end above -1."""
        if id(r) not in s.soles:
            m = plain(r) if isinstance(r, Car) else r if isinstance(r, dict) else r.mesh(h=.08); v = np.asarray(m['v'], float); f = v[v[:, 1] < np.percentile(v[:, 1], .2) + .10]; s.soles[id(r)] = (f[:, 0].min(), f[:, 0].max(), f[:, 2].min(), f[:, 2].max(), max(0., float(v[:, 1].min()) + 1.0), r)
        return [c * q for c in s.soles[id(r)][:5]]
    def settle(s):
        """The land may have changed under what was put there before."""
        for A in (s.copies, [k for k in s.solid_auto]):
            A = [k for k in A if k.get('ground') is not None]
            if not A: continue
            g = s.height(np.array([k['p'][0] for k in A]), np.array([k['p'][2] for k in A]))
            for k, h in zip(A, g):
                if abs(h - k['ground']) > .02: k['p'][1] += h - k['ground']; k['ground'] = h
    def colour(s, x, z, h, slope, e, f): return np.tile(lin('#7CC65A'), (*np.shape(x), 1)), np.zeros(np.shape(x)), np.ones(np.shape(x))
    # ---- what stands in it
    def prop(s, name, toy, tris=(500, 160), **k):
        r = toy() if callable(toy) else toy; r = dict(plain(r), m=None) if isinstance(r, Car) else r
        if isinstance(r, dict) and r.get('m') is None: q = plain(toy() if callable(toy) else toy); r = dict(q, m=lamp_m(q['m']))
        s.props[name] = Prop(name, r, tris=tris, height=s.light.height, **k); return s.props[name]
    def green(s, sheet, grass=('grass1', 'grass0', 'grass3', 'grass2'), flowers=(('daisy', '#FFFFFF'), ('butter', '#FFD21E'), ('clover', '#F08CC0'), ('corn', '#4A78F0'), ('poppy', '#F0303A'), ('bell', '#7A8CF8')), many=8.0, size=.62):
        """This land has a sheet of leaves (leaves.py): grass and flowers grow where `meadow` says so, `plant` puts trees of real leaves into it."""
        s.sheet, s.turf = sheet, dict(grass=grass, flowers=flowers, many=many, size=size); s.bare = []
    def plant(s, name, make, **k):
        from t_foliage import Plant
        s.props[name] = Plant(name, s.sheet, make, height=s.light.height, **k); return s.props[name]
    def meadow(s, x, z, h, slope, e, kind):
        """How much grass grows, how high it is, how many flowers, which of them (each 0 to 1). kind: what `colour` calls green."""
        return kind * S_(1.1, .7, slope), .35 + .3 * noise(x, z, 1 / 9, 77), .05 * np.ones(np.shape(x)), noise(x, z, 1 / 14, 78)
    def ridge(s, far, foot, high, c, haze=.7, seed=0, rough=1.0, trees=1.0):
        """Hills at the end of the world, all round: the farthest first. c: their colour in the sun; haze: how much air lies over them."""
        s.info.setdefault('ridges', []).append([far, foot, high, rough, round(.13 + .217 * seed, 3), *r5(np.sqrt(hexlin(c))), haze, trees])
    def hang(s, names, n, ok, q=(.8, 1.6), steep=1.15, seed=6, off=.10, down=.94):
        """Green that hangs down where the land is steep, or from its edges: ok(x, z, h, e) as in scatter."""
        r = np.random.RandomState(seed); done = tries = 0; a = s.box
        while done < n and tries < 60:
            tries += 1; x, z = r.uniform(a[0], a[2], 1500), r.uniform(a[1], a[3], 1500); h = s.height(x, z); gx, gz = (s.height(x + .3, z) - s.height(x - .3, z)) / .6, (s.height(x, z + .3) - s.height(x, z - .3)) / .6; u, f = s.t.near(x, z, False); e = np.abs(u) - s.t.lin_(s.t.hw, f); p = ok(x, z, h, e) * (np.hypot(gx, gz) > steep) * (e > .9)
            for i in np.where(r.uniform(size=1500) < p)[0]:
                if done >= n: break
                w = r.uniform(*q); d = np.array((-gx[i], -gz[i])) / math.hypot(gx[i], gz[i]); s.put(names[r.randint(len(names))], x[i] + d[0] * off * w, z[i] + d[1] * off * w, w, math.degrees(math.atan2(d[0], d[1])), y=float(h[i]) - 2 * w * down, sink=0); done += 1
        return done
    def dress(s, on, names, n, size=(.3, .6), up=.62, seed=3, low=-.2, deep=.10):
        """Green on single things themselves (a gate of rock, a ruin): plants stand where their skin looks up. on: entries of s.solids; low: only above this height of the model."""
        r_ = np.random.RandomState(seed)
        for r, p, q, R in on:
            m = plain(r) if isinstance(r, Car) else r if isinstance(r, dict) else r.mesh(h=.05); v, t = np.asarray(m['v'], float), np.asarray(m['t']); w = v @ np.asarray(R, float).T * q + p; e = np.cross(w[t[:, 1]] - w[t[:, 0]], w[t[:, 2]] - w[t[:, 0]]); a = np.linalg.norm(e, axis=1); ny = np.abs(e[:, 1]) / np.maximum(a, 1e-9); ok = (e[:, 1] > 0) & (ny > up) & (v[t].mean(1)[:, 1] > low) & (a > 0)
            if not ok.any(): continue
            P, W = w[t[ok]], a[ok] / a[ok].sum(); had = []
            for i in r_.choice(len(P), n * 6, p=W):
                u, f = sorted(r_.uniform(size=2)); o = P[i][0] * u + P[i][1] * (f - u) + P[i][2] * (1 - f); z = r_.uniform(*size)
                if any((o[0] - b[0]) ** 2 + (o[2] - b[2]) ** 2 < (.45 * (z + b[3])) ** 2 for b in had): continue
                had.append((*o, z)); s.put(names[r_.randint(len(names))], o[0], o[2], z, y=float(o[1]) - deep * z, sink=0)
                if len(had) >= n: break
    def beams(s, n=26, near=(1.5, 15), long=(9, 15), wide=(.5, 1.4), strong=(.10, .24), seed=4):
        """Rays of the sun that stand between the trees beside the road (after the trees have been put)."""
        r = np.random.RandomState(seed); T = [k for k in s.copies if s.props[k['name']].move == 'tree' and s.props[k['name']].top * k['q'] + k['q'] > 2.2]
        if not T: return
        P = np.array([k['p'] for k in T]); u, f = s.t.near(P[:, 0], P[:, 2], False); e = np.abs(u) - s.t.lin_(s.t.hw, f); ok = np.where((e > near[0]) & (e < near[1]))[0]; out = []
        for i in r.permutation(ok):
            if len(out) >= n: break
            a = r.uniform(0, 6.28); x, z = P[i, 0] + 1.6 * math.cos(a), P[i, 2] + 1.6 * math.sin(a)
            if any((x - b[0]) ** 2 + (z - b[2]) ** 2 < 49 for b in out): continue
            out.append([round(float(v), 3) for v in (x, s.gr(x, z) - .1, z, r.uniform(*long), r.uniform(*wide), r.uniform(*strong))])
        s.info['beams'] = out; print('  rays of the sun:', len(out))
    def free(s, x, z, r, road=.6):
        """Nothing else there, not on the road (at least `road` beside it)."""
        u, f = s.t.near(np.array([x]), np.array([z]), False); hw = s.t.lin_(s.t.hw, f)[0]
        if abs(u[0]) - hw < road + r: return False
        return all((x - a) ** 2 + (z - b) ** 2 > (r + q) ** 2 for a, b, q in s.taken)
    def put(s, name, x, z, q, yaw=None, tilt=(0, 0), y=None, sink=.03, tint=0, sway=1.0, take=0):
        P = s.props[name]; yaw = s.rnd.uniform(0, 360) if yaw is None else yaw; at = None; g = y
        if y is None: r = P.foot() * q * .8; h = s.height(np.array([x, x + r, x - r, x, x]), np.array([z, z, z, z + r, z - r])); at = float(h[0]); g = max(float(h.min()), at - 1.1 * q)
        s.copies.append(dict(name=name, p=V3((x, g + q - sink * q, z)), q=q, yaw=yaw, tilt=tilt, tint=tint, phase=s.rnd.uniform(), sway=sway, ground=at)); take and s.taken.append((x, z, take)); return True
    def solid(s, r, x, z, q, yaw=0, y=None, sink=.0, take=0, R=None):
        """A single thing (a Toy, a kit model, or a mesh), 2 high when q = 1; its foot (y = -1) stands on the ground: what is big gets level land under it,
        what is long and low (LIES) lies along the slope, the rest goes down to its lowest corner. Gives the height of the ground."""
        R = turn(yaw) if R is None else R; g = y; at = None
        if y is None:
            x0, x1, z0, z1, short = s.feet(r, q); at = s.gr(x, z); A, B = np.meshgrid(np.linspace(x0, x1, 5), np.linspace(z0, z1, 5)); w = np.stack([A.ravel(), 0 * A.ravel(), B.ravel()], 1) @ R.T; h = s.height(x + w[:, 0], z + w[:, 2]); lo, hi = float(h.min()), float(h.max()); wide = max(x1 - x0, z1 - z0) / 2
            if getattr(r, 'name', '') in LIES:
                H = h.reshape(5, 5); sx, sz = np.clip((H[:, -1].mean() - H[:, 0].mean()) / max(.1, x1 - x0), -.7, .7), np.clip((H[-1].mean() - H[0].mean()) / max(.1, z1 - z0), -.7, .7); X = nrm(R[:, 0] * (1, 0, 1) + UPV * sx); Z = nrm(R[:, 2] * (1, 0, 1) + UPV * sz); Y = nrm(np.cross(Z, X)); Y = Y if Y[1] > 0 else -Y; W = np.cross(X, Y); R = np.stack([X, Y, W if W @ Z > 0 else -W], 1); g = float(np.median(h)) - .02
            elif hi - lo > .20 and wide > .85:
                lv = lo + .42 * (hi - lo); cx, cz = R[[0, 2]] @ V3(((x0 + x1) / 2, 0, (z0 + z1) / 2)); s.pads.append((x + cx, z + cz, nrm(R[[0, 2], 0]), nrm(R[[0, 2], 2]), (x1 - x0) / 2 + .12, (z1 - z0) / 2 + .12, lv, max(.9, 1.5 * max(hi - lv, lv - lo)))); g = at = lv
            else: g = max(lo, at - .4 * q)
            g -= short                                   # (a model whose feet end above -1)
        p = V3((x, g, z)) + (R[:, 1] if y is None and getattr(r, 'name', '') in LIES else UPV) * (q - sink * q); s.solids.append((r, p, q, R)); at is not None and s.solid_auto.append(dict(p=p, ground=at)); take and s.taken.append((x, z, take)); return g
    def scatter(s, names, n, ok, q=(.8, 1.2), r=.5, road=.8, area=None, take=True, **k):
        """n things here and there: ok(x, z, h, e) gives the chance."""
        a = area or s.box; done = tries = 0; names = names if isinstance(names, (list, tuple)) else [names]
        while done < n and tries < 60:
            tries += 1; m = max(200, n * 3); x, z = s.rnd.uniform(a[0], a[2], m), s.rnd.uniform(a[1], a[3], m); h = s.height(x, z); u, f = s.t.near(x, z, False); e = np.abs(u) - s.t.lin_(s.t.hw, f); p = ok(x, z, h, e) * (e > road)
            for i in np.where(s.rnd.uniform(size=m) < p)[0]:
                if done >= n: break
                w = s.rnd.uniform(*q)
                if take and not s.free(x[i], z[i], r * w, road): continue
                s.put(names[s.rnd.randint(len(names))], x[i], z[i], w, take=r * w if take else 0, **k); done += 1
        return done
    def along(s, a, b, every, f, both=False, u=0, side=1):
        """Calls f(place, frame, distance, side) every so often between a and b along the road, u beyond its edge."""
        l = (b - a) % s.t.L or s.t.L; n = max(1, int(round(l / every)))
        for i in range(n + (l < s.t.L - 1)):
            q = (a + l * i / n) % s.t.L; hw = float(s.t.lin_(s.t.hw, np.array([q / s.t.ds]))[0])
            for d in ((1, -1) if both else (side,)): p, R = s.t.pose(q, d * (hw + u)); f(p, R, q, d)
    def ride(s, name, way, n=1, speed=2.0, gap=None, q=1.0, yaw=0, closed=True, every=1.0, rest=0, smoke=None, smooth=True, tilt=(0, 0), face=0, at=0):
        """n copies of a prop go along a way of their own: points (x, y of the foot, z). gap: from one to the next (None: evenly spread). yaw: degrees added to where it goes; None: it always looks to `face`.
        An open way: at its end they stay away for `rest` seconds. smoke: (how far ahead, how high, how much), in sizes of the prop."""
        W = np.array(way, float)
        if smooth: W = np.array(curve([(*p, 0) for p in (np.vstack([W[-1:], W, W[:2]]) if closed else W)], 14))[:, :3]
        if smooth and closed: a = int(np.argmin(np.linalg.norm(W - np.array(way[0]), axis=1))); b = a + 14 * len(way); W = W[a:b + 1]
        elif closed: W = np.vstack([W, W[:1]])
        l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(W, axis=0), axis=1))]); m = max(3, int(round(l[-1] / every))); d = l[-1] / m; x = np.arange(m if closed else m + 1) * d; P = np.stack([np.interp(x, l, W[:, i]) for i in range(3)], 1); P[:, 1] += q; first = sum(k['name'] == name for k in s.copies); g = l[-1] / n if gap is None else gap
        for i in range(n): p = P[int(round((at + i * g) % l[-1] / d)) % len(P)]; s.copies.append(dict(name=name, p=p.copy(), q=q, yaw=face, tilt=tilt, tint=0, phase=0.0, sway=1.0, ride=True))
        r = dict(of=name, first=first, n=n, way=[round(float(v), 2) for v in P.ravel()], every=round(float(d), 5), closed=closed, speed=speed, gap=round(float(g), 4), yaw=yaw); r.update({'rest': rest} if rest else {}); r.update({'at': round(float(at), 3)} if at else {}); r.update({'smoke': list(smoke)} if smoke else {}); s.info.setdefault('rides', []).append(r); return l[-1]
    def keep(s, way, r=1.2, every=1.6, closed=True):
        """Nothing else shall grow along this way."""
        W = np.array(way, float); W = np.vstack([W, W[:1]]) if closed else W
        for a, b in zip(W, W[1:]): L = np.linalg.norm(b - a); [s.taken.append((*(a + (b - a) * t)[[0, -1]], r)) for t in np.arange(0, 1, every / max(L, every))]
    def lamp(s, x, y, z, power, color, r=.12, reach=13):
        """A point of light (in the finished light only: what shines is a model of its own)."""
        s.lamps.append((V3((x, y, z)), power / (4 * math.pi), hexlin(color), r, reach))
    def pools(s, rays, V, N, eps):
        q = np.zeros((len(V), 3))
        for at, e, c, r, reach in s.lamps:
            near = np.where(((V - at) ** 2).sum(1) < reach * reach)[0]
            if len(near): d = np.linalg.norm(V[near] - at, axis=1); q[near] += (rays.lamp(V[near], N[near], at, r, eps) * S_(reach, reach * .6, d))[:, None] * e / math.pi * c
        return q
    # ---- light and file
    def bake(s, out=OUT, px=2048):
        s.void or s.settle(); t0 = time.time(); T, L = s.t, s.light; x0, z0, x1, z1 = s.box; g = 20. if s.void else .8 if FAST else .5; nx, nz = int(round((x1 - x0) / g)) + 1, int(round((z1 - z0) / g)) + 1; X, Z = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz)); H = s.height(X, Z); gv = np.stack([X, H, Z], -1).reshape(-1, 3); q = quads(nz, nx); gt = q[:, ::-1]
        f = np.cross(gv[gt[:, 1]] - gv[gt[:, 0]], gv[gt[:, 2]] - gv[gt[:, 0]]); gt = gt if f[:, 1].mean() > 0 else gt[:, ::-1]; dx, dz = np.gradient(H, X[0, 1] - X[0, 0], axis=1), np.gradient(H, Z[1, 0] - Z[0, 0], axis=0); gn = nrm(np.stack([-dx, np.ones_like(dx), -dz], -1)).reshape(-1, 3)
        # the road as a mesh for the rays: wide as it is, with skirts
        us = np.linspace(-1, 1, 9); n = T.n; rv = (T.p[:, None] + T.R[:, None] * (us[None, :, None] * T.hw[:, None, None])).reshape(-1, 3); rn = np.repeat(T.N, 9, 0); i, j = np.meshgrid(np.arange(n), np.arange(8), indexing='ij'); a, b = (i * 9 + j).ravel(), (((i + 1) % n) * 9 + j).ravel(); rt = np.vstack([np.stack([a, a + 1, b + 1], 1), np.stack([a, b + 1, b], 1)]); rt = oriented(rv, rn, rt); under = rv - np.repeat(T.N, 9, 0) * .16
        # colours of the ground, coarse (for the light that it throws back)
        slope = np.hypot(dx, dz); uu, ff = T.near(X, Z); e = np.abs(uu) - T.lin_(T.hw, ff); A0, _, _ = s.colour(X, Z, H, slope, e, ff); ra = np.tile(lin('#6E7488'), (len(rv), 1)); V, N, A, Tr, E = [gv, rv, under], [gn, rn, -rn], [A0.reshape(-1, 3), ra, ra * .5], [gt, rt + len(gv), rt[:, ::-1] + len(gv) + len(rv)], [np.zeros(len(gv)), np.zeros(2 * len(rv))]; base = len(gv) + 2 * len(rv); first = base
        single = [(plain(s.things, h=.05), np.zeros(3), 1.0, np.eye(3))] if s.things.parts or s.things.shells else []; cache, names = {}, {}
        for r, p, w, R in s.solids:
            if id(r) not in cache:
                if isinstance(r, Car): m = plain(r); cache[id(r)] = dict(m, m=lamp_m(m['m']))
                else: m = r if isinstance(r, dict) else r.mesh(h=.03); cache[id(r)] = few(m, getattr(r, 'most', 5200))
            names[id(cache[id(r)])] = getattr(r, 'name', ''); single.append((cache[id(r)], p, w, R))
        if s.things.parts or s.things.shells: single[0] = (dict(single[0][0], m=lamp_m(single[0][0]['m'])),) + single[0][1:]
        own, what = [], []
        for m, p, w, R in single: what.append(stuff_of(m, names.get(id(m), ''), R)); v = m['v'].astype(float) @ R.T * w + p; V.append(v); N.append(m['n'] @ R.T); A.append(m['c']); Tr.append(m['t'] + base); E.append((m['m'] == 2) * 1.0); own.append((base, len(v), m)); base += len(v)
        stat = base; groups = {}
        for k in s.copies: k['m'] = s.props[k['name']].probe() if leafy(s.props[k['name']]) else s.props[k['name']].lod(0); v, nn = place(k['m'], k['p'], k['q'], k['yaw'], k['tilt']); k['at'] = base; V.append(v); N.append(nn); A.append(k['m']['c'] * (1 + k['tint'])); Tr.append(k['m']['t'] + base if not k.get('ride') else np.zeros((0, 3), 'i4')); E.append((k['m']['m'] == 2) * 1.0); base += len(v); groups.setdefault(k['name'], []).append(k)
        V, N, A, Tr, E = np.vstack(V), np.vstack(N), np.clip(np.vstack(A), 0, 1), np.vstack(Tr), np.concatenate(E)[:, None]; VO, TO, RO = [], [], []; nv = len(V)      # leaves throw shade, but nobody asks how much light they get: `probe` does it for them
        for k in s.copies:
            if leafy(s.props[k['name']]) and not k.get('ride'): v, t = s.props[k['name']].shade(); VO.append(place(dict(v=v, n=np.tile(UPV, (len(v), 1))), k['p'], k['q'], k['yaw'], k['tilt'])[0]); TO.append(t + nv); nv += len(v); RO.append(np.tile(k['m']['c'].mean(0) * (L.sun * .30 + L.low * .45), (len(v), 1)))
        RO = np.vstack(RO) if RO else np.zeros((0, 3)); rays = Rays(np.vstack([V, *VO]), np.vstack([Tr, *TO])); eps = .012; print(f'  leaves: {len(RO) // 3} spots of shade', flush=True) if len(RO) else None; t1 = time.time(); print(f'{s.id}: {T.L:.0f} long, ground {nx} x {nz}, {len(s.copies)} copies, {len(s.solids)} single things, {len(V)} points, {len(Tr)} triangles, {t1 - t0:.0f} s', flush=True)
        sunD = disc(L.dir, L.soft, 10 if FAST else 24); D = rays.sun(V, N, sunD, eps, .14); dirs = ball_dirs(80 if FAST else 200); Q_ = s.pools(rays, V, N, eps); R0 = A * (D[:, None] * L.sun + Q_) + A * E * L.shine; q = rays.gather(V, N, dirs, eps, np.vstack([R0, RO])); sky = L.low * (q[:, :1] - q[:, 1:2]) + L.top * q[:, 1:2]; R1 = np.vstack([A * (D[:, None] * L.sun + sky + q[:, 2:5] + Q_) + A * E * L.shine, RO]); t2 = time.time(); print(f'  light on all points {t2 - t1:.0f} s', flush=True)
        def light(p, m, k=None, sky_every=1):            # finished light at any points: (colour, share of the sun)
            d = rays.sun(p, m, sunD if k is None else disc(L.dir, L.soft, k), eps, .14); q = rays.gather(p, m, dirs, eps, R1); return d[:, None] * L.sun + L.low * (q[:, :1] - q[:, 1:2]) + L.top * q[:, 1:2] + q[:, 2:5] + s.pools(rays, p, m, eps), d
        os.makedirs(out, exist_ok=True)
        # ---- the ground from above
        px = 64 if s.void else px // 2 if FAST else px; W = px; Hh = int(round(px * (z1 - z0) / (x1 - x0) / 4)) * 4; gx, gz = np.meshgrid((np.arange(W) + .5) / W * (x1 - x0) + x0, (np.arange(Hh) + .5) / Hh * (z1 - z0) + z0); h = s.height(gx, gz); ax, az = np.gradient(h, gx[0, 1] - gx[0, 0], axis=1), np.gradient(h, gz[1, 0] - gz[0, 0], axis=0); m = nrm(np.stack([-ax, np.ones_like(ax), -az], -1)); uu, ff = T.near(gx, gz); e = np.abs(uu) - T.lin_(T.hw, ff); alb, kind, wet = s.colour(gx, gz, h, np.hypot(ax, az), e, ff)
        P = np.stack([gx, h + .02, gz], -1); sun = rays.sun(P.reshape(-1, 3), m.reshape(-1, 3), disc(L.dir, L.soft, 6 if FAST else 14), .03, .14).reshape(Hh, W); c4 = P[2::4, 2::4]; q = rays.gather(c4.reshape(-1, 3), m[2::4, 2::4].reshape(-1, 3), dirs, .03, R1); amb = (L.low * (q[:, :1] - q[:, 1:2]) + L.top * q[:, 1:2] + q[:, 2:5]).reshape(*c4.shape[:2], 3).astype('f4'); amb = cv2.GaussianBlur(amb, (0, 0), .8); amb = cv2.resize(amb, (W, Hh), interpolation=cv2.INTER_CUBIC); lit = alb * (sun[..., None] * L.sun + amb + (s.pools(rays, P.reshape(-1, 3), m.reshape(-1, 3), .03).reshape(Hh, W, 3) if s.lamps else 0))
        webp(f'{out}/{s.id}-ground.webp', np.sqrt(np.clip(lit / 2, 0, 1)), 84); mask = np.stack([np.clip(sun / max(1e-6, float(np.percentile(sun, 99.5))), 0, 1), kind, wet], -1); webp(f'{out}/{s.id}-mask.webp', cv2.resize(mask.astype('f4'), (W // 2, Hh // 2), interpolation=cv2.INTER_AREA), 78); t3 = time.time(); print(f'  ground {W} x {Hh}: {t3 - t2:.0f} s', flush=True)
        # ---- the road, unrolled
        ns, nu = (2048, 32) if FAST else (4096, 64); f = (np.arange(ns) + .5) / ns * T.n; u = ((np.arange(nu) + .5) / nu * 2 - 1); pp = T.lin_(T.p, f); rr, nn = nrm(T.lin_(T.R, f)), nrm(T.lin_(T.N, f)); hw = T.lin_(T.hw, f); P = pp[:, None] + rr[:, None] * (u[None, :, None] * hw[:, None, None]) + nn[:, None] * .02; M = np.repeat(nn[:, None], nu, 1); c, d = light(P.reshape(-1, 3), M.reshape(-1, 3)); c = c.reshape(ns, nu, 3); d = d.reshape(ns, nu); pic = np.concatenate([np.sqrt(np.clip(c / 2, 0, 1)), np.repeat((d / max(1e-6, float(np.percentile(d, 99))))[..., None], 3, 2)], 1); webp(f'{out}/{s.id}-road.webp', pic.transpose(1, 0, 2), 88); t4 = time.time(); print(f'  road {ns} x {nu}: {t4 - t3:.0f} s', flush=True)
        # ---- meshes
        body, parts = [], {}; at = 0
        def add(name, a, dt):
            nonlocal at; b = np.ascontiguousarray(a, dt).tobytes(); b += b'\0' * (-len(b) % 4); parts[name] = [at, np.asarray(a).size, dt]; body.append(b); at += len(b)
        tr = np.stack([T.p[:, 0], T.p[:, 1], T.p[:, 2], T.hw, T.bank, T.kind, T.left, T.right, T.on, s.kerbs()[0], s.kerbs()[1]], 1); add('track', tr, '<f4')
        if T.free: add('frame', np.concatenate([T.R, T.N], 1), '<f4')
        # ground: tiles of 16 units, fewer triangles where it is flat; nothing under the road
        size = 16.; lo = V.min(0) - .01; ext_ = float((V[:first].max(0) - lo).max()) + .02; tiles = []; gi, gp = [], []; nv = 0; mid = gv[gt].mean(1); uu, ff = T.near(mid[:, 0], mid[:, 2], not s.void); hidden = (np.abs(uu) < T.lin_(T.hw, ff) - .95) & (T.lin_(T.on, ff) > .98); deep = np.ones(len(gt), bool) if s.void else (gv[gt][:, :, 1].max(1) < s.sea - 2.2) if s.sea is not None else np.zeros(len(gt), bool); keep_ = gt[~hidden & ~deep]; mid = gv[keep_].mean(1); cell = (np.floor((mid[:, 0] - x0) / size) * 1000 + np.floor((mid[:, 2] - z0) / size)).astype(int)
        for c in np.unique(cell):
            t = keep_[cell == c]; u = np.unique(t); to = np.zeros(len(gv), 'i4'); to[u] = range(len(u)); v, t2_ = gv[u], to[t]; o, t2_ = locked(v, t2_, gn[u] * .30, max(80, int(len(t2_) * (.30 if not FAST else .5))), .035); v = v[o]; tiles.append([nv, len(v), sum(len(q) for q in gi) * 3, len(t2_) * 3, *r5(v.min(0)), *r5(v.max(0))]); gp.append(v); gi.append(t2_); nv += len(v)
        if s.void: gp, gi, tiles = [gv[:3]], [np.array([[0, 1, 2]])], []
        gp = np.vstack(gp); add('groundPos', np.round((gp - lo) / ext_ * 65535).astype(int), '<u2'); add('groundIdx', np.vstack(gi), '<u2'); print(f'  ground: {len(gp)} points, {sum(len(q) for q in gi)} triangles in {len(tiles)} tiles', flush=True)
        # single things: finished colours, in tiles of 24 units
        sv, sn, sc, ss, si, stiles, sm = [], [], [], [], [], [], []; nv = ni = 0; sf, nf = [], 0
        if len(single):
            sel = np.arange(first, stat); W8 = np.vstack(what); col, d = light(V[sel], N[sel]); col = A[sel] * col + A[sel] * E[sel] * L.shine; gl = np.concatenate([np.where(m['m'] == 1, 1.0, 0) for _, _, m in own]); lampy = E[sel][:, 0]; tt = Tr[(Tr >= first).all(1) & (Tr < stat).all(1)] - first; mid = V[sel][tt].mean(1); cell = (np.floor((mid[:, 0] - x0) / 24) * 1000 + np.floor((mid[:, 2] - z0) / 24)).astype(int)
            for c in np.unique(cell):
                t = tt[cell == c]
                for j in range(0, len(t), 20000):
                    t_ = t[j:j + 20000]; u = np.unique(t_); to = np.zeros(len(sel), 'i4'); to[u] = range(len(u)); v = V[sel][u]; stiles.append([nv, len(u), ni, len(t_) * 3, *r5(v.min(0)), *r5(v.max(0))]); sv.append(v); sm.append(W8[u]); sn.append(N[sel][u]); sc.append(col[u]); ss.append(np.stack([d[u] / max(1e-6, float(np.percentile(D, 99.5))), gl[u], lampy[u]], 1)); si.append(to[t_]); nv += len(u); ni += len(t_) * 3
                    if len(t_) > 400:                    # from far away: a fifth of the triangles over the same points
                        o_, q_, _ = simplify(v, to[t_].astype('u4'), np.hstack([N[sel][u] * .10, np.sqrt(np.clip(col[u], 0, 2)) * .5, gl[u][:, None] * .2]), max(200, int(len(t_) * s.share))); far_ = o_[q_]
                    else: far_ = to[t_]
                    stiles[-1] += [nf, len(far_) * 3]; sf.append(far_); nf += len(far_) * 3
            slo = np.vstack(sv).min(0) - .01; sext = float((np.vstack(sv).max(0) - slo).max()) + .02; add('soloPos', np.round((np.vstack(sv) - slo) / sext * 65535).astype(int), '<u2'); add('soloNrm', np.round(octa(np.vstack(sn)) * 127).astype(int), 'i1'); add('soloCol', np.round(np.sqrt(np.clip(np.vstack(sc) / 2, 0, 1)) * 255).astype(int), 'u1'); add('soloSee', np.round(np.clip(np.vstack(ss), 0, 1) * 255).astype(int), 'u1'); add('soloStuff', np.vstack(sm), 'u1'); add('soloIdx', np.vstack(si), '<u2'); add('soloFar', np.vstack(sf), '<u2'); s.info['solo'] = [*r5(slo), round(sext, 4)]; print(f'  single things: {nv} points, {ni // 3} triangles ({nf // 3} from afar) in {len(stiles)} tiles', flush=True)
        # things that stand there many times
        plist = []; rows = []
        for name, ks in sorted(groups.items()):
            Pp = s.props[name]; lods = [Pp.lod(i) for i in range(len(Pp.tris))]; m = ks[0]['m']; n_ = len(m['v']); lf = leafy(Pp); box_ = np.vstack([l['v'] for l in lods]); hh = np.clip((m['v'][:, 1] + 1) / 2, 0, 1); co = m['co']; b0, b1 = float(max(np.abs(l['co'][:, 0]).max() for l in lods)), float(max(np.abs(l['co'][:, 1:]).max() for l in lods)); plo = box_.min(0) - .02; psz = float((box_.max(0) - plo).max()) + .04; L_ = []
            for i, l in enumerate(lods): k = f'{name}.{i}'; add(k + '.p', np.round(np.clip((l['v'] - plo) / psz, 0, 1) * 65535).astype(int), '<u2'); add(k + '.n', np.round(np.hstack([octa(l['n'])] + ([octa(l['d'])] if lf else [])) * 127).astype(int), 'i1'); add(k + '.c', np.round(np.hstack([np.sqrt(np.clip(l['c'], 0, 1)), (np.clip(l['loose'], 0, 1) if lf else l['m'] == 2)[:, None]]) * 255).astype(int), 'u1'); lf and add(k + '.u', np.round(np.stack([np.where(l['u'][:, 0] >= 2, l['u'][:, 0] - 1, l['u'][:, 0]) / 2, l['u'][:, 1]], 1) * 65535).astype(int), '<u2'); add(k + '.w', np.round(np.clip(np.hstack([l['co'][:, :1] / b0, l['co'][:, 1:] / b1]), -1, 1) * 127).astype(int), 'i1'); add(k + '.s', np.round(np.clip(np.stack([l['sky'], l['high'], l['floor'], l['thin'] if lf else (l['m'] == 1) * 1.0], 1), 0, 1) * 255).astype(int), 'u1'); (not lf and Pp.move == 'still') and add(k + '.m', stuff_of(l, name, np.eye(3)), 'u1'); add(k + '.i', l['t'], '<u2'); L_.append([len(l['v']), len(l['t'])])
            start = len(rows)
            for k in ks: a = slice(k['at'], k['at'] + n_); sn_ = fit(D[a], shares(co, math.radians(L.yaw - k['yaw'])), hh); rows.append((*k['p'], k['q'], k['yaw'] % 360 / 360, *k['tilt'], k['phase'], *sn_, .8, .8, k['tint'] * 2 + .5, k['sway'], 0, 0))
            plist.append(dict(name=name, move=Pp.move, lods=L_, lo=r5(plo), size=round(psz, 5), band=[round(b0, 5), round(b1, 5)], from_=start, n=len(ks), high=round(float(box_[:, 1].max()) + 1, 3), wide=round(float(np.abs(box_[:, [0, 2]]).max()), 3), **(dict(leaf=1, see=list(Pp.see)) if lf else {})))
        if rows:                                         # sky and light from below for every copy
            i0 = np.array([k['at'] for ks in [groups[p['name']] for p in plist] for k in ks]); R_ = np.array(rows); qs = [];
            for ks in [groups[p['name']] for p in plist]:
                for k in ks: a = slice(k['at'], k['at'] + len(k['m']['v'])); qs.append((a, k['m']))
            sk_all = q_sky(rays, V, N, dirs, eps, R1, [a for a, _ in qs])
            for r, (a, m), (sk, bo) in zip(R_, qs, sk_all): hh = np.clip((m['v'][:, 1] + 1) / 2, 0, 1); r[10:12] = fit(sk, m['sky'], hh); w = np.maximum(1 - m['sky'], .03); b = np.clip((bo * w[:, None]).sum(0) / (w * w).sum(), 0, 2); r[14:16] = 0; r_ = np.sqrt(b / 2); r[14] = r_.mean()
            fan_ = np.array([p['move'] == 'cheer' for p in plist for _ in range(p['n'])]); R_[fan_, 8:10] = np.maximum(R_[fan_, 8:10], .42); R_[fan_, 10:12] = np.maximum(R_[fan_, 10:12], .80); R_[fan_, 14] = np.maximum(R_[fan_, 14], .42)      # never dark under their roof
            go = np.array([bool(k.get('ride')) for ks in [groups[p['name']] for p in plist] for k in ks])      # what moves stands in the open
            if go.any(): R_[go, 8:10] = 1.0; R_[go, 10:12] = .92; R_[go, 14] = float(np.median(R_[~go, 14])) if (~go).any() else .35
            f = np.zeros((len(R_), 8), 'f4'); f[:, :4] = R_[:, :4]; add('copyAt', f[:, :4], '<f4'); add('copyTurn', np.round(np.stack([((R_[:, 4] + .5) % 1 - .5) * 2, R_[:, 5], R_[:, 6], R_[:, 7]], 1).clip(-1, 1) * 32767).astype(int), '<i2'); add('copySee', np.round(np.clip(R_[:, [8, 9, 10, 11, 12, 13, 14, 15]], 0, 1) * 255).astype(int), 'u1'); print(f'  {len(R_)} copies of {len(plist)} things', flush=True)
        if s.halos: add('halos', np.array(s.halos), '<f4')
        # the sea: how far the shore is
        if s.sea is not None: k = 256; gx2, gz2 = np.meshgrid(np.linspace(x0, x1, k), np.linspace(z0, z1, k)); d_ = np.clip((s.sea - s.height(gx2, gz2)) / 3.2, 0, 1); add('depth', np.round(np.sqrt(d_) * 255).astype(int), 'u1')
        if getattr(s, 'turf', None): s.sow(add, out, V[first:stat], (Tr[(Tr >= first).all(1) & (Tr < stat).all(1)] - first) if len(single) else np.zeros((0, 3), int))
        head = dict(id=s.id, L=round(T.L, 4), n=T.n, box=list(s.box), ground=[*r5(lo), round(ext_, 4)], tiles=tiles, soloTiles=stiles, props=plist, parts=parts, sea=s.sea, fog=list(s.fog), light=dict(sun=r5(L.sun), dir=r5(L.dir), yaw=L.yaw, top=r5(L.top), low=r5(L.low), fog=r5(L.fog), sky=[[round(z, 4), *r5(hexlin(c))] for z, c in L.sky], glow=[[*r5(hexlin(c)), t, k] for c, t, k in L.glow]), knots=[round(float(k), 1) for k in T.knots], **s.info); j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b''.join(body), 9, mtime=0); open(f'{out}/{s.id}.bin', 'wb').write(data); print(f'{s.id}: {len(data) // 1024} KB + pictures {sum(os.path.getsize(f"{out}/{s.id}-{k}.webp") for k in ("ground", "mask", "road")) // 1024} KB, {time.time() - t0:.0f} s in all', flush=True)
    def sow(s, add, out, V, T):
        """The map for the grass: how much, how high, how many flowers, which; and how high the ground is. V, T: what stands on it alone (nothing grows through a house)."""
        import leaves as LV
        if s.void: s.info['green'] = dict(sheet=LV.lifted(s.sheet, out), map=[0, 0], rise=[0, 0], many=0, size=1, grass=[], flowers=[]); return      # (only trees: no ground)
        x0, z0, x1, z1 = s.box; W, H = int((x1 - x0) / .4) // 4 * 4, int((z1 - z0) / .4) // 4 * 4; X, Z = np.meshgrid(np.linspace(x0, x1, W), np.linspace(z0, z1, H)); h = s.height(X, Z); ax, az = np.gradient(h, X[0, 1] - X[0, 0], axis=1), np.gradient(h, Z[1, 0] - Z[0, 0], axis=0); uu, ff = s.t.near(X, Z, False); e = np.abs(uu) - s.t.lin_(s.t.hw, ff); _, kind, _ = s.colour(X, Z, h, np.hypot(ax, az), e, ff); much, tall, bloom, which = (np.clip(np.broadcast_to(a, X.shape), 0, 1).copy() for a in s.meadow(X, Z, h, np.hypot(ax, az), e, kind)); u2, f2 = s.t.near(X, Z); e2 = np.abs(u2) - s.t.lin_(s.t.hw, f2); g_ = lambda a: gaussian_filter(np.pad(a, 12, mode='edge'), 4.0)[12:-12, 12:-12]; out_ = S_(.55, 1.0, e2); round_ = np.clip(g_(much * out_) / np.maximum(g_(out_), .03), 0, 1); much = np.maximum(much, .92 * S_(.25, .6, round_) * S_(1.5, .8, e2) * (e2 > 0)) * S_(-.06, .10, e2); tall *= .30 + .70 * S_(.2, 2.4, e)
        if len(T):                                       # what stands near the ground covers it
            c = V[T].mean(1); r = np.linalg.norm(V[T] - c[:, None], axis=2).max(1); i, j = np.clip(np.round((c[:, 0] - x0) / (x1 - x0) * (W - 1)).astype(int), 0, W - 1), np.clip(np.round((c[:, 2] - z0) / (z1 - z0) * (H - 1)).astype(int), 0, H - 1); low = V[T][:, :, 1].min(1) < h[j, i] + .40; M = np.zeros((H, W), 'u1')
            for a, b, q in zip(i[low], j[low], r[low]): cv2.circle(M, (int(a), int(b)), int(min(6, round(q / .4 * .7))), 1, -1)
            much *= 1 - M
        for x, z, r in s.bare: much *= S_(r * .8, r * 1.1, np.hypot(X - x, Z - z))
        lo, hi = float(h.min()), float(h.max()); add('green', np.round(np.stack([much, tall, bloom, which], -1) * 255).astype(int), 'u1'); add('rise', np.round((h - lo) / (hi - lo) * 65535).astype(int), '<u2'); U = LV.uv(s.sheet); info = LV.lifted(s.sheet, out); size = lambda n: (LV.CELLS[n][0], LV.CELLS[n][1]); g = s.turf
        s.info['green'] = dict(sheet=info, map=[W, H], rise=[round(lo, 4), round(hi - lo, 4)], many=g['many'], size=g['size'], grass=[[*r5(U[n]), 1.12, round(1.12 * size(n)[1] / size(n)[0], 3)] for n in g['grass']], flowers=[[*r5(U[n]), .86, .86, *r5(np.sqrt(hexlin(c)))] for n, c in g['flowers']]); print(f'  green: {W} x {H}, {much.mean():.2f} covered', flush=True)
    def kerbs(s):
        """Red and white edges: inside every bend, and outside where it ends. (left, right), 0 to 1."""
        k = s.t.k; tight = S_(1 / 34, 1 / 24, np.abs(k)); ins = gaussian_filter1d(tight, 2 / s.t.ds, mode='wrap'); out_ = np.roll(ins, int(5 / s.t.ds)) * .999; on = S_(.35, .6, s.t.on) * (s.t.kind < .5); r = np.where(k > 0, ins, 0), np.where(k < 0, ins, 0); right = np.maximum(r[0], np.where(np.roll(k, int(5 / s.t.ds)) < 0, out_, 0)); left = np.maximum(r[1], np.where(np.roll(k, int(5 / s.t.ds)) > 0, out_, 0)); return np.clip(left * on, 0, 1), np.clip(right * on, 0, 1)
_stuff = {}
def stuff_of(m, name, R):
    """Four small numbers for every point: kind, which way the grain runs (folded), one of its own (stuffs.py)."""
    import stuffs
    if id(m) not in _stuff: _stuff[id(m)] = (*stuffs.look(m, name), m)
    k, g, r, _ = _stuff[id(m)]; o = np.round(octa(g @ np.asarray(R).T + 1e-9) * 127 + 128); w = k > 8.5; o[w] = np.round(g[w, :2] * 255); return np.stack([k, o[:, 0], o[:, 1], np.round(r * 255)], 1).astype(int)      # (of a window: the place on it)
def leafy(P): return getattr(P, 'leafy', False)
def q_sky(rays, V, N, dirs, eps, R1, slices):
    out = []
    for i in range(0, len(slices), 400):
        S = slices[i:i + 400]; idx = np.concatenate([np.arange(a.start, a.stop) for a in S]); q = rays.gather(V[idx], N[idx], dirs[::2], eps, R1); k = 0
        for a in S: m = a.stop - a.start; out.append((q[k:k + m, 0], q[k:k + m, 2:5])); k += m
    return out
def locked(v, t, att, want, err):
    """Fewer triangles; the rim of the tile stays as it is (its neighbour has the same)."""
    with tempfile.TemporaryDirectory() as d:
        a, b = d + '/a', d + '/b'
        with open(a, 'wb') as f: f.write(np.array([len(v), len(t), att.shape[1]], 'i4').tobytes() + f4(v).tobytes() + f4(att).tobytes() + t.astype('u4').tobytes())
        subprocess.check_call(['node', HERE + '/tile.mjs', a, b, str(int(want)), str(err)]); r = open(b, 'rb').read()
    nv, nt = np.frombuffer(r, 'i4', 2); return np.frombuffer(r, 'u4', nv, 8), np.frombuffer(r, 'u4', nt * 3, 8 + 4 * nv).reshape(-1, 3)
def webp(path, a, q): a = np.round(np.clip(a, 0, 1) * 255).astype('u1'); cv2.imwrite(path, a[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, q]); print(f'  {os.path.basename(path)}: {a.shape[1]} x {a.shape[0]}, {os.path.getsize(path) // 1024} KB', flush=True)
if __name__ == '__main__':
    import importlib; A = [a for a in sys.argv[1:] if not a.startswith('--')]; o = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else OUT; A = [a for a in A if a != o]
    from eggs import clear
    for id in A: clear(importlib.import_module('c_' + id).make()).bake(o)
