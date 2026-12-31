"""The hills of sugar (5.0), sixth circuit: a road of waffle with icing, through rings of dough, twice round a giant cake and down over a bridge, past houses of gingerbread and a river of chocolate."""
from c_kit import *
import t_props_sweet as M, t_food
from t_props_sweet import PINK, MINT, LEMON, SKY, LILAC, RED, CREAM, CHOC
import t_foliage as G
S__ = (1, -1)
PTS = [(-26, 46, 2, 3.6), (0, 46.5, 2.2, 3.6), (24, 44.5, 2, 3.5), (44, 37, 2.3), (56, 23, 3.0), (58, 6, 3.9), (52, -10, 4.9), (42, -27, 6.0), (24, -37, 7.0), (5, -31, 8.0), (-4, -15, 9.0), (2, 3, 10.2), (18, 9, 11.3), (34, 2, 12.4), (38, -13, 13.2), (28, -25, 13.7), (11, -26, 13.6, 2.8), (-7, -30, 12.6, 2.8), (-26, -36, 10.4), (-46, -37, 7.8), (-62, -27, 5.6), (-65, -10, 4.2), (-54, 2, 3.3), (-38, 5, 2.9), (-28, 14, 2.7), (-34, 25, 2.4), (-50, 28, 2.2), (-65, 31, 2), (-68, 40, 2), (-58, 47.5, 2), (-43, 47, 2, 3.5)]
RIV = [(-120, 4), (-98, 8), (-70, 13), (-46, 17), (-28, 19.5), (-10, 25), (3, 34), (9, 46), (13, 60), (15, 90)]
CAKE = (17.5, -13.0)
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#FFE6F2'), (0, '#FFEAF3'), (.04, '#FFD6EA'), (.12, '#E9CDFB'), (.27, '#B7D3FF'), (.56, '#7DB6FA'), (1, '#4E8DEB')]
    L = Light((40, 42, 4.7, '#FFF0D8'), ('#C9D8FF', '#FFDCEB', 1.02), sky, [('#FFF3C8', 20, .36), ('#FFD0E4', 3.2, .16)], '#FFE6F1', 1.0); C = Course('sweet', T, L, (-96, -82, 96, 80), sea=0.0, fog=(190, 1.35), seed=17); rnd = C.rnd; C.green('sweet', grass=('grass1', 'grass0'), flowers=(('daisy', '#FFFFFF'), ('tulip', '#FF6FA8'), ('corn', '#7FB4FF'), ('clover', '#FFB0DC'), ('butter', '#FFE066'), ('tulip', '#B98CFF')), many=7.0, size=.50)
    from scipy.spatial import cKDTree as KD
    a = np.array(RIV, float); t = np.r_[0, np.cumsum(np.hypot(*np.diff(a, axis=0).T))]; q = np.linspace(0, t[-1], 500); f_ = CubicSpline(t, a); RP = f_(q); rk = KD(RP)
    river = lambda x, z: rk.query(np.stack([np.ravel(x), np.ravel(z)], 1))[0].reshape(np.shape(x)); rim = lambda x, z: ((np.abs(x) / 96) ** 4 + (np.abs(z + 1) / 81) ** 4) ** .25
    bump = lambda x, z, a, b, r, h: h * np.sqrt(np.clip(1 - ((x - a) ** 2 + (z - b) ** 2) / r ** 2, 0, 1)) ** .8
    SC = [(-60, -58, 17, 9), (-18, -64, 19, 12), (30, -66, 18, 10), (68, -52, 19, 11), (82, -8, 17, 10), (80, 34, 16, 8), (50, 66, 18, 9), (-32, 70, 17, 7), (-84, 62, 18, 10), (-88, -26, 16, 9), (-20, -8, 11, 4.4), (-44, -14, 11, 4.0), (32, 22, 9, 3.0), (-14, 34, 6, 1.8), (-86, 22, 12, 6)]      # scoops of ice
    def natural(x, z):
        x, z = np.asarray(x, float), np.asarray(z, float); n1, n2 = noise(x, z, 1 / 27, 2), noise(x, z, 1 / 8, 3); h = 1.7 + (n1 - .45) * 1.6 + (n2 - .5) * .25
        for a_, b_, r_, h_ in SC: h = np.maximum(h, 1.0 + bump(x, z, a_, b_, r_, h_))
        d = np.hypot(x - CAKE[0], z - CAKE[1]); an = np.arctan2(z - CAKE[1], x - CAKE[0]); w = .35 * np.sin(an * 9); tier = 1.8 + 3.4 * S_(29.5, 28.0, d + w) + 4.2 * S_(24.5, 23.2, d + w) + 4.3 * S_(17.0, 15.8, d + w * .6); h = np.where(d < 31, np.maximum(h, tier), h)
        h = h + 3.5 * S_(.90, 1.0, rim(x, z)); r = river(x, z); h = h * S_(3.0, 7.0, r) + -1.7 * (1 - S_(3.0, 7.0, r)); return h
    C.natural = natural
    ICE = [('#FF9CC8', '#FFC2DD'), ('#A6EBD2', '#CFF7E8'), ('#FFE9A8', '#FFF6D6'), ('#C9B0FF', '#E2D4FF'), ('#A9DBFF', '#D2EEFF'), ('#8A5A3C', '#B07C55')]
    def colour(x, z, h, slope, e, f):
        a, b, d = noise(x, z, 1 / 19, 5), noise(x, z, 1 / 5, 6), noise(x, z, 1 / 1.6, 7); fine = noise(x, z, 1 / .6, 8); sw = .5 + .5 * np.sin((x * .35 + z * .5) * .85 + 5.0 * a + 1.6 * b)
        col = mix(mix(lin('#86DDAE'), lin('#ACEBBC'), a), lin('#FFE6B8'), .55 * S_(.62, .74, sw)); col = mix(col, lin('#FFA9CD'), .60 * S_(.36, .24, sw) * S_(.35, .6, a)); col = mix(col, lin('#FFFFFF'), .22 * S_(.62, .9, d))
        for i, (a_, b_, r_, h_) in enumerate(SC):       # every hill is a scoop of its own
            q_ = np.hypot(x - a_, z - b_) / r_; c0, c1 = ICE[i % 6]; w = S_(1.02, .94, q_ + .05 * (b - .5)); c = mix(lin(c0), lin(c1), .25 + .6 * S_(.35, .75, .6 * b + .4 * d)); c = mix(c, lin('#FFFFFF') if i % 6 != 5 else lin('#F3DDC4'), .5 * S_(.6, .75, noise(x, z, 1 / 3.4, 40 + i)) * .6); drip = q_ + .07 * np.sin(np.arctan2(z - b_, x - a_) * 11 + i); c = mix(c, lin(('#7A4328', '#FF6FAE', '#FFFFFF')[i % 3]), S_(.56, .52, drip)); col = mix(col, c, w)
        d_ = np.hypot(x - CAKE[0], z - CAKE[1]); an = np.arctan2(z - CAKE[1], x - CAKE[0]); on = S_(30.2, 29.6, d_); wall = S_(.9, 1.6, slope); y = h + .35 * np.sin(an * 26) + .25 * np.sin(an * 41 + 1); side = mix(lin('#F6CF8A'), lin('#E9B768'), S_(.4, .6, .5 + .5 * np.sin(h * 5.2))); side = mix(side, lin('#FF7DB5'), S_(3.5, 3.7, y) * S_(5.8, 5.6, y)); side = mix(side, lin('#7A4328'), S_(7.2, 7.4, y) * S_(10.2, 10.0, y)); side = mix(side, lin('#FFFFFF'), S_(11.6, 11.8, y)); top = np.where((d_ < 16.6)[..., None], mix(lin('#FFF6EC'), lin('#FFE3EE'), a), np.where((d_ < 24)[..., None], mix(lin('#8A5033'), lin('#A06543'), a), mix(lin('#FF9CC8'), lin('#FFB9D8'), a)))
        ck = mix(top, side, wall); ck = mix(ck, lin('#FFFFFF'), .55 * S_(.5, .7, d) * (1 - wall) * .35); col = mix(col, ck, on)
        r = river(x, z); bank = S_(8.4, 6.6, r + .6 * (b - .5)); col = mix(col, mix(lin('#F3D3A2'), lin('#E3B577'), d), bank * S_(7.4, 6.4, r + .4 * (d - .5))); col = mix(col, mix(lin('#7A4328'), lin('#8E5434'), b), S_(.40, .05, h) * S_(9, 7, r)); col = mix(col, mix(lin('#F7E2B8'), lin('#EBC68C'), d), .75 * S_(1.0 + .7 * b, .1, e))
        return np.clip(col * (1 + .08 * (fine - .5))[..., None], 0, 1), np.zeros(np.shape(x)), np.clip(S_(.5, .05, h) * S_(9, 7, r) * .9, 0, 1)
    C.colour = colour
    def meadow(x, z, h, slope, e, kind):
        hills = np.min([np.hypot(x - a_, z - b_) / r_ for a_, b_, r_, h_ in SC], 0); return S_(.7, 1.0, h) * S_(30.8, 32.4, np.hypot(x - CAKE[0], z - CAKE[1])) * S_(1.0, 1.10, hills) * S_(7.4, 8.8, river(x, z)) * S_(1.0, .6, slope), .10 + .42 * S_(.45, .75, noise(x, z, 1 / 9, 77)), .10 + .42 * S_(.45, .7, noise(x, z, 1 / 7, 71)), noise(x, z, 1 / 11, 78)
    C.meadow = meadow; g_ = lambda x, z: float(natural(np.array([float(x)]), np.array([float(z)]))[0]); H_ = lambda x, z: float(C.height(np.array([x]), np.array([z]))[0]); look = looker(T); th = C.things
    # bridges: twice over the chocolate, once over the road below (from the cake to the hills)
    r_ = river(T.p[:, 0], T.p[:, 2]); wet = r_ < 6.6; s = np.arange(T.n) * T.ds; hi = (K_[16] + 1.0, K_[18] - 1.0); over = T.span(*hi, 0) > 0; T.on = 1 - np.maximum(gaussian_filter1d(wet * 1.0, 1.2, mode='wrap') > .4, T.span(hi[0], hi[1], 3)); T.kind = np.full(T.n, -4.0); side_ = np.where(wet | over, -.15, 3.0); T.left, T.right = side_, side_.copy()
    runs = []; idx = np.where(wet)[0]
    for i in idx:
        if runs and i - runs[-1][1] <= 2: runs[-1][1] = i
        else: runs.append([i, i])
    for a, b in runs + [[int(hi[0] / T.ds), int(hi[1] / T.ds)]]:
        a, b = a * T.ds, b * T.ds
        for q in np.arange(a - .5, b + .6, 1.0): p, F_ = T.pose(q); th.box(p - F_[:, 1] * .26, (float(T.hw[T.i(q)]) + .26, .16, .53), .06, F_, '#8A4B28' if int(q) % 2 else '#A5623A', PAINT)
        for d in S__:
            P = [T.pose(q, d * (float(T.hw[T.i(q)]) + .20), .62)[0] for q in np.arange(a - .5, b + .6, .8)]; M.twist(th, P, .11, len(P) * .35, (RED, 'white'), 8, per=10)
            for q in np.arange(a - .5, b + .6, 2.4): p, F_ = T.pose(q, d * (float(T.hw[T.i(q)]) + .20)); th.tube([p - F_[:, 1] * .2, p + F_[:, 1] * .62], .10, 'white', PAINT, 7); th.ball(p + F_[:, 1] * .80, .17, (PINK, MINT, LEMON)[int(q / 2.4) % 3], PAINT, n=8)
        n = max(1, int((b - a) / 7))
        for i in range(n + 1):
            q = a + 1 + (b - a - 2) * i / n; p, F_ = T.pose(q); g = g_(p[0], p[2])
            if p[1] - g > 1.2 and (hi[0] * .99 > q or not (np.hypot(T.p[~over, 0] - p[0], T.p[~over, 2] - p[2]).min() < 4.6 and q > hi[0] + 6 and q < hi[1] - 6)): [M.twist(th, [p + F_[:, 0] * d * 2.0 - (0, .4, 0), V3((*(p + F_[:, 0] * d * 2.0)[:1], (p[1] + g) / 2, (p + F_[:, 0] * d * 2.0)[2])), V3(((p + F_[:, 0] * d * 2.0)[0], g - .4, (p + F_[:, 0] * d * 2.0)[2]))], .34, (p[1] - g) * .22, (PINK, 'white'), 8) for d in S__]
    start(C, K_[0] + 7, stands=((-9, PINK, 9, 4, -1, 7.9), (12, '#7A5CE0', 8, 4, -1, 7.7), (2, '#29B7A8', 9, 3, 1, 7.6)), flags=(-20, 12, 5.4, 1, 6.0), c='#F0509A'); bends(C, ('#F0509A', '#29B7A8'), (PINK, 'white'), skip=lambda i: over[i] or wet[i])
    # rings of dough over the road, the sweets on the cake, houses
    for i, q in enumerate((K_[3] - 4, K_[7] + 4, K_[20] + 6, K_[26] + 2)): p, F_ = T.pose(q, 0, 0); C.solid(M.ringcake((PINK, '#7A4328', '#FFFFFF', LILAC)[i], i), p[0], p[2], 7.6, R=F_, y=p[1] + 2.6 - 7.6, take=2)
    top = H_(*CAKE); C.solid(t_food.TOYS['strawberry']() if hasattr(t_food, 'TOYS') else t_food.strawberry(), CAKE[0], CAKE[1], 4.6, 150, y=top - .3, take=4.5)
    for i in range(12): a = i * math.tau / 12; C.solid(M.cream(), CAKE[0] + 9.8 * math.cos(a), CAKE[1] + 9.8 * math.sin(a), 1.25, i * 30, sink=.04, take=1.0)
    for i in range(9): a = i * math.tau / 9 + .2; x, z = CAKE[0] + 6.8 * math.cos(a), CAKE[1] + 6.8 * math.sin(a); y = H_(x, z); M.twist(th, [(x, y - .1, z), (x, y + 1.2, z), (x, y + 2.4, z)], .17, 2.2, ((SKY, 'white'), (PINK, 'white'), (LEMON, 'white'))[i % 3], 8); th.ball((x, y + 2.72, z), (.13, .24, .13), '#FFC04A', LAMP, n=8)
    for i, (x, z, yaw, k) in enumerate(((-13, 57, 170, PINK), (24, 56, 190, MINT), (40, 49, 215, LEMON), (-24, 4, 60, LILAC), (-49, 13, 10, SKY), (70, 14, -80, PINK), (-74, -44, 60, MINT), (-52, 38, 175, LEMON), (36, 27, -30, SKY))): C.free(x, z, 2.6, .9) and C.solid(M.ginger(k, 'white', i), x, z, 1.0, yaw, sink=.03, take=2.8)
    food = t_food.TOYS if hasattr(t_food, 'TOYS') else {k: getattr(t_food, k) for k in ('cupcake', 'icecream', 'donut', 'cake', 'cherries') if hasattr(t_food, k)}
    for n_, x, z, q, yaw in (('cupcake', -42, -56, 5.0, 10), ('icecream', 62, -30, 5.4, -40), ('cupcake', 76, 52, 5.2, -130), ('cake', -76, 8, 4.0, 90), ('icecream', -10, 66, 4.6, 180), ('cherries', 58, 50, 3.6, 200), ('donut', -78, 48, 3.8, 110), ('cupcake', 2, -56, 4.6, 0)):
        if n_ in food: C.solid(food[n_](), x, z, q, yaw, sink=.04, take=q * .7)
    # canes and lollipops along the road, fences of wafers
    for i, c in enumerate(((RED, 'white'), ('#2FB36A', 'white'), (PINK, LEMON))): C.prop(f'cane{i}', M.cane(*c), tris=(1700, 640, 200), thin=0)
    for i, c in enumerate((((PINK, 'white'), MINT), ((SKY, 'white'), RED), ((LEMON, '#FF9A3C'), LILAC), ((LILAC, 'white'), LEMON))): C.prop(f'lolly{i}', M.lolly(*c), tris=(1500, 560, 170), thin=0)
    k = 0
    for q in np.arange(6, T.L, 8.5):
        for d in S__:
            k += 1; i = T.i(q)
            if side_[i] < 0: continue
            p, F_ = T.pose(q, d * (float(T.hw[i]) + 2.3)); yaw = math.degrees(math.atan2(*(F_[:, 2])[[0, 2]])) + (0 if d > 0 else 180)
            if C.free(p[0], p[2], .5, 1.0): C.put(f'cane{k % 3}' if k % 4 else f'lolly{k % 4}', p[0], p[2], 1.5 if k % 4 else 1.7, yaw, take=.5)
    wf = M.wafer(); [rails(C, a, b, s_, wf, u=1.6, every=2.0, q=.80) for a, b, s_ in ((K_[4] - 6, K_[6], 1), (K_[8] - 4, K_[10], -1), (K_[12] - 4, K_[14], 1), (K_[21] - 4, K_[22] + 4, -1))]
    # trees of candy floss, jelly drops, biscuits, marshmallows, heaps of cream
    for i, (c, d) in enumerate((('#FFB4D6', '#E868A8'), ('#BDE6FF', '#5FA8E0'), ('#DCC8FF', '#9A78E0'), ('#C6F4E0', '#5CC4A0'), ('#FFE9B0', '#F0B058'))): C.plant(f'floss{i}', G.floss(i + 1, c, d, wide=(1, 1.1, .94, 1.04, .9)[i]))
    C.plant('cherry', G.cherry(2, '#FFD0E2', '#F08CB8')); C.plant('candybush', G.bush(2, '#6FC79A', '#C8F2C4', bloom=('#FF86B4', '#FFE066')), move='tree'); C.plant('candybush2', G.bush(5, '#E87FB2', '#FFD6E8', 'fluff', 'fluff', size=.60), move='tree')
    for i, c in enumerate((RED, '#35C98A', '#FFB52E', '#8A5CF0', '#2FA8F0')): C.prop(f'drop{i}', M.drop(c), tris=(260, 100, 40), thin=0); C.prop(f'spr{i}', M.sprinkle(c), tris=(120, 50), thin=0)
    C.prop('cookie', M.cookie(), tris=(700, 240, 80), thin=0); C.prop('mallow', M.mallow(), tris=(240, 90, 40), thin=0); C.prop('mallow2', M.mallow('#FFB7D5'), tris=(240, 90, 40), thin=0); C.prop('cream', M.cream(), tris=(900, 300, 100), thin=0)
    dry = lambda lo=.8: (lambda x, z, h, e: ((h > lo) & (np.hypot(x - CAKE[0], z - CAKE[1]) > 31)) * 1.0); C.scatter([f'floss{i}' for i in range(5)] + ['cherry'], 210, lambda x, z, h, e: dry(1.0)(x, z, h, e) * (.15 + .85 * S_(.45, .7, noise(x, z, 1 / 17, 9))), (1.5, 2.9), .55, 1.7); C.scatter(['candybush', 'candybush2'], 170, lambda x, z, h, e: dry(.8)(x, z, h, e) * (.3 + .7 * S_(10, 3, e)), (.45, .9), .75, .9); C.scatter([f'drop{i}' for i in range(5)], 260, dry(.7), (.34, .85), .75, .8); C.scatter('cookie', 40, dry(.8), (.6, 1.1), .95, 1.0, tilt=(.06, .05)); C.scatter(['mallow', 'mallow2'], 110, dry(.5), (.30, .55), .75, .8); C.scatter('cream', 34, dry(.9), (.6, 1.2), .7, 1.2)
    C.scatter([f'spr{i}' for i in range(5)], 620, lambda x, z, h, e: (h > .5) * (e < 16) * 1.0, (.12, .20), .5, .25, take=False); C.beams(20, strong=(.10, .22))
    balloons(C, ((-14, 20, 14, 3.4), (46, 25, -32, 3.8), (-56, 22, 4, 3.6), (66, 22, 30, 3.4), (-30, 27, -62, 4.0), (2, 28, -48, 3.6)), birds=False)
    # what moves: a small train round the strawberry on the cake, a carousel, toys beside the road
    W_ = [(CAKE[0] + 8.2 * math.cos(a), top + .0, CAKE[1] + 8.2 * math.sin(a)) for a in np.arange(40) * math.tau / 40]; rails_(C, W_, w=.235, every=.60, wood='#8A4B28', steel='#FFF6E6'); train(C, W_, .64, 3.4, cars=('open', 'sit', 'open', 'end'), colours=('#F0509A', '#29B7A8'), cs=(LEMON, SKY, LILAC, RED), load=(RED, '#FFE07A', '#8FE8C8'), smoke=.7)
    cx, cz, k = 24.0, 33.0, 2.25; cy = C.solid(Z.carouselfoot(), cx, cz, k); ring_ = lambda r, y=lambda a: 0: [(cx + r * math.sin(a), cy + y(a), cz + r * math.cos(a)) for a in np.arange(36) * math.tau / 36]; [weed(C, ring_(r), 1.0) for r in (.5, 1.8, 3.4)]
    C.prop('carouseltop', Z.carouseltop(), tris=(1500, 700, 300), thin=0, grounded=False, move='turn'); C.put('carouseltop', cx, cz, k, 0, y=cy, sink=0); C.prop('horse', Z.horse(), tris=(1900, 820, 300), thin=0, grounded=False); C.ride('horse', ring_(1.08 * k, lambda a: .82 + .24 * math.sin(3 * a)), 6, .5 * 1.08 * k, q=.56, smooth=False)
    butterflies(C, 40, cs=((PINK, '#FFD0E8'), (SKY, 'white'), (LEMON, 'white'))); bunting(C, (K_[0] - 14, K_[0] + 21, K_[2] - 4, K_[12], K_[25]), (PINK, 'white', MINT, LEMON, LILAC)); watchers(C, ((K_[2] + 6, 1, 5), (K_[4] + 6, -1, 5), (K_[6] - 2, 1, 4), (K_[8] + 6, 1, 5), (K_[12] + 4, 1, 4), (K_[16] + 2, -1, 4), (K_[18] - 2, 1, 5), (K_[20], -1, 5), (K_[23], 1, 5), (K_[25] + 4, -1, 5)))
    C.ridge(300, -2, 70, '#E8A6D0', .74, 2, .8, 0); C.ridge(220, -2, 44, '#F2B8CC', .58, 5, .7, 0)
    C.info.update(air='sugar', strata=2.0, paint=['#6E6A86', '#9A95B0', '#FFF6EA', '#F0509A'], water=['#C08150', '#8B4F2C', '#5E3219'], ramps=[[round(K_[5] - 6, 1), 4.6, 1.15, 2.2, 0], [round(K_[22] + 6, 1), 4.4, 1.05, 1.5, 1.1]], items=[round(q, 1) for q in (K_[2] + 10, K_[6] + 4, K_[11] + 4, K_[15] - 4, K_[19] + 8, K_[25] + 4)], pads=[[round(K_[1] + 18, 1), 0], [round(K_[9] - 4, 1), 1.0], [round(K_[13] + 2, 1), 0], [round(K_[17] - 4, 1), 0], [round(K_[23] - 2, 1), -1.0]], laps=3, podium=[9, -1.2, 138], tour=[[-62, 16, 8, -11, 7, 5, 5, -1, -4], [40, 15, -24, 4, 8, 0, -6, -1, 6]]); return C
