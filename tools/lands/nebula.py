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
# where the young stars are: direction, distance, power, how large their cave is; colours of the gas from near to far, their light on dust
STARS = [((-.30, .40, -.92), 2.3, 1.00, .78, ('#7FE6FF', '#FF5FC0', '#5A2AD8', '#FFA8C4')),
         ((-.62, .52, .70), 2.6, .80, .70, ('#FFE0A0', '#FF7A6A', '#8A2AB0', '#FFAE78')),
         ((.86, .30, .44), 3.0, .62, .80, ('#A8F0FF', '#3FA8F0', '#3A38C8', '#A8C4FF')),
         ((.20, -.78, .18), 2.2, .55, .74, ('#8AFFE8', '#2FB0D8', '#3A30B0', '#88D8F0')),
         ((-.86, -.30, -.30), 2.9, .50, .70, ('#FFC8F0', '#C850E0', '#4A2AB0', '#E8A0E8'))]
def paint(d, steps=72, seed=5, thick=13., power=.70):
    """d: directions (..., 3) -> their light."""
    C = lib(); C.nebula_seed(seed); s = f4([[*(nrm(d_) * r), p * power, c] for d_, r, p, c, _ in STARS]); C.nebula_stars(ptr(s), len(STARS), F(thick)); g = f4([np.concatenate([hexlin(c) for c in k]) for *_, k in STARS]); q = f4(d).reshape(-1, 3); o = np.empty((len(q), 4), 'f4')
    C.nebula_look(ptr(q), len(q), steps, ptr(g), ptr(f4(hexlin('#4A40D0') * .15)), F(thick), ptr(o)); o = o.reshape(*d.shape[:-1], 4); y = d[..., 1:2]; back = hexlin('#0C0A34') * (1 - .5 * np.abs(y)) + hexlin('#2A1460') * np.exp(-(y / .35) ** 2) * .8
    return o[..., :3] + back * o[..., 3:]
def whole(W):
    e, a = (.5 - (np.arange(W // 2) + .5) / (W // 2)) * math.pi, (np.arange(W) + .5) / W * 2 * math.pi - math.pi; e, a = np.meshgrid(e, a, indexing='ij'); return np.stack([np.cos(e) * np.cos(a), np.sin(e), np.cos(e) * np.sin(a)], -1)
def make(out=OUT, W=3072, steps=120):
    import cv2
    t = time.time(); c = paint(whole(W), steps); P = np.sqrt(np.clip(c / 1.6, 0, 1)); p = f'{out}/deep.webp'; cv2.imwrite(p, np.round(P * 255).astype('u1')[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 90]); print(f'deep: {W} x {W // 2}, {os.path.getsize(p) // 1024} KB, {time.time() - t:.0f} s', flush=True)
if __name__ == '__main__': make(sys.argv[1] if len(sys.argv) > 1 else OUT, int(sys.argv[2]) if len(sys.argv) > 2 else 3072)
