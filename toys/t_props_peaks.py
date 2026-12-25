from toykit import *
def tufts(n, p, r, lo, seed=1, keep_=lambda d: True, a=.095, b=.030, down=.45):
    """Short thick tufts of fur all over an ellipsoid."""
    R = np.random.RandomState(seed); P = []; p, r = np.array(p, float), np.array(r, float)
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; s = math.sqrt(1 - y * y); q = i * 2.39996; d = np.array([s * math.cos(q), y, s * math.sin(q)])
        if not keep_(d): continue
        e = d + np.array([0, -down, 0]) + R.uniform(-.2, .2, 3); e /= np.linalg.norm(e); b0 = p + d * r * .94; P.append(cap(tuple(b0), tuple(b0 + e * lo), a, b))
    return P
def yeti():
    """Bones: head (with eyes, brows, smile, mouth), armL/R, footL/R."""
    t = Toy('yeti'); W, V, B, D = '#F8FBFF', '#C9D9F6', '#86BEEE', '#5E9ADB'
    t.lump(W, ell((0, -.55, -.02), (.55, .45, .47)), *tufts(70, (0, -.55, -.02), (.55, .45, .47), .13, 1, lambda d: d[1] < .5), k=.06, rough=.012, paint=[(V, [box((0, -1.0, 0), (1, .16, 1), .02)], .25)])
    H = t.bone('head', (0, -.42, -.02)); t.lump(W, ell((0, .08, -.03), (.54, .56, .47)), *tufts(130, (0, .08, -.03), (.54, .56, .47), .15, 2, lambda d: not (d[2] > .45 and abs(d[0]) < .62 and -.62 < d[1] < .52)), *[cap((s * x, .56, -.02), (s * (x + .05), .76 - 1.2 * x, .02), .09, .03) for s in (1, -1) for x in (.05, .14, .24)], cap((0, .58, 0), (.02, .82, .04), .09, .03), k=.06, bone=H, rough=.012, paint=[(V, [box((0, -.50, 0), (1, .10, 1), .02)], .2)])
    t.lump(B, ell((0, .10, .30), (.365, .325, .235)), bone=H, rough=.004, paint=[('#A9D6F8', [ell((0, -.02, .5), (.24, .16, .2))], .12)]); t.eye(.145, .155, .078, 1.25); t.smile(0, -.055, .105, .042, .017, sing=.115); t.cheeks(.245, .015, .055, '#F59BB4')
    t.lump(D, ell((0, .07, .545), (.055, .038, .035)), bone=H, rough=0, solid=False); q, _ = t.onto(.052, -.082); t.lump('white', *[box((s * .052, -.088, q[2] + .004), (.022, .030, .010), .012) for s in (1, -1)], k=0, rough=0, bone='smile', solid=False)
    for s, b in ((1, 'browL'), (-1, 'browR')): t.bone(b, (s * .15, .30, .48), H); t.lump(W, cap((s * .07, .305, .50), (s * .25, .315, .44), .046, .034), bone=b, rough=.004, solid=False)
    for s, b in ((1, 'armL'), (-1, 'armR')):
        t.bone(b, (s * .46, -.22, .02)); t.lump(W, tube(curve([(s * .44, -.22, .02, .15), (s * .66, -.42, .10, .15), (s * .72, -.62, .22, .125)])), *[cap((s * (.58 + .05 * j), -.44 - .07 * j, .04 + .05 * j), (s * (.72 + .05 * j), -.58 - .07 * j, .0 + .04 * j), .08, .03) for j in range(3)], k=.05, bone=b, rough=.01); t.lump(B, ell((s * .73, -.73, .26), (.115, .115, .10)), *[cap((s * (.73 + .06 * j), -.78, .30), (s * (.73 + .085 * j), -.875, .33), .045, .036) for j in (-1, 0, 1)], k=.04, bone=b, rough=.004)
    for s, b in ((1, 'footL'), (-1, 'footR')): t.bone(b, (s * .25, -.88, .10)); t.lump(B, ell((s * .26, -.91, .28), (.17, .085, .24)), *[ball((s * .26 + x, -.92, .50 - abs(x) * .4), .062) for x in (-.11, 0, .11)], k=.04, bone=b, rough=.004)
    return t
def flag(c='#EF3E4A', d='#FF7A5A'):
    """Pole with a pennant to the right; bones f1, f2, f3 wave it."""
    t = Toy('flag'); t.lump('#D9A066', cap((0, -1, 0), (0, .98, 0), .042, .034), rough=.004); t.lump('#FFD23E', ball((0, 1.05, 0), .085), rough=0, mat='gloss'); X = [0, .40, .78, 1.15]; H = [.40, .29, .17, .03]; up = 'body'
    for j in range(3): n = t.bone(f'f{j + 1}', (X[j], .55, 0), up); up = n; t.lump(c, ext((0, .55, 0), [(X[j] - .02, -H[j]), (X[j + 1] + .02, -H[j + 1]), (X[j + 1] + .02, H[j + 1]), (X[j] - .02, H[j])], .022, .02), bone=n, rough=0, solid=False, paint=[(d, [box((0, .55, 0), (2, .07, 1), .01)], .02)])
    return t
def hotair(a='#EF4B4B', b='#FFF3DC', c='#FFC23E', lit=False):
    t = Toy('hotair'); G = 12; pr = [(0, 1.52), (.34, 1.46), (.66, 1.22), (.84, .82), (.80, .42), (.56, .02), (.30, -.28), (.22, -.36), (.16, -.34), (0, -.10)]; stripes = [ell((.55 * math.cos(q), .60, .55 * math.sin(q)), (.42, 1.15, .175), (0, -math.degrees(q), 0)) for q in np.arange(G // 2) * 2 * math.pi / (G // 2)]
    t.lump(a, lathe((0, 0, 0), pr, .03, ripple=(.030, G)), rough=.003, paint=[(b, stripes, .025), (c, [tor((0, .60, 0), .86, .095, flat=1), ball((0, 1.55, 0), .20), tor((0, -.30, 0), .26, .07)], .02)] + ([('#FFC25E', [ell((0, -.34, 0), (.8, .46, .8))], .5)] if lit else [])); t.lump('#8A5A3A', *[cap((.20 * math.cos(q), -.34, .20 * math.sin(q)), (.125 * math.cos(q) * 1.25, -.76, .125 * math.sin(q) * 1.25), .012) for q in np.arange(4) * 1.571 + .785], k=0, rough=0)
    t.lump('#B87A44', box((0, -.90, 0), (.155, .13, .155), .05), rough=.012, freq=14, paint=[('#8A5630', [box((0, y, 0), (1, .012, 1), .004) for y in (-.98, -.92, -.86)], .015)]); t.lump('#E8B074', tor((0, -.77, 0), .165, .032), rough=0)
    if lit: t.lump('#FFD25A', ell((0, -.50, 0), (.045, .10, .045)), k=0, rough=0, mat='light')
    return t
def needle(seed=1, a='#7E74C8', b='#5A4FA6', w='#FFFFFF'):
    """Steep rock with ledges and a snow cap."""
    t = Toy('needle'); r = np.random.RandomState(seed); P = [cone((0, -.55, 0), .60, .40, .55, .1, ripple=(.05, 7)), cone((.02, .30, 0), .42, .22, .50, .08, (0, 30, r.uniform(-4, 4)), ripple=(.04, 6)), cone((0, 1.00, 0), .24, .06, .36, .06, (0, 0, r.uniform(-8, 8)), ripple=(.03, 5))]; S_ = []
    for i in range(7): q = r.uniform(0, 6.28); y = r.uniform(-1.1, .55); R = .56 - .20 * (y + 1.1); h = r.uniform(.22, .42); P.append(cone((R * math.cos(q), y, R * math.sin(q)), .20, .08, h, .06, (r.uniform(-6, 6), 0, r.uniform(-6, 6)), ripple=(.03, 5))); S_.append(box((R * math.cos(q), y + h + .03, R * math.sin(q)), (.24, .055, .24), .03))
    t.lump(a, *P, k=.07, rough=.045, freq=5, paint=[(b, [box((0, y, 0), (2, .035, 2), .01, (0, 0, 7)) for y in (-1.0, -.62, -.2, .22, .6)], .10), (w, [ell((0, 1.32, 0), (.22, .36, .22)), *S_], .06)]); return t
def puff(seed=1, c='#FFFFFF'):
    t = Toy('puff'); r = np.random.RandomState(seed); t.lump(c, *[ell((x := r.uniform(-1.05, 1.05), -.55 + .30 * (1 - abs(x)) + r.uniform(-.1, .1), r.uniform(-.65, .65)), (q := r.uniform(.30, .55), q * .86, q)) for _ in range(12)], ell((0, -.30, 0), (.72, .56, .62)), k=.07, rough=.012); return t
def slab(seed=1, a='#8A80CC', b='#8FB84E'): t = Toy('slab'); r = np.random.RandomState(seed); t.lump(a, *[box((r.uniform(-.4, .4), -.75 + .1 * i, r.uniform(-.3, .3)), (.55 - .09 * i, .20, .42 - .05 * i), .10, (r.uniform(-8, 8), r.uniform(0, 90), r.uniform(-8, 8))) for i in range(4)], k=.06, rough=.03, paint=[(b, [ell((-.1, -.24, .05), (.55, .15, .5))], .10)]); return t
def edelweiss(): t = Toy('edelweiss'); t.lump('#7FA85A', cap((0, -1, 0), (0, .05, 0), .035), ell((.14, -.6, 0), (.15, .035, .06), (0, 0, 30)), ell((-.14, -.45, 0), (.14, .035, .06), (0, 0, -30)), k=.02, rough=0); t.lump('#FFFDF2', *[cap((0, .08, .05), (.42 * math.sin(a) * (1 if i % 2 else .72), .08 + .42 * math.cos(a) * (1 if i % 2 else .72), .02), .085, .035) for i, a in enumerate(np.arange(10) * .6283)], k=.03, rough=.004); t.lump('#FFD24A', *[ball((.08 * math.sin(a), .08 + .08 * math.cos(a), .12), .055) for a in np.arange(5) * 1.257], ball((0, .08, .13), .05), k=.01, rough=0); return t
def gentian(): t = Toy('gentian'); t.lump('#5E9A4A', cap((0, -1, 0), (0, -.2, 0), .04), ell((.16, -.7, 0), (.17, .04, .07), (0, 0, 25)), ell((-.16, -.62, 0), (.16, .04, .07), (0, 0, -25)), k=.02, rough=0); t.lump('#2F5FE0', cone((0, -.02, 0), .07, .17, .20, .03), *[ell((.24 * math.sin(a), .20, .24 * math.cos(a)), (.13, .045, .13)) for a in np.arange(5) * 1.257], k=.05, rough=0, paint=[('#DDE8FF', [ball((0, .24, 0), .11)], .06)]); return t
PROPS = dict(yeti=yeti, flag=flag, hotair=hotair, hotair2=lambda: hotair('#2F9BE0', '#FFE27A', '#FF7A4A'), hotair3=lambda: hotair('#FF8FB8', '#8A5CE0', '#FFE27A'), hotair_lit=lambda: hotair(lit=True), hotair2_lit=lambda: hotair('#2F9BE0', '#FFE27A', '#FF7A4A', True), hotair3_lit=lambda: hotair('#FF8FB8', '#8A5CE0', '#FFE27A', True), needle=needle, needle2=lambda: needle(5), needle3=lambda: needle(9), puff=puff, puff2=lambda: puff(4), puff3=lambda: puff(7), slab=slab, slab2=lambda: slab(3), edelweiss=edelweiss, gentian=gentian)
