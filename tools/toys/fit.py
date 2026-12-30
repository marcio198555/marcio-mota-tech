"""Where does the painted picture sit on its toy? python3 tools/toys/fit.py [--kit folder] [--sheet file.jpg]
Finds, for every picture, the place and size at which its cells match the front view of the toy best, and writes game/assets/toys/fit.json:
key -> [left, bottom, width, height] in the toy's units. The wake-up (game/src/toy-wake.ts) starts with the picture exactly there."""
import glob, importlib, json, os, re, sys, numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; opt = lambda n, d: A[A.index(n) + 1] if n in A else d
KIT = opt('--kit', HERE); sys.path.insert(0, KIT); import toykit as K
SRC = open(os.path.join(HERE, '../../game/src/pictures-data.ts')).read(); COL = dict(re.findall(r"(\w): '(#[0-9A-Fa-f]{6})'", SRC)); ROWS = dict(re.findall(r"\['(\w+)',\s*'([^']+)'", SRC)); N, R = 130, 1.5
def lab(rgb): return cv2.cvtColor(rgb[None].astype('f4'), cv2.COLOR_RGB2LAB)[0]
def cells(text): r = text.split('/'); w = max(map(len, r)); return [[c for c in x.ljust(w, '.')] for x in r]
def front(toy):
    """Front view without perspective: colour (Lab) and where the toy is, N x N points over -R..R."""
    r = toy.mesh(h=.03); r['ao'] = np.ones(len(r['v']), 'f4'); v, n = K.pose(r); d = 60; im = K.look(r, 0, 0, N, (255, 0, 255), v, n, d, d / (2 * R)); k = np.abs(im.astype(int) - (255, 0, 255)).sum(-1) > 60; return cv2.cvtColor(im[..., ::-1].astype('f4') / 255, cv2.COLOR_RGB2LAB), k
def fit(text, toy):
    P = cells(text); h, w = len(P), len(P[0]); im, inside = front(toy); f = np.array([[c != '.' for c in r] for r in P]); rgb = np.array([[[int(COL[c][i:i + 2], 16) / 255 for i in (1, 3, 5)] if c != '.' else [0, 0, 0] for c in r] for r in P], 'f4'); L = lab(rgb.reshape(-1, 3)).reshape(h, w, 3); best = (-9,)
    gy, gx = np.mgrid[0:h, 0:w]; ys, xs = np.nonzero(inside); top, bot = R - ys.min() / N * 2 * R, R - ys.max() / N * 2 * R
    for s in np.arange(.035, .135, .0025):            # size of a cell
        for x0 in np.arange(-w * s / 2 - .22, -w * s / 2 + .23, .04):
            for y1 in np.arange(top + .1, top - 1.1, -.04):
                if y1 - h * s < -1.25: continue
                i = ((x0 + (gx + .5) * s + R) / (2 * R) * N).astype(int); j = ((R - y1 + (gy + .5) * s) / (2 * R) * N).astype(int); ok = (i >= 0) & (j >= 0) & (i < N) & (j < N); i, j = i.clip(0, N - 1), j.clip(0, N - 1); q = inside[j, i] & ok
                d = np.sqrt((((im[j, i] - L) * (.6, 1, 1)) ** 2).sum(-1)); score = np.where(f, np.where(q, 1 - np.minimum(d / 70, 1), -.75), np.where(q, -.35, 0)).sum() / f.sum() + .9 * s * w * .25
                if score > best[0]: best = (score, x0, y1 - h * s, w * s, h * s)
    return best, (im, inside, P)
if __name__ == '__main__':
    T = {}; [T.update(importlib.import_module(os.path.basename(f)[:-3]).TOYS) for f in sorted(glob.glob(KIT + '/t_*.py'))]; out, tiles = {}, []
    for k in ROWS:
        if k not in T: continue
        b, (im, inside, P) = fit(ROWS[k], T[k]().turned()); out[k] = [round(float(x), 3) for x in b[1:]]; S = 260; a = cv2.resize(cv2.cvtColor(im, cv2.COLOR_LAB2BGR), (S, S)) * 255; t = lambda x, y: (int((x + R) / (2 * R) * S), int((R - y) / (2 * R) * S)); s = b[3] / len(P[0])
        c = a.copy(); [cv2.rectangle(c, t(b[1] + i * s, b[2] + b[4] - j * s), t(b[1] + (i + .86) * s, b[2] + b[4] - (j + .86) * s), [int(COL[q][e:e + 2], 16) for e in (5, 3, 1)], -1) for j, r in enumerate(P) for i, q in enumerate(r) if q != '.']; a = (a * .45 + c * .55).astype('u1'); cv2.putText(a, f'{k} {b[0]:.2f}', (4, 14), 0, .42, (0, 0, 0), 1, cv2.LINE_AA); tiles.append(a); print(k, f'{b[0]:.2f}', end='; ', flush=True)
    json.dump(out, open(os.path.join(HERE, '../../game/assets/toys/fit.json'), 'w'), separators=(',', ':')); print()
    if '--sheet' in A: tiles += [np.full_like(tiles[0], 255)] * (-len(tiles) % 12); cv2.imwrite(opt('--sheet', ''), cv2.resize(np.vstack([np.hstack(tiles[i:i + 12]) for i in range(0, len(tiles), 12)]), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA), [1, 85])
