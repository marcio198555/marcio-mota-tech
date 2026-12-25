from toykit import *
def popcorn(seed=1):
    t = Toy('popcorn'); rnd = np.random.RandomState(seed); P = [ball((0, 0, 0), .42)]
    for i in range(9): y = 1 - 2 * (i + .5) / 9; r = math.sqrt(1 - y * y); a = i * 2.4 + rnd.uniform(-.3, .3); q = rnd.uniform(.24, .36); P.append(ball((.52 * r * math.cos(a), .52 * y, .52 * r * math.sin(a)), q))
    t.lump('#FFF8E4', *P, k=.05, rough=.03, freq=5, paint=[('#FFD873', [ball((.1, -.2, .1), .52), ball((.45, .3, .3), .16), ball((-.5, .1, .35), .14)], .16)]); t.lump('#E2933A', ell((.05, -.52, .12), (.20, .13, .18)), rough=0, mat='gloss'); return t
def dino():
    """A small dragon-lizard who loves popcorn."""
    t = Toy('dino'); H = t.bone('head', (0, .02, .05)); G, B = '#3FC48A', '#FFF0B8'
    t.lump(G, ell((0, -.42, 0), (.46, .48, .42)), tube(curve([(0, -.62, -.25, .26), (.10, -.80, -.62, .17), (.34, -.86, -.92, .09), (.58, -.76, -1.05, .035)])), k=.14, rough=.008, paint=[(B, [ell((0, -.46, .42), (.29, .38, .22))], .04)])
    t.lump(G, ell((0, .42, .04), (.50, .42, .44)), ell((0, .28, .36), (.34, .24, .28)), k=.14, bone=H, rough=.008, paint=[(B, [ell((0, .14, .56), (.30, .13, .22))], .06)]); t.eye(.25, .50, .088, 1.3); t.smile(0, .20, .13, .055, .017, sing=.13); t.cheeks(.40, .30, .065, 'coral'); [t.dot(s * .07, .36, .02, '#1E7A56', H) for s in (1, -1)]
    t.lump('#FF8A3C', *[cone((0, y, z), r, .02, r * .9, .02, (rx, 0, 0), k=.01) for y, z, r, rx in ((.86, .0, .13, 0), (.72, -.32, .15, -45), (.36, -.46, .15, -80))], bone=H, rough=0); t.lump('#FF8A3C', *[cone((x, y, z), r, .02, r * .9, .02, (rx, 0, 0), k=.01) for x, y, z, r, rx in ((0, -.18, -.46, .14, -80), (.02, -.50, -.58, .14, -60), (.14, -.62, -.78, .10, -30))], rough=0)
    for s, b in ((1, 'armL'), (-1, 'armR')): t.bone(b, (s * .36, -.24, .16)); t.lump(G, cap((s * .36, -.26, .16), (s * .56, -.40, .40), .11, .10), bone=b, rough=.004)
    t.lump(G, *both(ell((.25, -.88, .14), (.19, .13, .27))), k=.05); t.lump(B, *both(*[ball((.25 + x, -.93, .39), .045) for x in (-.09, 0, .09)]), k=0, rough=0); return t
def bucket():
    t = Toy('bucket'); n = 14; t.lump('white', lathe((0, 0, 0), [(0, -1), (.52, -1), (.74, .55), (.68, .58), (.62, .50), (.46, -.88), (0, -.88)], .03), rough=.004, paint=[('red', [ext((0, 0, 0), [(0, 0), (math.sin(a) * 2, math.cos(a) * 2), (math.sin(a + math.pi / n) * 2, math.cos(a + math.pi / n) * 2)], 1.5, 0, (90, 0, 0)) for a in np.arange(n) * 2 * math.pi / n], .012)]); return t
def rock(): t = Toy('rock'); t.lump('#5B3A52', ell((0, -.1, 0), (.9, .7, .75)), ell((.4, -.3, .2), (.55, .5, .5)), ell((-.45, -.35, .1), (.5, .45, .5)), k=.15, rough=.09, freq=2.2, paint=[('#7E5068', [ell((0, .5, .1), (.8, .35, .7))], .3)]); return t
PROPS = dict(popcorn=popcorn, popcorn2=lambda: popcorn(4), popcorn3=lambda: popcorn(9), dino=dino, bucket=bucket, rock=rock)
