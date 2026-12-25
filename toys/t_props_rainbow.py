from toykit import *
RB = ['#F2454E', '#FF8E2E', '#FFD52E', '#4CC860', '#35A4F2', '#7A62EE']
def roll():
    """The rolled-up rainbow, seen from its end: a snail of six colours. Axis = z of the toy, radius 1."""
    t = Toy('roll')
    for k, c in enumerate(RB): z = -.83 + k * .333; t.lump(c, cyl((0, 0, z), .97, .163, .03, (90, 0, 0)), rough=.006, paint=[(PAL['white'] if False else '#FFFFFF', [], .01)] if False else ())
    S_ = [((.10 + .105 * q) * math.cos(q), (.10 + .105 * q) * math.sin(q), 1.0, .026) for q in np.linspace(0, 8.2, 70)]; t.lump('#C22F45', tube(S_), rough=0, solid=False); t.lump('#4A3AB0', tube([(x, y, -1.0, r) for x, y, z, r in S_]), rough=0, solid=False); return t
def wrap():
    """The rainbow as a blanket, wound round somebody from the feet to the chin."""
    t = Toy('wrap'); Y = np.linspace(-.93, .02, 7)
    for k, c in enumerate(RB[::-1]):
        y = (Y[k] + Y[k + 1]) / 2; r = .60 - .22 * abs((y + .50) / .55) ** 2.2; t.lump(c, cyl((0, y, .02), r, .088, .05), ell((0, y, .02), (r + .035, .085, r + .035)), k=.05, rough=.008)
    t.lump(RB[0], tube(curve([(.30, .02, .36, .06), (.46, -.12, .42, .075), (.52, -.34, .40, .07)])), k=.03, rough=0); return t
def goldpot():
    t = Toy('goldpot'); rnd = np.random.RandomState(4); t.lump('#4A4468', ell((0, -.40, 0), (.80, .62, .80)), keep(half((0, .02, 0), (0, 1, 0)), .04), cyl((0, .02, 0), .74, .075, .05), k=.06, rough=.01); t.lump('#4A4468', *[cap((.42 * math.cos(a), -.82, .42 * math.sin(a)), (.52 * math.cos(a), -1.0, .52 * math.sin(a)), .10, .07) for a in (.5, 2.6, 4.7)], *both(tor((.80, -.18, 0), .14, .035, (90, 0, 0))), k=.03, rough=0)
    t.lump('#FFC62E', ell((0, .06, 0), (.62, .26, .62)), *[cyl((r * math.cos(a), .16 + .20 * (1 - r / .6), r * math.sin(a)), .15, .025, .012, (rnd.uniform(-50, 50), rnd.uniform(0, 180), rnd.uniform(-50, 50))) for r, a in zip(rnd.uniform(0, .56, 26), rnd.uniform(0, 6.28, 26))], k=.01, mat='metal', rough=0); return t
def coin(): t = Toy('coin'); t.lump('#FFC62E', cyl((0, 0, 0), .9, .13, .05), mat='metal', rough=0); t.lump('#FFE27A', cyl((0, 0, 0), .60, .16, .04), mat='metal', rough=0); return t
PROPS = dict(roll=roll, wrap=wrap, goldpot=goldpot, coin=coin)
def clover4():
    t = Toy('clover4'); H = [(.98 * math.sin(a) ** 3 * .42, (.80 * math.cos(a) - .32 * math.cos(2 * a) - .13 * math.cos(3 * a) - .06 * math.cos(4 * a)) * .42) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]; L = []
    for i in range(4): a = 45 + i * 90; q = rotm((0, 0, -a)) @ np.array([0, .44, 0]); L.append(pil((q[0], .30 + q[1], 0), H, .03, .08, (0, 0, -a)))
    t.lump('#35B25A', tube(curve([(.06, -1, 0, .05), (-.04, -.4, 0, .042), (0, .30, 0, .04)])), *L, k=.02, rough=0, paint=[('#8FE07A', [ball((0, .30, .06), .34)], .22)]); return t
PROPS['clover4'] = clover4
