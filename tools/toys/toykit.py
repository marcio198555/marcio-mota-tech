"""Sculpting kit for the Fletch toys: a toy is a handful of clay lumps, each lump a soft union of simple shapes.
x right, y up, z towards the player. A toy fills about -1..1 in x and y and stands on y = -1."""
import ctypes, math, os, numpy as np
D = os.path.dirname(os.path.abspath(__file__)); L = ctypes.CDLL(D + '/libsdf.so')
OP = np.dtype([('type', 'i4'), ('mode', 'i4'), ('off', 'i4'), ('n', 'i4'), ('k', 'f4'), ('m', 'f4', 12), ('p', 'f4', 8)])
class CM(ctypes.Structure): _fields_ = [('v', ctypes.c_void_p), ('nrm', ctypes.c_void_p), ('t', ctypes.c_void_p), ('nv', ctypes.c_int), ('nt', ctypes.c_int)]
F = ctypes.c_float; PT = ctypes.c_void_p
PAL = dict(ink='#2A304E', slate='#646F92', steel='#8E9ABA', cool='#B3BFDA', pale='#D8E1F2', white='#FFFFFF', wine='#B3203C', red='#EE3E42', coral='#FF7F72', rust='#DE5B1C', orange='#FF8629', amber='#FFB04A',
  gold='#F2A51C', yellow='#FFCD38', lemon='#FFEC9C', cream='#FFF3D9', sand='#F4D3A0', dune='#D6A56C', tan='#C08350', brown='#9A5C38', cocoa='#693C2C', lime='#B5E352', green='#62C746', leaf='#2F9A45', forest='#1E6E45',
  aqua='#7EF0DC', teal='#27B3A6', ice='#CDEFFF', sky='#79CCFF', blue='#3194F2', royal='#2263C8', navy='#2B4587', blush='#FFD0DC', pink='#FF9DC2', hot='#EE4F97', plum='#B32B73', lilac='#D3BDFF', violet='#9C6EF3', grape='#6B42C6', bead='#14182C')
# who is shown at an angle (degrees): from the front nobody would know them
TURN = dict(fish=-46, dolphin=-42, whale=-30, plane=-36, bus=30, train=-30, tractor=-30, car=24)
# the glow in the eyes of every toy
IRIS = dict(fox='#E08A1E', panda='#5B8DEF', penguin='#3FA7E8', lion='#C9781C', rabbit='#C45BB8', koala='#6FA04A', owl='#E0901A', catface='#58B04A', dogface='#A8642A', teddy='#B06A28', unicorn='#8A6BFF', octopus='#C86BFF', whale='#46C4FF', dolphin='#3FD0E8', bee='#C98A1E',
  heart='#FF6B8A', ghost='#7C8CFF', shell='#E86BB0', snowman='#4FA8E8', apple='#D0522E', strawberry='#D0522E', cherries='#D0522E', avocado='#6E9A2E', gem='#46C4FF', gift='#46C4FF', ufo='#46D08A', castle='#6B8CFF', house='#C9781C', santa='#4FA8E8', tree='#58B04A', rocket='#5B8DEF', plane='#4FA8E8')
def lin(c):
    c = PAL.get(c, c); r = np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(r <= .04045, r / 12.92, ((r + .055) / 1.055) ** 2.4)
def rotm(r):
    a, b, c = np.radians(r); ca, sa, cb, sb, cc, sc = math.cos(a), math.sin(a), math.cos(b), math.sin(b), math.cos(c), math.sin(c)
    return np.array([[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]) @ np.array([[cb, 0, sb], [0, 1, 0], [-sb, 0, cb]]) @ np.array([[1, 0, 0], [0, ca, -sa], [0, sa, ca]])
def _p(t, p=(0, 0, 0), rot=(0, 0, 0), par=(), pts=None, n=0, k=None):
    R = rotm(rot) if len(np.shape(rot)) == 1 else np.array(rot); m = np.zeros((3, 4)); m[:, :3] = R.T; m[:, 3] = -R.T @ np.array(p, float)
    return dict(t=t, m=m, p=list(par), pts=None if pts is None else np.array(pts, np.float32).ravel(), n=n, k=k, mode=0)
def ell(p, r, rot=(0, 0, 0), k=None): return _p(1, p, rot, r, k=k)
def ball(p, r, k=None): return _p(1, p, (0, 0, 0), (r, r, r), k=k)
def box(p, h, r=.06, rot=(0, 0, 0), k=None): return _p(2, p, rot, (*h, r), k=k)
def cyl(p, R, h, r=.04, rot=(0, 0, 0), ripple=(0, 0), k=None): return _p(3, p, rot, (R, h, r, *ripple), k=k)
def cone(p, r1, r2, h, r=.04, rot=(0, 0, 0), ripple=(0, 0), k=None): return _p(4, p, rot, (r1, r2, h, r, *ripple), k=k)
def cap(a, b, ra, rb=None, k=None): return _p(5, par=(*a, ra, *b, ra if rb is None else rb), k=k)
def tor(p, R, r, rot=(0, 0, 0), flat=1, k=None): return _p(6, p, rot, (R, r, flat), k=k)
def arc(p, R, r, half, rot=(0, 0, 0), k=None): return _p(7, p, rot, (R, r, math.radians(half)), k=k)   # opening half-angle around +y, in the xy plane
def ext(p, pts, hz, r=.04, rot=(0, 0, 0), k=None): return _p(8, p, rot, (hz, r), pts, len(pts), k)
def lathe(p, prof, r=.02, rot=(0, 0, 0), ripple=(0, 0), k=None):
    pr = [(x, y) for x, y in prof]; pr = pr + [(-x, y) for x, y in reversed(pr)]; return _p(9, p, rot, (r, *ripple), pr, len(pr), k)
def tube(pts, join=.02, k=None): return _p(10, par=(join,), pts=pts, n=len(pts), k=k)
def pil(p, pts, hz, bulge, rot=(0, 0, 0), k=None): return _p(12, p, rot, (hz, bulge), pts, len(pts), k)
def half(p, nrm, k=None):
    n = np.array(nrm, float); n /= np.linalg.norm(n); a = np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); return _p(11, p, np.array([n, a, np.cross(n, a)]).T, k=k)
def cut(o, k=.03): return dict(o, mode=1, k=k)
def keep(o, k=.03): return dict(o, mode=2, k=k)
def mir(o): m = o['m'].copy(); m[:, 0] *= -1; return dict(o, m=m)
def both(*o): return [x for q in o for x in (q, mir(q))]
def curve(pts, n=14):                                  # smooth line through (x, y, z, r) points (Catmull-Rom)
    P = np.array(pts, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = P[i - 1:i + 3]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return [tuple(x) for x in out] + [tuple(P[-2])]
def flat(l):
    r = []
    for x in l: r += flat(x) if isinstance(x, (list, tuple)) else [x]
    return r
def pack(prims, k=.1):
    prims = flat(prims); a = np.zeros(len(prims), OP); P, off = [], 0
    for i, o in enumerate(prims):
        a[i]['type'], a[i]['mode'], a[i]['k'], a[i]['n'] = o['t'], o['mode'], k if o['k'] is None else o['k'], o['n']; a[i]['m'] = o['m'].astype('f4').ravel(); a[i]['p'][:len(o['p'])] = o['p']
        if o['pts'] is not None: a[i]['off'] = off; P.append(o['pts']); off += len(o['pts'])
    return a, (np.concatenate(P) if P else np.zeros(4, 'f4')).astype('f4')
def ev(ops, P, v, amp=0, fr=1):
    v = np.ascontiguousarray(v, 'f4'); out = np.empty(len(v), 'f4'); L.eval(ops.ctypes.data_as(PT), len(ops), P.ctypes.data_as(PT), F(amp), F(fr), v.ctypes.data_as(PT), len(v), out.ctypes.data_as(PT)); return out
class Toy:
    def __init__(s, name, ground=-1.0): s.name, s.lumps, s.bones, s.ground, s.up, s.iris, s.turn = name, [], {'body': (0, -1, 0)}, ground, {}, IRIS.get(name, '#A8642A'), TURN.get(name, 0)
    def bone(s, name, pivot, on='body'): s.bones[name] = pivot; s.up[name] = on if on in s.bones else 'body'; return name
    def lump(s, color, *prims, k=.1, bone='body', mat='clay', rough=.007, freq=5, paint=(), solid=True):
        """paint: (color, [prims], softness) lays a second colour where those shapes cover the lump. solid=False: other parts are not placed on it."""
        ops, P = pack(prims, k); bone = bone if bone in s.bones else 'body'; l = dict(color=color, ops=ops, P=P, bone=bone, mat=mat, amp=rough, fr=freq, solid=solid, paint=[(c, *pack(q, .08), sf) for c, q, sf in paint]); s.lumps.append(l); return l
    def onto(s, x, y, lift=0, side=1):
        """The point of the surface that the player sees at x, y, and which way it faces."""
        z = np.linspace(1.6, -1.6, 801) * side; v = np.stack([np.full(801, x), np.full(801, y), z], 1); d = np.min([ev(l['ops'], l['P'], v) for l in s.lumps if l['solid']], 0); i = np.argmax(d < 0)
        if d[i] >= 0: raise ValueError(f'{s.name}: nothing at {x},{y}')
        q = v[i]; e = np.eye(3) * .01; f = lambda w: np.min([ev(l['ops'], l['P'], w) for l in s.lumps if l['solid']], 0); g = f(q + e) - f(q - e); g /= np.linalg.norm(g) + 1e-9; return q + g * lift, g
    def eye(s, x, y, r=.085, tall=1.22, color='bead', bone='head', name='eye', white=0, look=(0, 0), face=.55, iris=None, lid=0, mood=0, skin=None, big=1.3, wink=0, out=0):
        """A glass bead with a coloured glow in its lower half and two lights; white > 0 puts a white disc behind it. Both sides when x > 0.
        lid: how much of the eye a lid of clay covers (0..0.6); mood: the slant of the lid in degrees (+ kind or sad, - sly or cross)."""
        r = r * big; iris = iris or s.iris
        for sx in ((1, -1) if x > 0 else (1,)):
            q, g = s.onto(sx * x, y); q = q + np.array([0, 0, out]); f = g * (1 - face) + np.array([0, 0, 1]) * face; f /= np.linalg.norm(f); yaw, pit = math.degrees(math.atan2(f[0], f[2])), math.degrees(-math.asin(f[1])); R = rotm((0, yaw, 0)) @ rotm((pit, 0, 0)); b = s.bone(f'{name}{"L" if sx > 0 else "R"}', tuple(q), bone) if x > 0 else s.bone(name, tuple(q), bone)
            at = lambda dx, dy, dz: tuple(q + R @ np.array([dx, dy, dz]))
            if wink == sx: s.lump(color, tube(curve([(*at(u * r, r * .35 * (1 - u * u) - r * .1, r * .12), r * .19) for u in (-1, -.5, 0, .5, 1)], 5), .004), bone=b, rough=0, solid=False); continue   # a wink
            if white: s.lump('white', ell(at(0, 0, -.01), (r * white, r * white * tall, r * .5), R), bone=b, mat='gloss', rough=0, solid=False)
            lx, ly = look; z = r * .3 if white else 0
            glow = [(iris, [ell(at(lx * r, (ly - .70 * tall) * r, z + r * .30), (r * .84, r * .66 * tall, r * .60), R)], r * .80)] if iris else ()
            s.lump(color, ell(at(lx * r, ly * r, z), (r, r * tall, r * .5), R), bone=b, mat='gloss', rough=0, solid=False, paint=glow)
            s.lump('white', ell(at((lx - .30) * r, (ly + .40 * tall) * r, z + r * .40), (r * .35, r * .38, r * .16), R), ball(at((lx + .34) * r, (ly - .30 * tall) * r, z + r * .41), r * .15), k=0, bone=b, mat='light', rough=0, solid=False)
            if lid:
                m = math.radians(mood) * sx; up = R @ np.array([math.sin(m), math.cos(m), 0]); c = at(0, (1 - 2 * lid) * r * tall, 0); w = 1.14 * (white or 1)
                s.lump(skin or s.lumps[0]['color'], ell(at(0, 0, z * .5), (r * w, r * tall * w, r * .66 + z * .5), R), keep(half(c, tuple(-up)), .022), k=0, bone=b, rough=0, solid=False)
    def brow(s, x, y, w=.09, tilt=0, r=.022, c='cocoa', arch=.25, bone='head'):
        """Eyebrows: small rolls of clay over the eyes. tilt in degrees: + worried or kind, - cross or bold."""
        a = math.radians(tilt)
        for sx in (1, -1): s.line([(sx * (x + d * w * math.cos(a)), y - d * w * math.sin(a) + arch * w * (1 - d * d)) for d in (-1, 0, 1)], r, c, bone, sink=.25)
    def line(s, pts, r=.022, color='bead', bone='head', mat='clay', sink=.35, n=8, paint=()):
        """A thin roll of clay laid on the surface along x, y points."""
        P = curve([(x, y, 0, r) for x, y in pts], n) if len(pts) > 2 else [(x, y, 0, r) for x, y in pts]; w = [(*s.onto(a[0], a[1], r * (1 - 2 * sink))[0], r) for a in P]; return s.lump(color, tube(w, .005), bone=bone, mat=mat, rough=0, solid=False, paint=paint)
    def dot(s, x, y, r=.05, color='pink', bone='head', mat='clay', flat=.35, tall=1, solid=False):
        """A flat drop of clay pressed onto the surface."""
        q, g = s.onto(x, y); yaw, pit = math.degrees(math.atan2(g[0], g[2])), math.degrees(-math.asin(np.clip(g[1], -1, 1))); return s.lump(color, ell(tuple(q), (r, r * tall, r * flat), rotm((0, yaw, 0)) @ rotm((pit, 0, 0))), bone=bone, mat=mat, rough=.002, solid=solid)
    def smile(s, x=0, y=0, w=.12, h=.05, r=.016, bone='head', color='bead', sing=.105):
        """A smile, and under it a mouth that opens when the toy sings (bones smile and mouth)."""
        q, _ = s.onto(x, y); s.bone('smile', tuple(q), bone); s.line([(x - w, y + h), (x - w * .5, y + h * .2), (x, y), (x + w * .5, y + h * .2), (x + w, y + h)], r, color, 'smile')
        if sing: s.mouth(x, y + h * .4, sing, sing * .95, bone)
    def mouth(s, x, y, w=.09, h=.085, bone='head'):
        q, g = s.onto(x, y - h * .5); yaw, pit = math.degrees(math.atan2(g[0], g[2])), math.degrees(-math.asin(np.clip(g[1], -1, 1))); R = rotm((0, yaw, 0)) @ rotm((pit, 0, 0)); at = lambda a, b, c: tuple(q + R @ np.array([a, b, c])); s.bone('mouth', at(0, h, 0), bone)
        s.lump('#6A1430', ell(at(0, 0, 0), (w, h, .045), R), bone='mouth', rough=0, solid=False); s.lump('coral', ell(at(0, -h * .45, .012), (w * .62, h * .42, .045), R), bone='mouth', rough=0, solid=False)
    def cheeks(s, x, y, r=.07, color='coral', bone='head'):
        """Rosy cheeks: soft paint in the clay (a flat drop of clay where a lump has no paint left)."""
        try: q, _ = s.onto(x, y)
        except ValueError: return
        L = [l for l in s.lumps if l['solid']]; d = [abs(float(ev(l['ops'], l['P'], np.array([q]))[0])) for l in L]; l = L[int(np.argmin(d))]
        if len(l['paint']) >= 4: s.dot(x, y, r, color, bone, flat=.25); s.dot(-x, y, r, color, bone, flat=.25); return
        z = float(q[2]); l['paint'].append((color, *pack(both(ell((x, y, z), (r * 1.12, r * .88, r * 1.3))), .02), .085))
    def grin(s, x, y, w=.12, h=.10, bone='head', tongue=True, teeth=False, lift=.014, face=.7):
        """An open laughing mouth (bone smile: it makes way for the singing mouth)."""
        q, g = s.onto(x, y - h * .1); g = g * (1 - face) + np.array([0, 0, 1]) * face; g /= np.linalg.norm(g); yaw, pit = math.degrees(math.atan2(g[0], g[2])), math.degrees(-math.asin(np.clip(g[1], -1, 1))); R = rotm((0, yaw, 0)) @ rotm((pit, 0, 0)); at = lambda a, b, c: tuple(q + R @ np.array([a, b, c + lift])); s.bone('smile', at(0, h * .4, 0), bone)
        cutp = keep(half(at(0, h * .38, 0), tuple(R @ np.array([0, 1, 0]))), .02); s.lump('#6A1430', ell(at(0, h * .38, 0), (w, h, .04), R), cutp, bone='smile', rough=0, solid=False)
        if tongue: s.lump('coral', ell(at(0, -h * .42, .010), (w * .60, h * .34, .036), R), bone='smile', rough=0, solid=False)
        if teeth: s.lump('white', box(at(0, h * .30, .022), (w * .62, h * .11, .016), .014, R), bone='smile', rough=0, solid=False)
    def turned(s, yaw=None):
        """The same toy turned about its axis (fish, plane, bus: from the front nobody knows them). The film of the picture and the game take it like this; on the island they are not turned."""
        yaw = s.turn if yaw is None else yaw
        if not yaw: return s
        R = rotm((0, yaw, 0)); f = lambda ops: [o['m'].__setitem__(slice(None), np.hstack([o['m'].reshape(3, 4)[:, :3] @ R.T, o['m'].reshape(3, 4)[:, 3:]]).ravel().astype('f4')) for o in ops]
        for l in s.lumps:
            f(l['ops']); [f(p[1]) for p in l['paint']]
        s.bones = {k: tuple(R @ np.array(v, float)) for k, v in s.bones.items()}; return s
    def mesh(s, h=.014, dirs=0, reach=.7):
        """All lumps as one vertex list: v, n, rgb (linear), ao, bone, mat, and triangles."""
        V, N, C, T, B, M, base = [], [], [], [], [], [], 0; bn, mats = list(s.bones), ['clay', 'gloss', 'light', 'glass', 'metal']
        g = np.linspace(-1.7, 1.7, 69); G = np.stack(np.meshgrid(g, g, g, indexing='ij'), -1).reshape(-1, 3)
        for l in s.lumps:
            d = ev(l['ops'], l['P'], G); w = G[d < .06]
            if not len(w):
                f = np.linspace(-1.7, 1.7, 205); fine = np.stack(np.meshgrid(f, f, f, indexing='ij'), -1).reshape(-1, 3); d = ev(l['ops'], l['P'], fine); w = fine[d < .03]
                if not len(w): raise ValueError(f'{s.name}: empty lump {l["color"]}')
            lo, hi = w.min(0) - .07, w.max(0) + .07; size = float(np.max(hi - lo)); hh = min(h, max(size / 60, h / 4)); n = np.ceil((hi - lo) / hh).astype(int) + 1; m = CM(); lo = lo.astype('f4')
            L.mesh(l['ops'].ctypes.data_as(PT), len(l['ops']), l['P'].ctypes.data_as(PT), F(l['amp']), F(l['fr']), lo.ctypes.data_as(PT), F(hh), int(n[0]), int(n[1]), int(n[2]), ctypes.byref(m))
            v = np.ctypeslib.as_array(ctypes.cast(m.v, ctypes.POINTER(F)), (m.nv, 3)).copy(); q = np.ctypeslib.as_array(ctypes.cast(m.nrm, ctypes.POINTER(F)), (m.nv, 3)).copy(); t = np.ctypeslib.as_array(ctypes.cast(m.t, ctypes.POINTER(ctypes.c_int)), (m.nt, 3)).copy(); L.freemesh(ctypes.byref(m))
            c = np.repeat(lin(l['color'])[None], len(v), 0)
            for col, ops, P, sf in l['paint']: a = np.clip(.5 - ev(ops, P, v) / max(sf, 1e-3), 0, 1)[:, None]; a = a * a * (3 - 2 * a); c = c * (1 - a) + lin(col) * a
            V.append(v); N.append(q); C.append(c); T.append(t + base); B.append(np.full(len(v), bn.index(l['bone']))); M.append(np.full(len(v), mats.index(l['mat']))); base += len(v)
        r = dict(v=np.vstack(V), n=np.vstack(N), c=np.vstack(C).astype('f4'), t=np.vstack(T), b=np.concatenate(B), m=np.concatenate(M), bones=bn, pivots=np.array([s.bones[x] for x in bn], 'f4'), up=[bn.index(s.up[x]) if x in s.up else -1 for x in bn])
        if dirs:
            off, st, ops, P = 0, [0], [], []
            for l in s.lumps:
                if not l['solid'] or l['bone'] in ('mouth', 'smile'): continue
                o = l['ops'].copy(); o['off'] += off; off += len(l['P']); ops.append(o); P.append(l['P']); st.append(st[-1] + len(o))
            o, P, st = np.concatenate(ops), np.concatenate(P), np.array(st, 'i4'); a = np.empty(len(r['v']), 'f4'); L.ao(o.ctypes.data_as(PT), st.ctypes.data_as(PT), len(st) - 1, P.ctypes.data_as(PT), r['v'].ctypes.data_as(PT), r['n'].ctypes.data_as(PT), len(a), dirs, F(reach), a.ctypes.data_as(PT)); r['ao'] = a
        return r

def face(sing=0, blink=0, more={}):
    """Bones for a singing mouth (0..1) and closing eyes (0..1)."""
    k = max(1 - blink, .08); b = {e: (0, 0, 0, 1, k, 1) for e in ('eyeL', 'eyeR', 'eye')}; b['mouth'] = (0, 0, 0, .55 + .45 * sing, sing, 1) if sing > .06 else (0, 0, 0, .001, .001, .001); b['smile'] = (0, 0, 0, .001, .001, .001) if sing > .06 else (0, 0, 0); b['jaw'] = (24 * sing, 0, 0); b.update(more); return b
def pose(r, bones=None, squash=1, lean=0, twist=0, ground=-1):
    """Moves the parts: bones = {name: (rx, ry, rz) or (rx, ry, rz, sx, sy, sz) or + (dx, dy, dz)}; then squash, lean and twist the whole toy. Returns vertices and normals."""
    bones = face() if bones is None else bones; v, n = r['v'].astype('f8'), r['n'].astype('f8'); M = []
    for i, b in enumerate(r['bones']):
        q = list(bones.get(b, (0, 0, 0))); q = q + [1, 1, 1][len(q) - 3:] if len(q) < 6 else q; q = q + [0, 0, 0] if len(q) < 9 else q; p = r['pivots'][i]; A = np.eye(4); A[:3, :3] = rotm(q[:3]) @ np.diag(q[3:6]); A[:3, 3] = p - A[:3, :3] @ p + np.array(q[6:9]); M.append(A)
    for i, u in enumerate(r['up']): M[i] = M[u] @ M[i] if u >= 0 and u < i else M[i]
    for i in range(len(M)):
        if np.allclose(M[i], np.eye(4)): continue
        k = r['b'] == i; v[k] = v[k] @ M[i][:3, :3].T + M[i][:3, 3]; n[k] = n[k] @ np.linalg.inv(M[i][:3, :3])
    y = v[:, 1] - ground
    if twist: a = np.radians(twist) * y; c, s = np.cos(a), np.sin(a); v[:, 0], v[:, 2] = v[:, 0] * c + v[:, 2] * s, v[:, 2] * c - v[:, 0] * s; n[:, 0], n[:, 2] = n[:, 0] * c + n[:, 2] * s, n[:, 2] * c - n[:, 0] * s
    if lean: v[:, 0] += lean * y * y * .25; n[:, 1] -= n[:, 0] * lean * y * .5
    if squash != 1: w = squash ** -.5; v[:, 1] = ground + y * squash; v[:, 0] *= w; v[:, 2] *= w; n[:, 1] /= squash; n[:, [0, 2]] /= w
    return v.astype('f4'), (n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)).astype('f4')
def look(r, yaw=0, pitch=10, size=320, bg=(52, 38, 34), v=None, n=None, dist=7.4, f=2.65):
    """A quick picture (BGR) of a meshed toy, for checking shapes."""
    if 'ao' not in r: r['ao'] = np.ones(len(r['v']), 'f4')
    if v is None: v, n = pose(r)
    S = size * 2; m = np.zeros((3, 4), 'f4'); m[:, :3] = rotm((pitch, 0, 0)) @ rotm((0, yaw, 0)); rgb = np.zeros((S, S, 3), 'f4'); z = np.empty((S, S), 'f4'); a = [np.ascontiguousarray(x, t) for x, t in ((r['v'] if v is None else v, 'f4'), (r['n'] if n is None else n, 'f4'), (r['c'], 'f4'), (r['ao'], 'f4'), (r['m'], 'i4'), (r['t'], 'i4'), (m, 'f4'))]
    L.draw(*[x.ctypes.data_as(PT) for x in a[:6]], len(a[5]), a[6].ctypes.data_as(PT), F(f), F(dist), S, S, rgb.ctypes.data_as(PT), z.ctypes.data_as(PT)); al = (z < 1e8).astype('f4')[..., None]; c = np.clip(rgb, 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)[..., ::-1] * 255; im = c * al + np.array(bg) * (1 - al); return im.reshape(size, 2, size, 2, 3).mean((1, 3)).astype('u1')
def portrait(r, yaw=-14, pitch=8, size=900, margin=.03, v=None, n=None, dist=7.4, f=2.65, ss=1.0):
    """The same picture cut out: RGBA, the toy fills the square."""
    if 'ao' not in r: r['ao'] = np.ones(len(r['v']), 'f4')
    if v is None: v, n = pose(r)
    S = int(size * 2 * ss); m = np.zeros((3, 4), 'f4'); m[:, :3] = rotm((pitch, 0, 0)) @ rotm((0, yaw, 0)); q = v @ m[:, :3].T; k = f / (dist - q[:, 2]); X, Y = q[:, 0] * k, q[:, 1] * k   # where it is in the picture, to fill the frame
    c = np.array([(X.min() + X.max()) / 2, (Y.min() + Y.max()) / 2]); half_ = max(X.max() - X.min(), Y.max() - Y.min()) / 2 * (1 + 2 * margin); g = f * .5 / half_; sh = np.linalg.inv(m[:, :3]) @ np.array([-c[0] * dist / f, -c[1] * dist / f, 0]); v = (v + sh).astype('f4')
    rgb = np.zeros((S, S, 3), 'f4'); z = np.empty((S, S), 'f4'); a = [np.ascontiguousarray(x, t) for x, t in ((v, 'f4'), (n, 'f4'), (r['c'], 'f4'), (r['ao'], 'f4'), (r['m'], 'i4'), (r['t'], 'i4'), (m, 'f4'))]
    L.draw(*[x.ctypes.data_as(PT) for x in a[:6]], len(a[5]), a[6].ctypes.data_as(PT), F(g), F(dist), S, S, rgb.ctypes.data_as(PT), z.ctypes.data_as(PT)); al = (z < 1e8).astype('f4')[..., None]; c = np.clip(rgb, 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); return np.dstack([c * al, al])   # colours times alpha, 0..1
