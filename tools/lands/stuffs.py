"""What the single things of a land are made of (5.0): every board, stone and wall gets the grain of its wood, its shingles, its moss in the program that draws it
(game/src/course3d.ts, STUFF). It is found out from the model itself: every part that hangs together is looked at alone: its colour, its shape, what the kit calls it.
KINDS are the numbers in the file. A model may say it by its name (NAMES), a colour by COLOURS."""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
KINDS = dict(plain=0, wood=1, stone=2, plaster=3, shingle=4, rock=5, straw=6, cloth=7, brick=8, window=9, arched=10, shop=11, cake=12, masonry=13)
NAMES = dict(cookie='cake', ringcake='cake', ginger='cake', arch='rock', rock='rock', stone='rock', guardian='rock', column='rock', wall='rock', bale='straw')     # names of models (t = Toy(name))
COLOURS = {}                                             # '#RRGGBB': kind, where the look of a part would lead astray
def srgb(c): c = np.clip(c, 0, None); return np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def hsv(c): mx, mn = c.max(), c.min(); d = mx - mn; h = 0 if d < 1e-6 else (60 * ((c[1] - c[2]) / d % 6) if mx == c[0] else 60 * ((c[2] - c[0]) / d + 2) if mx == c[1] else 60 * ((c[0] - c[1]) / d + 4)); return h, 0 if mx < 1e-6 else d / mx, mx
def look(m, name=''):
    """m: a mesh as in circuit.py (v, n, c, t, m: 1 glossy, 2 light). Gives (kind, direction of the grain, a number of its own) for every point."""
    v, c, t, mat = np.asarray(m['v'], float), srgb(np.asarray(m['c'], float)), np.asarray(m['t']), np.asarray(m['m']); n = len(v); town, nn = 'block' in name, np.asarray(m['n'], float); kind, grain, own = np.zeros(n, 'i4'), np.tile((1., 0, 0), (n, 1)), np.zeros(n); hint = next((k for q, k in NAMES.items() if q in name), None)
    if not len(t): return kind, grain, own
    u = np.unique(np.hstack([np.round(v, 5), np.round(c, 2)]) if town else np.round(v, 5), axis=0, return_inverse=True)[1].ravel(); e = np.vstack([t[:, [0, 1]], t[:, [1, 2]]]); k, lab = connected_components(coo_matrix((np.ones(len(e)), (u[e[:, 0]], u[e[:, 1]])), shape=(u.max() + 1,) * 2), directed=False); lab = lab[u]; size = float((v.max(0) - v.min(0)).max()); order = np.argsort(lab, kind='stable'); cut = np.r_[0, np.flatnonzero(np.diff(lab[order])) + 1, n]; rnd = np.random.RandomState(7)
    for a, b in zip(cut, cut[1:]):
        i = order[a:b]; own[i] = rnd.uniform()
        if town and mat[i[0]] in (1, 2) and 4 <= len(i) < 16 and abs(nn[i, 1]).max() < .1 and np.ptp(nn[i], 0).max() < .02:      # a flat pane of glass: a window with a room behind it, and where on it a point lies
            f = nn[i[0]]; x = v[i] @ (f[2], 0, -f[0]); y = v[i, 1]; W, H = max(np.ptp(x), 1e-6), max(np.ptp(y), 1e-6); grain[i] = np.stack([(x - x.min()) / W, (y - y.min()) / H, 0 * x], 1); kind[i] = KINDS['shop' if W > .95 and y.min() < -.2 else 'arched' if len(i) > 4 else 'window']; continue
        if (mat[i] > 0).mean() > .5 or len(i) < 4: continue
        p = v[i]; q = p - p.mean(0); w, E = np.linalg.eigh(q.T @ q / len(q) + np.eye(3) * 1e-12); ext = np.abs(q @ E).max(0); long, thin = E[:, 2], E[:, 0]; grain[i] = long; col = np.median(c[i], 0); h, s, x = hsv(col); hexed = '#%02X%02X%02X' % tuple(int(round(z * 255)) for z in np.clip(col, 0, 1))
        slab = ext[0] < .30 * ext[1] and .36 < abs(thin[1]) < .93 and ext[1] > .10 * size and ext[2] > .16 * size
        if hexed in COLOURS: g = COLOURS[hexed]
        elif hint == 'straw': g = 'straw'
        elif slab and (x < .92 or s > .30): g = 'shingle'; axis = np.cross(thin, (0, 1, 0)); grain[i] = axis / max(1e-9, np.linalg.norm(axis))
        elif hint == 'rock' and s < .50: g = 'rock'
        elif hint == 'cake': g = 'cake' if 8 < h < 52 and s > .25 else 'plain'
        elif 10 < h < 50 and .22 < s < .80 and .20 < x < .93 or s > .24 and ext[2] > 3.2 * ext[1] and ext[0] < .45 * ext[1]: g = 'wood'
        elif s < .24 and .20 < x < .86: g = 'stone'
        elif s < .30 and x >= .86: g = 'plaster'
        else: g = 'cloth' if ext[0] < .03 * size else 'plaster'
        kind[i] = KINDS[g]
    return kind, grain, own
