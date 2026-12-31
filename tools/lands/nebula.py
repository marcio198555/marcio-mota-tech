"""The sky among the stars as one picture (5.0): python3 tools/lands/nebula.py [FOLDER] [WIDTH]   ->  game/assets/race/deep.webp
Gas and dust with young stars in it (nebula.c): caves whose walls glow, pillars of dust with bright edges, long shadows behind them. Turn from left to right, height from top
to bottom; a point p of the picture is (p / 255) ^ 2 * 1.6 of light. The stars themselves are drawn by the game (course3d.ts), so they stay sharp."""
import ctypes, math, os, subprocess, sys, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../game/assets/race')
def lib():
    so, src = HERE + '/libnebula.so', HERE + '/nebula.c'
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(src): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', src, '-o', so, '-lm'])
    return ctypes.CDLL(so)
PT, F = ctypes.c_void_p, ctypes.c_float; ptr = lambda a: a.ctypes.data_as(PT); f4 = lambda a: np.ascontiguousarray(a, 'f4'); nrm = lambda v: np.asarray(v, float) / np.linalg.norm(v)
hexlin = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
# where the young stars are: turn and height (degrees), distance, power, how large their cave is; colours of the gas from near to far, their light on dust. The road looks
# east (turn -15 to 25), west (160 to 210), and once to -110 and 127: something great stands in each of these views, beside the planets, not behind them
AT = lambda turn, up: (math.cos(math.radians(up)) * math.cos(math.radians(turn)), math.sin(math.radians(up)), math.cos(math.radians(up)) * math.sin(math.radians(turn)))
STARS = [(AT(16, 27), 2.3, 1.10, .80, ('#6FE8FF', '#FF4FB8', '#2A3AE8', '#FFB47A')),
         (AT(170, 25), 2.4, 1.00, .80, ('#FFE6A0', '#FF5A6A', '#5A2AD8', '#FF9A5A')),
         (AT(-111, 24), 2.5, .95, .74, ('#C8FFE8', '#20C8E8', '#2A48E8', '#FFC890')),
         (AT(127, 22), 2.5, .95, .76, ('#B8F0FF', '#F048C8', '#3A34E0', '#FF9AB8')),
         (AT(-62, 46), 2.9, .70, .80, ('#9AD8FF', '#4A7CF8', '#4A2AC8', '#A8B8FF')),
         (AT(66, 44), 2.9, .70, .78, ('#FFF0C0', '#FF9A5A', '#A02A9A', '#FFC08A')),
         (AT(-150, 58), 3.0, .60, .80, ('#A8F0FF', '#8A5CF8', '#3A38D8', '#C0A8FF')),
         (AT(40, -62), 2.3, .75, .80, ('#8AFFE8', '#2FB0E8', '#3A30C8', '#7CD8F8')),
         (AT(-165, -44), 2.6, .70, .76, ('#FFC8F0', '#D050E8', '#4A2AC8', '#E898F0'))]
def sparks(d, seed=3):
    """The young stars themselves: some bright points in every cave, soft halos round them."""
    r = np.random.RandomState(seed); o = np.zeros(d.shape)
    for at, R, p, cave, cols in STARS:
        at = nrm(at); x = nrm(np.cross(at, (0, 1, 0))); y = np.cross(x, at); w = cave / R
        for i in range(16):
            a, q = r.uniform(0, 6.28), abs(r.normal()) * .30 * w; c = nrm(at + (x * math.cos(a) + y * math.sin(a)) * q); l = np.arccos(np.clip(d @ c, -1, 1)); z = r.uniform(.35, 1) ** 2 * (2.2 if i < 3 else 1); k = (hexlin(cols[0]) + 2) / 3; o += (np.exp(-(l / .0030) ** 2) * 2.4 + np.exp(-l / .010) * .30)[..., None] * z * p * k
    return o
def paint(d, steps=72, seed=5, thick=13., power=.36):
    """d: directions (..., 3) -> their light."""
    C = lib(); C.nebula_seed(seed); s = f4([[*(nrm(d_) * r), p * power, c] for d_, r, p, c, _ in STARS]); C.nebula_stars(ptr(s), len(STARS), F(thick)); g = f4([np.concatenate([hexlin(c) for c in k]) for *_, k in STARS]); q = f4(d).reshape(-1, 3); o = np.empty((len(q), 4), 'f4')
    C.nebula_look(ptr(q), len(q), steps, ptr(g), ptr(f4(hexlin('#3A3CD8') * .13)), F(thick), ptr(o)); o = o.reshape(*d.shape[:-1], 4); y = d[..., 1:2]; back = hexlin('#080A2E') * (1 - .5 * np.abs(y)) + hexlin('#1C1258') * np.exp(-(y / .35) ** 2) * .6
    return o[..., :3] + (back + sparks(np.asarray(d, float))) * (.25 + .75 * o[..., 3:])
def whole(W):
    e, a = (.5 - (np.arange(W // 2) + .5) / (W // 2)) * math.pi, (np.arange(W) + .5) / W * 2 * math.pi - math.pi; e, a = np.meshgrid(e, a, indexing='ij'); return np.stack([np.cos(e) * np.cos(a), np.sin(e), np.cos(e) * np.sin(a)], -1)
def make(out=OUT, W=3072, steps=120):
    import cv2
    t = time.time(); c = paint(whole(W), steps); P = np.sqrt(np.clip(c / 1.6, 0, 1)); p = f'{out}/deep.webp'; cv2.imwrite(p, np.round(P * 255).astype('u1')[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90]); print(f'deep: {W} x {W // 2}, {os.path.getsize(p) // 1024} KB, {time.time() - t:.0f} s', flush=True)
if __name__ == '__main__': make(sys.argv[1] if len(sys.argv) > 1 else OUT, int(sys.argv[2]) if len(sys.argv) > 2 else 3072)
