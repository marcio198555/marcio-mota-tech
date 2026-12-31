"""The pass of the snow (5.0), third circuit: a village of chalets, up in bends through the forest, a gallery against avalanches, down over a frozen lake."""
from c_kit import *
import t_props_snow as N_
import t_foliage as G
PTS = [(-20, 48, 1.9, 3.5), (2, 49, 2.0, 3.5), (25, 47, 2.4, 3.4), (45, 39, 3.6), (55, 25, 5.2), (47, 13, 6.6), (30, 11, 7.7), (15, 7, 8.8), (11, -5, 10.1), (22, -15, 11.4), (39, -18, 12.6), (54, -27, 13.7, 2.9), (51, -43, 14.2, 2.9), (33, -51, 13.6, 2.9), (12, -50, 12.2, 2.9), (-8, -45, 10.4, 2.9), (-22, -34, 8.6), (-20, -19, 7.0), (-31, -9, 5.4), (-49, -13, 3.6), (-63, -5, 2.0, 3.3), (-66, 13, 1.1, 3.8), (-58, 27, 1.0, 3.8), (-60, 40, 1.3, 3.4), (-44, 48, 1.7, 3.4)]
LAKE = (-61, 17, 17.5, 15.5)                             # middle, half axes
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#E4EEFA'), (0, '#E4EEFA'), (.04, '#FFE9D6'), (.12, '#B9DBF7'), (.28, '#6FB1EE'), (.6, '#2C76D6'), (1, '#1450B0')]
    L = Light((-58, 30, 4.7, '#FFE2BC'), ('#A9CCFF', '#DCE8FF', .98), sky, [('#FFF1CC', 22, .30), ('#FFDDB0', 3, .12)], '#DCE9F8', 1.0); C = Course('snow', T, L, (-96, -88, 92, 84), sea=None, fog=(170, 1.35), seed=12); rnd = C.rnd; C.green('snow', grass=('grass0', 'grass2'), flowers=(('bell', '#A8B4FF'), ('daisy', '#FFFFFF')), many=3.2, size=.46)
    P = T.p[::8]; follow = lambda x, z: (lambda w: (w * P[:, 1]).sum(-1) / w.sum(-1))(1 / ((np.asarray(x)[..., None] - P[:, 0]) ** 2 + (np.asarray(z)[..., None] - P[:, 2]) ** 2 + 16.0) ** 2)
    rim = lambda x, z: ((np.abs(x + 2) / 94) ** 3.0 + (np.abs(z + 2) / 86) ** 3.0) ** (1 / 3.0); lake = lambda x, z: np.sqrt(((x - LAKE[0]) / LAKE[2]) ** 2 + ((z - LAKE[1]) / LAKE[3]) ** 2)
    def ridge(x, z): q = 1 - np.abs(2 * noise(x, z, 1 / 30, 3) - 1); w = 1 - np.abs(2 * noise(x, z, 1 / 13, 4) - 1); return .70 * q ** 1.5 + .30 * w
    def natural(x, z):
        sh = np.shape(x); xf, zf = np.ravel(x), np.ravel(z); h = np.concatenate([follow(xf[i:i + 20000], zf[i:i + 20000]) for i in range(0, len(xf), 20000)]).reshape(sh) if len(xf) else np.zeros(sh)
        h = h + (noise(x, z, 1 / 24, 1) - .42) * 2.6 + (noise(x, z, 1 / 8, 2) - .5) * .5; r = rim(x, z); wall = S_(.74, 1.02, r); h = h + wall * (13 + 24 * ridge(x, z)); l = lake(x, z); return h * S_(.95, 1.28, l) + .86 * (1 - S_(.95, 1.28, l))
    C.natural = natural
    def colour(x, z, h, slope, e, f):
        a, b, d = noise(x, z, 1 / 18, 5), noise(x, z, 1 / 5, 6), noise(x, z, 1 / 1.5, 7); fine = noise(x, z, 1 / .7, 8); snow = mix(mix(lin('#EDF4FF'), lin('#FFFFFF'), a), lin('#D5E4FA'), .45 * S_(.55, .9, b)); snow = mix(snow, lin('#C6DAF6'), .22 * S_(.55, .95, d)); drift = .5 + .5 * np.sin((x * .7 - z * .5 + 2.0 * np.sin(z * .25) + 1.4 * b) * 2.6); snow = mix(snow, lin('#D9E7FC'), .30 * drift * S_(.2, .6, a))
        st = S_(1.02, 1.55, slope + .45 * (d - .5) + .30 * (b - .5)); lay = .5 + .5 * np.sin(h * 2.6 + 2.2 * np.sin(x * .33) + 1.6 * np.sin(z * .41) + 2 * b); rock = mix(mix(lin('#7C8096'), lin('#A7A5AE'), lay), lin('#5B607A'), .5 * S_(.5, .9, d)); col = mix(snow, rock, st)
        l = lake(x, z); w = S_(1.03, .93, l); ice = mix(mix(lin('#A8DCEE'), lin('#5FA9CF'), S_(.3, .8, b)), lin('#E8F6FF'), S_(.62, .9, d) * .7); col = mix(col, ice, w); m = S_(1.6, .5, e) * (1 - w); col = mix(col, mix(lin('#DCE4F0'), lin('#C3CDDF'), d), .8 * m)
        return np.clip(col * (1 + .05 * (fine - .5))[..., None], 0, 1), np.zeros(np.shape(x)), np.clip(w * .8, 0, 1)
    C.colour = colour; C.meadow = lambda x, z, h, slope, e, kind: (S_(.60, .72, noise(x, z, 1 / 5, 61)) * S_(1.12, 1.3, lake(x, z)) * S_(.9, .5, slope) * .6, .35 + .5 * noise(x, z, 1 / 7, 62), .03 * np.ones(np.shape(x)), noise(x, z, 1 / 9, 78)); g_ = lambda x, z: float(C.height(np.array([float(x)]), np.array([float(z)]))[0]); look = looker(T); th = C.things
    on_ice = lake(T.p[:, 0], T.p[:, 2]) < 1.02; T.kind = np.where(on_ice, -1.0, 0)      # -1: ice
    # the gallery: a roof with snow over the road, a wall towards the mountain, columns towards the valley (a straight bit of the pass)
    ga, gb = K_[13] - 8, K_[14] + 14; side = 1; gal = T.span(ga, gb, 0); T.left = np.where(gal > 0, .55, T.left); T.right = np.where(gal > 0, .75, T.right)
    n = int((gb - ga) / 1.0)
    for i in range(n + 1):
        q = ga + (gb - ga) * i / n; hw = float(T.hw[T.i(q)]); p, F_ = T.pose(q); up_ = 4.3; Rr = np.stack([F_[:, 0], UPV, F_[:, 2]], 1); Rr[:, 0] = nrm(Rr[:, 0] * (1, 0, 1)); Rr[:, 2] = np.cross(Rr[:, 0], UPV)
        inner = -side; th.box(p + Rr[:, 0] * .1 + (0, up_ + .16, 0), (hw + 1.15, .20, .56), .03, Rr, '#C9C6C2', DULL); th.box(p + Rr[:, 0] * .1 + (0, up_ + .58 + .06 * math.sin(i * 1.3), 0), (hw + 1.22, .30, .60), .14, Rr, '#F6FAFF', DULL)
        th.box(p + Rr[:, 0] * inner * (hw + 1.0) + (0, up_ / 2 - .6, 0), (.28, up_ / 2 + .7, .56), .03, Rr, '#BDB9B6', DULL)
        if i % 4 == 0: th.box(p + Rr[:, 0] * side * (hw + 1.02) + (0, up_ / 2 - .8, 0), (.24, up_ / 2 + .85, .24), .05, Rr, '#D6D2CD', DULL); th.box(p + Rr[:, 0] * side * (hw + .72) + (0, up_ - .30, 0), (.42, .16, .20), .04, Rr, '#D6D2CD', DULL)
        if i % 4 == 2: th.box(p + Rr[:, 0] * inner * (hw + .66) + (0, 2.9, 0), (.06, .08, .34), .02, Rr, '#FFE0A0', LAMP)
    for q in (ga - .7, gb + .7): p, F_ = T.pose(q); hw = float(T.hw[T.i(q)]); C.solid(N_.rock(3), *(p + F_[:, 0] * -side * (hw + 2.6))[[0, 2]], 2.2, 40, sink=.2, take=2)
    start(C, K_[0] + 6, stands=((-8, '#EE3E42', 9, 4, -1, 7.8), (12, '#2263C8', 8, 4, -1, 7.8), (4, '#FFB400', 9, 3, 1, 7.6)), flags=(-20, 14, 5.6, 1, 6.0), c='#2263C8'); bends(C, ('#EE3E42', '#2263C8'), ('#EE3E42', 'white'), skip=lambda i: gal[i] > .5)
    rl = R.rail()
    for a, b, s_ in ((K_[4] - 6, K_[6], 1), (K_[7] - 4, K_[9], -1), (K_[10], ga - 1, 1), (K_[15] - 2, K_[17], -1), (K_[17] + 2, K_[19], 1)): rails(C, a, b, s_, rl, u=.95)
    # village, snowmen, igloos on the lake, the cable car, wood
    for x, z, q, yaw in ((-34, 37, 2.6, 10), (-24, 33, 2.4, -14), (-12, 38, 2.5, 8), (6, 36, 2.7, -6), (20, 35, 2.4, -20), (-46, 58.5, 2.5, 172), (-8, 61, 2.8, 184), (10, 61.5, 2.5, 176), (28, 59, 2.6, 196), (36, 26, 2.3, -40), (0, 24, 2.4, 14), (-14, 20, 2.2, -10), (63, 44, 2.5, 220), (-38, 5, 2.4, 20), (-46, 26, 2.3, -60)): C.free(x, z, q * .8, .9) and C.solid(N_.chalet(wall=('#B0713C', '#9C5F30', '#C08A54')[int(x) % 3]), x, z, q, yaw + rnd.uniform(-6, 6), sink=.03, take=q * .95)
    for x, z, q in ((-51, 37, .95), (-29, 41.8, .9), (30, 40, .95), (47, 31.5, .9), (4, 41.8, .85), (-12, -14, .95), (30, -8, .9)): C.free(x, z, .6, .5) and C.solid(N_.snowman(), x, z, q, rnd.uniform(-40, 40) + (0 if z < 45 else 180), sink=.03, take=.7)
    for x, z, q, yaw in ((-73, 21, 1.7, 80), (-53, 7.5, 1.6, -60), (-70, 28, 1.4, 120)): C.free(x, z, q * .7, .6) and C.solid(N_.igloo(), x, z, q, yaw, sink=.02, take=q)
    ends = V3((-26, 0, 55)), V3((72, 0, -60)); py = []; hs = [6.2, 6.6, 6.4, 6.2, 6.0]
    for t in (0, .22, .44, .66, .88):                    # never on the road: the next free place along the rope
        for d in sorted(np.linspace(-.09, .09, 61), key=abs):
            p = ends[0] * (1 - t - d) + ends[1] * (t + d)
            if C.free(p[0], p[2], .8, 1.2): py.append(p); break
    tops = []; yaw = math.degrees(math.atan2(*(ends[1] - ends[0])[[0, 2]]))
    for p, h in zip(py, hs): g = C.solid(N_.pylon(), p[0], p[2], h / 2, yaw, take=1.0); tops.append(V3((p[0], g + h * .97, p[2])))
    side_ = turn(yaw) @ V3((1, 0, 0)); ropes = {1: [], -1: []}
    for a, b in zip(tops, tops[1:]):
        for s_ in S__: L_ = [a * (1 - t) + b * t + side_ * s_ * .29 * 3.2 - (0, 1.5 * math.sin(math.pi * t), 0) for t in np.linspace(0, 1, 9)]; th.tube(L_, .028, '#39415E', DULL, 4); ropes[s_] += L_[:-1] if s_ > 0 else L_[:-1]; keep_rnd = [rnd.uniform() for k in ((2, 6) if s_ > 0 else (4,))]
    for x, z, yaw in ((-20, 28, 20), (14, 29, -10), (40, 47, 70), (-30, -18, 40), (26, -4, 10)): C.free(x, z, 1.2, .6) and C.solid(N_.logs(), x, z, 1.0, yaw, sink=.02, take=1.2)
    # forest, bushes, stones, ice, stakes at the road
    PINES = dict(pine=G.fir(1, '#C9D8EE', '#FFFFFF', cell='firsnow'), pine2=G.fir(3, '#C2D2EA', '#FFFFFF', cell='firsnow', slim=.80, rows=17), pine3=G.fir(6, '#D2DEF2', '#FFFFFF', cell='firsnow', slim=1.08, egg=.56)); GREENS = dict(fir=G.fir(2, '#1C4038', '#6E9A6C'))
    [C.plant(n, f) for n, f in {**PINES, **GREENS, 'birch': G.birch(1, '#8FA6C8', '#F2F7FF')}.items()]; C.plant('bush', G.bush(1, '#8CA4C6', '#FFFFFF', 'clumpsnow', 'clumpsnow'), move='tree'); C.plant('bush2', G.bush(4, '#7F99BE', '#F4F8FF', 'clumpsnow', 'clumpsnow', berry='#D8303A'), move='tree'); C.prop('rock', N_.rock(1), tris=(460, 160, 60), thin=0); C.prop('rock2', N_.rock(5), tris=(460, 160, 60), thin=0); C.prop('ice', N_.ice(), tris=(620, 220, 80), thin=.3); C.prop('stake', N_.stake(), tris=(150, 60, 24), thin=0); C.prop('lamp', ISLE['lamp'], tris=(1100, 380, 130), thin=0)
    wood = lambda x, z, h, e: ((lake(x, z) > 1.25) & (rim(x, z) < .97)) * (.12 + .88 * S_(.40, .66, noise(x, z, 1 / 19, 9))) * S_(26, 18, h)
    C.scatter(['pine', 'pine2', 'pine3', 'pine', 'pine2', 'fir'], 430, wood, (1.7, 3.4), .42, 1.5); C.scatter(list(PINES), 90, lambda x, z, h, e: wood(x, z, h, e) * (e < 5), (1.4, 2.3), .5, 1.2); C.scatter('birch', 34, lambda x, z, h, e: wood(x, z, h, e) * S_(.55, .7, noise(x, z, 1 / 12, 14)), (1.8, 2.6), .45, 1.6); C.scatter(['bush', 'bush', 'bush2'], 230, lambda x, z, h, e: (lake(x, z) > 1.1) * (h < 24) * 1.0, (.35, .85), .8, .8); C.scatter(['rock', 'rock2'], 110, lambda x, z, h, e: (lake(x, z) > 1.05) * (.2 + .8 * (rim(x, z) > .8)), (.35, 1.2), .9, 1.1); C.scatter('ice', 26, lambda x, z, h, e: ((lake(x, z) > .8) & (lake(x, z) < 1.2)) * 1.0, (.55, 1.1), .7, 1.6)
    for q in np.arange(0, T.L, 6.0):
        if gal[T.i(q)] > .5: continue
        for d in S__: p, F_ = T.pose(q, d * (float(T.hw[T.i(q)]) + .62)); C.put('stake', p[0], p[2], .62, 0, y=p[1] - .10, sink=0) if C.free(p[0], p[2], .05, .4) else None
    for i, q in enumerate(np.arange(K_[23] + 6, K_[24] + 60, 9.0)): p, F_ = T.pose(q, -(float(T.hw[T.i(q)]) + 1.5)); C.free(p[0], p[2], .4, .6) and C.put('lamp', p[0], p[2], 1.35, 0, take=.4)
    balloons(C, ((-14, 24, 12, 3.4), (34, 30, -34, 3.6), (-52, 22, -20, 3.4), (58, 24, 20, 3.2)), birds=False)
    # what moves: the cable car, toys that skate on the lake, toys beside the road
    up_ = [V3(p) for p in ropes[1]]; down_ = [V3(p) for p in ropes[-1]][::-1]; W_ = [p - (0, 2 * 1.05 - .06, 0) for p in up_ + down_]
    for i, c in enumerate(('#E8343F', '#FFB400', '#2EA0F2')): C.prop(f'cabin{i}', N_.cabin(c), tris=(900, 320, 110), thin=0, grounded=False); C.ride(f'cabin{i}', W_, 4, 3.0, q=1.05, yaw=None, face=yaw, smooth=False, at=i * 21.0)
    skate = [(-50 + 5.2 * math.cos(a), .90, 18.5 + 6.2 * math.sin(a)) for a in np.arange(10) * math.tau / 10]; weed(C, skate, .8)
    for i, n in enumerate(('penguin', 'rabbit', 'teddy')): C.prop('skate_' + n, Z.fan(n), tris=(900, 440, 250), thin=0, lit=.85); C.ride('skate_' + n, skate, 1, 2.6, q=.52, at=i * 9.4)
    bunting(C, (K_[0] - 14, K_[0] + 20, K_[1] + 14, K_[2] - 4, K_[24] - 6)); watchers(C, ((K_[2] + 6, 1, 5), (K_[4], 1, 4), (K_[6] + 2, -1, 5), (K_[8] + 4, 1, 4), (K_[11] - 2, -1, 5), (K_[16] + 2, -1, 4), (K_[18], -1, 5), (K_[20] + 4, -1, 5), (K_[23] + 2, -1, 4)))
    C.ridge(310, -4, 170, '#9FB4D6', .50, 2, 1.6, -1); C.ridge(235, -4, 120, '#B4C6E2', .30, 5, 1.5, -1); C.beams(22, strong=(.08, .20)); C.info.update(glint=1.0, air='snow', ramps=[[round(K_[19] + 4, 1), 4.6, 1.2, 2.3, 0], [round(K_[2] + 8, 1), 4.2, 1.0, 1.4, 1.3]], items=[round(q, 1) for q in (K_[2] - 6, K_[6] + 1, K_[10] + 1, K_[16] + 4, K_[21] + 4)], pads=[[round(K_[3] + 6, 1), -1.1], [round(K_[8] + 2, 1), 0], [round(K_[12] + 6, 1), 1.0], [round(K_[15] + 3, 1), 0], [round(K_[22] + 6, 1), -1.4]], laps=3, podium=[9, -1.2, 138], tour=[[-50, 8, 12, -58, 2, 30, 2, -0.8, 3], [-34, 9, 48, -10, 7, 24, 4, -0.6, -2]]); return C
S__ = (1, -1)
