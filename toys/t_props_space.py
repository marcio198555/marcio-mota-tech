from toykit import *
def _holes(n, seed, r0, r1, keepout=(), first=()):
    rnd = np.random.RandomState(seed); H = [(np.array(d, float), r) for d, r in first]; n += len(H); tries = 0
    while len(H) < n and tries < 4000:
        tries += 1; d = rnd.normal(size=3); d /= np.linalg.norm(d); r = rnd.uniform(r0, r1) ** 1.0
        if all(np.linalg.norm(d - h) > r + q + .035 for h, q in H) and all(np.linalg.norm(d - np.array(k)) > r + q for k, q in keepout): H.append((d, r))
    return H
def cheese(bite=False, stand=(), first=()):
    """A moon of Emmental. stand: places (direction, radius) without holes."""
    t = Toy('cheese'); H = _holes(46, 7, .075, .20, stand, first); C = [cut(ball(tuple(d * (1 + r * .28)), r), .025) for d, r in H]; P = [('#E8921C', [ball(tuple(d * (1 + r * .28)), r * 1.03) for d, r in H], .02)]
    if bite: B = [ball(tuple(np.array(q)), r) for q, r in bite]; C += [cut(b, .012) for b in B]; P.append(('#FFE68A', [ball(tuple(np.array(q)), r * 1.05) for q, r in bite], .015))
    t.lump('#FFC934', ball((0, 0, 0), 1.0), *C, k=.02, rough=.006, freq=3, paint=P); return t
def chunk(seed=1):
    t = Toy('chunk'); rnd = np.random.RandomState(seed); t.lump('#FFC934', box((0, 0, 0), (.62, .46, .54), .16, tuple(rnd.uniform(-20, 20, 3))), *[cut(ball(tuple(rnd.uniform(-1, 1, 3) * np.array([.62, .5, .56])), rnd.uniform(.14, .27)), .03) for _ in range(9)], k=.03, rough=.02, paint=[('#EFA022', [ball((0, 0, 0), .46)], .1)]); return t
def wedge(): t = Toy('wedge'); t.lump('#FFD04A', ext((0, 0, 0), [(-.9, -.35), (.9, -.45), (.9, .45), (-.9, .05)], .34, .05), cut(ball((.35, .42, .1), .20), .02), cut(ball((-.2, -.02, .36), .17), .02), cut(ball((.62, -.1, .38), .20), .02), cut(ball((.9, .1, -.2), .22), .02), k=.02, rough=.01, paint=[('#EFA022', [ball((.35, .42, .1), .21), ball((-.2, -.02, .36), .18), ball((.62, -.1, .38), .21), ball((.9, .1, -.2), .23)], .02)]); return t
def mouse():
    """Astronaut, very small, very hungry."""
    t = Toy('mouse'); F = '#CFC8E2'; H = t.bone('head', (0, -.10, 0)); t.lump(F, ell((0, .28, 0), (.46, .42, .42)), ell((0, .14, .36), (.20, .16, .22)), k=.14, bone=H, rough=.006); t.lump('#FFFFFF', ell((0, .06, .46), (.13, .08, .10)), bone=H, rough=0)
    for s, b in ((1, 'earL'), (-1, 'earR')): t.bone(b, (s * .30, .52, -.04), H); t.lump(F, ell((s * .44, .72, -.06), (.27, .27, .075), (0, s * 10, 0)), bone=b, rough=0, paint=[('pink', [ell((s * .44, .72, .02), (.18, .18, .08))], .03)])
    t.lump('hot', ball((0, .20, .585), .055), bone=H, mat='gloss', rough=0); t.eye(.19, .34, .075, 1.25); t.smile(0, .055, .07, .028, .013, sing=.085); t.cheeks(.33, .16, .06, 'coral'); [t.lump('#8D84A8', cap((s * .16, .14 + .04 * k, .50), (s * .42, .13 + .10 * k, .46), .009, .005), bone=H, rough=0) for s in (1, -1) for k in (0, 1)]
    t.lump('#FFFFFF', ell((0, -.50, 0), (.37, .38, .33)), k=.06, rough=.004, paint=[('#FF7A4A', [box((0, -.60, 0), (1, .045, 1))], .01)]); t.lump('#4FC3E8', tor((0, -.16, 0), .30, .065), rough=0, mat='gloss'); t.lump('#4FC3E8', box((0, -.42, .30), (.13, .09, .05), .03), rough=0); [t.lump(c, ball((x, -.42, .36), .026), rough=0, mat='light') for x, c in ((-.06, 'red'), (0, 'yellow'), (.06, 'green'))]; t.lump('#DADFF2', box((0, -.44, -.36), (.24, .24, .11), .06), rough=0)
    for s, b in ((1, 'armL'), (-1, 'armR')): t.bone(b, (s * .30, -.32, .04)); t.lump('#FFFFFF', cap((s * .30, -.32, .04), (s * .52, -.48, .16), .105, .095), bone=b, rough=0); t.lump('#FF7A4A', ball((s * .56, -.51, .19), .098), bone=b, rough=0)
    t.lump('#FFFFFF', *both(cap((.17, -.74, .02), (.18, -.88, .06), .13, .13)), k=.03, rough=0); t.lump('#FF7A4A', *both(ell((.19, -.93, .12), (.15, .075, .21))), k=.02, rough=0); t.bone('tail', (0, -.70, -.28)); t.lump('pink', tube(curve([(0, -.70, -.28, .04), (.16, -.78, -.52, .035), (.42, -.62, -.60, .028), (.56, -.36, -.56, .018)])), bone='tail', rough=0); return t
def ringed():
    t = Toy('ringed'); t.lump('#FF8FB8', ball((0, 0, 0), .66), rough=.004, paint=[(c, [box((0, y, 0), (1, h, 1), .01, (0, 0, 14))], .05) for y, h, c in ((.38, .07, '#FFC2D8'), (.10, .05, '#F2689E'), (-.16, .09, '#FFB4CF'), (-.44, .05, '#F2689E'))]); t.lump('#FFE0A0', tor((0, 0, 0), 1.16, .19, (16, 0, 14), 6), rough=0, paint=[('#F5B45E', [tor((0, 0, 0), 1.14, .045, (16, 0, 14))], .03)]); return t
def globe(): t = Toy('globe'); t.lump('#3FA0F2', ball((0, 0, 0), .9), rough=.003, paint=[('#5FD08A', [ell(p, r) for p, r in (((-.35, .35, .75), (.34, .28, .3)), ((-.15, -.30, .82), (.22, .34, .3)), ((.55, .15, .68), (.30, .42, .3)), ((.2, .78, .4), (.3, .16, .3)))], .04), ('#FFFFFF', [ell((0, .92, 0), (.45, .10, .45)), ell((.1, -.1, .9), (.42, .05, .2)), ell((-.5, .05, .75), (.25, .045, .2))], .05)]); return t
PROPS = dict(chunk=chunk, chunk2=lambda: chunk(5), chunk3=lambda: chunk(9), wedge=wedge, mouse=mouse, ringed=ringed, globe=globe, cheese=cheese)
