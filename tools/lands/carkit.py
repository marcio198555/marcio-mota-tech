"""Kit for the racing cars (5.0). A car looks along +z, stands on y = -1; x > 0 is its left side (the right one for who stands before it).
Bodies are soft shells of clay shapes (toykit), painted with sharp edges; everything hard (wings, arms, screws, pipes, rims) is built point by point;
names, numbers and signs are cut out of the letters of the game and laid on the body. build() puts it together in three sizes, with the light that gets in."""
from land import *
import mapbox_earcut as _ear
DULL, PAINT, LAMP, GLASS, CHROME, WEAVE = 0, 1, 2, 3, 4, 5     # WEAVE: carbon under a clear coat (game/src/cars3d.ts has the same list)
TYRE, HIDE, BRUSH, DISC, CLOTH = 6, 7, 8, 9, 10                 # rubber of tyres, leather, brushed metal, metal polished round and round, cloth
MOVES = 16                                                      # added to the stuff: this part goes up and down with its wheel
CARBON, RUBBER, TRIM, STEEL, SILVER, GOLD, INK, DARK_ = '#1F2127', '#1C1D20', '#30343F', '#B4BCC9', '#E2E7EF', '#FFC342', '#0F1117', '#24262C'
GL_ = ctypes.CDLL(build(HERE + '/glow.c', HERE + '/libglow.so', (HERE + '/rays.c',))); import land as LAND_; LAND_.C = GL_   # (one tree of triangles for everything)
V3 = lambda a: np.array(a, float)
def nrm(a): a = np.asarray(a, float); return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def turnto(z, up=(0, 1, 0)):
    """A frame whose third direction is z: columns right, up, z."""
    z = nrm(z); up = V3(up); up = V3((0, 0, 1)) if abs(up @ z) > .98 * np.linalg.norm(up) and abs(z[2]) < .9 else V3((1, 0, 0)) if abs(up @ z) > .98 * np.linalg.norm(up) else up; x = nrm(np.cross(up, z)); return np.stack([x, np.cross(z, x), z], 1)
def rot3(r): return np.eye(3) if r is None else rotm(r) if np.ndim(r) == 1 else np.asarray(r, float)
def quads(rows, cols, close=False):
    """Triangles of a sheet of points, row by row."""
    i, j = np.meshgrid(np.arange(rows - 1), np.arange(cols if close else cols - 1), indexing='ij'); k = (j + 1) % cols; q = lambda a, b: (a * cols + b).ravel(); return np.vstack([np.stack([q(i, j), q(i + 1, j), q(i + 1, k)], 1), np.stack([q(i, j), q(i + 1, k), q(i, k)], 1)])
# ---- hard parts: every function gives points, directions, triangles
def m_box(h, b):
    h = V3(h); b = min(b, h.min() * .98); v, n = [], []
    for c in range(8):
        s = V3([1 if c >> a & 1 else -1 for a in range(3)])
        for a in range(3): p = s * (h - b); p[a] = s[a] * h[a]; v.append(p); e = np.zeros(3); e[a] = s[a]; n.append(e)
    I = lambda c, a: c * 3 + a; t = []
    for a in range(3):
        b1, b2 = (a + 1) % 3, (a + 2) % 3
        for s in (0, 1): c = [(s << a) | (u << b1) | (w << b2) for u, w in ((0, 0), (1, 0), (1, 1), (0, 1))]; q = [I(x, a) for x in c]; t += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
        for u in (0, 1):
            for w in (0, 1): c0 = (u << b1) | (w << b2); c1 = c0 | (1 << a); t += [(I(c0, b1), I(c1, b1), I(c1, b2)), (I(c0, b1), I(c1, b2), I(c0, b2))]
    t += [(I(c, 0), I(c, 1), I(c, 2)) for c in range(8)]; return np.array(v), np.array(n), np.array(t)
def m_rev(prof, n, crease=38, close=False):
    """Turned around the x axis: profile of (x, radius). Sharp where it bends by more than `crease` degrees."""
    P = np.array(prof, float); m = len(P); seg = [(i, (i + 1) % m) for i in range(m if close else m - 1) if np.linalg.norm(P[(i + 1) % m] - P[i]) > 1e-9]; d = [nrm(P[b] - P[a]) for a, b in seg]; N = [V3((-e[1], e[0])) for e in d]; rows = []; T = []; a = np.arange(n) * math.tau / n; ca, sa = np.cos(a), np.sin(a); base = 0; V, D = [], []
    lim = math.cos(math.radians(crease)); k = len(seg)
    for i, (p, q) in enumerate(seg):
        prv = N[(i - 1) % k] if (i or close) else None; nxt = N[(i + 1) % k] if (i + 1 < k or close) else None; n0 = nrm(N[i] + prv) if prv is not None and prv @ N[i] > lim else N[i]; n1 = nrm(N[i] + nxt) if nxt is not None and nxt @ N[i] > lim else N[i]
        for x, e in ((P[p], n0), (P[q], n1)): V.append(np.stack([np.full(n, x[0]), x[1] * ca, x[1] * sa], 1)); D.append(np.stack([np.full(n, e[0]), e[1] * ca, e[1] * sa], 1))
        T.append(quads(2, n, True) + base); base += 2 * n
    return np.vstack(V), np.vstack(D), np.vstack(T)
def m_tube(P, r, n=10, close=False, ends=True):
    P = np.array(P, float); r = np.broadcast_to(np.asarray(r, float), (len(P),)); m = len(P); d = nrm(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if close else nrm(np.gradient(P, axis=0)); u = np.zeros((m, 3)); u[0] = turnto(d[0])[:, 0]
    for i in range(1, m): e = u[i - 1] - d[i] * (u[i - 1] @ d[i]); u[i] = nrm(e)
    if close:                                            # the twist that is left goes round slowly
        e = u[-1] - d[0] * (u[-1] @ d[0]); e = nrm(e); w = math.atan2(np.cross(e, u[0]) @ d[0], e @ u[0]); a = np.arange(m) / m * w; u = u * np.cos(a)[:, None] + np.cross(d, u) * np.sin(a)[:, None]
    q = np.cross(d, u); a = np.arange(n) * math.tau / n; N = u[:, None] * np.cos(a)[None, :, None] + q[:, None] * np.sin(a)[None, :, None]; V = P[:, None] + N * r[:, None, None]; N = N - d[:, None] * (np.gradient(r) / np.maximum(np.linalg.norm(np.gradient(P, axis=0), axis=1), 1e-9))[:, None, None]; T = quads(m, n, True); v, nn = V.reshape(-1, 3), nrm(N).reshape(-1, 3)
    if close: j = np.arange(n); k = (j + 1) % n; b = (m - 1) * n; T = np.vstack([T, np.stack([b + j, j, k], 1), np.stack([b + j, k, b + k], 1)])
    elif ends:                                           # round ends
        for e, s in ((0, -1), (m - 1, 1)):
            for ph0, ph1 in ((0, 45), (45, 90)):
                b = len(v); A = [math.radians(x) for x in (ph0, ph1)]; ring = [P[e] + (N[e] * 0 + (u[e][None] * np.cos(a)[:, None] + q[e][None] * np.sin(a)[:, None])) * r[e] * math.cos(x) + d[e] * s * r[e] * math.sin(x) for x in A]; nr = [(u[e][None] * np.cos(a)[:, None] + q[e][None] * np.sin(a)[:, None]) * math.cos(x) + d[e] * s * math.sin(x) for x in A]; v = np.vstack([v, *ring]); nn = np.vstack([nn, *nr]); T = np.vstack([T, quads(2, n, True) + b])
    return v, nn, T
def m_ball(r, n=14):
    m = max(4, n // 2); a = np.arange(n) * math.tau / n; b = np.linspace(-math.pi / 2, math.pi / 2, m + 1); u = np.stack([np.outer(np.cos(b), np.cos(a)), np.outer(np.sin(b), np.ones(n)), np.outer(np.cos(b), np.sin(a))], -1).reshape(-1, 3); return u * V3(r), nrm(u / V3(r)), quads(m + 1, n, True)
def area(p): x, y = np.array(p).T; return .5 * (x @ np.roll(y, -1) - y @ np.roll(x, -1))
def m_flat(rings):
    """A flat shape with holes: rings[0] is its outline."""
    p = np.vstack(rings).astype('f8'); t = _ear.triangulate_float64(p, np.cumsum([len(r) for r in rings]).astype('u4')).reshape(-1, 3).astype(int); return p, t
def inset(p, b, hole=False):
    p = np.array(p, float); p = p if (area(p) > 0) != hole else p[::-1]; e = nrm(np.roll(p, -1, 0) - p); n = np.stack([-e[:, 1], e[:, 0]], 1); a = np.roll(n, 1, 0); k = 1 + (a * n).sum(1); return p, p + (a + n) * (b / np.maximum(k, .35))[:, None], np.stack([e[:, 1], -e[:, 0]], 1)
def m_plate(poly, h, b, soft=30):
    """A plate in the xy plane, h thick on both sides, its edges broken by b. poly: an outline, or [outline, hole, ...]. Sides that bend by less than `soft` degrees are round."""
    rings = [poly] if np.ndim(poly[0][0]) == 0 else poly; I = [inset(r, b, i > 0) for i, r in enumerate(rings)]; f, t = m_flat([q for _, q, _ in I]); V, N, T, base = [], [], [], 0; lim = math.cos(math.radians(soft))
    for s in (1, -1): V.append(np.column_stack([f, np.full(len(f), s * h)])); N.append(np.tile((0., 0, s), (len(f), 1))); T.append(t + base); base += len(f)
    for p, q, n in I:
        m = len(p)
        for i in range(m):                               # the sides: bevel, wall, bevel; each side of the outline by itself
            j = (i + 1) % m; n0 = nrm(n[i] + n[i - 1]) if n[i] @ n[i - 1] > lim else n[i]; n1 = nrm(n[i] + n[j]) if n[i] @ n[j] > lim else n[i]; rows = [(q[i], q[j], h, None, 1), (p[i], p[j], h - b, 1, 0), (p[i], p[j], -h + b, 1, 0), (q[i], q[j], -h, None, -1)]
            for a, c, z, side, up in rows: V.append(np.array([(*a, z), (*c, z)])); N.append(np.array([(*n0, 0.), (*n1, 0.)]) if side else np.array([(0., 0, up), (0., 0, up)]))
            T.append(quads(4, 2) + base); base += 8
    return np.vstack(V), np.vstack(N), np.vstack(T)
def oriented(v, n, t):                                   # every triangle looks where its points look
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); bad = (f * n[t].sum(1)).sum(1) < 0; t = np.array(t); t[bad] = t[bad][:, ::-1]; return t
def bow(p, r, a0, a1, n=8): a = np.radians(np.linspace(a0, a1, n + 1)); return [(p[0] + r * math.cos(x), p[1] + r * math.sin(x)) for x in a]     # part of a circle, for outlines
def rounded(poly, r, n=4):
    """An outline with round corners."""
    P = np.array(poly, float); m = len(P); r = np.broadcast_to(r, (m,)); out = []
    for i in range(m):
        a, b, c = P[i - 1], P[i], P[(i + 1) % m]; u, w = nrm(a - b), nrm(c - b); co = np.clip(u @ w, -1, 1); q = min(r[i] / math.tan(max(.02, math.acos(co) / 2)), .48 * np.linalg.norm(a - b), .48 * np.linalg.norm(c - b)); s, e = b + u * q, b + w * q
        out += [tuple((1 - x) ** 2 * s + 2 * x * (1 - x) * b + x * x * e) for x in np.linspace(0, 1, n + 1)] if r[i] > 0 else [tuple(b)]
    return out
# ---- letters
_font = {}
def glyphs(weight=900):
    if weight not in _font:
        from fontTools.ttLib import TTFont
        from fontTools.varLib import instancer
        f = instancer.instantiateVariableFont(TTFont(os.path.join(HERE, '../../game/assets/fonts/nunito-latin.woff2')), {'wght': weight}); _font[weight] = (f, f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm)
    return _font[weight]
def simple(r):
    """An outline that crosses itself (a corner of the font's 7 does) loses its small loops."""
    r = np.asarray(r, float)
    for _ in range(12):
        a, b = r, np.roll(r, -1, 0); d = b - a; n = len(r); i, j = np.triu_indices(n, 2); ok = ~((i == 0) & (j == n - 1)); i, j = i[ok], j[ok]; w = d[i, 0] * d[j, 1] - d[i, 1] * d[j, 0]; e = a[j] - a[i]; w_ = np.where(np.abs(w) < 1e-12, 1e-12, w); t = (e[:, 0] * d[j, 1] - e[:, 1] * d[j, 0]) / w_; u = (e[:, 0] * d[i, 1] - e[:, 1] * d[i, 0]) / w_; k = np.where((np.abs(w) > 1e-12) & (t > 1e-9) & (t < 1 - 1e-9) & (u > 1e-9) & (u < 1 - 1e-9))[0]
        if not len(k): break
        k = k[0]; x = a[i[k]] + d[i[k]] * t[k]; A, B = np.vstack([x[None], r[i[k] + 1:j[k] + 1]]), np.vstack([r[:i[k] + 1], x[None], r[j[k] + 1:]]); r = A if abs(area(A)) > abs(area(B)) else B
    return r
def letters(text, weight=900, steps=4, gap=0):
    """Shapes of a word, its capitals 1 high, centred: a list of [outline, hole, ...]."""
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    f, G, cmap, em = glyphs(weight); high = f['OS/2'].sCapHeight or 705; x, out = 0, []
    for ch in text:
        if ch == ' ': x += 260; continue
        g = G[cmap[ord(ch)]]; pen = DecomposingRecordingPen(G); g.draw(pen); rings, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                pts = list(a); p0 = cur[-1]
                for i in range(len(pts) - 1): c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); cur += [tuple((1 - u) ** 2 * p0[k] + 2 * u * (1 - u) * c[k] + u * u * e[k] for k in (0, 1)) for u in np.arange(1, steps + 1) / steps]; p0 = e
            elif op == 'curveTo': p0, (c1, c2, e) = cur[-1], a; cur += [tuple((1 - u) ** 3 * p0[k] + 3 * u * (1 - u) ** 2 * c1[k] + 3 * u * u * (1 - u) * c2[k] + u ** 3 * e[k] for k in (0, 1)) for u in np.arange(1, steps + 1) / steps]
            elif op in ('closePath', 'endPath'):
                c = np.array(cur, float); c = c[np.linalg.norm(c - np.roll(c, 1, 0), axis=1) > .5]; rings.append(c + (x, 0))
        big = [r for r in rings if area(r) * area(max(rings, key=lambda q: abs(area(q)))) > 0]; holes = [r for r in rings if not any(r is b for b in big)]
        for b in big: out.append([b] + [h for h in holes if inside(h[0], b)])
        x += g.width + gap * 1000
    x -= gap * 1000; return [[simple((r - (x / 2, high / 2)) / high) for r in s] for s in out], x / high
def inside(p, poly): x, y = p; a, b = poly, np.roll(poly, -1, 0); c = ((a[:, 1] > y) != (b[:, 1] > y)) & (x < (b[:, 0] - a[:, 0]) * (y - a[:, 1]) / (b[:, 1] - a[:, 1] + 1e-12) + a[:, 0]); return c.sum() % 2 == 1
ARROW = [(-.17, -.5), (.17, -.5), (.17, .02), (.44, .02), (0, .52), (-.44, .02), (-.17, .02)]
def round_(n=40, r=.5): a = np.arange(n) * math.tau / n; return np.stack([r * np.cos(a), r * np.sin(a)], 1)
def star_(n=5, r=.5, q=.47): return np.array([((r if i % 2 == 0 else r * q) * math.sin(i * math.pi / n), (r if i % 2 == 0 else r * q) * math.cos(i * math.pi / n)) for i in range(2 * n)])
def finer(v, t, e):
    """Splits every side that is longer than e in its middle, until there is none (thin triangles stay few, neighbours always fit)."""
    for _ in range(9):
        E = np.sort(t[:, [0, 1, 1, 2, 2, 0]].reshape(-1, 2), 1); u, i = np.unique(E, axis=0, return_inverse=True); i = i.reshape(-1, 3); long_ = np.linalg.norm(v[u[:, 0]] - v[u[:, 1]], axis=1) > e
        if not long_.any(): break
        at = np.full(len(u), -1); at[long_] = len(v) + np.arange(long_.sum()); v = np.vstack([v, v[u[long_]].mean(1)]); m = at[i]; n = (m >= 0).sum(1); out = [t[n == 0]]; q = n == 3; a, x = t[q], m[q]; out += [np.stack(k, 1) for k in ((a[:, 0], x[:, 0], x[:, 2]), (x[:, 0], a[:, 1], x[:, 1]), (x[:, 2], x[:, 1], a[:, 2]), (x[:, 0], x[:, 1], x[:, 2]))]
        for r in range(3):
            q = (n == 1) & (m[:, r] >= 0); a, b, c, x = t[q, r], t[q, (r + 1) % 3], t[q, (r + 2) % 3], m[q, r]; out += [np.stack([a, x, c], 1), np.stack([x, b, c], 1)]
            q = (n == 2) & (m[:, r] < 0); a, b, c, y, z = t[q, r], t[q, (r + 1) % 3], t[q, (r + 2) % 3], m[q, (r + 1) % 3], m[q, (r + 2) % 3]; k = np.linalg.norm(v[a] - v[y], axis=1) < np.linalg.norm(v[b] - v[z], axis=1); out += [np.stack([z, y, c], 1), np.where(k[:, None], np.stack([a, b, y], 1), np.stack([a, b, z], 1)), np.where(k[:, None], np.stack([a, y, z], 1), np.stack([b, y, z], 1))]
        t = np.vstack(out)
    return v, t

FRONT_ = (0, 0, 1)
class Car:
    def __init__(s, name, seat=(.22, 0)): s.name, s.seat, s.wheels, s.fire, s.shells, s.parts, s.signs = name, seat, [], [], [], [], []; s.go, s.helm_, s.held = 0, None, []
    # ---- soft bodies
    def shell(s, c, *prims, k=.10, bands=(), m=PAINT, share=1.0): ops, P = pack(prims, k); q = dict(c=c, ops=ops, P=P, bands=[(b[0], *pack(b[1], .001)) for b in bands], m=m, share=share); s.shells.append(q); return q
    # ---- hard parts; both: also on the other side. lod: 0 = only near, 1 = also in the middle, 2 = always, -1 = everywhere but near
    def add(s, M, p=(0, 0, 0), R=None, c=CARBON, m=DULL, lod=1, both=False):
        v, n, t = M; R = rot3(R); v, n = v @ R.T + V3(p), n @ R.T; t = oriented(v, n, t); m += s.go; s.parts.append((v, n, t, c, m, lod))
        if both: f = np.array((-1., 1, 1)); s.parts.append((v * f, n * f, t[:, ::-1], c, m, lod))
    def box(s, p, h, b=.008, R=None, c=CARBON, m=DULL, **k): s.add(m_box(h, b), p, R, c, m, **k)
    def ball(s, p, r, c=SILVER, m=CHROME, R=None, n=14, **k): s.add(m_ball(r if np.ndim(r) else (r, r, r), n), p, R, c, m, **k)
    def tube(s, P, r, c=SILVER, m=CHROME, n=10, soft=0, close=False, ends=True, **k):
        P = np.array(P, float); rr = np.broadcast_to(np.asarray(r, float), (len(P),))
        if soft and len(P) > 2: Q = np.array(curve([(*p, q) for p, q in zip(P, rr)] if not close else [(*p, q) for p, q in zip(np.vstack([P, P[:1]]), np.append(rr, rr[0]))], soft)); Q = Q[:-1] if close else Q; P, rr = Q[:, :3], Q[:, 3]
        if not close and len(P) < 6:                     # long tubes get points on their way (light is kept per point)
            Q, R_ = [P[0]], [rr[0]]
            for a, b, ra, rb in zip(P, P[1:], rr, rr[1:]): z = max(1, int(np.linalg.norm(b - a) / .13)); Q += [a + (b - a) * i / z for i in range(1, z + 1)]; R_ += [ra + (rb - ra) * i / z for i in range(1, z + 1)]
            P, rr = np.array(Q), np.array(R_)
        s.add(m_tube(P, rr, n, close, ends), c=c, m=m, **k)
    def rod(s, a, b, r, r2=None, **k): s.tube([a, b], (r, r if r2 is None else r2), **k)
    def ring(s, p, R_, r, axis=(1, 0, 0), c=SILVER, m=CHROME, n=36, w=8, **k): F_ = turnto(axis); a = np.arange(n) * math.tau / n; s.add(m_tube(np.stack([np.cos(a) * R_, np.sin(a) * R_, 0 * a], 1), r, w, True), p, F_, c, m, **k)
    def rev(s, prof, p=(0, 0, 0), axis=(1, 0, 0), c=SILVER, m=CHROME, n=40, close=False, crease=38, **k): F_ = turnto(axis); s.add(m_rev(prof, n, crease, close), p, np.stack([F_[:, 2], F_[:, 0], F_[:, 1]], 1), c, m, **k)
    def plate(s, poly, h, p=(0, 0, 0), R=None, b=.004, c=CARBON, m=DULL, **k): s.add(m_plate(poly, h, min(b, h * .9)), p, R, c, m, **k)
    def side(s, x, zy, h, b=.004, c=CARBON, m=DULL, **k): """A plate seen from the side: points (z, y)."""; s.plate([(a, b_) for a, b_ in zy], h, (x, 0, 0), (0, -90, 0), b, c, m, **k)
    def bolt(s, *P, r=.013, c=SILVER, axis=None, **k): [s.ball(p, r, c, CHROME, n=8, lod=0, **k) for p in P]
    # ---- signs on the body
    def sign(s, on, rings, p, out, size, up=(0, 1, 0), c='white', m=PAINT, lift=.0035, e=.045, lod=1, turn=0, reach=.45, **k):
        """A flat shape laid on the shell `on` (None: it stays flat), seen from the direction `out`."""
        F_ = turnto(out, up); a = math.radians(turn); q = np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]]); v2, t = m_flat([np.asarray(r, float) @ q.T * size for r in rings]); s.lay(on, np.column_stack([v2, 0 * v2[:, 0]]), t, p, F_, c, m, lift, e, lod, reach)
    def lay(s, on, v, t, p, F_, c, m, lift, e, lod, reach):
        if on is None: v = v @ F_.T + V3(p) + F_[:, 2] * lift; s.parts.append((v, np.tile(F_[:, 2], (len(v), 1)), oriented(v, np.tile(F_[:, 2], (len(v), 1)), t), c, m + s.go, lod))
        else: s.signs.append(dict(on=next(i for i, q in enumerate(s.shells) if q is on), v=v, t=t, p=V3(p), F=F_, c=c, m=m, lift=lift, e=e, lod=lod, reach=reach))
    def line(s, on, pts, p, out, w=.006, c=INK, up=(0, 1, 0), m=DULL, lift=.0028, e=.03, lod=0, reach=.45, close=False, soft=0):
        """A thin line on the body: points as seen from `out`. Of ink (as it comes): a real gap between two panels, with lips that bend down into it."""
        P = np.array(rounded(pts, soft) if soft and close else pts, float); gap = c == INK and m == DULL and on is not None
        if gap: Q = np.vstack([P, P[:1]]) if close else P; L_ = np.linalg.norm(np.diff(Q, axis=0), axis=1); P = np.vstack([np.linspace(a, b, max(1, int(math.ceil(l / (e * .8)))), endpoint=False) for a, b, l in zip(Q, Q[1:], L_)] + ([] if close else [Q[-1:]]))
        d = nrm(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if close else nrm(np.gradient(P, axis=0)); n = np.stack([-d[:, 1], d[:, 0]], 1); q = len(P); i = np.arange(q if close else q - 1); j = (i + 1) % q
        if not gap: v = np.empty((2 * q, 3)); v[0::2, :2], v[1::2, :2], v[:, 2] = P + n * w / 2, P - n * w / 2, 0; t = np.vstack([np.stack([2 * i, 2 * i + 1, 2 * j + 1], 1), np.stack([2 * i, 2 * j + 1, 2 * j], 1)]); return s.lay(on, v, t, p, turnto(out, up), c, m, lift, e, lod, reach)
        rows = ((-1.30, 0, 1), (-.62, .85, 1), (-.50, .5, .10), (.50, -.5, .10), (.62, -.85, 1), (1.30, 0, 1)); k = len(rows); v = np.zeros((k * q, 3)); tilt, dark = np.zeros(k * q), np.zeros(k * q)
        for r, (o, a, b) in enumerate(rows): v[r::k, :2] = P + n * w * o; tilt[r::k] = a; dark[r::k] = b
        t = np.vstack([np.vstack([np.stack([k * i + r, k * i + r + 1, k * j + r + 1], 1), np.stack([k * i + r, k * j + r + 1, k * j + r], 1)]) for r in range(k - 1)]); s.lay(on, v, t, p, turnto(out, up), c, m, .0016, 9., lod, reach); s.signs[-1].update(across=np.repeat(n, k, 0), tilt=tilt, dark=dark)
    def word(s, on, text, p, out, size, up=(0, 1, 0), gap=.02, weight=900, **k): [s.sign(on, r, p, out, size, up, **k) for r in letters(text, weight, gap=gap)[0]]
    def emblem(s, on, p, out, size, **k): s.sign(on, [np.array(ARROW)], p, out, size, **k)
    def number(s, on, text, p, out, size, disc='white', c=INK, edge=None, **k):
        if edge: s.sign(on, [round_()], p, out, size * 1.16, c=edge, lift=.003, **k)
        s.sign(on, [round_()], p, out, size, c=disc, lift=.005, **k); s.word(on, text, p, out, size * .56, c=c, m=DULL, lift=.0075, **k)
    # ---- what many cars have
    def wheel(s, model, x, z, r, w, y=None, steer=False, brake=None):
        """brake: colour of the caliper; it stays with the car while the wheel turns."""
        y = -1 + r if y is None else y; s.wheels.append((model, x, y, z, r, w, steer)); s.go = MOVES
        if brake: k = 180 if steer else 0; s.side(x + .012, rounded([(z + a, y + b) for a, b in bow((0, 0), r * .575, k - 34, k + 34, 6) + bow((0, 0), r * .33, k + 34, k - 34, 4)], .006, 2), min(.034, w * .30), .010, brake, PAINT, lod=0); s.side(-x - .012, rounded([(z + a, y + b) for a, b in bow((0, 0), r * .575, k - 34, k + 34, 6) + bow((0, 0), r * .33, k + 34, k - 34, 4)], .006, 2), min(.034, w * .30), .010, brake, PAINT, lod=0)
        s.go = 0
    def hole(s, top, z, rx=.40, rz=.43, deep=.24): return cut(ell((0, top, z), (rx, deep, rz)), .02)
    def nest(s, top, z, rx=.40, rz=.43, deep=.24, rim=TRIM, r=.038, floor=CARBON):
        """The lining around the driver, the floor under him."""
        s.ball((0, top - deep + .02, z), (rx * .95, .02, rz * .95), floor, DULL, n=26); a = np.arange(56) * math.tau / 56; P = lambda a, u, k=1.: np.stack([(rx * 1.02 + r * k * math.sin(u)) * np.sin(a), 0 * a + top - .012 + r * k * math.cos(u), z + (rz * 1.02 + r * k * math.sin(u)) * np.cos(a)], 1); s.tube(P(a, 0, 0), r, rim, HIDE, 10, close=True)
        for i in range(52): a0 = (i + .22) * math.tau / 52; s.tube(P(np.array([a0, a0 + .62 * math.tau / 52]), .62, 1.02), .0030, 'cream', CLOTH, 4, ends=False, lod=0)      # its seam
    def helm(s, y, z, tilt=55, r=.13, c=CARBON, hub='red', spokes=3, kind='round'):
        """The steering wheel: made flat (x to the driver's right, y up, z towards him), drawn by itself so that it turns. The column stays in the car."""
        ax = V3((0, math.cos(math.radians(tilt)), -math.sin(math.radians(tilt)))); p = V3((0, y, z)); s.helm_ = [0, y, z, tilt, r]; s.rod(p - ax * .125, p - ax * .29, .0185, c=CARBON, m=DULL, n=10); s.rev([(-.012, .019), (-.008, .0235), (.006, .0235), (.010, .019)], p - ax * .125, ax, STEEL, CHROME, 18, lod=0)
        keep, s.parts = s.parts, []; w = .0185; s.rod((0, 0, -.02), (0, 0, -.21), .0130, c=STEEL, n=9, lod=1); s.rev([(-.085, .020), (-.045, .031), (-.020, .034), (-.012, .026)], (0, 0, 0), FRONT_, CARBON, HIDE, 18, lod=1)     # (the column slides: every driver has the wheel where he needs it)
        if kind == 'race':                                   # flat below, open above, two grips, lamps and buttons in its middle
            a = np.radians(np.linspace(-52, 232, 44)); P = [(r * math.cos(x), r * .92 * math.sin(x), 0) for x in a]; s.tube([*P, (-r * .40, -r * .80, 0), (r * .40, -r * .80, 0)], w, c, HIDE, 12, close=True)
        elif kind == 'ship':                                 # of wood, with a handle at the end of every spoke
            s.ring((0, 0, 0), r, .020, FRONT_, c, PAINT, 44, 10); [s.ring((0, 0, z), r, .0065, FRONT_, GOLD, CHROME, 44, 6, lod=0) for z in (.017, -.017)]
            for i in range(8): e = V3((math.cos(i * math.tau / 8), math.sin(i * math.tau / 8), 0)); s.tube([e * .02, e * r * .55, e * r, e * r * 1.22, e * r * 1.42, e * r * 1.62, e * r * 1.74], (.009, .011, .010, .010, .0145, .0125, .006), c, PAINT, 8, lod=1); s.ball(e * r + V3((0, 0, .018)), .005, GOLD, n=6, lod=0)
            s.rev([(-.026, .030), (.012, .036), (.024, .026), (.030, .0001)], (0, 0, 0), FRONT_, hub, CHROME, 24); s.held, s.parts = s.parts, keep; return
        else: s.ring((0, 0, 0), r, w, FRONT_, c, HIDE, 48, 12)
        for q in (1, -1): a = np.radians(np.linspace(8, 42, 7)); s.tube([(q * r * math.cos(x), r * math.sin(x) * (.92 if kind == 'race' else 1), 0) for x in a], w * 1.22, INK, CLOTH, 12, lod=0)     # where the hands hold it
        for a in np.arange(3) * math.tau / 3 + .52 + (0 if spokes == 3 else 0): s.ring((r * math.cos(a), r * math.sin(a) * (.92 if kind == 'race' else 1), 0), w * 1.12, .0022, (-math.sin(a), math.cos(a), 0), 'cream', CLOTH, 14, 5, lod=0)
        for i in range(spokes): a = i * math.tau / spokes + (.52 if spokes == 3 else math.pi / 4); e = V3((math.cos(a), math.sin(a), 0)); F_ = np.stack([V3((-e[1], e[0], 0)), e, V3((0, 0, 1))], 1); s.plate([rounded([(-.022, .02), (.022, .02), (.013, r * .96), (-.013, r * .96)], .006, 2), *([round_(12, .0065) + (0, r * k) for k in (.42, .58, .72)])], .0045, (0, 0, -.006), F_, .002, STEEL, BRUSH, lod=1)
        s.rev([(-.018, .040), (.004, .043), (.012, .036), (.015, .024), (.015, .0001)], (0, 0, 0), FRONT_, hub, PAINT, 28); s.sign(None, [np.array(ARROW)], (0, 0, .0155), FRONT_, .040, c=GOLD, m=CHROME, lod=0, lift=.001); [s.ball((.031 * math.cos(x), .031 * math.sin(x), .012), .0035, SILVER, n=6, lod=0) for x in np.arange(6) * math.tau / 6]
        if kind == 'race': s.box((0, -.002, .001), (r * .50, r * .30, .012), .010, None, CARBON, WEAVE); [s.rev([(0, .0085), (.008, .0075), (.008, .0001)], (q * r * .40, (i - .5) * .042, .012), FRONT_, k, PAINT, 10, lod=0) for q in (1, -1) for i, k in enumerate(('#38C172', 'red') if q > 0 else ('yellow', 'royal'))]; [s.box(((i - 2.5) * .015, r * .30 + .012, .008), (.005, .004, .004), .002, None, k, LAMP, lod=0) for i, k in enumerate(('#38FF6A', '#38FF6A', '#FFC928', '#FFC928', '#FF3B45', '#FF3B45'))]
        s.held, s.parts = s.parts, keep
    def mirror(s, x, y, z, c, foot=(-.10, -.10, -.02), r=(.074, .046, .036)):
        s.ball((x, y, z), r, c, PAINT, n=16, both=True); s.add(m_ball((r[0] * .84, r[1] * .80, .008), 16), (x, y, z - r[2] * .86), None, SILVER, CHROME, 0, True); s.rod((x, y, z), (x + foot[0], y + foot[1], z + foot[2]), .011, c=CARBON, m=DULL, n=7, both=True)
    def spring(s, a, b, r=.045, turns=6, c='red', w=.012, **k):
        a, b = V3(a), V3(b); F_ = turnto(b - a); l = np.linalg.norm(b - a); q = np.linspace(0, 1, turns * 12 + 1); P = a + np.stack([r * np.cos(q * turns * math.tau), r * np.sin(q * turns * math.tau), q * l], 1) @ F_.T; s.tube(P, w, c, PAINT, 6, **k); s.rod(tuple(a), tuple(b), r * .42, c=STEEL, n=10, **k); s.rod(tuple(a - (b - a) * .12), tuple(a + (b - a) * .45), r * .62, c=CARBON, m=DULL, n=10, **k)
    def pipe(s, P, r=.05, c=SILVER, soft=8, fire=True, both=False, n=14):
        """An exhaust pipe: open at its last point."""
        P = np.array(P, float); s.tube(P, r, c, CHROME, n, soft, ends=False, both=both); d = nrm(P[-1] - P[-2]); L = r * 1.6; s.rev([(-L, r * 1.02), (-L * .2, r * 1.16), (0, r * 1.20), (r * .10, r * 1.16), (r * .06, r * .96), (-L * .7, r * .90)], P[-1], d, c, CHROME, n + 4, both=both); s.rev([(-L * .7, .0001), (-L * .7, r * .92)], P[-1], d, INK, DULL, n, both=both)
        if fire: s.fire.append([round(float(x), 3) for x in P[-1]]); (both and s.fire.append([round(float(x), 3) for x in P[-1] * (-1, 1, 1)]))
    def lamp(s, p, r, out=(0, 0, 1), c='#FFF3C4', deep=.6, chrome=SILVER, both=False, ring=.22):
        """A round lamp: a bucket and a ring of chrome, a bowl that mirrors with the light in it, a thin ring of light, clear glass over it. From afar: one round of light."""
        s.rev([(-r * deep * 1.9, r * .25), (-r * deep * 1.4, r * .78), (-r * deep * .3, r * 1.06), (r * .02, r * (1 + ring)), (r * .10, r * (1 + ring * .55)), (r * .02, r * .96)], p, out, chrome, CHROME, 26, both=both)
        s.rev([(.02 * r, r * .97), (-.08 * r, r * .94), (-.26 * r, r * .78), (-.40 * r, r * .52), (-.44 * r, .0001)], p, out, SILVER, CHROME, 24, both=both, lod=0); s.rev([(-.44 * r, r * .30), (-.26 * r, r * .36), (-.12 * r, r * .29), (-.04 * r, r * .15), (-.02 * r, .0001)], p, out, c, LAMP, 16, both=both, lod=0); s.ring(V3(p) - V3(nrm(out)) * .05 * r, r * .82, r * .060, out, c, LAMP, 26, 6, both=both, lod=0)
        s.rev([(-.06 * r, r * .97), (.05 * r, r * .72), (.12 * r, r * .30), (.13 * r, .0001)], p, out, c, LAMP, 20, both=both, lod=-1); s.rev([(.02 * r, r * .97), (.14 * r, r * .72), (.22 * r, r * .30), (.24 * r, .0001)], p, out, '#EAF6FF', GLASS, 22, both=both, lod=0)
    def clocks(s, y, z, n=2, r=.034, gap=.082, lean=.55, c=DARK_, needle='#FF7A2E'):
        """Round clocks behind the steering wheel, under a small hood; they look at the driver."""
        out = nrm(V3((0, lean, -1))); F_ = turnto(out)
        for i in range(n):
            o = V3(((i - (n - 1) / 2) * gap, y, z)); s.add(m_ball((r * 1.36, r * 1.30, r * 1.5), 18), o - out * r * .95, F_, c, HIDE, 1); s.rev([(-.30 * r, r * 1.10), (.06 * r, r * 1.16), (.20 * r, r * 1.04), (.10 * r, r * .96)], o, out, SILVER, CHROME, 26, lod=1); s.rev([(.02 * r, r * 1.0), (.02 * r, .0001)], o, out, '#F6F1E2' if i % 2 else INK, DULL, 24, lod=1)
            for k in range(9): a = math.radians(-125 + k * 31.25); d = F_ @ V3((math.sin(a), math.cos(a), 0)); s.tube([o + out * .03 * r + d * r * .72, o + out * .03 * r + d * r * .90], r * .030, 'red' if k > 6 else INK if i % 2 else 'white', DULL, 4, ends=False, lod=0)
            a = math.radians((-78, 34, -20)[i % 3]); d = F_ @ V3((math.sin(a), math.cos(a), 0)); s.tube([o + out * .07 * r - d * r * .2, o + out * .07 * r + d * r * .74], (r * .060, r * .022), needle, LAMP, 5, lod=0); s.ball(o + out * .07 * r, r * .13, INK, DULL, n=8, lod=0)
    def grid(s, c, n, a, b, h, w=.006, m=DULL, lod=0):
        """n thin upright plates from a to b."""
        a, b = V3(a), V3(b); [s.box((a[0] + (b[0] - a[0]) * i / max(1, n - 1), (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), (w, h, abs(b[2] - a[2]) / 2), w * .5, None, c, m, lod=lod) for i in range(n)]

# ---- putting it together -----------------------------------------------------------------------------------------------------------
def shell_mesh(q, h):
    ops, P = q['ops'], q['P']; g = np.linspace(-1.75, 1.75, 71); G = np.stack(np.meshgrid(g, g, g, indexing='ij'), -1).reshape(-1, 3); d = ev(ops, P, G); w = G[d < .06]
    if not len(w): f = np.linspace(-1.75, 1.75, 211); f = np.stack(np.meshgrid(f, f, f, indexing='ij'), -1).reshape(-1, 3); w = f[ev(ops, P, f) < .03]
    lo, hi = (w.min(0) - .07).astype('f4'), w.max(0) + .07; hh = min(h, max(float((hi - lo).max()) / 60, h / 4)); n = np.ceil((hi - lo) / hh).astype(int) + 1; m = CM(); K.L.mesh(ops.ctypes.data_as(PT), len(ops), P.ctypes.data_as(PT), F(0), F(1), lo.ctypes.data_as(PT), F(hh), int(n[0]), int(n[1]), int(n[2]), ctypes.byref(m))
    v = np.ctypeslib.as_array(ctypes.cast(m.v, ctypes.POINTER(F)), (m.nv, 3)).copy(); nn = np.ctypeslib.as_array(ctypes.cast(m.nrm, ctypes.POINTER(F)), (m.nv, 3)).copy(); t = np.ctypeslib.as_array(ctypes.cast(m.t, ctypes.POINTER(ctypes.c_int)), (m.nt, 3)).copy(); K.L.freemesh(ctypes.byref(m)); lab = np.zeros(len(t), int)
    for k, (_, o, p) in enumerate(q['bands']):           # sharp edges of the paint: triangles are cut along them
        d = ev(o, p, v); d = np.where(np.abs(d) < 1e-6, 1e-6, d); i = d[t] < 0; c = i.sum(1); lab[c == 3] = k + 1; mix_ = (c == 1) | (c == 2)
        if not mix_.any(): continue
        a, l = t[mix_], lab[mix_]; j = i[mix_]; odd = np.where(c[mix_] == 1, j.argmax(1), (~j).argmax(1)); r = np.arange(len(a)); A, B, C_ = a[r, odd], a[r, (odd + 1) % 3], a[r, (odd + 2) % 3]
        e = np.vstack([np.stack([A, B], 1), np.stack([A, C_], 1)]); e.sort(1); u, x = np.unique(e, axis=0, return_inverse=True); x = x.ravel(); f = (d[u[:, 0]] / (d[u[:, 0]] - d[u[:, 1]]))[:, None]; base = len(v); v = np.vstack([v, v[u[:, 0]] * (1 - f) + v[u[:, 1]] * f]); nn = np.vstack([nn, nrm(nn[u[:, 0]] * (1 - f) + nn[u[:, 1]] * f)]); p1, p2 = base + x[:len(a)], base + x[len(a):]
        in1 = c[mix_] == 1; la = np.where(in1, k + 1, l); lb = np.where(in1, l, k + 1); t = np.vstack([t[~mix_], np.stack([A, p1, p2], 1), np.stack([p1, B, C_], 1), np.stack([p1, C_, p2], 1)]); lab = np.concatenate([lab[~mix_], la, lb, lb])
    key = t.ravel() * 64 + np.repeat(lab, 3); u, x = np.unique(key, return_inverse=True); x = x.ravel(); col = np.stack([lin(q['c']), *[lin(b[0]) for b in q['bands']]]); w = np.linalg.norm(np.cross(v[u // 64][x.reshape(-1, 3)[:, 1]] - v[u // 64][x.reshape(-1, 3)[:, 0]], v[u // 64][x.reshape(-1, 3)[:, 2]] - v[u // 64][x.reshape(-1, 3)[:, 0]]), axis=1); keep = w > 1e-12
    return v[u // 64], nn[u // 64], x.reshape(-1, 3)[keep], col[u % 64], np.full(len(u), q['m'])
def stick(L):
    b = 0; V, N, T, C_, M = [], [], [], [], []
    for v, n, t, c, m, *_ in L: V.append(v); N.append(n); T.append(np.asarray(t) + b); C_.append(c); M.append(m); b += len(v)
    return np.vstack(V).astype('f4'), np.vstack(N).astype('f4'), np.vstack(T).astype('i4'), np.vstack(C_).astype('f4'), np.concatenate(M).astype('i4')
def fewer(q, want, n=.045, c=.30, prune=False):
    v, nn, t, col, m = q
    if want >= len(t): return q
    att = np.hstack([nn * n, srgb(col) * c, np.eye(12)[m % 16] * .2, (m // 16)[:, None] * .3]); o, t, _ = simplify(v, t.astype('u4'), att, want, 0, prune=prune); return v[o], nn[o], t.astype('i4'), col[o], m[o]
def build(car, h=.0105, sizes=(9000, 2800, 900), hard=(1e9, 4200, 600), ground=True, say=True, near=None, nd=512, levels=3):
    """[(points, directions, triangles, colours, stuff, openness)] in three sizes."""
    S = [shell_mesh(q, h) for q in car.shells]; tot = sum(len(s[2]) * q['share'] for s, q in zip(S, car.shells)) or 1; H = lambda lod: [(v, n, t, np.tile(lin(c), (len(v), 1)), np.full(len(v), m)) for v, n, t, c, m, l in car.parts if (l >= lod if l >= 0 else lod > 0)]; out = []; rays = None; dirs = ball_dirs(nd)
    for k in range(levels):
        soft = [fewer(s, max(60, int(sizes[k] * len(s[2]) * q['share'] / tot))) for s, q in zip(S, car.shells)]; parts = H(k); q = stick(parts) if parts else None
        if q is not None and hard[k] < len(q[2]):
            full = q; q = fewer(full, int(hard[k]), .012, .22, prune=k > 1)
            if len(q[2]) < .5 * min(hard[k], len(full[2])): q = fewer(full, int(hard[k]), .012, .22)
        laid = []; cast = {}
        for g in car.signs:
            if g['lod'] < k: continue
            q_ = car.shells[g['on']]; sv, _, st = soft[g['on']][:3]; R_ = cast.setdefault(g['on'], Rays(sv, st)) if False else Rays(sv, st); v_, t_ = finer(g['v'], g['t'], 9. if 'tilt' in g else (min(g['e'], .024) if g['e'] < .06 else g['e'] * .75) if k == 0 else g['e'] * (1, 1.7, 3)[k]); z = g['F'][:, 2]; w = v_ @ g['F'].T + g['p'] + z * g['reach']; d = R_.thick(w, np.tile(z, (len(w), 1)), 0, 2 * g['reach']); hit = d < 1.98 * g['reach']; w = w - z * d[:, None]; n_ = nrm(np.stack([ev(q_['ops'], q_['P'], w + x) - ev(q_['ops'], q_['P'], w - x) for x in np.eye(3) * .004], 1)); hit &= (n_ @ z) > .10; w = w + n_ * g['lift'] * (1, 1.8, 3)[k]
            L0, L1 = (np.linalg.norm(a[t_[:, [1, 2, 0]]] - a[t_], axis=2).max(1) for a in (v_, w)); t_ = t_[hit[t_].all(1) & (L1 < 3.2 * L0 + .004)]
            if len(t_) and 'tilt' in g:                      # a gap: the paint of the body on its lips
                col = np.tile(lin(q_['c']), (len(w), 1)); n0 = n_
                for hue, o_, p_ in q_['bands']: col[ev(o_, p_, w - n_ * g['lift']) < 0] = lin(hue)
                S_ = np.column_stack([g['across'], np.zeros(len(w))]) @ g['F'].T; S_ = nrm(S_ - n0 * (S_ * n0).sum(1)[:, None]); n_ = nrm(n0 + S_ * g['tilt'][:, None]); laid.append((w - n0 * np.where(g['dark'] < 1, .0010, 0)[:, None], n_, oriented(w, n0, t_), col * np.where(g['dark'] < 1, .10, 1)[:, None], np.full(len(w), q_['m']), g['dark']))
            elif len(t_): laid.append((w, n_, oriented(w, n_, t_), np.tile(lin(g['c']), (len(w), 1)), np.full(len(w), g['m'])))
        L_ = soft + ([q] if q is not None else []) + laid; v, n, t, c, m = stick(L_); shade = np.concatenate([x[5] if len(x) > 5 else np.ones(len(x[0])) for x in L_])
        if rays is None:                                 # light: how much every point sees of the world, and to which side it is open; the ground is dark right below
            def tree(more):
                g = 30.; y = -1.004; b = len(v); G_ = [(-g, y, -g), (g, y, -g), (g, y, g), (-g, y, g)] if ground else []; V_ = np.vstack([v, more[0], np.array(G_).reshape(-1, 3)]); T0 = np.vstack([t[m[t[:, 0]] % 16 != GLASS], more[1] + b]); k_ = b + len(more[0]); return V_, np.vstack([T0, [(k_, k_ + 2, k_ + 1), (k_, k_ + 3, k_ + 2)]]) if ground else T0, len(T0)
            alone = (np.zeros((0, 3)), np.zeros((0, 3), int)); rays = [tree(alone), tree(near if near is not None else alone)]
        def ask(p, d): o = np.empty((len(p), 5), 'f4'); GL_.glow_open(ptr(f4(p)), ptr(f4(d)), len(p), ptr(dirs), len(dirs), F(.006), first, ptr(o)); return o
        # what nobody can see goes away (the wheels do not count: they turn and steer)
        V_, T_, first = rays[0]; hold = Rays(V_, T_); q = ask(v, n); op = q[:, 0] + q[:, 1]; dead = np.where((op[t] < .006).all(1) & (m[t[:, 0]] % 16 != GLASS))[0]
        if len(dead):                                    # big ones may be seen in their middle although all their corners are hidden
            a, b_, c_ = (v[t[dead, i]] for i in range(3)); fn = nrm(np.cross(b_ - a, c_ - a) + 1e-15); W = [(1 / 3, 1 / 3, 1 / 3), (.6, .2, .2), (.2, .6, .2), (.2, .2, .6), (.45, .45, .1), (.45, .1, .45), (.1, .45, .45)]; see = np.zeros(len(dead))
            for x in W: y = ask(a * x[0] + b_ * x[1] + c_ * x[2], fn); see = np.maximum(see, y[:, 0] + y[:, 1])
            dead = dead[see < .006]
        if near is not None: V_, T_, first = rays[1]; hold = Rays(V_, T_); q = ask(v, n)
        op = np.clip(q[:, 0] + q[:, 1], 0, 1); way = q[:, 2:5]
        t = np.delete(t, dead, 0)
        for _ in range(3):                               # points that lie inside other parts take the light of their neighbours
            low = op < .02; ed = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); ed = np.vstack([ed, ed[:, ::-1]]); ed = ed[low[ed[:, 0]] & ~low[ed[:, 1]]]
            if not len(ed): break
            sum_, cnt = np.zeros(len(op)), np.zeros(len(op)); np.add.at(sum_, ed[:, 0], op[ed[:, 1]]); np.add.at(cnt, ed[:, 0], 1); op = np.where(cnt > 0, .7 * sum_ / np.maximum(cnt, 1), op)
        way = np.where((np.linalg.norm(way, axis=1) > 1e-4)[:, None], nrm(way), n); way = nrm(way * (1 - .15 * op[:, None]) + n * .15)
        op = op * shade; g = m[t[:, 0]] % 16 == GLASS; t = np.vstack([t[~g], t[g]]); u, i = np.unique(t.ravel(), return_index=True); o = u[np.argsort(i)]; to = np.zeros(len(v), 'i4'); to[o] = range(len(o)); t = to[t]
        out.append(dict(v=v[o], n=n[o], c=c[o], m=m[o] % 16, go=m[o] // 16, ao=op[o], way=way[o], t=t, glass=int(g.sum()))); say and print(f'  {car.name}.{k}: {len(t)} triangles ({sum(len(x[2]) for x in soft)} soft), {len(o)} points', flush=True)
    return out
AX, AZ = (0, 0, 90), (90, 0, 0)                         # cylinders that lie along x, along z
def top(pts): return ext((0, 0, 0), pts, 3, .0005, (90, 0, 0))        # paint: an outline seen from above (x, z)
def flank(pts): return ext((0, 0, 0), pts, 3, .0005, (0, -90, 0))     # paint: an outline seen from the side (z, y)
def front(pts): return ext((0, 0, 0), pts, 3, .0005)                  # paint: an outline seen from the front (x, y)
def wing_(p, chord, tilt, thick=.13, camber=.09, n=9):
    """The section of a wing (z, y) that presses down; p: its middle (y, z)."""
    u = (1 - np.cos(np.linspace(0, math.pi, n))) / 2; t = thick * 1.48 * (.2969 * np.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1015 * u ** 4) * 2; m = -camber * 4 * u * (1 - u); a = math.radians(tilt); P = [(.5 - x, y) for x, y in zip(u, m + t)] + [(.5 - x, y) for x, y in list(zip(u, m - t))[-2:0:-1]]
    return [(p[1] + chord * (x * math.cos(a) + y * math.sin(a)), p[0] + chord * (y * math.cos(a) - x * math.sin(a))) for x, y in P]
class Racer(Car):
    """Parts that only cars have."""
    def foil(s, p, span, chord, tilt, c=CARBON, m=WEAVE, x=0, both=False, thick=.13, camber=.09, bend=0., sweep=0., taper=0., rows=9, **k):
        """A wing across the car (span: half of it); bend: how much higher its ends are, sweep: how far behind, taper: how much narrower."""
        n = 9; u = (1 - np.cos(np.linspace(0, math.pi, n))) / 2; th = thick * 1.48 * (.2969 * np.sqrt(u) - .126 * u - .3516 * u * u + .2843 * u ** 3 - .1015 * u ** 4) * 2; mid = -camber * 4 * u * (1 - u); a = math.radians(tilt); R = np.array([[math.cos(a), math.sin(a)], [-math.sin(a), math.cos(a)]])
        S = np.vstack([np.column_stack([.5 - u, mid + th]), np.column_stack([.5 - u, mid - th])[::-1]]); T = np.vstack([np.gradient(S[:n], axis=0), np.gradient(S[n:], axis=0)]); T[0] = (0, 1); T[-1] = (0, 1); N2 = nrm(np.column_stack([T[:, 1], -T[:, 0]])); V, N = [], []; e = .007 / max(span, .02)
        for w, q in [(-1 - e, .30), *[(w, 1.) for w in np.linspace(-1, 1, rows)], (1 + e, .30)]:
            o = S * (1, 1); o[:, 1] = np.tile(mid, 2)[np.r_[:n, 2 * n - 1:n - 1:-1]] * (1 - q) + o[:, 1] * q if q < 1 else o[:, 1]; g = min(abs(w), 1.) * (1 if w > 0 else -1); o = (o * chord * (1 - taper * g * g) * (.96 if q < 1 else 1)) @ R.T; d = N2 @ R.T; sl = 2 * bend * g / span; tip = 0 if q == 1 else math.copysign(.9, w); V.append(np.column_stack([np.full(len(o), x + w * span), p[0] + o[:, 1] + bend * g * g, p[1] + o[:, 0] - sweep * abs(g)])); N.append(nrm(np.column_stack([-sl * d[:, 1] + tip, d[:, 1], d[:, 0]])))
        r = len(V); j = 2 * n; t = quads(r, j, True); t = t[~((np.arange(len(t)) % j == n - 1))] if False else t; base = r * j; caps = []
        for i, z in ((0, -1.), (r - 1, 1.)): V.append(V[i].copy()); N.append(np.tile((z, 0., 0.), (j, 1))); caps += [(base + b_, base + (j - 1 - b_), base + b_ + 1) for b_ in range(n - 1)] + [(base + b_ + 1, base + (j - 1 - b_), base + (j - 2 - b_)) for b_ in range(n - 1)]; base += j
        s.add((np.vstack(V), np.vstack(N), np.vstack([t, np.array(caps)])), c=c, m=m, both=both, **{'lod': 2, **k})
    def guard(s, p, r, w, a0, a1, c, m=PAINT, both=True, lod=2):
        """A mud guard over a wheel (its axle is p): a crowned sheet with rolled edges, dark below. Angles from the front over the top to the back."""
        n, k = 20, 11; a, u = np.radians(np.linspace(a0, a1, n)), np.linspace(-1, 1, k); q = r + .020 * (1 - u * u) - .030 * np.abs(u) ** 7; end = np.minimum(np.arange(n), np.arange(n)[::-1]); q = q[None] - np.where(end == 0, .010, 0)[:, None]; W = w * (1 - np.where(end == 0, .06, 0))[:, None] * u[None]
        P = np.stack([p[0] + W, p[1] + q * np.sin(a)[:, None], p[2] + q * np.cos(a)[:, None]], -1); N = nrm(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))); out = np.stack([0 * W, np.repeat(np.sin(a)[:, None], k, 1), np.repeat(np.cos(a)[:, None], k, 1)], -1); N = N * np.sign((N * out).sum(-1))[..., None]; t = quads(n, k)
        s.add((P.reshape(-1, 3), N.reshape(-1, 3), t), c=c, m=m, both=both, lod=lod); s.add(((P - N * .012).reshape(-1, 3), -N.reshape(-1, 3), t), c=INK, m=DULL, both=both, lod=1); E = np.vstack([P[:, 0], P[-1, 1:], P[::-1, -1][1:], P[0, ::-1][1:-1]]); s.tube(E - nrm(np.stack([0 * E[:, 0], E[:, 1] - p[1], E[:, 2] - p[2]], 1)) * .005, .0085, c, m, 7, close=True, both=both, lod=1)
    def duo(s, f):                                       # the same thing on both sides, not mirrored (writing)
        for q in (1, -1): f(q)
    def cap_(s, on, p, out, r=.045, c=SILVER):           # the lid of the tank
        s.rev([(-.02, r * 1.25), (.006, r * 1.25), (.012, r * 1.12), (.012, r * 1.0), (.026, r * .96), (.032, r * .80), (.032, .0001)], p, out, c, CHROME, 22, lod=0); F_ = turnto(out); s.box(V3(p) + V3(nrm(out)) * .034, (r * .80, .010, .008), .004, F_, c, CHROME, lod=0)
    def seatback(s, z, y=-.36, w=.27, h=.17, c='#2B2F4A', edge='orange', lean=10):
        """The back of the seat, with its seams and two belts."""
        R = rotm((-lean, 0, 0)); P = rounded([(-w, -h), (w, -h), (w * .92, h * .55), (w * .62, h), (-w * .62, h), (-w * .92, h * .55)], .06, 5); s.plate(P, .045, (0, y, z), R, .022, c, HIDE, lod=1); Q = np.array(P); Q = np.column_stack([Q * .965, np.full(len(Q), .040)]) @ R.T + V3((0, y, z)); s.tube(Q, .0085, edge, HIDE, 6, close=True, lod=0)
        for x in (-.62, 0, .62): s.tube([V3((0, y, z)) + R @ V3((x * w, v * h, .046 + .004 * math.cos(v * 1.5))) for v in np.linspace(-.9, .62 if x else .86, 6)], .0045, edge, HIDE, 4, ends=False, lod=0)
        [s.plate(rounded([(q * w * .34 - .028, -h), (q * w * .34 + .028, -h), (q * w * .30 + .028, h * .96), (q * w * .30 - .028, h * .96)], .01, 2), .006, V3((0, y, z)) + R @ V3((0, 0, .050)), R, .003, INK, CLOTH, lod=0) for q in (1, -1)]
    def fins_(s, p, n, step, h, c=STEEL, m=CHROME, axis=1, b=.005):   # cooling fins of an engine: a pile of plates
        for i in range(n): o = V3(p); o[axis] += (i - (n - 1) / 2) * step; s.box(o, h, b, None, c, m, lod=1)
    def hit(s, on, p, out, reach=.5):
        """Where the body is when one looks at p from `out`, and which way it faces there."""
        z = nrm(V3(out)); w = V3(p) + z * reach; ops, P = on['ops'], on['P']
        for _ in range(90):
            d = float(ev(ops, P, w[None])[0])
            if d < .0008: break
            w = w - z * min(.05, d * .8)
            if (w - V3(p)) @ z < -2 * reach: return None, None
        g = np.array([float(ev(ops, P, (w + x)[None])[0] - ev(ops, P, (w - x)[None])[0]) for x in np.eye(3) * .004]); return w, nrm(g)
    def rivets(s, on, pts, out, r=.010, c=SILVER, reach=.4):    # half balls on the body
        for p in pts:
            w, n = s.hit(on, p, out, reach)
            if w is not None: s.ball(w, r, c, CHROME, n=8, lod=0)
    def headlamp(s, on, p, out, r, c='#F4FBFF', sink=.35, look=None, both=False, deep=.5, ring=.22, **k):
        """A lamp that sits in the body, in a round socket that is cut out for it: p is looked for on its surface."""
        for q in ((1, -1) if both else (1,)):
            m = V3((q, 1, 1)); w, n = s.hit(on, V3(p) * m, V3(out) * m); z = nrm(n if look is None else V3(look) * m); o = w - n * r * sink; s.lamp(o, r, z, c, deep, ring=ring, **k)
            if sink > -.15: F_ = turnto(z); on['ops'] = np.concatenate([on['ops'], pack([cut(cyl(tuple(o + z * r * 1.75), r * (1 + ring) * 1.07, r * 1.9, .01, np.stack([F_[:, 0], F_[:, 2], -F_[:, 1]], 1)), .016)], .1)[0]])
