"""The red canyon (5.0), fifth circuit: a village on the high plain, a trestle bridge far above the river, a mine, down into the canyon, below a gate of rock and up again."""
from c_kit import *
import t_props_canyon as M, t_things
import t_foliage as G
S__ = (1, -1)
PTS = [(-26, 46, 8, 3.6), (0, 46.5, 8, 3.6), (24, 44, 8, 3.5), (44, 37, 8.2), (57, 24, 8.8), (58, 8, 9.6), (54, -8, 10.2, 2.9), (50, -24, 10.4), (38, -38, 10.6), (20, -45, 10.8), (0, -46, 10.2), (-20, -48, 8.8), (-40, -50, 7.2), (-57, -42, 5.4), (-62, -26, 3.7), (-52, -13, 2.4), (-36, -10, 1.7), (-18, -2, 1.5), (0, 4, 1.5), (18, 8.5, 1.7), (34, 8, 2.3), (46, 15, 3.5), (42, 26.5, 4.8), (24, 28.5, 5.8), (2, 27, 6.5), (-20, 25, 7.1), (-42, 22, 7.6), (-58, 27, 7.9), (-59, 40, 8.0), (-44, 46, 8.0, 3.4)]
RX, RZ = [-140, -95, -62, -36, -18, 0, 18, 36, 54, 72, 140], [-20, -22, -27, -27, -21, -14, -9, -8, -8, -5, 2]
river = lambda x: np.interp(np.asarray(x, float), np.linspace(-140, 140, 281), gaussian_filter1d(np.interp(np.linspace(-140, 140, 281), RX, RZ), 7))
SOUTH = ([-95, -64, -50, -34, -16, 0, 18, 34, 44, 52, 64, 95], [9, 12, 21, 24, 26, 25, 25, 24, 20, 12, 10, 9])
RAIL = lambda x: 57.6 + 3.4 * S_(-10, 5, np.asarray(x, float))      # where the railway runs, from one tunnel to the other
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#FFE3BC'), (0, '#FFE0B8'), (.04, '#FFCF9C'), (.12, '#F2C4A8'), (.28, '#93BDE6'), (.58, '#3F86D2'), (1, '#1F5AAE')]
    L = Light((58, 25, 5.4, '#FFD09A'), ('#A8C4F2', '#F2B48A', .92), sky, [('#FFE2A0', 18, .46), ('#FFB870', 3.0, .20)], '#F6D2B0', 1.0); C = Course('canyon', T, L, (-98, -84, 98, 82), sea=0.0, fog=(180, 1.4), seed=12); rnd = C.rnd; C.green('canyon', grass=('grass0', 'grass3', 'grass2'), flowers=(('poppy', '#FF9A3C'), ('butter', '#FFD23C'), ('daisy', '#FFF2D8'), ('poppy', '#F2503C')), many=6.0, size=.56)
    rim = lambda x, z: ((np.abs(x) / 98) ** 4 + (np.abs(z + 1) / 83) ** 4) ** .25
    def natural(x, z):
        x, z = np.asarray(x, float), np.asarray(z, float); u, f = T.near(x, z, False); away = np.abs(u) - 3.2; n1, n2, n3 = noise(x, z, 1 / 32, 4), noise(x, z, 1 / 11, 5), noise(x, z, 1 / 4.0, 6); d = z - river(x) + (n2 - .5) * 3.0; south = np.interp(x, *SOUTH)
        top = 8.4 + (n2 - .5) * 1.3 + np.where(z < river(x), 1.9, 0)
        m = n1 + .22 * (n2 - .5) + .55 * S_(.80, .98, rim(x, z)); far = S_(4.5, 10, away); top = top + far * (4.6 * S_(.575, .605, m) + 4.4 * S_(.660, .685, m) + 4.8 * S_(.76, .79, m) + 5.0 * S_(.93, .97, m))
        floor = 1.25 + (n2 - .5) * .8 + .035 * np.maximum(np.abs(d) - 6, 0) * 1.0
        up = np.where(d < 0, S_(8.5, 13.0, -d), S_(south, south + 5.0, d)); h = floor * (1 - up) + top * up; ledge = 4.6 + (n3 - .5) * 1.4; on = S_(.30, .42, up) * S_(.70, .58, up); h = h * (1 - on) + ledge * on      # a ledge half way up
        way = S_(5.4, 3.0, np.abs(z - RAIL(x))) * S_(-79.5, -75.5, x) * S_(66.5, 62.5, x); h = h * (1 - way) + 8.45 * way      # a cutting for the railway
        r = np.abs(d); return h * S_(3.4, 6.4, r) + -1.9 * (1 - S_(3.4, 6.4, r)) + (n3 - .5) * .35
    C.natural = natural
    def colour(x, z, h, slope, e, f):
        a, b, d = noise(x, z, 1 / 17, 5), noise(x, z, 1 / 5, 6), noise(x, z, 1 / 1.6, 7); fine = noise(x, z, 1 / .7, 8); lay = mix(lin('#D2683F'), lin('#C2583A'), .5 * a + .5 * b)      # its layers are drawn by the game (strata)
        sand = mix(mix(lin('#E79A5E'), lin('#F6BE86'), a), lin('#D27B47'), .55 * S_(.55, .85, b)); sand = mix(sand, lin('#FBD9A6'), .30 * S_(.6, .9, d)); green = S_(.60, .78, .6 * a + .4 * b) * S_(9, 6, h) * 0; col = mix(sand, lay, S_(.55, 1.05, slope + .25 * (d - .5)))
        near_w = S_(9.0, 5.0, np.abs(z - river(x))) * S_(2.6, 1.0, h); col = mix(col, mix(lin('#8FBF5A'), lin('#C3D67C'), d), near_w * S_(.35, .6, b) * S_(.8, .4, slope) * .85); wet = S_(.55, .10, h); col = mix(col, mix(lin('#D9A56C'), lin('#B87A4C'), b), wet * S_(-.9, -.1, h)); col = mix(col, lin('#5FB3A0'), .75 * S_(-.02, -.7, h)); col = mix(col, lin('#2C8F9C'), .7 * S_(-.8, -1.8, h)); grassy = near_w * S_(.35, .6, b) * S_(.8, .4, slope)
        col = mix(col, mix(lin('#D98A58'), lin('#C06F44'), d), .7 * S_(1.0 + .8 * b, .1, e) * (1 - S_(.8, 1.3, slope))); return np.clip(col * (1 + .10 * (fine - .5))[..., None], 0, 1), np.clip(grassy, 0, 1), np.clip(S_(.40, .10, h) * S_(-.6, -.05, h), 0, 1)
    C.colour = colour
    def meadow(x, z, h, slope, e, kind):
        wet = S_(10.0, 6.0, np.abs(z - river(x))) * S_(2.8, 1.4, h) * S_(.35, .6, h); dry_ = S_(.56, .74, noise(x, z, 1 / 9, 61)) * S_(1.5, 2.6, h); return np.maximum(wet * (.4 + .6 * S_(.35, .6, noise(x, z, 1 / 5, 6))), dry_ * .42) * S_(.85, .5, slope), np.where(wet > dry_, .30 + .5 * noise(x, z, 1 / 6, 77), .55 + .45 * noise(x, z, 1 / 5, 78)), .05 + .26 * S_(.58, .76, noise(x, z, 1 / 9, 61)) * S_(.5, .7, noise(x, z, 1 / 6, 63)), noise(x, z, 1 / 13, 79)
    C.meadow = meadow; g_ = lambda x, z: float(natural(np.array([float(x)]), np.array([float(z)]))[0]); look = looker(T); th = C.things
    # two bridges of beams: high above the river, and low where the road comes down to it
    s = np.arange(T.n) * T.ds; deep = np.array([T.p[i, 1] - g_(T.p[i, 0], T.p[i, 2]) for i in range(0, T.n, 2)]).repeat(2)[:T.n]; def_ = lambda a, b: (s[np.where((s > a) & (s < b) & (deep > 1.5))[0]].min(), s[np.where((s > a) & (s < b) & (deep > 1.5))[0]].max()); hi, lo = def_(K_[5] - 6, K_[7] + 8), def_(K_[13] + 6, K_[15] - 4); on = np.zeros(T.n); wood = np.zeros(T.n)
    for a, b in (hi, lo): on = np.maximum(on, T.span(a, b, 3)); wood = np.maximum(wood, T.span(a - 1.0, b + 1.0, 0))
    T.on = 1 - on; T.kind = np.where(wood > 0, 1.0, 0); T.left = np.where(wood > 0, -.15, 3.0); T.right = T.left.copy()
    def trestle(a, b, step_):
        for q in np.arange(a - 1.0, b + 1.2, 1.5): p, F_ = T.pose(q); th.box(p - F_[:, 1] * .22, (float(T.hw[T.i(q)]) + .24, .08, .14), .02, F_, '#8A5230', DULL)
        for d in S__:
            P = lambda y, u=.16: [T.pose(q, d * (float(T.hw[T.i(q)]) + u), y)[0] for q in np.arange(a - 1.0, b + 1.1, 1.0)]; th.tube(P(.62), .060, '#B97A48', DULL, 5); th.tube(P(.32), .045, '#A56A3E', DULL, 5); th.tube(P(-.42, -.5), .15, '#8A5230', DULL, 5)
            for q in np.arange(a - 1.0, b + 1.1, 2.0): p, F_ = T.pose(q, d * (float(T.hw[T.i(q)]) + .18)); th.box(p + F_[:, 1] * .30, (.075, .42, .075), .02, F_, '#B97A48', DULL)
        for q in np.arange(a + 1.0, b, step_):
            p, F_ = T.pose(q); R0 = nrm(F_[:, 0] * (1, 0, 1)); hw = float(T.hw[T.i(q)]); feet = []
            for d in (1, .34, -.34, -1):
                y = p[1] - .5; x0 = p + R0 * d * hw * .92; g = g_(*(p + R0 * d * hw * 1.0)[[0, 2]]); out = 1 + .085 * max(0, y - g) * (abs(d) > .5); f = p + R0 * d * hw * .92 * out; f[1] = g_(f[0], f[2]) - .4; x0[1] = y; th.tube([x0, f], (.13, .16), '#A5653A', DULL, 6); feet.append((x0, f))
            H = p[1] - .5 - min(f[1] for _, f in feet)
            for k in range(1, int(H / 2.4) + 1):
                at = lambda j, y: feet[j][0] + (feet[j][1] - feet[j][0]) * min(1, max(0, (feet[j][0][1] - y) / max(.1, feet[j][0][1] - feet[j][1][1]))); y = p[1] - .5 - 2.4 * k; th.tube([at(0, y), at(3, y)], .085, '#B97A48', DULL, 5); th.tube([at(0, y + 2.2), at(3, y + .1)], .055, '#8A5230', DULL, 4); th.tube([at(3, y + 2.2), at(0, y + .1)], .055, '#8A5230', DULL, 4)
    trestle(*hi, 5.2); trestle(*lo, 4.4)
    start(C, K_[0] + 7, stands=((-9, '#EE3E42', 9, 4, -1, 7.9), (11, '#2F9FA0', 8, 4, -1, 7.7)), flags=(-20, 14, 5.4, 1, 6.0), c='#C8432C'); bends(C, ('#EE3E42', '#FFB400'), ('#EE3E42', 'white'), skip=lambda i: wood[i] > .5)
    # the village: two rows of houses, a water tower, a wind pump, a wagon, barrels
    H = (('HOTEL', '#D98A54', 2.6, 3.4), ('SALOON', '#7FA8B8', 2.9, 3.2), ('TACOS', '#E6B450', 2.2, 2.9), ('GARAGE', '#C96A58', 2.7, 3.0), ('MUSIC', '#8FB07A', 2.2, 3.1), ('CAFE', '#C98FA6', 2.1, 2.9))
    for i, (q, side, u) in enumerate(((K_[1] + 6, 1, 8.6), (K_[1] + 12.6, 1, 8.8), (K_[1] + 19, 1, 8.6), (K_[2] + 3, -1, 8.8), (K_[2] + 9.5, -1, 8.6), (K_[2] + 1, 1, 8.8))): n, c, w, h = H[i]; p, F_ = look(q, side * u, side); C.solid(M.house(n, c, w=w, h=h, seed=i), p[0], p[2], 1, R=F_, take=3.2)
    for q, side, u in ((K_[1] + 25.5, 1, 9.5), (K_[27] + 6, -1, 8.5)): p, F_ = look(q, side * u, side); C.solid(M.watertower(), p[0], p[2], 1.05, R=F_, take=2)
    C.prop('fan', M.fan(), tris=(900, 360, 120), thin=.05, grounded=False, move='spin')
    for q, side, u, yaw in ((K_[28] + 2, -1, 10, 150), (K_[24], -1, 8.0, 200), (K_[9] - 6, 1, 9, 20)): p, F_ = look(q, side * u, side); y = C.solid(M.pumptower(), p[0], p[2], 1.0, yaw, take=1.4); d = turn(yaw) @ V3((0, 0, .38)); C.put('fan', p[0] + d[0], p[2] + d[2], 1.35, yaw, y=y + 6.2 - 1.35 + .04)
    for q, side, u, yaw in ((K_[26] + 3, 1, 6.6, 30), (K_[11], 1, 6.4, 100), (K_[29] + 4, 1, 7.2, 70)): p, F_ = look(q, side * u, side); C.solid(M.wagon(), p[0], p[2], 1.0, yaw, take=1.8)
    for q, side, u in ((K_[1] + 9.4, 1, 5.6), (K_[1] + 9.9, 1, 6.2), (K_[2] + 6.2, -1, 5.7), (K_[27] + 8, 1, 5.2), (K_[10] - 1, 1, 5.0), (K_[10] - .2, 1, 5.5), (K_[20] + 5, -1, 5.0)): p, F_ = look(q, side * u, side); C.solid(M.barrel(), p[0], p[2], .52, rnd.uniform(0, 90), take=.5)
    # (the railway: at the end)
    # telegraph poles along the high road, with their wires
    for a, b, side, u in ((K_[3] + 4, K_[5] - 4, 1, 5.6), (K_[7] + 6, K_[9] - 8, 1, 5.8), (K_[24] - 8, K_[27] - 8, 1, 5.4)):
        n = max(2, int(round((b - a) / 8.5))); tops = []
        for i in range(n + 1): p, F_ = look(a + (b - a) * i / n, side * u, side); y = C.solid(M.pole(), p[0], p[2], 1.0, R=F_, take=.4); tops.append([V3((p[0], y + 4.86, p[2])) + F_[:, 0] * q * .55 for q in S__])
        for A_, B_ in zip(tops, tops[1:]):
            for k in (0, 1): th.tube([A_[k] * (1 - t) + B_[k] * t - (0, .5 * math.sin(math.pi * t), 0) for t in np.linspace(0, 1, 7)], .016, '#3C2B2B', DULL, 3)
    # the gate of rock in the canyon and the mine: gates behind each other, beams, lanterns
    ar = R.rockarch(c='#CF6A42', dark='#A8432B', top='#EE9E68'); p, F_ = T.pose(K_[18] - 4); C.solid(ar, p[0], p[2], 4.7, R=F_, y=p[1] - .1, take=5); gate = C.solids[-1:]; a, b = K_[9] + 4, K_[10] - 3; m = max(3, int((b - a) / 2.9)); ln = M.lantern()
    for i in range(m + 1):
        q = a + (b - a) * i / m; p, F_ = T.pose(q); C.solid(ar, p[0], p[2], 5.3 + .4 * (i % 2), R=F_ @ rotm((0, 180 * (i % 2), 0)), y=p[1] - .15, take=5.2)
        if i < m: q += (b - a) / m / 2; p, F_ = T.pose(q); C.solid(M.brace(3.3, 3.75), p[0], p[2], 1, R=F_, y=p[1] - 1 + .95); d = S__[i % 2]; o = p + F_[:, 0] * d * 3.0 + (0, 2.95, 0); C.solid(ln, o[0], o[2], 1, y=o[1] - 1); C.lamp(o[0] - F_[0, 0] * d * .5, o[1] - .3, o[2] - F_[2, 0] * d * .5, 150, '#FFB45A', reach=8)
    # towers of rock, stones, plants
    clear = lambda x, z, h, e: (h > .5) * 1.0; flat_ = lambda x, z: np.hypot(C.natural(x + .7, z) - C.natural(x - .7, z), C.natural(x, z + .7) - C.natural(x, z - .7)) / 1.4 < .55
    for i in range(40):
        x, z = rnd.uniform(-88, 88), rnd.uniform(-76, 74); q = rnd.uniform(1.6, 3.6)
        if C.free(x, z, q * .55, 2.2) and g_(x, z) > .8 and bool(flat_(np.array([x]), np.array([z]))[0]): C.solid(M.hoodoo(i % 7), x, z, q, rnd.uniform(0, 360), sink=.06, take=q * .55)
    for i in (0, 1): C.prop(f'saguaro{i}', M.saguaro(i), tris=(900, 300, 90), thin=0); C.prop(f'crock{i}', M.rock(i * 3), tris=(460, 160, 60), thin=0)
    C.prop('pear', M.pear(), tris=(620, 210, 70), thin=0); C.plant('sage', G.bush(1, '#6E7F58', '#BFC898', 'birch', 'birch', size=.46), move='tree'); C.plant('sage2', G.bush(4, '#8A7440', '#E0CC86', 'birch', 'birch', size=.46), move='tree'); C.plant('sage3', G.bush(6, '#6E7F58', '#B8C490', 'birch', 'birch', size=.46, bloom='#C78CF0'), move='tree'); C.plant('agave', G.agave(1, '#8CB09A'), move='still', see=(.16, .06)); C.plant('agave2', G.agave(3, '#B4B478', 4), move='still', see=(.16, .06)); C.plant('mesquite', G.oak(3, '#4E6A34', '#B6BE62', 'birch', 'birch', '#8A5E44', wide=1.18, high=.80, size=.34, fill=.12, thick=2.2)); C.plant('juniper', G.stonepine(6, '#36583E', '#9CB468', '#8E5A42', wide=.92, high=.86)); C.prop('tumble', M.tumble(), tris=(756, 560), thin=0)
    C.dress(gate, ['sage2', 'sage', 'sage3'], 12, (.24, .46))
    ok = lambda lo_=2.4: (lambda x, z, h, e: (h > lo_) * flat_(x, z) * 1.0); C.scatter(['saguaro0', 'saguaro1'], 120, ok(), (1.0, 1.75), .5, 1.6); C.scatter('pear', 70, ok(1.0), (.6, 1.0), .8, 1.0); C.scatter(['sage', 'sage2', 'sage2', 'sage3'], 330, ok(1.0), (.34, .78), .75, .7); C.scatter(['agave', 'agave2'], 130, ok(1.4), (.35, .75), .8, .8); C.scatter(['mesquite', 'juniper'], 64, ok(2.0), (1.2, 2.1), .60, 1.8); C.scatter(['crock0', 'crock1'], 190, lambda x, z, h, e: (h > -.5) * (.35 + .65 * S_(8, 5, np.abs(z - river(x)))), (.25, 1.0), .9, 1.0); C.scatter('tumble', 16, ok(), (.38, .55), .8, .7)
    C.plant('reeds', G.clump('grass3', ('#8AA04C', '#A9B45A'), 5, 2.0, 1.35, .30, tails=3), move='sway', see=(.12, .05)); C.scatter('reeds', 150, lambda x, z, h, e: ((h > .05) & (h < .8) & (np.abs(z - river(x)) < 9)) * 1.0, (.55, 1.0), .45, 1.0); C.plant('palm', G.palm(2)); C.plant('palm2', G.palm(6, '#2F6A3C', '#B4C852', lean=.14)); C.scatter(['palm', 'palm2'], 30, lambda x, z, h, e: ((h > .5) & (h < 1.9) & (np.abs(z - river(x)) < 11)) * 1.0, (1.5, 2.2), .55, 2.0)
    C.beams(18, strong=(.10, .22), near=(1.2, 20))
    balloons(C, ((-10, 24, 8, 3.4), (30, 27, -30, 3.8), (-50, 25, 6, 3.6), (66, 24, 34, 3.4), (-30, 30, -62, 4.0)), birds=False); C.prop('gull', R.gull, tris=(150, 70), thin=0, grounded=False, move='wings'); [C.put('gull', rnd.uniform(-40, 50), rnd.uniform(-30, 10), .40, y=rnd.uniform(12, 20)) for _ in range(14)]
    # what moves: the train out of its tunnel, balls of dry brush, toys beside the road
    X_ = np.arange(-84, 71, 1.0); W_ = [(float(x), 8.52, float(RAIL(x))) for x in X_]; weed(C, W_, 1.7, closed=False); C.solids = [q for q in C.solids if not (q[1][2] > 51 and abs(q[1][2] - RAIL(q[1][0])) < 1.5 + .5 * q[2] and not -76 > q[1][0])]; rails_(C, [w for w in W_ if -76.5 < w[0] < 64], closed=False)
    for x, s_ in ((-75.6, 1), (62.9, -1)): z = float(RAIL(x)); th.box((x - s_ * .3, 10.6, z), (.12, 2.2, 1.55), .02, None, '#1A1016', DULL); [th.box((x, 10.5, z + q * 1.75), (.24, 2.35, .24), .05, None, '#8A5230', DULL) for q in S__]; th.box((x, 13.0, z), (.28, .26, 2.35), .05, None, '#A5653A', DULL); [th.box((x, 12.2, z + q * 1.25), (.16, .14, .85), .04, (q * 45, 0, 0), '#8A5230', DULL) for q in S__]; th.box((x + s_ * .30, 13.0, z), (.02, .17, .62), .01, None, '#F3E3C0', DULL); C.solid(M.lantern(), x + s_ * .5, z + 1.95, 1, y=11.2)
    train(C, W_, 1.5, 8.5, closed=False, rest=9, smooth=False); C.prop('roller', M.tumble(), tris=(756, 420), thin=0, grounded=False, move='roll')
    for i, (x0, z0, x1, z1) in enumerate(((-54, 33, 24, 36), (-40, 52.5, 6, 51.5), (-30, -36, 34, -30), (-84, 32, -70, -10), (70, -30, 74, 22))): n = 40; P = [(x0 + (x1 - x0) * t, float(C.height(np.array([x0 + (x1 - x0) * t]), np.array([z0 + (z1 - z0) * t]))[0]), z0 + (z1 - z0) * t) for t in np.linspace(0, 1, n)]; C.ride('roller', P, 1, 1.35, q=.52, yaw=-90, closed=False, rest=4 + i, smooth=False, at=i * 7)
    bunting(C, (K_[0] - 12, K_[0] + 20, K_[1] + 16, K_[2] - 2, K_[28] + 2)); watchers(C, ((K_[3] - 2, -1, 4), (K_[9] - 2, -1, 4), (K_[11] + 2, 1, 5), (K_[16] - 4, 1, 5), (K_[17] + 6, -1, 4), (K_[19] - 4, 1, 4), (K_[23], 1, 5), (K_[25] + 4, -1, 5), (K_[27] - 2, 1, 5)))
    C.ridge(300, -4, 86, '#C98A6A', .76, 3, 1.4, 0); C.ridge(225, -4, 60, '#C46F4C', .58, 8, 1.3, 0)
    C.info.update(air='dust', paint=['#6A5049', '#A07C6A', '#FBEBCB', '#D8472C'], strata=1.0, water=['#8FE3C4', '#36B3AE', '#1F7F94'], ramps=[[round(K_[11] + 8, 1), 4.6, 1.2, 2.2, 0], [round(K_[24] + 6, 1), 4.4, 1.05, 1.5, -1.2]], items=[round(q, 1) for q in (K_[2] + 8, K_[8] - 4, K_[12] + 8, K_[16] + 8, K_[22] + 6, K_[26] + 6)], pads=[[round(K_[4] - 2, 1), 1.0], [round(K_[7] + 5, 1), 0], [round(K_[14] - 12, 1), -1.0], [round(K_[19], 1), 0], [round(K_[25] + 4, 1), 1.1]], laps=3, podium=[9, -1.2, 138], tour=[[30, 15, -26, 56, 7, -4, 4, -1, 3], [-34, 6, -20, 0, 3, 4, 5, -.5, 2]]); return C
