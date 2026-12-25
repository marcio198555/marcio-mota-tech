"""3.0: the fox with the arrow becomes the icon of the app, everywhere: launcher (adaptive, themed, old phones), Google Play, web.
    python3 tools/icon3.py
Sources (rendered from the 3D toy): store/icon/icon-teal.png (whole picture), store/icon/icon-figure.png (cut out)."""
import colorsys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / 'android/app/src/main/res'
teal = Image.open(ROOT / 'store/icon/icon-teal.png').convert('RGB')
figure = Image.open(ROOT / 'store/icon/icon-figure.png').convert('RGBA')
DENSITY = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
N = 864  # work size of the 108 dp canvas (8 px a dp)

# --- background: the light of the studio wall behind the fox
y, x = np.mgrid[0:N, 0:N] / N
far = np.clip(np.hypot(x - .66, y - .22) / .95, 0, 1)[..., None]
a, b, c = (np.array(v, float) for v in ((74, 205, 246), (18, 172, 226), (0, 118, 178)))
wall = np.where(far < .5, a + (b - a) * far * 2, b + (c - b) * (far * 2 - 1))
bg = Image.fromarray(np.uint8(wall.clip(0, 255) + np.random.default_rng(1).random((N, N, 1)) * .9))

def fox(S):
    """The fox with its soft shadow; S = size of the 1024 picture on the canvas."""
    side = round(N * S)
    fig = figure.resize((side, side), Image.LANCZOS)
    at = (round(N / 2 - .505 * side), round(N / 2 - .528 * side))
    out = Image.new('RGBA', (N, N)); shade = Image.new('L', (N, N)); shade.paste(fig.getchannel('A'), (at[0] + 10, at[1] + 26))
    shade = shade.filter(ImageFilter.GaussianBlur(22)).point(lambda v: v * .42)
    out.paste(Image.new('RGBA', (N, N), (0, 52, 96, 255)), (0, 0), shade)
    layer = Image.new('RGBA', (N, N)); layer.paste(fig, at); out.alpha_composite(layer)
    return out, fig, at, side

# --- foreground: its ears inside the safe circle, the tail and the ball of the arrow run a little over the edge
fg, fig, at, side = fox(91 / 108)

# --- themed icon (Android 13): one colour, so the face is cut out of the head and a gap runs around the arrow
hue = np.asarray(fig.convert('RGB'), float) / 255; al = np.asarray(fig.getchannel('A'), float) / 255
mx, mn = hue.max(2), hue.min(2); sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
r, g, bl = hue[..., 0], hue[..., 1], hue[..., 2]
arrow = (al > .5) & (g > .62 * r) & (g > bl * 1.25) & (sat > .4) & (mx > .45)
dark = (al > .5) & (mx < .42)
pale = (al > .5) & (sat < .33) & ~dark & ~arrow
# the shine in the eyes belongs to the eyes; the shine on the forehead is no white fur
dark = ndimage.binary_fill_holes(ndimage.binary_closing(dark, iterations=round(side / 60)))
lab, k = ndimage.label(dark); big = ndimage.sum(dark, lab, range(1, k + 1)); dark = np.isin(lab, [i + 1 for i, v in enumerate(big) if v > side * side * .0006])
lab, k = ndimage.label(pale); big = ndimage.sum(pale, lab, range(1, k + 1)); pale = np.isin(lab, [i + 1 for i, v in enumerate(big) if v > side * side * .006]) & ~dark
def soft(m, blur=2.2): return Image.fromarray(np.uint8(m * 255)).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(blur))
arrow_l = soft(arrow); grown = arrow_l.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(1.5))
one = np.asarray(Image.fromarray(np.uint8(al * 255)), float) * (1 - np.asarray(soft(dark), float) / 255) * (1 - .55 * np.asarray(soft(pale), float) / 255)
one = one * (1 - np.asarray(grown, float) / 255) + np.asarray(arrow_l, float)
mono = Image.new('RGBA', (N, N)); face = Image.new('RGBA', (side, side), (255, 255, 255, 0)); face.putalpha(Image.fromarray(np.uint8(one.clip(0, 255)))); mono.paste(face, at)

def rounded(im, k=.22):
    n = im.width; m = Image.new('L', (n * 4, n * 4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), n * 4 * k, fill=255)
    o = im.convert('RGBA'); o.putalpha(m.resize((n, n), Image.LANCZOS)); return o

if __name__ == '__main__':
    for d, k in DENSITY.items():
        p = RES / f'mipmap-{d}'; n = round(108 * k)
        bg.resize((n, n), Image.LANCZOS).save(p / 'ic_launcher_bg.webp', quality=92, method=6)
        fg.resize((n, n), Image.LANCZOS).save(p / 'ic_launcher_fg.webp', quality=92, method=6, alpha_quality=100)
        mono.resize((n, n), Image.LANCZOS).save(p / 'ic_launcher_mono.webp', lossless=True, method=6)
        rounded(teal.resize((round(48 * k),) * 2, Image.LANCZOS)).save(p / 'ic_launcher.png')
    (RES / 'drawable-nodpi').mkdir(exist_ok=True)
    fox(73 / 108)[0].save(RES / 'drawable-nodpi/start_fox.webp', quality=92, method=6, alpha_quality=100)  # start screen: nothing outside the circle
    teal.resize((512, 512), Image.LANCZOS).save(ROOT / 'store/play-icon-512.png')
    flat = bg.convert('RGBA'); flat.alpha_composite(fg); box = (N // 6, N // 6, N - N // 6, N - N // 6)
    seen = flat.crop(box).resize((432, 432), Image.LANCZOS)
    sheet = Image.new('RGB', (432 * 4 + 60, 452), (236, 238, 242)); dr = ImageDraw.Draw(sheet)
    def put(im, k, i): sheet.paste(rounded(im, k), (12 + i * 444, 10), rounded(im, k).getchannel('A'))
    put(seen, .5, 0); put(seen, .28, 1); put(teal.resize((432, 432), Image.LANCZOS), .2, 3)
    th = Image.new('RGBA', (N, N), (31, 47, 58, 255)); tint = Image.new('RGBA', (N, N), (178, 226, 246, 255)); tint.putalpha(mono.getchannel('A')); th.alpha_composite(tint); put(th.crop(box).resize((432, 432), Image.LANCZOS), .5, 2)
    sheet.save('/tmp/icons3.jpg', quality=90)
