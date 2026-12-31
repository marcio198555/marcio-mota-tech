"""Island (5.0): the home of all toys, seen from every side. A village with a round stage in the middle, a road around it, a railway along the
shore that goes through the hill, a pond with a bridge, a forest, a beach with a jetty, a lighthouse. The sea, the toys and what moves are
drawn by the game (game/src/island3d.ts); this file also gives it a map: height of the ground, light, and where one can walk."""
from land import *
from t_props_meadow import PROPS as MEADOW
from t_props_sea import PROPS as SEA
from t_props_island import PROPS as ISLE
import t_foliage as G, t_props_home as HOME
LEVEL = -.42                                           # the sea, below the ground of the village
HILL, TOP, RHO = np.array([-4.25, 5.35]), 2.45, (1.12, 3.45)
VILLAGE, POND, POND_LEVEL = np.array([.65, -.55]), np.array([-5.25, -1.55]), -.13
LIGHT = np.array([8.75, 6.35])
wrap = lambda a: (np.asarray(a) + np.pi) % (2 * np.pi) - np.pi
def coast(a): return 10.35 + .55 * np.sin(2 * a + .5) + .42 * np.sin(3 * a - 1.2) + .24 * np.sin(5 * a + 2.2) - 1.75 * np.exp(-(wrap(a - 2.52) / .36) ** 2) + 1.9 * np.exp(-(wrap(a - .945) / .22) ** 2) + .55 * np.exp(-(wrap(a + .67) / .4) ** 2)
def pond(a): return 1.36 + .17 * np.sin(2 * a + .8) + .08 * np.sin(3 * a)
def ring(a): return 7.75 + .42 * np.sin(2 * a + .5) - .95 * np.exp(-(wrap(a - 2.52) / .55) ** 2)
def circle(f, n): a = np.linspace(-np.pi, np.pi, n + 1); return np.stack([f(a) * np.sin(a), f(a) * np.cos(a)], 1)
RAILS = circle(ring, 180); RHO_R = np.hypot(*(RAILS - HILL).T); HOLE = 2.20
inside = np.where(RHO_R[:-1] < HOLE)[0]; OPEN = np.vstack([RAILS[inside[-1] + 1:-1], RAILS[:inside[0] + 1]])      # the track outside the tunnel, from one mouth to the other
ROAD = np.stack([VILLAGE[0] + 3.75 * np.sin(np.linspace(0, 2 * np.pi, 49)), VILLAGE[1] + 3.35 * np.cos(np.linspace(0, 2 * np.pi, 49))], 1)
def inv(t): lo, hi = RHO[0], RHO[1]; g = np.linspace(lo, hi, 400); return np.interp(-np.asarray(t), -(1 - step(lo, hi, g)), g)
T_ = np.linspace(.03, 1, 60); TH = math.radians(142) + math.radians(330) * T_ ** .8; CLIMB = HILL + inv(T_)[:, None] * np.stack([np.sin(TH), np.cos(TH)], 1)
PATHS = [smooth_line(p, 10) for p in ([(.9, -3.9), (1.7, -5.6), (3.0, -7.3), (3.55, -8.6)], [(4.2, .6), (5.6, 2.2), (6.7, 4.2), (8.1, 5.9)], [(-1.9, 1.7), (-2.0, 2.4), (-2.1, 2.9)], [(-3.1, -.9), (-3.5, -1.3), (-3.75, -1.6)])]
JETTY = (np.array([3.75, -9.1]), 158)
HOMES = dict(castle=(*HILL, 1.12), house=(1.45, 4.95, .90), tree=(2.63, -2.53, .62), palm=(8.25, -1.75, .95), cactus=(8.75, .05, .50), sunflower=(-4.95, -3.55, .60), rose=(-5.65, -3.95, .46), tulip=(-4.35, -3.75, .46), clover=(-5.05, -4.3, .40), mushroom=(6.25, 1.75, .46), leaf=(5.05, 5.25, .42), pumpkin=(-1.55, -5.15, .46), rocket=(-8.55, -1.05, .80), snowman=(3.05, 6.55, .55))
def ground(x, d):
    x, d = np.asarray(x, float), np.asarray(d, float); r, a = np.hypot(x, d), np.arctan2(x, d); s = coast(a) - r
    h = LEVEL * (1 - step(-.35, 2.5, s)) - 1.15 * (1 - np.exp(np.minimum(s, 0) / 1.9)); inn = step(1.8, 3.6, s)
    h = h + inn * (.055 * np.sin(x * .9 + .5) * np.sin(d * .8 + 1.2) + .045 * np.sin(d * 1.3 + x * .5))
    q = np.hypot(x - HILL[0], d - HILL[1]); th = np.arctan2(x - HILL[0], d - HILL[1]); up = 1 - step(RHO[0], RHO[1], q * (1 + .035 * np.sin(3 * th + 1))); shore = step(.05, .9, s); h = h + TOP * up * shore
    k2 = np.exp(-(((x - 5.9) / 1.9) ** 2 + ((d - 3.4) / 1.7) ** 2)); h = h + .62 * k2 * shore                      # the soft hill of the forest
    k3 = 1 - step(.55, 2.3, np.hypot(x - LIGHT[0], d - LIGHT[1])); h = h + k3 * np.maximum(.50 - h, 0) * step(-.15, .8, s)  # the rocks of the lighthouse
    # flat places
    w, t = beside(x, d, CLIMB); on = (1 - step(.24, .46, w)); h = h + on * (TOP * np.interp(t, np.linspace(0, 1, 60), T_) - h) * (up > .015)
    v = np.hypot(x - VILLAGE[0], d - VILLAGE[1]); flat_ = 1 - step(4.2, 5.0, np.hypot((x - VILLAGE[0]) / 1.06, d - VILLAGE[1])); h = h * (1 - flat_ * (1 - np.clip(up * 6, 0, 1)))
    wr, _ = beside(x, d, OPEN); cut_ = (1 - step(.46, .86, wr)) * step(HOLE - .06, HOLE + .04, q); h = h + cut_ * (.03 - h)
    pr, pa = np.hypot(x - POND[0], d - POND[1]), np.arctan2(x - POND[0], d - POND[1]); ps = pr - pond(pa); near = 1 - step(.25, 1.1, ps); h = h * (1 - near) + near * .0; h = h - (.62 * (1 - step(-1.0, .22, ps)))
    # colours
    m = .5 + .5 * np.sin(x * 1.1 + .8 * np.sin(d * .9)) * np.sin(d * .8 + 1); fine = .5 + .5 * np.sin(x * 5.1 + 2 * np.sin(d * 3.3)) * np.sin(d * 4.7 + 1.7 * np.sin(x * 2.9))
    grass = mix(lin('#3DA94C'), lin('#96DB55'), .26 + .42 * m + .16 * fine); grass = mix(grass, lin('#B9E36A'), .5 * up * step(.75, 1, up)); sand = mix(lin('#F7DFAE'), lin('#EBCB92'), .5 * fine)
    c = mix(sand, grass, step(1.15, 1.75, s + .22 * np.sin(a * 13 + 1) + .12 * np.sin(a * 29))); c = mix(c, lin('#CDA873'), .75 * (1 - step(-.28, .14, s))); c = mix(c, lin('#5FC9BE'), .72 * (1 - step(-3.2, -.1, s)))
    e = .02; slope = np.hypot(np.gradient(h, axis=0) if False else 0, 0); rocky = step(.16, .5, up) * (1 - step(.93, .995, up)) * step(.0, .35, np.sin(th * 5 + 1.3 * np.sin(q * 5)) * .5 + .62 - .75 * step(1.0, 3.0, s))
    rock = mix(lin('#B7A894'), lin('#8F8174'), .5 + .5 * np.sin(h * 9 + 2 * np.sin(x * 2.3) + 1.6 * np.sin(d * 2.7))); c = mix(c, rock, .92 * rocky); c = mix(c, rock, step(.35, .7, k3 + .12 * np.sin(x * 7) * np.sin(d * 6)))
    c = mix(c, rock, step(.18, .5, cut_ * step(.5, .8, wr / .8) * (up > .12)))
    c = mix(c, lin('#CDB79A'), (1 - step(.40, .56, wr)) * step(HOLE - .1, HOLE, q) * .95)                           # gravel under the rails
    rd, _ = beside(x, d, ROAD); c = mix(c, mix(lin('#F3D9A6'), lin('#E2BE84'), .6 * fine), 1 - step(.42, .52, rd)); c = mix(c, lin('#FFF1D0'), .55 * (1 - step(.03, .06, np.abs(rd - .47))))
    for P in PATHS: w2, _ = beside(x, d, P); c = mix(c, mix(lin('#F3D9A6'), lin('#E2BE84'), .6 * fine), (1 - step(.20, .32, w2)) * step(.4, .9, s))
    c = mix(c, mix(lin('#F3D9A6'), lin('#DDB67C'), .6 * fine), (1 - step(.20, .31, w)) * (up > .015))
    tile = step(.0, .16, np.abs(np.sin(v * 7.2))) * step(.0, .14, np.abs(np.sin(np.arctan2(x - VILLAGE[0], d - VILLAGE[1]) * (3 + 3 * np.floor(v * 7.2 / np.pi + .001))))); plaza = 1 - step(2.18, 2.30, v); c = mix(c, mix(lin('#E3B08E'), mix(lin('#FFE6C4'), lin('#FFC9A8'), .5 + .5 * np.sin(np.floor(v * 7.2 / np.pi) * 2.1)), .35 + .65 * tile), plaza)
    c = mix(c, mix(lin('#E9D3A2'), lin('#6FBFA0'), step(-.2, -.9, ps) if False else 1 - step(-.9, -.1, ps)), 1 - step(.06, .20, ps)); return h, c
def make():
    sky = [(-1, '#D6F1EC'), (0, '#D6F1EC'), (.045, '#F6F5DE'), (.10, '#DCF4EA'), (.24, '#93DDF1'), (.5, '#4DB4EE'), (1, '#2C8FDC')]; dark = [(-1, '#4F78AE'), (0, '#4F78AE'), (.04, '#C7A6B8'), (.09, '#8FA3C9'), (.2, '#3F6DB2'), (.42, '#213F86'), (1, '#111B4C')]
    day = Light((-52, 40, 5.0, '#FFDDA6'), ('#B4DCFF', '#EAF0E6', .86), sky, [('#FFF3C0', 26, .20)], '#D6F1EC', .0); night = Light((-150, 40, 2.3, '#C4DCFF'), ('#6C9CFF', '#5A80C8', .74), dark, [('#8FD0FF', 20, .26)], '#4F78AE', 1.7)
    L = Land('island', day, night, (11, 5.6), seed=7, fog=(74, 1.7), reach=17.2, wide=181); L.ground = ground; r = L.rnd; L.budget = 46000; L.whole = True; blocks = []
    def block(x, d, q): blocks.append((x, d, q))
    face_ = lambda x, d, tx, td: math.degrees(math.atan2(tx - x, -(td - d)))
    for n, t in (('rock', 300), ('rock2', 300), ('lamp', 520), ('rail', 120), ('garland', 1500), ('bench', 420), ('fence', 300), ('lily', 200), ('buoy', 260)): L.prop(n, ISLE[n], tris=(t,), thin=0)
    for n in ('lighthouse', 'portal', 'bridge', 'jetty', 'drum', 'plaza', 'parasol', 'towel', 'sandcastle', 'sign'): L.prop(n, ISLE[n], tris=({'lighthouse': 2200, 'portal': 900, 'bridge': 1500, 'jetty': 1500, 'drum': 1500, 'plaza': 5200, 'sandcastle': 1400}.get(n, 500),), thin=0)
    from circuit import lamp_m, plain
    boxes = {}
    for i, n in enumerate(('cottage', 'cottage2', 'cottage3')): t = HOME.home(**HOME.LOOKS[n], seed=i, glow=True); m = plain(t); boxes[n] = t.green; L.prop(n, dict(m, m=lamp_m(m['m'])), tris=(99999,), thin=0)
    # plants of real leaves; which of them stands somewhere is told by the place, so that the map of the island stays what it was
    FIRS, OAKS, PALMS, BUSHES = ('fir', 'fir2', 'fir3'), ('oak', 'oak2', 'oak3', 'cherry', 'oak', 'oak2'), ('palm', 'palm2', 'palm3'), ('bush', 'rosebush', 'bush2', 'snowbush', 'bush')
    which = lambda names, x, d: names[int(abs(math.sin(x * 12.9898 + d * 78.233) * 43758.5453)) % len(names)]
    for n, f in dict(fir=G.fir(1, rows=12, egg=.80, hang=.92), fir2=G.fir(2, slim=.90, rows=13, egg=.86, hang=.95), fir3=G.fir(5, '#1C4232', '#86A850', rows=12, slim=1.06, egg=.76, hang=.90), oak=G.oak(1), oak2=G.oak(4, '#35602E', '#B2C24E', wide=1.10, high=.92), oak3=G.oak(7, '#28522E', '#8FAE46', wide=.94, high=1.06), cherry=G.cherry(1), palm=G.palm(1), palm2=G.palm(4, '#2A6A40', '#B0CC50', lean=.36), palm3=G.palm(7, '#27643A', '#98BE4A', lean=.14, n=19),
                     bush=G.bush(1), bush2=G.bush(4, '#335F2C', '#B0BE4C'), rosebush=G.bush(2, bloom='#FF86B4'), snowbush=G.bush(6, bloom='#FFF4F6'), berry=G.bush(3, berry='#E2362F')).items(): L.plant(n, f, move='tree')
    L.plant('fern', G.fernery(1), move='sway', see=(.16, .06)); L.plant('reeds', G.clump('grass3', ('#7FA044', '#93AE50'), 5, 2.0, 1.35, .30, tails=4), move='sway', see=(.12, .05)); L.plant('vines', G.vines(1), move='sway'); L.plant('tulips', G.clump('tulip', ('#F0506E', '#FFC428', '#F58AC0'), 5, 1.9, 1.2, .5), move='sway', see=(.12, .05))
    L.prop('farisle', ISLE['farisle'], tris=(420,), thin=0, grounded=False); L.prop('farisle2', ISLE['farisle2'], tris=(420,), thin=0, grounded=False)
    # houses
    houses = []
    for n, x, d, q in (('cottage', -1.15, 4.35, .92), ('cottage2', 3.85, 3.95, .98), ('cottage3', 5.75, -1.25, .92), ('cottage', -2.95, -4.75, .90)):
        y = face_(x, d, *(VILLAGE + (np.array([x, d]) - VILLAGE) * .2)); L.solid(n, x, d, q, y); houses.append((n, x, d, q, y)); block(x, d, q * .82); a = math.radians(y); f = np.array([math.sin(a), -math.cos(a)]); g = float(L.height(x, d)) - 1
        L.lamp(x + f[0] * q * .75, g + q * .5, d + f[1] * q * .75, 5.5, '#FFB45E', .1); L.halo(x + f[0] * q * .52, g + q * .55, d + f[1] * q * .52, q * 1.25, '#FFB44E', .34)
    for x, d, q in list(HOMES.values())[1:]: block(x, d, q * .62)
    # village: stage, lights, lamps, benches
    vx, vd = VILLAGE; L.solid('plaza', vx, vd, 2.26, sink=-.004); L.solid('drum', vx, vd, .90, y=-.99, sink=0); block(vx, vd, .98)
    for i in range(6): a = math.radians(30 + 60 * i); R = 2.02 * math.cos(math.radians(30)); L.put('garland', vx + R * math.sin(a), vd + R * math.cos(a), 1.0, 180 - math.degrees(a), check=False, lod=0, sink=.02); b = a + math.radians(30); block(vx + 2.02 * math.sin(b), vd + 2.02 * math.cos(b), .09); L.halo(vx + R * math.sin(a), -.80, vd + R * math.cos(a), 1.0, '#FFC58A', .22)
    for i in range(6): a = math.radians(60 * i); L.lamp(vx + 1.6 * math.sin(a), .05, vd + 1.6 * math.cos(a), 6.5, '#FFC27A', .12)
    for a, u in ((25, 4.35), (74, 4.45), (128, 4.5), (196, 4.1), (248, 4.35), (322, 4.2)):
        a = math.radians(a); x, d = vx + u * 1.04 * math.sin(a), vd + u * .93 * math.cos(a); L.put('lamp', x, d, .78, 0, check=False, lod=0); block(x, d, .13); L.lamp(x, .22, d, 9, '#FFC87E', .08); L.halo(x, .33, d, .62, '#FFC878', .62)
    for x, d in ((3.55, -8.0), (7.55, 5.35), (-3.9, -.55)): L.put('lamp', x, d, .72, 0, check=False, lod=0); block(x, d, .13); y = float(L.height(x, d)) - 1; L.lamp(x, y + 1.16, d, 8, '#FFC87E', .08); L.halo(x, y + 1.25, d, .58, '#FFC878', .60)
    for x, d in ((vx - 2.75, vd - .2), (vx + 2.72, vd + .3), (-4.55, 1.15)): L.put('bench', x, d, .62, face_(x, d, vx, vd), check=False, lod=0); block(x, d, .36)
    # railway
    n = 0; P = OPEN; seg = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; q = .43; want = np.arange(q, seg[-1] - q * .4, q * 2.0)
    for u in want:
        x, d = np.interp(u, seg, P[:, 0]), np.interp(u, seg, P[:, 1]); e = .25; tx, td = np.interp(u + e, seg, P[:, 0]) - np.interp(u - e, seg, P[:, 0]), np.interp(u + e, seg, P[:, 1]) - np.interp(u - e, seg, P[:, 1]); L.put('rail', x, d, q, math.degrees(math.atan2(tx, -td)), y=-.97, check=False, lod=0, sink=0)
    for p, o in ((P[0], P[2]), (P[-1], P[-3])): t = (o - p) / np.linalg.norm(o - p); L.solid('portal', p[0] - t[0] * .02, p[1] - t[1] * .02, .98, math.degrees(math.atan2(t[0], -t[1])), y=-.98, sink=0)
    # hill: nothing on its top (the castle of the toys will stand there); lighthouse
    L.solid('lighthouse', *LIGHT, 1.85, 200, sink=.05); block(*LIGHT, .72); ly = float(L.height(*LIGHT)) - 1; L.halo(LIGHT[0], ly + 1.85 * 1.44, LIGHT[1], 2.4, '#FFE9A8', .75)
    # pond: bridge, lilies, reeds
    bx, bd = POND + (0, .05); L.solid('bridge', bx, bd, 1.42, 28, y=-1.03, sink=0)
    for x, d, q in ((-.55, -.72, .34), (.62, .55, .30), (.15, -.98, .26), (-.70, .75, .28), (.95, -.35, .24)): L.put('lily', POND[0] + x, POND[1] + d, q, y=-1 + POND_LEVEL + .005, check=False, lod=0, sink=0)
    for a in (-2.6, -2.35, -2.0, -.35, -.05, .25, 1.2, 2.55): u = pond(a) + .02; x, d = POND + u * np.array([math.sin(a), math.cos(a)]); L.put('reeds', x, d, r.uniform(.30, .44), check=False, lod=0); block(x, d, .14)
    for a, q in ((-1.35, .30), (.75, .26), (1.75, .34), (3.0, .28), (-2.9, .22)): u = pond(a) + .16; x, d = POND + u * np.array([math.sin(a), math.cos(a)]); L.put('rock' if q > .27 else 'rock2', x, d, q, check=False, lod=0); block(x, d, q * .6)
    # beach
    a = math.radians(JETTY[1]); L.solid('jetty', *JETTY[0], 1.30, 180 - JETTY[1], y=-1.30, sink=0)
    for x, d, q in ((5.55, -6.05, 1.12), (6.35, -5.35, .95), (1.75, -8.15, 1.05), (7.75, -2.95, 1.05), (-9.0, .9, 1.05), (-8.6, 1.75, .85), (.35, -9.0, .85), (8.35, 1.1, .9)): L.put(which(PALMS, x, d), x, d, q, check=False, lod=0); block(x, d, .22)
    for x, d, y in ((5.0, -7.05, 20), (6.75, -4.25, -30)): L.solid('parasol', x, d, .62, y); block(x, d, .12); L.solid('towel', x + .52, d - .12, .50, y - 25, sink=0)
    L.solid('sandcastle', 4.35, -7.75, .44, 15); block(4.35, -7.75, .42); L.solid('sign', 1.35, -4.15, .58, 60); block(1.35, -4.15, .1)
    # trees
    def clear(x, d, q): s = coast(math.atan2(x, d)) - math.hypot(x, d); hq = math.hypot(x - HILL[0], d - HILL[1]); return s > 1.45 + q * .2 and beside(x, d, RAILS)[0] > .62 + q and beside(x, d, ROAD)[0] > .55 + q and all(beside(x, d, P)[0] > .34 + q for P in PATHS) and np.hypot(x - vx, d - vd) > 2.5 + q and (hq > 3.5 + q or (hq > 1.5 and beside(x, d, CLIMB)[0] > .36 + q)) and np.hypot(x - POND[0], d - POND[1]) > 1.85 + q and all(math.hypot(x - a, d - b) > w + q for a, b, w in blocks)
    def grow(names, n, box_, size, tries=900, w=.42, near=None):
        got = 0
        for _ in range(tries):
            if got >= n: break
            x, d = r.uniform(box_[0], box_[1]), r.uniform(box_[2], box_[3]); q = r.uniform(*size)
            if near and not near(x, d): continue
            if clear(x, d, w * q) and names[0] != 'bush' and math.hypot(x - LIGHT[0], d - LIGHT[1]) < 2.2: r.randint(len(names)), r.uniform(), r.uniform(), r.uniform(); got += 1; continue      # (nothing hides the lighthouse; the dice fall as if a tree stood there)
            if clear(x, d, w * q): n_ = names[r.randint(len(names))]; L.put(which(dict(pine=FIRS, roundtree=OAKS, bush=BUSHES).get(n_, (n_,)), x, d), x, d, q, check=False, lod=0, tint=r.uniform(-.08, .08)); block(x, d, w * q); got += 1
        return got
    print('trees', grow(('pine', 'pine', 'pine', 'roundtree'), 30, (3.6, 9.4, .6, 7.6), (.72, 1.15)), grow(('pine', 'roundtree'), 9, (-3.2, 3.6, 5.8, 9.4), (.70, 1.05)), grow(('roundtree', 'roundtree', 'pine'), 9, (-9.6, -4.4, -7.2, -3.2), (.72, 1.0)), grow(('roundtree',), 5, (-9, -5.2, .8, 3.4), (.62, .9)), grow(('roundtree',), 5, (-2.5, 2.8, -7.8, -4.6), (.62, .85)), 'bushes', grow(('bush', 'bush', 'berry'), 26, (-9, 9, -8, 9), (.30, .52), w=.62))
    print('rocks', grow(('rock', 'rock2'), 9, (-9, 9, -8, 9), (.20, .36), w=.6))
    for i in range(16):
        a = r.uniform(-math.pi, math.pi); u = coast(a) + r.uniform(-.5, .55); x, d = u * math.sin(a), u * math.cos(a)
        if np.hypot(x - JETTY[0][0], d - JETTY[0][1]) > 2.4 and not 2.0 < a < 3.0: L.put('rock' if i % 2 else 'rock2', x, d, r.uniform(.18, .42), check=False, lod=0)
    for a in np.linspace(0, 2 * np.pi, 9)[:-1]: x, d = LIGHT + (r.uniform(.95, 1.5)) * np.array([math.sin(a), math.cos(a)]); L.put('rock', x, d, r.uniform(.30, .55), check=False, lod=0)
    # fence of the pasture
    F = [(-7.35, -4.55), (-6.75, -5.35), (-6.0, -6.05)]
    for (x0, d0), (x1, d1) in zip(F, F[1:]): L.put('fence', (x0 + x1) / 2, (d0 + d1) / 2, .54, math.degrees(math.atan2(-(d1 - d0), x1 - x0)) if False else -math.degrees(math.atan2(-(d1 - d0), x1 - x0)), check=False, lod=0); block((x0 + x1) / 2, (d0 + d1) / 2, .3)
    # grass and flowers: thick beside the ways, high at the trees and at the pond, none where one walks or lives
    HARD = [(x, d, q * .74) for x, d, q in ((-1.15, 4.35, .92), (3.85, 3.95, .98), (5.75, -1.25, .92), (-2.95, -4.75, .90))] + [(x, d, q * .50) for x, d, q in HOMES.values()]; TREES = [(k['p'][0], -k['p'][2], k['q']) for k in L.copies if k['name'] in FIRS + OAKS]
    def lawn(x, d):
        _, c = ground(x, d); green = step(.12, .28, c[..., 1] - np.maximum(c[..., 0], c[..., 2])); hq = np.hypot(x - HILL[0], d - HILL[1]); wild = .5 + .5 * np.sin(x * 1.7 + 1.3 * np.sin(d * 1.1)) * np.sin(d * 1.9 + .7 + np.sin(x * 1.4)); near = np.zeros(np.shape(x))
        for a_, b_, q in HARD: green = green * step(q * .92, q * 1.10, np.hypot(x - a_, d - b_))
        for a_, b_, q in TREES: near = np.maximum(near, 1 - step(.25 * q, .95 * q, np.hypot(x - a_, d - b_)))
        wet = 1 - step(.15, .9, np.hypot(x - POND[0], d - POND[1]) - pond(np.arctan2(x - POND[0], d - POND[1]))); shore = coast(np.arctan2(x, d)) - np.hypot(x, d); dry = 1 - step(1.7, 3.0, shore)
        much = green * np.clip(.62 + .5 * wild + .3 * wet - .35 * dry, 0, 1); tall = np.clip(.16 + .55 * wild ** 2 + .35 * near + .5 * wet - .2 * (hq < 1.3), 0, 1); bloom = np.clip(.05 + .55 * step(.52, .86, .5 + .5 * np.sin(x * 1.05 + 2.2) * np.sin(d * 1.25 + .4 + .6 * np.sin(x * .7))) - .3 * near, 0, .6)
        return much, tall, bloom, .5 + .5 * np.sin(x * .83 + 1.7 * np.sin(d * .61 + .8)) * np.cos(d * .74 - .4)
    L.grass((-10.4, -10.4, 10.4, 10.4), lawn, many=190, size=.150, side=2, reach=17, flowers=(('daisy', '#FFFFFF'), ('butter', '#FFD428'), ('clover', '#F29AC8'), ('corn', '#5B86F2'), ('poppy', '#F0403C'), ('bell', '#8C9AF6'), ('daisy', '#FFC8DC')))
    # small green things that stand in nobody's way: ferns under the trees, flowers at the houses, vines over the tunnel (dice of their own: the map stays what it was)
    e = np.random.RandomState(23); put_ = lambda n, x, d, q, **k: L.put(n, x, d, q, k.pop('yaw', e.uniform(0, 360)), check=False, lod=0, phase=e.uniform(), tint=e.uniform(-.07, .07), **k)
    for a_, b_, q in TREES:
        for _ in range(2):
            z, u = e.uniform(0, 6.28), q * e.uniform(.30, .62); x, d = a_ + u * math.cos(z), b_ + u * math.sin(z)
            if clear(x, d, .06): put_('fern', x, d, e.uniform(.13, .22))
    for n, x, d, q, y_ in houses:
        R = turn(y_); g = float(L.height(x, d)) - 1
        for j, (_, p) in enumerate(boxes[n]): o = R @ p * q; put_(('rosebush', 'snowbush', 'bush')[j % 3], x + o[0], d - o[2], .066 * q, y=g + q + o[1] - .03 * q)
        for u, v in ((-.72, .30), (.74, -.10), (-.70, -.42), (.66, .44), (.34, .80), (-.36, .80)): o = R @ np.array((u, 0, v)) * q; X_, D_ = x + o[0], d - o[2]; clear(X_, D_, .02) and put_(('rosebush', 'tulips', 'bush', 'snowbush', 'tulips', 'bush2')[e.randint(6)], X_, D_, e.uniform(.15, .24))
    # far away: islands in the haze, clouds; buoys
    for az, u, q, n in ((-34, 62, 9, 0), (22, 74, 13, 1), (71, 58, 7, 0), (118, 70, 12, 1), (163, 60, 8, 0), (-152, 72, 12, 1), (-101, 64, 9, 0), (-64, 78, 13, 1)): a = math.radians(az); L.solid('farisle2' if n else 'farisle', u * math.sin(a), u * math.cos(a), q, az * 3, y=-1.42, sink=0)
    for x, d in ((6.9, -10.6), (-1.6, -12.1), (-12.3, 3.2)): L.put('buoy', x, d, .42, y=-1.56, check=False, lod=0)
    for i in range(30): a, u = r.uniform(-math.pi, math.pi), 8.4 * math.sqrt(r.uniform()); x, d = u * math.sin(a), u * math.cos(a); L.halo(x, float(L.height(x, d)) - 1 + r.uniform(.25, 1.1), d, r.uniform(.08, .13), '#F7F08A', 1.4, wander=.35, twinkle=.6)
    solid = [k for k in L.copies if k['name'] in ('rock', 'rock2', 'bench', 'fence', 'lamp', 'rail')]; L.copies = [k for k in L.copies if not any(k is q for q in solid)]; L.solids += [(k['name'], 0, k['p'], k['q'], k['yaw'], k['tilt']) for k in solid]      # these get what they are made of, like the houses
    # the map for the game
    N, H_ = 144, 13.0; g = np.linspace(-H_, H_, N); X, D_ = np.meshgrid(g, g); hh, _ = ground(X, D_); s = coast(np.arctan2(X, D_)) - np.hypot(X, D_); kind = np.where(s < .15, 0, 1)
    ps = np.hypot(X - POND[0], D_ - POND[1]) - pond(np.arctan2(X - POND[0], D_ - POND[1])); kind[ps < .12] = 2; kind[(beside(X, D_, RAILS)[0] < .50)] = 3; q_ = np.hypot(X - HILL[0], D_ - HILL[1]); kind[(q_ > 1.35) & (q_ < 3.1) & (beside(X, D_, CLIMB)[0] > .30)] = 4
    for x, d, w in blocks: kind[np.hypot(X - x, D_ - d) < w + .10] = 5
    kind[(kind == 4) & (q_ < 1.42)] = 1; kind[np.hypot(X - HILL[0], D_ - HILL[1]) < 1.05] = 5
    A_ = np.linspace(-np.pi, np.pi, 257)[:-1]; line = lambda P: [round(float(v), 3) for v in np.ravel(P)]
    L.grid = (N, H_, hh, kind); L.extra = dict(clouds=dict(size=.85, low=1.5, shade=[1.38, 1.24, 1.10], sun=[.84, .84, .84]), ball=dict(day='#FFE88F', night='#FFFBEA', size=2.9, craters=1), stars=160, round=1, level=LEVEL - 1, coast=line(coast(A_)), pond=dict(at=line(POND), y=POND_LEVEL - 1, r=line(pond(A_[::4]))), rails=line(RAILS[:-1]), hole=line([*P[0], *P[-1]]), road=line(ROAD[:-1]), climb=line(CLIMB), hill=line([*HILL, TOP]), village=line(VILLAGE), lighthouse=line([*LIGHT, ly + 1.85 * 1.50]), jetty=line([*JETTY[0], JETTY[1]]), homes={k: line(v) for k, v in HOMES.items()}, roofs=[line([-1.15, 4.35, -1 + .92 * 1.60]), line([3.85, 3.95, -1 + .98 * 1.545]), line([5.75, -1.25, -1 + .92 * 1.60]), line([-2.95, -4.75, -1 + .90 * 1.60])], things=62000, stuff=dict(cottage='block home', cottage2='block home', cottage3='block home', lighthouse='=plaster', portal='=rock', rock='=rock', rock2='=rock', plaza='=stone', drum='=stone', sandcastle='=plaster', towel='=cloth', parasol='=cloth', farisle='=plain', farisle2='=plain'))
    return L
if __name__ == '__main__':                              # python3 l_island.py out.png : the plan from above
    import cv2; S = 60; g = np.linspace(-13.5, 13.5, 27 * S // 2 * 2 // 2 * 2 // 2); X, D_ = np.meshgrid(g, -g); h, c = ground(X, D_); gx, gy = np.gradient(h, g[1] - g[0]); sh = np.clip(.80 + .55 * (gy * -.6 + gx * -.6), .35, 1.35)[..., None]; im = srgb(np.clip(c * sh, 0, 1)); im = np.where((h < LEVEL)[..., None], im * .55 + np.array([.2, .65, .8]) * .45, im); im = (np.clip(im, 0, 1)[..., ::-1] * 255).astype('u1').copy(); L = make(); k = len(g) / 27
    for q in L.copies + [dict(name=n, p=p, q=q_) for n, _, p, q_, _, _ in L.solids]:
        x, d = q['p'][0], -q['p'][2]
        if abs(x) < 13.5 and abs(d) < 13.5 and q['name'] != 'tuft': cv2.circle(im, (int((x + 13.5) * k), int((13.5 - d) * k)), max(2, int(q['q'] * k * .45)), dict(pine=(40, 90, 20), roundtree=(40, 170, 60), palm=(60, 200, 150), rail=(90, 80, 70), lamp=(0, 220, 255), bush=(60, 140, 40), berry=(60, 60, 220)).get(q['name'], (200, 80, 200)), 1, cv2.LINE_AA)
    cv2.imwrite(sys.argv[1], im)
