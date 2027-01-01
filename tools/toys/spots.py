"""From places marked on the film picture to the numbers of hd_toys.py: python3 tools/toys/spots.py KEY [KEY ...]
spots.json: pixels of the 1024 picture. eyes: [x, y, half width, half height] (left of the character = right of the picture first); mouth: corner, low, middle, low, corner of its closed line
(animals without the two low places: corner, middle, corner); limbs: name -> [from, ..., tip]; neck: one place under the chin."""
import sys, os, json, numpy as np; from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, HERE + '/../lands')
from scipy.spatial import cKDTree
import detail, hd
S_ = json.load(open(HERE + '/spots.json')); WORK = '/home/claude/art3d/work'; IN = '/home/claude/art3d/in'
for key in sys.argv[1:]:
    A = S_[key]; Z = np.load(f'{WORK}/{key}.npz'); v, pos = Z['hv'], Z['pos']; body = pos[(pos[:, 1] > -.7) & (pos[:, 1] < -.2)]
    detail.LIMIT = A.get('cam')
    mid = np.array([np.median(body[:, 0]), 0, np.median(body[:, 2])], 'f4'); R = hd.Rays(v - mid, Z['ht']); T = cKDTree(pos - mid); col = Z['col']
    pic = np.array(Image.open(f'{IN}/{key}.png').convert('RGB').resize((1024, 1024))); c, view, m = detail.camera(R, (pos - mid, col, T), pic)
    o, d, (e, right, up, back, D) = detail.rays(c, 1024, 1024)
    def at(px, py, deep=0.):
        x, y = int(px), int(py)
        for r in range(0, 60, 3):   # beside the skin: the nearest place that meets it
            q = [(x + dx, y + dy) for dx in (-r, 0, r) for dy in (-r, 0, r)]; i = [b * 1024 + a for a, b in q]; h = R.hit(o[i], d[i], 30.); ok = h['primID'] >= 0
            if ok.any(): j = int(np.argmax(ok)); p = o[i[j]] + d[i[j]] * (h['tfar'][j] + deep); return p + mid
        raise SystemExit(f'{key}: nothing at {px}, {py}')
    size = lambda p, px: float(px / 1024 / (c[3] * max(c[2], 1.6) / 2 / -((p - mid - e) @ back)))
    f = lambda p: tuple(round(float(x), 3) for x in p); eyes = []
    for x, y, w, h in A['eyes']: p = at(x, y); eyes.append((round(float(p[0]), 3), round(float(p[1]), 3), round(size(p, w) * 1.3, 3), round(size(p, h) * 1.25, 3)))
    out = dict(mid=(round(float(np.mean([q[0] for q in eyes]) if eyes else mid[0]), 3), round(float(mid[2]), 3)), eyes=eyes)
    if 'neck' in A: p = at(*A['neck']); out['neck'] = (round(float(p[1]), 3), .06, round(float(mid[2]), 3))
    for name in ('mouth', 'mouth2'):   # mouth2: the second face of a pair (cherries)
        if name not in A: continue
        P = [at(*q) for q in A[name]]; a, b = P[0], P[-1]; md = P[len(P) // 2]; corner = (a[1] + b[1]) / 2; low = (P[1][1] + P[3][1]) / 2 if len(P) == 5 else None
        out[name] = (round(float((a[0] + b[0]) / 2), 3), round(float(md[1]), 3), round(float(np.linalg.norm(a - b) / 2), 3), .1, round(float(max(md[1] - low, 0)), 3) if low is not None else 0, round(float(max(corner - md[1], .02)), 3))
    if 'beak' in A:   # corner, middle, corner of its closed line
        P = [at(*q) for q in A['beak']]; a, md, b = P
        out['beak'] = (round(float((a[0] + b[0]) / 2), 3), round(float(md[1]), 3), round(float(np.linalg.norm(a - b) / 2), 3), .2, 24, round(float((a[1] + b[1]) / 2 - md[1]), 3))
    out['limbs'] = {n: [f(at(*q, deep=L['deep'])) for q in L['line']] for n, L in A.get('limbs', {}).items()}
    if 'cam' in A: out['cam'] = A['cam']
    print(key, json.dumps(out))
