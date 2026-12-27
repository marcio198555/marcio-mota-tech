"""Meadow: a round clearing between daisies and poppies; a sandy path runs past it up to the hill with the windmill. The big hills behind fade
into the haze. A sheep sleeps among the clouds. By night the windows of the mill are lit and fireflies hang over the grass."""
from land import *
from t_props_meadow import PROPS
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
    sky = [(-.25, '#F6F6CF'), (0, '#FDF9D4'), (.07, '#E4F8DC'), (.20, '#A3EBE2'), (.42, '#55C8EE'), (1, '#2C9CE0')]; dark = [(-.25, '#4E8FB0'), (0, '#F9E3AE'), (.05, '#BFE0BC'), (.15, '#57A9C6'), (.36, '#28579F'), (1, '#152460')]
    day = Light((-62, 36, 5.2, '#FFD798'), ('#B4DCFF', '#EEF0E2', .84), sky, [('#FFF6C8', 300, .4)], '#D3F3DD', .0); night = Light((-150, 36, 2.6, '#CFE4FF'), ('#6FA8FF', '#5A86C8', .85), dark, [('#FFF2CC', 420, .55), ('#8FE0FF', 24, .30)], '#5F9FBC', 1.6)
    L = Land('meadow', day, night, (-5.5, 13.5)); L.ground = ground; r = L.rnd
    for n, t in dict(daisy=(560, 200), poppy=(460, 170), bluebell=(330,), buttercup=(300,), pinkdaisy=(380,)).items(): L.prop(n, PROPS[n], tris=t, move='sway')
    L.prop('tuft', PROPS['tuft'], tris=(110, 48), move='sway'); L.prop('roundtree', PROPS['roundtree'], tris=(1100, 320), move='tree', thin=0); L.prop('sheep', PROPS['sheep'], tris=(700,), thin=0, h=.03, pose_=dict(face=dict(blink=1), bones=dict(head=(26, 0, 0)))); L.prop('doze', PROPS['sheep'], tris=(1800,), thin=0, h=.03, grounded=False, move='drift', pose_=dict(face=dict(blink=1), bones=dict(head=(20, 0, 6), leg0=(-12, 0, 0), leg1=(8, 0, 0), leg2=(6, 0, 0), leg3=(-8, 0, 0))))
    from t_props_sea import PROPS as SEA
    L.prop('cloud', SEA['cloud'], tris=(900,), thin=0, grounded=False, move='drift')
    mill = PROPS['windmill_lit']().mesh(h=.02); L.prop('mill', part(mill, 'sails', False), tris=(1900,), thin=0); L.prop('sails', part(mill, 'sails', at=(0, .46, .46)), tris=(1100,), thin=0, move='spin', grounded=False); L.prop('butterfly', PROPS['butterfly'], tris=(420,), move='flap', grounded=False)
    # the hill with the mill, trees, sheep
    x, d, q = 3.45, 16.4, 2.0; g = float(L.height(x, d)) - 1; L.solid('mill', x, d, q, -14); a = math.radians(-14); c = np.array([0, .46, .50]) * q; L.put('sails', x + c[2] * math.sin(a), d - c[2] * math.cos(a), q, -14, y=g + c[1] - .03 * q, sink=0, check=False)
    L.lamp(x - .9, g + 1.0, d - 2.1, 60, '#FFB45E', .2); L.halo(x + .0, g + 1.3, d - 1.5, 2.6, '#FFB44E', .30)
    for x, d, q in ((-4.4, 15.2, 1.55), (-6.6, 14.2, 2.0), (7.6, 15.6, 1.7), (-1.9, 18.0, 1.15), (10.6, 13.2, 2.1), (-11.5, 12.6, 1.8), (-9.2, 17.0, 1.3), (13.5, 16.5, 1.5), (-15.5, 11.0, 2.2), (16.5, 9.5, 1.9)): L.put('roundtree', x, d, q, lod=0)
    for a, r_, q in ((-34, 44, 2.6), (-27, 46, 1.9), (-12, 45, 2.2), (-8.5, 47, 1.7), (4, 46, 1.6), (15, 44, 2.3), (19, 46, 1.8), (31, 45, 2.7), (41, 44, 2.2), (-46, 43, 2.4), (-56, 42, 2.0), (55, 43, 2.3)): L.put('roundtree', r_ * math.sin(math.radians(a)), r_ * math.cos(math.radians(a)), q, lod=1)
    for x, d, q, w in ((-3.2, 13.4, .52, 40), (-2.2, 14.6, .46, -60), (6.4, 13.6, .5, 200)): L.put('sheep', x, d, q, w)
    # sky
    for az, el, r_, q in ((-10.5, 9.6, 58, 4.6), (3.5, 14.6, 74, 2.9), (13.5, 11.2, 70, 3.4), (-27, 13.0, 66, 3.8), (28, 9.2, 66, 4.2), (43, 13.5, 70, 3.6), (-44, 9.8, 62, 4.4), (-62, 13, 70, 3.8), (60, 10, 64, 4.4)): L.sky_thing('cloud', az, el, r_, q, lod=0)
    L.sky_thing('doze', 8.6, 16.2, 60, 3.2, -14)
    # the flower bed
    kinds = ('daisy', 'poppy', 'bluebell', 'buttercup', 'pinkdaisy', 'daisy', 'poppy'); got = []
    def plant(k, x, d, q): ok = beside(x, d, WAY)[0] > .52 + q * .3 and all(math.hypot(x - a, d - b) > .85 * (q + w) for a, b, w in got) and L.put(k, x, d, q, r.uniform(-32, 32) + math.degrees(math.atan2(-x, d + 7.4)) * .0, tilt=(r.uniform(-.10, .10), r.uniform(-.04, .14)), tint=r.uniform(-.06, .06)); ok and got.append((x, d, q)); return ok
    for k, x, d, q in (('poppy', -3.05, 1.3, .74), ('daisy', -2.35, 2.55, .66), ('pinkdaisy', -3.55, .1, .62), ('bluebell', -3.0, -.9, .50), ('poppy', 3.9, 1.6, .78), ('daisy', 3.75, .3, .62), ('pinkdaisy', 1.55, 3.5, .60), ('buttercup', .3, 3.7, .48), ('poppy', -1.2, 3.8, .66), ('bluebell', -.5, 4.3, .54), ('daisy', 3.65, 2.8, .70), ('pinkdaisy', 3.95, -1.0, .58), ('daisy', -3.3, -2.0, .44), ('buttercup', 3.7, -2.0, .42)): plant(k, x, d, q)
    n = 0
    while n < 900 and len(got) < 175:
        n += 1; u = r.uniform(3.1, 9.5) if n < 620 else r.uniform(8, 13); a = r.uniform(-math.pi, math.pi) if u < 6.5 else r.uniform(-1.35, 1.35); x, d = u * math.sin(a), u * math.cos(a); plant(kinds[r.randint(7)], x, d, r.uniform(.26, .52) * (1 if d > -1 else .7) * (1 + .05 * max(0, u - 5)))
    for i in range(1500):
        u = 2.35 + 7.5 * r.uniform() ** 1.3; a = r.uniform(-math.pi, math.pi) if u < 6.5 else r.uniform(-1.35, 1.35); x, d = u * math.sin(a), u * math.cos(a); q = r.uniform(.10, .26) * (.45 if u < 3 else 1) * (1 + .06 * max(0, u - 5))
        if beside(x, d, WAY)[0] < .50 + q * .4 or len([1 for c in L.copies if c['name'] == 'tuft']) > 520: continue
        L.put('tuft', x, d, q, tint=r.uniform(-.10, .10), tilt=(r.uniform(-.1, .1), r.uniform(-.1, .1)))
    # specks of flowers on the hill, fireflies, butterflies
    def specks():
        t = Toy('specks')
        for i, c in enumerate(('white', '#FFD84A', '#FF8FB4', '#FF6A5E', 'white', '#FF6A5E')): a, u = i * 2.4, .25 + .13 * i; t.lump(c, ell((u * math.cos(a), -.86, u * math.sin(a)), (.15, .12, .15)), rough=0, k=0)
        return t
    def litter():
        t = Toy('litter'); P = lambda a, u, y=-.93: (u * math.cos(a), y, u * math.sin(a))
        for a, u in ((.3, .2), (2.6, .72)): x, _, z = P(a, u); t.lump('white', *[ell((x + .085 * math.cos(b), -.90, z + .085 * math.sin(b)), (.07, .03, .045), (0, -math.degrees(b), 0)) for b in np.arange(6) * 1.047], k=.01, rough=0); t.lump('yellow', ell((x, -.88, z), (.05, .04, .05)), rough=0)
        for a, u in ((1.5, .55), (4.0, .5), (5.3, .85), (3.3, .95)): x, _, z = P(a, u); t.lump('green' if u < .6 else 'leaf', *[ell((x + .075 * math.cos(b + a), -.92, z + .075 * math.sin(b + a)), (.075, .028, .065)) for b in np.arange(3) * 2.094], k=.01, rough=0)
        x, _, z = P(4.7, .22); t.lump('#E9DCC4', ell((x, -.96, z), (.09, .07, .07)), rough=0); return t
    L.prop('specks', specks, tris=(150,), h=.02, thin=0); L.prop('litter', litter, tris=(330,), h=.016, thin=0)
    for i in range(80): u, a = r.uniform(9.5, 19), r.uniform(-1.3, 1.3); x, d = u * math.sin(a), u * math.cos(a); beside(x, d, WAY)[0] > 1.1 and L.put('specks', x, d, r.uniform(.40, .62), sink=.02)
    for i in range(400):
        u, a = r.uniform(1.75, 6.0), r.uniform(-math.pi, math.pi); x, d = u * math.sin(a), u * math.cos(a)
        if beside(x, d, WAY)[0] > 1.0 and len([1 for c in L.copies if c['name'] == 'litter' and np.hypot(c['p'][0] - x, c['p'][2] + d) < .85]) == 0: L.put('litter', x, d, r.uniform(.42, .6), sink=.02)
    for x, y, d, q, w in ((-2.7, .75, 1.6, .20, 30), (3.35, .35, 1.2, .17, -40), (-1.5, .2, 5.2, .18, 10)): L.put('butterfly', x, d, q, w, y=y, tilt=(0, .9), lod=0, check=False)
    for i in range(26): u, a = r.uniform(3.2, 9), r.uniform(-1.9, 1.9); L.halo(u * math.sin(a), -1 + r.uniform(.35, 1.7), u * math.cos(a), r.uniform(.10, .17), '#F7F08A', 1.5, wander=.35, twinkle=.6)
    for x, d in ((-2.6, 2.2), (3.6, 1.4)): L.lamp(x, -.1, d, 7, '#FFD27A', .1)
    L.extra = dict(ball=dict(day='#FFE88F', night='#FFFBEA', size=2.9, craters=1), stars=90); return L
