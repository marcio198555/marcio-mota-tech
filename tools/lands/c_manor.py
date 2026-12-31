"""The old house by moonlight, ninth circuit: through a gate of iron, round the house with its lit windows and its fountain, up past the
willows, among spirits who carry lanterns and wish no one any harm."""
from w_kit import *
import t_props_worlds as W
from w_pts import MANOR as PTS
import math
HX, HZ = 4, 6
BX, BZ = 76, 44            # the crooked house on its hill, where the first straight looks at it
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#6478C8'), (0, '#9AB4EE'), (.05, '#6E8EE0'), (.16, '#4864C0'), (.4, '#2C409C'), (.7, '#1C2872'), (1, '#121A54')]
    L = Light((-42, 40, 2.4, '#C4D8FF'), ('#8FB0F4', '#7A70C8', 1.0), sky, [('#EAF2FF', 700, .9), ('#B0C4FF', 14, .30)], '#6C86D0', 1.9); C = Course('manor', T, L, (-90, -82, 90, 78), fog=(150, 1.5), seed=41); C.share = .50; rnd = C.rnd
    hill = lambda x, z, a, b, r, h: h * np.exp(-(((x - a) ** 2 + (z - b) ** 2) / r ** 2) ** 1.25)
    C.natural = lambda x, z: .9 + 1.1 * (noise(x, z, 1 / 24, 3) - .5) + hill(x, z, -66, -52, 20, 6) + hill(x, z, 70, -58, 22, 7.5) + hill(x, z, 6, -66, 24, 5) + hill(x, z, -76, 20, 16, 5) + hill(x, z, BX + 4, BZ, 17, 8.5)
    court = lambda x, z: np.maximum(np.abs(x - HX) - 13, np.abs(z - (HZ + 9)) - 13)        # < 0: the gravel court
    path = lambda x, z: np.maximum(np.abs(x - HX) - 2.4, np.abs(z - 31) - 14)
    def colour(x, z, h, slope, e, f):
        a, b, fine = noise(x, z, 1 / 13, 5), noise(x, z, 1 / 4, 6), noise(x, z, 1 / .7, 8)
        col = mix(mix(lin('#2F7A63'), lin('#4C9B78'), a), lin('#245E5A'), .5 * S_(.55, .85, b)); gr = mix(lin('#9C93BE'), lin('#C3B8DA'), noise(x, z, 1 / .9, 9)); w = S_(.3, -.4, np.minimum(court(x, z), path(x, z))) * S_(.7, 1.3, e); col = mix(col, gr, w); col = mix(col, lin('#8A78A8'), .8 * S_(1.0 + .8 * b, .1, e))
        return np.clip(col * (1 + .10 * (fine - .5))[..., None], 0, 1), np.clip((1 - w) * S_(.5, 1.2, e), 0, 1), np.zeros(np.shape(x))
    C.colour = colour; th = C.things
    T.left = T.right = np.full(T.n, 3.4)
    T.right = np.where(T.span(K_[9], K_[11]) > 0, 6.0, T.right); T.left = np.where(T.span(K_[9], K_[11]) > 0, 6.0, T.left)      # a wide lawn: with a turbo one cuts the bend
    start(C, K_[0] + 8, stands=((-9, '#7A3FE0', 9, 4, -1, 7.9), (12, '#2263C8', 9, 4, -1, 7.9), (2, '#FF7A3C', 9, 3, 1, 7.6)), c='#4B2E8E'); bends(C, ('#7A3FE0', '#FF7A3C'), ('#7A3FE0', 'white'))
    # the house on the hill before the great moon
    C.solid(W.manor(), BX, BZ, 1.45, -90, take=14.0); [C.lamp(BX - 9, 12, BZ + d, 520, '#FFC87A', reach=20) for d in (-8, 0, 8)]
    # the hall that the way goes through
    hq = straight(T, 20, taken=(K_[0] + 8, K_[0] + 24), high=2.5); p, F_ = T.pose(hq); C.solid(W.hall(), p[0], p[2], 1.0, R=F_, y=p[1] - .06)
    for d in (-9, -3.6, 3.6, 9): pp, _ = T.pose(hq + d); C.lamp(pp[0], pp[1] + 4.4, pp[2], 330, '#FFD08A', reach=10); C.taken.append((pp[0], pp[2], 6.6))
    C.prop('book', W.book, tris=(120, 60), thin=0, grounded=False, move='wings', lit=.5)
    for i in range(14): pp, _ = T.pose(hq + rnd.uniform(-8, 8), rnd.choice((-1, 1)) * rnd.uniform(1.5, 4.2)); C.put('book', pp[0], pp[2], rnd.uniform(.22, .34), y=pp[1] + rnd.uniform(2.4, 4.4), sink=0)
    # the old garden house, its fountain and its court
    C.solid(W.manor(), HX, HZ, 1.0, 0, take=10.0); C.solid(W.fountain(), HX, HZ + 14, 1.0, take=2.8); C.lamp(HX, 4.6, HZ + 14, 420, '#8FE8FF', reach=15)
    for x in (-6.5, 0, 6.5):
        for d in (0,): C.lamp(HX + x, 3.6, HZ + 5.2, 260, '#FFC87A', reach=13)
    C.lamp(HX, 9, HZ + 10, 420, '#C9B8FF', reach=22)
    hg = W.hedge(); [C.solid(hg, HX + d * 12.8, z, 1.1, 90, take=1.2) for d in S__ for z in np.arange(HZ + 2, HZ + 22, 2.1)]
    # gates of iron over the road
    gates = [K_[0] + 24, straight(T, 10, taken=(K_[0] + 8, K_[0] + 24, hq))]
    for q in gates: p, F_ = T.pose(q); C.solid(W.iron_arch(), p[0], p[2], 1.0, R=F_, y=p[1] - 1.0); C.lamp(p[0], p[1] + 4.6, p[2], 260, '#FFD98A', reach=12); C.taken.append((p[0], p[2], 5.6))
    posts(C, W.lantern_post(), '#FFC87A', every=10.5, u=1.2, y=1.7, power=150, reach=11)
    # things that stand there many times
    C.prop('willow', W.willow, tris=(1700, 560, 170), move='tree', thin=0); C.prop('pine', ISLE['pine'], tris=(1100, 380, 120), move='tree'); C.prop('pumpkin', W.pumpkin, tris=(700, 240, 80), lit=.3); C.prop('pumpkin0', W.pumpkin('#FFB03A', False), tris=(460, 160, 60)); C.prop('rock', ISLE['rock'](3, '#6C6A9E', '#8A88BE'), tris=(420, 150, 60))
    spots(C, 'willow', 90, 4.5, 30, (2.2, 3.4), .55); spots(C, 'pine', 170, 7, 45, (2.0, 3.6), .5); spots(C, 'pumpkin', 70, 2.0, 7, (.45, .8), .5); spots(C, 'pumpkin0', 50, 2.0, 9, (.3, .55), .5); spots(C, 'rock', 70, 3, 30, (.6, 1.3), .5)
    # pumpkins and candles all along, the graves of the toys on the far lawn, bats before the moon, ghosts that peek
    C.prop('candles', W.candles, tris=(420, 160, 60), thin=0, lit=1.0)
    for i in range(3): C.prop(f'grave{i}', W.toygrave(i), tris=(500, 200, 80), thin=0)
    spots(C, 'pumpkin', 80, 1.2, 3.5, (.45, .75), .35); spots(C, 'candles', 60, 1.0, 3.0, (.35, .55), .3)
    gq = T.L * .80
    for i in range(46):
        pp, F2 = T.pose(gq + rnd.uniform(-22, 22), rnd.choice((-1, 1)) * rnd.uniform(5.2, 13))
        if C.free(pp[0], pp[2], 1.0, .8): C.put(f'grave{i % 3}', pp[0], pp[2], rnd.uniform(.7, 1.15), yaw=math.degrees(math.atan2(-F2[0, 2], -F2[2, 2])) + rnd.uniform(-18, 18), take=.9)
    C.prop('bat', W.bat, tris=(300, 140), thin=0, grounded=False, move='wings', lit=.25)
    for i in range(16): C.put('bat', rnd.uniform(52, 66), BZ + rnd.uniform(-20, 20), rnd.uniform(.9, 1.7), yaw=-90 + rnd.uniform(-40, 40), y=rnd.uniform(15, 28))
    watchers(C, [(K_[6], 1, 6), (K_[13], -1, 5), (K_[17], 1, 6)])
    far = lambda x, z, h, e: S_(.6, 1.6, e) * S_(.2, -.2, -court(x, z)); grass(C, far, lambda x, z, h, e: S_(3.0, .5, e) * far(x, z, h, e)); flowers(C, far, lambda x, z, h, e: S_(2.4, .5, e), n=80, m=50, kinds=('bluebell', 'daisy'))
    # the spirits: round the house, over the road, along the lawns, and some that peek from behind the stones
    for i, (c, d, hat) in enumerate((('#BFF2FF', '#7FD8FF', '#7A3FE0'), ('#E3D2FF', '#B794FF', None), ('#D2FFE4', '#8AF0BC', '#FF7A3C'))): C.prop(f'spirit{i}', W.spirit(c, d, hat=hat), tris=(1600, 560, 220), thin=0, grounded=False, lit=1.0)
    for i in range(22):
        pp, F2 = T.pose(T.L * (i + .5) / 22, (1, -1)[i % 2] * rnd.uniform(5.6, 7.5))
        if C.free(pp[0], pp[2], 1.0, .8): yaw = math.degrees(math.atan2(-F2[0, 2], -F2[2, 2])); C.put(f'grave{i % 3}', pp[0], pp[2], 1.1, yaw=yaw, take=.9); C.put(f'spirit{i % 3}', pp[0] + F2[0, 2] * .9, pp[2] + F2[2, 2] * .9, rnd.uniform(.8, 1.1), yaw=yaw, y=pp[1] + .35, sink=0)
    C.ride('spirit0', [(HX + 14, 7, HZ), (HX, 11, HZ + 12), (HX - 14, 6, HZ + 2), (HX, 10, HZ - 10)], 2, 3.0, q=1.25)
    C.ride('spirit1', [(HX - 11, 3, HZ + 13), (HX, 4.5, HZ + 19), (HX + 11, 3, HZ + 13), (HX, 5, HZ + 8)], 3, 2.0, q=.9)
    for j, a in enumerate((.22, .55, .80)):
        q0 = T.L * a; w = []
        for dq, u, y in ((-9, 7, 2.4), (-3, 1, 5.2), (3, -7, 2.6), (9, -1, 5.6), (3, 8, 3.0)): p, _ = T.pose(q0 + dq, u); w.append((p[0], p[1] + y, p[2]))
        C.ride(f'spirit{j % 3}', w, 1, 2.6, q=1.0, at=j * 7.0)
    C.prop('bfly0', Z.bfly('#9FE8FF', '#E8FBFF'), tris=(80, 40), thin=0, grounded=False, move='flutter', lit=1.0)
    for i in range(70): q0 = rnd.uniform(0, T.L); p, _ = T.pose(q0, rnd.choice((-1, 1)) * rnd.uniform(5.5, 12)); C.put('bfly0', p[0], p[2], .12, y=p[1] + rnd.uniform(.5, 2.5), sink=0)
    C.info.update(air='flies', night=1, moon=[93, 13, 7.5], paint=['#4A4A78', '#66669A', '#E9E1FF', '#FF9A4A'], podium=[9, -1.2, 138], tour=tour(T), laps=2,
        **marks(T, ramps=(K_[6] - 2, K_[15] + 2), items=(K_[2] - 2, K_[5] + 3, K_[9] + 4, K_[12] + 6, K_[16] + 4, K_[19]), pads=((K_[3] + 6, 0), (K_[8] + 6, 0), (K_[10], -1.0), (K_[14] + 4, 1.0), (K_[18] + 4, 0)))); return C
