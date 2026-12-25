from toykit import *
def moose():
    """Sits on a stump and knits. Bones: head, hat, earL/R, armL/R (with the needles), eyes, smile, mouth."""
    t = Toy('moose'); B, F, D = '#AE7448', '#E2BC92', '#5E3A2A'
    t.lump('#A9764C', cyl((0, -.80, -.06), .50, .20, .05, ripple=(.03, 9)), rough=.02, k=.05, paint=[('#EFD3A2', [cyl((0, -.58, -.06), .43, .06, .02)], .02)]); t.lump('#F4FAFF', *[ell((.50 * math.cos(a), -.96, -.06 + .50 * math.sin(a)), (.20, .09, .16)) for a in np.arange(9) * .698], k=.08, rough=.01)
    t.lump(B, ell((0, -.20, -.02), (.43, .47, .38)), rough=.012, paint=[(F, [ell((0, -.26, .34), (.27, .34, .20))], .10)])
    for s in (1, -1): t.lump(B, tube(curve([(s * .22, -.50, .10, .17), (s * .27, -.52, .46, .135), (s * .28, -.72, .56, .105), (s * .28, -.84, .57, .10)])), k=.05, rough=.01); t.lump(D, cyl((s * .28, -.90, .59), .125, .085, .04), rough=.004)
    H = t.bone('head', (0, .18, .02)); t.lump(B, ell((0, .52, .08), (.30, .30, .27)), ell((0, .29, .32), (.265, .215, .30)), k=.12, bone=H, rough=.01, paint=[(F, [ell((0, .20, .52), (.40, .20, .30))], .14)])
    for s, b in ((1, 'earL'), (-1, 'earR')): t.bone(b, (s * .26, .60, .04), H); t.lump(B, ell((s * .42, .60, .02), (.17, .085, .055), (0, 0, s * -14)), bone=b, rough=.004, paint=[('pink', [ell((s * .42, .60, .07), (.11, .045, .04), (0, 0, s * -14))], .03)])
    for s in (1, -1):
        c, q = .84, []
        for x, y in ((.40, 1.22), (.58, 1.36), (.78, 1.36), (.96, 1.24), (1.06, 1.05)): q.append(cap((s * (.62 + (x - .62) * .35), .96 + (y - .96) * .35, .0), (s * x, y, .05), .062, .036))
        t.lump('#F2DDB4', cap((s * .15, .72, .02), (s * .42, .90, 0), .062, .062), ell((s * .66, .99, .0), (.27, .125, .055), (0, 0, s * 16)), *q, k=.07, bone=H, rough=.006, paint=[('#D9B27E', [ell((s * .5, .86, 0), (.40, .10, .2), (0, 0, s * 20))], .12)])
    t.bone('hat', (0, .80, .02), H); t.lump('#FFB52E', keep(ball((0, .74, .02), .285), .02) if False else ell((0, .84, .01), (.245, .20, .235)), bone='hat', rough=.012, paint=[('#FF7A3A', [box((0, y, 0), (1, .022, 1), .01) for y in (.84, .93, 1.01)], .02)]); t.lump('#FFF6E4', tor((0, .74, .02), .215, .062), bone='hat', rough=.016, freq=12); t.lump('#FFF6E4', ball((0, 1.09, 0), .095), bone='hat', rough=.03, freq=14)
    t.eye(.145, .53, .074, 1.25); t.smile(0, .175, .085, .035, .015, sing=.085); t.cheeks(.225, .40, .058, 'coral')
    for s in (1, -1): t.lump(D, ell((s * .10, .34, .605), (.036, .046, .03), (0, s * 14, 0)), bone=H, rough=0, solid=False)
    t.lump('#FF6B8E', tor((0, .07, .05), .27, .085, flat=1), bone='body', rough=.012, freq=9, paint=[('#FFD5DF', [box((0, .07, 0), (1, .02, 1), .01)], .03)])
    for s, b in ((1, 'armL'), (-1, 'armR')):
        t.bone(b, (s * .36, .02, .06)); t.lump(B, tube(curve([(s * .34, .00, .04, .13), (s * .50, -.20, .22, .11), (s * .34, -.20, .50, .095)])), k=.05, bone=b, rough=.008); t.lump(D, ell((s * .30, -.19, .55), (.105, .095, .10)), bone=b, rough=.003)
        t.lump('#FFE08A', cap((s * .40, -.06, .52), (s * -.17, -.30, .70), .024, .016), bone=b, mat='gloss', rough=0); t.lump('#FF5A5F', ball((s * .42, -.05, .515), .052), bone=b, mat='gloss', rough=0)
    return t
def wool(a='#5FF0C4', b='#FF8FD0'): t = Toy('wool'); r = np.random.RandomState(3); t.lump(a, ball((0, 0, 0), .37), *[tor((0, 0, 0), .39, .052, tuple(r.uniform(0, 180, 3))) for _ in range(15)], k=.006, rough=0, paint=[(b, [ball((.30, .25, .30), .30), ball((-.35, -.25, .20), .24)], .3)]); return t
def logcabin(lit=False):
    t = Toy('logcabin'); W = '#A8683E'; G = '#FFD27A' if lit else '#BFE4F2'; m = 'light' if lit else 'gloss'; Y = np.arange(6) * .165 - .90
    t.lump(W, *[cap((-.86, y, .55), (.86, y, .55), .088) for y in Y], *[cap((s * .74, y + .08, -.60), (s * .74, y + .08, .68), .088) for y in Y for s in (1, -1)], *[cap((-w, y, .52), (w, y, .52), .08) for w, y in ((.62, .10), (.44, .25), (.26, .40), (.10, .52))], k=.012, rough=.01, paint=[('#6E4028', [box((0, y + .083, 0), (2, .012, 2), .004) for y in Y], .03)])
    t.lump('#F7FBFF', box((-.52, .42, .02), (.74, .085, .84), .08, (0, 0, 40)), box((.52, .42, .02), (.74, .085, .84), .08, (0, 0, -40)), *[ell((s * (1.02 - .2 * j), -.02 + .17 * j, .84), (.15, .13, .10)) for j in range(5) for s in (1, -1)], k=.10, rough=.015); t.lump('#8D6A5E', box((.46, .72, -.1), (.13, .30, .13), .03), rough=.02); t.lump('#F7FBFF', ell((.46, 1.03, -.1), (.19, .09, .19)), rough=.01)
    t.lump('#C8452F', box((-.32, -.62, .64), (.19, .34, .04), .03), rough=.006); t.lump('#FFD27A', ball((-.20, -.62, .70), .03), rough=0, mat='gloss'); t.lump(G, box((.34, -.42, .64), (.21, .19, .02), .02), mat=m, rough=0); t.lump('#F7E6C8', box((.34, -.42, .665), (.21, .018, .02), .005), box((.34, -.42, .665), (.018, .19, .02), .005), *[box((.34, -.42 + s * .20, .66), (.25, .028, .035), .01) for s in (1, -1)], *[box((.34 + s * .22, -.42, .66), (.028, .22, .035), .01) for s in (1, -1)], k=0, rough=0); t.lump(G, ball((0, .28, .60), .11), mat=m, rough=0, k=0); return t
def snowfir(a='#1F6E62', b='#F6FBFF'):
    t = Toy('snowfir'); t.lump('#6E4632', cap((0, -1, 0), (0, -.6, 0), .10, .09), rough=.012); K = [(-.42, .60, .27), (-.10, .50, .25), (.20, .39, .23), (.48, .28, .21), (.74, .17, .20)]
    for i, (y, r, h) in enumerate(K): t.lump(a, lathe((0, y, 0), [(0, h), (r * .30, h * .45), (r * .72, -h * .35), (r, -h * .85), (r * .92, -h), (r * .4, -h * .70), (0, -h * .6)], .03, (0, i * 23, 0), (.05, 9)), rough=.01, paint=[(b, [ell((r * .62 * math.cos(q), y - h * .28, r * .62 * math.sin(q)), (r * .42, h * .46, r * .42)) for q in np.arange(5) * 1.257 + i] + [ell((0, y + h * .45, 0), (r * .5, h * .6, r * .5))], .10)])
    return t
PROPS = dict(moose=moose, wool=wool, wool2=lambda: wool('#FF9AD2', '#7FE8FF'), logcabin=logcabin, logcabin_lit=lambda: logcabin(True), snowfir=snowfir, snowfir2=lambda: snowfir('#2C5F7A', '#F6FBFF'))
