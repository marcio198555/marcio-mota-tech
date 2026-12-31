"""Heaps of clouds as one picture for all lands (5.0): python3 tools/lands/clouds.py   ->  game/assets/race/cloud-sheet.webp
Every cloud is balls on balls on balls (clouds.c). Two halves below each other: above red = light of a sun high on the left behind us, green = light of a sun that
stands behind the cloud, blue = light of the sky; below: how much of the sky it covers. CELLS: where each of them lies (x, y, w, h), in game/src/clouds.ts the same."""
import ctypes, math, os, subprocess, sys, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../game/assets/race')
def lib():
    so, src = HERE + '/libclouds.so', HERE + '/clouds.c'
    if not os.path.exists(so) or os.path.getmtime(so) < os.path.getmtime(src): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', src, '-o', so, '-lm'])
    return ctypes.CDLL(so)
PT, F = ctypes.c_void_p, ctypes.c_float; ptr = lambda a: a.ctypes.data_as(PT); f4 = lambda a: np.ascontiguousarray(a, 'f4'); nrm = lambda v: np.asarray(v, float) / np.linalg.norm(v)
CELLS = [(0, 0, 1024, 448), (0, 448, 1024, 384), (1024, 0, 704, 448), (1024, 448, 704, 384), (1728, 0, 320, 224), (1728, 224, 320, 224), (1728, 448, 320, 192), (1728, 640, 320, 192)]; SIZE = (2048, 832)
def heap(seed, wide, high, n0, towers=2):
    """Balls: a row of them that gets smaller towards both ends, towers on it, smaller ones on those, still smaller ones on these."""
    r = np.random.RandomState(seed); O = []; x = np.linspace(-1, 1, n0) + r.uniform(-.5, .5, n0) / n0
    for a in x: q = max(0, 1 - abs(a) ** 1.7); R = high * (.13 + .22 * q) * r.uniform(.85, 1.2); O.append((a * wide * .80, R * .45, r.uniform(-.12, .12) * wide * (.4 + q), R))
    for i in range(towers):
        a = r.uniform(-.45, .45) * wide; y = high * .18; R = high * r.uniform(.20, .26)
        for j in range(3): O.append((a, y + R * .5, r.uniform(-.06, .06) * wide, R)); y += R * .85; a += r.uniform(-.5, .5) * R; R *= r.uniform(.62, .82)
    A = list(O)
    for lv, (m, k) in enumerate(((8, .55), (7, .50), (5, .46))):
        B_ = []
        for x0, y0, z0, R in A:
            for _ in range(m):
                a, h = r.uniform(0, 6.28), r.uniform(-.15, 1); c = math.sqrt(max(0, 1 - h * h)); q = R * k * r.uniform(.60, 1.15); p = (x0 + R * .88 * c * math.cos(a), y0 + R * .88 * h, z0 + R * .88 * c * math.sin(a), q)
                if p[1] > .0 and abs(p[0]) + q < wide and p[1] + q < high * .97: B_.append(p)
        O += B_; A = [B_[i] for i in r.permutation(len(B_))[:(70, 260, 0)[lv]]]
    return np.array(O)
def cloud(i, w, h, seed, n0, dense=46., towers=2, res=1.0):
    C = lib(); C.clouds_seed(seed); asp = w / h; W_ = 1.0; b = heap(seed, W_, 2.12 / asp - .20, n0, towers); lo = f4((-1.06, -.10, -.62, 1.06, 2.12 / asp - .10, .62)); k = int((340 if w > 400 else 220) * res); nx, ny, nz = k, int(k * (lo[4] - lo[1]) / 2.12) + 1, int(k * 1.24 / 2.12); C.clouds_grid(ptr(f4(b)), len(b), ptr(lo), nx, ny, nz, F(.085 * min(1, 1.6 / asp) + .012), F(.0))
    L = f4([nrm((-.50, .62, .60)), nrm((-.12, .48, -.87))]); win = f4((-1.06, -.10, 1.06, 2.12 / asp - .10)); o = np.empty((h, w, 4), 'f4'); C.clouds_look(ptr(win), w, h, ptr(L), 2, F(dense), ptr(o)); import cv2; q = max(.6, w / 1000 * 1.7 * res); m = cv2.GaussianBlur(o, (0, 0), q); a = o[..., :1]; c = m[..., 1:4] / np.maximum(m[..., :1], 1e-4)      # (no trace of the grid in the light)
    return np.concatenate([c, a], -1)
def show(p, top, sun=(1.0, .93, .80), sky=(.52, .68, .92), k=1.0, back=0):
    l = p[..., 0:1] * (1 - back) + p[..., 1:2] * back; c = np.array(sun) * l * .82 * k + np.array(sky) * (.10 + .34 * p[..., 2:3]); return np.clip(c * p[..., 3:] + np.array(top) * (1 - p[..., 3:]), 0, 1) ** (1 / 2.2)
def make(out=OUT):
    import cv2
    W, H = SIZE; A = np.zeros((H, W, 4), 'f4'); spec = [(3, 9, 3), (11, 10, 2), (5, 7, 2), (8, 7, 1), (21, 5, 1), (22, 4, 1), (23, 6, 1), (24, 5, 0)]
    for i, ((x, y, w, h), (seed, n0, tw)) in enumerate(zip(CELLS, spec)): t = time.time(); g = 6; A[y + g:y + h - g, x + g:x + w - g] = cloud(i, w - 2 * g, h - 2 * g, seed, n0, towers=tw); print(f'  cloud {i}: {w} x {h}, covers {A[y:y + h, x:x + w, 3].mean():.2f}, {time.time() - t:.0f} s', flush=True)
    c, a = A[..., :3].copy(), A[..., 3]
    for k in range(5): m = cv2.GaussianBlur(a, (0, 0), 4 * 2 ** k); b = cv2.GaussianBlur(A[..., :3] * a[..., None], (0, 0), 4 * 2 ** k) / np.maximum(m, 1e-5)[..., None]; c = np.where((a < .02)[..., None] & (m > 1e-4)[..., None] & (c.sum(-1, keepdims=True) == 0), b, c)
    P = np.vstack([np.sqrt(np.clip(c, 0, 1)), np.repeat(a[..., None], 3, 2)]); p = f'{out}/cloud-sheet.webp'; cv2.imwrite(p, np.round(np.clip(P, 0, 1) * 255).astype('u1')[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, 88]); print(f'clouds: {os.path.getsize(p) // 1024} KB', flush=True); return A
if __name__ == '__main__': make(sys.argv[1] if len(sys.argv) > 1 else OUT)
