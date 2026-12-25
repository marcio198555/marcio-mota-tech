from toykit import *
SP = ('#FF5B7F', '#FFD23A', '#4FC890', '#5BA8FF', '#FFFFFF')
def ringdonut(c='#FF7DB4'):
    """A donut to fly through; the hole looks at the camera."""
    t = Toy('ringdonut'); rnd = np.random.RandomState(4); t.lump('#E9A85C', tor((0, 0, 0), .66, .33, (90, 0, 0)), rough=.012); t.lump(c, tor((0, 0, .045), .66, .335, (90, 0, 0)), cut(half((0, 0, .03), (0, 0, 1)), .05), *[ball((.92 * math.cos(a), .92 * math.sin(a), .10), .10) for a in np.arange(11) * .571], *[ball((.40 * math.cos(a), .40 * math.sin(a), .12), .07) for a in np.arange(7) * .9], k=.06, rough=0, mat='gloss')
    for k, q in enumerate(SP): P = []; [P.append(cap(*[(r * math.cos(a) + s * .05 * math.cos(b), r * math.sin(a) + s * .05 * math.sin(b), .045 + math.sqrt(max(0, .335 ** 2 - (r - .66) ** 2)) + .012) for s in (1, -1)], .022)) for r, a, b in zip(rnd.uniform(.50, .84, 6), rnd.uniform(0, 6.28, 6), rnd.uniform(0, 3.1, 6))]; t.lump(q, *P, k=0, rough=0)
    return t
def lolly(a='#FF5B8F', b='#FFF4F8'):
    t = Toy('lolly'); C = [((.03 + .075 * q) * math.cos(q + w), .30 + (.03 + .075 * q) * math.sin(q + w), .10 * s, .055) for w in (0,) for s in (1,) for q in np.linspace(0, 8.4, 60)]; D = [(x, y, -z, r) for x, y, z, r in C]; t.lump(a, ell((0, .30, 0), (.70, .70, .16)), k=.03, rough=0, mat='gloss', paint=[(b, [tube(C), tube(D)], .015)]); t.lump('white', cap((0, -1.0, 0), (0, -.32, 0), .042), rough=0); return t
def cane(a='#F2404F'):
    P = curve([(-.18, -1, 0, .115), (-.18, .30, 0, .115), (-.10, .72, 0, .115), (.16, .86, 0, .115), (.40, .66, 0, .115), (.42, .44, 0, .115)], 10); t = Toy('cane'); R = [box((P[i][0], P[i][1], 0), (.24, .042, .24), .01, (0, 0, 28 + math.degrees(math.atan2(-(P[i + 1][0] - P[i][0]), P[i + 1][1] - P[i][1])))) for i in range(2, len(P) - 1, 5)]; t.lump('#FFF8F4', tube(P), rough=0, mat='gloss', paint=[(a, R, .012)]); return t
def scoop(c='#A9EBD0', d='#7FD8B4'):
    t = Toy('scoop'); t.lump(c, ball((0, 0, 0), .86), *[ball((.80 * math.cos(a), -.42 + .05 * math.sin(3 * a), .80 * math.sin(a)), .24) for a in np.arange(15) * .419], k=.08, rough=.045, freq=5, paint=[(d, [box((0, -.62, 0), (2, .22, 2))], .25)]); return t
def drops_(c='#FF6FAE'):
    """Icing that runs over the upper edge of the picture."""
    t = Toy('icing'); rnd = np.random.RandomState(3); X = np.linspace(-1.35, 1.35, 11); H = [.30, .62, .22, .44, .16, .30, .14, .40, .24, .66, .34]; t.lump(c, box((0, .55, 0), (1.55, .20, .16), .12), *[cap((x, .45, .04), (x, .42 - h, .05), .115, .125 + .02 * (h > .4)) for x, h in zip(X, H)], k=.10, rough=0, mat='gloss')
    for q in SP[1:]: t.lump(q, *[cap((x - .05 * math.cos(b), y - .05 * math.sin(b), .175), (x + .05 * math.cos(b), y + .05 * math.sin(b), .175), .022) for x, y, b in zip(rnd.uniform(-1.3, 1.3, 7), rnd.uniform(.40, .62, 7), rnd.uniform(0, 3, 7))], k=0, rough=0)
    return t
def machine(lit=False):
    t = Toy('machine'); rnd = np.random.RandomState(6); t.lump('#F2404F', cone((0, -.72, 0), .50, .36, .26, .06), cyl((0, -.42, 0), .40, .07, .04), cyl((0, .74, 0), .27, .07, .05), ball((0, .87, 0), .07), k=.03, rough=0, mat='gloss'); t.lump('pale', cyl((0, -.68, .43), .13, .05, .02, (76, 0, 0)), box((0, -.68, .50), (.10, .025, .02), .01), box((0, -.90, .50), (.12, .06, .05), .03), k=.01, mat='metal', rough=0)
    B = [[] for _ in range(6)]; C = ('#FF5B7F', '#FFD23A', '#4FC890', '#5BA8FF', '#FF9AD0', '#B08CFF')
    for i in range(120): y = 1 - 2 * (i + .5) / 120; r = math.sqrt(1 - y * y); a = i * 2.39996; q = .44; p = (q * r * math.cos(a), .16 + q * y, q * r * math.sin(a)); (y < .82 and y > -.9) and B[rnd.randint(6)].append(ball(p, .092))
    [t.lump(c, *b, k=0, rough=0, mat='gloss') for c, b in zip(C, B)]; t.lump('#FFF1F6', ball((0, .16, 0), .42), rough=0); return t
def macaron(c='#FF9AC8'): t = Toy('macaron'); t.lump(c, ell((0, .20, 0), (.95, .34, .95)), keep(half((0, .14, 0), (0, -1, 0)), .04), rough=.006); t.lump(c, ell((0, -.20, 0), (.95, .34, .95)), keep(half((0, -.14, 0), (0, 1, 0)), .04), rough=.006); t.lump('#FFF4E2', cyl((0, 0, 0), .86, .13, .08), rough=.02); return t
def gumdrop(c='#5FD0A0'): t = Toy('gumdrop'); t.lump(c, cone((0, -.4, 0), .62, .38, .5, .22), rough=.02, freq=14, paint=[('white', [ball((-.2, .2, .3), .16)], .3)]); return t
def gumcap(c='#FF6FB2'): t = Toy('gumcap'); t.lump(c, ell((0, .10, 0), (.62, .22, .46)), *[tube(curve([(x, .08, z, .13), (x * 1.18, -.12, z * 1.15, .10), (x * 1.2, -.12 - h, z * 1.15, .085)])) for x, z, h in ((.48, .16, .26), (-.50, .10, .34), (.10, -.42, .3), (-.24, -.40, .22))], ball((.10, .34, .0), .12), k=.10, rough=0, mat='gloss'); return t
PROPS = dict(ringdonut=ringdonut, ringdonut2=lambda: ringdonut('#8A5638'), ringdonut3=lambda: ringdonut('#7FDCC0'), lolly=lolly, lolly2=lambda: lolly('#4FC3E8', '#FFF9D8'), lolly3=lambda: lolly('#B08CFF', '#FFE27A'), cane=cane, cane2=lambda: cane('#35B87A'), scoop=scoop, scoop2=lambda: scoop('#FFC2D8', '#FF9CC2'), scoop3=lambda: scoop('#FFF0C8', '#FFDD9A'), scoop4=lambda: scoop('#CDB8FF', '#AE94F2'), icing=drops_, machine=machine, macaron=macaron, macaron2=lambda: macaron('#A9E6C8'), macaron3=lambda: macaron('#C9B0FF'), gumdrop=gumdrop, gumdrop2=lambda: gumdrop('#FFB02E'), gumdrop3=lambda: gumdrop('#FF6F91'), gumcap=gumcap)
