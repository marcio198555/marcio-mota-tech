"""Above the clouds, twelfth circuit: a road in the open sky from island to island, over a bridge of light that crosses the way below,
among balloons, airships, windmills and a sun with a friendly face."""
from w_kit import *
import t_props_worlds as W, t_props_space as SP
from w_pts import CLOUDS as PTS
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#C9E4FF'), (0, '#FFF0DA'), (.05, '#FFDCC4'), (.14, '#BDE0FF'), (.34, '#6FBDFA'), (.65, '#3F93EC'), (1, '#2569CC')]
    L = Light((-34, 46, 3.4, '#FFEBC0'), ('#BFE0FF', '#FFE4D8', .95), sky, [('#FFF4C8', 160, .5), ('#FFE0B0', 8, .2)], '#D8ECFF', 1.2); C = Course('clouds', T, L, (-100, -96, 100, 90), fog=(360, 1.6), seed=53); C.void = True; C.share = .45; rnd = C.rnd; th = C.things
    n = T.n; bridge = T.span(K_[5] - 4, K_[9] - 4) > 0; T.on = np.zeros(n); T.kind = np.where(bridge, -3.0, -2.0); T.left = T.right = np.full(n, -.12)
    walls(C, ~bridge, ('#FFFFFF', '#D6E6FF'), '#9FB8F0', ('#FFC23A', '#FF9DC2'), every=1.0)
    for d, c in ((1, '#FFE27A'), (-1, '#8FE8FF')):       # the bridge of light: two bright rails and their posts
        Q = [q for q in np.arange(K_[5] - 4, K_[9] - 3, 1.2)]; A = [T.pose(q, d * (float(T.hw[T.i(q)]) + .16), .46)[0] for q in Q]; B = [T.pose(q, d * (float(T.hw[T.i(q)]) + .10), -.20)[0] for q in Q]; th.tube(A, .075, c, LAMP, 6); th.tube(B, .15, '#FFFFFF', PAINT, 7)
        for q in Q[::2]: p, F_ = T.pose(q, d * (float(T.hw[T.i(q)]) + .15)); th.box(p + F_[:, 1] * .14, (.045, .34, .07), .02, F_, '#FFC23A', PAINT); th.ball(p + F_[:, 1] * .55, .10, '#FFF2B0', LAMP, n=7)
    # start: gantry and stands on little floors
    p, F_ = T.pose(K_[0] + 8); C.solid(R.gantry(4.4, 'FLETCH', '#2F8AE8'), p[0], p[2], 1, R=F_, y=p[1] - .02); C.info['start'] = round(K_[0] + 8, 2); look = looker(T); pf = SP.platform(5.6, '#FFFFFF', '#FFC23A')
    for i, (d, k, m, side) in enumerate(((-9, '#FF6FA0', 9, -1), (13, '#2263C8', 9, -1), (3, '#FFB400', 9, 1))): p, F2 = look(K_[0] + 8 + d, side * 9.6, side); C.solid(pf, p[0], p[2], 1, y=p[1] - 1.35, R=F2); C.solid(R.stand(k, m, 4, i * 40), p[0], p[2], 1.05, R=F2, y=p[1] - .40); seats(C, p, F2, 1.05, m, 4, i * 40, y=p[1] - .40)
    # hoops of light
    la = W.light_arch()
    for q in (K_[2] + 6, K_[5] - 5, K_[9] - 3, K_[13] + 4, K_[17] + 2): p, F_ = T.pose(q); C.solid(la, p[0], p[2], 1.0, R=F_, y=p[1] - 1.05); C.lamp(p[0], p[1] + 3.4, p[2], 120, '#FFE9B0', reach=10)
    # floating islands
    spots_ = [(16, 2, 22, 4.4), (-30, 6, 4, 5.0), (24, 4, -38, 4.6), (74, 2, -28, 4.0), (-78, 3, -4, 4.4), (-20, -2, -76, 5.0), (70, 8, 52, 3.6), (-74, -4, 56, 4.4), (8, 12, -48, 3.2), (-6, -6, 72, 4.2), (48, -2, 4, 3.4)]
    for i, (x, y, z, r) in enumerate(spots_):
        C.solid(SP.islet(i, r), x, z, 1, i * 47, y=y - 1); k = i % 4
        if k == 0: C.solid(MEADOW['windmill'](), x, z, 2.6, 20 + i * 30, y=y - .05)
        elif k == 1: C.solid(W.skyhouse('#FFE3C2', '#FF6FA0' if i % 2 else '#5BC0FF'), x, z, 1.4, i * 50, y=y - 1.0 * .0 - .05)
        elif k == 2: C.solid(ISLE['cottage'](), x, z, 1.9, i * 40, y=y - .05)
        else: C.solid(W.keep_tower(3.0, 1.0, '#FFB400'), x, z, 1.0, y=y - .05)
        for a in np.arange(5) * 1.26 + i: C.info.setdefault('_t', []).append((x + .68 * r * math.cos(a), y - .02, z + .68 * r * math.sin(a)))
    C.prop('roundtree', MEADOW['roundtree'], tris=(1500, 480, 150), move='tree', thin=0, grounded=False)
    for j, (x, y, z) in enumerate(C.info.pop('_t')): C.put('roundtree', x, z, rnd.uniform(.7, 1.3), y=y)
    C.solid(W.sunstone(), -16, -44, 2.6, 24, y=19)
    # the sea of clouds below, and clouds beside the road
    for i in range(3): C.prop(f'cloud{i}', W.cloudbank(i), tris=(900, 300, 100), thin=0, grounded=False, move='hover', lit=.55)
    done = 0
    while done < 300:
        x, z = rnd.uniform(-98, 98), rnd.uniform(-94, 88); low = done < 230; y = rnd.uniform(-26, -13) if low else rnd.uniform(-6, 18); q = rnd.uniform(4.5, 10) if low else rnd.uniform(1.6, 3.6)
        if not low and np.sqrt(((T.p - (x, y + q, z)) ** 2).sum(1)).min() < 6 + q * 1.2: continue
        C.put(f'cloud{done % 3}', x, z, q, y=y); done += 1
    balloons(C, [(x, y, z, q) for x, y, z, q in ((-62, 8, 30, 3.0), (64, 14, 26, 2.6), (34, 16, 14, 2.0), (-52, 17, -58, 2.8), (50, 16, -54, 2.4), (-6, 14, 34, 1.8), (14, 17, -30, 2.2), (-80, 12, -46, 2.6), (84, 6, -4, 3.0), (30, 2, 66, 2.6), (-34, 9, 66, 2.0), (2, 22, -88, 3.4))], n=34)
    C.prop('airship', Z.blimp('#FF6FA0', '#FFC23A'), tris=(3000, 1000, 340), thin=0, grounded=False, lit=.4)
    C.ride('airship', [(-66, 18, 20), (-20, 22, 52), (48, 19, 44), (70, 22, -20), (10, 24, -64), (-58, 20, -30)], 2, 5.0, q=3.2)
    C.prop('bird', Z.bird('#FFFFFF', '#5BC0FF'), tris=(400, 160, 70), thin=0, grounded=False, move='wings')
    for i in range(46): a = rnd.uniform(0, 6.28); r_ = rnd.uniform(14, 70); C.put('bird', r_ * math.sin(a), r_ * .8 * math.cos(a) - 8, rnd.uniform(.5, .8), y=rnd.uniform(10, 24))
    C.info.update(air='petals', paint=['#CFC8EE', '#EDE9FF', '#FFFFFF', '#FF8FB8'], podium=[9, -1.2, 138], tour=tour(T), laps=2,
        **marks(T, ramps=(K_[3] + 2, K_[15] + 2), items=(K_[2] - 4, K_[5] + 4, K_[8] + 2, K_[11] + 4, K_[14] + 2, K_[18]), pads=((K_[4] + 2, 0), (K_[7] - 4, 0), (K_[10] + 2, -1.0), (K_[13] - 2, 1.0), (K_[17], 0)))); return C
