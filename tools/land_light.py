"""The light of the lands for the menus: python3 tools/land_light.py [show=OUT.jpg]
Every land (game/assets/worlds/<name>.webp) far out of focus and graded, so that words can be read on it anywhere: by night never brighter
than LIGHT_N, by day never darker than LIGHT_D. Writes game/assets/worlds/l/<name>.webp (108 x 216, about 1 kB) and the colours of glass,
shadows and sheets for each land in game/src/land-light.ts. Run it again when a picture of a land has changed."""
import sys, pathlib, numpy as np
from PIL import Image, ImageFilter
R = pathlib.Path(__file__).resolve().parents[1]; W = R / 'game/assets/worlds'; O = W / 'l'; O.mkdir(exist_ok=True); K = dict(a.split('=') for a in sys.argv[1:] if '=' in a)
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]]); M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
def lin(a): return np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
def gam(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055)
def lab(rgb): return np.cbrt(lin(rgb) @ M1.T) @ M2.T
def rgb(l): return gam(((l @ np.linalg.inv(M2).T) ** 3) @ np.linalg.inv(M1).T)
def hexa(l, c, h): v = rgb(np.array([l, c * np.cos(np.radians(h)), c * np.sin(np.radians(h))])); return '#%02x%02x%02x' % tuple(int(round(x * 255)) for x in v)
# what an art director corrects by hand: hue and strength of the dark glass (mud-coloured lands go to plum or pine)
HAND = {}
def one(f, day):
    im = Image.open(f).convert('RGB').resize((108, 216), Image.LANCZOS); a = np.asarray(im.filter(ImageFilter.GaussianBlur(9))).astype(float) / 255; L = lab(a); l = L[..., 0]; y = np.linspace(0, 1, 216)[:, None]
    ab = L[..., 1:]; c = np.hypot(ab[..., 0], ab[..., 1]); lo, hi = np.percentile(l, 3), np.percentile(l, 97); k = np.clip((l - lo) / max(.06, hi - lo), 0, 1)
    if day: t = .905 + .062 * k - .012 * y; g = np.clip(c * .55, 0, .068) / np.maximum(c, 1e-6); mean = np.array([.012, .030]); q = ab * g[..., None] * .72 + mean * .55
    else: t = (.275 + .15 * k) * (1.06 - .24 * y); g = np.clip(c * .82 + .012, 0, .098) / np.maximum(c, 1e-6); q = ab * g[..., None]
    w = c + 1e-4; m = (ab * w[..., None]).sum((0, 1)) / w.sum(); e = m / max(1e-6, np.hypot(*m)) * (.024 if day else .072)
    b = np.clip((y - .42) / .4, 0, 1)[..., None] * (.62 if day else .78); q = q * (1 - b) + e * b                                      # below, where the most is written, only the tint of the land
    out = rgb(np.concatenate([t[..., None], q], -1)); h = np.degrees(np.arctan2(m[1], m[0])) % 360; return out, h, float(np.hypot(*m))
T = {}; S = []
for f in sorted(W.glob('*.webp')):
    n = f.stem; day = n.endswith('-day'); out, h, c = one(f, day); i = Image.fromarray((out * 255 + .5).astype('uint8')); i.save(O / f'{n}.webp', quality=86, method=6); key = n[:-4] if day else n
    if (key, day) in HAND: h, c = HAND[key, day]
    elif not day:
        if 62 < h < 128: h, c = (40 if h < 95 else 160), c                          # olive and mustard are mud in the dark
    c = min(max(c * 1.1, .035), .085 if not day else .03); T.setdefault(key, {})['d' if day else 'n'] = (round(h), round(c, 3)); S.append((n, i, h, c, day))
ts = ['// Written by tools/land_light.py: the colours of the menus in the light of each land.', '// [page above, page below, sheet, sheet below, surface, surface below, under a button, shadow (r,g,b)]', 'export const LAND_LIGHT: Record<string, { n: readonly string[]; d: readonly string[] }> = {']
for k, v in sorted(T.items()):
    if 'n' not in v or 'd' not in v: continue
    (h, c), (H, C) = v['n'], v['d']; sh = rgb(np.array([.15, .05 * np.cos(np.radians(h)), .05 * np.sin(np.radians(h))])) * 255; SH = rgb(np.array([.42, .06 * np.cos(np.radians(50)), .06 * np.sin(np.radians(50))])) * 255
    n = [hexa(.33, c * 1.1, h), hexa(.19, c * .75, h), hexa(.292, c * .95, h), hexa(.238, c * .85, h), hexa(.395, c * 1.15, h), hexa(.335, c * 1.05, h), hexa(.20, c * .7, h), ','.join(str(round(x)) for x in sh)]
    d = [hexa(.972, C * .55, H), hexa(.925, C * 1.2, H), hexa(.985, C * .35, H), hexa(.962, C * .8, H), '#ffffff', hexa(.972, C * .7, H), hexa(.83, min(.05, C * 1.6), H), ','.join(str(round(x)) for x in SH)]
    ts.append(f"  {k}: {{ n: {str(n)}, d: {str(d)} }},".replace('[\'', "['"))
ts.append('};\n'); (R / 'game/src/land-light.ts').write_text('\n'.join(ts))
print(len(S), 'lands', sum(p.stat().st_size for p in O.glob('*.webp')) // 1024, 'kB')
if 'show' in K:
    N = [s for s in S if not s[4]]; D = {s[0][:-4]: s for s in S if s[4]}; Z = Image.new('RGB', (len(N) * 112, 700), '#777')
    for i, (n, im, h, c, _) in enumerate(N):
        o = Image.open(W / f'{n}.webp').convert('RGB').resize((54, 108)); Z.paste(o, (i * 112, 0)); Z.paste(im.resize((108, 216)), (i * 112, 112)); q = Image.new('RGB', (108, 40)); 
        for j, l in enumerate((.292, .395)): q.paste(hexa(l, c, h), (j * 54, 0, j * 54 + 54, 40))
        Z.paste(q, (i * 112, 330))
        if n in D: Z.paste(Image.open(W / f'{n}-day.webp').convert('RGB').resize((54, 108)), (i * 112 + 54, 0)); Z.paste(D[n][1].resize((108, 216)), (i * 112, 374))
        from PIL import ImageDraw; ImageDraw.Draw(Z).text((i * 112 + 4, 596), f'{n} {round(h)} {c:.3f}', fill='#fff')
    Z.save(K['show'], quality=90)
