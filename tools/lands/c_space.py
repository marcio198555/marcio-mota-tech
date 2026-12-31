"""The loop of stars (5.0), eighth circuit: a road of glass that hangs among the stars, two loopings, a stretch that turns round itself, gates of light, a station, small worlds, planets."""
from c_kit import *
import t_props_space as M, t_things, t_foliage as FO
from t_props_space import CYAN, GOLD, PINK, VIOLET
S__ = (1, -1)
PTS = [(-28, 44, 0, 3.7), (0, 45, 0, 3.7), (28, 42, 1, 3.6), (50, 32, 4), (58, 14, 8), (50, -4, 12), (30, -10, 14), (8, -9, 13.5), (-14, -9, 12.5), (-36, -12, 10.5), (-56, -22, 7), (-62, -40, 4), (-48, -54, 2), (-26, -56, 1), (-4, -52, 0), (18, -46, 1), (36, -36, 3), (40, -22, 4), (30, -8, 4), (12, 4, 3), (-6, 13, 3), (-26, 16, 4), (-46, 10, 6), (-62, 14, 6), (-66, 30, 4), (-52, 42, 1)]
def make():
    T = Track(PTS); T.loop(T.knots[7] - 8, 6.2, 8.4); T.loop(T.knots[21] - 14, 6.0, -8.4); K_ = T.knots; T.roll(K_[13] - 2, K_[15] + 4, 1); n = T.n
    sky = [(-1, '#0A0830'), (0, '#0A0830'), (.04, '#3A1C86'), (.11, '#8A2E9E'), (.26, '#123E86'), (.55, '#6A5AC8'), (1, '#05051C')]
    L = Light((52, 40, 1.25, '#FFE9CF'), ('#5A62C8', '#8A48B8', .62), sky, [('#FFF1D6', 300, .16), ('#A08BFF', 14, .20)], '#1A1250', 1.7); C = Course('space', T, L, (-120, -110, 120, 110), sea=None, fog=(520, 1.6), seed=31); C.void = True; C.share = .40; rnd = C.rnd; th = C.things
    T.on = np.zeros(n); T.kind = np.full(n, -3.0); T.left = T.right = np.full(n, -.15)
    # rails of light at both sides, posts, ribs under the road
    for d, c in ((1, GOLD), (-1, CYAN)):
        A = [T.pose(q, d * (float(T.hw[T.i(q)]) + .14), .40)[0] for q in np.arange(0, T.L, 1.25)]; B = [T.pose(q, d * (float(T.hw[T.i(q)]) + .10), -.20)[0] for q in np.arange(0, T.L, 1.25)]; th.tube(A, .060, c, LAMP, 6, close=True); th.tube(B, .150, '#5A64C0', PAINT, 7, close=True)
        for q in np.arange(0, T.L, 2.5): p, F_ = T.pose(q, d * (float(T.hw[T.i(q)]) + .13)); th.box(p + F_[:, 1] * .12, (.035, .28, .07), .015, F_, '#AEB8E6', PAINT)
    for q in np.arange(0, T.L, 5.0): p, F_ = T.pose(q); hw = float(T.hw[T.i(q)]); th.box(p - F_[:, 1] * .30, (hw + .05, .09, .16), .03, F_, '#3E47A0', PAINT); th.box(p - F_[:, 1] * .41, (hw * .8, .025, .05), .01, F_, (VIOLET, CYAN)[int(q / 5) % 2], LAMP)
    for q in np.arange(3, T.L, 13.0):                    # their light on the road
        for d, c in ((1, '#FFC87A'), (-1, '#7ADFFF')): p, F_ = T.pose(q, d * 2.6, 1.7); C.lamp(p[0], p[1], p[2], 95, c, reach=9)
    # start: a gantry, two floors with people, a rocket
    p, F_ = T.pose(K_[0] + 8); C.solid(R.gantry(4.4, 'FLETCH', '#7A3FE0'), p[0], p[2], 1, R=F_, y=p[1] - .02); C.info['start'] = round(K_[0] + 8, 2); look = looker(T); pf = M.platform(5.6)
    for i, (d, k, m, side) in enumerate(((-9, PINK, 9, -1), (13, '#2263C8', 9, -1), (3, '#FFB400', 9, 1))): p, F2 = look(K_[0] + 8 + d, side * 9.6, side); C.solid(pf, p[0], p[2], 1, y=p[1] - 1.35, R=F2); C.solid(R.stand(k, m, 4, i * 40), p[0], p[2], 1.05, R=F2, y=p[1] - .40); seats(C, p, F2, 1.05, m, 4, i * 40, y=p[1] - .40)
    for q in (-1.2, 1.2):
        for d in S__: p, _ = T.pose(K_[0] + 8 + q, d * 2.6); C.lamp(p[0], p[1] + 3.6, p[2], 300, '#DDE6FF', reach=12)
    rk = t_things.rocket(); C.solid(M.platform(3.4, '#4C55B4', GOLD), 24, 56, 1, y=-3.0); C.solid(rk, 24, 56, 3.6, 30, y=-2.2); C.lamp(28, 3, 52, 600, '#FFE0B0', reach=18); C.solid(rk, -40, 24, 1.7, 120, y=13, R=turn(40) @ rotm((62, 0, 20)))
    # gates: before and after the loopings, in the roll, on the long way down
    for q, a, b in ((K_[2] + 12, CYAN, GOLD), (K_[4] + 6, PINK, CYAN), (K_[8] + 8, GOLD, CYAN), (K_[10] + 6, CYAN, PINK), (K_[14], VIOLET, GOLD), (K_[18] - 2, GOLD, PINK), (K_[22] + 10, CYAN, GOLD), (K_[24] + 8, PINK, GOLD)): p, F_ = T.pose(q, 0, 1.2); C.solid(M.gate(5.3, a, b), p[0], p[2], 1, R=F_, y=p[1] - 1)
    # station, small worlds with a tree and a cottage
    C.solid(M.station(), 4, 14, 1.0, 24, y=22 - 1); C.lamp(4, 28, 24, 900, '#FFE9C8', reach=24)
    for i, (x, y, z, r, yaw) in enumerate(((-8, 7, -31, 4.4, 20), (72, 8, 30, 3.4, -80), (-82, 2, -8, 4.0, 90), (20, 3, 22, 3.0, 10), (-30, -4, 62, 4.6, 170), (62, 4, -48, 3.8, -40))):
        C.solid(M.islet(i, r), x, z, 1, yaw, y=y - 1); C.info.setdefault('_h', []).append((('cottage', 'cottage2', 'cottage3')[i % 3], x + .35 * r, z - .2 * r, 1.35, yaw + 20, y - .02)); C.lamp(x, y + 4.5, z + 4, 260, '#FFDDB0', reach=12)
        for j, a in enumerate(np.arange(5) * 1.26 + i): C.info.setdefault('_t', []).append((x + .68 * r * math.cos(a), y - .02, z + .68 * r * math.sin(a), i, j))
        C.info.setdefault('_g', []).append((x, y - .03, z, r, i))
    # trees of real leaves on them, bushes, grass and flowers, crystals between
    C.green('mill'); C.plant('oak', FO.oak(3, '#2C6448', '#A6CE58', wide=1.06, high=.94)); C.plant('fir', FO.fir(1, '#1B4A44', '#7FB860')); C.plant('cherry', FO.cherry(1)); C.plant('bush', FO.bush(1, '#2C6448', '#A6CE58'), move='tree'); C.plant('rosebush', FO.bush(2, '#2C6448', '#A6CE58', bloom='#FF86B4'), move='tree')
    C.plant('tuft', FO.clump('grass1', ('#5E9E4E', '#8FC75C'), 7, 1.1, 1.7, .55), move='sway', see=(.05, .02)); C.plant('bloom', FO.row('tulip', '#FFD24A', long=1.6, n=4, tall=1.5, wide=1.2, seed=2), move='sway', see=(.05, .02))
    C.prop('crystalc', M.crystal(), tris=(420, 150, 60), thin=0, grounded=False); C.prop('crystalp', M.crystal(PINK, '#FFD0EA'), tris=(420, 150, 60), thin=0, grounded=False); kinds = (('oak', 'cherry', 'oak'), ('fir', 'fir', 'oak'), ('cherry', 'oak', 'cherry'), ('oak', 'fir', 'fir'), ('cherry', 'cherry', 'fir'), ('fir', 'oak', 'cherry'))
    for x, y, z, i, j in C.info.pop('_t'): gem = j in (1, 3); name = ('crystalc', 'crystalp')[j // 2] if gem else kinds[i][j // 2]; q = .55 if gem else rnd.uniform(1.0, 1.55) * (1.15 if name == 'fir' else 1); C.put(name, x, z, q, y=y)
    for n_, x, z, q, yaw, y in C.info.pop('_h'): homes(C, ((n_, x, z, q, yaw),), y=y, glow=True, green=('rosebush',))
    for x, y, z, r, i in C.info.pop('_g'):
        for k in range(17):
            a, d = rnd.uniform(0, 6.28), r * math.sqrt(rnd.uniform(.02, .80)); name = ('tuft', 'tuft', 'bush', 'tuft', 'bloom', 'rosebush')[k % 6]; q = dict(tuft=rnd.uniform(.26, .40), bloom=rnd.uniform(.20, .28)).get(name, rnd.uniform(.30, .52)); C.put(name, x + d * math.cos(a), z + d * math.sin(a), q, y=y)
    # stones, crystals, satellites
    C.prop('rock1', M.asteroid(0), tris=(2200, 560, 130), thin=0, grounded=False, move='hover'); C.prop('rock2', M.asteroid(4, '#8F949E'), tris=(2200, 560, 130), thin=0, grounded=False, move='hover'); C.prop('rock3', M.asteroid(8, '#8A8FA8', CYAN), tris=(2300, 600, 140), thin=0, grounded=False, move='hover'); C.prop('rock4', M.asteroid(12, '#A08890', PINK), tris=(2300, 600, 140), thin=0, grounded=False, move='hover'); C.prop('satellite', M.satellite(), tris=(1500, 520, 170), thin=0, grounded=False, move='hover')
    from scipy.spatial import cKDTree as KD; near = KD(T.p); done = 0; sat = 0
    while done < 210:
        x, z = rnd.uniform(-112, 112), rnd.uniform(-100, 100); y = rnd.uniform(-22, 34); q = rnd.uniform(.35, 1.0) ** 1.0 * (1 if done % 6 else 2.6); d = near.query((x, y, z))[0]
        if d < 6.6 + q * 1.4 or (d > 46 and done % 3): continue
        C.put(f'rock{1 + rnd.randint(4)}', x, z, q, y=y - q); done += 1
    while sat < 9:
        x, y, z = rnd.uniform(-80, 80), rnd.uniform(4, 26), rnd.uniform(-70, 70)
        if 8 < near.query((x, y, z))[0] < 22: C.put('satellite', x, z, 1.7, y=y - 1.7, tilt=(.3, .2)); sat += 1
    # what moves: saucers on their rounds
    C.prop('saucer', Z.everybody()['ufo'](), tris=(1700, 620, 240), thin=0, grounded=False)
    for w, n, v, q in (([(40, 14, -44), (-10, 17, -70), (-66, 14, -52), (-74, 16, -20), (-30, 20, -24), (16, 22, -30)], 3, 8.0, 1.5), ([(74, 16, 26), (52, 13, 54), (4, 10, 62), (-50, 11, 58), (-82, 14, 26), (-40, 16, 30), (20, 18, 28)], 3, 9.0, 1.4)): C.ride('saucer', w, n, v, q=q)
    balls = lambda at, r, kind, axis, spin, c, ring=None: dict(at=at, r=r, kind=kind, axis=axis, spin=spin, c=c, **(dict(ring=ring) if ring else {}))
    C.info.update(air='stars', night=1, space=1, planets=[balls([150, 46, -96], 46, 0, [.35, .90, .25], .22, ['#E8935A', '#FFD79A', '#FFF0D2', '#FFB37A'], [1.32, 2.15]), balls([-150, 24, -60], 30, 2, [.2, .95, -.2], .30, ['#1158C8', '#3FA65A', '#B8A066', '#7FC4FF']), balls([-70, -34, 120], 26, 1, [0, 1, .1], .12, ['#8E88B8', '#C9C2E6', '#5C558E', '#B9B0FF']), balls([40, 62, 190], 22, 3, [.4, .9, 0], .15, ['#5FD0E8', '#C8F6FF', '#FFFFFF', '#9FF0FF']), balls([34, -46, -30], 20, 0, [-.3, .9, .3], .35, ['#7A4FD0', '#C79BFF', '#FFD0F0', '#C9A0FF'], [1.45, 1.9])],
        ramps=[[round(K_[25] + 4, 1), 4.6, 1.2, 2.3, 0], [round(K_[16] + 2, 1), 4.4, 1.1, 2.2, 0]], items=[round(q, 1) for q in (K_[2] - 4, K_[5] + 6, K_[9] + 6, K_[12] + 8, K_[17] + 6, K_[23] - 4)], pads=[[round(K_[7] - 26, 1), 0], [round(K_[13] - 10, 1), 0], [round(K_[20] - 1, 1), 0], [round(K_[4], 1), 1.0], [round(K_[23] + 8, 1), -1.0]], laps=2, podium=[9, -1.2, 138], tour=[[46, 30, 8, 0, 20, -10, -7, -3, 2], [-60, 34, 70, 0, 6, 0, 8, -4, -5]]); return C
