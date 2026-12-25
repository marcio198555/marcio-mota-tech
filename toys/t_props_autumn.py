from toykit import *
MAPLE = [(0, 1.0), (.13, .62), (.34, .74), (.30, .42), (.72, .52), (.64, .30), (.92, .16), (.52, -.06), (.62, -.30), (.24, -.22), (.10, -.36), (-.10, -.36), (-.24, -.22), (-.62, -.30), (-.52, -.06), (-.92, .16), (-.64, .30), (-.72, .52), (-.30, .42), (-.34, .74), (-.13, .62)]
def maple(c='#F26A2B', d='#FFB23A'): t = Toy('maple'); t.lump(c, pil((0, 0, 0), MAPLE, .025, .07), rough=0, k=.01, paint=[(d, [ball((0, .10, 0), .30), *[cap((0, -.2, 0), (x, y, 0), .03) for x, y in ((0, .8), (.55, .38), (-.55, .38), (.42, -.12), (-.42, -.12))]], .14)]); t.lump('#A8552E', cap((0, -.30, 0), (.05, -.85, 0), .030, .022), rough=0); return t
def spikes(t, bone, c, n, r, p0, keep_, lo=.20, k=.02, q=(1, 1, 1)):
    P = []
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; s = math.sqrt(1 - y * y); a = i * 2.39996; d = np.array([s * math.cos(a), y, s * math.sin(a)])
        if not keep_(d): continue
        b = np.array(p0) + d * r * np.array(q); P.append(cap(tuple(b), tuple(b + d * lo), .068, .012))
    t.lump(c, *P, k=k, bone=bone, rough=0, paint=[('#F3D3A4', [box((0, 0, 0), (0, 0, 0))], .01)] if False else ()); return P
def hedgehog():
    t = Toy('hedgehog'); F, B = '#FFE0B8', '#8A5638'; t.lump(B, ell((0, -.18, -.16), (.66, .66, .56)), rough=.01); spikes(t, 'body', B, 190, .56, (0, -.18, -.18), lambda d: d[2] < .42 and d[1] > -.80, .20, q=(1.10, 1.12, .94))
    H = t.bone('head', (0, -.25, .20)); t.lump(F, ell((0, -.16, .26), (.50, .46, .34)), ell((0, -.24, .56), (.19, .16, .22)), k=.16, bone=H, rough=.004); t.lump(F, ell((0, -.62, .22), (.42, .32, .30)), rough=.004); t.lump('bead', ball((0, -.17, .80), .078), bone=H, mat='gloss', rough=0); t.eye(.21, -.04, .076, 1.25); t.smile(0, -.36, .09, .035, .015, sing=.10); t.cheeks(.35, -.20, .068, 'coral')
    for s, b in ((1, 'earL'), (-1, 'earR')): t.bone(b, (s * .36, .20, .12), H); t.lump('#D9A272', ell((s * .39, .26, .14), (.125, .135, .06)), bone=b, rough=0, paint=[('pink', [ell((s * .39, .25, .19), (.07, .08, .05))], .02)])
    for s, b in ((1, 'armL'), (-1, 'armR')): t.bone(b, (s * .36, -.48, .30)); t.lump(F, cap((s * .36, -.48, .30), (s * .50, -.58, .48), .085, .075), bone=b, rough=0)
    t.lump('#D9A272', *both(ell((.22, -.92, .24), (.15, .085, .21))), k=.03, rough=0); return t
def hogball(): t = Toy('hogball'); t.lump('#8A5638', ball((0, 0, 0), .62), rough=.01); spikes(t, 'body', '#8A5638', 230, .56, (0, 0, 0), lambda d: True, .24); t.lump('#FFE0B8', *[cap(tuple(np.array(d) * .60), tuple(np.array(d) * .78), .05, .02) for d in ((0, .1, 1), (.3, -.9, .3))], k=0, rough=0); return t
def autumntree(a='#F27A2A', b='#FFB53C', d='#C94A26'):
    t = Toy('autumntree'); t.lump('#7D4E36', tube(curve([(.04, -1, 0, .13), (-.03, -.5, 0, .10), (0, 0, 0, .07)])), cap((0, -.35, 0), (.30, .05, .05), .05, .03), cap((-.02, -.40, 0), (-.30, 0, .02), .05, .03), k=.04, rough=.015); t.lump(a, ball((0, .36, 0), .54), ball((-.38, .14, .10), .34), ball((.40, .10, .06), .35), ball((.06, .06, .34), .33), ball((.22, .62, .08), .33), ball((-.24, .66, .02), .30), k=.09, rough=.045, freq=8, paint=[(b, [ball((-.12, .86, .14), .40), ball((.46, .36, .16), .17), ball((-.5, .3, .28), .15)], .28), (d, [box((0, -.42, 0), (1, .24, 1))], .25)]); return t
def kuerbis(lit=False):
    t = Toy('kuerbis'); P = [ell((.44 * math.cos(a), -.30, .44 * math.sin(a)), (.40, .58, .40)) for a in np.arange(9) * .698]; t.lump('#FF8A24', *P, ell((0, -.30, 0), (.55, .52, .55)), k=.035, rough=.006, paint=[('#E0651A', [ell((0, -.30, 0), (.72, 1, .72))], .06)]); t.lump('#5E8F3E', tube(curve([(0, .16, 0, .11), (.03, .36, .02, .075), (.14, .50, .05, .06)])), k=.03, rough=.01)
    if lit: t.lump('#FFD24A', *[ell((s * .25, -.14, .80), (.095, .12, .06)) for s in (1, -1)], tube(curve([(-.34, -.42, .74, .045), (-.16, -.56, .82, .055), (.0, -.60, .85, .06), (.16, -.56, .82, .055), (.34, -.42, .74, .045)])), k=0, rough=0, mat='light', solid=False)
    return t
def apfel(): t = Toy('apfel'); t.lump('#E8323C', ell((0, 0, 0), (.62, .56, .62)), cut(ball((0, .62, 0), .18), .12), k=.08, rough=0, mat='gloss', paint=[('#FFB23A', [ball((.45, .2, .4), .22)], .2)]); t.lump('#7D4E36', cap((0, .36, 0), (.05, .66, 0), .035), rough=0); t.lump('#5FB04A', pil((.20, .62, 0), [(-.18, 0), (0, .09), (.20, 0), (0, -.09)], .01, .04, (0, 0, 20)), rough=0); return t
def picket(): t = Toy('picket'); t.lump('#F2E2CC', *[box((x, -.25, 0), (.085, .75, .035), .03) for x in (-.8, -.4, 0, .4, .8)], *[cone((x, .56, 0), .085, .02, .07, .02) for x in (-.8, -.4, 0, .4, .8)], box((0, .10, -.05), (1.0, .055, .025), .015), box((0, -.50, -.05), (1.0, .055, .025), .015), k=.015, rough=.006); return t
PROPS = dict(maple=maple, maple2=lambda: maple('#E23B2E', '#FF7A3A'), maple3=lambda: maple('#FFC02E', '#FFE27A'), hedgehog=hedgehog, hogball=hogball, atree=autumntree, atree2=lambda: autumntree('#E8482C', '#FF8A3A', '#A82E22'), atree3=lambda: autumntree('#FFB62E', '#FFE06A', '#E08A1E'), kuerbis=kuerbis, kuerbis_lit=lambda: kuerbis(True), apfel=apfel, picket=picket)
