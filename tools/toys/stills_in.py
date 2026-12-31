"""The film stills (stills.py) with their air, light and glow → game/assets/ui: python3 stills_in.py DIR [show=OUT.jpg]"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageFilter, ImageChops
R = pathlib.Path(__file__).resolve().parents[2]; D = pathlib.Path(sys.argv[1]); K = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a); UI = R / 'game/assets/ui'
SIZE = dict(family=(600, 800), pure=(600, 800), flat=(640, 600), flatpure=(640, 600)); NAME = dict(family='style-family', pure='style-pure', flat='mode-2d-family', flatpure='mode-2d-pure')
def field(w, h): y, x = np.mgrid[0:h, 0:w]; return x / w, y / h
def paint(a): return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
def back(n, w, h):
    x, y = field(w, h)
    if n in ('family', 'flat'):                                                    # the forest of the film in the evening, far out of focus
        b = Image.open(pathlib.Path(__file__).parent / 'forest-gold.jpg').convert('RGB'); b = b.resize((round(w * 1.5), round(b.height * w * 1.5 / b.width)), Image.LANCZOS); x0, y0 = round(w * .16), round(b.height * .50); b = b.crop((x0, y0, x0 + w, y0 + h)).filter(ImageFilter.GaussianBlur(w * .024)); a = np.asarray(b, float) * .80
        sun = np.clip(1 - np.hypot((x - .10) * 1.0, (y + .02) * 1.15) * 1.25, 0, 1)[..., None] ** 1.7; a = a + sun * np.array([150, 112, 48]); r = np.random.RandomState(4)
        for _ in range(26):                                                        # points of light between the leaves, as wide discs
            cx, cy, q, m = r.rand(), r.rand() * .52, (.012 + .030 * r.rand()), .10 + .22 * r.rand(); d = np.hypot((x - cx), (y - cy) * h / w) / q; a = a + (np.clip((1 - d) * 7, 0, 1) * (.72 + .28 * np.clip(d, 0, 1)) * m)[..., None] * np.array([255, 224, 150])
        return paint(a)
    k = np.clip(1 - np.hypot((x - .22) * 1.1, (y - .06)) * 1.15, 0, 1)[..., None] ** 1.4; return paint(np.array([11, 13, 21]) + k * np.array([62, 56, 58]))
def glow(i, r, k, warm=(1, .93, .82)):
    """What is bright shines a little beyond its edge, as through a real lens."""
    a = np.asarray(i, float) / 255; s = np.clip(a - .62, 0, 1) / .38; g = np.asarray(paint(s * 255).filter(ImageFilter.GaussianBlur(r)), float) / 255 * np.array(warm) * k; return paint((1 - (1 - a) * (1 - np.clip(g, 0, 1))) * 255)
def still(n):
    w, h = SIZE[n]; i = Image.open(D / f'{n}.png').convert('RGBA'); s = i.width / w; b = back(n, i.width, i.height); b.paste(i, (0, 0), i)
    b = glow(b, 16 * s, .55 if n in ('family', 'flat') else .42); x, y = field(b.width, b.height); v = 1 - .34 * np.clip(np.hypot(x - .5, y - .46) * 1.5 - .45, 0, 1)[..., None]; b = paint(np.asarray(b, float) * v)
    return b.resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.7, 45, 1))
if __name__ == '__main__':
    A = [n for n in SIZE if (D / f'{n}.png').exists()]; I = [still(n) for n in A]
    if 'show' in K:
        Z = Image.new('RGB', (sum(i.width + 8 for i in I), 800), '#777'); x = 0
        for i in I: Z.paste(i, (x, 0)); x += i.width + 8
        Z.save(K['show'], quality=90); print(Z.size)
    else:
        for n, i in zip(A, I): f = UI / f'{NAME[n]}.webp'; i.save(f, quality=84, method=6); print(f.name, f.stat().st_size)
