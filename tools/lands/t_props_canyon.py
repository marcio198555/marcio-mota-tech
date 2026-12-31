"""What stands in the red canyon (5.0): cactuses, towers of rock, a village of the west, water tower, wind pump, wagon, poles, lanterns. Feet on y = -1; what is named with real lengths is shown as large as it is built."""
from carkit import *
import toykit as K
from toykit import Toy, ell, ball, cone, cap, cyl, tor, tube, curve, cut, half, keep
S = (1, -1); UP, FRONT = (0, 1, 0), (0, 0, 1)
WOOD, DWOOD, PALE = '#B97A48', '#7C4A2A', '#D9A871'
def shade(c, k): return '#' + ''.join('%02X' % max(0, min(255, round(int(c[i:i + 2], 16) * k))) for i in (1, 3, 5))
def saguaro(seed=0):
    t = Toy('saguaro'); r = np.random.RandomState(seed + 2); L = [cap((0, -1.02, 0), (0, .74, 0), .165, .15)]
    for q, y, h in ((1, -.22, .52), (-1, .04, .40)) if seed % 2 == 0 else ((1, -.02, .50), (-1, -.30, .66), (.3, .18, .34)):
        d = V3((q, 0, .35 * r.uniform(-1, 1))); d = nrm(d); L.append(tube(curve([(*(d * .10 + (0, y, 0)), .085), (*(d * .34 + (0, y + .02, 0)), .10), (*(d * .44 + (0, y + .16, 0)), .10), (*(d * .45 + (0, y + h, 0)), .085)]), .02))
    t.lump('#4FA35C', *L, k=.05, rough=.012, freq=7, paint=[('#2F7F4B', [K.box((.055 * i, 0, 0), (.007, 2, 2), .002) for i in (-3, -1, 1, 3)] + [K.box((0, 0, .055 * i), (2, 2, .007), .002) for i in (-3, -1, 1, 3)], .02), ('#7CCB74', [ell((0, .92, 0), (.2, .12, .2))], .08)])
    for x, y, z in ((0, .90, 0), (.05, .86, .09), (-.08, .86, .04)): t.lump('#FF6FA8', ball((x, y, z), .045), rough=.004)
    return t
def pear():
    t = Toy('pear'); L = [ell((0, -.72, 0), (.30, .33, .10), (0, 10, 0)), ell((.27, -.34, .03), (.22, .27, .085), (0, -14, -24)), ell((-.25, -.36, 0), (.23, .28, .085), (0, 22, 22)), ell((-.38, .02, .02), (.16, .20, .07), (0, 10, 30)), ell((.05, -.22, .06), (.17, .21, .07), (0, 40, 4)), ell((.42, .02, .05), (.15, .19, .07), (0, -20, -30))]
    t.lump('#63B05A', *L, k=.03, rough=.012, freq=8); [t.lump(c, ball(p, .055), rough=.004) for p, c in (((-.44, .22, .02), '#FF4F7B'), ((-.32, .23, .04), '#FFB02E'), ((.50, .20, .05), '#FF4F7B'), ((.36, .21, .07), '#FFB02E'), ((.07, .02, .08), '#FF4F7B'))]; return t
def sage(c='#9FAE74', d='#C6CE96'):
    t = Toy('sage'); t.lump(c, *[ball((.40 * math.cos(a), -.74 + .1 * math.sin(a * 3), .40 * math.sin(a)), .30) for a in np.arange(6) * 1.05], ball((0, -.58, 0), .38), k=.08, rough=.06, freq=11, paint=[(d, [ell((0, -.25, 0), (.7, .22, .7))], .12)]); return t
def tumble():
    t = Racer('tumble')
    for i in range(9): a, b = i * 2.4, i * .9; t.ring((0, 0, 0), .80 + .08 * (i % 3), .035, (math.sin(b) * math.cos(a), math.cos(b), math.sin(b) * math.sin(a)), ('#A8763E', '#C4935A', '#8C5E30')[i % 3], DULL, 14, 3)
    return t
def rock(seed=0): from_ = __import__('t_props_island'); return from_.rock(seed, '#C2583A', '#E88E5C')
def hoodoo(seed=0):
    """A tower of rock: layers, a flat stone on its head. 2 high, to be shown larger."""
    t = Toy('hoodoo'); r = np.random.RandomState(seed + 40); y = -1.0; L = []; q = .42
    for i in range(6): h = r.uniform(.12, .20); L.append(ell((r.uniform(-.05, .05), y + h, r.uniform(-.05, .05)), (q * r.uniform(.85, 1.1), h * 1.35, q * r.uniform(.85, 1.1)), (r.uniform(-6, 6), r.uniform(0, 90), r.uniform(-6, 6)))); y += h * 1.65; q *= r.uniform(.78, .92)
    t.lump('#CF6A42', *L, k=.10, rough=.02, freq=5, paint=[(c, [K.box((0, a, 0), (3, .055, 3), .02, (3, 0, 2))], .04) for c, a in (('#F0A874', -.62), ('#A8432B', -.30), ('#F3BE8C', -.02), ('#B94E30', .26))]); t.lump('#B14A2F', ell((.02, y + .02, 0), (q * 2.0, .15, q * 1.8), (3, 20, -4)), rough=.02, freq=5, paint=[('#E58A58', [K.box((0, y + .13, 0), (2, .05, 2), .02)], .05)]); return t
def house(title='HOTEL', c='#D98A54', trim='#F6E3C2', w=2.6, h=3.3, roof='#8C4A34', seed=0):
    """A wooden house with a tall front, a porch, windows with light. Real lengths, it looks to +z."""
    t = Racer('house'); d = 2.1; y0 = -1; t.box((0, y0 + h * .40, 0), (w, h * .40, d), .03, None, c, DULL); t.box((0, y0 + h * .82, -.1), (w + .10, .06, d + .10), .02, None, roof, DULL)
    n = int(h / .32)
    for i in range(n): y = y0 + .30 + i * .32; t.box((0, y, d + .125), (w + .02, .010, .012), .002, None, DWOOD, DULL); [t.box((q * (w + .004), y, 0), (.010, .010, d), .002, None, DWOOD, DULL) for q in S if y < y0 + h * .78]
    P = [(-w - .06, y0), (w + .06, y0), (w + .06, y0 + h * .92), (w * .62, y0 + h * .92), (w * .62, y0 + h), (w * .30, y0 + h * 1.10), (-w * .30, y0 + h * 1.10), (-w * .62, y0 + h), (-w * .62, y0 + h * .92), (-w - .06, y0 + h * .92)]; t.plate(P, .11, (0, 0, d + .02), None, .015, c, DULL)
    for a, b in zip(P[2:], P[3:]): t.box(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .03, d + .03), (abs(a[0] - b[0]) / 2 + .06, max(.05, abs(a[1] - b[1]) / 2 + .02), .18), .02, None, trim, DULL)
    t.box((0, y0 + h * .82, d + .16), (min(w * .82, .26 * len(title) + .25), .30, .04), .02, None, trim, DULL); t.word(None, title, (0, y0 + h * .82, d + .205), FRONT, .50, lift=.012, c='#7A2F22', m=DULL)
    for x in (-w * .60, w * .60): t.box((x, y0 + h * .52, d + .14), (.36, .42, .02), .01, None, trim, DULL); t.box((x, y0 + h * .52, d + .155), (.28, .34, .015), .004, None, '#FFD98F', LAMP); t.box((x, y0 + h * .52, d + .175), (.018, .34, .008), .002, None, trim, DULL); t.box((x, y0 + h * .52, d + .175), (.28, .018, .008), .002, None, trim, DULL)
    t.box((0, y0 + .62, d + .14), (.42, .62, .02), .01, None, DWOOD, DULL); [t.box((q * .20, y0 + .66, d + .17), (.17, .30, .02), .01, None, PALE, DULL) for q in S]
    t.box((0, y0 + .04, d + .80), (w + .05, .05, .72), .02, None, WOOD, DULL); t.box((0, y0 + 1.52, d + .80), (w + .12, .05, .80), .02, rotm((9, 0, 0)), roof, DULL); [t.box((x, y0 + .78, d + 1.42), (.06, .76, .06), .015, None, trim, DULL) for x in (-w + .06, -w * .34, w * .34, w - .06)]; [t.box((q * w * .67, y0 + .52, d + 1.42), (w * .31, .03, .03), .01, None, trim, DULL) for q in S]
    [t.ball((q * w * .34, y0 + 1.30, d + 1.42), .085, '#FFC45E', LAMP, n=8) for q in S]
    # behind and at the sides: boards, windows, a back door, rows on the roof, a stove pipe
    t.most = 7000; [t.box((0, y0 + .30 + i * .32, -d - .004), (w, .010, .010), .002, None, DWOOD, DULL) for i in range(n) if .30 + i * .32 < h * .78]; [t.box((x, y0 + h * .39, z), (.07, h * .40, .07), .02, None, trim, DULL) for x in (-w, w) for z in (-d, d * .98)]
    def win(p, F_, a=.30, b=.38): p = V3(p); t.box(p, (a + .07, b + .07, .02), .01, F_, trim, DULL); t.box(p + F_ @ V3((0, 0, .015)), (a, b, .015), .004, F_, '#FFD98F', LAMP); t.box(p + F_ @ V3((0, 0, .035)), (.016, b, .008), .002, F_, trim, DULL); t.box(p + F_ @ V3((0, 0, .035)), (a, .016, .008), .002, F_, trim, DULL); t.box(p + F_ @ V3((0, -b - .10, .06)), (a + .12, .03, .08), .012, F_, WOOD, DULL)
    [win((q * (w + .012), y0 + h * .46, z), rotm((0, q * 90, 0))) for q in S for z in (-d * .48, d * .42)]; [win((x, y0 + h * .46, -d - .012), rotm((0, 180, 0))) for x in (-w * .55, w * .55)]; t.box((0, y0 + .66, -d - .02), (.40, .68, .03), .01, None, trim, DULL); t.box((0, y0 + .64, -d - .04), (.33, .62, .03), .01, None, DWOOD, DULL); t.ball((.22, y0 + .62, -d - .09), .045, '#FFC928', CHROME, n=6)
    [t.box((x, y0 + h * .82 + .075, -.1), (.022, .022, d + .10), .01, None, shade(roof, 1.22), DULL) for x in np.linspace(-w, w, 12)]; t.rod((w * .55, y0 + h * .80, -d * .5), (w * .55, y0 + h * 1.06, -d * .5), .11, c='#4A4652', m=DULL, n=9); t.rev([(0, .20), (.04, .20), (.16, .0001)], (w * .55, y0 + h * 1.07, -d * .5), UP, '#4A4652', DULL, 9, crease=20)
    return t
def watertower():
    t = Racer('watertower'); H = 3.4; [t.rod((q * 1.15, -1, s * 1.15), (q * .85, H, s * .85), .09, c=DWOOD, m=DULL, n=6) for q in S for s in S]
    for y0, y1 in ((-.6, 1.2), (1.2, 3.0)):
        for q in S: a = lambda y: 1.15 - .30 * (y + 1) / (H + 1); [t.rod((-a(y0), y0, q * a(y0)), (a(y1), y1, q * a(y1)), .04, c=WOOD, m=DULL, n=5), t.rod((q * a(y0), y0, -a(y0)), (q * a(y1), y1, a(y1)), .04, c=WOOD, m=DULL, n=5)]
    t.box((0, H + .05, 0), (1.55, .08, 1.55), .02, None, WOOD, DULL); t.rev([(H + .13, .0001), (H + .14, 1.36), (H + 2.05, 1.30), (H + 2.06, 1.42), (H + 2.75, .0001)], (0, 0, 0), UP, '#C98A55', DULL, 22, crease=20); [t.rev([(y - .05, 1.34), (y, 1.39), (y + .05, 1.34)], (0, 0, 0), UP, '#5B4B52', DULL, 22) for y in (H + .45, H + 1.1, H + 1.75)]; t.rev([(H + 2.04, 1.52), (H + 2.10, 1.52), (H + 2.86, .0001)], (0, 0, 0), UP, '#A8452F', DULL, 22, crease=20)
    t.emblem(None, (0, H + 1.12, 1.36), FRONT, .95, c='#F6E3C2', m=DULL, lift=.02); t.tube([(.9, H + .1, .9), (1.6, H - .1, 1.2), (1.9, H - .9, 1.3)], .10, '#5B4B52', DULL, 7, 4); return t
def pumptower():
    """Under the wheel of the wind pump: its hub is at (0, 5.2, .35)."""
    t = Racer('pumptower'); H = 5.1; [t.rod((q * .75, -1, s * .75), (q * .10, H, s * .10), .05, c='#8C93A8', m=PAINT, n=5) for q in S for s in S]
    for i in range(5): y0, y1 = -.8 + i * 1.12, -.8 + (i + 1) * 1.12; a = lambda y: .75 - .65 * (y + 1) / (H + 1); [t.rod((-a(y0), y0, q * a(y0)), (a(y1), y1, q * a(y1)), .022, c='#8C93A8', m=PAINT, n=4) for q in S]; [t.rod((q * a(y0), y0, -a(y0)), (q * a(y1), y1, a(y1)), .022, c='#8C93A8', m=PAINT, n=4) for q in S]
    t.box((0, H + .1, 0), (.14, .14, .30), .04, None, '#5B6280', PAINT); t.rod((0, H + .1, -.2), (0, H + .1, -1.5), .03, c='#8C93A8', m=PAINT, n=5); t.plate([(-1.5, -.42), (-.85, -.20), (-.85, .20), (-1.5, .42)], .02, (0, H + .1, 0), (0, -90, 0), .006, '#EE3E42', PAINT); t.rev([(-1, .95), (-.72, .98), (-.70, .90), (-.80, .88), (-.80, .0001)], (1.9, 0, .4), UP, '#8C93A8', PAINT, 18); return t
def fan():
    """The wheel of the wind pump: it stands in the box from -1 to 1 and turns round its own middle."""
    t = Racer('fan'); t.ring((0, 0, 0), .93, .018, FRONT, '#C9D2E2', PAINT, 30, 4); t.ring((0, 0, 0), .42, .014, FRONT, '#C9D2E2', PAINT, 20, 4); t.ball((0, 0, .02), .10, '#EE3E42', PAINT, n=9)
    for i in range(15): a = i * math.tau / 15; d = V3((math.sin(a), math.cos(a), 0)); F_ = np.stack([np.cross(d, FRONT), d, V3(FRONT)], 1) @ rotm((0, 28, 0)); t.box(d * .68, (.105, .27, .010), .004, F_, 'white' if i % 5 else '#EE3E42', PAINT)
    return t
def wagon():
    t = Racer('wagon'); t.box((0, .10, 0), (.78, .30, 1.45), .04, None, WOOD, DULL); [t.box((q * .80, .10 + y, 0), (.02, .02, 1.47), .006, None, DWOOD, DULL) for q in S for y in (-.12, .10)]
    for i in range(6): z = -1.25 + i * .5; t.tube([(math.cos(a) * .82, .38 + math.sin(a) * 1.05, z) for a in np.linspace(0, math.pi, 13)], .035, PALE, DULL, 5)
    A = np.linspace(0, math.pi, 17); [t.tube([(math.cos(a) * (.80 - .03 * (i % 2)), .38 + math.sin(a) * (1.02 - .03 * (i % 2)), -1.35 + .1 * i) for a in A], .062, '#F6EBD6', DULL, 5) for i in range(28)]
    for z in (-.95, .95):
        r = .62; t.rod((-.95, -1 + r, z), (.95, -1 + r, z), .05, c=DWOOD, m=DULL, n=6)
        for q in S: t.ring((q * .98, -1 + r, z), r - .05, .055, (1, 0, 0), DWOOD, DULL, 22, 5); t.ball((q * .98, -1 + r, z), .11, WOOD, DULL, n=8); [t.rod((q * .98, -1 + r, z), (q * .98, -1 + r + (r - .05) * math.sin(a), z + (r - .05) * math.cos(a)), .026, c=WOOD, m=DULL, n=4) for a in np.arange(8) * math.pi / 4]
    return t
def barrel():
    t = Racer('barrel'); t.rev([(-1, .0001), (-1, .52), (-.5, .64), (0, .66), (.5, .64), (.98, .52), (.98, .46), (.90, .44), (.90, .0001)], (0, 0, 0), UP, WOOD, DULL, 16, crease=20); [t.rev([(y - .06, r), (y, r + .03), (y + .06, r)], (0, 0, 0), UP, '#5B4B52', DULL, 16) for y, r in ((-.62, .625), (.62, .625))]; return t
def pole():
    """For the wires: 5 high; the wires hang at x = +-.55, y = 3.86."""
    t = Racer('pole'); t.rod((0, -1.2, 0), (0, 4.0, 0), .10, .075, c=DWOOD, m=DULL, n=7); t.box((0, 3.62, 0), (.75, .06, .06), .015, None, DWOOD, DULL); [t.rev([(0, .05), (.10, .06), (.16, .03), (.20, .0001)], (q * .55, 3.68, 0), UP, '#8FE0E8', PAINT, 8) for q in S]; return t
def lantern():
    t = Racer('lantern'); t.box((0, 0, 0), (.13, .17, .13), .03, None, '#FFC45E', LAMP); t.box((0, .20, 0), (.17, .04, .17), .02, None, '#3C2B2B', DULL); t.box((0, -.20, 0), (.16, .03, .16), .015, None, '#3C2B2B', DULL); [t.box((q * .14, 0, s * .14), (.02, .19, .02), .006, None, '#3C2B2B', DULL) for q in S for s in S]; return t
def brace(w=3.6, h=4.2):
    """A frame of beams in the mine: half as wide as w."""
    t = Racer('brace'); [t.box((q * w, h / 2, 0), (.17, h / 2, .17), .03, None, DWOOD, DULL) for q in S]; t.box((0, h, 0), (w + .35, .18, .18), .03, None, WOOD, DULL); [t.box((q * (w - .42), h - .42, 0), (.48, .10, .12), .02, rotm((0, 0, q * 45)), WOOD, DULL) for q in S]; return t
