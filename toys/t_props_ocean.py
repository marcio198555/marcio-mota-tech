from toykit import *
from t_things import sailboat
def duck():
    """The biggest rubber duck of the seven seas: very calm above the water, very busy below."""
    t = Toy('duck'); Y, O_ = '#FFD21F', '#FF8420'; H = t.bone('head', (0, .12, .16)); g = dict(mat='gloss', rough=0)
    t.lump(Y, ell((0, -.36, -.10), (.60, .44, .80)), ell((0, -.18, .16), (.44, .40, .42)), tube(curve([(0, -.22, -.62, .26), (0, .0, -.90, .15), (0, .16, -1.04, .05)])), k=.16, **g); t.lump(Y, ell((0, .42, .22), (.46, .43, .43)), k=.05, bone=H, **g)
    t.lump(O_, ell((0, .335, .66), (.235, .060, .20), (-9, 0, 0)), ell((0, .355, .56), (.18, .09, .14)), k=.05, bone=H, **g); t.lump('#F26A12', ell((0, .27, .62), (.18, .045, .16), (10, 0, 0)), bone=t.bone('jaw', (0, .29, .48), H), **g); t.eye(.20, .52, .088, 1.25); t.cheeks(.33, .36, .06, 'coral')
    for s, b in ((1, 'wingL'), (-1, 'wingR')): t.bone(b, (s * .52, -.14, .14)); t.lump('#FFC210', ell((s * .60, -.26, -.16), (.10, .24, .40), (18, 0, 0)), ell((s * .60, -.16, -.46), (.07, .12, .20), (34, 0, 0)), k=.08, bone=b, **g)
    t.lump('white', cyl((0, .86, .16), .27, .085, .05, (-8, 0, 4)), ell((0, .95, .15), (.33, .09, .33), (-8, 0, 4)), k=.04, bone=H, rough=.004, paint=[('#2B5FC8', [cyl((0, .805, .165), .5, .045, 0, (-8, 0, 4))], .01)]); t.lump('gold', ball((0, .885, .435), .055), bone=H, mat='metal', rough=0)
    for s, b in ((1, 'legL'), (-1, 'legR')): t.bone(b, (s * .28, -.72, -.05)); t.lump(O_, cap((s * .28, -.72, -.05), (s * .28, -1.08, -.02), .07, .06), *[cap((s * .28, -1.10, -.02), (s * .28 + .17 * a, -1.16, .36), .055, .05) for a in (-1, 0, 1)], ell((s * .28, -1.13, .18), (.13, .035, .20)), k=.05, bone=b, **g)
    return t
def boat():
    t = sailboat(); t.lumps = [l for l in t.lumps if l['color'] not in ('sky', 'aqua', 'ice', 'blue')]; return t
def gull():
    t = Toy('gull'); t.lump('white', ell((0, 0, 0), (.16, .15, .40)), ball((0, .09, .34), .145), k=.10, rough=0); t.lump('orange', cone((0, .06, .52), .05, .01, .09, .01, (90, 0, 0)), rough=0); t.eye(.07, .13, .028, bone='body')
    for s, b in ((1, 'wingL'), (-1, 'wingR')): t.bone(b, (s * .10, .06, .04)); t.lump('white', tube(curve([(s * .08, .06, .06, .09), (s * .50, .22, .02, .085), (s * .98, .08, -.10, .03)])), k=.03, bone=b, rough=0, paint=[('#6E7FA8', [ball((s * 1.0, .1, -.1), .26)], .08)])
    return t
def buoy(lit=False):
    t = Toy('buoy'); t.lump('red', cyl((0, -.72, 0), .62, .20, .10), cone((0, -.05, 0), .40, .20, .50, .04), k=.06, mat='gloss', rough=0, paint=[('white', [box((0, -.02, 0), (1, .17, 1), .01)], .012)]); t.lump('#38476E', tor((0, .46, 0), .22, .035), *[cap((.21 * math.cos(a), .46, .21 * math.sin(a)), (.13 * math.cos(a), .92, .13 * math.sin(a)), .025) for a in np.arange(4) * 1.571 + .5], cyl((0, .94, 0), .17, .04, .02), k=.01, rough=0); t.lump('#FFE27A' if lit else '#FFB02E', ball((0, .68, 0), .145), mat='light' if lit else 'gloss', rough=0); return t
PROPS = dict(duck=duck, boat=boat, gull=gull, buoy=buoy, buoy_lit=lambda: buoy(True))
