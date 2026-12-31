"""The rays of light behind a win, painted once (game/assets/ui/rays*.webp): python3 tools/rays.py
They were a conic gradient under a mask in the style sheet; the emulated phone died of drawing them (tools/view/bisect.sh). The same numbers, the same picture."""
import numpy as np; from PIL import Image
def polar(n, over=3):
    k = (np.arange(n * over) + 0.5) / (n * over) * 2 - 1; x, y = np.meshgrid(k, k)
    return np.degrees(np.arctan2(x, -y)) % 360, np.hypot(x, y)
def save(name, n, rgb, alpha):
    o = alpha.shape[0] // n; a = alpha.reshape(n, o, n, o).mean((1, 3)); im = np.zeros((n, n, 4), np.uint8); im[..., :3] = rgb
    # half a step of noise: no rings in the soft light
    im[..., 3] = np.clip(a * 255 + np.random.default_rng(1).random((n, n)) * (a > 0), 0, 255).astype(np.uint8); Image.fromarray(im).save(f'game/assets/ui/{name}.webp', lossless=False, quality=90, alpha_quality=100, method=6, exact=True)
A = [(0, 0), (11, .44), (26, 0), (36, .5), (44, 0), (60, .58), (74, 0), (80, .44), (90, 0), (104, .28), (114, 0), (132, .36), (148, 0), (155, .36), (166, 0), (182, .28), (194, 0), (204, .28), (214, 0), (228, .44), (246, 0), (256, .58), (268, 0), (279, .5), (294, 0), (302, .28), (312, 0), (322, .62), (336, 0), (348, .44), (360, 0)]
t, r = polar(1024); save('rays', 1024, (255, 240, 196), np.interp(t, *zip(*A)) * np.interp(r, [0, .12, .42, .78], [1, 1, .5, 0]))
