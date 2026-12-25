from toykit import *
FUR, FACE_ = '#EBA057', '#FFDCA8'
def camel():
    """Side view, the face turned to the player. Up to y = .1 in the sand it is two dunes."""
    t = Toy('camel'); t.lump(FUR, ell((.04, -.20, 0), (.76, .34, .36)), ell((-.30, .24, 0), (.27, .38, .28)), ell((.40, .24, 0), (.27, .38, .28)), ell((-.62, -.14, .04), (.24, .26, .26)), k=.13, rough=.006)
    for i, (x, z) in enumerate(((-.46, .20), (-.46, -.20), (.52, .20), (.52, -.20))): b = t.bone(f'leg{i}', (x, -.32, z)); t.lump(FUR, cap((x, -.34, z), (x, -.66, z), .125, .085), ell((x, -.66, z + .01), (.10, .09, .10)), cap((x, -.66, z), (x, -.92, z), .070, .075), k=.04, bone=b); t.lump('#A8673C', ell((x - .02, -.95, z + .02), (.13, .065, .13)), bone=b)
    n = t.bone('neck', (-.64, -.10, .06)); H = t.bone('head', (-.90, .60, .16), 'neck'); t.lump(FUR, tube(curve([(-.58, -.18, .04, .21), (-.86, -.04, .08, .165), (-.94, .28, .10, .135), (-.90, .60, .14, .135)])), k=.05, bone=n)
    t.lump(FUR, ell((-.90, .74, .22), (.225, .235, .25)), ell((-.90, .64, .40), (.17, .14, .18)), k=.10, bone=H, paint=[(FACE_, [ell((-.90, .58, .56), (.20, .15, .16))], .06)])
    for s, b in ((1, 'earL'), (-1, 'earR')): t.bone(b, (-.90 + s * .19, .86, .14), H); t.lump(FUR, ell((-.90 + s * .27, .92, .12), (.105, .065, .05), (0, 0, s * 34)), bone=b, paint=[('pink', [ell((-.90 + s * .28, .92, .17), (.07, .035, .03), (0, 0, s * 34))], .02)])
    t.lump('#8A4B2E', *[ball((-.90 + x, y, z), q) for x, y, z, q in ((0, .98, .22, .10), (-.09, .95, .20, .085), (.09, .95, .20, .085), (.02, 1.05, .16, .07))], k=.04, bone=H, rough=.02); t.lump('#8A4B2E', *[ball((x, .60, 0), .095) for x in (-.30, .40)], k=.03, rough=.02, solid=False, bone=t.bone('tufts', (.05, .45, 0)))
    for s, nm in ((1, 'eyeL'), (-1, 'eyeR')): t.eye(-.90 + s * .115, .775, .054, 1.35, bone=H, name=nm)
    t.smile(-.90, .565, .075, .030, .013, bone=H, sing=.075); [t.dot(-.90 + s * .045, .665, .017, '#A8673C', H) for s in (1, -1)]; [t.dot(-.90 + s * .165, .645, .042, 'coral', H, flat=.25) for s in (1, -1)]
    t.bone('tail', (.80, -.10, 0)); t.lump(FUR, tube(curve([(.78, -.10, 0, .05), (.92, -.24, .02, .04), (.90, -.48, .03, .035)])), bone='tail'); t.lump('#8A4B2E', ell((.90, -.54, .03), (.06, .10, .06)), bone='tail'); return t
def saguaro():
    t = Toy('saguaro'); rib = lambda p, R, h, k=.05: cyl(p, R, h, R * .85, ripple=(0, 0), k=k); G = '#3FA66B'; P = curve([(0, -1, 0, .20), (.02, .2, 0, .215), (0, .82, 0, .19)], 6); A1 = curve([(.10, -.18, 0, .12), (.46, -.16, .02, .13), (.56, .14, .03, .135), (.55, .46, .03, .12)]); A2 = curve([(-.10, .08, 0, .11), (-.42, .10, .02, .115), (-.50, .36, .03, .115), (-.49, .58, .03, .10)])
    rings = lambda C, n: [('#8FDB8C', [cap((C[i][0] + C[i][3] * 1.02 * math.sin(a), C[i][1], C[i][2] + C[i][3] * 1.02 * math.cos(a)), (C[i + 1][0] + C[i + 1][3] * 1.02 * math.sin(a), C[i + 1][1], C[i + 1][2] + C[i + 1][3] * 1.02 * math.cos(a)), .012) for i in range(len(C) - 1) for a in np.arange(n) * 2 * math.pi / n], .02)]
    t.lump(G, tube(P), k=.05, rough=.004, paint=rings(P, 9)); t.lump(G, tube(A1), rough=.004, paint=rings(A1[6:], 7)); t.lump(G, tube(A2), rough=.004, paint=rings(A2[6:], 7))
    for x, y, z, c in ((0, 1.03, .02, 'hot'), (.55, .60, .03, 'yellow'), (-.49, .70, .03, 'hot')): t.lump(c, *[ell((x + .055 * math.cos(a), y, z + .055 * math.sin(a)), (.06, .045, .06)) for a in np.arange(5) * 1.257], k=.015, rough=0)
    return t
def arch():
    t = Toy('arch'); P = curve([(-1.02, -1.62, 0, .34), (-.98, -.6, 0, .27), (-.99, .42, 0, .24), (-.68, 1.10, 0, .25), (-.05, 1.30, 0, .18), (.60, 1.16, 0, .23), (1.0, .50, 0, .26), (1.0, -.6, 0, .25), (1.06, -1.62, 0, .36)], 9)
    t.lump('#C4593F', tube(P, .03), *[ball((x + dx, y, .05), r) for x, dx, y, r in ((-1.05, 0, -.1, .30), (1.08, 0, .05, .31), (-.84, -.12, 1.10, .28), (.86, .12, 1.06, .28), (.1, 0, 1.40, .17))], k=.12, rough=.035, freq=3.4, paint=[(c, [box((0, y, 0), (1.7, h, 1), .02, (0, 0, a))], .05) for y, h, a, c in ((1.28, .07, 2, '#EC9560'), (.92, .05, -3, '#9E4038'), (.55, .08, 3, '#EC9560'), (.16, .05, -2, '#9E4038'), (-.28, .09, 2, '#EC9560'), (-.75, .05, -3, '#9E4038'), (-1.2, .08, 2, '#EC9560'))]); return t
def lantern(c='#25B8AE', lit=False):
    t = Toy('lantern'); g = dict(mat='light' if lit else 'gloss', rough=0); B = '#E0A33A'; t.lump('#FFD98A' if lit else c, lathe((0, 0, 0), [(0, -.62), (.26, -.60), (.44, -.12), (.40, .22), (.20, .44), (0, .46)], .03), **g, paint=[(c, [cap((.44 * math.sin(a), -.62, .44 * math.cos(a)), (.44 * math.sin(a), .46, .44 * math.cos(a)), .10) for a in np.arange(6) * math.pi / 3], .10)] if lit else ())
    t.lump(B, cyl((0, .46, 0), .27, .035, .02), cone((0, .60, 0), .22, .05, .12, .02), tor((0, .82, 0), .085, .024, (90, 0, 0)), cyl((0, -.64, 0), .30, .035, .02), ball((0, -.74, 0), .07), k=.02, mat='metal', rough=0); [t.lump(B, tube(curve([(.27 * math.sin(a), -.62, .27 * math.cos(a), .024), (.47 * math.sin(a), -.12, .47 * math.cos(a), .024), (.43 * math.sin(a), .22, .43 * math.cos(a), .024), (.22 * math.sin(a), .46, .22 * math.cos(a), .024)])), mat='metal', rough=0) for a in np.arange(6) * math.pi / 3 + .52]
    t.lump(B, cap((0, .90, 0), (0, 1.65, 0), .016), mat='metal', rough=0); return t
def weed():
    t = Toy('weed'); rnd = np.random.RandomState(2); [t.lump('#C98A4B' if i % 3 else '#A96A38', arc((rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), rnd.uniform(-.1, .1)), rnd.uniform(.52, .86), .034, rnd.uniform(110, 175), tuple(rnd.uniform(0, 360, 3))), rough=0) for i in range(16)]; return t
def datepalm():
    t = Toy('datepalm'); P = curve([(.10, -1, 0, .115), (-.04, -.4, 0, .095), (.02, .30, 0, .08)], 6); t.lump('#A86B42', tube(P, .02), *[ball((x, y, z), r * 1.16, k=.03) for x, y, z, r in P[::2]], k=.03, rough=.01); L = []
    for i in range(9): a = i * .698 + .2; c, s_ = math.cos(a), math.sin(a) * .8; q = 1 + .12 * (i % 3); L.append(tube(curve([(.02, .30, 0, .05), (.02 + .30 * c * q, .30 + .24, .30 * s_ * q, .085), (.02 + .62 * c * q, .30 + .14, .62 * s_ * q, .07), (.02 + .80 * c * q, .30 - .16, .80 * s_ * q, .02)], 7)))
    t.lump('#38A866', *L, k=.02, rough=0, paint=[('#7ED36A', [ball((0, .85, 0), .42)], .25)]); t.lump('#D9572F', *[ball((x, .24, z), .06) for x, z in ((.10, .08), (-.06, .10), (.03, -.10))], k=.01, rough=0); return t
PROPS = dict(camel=camel, datepalm=datepalm, saguaro=saguaro, arch=arch, lantern=lantern, lantern_lit=lambda: lantern(lit=True), lantern2=lambda: lantern('#EE5A6F'), lantern2_lit=lambda: lantern('#EE5A6F', True), weed=weed)
