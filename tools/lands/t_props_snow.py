"""What stands at the pass of the snow (5.0): pines with snow, chalets, a snowman, an igloo, the cable car, ice, stakes, piles of logs. Feet on y = -1."""
from carkit import *
import toykit as K
from toykit import Toy, ell, ball, box as kbox, cone, cap, cyl, tor, tube, curve, half, keep
S = (1, -1); UP, FRONT = (0, 1, 0), (0, 0, 1); SNOW = '#F4F8FF'
WOOD, DWOOD = '#B9753F', '#7A4826'
def shade(c, k): return '#' + ''.join('%02X' % max(0, min(255, round(int(c[i:i + 2], 16) * k))) for i in (1, 3, 5))
def pine(much=1.0):
    t = Toy('snowpine'); t.lump('brown', cap((0, -1, 0), (0, -.55, 0), .10, .09), rough=.01)
    t.lump('#2F7F56', cone((0, -.38, 0), .60, .16, .24, .10), cone((0, .04, 0), .48, .12, .22, .09), cone((0, .44, 0), .35, .03, .24, .07), k=.05, rough=.02, freq=6, paint=[(SNOW, [cone((0, -.24, 0), .52, .10, .20, .05), cone((0, .18, 0), .40, .06, .19, .05), cone((0, .58, 0), .28, .02, .20, .05)], .10)])
    t.lump(SNOW, *[ell((.34 * math.sin(a), y, .34 * math.cos(a) * 1.0), (.17, .055, .13), (18 * math.cos(a), math.degrees(a), 0)) for a, y in ((.4, -.36), (2.2, -.40), (4.1, -.34), (5.5, -.38))], *[ell((.25 * math.sin(a), y, .25 * math.cos(a)), (.13, .05, .10), (18 * math.cos(a), math.degrees(a), 0)) for a, y in ((1.2, .06), (3.2, .03), (5.0, .07))], ell((0, .66, 0), (.085, .10, .085)), k=.03, rough=.01); return t
def bush(): t = Toy('snowbush'); t.lump(SNOW, ball((0, -.72, 0), .40), ball((-.40, -.80, .08), .27), ball((.38, -.78, .04), .30), ball((.10, -.80, .34), .26), k=.12, rough=.015, freq=5, paint=[('#3E8F62', [kbox((0, -1.04, 0), (2, .16, 2))], .10)]); return t
def rock(seed=0):
    t = Toy('snowrock'); r = np.random.RandomState(seed); t.lump('#8F93A6', *[ell((r.uniform(-.34, .34), -.78 + r.uniform(-.06, .16), r.uniform(-.30, .30)), (r.uniform(.30, .50), r.uniform(.24, .46), r.uniform(.28, .46)), (r.uniform(-20, 20), r.uniform(0, 90), r.uniform(-20, 20))) for _ in range(4)], k=.07, rough=.03, freq=4, paint=[(SNOW, [kbox((0, -.18, 0), (2, .20, 2))], .12)]); return t
def snowman():
    t = Toy('snowman'); t.lump(SNOW, ball((0, -.58, 0), .44), ball((0, .06, 0), .31), k=.03, rough=.012); H = t.lump(SNOW, ball((0, .52, 0), .235), rough=.008); t.lump('orange', cone((0, .52, .34), .045, .004, .13, .01, (90, 0, 0)), rough=0); [t.lump('ink', ball((q * .085, .60, .205), .032), rough=0, mat='gloss') for q in S]; [t.lump('ink', ball((math.sin(a) * .11, .455 - .03 * math.cos(a * 2.2), .20 - .02 * abs(a)), .016), rough=0) for a in (-.75, -.38, 0, .38, .75)]
    t.lump('red', tor((0, .30, 0), .205, .058), K.box((.13, .10, .27), (.052, .17, .022), .02, (0, 0, -8)), k=.03, rough=.01); [t.lump('brown', tube(curve([(q * .27, .12, 0, .022), (q * .50, .22, .06, .020), (q * .72, .42, .05, .012)])), cap((q * .56, .28, .06), (q * .70, .24, .10), .010), rough=0) for q in S]; [t.lump('ink', ball((0, y, z), .030), rough=0) for y, z in ((.13, .30), (-.02, .30), (-.40, .41), (-.60, .44))]
    t.lump('navy', cyl((0, .72, 0), .25, .018, .015), cyl((0, .86, 0), .155, .13, .03), k=.01, rough=0, paint=[('red', [K.box((0, .765, 0), (.3, .035, .3))], .01)]); return t
def igloo():
    t = Toy('igloo'); t.lump('#E6F1FF', ell((0, -.98, -.10), (.98, .86, .98)), cap((0, -.92, .60), (0, -.92, 1.12), .42, .42), keep(half((0, -1.0, 0), (0, -1, 0)), .02), k=.05, rough=.008); t.lump('#23407A', cap((0, -.94, 1.36), (0, -.94, 1.38), .20, .20), keep(half((0, -1.0, 0), (0, -1, 0)), .02), rough=0); return t
def chalet(roof=SNOW, wall='#B0713C'):
    """A house of the mountains: walls of logs that cross at the corners, on a foot of stones, a wide roof under snow, a balcony with flowers, windows with light on all sides."""
    t = Racer('chalet'); t.most = 9000; tone = [shade(wall, k) for k in (1.0, .86, 1.10)]; EDGE = '#8A5530'
    t.box((0, -.98, 0), (.70, .30, .58), .03, None, '#B9B2A8', DULL); r = np.random.RandomState(3)
    for q in S:
        for k in range(2):
            for i in range(6 - k): t.box((-.56 + .224 * i + .11 * k, -.76 - .13 * k, q * .585), (.095, .052, .014), .02, None, ('#D6D0C6', '#A39C92', '#C5BEB3')[r.randint(3)], DULL)
            for i in range(5 - k): t.box((q * .705, -.76 - .13 * k, -.44 + .22 * i + .11 * k), (.014, .052, .093), .02, None, ('#D6D0C6', '#A39C92', '#C5BEB3')[r.randint(3)], DULL)
    t.plate([(-.64, -.70), (.64, -.70), (.64, -.12), (0, .42), (-.64, -.12)], .53, (0, 0, 0), None, .004, shade(wall, .62), DULL)
    for i in range(13):                                  # the logs: by turns one side goes through at the corner
        y = -.655 + .083 * i; w = .66 if y < -.13 else .66 * (1 - (y + .13) / .555)
        if w < .07: break
        for q in S: t.box((0, y, q * .548), (w + (.075 if i % 2 and y < -.13 else 0), .0405, .020), .014, None, tone[(i + (q > 0)) % 3], DULL)
        if y < -.13: [t.box((q * .652, y, 0), (.020, .0405, .55 + (0 if i % 2 else .075)), .014, None, tone[(i + 1 + (q > 0)) % 3], DULL) for q in S]
    for q in S:
        a, b = V3((q * .98, -.40, 0)), V3((0, .50, 0)); d = b - a; F_ = turnto(FRONT, np.cross(FRONT, d * -q)); L_ = np.linalg.norm(d) / 2; n = F_[:, 1] if F_[1, 1] > 0 else -F_[:, 1]
        t.box((a + b) / 2, (L_, .022, .82), .008, F_, DWOOD, DULL); t.box((a + b) / 2 + n * .080, (L_ - .005, .064, .815), .055, F_, roof, DULL)
        for z in S: t.box((a + b) / 2 - n * .035 + V3((0, 0, z * .825)), (L_ - .01, .040, .014), .008, F_, EDGE, DULL)      # the board along the edge of the roof
        [t.box(a * (1 - k) + b * k - n * .045, (.020, .024, .80), .006, F_, DWOOD, DULL) for k in (.10, .52, .93)]                 # rafters
    t.box((0, .585, 0), (.10, .060, .818), .055, None, roof, DULL); t.box((.34, .46, -.22), (.080, .26, .080), .012, None, '#BDB6AC', DULL); [t.box((.34, .34 + .10 * i, -.22), (.084, .010, .084), .004, None, '#8F887E', DULL) for i in range(4)]; t.box((.34, .745, -.22), (.105, .045, .105), .035, None, roof, DULL)
    t.box((0, -.20, .70), (.60, .018, .15), .006, None, DWOOD, DULL); t.box((0, -.015, .84), (.61, .016, .020), .005, None, WOOD, DULL); [t.box((x, -.11, .84), (.024, .085, .008), .003, None, (WOOD, '#A5662F')[i % 2], DULL) for i, x in enumerate(np.linspace(-.57, .57, 17))]; [t.box((q * .56, -.33, .82), (.022, .15, .022), .004, None, DWOOD, DULL) for q in S]
    t.box((0, .010, .865), (.55, .030, .030), .010, None, '#6B3B1C', DULL); [t.ball((x, .052 + .012 * (i % 2), .868), .040, ('#F03A4E', '#FF7FB0', '#F03A4E', '#FFFFFF')[i % 4], DULL, n=6) for i, x in enumerate(np.linspace(-.52, .52, 13))]
    def win(p, w, h, z=(0, 0, 0)): F_ = rotm(z); p = V3(p); t.box(p, (w + .020, h + .020, .014), .004, F_, 'white', DULL); t.box(p + F_ @ V3((0, 0, .010)), (w, h, .008), .003, F_, '#FFD98A', LAMP); t.box(p + F_ @ V3((0, 0, .019)), (.007, h, .003), .001, F_, 'white', DULL); t.box(p + F_ @ V3((0, 0, .019)), (w, .007, .003), .001, F_, 'white', DULL); [t.box(p + F_ @ V3((q * (w + .064), 0, .010)), (.041, h + .014, .010), .003, F_, '#D23B34', DULL) for q in S]; t.box(p + F_ @ V3((0, -h - .030, .020)), (w + .05, .012, .022), .008, F_, roof, DULL)
    for z in (1, -1):                                    # both gables look alike: whoever drives by sees either
        yaw = (0, 0, 0) if z > 0 else (0, 180, 0)
        win((-.36, -.005, z * .570), .085, .10, yaw); win((.36, -.005, z * .570), .085, .10, yaw); win((0, .20, z * .570), .065, .075, yaw); win((-.38, -.47, z * .570), .085, .10, yaw); win((.38, -.47, z * .570), .085, .10, yaw)
        t.box((0, -.50, z * .572), (.115, .205, .012), .006, None, '#EADFC9', DULL); t.box((0, -.51, z * .580), (.095, .190, .014), .008, None, '#6B3B1C', DULL); t.box((0, -.44, z * .594), (.045, .055, .004), .004, None, '#FFD98A', LAMP); t.ball((.065, -.53, z * .602), .014, '#FFC928', CHROME, n=6)
        t.box((0, -.96, z * .72), (.20, .06, .13), .02, None, '#C9C4BC', DULL); t.box((0, -.895, z * .72), (.19, .014, .12), .012, None, roof, DULL)
    for q in S: win((q * .674, -.44, .24), .085, .10, (0, q * 90, 0)); win((q * .674, -.44, -.24), .085, .10, (0, q * 90, 0))
    return t
def pylon():
    """Of the cable car: the ropes lie at y = .92."""
    t = Racer('pylon'); t.rod((0, -1, 0), (0, .95, 0), .060, .040, c='#5C6788', m=PAINT, n=10); t.box((0, .90, 0), (.32, .035, .05), .012, None, '#5C6788', PAINT); [t.rev([(-.025, .05), (.025, .05)], (q * .29, .94, z), (1, 0, 0), '#FFC928', PAINT, 9) for q in S for z in (-.06, .06)]; t.box((0, -.95, 0), (.13, .06, .13), .02, None, '#C9C4BC', DULL); return t
def cabin(c='#E8343F'):
    """One cabin of the cable car, hanging from (0, 1, 0)."""
    t = Racer('cabin'); t.rod((0, .02, 0), (0, .98, 0), .018, c='#5C6788', m=PAINT, n=6); t.box((0, .97, 0), (.02, .04, .10), .01, None, '#5C6788', PAINT); t.box((0, -.47, 0), (.40, .47, .34), .10, None, c, PAINT); t.box((0, -.30, 0), (.405, .20, .28), .03, None, '#BFE6FF', PAINT); t.box((0, -.30, 0), (.33, .20, .345), .03, None, '#BFE6FF', PAINT); t.box((0, .02, 0), (.36, .04, .30), .035, None, SNOW, DULL); [t.plate(np.array(ARROW) * .30, .006, (0, -.72, q * .343), None, .002, 'white', PAINT) for q in S]; return t
def stake(c='#EE3E42'):
    """At the edge of a road under snow: red and white, up to here it may snow."""
    t = Racer('stake'); [t.rev([(-1 + .5 * i, .05), (-.5 + .5 * i, .05)], (0, 0, 0), UP, c if i % 2 else 'white', PAINT, 7) for i in range(4)]; t.ball((0, 1.0, 0), .07, '#FF9A3A', LAMP, n=6); return t
def ice(seed=1, c='#A9E2F7', d='#EAF9FF'):
    """Ice, grown out of the ground."""
    t = Toy('ice'); r = np.random.RandomState(seed)
    for i in range(6): a = i * 1.05 + r.uniform(-.2, .2); h = r.uniform(.5, 1.0) * (1.0 if i % 2 else .7); q = .30 * (i > 0); t.lump(c, cone((q * math.sin(a), -1 + h, q * math.cos(a)), .17, .02, h, .02, (22 * math.cos(a) * (i > 0), 0, -22 * math.sin(a) * (i > 0))), rough=0, mat='gloss', paint=[(d, [ball((q * math.sin(a) * 1.8, -1 + 2 * h, q * math.cos(a) * 1.8), .42)], .3)])
    return t
def logs():
    """Wood for the winter, snow on it."""
    t = Racer('logs')
    for i, (y, n) in enumerate(((-.80, 4), (-.44, 3), (-.08, 2))):
        for j in range(n): x = (j - (n - 1) / 2) * .41; t.rev([(-.95, .0001), (-.95, .175), (-.93, .20), (.93, .20), (.95, .175), (.95, .0001)], (x, y, 0), (0, 0, 1), WOOD if (i + j) % 2 else '#A5653A', DULL, 12); [t.rev([(0, .165), (.004, .0001)], (x, y, q * .951), (0, 0, q), '#E8C08A', DULL, 12) for q in S]
    [t.box((x, y, 0), (.20, .045, .93), .04, None, SNOW, DULL) for x, y in ((-.62, -.60), (.62, -.60), (-.41, -.24), (.41, -.24), (-.20, .13), (.20, .13))]; return t
