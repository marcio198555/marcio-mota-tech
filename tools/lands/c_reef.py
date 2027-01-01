"""The bottom of the sea, eleventh circuit: over the sand between gardens of coral, under a bow of rock, up onto a ridge in the kelp and
through an old wreck, while bright fish and one very great one pass overhead."""
from w_kit import *
import math
import t_props_worlds as W, t_props_sea as SEA, t_foliage as G, leaves as LV
from w_pts import REEF as PTS
# the sheet of pictures of the sea floor: fronds, broad weeds, sea grass, and blossoms that pass for anemones
LV.SHEETS['reef'] = ('fern', 'banana', 'vine', 'petals', 'clump', 'bark_palm', 'plain', 'grass0', 'grass1', 'grass2', 'grass3', 'clover', 'spike', 'bell', 'daisy')
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#0B4C80'), (0, '#1372A8'), (.06, '#1A8FBC'), (.2, '#1F9FC8'), (.45, '#3CC0D8'), (.75, '#8AE6E6'), (1, '#D8FFF4')]
    L = Light((20, 62, 3.0, '#D8FFF4'), ('#66CFE8', '#2C79B0', .95), sky, [('#F4FFF8', 120, .6), ('#9FF0E8', 7, .22)], '#1676A8', 1.5); C = Course('reef', T, L, (-90, -86, 90, 78), fog=(115, 1.5), seed=47); C.share = .50; rnd = C.rnd; th = C.things
    C.green('reef', flowers=(('clover', '#FF5FA8'), ('spike', '#B66BFF'), ('daisy', '#FFB03A'), ('bell', '#5FE0FF')), many=6.0, size=.66)
    def meadow(x, z, h, slope, e, kind):
        patch = S_(.30, .52, noise(x, z, 1 / 9, 71)) * S_(.5, 1.4, e) * S_(1.2, .7, slope)
        return patch, .42 + .62 * noise(x, z, 1 / 7, 77), .26 * S_(.42, .72, noise(x, z, 1 / 5, 79)), noise(x, z, 1 / 12, 78)
    C.meadow = meadow
    hill = lambda x, z, a, b, r, h: h * np.exp(-(((x - a) ** 2 + (z - b) ** 2) / r ** 2) ** 1.25)
    C.natural = lambda x, z: .5 + 1.4 * (noise(x, z, 1 / 19, 2) - .5) + hill(x, z, -40, -56, 16, 4.5) + hill(x, z, 74, -20, 20, 7) + hill(x, z, -80, 0, 18, 6) + hill(x, z, 6, -74, 26, 6) + hill(x, z, 76, 58, 18, 5) + hill(x, z, -74, 62, 18, 5) + hill(x, z, 10, 6, 13, 2.6)
    def colour(x, z, h, slope, e, f):
        a, b, fine = noise(x, z, 1 / 15, 5), noise(x, z, 1 / 4.5, 6), noise(x, z, 1 / .7, 8); sand = mix(lin('#D9D2A8'), lin('#F2E6B8'), a); rip = .5 + .5 * np.sin((x + .4 * z + 2.4 * np.sin(z * .2) + 1.2 * b) * 3.0); sand = mix(sand, lin('#B9AE8C'), .25 * rip * S_(2, 5, e))
        col = mix(sand, mix(lin('#3E8C8A'), lin('#58AC8E'), b), S_(.52, .72, noise(x, z, 1 / 11, 7)) * S_(2.5, 5, e)); col = mix(col, lin('#4E6E9A'), S_(.45, .9, slope)); col = mix(col, lin('#C8B488'), .7 * S_(1.0 + .8 * b, .1, e))
        light = np.maximum(0, 1 - np.abs(np.sin(x * .9 + 2 * np.sin(z * .5)) + np.sin(z * 1.1 + 2 * np.sin(x * .4))) * 1.6)      # the net of light on the floor
        return np.clip(col * (1 + .10 * (fine - .5) + .12 * light)[..., None], 0, 1), np.zeros(np.shape(x)), np.full(np.shape(x), .12)
    C.colour = colour; T.left = T.right = np.full(T.n, 3.6)
    # a short cut: an open bed of sand inside a hairpin
    T.left = T.right = np.where(T.span(420, 452) > 0, 6.0, T.left)
    for q in np.arange(420, 453, 3.0):
        for d in (-1, 1): p, _F = T.pose(q, d * 6.0); C.taken.append((p[0], p[2], 3.2))
    start(C, K_[0] + 8, stands=((-9, '#1FB5C8', 9, 4, -1, 7.9), (12, '#FF5E8A', 9, 4, -1, 7.9), (2, '#FFB03A', 9, 3, 1, 7.6)), c='#1286B0'); bends(C, ('#FF5E8A', '#1286B0'), ('#FF5E8A', 'white'))
    # the wreck, the bows of rock
    wq = straight(T, 18, taken=(K_[0] + 8,), high=2.0); p, F_ = T.pose(wq); C.solid(W.wreck(), p[0], p[2], 1.0, R=F_, y=p[1] - .15); C.taken.append((p[0], p[2], 7.0))
    [C.lamp(*(T.pose(wq + d)[0] + (0, 3.6, 0)), 260, '#7DF2FF', reach=12) for d in (-6, 0, 6)]
    taken = [K_[0] + 8, wq]
    bows = []
    for k in range(3):
        q = straight(T, 7, taken=taken, high=4.8); taken.append(q); p, F_ = T.pose(q); C.solid(W.reef_bow(('#5A6E9C', '#6A5E98', '#3E7C90')[k], k + 3), p[0], p[2], 5.6, R=F_, y=p[1] - .15); C.lamp(p[0], p[1] + 4.2, p[2], 240, '#FF9DE0', reach=12); C.taken.append((p[0], p[2], 8.4)); bows.append((p, F_))
    posts(C, ISLE['buoy']() if False else None, '#9FF0FF', every=14.0, u=1.2, y=2.2, power=70, reach=9)
    # the gardens
    for i, (c, d) in enumerate((('#FF5E8A', '#FFC0CF'), ('#FF8A3A', '#FFD59A'), ('#C86BFF', '#F0C8FF'))): C.prop(f'coral{i}', W.coral(c, d, i + 1), tris=(1700, 560, 180), thin=0, move='sway' if False else 'still')
    C.prop('brain', W.brain_coral(), tris=(700, 240, 80)); C.prop('brain2', W.brain_coral('#6FD86F', '#D2FFB0'), tris=(700, 240, 80)); C.prop('tubes', W.tube_coral(), tris=(900, 300, 100), thin=0); C.prop('tubes2', W.tube_coral('#FF6F7A', '#FFD0C0'), tris=(900, 300, 100), thin=0)
    C.prop('kelp', W.kelp, tris=(800, 280, 90), thin=0, move='sway'); C.prop('clam', W.clam, tris=(1200, 400, 130), thin=0); C.prop('starfish', SEA.PROPS['starfish'], tris=(300, 120, 50)); C.prop('shell', SEA.PROPS['shell'], tris=(400, 160, 60))
    for i in range(2): C.prop(f'rock{i}', ISLE['rock'](i + 6, ('#4E6EA0', '#5A5A96')[i], ('#7C9CC8', '#8A86C0')[i]), tris=(420, 150, 60))
    spots(C, ['coral0', 'coral1', 'coral2'], 200, 2.6, 24, (.9, 2.2), .55); spots(C, ['brain', 'brain2'], 80, 2.4, 20, (.6, 1.5), .6); spots(C, ['tubes', 'tubes2'], 90, 2.4, 22, (.8, 1.8), .55); spots(C, 'kelp', 260, 4.5, 40, (1.6, 3.8), .35); spots(C, 'clam', 26, 2.4, 8, (.8, 1.3), .7); spots(C, ['rock0', 'rock1'], 130, 3.5, 40, (.9, 3.2), .5)
    C.scatter(['starfish', 'shell'], 160, lambda x, z, h, e: S_(5, 1.0, e) * S_(.3, .9, e), (.22, .42), .3, .3, take=False)
    # pearls and shells along the edges of the road
    for k, q in enumerate(np.arange(0, T.L, 1.25)):
        for d in S__:
            p, F_ = T.pose(q, d * (float(T.hw[T.i(q)]) + .42)); th.ball(p + F_[:, 1] * .06, .17 if k % 6 else .24, '#FFF6FF' if k % 6 else '#FFC6DE', CHROME if k % 6 else PAINT, n=8)
    # what grows on the bows and in thick bunches at their feet; fans and anemones everywhere along the way
    for i, c in enumerate(('#FF5E8A', '#FF9A2E', '#C86BFF')): C.prop(f'fan{i}', W.seafan(c, i + 1), tris=(900, 320, 110), thin=0, move='sway')
    C.prop('anem', W.anemone(), tris=(900, 320, 110), thin=0); C.prop('anem2', W.anemone('#E0508A', '#9FF0FF', 5), tris=(900, 320, 110), thin=0)
    grow = ('coral0', 'coral1', 'coral2', 'fan0', 'fan1', 'fan2', 'tubes', 'tubes2', 'anem', 'anem2', 'starfish')
    for n_, (p, F_) in enumerate(bows):
        for g in range(13):
            a = rnd.uniform(.12, math.pi - .12); kind = grow[(g * 2 + n_) % len(grow)]; x, y = W.BOW(a); w = .16 + .26 * (1 - math.sin(a)) ** 1.6
            for m in range(3):
                x_, y_ = x + w * 1.15 * math.cos(a) + rnd.uniform(-.06, .06), y + w * 1.15 * math.sin(a) + rnd.uniform(-.04, .05); z_ = rnd.uniform(-.2, .2); at = p + F_[:, 0] * x_ * 5.6 + F_[:, 2] * z_ * 5.6; size = rnd.uniform(.55, 1.05) * (1 - .15 * m)
                C.put(kind, at[0], at[2], size, y=p[1] - .15 + (y_ + 1.0) * 5.6 - size * .35)
        for d in S__:
            for m in range(16):
                at = p + F_[:, 0] * d * rnd.uniform(6.0, 10.5) + F_[:, 2] * rnd.uniform(-3.2, 3.2); size = rnd.uniform(.5, 1.3); C.put(grow[rnd.randint(len(grow))], at[0], at[2], size)
    spots(C, ['fan0', 'fan1', 'fan2'], 150, 1.8, 20, (.7, 1.6), .35); spots(C, ['anem', 'anem2'], 110, 1.2, 9, (.4, .9), .35)
    # deeper in: towers of rock, the great shell, a wreck that lies on its side with light inside; far out only shapes
    for i in range(3): C.prop(f'tower{i}', W.reef_tower(i), tris=(1500, 520, 200), thin=0)
    done = tries = 0
    while done < 46 and tries < 2000:
        tries += 1; x, z = rnd.uniform(-88, 88), rnd.uniform(-84, 76); far = done >= 24; size = rnd.uniform(7, 12) if far else rnd.uniform(3.0, 6.0); off = np.hypot(T.p[:, 0] - x, T.p[:, 2] - z).min()
        if off < (30 if far else 12) or not C.free(x, z, size * .6, 3): continue
        C.put(f'tower{done % 3}', x, z, size, take=size * .55); done += 1
    for x, z, size in ((-22, -22, 4.2), (34, 26, 3.4)):
        if C.free(x, z, size, 1): C.put('clam', x, z, size, take=size); C.lamp(x, 3.0, z + size * .2, 320, '#FFF0FF', reach=12)
    q = T.L * .62; p, F_ = T.pose(q); at = p + F_[:, 0] * 19; C.solid(W.wreck(), at[0], at[2], 1.15, R=turn(70) @ np.array([[math.cos(1.15), -math.sin(1.15), 0], [math.sin(1.15), math.cos(1.15), 0], [0, 0, 1]]), y=.2); C.taken.append((at[0], at[2], 8.0))
    [C.lamp(at[0] + d, 2.5, at[2], 260, '#FFD98A', reach=11) for d in (-4, 3)]
    # weeds with real leaves
    for n, make in (('seafern', G.fernery(1, '#14646E', '#7FF0B8')), ('redweed', G.fernery(4, '#8A1F5A', '#FF8FB0', long=.86)), ('broadweed', G.bananas(3, '#14705E', '#B4F06A')), ('violet', G.bush(seed=5, dark='#43237A', light='#D69BFF', cell='clump', far='clump'))): C.plant(n, make)
    spots(C, 'seafern', 130, 2.2, 30, (1.0, 2.4), .45); spots(C, 'redweed', 90, 2.0, 22, (.8, 1.6), .45); spots(C, 'broadweed', 70, 4.0, 34, (1.6, 3.2), .5); spots(C, 'violet', 70, 2.6, 28, (.9, 2.0), .55)
    # the garden at the very edge of the road, small and close together
    spots(C, ['coral0', 'coral1', 'coral2'], 190, 1.5, 6, (.45, 1.0), .35); spots(C, ['brain', 'brain2'], 70, 1.4, 5, (.3, .75), .4); spots(C, 'seafern', 130, 1.3, 7, (.7, 1.3), .25); spots(C, 'redweed', 80, 1.3, 7, (.6, 1.1), .25)
    watchers(C, [(K_[2], 1, 6), (K_[11], -1, 5), (K_[19], 1, 5)])
    # who swims
    for i, (c, d, fin) in enumerate((('#FF8A24', '#FFF2C8', '#FF4F6D'), ('#2EA0F2', '#FFF27A', '#FFC928'), ('#FF5FB0', '#FFFFFF', '#8E6BFF'))): C.prop(f'fish{i}', W.fish(c, d, fin), tris=(900, 300, 110), thin=0, grounded=False, lit=.6)
    for j in range(7):
        q0 = T.L * (j + .4) / 7; w = []
        for dq, u, y in ((-12, 9, 4.0), (-4, 0, 5.6), (6, -9, 4.4), (0, -14, 7.0), (-10, 0, 6.6)): p, _ = T.pose(q0 + dq, u); w.append((p[0], p[1] + y, p[2]))
        for k in range(3): C.ride(f'fish{(j + k) % 3}', [(x + .9 * k, y + .5 * (k % 2), z - .7 * k) for x, y, z in w], 2, 3.2 + .3 * (j % 3), q=.55 + .12 * k + .1 * (j % 2), at=k * 1.3)
    for i, (c, d) in enumerate((('#FFC928', '#FF8A24'), ('#9FE8FF', '#4A9CF0'))): C.prop(f'shoal{i}', W.shoal(c, d, i + 4), tris=(7000, 2400, 800), thin=0, grounded=False, lit=.6)
    for j, a in enumerate((.12, .46, .78)):
        q0 = T.L * a; w = []
        for dq, u, y in ((-16, 12, 3.5), (-4, 2, 6.2), (8, -9, 4.2), (18, -2, 7.5), (2, 14, 6.0)): p, _ = T.pose(q0 + dq, u); w.append((p[0], p[1] + y, p[2]))
        C.ride(f'shoal{j % 2}', w, 1, 4.2, q=1.6, at=j * 9.0)
    C.prop('turtle', W.turtle(), tris=(2400, 800, 280), thin=0, grounded=False, lit=.4)
    for j, a in enumerate((.30, .70)):
        q0 = T.L * a; w = []
        for dq, u, y in ((-14, 5, 2.6), (0, 2, 3.4), (14, 6, 2.8), (8, 13, 3.8), (-8, 12, 3.0)): p, _ = T.pose(q0 + dq, u); w.append((p[0], p[1] + y, p[2]))
        C.ride('turtle', w, 1, 2.2, q=1.3, at=j * 5.0)
    C.prop('bigwhale', W.whale, tris=(3600, 1200, 400), thin=0, grounded=False, lit=.4)
    C.ride('bigwhale', [(*(_w := T.pose(K_[0] + 34, 16)[0])[:1], 11, _w[2]), (*(_o := T.pose(K_[0] + 34, -4)[0])[:1], 8.5, _o[2]), (58, 18, 12), (40, 20, -50), (-16, 14, -36), (-60, 17, -20)], 1, 5.0, q=5.0)
    C.prop('jelly', W.jelly, tris=(900, 300, 110), thin=0, grounded=False, move='hover', lit=1.0); C.prop('jelly2', W.jelly('#8FE8FF', '#E0FBFF'), tris=(900, 300, 110), thin=0, grounded=False, move='hover', lit=1.0)
    for i in range(90):
        x, z, y = rnd.uniform(-75, 75), rnd.uniform(-70, 66), rnd.uniform(5, 17); q = rnd.uniform(.45, 1.2)
        u, f = T.near(np.array([x]), np.array([z]), False)
        if abs(u[0]) > 5.5 or y > 9: C.put(('jelly', 'jelly2')[i % 2], x, z, q, y=y)
    C.info.update(air='deep', clouds=dict(many=0), paint=['#465274', '#67759C', '#FFF6DC', '#FFD9E6'], podium=[9, -1.2, 138], tour=[along_(T, K_[0] + 40, 30, 3, 2.5, ahead=6), along_(T, float(T.near(np.array([bows[0][0][0]]), np.array([bows[0][0][2]]), False)[1][0] * T.ds), 20, -3, 2.0), view((44, 22, 46), (4, 3, -6), (-10, -2, -4))], laps=2,
        **marks(T, ramps=(K_[5] - 2, K_[14] + 4), items=(K_[2] - 2, K_[6], K_[9] + 3, K_[12] + 2, K_[16] + 4, K_[20]), pads=((K_[3] + 3, 0), (K_[8], 0), (K_[10] + 4, -1.0), (K_[15] + 6, 0), (K_[18], 1.0)))); return C
