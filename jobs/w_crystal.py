"""Crystal: a ride in a mine cart through a dark cave, bump, we fly out. A mole with a helmet taps one crystal with his hammer: ding. The light runs from crystal to crystal until the whole cave glows,
so bright that the bats on the ceiling put on their sunglasses. Last picture: mole and tuning crystal, underground lake, crystals above and below, a hole in the roof with day light (by night: moon)."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_crystal import PROPS
EVENTS = [(0, 'engine', 0, 'mine cart on rails, clickety-clack, faster and faster until 1.58'), (.30, 'whoosh', 0, 'steep piece down'), (.62, 'giggle', 0, 'whee, small echo'), (1.58, 'boing', 0, 'bump against the buffer, we fly out'), (1.70, 'drip', .3, 'silence, one drop falls, echo'), (2.14, 'bell', -.6, 'ding: the first crystal, clear and long'), (2.20, 'twinkle', -.3, 'every crystal rings, a rising scale of glass bells, until 3.1'), (2.42, 'sing', -.4, 'mole: oh!'), (2.70, 'hop', -.4, 'mole jumps for joy'), (3.28, 'pop', .6, 'click, sunglasses of the first bat'), (3.38, 'pop', -.6, 'click, sunglasses of the second bat'), (3.5, 'giggle', 0, 'bats, tiny')]
DEPTH = (3.6, 40); N = S.NIGHT; CAST.update(PROPS); O = {}; rnd = random.Random(19); L = (3.6, (0, -8, .75), (0, 0, 2.694), 6.5); at = lambda u, v, d: Z.spot(L, u, v, d); P, QM = (-.47, -1.35), .54; TC = np.array([-1.09, -1.52, 0]); HZ = S.pick('#DCC0F6', '#5A41BC')
TR = [(-52, (0, 3.9)), (-45, (.1, 3.7)), (-39, (.5, 2.3)), (-33, (-.45, .75)), (-27, (.35, 1.75)), (-21.5, (.5, 1.75)), (-15.5, (-.25, .36)), (-10, (0, .16)), (-4, (0, .14)), (30, (0, .14))]
def rail(y): v = track(TR, float(np.clip(y, -52, 30))); return float(v[0]), float(v[1])
def ride(t): u = min(t / 1.58, 1); return -44.5 + 33.2 * (.55 * u + .45 * u * u)
def key(t): y = ride(t); x, z = rail(y); x2, z2 = rail(min(y + 6, -4)); return (t, (x, y, z + 1.30), (x2, y + 6, z2 + .72), 6)
KEYS = [key(t) for t in np.linspace(0, 1.58, 10)] + [(1.95, (.10, -7.3, 1.12), (-.42, -1.4, .66), 6.0), (2.3, (-.14, -5.6, .84), (-.54, -1.4, .62), 4.2), (2.7, (-.10, -5.9, .84), (-.50, -1.4, .68), 4.5), L, (4.2, *L[1:])]
def G(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float); s = y.shape; ry = np.array([rail(q) for q in np.unique(y)]); i = np.searchsorted(np.unique(y), y); cx, h = ry[i, 0], ry[i, 1]; w = 1 - step(-10.5, -8.5, y); lake = 1 - step(.80, 1.12, np.sqrt(((x - .9) / 4.0) ** 2 + ((y - 8.6) / 4.9) ** 2) + .05 * np.sin(x * 1.9)); return w * (h - .13 + .10 * np.minimum(4, np.maximum(0, np.abs(x - cx) - .7) ** 1.5)) + (1 - w) * (.05 * np.sin(x * 1.3 + .6) * np.sin(y * 1.1) + .35 * step(1.6, 3.4, np.abs(x)) - .42 * lake) + .025 * np.sin(x * 5 + y) * np.sin(y * 4)
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.0, 6); bpy.context.scene.cycles.transparent_max_bounces = 16
    if N: Z.sky([(-.25, '#2A1F6E'), (1, '#2A1F6E')], 1, [], 0, ('#5A48C8', '#7A3FB0', .46)); O['sun'] = Z.sun(150, 58, 1.9, '#A9B8FF', .1)
    else: Z.sky([(-.25, '#B79AE8'), (1, '#B79AE8')], 1, [], 0, ('#A48CF0', '#E8A8DC', .52)); O['sun'] = Z.sun(150, 58, 4.8, '#FFF0D8', .07)
    ys = np.concatenate([np.linspace(-54, -10.5, 190), np.linspace(-10.2, 21.5, 120)]); r = np.array([rail(y) for y in ys]); Wd = np.array([float(track([(-54, 2.1), (-30, 2.3), (-14, 2.3), (-10, 2.9), (-6, 5.2), (0, 6.4), (8, 7.4), (16, 7.6), (22, 7.0)], y)) for y in ys]); Hh = np.array([float(track([(-54, 3.3), (-30, 3.2), (-14, 3.3), (-10, 4.4), (-6, 8.6), (0, 12.4), (8, 14.4), (16, 14.4), (22, 13.5)], y)) for y in ys]); wa, wb = S.pick(('#7C66C6', '#B49CEC'), ('#43328E', '#6A55BE'))
    def rgb(p, y, z): c = mix(lin(wa), lin(wb), .5 + .5 * np.sin(z * 1.7 + 1.3 * np.sin(y * .5) + 2 * p)); return mix(c, lin(HZ), .55 * step(2, 20, y))
    Z.cave('cave', ys, r[:, 0], r[:, 1] - .3, Wd, Hh, rgb); xs, hs = np.linspace(-13, 13, 90), np.linspace(-1, 17, 70); X, H = np.meshgrid(xs, hs); b = .7 * np.sin(X * .7 + .8 * np.sin(H * .6)) + .4 * np.sin(X * 1.7 + H * .8) + .3 * np.sin(H * 1.6 + X * .4); o = Z.matt(S.grid('back', xs, hs, b, mix(rgb(X * .3, X * 0 + 18, H), lin(HZ), .3), 'clay'), .8); o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, 19.8, 0); o.visible_shadow = o.visible_diffuse = False
    xs, ys = np.concatenate([np.linspace(-9, -3.1, 24), np.linspace(-3, 3, 110), np.linspace(3.1, 9, 24)]), np.concatenate([np.linspace(-54, -9, 200), np.linspace(-8.9, 21, 200)]); X, Y = np.meshgrid(xs, ys); z = G(X, Y); fa, fb = S.pick(('#8A74CC', '#CDB6F2'), ('#4C3A9C', '#7F6AD0')); Z.matt(S.grid('ground', xs, ys, z, mix(lin(fa), lin(fb), .5 + .5 * np.sin(X * 1.7 + 1.4 * np.sin(Y * .9)) * np.sin(Y * 1.5)), 'clay'), .7)
    lx, ly = np.linspace(-4.6, 6.4, 24), np.linspace(2.8, 14.5, 24); X, Y = np.meshgrid(lx, ly); S.grid('lake', lx, ly, X * 0 - .12, mix(lin(S.pick('#7C78E4', '#231A66')), lin(S.pick('#B9C4FF', '#3B35A0')), .5 + .5 * np.sin(X + 2 * np.sin(Y * .5))), 'glass')
    for y, k in ((4.6, .10), (8.5, .22), (13.5, .34)): Z.mist(y, HZ, k, -4, 14 + .4 * y, 1.0)
    # rails
    Yr = np.linspace(-53, -9.7, 120); R = np.array([rail(y) for y in Yr])
    for s in (1, -1): Z.cable([(x + s * .44, y, h + .03) for y, (x, h) in zip(Yr, R)], .038, '#C2CBEA')
    CAST['tie'] = lambda: (lambda t: (t.lump('#8A5F48', box((0, 0, 0), (.72, .05, .10), .02), rough=.015), t)[1])(Toy('tie'))
    for y in np.arange(-52.5, -9.8, .62): x, h = rail(y); h2 = rail(y + .4)[1]; put('tie', (x, y, h - .045), 1, (math.degrees(math.atan((h2 - h) / .4)), 0, rnd.uniform(-3, 3)), .03)
    Z.plain('tie'); Z.bar((0, -9.55, .62), (.72, .07, .10), '#E8483E'); [Z.bar((s * .55, -9.5, .32), (.07, .07, .40), '#FFF3DC') for s in (1, -1)]
    # crystals: (name, x, y, size, tilt x, tilt y)
    O['cr'] = []; add_ = lambda n, p, q, rot, h=.02: O['cr'].append((put('cl_' + n, p, q, rot, h), np.array(p, float)))
    for n, x, y, q, a, b in (('v1', -3.5, 4.4, 2.5, 0, 9), ('p2', 3.9, 5.6, 2.7, 0, -10), ('t3', -5.0, 10.5, 3.1, 0, 8), ('v2', 5.4, 12.5, 3.5, 0, -9), ('p1', -1.75, .55, .72, 0, -6), ('t2', 1.50, -.35, .60, 0, 6), ('v3', 1.23, -1.18, .30, 0, 8), ('v2', -2.15, 2.0, 1.15, 0, 5), ('v1', 2.25, 1.5, 1.05, 0, -5), ('p3', -.2, 15.2, 1.3, 0, 4), ('v1', 1.6, 16.5, 1.9, 0, -4), ('t1', -2.5, 16.0, 2.0, 0, 6), ('p1', 3.6, 17, 2.3, 0, -8), ('t1', 1.02, -1.86, .17, 0, 10), ('p2', -1.42, -.75, .36, 0, -8)): add_(n, (x, y, float(G(np.array([x]), np.array([y]))[0]) + q * .96), q, (a, b, x * 77))
    for n, u, v, d, q, b in (('p1', .030, .010, 6.6, .56, 168), ('v2', .245, -.050, 8.6, .60, 184), ('t2', .440, -.055, 9.6, .60, 176), ('v3', .975, .015, 6.7, .58, 192), ('t1', .735, -.045, 8.6, .58, 178), ('p3', .650, -.050, 10, .70, 184), ('v1', .50, -.060, 12.5, .80, 180), ('t3', .0, .135, 7.4, .46, 140), ('p2', 1.0, .145, 7.6, .46, 220)): add_(n, tuple(at(u, v, d)), q, (0, b, 30 * u))
    O['tun'] = []; rn = random.Random(2); K_ = ('v1', 'p2', 't3', 'v2', 'p1', 't1', 'v3', 'p3', 't2')
    for i in range(62):
        s = 1 if i % 2 else -1; y = -50 + i * .62; x0, h = rail(y); q = rn.uniform(.45, .85); up = i % 5 == 4; w = 1.15 + .55 * q + rn.uniform(0, .5)
        if y > -10.6: break
        O['tun'].append((put('cl_' + K_[(i * 4) % 9], (x0 + s * (.9 if up else w), y, h + (3.0 - .7 * q if up else q * .85)), q, (0, 180 if up else -s * rn.uniform(6, 24), i * 50), .02), i))
    O['tune'] = put('tuning', (*TC[:2], .40), .42, (0, 0, 0), .014); O['cr'].append((O['tune'], TC)); Z.crystals('tuning', *[f'cl_{k}{s}' for k in 'vpt' for s in (1, 2, 3) if f'cl_{k}{s}' in ME]); O['ping'] = Z.halo((*TC[:2], .85), .1, '#D8FBFF', 1.2)
    # the hole in the roof
    h = at(.60, .100, 18.2); CAST['holeshape'] = lambda: (lambda t: (t.lump(S.pick('#CBEBFF', '#7FA8FF'), pil((0, 0, 0), [(r_ * math.cos(a), r_ * .62 * math.sin(a)) for a, r_ in zip(np.arange(14) * .4488, (1, .82, .98, .80, .92, 1.0, .84, .96, .80, .98, .86, 1.0, .82, .94))], .05, .1), rough=0, mat='light', k=.01), t)[1])(Toy('holeshape')); o = put('holeshape', tuple(h), 1.55, (18, 0, 0), .03); Z.shine(o, S.pick(1.5, .8)); Z.halo(tuple(h - np.array([0, .4, 0])), 4.2, S.pick('#FFF6DC', '#9FB8FF'), S.pick(.55, .45)); Z.beam(tuple(h), tuple(at(.53, .87, 16.5)), 1.5, 4.4, S.pick('#FFF4D8', '#A9BEFF'), S.pick(.34, .22))
    if N: CAST['moonball'] = lambda: dotmesh('#FFF8E0', 'light'); Z.shine(put('moonball', tuple(h + np.array([.15, -.35, .05])), .52, h=.05), 1.4)
    O['lam'] = [(Z.lamp(p, 1, c, .3), np.array(p), e) for p, c, e in (((-2.7, 2.6, 1.6), '#A98CFF', 70), ((2.9, 3.6, 1.9), '#FF8CD8', 80), ((-3.4, 8.5, 2.6), '#6FE6FF', 120), ((3.8, 10.5, 3.0), '#B79AFF', 130), ((-1.2, -2.3, .7), '#7FEFFF', 7), ((1.2, -1.6, .75), '#D8A8FF', 7))]
    O['m'], O['cart'] = Act('mole', QM, .012), put('cart', (0, 0, -9), .80, (0, 0, 180), .02); O['clamp'] = Z.lamp((0, 0, -9), 60, '#FFDFA8', .15); O['b'] = [(Act('bat', q, .016), at(u, v, d), k) for u, v, d, q, k in ((.835, .068, 6.0, .45, 0), (.165, .082, 6.1, .43, 1), (.345, .040, 8.0, .38, 2))]
    CAST['mote'] = lambda: dotmesh('#F4ECFF', 'light'); O['mote'] = [(put('mote', (0, 0, -9), .008, h=.2), rnd.uniform(-1.9, 1.9), rnd.uniform(-5, 6), rnd.uniform(.2, 3.4), rnd.uniform(0, 6)) for i in range(26)]; [setattr(q[0], 'name', 'halo') for q in O['mote']]
    S.area((-.5, -7.6, 3.2), (-.4, -1.4, .6), 2.2, S.pick(38, 62), S.pick('#FFF6EE', '#F6E8FF'))
def on(p, t):
    """Light of a crystal at place p: dull, then a flash when the ringing arrives, then a steady glow."""
    d = float(np.linalg.norm(p - TC)); w = t - 2.14 - .95 * (1 - math.exp(-d / 7)); lo, hi = S.pick((.10, .62), (.06, .95)); return lo + (hi - lo) * step(0, .10, w) + (1.1 * math.exp(-6 * w) if w > 0 else 0)
def frame(i):
    t = i / FPS
    for o, p in O['cr']: k = on(p, t) * (1.25 if o is O['tune'] else 1); o.color = (k, k, k, 1)
    for o, j in O['tun']: k = S.pick(.36, .62) + .18 * math.sin(3 * t + 2.2 * j); o.color = (k, k, k, 1); o.hide_render = t > 1.9
    for l, p, e in O['lam']: l.data.energy = e * on(p, t) / S.pick(.62, .95)
    w = t - 2.14; o = O['ping']; o.hide_render = not (0 <= w < .30); o.scale = (.25 + 7 * max(w, 0),) * 3
    O['sun'].data.energy = S.pick(4.8, 1.9) * (.36 + .64 * step(2.16, 3.05, t))
    # cart
    y = ride(t) + 1.0; x, h = rail(y); x2, h2 = rail(y + .4); rat = .012 * math.sin(60 * t) if t < 1.58 else 0; o = O['cart']; o.location = (x, y, h + .665 + rat); o.rotation_euler = (math.atan((h - h2) / .4) if False else -math.atan((h2 - h) / .4), 0, math.pi - math.atan((x2 - x) / .4)); O['clamp'].location = (x, y + .75, h + 1.35); O['clamp'].data.energy = S.pick(110, 150) if t < 1.95 else 0; o.hide_render = t > 2.3
    # mole
    m = O['m']; raise_ = step(1.62, 1.95, t) * (1 - step(2.04, 2.14, t)); hit = step(2.04, 2.14, t) * (1 - step(2.18, 2.40, t)); see = step(2.24, 2.42, t) * (1 - step(2.98, 3.2, t)); j = min(max((t - 2.68) / .30, 0), 1); hop = .17 * 4 * j * (1 - j); land = math.exp(-9 * (t - 2.98)) * math.sin(26 * (t - 2.98)) if t > 2.98 else 0; joy = step(2.62, 2.74, t) * (1 - step(3.1, 3.3, t)); br = .010 * math.sin(2.2 * t)
    m.set((P[0], P[1], hop), -20 * (1 - step(2.3, 2.6, t)) + 6 * step(2.3, 2.6, t), dict(head=(-10 * see, -22 * (1 - step(2.24, 2.36, t)) + 34 * math.sin(math.pi * min(max((t - 2.30) / .8, 0), 1)) * see, 4 * see), armR=(-6 * joy, 0, -40 * raise_ + 34 * hit + 14 * step(2.40, 2.62, t) + 10 * joy + 3 * math.sin(2 * t) * step(3.2, 3.4, t)), armL=(-20 * joy, 0, 66 * joy + 5 * math.sin(2 * t))), sing=1 if 2.40 < t < 2.92 else 0, blink=1 if 2.10 < t < 2.19 else A.blink(t, 2.1, .8) if t > 3.1 else 0, squash=(1 + .10 * land) * (1 + br))
    for b, p, k in O['b']:
        t1 = 3.10 + .08 * k; t2 = 3.26 + .10 * k; wake = step(t1, t1 + .06, t); g = step(t2, t2 + .07, t); b.set((p[0], p[1], p[2] - b.q), 0, dict(glasses=(-8 * (1 - g), 0, 0, 1, 1, 1, 0, .30 * (1 - g), -.05 * (1 - g)), wingL=(0, 0, 4 * math.sin(2 * t + k) + 10 * wake * (1 - g)), wingR=(0, 0, -4 * math.sin(2 * t + k) - 10 * wake * (1 - g))), blink=1 - wake, sing=1 if t2 - .06 < t < t2 + .08 else 0); b.o.rotation_euler = (0, math.pi + .05 * math.sin(1.7 * t + 2 * k) + .10 * math.exp(-5 * max(t - t2, 0)) * math.sin(20 * max(t - t2, 0)), 0); b.o.location = p; b.o.hide_render = t < 1.6
    for o, x, y, z, k in O['mote']: o.location = (x + .2 * math.sin(.6 * t + k), y, z + .12 * math.sin(.8 * t + 3 * k)); o.hide_render = bool(t < 2.2 or math.sin(3 * t + 5 * k) < -.2)
    CAM.data.dof.aperture_fstop = 3.6 if t < 2.6 else 2.8; Z.fly(CAM, KEYS, t, .30)
    if t < 1.58: CAM.location[2] += rat
