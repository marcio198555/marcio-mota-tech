"""What stands in the four new worlds of the races: the old house by moonlight with its friendly lantern spirits, the toy castle over the
lava, the bottom of the sea, the land above the clouds. All of it our own. Racer: real lengths, its middle on the ground (y = 0 unless
said otherwise). Toy: in the box from -1 to 1, standing on y = -1."""
from carkit import *
from toykit import Toy, ell, ball, cone, cap, box, tor, tube, cut, keep, half, curve
S = (1, -1); UP, FRONT, BACK, X = (0, 1, 0), (0, 0, 1), (0, 0, -1), (1, 0, 0)
GOLD, WARM, ICE = '#FFC23A', '#FFD98A', '#8FE8FF'

def _window(t, p, w=.34, h=.55, out=FRONT, glow=WARM, frame='#F2E9FF'):
    """A window with a round head, lit from inside. p: its middle on the wall."""
    F_ = turnto(out); p = V3(p); a = np.linspace(0, math.pi, 9)
    for k, c, m, d in ((1.0, frame, PAINT, .02), (.74, glow, LAMP, .045)):
        t.plate([(-w * k, -h * k), (w * k, -h * k)] + [(w * k * math.cos(x), h * .35 + w * k * math.sin(x)) for x in a], .02, tuple(p + F_[:, 2] * d), F_, .006, c, m)
    t.box(tuple(p + F_[:, 2] * .07), (.018, h * .74, .012), .004, F_, frame, PAINT); t.box(tuple(p + F_[:, 2] * .07), (w * .74, .018, .012), .004, F_, frame, PAINT)

def _cone_roof(t, at, r, h, c, knob=GOLD):
    x, y, z = at
    t.rev([(0, r * 1.18), (h * .10, r * 1.02), (h * .45, r * .55), (h * .80, r * .18), (h, .03), (h + .02, .0001)], (x, y, z), UP, c, PAINT, 24)
    t.rev([(-.08, r * 1.02), (0, r * 1.22), (.10, r * 1.14)], (x, y, z), UP, '#F6F0FF', PAINT, 24)
    t.ball((x, y + h + .12, z), .14, knob, CHROME, n=10)

def _hip_roof(t, x, y, z, w, d, h, c):
    """A roof with two slopes, its ridge along x."""
    for q in S: a = math.degrees(math.atan2(h, d)); l = math.hypot(h, d); t.box((x, y + h / 2, z + q * d / 2), (w + .25, .09, l / 2 + .12), .03, (q * a, 0, 0), c, PAINT)
    t.rod((x - w - .3, y + h + .05, z), (x + w + .3, y + h + .05, z), .12, c=GOLD, m=PAINT, n=8)
    for q in S: t.add((np.array([(x + q * w, y, z - d), (x + q * w, y, z + d), (x + q * w, y + h, z)], float), np.tile((q, 0., 0), (3, 1)), np.array([(0, 1, 2)])), c='#5A5288', m=DULL)

def manor(wall='#8A7FC0', roof='#3B2F6E', trim='#E9E1FF'):
    """The old house: a middle with a gable, two wings, two towers, many warm windows. It looks along +z."""
    t = Racer('manor'); t.most = 26000
    t.box((0, .18, 0), (8.6, .22, 3.0), .08, None, '#4A4470', DULL)                                       # the terrace it stands on
    t.box((0, 2.6, -.3), (3.2, 2.3, 2.2), .08, None, wall, DULL); _hip_roof(t, 0, 4.9, -.3, 3.2, 2.35, 2.1, roof)
    for q in S:
        t.box((q * 5.0, 2.0, -.55), (1.9, 1.7, 1.75), .08, None, '#7B72B4', DULL); _hip_roof(t, q * 5.0, 3.7, -.55, 1.9, 1.9, 1.45, roof)
        t.rev([(0, 1.30), (6.0, 1.22), (6.05, .0001)], (q * 7.6, .35, -.1), UP, wall, DULL, 24); _cone_roof(t, (q * 7.6, 6.35, -.1), 1.30, 2.9 + .9 * (q > 0), roof); t.tube([(q * 7.6, 8.6 + .9 * (q > 0), -.1), (q * 7.75, 10.0 + .9 * (q > 0), -.1), (q * 8.4, 10.5 + .9 * (q > 0), -.1)], .09, roof, DULL, 6); t.ball((q * 8.4, 10.5 + .9 * (q > 0), -.1), .18, '#FFC87A', LAMP, n=8)
        for y in (1.6, 3.4, 5.1): _window(t, (q * 7.6, y, 1.17), .26, .42)
        for x in (3.95, 5.0, 6.05):
            for y in (1.35, 2.85): _window(t, (q * x, y, 1.21), .30, .46, glow=WARM if (x, y) != (5.0, 2.85) else ICE)
        for x in (1.15, 2.35):
            for y in (1.55, 3.55): _window(t, (q * x, y, 1.91), .36, .60)
        t.box((q * 2.1, 6.5, -.9), (.28, .9, .28), .04, rotm((0, 0, -q * 13)), '#6A5E98', DULL); t.box((q * 2.3, 7.42, -.9), (.38, .09, .38), .02, rotm((0, 0, -q * 13)), trim, PAINT)
    # the porch, the door, the round window
    t.box((0, 1.35, 2.25), (.85, 1.05, .10), .05, None, '#2A2250', DULL); t.plate([(-.62, -.95), (.62, -.95)] + [(.62 * math.cos(a), .35 + .62 * math.sin(a)) for a in np.linspace(0, math.pi, 13)], .04, (0, 1.35, 2.36), None, .01, '#C4602F', PAINT)
    for q in S: t.rev([(0, .20), (2.1, .15), (2.2, .24), (2.3, .0001)], (q * 1.15, .35, 2.75), UP, trim, PAINT, 14); t.lamp((q * .86, 1.9, 2.42), .14, FRONT, WARM, chrome=GOLD)
    _hip_roof(t, 0, 2.65, 2.3, 1.35, .75, .7, roof); t.rev([(-.05, .0001), (-.04, .72), (.02, .80), (.06, .0001)], (0, 5.6, 1.95), FRONT, trim, PAINT, 30); t.rev([(.06, .0001), (.07, .58), (.08, .0001)], (0, 5.6, 1.95), FRONT, ICE, LAMP, 30)
    for i in range(4): a = i * math.pi / 4; t.box((0, 5.6, 2.05), (.62 * abs(math.cos(a)) + .03, .62 * abs(math.sin(a)) + .03, .012), .004, None, trim, PAINT) if i % 2 == 0 else t.rod((-.42, 5.6 - .42 * (2 - i), 2.05), (.42, 5.6 + .42 * (2 - i), 2.05), .03, c=trim, m=PAINT, n=6)
    for q in S:                                                                                            # steps
        for i in range(3): t.box((0, .28 - .09 * i, 3.1 + .28 * i), (1.3 + .15 * i, .05, .16), .02, None, trim, DULL)
    return t

def iron_arch(w=4.4, c='#2C2752'):
    """A gate over the road: two stone piers, a bow of iron with scrolls and lanterns."""
    t = Racer('ironarch')
    for q in S:
        x = q * (w + .45); t.box((x, 1.4, 0), (.42, 1.6, .42), .06, None, '#8A80B8', DULL); t.box((x, 3.08, 0), (.55, .12, .55), .04, None, '#E9E1FF', PAINT); t.ball((x, 3.55, 0), .34, WARM, LAMP, n=12); _cone_roof(t, (x, 3.86, 0), .30, .42, '#3B2F6E')
        for i in range(1, 6): t.rod((q * (w - .25 * i), 3.2, 0), (q * (w - .25 * i), 3.2 + 1.55 * math.sin(math.acos(min(1, (w - .25 * i) / (w + .1)))), 0), .035, c=c, m=CHROME, n=6)
    for k, r in ((0, .08), (-.42, .045)): t.tube([((w + .1) * math.cos(a), 3.2 + k + 1.8 * math.sin(a), 0) for a in np.linspace(math.pi, 0, 33)], r, c, CHROME, 8)
    for q in S: t.tube([(q * (1.1 - .55 * (1 - u) * math.cos(u * 7)), 4.9 + .55 * (1 - u) * math.sin(u * 7), 0) for u in np.linspace(0, .9, 30)], .05, GOLD, PAINT, 6)
    t.ball((0, 5.25, 0), .30, ICE, LAMP, n=12); t.ring((0, 5.25, 0), .42, .05, FRONT, GOLD, PAINT, 30, 6); return t

def spirit(c='#BFF2FF', d='#7FD8FF', cheek='#FF9DC2', hat=None):
    """A friendly spirit of the old house: a soft drop of light with a curled tail, round eyes, a lantern in its hand."""
    t = Toy('spirit')
    t.lump(c, ell((0, .22, 0), (.50, .54, .42)), tube(curve([(0, -.05, 0, .40), (.02, -.44, -.04, .24), (.24, -.72, -.08, .11), (.44, -.66, -.08, .035)], 6), .02), k=.18, mat='light', rough=.004, paint=[(d, [ball((.10, -.62, -.05), .42)], .3)])
    for q in S: t.lump('#1B1740', ell((q * .17, .32, .40), (.075, .105, .05)), mat='gloss', rough=0, solid=False); t.lump('white', ball((q * .17 - .02, .36, .452), .028), mat='light', rough=0, solid=False); t.lump(cheek, ell((q * .30, .17, .34), (.085, .055, .05)), rough=0, solid=False)
    t.lump('#4A1E55', ell((0, .13, .42), (.085, .06, .035)), rough=0, solid=False)
    t.lump(c, cap((-.40, .14, .08), (-.66, .26, .14), .10, .075), mat='light', rough=0); t.lump(c, cap((.40, .10, .10), (.62, -.02, .26), .10, .075), mat='light', rough=0)
    t.lump('#FFC23A', box((.66, -.22, .28), (.10, .03, .10), .02), box((.66, -.52, .28), (.11, .03, .11), .02), rough=0, mat='gloss'); t.lump('#FFE9A0', ball((.66, -.37, .28), .125), mat='light', rough=0)
    if hat: t.lump(hat, cone((0, .84, 0), .22, .06, .16, .05), ell((0, .70, 0), (.34, .05, .30)), k=.03, rough=0); t.lump('#FFC23A', ball((.02, 1.0, 0), .05), rough=0, mat='gloss')
    return t

def lantern_post(c=WARM):
    t = Racer('lantern'); t.rod((0, -.1, 0), (0, 1.5, 0), .06, .04, c='#2C2752', m=CHROME, n=8); t.tube([(0, 1.45, 0), (0, 1.66, 0), (.16, 1.76, 0), (.34, 1.66, 0)], .03, '#2C2752', CHROME, 6); t.ball((.34, 1.44, 0), .14, c, LAMP, n=10); t.rev([(0, .17), (.10, .10), (.14, .0001)], (.34, 1.55, 0), UP, '#3B2F6E', PAINT, 10); return t

def willow(c='#3E5F8E', d='#5C86B8'):
    """A tree that hangs its head; blue in this light."""
    t = Toy('willow'); t.lump('#4A3560', cap((0, -1, 0), (.06, -.30, 0), .13, .08), cap((.05, -.40, 0), (-.28, .12, .05), .07, .04), cap((.05, -.34, 0), (.34, .16, -.04), .07, .04), rough=.012)
    t.lump(c, ell((0, .36, 0), (.66, .40, .58)), *[cap((.56 * math.cos(a), .30, .50 * math.sin(a)), (.70 * math.cos(a), -.34 + .12 * math.sin(a * 3), .62 * math.sin(a)), .13, .045) for a in np.arange(11) * .571], k=.09, rough=.022, freq=7, paint=[(d, [ball((-.18, .72, .18), .42)], .3)]); return t

def pumpkin(c='#FF8A24', face_=True):
    t = Toy('pumpkin'); t.lump(c, *[ell((.20 * math.cos(a), -.62, .20 * math.sin(a)), (.36, .36, .36)) for a in np.arange(7) * .898], k=.06, rough=.006); t.lump('#4C8A4A', cone((0, -.22, 0), .09, .06, .10, .03, (0, 0, 14)), rough=0)
    if face_:
        for q in S: t.lump('#FFF2A0', cone((q * .17, -.52, .52), .085, .01, .07, .02), mat='light', rough=0, solid=False)
        t.lump('#FFF2A0', ell((0, -.76, .53), (.20, .06, .05)), mat='light', rough=0, solid=False)
    return t

def fountain():
    t = Racer('fountain'); t.most = 9000; st = '#B7AEE0'
    t.rev([(-.1, 2.3), (.55, 2.45), (.62, 2.25), (.30, 2.05), (.30, .0001)], (0, 0, 0), UP, st, DULL, 36); t.rev([(.42, .0001), (.43, 2.08)], (0, 0, 0), UP, '#3FB8E8', GLASS, 36)
    t.rev([(.3, .42), (1.5, .28), (1.6, .95), (1.85, 1.05), (1.90, .80), (1.75, .0001)], (0, 0, 0), UP, st, DULL, 24); t.rev([(1.8, .16), (2.7, .12), (2.8, .45), (2.95, .0001)], (0, 0, 0), UP, st, DULL, 18)
    for i in range(10): a = i * math.tau / 10; t.tube([(r * math.cos(a), y, r * math.sin(a)) for r, y in ((.35, 2.98), (.95, 2.55), (1.35, 1.6), (1.6, .6))], .03, ICE, LAMP, 5)
    t.ball((0, 3.15, 0), .2, ICE, LAMP, n=12); return t

def hedge():
    t = Toy('hedge'); t.lump('#2F6A62', box((0, -.60, 0), (.92, .40, .30), .20), *[ball((x, -.20, 0), .26) for x in (-.62, 0, .62)], k=.10, rough=.03, freq=8, paint=[('#4C9A80', [box((0, -.05, 0), (2, .16, 2), .05)], .2)]); return t

# ---- the toy castle and its lava -------------------------------------------------------------------------------------------------------
BRICK = ('#E8D9F5', '#D8C4EE', '#F3E6FF')

def keep_tower(h=6.0, r=1.5, roof='#FF4F6D', body=BRICK[0], flag='#FFC928'):
    """A tower of the toy castle: round, its wall crowned, a tall roof, a flag."""
    t = Racer('keeptower'); t.most = 9000
    t.rev([(0, r * 1.18), (.5, r * 1.04), (h, r * .94), (h + .15, r * 1.20), (h + .65, r * 1.22), (h + .7, r * .9), (h + .7, .0001)], (0, 0, 0), UP, body, DULL, 30)
    for y in (h * .34, h * .66): t.rev([(y - .08, r * 1.0), (y, r * 1.08), (y + .08, r * 1.0)], (0, 0, 0), UP, BRICK[1], DULL, 30)
    for i in range(10): a = i * math.tau / 10; d = V3((math.sin(a), 0, math.cos(a))); t.box(tuple(d * r * 1.08 + (0, h + .92, 0)), (.20, .26, .16), .05, turnto(d), BRICK[i % 3], DULL)
    for i in range(3): _window(t, (math.sin(i * 2.1) * r, h * (.25 + .27 * i), math.cos(i * 2.1) * r), .22, .36, (math.sin(i * 2.1), 0, math.cos(i * 2.1)), '#FFB347')
    _cone_roof(t, (0, h + 1.0, 0), r * .82, r * 2.1, roof); y = h + 1.0 + r * 2.1; t.rod((0, y, 0), (0, y + 1.2, 0), .05, c='white', m=PAINT, n=7); t.plate([(0, 0), (.9, -.22), (0, -.55)], .012, (.04, y + 1.2, 0), None, .004, flag, PAINT); return t

def castle_wall(w=2.0, h=2.6, c=BRICK[0]):
    """A piece of wall with its crown, 2 w long; bricks stand out here and there."""
    t = Racer('wall'); t.box((0, h / 2, 0), (w, h / 2, .45), .06, None, c, DULL)
    for i in range(4): t.box((-w + w / 4 + i * w / 2, h + .28, 0), (w / 7, .28, .5), .06, None, BRICK[(i + 1) % 3], DULL)
    r = np.random.RandomState(4)
    for i in range(14): x, y = r.uniform(-w + .3, w - .3), r.uniform(.2, h - .3); [t.box((x, y, q * .47), (.24, .11, .03), .03, None, BRICK[1 + i % 2], DULL) for q in S]
    return t

def castle_gate(w=4.4, c=BRICK[0], roof='#FF4F6D'):
    """The road goes through: two towers, an arch, the raised grille above."""
    t = Racer('castlegate'); t.most = 18000
    for q in S:
        x = q * (w + 1.0); t.rev([(-.6, 1.25), (5.2, 1.1), (5.35, 1.4), (5.8, 1.42), (5.85, .0001)], (x, 0, 0), UP, c, DULL, 24); _cone_roof(t, (x, 6.1, 0), 1.0, 2.4, roof)
        for y in (2.0, 4.0): _window(t, (x, y, 1.18), .22, .34, glow='#FFB347')
        for i in range(8): a = i * math.tau / 8; d = V3((math.sin(a), 0, math.cos(a))); t.box(tuple(d * 1.3 + (x, 6.05, 0)), (.18, .22, .14), .04, turnto(d), BRICK[i % 3], DULL)
    a = np.linspace(0, math.pi, 25)
    t.plate([((w + .1) * math.cos(x), 3.4 + 1.5 * math.sin(x)) for x in a] + [(-w - .1, 5.6), (w + .1, 5.6)], .55, (0, 0, 0), None, .08, c, DULL)
    for i in range(9): t.box((-w + .25 + i * (2 * w - .5) / 8, 5.88, 0), (.3, .28, .55), .06, None, BRICK[i % 3], DULL)
    t.tube([((w + .05) * math.cos(x), 3.4 + 1.46 * math.sin(x), .60) for x in a], .10, GOLD, PAINT, 8)
    for i in range(-6, 7): x = i * w / 7; y = 3.4 + 1.45 * math.sqrt(max(0, 1 - (x / (w + .1)) ** 2)); t.rod((x, y - .62, 0), (x, y, 0), .05, c='#4A3A66', m=CHROME, n=6); t.ball((x, y - .66, 0), .08, GOLD, CHROME, n=8)
    t.box((0, 5.2, .60), (1.5, .34, .06), .04, None, '#3A2168', PAINT); t.word(None, 'FLETCH', (0, 5.2, .68), FRONT, .40, c=GOLD, lift=.004); return t

def brazier():
    t = Racer('brazier'); t.rod((0, -.2, 0), (0, .8, 0), .12, .09, c='#4A3A66', m=CHROME, n=10); t.rev([(.75, .12), (1.0, .36), (1.12, .38), (1.02, .26), (.98, .0001)], (0, 0, 0), UP, GOLD, PAINT, 18); t.ball((0, 1.06, 0), (.24, .14, .24), '#FFB000', LAMP, n=10); return t

def rock_pillar(seed=0):
    t = Toy('rockpillar'); r = np.random.RandomState(seed); t.lump('#4A2C5E', cone((0, -.45, 0), .52, .30, .55, .10), *[ell((r.uniform(-.3, .3), r.uniform(-.7, .5), r.uniform(-.3, .3)), (.30, .26, .30)) for _ in range(5)], k=.12, rough=.06, freq=4, paint=[('#FF6A2A', [box((0, -1.0, 0), (2, .16, 2), .05)], .26), ('#6E4684', [ball((.1, .55, .1), .4)], .3)]); return t

def dragon(c='#4FCB7A', belly='#FFE08A', wing='#FF6FA0'):
    """A round little dragon of the castle that circles its towers; it looks along +z."""
    t = Toy('dragonet'); t.lump(c, ell((0, -.10, -.05), (.34, .32, .52)), cap((0, .02, .30), (0, .34, .56), .20, .15), ell((0, .42, .66), (.24, .22, .26)), ell((0, .34, .88), (.15, .12, .17)), tube(curve([(0, -.14, -.45, .22), (0, -.10, -.80, .11), (.14, .10, -1.02, .05)], 6), .02), k=.12, rough=.004, paint=[(belly, [ell((0, -.36, .10), (.24, .16, .50)), ell((0, .18, .50), (.12, .16, .14))], .1)])
    for q in S:
        t.lump('white', ball((q * .13, .52, .84), .072), mat='gloss', rough=0, solid=False); t.lump('#241448', ball((q * .135, .53, .90), .040), mat='gloss', rough=0, solid=False)
        t.lump(belly, cone((q * .12, .66, .56), .05, .008, .10, .01, (-25, 0, -q * 18)), rough=0, solid=False); t.lump(c, cap((q * .22, -.30, .12), (q * .26, -.56, .24), .09, .075), rough=0)
        t.lump(wing, tube([(q * .26, .14, .02, .07), (q * .70, .46, -.10, .05), (q * 1.12, .34, -.22, .02)], .02), *[cap((q * .28, .10, -.06), (q * x, y, -.36), .05, .025) for x, y in ((.62, .02), (.92, .12))], ell((q * .62, .24, -.16), (.40, .04, .22), (0, 0, q * 16)), k=.10, rough=0, solid=False)
    return t

# ---- the bottom of the sea --------------------------------------------------------------------------------------------------------------
def coral(c='#FF5E8A', d='#FFC0CF', seed=1):
    """A coral that branches."""
    t = Toy('coral'); r = np.random.RandomState(seed); P = []
    def grow(p, v, l, w, depth):
        q = p + v * l; P.append(cap(tuple(p), tuple(q), w, w * .78))
        if depth:
            for _ in range(2): u = nrm(v + V3((r.uniform(-.9, .9), r.uniform(-.1, .5), r.uniform(-.9, .9)))); grow(q, u, l * .78, w * .74, depth - 1)
        else: P.append(ball(tuple(q), w * 1.05))
    for i in range(3): grow(V3((r.uniform(-.14, .14), -1.0, r.uniform(-.12, .12))), nrm(V3((r.uniform(-.55, .55), 1, r.uniform(-.55, .55)))), .56, .115, 2)
    t.lump(c, *P, k=.05, rough=.008, paint=[(d, [box((0, .78, 0), (2, .34, 2), .05)], .3)]); return t

def brain_coral(c='#FFB03A', d='#FFE08A'):
    t = Toy('braincoral'); t.lump(c, ell((0, -.70, 0), (.66, .44, .60)), rough=.075, freq=9, paint=[(d, [ball((0, -.20, 0), .42)], .3)]); return t

def tube_coral(c='#9B6BFF', d='#E3D2FF'):
    t = Toy('tubecoral')
    for i, (x, z, h) in enumerate(((0, 0, .80), (.36, .10, .55), (-.34, .14, .62), (.12, -.34, .45), (-.22, -.26, .70), (.30, .38, .34))):
        t.lump(c, cap((x * .55, -1.0, z * .55), (x, -1 + h * 1.6, z), .12, .16), cut(ball((x, -1 + h * 1.6 + .12, z), .12)), rough=.006, paint=[(d, [ball((x, -1 + h * 1.6, z), .2)], .08)])
    return t

def kelp(c='#3FBF7A', d='#B6F27A'):
    t = Toy('kelp')
    for i, (x, z, h) in enumerate(((0, 0, 1.0), (.26, .12, .72), (-.24, -.08, .84))):
        P = [(x + .11 * math.sin(u * 7 + i * 2), -1 + 2 * h * u, z + .05 * math.cos(u * 6 + i), .05 * (1 - u) + .018) for u in np.linspace(0, 1, 8)]
        t.lump(c, tube(P, .02), *[ell((p[0] + .10 * (-1) ** j, p[1], p[2]), (.13, .055, .03), (0, 0, 28 * (-1) ** j)) for j, p in enumerate(P[1:-1])], k=.04, rough=0, paint=[(d, [box((0, .72, 0), (2, .4, 2), .05)], .4)])
    return t

def clam(c='#8FD8FF', inner='#FFD6EC'):
    t = Toy('clam')
    for y, tilt, k in ((-.78, 0, 1), (-.20, -38, .94)):
        t.lump(c, *[ell((.56 * math.sin(a) * k, y + (.0 if not tilt else .50 * math.cos(a)), .56 * math.cos(a) * k - (.18 if tilt else 0)), (.20, .10, .26), (tilt, math.degrees(a), 0)) for a in np.linspace(-1.7, 1.7, 9)], ell((0, y + (.22 if tilt else 0), -.18), (.55, .15, .48), (tilt, 0, 0)), k=.09, rough=.004, paint=[(inner, [ell((0, y + (.16 if tilt else .10), .02), (.50, .10, .46), (tilt, 0, 0))], .05)])
    t.lump('#FFF8FF', ball((0, -.55, .14), .20), mat='light', rough=0); return t

def fish(c='#FF8A24', d='#FFF2C8', fin='#FF4F6D'):
    """A round friendly fish with great eyes, one colour melting into the other; it looks along +z."""
    t = Toy('fishy'); t.lump(c, ell((0, 0, .08), (.36, .50, .62)), ell((0, 0, -.34), (.17, .25, .34)), k=.22, rough=0, paint=[(d, [ell((0, -.42, .26), (.5, .34, .8))], .30), (fin, [ell((0, .46, -.10), (.5, .24, .7))], .28)])
    for y in (.24, -.24): t.lump(fin, ell((0, y, -.80), (.05, .26, .22), (50 * np.sign(y), 0, 0)), rough=0, solid=False)
    t.lump(fin, ell((0, .48, -.04), (.045, .24, .34), (-28, 0, 0)), rough=0, solid=False)
    for q in S: t.lump('white', ball((q * .245, .12, .48), .19), mat='gloss', rough=0, solid=False); t.lump('#16163C', ball((q * .31, .12, .60), .11), mat='gloss', rough=0, solid=False); t.lump('white', ball((q * .345, .18, .68), .034), mat='light', rough=0, solid=False); t.lump(fin, ell((q * .40, -.16, .04), (.22, .04, .15), (0, q * 30, -q * 30)), rough=0, solid=False)
    return t

def whale(c='#4C7BD9', belly='#CFE6FF'):
    """The great gentle one that passes over the road; looks along +z."""
    t = Toy('bigwhale'); t.lump(c, ell((0, .05, .14), (.42, .38, .74)), ell((0, .06, -.36), (.26, .24, .52)), tube([(0, .06, -.66, .14), (0, .16, -.98, .07)], .02), ell((.24, .22, -1.08), (.28, .045, .14), (0, 34, 16)), ell((-.24, .22, -1.08), (.28, .045, .14), (0, -34, -16)), k=.13, rough=.004, paint=[(belly, [ell((0, -.34, .24), (.42, .24, .80))], .07)])
    for q in S: t.lump(c, ell((q * .50, -.18, .14), (.26, .045, .15), (0, q * 26, -q * 30)), rough=0); t.lump('white', ball((q * .335, .08, .60), .08), mat='gloss', rough=0, solid=False); t.lump('#10204A', ball((q * .375, .08, .63), .048), mat='gloss', rough=0, solid=False)
    return t

def jelly(c='#FF9DE0', d='#FFE0F6'):
    t = Toy('jelly'); t.lump(c, ell((0, .30, 0), (.56, .46, .56)), cut(ell((0, .02, 0), (.52, .34, .52))), mat='light', rough=.004, paint=[(d, [ball((0, .76, 0), .3)], .2)])
    for i in range(8): a = i * math.tau / 8; x, z = .34 * math.cos(a), .34 * math.sin(a); t.lump(d, tube([(x, .14, z, .045), (x * 1.3, -.28, z * 1.3, .032), (x * .9, -.66, z * .9, .024), (x * 1.2, -.98, z * 1.2, .012)], .02), mat='light', rough=0, solid=False)
    for q in S: t.lump('#3A1850', ball((q * .15, .34, .53), .06), mat='gloss', rough=0, solid=False)
    return t

def wreck(c='#8A5A3C', d='#B07A48'):
    """An old ship on the sea floor, broken open: the road goes through between her ribs. Along z, its middle at 0."""
    t = Racer('wreck'); t.most = 24000
    for k, z in enumerate(np.arange(-7.5, 7.6, 2.5)):                                                    # ribs over the road
        w, h = 5.6 - .03 * z * z, 6.4 - .025 * z * z; P = [(w * math.cos(a), h * math.sin(a) - .3, z) for a in np.linspace(math.pi, 0, 21)]; t.tube(P, .22, c, DULL, 9)
        for q in S: t.ball((q * w * .99, .75, z), .2, '#63D6B8', DULL, n=8)
    for x, y in ((0, 6.15), (3.6, 4.6), (-3.6, 4.6)): t.tube([(x * (1 - .006 * z * z), y - .022 * z * z, z) for z in np.linspace(-7.6, 7.6, 16)], .16, d, DULL, 8)
    r = np.random.RandomState(8)
    for q in S:                                                                                          # planks low on the sides, some gone
        for y, x in ((.1, 5.7), (.75, 5.62), (1.4, 5.5), (2.05, 5.25)):
            for z in np.arange(-6.3, 6.4, 2.5):
                if r.uniform() < .72: t.box((q * (x - .025 * z * z), y, z), (.09, .28, 1.2), .04, (r.uniform(-3, 3), 0, q * (4 + y * 9)), (c, d, '#9C6844')[r.randint(3)], DULL)
    for q in S:                                                                                          # bow and stern stand up
        z = q * 8.6; t.tube([(0, -.3, z), (0, 3.0, z + q * .9), (0, 6.6, z + q * 2.1), (0, 8.2, z + q * 1.8)], .34, c, DULL, 10); t.ball((0, 8.5, z + q * 1.8), .42, GOLD, CHROME, n=12)
        for x in (3.4, -3.4): t.ball((x, 5.0, q * 7.7), .26, '#7DF2FF', LAMP, n=10)
    t.rod((-2.6, 5.2, 1.0), (-7.2, 9.6, -1.6), .28, .16, c=d, m=DULL, n=10); t.plate([(0, 0), (2.6, -.4), (1.9, -1.0), (2.3, -1.9), (.2, -2.4), (.6, -1.4)], .03, (-7.0, 9.4, -1.55), (0, -20, -8), .01, '#E9E1C9', DULL)
    return t

def sea_arch(c='#3E6FA8', d='#5C97C9'):
    """A bow of rock over the road, grown over."""
    t = Racer('seaarch'); t.most = 12000
    a = np.linspace(math.pi, 0, 25); t.tube([(5.4 * math.cos(x), 5.6 * math.sin(x) - .4, .35 * math.sin(3 * x)) for x in a], [1.15 + .25 * math.sin(7 * x) - .35 * math.sin(x) for x in a], c, DULL, 14)
    r = np.random.RandomState(3)
    for i in range(34):
        x = r.uniform(.08, math.pi - .08); p = V3((5.4 * math.cos(x), 5.6 * math.sin(x) - .4, r.uniform(-.7, .7))); n_ = V3((math.cos(x), math.sin(x), 0)); t.ball(tuple(p + n_ * (.75 - .2 * math.sin(x))), r.uniform(.14, .34), ('#FF5E8A', '#FFB03A', '#9B6BFF', d)[i % 4], DULL, n=9)
    for i in range(22):                                                                                  # branches of coral and flat weed on her back
        x = r.uniform(.25, math.pi - .25); n_ = V3((math.cos(x), math.sin(x), 0)); p = V3((5.4 * math.cos(x), 5.6 * math.sin(x) - .4, r.uniform(-.8, .8))) + n_ * (1.0 - .3 * math.sin(x)); col = ('#FF5E8A', '#FF8A3A', '#C86BFF', '#2FBF9A')[i % 4]
        for j in range(3): e = p + n_ * r.uniform(.45, 1.0) + V3((r.uniform(-.45, .45), r.uniform(-.1, .4), r.uniform(-.45, .45))); t.tube([tuple(p), tuple((p + e) / 2 + V3((0, .18, 0))), tuple(e)], .085, col, DULL, 6); t.ball(tuple(e), .13, col, DULL, n=7)
    return t

# ---- above the clouds --------------------------------------------------------------------------------------------------------------------
def cloudbank(seed=0, c='#FFFFFF', d='#D6E6FF'):
    t = Toy('cloudbank'); r = np.random.RandomState(seed); P = [ell((0, -.12, 0), (.98, .26, .60))] + [ball((x + r.uniform(-.08, .08), r.uniform(-.02, .20), r.uniform(-.14, .14)), r.uniform(.24, .44)) for x in (-.62, -.22, .20, .58)]
    t.lump(c, *P, k=.14, rough=.012, paint=[(d, [box((0, -.62, 0), (2, .34, 2), .05)], .3)]); return t

def light_arch(w=4.6, cs=('#FFD24A', '#FFF2B0', '#8FE8FF')):
    """Three hoops of light over the road."""
    t = Racer('lightarch')
    for k, c in enumerate(cs): r = w + .5 + .34 * k; t.tube([(r * math.cos(a), r * .86 * math.sin(a), 0) for a in np.linspace(math.pi + .05, -.05, 41)], .11 - .02 * k, c, LAMP, 8)
    for q in S: t.rev([(-.9, .1), (-.4, .75), (0, .85), (.25, .55), (.3, .0001)], (q * (w + .84), 0, 0), UP, '#FFFFFF', DULL, 16)
    return t

def sunstone(c='#FFD24A'):
    t = Racer('sunstone'); t.most = 9000
    t.ball((0, 0, 0), 1.6, c, LAMP, n=24)
    for i in range(12): a = i * math.tau / 12; d = V3((math.cos(a), math.sin(a), 0)); t.rod(tuple(d * 2.0), tuple(d * (3.0 if i % 2 else 2.6)), .22, .04, c='#FFF2B0', m=LAMP, n=8)
    for q in S: t.ball((q * .5, .22, 1.52), .16, '#3A2168', PAINT, n=10)
    t.tube([(.7 * math.cos(a), -.25 + .55 * math.sin(a), 1.55 - .1) for a in np.linspace(math.pi * 1.15, math.pi * 1.85, 14)], .07, '#3A2168', PAINT, 7); return t

def skyhouse(wall='#FFE3C2', roof='#5BC0FF'):
    """A house with a tall round roof, on its island."""
    t = Racer('skyhouse'); t.rev([(0, 1.05), (1.7, .95), (1.75, .0001)], (0, 0, 0), UP, wall, DULL, 20); _cone_roof(t, (0, 1.8, 0), .95, 1.9, roof); _window(t, (0, 1.1, .98), .22, .30); t.plate([(-.26, -.45), (.26, -.45), (.26, .25), (0, .45), (-.26, .25)], .03, (0, .45, 1.04), None, .008, '#C4602F', PAINT); return t

# ---- under the sea, the grown things -----------------------------------------------------------------------------------------------------
BOW = lambda a: (1.34 * math.cos(a) + .06 * math.sin(3 * a), -1.0 + math.sin(a) * (1.72 + .30 * math.cos(a)))     # its middle line: one side higher
def reef_bow(c='#5A6E9C', seed=3):
    """A bow of rock that grew over the way: broad uneven feet, thin on top, in layers, with holes. In a box of 2.7 by 2.3."""
    t = Toy('reefbow'); r = np.random.RandomState(seed); P = []
    for i, a in enumerate(np.linspace(0, math.pi, 27)):
        x, y = BOW(a); w = .14 + .26 * (1 - math.sin(a)) ** 1.6 + r.uniform(-.015, .06); P.append(ell((x, y + r.uniform(-.03, .03), r.uniform(-.05, .05)), (w * r.uniform(.9, 1.2), w * r.uniform(.75, 1.0), w * r.uniform(.9, 1.35)), (r.uniform(-14, 14), r.uniform(0, 90), r.uniform(-14, 14))))
    for q in (1, -1):
        for j in range(5): P.append(ell((q * r.uniform(1.30, 1.62), -.96 + r.uniform(0, .22), r.uniform(-.34, .34)), (r.uniform(.16, .28), r.uniform(.13, .30), r.uniform(.16, .28))))
    holes = [cut(ball((*BOW(a), 0), h), .05) for a, h in ((.55, .11), (2.25, .09), (2.75, .13))]
    bands = [(col, [box((0, y, 0), (3, .05, 2), .02, (0, 0, tilt))], .06) for col, y, tilt in (('#7A8CBE', -.72, 4), ('#43527E', -.30, -5), ('#8F86B8', .08, 3), ('#48608C', .46, -3), ('#9CA8CC', .80, 2))]
    t.lump(c, *P, *holes, k=.11, rough=.038, freq=6, paint=bands); return t

def seafan(c='#FF5E8A', seed=1):
    """A flat fan of fine twigs, 2 high."""
    t = Racer('seafan'); t.most = 3000; r = np.random.RandomState(seed)
    def grow(p, a, l, w, depth):
        q = p + V3((math.sin(a), math.cos(a), r.uniform(-.03, .03))) * l; t.tube([tuple(p), tuple(q)], w, c, DULL, 5)
        if depth: [grow(q, a + s * r.uniform(.28, .55), l * .76, w * .72, depth - 1) for s in (-1, 1)]
    for a in (-.6, 0, .6): grow(V3((0, -1.0, 0)), a, .62, .055, 3)
    return t

def anemone(c='#2FBF9A', tip='#FFF2A0', seed=2):
    t = Racer('anemone'); t.most = 2600; r = np.random.RandomState(seed); t.rev([(0, .55), (.25, .42), (.45, .30), (.55, .0001)], (0, -1.0, 0), UP, c, DULL, 12)
    for i in range(16):
        a = i * 2.4; u = .12 + .025 * i; p = V3((u * math.cos(a), -.55, u * math.sin(a))); e = V3((2.1 * u * math.cos(a), r.uniform(-.1, .5), 2.1 * u * math.sin(a))); t.tube([tuple(p), tuple((p + e) / 2 + V3((0, .25, 0))), tuple(e)], .065, c, DULL, 5); t.ball(tuple(e), .10, tip, LAMP, n=6)
    return t

def reef_tower(seed=0, c='#4A6496', d='#8A9AC8'):
    """A tower of rock that stands in the deep, layers and knobs."""
    t = Toy('reeftower'); r = np.random.RandomState(seed + 90); y = -1.0; L = []; w = .48
    for i in range(6): h = r.uniform(.13, .21); L.append(ell((r.uniform(-.09, .09), y + h, r.uniform(-.09, .09)), (w * r.uniform(.8, 1.12), h * 1.4, w * r.uniform(.8, 1.12)), (r.uniform(-9, 9), r.uniform(0, 90), r.uniform(-9, 9)))); y += h * 1.6; w *= r.uniform(.76, .93)
    t.lump(c, *L, ball((0, y + .05, 0), w * 1.35), k=.10, rough=.035, freq=6, paint=[(d, [box((0, a, 0), (3, .05, 3), .02, (3, 0, 2))], .05) for a in (-.62, -.12, .38)]); return t

def shoal(c='#FFC928', d='#FF8A24', seed=4):
    """Fifty small fish that turn together; they look along +z."""
    t = Racer('shoal'); t.most = 16000; r = np.random.RandomState(seed)
    for i in range(50):
        p = V3((r.normal(0, .75), r.normal(0, .42), r.normal(0, .85))); s = r.uniform(.75, 1.15); col = (c, d)[int(r.uniform() < .3)]
        t.rev([(-.20, .0001), (-.11, .045), (.0, .075), (.10, .062), (.17, .0001)] if s < 0 else [(-.20 * s, .012), (-.11 * s, .045 * s), (.0, .078 * s), (.10 * s, .062 * s), (.17 * s, .0001)], tuple(p), FRONT, col, PAINT, 7)
        t.plate([(0, 0), (-.10 * s, .075 * s), (-.07 * s, 0), (-.10 * s, -.075 * s)], .006, tuple(p + V3((0, 0, -.18 * s))), (0, 90, 0), .002, col, PAINT)
    return t

def turtle(c='#4FB58A', shell='#8A6A3A', d='#D8F2B0'):
    """A turtle that glides; it looks along +z."""
    t = Toy('turtle'); t.lump(shell, ell((0, .05, -.05), (.62, .30, .72)), k=.05, rough=.004, paint=[('#C79A55', [ball((x, .38, z), .17) for x, z in ((0, -.05), (.3, .2), (-.3, .2), (.3, -.34), (-.3, -.34), (0, .38), (0, -.5))], .05)])
    t.lump(c, ell((0, -.08, -.02), (.55, .17, .66)), ell((0, .04, .80), (.24, .22, .27)), k=.10, rough=.003, paint=[(d, [box((0, -.45, 0), (2, .3, 2), .05)], .2)])
    for q in S:
        t.lump(c, ell((q * .80, -.10, .30), (.46, .050, .17), (0, q * 24, -q * 14)), rough=.003, solid=False); t.lump(c, ell((q * .52, -.10, -.66), (.24, .045, .12), (0, -q * 40, 0)), rough=.003, solid=False)
        t.lump('white', ball((q * .15, .12, .99), .075), mat='gloss', rough=0, solid=False); t.lump('#10204A', ball((q * .17, .12, 1.045), .045), mat='gloss', rough=0, solid=False)
    return t

# ---- through the house, and past the graves of the toys ---------------------------------------------------------------------------------
def hall(half=5.4, deep=9.0):
    """A hall of the old house that the way goes through: along z, its middle at 0, its floor at 0. Portraits, shelves of books, chandeliers."""
    t = Racer('hall'); t.most = 30000; wall, wood, gold = '#7A5AA8', '#5A3458', '#FFC23A'; r = np.random.RandomState(5)
    for q in S:
        t.box((q * (half + .35), 2.4, 0), (.3, 2.8, deep), .06, None, wall, DULL); t.box((q * (half + .02), .55, 0), (.06, .65, deep), .02, None, wood, PAINT); t.box((q * (half + .02), 1.25, 0), (.10, .07, deep), .02, None, gold, PAINT)
        for k, z in enumerate((-6.0, -2.0, 2.0, 6.0)):
            x = q * (half - .02)
            if (k + (q > 0)) % 2:                                                                       # a portrait with great eyes
                t.box((x, 3.0, z), (.09, 1.15, .90), .05, None, gold, CHROME); t.box((q * (half - .09), 3.0, z), (.05, .98, .74), .02, None, '#2F4C78', DULL)
                skin = ('#FFD0A8', '#BFF2FF', '#C8F0A8', '#FFC0DA')[(k + (q > 0) * 2) % 4]; t.ball((q * (half + .02), 2.95, z), .52, skin, DULL, n=14); t.ball((q * (half + .02), 2.15, z), .50, '#8A3A5A', DULL, n=10)
                for s in S: t.ball((q * (half - .46), 3.08, z + s * .19), .15, '#FFFFFF', PAINT, n=10); t.ball((q * (half - .59), 3.08, z + s * .19), .075, '#1B1740', PAINT, n=8)
                t.tube([(q * (half - .48), 2.76 - .09 * math.sin(a), z + .17 * math.cos(a)) for a in np.linspace(0, math.pi, 9)], .032, '#4A1E55', PAINT, 6)
            else:                                                                                       # shelves full of books
                for y in (1.55, 2.55, 3.55, 4.55):
                    t.box((q * (half - .12), y, z), (.20, .05, 1.35), .01, None, wood, PAINT); b = z - 1.25
                    while b < z + 1.2: w = r.uniform(.07, .15); h = r.uniform(.30, .42); t.box((q * (half - .14), y + .05 + h, b + w), (.14, h, w * .86), .02, None, ('#E8506A', '#3FA0E0', '#FFC23A', '#4FC28A', '#C86BFF')[r.randint(5)], PAINT); b += 2 * w
        for z in (-deep, deep):                                                                          # the doorposts and their lanterns
            t.box((q * (half + .35), 2.6, z), (.55, 3.0, .35), .08, None, '#9A8ACC', DULL); t.ball((q * (half - .15), 4.3, z + .5 * np.sign(z)), .24, WARM, LAMP, n=10)
    for z in np.arange(-deep, deep + .1, deep / 3):                                                      # beams overhead, and the roof on them
        t.box((0, 5.55, z), (half + .6, .16, .22), .03, None, wood, PAINT)
    for q in S: t.box((q * half * .55, 6.35, 0), (half * .66, .14, deep + .3), .03, rotm((0, 0, -q * 24)), '#3B2F6E', DULL)
    for z in (-deep - .12, deep + .12):
        t.plate([(-half - .65, 0), (half + .65, 0), (.3, 2.55), (-.3, 2.35)], .10, (0, 5.6, z), None, .02, wall, DULL); _window(t, (0, 6.45, z + .14 * np.sign(z)), .55, .50) if z > 0 else t.box((0, 6.45, z - .14), (.55, .50, .03), .02, None, WARM, LAMP)
    for z in (-3.6, 3.6):                                                                                # chandeliers
        t.rod((0, 5.5, z), (0, 4.75, z), .04, c=gold, m=CHROME, n=6); t.ring((0, 4.6, z), .85, .06, UP, gold, CHROME, 24, 6)
        for i in range(8): a = i * math.tau / 8; p = (.85 * math.cos(a), 4.72, z + .85 * math.sin(a)); t.rod((p[0], 4.6, p[2]), p, .045, c='#FFF6E0', m=PAINT, n=6); t.ball((p[0], 4.86, p[2]), .11, WARM, LAMP, n=8)
        t.ball((0, 4.55, z), .20, '#8FE8FF', LAMP, n=10)
    t.rev([(-.07, .0001), (-.05, .85), (.03, .95), (.08, .0001)], (0, 7.9, deep - .2), FRONT, '#E9E1FF', PAINT, 26)
    return t

def toygrave(kind=0):
    """A funny stone for a toy that sleeps: round on top, an arrow or a face on it. 2 high."""
    t = Racer('toygrave'); c = ('#A8A2CC', '#8C9AC8', '#B8A8C8')[kind % 3]; tilt = rotm((0, 0, (7, -10, 4)[kind % 3]))
    t.plate([(-.52, -.8), (.52, -.8)] + [(.52 * math.cos(a), .25 + .52 * math.sin(a)) for a in np.linspace(0, math.pi, 13)], .13, (0, -.2, 0), tilt, .03, c, DULL); t.box((0, -.94, 0), (.72, .07, .32), .03, None, '#6C6A9E', DULL)
    if kind % 3 == 0: t.plate([(-.3, -.07), (.04, -.07), (.04, -.2), (.34, .03), (.04, .26), (.04, .13), (-.3, .13)], .02, (0, -.05, .15), tilt, .005, '#FFC23A', PAINT)
    else:
        for q in S: t.ball((q * .18, .06, .14), .085, '#1B1740', PAINT, n=8)
        t.tube([(.24 * math.cos(a), -.22 - .12 * math.sin(a) * (1 if kind % 3 == 1 else -.4), .16) for a in np.linspace(.1, math.pi - .1, 9)], .035, '#1B1740', PAINT, 6)
    return t

def candles():
    """Three candles on their own wax, their flames alight. 2 high."""
    t = Racer('candles')
    for x, z, h in ((0, 0, 1.3), (.42, .16, .8), (-.38, .22, .55)): t.rev([(0, .20), (h, .16), (h + .03, .0001)], (x, -1.0, z), UP, '#FFF0D0', DULL, 10); t.rev([(0, .05), (.14, .12), (.42, .0001)], (x, -.95 + h, z), UP, '#FFB03A', LAMP, 8)
    t.rev([(0, .72), (.08, .55), (.12, .0001)], (0, -1.0, .1), UP, '#FFF0D0', DULL, 14); return t

def bat(c='#2A1E55'):
    """A small round bat with wings spread; looks along +z."""
    t = Racer('bat'); t.ball((0, 0, 0), .24, c, DULL, n=10)
    for q in S:
        t.plate([(0, .12), (q * .55, .36), (q * 1.0, .14), (q * .80, -.02), (q * .66, .06), (q * .50, -.12), (q * .34, -.02), (q * .14, -.18)], .012, (q * .12, 0, 0), None, .003, c, DULL); t.ball((q * .09, .06, .21), .065, '#FFE27A', LAMP, n=7); t.rev([(0, .085), (.22, .0001)], (q * .13, .18, 0), UP, c, DULL, 6)
    return t

def book(c='#E8506A'):
    """An open book that flaps."""
    t = Racer('book')
    for q in S: t.box((q * .48, .06 * 1, 0), (.48, .06, .66), .02, rotm((0, 0, q * 14)), c, PAINT); t.box((q * .45, .16, 0), (.42, .035, .60), .02, rotm((0, 0, q * 14)), '#FFF6E0', DULL)
    return t

def blocktower(n=4, seed=0):
    """A tower of a child's building blocks, askew, a letter on each face, a pointed hat on top. A block is 2 across."""
    t = Racer('blocktower'); t.most = 9000; r = np.random.RandomState(seed + 7); cs = ('#FF4F6D', '#2EA0F2', '#FFB400', '#2FB45C', '#9B6BFF')
    y = -1.0
    for i in range(n):
        yaw = r.uniform(-16, 16); R = rotm((0, yaw, 0)); c = cs[(i + seed) % 5]; t.box((0, y + 1.0, 0), (1.0, 1.0, 1.0), .16, R, c, PAINT)
        for d in ((0, 0, 1), (1, 0, 0), (0, 0, -1), (-1, 0, 0)): a = R @ V3(d); t.box(tuple(V3((0, y + 1.0, 0)) + a * 1.0), (.68 if d[2] else .02, .68, .02 if d[2] else .68), .02, R, '#FFF6E0', DULL); t.ball(tuple(V3((0, y + 1.0, 0)) + a * 1.04), .30, cs[(i + seed + 2) % 5], PAINT, n=8)
        y += 2.0
    _cone_roof(t, (0, y, 0), 1.25, 2.0, cs[(seed + 3) % 5]); return t

def gear(c='#FFC23A', teeth=12):
    """A great toy gear that stands upright. 2 across the hub line, 2 high."""
    t = Racer('gear'); t.ring((0, 0, 0), .72, .17, FRONT, c, PAINT, 36, 8)
    for i in range(teeth): a = i * math.tau / teeth; d = V3((math.cos(a), math.sin(a), 0)); t.rod(tuple(d * .8), tuple(d * 1.02), .13, .10, c=c, m=PAINT, n=8)
    for i in range(4): a = i * math.pi / 2 + .4; t.rod((0, 0, 0), (.7 * math.cos(a), .7 * math.sin(a), 0), .09, c=c, m=PAINT, n=8)
    t.ball((0, 0, 0), .24, '#FF4F6D', PAINT, n=12); return t

def rainbow(R=30.0):
    """Seven bows of light, the line from foot to foot along x."""
    t = Racer('rainbow'); t.most = 9000
    for k, c in enumerate(('#FF5A5A', '#FF9A3C', '#FFE14A', '#5FD873', '#48C8F0', '#5A7CF0', '#A86BE8')):
        r = R - k * .9; t.tube([(r * math.cos(a), r * math.sin(a), 0) for a in np.linspace(math.pi, 0, 49)], .48, c, LAMP, 6)
    return t

def kite(c='#FF4F6D', d='#FFC928'):
    t = Racer('kite'); t.plate([(0, 1.0), (.62, .3), (0, -.6), (-.62, .3)], .02, (0, 0, 0), None, .004, c, PAINT); t.plate([(0, .7), (.34, .3), (0, -.2), (-.34, .3)], .02, (0, 0, .02), None, .004, d, PAINT)
    t.tube([(.12 * math.sin(u * 9), -.6 - u * 2.4, .1 * math.sin(u * 5)) for u in np.linspace(0, 1, 20)], .02, '#FFFFFF', PAINT, 4)
    for i in range(1, 5): y = -.6 - i * .55; x = .12 * math.sin(i * .23 * 9); [t.plate([(0, 0), (q * .16, .08), (q * .16, -.08)], .008, (x, y, 0), None, .002, d if i % 2 else c, PAINT) for q in S]
    return t
