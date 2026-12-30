from toykit import *
def crab():
    t = Toy('crab'); H = t.bone('head', (0, -.5, 0))
    t.lump('orange', ell((0, -.42, 0), (.66, .42, .46)), k=.1, bone=H, paint=[('red', [ell((0, -.02, -.1), (.5, .16, .5))], .12)])
    t.lump('orange', both(cap((.24, -.16, .16), (.28, .24, .20), .065)), k=.05, bone=H)
    for s, b in ((1, 'eyeL'), (-1, 'eyeR')): t.bone(b, (s * .28, .32, .24), H); t.lump('white', ball((s * .28, .32, .22), .175), bone=b, mat='gloss', rough=0); t.lump('bead', ell((s * .265, .315, .345), (.095, .12, .05)), bone=b, mat='gloss', rough=0, solid=False, paint=[('gold', [ell((s * .265, .23, .37), (.08, .075, .07))], .07)]); t.lump('white', ball((s * .265 - .035, .37, .39), .036), ball((s * .265 + .035, .28, .39), .016), k=0, bone=b, mat='light', rough=0, solid=False); t.lump('rust', ell((s * .28, .32, .22), (.195, .195, .195)), keep(half((s * .28, .385, .3), (s * -.30, -1, 0)), .012), k=0, bone=b, rough=.002, solid=False)
    t.line([(-.13, -.44), (-.06, -.40), (0, -.425), (.07, -.395), (.14, -.42)], .018, bone=t.bone('smile', (0, -.42, .5), H)); t.mouth(0, -.40, .105, .095); t.cheeks(.38, -.36, .085, 'red')
    for s, b in ((1, 'armL'), (-1, 'armR')):
        t.bone(b, (s * .56, -.40, .08)); t.lump('red', tube(curve([(s * .54, -.42, .10, .075), (s * .82, -.30, .16, .075), (s * .90, -.06, .18, .08)])), bone=b); g = 1.32 if s > 0 else .92; t.lump('red', ell((s * .92, .13 + .05 * g, .18), (.22 * g, .27 * g, .13 * g), (0, 0, s * -14)), cut(box((s * .92, .15 + .25 * g, .18), (.045 * g, .19 * g, .3), .03, (0, 0, s * -8)), .05), k=.03, bone=b, paint=[('coral', [ball((s * .86, .16, .30), .07)], .06)])
    t.lump('rust', *[tube(curve([(s * (.42 - .1 * i), -.70, .14 - .20 * i, .055), (s * (.72 - .06 * i), -.72, .20 - .28 * i, .05), (s * (.84 - .04 * i), -.95, .24 - .32 * i, .035)])) for s in (1, -1) for i in range(3)], k=.02, rough=.002); return t
def turtle():
    t = Toy('turtle'); H = t.bone('head', (0, -.42, .42))
    t.lump('lime', ell((0, -.10, .72), (.36, .34, .33)), tube(curve([(0, -.50, .34, .20), (0, -.34, .56, .20), (0, -.16, .66, .22)])), k=.12, bone=H); t.eye(.17, -.02, .084, lid=.26, mood=12); t.brow(.18, .155, .07, 16, .020, 'green', .35); t.smile(0, -.21, .11, .045, .016); t.cheeks(.28, -.13, .07, 'coral')
    hexs = [(0, .60, -.08, .30), (0, .18, -.62, .26), (.44, .30, -.30, .24), (-.44, .30, -.30, .24), (.46, .26, .14, .22), (-.46, .26, .14, .22), (0, .36, .36, .22)]
    t.lump('leaf', ell((0, -.46, -.10), (.74, .82, .74)), keep(half((0, -.52, 0), (0, -1, 0)), .08), k=.05, paint=[('green', [ball((x, y, z), r) for x, y, z, r in hexs], .05)]); t.lump('green', tor((0, -.53, -.10), .68, .10), k=.02); t.lump('lemon', ell((0, -.62, -.08), (.60, .20, .60)))
    for i, (x, z) in enumerate(((.48, .34), (-.48, .34), (.48, -.52), (-.48, -.52))): t.bone(f'leg{i}', (x * .8, -.6, z)); t.lump('lime', cap((x * .8, -.62, z * .9), (x * 1.18, -.88, z * 1.12), .15, .13), k=.04, bone=f'leg{i}')
    t.lump('lime', cone((0, -.66, -.86), .09, .015, .12, .01, (-104, 0, 0)), rough=0); return t
def star5(r=1, q=.45, n=5): return [(math.sin(i * math.pi / n) * (r if i % 2 == 0 else r * q), math.cos(i * math.pi / n) * (r if i % 2 == 0 else r * q)) for i in range(2 * n)]
def starfish():
    t = Toy('starfish'); t.lump('coral', *[cap((0, 0, 0), (.82 * math.sin(a), .82 * math.cos(a), 0), .30, .13) for a in [i * 2 * math.pi / 5 for i in range(5)]], k=.22, paint=[('amber', [ball((q * math.sin(a), q * math.cos(a), .30), .07) for a in [i * 2 * math.pi / 5 for i in range(5)] for q in (.25, .5, .72)], .02)]); return t
def leaf_pts(w=.30, n=9, tooth=.07):
    R = []
    for i in range(n * 2 + 1): u = i / (n * 2); y = -1 + 2 * u; b = w * math.sin(math.pi * min(1, u * .92 + .05)) ** .8; R.append((b + (tooth if i % 2 else -tooth * .3) * math.sin(math.pi * u), y + (.03 if i % 2 else 0)))
    return R + [(-x, y) for x, y in reversed(R)]
def frond():
    t = Toy('frond'); t.lump('green', pil((0, 0, 0), leaf_pts(), .13, .22), rough=.004, paint=[('leaf', [box((0, 0, .2), (.022, .95, .4), .01)], .03)]); return t
def trunk():
    t = Toy('trunk'); P = curve([(-.35, -1, 0, .17), (-.18, -.45, 0, .14), (0, .15, 0, .125), (.30, .85, 0, .11)], 6); t.lump('tan', tube(P, .02), *[ball((x, y, z), r * 1.14, k=.035) for x, y, z, r in P[::2]], k=.03, rough=.01); t.lump('brown', *[ball(p, .125) for p in ((.36, .84, .12), (.20, .80, .12), (.30, .82, -.10))], k=.01); return t
def shell():
    t = Toy('shell'); t.lump('blush', *[cap((0, -.62, 0), (.82 * math.sin(a), -.62 + 1.25 * math.cos(a), .02), .07, .17) for a in np.radians(np.linspace(-56, 56, 7))], k=.07, paint=[('pink', [box((0, -.1, 0), (1, .05, 1), .02), box((0, .30, 0), (1, .05, 1), .02)], .10)]); t.lump('pink', box((0, -.70, 0), (.26, .11, .12), .06)); return t
def cloud():
    t = Toy('cloud'); t.lump('white', ell((0, -.1, 0), (.95, .30, .42)), ball((-.42, .10, .05), .34), ball((.05, .26, .02), .44), ball((.50, .06, .05), .32), k=.16, rough=.01); return t
TOYS = dict(crab=crab, turtle=turtle); PROPS = dict(starfish=starfish, frond=frond, trunk=trunk, shell=shell, cloud=cloud)
