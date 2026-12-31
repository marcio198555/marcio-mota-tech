"""The temple in the jungle (5.0): giant trees, ferns, banana plants, guardians and ruins of stone, torches, a pyramid with a passage. Feet on y = -1 unless said otherwise."""
from carkit import *
import toykit as K
from toykit import Toy, ell, ball, cone, cap, cyl, tor, tube, curve, cut, half, keep, ext
S = (1, -1); UP, FRONT = (0, 1, 0), (0, 0, 1)
STONE, DSTONE, LSTONE, MOSS, GOLD = '#A9A58E', '#7E7C6A', '#C6C1A6', '#6FA23F', '#FFBE3D'
def bigtree(seed=0):
    t = Toy('bigtree'); r = np.random.RandomState(seed + 5); L = [cap((0, -1, 0), (.04, .30, .02), .105, .075)]
    for i in range(5): a = i * 1.256 + seed; L.append(tube(curve([(.03 * math.cos(a), -.52, .03 * math.sin(a), .055), (.12 * math.cos(a), -.80, .12 * math.sin(a), .055), (.30 * math.cos(a), -1.0, .30 * math.sin(a), .035)]), .02))
    for i in range(4): a = i * 1.57 + .5 + seed; L.append(tube(curve([(0, .10 + .05 * i, 0, .045), (.22 * math.cos(a), .32, .22 * math.sin(a), .035), (.42 * math.cos(a), .46, .42 * math.sin(a), .022)]), .02))
    t.lump('#7A5A3E', *L, k=.05, rough=.02, freq=7, paint=[('#5F8F3C', [K.box((-.1, -.6, .1), (.08, .5, .10), .05)], .06)])
    B = [ell((.44 * math.cos(a), .50 + r.uniform(-.05, .06), .44 * math.sin(a)), (r.uniform(.30, .38), .17, r.uniform(.30, .38))) for a in np.arange(6) * 1.05 + seed] + [ell((0, .66, 0), (.52, .20, .52)), ell((.10, .82, -.05), (.32, .15, .32))]
    t.lump(('#3E9A46', '#4BA83F', '#2F8C4C')[seed % 3], *B, k=.10, rough=.045, freq=6, paint=[('#8FD14F', [ell((0, .92, 0), (.6, .16, .6)), *[ell((.44 * math.cos(a), .66, .44 * math.sin(a)), (.24, .08, .24)) for a in np.arange(6) * 1.05 + seed]], .10)])
    for i in range(7): a = i * .9 + seed; q = r.uniform(.34, .62); l = r.uniform(.30, .75); t.lump('#5E9C3A', cap((q * math.cos(a), .44, q * math.sin(a)), (q * math.cos(a) + .02, .44 - l, q * math.sin(a)), .013, .008), rough=0)
    return t
def fern(c='#4FAE48', d='#9BDD5B'):
    t = Toy('fern')
    for i in range(9): a = i * .698; l = .80 if i % 2 else .95; P = [(l * u * math.cos(a), -1 + .85 * math.sin(u * 2.1) * (.9 if i % 2 else 1.05), l * u * math.sin(a), .022 + .075 * math.sin(math.pi * min(1, .12 + u * .9))) for u in np.linspace(0, 1, 7)]; t.lump(c if i % 2 else d, tube(P, .02), k=.02, rough=.02, freq=24)
    return t
def banana():
    t = Toy('banana'); t.lump('#8FB64A', cap((0, -1, 0), (0, -.25, 0), .09, .07), rough=.006)
    for i in range(7): a = i * .9; h = .75 + .25 * (i % 3) / 2; P = [(.72 * u * math.cos(a), -.32 + 1.15 * h * math.sin(u * 2.0), .72 * u * math.sin(a), .03 + .115 * math.sin(math.pi * min(1, .1 + .92 * u))) for u in np.linspace(0, 1, 7)]; t.lump('#49B24C' if i % 2 else '#7CCB4B', tube(P, .02), rough=.006, k=.02)
    return t
def blossom(c='#FF4F8A', d='#FFC93A'):
    t = Toy('blossom'); t.lump('#3B9449', ball((0, -.62, 0), .46), ball((-.40, -.74, .10), .30), ball((.40, -.70, .04), .33), ball((.08, -.74, -.34), .30), ball((.05, -.72, .36), .28), k=.10, rough=.035, freq=7)
    for i in range(11): a = i * 2.4; y = -.58 + .24 * math.sin(i * 1.9); q = .50 - .2 * max(0, y + .5); p = V3((q * math.cos(a), y, q * math.sin(a))); t.lump(c, *[ball(tuple(p + V3((.055 * math.cos(b), .055 * math.sin(b), .03 * math.cos(b + a)))), .045) for b in np.arange(5) * 1.257], k=.02, rough=0); t.lump(d, ball(tuple(p * 1.06), .03), rough=0)
    return t
def stone(seed=0): return __import__('t_props_island').rock(seed, '#8E8F7C', '#7FAE4A')
def block(t, p, h, R_=None, c=STONE, b=.05): t.box(p, h, b, R_, c, DULL)
def guardian(seed=0):
    """A fox of stone with an arrow for a crown, half a word of the game in its chest. 2 high."""
    t = Toy('guardian'); t.lump(STONE, K.box((0, -.86, 0), (.50, .14, .44), .04), rough=.012, freq=9, paint=[(MOSS, [K.box((0, -.72, 0), (1, .03, 1), .02)], .05)])
    t.lump(LSTONE if seed % 2 else STONE, ell((0, -.30, 0), (.34, .46, .30)), ell((0, .30, .04), (.40, .34, .34)), cone((-.25, .66, 0), .15, .02, .20, .03, (0, 0, 12)), cone((.25, .66, 0), .15, .02, .20, .03, (0, 0, -12)), ell((0, .20, .34), (.17, .12, .14)), cap((-.22, -.62, .26), (-.22, -.34, .20), .10, .10), cap((.22, -.62, .26), (.22, -.34, .20), .10, .10), k=.06, rough=.014, freq=8, paint=[(MOSS, [ell((.16, .72, -.05), (.30, .16, .3)), ell((-.3, -.5, -.1), (.16, .3, .25))], .10), (DSTONE, [K.box((0, -.02, 0), (1, .018, 1), .01), K.box((0, .52, .3), (.30, .012, .2), .01)], .012)])
    [t.lump(GOLD, ell((q * .155, .34, .355), (.065, .075, .03)), rough=0, mat='gloss') for q in S]; t.lump('#4A4A40', ball((0, .25, .47), .05), rough=0); P = [(-.05, -.16), (.05, -.16), (.05, 0), (.13, 0), (0, .15), (-.13, 0), (-.05, 0)]; t.lump(GOLD, ext((0, -.30, .27), P, .05, .015), rough=0, mat='gloss'); return t
def column(broken=0):
    t = Racer('column'); H = (1.0, .1, -.35)[broken]; t.box((0, -.92, 0), (.30, .08, .30), .03, None, STONE, DULL); y = -.84; i = 0
    while y < H - .05: h = min(.26, (H - y) / 1); t.rev([(y, .20), (y + .02, .225), (y + h - .02, .225), (y + h, .20)], ((i % 3 - 1) * .012, 0, (i % 2) * .012), UP, (STONE, LSTONE, '#9C987F')[i % 3], DULL, 12); y += h; i += 1
    if not broken: t.box((0, H + .05, 0), (.31, .07, .31), .03, None, LSTONE, DULL)
    t.ball((.10, y, .05), (.16, .05, .14), MOSS, DULL, n=9); return t
def wall(seed=0):
    """A bit of an old wall, 4 long along x, real lengths, foot on 0."""
    t = Racer('wall'); r = np.random.RandomState(seed)
    for j in range(4):
        x = -2 + (.35 if j % 2 else 0)
        while x < 1.9:
            w = r.uniform(.55, .95); keep_ = j < 2 or r.uniform() < (.75, .4)[j - 2]
            if keep_: t.box((x + w / 2, .28 + j * .54, r.uniform(-.03, .03)), (w / 2 - .015, .26, .34), .05, rotm((0, r.uniform(-2, 2), 0)), (STONE, LSTONE, '#9C987F', DSTONE)[r.randint(4)], DULL)
            x += w
    [t.ball((r.uniform(-1.8, 1.8), 1.12 + .5 * r.uniform(), 0), (r.uniform(.25, .5), .09, .36), MOSS, DULL, n=9) for _ in range(5)]; return t
def torch():
    """Its fire is at (0, 1.25, 0); foot on 0."""
    t = Racer('torch'); t.box((0, .10, 0), (.22, .10, .22), .03, None, STONE, DULL); t.rod((0, .1, 0), (0, .95, 0), .06, .05, c='#7A5638', m=DULL, n=7); t.rev([(.90, .07), (1.05, .17), (1.10, .18), (1.10, .0001)], (0, 0, 0), UP, '#5B5A4C', DULL, 12); t.ball((0, 1.22, 0), (.13, .20, .13), '#FF9A2E', LAMP, n=9); t.ball((0, 1.30, 0), (.075, .20, .075), '#FFE48A', LAMP, n=8); return t
def pyramid(X=(19.0, 3.1), Z=(17.0, 2.9), n=5, h=2.7, gate=4.1):
    """The temple: steps of blocks, a passage along x through its two lowest steps, stairs towards +z, a shrine on top. The floor at y = 0."""
    t = Racer('pyramid'); r = np.random.RandomState(2); C_ = (STONE, LSTONE, '#9C987F', '#B4AF96')
    for i in range(n):
        a, b, y0, y1 = X[0] - X[1] * i, Z[0] - Z[1] * i, h * i, h * (i + 1); m = (y0 + y1) / 2
        if y1 <= 2 * h + .01: [t.box((0, m, q * (gate + b) / 2), (a - .35, h / 2, (b - gate) / 2 - .02), .03, None, DSTONE, DULL) for q in S]
        else: t.box((0, m, 0), (a - .35, h / 2, b - .35), .03, None, DSTONE, DULL)
        for j in range(2):                               # blocks, two rows on every step
            y = y0 + h * (.25 + .5 * j); hh = h / 4 - .02
            for q in S:
                x = -a + (.0 if j else .7)
                while x < a - .2: w = min(r.uniform(1.6, 2.6), a - x); t.box((x + w / 2, y, q * (b - .28 + r.uniform(0, .05))), (w / 2 - .03, hh, .30), .06, None, C_[r.randint(4)], DULL); x += w
                z = -b + (.0 if j else .6)
                while z < b - .2:
                    w = min(r.uniform(1.6, 2.6), b - z); zz = z + w / 2
                    if y1 <= 2 * h + .01 and abs(zz) < gate + w / 2: z0_, z1_ = z, z + w; seg = [(z0_, min(z1_, -gate)), (max(z0_, gate), z1_)]
                    else: seg = [(z, z + w)]
                    for s0, s1 in seg:
                        if s1 - s0 > .3: t.box((q * (a - .28 + r.uniform(0, .05)), y, (s0 + s1) / 2), (.30, hh, (s1 - s0) / 2 - .03), .06, None, C_[r.randint(4)], DULL)
                    z += w
        [t.box((0, y1 + .06, q * (b - .45)), (a + .08, .10, .62), .04, None, LSTONE, DULL) for q in S]
        if i: [t.box((q * (a - .45), y1 + .06, 0), (.62, .10, b + .08), .04, None, LSTONE, DULL) for q in S]
        else: [t.box((q * (a - .45), y1 + .06, e * (gate + b + .08) / 2), (.62, .10, (b + .08 - gate) / 2), .04, None, LSTONE, DULL) for q in S for e in S]      # the door stays open
        for _ in range(9): q = r.randint(2) * 2 - 1; e = r.uniform(-1, 1); p = (e * a * .9, y1 + .14, q * (b - .7)) if r.uniform() < .5 else (q * (a - .7), y1 + .14, e * b * .9); t.ball(p, (r.uniform(.6, 1.5), .13, r.uniform(.5, .9)), MOSS, DULL, n=9)
    # the passage: walls of blocks, signs that glow in them, ceiling, portals with an arrow of gold
    for q in S:
        for j in range(4):
            x = -X[0] + .4 + (.0 if j % 2 else .8)
            while x < X[0] - .5: w = min(r.uniform(1.7, 2.7), X[0] - .4 - x); t.box((x + w / 2, .68 + 1.34 * j, q * (gate + .10 - r.uniform(0, .05))), (w / 2 - .03, .64, .16), .05, None, ('#8F8C78', '#A19D87', '#7E7C6A', '#97937C')[r.randint(4)], DULL); x += w
        for k in range(6): x = -14.4 + 5.76 * k; t.emblem(None, (x, 3.35, q * (gate - .07)), (0, 0, -q), 1.05, c='#58F0CF' if k % 2 else GOLD, m=LAMP, turn=(0, 90, 180, 270)[(k + (q > 0)) % 4], lift=.03)
    # the ceiling: slabs, so that the torches light it, held by beams on brackets, an arrow of light on each, green that hangs down
    t.box((0, 2 * h + .16, 0), (X[0] - X[1] - .2, .10, gate + .3), .03, None, '#6C6A5A', DULL); L_ = X[0] - X[1] - .2; n_ = 17; w_ = L_ / n_; g_ = (gate + .3) / 4
    for i in range(n_):
        for j in range(4): t.box((-L_ + w_ * (2 * i + 1), 2 * h - .10 + r.uniform(-.03, .03), -gate - .3 + g_ * (2 * j + 1)), (w_ - .03, .15, g_ - .03), .05, None, ('#8F8C78', '#A19D87', '#7E7C6A', '#97937C')[r.randint(4)], DULL)
    for i, x in enumerate((-13.0, -7.0, -1.0, 5.0, 11.0)):
        for j in range(5): t.box((x, 2 * h - .62, (j - 2) * (2 * gate + .1) / 5), (.36, .36, (gate + .05) / 5 - .02), .07, None, (LSTONE, STONE)[(i + j) % 2], DULL)
        for q in S: t.box((x, 2 * h - 1.20, q * (gate - .42)), (.31, .22, .46), .07, None, STONE, DULL); t.box((x, 2 * h - 1.58, q * (gate - .20)), (.27, .17, .26), .06, None, LSTONE, DULL); [t.box((x, .62 + 1.22 * j, q * (gate - .02)), (.33, .59, .20), .06, None, (STONE, LSTONE, '#9C987F')[(i + j) % 3], DULL) for j in range(3)]
        t.emblem(None, (x - .38, 2 * h - .62, 0), (-1, 0, 0), .56, c=GOLD, m=LAMP, lift=.03)
        for j in range(4):
            z = r.uniform(.9, gate - .7) * (1 if (i + j) % 2 else -1); l = r.uniform(.45, 1.25); P_ = [V3((x + .10 * math.sin(3 * u + j), 2 * h - .95 - l * u, z + .08 * math.sin(4 * u + i))) for u in np.linspace(0, 1, 5)]; t.tube(P_, .028, '#4E8F3A', DULL, 5)
            for k, p in enumerate(P_[1:]): t.ball(p + V3((.07 * (-1) ** k, 0, .05 * (-1) ** (k + j))), (.10, .055, .085), ('#6FBF45', '#4FA53C')[k % 2], DULL, n=6)
    for q in S:
        x = q * (X[0] + .25); [t.box((x, h * 1.0, s * (gate + .55)), (.70, h, .62), .08, None, LSTONE, DULL) for s in S]; t.box((x, 2 * h + .55, 0), (.78, .75, gate + 1.35), .10, None, LSTONE, DULL); t.box((x, 2 * h + 1.45, 0), (.60, .30, gate + .7), .08, None, STONE, DULL)
        t.emblem(None, (x + q * .80, 2 * h + .55, 0), (q, 0, 0), 1.15, c=GOLD, m=PAINT, lift=.05); [t.box((x + q * .74, 2 * h + .55, s * z), (.06, .34, .34), .05, None, GOLD if k % 2 else '#3FA58E', PAINT) for s in S for k, z in enumerate((1.5, 2.6, 3.7))]
        [t.ball((x, 2 * h + 1.78, z), (.55, .16, .9), MOSS, DULL, n=9) for z in (-3.1, .6, 3.4)]
    # stairs, balustrades, the shrine
    k = 22; H = h * n; z1, z0 = Z[0] + 3.2, Z[0] - Z[1] * (n - 1) - .6
    for i in range(k): f = i / k; t.box((0, H * (i + .5) / k / 1.0, z1 + (z0 - z1) * f - .3), (2.5, H / k / 2 + .28, .62), .03, None, C_[i % 2], DULL)
    for q in S: A, B = V3((q * 2.95, .35, z1 + .2)), V3((q * 2.95, H + .35, z0 + .2)); d = B - A; F_ = turnto(d); t.box((A + B) / 2, (.32, .42, np.linalg.norm(d) / 2), .06, F_, LSTONE, DULL)
    a, b = X[0] - X[1] * n + 1.6, Z[0] - Z[1] * n + 1.6
    for q in S:
        for s in S: t.box((q * (a - .3), H + 1.35, s * (b - .3)), (.42, 1.35, .42), .06, None, STONE, DULL)
    t.box((0, H + 2.95, 0), (a + .5, .28, b + .5), .08, None, LSTONE, DULL); t.box((0, H + 3.5, 0), (a - .2, .32, b - .2), .08, None, STONE, DULL); t.box((0, H + 4.0, 0), (a - .9, .25, b - .9), .06, None, LSTONE, DULL); P = np.array(rounded(np.array(ARROW) * 2.6, .1, 3)); t.plate(P, .22, (0, H + 1.55, 0), None, .06, GOLD, LAMP); t.box((0, H + .25, 0), (.8, .25, .5), .05, None, DSTONE, DULL); return t
def bird(c='#F03C3C', d='#2F8CF0', e='#FFC93A'):
    t = Toy('parrot'); t.lump(c, ell((0, 0, .05), (.13, .12, .34)), ball((0, .05, .38), .12), k=.05, rough=0); t.lump(e, cone((0, .04, .53), .05, .01, .07, .01, (90, 0, 0)), rough=0); t.lump(d, ell((0, -.01, -.52), (.07, .03, .34)), rough=0)
    for q in S: t.lump(d, ell((q * .48, .04, .04), (.42, .03, .17), (0, q * 10, 0)), rough=0, paint=[(e, [ell((q * .30, .06, .10), (.20, .05, .12))], .04), (c, [ell((q * .16, .06, .06), (.14, .05, .16))], .04)])
    return t
