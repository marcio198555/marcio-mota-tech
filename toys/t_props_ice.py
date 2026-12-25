from toykit import *
def iceberg(a='#BFEBFF', b='#5FB8F0', seed=1):
    """A mountain of ice with flat faces."""
    t = Toy('iceberg'); rnd = np.random.RandomState(seed); P = [cone((0, -.1, 0), .95, .16, .9, .03, k=.02)]
    for i in range(5): a_ = i * 1.257 + rnd.uniform(-.3, .3); h = rnd.uniform(.35, .7); P.append(cone((.52 * math.cos(a_), -1 + h, .52 * math.sin(a_)), .46, .06, h, .02, (rnd.uniform(-9, 9), 0, rnd.uniform(-9, 9)), k=.02))
    C = [cut(half((d * math.cos(q) * math.cos(e), .1 + d * math.sin(e), d * math.sin(q) * math.cos(e)), (-math.cos(q) * math.cos(e), -math.sin(e), -math.sin(q) * math.cos(e))), .015) for q, e, d in [(i * .9 + rnd.uniform(-.2, .2), rnd.uniform(.25, .75), rnd.uniform(.50, .66)) for i in range(9)]]
    t.lump(a, *P, *C, k=.03, rough=.012, freq=3, paint=[('white', [ball((0, 1.0, 0), .62)], .22), (b, [box((0, -1, 0), (2, .42, 2))], .5)]); return t
def icicles(seed=2, n=7):
    t = Toy('icicles'); rnd = np.random.RandomState(seed); t.lump('white', *[ell((x, 1.0 + .05 * math.sin(x * 7), 0), (.24, .20, .22)) for x in np.linspace(-1, 1, 9)], k=.10, rough=.01); t.lump('#A9E2FF', *[cone((x, 1 - h, rnd.uniform(-.08, .08)), .012, r, h, .01, k=.02) for x, h, r in zip(np.linspace(-1, 1, n) + rnd.uniform(-.06, .06, n), rnd.uniform(.25, .95, n), rnd.uniform(.085, .13, n))], k=.05, rough=.004, mat='gloss', paint=[('#E9FAFF', [box((0, 1, 0), (2, .25, 1))], .3)]); return t
def igloo(lit=False):
    t = Toy('igloo'); B = [cut(tor((0, y, 0), math.sqrt(max(0, 1 - ((y + 1) / 1.05) ** 2)) * .955, .016, (90, 0, 0)), .012) for y in (-.66, -.32, 0 - .02, .0 + .0 - .36 + .64)]
    for j, y in enumerate((-.83, -.49, -.17, .12)): r = math.sqrt(max(0, 1 - ((y + 1) / 1.05) ** 2)); B += [cut(box((r * .95 * math.sin(a), y, r * .95 * math.cos(a)), (.012, .16, .03), .005, (0, math.degrees(a), 0)), .012) for a in np.arange(9) * .698 + .35 * (j % 2)]
    t.lump('#F4FBFF', ell((0, -1, 0), (.95, 1.05, .95)), keep(half((0, -1, 0), (0, -1, 0)), .02), *B, k=.02, rough=.006); t.lump('#E3F4FF', cyl((0, -.80, .95), .42, .24, .04, (90, 0, 0)), cut(cyl((0, -.82, 1.1), .29, .5, .02, (90, 0, 0)), .02), keep(half((0, -1, 0), (0, -1, 0)), .02), k=.03, rough=.006); t.lump('#FFC45E' if lit else '#3F7FBF', ell((0, -.84, 1.06), (.29, .30, .03)), rough=0, mat='light' if lit else 'clay'); return t
def scarf(c='#EE3E42', d='#C42E38'): t = Toy('scarf'); C = curve([(-1, .05, 0, .13), (-.5, .16, .04, .14), (0, 0, 0, .14), (.5, -.12, -.04, .14), (1, .04, 0, .13)]); t.lump(c, tube(C), rough=.01, paint=[(d, [box((x, 0, 0), (.09, 1, 1)) for x in (-.8, -.4, 0, .4, .8)], .03)]); return t
def feet():
    """What sticks out of the snow: two feet and the end of the scarf."""
    t = Toy('feet')
    for s, b in ((1, 'legL'), (-1, 'legR')): t.bone(b, (s * .26, -.75, 0)); t.lump('#2B3D73', cap((s * .24, -1.1, 0), (s * .26, -.35, 0), .20, .14), bone=b); t.lump('orange', *[cap((s * .27, -.12, 0), (s * .27 + .20 * math.sin(a), .42 + .12 * math.cos(a), .02), .11, .10) for a in (-.75, 0, .75)], k=.06, bone=b)
    return t
PROPS = dict(scarf=scarf, iceberg=iceberg, iceberg2=lambda: iceberg(seed=5), iceberg3=lambda: iceberg(seed=9), icicles=icicles, icicles2=lambda: icicles(6, 6), igloo=igloo, igloo_lit=lambda: igloo(True), feet=feet)
