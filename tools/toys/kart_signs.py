"""The sixteen signs of the surprises in the kart races, made like the signs of the menus (props.py), round enough for the round button:
blender/venv/bin/python tools/toys/kart_signs.py OUTDIR [name …]  → OUTDIR/<name>.png (384 x 384); then
python3 tools/toys/kart_signs.py OUTDIR in  → game/assets/pics/k/<name>.webp (everything inside the circle of the button)."""
import sys, os, math, time
here = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(here, '..', '..', 'game', 'assets', 'pics', 'k')
NAMES = ('arrow', 'arrow3', 'ball', 'boomer', 'bubble', 'cloud', 'coin', 'gold', 'honey', 'magnet', 'paint', 'snow', 'spring', 'turbo', 'turbo3', 'whirl')

def put_in(out):
    """Cut to what is there and set it into the middle so that nothing reaches beyond the circle of radius .47."""
    from PIL import Image
    import numpy as np
    n = 0
    for k in NAMES:
        f = os.path.join(out, k + '.png')
        if not os.path.exists(f): continue
        im = Image.open(f).convert('RGBA'); a = np.asarray(im)[..., 3]; ys, xs = np.where(a > 24); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2; far = np.hypot(xs - cx, ys - cy).max(); box = max(np.ptp(xs), np.ptp(ys)) / 2
        s = min(.485 * 384 / far, .46 * 384 / box); big = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); o = Image.new('RGBA', (384, 384)); o.alpha_composite(big, (0, 0), (0, 0)) if False else o.paste(big, (round(192 - cx * s), round(192 - cy * s))); o.save(os.path.join(GAME, k + '.webp'), quality=90, alpha_quality=95, method=6); n += 1
    print(n, 'signs')

if len(sys.argv) > 2 and sys.argv[2] == 'in': put_in(sys.argv[1]); sys.exit()
sys.path.insert(0, here)
from props import *

ARR = [(0, 1.0), (-.66, .30), (-.62, .18), (-.27, .24), (-.27, -.82), (.27, -.82), (.27, .24), (.62, .18), (.66, .30)]
WHITE = lambda: en('#FFFDF6', '#F4ECDA')
def flat(pts, k=1.0, r=.07): return fillet([(x * k, y * k) for x, y in pts], r * k)
def eyes(at, k=1.0, cross=False):
    for s in (-1, 1):
        x, y, z = at[0] + s * .17 * k, at[1], at[2]
        ball((.15 * k, .17 * k, .09 * k), WHITE(), (x, y, z)); ball((.072 * k, .086 * k, .05 * k), en('#1B1740', rough=.05), (x - s * .02 * k, y - .01 * k, z + .075 * k)); ball(.028 * k, S('glow', '#FFFFFF', power=2.), (x - .04 * k, y + .04 * k, z + .122 * k))
        if cross: tube([(x - s * .14 * k, y + .24 * k, z + .05), (x + s * .13 * k, y + .15 * k, z + .09)], .040 * k, en('#1B1740'), taper=[1, .8])
def seeker(c, d, k=1.0, face=True):
    puff(flat(ARR, k), .24 * k, en(c, d), res=.022)
    for y in (-.12, -.34): box((.50 * k, .09 * k, .36 * k), WHITE(), (0, y * k, 0), r=.04 * k)
    for s in (-1, 1): puff(fillet([(s * .18 * k, -.38 * k), (s * .66 * k, -.66 * k), (s * .66 * k, -1.02 * k), (s * .18 * k, -.82 * k)], .09 * k), .09 * k, WHITE(), (0, 0, -.05), res=.022)
    if face: eyes((0, .36 * k, .25 * k), k, True)
    else: plate(flat(ARR, .34 * k), .05, WHITE(), (0, .34 * k, .23 * k), r=.015)
def k_arrow():
    with put((0, 0, 0), (0, -14, -42)): seeker('#F5324A', '#B8123A', 1.0)
def k_arrow3():
    for x, y, z, q in ((-.62, -.30, -.1, .52), (.02, .30, .15, .66), (.66, -.34, -.05, .52)):
        with put((x, y, z), (0, -12, -24)): seeker('#2F8CF4', '#1C5FD6', q, False)
def k_coin():
    with put((0, 0, 0), (-6, -26, 0)):
        puff(flat(ARR, 1.05, .09), .30, S('gold'), res=.02); plate(flat(ARR, .66, .06), .07, S('gold', '#FFE9A8', rough=.14), (0, .02, .27), r=.025)
def k_gold():
    with put((0, 0, 0), (-10, -22, -12)):
        puff(flat([(0, 1.05), (-.92, .22), (-.86, .08), (-.44, .16), (-.44, -.96), (.44, -.96), (.44, .16), (.86, .08), (.92, .22)], 1, .10), .26, S('gold'), res=.022)
        for y in (-.62, -.30, .02): tube([(-.27, y, .28), (0, y + .22, .31), (.27, y, .28)], .062, en('#FF8A1E', '#D85A0A'))
        for s in (-1, 1): cyl(.14, .20, S('steel'), (s * .24, -1.04, 0), r2=.17, e=.03); puff(fillet([(s * .24 - .11, -1.14), (s * .24 + .11, -1.14), (s * .24, -1.52)], .05), .09, S('glow', '#7FE8FF', power=3.), res=.02)
def disc_arrow(z, at, r, c, d):
    cyl(r, .05, WHITE(), (at[0], at[1], z), (90, 0, 0), e=.02); plate(flat(ARR, r * .72, .06), .04, en(c, d), (at[0], at[1] - .02, z + .045), r=.012)
def k_ball():
    red = en('#FF3D4E', '#C51A3E', rough=.08)
    lathe(soft([(0, -.74), (.13, -.70), (.34, -.56), (.70, -.12), (.82, .28), (.72, .70), (.42, .96), (0, 1.05)], 6), red); lathe(soft([(0, -.90), (.15, -.89), (.14, -.83), (.06, -.76), (.08, -.71), (0, -.70)], 2), red)
    tube([(0, -.88, 0), (.07, -1.0, 0), (-.06, -1.14, 0), (.04, -1.30, 0)], .022, WHITE())
    disc_arrow(.80, (0, .20), .40, '#FF3D4E', '#C51A3E')
def k_boomer():
    with put((0, 0, 0), (0, -10, 0)):
        V = [(0, -.66), (-1.12, .24), (-1.02, .66), (-.78, .72), (0, .02), (.78, .72), (1.02, .66), (1.12, .24)]
        puff(fillet(V, .14), .22, en('#9462F5', '#6538CE'), res=.022)
        for s in (-1, 1): tube([(s * .50, -.05, .20), (s * .82, .24, .20)], .055, en('#FFC02A', '#FB9410'))
        eyes((0, -.24, .24), 1.0)
def k_bubble():
    ball((.98, .98, .60), en('#7FD4FF', '#2F9BE8', rough=.04, sss=.7), (0, 0, -.10))
    puff(flat(ARR, .60, .09), .16, en('#FFFFFF', '#DCEFFF'), (0, -.04, .50), res=.02); torus(.98, .03, en('#7FD0FF', '#4AA8E8'), (0, 0, 0), (90, 0, 0))
    for x, y, q in ((-.48, .52, .15), (-.64, .24, .07), (.52, -.55, .08)): ball((q, q * .8, .05), S('glow', '#FFFFFF', power=1.6), (x, y, .82))
def k_cloud():
    g, l = en('#6E7DAA', '#4A5680', rough=.45), en('#93A4D0', '#6E7DAA', rough=.45)
    for x, y, z, r, m in ((0, .24, 0, .60, g), (-.62, .10, .02, .42, g), (.64, .12, -.02, .44, g), (-.30, .52, -.04, .42, l), (.30, .58, 0, .40, l), (.02, .02, .26, .42, g), (-.40, .02, .22, .34, g), (.40, .02, .22, .34, g)): ball((r, r * .86, r * .84), m, (x, y, z))
    puff(fillet([(.02, -.18), (.40, -.18), (.14, -.60), (.38, -.60), (-.24, -1.22), (-.04, -.76), (-.30, -.76)], .045), .12, en('#FFCF1E', '#F59A0A'), (0, .02, .30), res=.02)
def k_honey():
    hon = en('#FFB21F', '#E87F08', rough=.06, sss=.5)
    lathe(soft([(0, -.92), (.54, -.92), (.74, -.78), (.86, -.34), (.82, .12), (.62, .40), (.52, .46), (.52, .58), (0, .58)], 6), hon)
    lathe(soft([(0, .56), (.62, .56), (.68, .64), (.66, .74), (.58, .80), (0, .82)], 3), en('#FF5A4A', '#C8283A')); torus(.55, .045, S('gold'), (0, .52, 0)); ball((.40, .14, .40), en('#FF5A4A', '#C8283A'), (0, .82, 0))
    disc_arrow(.84, (0, -.22), .38, '#FF9A10', '#D06A00')
    drip = en('#FFCB3D', '#F29A10', rough=.04, sss=.6)
    for x, l, r in ((-.40, .42, .085), (.30, .26, .070), (.50, .34, .060)): z = math.sqrt(max(0, .60 ** 2 - x * x)); tube([(x, .60, z), (x, .55 - l * .5, z + .14), (x, .55 - l, z + .20)], r, drip, taper=[1.1, .7, 1.2]); ball(r * 1.15, drip, (x, .55 - l, z + .20))
def k_magnet():
    red = en('#F0303F', '#B8122E', rough=.1)
    path = [(-.56, -.30, 0)] + [(.56 * math.cos(a), .26 + .56 * math.sin(a), 0) for a in np.linspace(math.pi, 0, 33)] + [(.56, -.30, 0)]
    with put((0, 0, 0), (0, -16, -28)):
        tube(path, .25, red, smooth=False)
        for s in (-1, 1): cyl(.265, .36, WHITE(), (s * .56, -.50, 0), e=.08); torus(.255, .030, S('steel'), (s * .56, -.32, 0))
        for a, q in ((0, 1.0), (1, .8), (-1, .8)): tube([(a * .28, -.66 - .06 * abs(a), 0), (a * .40, -.98 + .10 * abs(a), 0)], .045 * q, S('glow', '#7FE8FF', power=3.), taper=[1, .4])
def k_paint():
    pink = en('#FF4F9E', '#D11F72', rough=.08)
    lathe(soft([(0, -.90), (.55, -.84), (.86, -.45), (.88, -.02), (.66, .36), (.30, .58), (.14, .72), (0, .74)], 6), pink); lathe(soft([(0, .70), (.14, .70), (.12, .80), (.26, .92), (.24, .98), (0, .94)], 2), pink); torus(.14, .045, en('#C9146A'), (0, .74, 0))
    for x, y, q, c, d in ((-.56, .12, .20, '#FFD23A', '#F0A010'), (.50, .18, .26, '#35C4FF', '#1C8FD6'), (.44, -.55, .20, '#FFD23A', '#F0A010'), (-.50, -.52, .15, '#42D79C', '#1FA97A')):
        z = math.sqrt(max(.05, .86 ** 2 - x * x - ((y + .2) * .8) ** 2)); ball((q, q * .86, .07), en(c, d), (x, y, z - .02), (-y * 30, x * 50, 0))
    eyes((0, -.08, .84), 1.05); tube([(-.20, -.40, .86), (0, -.50, .90), (.20, -.40, .86)], .032, en('#3A0A2A'))
def k_snow():
    snow = S('clay', '#F6FAFF', rough=.65, bump=.55)
    for x, y, z, r in ((0, 0, 0, .74), (-.36, .24, .16, .36), (.38, -.20, .18, .38), (.22, .38, .10, .32), (-.24, -.38, .20, .34)): ball(r, snow, (x, y, z))
    w = S('wood', '#D59A5C', dark='#9A5E2C', along='y')
    for turn, c, d, z in ((-52, '#F5324A', '#B8123A', -.28), (48, '#2F8CF4', '#1C5FD6', .10)):
        with put((0, 0, z), (0, 0, turn)):
            tube([(0, -1.18, 0), (0, 1.0, 0)], .065, w, smooth=False); puff(flat([(0, .30), (-.28, -.04), (-.09, 0), (.09, 0), (.28, -.04)], 1, .05), .10, S('gold'), (0, .98, 0), res=.02)
            for s in (-1, 1): puff(fillet([(s * .04, -.82), (s * .30, -1.04), (s * .30, -1.34), (s * .04, -1.16)], .05), .045, en(c, d), res=.02)
def k_spring():
    with put((0, 0, 0), (0, 0, -14)):
        tube([(.50 * math.cos(a), -.66 + 1.20 * a / (4 * 2 * math.pi), .50 * math.sin(a)) for a in np.linspace(0, 4 * 2 * math.pi, 200)], .105, en('#FF8A2A', '#D85A0A', rough=.08), smooth=False)
        cyl(.66, .16, S('steel'), (0, -.78, 0), e=.06); cyl(.74, .20, en('#F5324A', '#B8123A'), (0, .68, 0), e=.08); cyl(.46, .06, en('#FF7080', '#E0425A'), (0, .80, 0), e=.025)
def bottle(k=1.0):
    red = en('#F0263A', '#B5102A', rough=.08)
    lathe(soft([(0, -.62 * k), (.30 * k, -.62 * k), (.42 * k, -.50 * k), (.42 * k, .40 * k), (.32 * k, .60 * k), (.14 * k, .70 * k), (0, .70 * k)], 4), red)
    cyl(.428 * k, .46 * k, WHITE(), (0, -.05 * k, 0), e=.02); plate(flat(ARR, .24 * k, .06), .04, red, (0, -.08 * k, .43 * k), r=.012)
    for y in (.19, -.29): torus(.428 * k, .028 * k, S('gold'), (0, y * k, 0))
    cyl(.15 * k, .18 * k, S('steel'), (0, .76 * k, 0), e=.02); torus(.15 * k, .040 * k, S('gold'), (0, .90 * k, 0)); box((.30 * k, .09 * k, .12 * k), S('steel'), (.12 * k, .97 * k, 0), r=.03 * k)
    cyl(.17 * k, .20 * k, en('#2B3168'), (0, -.70 * k, 0), r2=.24 * k, e=.025)
    puff(fillet([(-.19 * k, -.80 * k), (.19 * k, -.80 * k), (.08 * k, -1.02 * k), (0, -1.26 * k), (-.08 * k, -1.02 * k)], .05 * k), .12 * k, S('glow', '#FF8A1E', power=2.2), res=.02)
def k_turbo():
    with put((0, .08, 0), (0, -12, -32)): bottle(1.08)
def k_turbo3():
    for x, y, z, q, a in ((-.62, -.16, -.1, .66, -12), (.62, -.16, -.1, .66, -40), (0, .10, .18, .86, -24)):
        with put((x, y, z), (0, -10, a)): bottle(q)
def k_whirl():
    a, b = en('#F4FBFF', '#D4ECFF'), en('#58B8F8', '#2A86DA')
    for i in range(7):
        t = i / 6; y = .78 - 1.62 * t; r = .92 * (1 - t) ** 1.1 + .10; x = .16 * math.sin(i * 1.7) * t ** .5
        tube([(x + r * math.cos(v), y + .07 * math.sin(v + i), r * .55 * math.sin(v)) for v in np.linspace(i * 1.3, i * 1.3 + 5.7, 60)], .105 - .045 * t, (a, b)[i % 2], taper=list(np.interp(np.linspace(0, 1, 60), [0, .2, .7, 1], [.25, 1, .95, .45])), smooth=False)
    ball(.10, a, (.02, -.98, 0))

VIEWS = dict(spring=dict(eye=(0, 2.0, 8.4)), whirl=dict(eye=(0, 1.6, 8.5)), honey=dict(eye=(0, 1.5, 8.5)))
if __name__ == '__main__':
    OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
    for n in sys.argv[2:] or NAMES:
        t = time.time(); v = dict(span=3.0, eye=(0, .8, 8.6)); v.update(VIEWS.get(n, {})); studio(384, spp=64, **v); globals()['k_' + n](); shoot(os.path.join(OUT, n + '.png')); print(n, round(time.time() - t, 1), 's', flush=True)
