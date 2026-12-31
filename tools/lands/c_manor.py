"""The old house by moonlight, ninth circuit: through a gate of iron, round the house with its lit windows and its fountain, up past the
willows, among spirits who carry lanterns and wish no one any harm."""
from w_kit import *
import t_props_worlds as W
import t_foliage as G, w_plants as V
from w_pts import MANOR as PTS
import math
HX, HZ = 4, 6
BX, BZ = 76, 44            # the crooked house on its hill, where the first straight looks at it
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#6478C8'), (0, '#9AB4EE'), (.05, '#6E8EE0'), (.16, '#4864C0'), (.4, '#2C409C'), (.7, '#1C2872'), (1, '#121A54')]
    L = Light((-42, 40, 2.4, '#C4D8FF'), ('#8FB0F4', '#7A70C8', 1.0), sky, [('#EAF2FF', 700, .9), ('#B0C4FF', 14, .30)], '#6C86D0', 1.9); C = Course('manor', T, L, (-90, -82, 90, 78), fog=(150, 1.5), seed=41); C.share = .50; rnd = C.rnd
    C.green('mill', flowers=(('bell', '#A8B4FF'), ('daisy', '#E8F0FF'), ('clover', '#C9A0FF'), ('bell', '#7FE0FF')), many=6.0, size=.58)
    C.ridge(310, -2, 58, '#4A5A94', .72, 1, 1.2, .5); C.ridge(245, -2, 36, '#38648A', .52, 2, 1.0, .8); C.ridge(185, -2, 19, '#2E6660', .32, 5, .8, 1.0)
    C.info.update(moss=('#3E7A66', .5), clouds=dict(many=1.0, size=1.25, low=3, sun=[.34, .36, .42], shade=[.75, .8, 1.0], show=.95))
    hill = lambda x, z, a, b, r, h: h * np.exp(-(((x - a) ** 2 + (z - b) ** 2) / r ** 2) ** 1.25)
    C.natural = lambda x, z: .9 + 1.1 * (noise(x, z, 1 / 24, 3) - .5) + hill(x, z, -66, -52, 20, 6) + hill(x, z, 70, -58, 22, 7.5) + hill(x, z, 6, -66, 24, 5) + hill(x, z, -76, 20, 16, 5) + hill(x, z, BX + 4, BZ, 17, 8.5)
    court = lambda x, z: np.maximum(np.abs(x - HX) - 13, np.abs(z - (HZ + 9)) - 13)        # < 0: the gravel court
    path = lambda x, z: np.maximum(np.abs(x - HX) - 2.4, np.abs(z - 31) - 14)
    def colour(x, z, h, slope, e, f):
        a, b, fine = noise(x, z, 1 / 13, 5), noise(x, z, 1 / 4, 6), noise(x, z, 1 / .7, 8)
        col = mix(mix(lin('#2F7A63'), lin('#4C9B78'), a), lin('#245E5A'), .5 * S_(.55, .85, b)); gr = mix(lin('#9C93BE'), lin('#C3B8DA'), noise(x, z, 1 / .9, 9)); w = S_(.3, -.4, np.minimum(court(x, z), path(x, z))) * S_(.7, 1.3, e); col = mix(col, gr, w); col = mix(col, lin('#8A78A8'), .8 * S_(1.0 + .8 * b, .1, e)); col = mix(col, lin('#6E5A72'), S_(.60, .80, noise(x, z, 1 / 6, 11)) * (1 - w))
        return np.clip(col * (1 + .10 * (fine - .5))[..., None], 0, 1), np.clip((1 - w) * S_(.5, 1.2, e), 0, 1), np.zeros(np.shape(x))
    C.colour = colour; th = C.things
    T.left = T.right = np.full(T.n, 3.4)
    T.right = np.where(T.span(K_[9], K_[11]) > 0, 6.0, T.right); T.left = np.where(T.span(K_[9], K_[11]) > 0, 6.0, T.left)      # a wide lawn: with a turbo one cuts the bend
    C.meadow = lambda x, z, h, slope, e, kind: (kind * S_(1.2, .8, slope) * S_(.1, -.3, -court(x, z)) * S_(.6, 1.8, e), .25 + .45 * S_(.45, .75, noise(x, z, 1 / 11, 77)), .03 + .20 * S_(.55, .75, noise(x, z, 1 / 7, 71)), noise(x, z, 1 / 14, 78))
    start(C, K_[0] + 8, stands=((-9, '#7A3FE0', 9, 4, -1, 7.9), (12, '#2263C8', 9, 4, -1, 7.9), (2, '#FF7A3C', 9, 3, 1, 7.6)), c='#4B2E8E'); bends(C, ('#7A3FE0', '#FF7A3C'), ('#7A3FE0', 'white'))
    # the house on the hill before the great moon
    C.solid(W.manor(), BX, BZ, 1.45, -90, take=14.0); big = C.solids[-1]; [C.lamp(BX - 9, 12, BZ + d, 520, '#FFC87A', reach=20) for d in (-8, 0, 8)]
    # the hall that the way goes through
    hq = straight(T, 20, taken=(K_[0] + 8, K_[0] + 24, K_[0] + 48, K_[0] + 80), high=2.5); p, F_ = T.pose(hq); C.solid(W.hall(), p[0], p[2], 1.0, R=F_, y=p[1] - .06)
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
    C.plant('willow', V.weep(1)); C.plant('willow2', V.weep(4, '#3A5478', '#9AB8E0')); C.plant('gnarl', V.gnarl(2)); C.plant('gnarl2', V.gnarl(5, '#44385C'))
    C.plant('oak', G.oak(1, '#1E4450', '#6AA88A')); C.plant('oak2', G.oak(4, '#2C3A66', '#8E9CD8', wide=1.1, high=.92)); C.plant('fir', G.fir(1, '#123038', '#4E8C86')); C.plant('fir2', G.fir(2, '#1A2A48', '#5C74B0', slim=.82, rows=17))
    C.plant('bush', G.bush(1, '#1F4A4C', '#70A890'), move='tree'); C.plant('rosebush', G.bush(2, '#2A3E60', '#7C90C8', bloom='#E4DCFF'), move='tree'); C.plant('fern', G.fernery(1, '#245A5A', '#6AB0A0'), move='sway'); C.plant('ivy', G.vines(3, '#1E4A44', '#6FB28A', wide=1.3, n=4), move='sway')
    C.prop('pumpkin', W.pumpkin, tris=(700, 240, 80), lit=.3); C.prop('pumpkin0', W.pumpkin('#FFB03A', False), tris=(460, 160, 60)); C.prop('rock', ISLE['rock'](3, '#6C6A9E', '#8A88BE'), tris=(420, 150, 60))
    spots(C, ['gnarl', 'gnarl2'], 34, 3.0, 14, (2.0, 3.4), .6); spots(C, ['willow', 'willow2'], 44, 5.0, 30, (2.2, 3.4), .65); spots(C, ['oak', 'oak2'], 90, 8, 40, (2.0, 3.2), .55); spots(C, ['fir', 'fir2'], 120, 14, 48, (2.2, 3.8), .5)
    spots(C, ['bush', 'bush', 'rosebush'], 150, 2.2, 22, (.55, 1.0), .7); spots(C, 'fern', 110, 1.6, 16, (.4, .75), .5); spots(C, 'pumpkin', 70, 2.0, 7, (.45, .8), .5); spots(C, 'pumpkin0', 50, 2.0, 9, (.3, .55), .5); spots(C, 'rock', 70, 3, 30, (.6, 1.3), .5)
    spots(C, 'bush', 90, 1.6, 8, (.3, .5), .3)      # the leaves of the pumpkins
    # ivy up the towers and the wings of the crooked house (it looks along -x), and on the fronts of the old garden house
    for dz, q, out in ((-11, 3.6, 1.9), (11, 3.0, 1.9), (-8.6, 2.0, 1.75), (6.8, 2.2, 1.75)): g = float(C.height(np.array([BX - out]), np.array([BZ + dz]))[0]); V.ivy(C, 'ivy', (BX - out - .1, max(g, C.gr(BX, BZ)) + .3, BZ + dz), q, (-1, 0))
    for dx, q in ((-7.6, 2.6), (-5.6, 1.6), (6.0, 1.9), (7.6, 2.2)): V.ivy(C, 'ivy', (HX + dx, C.gr(HX + dx, HZ) + .2, HZ + (1.3 if abs(dx) > 7 else 1.3)), q, (0, 1))
    # cottages with warm windows along the way
    import t_props_block as TB, t_props_home as H
    k = 0
    for j, a in enumerate((.16, .24, .33, .45, .57, .66, .88, .94)):
        p, F_ = T.pose(T.L * a, (1, -1)[j % 2] * 11.5)
        if C.free(p[0], p[2], 2.6, 2.0) and np.hypot(p[0] - BX, p[2] - BZ) > 16:
            yaw = math.degrees(math.atan2(F_[0, 0] * -(1, -1)[j % 2], F_[2, 0] * -(1, -1)[j % 2])); C.solid(H.home(**{**H.LOOKS['stone'], 'wall': '#8A8794', 'tiles': '#3E3A52'}, seed=j, glow=True), p[0], p[2], 1.9, yaw, sink=.02, take=2.9); fx, fz = p[0] - F_[0, 0] * (1, -1)[j % 2] * 3.2, p[2] - F_[2, 0] * (1, -1)[j % 2] * 3.2; C.lamp(fx, C.gr(fx, fz) + 1.6, fz, 200, '#FFB860', reach=9); k += 1
    print('  cottages', k)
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
    C.info.update(air='flies', night=1, moon=[91, 19, 7.0], paint=['#4A4A78', '#66669A', '#E9E1FF', '#FF9A4A'], podium=[9, -1.2, 138], tour=[view((14, 8, 40), (76, 15, 45), (11, .8, 1)), along_(T, hq, 24, 0, 3.0), view((HX + 24, 16, HZ + 32), (HX, 3, HZ + 8), (-9, -1, 0))], laps=2,
        **marks(T, ramps=(K_[6] - 2, K_[15] + 2), items=(K_[2] - 2, K_[5] + 3, K_[9] + 4, K_[12] + 6, K_[16] + 4, K_[19]), pads=((K_[3] + 6, 0), (K_[8] + 6, 0), (K_[10], -1.0), (K_[14] + 4, 1.0), (K_[18] + 4, 0)))); return C
