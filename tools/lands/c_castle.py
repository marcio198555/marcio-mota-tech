"""The toy castle over the lava, tenth circuit: from rock to rock on bridges of bright bricks, through the castle gate, up to a high road
that crosses over the lower one twice, round the keep while a little dragon keeps watch."""
from w_kit import *
import t_props_worlds as W
import t_foliage as G, w_plants as V
import math
from w_pts import CASTLE as PTS
ROCKS = [(-22, 46, 13), (6, 48, 14), (32, 45, 12), (50, 30, 9), (43, 10, 15), (32, -2, 9), (28, -50, 10), (6, -48, 9), (-22, 24, 10), (-33, 23, 9), (-48, 44, 10), (-62, -24, 8), (-8, -30, 6), (-30, -60, 11), (70, -30, 14), (-78, 8, 12), (20, 66, 9), (-56, 66, 10), (66, 56, 12), (4, 6, 6), (-40, -2, 7), (76, 40, 17)]
LAVA = -2.2
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#5A2058'), (0, '#FF8A4A'), (.04, '#F2607A'), (.12, '#A8469A'), (.3, '#5B3B9C'), (.6, '#33246E'), (1, '#1E1650')]
    L = Light((48, 34, 2.6, '#FFCBA0'), ('#8A7AE0', '#FF7A3C', .80), sky, [('#FFE0A0', 90, .5), ('#FF8A5A', 8, .2)], '#A4507E', 1.6); C = Course('castle', T, L, (-95, -84, 95, 82), sea=LAVA, fog=(165, 1.5), seed=43); C.share = .50; rnd = C.rnd; th = C.things
    C.green('mill', grass=('grass3', 'grass2'), flowers=(('bell', '#FFB060'), ('daisy', '#FFD890'), ('poppy', '#FF5A3A')), many=5.0, size=.5)
    C.ridge(310, -4, 70, '#7A3A78', .66, 1, 1.5, 0); C.ridge(245, -4, 42, '#5A2C62', .46, 2, 1.3, 0); C.ridge(190, -4, 22, '#3C2050', .26, 5, 1.0, 0)
    C.info.update(glint=0, clouds=dict(many=.7, size=1.1, low=5, sun=[.82, .56, .52], shade=[.8, .55, .9], show=.9))
    def natural(x, z):
        wob = 3.0 * (noise(x, z, 1 / 9, 2) - .5); h = np.full(np.shape(x), -6.0)
        for a, b, r in ROCKS: h = np.maximum(h, -6.0 + 7.0 * S_(r + 1.8, r - 2.2, np.hypot(x - a, z - b) + wob))
        return h + .5 * (noise(x, z, 1 / 7, 3) - .5) * S_(-1, .5, h)
    C.natural = natural
    def colour(x, z, h, slope, e, f):
        a, b, fine = noise(x, z, 1 / 9, 5), noise(x, z, 1 / 3, 6), noise(x, z, 1 / .7, 8)
        top = mix(mix(lin('#8E6AA8'), lin('#A886C0'), a), lin('#6E4C8E'), .5 * S_(.55, .85, b)); tile = np.minimum(np.abs((x / 2.2) % 1 - .5), np.abs((z / 2.2) % 1 - .5)); top = mix(top, lin('#5A3C78'), .5 * S_(.47, .5, .5 - tile))
        col = mix(top, lin('#4A2A5C'), S_(.5, 1.2, slope)); col = mix(col, lin('#FF6A2A'), .85 * S_(LAVA + 1.3, LAVA + .2, h))
        return np.clip(col * (1 + .12 * (fine - .5))[..., None], 0, 1), np.zeros(np.shape(x)), np.zeros(np.shape(x))
    def colour2(x, z, h, slope, e, f):
        col, g, wet = colour(x, z, h, slope, e, f); g = S_(.62, .80, noise(x, z, 1 / 8, 13)) * S_(-.3, .4, h) * S_(.8, 1.8, e) * S_(.9, .5, slope); return mix(col, lin('#7A5C70'), .7 * g), g, wet
    C.colour = colour2; C.meadow = lambda x, z, h, slope, e, kind: (kind, .2 + .3 * noise(x, z, 1 / 9, 77), .08 * np.ones(np.shape(x)), noise(x, z, 1 / 14, 78))
    under = natural(T.p[:, 0], T.p[:, 2]); up = (T.p[:, 1] > 2.4) | (under < .2); up &= T.span(519, 549) <= 0      # the hairpin of the short cut stands on ground all along
    lift(T, up); T.kind = np.where(up, -2.0, 0.0); T.left = np.where(up, -.10, 2.8)
    # a short cut: a wide stone yard inside a hairpin, right at the edge of the lava
    cut = (T.span(519, 549) > 0) & ~up
    wide = np.clip(.86 / np.maximum(np.abs(T.k), 1e-3) - T.hw + .55, 2.8, 6.0)      # never as far as the middle of the bend
    T.left = np.where(cut, wide, T.left); T.right = T.left.copy()
    C.skirt, C.rim = (1.2, .35), True      # the lava comes close to the road
    for q in np.arange(519, 550, 3.0):
        for d in (-1, 1): p, _F = T.pose(q, d * 6.0); C.taken.append((p[0], p[2], 3.2))
    walls(C, up, ('#E8D9F5', '#D8C4EE'), '#6E5A9E', ('#FFC23A', '#FF6FA0'))
    def pillar(h):
        t = Racer('pillar'); t.rev([(0, 1.5), (.6, 1.05), (h - .5, .85), (h - .1, 1.35), (h, 1.4), (h + .02, .0001)], (0, 0, 0), UPV, '#D8C4EE', DULL, 14); t.rev([(h * .5 - .15, .95), (h * .5, 1.12), (h * .5 + .15, .95)], (0, 0, 0), UPV, '#FF6FA0', PAINT, 14); return t
    columns(C, up, pillar, every=8.0, high=.5, foot=LAVA - .6)
    start(C, K_[0] + 8, stands=((-9, '#FF4F6D', 9, 4, -1, 7.9), (12, '#7A3FE0', 9, 4, -1, 7.9)), c='#C9306A'); bends(C, ('#FF4F6D', '#7A3FE0'), ('#FF4F6D', 'white'), skip=lambda i: up[i])
    # the gates of the castle, the keep with its towers and walls
    for q in (straight(T, 8, taken=(K_[0] + 8,), high=1.8),):
        p, F_ = T.pose(q); C.solid(W.castle_gate(), p[0], p[2], 1.0, R=F_, y=p[1] - .05); [C.lamp(p[0] + F_[0, 2] * d * 2, p[1] + 3.4, p[2] + F_[2, 2] * d * 2, 280, '#FFB060', reach=13) for d in S__]; C.taken.append((p[0], p[2], 6.6))
    KX, KZ = 43, 9
    C.solid(W.keep_tower(9.0, 2.6, '#7A3FE0', flag='#FFC928'), KX, KZ, 1.0, take=3.4)
    for i, (dx, dz) in enumerate(((-7, -7), (7, -7), (7, 8), (-7, 8))): C.solid(W.keep_tower(5.0 + (i % 2), 1.35, ('#FF4F6D', '#2EA0F2', '#FFB400', '#2FB45C')[i]), KX + dx, KZ + dz, 1.0, take=2.0)
    wl = W.castle_wall(); [C.solid(wl, KX + x, KZ + z, 1.0, yaw, take=1.6) for x, z, yaw in ((-3, -7, 0), (2, -7, 0), (7, -3, 90), (7, 3, 90), (-7, -3, 90), (-7, 3, 90), (-3, 8, 0), (3, 8, 0))]
    for x, z, h, r, c in ((-30, -63, 6.0, 1.7, '#FF4F6D'), (72, 29, 11.0, 2.6, '#FF4F6D'), (72, 51, 11.0, 2.6, '#2EA0F2'), (82, 40, 15.0, 3.6, '#7A3FE0'), (-22, -60, 4.0, 1.2, '#2EA0F2'), (70, -30, 7.0, 2.0, '#2FB45C'), (-78, 8, 6.0, 1.8, '#FFB400'), (66, 56, 5.0, 1.6, '#7A3FE0'), (-56, 66, 4.5, 1.4, '#FF4F6D'), (4, 6, 4.0, 1.3, '#2EA0F2')): C.solid(W.keep_tower(h, r, c), x, z, 1.0, take=r * 1.4)
    # the great castle that the first straight looks at: its wall and door, towers of building blocks, gears
    wl2 = W.castle_wall(); [C.solid(wl2, 73, 40 + d, 2.0, 90, y=.4) for d in (-6, 0, 6)]; C.solid(W.castle_gate(), 70.5, 40, 1.5, -90, y=.6); C.taken.append((74, 40, 15.0))
    for x, z, y in ((66, 31, .3), (66, 49, .3)): C.lamp(x, 7, z, 520, '#FFB060', reach=18)
    for i, (x, z, q, n) in enumerate(((66, 22, 1.5, 4), (66, 58, 1.5, 3), (-40, -2, 1.3, 3), (-62, -24, 1.4, 4), (20, 66, 1.3, 3), (-30, -60, 1.2, 2))): C.solid(W.blocktower(n, i), x, z, q, i * 37, take=q * 1.6)
    for x, y, z, q, yaw, c in ((64, 7, 20, 4.0, -90, '#FFC23A'), (64, 3, 60, 3.0, -90, '#9FE8FF'), (8, 2, -56, 4.5, 20, '#FF9DC2'), (-52, 4, 16, 3.5, 70, '#FFC23A')): C.solid(W.gear(c), x, z, q, yaw, y=y - q)
    # ash trees and burnt bushes on the rocks, dry vines down the walls of the great castle
    C.plant('ash', G.birch(3, '#7A4A62', '#E89A70', stems=2)); C.plant('gnarl', V.gnarl(3, '#3A2438')); C.plant('gnarl2', V.gnarl(8, '#6E5A6E')); C.plant('thorn', G.bush(5, '#4A2448', '#C4606A'), move='tree'); C.plant('ivy', G.vines(5, '#4A2A48', '#B06A70', wide=1.2, n=4), move='sway')
    solid_ = lambda x, z, h, e: S_(0, .4, h)
    spots(C, ['gnarl', 'gnarl2'], 44, 2.6, 26, (1.4, 2.8), .6, ok=solid_); spots(C, 'ash', 50, 3.4, 30, (1.5, 2.6), .6, ok=solid_); spots(C, 'thorn', 110, 1.6, 20, (.4, .85), .5, ok=solid_)
    for d in (-9, -6.5, -3.5, 3.5, 6.5, 9): V.ivy(C, 'ivy', (71.3, 3.0, 40 + d), rnd.uniform(1.8, 2.8), (-1, 0))
    # steam that comes out of cracks beside the road: a small mouth of dark rock that breathes
    C.prop('vent', ISLE['rock'](7, '#3A2440', '#5A3A58'), tris=(420, 150, 60), thin=0); done = 0
    for q in np.arange(17, T.L, 29.0):
        k = T.i(q)
        if up[k] or done >= 7: continue
        p, _ = T.pose(q, (1, -1)[done % 2] * (float(T.hw[k]) + 3.0))
        if natural(p[0], p[2]) > 0 and C.free(p[0], p[2], .8, .7): y = float(C.height(np.array([p[0]]), np.array([p[2]]))[0]); C.ride('vent', [(p[0], y - .35, p[2]), (p[0] + .05, y - .35, p[2])], 1, .05, q=.7, smooth=False, every=.02, smoke=(0, .6, .7)); done += 1
    br = W.brazier(); fires = []
    for q in np.arange(6, T.L, 15.0):
        for d in S__:
            k = T.i(q)
            if up[k]: continue
            p, _ = T.pose(q, d * (float(T.hw[k]) + 1.3))
            if C.free(p[0], p[2], .4, .7) and natural(p[0], p[2]) > 0: C.solid(br, p[0], p[2], 1.0, y=p[1] - 1.0, take=.5); fires.append([round(float(p[0]), 2), round(float(p[1] + 1.1), 2), round(float(p[2]), 2), .55]); C.lamp(p[0], p[1] + 1.6, p[2], 110, '#FF9A40', reach=9)
    for q in np.arange(10, T.L, 13.0): p, _ = T.pose(q); up[T.i(q)] and C.lamp(p[0], p[1] + 2.2, p[2], 90, '#FFC070', reach=8)
    for a, b, r in ROCKS[::2]: C.lamp(a + r, LAVA + 1.0, b, 260, '#FF6020', reach=16)
    # rocks in the lava, rocks that float, towers of toy bricks
    for i in range(3): C.prop(f'pillar{i}', W.rock_pillar(i + 2), tris=(900, 300, 90), thin=0, grounded=False)
    # lava that pours from rocks which float beside the high way
    pours = []
    for j, q in enumerate(np.arange(14, T.L, 34.0)):
        k = T.i(q); d = (-1, 1)[j % 2]
        if not up[k]: continue
        p, _ = T.pose(q, d * (float(T.hw[k]) + 7.0)); x, z = float(p[0]), float(p[2])
        if not C.free(x, z, 2.2, 3.0) or natural(x, z) > -1: continue
        top = float(p[1]) + 1.6; C.put(f'pillar{j % 3}', x, z, 1.8, y=top - 3.4); C.lamp(x, top, z, 300, '#FF7A20', reach=14)
        o = T.pose(q)[0] - p; yaw = math.degrees(math.atan2(o[0], o[2])); ox, oz = x + math.sin(math.radians(yaw)) * 1.0, z + math.cos(math.radians(yaw)) * 1.0
        pours.append([round(ox, 1), round(top - .2, 1), round(oz, 1), 1.7, round(top - LAVA, 1), round(yaw, 1), 1.0]); C.taken.append((x, z, 2.2))
    print('  falls of lava:', len(pours)); C.info['falls'] = pours
    done = tries = 0
    while done < 110 and tries < 3000:
        tries += 1; x, z = rnd.uniform(-90, 90), rnd.uniform(-80, 78); q = rnd.uniform(1.2, 3.6)
        if natural(x, z) > -1 or not C.free(x, z, q * .7, 1.5): continue
        C.put(f'pillar{done % 3}', x, z, q, y=LAVA - .7 * q + rnd.uniform(-.3, .5)); C.taken.append((x, z, q * .7)); done += 1
    C.prop('rock', ISLE['rock'](5, '#8E6AA8', '#B090C8'), tris=(420, 150, 60)); spots(C, 'rock', 90, 2.5, 26, (.6, 1.5), .5, ok=lambda x, z, h, e: S_(0, .4, h))
    watchers(C, [(K_[1] + 4, 1, 6), (K_[4], 1, 5), (K_[20], -1, 6)])
    C.prop('floatrock', W.rock_pillar(9), tris=(900, 300, 90), thin=0, grounded=False, move='hover')
    for i in range(26):
        x, z, y, q = rnd.uniform(-85, 85), rnd.uniform(-75, 70), rnd.uniform(9, 20), rnd.uniform(.8, 2.0)
        if np.hypot(T.p[:, 0] - x, T.p[:, 2] - z).min() > 9: C.put('floatrock', x, z, q, y=y)
    # towers of toy blocks that float beside the high road, little flags and lamps on its walls
    for i in range(3): C.prop(f'blocks{i}', W.blocktower(2 + i % 2, i + 7), tris=(1400, 500, 180), thin=0, grounded=False, move='hover', lit=.45)
    for j, q in enumerate(np.arange(8, T.L, 17.0)):
        k = T.i(q); d = (1, -1)[j % 2]
        if not up[k]: continue
        p, _ = T.pose(q, d * (float(T.hw[k]) + 4.5 + 2.5 * (j % 3)))
        if C.free(p[0], p[2], 1.6, 2.5): C.put(f'blocks{j % 3}', p[0], p[2], rnd.uniform(.9, 1.4), y=p[1] - rnd.uniform(1.5, 3.5)); C.lamp(p[0], p[1] + 2.5, p[2], 120, ('#FF9A60', '#B08AFF', '#60C8FF')[j % 3], reach=10)
    lp = W.lantern_post()
    for j, q in enumerate(np.arange(5, T.L, 9.0)):
        k = T.i(q); d = (1, -1)[j % 2]
        if up[k]: p, F_ = T.pose(q, d * (float(T.hw[k]) + .35)); C.solid(lp, p[0], p[2], 1.15, R=F_, y=p[1] - .9); C.lamp(p[0], p[1] + 1.8, p[2], 90, '#FFC070', reach=8)
    # the dragons of the castle
    C.prop('dragonet', W.dragon(), tris=(2400, 800, 280), thin=0, grounded=False); C.prop('dragonet2', W.dragon('#B07CFF', '#FFD6EC', '#2EA0F2'), tris=(2000, 700, 240), thin=0, grounded=False)
    C.ride('dragonet', [(KX + 13, 15, KZ), (KX, 17, KZ + 14), (KX - 16, 13, KZ), (KX, 18, KZ - 15)], 1, 7.0, q=2.6)
    C.ride('dragonet2', [(-20, 12, 34), (0, 14, -4), (-34, 16, -44), (-62, 12, -10), (-44, 14, 24)], 2, 6.0, q=1.6)
    C.info.update(air='embers', fires=fires, water=['#FFE24A', '#FF6A14', '#C4180A'], paint=['#6A5A86', '#8D7CAA', '#FFF0D0', '#FF4F6D'], podium=[9, -1.2, 138], tour=[view((22, 9, 45), (73, 9, 40), (12, 1, -1)), along_(T, float(T.L * .55) if not up.any() else float(np.flatnonzero(up)[len(np.flatnonzero(up)) // 3] * T.ds), 22, 5, 5.0), view((14, 25, 36), (43, 8, 9), (8, -3, -7))], laps=2,
        **marks(T, ramps=(straight(T, 10, taken=(K_[0] + 8,), high=1.6), K_[9] + 4), items=(K_[2] - 2, K_[5] + 4, K_[9] - 3, K_[13] + 2, K_[17] + 2, K_[21] + 2), pads=((K_[3] + 4, 0), (K_[7], 0), (K_[11] + 3, -1.0), (K_[18] + 2, 1.0), (K_[23], 0)))); return C
