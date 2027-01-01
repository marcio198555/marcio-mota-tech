"""5.0: characters with a sculpted skin and a picture on it: python3 tools/toys/hd.py KEY [KEY ...] [verts=9500] [size=1024] [--fast]
in:  /home/claude/art3d/work/KEY.npz (remesh.py: one closed skin and the model as a cloud of coloured points), hd_toys.py (where eyes, mouth, neck, ears, tail, fur are)
out: game/assets/toys/KEY.bin (as export.py, and behind it: place on the picture, second bone, its share, length of the fur), KEY.webp (the picture; next to it KEY-m.webp: roughness, metal), few/KEY.bin, toys.json
The light baked into every point is the same as for the toys of clay (export.py, bake.c), here traced with rays through the triangles."""
import sys, os, json, gzip, time, tempfile, subprocess, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, HERE + '/../lands')
from scipy.spatial import cKDTree; from scipy import ndimage; from PIL import Image
from embreex import rtcore_scene as RS; from embreex.mesh_construction import TriangleMesh; import xatlas
import export as E; from land import simplify as few_tris
A = [a for a in sys.argv[1:] if '=' not in a and a[:2] != '--']; K = dict(a.split('=') for a in sys.argv[1:] if '=' in a); FAST = '--fast' in sys.argv; WORK = K.get('work', '/home/claude/art3d/work'); OUT = HERE + '/../../game/assets/toys'
f4 = lambda a: np.ascontiguousarray(a, 'f4'); unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); linear = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
SKIN, EYE, LIPS = 5, 6, 7                                # the materials of the sculpted skin, of its eyes and its mouth (the others are those of the clay)
def vertex_normals(v, t):
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v)
    for k in range(3): np.add.at(n, t[:, k], f)
    return unit(n)
def along(p, a, b):
    """Distance to the line a-b, and how far along it (0 at a, 1 at b; before and behind it goes on)."""
    a, b = np.array(a, 'f4'), np.array(b, 'f4'); d = b - a; u = ((p - a) @ d) / (d @ d); q = a + np.clip(u, 0, 1)[:, None] * d; return np.linalg.norm(p - q, axis=1), u
class Rays:
    def __init__(s, v, t): s.v, s.t = v, t; s.sc = RS.EmbreeScene(); TriangleMesh(s.sc, f4(v[t]))
    def hit(s, o, d, far): r = s.sc.run(f4(o), f4(d), dists=np.full(len(o), far, 'f4') if np.isscalar(far) else f4(far), output=True); return r
    def free(s, o, d, far): return (s.hit(o, d, far)['primID'] < 0).astype('f4')
def frames(n):
    a = np.where(np.abs(n[:, 1:2]) < .9, np.stack([n[:, 2], 0 * n[:, 0], -n[:, 0]], 1), np.stack([0 * n[:, 0], -n[:, 2], n[:, 1]], 1)); a = unit(a); return a, np.cross(n, a)
def sh(w): x, y, z = w.T; return np.stack([.282095 + 0 * x, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)], 1)
def turns(R, v, n, i, k, side=4, eps=.012):
    """Share of square lamp i that reaches every point, for k turns of the toy (export.turns)."""
    q, X, Y = E.lamp(i, k); a = v + n * eps; out = np.ones((len(v), k), 'f4')
    for j in range(k):
        S = B = 0
        for s in range(side * side):
            u, w = ((s % side) + .5) / side * 2 - 1, ((s // side) + .5) / side * 2 - 1; d = q[j] + X[j] * u + Y[j] * w - a; far = np.linalg.norm(d, axis=1, keepdims=True); d = d / far; c = (d * n).sum(1); low = c < .06; d[low] += n[low] * (.06 - c[low])[:, None]; d = unit(d); b = np.maximum(c, .02); S = S + b * R.free(a, d, 3.2); B = B + b
        out[:, j] = S / B
    return out
def room(R, v, n, dirs, ground, col, floor=None, GN=56, GS=3.2, hits=False, reach=2.6):
    """T: free directions x cosine in harmonics; C: colour of what is in the way; what each blocked direction meets (export.transfer). col: colour of every triangle."""
    a = v + n * .012; X, Y = frames(n); T, C = np.zeros((len(v), 9), 'f8'), np.zeros((len(v), 3), 'f8'); H = np.full((len(v), dirs), -1, 'i4') if hits else None; turn = (np.arange(len(v)) * 2.399963) % 6.2831853
    for d in range(dirs):
        u = (d + .5) / dirs; r, z = np.sqrt(u), np.sqrt(1 - u); f = 2.3999632 * d + turn; w = X * (r * np.cos(f))[:, None] + Y * (r * np.sin(f))[:, None] + n * z; far = np.full(len(v), reach); down = w[:, 1] < -1e-3; q = np.where(down, (ground - a[:, 1]) / np.where(down, w[:, 1], -1), 1e9); on = q < far; far = np.where(on, np.maximum(q, 1e-3), far)
        r_ = R.hit(a, w, far); h = r_['primID']; s = (h < 0).astype('f8'); C += np.where(h[:, None] >= 0, col[np.maximum(h, 0)], 0)
        if hits: H[:, d] = h
        if floor is not None:
            g = (a + w * far[:, None])[:, [0, 2]]; g = (g + GS) / (2 * GS) * (GN - 1); ok = on & (g >= 0).all(1) & (g < GN - 1).all(1); s = np.where(ok & (h < 0), s * ndimage.map_coordinates(floor, [np.clip(g[:, 1], 0, GN - 1), np.clip(g[:, 0], 0, GN - 1)], order=1), s)
        T += sh(w) * s[:, None]
    return f4(T / dirs), f4(C / dirs), H
def bounce(v, n, t, T, C, V, H):
    """Light from skin to skin (export.bounce)."""
    tri = t.reshape(-1, 3); e = np.zeros((len(v), E.TURNS + 1), 'f4')
    for i, (_, s, aim, w) in enumerate(E.LAMPS):
        q = E.lamp(i, E.TURNS)[0]
        for k in range(E.TURNS): d = q[k] - v; r2 = (d * d).sum(1); e[:, k] += w * E.sink((n * d).sum(1) / np.sqrt(r2), .22) / r2 / np.pi * (V[i][:, k] if i in V else T[:, 0] / .282095)
    e[:, E.TURNS] = np.clip(T[:, 0] / .282095 * .85 + T[:, 1] * .5, 0, None); on = H >= 0
    def gather(x): m = x[tri].mean(1); s = np.zeros((len(v), x.shape[1])); c = np.zeros(len(v)); [(np.add.at(s, np.flatnonzero(on[:, d]), m[H[on[:, d], d]]), np.add.at(c, np.flatnonzero(on[:, d]), 1)) for d in range(H.shape[1])]; return s / np.maximum(c, 1e-6)[:, None]
    g = gather(e); g = gather(f4(e + (C @ [.6, .3, .1])[:, None] * g)); a = 2 * np.pi * np.arange(E.TURNS) / E.TURNS; h = g[:, :E.TURNS]
    return np.stack([h.mean(1), 2 * (h * np.cos(a)).mean(1), 2 * (h * np.sin(a)).mean(1), 2 * (h * np.cos(2 * a)).mean(1), 2 * (h * np.sin(2 * a)).mean(1), g[:, E.TURNS]], 1)
def reduce(v, t, att, want):
    with tempfile.TemporaryDirectory() as d:
        open(d + '/a', 'wb').write(np.array([len(v), len(t), att.shape[1]], 'i4').tobytes() + f4(v).tobytes() + f4(att).tobytes() + t.astype('u4').tobytes()); subprocess.check_call(['node', HERE + '/simplify.mjs', d + '/a', d + '/b', str(want)]); r = open(d + '/b', 'rb').read()
    nv, nt = np.frombuffer(r, 'i4', 2); return np.frombuffer(r, 'u4', nv, 12), np.frombuffer(r, 'u4', nt * 3, 12 + 4 * nv).reshape(-1, 3).astype('i4'), np.frombuffer(r, 'f4', 1, 8)[0]
def picture(v, n, t, uv, cloud, size):
    """What the cloud of coloured points shows at every place of the picture."""
    pos, nrm, col, rough, metal, T = cloud; P = np.zeros((size, size, 3), 'f4'); N = np.zeros((size, size, 3), 'f4'); on = np.zeros((size, size), bool); q = uv * size - .5
    for a, b, c in t:
        A, B, C = q[a], q[b], q[c]; x0, y0 = np.floor(np.minimum(np.minimum(A, B), C)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C)).astype(int); x0, y0 = max(x0, 0), max(y0, 0); X, Y = np.meshgrid(np.arange(x0, min(x1, size - 1) + 1), np.arange(y0, min(y1, size - 1) + 1)); D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])
        if abs(D) < 1e-9: continue
        w1 = ((X - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (Y - A[1])) / D; w2 = ((B[0] - A[0]) * (Y - A[1]) - (X - A[0]) * (B[1] - A[1])) / D; w0 = 1 - w1 - w2; m = (w0 > -.02) & (w1 > -.02) & (w2 > -.02) & ~on[Y, X]
        if not m.any(): continue
        y, x, a0, a1, a2 = Y[m], X[m], w0[m][:, None], w1[m][:, None], w2[m][:, None]; P[y, x] = v[a] * a0 + v[b] * a1 + v[c] * a2; N[y, x] = n[a] * a0 + n[b] * a1 + n[c] * a2; on[y, x] = True
    p, m = P[on], unit(N[on]); d, k = T.query(p, k=8, workers=-1); w = np.exp(-(d / .0045) ** 2) * np.clip((nrm[k] * m[:, None]).sum(2) + .15, 1e-4, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-9)
    im = np.zeros((size, size, 5), 'f4'); im[on] = np.concatenate([(col[k] * w[..., None]).sum(1), (rough[k] * w).sum(1, keepdims=True), (metal[k] * w).sum(1, keepdims=True)], 1); return im, on, P, N
def spread(im, on): i, j = ndimage.distance_transform_edt(~on, return_distances=False, return_indices=True); return im[i, j]
def patch(R, cx, cy, rx, ry, lift, rings=5, around=20, z0=3):
    """A small shield that lies on the skin, seen from the front: its points, triangles, and how far from its border each one is (1 in the middle)."""
    P = [(0, 0)] + [(np.cos(a) * r, np.sin(a) * r) for r in np.arange(1, rings + 1) / rings for a in 2 * np.pi * np.arange(around) / around]; P = np.array(P); x, y = cx + P[:, 0] * rx, cy + P[:, 1] * ry; o = np.stack([x, y, np.full(len(x), z0)], 1); r = R.hit(o, np.tile([0, 0, -1.], (len(x), 1)), 9.); z = z0 - r['tfar']; z = np.where(r['primID'] >= 0, z, np.median(z[r['primID'] >= 0]))
    t = [(0, 1 + i, 1 + (i + 1) % around) for i in range(around)]
    for g in range(rings - 1):
        a, b = 1 + g * around, 1 + (g + 1) * around; t += [q for i in range(around) for q in ((a + i, b + i, b + (i + 1) % around), (a + i, b + (i + 1) % around, a + (i + 1) % around))]
    v = np.stack([x, y, z + lift], 1); return f4(v), np.array(t, 'i4'), f4(1 - np.linalg.norm(P, axis=1)), f4(P)
def ruler(R, uv, t, im, mv, box, out, W=900):
    """The skin seen straight from the front with a ruler, in the numbers of hd_toys.py: box = x0, y0, x1, y1."""
    from PIL import ImageDraw; x0, y0, x1, y1 = box; H = round(W * (y1 - y0) / (x1 - x0)); X, Y = np.meshgrid(np.linspace(x0, x1, W), np.linspace(y1, y0, H)); o = np.stack([X.ravel(), Y.ravel(), np.full(X.size, 3.)], 1) - [mv[0], 0, mv[2]]; o[:, 2] = 3.; r = R.hit(o, np.tile([0, 0, -1.], (len(o), 1)), 9.); f = r['primID']; h = f >= 0; q = o[h] + np.array([0, 0, -1.]) * r['tfar'][h][:, None]; T3 = R.v[t[f[h]]]; e1, e2, w = T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0], q - T3[:, 0]
    d11, d12, d22, w1, w2 = (e1 * e1).sum(1), (e1 * e2).sum(1), (e2 * e2).sum(1), (w * e1).sum(1), (w * e2).sum(1); D = np.maximum(d11 * d22 - d12 * d12, 1e-12); b, c = (d22 * w1 - d12 * w2) / D, (d11 * w2 - d12 * w1) / D; U = uv[t[f[h]]]; u = U[:, 0] * (1 - b - c)[:, None] + U[:, 1] * b[:, None] + U[:, 2] * c[:, None]; S = im.shape[0]; P = np.ones((len(o), 3), 'f4'); P[h] = im[np.clip(u[:, 1] * S, 0, S - 1).astype(int), np.clip(u[:, 0] * S, 0, S - 1).astype(int), :3]
    I = Image.fromarray((np.clip(srgb(P.reshape(H, W, 3)), 0, 1) * 255).astype('u1')); d = ImageDraw.Draw(I)
    for k in np.arange(np.ceil(x0 / .05), x1 / .05): x = (k * .05 - x0) / (x1 - x0) * W; d.line([(x, 0), (x, H)], fill=(0, 90, 255) if k % 2 == 0 else (150, 190, 255)); k % 2 == 0 and d.text((x + 2, 2), f'{k * .05:.2f}', fill=(0, 0, 0))
    for k in np.arange(np.ceil(y0 / .05), y1 / .05): y = (y1 - k * .05) / (y1 - y0) * H; d.line([(0, y), (W, y)], fill=(0, 90, 255) if k % 2 == 0 else (150, 190, 255)); k % 2 == 0 and d.text((2, y + 2), f'{k * .05:.2f}', fill=(0, 0, 0))
    I.save(out, quality=90)
def eyeball(R, cx, cy, rx, ry, bulge, out=1.12, rings=6, around=32):
    """A smooth dome over the painted eye: its middle is `bulge` radii further out than the skin; places from -1 to 1 (its rim), a little beyond."""
    P = np.array([(0, 0)] + [(np.cos(a) * r, np.sin(a) * r) for r in out * np.arange(1, rings + 1) / rings for a in 2 * np.pi * np.arange(around) / around]); x, y = cx + P[:, 0] * rx, cy + P[:, 1] * ry; o = np.stack([x, y, np.full(len(P), 3.)], 1); r = R.hit(o, np.tile([0, 0, -1.], (len(P), 1)), 9.); z = 3 - r['tfar']; z = np.where(r['primID'] >= 0, z, np.median(z[r['primID'] >= 0]))   # (a rim beside the skin, an eye on a stalk: no point far behind)
    M = np.stack([np.ones(len(P)), P[:, 0], P[:, 1], P[:, 0] ** 2, P[:, 1] ** 2], 1); w = np.ones(len(P))
    for _ in range(6): c = np.linalg.lstsq(M * w[:, None], z * w, rcond=None)[0]; w = 1 / (1 + (np.abs(z - M @ c) / .008) ** 2)
    r2 = (P ** 2).sum(1) / out ** 2; flat = M @ c; z = np.maximum(flat, z - .002) + .004 + bulge * min(rx, ry) * (1 - r2)
    t = [(0, 1 + i, 1 + (i + 1) % around) for i in range(around)]
    for g in range(rings - 1): a, b = 1 + g * around, 1 + (g + 1) * around; t += [q for i in range(around) for q in ((a + i, b + i, b + (i + 1) % around), (a + i, b + (i + 1) % around, a + (i + 1) % around))]
    return f4(np.stack([x, y, z], 1)), np.array(t, 'i4'), f4(1 - np.sqrt(r2)), f4(P)
def make(key, D):
    t0 = time.time(); Z = np.load(f'{WORK}/{key}.npz'); mv = np.array([D['mid'][0], 0, D['mid'][1]], 'f4'); v, t, pos, nrm, col, rough, metal = Z['hv'] - mv, Z['ht'], Z['pos'] - mv, Z['nrm'], Z['col'], Z['rough'], Z['metal']; at = lambda q: tuple(np.array(q, 'f4') - (mv if len(q) == 3 else mv[[0, 1]])); T = cKDTree(pos)
    # the skin lies on the model again, a little smoothed
    nb = [[] for _ in range(3)]; d, k = T.query(v, k=8, workers=-1); n = vertex_normals(v, t); w = np.exp(-(d / .008) ** 2) * np.clip((nrm[k] * n[:, None]).sum(2), 0, 1) + 1e-9; off = (((pos[k] - v[:, None]) * n[:, None]).sum(2) * w).sum(1) / w.sum(1); v = v + n * np.clip(off, -.014, .014)[:, None]
    from scipy.sparse import coo_matrix; e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]); M = coo_matrix((np.ones(len(e) * 2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(v),) * 2).tocsr(); M.data[:] = 1; deg = np.asarray(M.sum(1)).ravel()[:, None]
    for lam in (.5, -.52, .5, -.52): v = v + lam * (M @ v / deg - v)
    v = f4(v); n = vertex_normals(v, t); c = srgb((col[k] * w[..., None]).sum(1) / w.sum(1, keepdims=True))
    o, q, err = reduce(v, t, np.hstack([n * .03, c * .035]), int(K.get('verts', D.get('verts', 9500)))); v, n, t = v[o], n[o], q; print(f'  {key}: {len(Z["hv"])} -> {len(v)} points, {len(t)} triangles, away {err:.4f}, {time.time() - t0:.0f} s', flush=True)
    at_ = xatlas.Atlas(); at_.add_mesh(f4(v), t.astype('u4'), f4(n)); co, po = xatlas.ChartOptions(), xatlas.PackOptions(); co.max_iterations = 3; po.padding = 5; po.resolution = int(K.get('size', D.get('size', 1024))); po.bruteForce = True; at_.generate(co, po); vm, t, uv = at_[0]; t = t.astype('i4'); size = po.resolution; v, n = f4(v[vm]), f4(n[vm]); scale = max(at_.width, at_.height) / size
    if at_.atlas_count > 1 or scale > 1: print('  the picture is too small:', at_.atlas_count, at_.width, at_.height)
    im, on, PP, NN = picture(v, n, t, uv, (pos, nrm, col, rough, metal, T), size); film = K.get('in', '/home/claude/art3d/in') + f'/{key}.png'; mid_ = float(D.get('mirror', D['mid'][0]) - mv[0])
    if os.path.exists(film) and '--plain' not in sys.argv: import detail; detail.LIMIT = D.get('cam'); im = detail.film(Rays(v, t), (pos, col, T), np.array(Image.open(film).convert('RGB')), im, on, PP, NN, mid_, float(K.get('flat', D.get('flat', .25))), [(*at(q[:2]), max(q[2:4]) * 1.5) for q in D.get('eyes', [])] + [(*at(D[m][:2]), .16) for m in ('mouth', 'mouth2') if m in D], show=K.get('show'), lips=[(*at(D[m][:2]), *D['mouth'][2:]) for m in ('mouth', 'mouth2') if m in D] or None)
    im = spread(im, on); print(f'  picture {size}, {on.mean() * 100:.0f} % used, {len(v)} points, {time.time() - t0:.0f} s', flush=True)
    bk = None
    if 'beak' in D: # a bird: its closed beak is cut open along its line (beak.py)
        import beak; bx, by = at(D['beak'][:2]); hw_ = D['beak'][2]; Rb = Rays(v, t); g_ = np.array([(a, b) for a in np.linspace(-.35, .35, 9) for b in np.linspace(-.3, .3, 7)]) * hw_; o_ = np.stack([bx + g_[:, 0], by + g_[:, 1], np.full(len(g_), 3.)], 1); r_ = Rb.hit(o_, np.tile([0, 0, -1.], (len(o_), 1)), 9.); tip = float((3 - r_['tfar'][r_['primID'] >= 0]).max())
        look = lambda k_: im[np.clip(uv[k_][..., 1] * size, 0, size - 1).astype(int), np.clip(uv[k_][..., 0] * size, 0, size - 1).astype(int), :3]; hue = lambda c_: c_ / np.maximum(c_.sum(-1, keepdims=True), 1e-4); mine = np.linalg.norm(hue(look(np.arange(len(v)))) - np.median(hue(look(t[r_['primID'][r_['primID'] >= 0]][:, 0])), 0), axis=1) < D.get('beakhue', .13)
        v, n, uv, t, _, *bk = beak.cut(v, n, uv, t, tip, (bx, by, *D['beak'][2:]), mine.astype('f4')); print(f'  beak: tip {tip:.3f}, {int((bk[0] > .5).sum())} points go down with it')
    if 'face' in K: e_ = D.get('eyes', [(D['mid'][0], .3, .1, .1)]); cx_, cy_ = np.mean([q[0] for q in e_]), np.mean([q[1] for q in e_]); ruler(Rays(v, t), uv, t, im, mv, (cx_ - .48, cy_ - .55, cx_ + .48, cy_ + .33), K['face'])
    # bones: name -> where; every point hangs on two at most
    bones, up, piv = ['body'], [-1], [(0, -1, 0)]; W = {}
    def bone(name, on_, p): bones.append(name); up.append(bones.index(on_)); piv.append(tuple(float(x) for x in p)); return len(bones) - 1
    b1, b2, w2 = np.zeros(len(v), 'i4'), np.zeros(len(v), 'i4'), np.zeros(len(v), 'f4'); tail = np.zeros(len(v))
    def hang(i, w): nonlocal b1, b2, w2; parent = up[i]; k = w > w2 * 0 + 1e-3; b2[k] = i; b1[k] = parent; w2[k] = w[k]
    limb = D.get('limbs', {}); mask = {}; way = {}
    for name, L in limb.items():
        P = [np.array(at(p), 'f4') for p in L['line']]; r = np.full(len(v), 9.); far = np.zeros(len(v)); long_ = np.cumsum([0] + [np.linalg.norm(q - p) for p, q in zip(P, P[1:])])
        for k, (p, q) in enumerate(zip(P, P[1:])): d_, u = along(v, p, q); near = d_ < r; far = np.where(near, (long_[k] + np.clip(u, 0, 1) * (long_[k + 1] - long_[k])) / long_[-1], far); r = np.minimum(r, d_)
        way[name] = far; _, u = along(v, P[0], P[1]); ax = 'xyz'.index(L['keep'][0]) if 'keep' in L else 0
        mask[name] = (r < L['r']) * step(*L.get('soft', (-.1, .35)), u) * (step(*L['keep'][1:], v[:, ax] + mv[ax]) if 'keep' in L else 1)
    head = None
    if 'neck' in D:
        y, soft = D['neck'][:2]; hb = bone('head', 'body', (0, y, D['neck'][2] - mv[2] if len(D['neck']) > 2 else 0)); w = step(y - soft, y + soft, v[:, 1])
        for name, L in limb.items():
            if L.get('on', 'body') == 'body': w = w * (1 - np.minimum(mask[name] * 4, 1))
        head = w; hang(hb, w)
    top = 'head' if head is not None else 'body'
    LINKS = dict(tail=3, scarf=2, ear=2, trunk=3)
    for name, L in limb.items():
        i = bone(name, L.get('on', 'body'), at(L.get('pivot', L['line'][0]))); w = mask[name] * (head if L.get('on') == 'head' and head is not None else 1); hang(i, w)
        # further links: every one hangs on the one before, half of the skin between two joints follows the one, half the other
        links = L.get('links', next((c for k, c in LINKS.items() if name.startswith(k)), 1)); P = [np.array(at(p), 'f4') for p in L['line']]; long_ = np.cumsum([0] + [np.linalg.norm(q - p) for p, q in zip(P, P[1:])]); long_ = long_ / long_[-1]
        for k in range(1, links):
            u0 = k / links * L.get('to', .92); g = max(j for j in range(len(P) - 1) if long_[j] <= u0); q = P[g] + (P[g + 1] - P[g]) * (u0 - long_[g]) / (long_[g + 1] - long_[g]); j = bone(name[:len(name) - (name[-1] in 'LR')] + (name[-1] if name[-1] in 'LR' else '') + str(k + 1), name if k == 1 else bones[-1], q)
            half = .5 / links; c = step(u0 - half, u0 + half, way[name]); on_ = (w > .985) & (c > 1e-3) & ((b2 == i) | (b2 == j - 1)); b1[on_], b2[on_], w2[on_] = j - 1, j, c[on_]
    # fur: how long it is at every point (0 = none)
    F = D.get('fur'); hair = np.zeros(len(v), 'f4')
    if F:
        hair[:] = F['len']; big = max([F['len']] + [f[0] for f in F.get('more', [])])
        for L_, a, b, r, s in F.get('more', []): g = step(r + s, r, along(v, at(a), at(b))[0]); hair = hair * (1 - g) + L_ * g
        for y0, y1, x0, x1, z0, z1 in F.get('bald', []):
            p = v + mv; k = (p[:, 1] > y0) & (p[:, 1] < y1) & (p[:, 0] > x0) & (p[:, 0] < x1) & (p[:, 2] > z0) & (p[:, 2] < z1); hair[k] = 0
        for a, b, r, s in F.get('short', []): hair = hair * step(r, r + s, along(v, at(a), at(b))[0])
        if F.get('auto'): # short round the eyes and the mouth, wherever they sit
            for q in [(q, max(q[2:4])) for q in D.get('eyes', [])] + ([(D['mouth'], D['mouth'][2])] if 'mouth' in D else []) + ([(D['beak'], D['beak'][2] * 1.2)] if 'beak' in D else []): hair = hair * step(q[1] * .95, q[1] * 1.7, np.linalg.norm(v[:, :2] - np.array(at(q[0][:2]), 'f4'), axis=1) + 9. * (v[:, 2] < 0))
        if 'mouth' in D: # no hair over the line of the lips, or its edge looks like a saw
            mx, my = at(D['mouth'][:2]); mw, drop = D['mouth'][2:4]; hair = hair * step(1., 1.6, np.hypot((v[:, 0] - mx) / (1.15 * mw), (v[:, 1] - my) / max(.55 * drop, .045)) + 9. * (v[:, 2] < 0))
    R0 = Rays(v, t); lumps = [dict(v=v, n=n, t=t, b1=b1, b2=b2, w=w2, mat=SKIN, row=0, dist=np.zeros((len(v), 4), 'f4'), uv=uv, hair=hair)]; rows = [['#FFFFFF']]
    # lids over the painted eyes, and a mouth that opens over the painted one
    pick = lambda x, y, r=.03: (lambda q: '#%02X%02X%02X' % tuple(int(round(255 * z)) for z in srgb(np.median(col[T.query(q, k=400)[1]], 0))))(np.array([x, y, 3 - R0.hit([[x, y, 3.]], [[0, 0, -1.]], 9.)['tfar'][0]]))
    def beside(x, y, dx, dy, k=.55):
        """Places on the picture for a patch: the fur around the point (x, y) of the face, a little of it."""
        q = np.array([[x, y, 3.], [x + .03, y, 3.], [x, y + .03, 3.]], 'f4'); r = R0.hit(q, np.tile([0, 0, -1.], (3, 1)), 9.); o = q + np.array([0, 0, -1.]) * r['tfar'][:, None]; f = t[r['primID'][0]]; A_, B_, C_ = v[f]; e1, e2 = B_ - A_, C_ - A_; M_ = np.stack([e1, e2], 1); w_ = np.linalg.lstsq(M_, (o - A_).T, rcond=None)[0]; u0 = uv[f[0]][:, None] + np.stack([uv[f[1]] - uv[f[0]], uv[f[2]] - uv[f[0]]], 1) @ w_
        return (u0[:, :1] + (u0[:, 1:2] - u0[:, :1]) / .03 * dx * k + (u0[:, 2:3] - u0[:, :1]) / .03 * dy * k).T
    # eyes of their own: a shield like a watch glass over the painted one; iris, lids and lashes are drawn by the game (toy-skin.ts), sharp from any distance
    for name, q in zip(('eyeL', 'eyeR', 'eyeL2', 'eyeR2'), D.get('eyes', [])):
        cx, cy = at(q[:2]); rx, ry = q[2:4]; pv, pt, edge, pp = eyeball(R0, cx, cy, rx, ry, D.get('bulge', .2)); i = bone(name, top, (cx, cy, float(pv[:, 2].mean()))); m = len(pv); dist = np.full((m, 4), -.1, 'f4'); dist[:, 1] = np.clip((rx / ry - 1) * .1, -.1, .1); dist[:, 2] = (.09 if D.get('screen') else .05) * (1 if q[0] > D['mid'][0] else -1)
        rows.append([D.get('iris', '#7A3E1C'), [(q[4] if len(q) > 4 else D.get('lid')) or pick(cx, cy + ry * 1.75), .01], [D.get('lash', '#1E100B'), .01], [D.get('white', '#F4EFEA'), .01]])
        n0 = vertex_normals(pv, pt); X_ = unit(np.cross([0, 1, 0], n0)); n0 = unit(n0 + X_ * pp[:, :1] * .85 + np.cross(n0, X_) * pp[:, 1:] * .85) # round like a ball, however flat it lies
        lumps.append(dict(v=pv, n=n0, t=pt, b1=np.full(m, i), b2=np.full(m, i), w=np.zeros(m), mat=EYE, row=len(rows) - 1, dist=dist, uv=(pp + 1.3) / 2.6, hair=np.zeros(m)))
    lips = None
    for mn, jn in (('mouth', 'jaw'), ('mouth2', 'jaw2')):
        if mn not in D: continue
        # a mouth that is drawn by the game (toy-skin.ts): a strip that lies on the closed line of the lips; here only where it is, and how the face is curved there
        cx, cy = at(D[mn][:2]); mw, drop = D['mouth'][2:4]; dip, rise = (tuple(D['mouth'][4:]) + (.03, .045)[len(D['mouth']) - 4:])[:2]; line_ = lambda u: rise * u * u - dip * np.sin(np.pi * np.abs(u)); X, Y = [q.ravel() for q in np.meshgrid(np.linspace(-1.1 * mw, 1.1 * mw, 23), np.linspace(-1.05 * drop, max(rise, .02), 15))]; o = np.stack([cx + X, cy + Y, np.full(X.size, 3.)], 1); z = 3 - R0.hit(o, np.tile([0, 0, -1.], (len(o), 1)), 9.)['tfar']; ok = z > z.max() - .35
        M = np.stack([np.ones(X.size), X, Y, X * X, Y * Y], 1)[ok]; c_ = np.linalg.lstsq(M, z[ok], rcond=None)[0]; lift = float(np.clip((z[ok] - M @ c_).max(), 0, .03) + .005); surf = lambda x, y: c_[0] + c_[1] * x + c_[2] * y + c_[3] * x * x + c_[4] * y * y; NU, S_ = 29, np.array([-1, 0, .14, .34, .6, .86, 1, 2.]); U, V_ = np.meshgrid(np.linspace(-1, 1, NU), S_); u, q_ = U.ravel(), V_.ravel(); y = line_(u) + np.where(q_ < 0, .006, np.where(q_ > 1, -.006, 0)); pv = f4(np.stack([cx + u * mw, cy + y, surf(u * mw, y) + lift], 1)); m = len(pv)
        pt = np.array([t_ for g in range(len(S_) - 1) for k in range(NU - 1) for t_ in ((g * NU + k, (g + 1) * NU + k, (g + 1) * NU + k + 1), (g * NU + k, (g + 1) * NU + k + 1, g * NU + k + 1))], 'i4'); pn = unit(np.stack([-(c_[1] + 2 * c_[3] * u * mw), -(c_[2] + 2 * c_[4] * y), np.ones(m)], 1)); i = bone(mn, top, (cx, cy, c_[0])); rows.append([D.get('lip', '#43221A'), [D.get('tongue', '#E8707C'), .01], [D.get('throat', '#5A1420'), .01]]); reach = .42; turn_ = float(np.degrees(np.arcsin(min(.8, .92 * drop / reach))))
        lumps.append(dict(v=pv, n=pn, t=pt, b1=np.full(m, i), b2=np.full(m, i), w=np.zeros(m), mat=LIPS, row=len(rows) - 1, dist=np.full((m, 4), -.1, 'f4'), uv=np.stack([(u + 1) / 2, (q_ + 1) / 3], 1), hair=np.zeros(m))); lips = lips or [cx, cy, mw, drop, dip, rise, lift, D.get('thick', .0075), *c_, turn_, float(D.get('teeth', 0)), reach]
        # the chin goes down with it
        u = np.clip((v[:, 0] - cx) / mw, -1, 1); below = cy + line_(u) - v[:, 1]; k_ = np.abs(v[:, 0] - cx) / mw; lens = np.maximum(1 - np.minimum(k_, 1) ** 2.3, 0) ** .6; w = step(-.003, .012, below) * (lens + (1 - step(.8, 1.9, k_) - lens) * step(.0, .09, below)) * (1 - step(drop * 1.05, drop * 2.1, below)) * step(c_[0] - .3, c_[0] - .1, v[:, 2]) * (step(.9, 1, head) if head is not None else 1); j = bone(jn, top, (cx, cy + .02, c_[0] - reach)); hang(j, w); lumps[0].update(b1=b1, b2=b2, w=w2)
    if bk:
        jw, joint, inside = bk; i = bone('jaw', top, joint); hang(i, jw * (step(.9, 1, head) if head is not None else 1)); lumps[0].update(b1=b1, b2=b2, w=w2); rows.append([D.get('gape', '#A23A40')]); rows.append([D.get('tongue', '#F0858F')]); o_ = bones.index(top)
        for pv, pn, pt, low_, c_ in inside: m = len(pv); lumps.append(dict(v=pv, n=pn, t=pt, b1=np.full(m, i if low_ else o_), b2=np.full(m, i if low_ else o_), w=np.zeros(m), mat=0, row=len(rows) - 2 + c_, dist=np.full((m, 4), -.1, 'f4'), uv=np.zeros((m, 2)), hair=np.zeros(m), front=(joint[0], joint[1], joint[2] + D['beak'][3] + .06)))
    J = lambda k: np.concatenate([f4(l[k]) if l[k].dtype.kind == 'f' else l[k] for l in lumps]); base = np.cumsum([0] + [len(l['v']) for l in lumps]); nv = f4(J('v')); nn = f4(J('n')); tt = np.concatenate([l['t'] + b for l, b in zip(lumps, base)]).astype('i4'); mt = np.concatenate([np.full(len(l['v']), l['mat']) for l in lumps]); row = np.concatenate([np.full(len(l['v']), l['row']) for l in lumps]); b1, b2, w, dist, uvs, hair = J('b1').astype('i4'), J('b2').astype('i4'), J('w'), J('dist'), J('uv'), J('hair')
    # light, traced through the skin
    h, wd = im.shape[:2]; tc = uv[t].mean(1) * size; tcol = im[np.clip(tc[:, 1], 0, size - 1).astype(int), np.clip(tc[:, 0], 0, size - 1).astype(int), :3]; g = np.linspace(-E.GS, E.GS, E.GN); X, Y = np.meshgrid(g, g); fv = f4(np.stack([X.ravel(), np.full(X.size, -1.0), Y.ravel()], 1)); fn = f4(np.tile([[0, 1, 0]], (len(fv), 1))); vol = np.empty((E.YAWS, E.GN, E.GN, 4), 'f4')
    ft, fc, _ = room(R0, fv, fn, 48 if FAST else 128, -9, tcol); vol[..., 3] = (ft[:, 0] / .282095).reshape(E.GN, E.GN); glow = fc.sum(0) / max(np.maximum(1 - ft[:, 0] / .282095, 0).sum(), 1e-6)
    for i in range(3): vol[..., i] = turns(R0, fv, fn, i, E.YAWS, 3 if FAST else 4).T.reshape(E.YAWS, E.GN, E.GN)
    floor = f4(.35 + .65 * (vol[0, ..., 3] * .5 + vol[..., :3].mean((0, 3)) * .5)); nq = np.concatenate([np.tile(f4(l['front']), (len(l['v']), 1)) if 'front' in l else l['v'] for l in lumps]) # (the inside of a beak is lit as if it were open)
    TT, C, H = room(R0, nq, nn, 48 if FAST else 160, -1, tcol, floor, hits=True); V = {i: turns(R0, nq, nn, i, E.TURNS, 3 if FAST else 4) for i in (0, 2)}; Hb = bounce(nq, nn, t, TT, C, V, H); print(f'  light {time.time() - t0:.0f} s', flush=True)
    back = R0.hit(nv - nn * .006, -nn, .3); thin = np.where(back['primID'] >= 0, back['tfar'], .3); thin = np.clip(np.round((1 - thin / .3) * 7), 0, 7).astype('i4')
    p8, pl = E.pack8, E.planes; lo, hi = nv.min(0), nv.max(0); sz = float((hi - lo).max()); band = [float(np.abs(TT[:, a:b]).max()) for a, b in ((0, 1), (1, 4), (4, 9))]; hb = [max(float(np.abs(Hb[:, 0]).max()), 1e-6), max(float(np.abs(Hb[:, 1:5]).max()), 1e-6), max(float(Hb[:, 5].max()), 1e-6)]; long = float(max(hair.max(), 1e-6))
    body = [E.codes(tt), pl(np.round((nv - lo) / sz * 16383).astype('i4'), 16), pl(np.round(E.octa(nn) * 2047).astype('i4') + 2048, 16), pl(p8(127.5 + np.clip(dist, -E.REACH, E.REACH) / E.REACH * 127.5)), pl(p8(np.sqrt(np.clip(C, 0, 1)) * 255)), pl(np.stack([b1 + 32 * mt, row + 32 * thin], 1)),
        pl(E.signed(np.hstack([TT[:, :1] / band[0], TT[:, 1:4] / band[1], TT[:, 4:] / band[2], Hb[:, :1] / hb[0], Hb[:, 1:5] / hb[1], Hb[:, 5:] / hb[2]]))), pl(p8(np.hstack([V[0], V[2]]) * 255)), pl(p8(vol.reshape(-1, 4) * 255)),
        pl(np.round(np.clip(uvs, 0, 1) * 65535).astype('i4'), 16), pl(np.stack([b2, np.round(w * 255).astype('i4'), np.round(hair / long * 255).astype('i4')], 1))]
    data = gzip.compress(b''.join(body), 9, mtime=0); open(f'{OUT}/{key}.bin', 'wb').write(data); r = lambda a, k=4: [round(float(x), k) for x in a]
    c = np.clip(srgb(im[..., :3]), 0, 1); Image.fromarray((c * 255 + .5).astype('u1')).save(f'{OUT}/{key}.webp', quality=int(K.get('q', 86)), method=6); m = Image.fromarray((np.clip(np.stack([im[..., 3], im[..., 4], 0 * im[..., 3]], 2), 0, 1) * 255 + .5).astype('u1')).resize((size // 4, size // 4), Image.BOX); m.save(f'{OUT}/{key}-m.webp', quality=80, method=6)
    info = dict(v=len(nv), t=len(tt), lo=r(lo, 5), size=round(sz, 5), hi=r(hi), band=r(band + hb, 5), ground=[E.YAWS, E.GN, E.GS], glow=r(glow), paint=rows, boxes=[r(np.hstack([nv[k].min(0), nv[k].max(0)]), 3) if (k := (b1 == i) & (w < .5) | (b2 == i) & (w >= .5)).any() else [] for i in range(len(bones))], bones=bones, up=up, pivots=[r(q) for q in piv], hd=dict(fur=round(long, 4) if F else 0, **(dict(mouth=[round(float(x), 5) for x in lips]) if lips else {}), **(dict(beak=D['beak'][4]) if bk else {}), skin=len(t) * 3, comb=D.get('comb', [0, -1, -.35])))
    # shorter lists of triangles over the same points
    att = np.hstack([nn * .05, np.where(mt[:, None] >= SKIN, 0, .4) + 0 * nn[:, :1], uvs * .06]); L = []
    lip_t = mt[tt[:, 0]] == LIPS
    for want in (5200, 1500): o, q, e = few_tris(nv, tt[~lip_t].astype('u4'), att, want); L.append(np.concatenate([o[q].reshape(-1, 3), tt[lip_t]]).astype('u2')); print(f'  few: {len(q)} (away {e:.4f})')
    os.makedirs(OUT + '/few', exist_ok=True); open(f'{OUT}/few/{key}.bin', 'wb').write(gzip.compress(np.array([x.size for x in L], '<u4').tobytes() + b''.join(x.tobytes() for x in L), 9, mtime=0))
    J_ = OUT + '/toys.json'; I = json.load(open(J_)); I[key] = info; json.dump({k: I[k] for k in sorted(I)}, open(J_ + '.new', 'w'), separators=(',', ':')); os.replace(J_ + '.new', J_)
    print(f'{key}: {len(nv)} points, {len(tt)} triangles, {len(data) >> 10} KB + {os.path.getsize(f"{OUT}/{key}.webp") >> 10} KB + {os.path.getsize(f"{OUT}/{key}-m.webp") >> 10} KB, {time.time() - t0:.0f} s', flush=True)
if __name__ == '__main__':
    import hd_toys
    for key in A or hd_toys.HD: make(key, hd_toys.HD[key])
