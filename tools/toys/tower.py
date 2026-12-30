"""The pieces of the tower with its hundred floors: python3 tools/toys/tower.py  ->  game/assets/tower/<name>.webp and p/<name>.webp (sober), and tower.json (where each piece lies).
Seen from the front, all in the same scale: a storey is 2 units wide and .72 high."""
import sys, os, json, math, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import toykit as K
from toykit import *
import icons as I
R9 = (90, 0, 0); COLORS = ('coral', 'yellow', '#6FE0B0', 'sky', 'lilac', 'pink', 'orange', '#25B5C4', 'blue', 'violet'); H = .72
def storey(c, k):
    """One floor: a wall with one big window in the middle (somebody will live there) and two small ones, a ledge above."""
    t = Toy('storey', ground=-99); t.lump(c, box((0, 0, 0), (1.0, .35, .56), .09), rough=.006, freq=4)
    t.lump('cream', box((0, .03, .53), (.355, .275, .07), .12), cut(box((0, .03, .66), (.275, .195, .14), .08), .02), k=.01, rough=.003); t.lump('navy', box((0, .03, .53), (.30, .22, .045), .06), k=0, rough=0)
    t.lump('white', box((0, -.245, .62), (.41, .04, .10), .035), k=0, rough=.002)
    for x in (-.69, .69):
        t.lump('cream', tor((x, .03, .56), .135, .040, R9), k=0, rough=.002); t.lump('navy', cyl((x, .03, .55), .125, .03, .01, R9), k=0, rough=0)
    t.lump('cream', box((0, .345, 0), (1.07, .055, .63), .05), k=0, rough=.004)
    if k % 2:   # flowers on the sill
        for i, x in enumerate((-.30, -.10, .10, .30)): t.lump('green', ell((x, -.17, .66), (.10, .055, .06)), k=0, rough=.01); t.lump(('red', 'white', 'yellow', 'hot')[i], ball((x + .02, -.135, .70), .042), k=0, rough=0)
    return t
def landing():
    """A terrace all round the tower, every ten floors: here the hearts are filled up."""
    t = Toy('landing', ground=-99); t.lump('sand', box((0, -.02, .10), (1.42, .085, .84), .08), rough=.006); t.lump('gold', box((0, -.115, .10), (1.36, .035, .78), .03), k=0, rough=.003)
    t.lump('white', *[cap((x, .05, .86), (x, .30, .86), .030) for x in np.linspace(-1.34, 1.34, 11)], k=0, rough=0); t.lump('gold', cap((-1.38, .325, .86), (1.38, .325, .86), .042), k=0, rough=0, mat='gloss')
    for x in (-1.38, 1.38): t.lump('gold', ball((x, .36, .86), .075), k=0, rough=0, mat='gloss')
    return t
def ground():
    """The ground floor: a door, steps, a lamp on each side, bushes."""
    t = Toy('ground', ground=-99); t.lump('tan', box((0, 0, 0), (1.12, .52, .62), .09), rough=.008, freq=4); t.lump('cream', box((0, .52, 0), (1.18, .06, .68), .05), k=0, rough=.004)
    t.lump('cream', box((0, -.12, .60), (.37, .42, .06), .20), k=0, rough=.003); t.lump('red', box((0, -.16, .635), (.28, .37, .05), .16), k=0, rough=.004); t.lump('gold', ball((.17, -.18, .71), .042), k=0, rough=0, mat='gloss')
    t.lump('sand', box((0, -.50, .84), (.56, .055, .22), .04), box((0, -.42, .76), (.44, .055, .16), .04), k=0, rough=.006)
    for x in (-.70, .70):
        t.lump('cream', box((x, .02, .60), (.19, .23, .05), .07), k=0, rough=.003); t.lump('navy', box((x, .02, .63), (.135, .175, .04), .05), k=0, rough=0)
        t.lump('slate', cap((x * 1.98, -.50, .72), (x * 1.98, .08, .72), .035), k=0, rough=.002); t.lump('lemon', ball((x * 1.98, .17, .72), .105), k=0, rough=0, mat='gloss')
        t.lump('green', ell((x * 1.02, -.46, .78), (.27, .19, .20)), ell((x * 1.32, -.48, .70), (.22, .16, .18)), k=.05, rough=.02, freq=7)
    return t
def roof():
    """The very top: a red roof, a golden ball, a flag and a star."""
    t = Toy('roof', ground=-99); t.lump('red', cone((0, .30, 0), 1.16, .12, .42, .06), rough=.006, freq=4); t.lump('cream', box((0, -.12, 0), (1.10, .05, .66), .05), k=0, rough=.004)
    t.lump('gold', ball((0, .80, 0), .15), k=0, rough=0, mat='gloss'); t.lump('white', cap((0, .90, 0), (0, 1.62, 0), .035), k=0, rough=0); t.lump('blue', pil((.36, 1.40, 0), [(-.34, .22), (.36, .02), (-.34, -.20)], .03, .05), k=0, rough=.003); t.lump('yellow', pil((0, 1.74, 0), I.star5(.17, .52), .05, .06), k=0, rough=0, mat='gloss'); return t
def cloud(k):
    t = Toy('cloud', ground=-99); L = ([(-.62, -.06, 0, .30), (-.24, .10, .04, .42), (.24, .04, .06, .36), (.62, -.08, 0, .27)], [(-.44, -.05, 0, .27), (-.06, .08, .05, .37), (.38, -.03, .02, .29)])[k]
    t.lump('white', *[ell((x, y, z), (r, r * .86, r * .7)) for x, y, z, r in L], keep(half((0, -.26, 0), (0, -1, 0)), .06), k=.09, rough=.012, freq=3); return t
PIECES = {'cloud0': lambda: cloud(0), 'cloud1': lambda: cloud(1), **{f'f{i}': (lambda i=i: storey(COLORS[i], i)) for i in range(10)}, 'landing': landing, 'ground': ground, 'roof': roof}
UNIT = 190                                                                                  # pixels for one unit in front (z = .56)
def shot(r, S=1000, pitch=7, dist=16.0, f=2.65):
    """Cut out like toykit.portrait, but every piece in the same scale and around its own origin: RGBA, S pixels square, supersampled twice."""
    if 'ao' not in r: r['ao'] = np.ones(len(r['v']), 'f4')
    v, n = pose(r); N = S * 2; m = np.zeros((3, 4), 'f4'); m[:, :3] = rotm((pitch, 0, 0)); v = v.astype('f4'); g = UNIT * 2 * (dist - .56) / f / (N / 2) * 1.0; g = g * f / f
    rgb = np.zeros((N, N, 3), 'f4'); z = np.empty((N, N), 'f4'); a = [np.ascontiguousarray(x, t) for x, t in ((v, 'f4'), (n, 'f4'), (r['c'], 'f4'), (r['ao'], 'f4'), (r['m'], 'i4'), (r['t'], 'i4'), (m, 'f4'))]
    K.L.draw(*[x.ctypes.data_as(K.PT) for x in a[:6]], len(a[5]), a[6].ctypes.data_as(K.PT), K.F(g * f / 2), K.F(dist), N, N, rgb.ctypes.data_as(K.PT), z.ctypes.data_as(K.PT))
    al = (z < 1e8).astype('f4')[..., None]; c = np.clip(rgb, 0, 1); c = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); return np.dstack([c * al, al]).reshape(S, 2, S, 2, 4).mean((1, 3))
def one(a):
    n, sub, fast = a; old = K.lin
    if sub: K.lin = lambda c: old(dark(c))
    t = PIECES[n](); r = t.mesh(h=.022 if fast else .012, dirs=12 if fast else 40); K.lin = old; return n, sub, shot(r)
def dark(c):
    """The sober tower: dark stone, frames of ivory, everything warm and bright in gold."""
    if c in COLORS: return '#4A5470' if COLORS.index(c) % 2 else '#56617F'
    if c in ('tan', 'sand'): return '#3D455E'
    if c in ('navy',): return '#141824'
    if c in ('green',): return '#5A6684'
    if c in ('red', 'blue', 'hot'): return '#DDB35C'
    return I.sober(c)
if __name__ == '__main__':
    from PIL import Image; from concurrent.futures import ProcessPoolExecutor; import multiprocessing as mp
    fast = '--quick' in sys.argv; names = [a for a in sys.argv[1:] if not a.startswith('--')] or list(PIECES); out = '/tmp/tower' if fast else os.path.join(HERE, '../../game/assets/tower'); os.makedirs(out + '/p', exist_ok=True); info = json.load(open(out + '/tower.json'))['pieces'] if os.path.exists(out + '/tower.json') else {}
    with ProcessPoolExecutor(2, mp_context=mp.get_context('spawn')) as ex:
        for n, sub, q in ex.map(one, [(n, s, fast) for s in (0, 1) for n in names if not (s and n[0] == 'f' and int(n[1]) > 3)]):
            al = q[..., 3]; ys, xs = np.where(al > .01); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; p = q[y0:y1, x0:x1]; rgb = np.where(p[..., 3:] > .002, p[..., :3] / np.maximum(p[..., 3:], .002), 0)
            Image.fromarray((np.clip(np.dstack([rgb, p[..., 3:]]), 0, 1) * 255 + .5).astype('u1')).save(f'{out}/{"p/" if sub else ""}{n}.webp', quality=88, method=6); S = q.shape[0]
            info[('p/' if sub else '') + n] = [int(x0 - S // 2), int(y0 - S // 2), int(x1 - x0), int(y1 - y0)]; print(('p/' if sub else '') + n, info[('p/' if sub else '') + n], flush=True)
    json.dump(dict(unit=UNIT, high=H, pieces=info), open(out + '/tower.json', 'w'))
