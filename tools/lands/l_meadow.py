"""Meadow: a round clearing between daisies and poppies; a sandy path runs past it up to the hill with the windmill. The big hills behind fade
into the haze. A sheep sleeps among the clouds. By night the windows of the mill are lit and fireflies hang over the grass."""
from land import *
from t_props_meadow import PROPS
import t_foliage as G
WAY = smooth_line([(-3.4, -8.5), (-1.9, -5.6), (.35, -3.75), (2.25, -2.3), (2.95, .2), (2.75, 3.2), (1.7, 6.6), (1.35, 9.6), (2.3, 12.6), (3.35, 15.6)])
def ground(x, d):
    r, a = np.hypot(x, d), np.arctan2(x, d); q = step(2.6, 6, r); f = step(4, 10, d + .3 * np.abs(x))
    h = q * (.07 * np.sin(x * .9 + .5) + .06 * np.sin(d * .7 + x * .4)) + .16 * step(2.8, 6.5, np.abs(x)) * (1 - f) - .30 * np.exp(-((r - 8.5) / 2.4) ** 2) * f
    back = step(-.15, .5, np.cos(a)) if np.ndim(a) else 1.0
    b = (2.35 + .45 * np.sin(a * 3.1 + 1.0) + .16 * np.sin(a * 11)) * np.exp(-((r - 17.5) / 5.6) ** 2); c = (5.0 + 1.3 * np.sin(a * 3.6 + 2.4)) * np.exp(-((r - 46) / 11) ** 2); e = (10.8 + 2.5 * np.sin(a * 2.9 + .9) + .8 * np.sin(a * 7.3)) * np.exp(-((r - 104) / 24) ** 2)
    h = h + back * (b + c + e) - 2.2 * step(19, 26, r) * (1 - step(30, 44, r)) - 1.5 * step(118, 125, r)
    m = .5 + .5 * np.sin(x * 1.1 + .8 * np.sin(d * .9)) * np.sin(d * .8 + 1); fine = .5 + .5 * np.sin(x * 5.1 + 2 * np.sin(d * 3.3)) * np.sin(d * 4.7 + 1.7 * np.sin(x * 2.9))
    near = mix(lin('#3FA94D'), lin('#92D951'), .30 + .42 * m + .16 * fine); hb = mix(lin('#46B152'), lin('#98DB58'), .25 + .5 * m + .25 * step(12, 18, r)); hc = mix(lin('#4FB98A'), lin('#8EDD92'), .3 + .4 * np.sin(a * 9 + r * .2) ** 2 + .2 * step(36, 48, r)); hd = mix(lin('#86CFC0'), lin('#B9E9CF'), .35 + .4 * np.sin(a * 7 + 1) ** 2)
    k = mix(near, hb, step(8, 12, r)); k = mix(k, hc, step(24, 30, r)); k = mix(k, hd, step(62, 74, r))
    w, along = beside(x, d, WAY); w = w / (.52 * (1 + .09 * np.sin(along * 23)) * (1 + .5 * step(.55, 1, along))); p = 1 - step(.74, 1.06, w); k = mix(k, mix(lin('#F2D7A0'), lin('#E3BE80'), .55 * fine), p); h = h - .05 * p; return h, k
def make():
    sky = [(-.25, '#F4F3DA'), (0, '#F8F3DC'), (.045, '#E6F3EC'), (.11, '#BCE6F6'), (.26, '#7CCAF6'), (.55, '#3F9FEE'), (1, '#1F78D8')]; dark = [(-.25, '#4E8FB0'), (0, '#F9E3AE'), (.05, '#BFE0BC'), (.15, '#57A9C6'), (.36, '#28579F'), (1, '#152460')]
    day = Light((-62, 36, 5.2, '#FFD798'), ('#B4DCFF', '#EEF0E2', .84), sky, [('#FFF6C8', 300, .4)], '#D3F3DD', .0); night = Light((-150, 36, 2.6, '#CFE4FF'), ('#6FA8FF', '#5A86C8', .85), dark, [('#FFF2CC', 420, .55), ('#8FE0FF', 24, .30)], '#5F9FBC', 1.6)
    L = Land('meadow', day, night, (-5.5, 13.5)); L.ground = ground; r = L.rnd
    for n, t in dict(daisy=(560, 200), poppy=(460, 170), bluebell=(330,), buttercup=(300,), pinkdaisy=(380,)).items(): L.prop(n, PROPS[n], tris=t, move='sway')
    TREES = ('oak', 'oak2', 'birch', 'oak3', 'cherry')
    for n, f in dict(oak=G.oak(1), oak2=G.oak(4, '#35602E', '#B2C24E', wide=1.10, high=.92), oak3=G.oak(7, '#28522E', '#8FAE46', wide=.94, high=1.06), birch=G.birch(1), cherry=G.cherry(1), bush=G.bush(1), bush2=G.bush(4, '#335F2C', '#B0BE4C'), rosebush=G.bush(2, bloom='#FF86B4'), snowbush=G.bush(6, bloom='#FFF4F6')).items(): L.plant(n, f, move='tree')
    L.prop('sheep', PROPS['sheep'], tris=(700,), thin=0, h=.03, pose_=dict(face=dict(blink=1), bones=dict(head=(26, 0, 0)))); L.prop('doze', PROPS['sheep'], tris=(1800,), thin=0, h=.03, grounded=False, move='drift', pose_=dict(face=dict(blink=1), bones=dict(head=(20, 0, 6), leg0=(-12, 0, 0), leg1=(8, 0, 0), leg2=(6, 0, 0), leg3=(-8, 0, 0))))
    mill = PROPS['windmill_lit']().mesh(h=.02); L.prop('mill', part(mill, 'sails', False), tris=(1900,), thin=0); L.prop('sails', part(mill, 'sails', at=(0, .46, .46)), tris=(1100,), thin=0, move='spin', grounded=False); L.prop('butterfly', PROPS['butterfly'], tris=(420,), move='flap', grounded=False)
    # the hill with the mill, trees, sheep
    x, d, q = 3.45, 16.4, 2.0; g = float(L.height(x, d)) - 1; L.solid('mill', x, d, q, -14); a = math.radians(-14); c = np.array([0, .46, .50]) * q; L.put('sails', x + c[2] * math.sin(a), d - c[2] * math.cos(a), q, -14, y=g + c[1] - .03 * q, sink=0, check=False)
    L.lamp(x - .9, g + 1.0, d - 2.1, 60, '#FFB45E', .2); L.halo(x + .0, g + 1.3, d - 1.5, 2.6, '#FFB44E', .30)
    for x, d, q in ((-4.4, 15.2, 1.55), (-6.6, 14.2, 2.0), (7.6, 15.6, 1.7), (-1.9, 18.0, 1.15), (10.6, 13.2, 2.1), (-11.5, 12.6, 1.8), (-9.2, 17.0, 1.3), (13.5, 16.5, 1.5), (-15.5, 11.0, 2.2), (16.5, 9.5, 1.9)): L.put(TREES[int(abs(x * 7 + d * 3)) % 5], x, d, q * 1.12, lod=0)
    for a, r_, q in ((-34, 44, 2.6), (-27, 46, 1.9), (-12, 45, 2.2), (-8.5, 47, 1.7), (4, 46, 1.6), (15, 44, 2.3), (19, 46, 1.8), (31, 45, 2.7), (41, 44, 2.2), (-46, 43, 2.4), (-56, 42, 2.0), (55, 43, 2.3)): L.put(TREES[int(abs(a) + r_) % 4], r_ * math.sin(math.radians(a)), r_ * math.cos(math.radians(a)), q * 1.15, lod=1)
    w = np.random.RandomState(9)                         # little woods on the hills behind, bushes at the foot of the trees: they stand free of the mill and of the way
    for a, r_, n, wide in ((-41, 40, 9, 4.0), (-21, 43, 8, 3.4), (9.5, 47, 6, 2.6), (24, 41, 9, 4.2), (47, 40, 9, 4.0), (-63, 38, 7, 4.0), (64, 38, 7, 4.0), (-30, 24, 5, 2.4), (33, 23, 5, 2.4), (-16, 23.5, 3, 1.6)):
        for _ in range(n): b, u = math.radians(a + w.uniform(-1, 1) * math.degrees(wide / r_)), r_ + w.uniform(-1, 1) * wide * .7; L.put(TREES[w.randint(4)], u * math.sin(b), u * math.cos(b), w.uniform(1.5, 2.5) * (1 if r_ > 30 else .8), w.uniform(0, 360), lod=1, phase=w.uniform(), tint=w.uniform(-.08, .08), check=r_ < 30)
    for x, d, q in ((-5.2, 14.4, .55), (-7.4, 13.5, .62), (8.3, 14.9, .55), (-12.4, 12.0, .7), (11.6, 12.7, .6), (5.35, 15.6, .42), (1.75, 16.0, .40), (-2.5, 17.4, .45), (14.2, 15.6, .6)): L.put(('bush', 'rosebush', 'bush2', 'snowbush')[w.randint(4)], x, d, q, w.uniform(0, 360), lod=0, phase=w.uniform())
    for x, d, q, w in ((-3.2, 13.4, .52, 40), (-2.2, 14.6, .46, -60), (6.4, 13.6, .5, 200)): L.put('sheep', x, d, q, w)
    # sky
    L.sky_thing('doze', 8.6, 16.2, 60, 3.2, -14)
    # the flower bed
    kinds = ('daisy', 'poppy', 'bluebell', 'buttercup', 'pinkdaisy', 'daisy', 'poppy'); got = []
    def plant(k, x, d, q): ok = beside(x, d, WAY)[0] > .52 + q * .3 and all(math.hypot(x - a, d - b) > .85 * (q + w) for a, b, w in got) and L.put(k, x, d, q, r.uniform(-32, 32) + math.degrees(math.atan2(-x, d + 7.4)) * .0, tilt=(r.uniform(-.10, .10), r.uniform(-.04, .14)), tint=r.uniform(-.06, .06)); ok and got.append((x, d, q)); return ok
    for k, x, d, q in (('poppy', -3.05, 1.3, .74), ('daisy', -2.35, 2.55, .66), ('pinkdaisy', -3.55, .1, .62), ('bluebell', -3.0, -.9, .50), ('poppy', 3.9, 1.6, .78), ('daisy', 3.75, .3, .62), ('pinkdaisy', 1.55, 3.5, .60), ('buttercup', .3, 3.7, .48), ('poppy', -1.2, 3.8, .66), ('bluebell', -.5, 4.3, .54), ('daisy', 3.65, 2.8, .70), ('pinkdaisy', 3.95, -1.0, .58), ('daisy', -3.3, -2.0, .44), ('buttercup', 3.7, -2.0, .42)): plant(k, x, d, q)
    n = 0
    while n < 900 and len(got) < 175:
        n += 1; u = r.uniform(3.1, 9.5) if n < 620 else r.uniform(8, 13); a = r.uniform(-math.pi, math.pi) if u < 6.5 else r.uniform(-1.35, 1.35); x, d = u * math.sin(a), u * math.cos(a); plant(kinds[r.randint(7)], x, d, r.uniform(.26, .52) * (1 if d > -1 else .7) * (1 + .05 * max(0, u - 5)))
    # specks of flowers on the hill, fireflies, butterflies
    def lawn(x, d):
        r_, a = np.hypot(x, d), np.arctan2(x, d); m = .5 + .5 * np.sin(x * 1.1 + .8 * np.sin(d * .9)) * np.sin(d * .8 + 1); p = beside(x, d, WAY)[0]; way = step(.40, .74, p / (1 + .5 * step(8, 15, d))); mill = step(.9, 1.5, np.hypot(x - 3.45, d - 16.4)); bed = np.exp(-((r_ - 5.4) / 2.6) ** 2)
        tall = np.clip(.20 + .55 * step(3.2, 6.5, r_) * (.45 + .75 * m) + .25 * (1 - step(.7, 1.3, p)), 0, 1); bloom = np.clip(.03 + .40 * bed * step(.35, .75, .5 + .5 * np.sin(x * .9 + 2) * np.sin(d * 1.1 + 1)) + .30 * step(9, 13, r_) * step(.55, .85, .5 + .5 * np.sin(x * .7 + 1) * np.sin(d * .55 + 2)), 0, .55)
        return way * mill * (.75 + .25 * m), tall, bloom, .5 + .5 * np.sin(x * .57 + 1.7 * np.sin(d * .41 + .8)) * np.cos(d * .48 - .4)
    L.grass((-20, -7.6, 20, 21.2), lawn, many=66, size=.32, side=4, step_=.16, reach=52, flowers=(('daisy', '#FFFFFF'), ('butter', '#FFD428'), ('clover', '#F29AC8'), ('corn', '#5B86F2'), ('poppy', '#F0403C'), ('bell', '#8C9AF6'), ('daisy', '#FFC8DC')))
    for x, y, d, q, w in ((-2.7, .75, 1.6, .20, 30), (3.35, .35, 1.2, .17, -40), (-1.5, .2, 5.2, .18, 10)): L.put('butterfly', x, d, q, w, y=y, tilt=(0, .9), lod=0, check=False)
    for i in range(26): u, a = r.uniform(3.2, 9), r.uniform(-1.9, 1.9); L.halo(u * math.sin(a), -1 + r.uniform(.35, 1.7), u * math.cos(a), r.uniform(.10, .17), '#F7F08A', 1.5, wander=.35, twinkle=.6)
    for x, d in ((-2.6, 2.2), (3.6, 1.4)): L.lamp(x, -.1, d, 7, '#FFD27A', .1)
    L.extra = dict(clouds=dict(size=.55, many=1.5, low=5, shade=[1.30, 1.20, 1.08], sun=[.84, .84, .84], dark=[.36, .46, .80]), ball=dict(day='#FFF4C6', night='#FFFBEA', size=2.3, craters=1), stars=90); return L
