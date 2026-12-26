from toykit import *
def sheep():
    """Rolled up (head and legs at scale 0) it is a cloud."""
    t = Toy('sheep'); P = []; n = 30
    for i in range(n): y = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - y * y); a = i * 2.39996; P.append(ball((.56 * r * math.cos(a), .02 + .40 * y, -.08 + .66 * r * math.sin(a)), .235))
    t.lump('white', ell((0, .02, -.08), (.60, .46, .70)), *P, k=.05, rough=.006); H = t.bone('head', (0, .12, .46))
    for i, (x, z) in enumerate(((.30, .30), (-.30, .30), (.30, -.42), (-.30, -.42))): b = t.bone(f'leg{i}', (x, -.28, z)); t.lump('#E9A57E', cap((x, -.30, z), (x, -.88, z), .105, .095), bone=b); t.lump('cocoa', cap((x, -.90, z + .01), (x, -.92, z + .03), .105, .11), bone=b)
    t.lump('#FFCDB0', ell((0, .16, .72), (.31, .36, .28)), ell((0, -.02, .86), (.20, .15, .16)), k=.14, bone=H)
    for s, b in ((1, 'earL'), (-1, 'earR')): t.bone(b, (s * .27, .26, .66), H); t.lump('#FFCDB0', ell((s * .45, .20, .62), (.22, .10, .09), (0, 0, s * -22)), bone=b, paint=[('pink', [ell((s * .47, .19, .70), (.15, .055, .07), (0, 0, s * -22))], .03)])
    t.lump('white', *[ball((x, y, z), r) for x, y, z, r in ((0, .52, .66, .17), (.17, .47, .64, .14), (-.17, .47, .64, .14), (.07, .58, .54, .14), (-.08, .57, .56, .14))], k=.04, bone=H); t.eye(.135, .20, .062, 1.3); t.smile(0, -.05, .07, .03, .014); t.cheeks(.20, .06, .055, 'coral'); t.dot(0, .045, .04, 'hot', tall=.7); return t
def windmill(lit=False):
    t = Toy('windmill'); t.lump('cream', cone((0, -.32, 0), .46, .30, .68, .04), paint=[('sand', [box((0, -1.0, 0), (.6, .10, .6), .02)], .03)], rough=.012); t.lump('red', ell((0, .40, -.02), (.36, .34, .38)), keep(half((0, .34, 0), (0, -1, 0)), .04), k=.03); w = dict(mat='light' if lit else 'clay', rough=0, solid=False)
    t.lump('brown', box((0, -.80, .42), (.12, .20, .04), .04, (-7, 0, 0)), rough=0); [t.lump('yellow' if lit else 'sky', box((x, y, z), (.075, .095, .03), .03, (-7, 0, 0)), **w) for x, y, z in ((0, -.10, .355), (.17, -.45, .36))]; t.bone('sails', (0, .46, .42)); t.lump('cocoa', cap((0, .46, .30), (0, .46, .50), .07, .06), bone='sails')
    for i in range(4): a = i * 90; R = lambda x, y: tuple(np.array([0, .46, .46]) + rotm((0, 0, a)) @ np.array([x, y, 0])); t.lump('tan', cap(R(0, 0), R(0, .98), .028, .02), *[box(R(.10, .30 + .16 * j), (.10, .014, .014), .008, (0, 0, a)) for j in range(5)], k=.01, bone='sails', rough=0); t.lump('white', box(R(.115, .62), (.095, .34, .008), .008, (0, 0, a)), bone='sails', rough=0)
    return t
def roundtree():
    t = Toy('roundtree'); t.lump('brown', cap((0, -1, 0), (0, -.1, 0), .11, .08), rough=.012); t.lump('green', ball((0, .32, 0), .56), ball((-.34, .10, .12), .36), ball((.36, .06, .06), .36), ball((.08, .0, .34), .34), ball((.22, .56, .10), .34), k=.10, rough=.02, freq=6, paint=[('lime', [ball((-.10, .80, .10), .42), ball((.45, .35, .1), .18)], .30), ('leaf', [box((0, -.42, 0), (1, .25, 1))], .25)]); return t
def stem(t, top=(0, .25, 0), leaf=True, c='leaf'):
    t.lump(c, tube(curve([(.05, -1, 0, .045), (-.03, -.45, .02, .038), (*top, .036)])), *([pil((.16, -.52, .04), [(math.sin(a) * .22, math.cos(a) * .085) for a in np.linspace(0, 6.28, 16, endpoint=False)], .012, .02, (20, 0, 35)), pil((-.19, -.62, .04), [(math.sin(a) * .22, math.cos(a) * .085) for a in np.linspace(0, 6.28, 16, endpoint=False)], .012, .02, (20, 0, -38))] if leaf else []), k=.02, rough=0)
def daisy(petal='white', heart='yellow', n=11, r=.30, rim='blush'):
    t = Toy('daisy'); stem(t); R = rotm((-38, 0, 0)); at = lambda x, y, z: tuple(np.array([0, .33, .04]) + R @ np.array([x, y, z])); face_ = rotm((-38, 0, 0))
    t.lump(petal, *[ell(at(math.sin(a) * r, math.cos(a) * r, .02), (.088, .20, .035), face_ @ rotm((0, 0, -math.degrees(a)))) for a in np.arange(n) * 2 * math.pi / n], k=.015, rough=0, paint=[(rim, [ball(at(0, 0, 0), .19)], .08)]); t.lump(heart, ell(at(0, 0, .05), (.145, .145, .08), face_), rough=.012, freq=16); return t
def poppy(c='red', d='wine'):
    t = Toy('poppy'); stem(t, leaf=False); R = rotm((-30, 0, 0)); P = []
    for i in range(4): a = i * math.pi / 2 + .4; q = np.array([math.sin(a) * .20, math.cos(a) * .20, .10]); P.append(ell(tuple(np.array([0, .30, .02]) + R @ q), (.24, .24, .085), R @ rotm((0, 0, -math.degrees(a))) @ rotm((34, 0, 0))))
    t.lump(c, *P, k=.03, rough=.006, paint=[(d, [ball((0, .33, .10), .15)], .08)]); t.lump('bead', ell((0, .36, .13), (.085, .085, .07)), rough=.02, freq=20, mat='gloss'); return t
def bluebell(c='blue', tip='sky'):
    t = Toy('bluebell'); t.lump('leaf', tube(curve([(.05, -1, 0, .042), (-.03, -.3, .02, .036), (.03, .40, .02, .03), (.16, .58, .06, .024)])), k=.02, rough=0)
    for i, (x, y, q) in enumerate(((.24, .50, .9), (-.16, .28, 1), (.20, .08, 1.1), (-.15, -.14, 1.1))): t.lump('leaf', cap((x * .15, y + .16, .02), (x, y + .13, .05), .02), rough=0); t.lump(c, ball((x, y + .06 * q, .06), .085 * q), cone((x, y - .05 * q, .06), .15 * q, .08 * q, .09 * q, .03 * q), k=.03, rough=0, paint=[(tip, [box((x, y - .15 * q, .06), (.3, .07, .3))], .08)])
    return t
def tuft():
    t = Toy('tuft'); rnd = np.random.RandomState(5)
    for i in range(7): a = i * .9 + .3; r = .13 * (i > 0); q = rnd.uniform(.75, 1.15); d = np.array([math.cos(a), math.sin(a)]) * rnd.uniform(.18, .50); t.lump('green' if i % 3 else 'lime', tube(curve([(r * math.cos(a), -1, r * math.sin(a), .062), (r * math.cos(a) + d[0] * .35, -.25, r * math.sin(a) + d[1] * .35, .055), (r * math.cos(a) + d[0], -1 + 1.55 * q, r * math.sin(a) + d[1], .008)], 8)), rough=0, paint=[('leaf', [box((0, -1, 0), (1, .35, 1))], .5)])
    return t
def butterfly(c='orange', d='yellow'):
    t = Toy('butterfly'); t.lump('ink', cap((0, -.28, 0), (0, .30, 0), .055, .08), *[tube(curve([(s * .03, .34, .02, .018), (s * .10, .55, .05, .015), (s * .22, .66, .06, .03)])) for s in (1, -1)], k=.03, rough=0)
    for s, b in ((1, 'wingL'), (-1, 'wingR')): t.bone(b, (0, 0, 0)); t.lump(c, ell((s * .44, .28, 0), (.40, .32, .035), (0, 0, s * 28)), ell((s * .34, -.26, 0), (.28, .25, .035), (0, 0, s * -30)), k=.03, rough=0, bone=b, paint=[(d, [ball((s * .52, .32, 0), .15), ball((s * .38, -.28, 0), .11)], .04), ('white', [ball((s * .76, .52, 0), .06), ball((s * .82, .30, 0), .045)], .02)])
    return t
PROPS = dict(sheep=sheep, windmill=windmill, windmill_lit=lambda: windmill(True), roundtree=roundtree, daisy=daisy, poppy=poppy, bluebell=bluebell, tuft=tuft, butterfly=butterfly, buttercup=lambda: poppy('yellow', 'orange'), pinkdaisy=lambda: daisy('pink', 'lemon', 9, .28, 'hot'))
