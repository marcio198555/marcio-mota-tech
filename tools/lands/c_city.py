"""The city by night (5.0), fourth circuit: wet streets between towers and signs of light, up to a high road, below it and out again, along the harbour."""
from c_kit import *
import t_props_city as M, t_props_block as B
import t_foliage as G
from t_props_city import CYAN, PINK, GOLD, LIME, VIOLET, ORANGE
PTS = [(-26, 46, 1.2, 3.7), (0, 46.5, 1.2, 3.7), (26, 46, 1.2, 3.7), (48, 42, 1.2, 3.5), (59, 29, 1.5), (54, 15, 2.6), (39, 9, 4.7), (22, 11, 6.4), (8, 6, 6.9), (2, -8, 6.9), (7, -23, 6.8), (24, -30, 6.5), (43, -28, 5.8), (58, -37, 4.4), (53, -52, 3.0), (34, -57, 1.8), (12, -54, 1.3), (-12, -53, 1.2), (-29, -45, 1.2), (-29, -30, 1.2), (-12, -19, 1.2), (8, -17.5, 1.2), (23, -11, 1.2), (24.5, 2, 1.2), (15, 14, 1.2), (0, 23, 1.2), (-19, 20, 1.2), (-37, 8, 1.2), (-55, 9, 1.2), (-64, 23, 1.2), (-57, 39, 1.2, 3.4), (-43, 45, 1.2, 3.6)]
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#3A2A74'), (0, '#43307F'), (.05, '#5A3590'), (.14, '#2F277A'), (.34, '#171A58'), (.65, '#0C1140'), (1, '#070A2C')]
    L = Light((38, 46, .62, '#A9BEFF'), ('#4454A8', '#54408F', .46), sky, [('#C9D6FF', 260, .8), ('#7A8BFF', 14, .16)], '#3A2A74', 1.9); C = Course('city', T, L, (-88, -80, 88, 78), sea=-.2, fog=(150, 1.35), seed=21); rnd = C.rnd; C.green('city', grass=('grass1', 'grass0'), flowers=(('tulip', '#FF6FC0'), ('daisy', '#FFFFFF'), ('spike', '#A78CFF'), ('butter', '#FFD23C')), many=8.0, size=.46); C.share = .36
    quay = lambda x, z: np.maximum(np.abs(x) - 80, np.maximum(z - 66, -z - 72))      # > 0: over the water
    def natural(x, z): return np.where(quay(x, z) > 0, -3.4, .95) + 0 * x
    C.natural = natural; box_ = lambda x, z, a: np.maximum(np.abs(x - a[0]) - a[2], np.abs(z - a[1]) - a[3]); PARKS = [(-38, 27, 9, 6), (38, 27, 9, 9), (-4, -36, 12, 7), (-60, -18, 9, 14)]
    def colour(x, z, h, slope, e, f):
        a, b, d = noise(x, z, 1 / 18, 5), noise(x, z, 1 / 5, 6), noise(x, z, 1 / 1.6, 7); fine = noise(x, z, 1 / .7, 8); tile = np.minimum(np.abs((x / 1.5) % 1 - .5), np.abs((z / 1.5) % 1 - .5)); ck = (np.floor(x / 1.5) + np.floor(z / 1.5)) % 2
        col = mix(mix(lin('#7E84B4'), lin('#9AA0CC'), .35 * ck + .5 * a), lin('#5A608F'), .6 * S_(.485, .5, .5 - tile)); col = mix(col, lin('#B9BEE0'), .5 * S_(.35, .0, np.abs(e - 1.0)))
        g = np.zeros(np.shape(x))
        for P in PARKS: g = np.maximum(g, S_(.2, -.3, box_(x, z, P)))
        g = g * S_(1.3, 1.9, e); col = mix(col, mix(mix(lin('#2F9A5A'), lin('#58C878'), a), lin('#1F7A4C'), .5 * b), g); q = quay(x, z); col = mix(col, lin('#C9CDE8'), S_(-.9, -.6, q) * S_(.1, -.1, q)); col = mix(col, lin('#2A2F5C'), S_(-.1, .1, q)); return np.clip(col * (1 + .06 * (fine - .5))[..., None], 0, 1), g, np.clip((1 - g) * .55, 0, 1)
    C.colour = colour; C.meadow = lambda x, z, h, slope, e, kind: (kind * S_(.4, .9, h), .22 + .25 * noise(x, z, 1 / 6, 77), .10 + .35 * S_(.5, .72, noise(x, z, 1 / 5, 71)), noise(x, z, 1 / 9, 78)); look = looker(T); th = C.things
    # the high road: columns, walls with a tube of light
    hi = T.p[:, 1] > 2.7; up = T.span(K_[5] + 2, K_[14] + 1, 0) * hi; T.on = 1 - gaussian_filter1d(up * 1.0, 1.0 / T.ds, mode='wrap'); T.on = np.where(up > 0, 0, np.where(T.on > .97, 1, T.on)); T.kind = np.full(T.n, -2.0); wall = up > 0; T.left = np.where(wall, -.10, 2.6); T.right = T.left.copy(); s0 = np.where(wall)[0][0] * T.ds; s1 = np.where(wall)[0][-1] * T.ds; col_ = M.column()
    for q in np.arange(s0, s1, 1.0):
        p, F_ = T.pose(q); hw = float(T.hw[T.i(q)]); th.box(p - F_[:, 1] * .34, (hw + .42, .20, .53), .03, F_, '#474E8C', DULL)
        for d in S__: o = p + F_[:, 0] * d * (hw + .22); th.box(o + F_[:, 1] * .16, (.17, .34, .53), .03, F_, '#5A62A8', DULL)
    for d, c in ((1, PINK), (-1, CYAN)): P = [T.pose(q, d * (float(T.hw[T.i(q)]) + .22), .56)[0] for q in np.arange(s0, s1 + .1, 1.5)]; th.tube(P, .055, c, LAMP, 6); P = [T.pose(q, d * (float(T.hw[T.i(q)]) + .42), -.30)[0] for q in np.arange(s0, s1 + .1, 1.5)]; th.tube(P, .045, VIOLET, LAMP, 5)
    low = np.where(~wall)[0]
    for q in np.arange(s0 + 4, s1 - 2, 9.0):
        for dq in (0, 1.5, -1.5, 3, -3):                 # a column never stands on the street below
            p, F_ = T.pose(q + dq)
            if p[1] > 3.6 and (np.hypot(T.p[low, 0] - p[0], T.p[low, 2] - p[2]) - T.hw[low]).min() > 1.6: C.solid(col_, p[0], p[2], 1.0, R=np.stack([nrm(F_[:, 0] * (1, 0, 1)), UPV, np.cross(nrm(F_[:, 0] * (1, 0, 1)), UPV)], 1), y=p[1] - 1.0 - .52, take=1.2); break
    start(C, K_[0] + 8, stands=((-9, PINK, 9, 4, -1, 7.9), (12, '#2263C8', 9, 4, -1, 7.9)), c='#7A3FE0'); bends(C, ('#EE3E42', '#7A3FE0'), ('#7A3FE0', 'white'), skip=lambda i: up[i] > .5)
    for q in (K_[0] + 8 - 1.2, K_[0] + 8 + 1.2):         # light on the start
        for d in S__: p, _ = T.pose(q, d * 2.6); C.lamp(p[0], p[1] + 3.6, p[2], 300, '#DDE6FF', reach=12)
    # square with the arrow, a screen, the big wheel at the harbour
    C.solid(M.pillar(), 38, 27, 1.35, 200, sink=0, take=3.4); C.lamp(38, 6.5, 31.5, 420, '#FFC94A', reach=17); C.lamp(38, 6.5, 22.5, 420, '#FFC94A', reach=17)
    C.solid(Z.wheelstand('#7A3FE0'), -33, 60.5, 5.6, 180, y=.95, take=7.0); [C.lamp(-33 + a, b, 56.5, 160, k, reach=15) for a, b, k in ((-4, 8, PINK), (4, 8, CYAN), (0, 3.5, GOLD))]
    p, F_ = look(K_[2] + 6, 10.5, -1); C.solid(M.screen(), p[0], p[2], 1.25, R=F_, y=p[1] + 3.6, take=4.2); C.lamp(p[0] + F_[0, 2] * 2.4, p[1] + 4.6, p[2] + F_[2, 2] * 2.4, 300, '#6F8CFF', reach=15)
    # the monorail round the town: its way stays free
    mono = [(-72, -40), (-71, -60), (-52, -66), (0, -66.5), (52, -66), (69, -58), (70, -20), (70, 20), (68.5, 44), (56, 55.5), (20, 56), (-14, 55.5), (-48, 55.5), (-66, 53), (-72.5, 34), (-73, 0)]; mw = np.array(curve([(x, 7.4, z, 0) for x, z in mono[-1:] + mono + mono[:2]], 14))[14:14 * (len(mono) + 1) + 1, :3]; C.keep(mw, 1.5, closed=False)
    # houses: every lot that is free; tall ones at the edge, shops along the streets
    PAL = dict(brick=(('#A4545E', '#94506C', '#86544C', '#A8604E'), ('#E8CDB0', '#D8C0C8', '#CDB8A4')), deco=(('#3E4C96', '#4C4290', '#2F5C84', '#5E4080'), ('#C9BCF0', '#BFD8F0', '#F0D0C0')), round=(('#5A6BC0', '#4A86A8', '#7A5AB0', '#B06A9A'), ('#C9BCF0', '#BFD8F0', '#F0D0C0')), slab=(('#C8C2E8', '#A8C8E0', '#E0C0D0', '#D8D0C0'), ('#7E6BC0', '#4A86B8', '#C0608A'))); AWN = ('#E8443A', '#25A9D8', '#FFB02A', '#D84A98', '#3FB878'); night = B.Town(); pots = []
    walls = ('#2C3266', '#3A2F6E', '#24406E', '#46305F', '#2B4A66', '#333A78'); trims = (CYAN, PINK, GOLD, VIOLET, LIME, ORANGE); n = 0; tops = ('flat', 'mast', 'steps', 'tank'); W_ = ('HOTEL', 'ARCADE', 'PIZZA', 'JAZZ', 'CINEMA', 'FLETCH', 'SUSHI', 'TOYS', 'DISCO', 'MUSIC')
    lots = [(x + rnd.uniform(-1.2, 1.2), z + rnd.uniform(-1.2, 1.2)) for x in np.arange(-74, 77, 7.6) for z in np.arange(-66, 62, 7.6)]; rnd.shuffle(lots); far_ = lambda x, z: max(abs(x) / 78, abs(z + 3) / 68)
    def clear(x, z, r): u, f = T.near(np.array([x]), np.array([z]), False); return abs(u[0]) - 3.4, int(f[0]) % T.n
    for x, z in lots:
        if any(box_(x, z, P) < 3.0 for P in PARKS): continue
        e, i = clear(x, z, 0); w, d = rnd.uniform(4.2, 6.2), rnd.uniform(4.2, 6.2); r = max(w, d) * .62
        if e < r + 1.5 or not all((x - a) ** 2 + (z - b) ** 2 > (r + q) ** 2 for a, b, q in C.taken): continue
        out = far_(x, z); h = rnd.uniform(5.5, 10) if e < 9 and out < .8 else rnd.uniform(8, 15) if out < .82 else rnd.uniform(14, 25); q = T.p[i] - (x, T.p[i][1], z); a = math.degrees(math.atan2(q[0], q[2])); a = round(a / 90) * 90; k = rnd.randint(6); front = e < 12
        st = 'brick' if h < 12.5 and n % 7 in (0, 2, 4, 6) else 'slab' if h < 12.5 and n % 7 in (1, 5) else 'round' if n % 5 == 3 or h < 12.5 else 'deco'; f_ = turn(a)
        if st == 'round': w = d = min(w, d) + .3
        wall, trim = PAL[st][0][rnd.randint(4)], PAL[st][1][rnd.randint(3)]; b_ = B.house(st, w, d, h, wall, trim, trims[(k + n) % 6], n, AWN[n % 5] if front and st != 'round' else None, None, night, fine=e < 13); C.solid(b_, x, z, 1.0, a, y=.95, take=r); n += 1
        for j_, g_ in enumerate(b_.green):               # green on balconies and roofs
            o = f_ @ g_; pots.append((('bush', 'rosebush', 'bush', 'cherrypot')[(j_ + n) % 4], x + o[0], z + o[2], 1.95 + o[1], rnd.uniform(.15, .24)))
        if front and n % 2 == 0:                         # a sign on it, and its light on the street
            c = trims[(n // 2) % 6]; wd = W_[(n // 2) % len(W_)]; upright = n % 4 == 0; s_ = 1.0 if upright else 1.15; o = f_ @ V3((w / 2 * (.72 if upright else 0), 0, d / 2 + (.80 if upright else .34))); y = min(h - 2.2, 4.6 if upright else 3.4); C.solid(M.neon(wd, c, s_, None if upright else (90, None, -90)[n % 3], trims[(n // 2 + 2) % 6], upright), x + o[0], z + o[2], 1.0, a + (90 if upright else 0), y=.95 + y - 1.0); C.lamp(x + o[0] + f_[0, 2] * 1.3, .95 + y - .6, z + o[2] + f_[2, 2] * 1.3, 260, c, reach=12)
        elif front: C.lamp(x + f_[0, 2] * (d / 2 + 1.2), 1.9, z + f_[2, 2] * (d / 2 + 1.2), 120, '#FFDCA0', reach=9)
    print('  houses:', n)
    # lamps along the streets, trees with lights, balloons that shine
    lp = M.lamp()
    for i, q in enumerate(np.arange(3, T.L, 11.5)):
        k = T.i(q)
        if up[k] > .5: d = 1 if i % 2 else -1; p, _ = T.pose(q, d * 2.4); C.lamp(p[0], p[1] + 3.2, p[2], 170, '#C9BBFF', reach=11); continue
        for d in ((1, -1) if i % 2 else (-1, 1)):
            p, F_ = look(q, d * (float(T.hw[k]) + 1.25), d)
            if C.free(p[0], p[2], .25, .8) and not (np.hypot(T.p[up > .5, 0] - p[0], T.p[up > .5, 2] - p[2]).min() < 4.2): C.solid(lp, p[0], p[2], 1.0, R=F_ @ rotm((0, -90, 0)), take=.4); z_ = F_[:, 2]; C.lamp(p[0] + z_[0] * 1.15, .95 + 4.7, p[2] + z_[2] * 1.15, 420, '#FFDFA8', reach=15); break
    C.plant('tree', G.oak(1, '#2A6A52', '#8CD07A')); C.plant('tree2', G.oak(5, '#2C5C74', '#86C4B8', high=1.05)); C.plant('cherry', G.cherry(2, '#FFC4E4', '#D86CB4')); C.plant('palm', G.palm(1, '#2A6A5A', '#8FD08A', lean=.10)); C.plant('bush', G.bush(1, '#2A6450', '#86C878'), move='tree'); C.plant('rosebush', G.bush(3, '#2A6450', '#7CC07A', bloom='#FF86C8'), move='tree'); C.plant('hedge', G.hedge(1, '#255C4A', '#7ABF74', long=2.0), move='tree'); C.prop('planter', M.planter(), tris=(420, 160, 60), thin=0); C.prop('lamp', ISLE['lamp'], tris=(1100, 380, 130), thin=0); C.prop('buoy', ISLE['buoy'], tris=(500, 170, 70), thin=0, move='float'); C.prop('boat', R.boat, tris=(3200, 1000, 300), thin=0, move='float')
    C.plant('cherrypot', G.bush(5, '#C86AA0', '#FFC4E4', cell='clump'), move='tree'); [C.put(k_, x_, z_, q_, y=y_) for k_, x_, z_, y_, q_ in pots]
    C.scatter(['tree', 'tree2', 'cherry'], 64, lambda x, z, h, e: sum(1.0 * (box_(x, z, P) < -.8) for P in PARKS), (1.5, 2.5), .60, 1.4); C.scatter(['bush', 'rosebush'], 90, lambda x, z, h, e: sum(1.0 * (box_(x, z, P) < -.6) for P in PARKS), (.45, .8), .75, 1.2)
    for P in PARKS:                                     # hedges round the parks
        for k_, (ax, lx, lz) in enumerate(((0, P[2], P[3]), (90, P[3], P[2]))):
            for q_ in S__:
                for o_ in np.arange(-lx + 1.4, lx - 1.2, 2.5): x_, z_ = (P[0] + o_, P[1] + q_ * (lz - .4)) if k_ == 0 else (P[0] + q_ * (lz - .4), P[1] + o_); C.free(x_, z_, 1.0, 1.0) and C.put('hedge', x_, z_, .62, ax, take=.7)
    n0 = len(C.copies); C.scatter(['tree', 'palm', 'tree2', 'cherry'], 74, lambda x, z, h, e: ((quay(x, z) < -2) & (h > .5)) * S_(9, 3, e), (1.35, 1.95), .55, 1.6); [C.put('planter', k_['p'][0], k_['p'][2], .52, 0) for k_ in C.copies[n0:] if not any(box_(k_['p'][0], k_['p'][2], P) < 0 for P in PARKS)]
    for x in np.arange(-76, 77, 9.5): C.free(x, 64.4, .4) and (C.put('lamp', x, 64.4, 1.35, 0, take=.4), C.lamp(x, 3.6, 64.4, 110, '#FFD9A0', reach=10))
    sea = lambda x, z, h, e: (h < -1.4) * 1.0; C.scatter('boat', 9, sea, (1.6, 2.3), 4, 5, tilt=(0, 0)); C.scatter('buoy', 14, sea, (.5, .62), 1.2, 2.5)
    for k_ in C.copies:
        if k_['name'] in ('boat', 'buoy'): k_['p'][1] = -.2 + k_['q'] * (.72 if k_['name'] == 'boat' else .55)
    balloons(C, ((-8, 21, 8, 3.2), (40, 24, -40, 3.6), (-58, 20, 30, 3.2), (70, 19, 40, 3.4)), birds=False)
    # what moves: the monorail with its lit windows, the big wheel, an airship, toys beside the road
    ferris(C, V3((-33, 0, 60.5)), turn(180), 5.6, .95, '#7A3FE0', (PINK, CYAN, GOLD, LIME), glow=(PINK, CYAN)); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(mw, axis=0), axis=1))]); at_ = lambda x: V3([np.interp(x % l[-1], l, mw[:, i]) for i in range(3)])
    for x in np.arange(0, l[-1], 1.5):
        a, b = at_(x), at_(x + 1.5); d = nrm((b - a) * (1, 0, 1)); F_ = np.stack([V3((d[2], 0, -d[0])), UPV, d], 1); m_ = (a + b) / 2; th.box(m_ - (0, .20, 0), (.24, .26, .78), .03, F_, '#5A62A8', DULL); th.box(m_ - (0, .46, 0), (.30, .04, .78), .01, F_, (PINK, CYAN)[int(x / 24) % 2], LAMP)
        if int(x / 1.5) % 9 == 0: th.box((a[0], (a[1] + .5) / 2 - .1, a[2]), (.26, (a[1] - .5) / 2, .26), .05, F_, '#474E8C', DULL); th.box((a[0], a[1] - .62, a[2]), (.62, .14, .34), .05, F_, '#474E8C', DULL)
    C.prop('mono', Z.mono('#F4F6FF', PINK), tris=(1500, 520, 190), thin=0, grounded=False); C.prop('mono2', Z.mono('#F4F6FF', CYAN), tris=(1500, 520, 190), thin=0, grounded=False); W_ = [(p[0], p[1] - .02, p[2]) for p in mw[:-1:7]]; [C.ride(n, W_, 5, 9.0, gap=-2.18 * 1.15, q=1.15, at=a) for n, a in (('mono', 0), ('mono2', l[-1] / 2))]
    C.prop('blimp', Z.blimp('#EDE8FF', PINK), tris=(3600, 1500, 600), thin=0, grounded=False); C.ride('blimp', [(46, 24, 12), (14, 25, 34), (-36, 24, 26), (-56, 25, -12), (-30, 24, -46), (22, 25, -48), (54, 24, -26)], 1, 3.2, q=4.6)
    bunting(C, (K_[0] - 14, K_[0] + 21, K_[2] - 4, K_[17] - 4, K_[19] + 2, K_[26]), (PINK, CYAN, GOLD, LIME, VIOLET), lamps=True); watchers(C, ((K_[2] + 14, 1, 5), (K_[16] - 4, -1, 5), (K_[18] + 4, 1, 5), (K_[20] - 3, 1, 4), (K_[24] + 6, -1, 5), (K_[27], 1, 5), (K_[29] - 3, -1, 5), (K_[31] - 6, 1, 5)))
    C.info.update(air='neon', town=[.145, 58, .36, 3.7], ramps=[[round(K_[2] + 2, 1), 4.8, 1.2, 2.2, 0], [round(K_[17] + 2, 1), 4.6, 1.15, 2.2, 0]], items=[round(q, 1) for q in (K_[3] - 4, K_[8] - 2, K_[12] + 4, K_[18] + 3, K_[23] + 2, K_[27] + 4)], pads=[[round(K_[5] + 3, 1), 0], [round(K_[10] + 4, 1), 1.0], [round(K_[15] + 2, 1), -1.0], [round(K_[20] + 7, 1), 0], [round(K_[26], 1), 1.2], [round(K_[30] + 6, 1), -1.3]], laps=3, night=1, podium=[9, -1.2, 138], tour=[[39, 16, -40, 13, 5, -18, -3, -1.5, 4], [-44, 16, -40, -18, 5, -18, 2, -2, 4]]); return C
S__ = (1, -1)
