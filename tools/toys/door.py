"""The door of the garage: it hangs there while the garage is put in its place, then it rolls up (mode-kart.ts veil, css/zz9.css .kt-veil.door).
blender/venv/bin/python door.py OUTDIR [k=1] [spp=96]   → OUTDIR/door.png (720 x 1560 at k=1);   python3 door.py put OUTDIR/door.png   → game/assets/ui/garage-door.webp"""
import sys, os, math
K = dict(a.split('=', 1) for a in sys.argv[2:] if '=' in a)
if sys.argv[1] == 'put':
    from PIL import Image, ImageFilter
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'game', 'assets', 'ui', 'garage-door.webp'); i = Image.open(sys.argv[2]).convert('RGB').resize((720, 1560), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.7, 40, 1)); i.save(f, quality=80, method=6); print(os.path.getsize(f)); sys.exit()
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from film import *
k = float(K.get('k', 1)); H = 10.; W = H * 720 / 1560; studio(round(720 * k), round(1560 * k), spp=int(K.get('spp', 96)), clear=False, eye=(0, 1.2, 15), look=(0, 0, 0), span=H, key=2.1, rim=.2, world=.62)
red, cream, navy, gold, steel, rubber = stuff('enamel', '#E8424F', deep='#B51F35', rough=.30, grain=.22), stuff('enamel', '#FFF3DC', deep='#EAD6B0', rough=.32, grain=.16), stuff('enamel', '#27306E', deep='#1A2050', rough=.30, grain=.14), stuff('gold'), stuff('steel'), stuff('clay', '#23222B', rough=.7)
n, w = 17, W + 1.2; s = (H + .5) / n; low = -H / 2 + .42
for i in range(n):                                                                  # the slats: each with a round belly and a groove below it
    y = low + s * (i + .5); m = navy if i in (8, 9) else red; box((w, s - .035, .20), m, (0, y, -.10), r=.085, seg=6); cyl(.055, w, m, (0, y - s / 2 + .10, .02), (0, 0, 90), e=.01)
    if i not in (8, 9):
        for x in (-W / 2 + .16, W / 2 - .16): ball((.045, .045, .03), steel, (x, y + .04, .02))
q = W / 10                                                                           # two rows of chequers across the middle
for r, i in enumerate((8, 9)):
    for c in range(-1, 12):
        if (c + r) % 2 == 0: box((q - .02, s - .06, .05), cream, (-W / 2 + q * (c + .5), low + s * (i + .5), .015), r=.022, seg=3)
cy = low + s * 9                                                                     # the shield with the arrow of the game
with put((0, cy, .10)): cyl(1.34, .22, gold, (0, 0, 0), (90, 0, 0), e=.09); cyl(1.20, .24, navy, (0, 0, .04), (90, 0, 0), e=.05); torus(1.20, .030, gold, (0, 0, .16), (90, 0, 0)); [ball((.05, .05, .04), gold, (1.27 * math.cos(math.radians(a)), 1.27 * math.sin(math.radians(a)), .12)) for a in range(0, 360, 30)]
arrow(gold, gold, stuff('vane', '#FFF1D6'), (0, cy, .42), (0, 0, -45), l=.98, s=1.22)
for x in (-.55, .55): box((.10, .30, .16), steel, (x, low + s * 2.5, .10), r=.03)      # the handle
cyl(.075, 1.36, steel, (0, low + s * 2.5 + .02, .24), (0, 0, 90), e=.03)
box((w, .16, .24), rubber, (0, low - .06, -.08), r=.06); box((w, 1.2, .3), stuff('glow', '#FFC873', power=2.6), (0, low - .86, -.9), r=.01)   # rubber, and the light of the workshop below it
lamp((0, low - .30, .6), 26, '#FFB45E', r=.5)
shoot(os.path.join(sys.argv[1], 'door.png')); print('door done', flush=True)
