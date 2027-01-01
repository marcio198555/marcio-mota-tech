"""The marks on the arrows of a board, from the baked signs: python3 tools/toys/marks.py ; writes game/assets/pics/i/m/*.webp.
A padlock and its key have one of three colours (play-draw.ts TINTS); a bomb about to go off is red."""
import colorsys, pathlib
import numpy as np
from PIL import Image
I = pathlib.Path(__file__).resolve().parents[2] / 'game/assets/pics/i'; O = I / 'm'; O.mkdir(exist_ok=True)
def hsv(a): return np.asarray(Image.fromarray(a[..., :3], 'RGB').convert('HSV')).astype(float)
def rgb(h): return np.asarray(Image.fromarray(np.clip(h, 0, 255).astype('uint8'), 'HSV').convert('RGB'))
def tint(name, hue, sat, val, only=True):
    a = np.asarray(Image.open(I / f'{name}.webp').convert('RGBA')).copy(); h = hsv(a)
    k = np.clip((h[..., 1] - 70) / 60, 0, 1) if only else np.ones(h.shape[:2])                 # only the coloured clay, not the steel
    n = h.copy(); n[..., 0] = hue / 360 * 255; n[..., 1] = np.clip(h[..., 1] * sat, 0, 255); n[..., 2] = np.clip(h[..., 2] * val, 0, 255)
    a[..., :3] = (rgb(n) * k[..., None] + a[..., :3] * (1 - k[..., None])).astype('uint8'); return Image.fromarray(a, 'RGBA')
def save(im, name): im.resize((128, 128), Image.LANCZOS).save(O / f'{name}.webp', quality=88, alpha_quality=92, method=6)
for n in ('lock', 'unlock', 'key'):
    save(Image.open(I / f'{n}.webp').convert('RGBA'), f'{n}-0'); save(tint(n, 176, .82, .98), f'{n}-1'); save(tint(n, 278, .62, 1.12), f'{n}-2')
save(Image.open(I / 'bomb.webp').convert('RGBA'), 'bomb'); save(Image.open(I / 'mystery.webp').convert('RGBA'), 'mystery')
for n in ('ice', 'ribbon', 'vane'):                                                            # the later kinds, on the tiles of the map
    if (I / f'{n}.webp').exists(): save(Image.open(I / f'{n}.webp').convert('RGBA'), n)
b = np.asarray(Image.open(I / 'bomb.webp').convert('RGBA')).copy(); h = hsv(b); k = (h[..., 1] < 120) * 1.; n = h.copy(); n[..., 0] = 355 / 360 * 255; n[..., 1] = 205; n[..., 2] = np.clip(h[..., 2] * 1.55, 0, 255)
b[..., :3] = (rgb(n) * k[..., None] + b[..., :3] * (1 - k[..., None])).astype('uint8'); save(Image.fromarray(b, 'RGBA'), 'bomb-hot')
print(sorted(f.name for f in O.glob('*.webp')), sum(f.stat().st_size for f in O.glob('*.webp')) // 1024, 'kB')
