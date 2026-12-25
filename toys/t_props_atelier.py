from toykit import *
from t_ani import octopus
WET = ['#F2404B', '#FF8A2B', '#FFD23A', '#4CC65A', '#2F9BF2', '#8E62EE']            # the six wet colours of the painter's table
def turn(axis, deg):
    """Bone angles for a turn around any axis."""
    a = np.array(axis, float); a /= np.linalg.norm(a); t = math.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); M = np.eye(3) + math.sin(t) * K + (1 - math.cos(t)) * K @ K; return tuple(math.degrees(x) for x in (math.atan2(M[2, 1], M[2, 2]), -math.asin(np.clip(M[2, 0], -1, 1)), math.atan2(M[1, 0], M[0, 0])))
def lift(i, deg, side=0):
    """Raises arm i of the painter by deg; side turns it around the body."""
    a = i * math.pi / 4 + math.pi / 8; R = rotm((0, side, 0)) @ rotm(turn((-math.cos(a), 0, math.sin(a)), deg)); return tuple(math.degrees(x) for x in (math.atan2(R[2, 1], R[2, 2]), -math.asin(np.clip(R[2, 0], -1, 1)), math.atan2(R[1, 0], R[0, 0])))
def brush_on(t, a, d, L, c, bone='body', wood='amber', q=1):
    """A paint brush from a along the direction d."""
    a, d = np.array(a, float), np.array(d, float); d /= np.linalg.norm(d); P = lambda s: tuple(a + d * L * s); t.lump(wood, tube(curve([(*P(0), .022 * q), (*P(.30), .045 * q), (*P(.66), .032 * q)])), bone=bone, rough=0, mat='gloss'); t.lump('pale', cap(P(.64), P(.78), .046 * q, .055 * q), bone=bone, rough=0, mat='metal'); t.lump(c, cap(P(.79), P(.86), .058 * q, .066 * q), cap(P(.86), P(1), .064 * q, .016 * q), k=.03, bone=bone, rough=.004, mat='gloss')
def brush(c='red', wood='amber'): t = Toy('brush'); brush_on(t, (0, -1, 0), (0, 1, 0), 2, c, wood=wood, q=1.5); return t
def beret_on(t, p, bone): x, y, z = p; t.lump('#E8364F', ell((x, y, z), (.50, .15, .46), (6, 0, -10)), ell((x + .10, y + .05, z - .02), (.40, .14, .40), (4, 0, -14)), k=.08, bone=bone, rough=.004); t.lump('#E8364F', cap((x + .05, y + .16, z), (x + .09, y + .27, z), .03, .035), bone=bone, rough=0); t.lump('#A81F3A', tor((x - .02, y - .08, z), .36, .05, (6, 0, -10)), bone=bone, rough=0)
def beret(): t = Toy('beret'); beret_on(t, (0, 0, 0), 'body'); return t
def painter(hat=True):
    """The octopus as a painter: one brush in every arm."""
    t = octopus(); hat and beret_on(t, (-.05, .82, .02), t.bone('hat', (-.05, .70, 0), 'head'))
    for i in range(8): a = i * math.pi / 4 + math.pi / 8; o = np.array([math.sin(a), 0, math.cos(a)]); d = o * .94 + np.array([0, .34, 0]); T = o * .88 + np.array([0, -.76, 0]); brush_on(t, T - d * .30, d, 1.05, WET[i % 6], f'arm{i}', ('amber', 'sky', 'coral', 'aqua')[i % 4])
    return t
def pot(c, label=None):
    t = Toy('pot'); t.lump('white', lathe((0, 0, 0), [(0, -1), (.66, -1), (.74, -.9), (.74, .42), (.80, .50), (.80, .60), (.70, .60), (.66, .5), (.66, .30), (0, .30)], .03), rough=.004, paint=[(label or c, [box((0, -.30, 0), (1, .27, 1), .01)], .015)]); rnd = np.random.RandomState(sum(map(ord, c)))
    P = [cyl((0, .46, 0), .68, .08, .05)]
    for i in range(5): a = -1.25 + .62 * i + rnd.uniform(-.12, .12); y = rnd.uniform(-.35, .35); s, z = math.sin(a), math.cos(a); P += [cap((s * .62, .57, z * .62), (s * .80, .60, z * .80), .075), cap((s * .80, .60, z * .80), (s * .80, y, z * .80), .070, .085)]
    t.lump(c, *P, k=.05, mat='gloss', rough=0); return t
def mugful(): t = Toy('mugful'); t.lump('white', lathe((0, 0, 0), [(0, -1), (.60, -1), (.70, -.85), (.72, .60), (.66, .64), (.60, .60), (.60, -.7), (0, -.7)], .03), rough=.004, paint=[('sky', [box((0, y, 0), (1, .09, 1), .01) for y in (-.62, -.22, .18)], .015)]); return t
def pencil(c='#FF6F91'):
    t = Toy('pencil'); H = [(.12 * math.cos(a), .12 * math.sin(a)) for a in np.arange(6) * math.pi / 3]; t.lump(c, ext((0, -.12, 0), H, .72, .012, (90, 0, 0)), rough=0, mat='gloss'); t.lump('sand', cone((0, .72, 0), .122, .042, .13, .006), rough=0); t.lump(c, cone((0, .905, 0), .044, .008, .06, .006), rough=0); t.lump('pale', cyl((0, -.90, 0), .125, .07, .01), rough=0, mat='metal'); t.lump('blush', cyl((0, -1.0, 0), .115, .06, .04), rough=0); return t
def palette():
    t = Toy('palette'); P = [(math.cos(a) * (1.05 + .10 * math.cos(2 * a + .6) - .16 * math.exp(-((a - 4.0) / .35) ** 2)), math.sin(a) * (.72 + .06 * math.cos(3 * a))) for a in np.linspace(0, 6.283, 60, endpoint=False)]; t.lump('#E2A263', pil((0, 0, 0), P, .05, .03), cut(cyl((.42, -.34, 0), .13, .3, .02, (90, 0, 0)), .04), k=.03, rough=.012, freq=3)
    for i, c in enumerate(WET): a = 2.75 - i * .47; x, y = math.cos(a) * .72, math.sin(a) * .46 + .04; t.lump(c, ell((x, y, .08), (.155, .135, .10)), ell((x + .06, y + .05, .14), (.08, .07, .07)), k=.06, rough=0, mat='gloss')
    return t
def splat(c, seed=1):
    t = Toy('splat'); rnd = np.random.RandomState(seed); P = [ell((0, 0, 0), (.42, .40, .11))]
    for i in range(9): a = i * .698 + rnd.uniform(-.2, .2); r = rnd.uniform(.45, .95); P += [cap((.3 * math.cos(a), .3 * math.sin(a), 0), (r * math.cos(a), r * math.sin(a), 0), .10, .045), ell((r * math.cos(a), r * math.sin(a), 0), (.10, .10, .07))]
    t.lump(c, *P, k=.07, rough=0, mat='gloss'); return t
def arm(c='#FFD23A'):
    """What is left of the painter in the last picture: an arm with a brush, looking out of the pot."""
    t = Toy('arm'); C = curve([(.10, -1.0, 0, .20), (.02, -.55, .02, .165), (.16, -.12, .05, .125), (.02, .18, .06, .085), (-.20, .20, .07, .055), (-.24, .02, .10, .04)]); t.lump('violet', tube(C), rough=.004, paint=[('lilac', [ball((x - .13 * s, y, z + r * .8), .06) for (x, y, z, r), s in zip(C[6:44:7], (1, 1, 1, 0, 0, 0))], .02)]); brush_on(t, (-.02, -.32, .17), (-.22, 1, .06), 1.08, c, wood='coral', q=1.5); return t
def desklamp(lit=False):
    t = Toy('desklamp'); t.lump('coral', lathe((0, 0, 0), [(0, .52), (.20, .50), (.30, .34), (.62, -.10), (.70, -.22), (.64, -.22), (.26, .24), (0, .30)], .03), ball((0, .55, 0), .15), k=.03, mat='gloss', rough=0); t.lump('#FFF1B8' if lit else 'white', ball((0, .02, 0), .22), rough=0, mat='light' if lit else 'gloss'); t.lump('pale', tube(curve([(0, .60, 0, .05), (.25, .95, 0, .05), (.70, 1.25, 0, .05), (1.2, 1.35, 0, .05)])), mat='metal', rough=0); return t
PROPS = dict(painter=painter, beret=beret, mugful=mugful, palette=palette, arm=arm, desklamp=desklamp, desklamp_lit=lambda: desklamp(True), **{f'pot{i}': (lambda c=c: pot(c)) for i, c in enumerate(WET + ['#FF7EB2'])}, **{f'brush{i}': (lambda c=c, w=w: brush(c, w)) for i, (c, w) in enumerate(zip(WET, ('sky', 'coral', 'violet', 'amber', 'orange', 'aqua')))}, **{f'splat{i}': (lambda c=c, i=i: splat(c, i + 3)) for i, c in enumerate(WET + ['#FF7EB2'])}, pencil=pencil, pencil2=lambda: pencil('#35B8AC'), pencil3=lambda: pencil('#FFC02E'))
