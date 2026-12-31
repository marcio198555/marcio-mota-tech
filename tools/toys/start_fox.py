"""The fox of the film with his golden arrow on his back: the first picture when the app opens, and a proposal for the icon.
python3 start_fox.py OUTDIR fox=portrait/fox-5.png arrow=arrow.png          → OUTDIR/start_fox.png, icon-figure.png, icon-1024.png and a sheet _icon.jpg
python3 start_fox.py put OUTDIR                                             → android/…/drawable-nodpi/start_fox.webp (only the start picture; the icon stays as it is)"""
import sys, pathlib
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
R = pathlib.Path(__file__).resolve().parents[2]
if sys.argv[1] == 'put':
    f = R / 'android/app/src/main/res/drawable-nodpi/start_fox.webp'; Image.open(pathlib.Path(sys.argv[2]) / 'start_fox.png').save(f, quality=92, alpha_quality=100, method=6); print(f.stat().st_size); sys.exit()
O = pathlib.Path(sys.argv[1]); O.mkdir(parents=True, exist_ok=True); K = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a); trim = lambda i: i.crop(i.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox())
fox, arrow = trim(Image.open(K['fox']).convert('RGBA')), trim(Image.open(K['arrow']).convert('RGBA'))
def tint(a, c, k): n = Image.new('RGBA', a.size, (*c, 0)); n.putalpha(a.point(lambda v: round(v * k))); return n
def figure(N, tall, at, long, off, turn):
    """N: canvas; tall: height of the fox; at: its middle; long: length of the arrow, off: how far its middle lies from the fox's; turn: degrees."""
    C = Image.new('RGBA', (N, N)); f = fox.resize((round(fox.width * tall * N / fox.height), round(tall * N)), Image.LANCZOS); x, y = round(at[0] * N - f.width / 2), round(at[1] * N - f.height / 2); F = Image.new('RGBA', (N, N)); F.paste(f, (x, y))
    k = long * N / np.hypot(arrow.width, arrow.height); a = arrow.resize((round(arrow.width * k), round(arrow.height * k)), Image.LANCZOS).rotate(turn, Image.BICUBIC, expand=True); A = Image.new('RGBA', (N, N)); A.paste(a, (round((at[0] + off[0]) * N - a.width / 2), round((at[1] + off[1]) * N - a.height / 2)))
    near = ImageChops.multiply(F.getchannel('A').filter(ImageFilter.GaussianBlur(N * .018)), A.getchannel('A')); A.alpha_composite(tint(near, (44, 14, 20), .62)); C.alpha_composite(A); C.alpha_composite(F); return C
def shadow(C, dy=.026, blur=.022, k=.40, c=(0, 46, 84)):
    N = C.width; s = Image.new('L', (N, N)); s.paste(C.getchannel('A'), (0, round(N * dy))); o = tint(s.filter(ImageFilter.GaussianBlur(N * blur)), c, k); o.alpha_composite(C); return o
def wall(N):
    y, x = np.mgrid[0:N, 0:N] / N; far = np.clip(np.hypot(x - .34, y - .20) / 1.02, 0, 1)[..., None]; a, b, c = (np.array(v, float) for v in ((112, 220, 250), (22, 172, 226), (0, 104, 168))); return Image.fromarray(np.uint8(np.where(far < .5, a + (b - a) * far * 2, b + (c - b) * (far * 2 - 1)).clip(0, 255))).convert('RGBA')
start = shadow(figure(864, .50, (.497, .505), .80, (.012, .010), 0)); start.save(O / 'start_fox.png')
fig = figure(1024, 1.04, (.47, .66), 1.42, (.03, -.055), 0); fig.save(O / 'icon-figure.png'); icon = wall(1024); icon.alpha_composite(shadow(fig, .02, .03, .34)); icon.convert('RGB').save(O / 'icon-1024.png')
# how it looks: the start screen, the icon round and with soft corners, small, beside the old one
Z = Image.new('RGB', (1720, 900), '#e9edf2'); s = Image.new('RGBA', (410, 890), (18, 166, 219, 255)); g = start.resize((410, 410), Image.LANCZOS); s.alpha_composite(g, (0, 240)); Z.paste(s.convert('RGB'), (5, 5)); old = Image.open(R / 'android/app/src/main/res/drawable-nodpi/start_fox.webp').convert('RGBA'); s = Image.new('RGBA', (410, 890), (18, 166, 219, 255)); s.alpha_composite(old.resize((410, 410), Image.LANCZOS), (0, 240)); Z.paste(s.convert('RGB'), (425, 5))
def corners(i, n, k): i = i.resize((n, n), Image.LANCZOS).convert('RGBA'); m = Image.new('L', (n * 4, n * 4)); ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), n * 4 * k, fill=255); i.putalpha(m.resize((n, n), Image.LANCZOS)); return i
was = Image.open(R / 'store/icon/icon-teal.png').convert('RGB') if (R / 'store/icon/icon-teal.png').exists() else None
for r, q in enumerate([icon, was]):
    x = 860
    if q is None: continue
    for n, k in ((400, .22), (190, .5), (110, .22), (60, .22)): c = corners(q, n, k); Z.paste(c, (x, 20 + r * 440), c); x += n + 20
Z.save(O / '_icon.jpg', quality=90); print('ok')
