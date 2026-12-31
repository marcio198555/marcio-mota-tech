"""The temple of the jungle (5.0), seventh circuit: a road of old slabs under giant trees, a bridge of ropes over a gorge with a waterfall, right through the temple, past guardians of stone and a pond of lilies."""
from c_kit import *
import t_props_jungle as M
import t_foliage as FO
from t_props_jungle import STONE, LSTONE, DSTONE, MOSS
S__ = (1, -1)
PTS = [(-26, 46, 2.4, 3.6), (0, 46.5, 2.4, 3.6), (24, 45, 2.6, 3.5), (44, 38, 3.2), (57, 25, 4.2), (62, 7, 5.4), (60, -12, 6.8), (53, -30, 8.2), (38, -43, 9.2), (20, -47, 9.6), (0, -47.5, 9.8, 2.9), (-20, -47, 9.4), (-39, -43, 8.2), (-53, -32, 6.8), (-57, -17, 5.6), (-47, -7, 5.0), (-30, -5.5, 4.8), (-12, -6, 4.8, 2.9), (7, -6, 4.8, 2.9), (26, -6, 4.8, 3.0), (40, -1, 4.5), (44, 11, 3.8), (34, 21, 3.2), (16, 22.5, 3.0), (-2, 21, 3.0), (-20, 20, 2.8), (-38, 15, 2.6), (-54, 18, 2.4), (-63, 30, 2.3), (-58, 42, 2.4), (-43, 46.5, 2.4, 3.5)]
TX, TZ = 7.0, -6.0
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#DDF2DC'), (0, '#E3F4DE'), (.04, '#F7EFC8'), (.11, '#BDE6DC'), (.26, '#74C2E2'), (.56, '#3A92D2'), (1, '#1E66B4')]
    L = Light((48, 47, 4.9, '#FFEBBC'), ('#B4DCD6', '#CBE29C', .80), sky, [('#FFF0B8', 18, .42), ('#E8F0A0', 3.0, .18)], '#D8EED2', 1.25); C = Course('jungle', T, L, (-94, -84, 94, 80), sea=0.0, fog=(165, 1.3), seed=23); rnd = C.rnd; C.green('jungle', grass=('grass1', 'grass0', 'grass3'), flowers=(('daisy', '#FFFFFF'), ('butter', '#FF9A3A'), ('corn', '#FF5C9A'), ('bell', '#8A8CF8'), ('butter', '#FFE04A'), ('corn', '#B07CF6')), many=8.0, size=.62)
    from scipy.spatial import cKDTree as KD
    G = CubicSpline(np.arange(5), np.array([(0, -72), (1, -57), (-1, -46), (3, -36), (11, -32)], float))(np.linspace(0, 4, 160)); gk = KD(G); gorge = lambda x, z: gk.query(np.stack([np.ravel(x), np.ravel(z)], 1))[0].reshape(np.shape(x)); pond = lambda x, z: np.hypot((x - 2) / 15.0, (z - 34) / 4.6); rim = lambda x, z: ((np.abs(x) / 94) ** 4 + (np.abs(z + 2) / 82) ** 4) ** .25
    BASE = np.array([(-90, 15), (-62, 13.2), (-47, 9.4), (-30, 7.0), (-22, 5.4), (-6, 4.7), (12, 4.3), (21, 2.9), (46, 2.3), (62, 3.0), (90, 5)], float)
    def natural(x, z):
        x, z = np.asarray(x, float), np.asarray(z, float); n1, n2, n3 = noise(x, z, 1 / 29, 2), noise(x, z, 1 / 9, 3), noise(x, z, 1 / 3.5, 4); u, f = T.near(x, z, False); away = S_(3.5, 10, np.abs(u) - 3.2); h = np.interp(z, BASE[:, 0], BASE[:, 1]) + away * ((n1 - .42) * 6.0 * S_(.0, 1, away) + (n2 - .5) * 1.2) + (n2 - .5) * .35
        flat_ = S_(3.5, 0, np.maximum(np.abs(x - TX) - 21, np.abs(z - TZ - .5) - 19.5)); h = h * (1 - flat_) + 4.62 * flat_
        h = h + 12 * S_(.84, .97, rim(x, z) + .05 * (n2 - .5)) + 1.0 * (n3 - .5) * S_(.84, .92, rim(x, z)); g = gorge(x, z); w = 6.2 + 5.0 * S_(-42, -33, z); lowz = S_(-58.0, -56.6, z); inn = S_(w + 2.6, w, g + 1.4 * (n2 - .5)) * lowz; h = h * (1 - inn) + (-2.0 + .5 * n2) * inn; top_ = S_(4.4, 3.2, g) * (1 - lowz); h = h - 1.0 * top_
        p = pond(x, z); return h * S_(.80, 1.25, p) + (-1.3) * (1 - S_(.80, 1.25, p))
    C.natural = natural
    def colour(x, z, h, slope, e, f):
        a, b, d = noise(x, z, 1 / 18, 5), noise(x, z, 1 / 5, 6), noise(x, z, 1 / 1.5, 7); fine = noise(x, z, 1 / .6, 8); g = mix(mix(lin('#4C8038'), lin('#86A844'), a), lin('#346636'), .55 * S_(.5, .85, b)); g = mix(g, lin('#A6BE50'), .28 * S_(.62, .9, d)); soil = mix(lin('#7A5636'), lin('#9B7148'), d); col = mix(g, soil, .75 * S_(.66, .80, noise(x, z, 1 / 9, 21) + .15 * (d - .5))); m = np.ones(np.shape(x)) * (1 - .6 * S_(.66, .80, noise(x, z, 1 / 9, 21)))
        cliff = S_(.80, 1.35, slope + .3 * (d - .5)); rock_ = mix(mix(lin('#8B8C78'), lin('#6C6E60'), b), lin('#A8A890'), .5 * S_(.5, .8, d)); rock_ = mix(rock_, lin('#5E9440'), .65 * S_(.45, .75, .6 * a + .4 * d)); col = mix(col, rock_, cliff); m = m * (1 - cliff)
        col = mix(col, mix(lin('#A98A5C'), lin('#8C6E48'), d), .8 * S_(1.1 + .9 * b, .1, e)); m = m * (1 - .85 * S_(1.1 + .9 * b, .1, e)); near_t = S_(2.6, 0, np.maximum(np.abs(x - TX) - 20.5, np.abs(z - TZ - .5) - 18.8)); tl = np.minimum(np.abs((x / 1.6) % 1 - .5), np.abs((z / 1.6) % 1 - .5)); slab = mix(mix(lin('#A9A58E'), lin('#C0BBA0'), b), lin('#64743F'), .8 * S_(.42, .5, .5 - tl)); slab = mix(slab, lin('#6E9E42'), .6 * S_(.55, .75, d * .5 + a * .5)); col = mix(col, slab, near_t * (1 - cliff)); m = m * (1 - near_t)
        col = mix(col, mix(lin('#8D7A50'), lin('#6F6240'), b), S_(.55, .10, h)); col = mix(col, lin('#3E8C74'), .75 * S_(-.02, -.7, h)); col = mix(col, lin('#1F6E70'), .7 * S_(-.8, -1.8, h)); m = m * S_(.2, .6, h); return np.clip(col * (1 + .10 * (fine - .5))[..., None], 0, 1), np.clip(m, 0, 1), np.clip(S_(.40, .10, h) * S_(-.6, -.05, h), 0, 1)
    C.colour = colour
    def meadow(x, z, h, slope, e, kind):
        high = S_(.40, .72, noise(x, z, 1 / 11, 77)); away = np.maximum(np.abs(x - TX) - 21.5, np.abs(z - TZ - .5) - 19.8); return S_(.40, .70, h) * S_(1.15, .75, slope) * S_(.2, 1.2, away) * (.55 + .45 * kind), .18 + .66 * high, .05 + .30 * S_(.52, .74, noise(x, z, 1 / 7, 71)), noise(x, z, 1 / 13, 78)
    C.meadow = meadow; g_ = lambda x, z: float(natural(np.array([float(x)]), np.array([float(z)]))[0]); H_ = lambda x, z: float(C.height(np.array([x]), np.array([z]))[0]); look = looker(T); th = C.things; s = np.arange(T.n) * T.ds
    # the bridge of ropes
    gap = gorge(T.p[:, 0], T.p[:, 2]) < 9.2; idx = np.where(gap & (s > K_[9] - 6) & (s < K_[11] + 6))[0]; a, b = s[idx.min()], s[idx.max()]; rope = T.span(a, b, 0) > 0; T.on = 1 - T.span(a, b, 3); T.kind = np.where(T.span(a - .6, b + .6, 0) > 0, 1.0, -5.0); inside = T.span(K_[17] - 1.5, K_[19] - .5, 0) > 0; T.left = np.where(rope | inside, -.15 + .25 * inside, 3.0); T.right = T.left.copy()
    for q in np.arange(a - .4, b + .5, .92): p, F_ = T.pose(q); th.box(p - F_[:, 1] * .16, (float(T.hw[T.i(q)]) + .22, .06, .10), .02, F_, '#7A5638', DULL)
    for d in S__:
        U_ = lambda q: 1.05 + 1.5 * (2 * (q - a) / (b - a) - 1) ** 2; Q_ = np.arange(a - .4, b + .5, .92); hw = lambda q: float(T.hw[T.i(q)]) + .28; th.tube([T.pose(q, d * hw(q), U_(q))[0] for q in Q_], .085, '#C9A46A', DULL, 6); th.tube([T.pose(q, d * hw(q), .42)[0] for q in Q_], .045, '#B8935C', DULL, 5); th.tube([T.pose(q, d * hw(q), -.12)[0] for q in Q_], .085, '#8C6A40', DULL, 6)
        for q in Q_[::2]: th.tube([T.pose(q, d * hw(q), -.12)[0], T.pose(q, d * hw(q), U_(q))[0]], .028, '#C9A46A', DULL, 4)
        for q in (a - .9, b + .9): p, F_ = T.pose(q, d * (hw(q) + .12)); th.tube([p - (0, 1.2, 0), p + (0, 2.75, 0)], (.24, .19), '#6B4A30', DULL, 9); th.box(p + (0, 2.72, 0), (.27, .10, .27), .04, F_, '#C9A46A', DULL); [th.ring(p + (0, y, 0), .225, .035, UPV, '#C9A46A', DULL, 14, 5) for y in (2.3, 2.42, 2.54)]
    start(C, K_[0] + 7, stands=((-9, '#2F9A45', 9, 4, -1, 7.9), (12, '#E8862E', 8, 4, -1, 7.7), (2, '#B0483C', 9, 3, 1, 7.6)), flags=(-20, 12, 5.4, 1, 6.0), c='#2C7A45'); bends(C, ('#E8862E', '#2F9A45'), ('#E8862E', 'white'), skip=lambda i: rope[i] or inside[i])
    # the temple, torches in its passage and at its doors
    C.solid(M.pyramid(), TX, TZ, 1, y=4.62 - 1, take=0); C.taken += [(TX + i, TZ + j, 5) for i in range(-18, 19, 6) for j in range(-16, 22, 6)]; tc = M.torch()
    for x in (-9, -3, 3, 9, 15, 21): [(C.solid(tc, x, TZ + q * 3.72, 1, y=4.7 - 1 + 0, R=np.eye(3)), C.lamp(x, 4.7 + 1.55, TZ + q * 3.0, 230, '#FFA24A', reach=9)) for q in S__]
    for x, z in ((-15.5, TZ + 5.2), (-15.5, TZ - 5.2), (29.5, TZ + 5.2), (29.5, TZ - 5.2), (TX - 4.2, 15.6), (TX + 4.2, 15.6)): C.solid(M.guardian(int(x) % 2), x, z, 1.9, (-90 if x < -10 else 90 if x > 25 else 0), sink=.02, take=1.6)
    for x, z in ((-15, TZ + 7.6), (-15, TZ - 7.6), (29, TZ + 7.6), (29, TZ - 7.6), (TX - 6.6, 15.4), (TX + 6.6, 15.4)): C.solid(tc, x, z, 1.5, y=H_(x, z) - 1.5 + 0, take=.6); C.lamp(x, H_(x, z) + 2.6, z, 200, '#FF9A40', reach=8)
    # gates of roots, ruins, guardians at the road
    ar = R.rockarch(c='#7A5A3E', dark='#5A412C', top='#5FA83E')
    for q, k in ((K_[4] + 4, 4.9), (K_[8] - 2, 5.0), (K_[13] + 3, 4.8), (K_[26] - 6, 4.9)): p, F_ = T.pose(q); C.solid(ar, p[0], p[2], k, R=F_, y=p[1] - .1, take=5)
    gates = C.solids[-4:]
    for q, side, u in ((K_[1] + 20, 1, 5.4), (K_[3] - 2, -1, 6.0), (K_[6] + 4, -1, 5.6), (K_[12] - 6, 1, 6.0), (K_[15] + 6, 1, 5.6), (K_[21] - 4, 1, 5.8), (K_[24] + 4, 1, 5.6), (K_[28] + 2, 1, 5.8)): p, F_ = look(q, side * (u), side); C.free(p[0], p[2], 1.0, 1.2) and C.solid(M.guardian(int(q) % 2), p[0], p[2], 1.35, R=F_, take=1.3, sink=.03)
    for i, (q, side, u) in enumerate(((K_[2] + 4, 1, 5.0), (K_[5] - 6, 1, 5.2), (K_[7] - 4, 1, 5.0), (K_[11] + 8, -1, 5.0), (K_[16] - 6, -1, 5.0), (K_[22] + 6, 1, 5.0), (K_[25] + 2, -1, 5.0), (K_[29] - 6, 1, 5.2), (K_[30] + 6, 1, 5.6))): p, F_ = look(q, side * u, side); C.free(p[0], p[2], 1.6, 1.0) and C.solid(M.wall(i), p[0], p[2], 1, R=F_, y=H_(p[0], p[2]) - 1 - .12, take=2.0)
    for i in range(34):
        x, z = rnd.uniform(-70, 76), rnd.uniform(-60, 66); C.free(x, z, .7, 1.4) and g_(x, z) > .9 and C.solid(M.column(i % 3), x, z, rnd.uniform(1.3, 2.1), rnd.uniform(0, 90), sink=.05, take=.8)
    # the wood: giants with ropes of green, palms, plants with large leaves, ferns, blossoms, stones, lilies; green that hangs down every wall
    GI = dict(giant0=FO.giant(1), giant1=FO.giant(4, '#26592E', '#A0BC48', wide=1.12), giant2=FO.giant(7, '#1C4A32', '#7DA846', clouds=6, wide=.9)); [C.plant(n, f, see=(.30, .10)) for n, f in GI.items()]
    C.plant('oak', FO.oak(3, '#23552E', '#93B446', 'big', size=.42), see=(.26, .09)); C.plant('palm', FO.palm(1)); C.plant('palm2', FO.palm(5, '#26643A', '#9CC04C', lean=.16, n=19)); C.plant('banana', FO.bananas(1), move='sway'); C.plant('banana2', FO.bananas(4, '#23703E', '#C4D65A', 6), move='sway'); C.plant('fern', FO.fernery(1, '#23602F', '#8DBE48'), move='sway'); C.plant('fern2', FO.fernery(4, '#1F5A3C', '#7DB45A', 9, w=.28), move='sway'); C.plant('leafy', FO.bush(3, '#1E5630', '#8FBC4A', 'big', size=.62), move='tree'); C.plant('leafy2', FO.bush(8, '#2A602C', '#A6BE46', 'broad'), move='tree')
    C.plant('blossom', FO.bush(2, '#22582F', '#7FAE46', bloom='#FF5C9A'), move='tree'); C.plant('blossom2', FO.bush(5, '#22582F', '#86B04A', bloom=('#FFB02E', '#FF6A3C')), move='tree'); C.plant('vine', FO.vines(1, '#28622E', '#90B848', wide=1.2), move='sway'); C.plant('vine2', FO.vines(5, '#2F6C2C', '#A4C04C', wide=1.6, n=4), move='sway'); C.plant('reeds', FO.clump('grass3', ('#6F9A40', '#8CAE4C'), 5, 2.0, 1.35, .30, tails=3), move='sway', see=(.12, .05))
    C.prop('jrock', M.stone(1), tris=(460, 160, 60), thin=0); C.prop('jrock2', M.stone(6), tris=(460, 160, 60), thin=0); C.prop('lily', ISLE['lily'], tris=(300, 110, 40), thin=0, grounded=False)
    dry = lambda lo=.8, sl=.9: (lambda x, z, h, e: ((h > lo) & (np.abs(C.height(x + .8, z) - C.height(x - .8, z)) < 1.6 * sl) & (np.abs(C.height(x, z + .8) - C.height(x, z - .8)) < 1.6 * sl)) * 1.0); thick = lambda x, z: S_(.35, .6, noise(x, z, 1 / 18, 9))
    C.scatter(list(GI), 190, lambda x, z, h, e: dry(1.0)(x, z, h, e) * (e > 2.8) * (.25 + .75 * thick(x, z)), (3.8, 6.6), .30, 2.4); C.scatter('oak', 70, lambda x, z, h, e: dry(1.0)(x, z, h, e) * thick(z, x), (2.0, 3.2), .5, 2.0); C.scatter(['palm', 'palm2'], 120, dry(1.0), (1.9, 3.2), .42, 1.8); C.scatter(['banana', 'banana2'], 190, dry(.8), (.9, 1.7), .5, 1.0); C.scatter(['leafy', 'leafy2', 'blossom', 'blossom2'], 330, lambda x, z, h, e: dry(.8, 1.3)(x, z, h, e) * (.3 + .7 * S_(12, 4, e)), (.5, 1.05), .65, .9); C.scatter(['fern', 'fern2'], 420, lambda x, z, h, e: dry(.7, 1.4)(x, z, h, e) * (.25 + .75 * (e < 14)), (.45, 1.0), .5, .6); C.scatter(['jrock', 'jrock2'], 150, lambda x, z, h, e: (h > -.6) * (.3 + .7 * (gorge(x, z) < 14)), (.3, 1.2), .9, 1.0)
    print('  hanging:', C.hang(['vine', 'vine2'], 420, lambda x, z, h, e: 1.0 * (h > 2.0) * S_(60, 30, e), (.9, 2.0)))
    for q, k in ((K_[4] + 4, 4.9), (K_[8] - 2, 5.0), (K_[13] + 3, 4.8), (K_[26] - 6, 4.9)):      # ropes of green in the gates of roots
        p, F_ = T.pose(q)
        for x, y, w in ((-.62, 1.02, 1.0), (-.25, 1.16, 1.3), (.18, 1.16, .9), (.58, 1.04, 1.2), (-.95, .72, .9), (.96, .74, .8)):
            for z in (.42, -.42): o = p + F_ @ V3((x * k * .93, 0, z * k)); C.put('vine', o[0], o[2], w, yaw_of(F_) + (0 if z > 0 else 180), y=p[1] - .1 + y * k * .92 - 2 * w * .96, sink=0)
    C.plant('tuft', FO.clump('grass1', ('#5E9A3C', '#93B84C'), 7, 1.2, 1.6, .55), move='sway', see=(.05, .02)); C.dress(gates, ['tuft', 'tuft', 'tuft', 'fern', 'fern2', 'leafy', 'blossom', 'tuft'], 46, (.32, .72)); C.dress([k for k in C.solids if getattr(k[0], 'name', '') in ('wall', 'column')], ['tuft', 'fern', 'tuft'], 3, (.20, .42), low=-.9)
    for _ in range(60):
        x, z = rnd.uniform(-13, 17), rnd.uniform(29.8, 38.2)
        if pond(x, z) < .92: C.put('lily', x, z, rnd.uniform(.35, .62), y=-.0)
    C.scatter('reeds', 170, lambda x, z, h, e: ((h > .02) & (h < .9)) * 1.0, (.5, .95), .4, .9); C.beams(34, long=(11, 19), wide=(.6, 1.7), strong=(.14, .30))
    for i, c in enumerate((('#F03C3C', '#2F8CF0', '#FFC93A'), ('#2FB860', '#FFC93A', '#F03C3C'), ('#2F8CF0', '#FFC93A', '#FF7A2E'))): C.prop(f'bird{i}', M.bird(*c), tris=(260, 110), thin=0, grounded=False, move='wings')
    for i in range(26): C.put(f'bird{i % 3}', rnd.uniform(-60, 60), rnd.uniform(-58, 50), .62, y=rnd.uniform(9, 17))
    balloons(C, ((-30, 26, 12, 3.4), (44, 28, -26, 3.8), (-60, 27, -6, 3.6), (70, 25, 28, 3.4), (20, 32, -68, 4.0)), birds=False)
    # what moves: butterflies, toys beside the road (the parrots fly already)
    butterflies(C, 70, cs=(('#2F8CF0', '#9BE8FF'), ('#FFC93A', '#FF7A2E'), ('#FF5C9A', '#FFD0E8'))); watchers(C, ((K_[2] + 8, 1, 5), (K_[4] - 4, -1, 4), (K_[8] + 6, 1, 4), (K_[12] + 6, -1, 5), (K_[14] + 4, 1, 4), (K_[20] + 2, -1, 5), (K_[23] - 4, 1, 5), (K_[25] - 4, 1, 4), (K_[28] - 4, -1, 5), (K_[30], 1, 5)))
    C.info.update(air='flies', fires=[[x, 5.72, round(TZ + q * 3.72, 2), .5] for x in (-9, -3, 3, 9, 15, 21) for q in S__] + [[round(x, 2), round(H_(x, z) + 1.55, 2), round(z, 2), .75] for x, z in ((-15, TZ + 7.6), (-15, TZ - 7.6), (29, TZ + 7.6), (29, TZ - 7.6), (TX - 6.6, 15.4), (TX + 6.6, 15.4))])
    C.ridge(300, -4, 95, '#5F8A6A', .80, 4, 1.4, .4); C.ridge(215, -4, 58, '#4F7F44', .62, 6, 1.2, 1.0)
    C.info.update(paint=['#5E5848', '#8A8068', '#F6EFD2', '#E8702E'], water=['#9FE8CF', '#2FA59A', '#14697A'], falls=[[1, 12.9, -57.9, 8.5, 13.0, 0, 3.0], [-6.2, 11.9, -57.6, 2.6, 12.0, 6, 2.7], [8.0, 11.7, -57.5, 2.2, 11.8, -6, 2.7]], ramps=[[round(K_[2] + 14, 1), 4.6, 1.15, 2.2, 0], [round(K_[14] - 4, 1), 4.4, 1.05, 1.5, 1.1]], items=[round(q, 1) for q in (K_[2] + 4, K_[6] + 8, K_[12] + 2, K_[16] - 2, K_[21] + 6, K_[27] - 4)], pads=[[round(K_[1] + 14, 1), 0], [round(K_[9] - 8, 1), 0], [round(K_[17] + 8, 1), 0], [round(K_[23] + 2, 1), 1.0], [round(K_[29] - 4, 1), -1.0]], laps=3, podium=[9, -1.2, 138], tour=[[10, 15, -27, 0, 6.5, -56, -5, -1.5, -2], [26, 21, 44, 7, 8, -6, -7, -3, -3]]); return C
