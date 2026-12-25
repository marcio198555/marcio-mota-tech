from toykit import *
from t_props_aurora import snowfir
SC = ('#4FD6B0', '#8C7BF0', '#FF86C0', '#FFE9A8')
def giraffe():
    """With a very long scarf. Bones: neck (carries head and scarf), head, earL/R, legFL/FR/BL/BR, t1 t2 t3 (loose end of the scarf), tail, eyes, smile, mouth."""
    t = Toy('giraffe'); Y, B, C, H_ = '#FFC95C', '#D07F34', '#FFF0CF', '#7A4A34'; spots = [(.20, -.30, .28, .10), (-.22, -.42, .26, .11), (.02, -.62, .36, .09), (.34, -.50, .0, .12), (-.35, -.28, -.05, .12), (.30, -.24, -.30, .11), (-.30, -.52, -.32, .12), (.0, -.12, -.10, .13)]
    t.lump(Y, ell((0, -.42, -.06), (.36, .31, .44)), k=.05, rough=.008, paint=[(B, [ball(p[:3], p[3]) for p in spots], .035), (C, [ell((0, -.72, .0), (.26, .12, .4))], .08)])
    for s, z, b in ((1, .20, 'legFL'), (-1, .20, 'legFR'), (1, -.32, 'legBL'), (-1, -.32, 'legBR')): t.bone(b, (s * .20, -.55, z)); t.lump(Y, cap((s * .20, -.52, z), (s * .22, -.86, z + .02), .125, .10), bone=b, rough=.006, paint=[(B, [ball((s * .27, -.66, z + .08), .055), ball((s * .16, -.76, z + .10), .04)], .03)]); t.lump(H_, cyl((s * .22, -.935, z + .02), .115, .062, .03), bone=b, rough=.003)
    t.bone('tail', (0, -.40, -.46)); t.lump(Y, tube(curve([(0, -.38, -.46, .04), (.18, -.44, -.60, .035), (.34, -.62, -.60, .03)])), bone='tail', rough=0); t.lump(H_, ell((.36, -.68, -.60), (.06, .09, .06)), bone='tail', rough=.01)
    N = t.bone('neck', (0, -.30, .14)); t.lump(Y, tube(curve([(0, -.34, .12, .20), (0, .10, .20, .155), (0, .62, .25, .145)])), bone=N, rough=.006, paint=[(B, [ball((.12, -.1, .3), .07), ball((-.10, -.18, .32), .07)], .03)])
    W = [(0, -.10 + .118 * i, .175 + .012 * i) for i in range(6)]
    for i, p in enumerate(W): t.lump(SC[i % 4], tor(p, .185 - .004 * i, .078, (6 * (-1) ** i, 0, 7 * (-1) ** (i // 2))), bone=N, rough=.012, freq=14, solid=False)
    up = N; X = [(.17, .02, .34), (.24, -.16, .42), (.26, -.36, .45), (.27, -.54, .46)]
    for j in range(3): n = t.bone(f't{j + 1}', X[j], up); up = n; a, b = np.array(X[j]), np.array(X[j + 1]); m = (a + b) / 2; t.lump(SC[(j + 1) % 4], box(tuple(m), (.085, .108, .030), .03, (-8 + 3 * j, 0, 6 - 2 * j)), bone=n, rough=.010, freq=14, solid=False)
    t.lump(SC[0], *[cap((.27 + x, -.55, .465), (.275 + x * 1.15, -.66, .47), .019, .014) for x in (-.06, -.02, .02, .06)], bone=up, k=0, rough=0, solid=False)
    H = t.bone('head', (0, .66, .22), N); t.lump(Y, ell((0, .84, .26), (.235, .215, .23)), ell((0, .74, .46), (.165, .135, .17)), k=.09, bone=H, rough=.005, paint=[(C, [ell((0, .70, .58), (.22, .13, .16))], .06), (B, [ball((.0, 1.04, .22), .08), ball((.20, .92, .10), .06), ball((-.20, .90, .08), .06)], .03)])
    for s in (1, -1): t.lump(Y, cap((s * .095, 1.0, .18), (s * .12, 1.20, .16), .034, .030), bone=H, rough=0); t.lump(H_, ball((s * .122, 1.23, .16), .062), bone=H, rough=.004); b = 'earL' if s > 0 else 'earR'; t.bone(b, (s * .20, .94, .16), H); t.lump(Y, ell((s * .325, .97, .15), (.145, .062, .045), (0, 0, s * 12)), bone=b, rough=0, paint=[('pink', [ell((s * .33, .97, .19), (.09, .035, .03), (0, 0, s * 12))], .02)])
    t.lump(H_, *both(ell((.055, .775, .620), (.020, .026, .02))), k=0, bone=H, rough=0, solid=False); t.eye(.135, .875, .062, 1.3); t.smile(0, .665, .07, .030, .013, sing=.075); t.cheeks(.175, .765, .042, 'coral'); return t
def lighttree(lit=False):
    t = snowfir('#1F7A58'); t.name = 'lighttree'; K = [(-.42, .60, .27), (-.10, .50, .25), (.20, .39, .23), (.48, .28, .21), (.74, .17, .20)]; C = ('#FF4F5E', '#FFD23E', '#4FC3FF', '#FF8AD0', '#FF9A3C'); B = {c: [] for c in C}; j = 0
    for i, (y, r, h) in enumerate(K[:-1]):
        n = 9 - 2 * i
        for q in range(n): a = 2 * math.pi * (q + .5 * (i % 2)) / n + .3; B[C[j % 5]].append(ball((r * .97 * math.cos(a), y - h * .98, r * .97 * math.sin(a)), .066 - .006 * i)); j += 1
    for c, p in B.items(): t.lump(c, *p, k=0, rough=0, mat='light' if lit else 'gloss')
    t.lump('#FFE04A', *[cap((0, 1.06, 0), (.17 * math.sin(a), 1.06 + .17 * math.cos(a), 0), .055, .018) for a in np.arange(5) * 1.2566], k=.03, rough=0, mat='light' if lit else 'gloss'); return t
def base(): t = Toy('base'); t.lump('#A8643C', lathe((0, 0, 0), [(0, .32), (1.02, .32), (1.05, .20), (.99, .08), (1.06, -.06), (1.17, -.34), (1.17, -.46), (0, -.46)], .03), rough=.004, paint=[('#7E4528', [tor((0, .08, 0), 1.0, .05), tor((0, -.36, 0), 1.18, .035)], .04), ('#C98A58', [box((0, .27, 0), (2, .03, 2), .01)], .03)]); t.lump('#FFD25A', box((0, -.14, 1.10), (.34, .10, .03), .04, (-20, 0, 0)), rough=0, mat='gloss'); return t
def sled(): t = Toy('sled'); t.lump('#E8483E', *[tube(curve([(s * .30, -.52, .95, .045), (s * .30, -.88, .82, .045), (s * .30, -.94, .3, .045), (s * .30, -.94, -.8, .045)])) for s in (1, -1)], rough=0, mat='gloss'); t.lump('#D9A066', *[box((x, -.58, -.02), (.085, .035, .82), .02) for x in (-.27, -.09, .09, .27)], *[box((0, -.68, z), (.36, .05, .05), .02) for z in (-.55, .45)], k=.01, rough=.008); t.lump('#E8483E', *[cap((s * .30, -.92, z), (s * .28, -.66, z), .03) for s in (1, -1) for z in (-.55, .45)], k=0, rough=0, mat='gloss'); return t
def parcel(a='#FF5F7E', b='#FFE27A'): t = Toy('parcel'); t.lump(a, box((0, -.45, 0), (.55, .52, .52), .06), rough=.004, paint=[(b, [box((0, -.45, 0), (.11, 1, 1), .01), box((0, -.45, 0), (1, 1, .11), .01)], .015)]); t.lump(b, *both(tor((.20, .22, 0), .17, .055, (90, 18, 0), .8)), ball((0, .12, 0), .10), k=.04, rough=.003, mat='gloss'); return t
def snowcap(): t = Toy('snowcap'); t.lump('#FFFFFF', ell((0, -.75, 0), (.62, .26, .56)), ball((.1, -.55, .05), .32), ball((-.24, -.66, .1), .26), ball((.36, -.72, .1), .24), k=.10, rough=.015); return t
PROPS = dict(giraffe=giraffe, lighttree=lighttree, lighttree_lit=lambda: lighttree(True), base=base, sled=sled, parcel=parcel, parcel2=lambda: parcel('#4FA8F0', '#FFFFFF'), parcel3=lambda: parcel('#8C6BF0', '#FF9AD0'), snowcap=snowcap, snowfir=snowfir, snowfir2=lambda: snowfir('#2F8A6E', '#FFFFFF'))
