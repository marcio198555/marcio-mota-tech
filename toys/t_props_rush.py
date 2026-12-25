from toykit import *
from t_sea import turtle
def racer():
    """The turtle with a rocket on the shell and racing goggles. Bone flame."""
    t = turtle(); X = (90, 0, 0); g = dict(mat='gloss', rough=0); t.lump('#F2404F', cyl((0, .52, -.22), .20, .42, .05, X), cone((0, .52, .36), .20, .03, .17, .03, X), k=.04, paint=[('white', [box((0, .52, z), (1, 1, .05), .01) for z in (.10, -.34)], .01)], **g); t.lump('#FFD02E', *[box((.27 * math.sin(a), .52 + .27 * math.cos(a), -.56), (.022, .13, .13), .02, (0, 0, -math.degrees(a))) for a in (0, 2.09, 4.19)], rough=0); t.lump('#5B607F', cone((0, .52, -.72), .21, .14, .08, .02, X), mat='metal', rough=0)
    t.lump('#3A2F66', tor((0, .40, .02), .30, .035, (90, 0, 0)), tor((0, .40, -.44), .30, .035, (90, 0, 0)), k=.01, rough=0); f = t.bone('flame', (0, .52, -.78)); t.lump('#35C8F5', cone((0, .52, -1.08), .02, .18, .32, .02, X), bone=f, mat='light', rough=0); t.lump('#EFFFFF', cone((0, .52, -.98), .02, .11, .22, .02, X), bone=f, mat='light', rough=0, solid=False)
    H = 'head'; t.lump('#3A2F66', tor((0, .115, .70), .335, .040, (14, 0, 0)), bone=H, rough=0); [t.lump('#FF8420', tor((s * .125, .165, 1.005), .098, .032, (72, 0, 0)), bone=H, rough=0) for s in (1, -1)]; [t.lump('#7FE4F8', ell((s * .125, .165, 1.0), (.085, .085, .04), (-18, 0, 0)), bone=H, mat='gloss', rough=0) for s in (1, -1)]; return t
def watch():
    """The stop watch, with a face, two legs and one hand (bone hand). Dots, no numbers."""
    t = Toy('watch'); X = (90, 0, 0); t.lump('#FFB81F', cyl((0, .02, 0), .66, .17, .09, X), rough=0, mat='gloss'); t.lump('#FFF8E6', cyl((0, .02, .15), .54, .035, .02, X), rough=0); t.lump('#5B607F', cyl((0, .76, 0), .10, .09, .02), rough=0, mat='metal'); t.lump('#F2404F', cyl((0, .90, 0), .17, .065, .03), *both(cyl((.50, .58, 0), .085, .06, .02, (0, 0, -42))), k=0, rough=0, mat='gloss')
    [t.lump('#F2404F' if i % 3 == 0 else '#5A3CC8', ball((.44 * math.sin(i * .5236), .02 + .44 * math.cos(i * .5236), .19), .040 if i % 3 == 0 else .024), rough=0, solid=False) for i in range(12)]
    t.eye(.17, .06, .070, 1.3, bone='body'); t.smile(0, -.16, .10, .045, .017, 'body', sing=.11); t.cheeks(.29, -.08, .055, 'coral', 'body'); h = t.bone('hand', (0, .02, .22)); t.lump('#F2404F', cap((0, -.06, .235), (0, .37, .235), .020, .012), ball((0, .02, .24), .038), k=.01, bone=h, rough=0, solid=False)
    for s, b in ((1, 'legL'), (-1, 'legR')): t.bone(b, (s * .24, -.56, 0)); t.lump('#5B607F', cap((s * .24, -.58, 0), (s * .26, -.86, .02), .055), bone=b, rough=0); t.lump('#F2404F', ell((s * .28, -.93, .08), (.15, .08, .22)), bone=b, rough=0)
    for s, b in ((1, 'armL'), (-1, 'armR')): t.bone(b, (s * .62, -.02, 0)); t.lump('#5B607F', cap((s * .62, -.02, 0), (s * .86, -.20, .06), .045), bone=b, rough=0); t.lump('white', ball((s * .90, -.23, .07), .095), bone=b, rough=0)
    return t
def bolt(c='#FFD02E', d='#FF9A1F'): P = [(.18, 1.0), (-.50, .02), (-.06, .06), (-.30, -1.0), (.52, .20), (.08, .17), (.42, .92)]; t = Toy('bolt'); t.lump(c, pil((0, 0, 0), P, .10, .12), rough=0, k=.02, mat='gloss', paint=[(d, [box((.0, -.75, 0), (1, .42, 1))], .5)]); return t
def raceflag():
    t = Toy('raceflag'); t.lump('#5B607F', cap((-.52, -1, 0), (-.52, .98, 0), .035), ball((-.52, 1.02, 0), .06), k=0, rough=0, mat='metal'); w = lambda x: .07 * math.sin((x + .5) * 6.0); C = [box((x, .56 + .02 * math.sin(x * 5) + y, 0), (.098, .10, .3), .004) for i, x in enumerate(np.arange(5) * .2 - .40) for j, y in enumerate((-.30, -.10, .10, .30)) if (i + j) % 2]
    t.lump('white', tube(curve([(x, .56 + .02 * math.sin(x * 5), w(x), .03) for x in np.linspace(-.50, .50, 9)], 5), .0), *[tube(curve([(x, .56 + .02 * math.sin(x * 5) + dy, w(x), .035) for x in np.linspace(-.50, .50, 9)], 5), .0) for dy in np.linspace(-.40, .40, 15)], k=.03, rough=0, paint=[('#2A1F63', C, .008)]); return t
PROPS = dict(racer=racer, watch=watch, bolt=bolt, bolt2=lambda: bolt('#FF9D2E', '#F2404F'), bolt3=lambda: bolt('#7FE8FF', '#4FA8FF'), raceflag=raceflag)
