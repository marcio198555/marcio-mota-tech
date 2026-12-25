from toykit import *
def bamboo(c='#6FB84E', d='#A9DB6C'):
    t = Toy('bamboo'); Y = np.linspace(-1.6, 1.6, 8); t.lump(c, *[cyl((0, (a + b) / 2, 0), .072, (b - a) / 2 + .01, .004) for a, b in zip(Y, Y[1:])], *[cyl((0, y, 0), .083, .010, .009) for y in Y[1:-1]], k=.016, rough=.003, paint=[(d, [box((0, y + .03, 0), (1, .035, 1)) for y in Y], .05)]); return t
def bamleaf(c='#5DB04A', d='#A4DA66'):
    t = Toy('bamleaf'); P = [(-.0, -1), (.13, -.55), (.17, -.1), (.11, .45), (0, 1), (-.11, .45), (-.17, -.1), (-.13, -.55)]; R = []
    for a, q, x in ((-150, .62, -.05), (-118, .72, .10), (-172, .55, .30), (-96, .58, .42), (-140, .66, .55)): r = math.radians(a); s, c_ = math.sin(-r), math.cos(r); R.append(pil((x + s * q, .1 * x + c_ * q, .04 * x), [(u * q, v * q) for u, v in P], .010, .05, (0, 14 * (x - .2), a)))
    t.lump(c, cap((-.12, 0, 0), (.62, .07, 0), .022, .012), *R, k=.02, rough=0, paint=[(d, [ball((.2, -.9, 0), .55)], .5)]); return t
def cairn(): t = Toy('cairn'); [t.lump(c, ell((x, y, 0), (rx, ry, rx * .86), (0, 0, a)), rough=.02, freq=3) for x, y, rx, ry, a, c in ((0, -.78, .58, .23, 2, '#8D94A8'), (.05, -.42, .43, .18, -4, '#A9AFBF'), (-.03, -.13, .33, .15, 5, '#7C8499'), (.03, .11, .22, .115, -3, '#B9BECB'), (.0, .29, .13, .085, 4, '#8D94A8'))]; return t
def lantern(lit=False):
    t = Toy('lantern'); G = '#A6ACB8'; t.lump(G, cyl((0, -.92, 0), .42, .08, .04), cyl((0, -.50, 0), .15, .38, .04), cyl((0, -.08, 0), .36, .07, .04), k=.05, rough=.02); t.lump('#FFD477' if lit else '#6B7285', box((0, .20, 0), (.21, .18, .21), .03), rough=0, mat='light' if lit else 'clay'); t.lump(G, *[box((s * .25, .20, z * .25), (.05, .22, .05), .015) for s in (1, -1) for z in (1, -1)], k=0, rough=.01)
    t.lump(G, lathe((0, 0, 0), [(0, .80), (.10, .76), (.20, .60), (.42, .47), (.60, .44), (.58, .38), (0, .38)], .02), ball((0, .86, 0), .09), k=.03, rough=.02, paint=[('#7FB765', [ell((-.3, .56, .25), (.35, .10, .3)), ell((.1, .82, 0), (.12, .06, .12))], .08)]); return t
def stone(): t = Toy('stone'); t.lump('#8A91A5', ell((0, -.25, 0), (.95, .62, .78)), ell((.40, -.42, .22), (.50, .40, .48)), k=.14, rough=.05, freq=2.2, paint=[('#7DB45E', [ell((-.25, .40, 0), (.62, .26, .6))], .16)]); return t
def flatstone(): t = Toy('flatstone'); t.lump('#9AA1B3', ell((0, 0, 0), (1, .30, .84)), rough=.03, freq=2.4, paint=[('#C3C8D4', [ell((0, .32, 0), (.8, .14, .7))], .2)]); return t
def snack(): t = Toy('snack'); t.lump('#7CC256', cyl((0, 0, 0), .085, .62, .02), tor((0, .22, 0), .08, .018), tor((0, -.28, 0), .08, .018), k=.01, rough=0, paint=[('#D8F0A0', [box((0, .66, 0), (1, .06, 1))], .02)]); t.lump('#4FA545', pil((.24, .10, .02), [(-.24, 0), (0, .09), (.30, 0), (0, -.09)], .01, .03, (0, 0, 28)), pil((-.24, -.18, .02), [(.24, 0), (0, .09), (-.30, 0), (0, -.09)], .01, .03, (0, 0, -24)), rough=0); return t
PROPS = dict(bamboo=bamboo, bamleaf=bamleaf, cairn=cairn, lantern=lantern, lantern_lit=lambda: lantern(True), stone=stone, flatstone=flatstone, snack=snack)
