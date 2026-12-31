"""The city by night (5.0): towers with windows, signs of light, street lamps, an arrow of light on a pillar, a screen, columns of a high road. Real lengths: foot on y = -1, one unit = one unit."""
from carkit import *
S = (1, -1); UP, FRONT = (0, 1, 0), (0, 0, 1)
CYAN, PINK, GOLD, LIME, VIOLET, ORANGE = '#25D9FF', '#FF3FA4', '#FFC94A', '#7CFF6B', '#A06BFF', '#FF8A2A'
def panes(t, Q, c, m):
    """Many flat rectangles in one go: (middle, half width along x, half height, direction x, direction out)."""
    if not Q: return
    V, N_, T_ = [], [], []
    for p, a, b, x, n in Q: k = len(V); p, x, n = V3(p), V3(x), V3(n); V += [p - x * a - V3(UP) * b, p + x * a - V3(UP) * b, p + x * a + V3(UP) * b, p - x * a + V3(UP) * b]; N_ += [n] * 4; T_ += [(k, k + 1, k + 2), (k, k + 2, k + 3)]
    V, N_ = np.array(V), np.array(N_, float); t.add((V, N_, oriented(V, N_, np.array(T_))), c=c, m=m)
def tower(w=4.2, d=4.2, h=12, c='#2C3266', seed=0, trim=CYAN, lit=.46, floor=1.25, col=1.05, top='flat', shop=None):
    """A house: walls, rows of windows (some with light), a cornice of light, something on its roof, shops below."""
    t = Racer('tower'); r = np.random.RandomState(seed); H = h - 1; t.box((0, H / 2 - .5, 0), (w / 2, H / 2 + .5, d / 2), .06, None, c, DULL); y0 = .95 if shop else -.2; warm = ['#FFD98A', '#FFE9B8', '#FFC56B', '#BFE6FF', '#FFB3D9']; on = {k: [] for k in warm}; off = []
    for x, n, half, out in (((1, 0, 0), (0, 0, 1), w / 2, d / 2), ((-1, 0, 0), (0, 0, -1), w / 2, d / 2), ((0, 0, -1), (1, 0, 0), d / 2, w / 2), ((0, 0, 1), (-1, 0, 0), d / 2, w / 2)):
        k = max(1, int((2 * half - .5) / col)); fl = max(1, int((H - .7 - y0) / floor))
        for j in range(fl):
            band = r.uniform() < .14                     # a whole row is awake, or none of it
            for i in range(k):
                p = V3(n) * (out + .012) + V3(x) * ((i - (k - 1) / 2) * (2 * half - .55) / k) + V3((0, y0 + .55 + j * floor, 0)); q = (p, .32 * col, .38 * floor * .82, x, n); (on[warm[r.choice(5, p=(.44, .26, .14, .10, .06))]] if r.uniform() < (.88 if band else lit) else off).append(q)
    for k, q in on.items(): panes(t, q, k, LAMP)
    panes(t, off, '#1B2450', PAINT)
    for y, k in ((H - .10, trim),) + (((H * .55, trim),) if h > 15 else ()): t.box((0, y, 0), (w / 2 + .05, .055, d / 2 + .05), .03, None, k, LAMP)
    [t.box((q * (w / 2 + .02), H / 2 - .5, s * (d / 2 + .02)), (.05, H / 2 + .45, .05), .02, None, mixc(c, '#8FA0E8', .35), DULL) for q in S for s in S]
    if top == 'mast': t.rod((0, H, 0), (0, H + 3.4, 0), .07, .02, c='#8FA0E8', m=PAINT, n=6); t.ball((0, H + 3.45, 0), .12, '#FF4A4A', LAMP, n=8); t.box((.5, H + .3, .3), (.5, .32, .4), .03, None, mixc(c, '#8FA0E8', .2), DULL)
    elif top == 'steps': t.box((0, H + .7, 0), (w * .34, .75, d * .34), .05, None, c, DULL); t.box((0, H + 1.5, 0), (w * .36, .05, d * .36), .02, None, trim, LAMP); t.box((0, H + 2.0, 0), (w * .20, .55, d * .20), .05, None, c, DULL); t.ball((0, H + 2.7, 0), .22, trim, LAMP, n=8)
    elif top == 'tank': t.rev([(H, .0001), (H + .35, .62), (H + 1.5, .62), (H + 1.95, .0001)], (w * .16, 0, -d * .12), UP, '#7A5A48', DULL, 12); [t.rod((w * .16 + .45 * math.cos(a), H - .02, -d * .12 + .45 * math.sin(a)), (w * .16 + .45 * math.cos(a), H + .5, -d * .12 + .45 * math.sin(a)), .035, c='#3A3F68', m=DULL, n=4) for a in (.8, 2.4, 3.9, 5.5)]; t.box((-w * .24, H + .25, d * .2), (.4, .28, .3), .03, None, mixc(c, '#8FA0E8', .2), DULL)
    else: t.box((w * .18, H + .28, 0), (.5, .3, .5), .04, None, mixc(c, '#8FA0E8', .2), DULL); t.box((-w * .22, H + .2, d * .15), (.35, .22, .6), .04, None, mixc(c, '#8FA0E8', .2), DULL)
    if shop:                                             # an awning and a bright window all along
        t.box((0, -.30, d / 2 + .02), (w / 2 - .3, .55, .02), .01, None, '#FFE9B8', LAMP); t.box((0, .52, d / 2 + .38), (w / 2 - .12, .05, .42), .02, rotm((14, 0, 0)), shop, DULL); [t.box((x, -.30, d / 2 + .05), (.04, .55, .02), .005, None, '#20264F', DULL) for x in np.linspace(-w / 2 + .3, w / 2 - .3, 5)]
    return t
def mixc(a, b, k): q = [(1 - k) * int(a[i:i + 2], 16) + k * int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#' + ''.join(f'{int(v):02X}' for v in q)
def neon(text='', c=PINK, size=1.0, arrow=None, edge=None, up=False):
    """A sign of light: a word or an arrow on a dark board, with a frame of light. Its middle is (0, 0, 0), it looks to +z. up: letters below each other."""
    t = Racer('neon'); rows = list(text) if up else [text]; w = (.62 if up else .33 * len(text) + .25 + (.9 if arrow and text else .5 if arrow else 0)) * size; h = (.44 * len(rows) + .25 + (.55 if arrow and up else 0)) * size if up else .55 * size; t.box((0, 0, 0), (w, h, .07 * size), .05, None, '#141A3E', PAINT); y = h - .48 * size
    e = edge or c; [t.box((0, q * (h - .03 * size), .075 * size), (w - .03 * size, .022 * size, .02), .008, None, e, LAMP) for q in S]; [t.box((q * (w - .03 * size), 0, .075 * size), (.022 * size, h - .03 * size, .02), .008, None, e, LAMP) for q in S]
    if up: [t.word(None, k, (0, y - .88 * size * i, .08 * size), FRONT, .74 * size, lift=.02, c=c, m=LAMP) for i, k in enumerate(rows)]
    elif text: t.word(None, text, ((-.42 * size if arrow else 0), 0, .08 * size), FRONT, .74 * size, lift=.02, c=c, m=LAMP)
    if arrow: p = (0, -h + .62 * size, .08 * size) if up else ((w - .62 * size) if text else 0, 0, .08 * size); t.emblem(None, p, FRONT, .86 * size, c=GOLD, m=LAMP, turn=arrow, lift=.02)
    return t
def lamp(c='#FFE2A6'):
    """A street lamp, 5 high: its light hangs at (1.15, 3.92, 0)."""
    t = Racer('lamp'); t.rev([(-1, .16), (-.8, .14), (-.75, .075), (3.4, .05)], (0, 0, 0), UP, '#39406E', PAINT, 9); t.tube([(0, 3.3, 0), (0, 3.85, 0), (.35, 4.08, 0), (1.0, 4.08, 0)], .045, '#39406E', PAINT, 7, 5); t.box((1.12, 4.06, 0), (.30, .05, .13), .03, None, '#39406E', PAINT); t.box((1.14, 4.0, 0), (.25, .03, .10), .015, None, c, LAMP); return t
def pillar(c=GOLD):
    """The arrow of light in the middle of the square."""
    t = Racer('pillar'); t.rev([(-1, 1.7), (-.82, 1.7), (-.80, 1.45), (-.62, 1.45), (-.60, .55), (-.2, .42), (.2, .40)], (0, 0, 0), UP, '#3A4178', DULL, 24); [t.rev([(y - .03, r), (y, r + .03), (y + .03, r)], (0, 0, 0), UP, k, LAMP, 24) for y, r, k in ((-.80, 1.66, CYAN), (-.61, 1.40, PINK))]
    P = np.array(rounded(np.array(ARROW) * 4.2, .12, 4)); t.plate(P, .55, (0, 2.45, 0), None, .10, '#FF9A1E', LAMP); I = np.array(ARROW) * 3.5; [t.plate(np.array(rounded(I, .08, 3)), .03, (0, 2.42, q * .29), None, .01, '#FFE27A', LAMP, lod=2) for q in S]; return t
def screen(w=3.4, h=1.9):
    """A wall of light with a board of arrows on it."""
    t = Racer('screen'); t.box((0, 0, 0), (w, h, .16), .06, None, '#141A3E', PAINT); t.box((0, 0, .165), (w - .14, h - .14, .01), .004, None, '#3F63FF', LAMP); k = np.random.RandomState(3); C_ = (GOLD, '#FFFFFF', PINK, LIME, CYAN)
    for i in range(5):
        for j in range(3): t.emblem(None, ((i - 2) * w * .36, (j - 1) * h * .56, .18), FRONT, .92, c=C_[k.randint(5)], m=LAMP, turn=90 * k.randint(4), lift=.01)
    [t.box((q * w * .6, -h - 1.2, -.1), (.12, 1.3, .12), .03, None, '#39406E', PAINT) for q in S]; return t
def column():
    """Under the high road: top at y = 0."""
    t = Racer('column'); t.box((0, -.35, 0), (2.7, .30, .55), .10, None, '#4A5190', DULL); t.box((0, -3.6, 0), (.62, 3.1, .50), .16, None, '#3E457E', DULL); t.box((0, -.62, .52), (2.2, .04, .05), .02, None, VIOLET, LAMP); t.box((0, -.62, -.52), (2.2, .04, .05), .02, None, VIOLET, LAMP); return t
def tree(c='#2E9C6A', d='#53D08F', light=CYAN):
    """A tree in a box, with a chain of lights."""
    import toykit as K
    t = K.Toy('citytree'); t.lump('#4A5190', K.box((0, -.90, 0), (.36, .12, .36), .04), rough=0); t.lump('brown', K.cap((0, -.9, 0), (0, -.1, 0), .07, .055), rough=.01); t.lump(c, K.ball((0, .32, 0), .50), K.ball((-.30, .12, .10), .32), K.ball((.32, .08, .06), .32), K.ball((.05, .0, .32), .30), K.ball((.20, .54, .10), .30), k=.10, rough=.02, freq=6, paint=[(d, [K.ball((-.10, .76, .10), .40)], .30)])
    for i in range(16): a = i * 2.4; y = -.12 + .055 * i; r = .60 * math.sqrt(max(.05, 1 - ((y - .28) / .62) ** 2)); t.lump(('#FFE08A', light, '#FF9AD0')[i % 3], K.ball((r * math.sin(a), y, r * math.cos(a)), .040), rough=0, mat='light', solid=False)
    return t
def planter():
    """A round tub of stone round the foot of a tree, a ring of light under its rim."""
    t = Racer('stone planter'); t.rev([(-1, 1.02), (-.96, 1.08), (-.30, 1.16), (-.20, 1.20), (-.12, 1.16), (-.12, .98), (-.24, .94), (-.24, .0001)], (0, 0, 0), UP, '#7078A8', DULL, 22, crease=40); t.rev([(-.38, 1.17), (-.35, 1.21), (-.32, 1.17)], (0, 0, 0), UP, CYAN, LAMP, 22); return t
