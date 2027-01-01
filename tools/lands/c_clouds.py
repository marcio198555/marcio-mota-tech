"""Above the clouds, twelfth circuit: a road in the open sky from island to island, over a bridge of light that crosses the way below,
among balloons, airships, windmills and a sun with a friendly face."""
from w_kit import *
import t_props_worlds as W, t_props_space as SP
import t_foliage as G, w_plants as V
from w_pts import CLOUDS as PTS
import math
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#B48AD8'), (0, '#FFC078'), (.05, '#FF9A82'), (.13, '#F084B0'), (.30, '#A87ADC'), (.6, '#5C6CD0'), (1, '#2C40A8')]
    L = Light((78, 15, 3.6, '#FFC890'), ('#B0A8F0', '#FFB8A0', .90), sky, [('#FFF0C0', 300, .9), ('#FF9A70', 8, .34)], '#EBA8C0', 1.3); C = Course('clouds', T, L, (-100, -96, 100, 90), fog=(360, 1.6), seed=53); C.void = True; C.share = .45; rnd = C.rnd; th = C.things
    C.green('mill', flowers=(('daisy', '#FFFFFF'), ('clover', '#FF9DC2')), many=3.0, size=.5)
    C.ridge(320, -46, 26, '#F6CFE0', .55, 1, 1.5, 0); C.ridge(240, -50, 4, '#D8B0EA', .42, 2, 1.3, 0)
    C.info.update(clouds=dict(many=1.2, size=1.15, low=1, sun=[.82, .74, .72], shade=[1.0, .85, 1.0], show=.95))
    n = T.n; bridge = T.span(K_[5] - 4, K_[9] - 4) > 0; T.on = np.zeros(n); T.kind = np.where(bridge, -3.0, -2.0); T.left = T.right = np.full(n, -.12)
    # a short cut: no walls along one hairpin, a bank of cloud to cut across on either side
    cut = T.span(399, 430) > 0; T.left = T.right = np.where(cut, 5.4, T.left)
    walls(C, ~bridge & ~cut, ('#FFFFFF', '#D6E6FF'), '#9FB8F0', ('#FFC23A', '#FF9DC2'), every=1.0)
    for q in np.arange(399, 430.5, .9):
        p, F_ = T.pose(q); hw = float(T.hw[T.i(q)]); th.box(p - F_[:, 1] * .36, (hw + .42, .20, .6), .03, F_, '#D6E6FF', DULL)
        for d in (-1, 1):
            th.box(p + F_[:, 0] * d * (hw + 2.8) - F_[:, 1] * .24, (2.75, .14, .6), .08, F_, ('#EAF3FF', '#F6FAFF')[int(q / .9) % 2], DULL)
            th.ball(p + F_[:, 0] * d * (hw + 5.9) - F_[:, 1] * (.05 + .12 * (int(q / .9) % 3)), .68, '#FFFFFF', DULL, n=8)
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
    C.plant('cherry', G.cherry(1)); C.plant('cherry2', G.cherry(3, '#FFF0F6', '#F2A8CC')); C.plant('gold', G.cherry(5, '#FFE9A0', '#F0A850')); C.plant('bloom', G.bush(2, bloom=['#FF86B4', '#FFF4F6']), move='tree'); C.plant('ivy', G.vines(2, '#2F7A4A', '#A8DC6A', wide=1.3, n=4), move='sway')
    for j, (x, y, z) in enumerate(C.info.pop('_t')): C.put(('cherry', 'cherry2', 'gold')[j % 3], x, z, rnd.uniform(1.0, 1.8), y=y - .05); C.put('bloom', x + rnd.uniform(-1, 1), z + rnd.uniform(-1, 1), rnd.uniform(.5, .8), y=y - .05)
    for i, (x, y, z, r) in enumerate(spots_):      # vines that hang from the rims
        for j in range(9): a = j * .70 + i; q = rnd.uniform(1.0, 2.4); V.ivy(C, 'ivy', (x + .98 * r * math.cos(a), y - 1.1 - 2 * q, z + .98 * r * math.sin(a)), q, (math.cos(a), math.sin(a)))
    # the first thing one sees: the old blossom tree on its island where the first straight looks, the rainbow behind it
    gx, gy, gz = 78, 1.5, 47; C.solid(SP.islet(31, 7.5), gx, gz, 1, 20, y=gy - 1); C.put('cherry', gx + 1, gz, 7.0, yaw=200, y=gy - .2)
    for j in range(16): a = j * .393; q = rnd.uniform(1.8, 3.8); V.ivy(C, 'ivy', (gx + 7.3 * math.cos(a), gy - 1.1 - 2 * q, gz + 7.3 * math.sin(a)), q, (math.cos(a), math.sin(a)))
    for j in range(12): a = j * .524; C.put(('bloom', 'cherry2')[j % 3 == 0], gx + 5.6 * math.cos(a), gz + 5.6 * math.sin(a), rnd.uniform(.7, 1.2), y=gy - .1)
    # little gardens that float close beside the way: a blossom tree, flowers, vines
    done = 0
    for j, q in enumerate(np.arange(24, T.L, 27.0)):
        d = (1, -1)[j % 2]; p, _ = T.pose(q, d * (float(T.hw[T.i(q)]) + 6.0)); x, z, y = float(p[0]), float(p[2]), float(p[1]) - .9
        if not C.free(x, z, 3.0, 2.0) or (bridge[T.i(q)]): continue
        C.solid(SP.islet(40 + j, 2.8), x, z, 1, j * 53, y=y - 1); C.put(('cherry', 'gold', 'cherry2')[j % 3], x, z, rnd.uniform(1.5, 2.1), y=y - .1); [C.put('bloom', x + 1.9 * math.cos(a + j), z + 1.9 * math.sin(a + j), rnd.uniform(.4, .65), y=y - .05) for a in (0, 2.1, 4.2)]; done += 1
        for a in np.arange(7) * .9 + j: s_ = rnd.uniform(.7, 1.5); V.ivy(C, 'ivy', (x + 2.7 * math.cos(a), y - 1.1 - 2 * s_, z + 2.7 * math.sin(a)), s_, (math.cos(a), math.sin(a)))
    print('  gardens', done)
    C.solid(W.sunstone(), -16, -44, 2.6, 24, y=19)
    # a rainbow far off where the first straight looks, a great road of colour across the whole sky
    C.solid(W.rainbow(34.0), 92, 16, 1.0, 90, y=-12)
    # whales of cloud, kites, water that falls off the islands into nothing
    C.prop('cwhale', W.whale('#FFF4FA', '#FFD6EA'), tris=(3200, 1100, 360), thin=0, grounded=False, lit=.5)
    C.ride('cwhale', [(70, 8, 0), (60, 12, 44), (30, 10, 76), (-30, 14, 70), (-20, 6, -10)], 2, 3.0, q=6.0)
    for i, (c, d) in enumerate((('#FF4F6D', '#FFC928'), ('#2EA0F2', '#FFFFFF'), ('#2FB45C', '#FFE27A'))): C.prop(f'kite{i}', W.kite(c, d), tris=(500, 200, 90), thin=0, grounded=False, move='hover', lit=.5)
    for i in range(18):
        x, z, y = rnd.uniform(-60, 80), rnd.uniform(-60, 70), rnd.uniform(8, 17)
        if np.hypot(T.p[:, 0] - x, T.p[:, 2] - z).min() > 6: C.put(f'kite{i % 3}', x, z, rnd.uniform(.9, 1.6), yaw=-90 + rnd.uniform(-30, 30), y=y)
    falls = []
    for x, y, z, r in spots_:
        a = rnd.uniform(0, 6.28); fx, fz = x + .9 * r * math.cos(a), z + .9 * r * math.sin(a)
        falls.append([round(float(fx), 1), round(float(y - 1.0), 1), round(float(fz), 1), 1.6, 8.0, round(90 - math.degrees(a), 1), .6])
    C.info['falls'] = falls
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
    C.info.update(air='petals', paint=['#CFC8EE', '#EDE9FF', '#FFFFFF', '#FF8FB8'], podium=[9, -1.2, 138], tour=[view((34, 7, 50), (80, 5, 47), (12, .5, -1)), along_(T, K_[7], 26, 6, 5.0), view((-60, 34, 56), (0, 3, -4), (12, -3, -6))], laps=2,
        **marks(T, ramps=(K_[3] + 2, K_[15] + 2), items=(K_[2] - 4, K_[5] + 4, K_[8] + 2, K_[11] + 4, K_[14] + 2, K_[18]), pads=((K_[4] + 2, 0), (K_[7] - 4, 0), (K_[10] + 2, -1.0), (K_[13] - 2, 1.0), (K_[17], 0)))); return C
