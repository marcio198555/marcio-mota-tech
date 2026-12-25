from toykit import *
def sunny(moon=False):
    """The sun with a face; by night it is the moon. Bone rays at .55 hides the rays inside."""
    t = Toy('sunny'); a, b, c = ('#F4EED8', '#FFFBEA', '#D9CFBE') if moon else ('#FFC21E', '#FFE068', '#FF9E1C'); H = t.bone('head', (0, 0, 0))
    t.lump(a, ball((0, 0, 0), .80), bone=H, rough=.006, paint=[(b, [ball((0, .10, .62), .50)], .42)] + ([(c, [ell((x, y, .60), (q, q, .4)) for x, y, q in ((.50, .42, .13), (-.52, .30, .10), (.56, -.20, .09), (-.42, -.44, .12), (.10, .62, .08))], .05)] if moon else []))
    t.eye(.235, .10, .092, 1.3, bone=H); t.smile(0, -.16, .15, .065, .019, bone=H, sing=.17); t.cheeks(.43, -.09, .095, '#FF8A73', H); t.bone('rays', (0, 0, 0))
    if not moon: [t.lump('#FFB01A' if i % 2 else '#FFD23A', cap((.84 * math.sin(q), .84 * math.cos(q), -.12), ((1.30 if i % 2 else 1.18) * math.sin(q), (1.30 if i % 2 else 1.18) * math.cos(q), -.14), .15, .055), bone='rays', rough=0) for i, q in enumerate(np.arange(14) * math.pi / 7)]
    return t
def nightcap(c='#3D6BE0', d='#FFE27A'):
    t = Toy('nightcap'); C = curve([(0, -.30, 0, .52), (.03, .05, 0, .42), (.18, .42, 0, .27), (.48, .56, .02, .17), (.74, .36, .04, .10), (.80, .10, .05, .07)]); t.lump(c, tube(C), keep(half((0, -.36, 0), (0, -1, 0)), .02), rough=.01, k=.03, paint=[(d, [ell((x, y, z), (.07, .07, .12)) for x, y, z in ((-.24, -.02, .36), (.12, .10, .40), (-.06, .32, .27), (.30, .42, .22), (.34, -.12, .36))], .02)]); t.lump('white', tor((0, -.34, 0), .47, .13), rough=.02, freq=8); t.lump('white', ball((.80, -.02, .05), .15), rough=.03, freq=8); return t
def balloon(a='#F2454E', b='#FFF3DC'):
    t = Toy('balloon'); n = 10; W = [ext((0, 0, 0), [(0, 0), (math.sin(q) * 2, math.cos(q) * 2), (math.sin(q + math.pi / n) * 2, math.cos(q + math.pi / n) * 2)], 2, 0, (90, 0, 0)) for q in np.arange(n) * 2 * math.pi / n]
    t.lump(a, ell((0, .42, 0), (.64, .62, .64)), cone((0, -.18, 0), .17, .50, .24, .03), k=.16, rough=0, paint=[(b, W, .012)]); t.lump(b, tor((0, -.40, 0), .17, .035), rough=0); t.lump('#B9763F', *[cap((s * .15, -.42, z * .15), (s * .13, -.72, z * .13), .011) for s in (1, -1) for z in (1, -1)], k=0, rough=0)
    t.lump('#D89A56', lathe((0, 0, 0), [(0, -1), (.15, -1), (.185, -.74), (.15, -.74), (.13, -.94), (0, -.94)], .015, ripple=(.03, 14)), rough=0, paint=[('#B9763F', [box((0, y, 0), (1, .012, 1)) for y in (-.94, -.87, -.80)], .01)]); t.lump('#B9763F', tor((0, -.74, 0), .17, .028), rough=0); return t
def star():
    from t_sea import star5
    t = Toy('star'); t.lump('#FFE27A', pil((0, 0, 0), star5(.95, .52), .16, .16), rough=0, k=.05); return t
PROPS = dict(sunny=sunny, moony=lambda: sunny(True), nightcap=nightcap, balloon=balloon, balloon2=lambda: balloon('#3A8DF0', '#FFFFFF'), balloon3=lambda: balloon('#FFB326', '#FF7A4A'), star=star)
