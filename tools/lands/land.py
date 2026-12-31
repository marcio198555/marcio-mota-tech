"""A land in real time (4.0): the kit for the scenes l_*.py. export_land.py writes them for the game (game/src/land3d.ts draws them).
x right, y up, d away from the player (the game has z = -d); lengths in units of a toy (a toy is 2 high). The floor in the middle is y = -1.
Ground and single things carry their finished colours by day and by night, worked out with rays (rays.c): sun or moon, sky, lamps, two bounces.
Things that stand there many times share one mesh; it carries what every point sees of a sun from any side, of the sky and of the ground,
and every copy how much of that gets through to it."""
import ctypes, gzip, json, math, os, subprocess, sys, tempfile, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); TOYS = os.path.join(HERE, '../toys'); FARM = '/home/claude/farm/toys'
def build(src, lib, need=()):
    if not os.path.exists(lib) or os.path.getmtime(lib) < max(os.path.getmtime(f) for f in (src, *need)): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', src, '-o', lib, '-lm'])
    return lib
build(TOYS + '/sdf.c', TOYS + '/libsdf.so'); sys.path[:0] = [TOYS, HERE]
from toykit import *                                   # noqa: the clay kit: Toy, ell, ball, cap, ... and the palette
import toykit as K
C = ctypes.CDLL(build(HERE + '/rays.c', HERE + '/librays.so')); PT, F = ctypes.c_void_p, ctypes.c_float; ptr = lambda a: a.ctypes.data_as(PT); f4 = lambda a: np.ascontiguousarray(a, 'f4'); i4 = lambda a: np.ascontiguousarray(a, 'i4')
FAST = os.environ.get('FAST') == '1'                   # fewer rays while a scene is being made
FAR, YAW, TILT = 7.4, 35, 25                           # the camera of the game: how far away, how far it turns and tilts
def step(a, b, x): x = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def mix(a, b, t): t = np.clip(t, 0, 1); t = t[..., None] if np.ndim(t) else t; return np.asarray(a) * (1 - t) + np.asarray(b) * t
def ball_dirs(n): i = np.arange(n) + .5; y = 1 - 2 * i / n; r = np.sqrt(1 - y * y); a = i * 2.399963; return f4(np.stack([r * np.cos(a), y, r * np.sin(a)], 1))
def sun_dir(yaw, height): a, h = math.radians(yaw), math.radians(height); return np.array([math.sin(a) * math.cos(h), math.sin(h), math.cos(a) * math.cos(h)])   # yaw 0 = from behind the player, 90 = from the right, 180 = towards the player
def disc(d, soft, n):                                  # directions of a sun `soft` wide (radius, radians)
    d = d / np.linalg.norm(d); x = np.cross((0, 1, 0), d); x /= np.linalg.norm(x); y = np.cross(d, x); i = np.arange(n) + .5; r = soft * np.sqrt(i / n); a = i * 2.399963; q = d + (r * np.cos(a))[:, None] * x + (r * np.sin(a))[:, None] * y; return f4(q / np.linalg.norm(q, axis=1, keepdims=True))
def hexlin(c): return lin(c) if isinstance(c, str) else np.array(c, float)
class Rays:
    def __init__(s, v, t): s.v, s.t = f4(v), i4(t); C.rays_build(ptr(s.v), ptr(s.t), len(s.t))
    def sun(s, p, n, dirs, eps, soft=.12, through=0): o = np.empty(len(p), 'f4'); C.rays_sun(ptr(f4(p)), ptr(f4(n)), len(p), ptr(dirs), len(dirs), F(eps), F(soft), F(through), ptr(o)); return o
    def lamp(s, p, n, at, r, eps, k=12): o = np.empty(len(p), 'f4'); C.rays_lamp(ptr(f4(p)), ptr(f4(n)), len(p), ptr(f4(at)), F(r), ptr(ball_dirs(k)), k, F(eps), ptr(o)); return o
    def gather(s, p, n, dirs, eps, R, far=1e9): R = f4(R); o = np.empty((len(p), R.shape[1] + 2), 'f4'); C.rays_gather(ptr(f4(p)), ptr(f4(n)), len(p), ptr(dirs), len(dirs), F(eps), F(far), ptr(R), R.shape[1], ptr(o)); return o
    def thick(s, p, n, eps, far): o = np.empty(len(p), 'f4'); C.rays_thick(ptr(f4(p)), ptr(f4(n)), len(p), F(eps), F(far), ptr(o)); return o
def simplify(v, t, att, tris, most=0, prune=False, lock=False):
    with tempfile.TemporaryDirectory() as d:
        a, b = d + '/a', d + '/b'
        with open(a, 'wb') as f: f.write(np.array([len(v), len(t), att.shape[1]], 'i4').tobytes() + f4(v).tobytes() + f4(att).tobytes() + t.astype('u4').tobytes())
        subprocess.check_call(['node', HERE + '/simplify.mjs', a, b, str(int(tris)), str(int(most))] + (['prune'] if prune else []) + (['lock'] if lock else [])); r = open(b, 'rb').read()
    nv, nt = np.frombuffer(r, 'i4', 2); return np.frombuffer(r, 'u4', nv, 12), np.frombuffer(r, 'u4', nt * 3, 12 + 4 * nv).reshape(-1, 3), np.frombuffer(r, 'f4', 1, 8)[0]
def srgb(c): c = np.clip(c, 0, None); return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def turn(yaw): a = math.radians(yaw); c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def place(m, p, q, yaw, tilt):                         # turn, lean over (the foot stays), size, place: what land3d.ts does with a copy
    R = turn(yaw); v, n = m['v'] @ R.T, m['n'] @ R.T; h = m['v'][:, 1] + 1; v = v + np.stack([tilt[0] * h, 0 * h, tilt[1] * h], 1); n = n - np.stack([0 * h, n[:, 0] * tilt[0] + n[:, 2] * tilt[1], 0 * h], 1); return v * q + p, n / np.linalg.norm(n, axis=1, keepdims=True)
SUNS = 8
class Prop:
    """A thing that stands in the land many times. tris: triangles near, in the middle, far away. grounded: it stands on something (light comes up from below its feet)."""
    def __init__(s, name, toy, tris=(600, 200, 60), h=.024, grounded=True, height=36, move='still', thin=.12, pose_=None, stalk=False, lit=0):
        s.name, s.tris, s.move, s.height, s.grounded, s.stalk, s.lit = name, tris, move, height, grounded, stalk, lit; toy = toy() if callable(toy) else toy; cache = f'/tmp/landprops'; os.makedirs(cache, exist_ok=True)
        r = toy if isinstance(toy, dict) else toy.mesh(h=h)
        if pose_: v, n = pose(r, face(**pose_.get('face', {}), more=pose_.get('bones', {}))); r = dict(r, v=v, n=n)
        s.v, s.n, s.c, s.t, s.m = f4(r['v']), f4(r['n']), f4(r['c']), i4(r['t']), r['m']; s.lods = {}; s.thin = thin
        lo = s.v.min(0); s.low = float(lo[1]); s.top = float(s.v[:, 1].max()); s.wide = float(np.abs(s.v[:, [0, 2]]).max())
    def foot(s):
        """How wide its feet are."""
        if not hasattr(s, 'foot_'): y = s.v[:, 1]; f = s.v[y < np.percentile(y, .2) + .10]; s.foot_ = float(np.percentile(np.linalg.norm(f[:, [0, 2]], axis=1), 90))
        return s.foot_
    def scene(s):
        g = 40.0; y = -1.002; q = f4([(-g, y, -g), (g, y, -g), (g, y, g), (-g, y, g)]); v = np.vstack([s.v, q]) if s.grounded else s.v; b = len(s.v); t = np.vstack([s.t, [(b, b + 2, b + 1), (b, b + 3, b + 2)]]) if s.grounded else s.t
        s.rays = Rays(v, t); s.isfloor = np.zeros((len(v), 1), 'f4'); s.isfloor[b:] = 1; return s.rays
    def whole(s, to, keep): return to[s.t[keep]]
    def flower(s, v, t, att, c, i):
        """A thin stalk costs so little that a simplifier throws it away first, and the blossom floats: the stalk is made of a few points of the old one, the blossom gets the rest."""
        green = np.abs(srgb(c) - srgb(c[v[:, 1].argmin()][None])).max(1) < .16; low = green[t].all(1); rest = t[~low]; sides, rings = ((4, 5), (3, 4), (3, 2))[min(i, 2)]; S = np.unique(t[low]); y0, y1 = v[S, 1].min(), v[S, 1].max(); ring = []
        mid = None
        for y in np.linspace(y1 - .03, y0 + .01, rings):  # from the blossom down: leaves at the foot do not lead astray
            near = S[np.abs(v[S, 1] - y) < .07]; near = near if len(near) >= sides else S[np.argsort(np.abs(v[S, 1] - y))[:24]]; mid = np.median(v[near][:, [0, 2]], 0) if mid is None else mid; r_ = np.linalg.norm(v[near][:, [0, 2]] - mid, axis=1); near = near[r_ < max(.10, np.sort(r_)[min(len(r_) - 1, sides + 2)] + 1e-6)]; mid = v[near][:, [0, 2]].mean(0); d = v[near][:, [0, 2]] - mid
            ring.append([near[(d @ np.array([math.cos(2 * math.pi * k / sides), math.sin(2 * math.pi * k / sides)]) - np.abs(v[near, 1] - y) * .5).argmax()] for k in range(sides)])
        ring = ring[::-1]
        st = [q for a, b in zip(ring, ring[1:]) for k in range(sides) for q in ((a[k], b[k], b[(k + 1) % sides]), (a[k], b[(k + 1) % sides], a[(k + 1) % sides]))]; parts = [rest]; budget = [s.tris[i] - len(st)]
        if i == 0:                                       # near by it keeps its leaves too
            q = np.unique(t[low]); mid = np.array([np.interp(v[:, 1], [v[r, 1].mean() for r in ring], [v[r][:, a].mean() for r in ring]) for a in (0, 2)]).T; off = np.linalg.norm(v[:, [0, 2]] - mid, axis=1) > .07; leaf = t[low][off[t[low]].any(1)]
            if len(leaf) > 20: parts.append(leaf); budget = [budget[0] - 40, 40]
        out, order, base, worst = [], [], 0, 0.
        for p, b in zip(parts, budget): u = np.unique(p); to = np.zeros(len(v), 'i4'); to[u] = range(len(u)); o, q, e = simplify(v[u], to[p], att[u], max(8, b)); out.append(q.astype('i4') + base); order.append(u[o]); base += len(o); worst = max(worst, e)
        u, inv = np.unique(np.array(st), return_inverse=True); out.append(inv.reshape(-1, 3).astype('i4') + base); order.append(u); return np.concatenate(order).astype('i8'), np.vstack(out), worst
    def lod(s, i):
        if i in s.lods: return s.lods[i]
        r = s.scene(); d = ball_dirs(96); q = r.gather(s.v, s.n, d, .01, s.isfloor); op = q[:, 0] + q[:, 2]; keep = ~(op[s.t] < .012).all(1); t = s.t[keep]; used = np.unique(t); to = np.zeros(len(s.v), 'i4'); to[used] = range(len(used)); t = to[t]; v, n, c, m, op = s.v[used], s.n[used], s.c[used], s.m[used], op[used]
        if s.tris[i] < len(t):
            att = np.hstack([n * .035, srgb(c) * .10, op[:, None] * .05, (m == 2)[:, None] * .2]); order, t, err = s.flower(v, t, att, c, i) if s.stalk else simplify(v, t, att, s.tris[i], prune=i > 0)
            if len(t) < s.tris[i] * .4 and not s.stalk: order, t, err = simplify(v, s.whole(to, keep), att, s.tris[i])      # the pruning has taken all of it
            v, n, c, m = v[order], n[order], c[order], m[order]
        else: err = 0
        S = np.stack([r.sun(v, n, disc(sun_dir(360 * k / SUNS, s.height), .12, 8 if FAST else 20), .012, .22) for k in range(SUNS)], 1); th = np.clip(1 - r.thick(v, n, .004, 1) / max(s.thin, 1e-6), 0, 1) * .45 * (s.thin > 0)
        if s.thin and (th > .02).any(): S += th[:, None] * np.stack([r.sun(v, n, disc(sun_dir(360 * k / SUNS, s.height), .12, 8 if FAST else 20), .012, .22, s.thin * 1.1) for k in range(SUNS)], 1)
        q = r.gather(v, n, ball_dirs(256 if FAST else 700), .012, s.isfloor)
        if s.lit:                                        # few triangles: a crease (eyes, a mouth) would throw its shade over the whole face
            k = s.lit; S = S * (1 - k) + k * np.stack([np.clip(n @ sun_dir(360 * i / SUNS, s.height), 0, None) for i in range(SUNS)], 1); up = .5 + .5 * n[:, 1]; q[:, 0] = np.maximum(q[:, 0], k * up); q[:, 1] = np.maximum(q[:, 1], k * up ** 2)
        a = 2 * np.pi * np.arange(SUNS) / SUNS; co = np.stack([S.mean(1), 2 * (S * np.cos(a)).mean(1), 2 * (S * np.sin(a)).mean(1), 2 * (S * np.cos(2 * a)).mean(1), 2 * (S * np.sin(2 * a)).mean(1)], 1)
        s.lods[i] = dict(v=v, n=n, c=c, t=t.astype('i4'), m=m, co=co, sky=q[:, 0], high=q[:, 1], floor=q[:, 2], err=err); print(f'  {s.name}.{i}: {len(s.t)} -> {len(t)} triangles, {len(v)} vertices', flush=True); return s.lods[i]
def shares(co, a): return np.clip(co[:, 0] + co[:, 1] * np.cos(a) + co[:, 2] * np.sin(a) + co[:, 3] * np.cos(2 * a) + co[:, 4] * np.sin(2 * a), 0, None)
class Light:
    """sun = (yaw, height, power, colour, softness); light = what the sky gives: (top, low, power); sky = [(sine of the height, colour)]; glow = [(colour, tightness, strength)] around the sun; fog = its colour."""
    def __init__(s, sun, light, sky, glow=(), fog='#FFFFFF', shine=1.0): s.yaw, s.height, p, c = sun[:4]; s.soft = sun[4] if len(sun) > 4 else .10; s.dir = sun_dir(s.yaw, s.height); s.sun = hexlin(c) * p / math.pi; s.top, s.low = hexlin(light[0]) * light[2], hexlin(light[1]) * light[2]; s.sky, s.glow, s.fog, s.lamps, s.shine = sky, glow, hexlin(fog), [], shine
def eyes():
    """Places of the camera, and which way it looks: (eye, right, up, ahead, half width of the box as it is seen, lowest line of the box)."""
    out = []
    for at in (0, .75):
        for p in (0, 8, 25):
            for y in np.linspace(-YAW - 3, YAW + 3, 9):
                a, b = math.radians(y), math.radians(p); e = np.array([FAR * math.sin(a) * math.cos(b), at + FAR * math.sin(b), FAR * math.cos(a) * math.cos(b)]); f = (np.array([0, at, 0]) - e) / FAR; r = np.cross(f, (0, 1, 0)); r /= np.linalg.norm(r); u = np.cross(r, f); q = np.arange(24) * math.pi / 12; ring = np.stack([1.62 * np.cos(q), np.full(24, -1.0), 1.62 * np.sin(q)], 1) - e; w = ring @ f; out.append((e, r, u, f, np.abs(ring @ r / w).max(), (ring @ u / w).min()))
    return out
class Land:
    def __init__(s, id, day, night, body=(-6, 14), seed=11, fog=(70, 1.6), reach=125, wide=78): s.id, s.day, s.night, s.body, s.fog, s.reach, s.wide = id, day, night, body, fog, reach, wide; s.props, s.copies, s.solids, s.far, s.halos, s.extra = {}, [], [], [], [], {}; s.rnd = np.random.RandomState(seed); s.eyes = eyes(); s.path = np.array([e[0] for e in s.eyes]); s.budget = 34000; s.sway = 1.0
    def height(s, x, d): return s.ground(np.asarray(x, float), np.asarray(d, float))[0]
    def prop(s, name, toy, **k): s.props[name] = Prop(name, toy, height=s.day.height, **k); return s.props[name]
    def plant(s, name, make, **k):
        """A plant of real leaves (t_foliage.py). `s.sheet` names its pictures (leaves.py, SHEETS); the game chooses how fine it is drawn."""
        import t_foliage as G; s.sheet = getattr(s, 'sheet', s.id); s.props[name] = G.Plant(name, s.sheet, make, height=s.day.height, **k); return s.props[name]
    def grass(s, box, where, many=60, size=.2, side=2, step_=.1, reach=14, grass=('grass1', 'grass0', 'grass3', 'grass2'), flowers=(('daisy', '#FFFFFF'), ('butter', '#FFD21E'), ('clover', '#F08CC0'), ('corn', '#4A78F0'), ('poppy', '#F0303A'))):
        """Blades and blossoms on the ground of box = (x0, d0, x1, d1): where(x, d) gives how much of it (0..1), how high, how many flowers, which. many: tufts on a square unit; size of one; side: squares that are sown together; reach: how far away the last ones stand."""
        s.sheet = getattr(s, 'sheet', s.id); s.turf = dict(box=box, where=where, many=many, size=size, side=side, step=step_, reach=reach, grass=grass, flowers=flowers)
    def free(s, x, y, d, q, top, wide):
        """Nothing may stand in front of the box, nor close to the camera, for any turn of it."""
        p = np.array([x, y, -d]); T = p + (0, top * q, 0); W = max(.02, wide * q)
        if np.linalg.norm(s.path - (p + T) / 2, axis=1).min() < 1.5 + top * q * .5: return False
        for e, r, u, f, half, low in s.eyes:
            for P in (T, (p + T) / 2):
                w = (P - e) @ f
                if .2 < w < FAR + .3 and abs((P - e) @ r) - W < half * w * 1.03 and (P - e) @ u + W * .3 > low * w: return False
        return True
    def put(s, name, x, d, q, yaw=None, tilt=(0, 0), y=None, lod=None, sink=.03, tint=0, check=True, phase=None, sway=1.0):
        """One more copy: q = half its height; y = its foot (the ground when left out). Returns False when it would hide the box."""
        P = s.props[name]; yaw = s.rnd.uniform(0, 360) if yaw is None else yaw; g = float(s.height(x, d)) - 1 if y is None else y
        if check and not s.free(x, g, d, q, P.top + 1, P.wide): return False
        near = np.linalg.norm(s.path - (x, g + q, -d), axis=1).min() / max(q, .05) if lod is None else 0; lod = lod if lod is not None else (0 if near < 26 else 1 if near < 70 else 2)
        s.copies.append(dict(name=name, lod=min(lod, len(P.tris) - 1), p=np.array([x, g + q - sink * q, -d]), q=q, yaw=yaw, tilt=tilt, tint=tint, phase=s.rnd.uniform() if phase is None else phase, sway=sway)); return True
    def solid(s, name, x, d, q, yaw=0, y=None, tilt=(0, 0), sink=.03, lod=0): g = float(s.height(x, d)) - 1 if y is None else y; s.solids.append((name, lod, np.array([x, g + q - sink * q, -d]), q, yaw, tilt))
    def lamp(s, x, y, d, power, color, r=.1, when='night'): getattr(s, when).lamps.append((np.array([x, y, -d]), power / (4 * math.pi), hexlin(color), r))     # watts as in Blender
    def halo(s, x, y, d, size, color, k, when='night', wander=0, twinkle=0): s.halos.append((x, y, -d, size, *hexlin(color) * k, dict(day=0, night=1, both=2)[when], wander, twinkle, s.rnd.uniform()))
    def sky_thing(s, name, az, el, r, q, yaw=None, lod=0, **k):
        """Something in the sky: azimuth and height in degrees as seen from the middle of the camera's way."""
        a, h = math.radians(az), math.radians(el); p = np.array([r * math.sin(a) * math.cos(h), r * math.sin(h) + .6, -r * math.cos(a) * math.cos(h)]); return s.put(name, p[0], -p[2], q, -az if yaw is None else yaw - az, y=p[1] - q, lod=lod, sink=0, check=False, **k)
    # ---- the mesh of the ground: fine near the middle, coarser outside, always the same size on the screen
    def terrain(s):
        fine, r0 = (.10, 7.0) if FAST else (.052, 6.2); NA = int(2 * math.pi * r0 / fine / 1.25); R = [0.0, .12]
        while R[-1] < s.reach: R.append(R[-1] + (fine if R[-1] < r0 else R[-1] * fine / r0 * 1.15))
        R = np.array(R); A = np.arange(NA) * 2 * math.pi / NA; r, a = np.meshgrid(R[1:], A, indexing='ij'); x, d = r * np.sin(a), r * np.cos(a); h, c = s.ground(x, d); n1, n2 = r.shape; h0, c0 = s.ground(np.zeros(1), np.zeros(1)); e = np.maximum(.01, r * .004)
        nx, nd = (s.ground(x + e, d)[0] - s.ground(x - e, d)[0]) / (2 * e), (s.ground(x, d + e)[0] - s.ground(x, d - e)[0]) / (2 * e); n = np.stack([-nx, np.ones_like(nx), nd], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); v = np.stack([x, h - 1, -d], -1).reshape(-1, 3); v = np.vstack([v, [(0, h0[0] - 1, 0)]]); n = np.vstack([n.reshape(-1, 3), [(0, 1, 0)]]); c = np.vstack([c.reshape(-1, 3), c0.reshape(1, 3)])
        i, j = np.meshgrid(np.arange(n1 - 1), np.arange(n2), indexing='ij'); k = (j + 1) % n2; q = lambda i, j: (i * n2 + j).ravel(); T = np.vstack([np.stack([q(i, j), q(i, k), q(i + 1, j)], 1), np.stack([q(i, k), q(i + 1, k), q(i + 1, j)], 1)]); m = n1 * n2; T = np.vstack([T, np.stack([np.full(n2, m), (np.arange(n2) + 1) % n2, np.arange(n2)], 1)])
        mid = v[T].mean(1); az = np.degrees(np.abs(np.arctan2(mid[:, 0], -mid[:, 2]))); rr = np.hypot(mid[:, 0], mid[:, 2]); T = T[(rr < 9.5) | (az < s.wide)]; f = np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]); T = T if f[:, 1].mean() > 0 else T[:, ::-1]; used = np.unique(T); to = np.zeros(len(v), 'i4'); to[used] = range(len(used)); return v[used], n[used], c[used], to[T]
    def fogged(s, p): r = np.hypot(p[:, 0], p[:, 2]); return 1 - np.exp(-(r / s.fog[0]) ** s.fog[1])
    def export(s, out):
        t0 = time.time(); L = (s.day, s.night); gv, gn, gc, gt = s.terrain(); V, N, A, T, E = [gv], [gn], [gc], [gt], [np.zeros((len(gv), 1))]; base = len(gv); stat = base; own = [np.zeros(len(gv), 'i4')]
        made = [np.zeros((len(gv), 4), int)]; stuff = s.extra.pop('stuff', None)
        for name, lod, p, q, yaw, tilt in s.solids:                      # single things: part of the same mesh
            m = s.props[name].lod(lod); made.append(made_of(m, name, turn(yaw), stuff) if stuff is not None else np.zeros((len(m['v']), 4), int)); v, n = place(m, p, q, yaw, tilt); V.append(v); N.append(n); A.append(m['c']); T.append(m['t'] + base); E.append((m['m'] == 2)[:, None] * 1.0); base += len(m['v']); own.append(np.full(len(m['v']), 1 + len(own)))
        stat = base; groups = {}
        leafy = lambda k: getattr(s.props[k['name']], 'leafy', False)
        for k in s.copies: k['lod'] = 0 if leafy(k) else k['lod']; k['m'] = s.props[k['name']].probe() if leafy(k) else s.props[k['name']].lod(k['lod']); groups.setdefault((k['name'], k['lod']), []).append(k)
        for k in s.copies: m = k['m']; v, n = place(m, k['p'], k['q'], k['yaw'], k['tilt']); k['at'] = base; V.append(v); N.append(n); A.append(m['c'] * (1 + k['tint'])); T.append(m['t'] + base); E.append((m['m'] == 2)[:, None] * 1.0); base += len(m['v'])
        V, N, A, T, E = np.vstack(V), np.vstack(N), np.clip(np.vstack(A), 0, 1), np.vstack(T), np.vstack(E); t1 = time.time(); eps = .006; VO, TO, RO, nv = [], [], [], len(V)
        for k in s.copies:                                               # leaves throw shade in small spots, but nobody asks how much light they get: `probe` does it for them
            if leafy(k): v, t = s.props[k['name']].shade(); VO.append(place(dict(v=v, n=np.tile((0., 1, 0), (len(v), 1))), k['p'], k['q'], k['yaw'], k['tilt'])[0]); TO.append(t + nv); nv += len(v); RO.append(np.tile(np.hstack([k['m']['c'].mean(0) * (l.sun * .30 + l.low * .45) for l in L]), (len(v), 1)))
        RO = np.vstack(RO) if RO else np.zeros((0, 6)); rays = Rays(np.vstack([V, *VO]), np.vstack([T, *TO]))
        print(f'{s.id}: {len(gv)} points of ground, {len(s.copies)} copies, {base} vertices and {len(T)} triangles in all, {t1 - t0:.0f} s', flush=True)
        D = [rays.sun(V, N, disc(l.dir, l.soft, 12 if FAST else 32), eps, .16) for l in L]; dirs = ball_dirs(120 if FAST else 420); lamp = [np.zeros((len(V), 3)) for _ in L]
        for l, q in zip(L, lamp):
            for at, e, c, r in l.lamps: near = np.linalg.norm(V - at, axis=1) < 14; q[near] += rays.lamp(V[near], N[near], at, r, eps)[:, None] * e / math.pi * c
        glow = [E * A * l.shine for l in L]; R = np.hstack([A * (d[:, None] * l.sun + q) + g for l, d, q, g in zip(L, D, lamp, glow)]); q = rays.gather(V, N, dirs, eps, np.vstack([R, RO])); sky = [l.low * (q[:, :1] - q[:, 1:2]) + l.top * q[:, 1:2] for l in L]
        R = np.hstack([A * (d[:, None] * l.sun + p + k + q[:, 2 + 3 * i:5 + 3 * i]) + g for i, (l, d, p, g, k) in enumerate(zip(L, D, lamp, glow, sky))]); R = np.vstack([R, RO]); q2 = rays.gather(V, N, dirs, eps, R); t2 = time.time()
        # finished colours of ground and single things
        sm = lambda a: s.smooth(a, gt, len(gv)); light = [sm(d[:stat, None] * l.sun + p[:stat] + k[:stat] + q2[:stat, 2 + 3 * i:5 + 3 * i]) for i, (l, d, p, k) in enumerate(zip(L, D, lamp, sky))]; fog = s.fogged(V[:stat])[:, None]; col = [(A[:stat] * e + g[:stat]) * (1 - fog) + l.fog * fog for e, g, l in zip(light, glow, L)]
        parts, body = [], []; show = lambda c: srgb(c)
        def static(name, idx, tris, most, w=1.0):
            u = np.unique(idx); to = np.zeros(stat, 'i4'); to[u] = range(len(u)); t = to[idx]; v = V[u]; r = np.hypot(v[:, 0], v[:, 2]); k = np.ones(len(r)) if getattr(s, 'whole', 0) else np.where(r < 3, 1, 3 * (1 + np.log(np.maximum(r, 3) / 3)) / np.maximum(r, 1e-6)); vv = v * k[:, None]; att = np.hstack([N[u] * .05, show(col[0][u]) * .16 * w, show(col[1][u]) * .16 * w]); o, t, err = simplify(vv, t, att, tris, most); o = u[o]; v = V[o]
            lo, hi = v.min(0), v.max(0); size = float((hi - lo).max()); bits = 16 if size > 40 else 14; ten = lambda c: np.clip(np.round(np.sqrt(np.clip(c / 2, 0, 1)) * 1023), 0, 1023).astype('i4'); gloss = np.zeros(len(o))
            spec = np.stack([np.clip(D[0][o], 0, 1), np.clip(D[1][o], 0, 1), q2[o, 0], gloss], 1) * (1 - fog[o]); cols = [codes(t), planes(np.round((v - lo) / size * ((1 << bits) - 1)).astype('i4'), 16), planes(np.round(octa(N[o]) * 511).astype('i4') + 512, 16), planes(ten(col[0][o]), 16), planes(ten(col[1][o]), 16), planes(np.round(spec * 255).astype('i4'))]
            if name == 'things' and stuff is not None: cols.append(planes(np.vstack(made)[o]))
            b = b''.join(cols); body.append(b); parts.append(dict(kind='static', name=name, v=len(o), t=len(t), lo=r5(lo), size=round(size, 5), bits=bits, **(dict(stuff=1) if len(cols) > 6 else {}))); print(f'  {name}: {len(idx)} -> {len(t)} triangles, {len(o)} vertices, error {err:.4f}, {len(gzip.compress(b)) // 1024} KB (' + ' '.join(str(len(gzip.compress(c)) // 1024) for c in cols) + ')', flush=True)
        ground = T[(T < len(gv)).all(1)]; mid = np.hypot(*V[ground].mean(1)[:, [0, 2]].T); st = T[(T < stat).all(1) & (T >= len(gv)).all(1)]
        if len(st): static('things', st, s.extra.get('things', len(st)), 65000)
        part_ = .90 if getattr(s, 'whole', 0) else .62; static('near', ground[mid < 12.9 if part_ > .8 else mid < 11], s.budget * part_, 65000); static('far', ground[mid >= 12.9 if part_ > .8 else mid >= 11], s.budget * (1 - part_), 65000)
        # copies: how much of the sun and of the sky reaches each of them, and what the clay around throws on it
        for (name, lod), ks in sorted(groups.items()):
            m = ks[0]['m']; P = s.props[name]; n = len(m['v']); h = np.clip((m['v'][:, 1] + 1) / 2, 0, 1); rows = []
            for k in ks:
                a = slice(k['at'], k['at'] + n); lohi = lambda got, want: fit(got, want, h); sun = [lohi(D[i][a], shares(m['co'], math.radians(l.yaw - k['yaw']))) for i, l in enumerate(L)]; sk = lohi(q2[a, 0], m['sky']); w = np.maximum(1 - m['sky'], .03); b = [np.clip(((q2[a, 2 + 3 * i:5 + 3 * i] + .0) * w[:, None]).sum(0) / (w * w).sum() + lamp[i][a].mean(0) * 1.6, 0, 2) for i in range(2)]
                if P.move == 'drift': sun, sk, b = [np.array([.8, .8])] * 2, np.array([.8, .8]), [l.low * .95 for l in L]      # clouds: nothing in the way, and as bright from below
                f = s.fogged(k['p'][None])[0]; rows.append((*k['p'], k['q'], k['yaw'] % 360 / 360, k['tilt'][0], k['tilt'][1], k['phase'], *sun[0], *sun[1], *sk, f if P.move != 'drift' else s.extra.get('cloudfog', 0), k['tint'] * 2 + .5, *np.sqrt(b[0] / 2), k['sway'], *np.sqrt(b[1] / 2), 0))
            rows = np.array(rows); rows = rows[np.argsort(np.arctan2(rows[:, 0], -rows[:, 2] + 7))]
            if leafy(ks[0]): b, i = leaves_(P, name, rows); body.append(b); parts.append(i); continue
            lo, hi = m['v'].min(0), m['v'].max(0); size = float((hi - lo).max()); band = [float(np.abs(m['co'][:, :1]).max()), float(np.abs(m['co'][:, 1:]).max())]; sg = lambda a: np.round(np.clip(a, -1, 1) * 127).astype('i4') + 128; un = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('i4'); gl = np.where(m['m'] == 1, 1.0, np.where(m['m'] == 2, .0, .35))
            b = b''.join([codes(m['t']), planes(np.round((m['v'] - lo) / size * 4095).astype('i4'), 16), planes(np.round(octa(m['n']) * 127).astype('i4') + 128, 16), planes(un(np.hstack([np.sqrt(np.clip(m['c'], 0, 1)), (m['m'] == 2)[:, None] * 1.0]))), planes(sg(np.hstack([m['co'][:, :1] / band[0], m['co'][:, 1:] / band[1]]))), planes(un(np.stack([m['sky'], m['high'], m['floor'], gl], 1))),
                f4(rows[:, :4]).tobytes(), np.round(rows[:, 4:8] * 32767).clip(-32768, 32767).astype('<i2').tobytes(), un(rows[:, 8:]).astype('u1').tobytes()]); body.append(b); parts.append(dict(kind='copies', name=name, move=P.move, v=n, t=len(m['t']), n=len(ks), lo=r5(lo), size=round(size, 5), band=r5(band), sun=P.height)); print(f'  {name}.{lod}: {len(ks)} copies of {len(m["t"])} triangles, {len(gzip.compress(b)) // 1024} KB', flush=True)
        if getattr(s, 'grid', None):                                     # 5.0: a map of the ground for things that move about: height, kind; light above it (sun, moon, sky, from below by day and by night)
            n_, half_, hh, kind = s.grid; m_ = n_ // 2; g = np.linspace(-half_, half_, m_); X, D_ = np.meshgrid(g, g); y = np.maximum(s.height(X, D_), s.extra.get('level', -9) + 1) - 1 + .42; p = np.stack([X.ravel(), y.ravel(), -D_.ravel()], 1); up = np.tile([0., 1, 0], (len(p), 1)); vis = [rays.sun(p, np.tile(l.dir, (len(p), 1)), disc(l.dir, .2, 12 if FAST else 24), .01, .3) for l in L]; q_ = rays.gather(p, up, dirs, .01, R); lowq = rays.gather(p, -up, dirs, .01, R)
            un_ = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('i4'); b = b''.join([planes(np.round((hh.ravel() + 2) * 8192).astype('i4'), 16), planes(kind.ravel().astype('i4')), planes(un_(np.stack([vis[0], vis[1], q_[:, 0]], 1))), planes(un_(np.sqrt(np.clip(lowq[:, 2:8] / 2, 0, 1))))]); body.append(b); parts.append(dict(kind='grid', name='map', v=0, t=0, n=n_, half=half_, lo=[], size=1)); print(f'  map: {len(gzip.compress(b)) // 1024} KB', flush=True)
        if getattr(s, 'turf', None): b, i = s.lawn_(gv, [a[:len(gv)] for a in col], [d[:len(gv)] for d in D]); body.append(b); parts.append(i)
        if getattr(s, 'sheet', None): import leaves as LV; s.extra['sheet'] = LV.lifted(s.sheet, out)
        if s.halos: b = f4(s.halos).tobytes(); body.append(b); parts.append(dict(kind='halos', name='halos', v=0, t=0, n=len(s.halos)))
        gm = np.hypot(V[:len(gv), 0], V[:len(gv), 2]) < 3; sky3 = lambda l: [[round(z, 4), *r5(hexlin(c))] for z, c in l.sky]; look = lambda i, l: dict(sun=r5(l.sun), dir=r5(l.dir), yaw=l.yaw, top=r5(l.top), low=r5(l.low), fog=r5(l.fog), shine=l.shine, sky=sky3(l), glow=[[*r5(hexlin(c)), t, k] for c, t, k in l.glow], floor=r5(col[i][:len(gv)][gm].mean(0)), alb=r5(A[:len(gv)][gm].mean(0)))
        head = dict(id=s.id, body=s.body, day=look(0, L[0]), night=look(1, L[1]), parts=parts, sway=s.sway, **s.extra); j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b''.join(body), 9, mtime=0); os.makedirs(out, exist_ok=True); open(f'{out}/{s.id}.new', 'wb').write(data); os.replace(f'{out}/{s.id}.new', f'{out}/{s.id}.bin')
        tr = sum(p['t'] * p.get('n', 1) for p in parts); print(f'{s.id}: {tr} triangles, {len(parts)} parts, {len(data) / 1024:.0f} KB; {t1 - t0:.0f} s props, {t2 - t1:.0f} s rays, {time.time() - t0:.0f} s in all', flush=True)
    def lawn_(s, gv, col, sun):
        """The map of the grass: how much, how high, how many flowers, which; the ground from above by day and by night (the roots take its colour), with the share of the sun; how high it is."""
        import leaves as LV
        from scipy.ndimage import gaussian_filter
        g = s.turf; x0, d0, x1, d1 = g['box']; W, H = int((x1 - x0) / g['step']) // 4 * 4, int((d1 - d0) / g['step']) // 4 * 4; X, Z = np.meshgrid(np.linspace(x0, x1, W), np.linspace(-d1, -d0, H)); y = s.height(X, -Z) - 1; M = np.stack([np.clip(np.broadcast_to(a, X.shape), 0, 1) for a in g['where'](X, -Z)], -1); lo, hi = float(y.min()), float(y.max()); n = 256; A = np.hstack([np.sqrt(np.clip(col[0] / 2, 0, 1)), np.clip(sun[0], 0, 1)[:, None], np.sqrt(np.clip(col[1] / 2, 0, 1)), np.clip(sun[1], 0, 1)[:, None]])
        u, v = (gv[:, 0] - x0) / (x1 - x0) * n - .5, (gv[:, 2] + d1) / (d1 - d0) * n - .5; ok = (u > -.5) & (u < n - .5) & (v > -.5) & (v < n - .5); u, v, A = u[ok], v[ok], A[ok]; P, w = np.zeros((n + 2, n + 2, 8)), np.zeros((n + 2, n + 2)); i, j = np.floor(u).astype(int), np.floor(v).astype(int); a, b = u - i, v - j
        for di, dj, k in ((0, 0, (1 - a) * (1 - b)), (1, 0, a * (1 - b)), (0, 1, (1 - a) * b), (1, 1, a * b)): np.add.at(w, (j + dj + 1, i + di + 1), k); np.add.at(P, (j + dj + 1, i + di + 1), A * k[:, None])
        P, w = P[1:-1, 1:-1], w[1:-1, 1:-1]; soft = np.stack([gaussian_filter(P[..., c], 2) for c in range(8)], -1) / np.maximum(gaussian_filter(w, 2), 1e-6)[..., None]; P = np.where((w > .05)[..., None], P / np.maximum(w, 1e-6)[..., None], soft); un = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('i4')
        b = b''.join([planes(un(M).reshape(-1, 4)), planes(np.round((y - lo) / (hi - lo) * 65535).astype('i4').ravel(), 16), planes(un(P).reshape(-1, 8))]); U = LV.uv(s.sheet); size = lambda c: LV.CELLS[c][1] / LV.CELLS[c][0]; print(f'  grass: {W} x {H}, {M[..., 0].mean():.2f} covered, about {int(M[..., 0].mean() * (x1 - x0) * (d1 - d0) * g["many"])} tufts, {len(gzip.compress(b)) // 1024} KB', flush=True)
        return b, dict(kind='lawn', name='lawn', v=0, t=0, n=0, map=[W, H], pic=n, box=[x0, -d1, x1, -d0], rise=[round(lo, 4), round(hi - lo, 4)], many=g['many'], side=g['side'], reach=g['reach'], lo=[], size=g['size'], grass=[[*r5(U[c]), 1.12, round(1.12 * size(c), 3)] for c in g['grass']], flowers=[[*r5(U[c]), .86, .86, *r5(np.sqrt(hexlin(q)))] for c, q in g['flowers']])
    def smooth(s, a, t, n, k=2):
        """Takes the last unrest out of the light of the ground."""
        i = np.concatenate([t[:, 0], t[:, 1], t[:, 2], t[:, 1], t[:, 2], t[:, 0]]); j = np.concatenate([t[:, 1], t[:, 2], t[:, 0], t[:, 0], t[:, 1], t[:, 2]]); w = np.bincount(i, minlength=n).astype(float); a = a.copy()
        for _ in range(1 if FAST else k): b = np.stack([np.bincount(i, a[j, c], n) for c in range(3)], 1) / w[:, None]; a[:n] = a[:n] * .5 + b * .5
        return a
def made_of(m, name, R, stuff):
    """What a single thing is made of (stuffs.py), four small numbers a point. stuff: {name of the prop: how the model is called there, or '=kind' for all of it but its windows}."""
    import circuit, stuffs; how = stuff.get(name, name); w = circuit.stuff_of(m, how if how[0] != '=' else name, R)
    if how[0] == '=': w = w.copy(); w[(w[:, 0] < 8.5) | (w[:, 0] > 11.5), 0] = stuffs.KINDS[how[1:]]
    return w
def leaves_(P, name, rows):
    """A plant of real leaves: its sizes (near, in the middle, far away), then its copies, 40 bytes each as those of the other things."""
    M = [P.lod(i) for i in range(len(P.tris))]; box = np.vstack([m['v'] for m in M]); lo = box.min(0) - .02; size = float((box.max(0) - lo).max()) + .04; band = [max(float(np.abs(m['co'][:, 0]).max()) for m in M), max(float(np.abs(m['co'][:, 1:]).max()) for m in M)]; out, lods = [], []; sg = lambda a: np.round(np.clip(a, -1, 1) * 127).astype('i4') + 128; un = lambda a, k=255: np.round(np.clip(a, 0, 1) * k).astype('i4')
    for m in M:
        u, first = np.unique(m['t'].ravel(), return_index=True); o = u[np.argsort(first)]; to = np.zeros(len(m['v']), 'i4'); to[o] = range(len(o)); g = lambda k: m[k][o]; uv = g('u')
        out.append(b''.join([codes(to[m['t']]), planes(un((g('v') - lo) / size, 65535), 16), planes(sg(np.hstack([octa(g('n')), octa(g('d'))]))), planes(un(np.hstack([np.sqrt(np.clip(g('c'), 0, 1)), g('loose')[:, None]]))), planes(sg(np.hstack([g('co')[:, :1] / band[0], g('co')[:, 1:] / band[1]]))), planes(un(np.stack([g('sky'), g('high'), g('floor'), g('thin')], 1))),
            planes(un(np.stack([np.where(uv[:, 0] >= 2, uv[:, 0] - 1, uv[:, 0]) / 2, uv[:, 1]], 1), 65535), 16)])); lods.append([len(o), len(m['t'])])
    b = b''.join(out) + f4(rows[:, :4]).tobytes() + np.round(rows[:, 4:8] * 32767).clip(-32768, 32767).astype('<i2').tobytes() + un(rows[:, 8:]).astype('u1').tobytes(); print(f'  {name}: {len(rows)} plants of ' + ' / '.join(str(t) for _, t in lods) + f' triangles, {len(gzip.compress(b)) // 1024} KB', flush=True)
    return b, dict(kind='leaves', name=name, move=P.move, v=lods[0][0], t=lods[0][1], n=len(rows), lods=lods, lo=r5(lo), size=round(size, 5), band=r5(band), see=list(P.see), high=round(float(box[:, 1].max()) + 1, 3), wide=round(float(np.abs(box[:, [0, 2]]).max()), 3))
def fit(got, want, h):
    """got = want x (low + (high - low) x height): the two numbers."""
    a, b = want * (1 - h), want * h; M = np.array([[a @ a, a @ b], [a @ b, b @ b]]); r = want @ want + 1e-6; M += np.eye(2) * r * .02; k = (got @ want) / r; q = np.linalg.solve(M, np.array([a @ got, b @ got]) + r * .02 * k); return np.clip(q / 1.25, 0, 1)
def r5(a): return [round(float(x), 5) for x in np.ravel(a)]
def octa(n):
    n = n / np.abs(n).sum(1, keepdims=True); a = n[:, :2].copy(); k = n[:, 2] < 0; s = np.where(a >= 0, 1, -1); a[k] = ((1 - np.abs(a[:, ::-1])) * s)[k]; return a
def planes(a, bits=8):
    """Differences to the vertex before, zigzag, low and high bytes apart: small numbers that gzip well."""
    out = []
    for col in np.atleast_2d(np.asarray(a).T):
        d = np.diff(col.astype('i4'), prepend=0); d = (d + (1 << bits - 1)) % (1 << bits) - (1 << bits - 1); z = np.where(d < 0, -2 * d - 1, 2 * d).astype('u4'); out.append((z & 255).astype('u1'))
        if bits > 8: out.append((z >> 8).astype('u1'))
    return np.concatenate(out).tobytes()
def codes(t):
    """Indices as distance from the highest one so far (0 = a new vertex)."""
    out, top = np.empty(t.size, 'u4'), 0
    for i, x in enumerate(t.ravel()): out[i] = top - x; top += x == top
    return np.concatenate([(out & 255).astype('u1'), (out >> 8).astype('u1')]).tobytes()
def part(r, bone, take=True, at=(0, 0, 0)):
    """The clay of one bone of a meshed toy (or all but that), moved so that `at` is its middle: for sails, wheels, doors."""
    k = r['bones'].index(bone); q = (r['b'] == k) == take; t = r['t'][q[r['t']].all(1)]; u = np.unique(t); to = np.zeros(len(q), 'i4'); to[u] = range(len(u)); return dict(v=r['v'][u] - np.array(at, 'f4'), n=r['n'][u], c=r['c'][u], m=r['m'][u], b=r['b'][u], t=to[t], bones=r['bones'], pivots=r['pivots'], up=r['up'])
def smooth_line(pts, n=16): return np.array([p[:2] for p in curve([(x, y, 0, 0) for x, y in pts], n)])
def beside(x, d, line):
    """Distance of points from a line on the ground, and how far along the line (0..1)."""
    x, d = np.asarray(x, float), np.asarray(d, float); best, at = np.full(x.shape, 1e9), np.zeros(x.shape); n = len(line) - 1
    for i in range(n): a, b = line[i], line[i + 1]; e = b - a; t = np.clip(((x - a[0]) * e[0] + (d - a[1]) * e[1]) / (e @ e + 1e-12), 0, 1); q = np.hypot(x - a[0] - t * e[0], d - a[1] - t * e[1]); k = q < best; best = np.where(k, q, best); at = np.where(k, (i + t) / n, at)
    return best, at
def dotmesh(c, mat='clay', flat=.8): t = Toy('dot'); t.lump(c, ell((0, 0, 0), (1, flat, 1)), rough=0, mat=mat); return t
