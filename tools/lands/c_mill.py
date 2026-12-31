"""The valley of the mills (5.0), second circuit: fields of tulips in stripes, a stream, tall mills on their hills, a bridge of stone that the road goes over and later under."""
from c_kit import *
import t_props_mill as M
PTS = [(-26, 45, 1.7, 3.5), (0, 46, 1.7, 3.5), (24, 44, 1.8, 3.4), (45, 37, 2.6), (56, 22, 3.6), (51, 7, 4.8), (35, 0, 5.9), (17, -2, 6.5, 2.9), (0, -3, 6.6, 2.9), (-17, -5, 6.3, 2.9), (-35, -7, 5.2), (-53, -13, 3.8), (-61, -29, 2.7), (-51, -43, 2.1), (-32, -47, 1.8), (-15, -41, 1.5), (-5, -27, 1.2), (0, -12, 1.0), (3, 2, 1.0), (4, 15, 1.2), (-8, 26, 1.6), (-24, 24, 2.3), (-42, 19, 2.7), (-57, 22, 2.4), (-62, 34, 2.0), (-50, 44, 1.7, 3.3)]
river = lambda z: 14.5 + 3.4 * np.sin(np.asarray(z, float) / 15 + .5)
FIELDS = [(-14, 60, 24, 5.0, -2, 'tulip'), (44, 54, 13, 4.6, -24, 'tulip'), (-34, 34.5, 13, 3.6, 3, 'tulip'), (33, 21, 9, 8.5, 8, 'tulip'), (-30, -26, 13, 8, -14, 'wheat'), (38, -28, 15, 10, 12, 'lavender'), (62, -8, 8, 11, 0, 'wheat'), (-72, 8, 6, 13, 4, 'sun')]      # middle, half sizes, turn, what grows
TUL = ('#F0304A', '#FF8FC0', '#FFC21E', '#FFFFFF', '#FF6A2A', '#B45CF0', '#F0304A', '#FFE45C')
def infield(x, z, f):
    a = math.radians(f[4]); c, s = math.cos(a), math.sin(a); u, v = (x - f[0]) * c + (z - f[1]) * s, (z - f[1]) * c - (x - f[0]) * s; return u, v, np.maximum(np.abs(u) - f[2], np.abs(v) - f[3])
def make():
    T = Track(PTS); K_ = T.knots; sky = [(-1, '#DDEFF7'), (0, '#E2F0F5'), (.035, '#FFF0D4'), (.10, '#C9E7F7'), (.24, '#7DC1F0'), (.55, '#3B8FE0'), (1, '#1F66C4')]
    L = Light((62, 33, 5.3, '#FFE3B4'), ('#B9D6FF', '#F2EAD2', .95), sky, [('#FFE9A8', 18, .42), ('#FFD38A', 3.2, .16)], '#DCEBEA', 1.0); C = Course('mill', T, L, (-90, -76, 90, 80), sea=0.0, fog=(185, 1.6), seed=8); rnd = C.rnd
    hill = lambda x, z, a, b, r, h: h * np.exp(-(((x - a) ** 2 + (z - b) ** 2) / r ** 2) ** 1.25)
    edge = lambda x, z: 1 - ((np.abs(x) / 82) ** 3.2 + (np.abs(z - 2) / 70) ** 3.2) ** (1 / 3.2) + .05 * (noise(x, z, 1 / 20, 1) - .5)      # 0 at the coast
    def natural(x, z):
        c = edge(x, z) * 74; h = 1.35 + (noise(x, z, 1 / 26, 2) - .4) * 1.5 + (noise(x, z, 1 / 9, 3) - .5) * .3
        h = h + hill(x, z, 40, 3, 19, 4.6) + hill(x, z, -38, -9, 18, 4.0) + hill(x, z, 34, -50, 17, 6.0) + hill(x, z, -74, -6, 13, 3.2) + hill(x, z, 66, 40, 15, 4.2) + hill(x, z, -6, -62, 18, 4.4) + hill(x, z, -72, 52, 13, 3.0)
        for f in FIELDS: _, _, d = infield(x, z, f); w = S_(3, -1, d); h = h * (1 - .75 * w) + (h.mean() * 0 + (1.9 if f[1] > 15 and abs(f[0]) < 50 else 2.6)) * .75 * w
        r = np.abs(x - river(z)); h = h * S_(1.4, 8.5, r) + (-1.45) * (1 - S_(1.4, 8.5, r)); return h * S_(-.5, 5, c) + (-3.8) * (1 - S_(-.5, 5, c))
    C.natural = natural
    def colour(x, z, h, slope, e, f):
        a, b, d = noise(x, z, 1 / 17, 5), noise(x, z, 1 / 5, 6), noise(x, z, 1 / 1.6, 7); fine = noise(x, z, 1 / .7, 8); mow = .5 + .5 * np.tanh(4 * np.sin((x * .8 + z * .6) * .9 + .6 * np.sin(z * .2)))
        g = mix(mix(lin('#57B848'), lin('#97D857'), .10 + .75 * a), lin('#3C9E48'), .45 * S_(.55, .88, b)); g = mix(g, lin('#B9E46A'), .30 * S_(.6, .9, d)); g = mix(g, g * 1.09, mow[..., None] if mow.ndim == 2 and g.ndim == 3 else mow) if False else g; m = np.ones(np.shape(x)); col = g
        for F in FIELDS:
            u, v, q = infield(x, z, F); w = S_(.25, -.15, q + .25 * (d - .5)); row = .5 + .5 * np.cos(v * math.tau / 1.0); soil = mix(lin('#8A5E3C'), lin('#A97B50'), d)
            if F[5] == 'tulip': i = (np.floor(v / 2.0 + 40).astype(int)) % len(TUL); c = np.array([lin(k) for k in TUL])[i]; c = mix(mix(soil, lin('#4FA544'), .5), c, .25 + .70 * S_(.15, .6, row + .3 * (fine - .5)))
            elif F[5] == 'wheat': c = mix(mix(lin('#E8BE58'), lin('#F6DA86'), b), lin('#C99A3C'), .5 * S_(.55, .1, row + .2 * (fine - .5)))
            elif F[5] == 'lavender': c = mix(mix(soil, lin('#6FA85A'), .5), mix(lin('#8E6CE0'), lin('#B394F2'), fine), S_(.2, .65, .5 + .5 * np.cos(v * math.tau / 1.5)))
            else: c = mix(lin('#5FA548'), soil, .6 * S_(.5, .1, row))
            col = mix(col, c, w); m = m * (1 - w)
        rv = np.abs(x - river(z)); col = mix(col, mix(lin('#E9D5A2'), lin('#D2B47C'), b), S_(.62, .28, h) * S_(-.9, -.1, h)); m = m * S_(.3, .7, h); col = mix(col, lin('#7FB8A0'), .8 * S_(-.02, -.6, h)); col = mix(col, lin('#2F93A8'), .75 * S_(-.8, -2.6, h))
        cliff = S_(.75, 1.3, slope + .3 * (d - .5)) * S_(12, 4, edge(x, z) * 74); lay = .5 + .5 * np.sin(h * 6 + 2 * np.sin(x * .6)); col = mix(col, mix(lin('#F2E8D6'), lin('#CDBBA0'), lay), cliff); col = mix(col, mix(lin('#D9BC86'), lin('#C4A268'), d), m * .8 * S_(.8 + .8 * b, .1, e))
        return np.clip(col * (1 + .09 * (fine - .5))[..., None], 0, 1), np.clip(m * (1 - .9 * S_(.8 + .8 * b, .1, e)) - cliff, 0, 1), np.clip(S_(.42, .12, h) * S_(-.6, -.05, h), 0, 1)
    C.colour = colour; g_ = lambda x, z: float(natural(np.array([float(x)]), np.array([float(z)]))[0])
    # the bridge of stone (the road below goes through its middle arch) and the bridge of wood over the stream
    x0 = K_[8]; up = (x0 - 19.0, x0 + 18.0); sb = T.span(*up, 0); on = T.span(up[0] - 1, up[1] + 1, 5); over = np.where((np.abs(T.p[:, 0] - river(T.p[:, 2])) < 7.2) & (T.p[:, 2] > 36))[0] * T.ds; wb = (over.min(), over.max()); wo = T.span(*wb, 0); T.on = 1 - np.maximum(on, T.span(wb[0] - .5, wb[1] + .5, 3)); T.kind = np.where(wo > 0, 1.0, 0); T.left = np.where((sb > 0) | (wo > 0), -.15, 3.4); T.right = T.left.copy()
    stonebridge(C, up[0], up[1], (x0 - 7.0, x0 + 5.4), ground=lambda x, z: min(g_(x, z), float(C.height(np.array([x]), np.array([z]))[0])) - .5); pier(C, wb[0] + .4, wb[1] - 2.6, foot=lambda x, z: min(-1.0, g_(x, z)) - .6)
    start(C, K_[0] + 7, stands=((-8, '#2263C8', 9, 4, -1, 7.9), (12, '#FFB400', 8, 4, -1, 7.7), (2, '#2F9A45', 9, 3, 1, 7.6)), flags=(-22, 16, 5.6, 1, 6.0)); bends(C, ('#EE3E42', '#2F9A45'))
    # mills on their hills, the village, a barn, straw, sheep, fences
    caps = ('#E8483F', '#2E7BD6', '#2FA05A', '#F09A1E'); look = looker(T)
    C.prop('sails', M.sails(), tris=(2400, 900, 260), thin=.05, grounded=False, move='spin'); C.prop('sails2', M.sails('#FFE9C2', '#2E7BD6'), tris=(2400, 900, 260), thin=.05, grounded=False, move='spin')
    for i, (x, z, q, yaw) in enumerate(((41, 12.5, 4.6, 28), (30, -11, 4.4, 150), (-40, 4.5, 4.8, 12), (-27, -14.5, 4.2, 200), (34, -50, 5.4, 160), (-74, -8, 4.6, 80), (66, 41, 4.8, -60), (-6, -61, 4.8, 178), (-72, 53, 4.4, 60))):
        g = float(C.height(np.array([x]), np.array([z]))[0]); C.solid(M.mill(caps[i % 4], ('#FFFFFF', '#FFF4E0', '#F4F7FF')[i % 3]), x, z, q, yaw, sink=.02, take=q * .62); d = turn(yaw) @ V3((0, .60, .50)); C.put('sails' if i % 2 else 'sails2', x + d[0] * q, z + d[2] * q, q * 1.02, yaw, y=g + q * (1 - .02) + .60 * q - q * 1.02 + .03 * q * 1.02)
    for n, x, z, q, yaw in (('cottage', -46, 9.5, 1.9, 20), ('cottage2', -53, 11.5, 2.0, 8), ('cottage3', -33, 12.0, 1.9, 170), ('cottage', -22, 15.5, 1.8, 175), ('cottage2', 62, 10, 2.0, -70), ('cottage3', 64, 18, 1.9, -95), ('cottage', -13, 9, 1.8, 120), ('cottage3', -41, -29, 1.9, 30)): C.solid(ISLE[n](), x, z, q, yaw, sink=.02, take=2.6 * q / 1.9)
    for x, z, q, yaw in ((-46, -28, 3.0, 62), (54, -20, 3.2, -40), (-66, 44.5, 2.8, 100)): C.free(x, z, 3.0) and C.solid(M.barn(), x, z, q, yaw, sink=.01, take=q * 1.25)
    C.prop('bale', M.bale(), tris=(700, 240, 80), thin=0); C.prop('fence', M.fence(), tris=(176, 60), thin=0); C.prop('sheep', MEADOW['sheep'], tris=(2600, 800, 220), thin=0)
    wheat = lambda x, z, h, e: sum((infield(x, z, F)[2] < -.8) * 1.0 for F in FIELDS if F[5] == 'wheat'); C.scatter('bale', 26, wheat, (.62, .80), 1.3, 2.4); clear = lambda x, z: np.min([infield(x, z, F)[2] for F in FIELDS], 0)
    lea = lambda lo=.7, d=.6, far=99: (lambda x, z, h, e: ((h > lo) & (clear(x, z) > d) & (e < far) & (edge(x, z) > .06)) * 1.0)
    C.scatter('sheep', 34, lambda x, z, h, e: lea(1.2, 1.5)(x, z, h, e) * S_(.55, .75, noise(x, z, 1 / 15, 31)), (.52, .72), .9, 2.2, tilt=(0, 0))
    for a, b, side in ((K_[1] + 40, K_[4] + 4, 1), (K_[10] + 6, K_[13], -1), (K_[16] - 6, K_[17] + 4, -1), (K_[20] + 4, K_[23], 1), (K_[4] + 6, K_[6] - 2, -1)): rails(C, a, b, side, M.fence(), u=1.9, every=1.9, q=.62)
    for q, u in ((K_[3] - 4, -1), (K_[14] + 4, 1), (K_[21], -1)): p, F_ = look(q, u * 5.3, u); C.solid(M.signpost(), p[0], p[2], .9, R=F_, take=.6)
    # tulips and sunflowers, row by row where the road is near
    cols = {k: i for i, k in enumerate(dict.fromkeys(TUL))}; [C.prop(f'tulip{i}', M.tulip(k, {'#FFFFFF': '#FFF3B0'}.get(k, 'white')), tris=(150, 60, 22), move='sway', stalk=True) for k, i in cols.items()]; C.prop('sunflower', M.sunflower(), tris=(420, 150, 50), move='sway', stalk=True); C.prop('lavender', MEADOW['bluebell'], tris=(260, 90, 34), move='sway')
    def rows(F, step, along, name, q, far):
        a = math.radians(F[4]); c, s = math.cos(a), math.sin(a); P = [(u + rnd.uniform(-.1, .1), v + rnd.uniform(-.05, .05)) for v in np.arange(-F[3] + step / 2, F[3], step) for u in np.arange(-F[2] + .3, F[2], along)]; u, v = np.array(P).T; x, z = F[0] + u * c - v * s, F[1] + u * s + v * c; h = C.height(x, z); uu, ff = T.near(x, z, False); e = np.abs(uu) - T.lin_(T.hw, ff); ok = (e > 1.2) & (h > .6) & (rnd.uniform(size=len(x)) < S_(far, far * .35, e)) & np.array([C.free(a_, b_, .1) for a_, b_ in zip(x, z)]); [C.put(name(v[i]), x[i], z[i], rnd.uniform(*q), y=float(h[i])) for i in np.where(ok)[0]]; return int(ok.sum())
    tot = 0
    for F in FIELDS:
        if F[5] == 'tulip': tot += rows(F, 1.0, .58, lambda v: f'tulip{cols[TUL[int(math.floor(v / 2.0 + 40)) % len(TUL)]]}', (.30, .40), 17)
        elif F[5] == 'sun': tot += rows(F, 1.6, 1.0, lambda v: 'sunflower', (.85, 1.15), 26)
        elif F[5] == 'lavender': tot += rows(F, 1.5, .8, lambda v: 'lavender', (.34, .44), 20)
    print('  in rows:', tot); C.scatter('sunflower', 60, lambda x, z, h, e: lea(1.0, .6, 7)(x, z, h, e) * S_(.6, .72, noise(x, z, 1 / 11, 44)), (.7, 1.0), .35, 1.4)
    # trees, bushes, stones, reeds, flowers, grass
    C.prop('roundtree', MEADOW['roundtree'], tris=(2000, 640, 190), move='tree', thin=0); C.prop('pine', ISLE['pine'], tris=(1500, 480, 150), move='tree', thin=0); C.prop('bush', ISLE['bush'], tris=(800, 270, 90), thin=0); C.prop('berry', ISLE['berry'], tris=(1000, 340, 110), thin=0); C.prop('rock', ISLE['rock'], tris=(460, 160, 60), thin=0); C.prop('reeds', ISLE['reeds'], tris=(420, 150, 50), move='sway')
    C.scatter('roundtree', 105, lambda x, z, h, e: lea(1.0, 1.6)(x, z, h, e) * (.10 + .9 * S_(.48, .72, noise(x, z, 1 / 17, 9))), (1.6, 2.7), .62, 1.9); C.scatter('pine', 34, lambda x, z, h, e: (h > 4.2) * lea()(x, z, h, e), (1.5, 2.4), .55, 1.8); C.scatter(['bush', 'berry'], 170, lea(.8, .5), (.45, .9), .8, .9); C.scatter('rock', 70, lambda x, z, h, e: ((np.abs(x - river(z)) < 7) | (edge(x, z) < .10)) * (h > -.7) * 1.0, (.3, .8), .9, 1.2)
    bank = lambda x, z, h, e: ((h > .05) & (h < .75) & (np.abs(x - river(z)) < 9)) * 1.0; C.scatter('reeds', 90, bank, (.55, .95), .45, 1.0); flowers(C, lea(.9, .3, 10), lea(.8, .2, 3.2), n=170, m=80, kinds=('daisy', 'poppy', 'buttercup', 'bluebell')); grass(C, lea(.8, .2, 9), lambda x, z, h, e: lea(.8, .1, 3.4)(x, z, h, e) * (e > .45), 850, 1300)
    balloons(C, ((-14, 18, 10, 3.4), (30, 22, -30, 3.8), (-54, 20, 2, 3.6), (56, 17, 32, 3.2), (-24, 25, -66, 4.0), (70, 23, -26, 4.0)), n=16)
    # what moves: a tractor with its hay round the tulips, a plane with its banner, butterflies, toys beside the road
    C.prop('tractor', Z.everybody()['tractor'](), tris=(1700, 620, 240), thin=0); C.prop('trailer', Z.trailer(), tris=(900, 380, 150), thin=0); F0 = [(21.4, 9.4), (33, 6.6), (45.4, 8.4), (47.2, 18), (44.6, 30.6), (33, 33.0), (20.4, 29.6), (19.4, 19)]; W_ = [(x, float(C.height(np.array([x]), np.array([z]))[0]) + .02, z) for x, z in F0]; weed(C, W_, 1.5); C.ride('tractor', W_, 1, 1.9, q=.95); C.ride('trailer', W_, 1, 1.9, q=.80, at=-2.15)
    flight(C, [(58, 19, -8), (36, 20, 34), (-8, 18.5, 46), (-54, 19, 30), (-66, 20, -12), (-40, 19.5, -52), (8, 19, -58), (46, 20, -46)], '#2EA0F2', '#FFF3D9', edge='#FFC928'); butterflies(C, 60)
    bunting(C, (K_[0] - 14, K_[0] + 21, K_[2] - 6, K_[11] + 8, K_[21] + 4)); watchers(C, ((K_[3] + 4, 1, 5), (K_[5], -1, 5), (K_[10] + 2, 1, 5), (K_[14], -1, 5), (K_[17], 1, 4), (K_[19] + 4, 1, 5), (K_[22], -1, 5), (K_[24], 1, 5)))
    C.info.update(air='petals', ramps=[[round(K_[12] + 6, 1), 4.6, 1.15, 2.2, 0], [round(K_[23] - 4, 1), 4.4, 1.05, 1.5, 1.2]], items=[round(q, 1) for q in (K_[2] + 12, K_[6] - 3, K_[11] + 2, K_[15] + 6, K_[20] + 9)], pads=[[round(K_[4] + 6, 1), -1.1], [round(K_[7] - 3, 1), 0], [round(K_[13] + 8, 1), 1.2], [round(K_[17] + 6, 1), 0], [round(K_[24] + 5, 1), 1.2]], laps=3, podium=[9, -1.2, 138], tour=[[37, 13, 31, 12, 2, 11, -4, -1, -1.5], [-42, 13, -32, -17, 2, -12, 3, -1.2, 3.5]]); return C
