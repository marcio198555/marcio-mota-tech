"""The app icon in clay, in every size: icons.py [repo]  -> android mipmaps, site pictures, brand/icon-1024.png"""
import sys
from brand3d import *
import brand3d as B
ROOT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/wt/final'
B.KNOT = [(a, d, c) for (a, d, _), c in zip(B.KNOT, ('#FFCF3A', '#FFF6E2', '#FF5C86', '#4BE39A'))]
TOP, BOT = '#6E5BF2', '#2F2399'
def scene(span, W=2048, dx=0., dy=0.):
    yy, xx = np.mgrid[0:W, 0:W].astype(np.float32) / W
    bg = hexlin(TOP) * (1 - yy[..., None]) + hexlin(BOT) * yy[..., None]
    kn = knot(W, W, W * (.5 + dx), W * (.5 + dy), W * span, 90 * span / .74, .50)
    L = light(maxdist=700, nkey=20, nsky=30, nspec=14)
    full, _ = relief(kn, W, W, L, bg=bg, bevel=3.0 * span / .74)
    g = np.exp(-((xx - .42) ** 2 + (yy - .36) ** 2) / .45 ** 2)[..., None] * .10 * hexlin('#9FB0FF')
    solid = np.zeros((W, W), bool)
    for m, *_ in kn: solid |= m
    flat, _ = relief([(np.zeros((W, W), bool), '#000000', 0, 0, 1, .5)], W, W, light(maxdist=10, nkey=6, nsky=8, nspec=4), bg=bg)
    return (full + g * ~solid[..., None]).astype(np.float32), (flat + g).astype(np.float32), solid
def png(rgb, a, n, path): save(rgb, a if a is not None else np.ones(rgb.shape[:2], np.float32), n, n, path, a is None)
def rounded(W, r):
    return draw(W, W, lambda c: (c.arc(r, r, r, pi, 1.5 * pi), c.arc(W - r, r, r, 1.5 * pi, 2 * pi), c.arc(W - r, W - r, r, 0, .5 * pi), c.arc(r, W - r, r, .5 * pi, pi), c.close_path(), c.fill())).astype(np.float32)
C = -.005, -.022   # the heads stick out to the right and at the bottom: optical middle
full, flat, solid = scene(.735, dx=C[0], dy=C[1]); W = full.shape[0]
png(full, None, 1024, OUT + 'icon-1024.png'); png(full, None, 512, OUT + 'icon-512.png')
S = ROOT + '/site/static/img/'; R = ROOT + '/android/app/src/main/res/'
rd = rounded(W, int(W * .22))
png(full, rd, 512, S + 'icon-512.png'); png(full, rd, 192, S + 'icon-192.png'); png(full, None, 180, S + 'apple-touch-icon.png')
for d, n in (('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)): png(full, rd, n, R + f'mipmap-{d}/ic_launcher.png')
from PIL import Image
f = Image.fromarray(cv2.cvtColor(cv2.imread(S + 'icon-192.png', -1), cv2.COLOR_BGRA2RGBA)); f.save(ROOT + '/site/static/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])
# adaptive icon: the middle 72 of 108 shows; the knot with its shadow over a background of its own
full, flat, solid = scene(.70 * 72 / 108, dx=C[0] * .66, dy=C[1] * .66)
png(full, None, 512, S + 'icon-maskable-512.png')
k = (full.mean(-1) / np.maximum(flat.mean(-1), 1e-3)).clip(0, 1); shade = np.where(solid, 1, blur(((1 - k ** .4545) * 1.02 - .02).clip(0, 1).astype(np.float32), 3)); shade = shade * np.where(solid, 1, .92)
fg = np.where(solid[..., None], full, 0)
f = np.dstack([fg * solid[..., None], shade]).astype(np.float32)
for d, n in (('mdpi', 108), ('hdpi', 162), ('xhdpi', 216), ('xxhdpi', 324), ('xxxhdpi', 432)):
    q = cv2.resize(f, (n, n), interpolation=cv2.INTER_AREA); a = q[..., 3:]; c = lin2srgb(q[..., :3] / np.maximum(a, 1e-3)); im = np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8)
    Image.fromarray(im).save(R + f'mipmap-{d}/ic_launcher_fg.webp', 'WEBP', quality=92, method=6, exact=False)
    b = cv2.resize(flat, (n, n), interpolation=cv2.INTER_AREA); Image.fromarray((lin2srgb(b) + (np.random.default_rng(2).random(b.shape) - .5) * 1.4).clip(0, 255).astype(np.uint8)).save(R + f'mipmap-{d}/ic_launcher_bg.webp', 'WEBP', quality=88, method=6)
print('ok')
