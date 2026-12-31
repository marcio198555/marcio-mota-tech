"""The beach (5.0), first circuit: along the shore, over a long pier with a big wheel, up the hill of the lighthouse, through a gate of rock and a village."""
from c_kit import *
import t_foliage as G
PTS = [(-20, 34, 1.0, 3.5), (0, 35, 1.0, 3.5), (22, 34, 1.0, 3.3), (40, 28, 1.1), (50, 14, 1.3), (47, -2, 1.5), (37, -12, 1.5), (38, -25, 1.4), (50, -34, 1.5, 2.8), (59, -46, 1.7, 2.7), (47, -57, 1.7, 2.7), (30, -50, 1.7, 2.7), (15, -43, 1.6, 2.7), (0, -44, 1.8, 2.7), (-15, -50, 3.2, 2.9), (-32, -47, 5.2, 2.9), (-43, -33, 6.4, 2.9), (-35, -18, 6.0, 2.9), (-18, -15, 5.0, 3.0), (-8, -4, 3.8), (-15, 9, 2.6), (-32, 9, 2.3), (-47, 2, 2.2), (-60, 12, 1.6), (-57, 27, 1.2), (-40, 35, 1.0, 3.3)]
COAST = [(-72, 36), (-52, 45), (-20, 47), (10, 47.5), (36, 43), (56, 33), (65, 15), (62, -4), (52, -14), (54, -26), (51, -36), (38, -35), (25, -33), (14, -28), (4, -27), (-4, -32), (-7, -44), (-12, -58), (-28, -62), (-46, -58), (-58, -43), (-59, -24), (-57, -10), (-68, -1), (-78, 12), (-79, 26)]
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#D9F3FC'), (0, '#D9F3FC'), (.04, '#ADE2FB'), (.11, '#74C8F9'), (.26, '#45A8F3'), (.55, '#2684E6'), (1, '#175FCB')]
    L = Light((-48, 41, 5.0, '#FFE0AE'), ('#B4DCFF', '#EAF0E6', .92), sky, [('#FFF3C0', 26, .20)], '#CDEBF7', 1.0); C = Course('beach', T, L, (-88, -78, 80, 58), sea=0.0, fog=(160, 1.45), seed=3); rnd = C.rnd; C.green('beach', grass=('grass1', 'grass0', 'grass3', 'grass2'), flowers=(('daisy', '#FFFFFF'), ('butter', '#FFD428'), ('poppy', '#F2503C'), ('clover', '#F59AC8'), ('daisy', '#FFB8D8'), ('butter', '#FF9A4A')), many=7.5, size=.58)
    # the coast: how far inside every place is
    N = 1024; x0, z0, x1, z1 = -110, -100, 100, 80; P = np.array(curve([(a, b, 0, 0) for a, b in COAST + COAST[:3]], 12))[:, :2]; m = np.zeros((N, N), 'u1'); cv2.fillPoly(m, [np.round((P - (x0, z0)) / (x1 - x0, z1 - z0) * N * 16).astype(np.int32)], 1, shift=4); px = (x1 - x0) / N; dist = (cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 5)) * px; dist = gaussian_filter(dist, 4)
    def inland(x, z): q = [(np.asarray(z, float) - z0) / (z1 - z0) * N, (np.asarray(x, float) - x0) / (x1 - x0) * N]; return map_coordinates(dist, [np.clip(q[0], 0, N - 1).ravel(), np.clip(q[1], 0, N - 1).ravel()], order=1).reshape(np.shape(x))
    hill = lambda x, z, a, b, r, h: h * np.exp(-(((x - a) ** 2 + (z - b) ** 2) / r ** 2) ** 1.25)
    def natural(x, z):
        c = inland(x, z) + 1.6 * (noise(x, z, 1 / 14, 1) - .5); h = np.where(c > 0, 1.15 * (1 - np.exp(-np.maximum(c, 0) / 6.5)), -3.6 * (1 - np.exp(np.minimum(c, 0) / 9.0))); inn = S_(2, 12, c); h = h + inn * ((noise(x, z, 1 / 22, 2) - .45) * 1.5 + (noise(x, z, 1 / 7, 3) - .5) * .25)
        return h + S_(-1, 9, c) * (hill(x, z, -33, -36, 21, 6.4) + hill(x, z, -20, -12, 13, 3.4) + hill(x, z, 22, -16, 15, 2.6) + hill(x, z, 12, 8, 17, 2.2) + hill(x, z, -62, -14, 9, 2.6)) + S_(-6, 3, c) * hill(x, z, -30, -33, 6.5, 1.6)
    C.natural = natural
    def colour(x, z, h, slope, e, f):
        c = inland(x, z) + 2.2 * (noise(x, z, 1 / 9, 4) - .5); a, b, d = noise(x, z, 1 / 16, 5), noise(x, z, 1 / 5, 6), noise(x, z, 1 / 1.6, 7); fine = noise(x, z, 1 / .7, 8); sand = mix(mix(lin('#F6DDA8'), lin('#EBCB8E'), a), lin('#FFEBC4'), .5 * d); rip = .5 + .5 * np.sin((x * .5 + z + 2.2 * np.sin(x * .22) + 1.1 * b) * 3.6); sand = mix(sand, lin('#DDB676'), .16 * rip * S_(7, 2, np.abs(c - 4)))
        grass = mix(mix(lin('#5F9640'), lin('#98B84E'), .15 + .75 * a), lin('#467F3E'), .45 * S_(.55, .85, b)); grass = mix(grass, lin('#B9C662'), .35 * S_(.6, .9, d)); g = S_(7.0, 10.5, c + 2.5 * (b - .5)) * S_(.3, 1.1, h); col = mix(sand, grass, g)
        col = mix(col, mix(lin('#E8C98F'), lin('#D9B276'), d), g * .85 * S_(.9 + .8 * b, .1, e)); rim = S_(.9 + .8 * b, .1, e); rocky = S_(.55, .95, slope + .25 * (d - .5)) * S_(1.8, 2.8, h); layers = .5 + .5 * np.sin(h * 7 + 2.5 * np.sin(x * .7) + 2 * np.sin(z * .8)); col = mix(col, mix(lin('#C9A98A'), lin('#9A7F6C'), layers), rocky)
        wet = S_(.42, .12, h) * S_(-.6, -.05, h); col = mix(col, lin('#B98F58'), .75 * S_(.36, .10, h)); col = mix(col, lin('#8FD8C6'), .75 * S_(-.05, -1.1, h)); col = mix(col, lin('#2FA3B8'), .8 * S_(-1.0, -3.3, h))
        return np.clip(col * (1 + .10 * (fine - .5))[..., None], 0, 1), np.clip(g * (1 - .9 * rim) - rocky, 0, 1), np.clip(wet, 0, 1)
    C.colour = colour
    def meadow(x, z, h, slope, e, kind):
        c = inland(x, z) + 2.2 * (noise(x, z, 1 / 9, 4) - .5); g = S_(6.6, 10.0, c + 2.5 * (noise(x, z, 1 / 5, 6) - .5)) * S_(.3, 1.0, h) * S_(1.2, .8, slope); dune = S_(1.8, 4.0, c) * (1 - g) * S_(.60, .74, noise(x, z, 1 / 4.5, 61)) * S_(.45, .7, h) * .55; high = S_(.42, .72, noise(x, z, 1 / 11, 77)); return np.maximum(g, dune), np.where(dune > g, .95, .16 + .60 * high), (.05 + .34 * S_(.50, .74, noise(x, z, 1 / 8, 71))) * g, noise(x, z, 1 / 14, 78)
    C.meadow = meadow
    # which part of the road lies on what: the pier is wood over the water
    pier = T.span(K_[8] + 3, K_[14] - 6, 0); T.on = 1 - T.span(K_[8] + 5, K_[14] - 8, 5); T.kind = np.where(pier > 0, 1.0, 0); hill_ = T.span(K_[14] - 4, K_[18] + 4); T.left = np.where(pier > 0, -.15, 3.4); T.right = np.where(pier > 0, -.15, 3.4); T.right = np.where(hill_ > 0, 1.0, T.right)
    th = C.things; W_, D_ = R.WOOD, R.DWOOD
    def post(p, F_, q, d):                               # posts of the pier: down into the sea, a head of white, a rope to the next
        f = V3((p[0], 0, p[2])); th.rev([(-4.6, .17), (p[1] + .52, .15), (p[1] + .56, .17), (p[1] + .72, .17), (p[1] + .80, .10), (p[1] + .80, .0001)], f + F_[:, 0] * d * .16, UPV, D_, DULL, 9); th.rev([(p[1] + .50, .175), (p[1] + .70, .178)], f + F_[:, 0] * d * .16, UPV, 'white', PAINT, 9)
        o, _ = T.pose(q + 3.0, d * (float(T.hw[T.i(q + 3.0)]) + .16)); a = p + F_[:, 0] * d * .16; [th.tube([a + (0, y, 0), a * .75 + o * .25 + (0, y - .09, 0), (a + o) / 2 + (0, y - .12, 0), a * .25 + o * .75 + (0, y - .09, 0), o + (0, y, 0)], .032, '#F3E3C0', DULL, 6) for y in (.60, .30)]
    C.along(K_[8] + 3.5, K_[14] - 7, 3.0, post, both=True)
    def beam(p, F_, q, d): s_ = float(T.hw[T.i(q)]); th.box(p - F_[:, 1] * .20, (s_ + .22, .07, .11), .02, F_, D_, DULL)
    C.along(K_[8] + 2, K_[14] - 6, 1.5, beam, side=1, u=0) if False else [beam(*T.pose(q, 0), q, 1) for q in np.arange(K_[8] + 2, K_[14] - 5, 1.5)]
    # start: gantry, stands, flags, huts, boards
    p, F_ = T.pose(K_[0] + 6); C.solid(R.gantry(4.1), p[0], p[2], 1, R=F_, y=p[1] - .02); C.info['start'] = round(K_[0] + 6, 2)
    def look(q, u, side): p, F_ = T.pose(q, u); t_, n_, r_ = -F_[:, 2], UPV, F_[:, 0]; r_ = nrm(r_ - n_ * (r_ @ n_)); z = r_ * -side; return p, np.stack([np.cross(n_, z), n_, z], 1)      # looks at the road from its side
    for i, (q, c) in enumerate(((K_[0] - 7, 'royal'), (K_[0] + 13, '#EE3E42'), (K_[1] + 2, '#FFB400'))): u = -(3.5 + 4.3); p, F_ = look(q, u, -1); C.solid(R.stand(c, 9, 4, i * 40), p[0], p[2], 1.05, R=F_, take=4.6); seats(C, p, F_, 1.05, 9, 4, i * 40)
    p, F_ = look(K_[3] - 2, 9.0, 1); C.solid(R.stand('#2F9A45', 7, 3, 150), p[0], p[2], 1.0, R=F_, take=4.0); seats(C, p, F_, 1.0, 7, 3, 150)
    flagline(C, [look(q, 5.6, 1) for q in np.arange(K_[0] - 18, K_[2] - 4, 6.0)])
    hu = [R.hut(c) for c in ('#2EA0F2', '#EE3E42', '#2FB45C', '#FFB400', '#FF7FB0')]
    for i in range(9): x = -22 + 4.1 * i; z = 43.4 + .4 * math.sin(i); C.solid(hu[i % 5], x, z, 1.05, 180 + rnd.uniform(-7, 7), take=1.4)
    # bends: boards and tyres outside
    k = np.abs(T.k); peaks = [i for i in range(T.n) if k[i] > 1 / 21 and k[i] == k[np.arange(i - 16, i + 17) % T.n].max()]; tb = {(q, c): R.board(q, c) for q in (1, -1) for c in ('#EE3E42', '#2263C8')}
    for j, i in enumerate(peaks):
        s_ = -np.sign(T.k[i])
        for d in (-7, 0, 7):
            q = (i * T.ds + d) % T.L; hw = float(T.hw[T.i(q)]); side = float(T.right[T.i(q)] if s_ > 0 else T.left[T.i(q)]); u = s_ * (hw + (1.9 if side > 1.5 else .55)); p, F_ = T.pose(q, u); o = T.pose(q - 9)[0]; z = o - p; z[1] = 0; z = nrm(z); y = p[1] if side < 1.5 else None; C.solid(tb[(int(-s_), ('#EE3E42', '#2263C8')[j % 2])], p[0], p[2], .80 if side > 1.5 else .62, R=np.stack([np.cross(UPV, z), UPV, z], 1), y=y, take=1.0)
    ty = R.tyres(n=4)
    for i in peaks:
        s_ = -np.sign(T.k[i])
        for d in np.arange(-10, 11, 2.35):
            q = (i * T.ds + d) % T.L
            if T.kind[T.i(q)] > .5 or hill_[T.i(q)] > .5: continue
            p, F_ = T.pose(q, s_ * (float(T.hw[T.i(q)]) + 3.0)); C.solid(ty, p[0], p[2], .95, R=np.stack([F_[:, 2] * -s_, UPV, F_[:, 0] * -s_], 1) @ rotm((0, 0, 0)))
    rl = R.rail()
    def guard(p, F_, q, d): C.solid(rl, p[0], p[2], .92, R=np.stack([F_[:, 2] * -1, F_[:, 1], F_[:, 0] * -1], 1), y=p[1] - .02)
    C.along(K_[14] - 3, K_[18] + 4, 1.84, guard, side=1, u=.85)
    # the big wheel beside the pier, the lighthouse on its hill, a gate of rock, the village
    p, F_ = look(K_[9] + 7, 8.6, 1); C.solid(Z.wheelstand(), p[0], p[2], 5.2, R=F_, y=1.45, take=6); axle = (p, F_); [th.rev([(-4.6, .24), (1.4, .24)], p + F_ @ V3((x, -p[1], z)), UPV, D_, DULL, 9) for x in (-3.4, 0, 3.4) for z in (-1.8, 1.8)]; th.box((p[0], 1.36, p[2]), (4.3, .12, 2.6), .03, F_, W_, DULL)
    a, F_ = T.pose(K_[9] + 7, float(T.hw[T.i(K_[9] + 7)]) + 3.2); th.box((a[0], 1.36, a[2]), (3.4, .10, 1.1), .03, F_, W_, DULL)
    C.solid(ISLE['lighthouse'](), -29.5, -33, 4.4, 200, sink=.05, take=4.2); C.solid(R.rockarch(), *T.pose(K_[18] + 5)[0][[0, 2]], 4.1, R=T.pose(K_[18] + 5)[1], y=T.pose(K_[18] + 5)[0][1] - .1, take=6.5); gate = C.solids[-1:]
    HOMES = (('cottage', -24, 16.5, 1.9, 190), ('cottage2', -33, 17.0, 2.0, 172), ('cottage3', -42, 13.5, 1.9, 150), ('cottage', -28, .5, 1.9, 10), ('cottage2', -39, -4.5, 1.9, 20), ('cottage3', -4, 13.5, 1.8, 250)); spots(C, HOMES)
    for x, z in ((-19.5, 14.8), (-37.2, 2.8), (-8.0, 7.6)): C.solid(R.stall(('#FF9DC2', '#79CCFF', '#FFC928')[int(x) % 3]), x, z, 1.0, 160 if z > 9 else 20, take=1.3)
    # the beach: towers, parasols, boards to surf, castles of sand, boats, buoys
    for x, z, yaw in ((61.0, 24, 60), (-68, 33, -40), (8, 45.4, 0)): C.solid(R.tower(), x, z, 1.35, yaw, take=1.6)
    sf = [R.surf(a, b) for a, b in (('#FF8629', 'white'), ('#2EA0F2', '#FFC928'), ('#EE3E42', 'white'), ('#2FB45C', '#FFF3D9'))]
    C.prop('parasol', ISLE['parasol'], tris=(1100, 380, 130), thin=0); C.prop('towel', ISLE['towel'], tris=(200, 60), thin=0); C.prop('castle', ISLE['sandcastle'], tris=(1700, 560, 160), thin=0); C.prop('buoy', ISLE['buoy'], tris=(500, 170, 70), thin=0, move='float'); C.prop('boat', R.boat, tris=(3200, 1000, 300), thin=0, move='float'); C.prop('boat2', lambda: R.boat('#2263C8', '#FFC928'), tris=(3200, 1000, 300), thin=0, move='float'); C.prop('cone', R.cone_, tris=(420, 150, 50), thin=0)
    shore = lambda a, b: (lambda x, z, h, e: ((inland(x, z) > a) & (inland(x, z) < b) & (h > .25)) * 1.0)
    C.scatter('parasol', 34, shore(2.5, 8), (.95, 1.15), 1.1, 2.2); C.scatter('towel', 26, shore(2.2, 7), (.7, .8), .8, 2.0); C.scatter('castle', 9, shore(1.4, 4), (.42, .6), .7, 2.0)
    for i, (x, z) in enumerate(((63.5, 27), (64.2, 25.2), (64.4, 20), (-73, 29), (-74, 24), (30, 43.6), (31.4, 43.4), (32.8, 43.0), (57, -8), (58, -6.4))): C.solid(sf[i % 4], x, z, 1.05, rnd.uniform(-40, 40), take=.4)
    sea = lambda x, z, h, e: (h < -1.4) * 1.0
    C.scatter(['boat', 'boat2'], 15, sea, (1.5, 2.2), 4, 5, tilt=(0, 0)); C.scatter('buoy', 26, lambda x, z, h, e: ((h < -1.0) & (h > -2.6)) * 1.0, (.5, .62), 1.2, 2.5)
    for k_ in C.copies:
        if k_['name'] in ('boat', 'boat2', 'buoy'): k_['p'][1] = k_['q'] * (.72 if k_['name'] != 'buoy' else .55)
    # palms, pines of the sea on the hill, olive trees, bushes in blossom, agaves on the dunes, rocks
    PA = dict(palm=G.palm(1), palm2=G.palm(4, '#2A6A40', '#B0CC50', lean=.40), palm3=G.palm(7, '#27643A', '#98BE4A', lean=.12, n=19)); PI = dict(stonepine=G.stonepine(1), stonepine2=G.stonepine(4, '#28573A', '#A9C464', wide=1.12))
    [C.plant(n, f) for n, f in {**PA, **PI, 'oak': G.oak(2, '#34602F', '#A9BC50'), 'olive': G.oak(5, '#4C6A48', '#B7C68A', 'clump', 'clump', '#8C7A62', wide=1.08, high=.88, size=.34)}.items()]
    for n, c in (('hibiscus', '#FF5C86'), ('hibiscus2', '#FF8A4A'), ('hibiscus3', '#FFF0F2'), ('bougain', '#D8469E')): C.plant(n, G.bush(len(n), '#2A5C32', '#94B848', bloom=c), move='tree')
    C.plant('bush', G.bush(1), move='tree'); C.plant('berry', G.bush(3, berry='#E2362F'), move='tree'); C.plant('agave', G.agave(1), move='still', see=(.16, .06)); C.plant('agave2', G.agave(3, '#A6BC82', 4), move='still', see=(.16, .06)); C.plant('banana', G.bananas(2), move='sway')
    C.plant('tuft', G.clump('grass1', ('#6E9A44', '#A8BC58'), 7, 1.2, 1.6, .55), move='sway', see=(.05, .02)); C.dress(gate, ['tuft', 'tuft', 'tuft', 'bush', 'hibiscus', 'tuft', 'agave'], 46, (.30, .68))
    homes(C, HOMES, green=('hibiscus', 'hibiscus2', 'bougain'))
    C.prop('rock', ISLE['rock'], tris=(460, 160, 60), thin=0); C.prop('rock2', ISLE['rock2'], tris=(460, 160, 60), thin=0); C.plant('reeds', G.clump('grass3', ('#A8AE58', '#C2BE6E'), 5, 2.0, 1.35, .30, tails=2), move='sway', see=(.12, .05)); C.prop('lamp', ISLE['lamp'], tris=(1100, 380, 130), thin=0)
    for i, q in enumerate(np.arange(K_[8] + 9, K_[14] - 10, 11)): d = 1 if i % 2 else -1; p, F_ = T.pose(q, d * (float(T.hw[T.i(q)]) + .38)); C.put('lamp', p[0], p[2], 1.25, 0, y=p[1] - .1, sink=0)
    for i, q in enumerate(np.arange(K_[0] - 14, K_[3], 7.0)): p, F_ = T.pose(q, -(float(T.hw[T.i(q)]) + 2.6)); C.free(p[0], p[2], .8, 1.0) and C.put(('palm', 'palm3', 'palm2')[i % 3], p[0], p[2], rnd.uniform(2.4, 3.0), take=.8)
    green = lambda lo, hi=99: (lambda x, z, h, e: ((inland(x, z) > lo) & (inland(x, z) < hi) & (h > .5)) * (.25 + .75 * S_(.35, .7, noise(x, z, 1 / 18, 9))))
    C.scatter(list(PA), 150, lambda x, z, h, e: ((inland(x, z) > 3.2) & (inland(x, z) < 17) & (h > .45) & (e < 30)) * (.3 + .7 * S_(.3, .7, noise(x, z, 1 / 13, 11))), (2.0, 3.3), .36, 1.7)
    C.scatter(list(PI), 110, lambda x, z, h, e: (h > 2.5) * 1.0, (1.9, 3.1), .50, 1.7); C.scatter(['oak', 'olive', 'olive'], 90, green(13), (1.6, 2.7), .60, 1.7); C.scatter(['hibiscus', 'hibiscus2', 'hibiscus3', 'bougain', 'bush', 'bush', 'berry'], 260, lambda x, z, h, e: green(6)(x, z, h, e) * (.3 + .7 * S_(9, 3, e)), (.5, 1.0), .72, .9); C.scatter(['agave', 'agave2'], 90, lambda x, z, h, e: ((inland(x, z) > 3.0) & (h > .6)) * (.2 + .8 * S_(10, 6, inland(x, z))), (.45, .85), .8, .9); C.scatter('banana', 26, lambda x, z, h, e: ((h > 1.2) & (inland(x, z) > 8)) * S_(16, 8, np.minimum(np.hypot(x + 30, z - 8), np.hypot(x + 6, z - 12))), (1.0, 1.6), .6, 1.4); C.scatter(['rock', 'rock2'], 130, lambda x, z, h, e: (h > -.6) * (.12 + .88 * (np.abs(inland(x, z)) < 3)), (.3, 1.05), .9, 1.3)
    C.scatter('reeds', 90, shore(3.0, 8), (.40, .72), .5, 1.0); C.beams(16, strong=(.08, .18))
    # in the sky: balloons
    C.prop('balloon', R.balloon, tris=(2800, 900, 260), thin=0, grounded=False, move='hover'); C.prop('balloon2', lambda: R.balloon('#2EA0F2', 'white', '#FFC928'), tris=(2800, 900, 260), thin=0, grounded=False, move='hover'); C.prop('balloon3', lambda: R.balloon('#62C746', '#FFC928', '#FF7F72'), tris=(2800, 900, 260), thin=0, grounded=False, move='hover'); C.prop('gull', R.gull, tris=(150, 70), thin=0, grounded=False, move='wings')
    for i, (x, y, z, q) in enumerate(((-6, 17, 6, 3.4), (28, 21, -34, 3.8), (-58, 19, -2, 3.6), (52, 16, 40, 3.2), (-20, 24, -70, 4.0), (72, 22, -24, 4.0), (-74, 17, 44, 3.4))): C.put(('balloon', 'balloon2', 'balloon3')[i % 3], x, z, q, y=y)
    for i in range(26): a = rnd.uniform(0, 6.28); r_ = rnd.uniform(20, 62); C.put('gull', r_ * math.sin(a), r_ * .8 * math.cos(a) - 8, .34, y=rnd.uniform(6, 13))
    # what moves: the big wheel, boats under sail, a plane with its banner, toys beside the road
    ferris(C, *axle, 5.2, 1.45); C.prop('sail', lambda: R.boat('#8A4FE0', 'white'), tris=(3200, 1000, 300), thin=0, grounded=False); C.prop('sail2', lambda: R.boat('#EE3E42', '#FFC928'), tris=(3200, 1000, 300), thin=0, grounded=False)
    sea_ = [(76, -20), (73, 12), (64, 40), (36, 53), (0, 56), (-38, 55), (-74, 47), (-86, 16), (-79, -16), (-71, -50), (-36, -72), (0, -71), (34, -73), (66, -72), (79, -50)]; W_ = lambda q: [(x, -.28 * q, z) for x, z in sea_]; weed(C, W_(1), 2.2); [C.ride(n, W_(q), 2, 2.3, q=q, at=a) for n, q, a in (('sail', 2.3, 0), ('sail2', 2.0, 118))]
    flight(C, [(62, 17, -10), (40, 18.5, 30), (-6, 17, 40), (-56, 18, 26), (-68, 19, -14), (-40, 18, -48), (10, 17, -52), (50, 18, -44)]); butterflies(C, 26)
    bunting(C, (K_[0] - 14, K_[0] + 21, K_[2] - 8, K_[21] + 2, K_[24] + 14)); watchers(C, ((K_[3] + 6, -1, 5), (K_[4] + 12, 1, 4), (K_[7] - 3, 1, 5), (K_[17] + 6, -1, 4), (K_[19] + 4, 1, 5), (K_[21] + 4, 1, 5), (K_[23], -1, 4), (K_[25] - 2, -1, 5)))
    # what one drives over and collects
    C.ridge(300, -2, 40, '#6F9A78', .80, 3, 1.1, .3); C.ridge(225, -2, 18, '#7FA058', .60, 7, .9, .9)
    C.info.update(air='sea', ramps=[[round(K_[22] - 6, 1), 4.6, 1.15, 2.2, 0], [round(K_[4] + 4, 1), 4.2, 1.0, 1.35, 1.4]], items=[round(q, 1) for q in (K_[2] + 6, K_[7] + 4, K_[12] + 4, K_[17] + 2, K_[21] + 5)], pads=[[round(K_[5] + 9, 1), 1.1], [round(K_[10] + 8, 1), -1.0], [round(K_[14] + 4, 1), 0], [round(K_[19] + 8, 1), 1.2], [round(K_[24] + 8, 1), -1.3]], laps=3, podium=[9, -1.2, 138], tour=[[20, 11, -24, -8, 3, -46, -4.5, -0.8, -2], [-52, 11, 20, -22, 3, 2, 4, -1, -1.5]]); return C
