"""Daily: every day begins here. Past the striped balloon and down to the sea of clouds, where the sun still sleeps with a nightcap. The alarm balloon rings, the sun peeps with one eye, yawns,
and pop! the rays are there and it is day. By night the moon gets up instead and the stars come out. Last picture: a new morning over the clouds, balloons above."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_daily import PROPS
from t_sea import PROPS as P2
EVENTS = [(0, 'wind', 0, 'long, soft, high above the clouds'), (.1, 'fire', .3, 'balloon burner, one short breath'), (.45, 'giggle', .2, 'rabbit in the basket'), (.75, 'whoosh', 0, 'down to the clouds'), (1.3, 'sing', 0, 'sun snores, very soft, two breaths'), (1.62, 'bell', .4, 'alarm bell, quick ringing until 2.0'), (1.98, 'pop', 0, 'one eye opens'), (2.12, 'sing', 0, 'long yawn, .45 s, rising then falling'), (2.62, 'pop', 0, 'rays come out (by night: stars)'), (2.66, 'twinkle', 0, 'it is day'), (2.7, 'whoosh', -.3, 'nightcap flies away'), (3.3, 'hop', -.6, 'nightcap lands on a cloud')]
DEPTH = (3.0, 50); N = S.NIGHT; CAST.update(PROPS); CAST['cloud'] = P2['cloud']; O = {}; rnd = random.Random(2); L = (3.6, (0, -8, 1.0), (0, 0, 2.94), 8.4); at = lambda u, v, d: Z.spot(L, u, v, d); P0 = np.array(at(.80, .108, 8.6)); PB = np.array(at(.185, .095, 9.0)); W = lambda x, y, z: tuple(P0 + np.array([x, y, z]))
KEYS = [(0, W(-1.10, -2.5, -1.15), W(.02, 0, .0), 2.6), (.48, W(-.62, -1.55, -.92), W(.0, 0, -.32), 1.6), (.98, (.42, -3.9, 3.6), (.05, 1, 1.0), 5.5), (1.42, (.05, -4.5, 1.05), (.10, 1, .42), 5.2), (2.55, (.0, -4.15, .92), (.02, 1, .50), 4.9), (2.95, (0, -5.6, .95), (0, .8, 1.15), 6.5), (3.6, *L[1:]), (4.2, *L[1:])]
SUN = (0, 1.0)
def setup():
    S.tall(); global CAM, SKY; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.0, 6); up = np.array([0, 9, .15])
    if N: SKY = Z.sky([(-.25, '#E9A0B8'), (0, '#FFE0A8'), (.05, '#F3B4B8'), (.16, '#A987D8'), (.36, '#5B58BC'), (.6, '#2C3384'), (1, '#1B2163')], 1, [(up, '#FFF2D0', 26, .30)], 52, ('#8C8CFF', '#B08AD0', .74)); O['key'] = Z.sun(-40, 40, 1.6, '#C9CCFF', .1)
    else: SKY = Z.sky([(-.25, '#FFD9A6'), (0, '#FFF3BE'), (.05, '#FFE0AE'), (.15, '#FFC2B4'), (.30, '#F3B1D6'), (.50, '#B9A6F4'), (1, '#6F8BF0')], 1, [(up, '#FFF3B0', 22, .42)], 0, ('#C4C4FF', '#FFD5C4', .84)); O['key'] = Z.sun(-48, 36, 4.2, '#FFE2AE', .07)
    m = S.grid('mist', np.linspace(-60, 60, 8), np.linspace(-12, 80, 8), np.full((8, 8), -1.25), np.tile(lin(S.pick('#FFF1E4', '#C9B0E6')), (8, 8, 1)), 'clay'); Z.shine(Z.matt(m), .25)
    # sea of clouds, row by row; in the middle there is room for the face
    O['c'] = []
    for y, vt, s in ((-5.2, .965, .62), (-4.2, .945, .70), (-3.0, .925, .85), (-1.6, .905, 1.0), (-.1, .885, 1.15), (2.6, .862, 1.5), (5.5, .846, 1.9), (10, .832, 2.6), (17, .820, 3.6), (28, .810, 5.0), (44, .802, 7.0)):
        d = y + 8; w = d * .2025 + 1.3 * s; n = int(2 * w / (1.0 * s)) + 1
        for i in range(n):
            x = -w + (i + .5) * 2 * w / n + rnd.uniform(-.15, .15) * s; mid = math.exp(-(x / 1.05) ** 4) if y < 1 else 0; y_ = y + rnd.uniform(-.30, .30) * s * (y > 1); v = vt - .012 * min(1.6, abs(x) / (d * .2)) * (y < 3) + rnd.uniform(-.008, .012); zt = 1 - (v - .80) * .81 * d - mid * (.50 if y > -2 else .34 if y > -4 else .13); q = s * rnd.uniform(.88, 1.15)
            O['c'].append((put('cloud', (x, y_, zt - .70 * q), (q, q * .9, q), (0, 0, rnd.uniform(-35, 35)), .02), x, rnd.uniform(0, 6), s))
    Z.shine(O['c'][0][0], S.pick(.13, .12)); O['sun'] = Act('moony' if N else 'sunny', .95); Z.shine(O['sun'].o, S.pick(.42, .50)); O['cap'] = put('nightcap', (0, 0, -9), .60, h=.018)
    O['b1'] = [put('balloon', tuple(P0), .50, (0, 0, 12), .014)]; O['hare'] = Act('rabbit', .105, .02); O['b2'], O['bell'] = put('balloon2', (0, 0, -9), .46, h=.016), Act('bell', .25); O['b3'] = put('balloon3', at(.50, .062, 16), .55, h=.02); O['b4'] = put('balloon3', at(.985, .205, 24), .50); O['p3'], O['p4'] = np.array(at(.50, .062, 16)), np.array(at(.985, .205, 24))
    O['glow'] = Z.lamp((0, -.45, 1.1), 1, S.pick('#FFC04A', '#FFF0C8'), .4)
    if N: O['stars'] = [(put('star', at(u, v, d), .01, (0, 0, 0), .03), q, a) for u, v, d, q, a in ((.14, .735, 9, .10, 12), (.30, .69, 10, .075, -14), (.86, .72, 9, .11, -10), (.70, .675, 10, .07, 20), (.36, .10, 12, .10, 8), (.62, .135, 12, .13, -16), (.05, .20, 11, .10, 10), (.95, .055, 11, .10, 0))]; Z.shine(O['stars'][0][0], .8)
def frame(i):
    t = i / FPS; day = .5 * step(1.9, 2.2, t) + .5 * step(2.6, 2.75, t); g = .62 + .38 * day
    for n in SKY.node_tree.nodes:
        if n.type == 'BACKGROUND': b = n.get('k', None); n['k'] = b = n.inputs[1].default_value if b is None else b; n.inputs[1].default_value = b * (g if n.name != 'Background' else .84 + .16 * day)
    e = O['key'].data; e['k'] = e.get('k', e.energy); e.energy = e['k'] * (.40 + .60 * day); O['glow'].data.energy = S.pick(46, 34) * (.25 + .75 * day)
    for o, x, a, s in O['c']: o.location.x = x + .10 * s * math.sin(.32 * t + a)
    # the sun: asleep, one eye, yawn, day
    br = math.sin(5.2 * t); yawn = step(2.10, 2.24, t) * (1 - step(2.46, 2.60, t)); r = A.spring(t - 2.60, 7, 15) if t > 2.60 else 0; up_ = -.12 + .06 * step(1.95, 2.1, t) + .12 * yawn + .29 * r; shake = 2.5 * math.sin(40 * t) * (1.62 < t < 1.98); one = step(1.96, 2.02, t); two = step(2.02, 2.08, t); sh = 1 - max(yawn, 0)
    big = (0, 0, 0, 1.7, 2.0, 1) if yawn > .05 else None; eL, eR = max(.08, one * sh * (1 - A.blink(t, 1.55, .3))), max(.08, two * sh * (1 - A.blink(t, 1.55, .3))); B = dict(eyeL=(0, 0, 0, 1, eL, 1), eyeR=(0, 0, 0, 1, eR, 1), rays=(0, 0, 5 * math.sin(.8 * t) + 24 * (1 - min(r, 1)), *((.52 + .48 * r,) * 3)))
    if yawn > .05: B['mouth'] = (0, 0, 0, .6 + 1.0 * yawn, .3 + 1.6 * yawn, 1)
    sq = 1 + .035 * br * (t < 1.62) + .10 * yawn - .10 * (math.exp(-(t - 2.6) * 6) * math.cos((t - 2.6) * 18) if t > 2.6 else 0); O['sun'].set((SUN[0], SUN[1], up_ - .95 + .02), 0, B, sing=yawn, blink=0, squash=sq, roll=shake)
    top = np.array([SUN[0] - .13, SUN[1] - .10, up_ + .95 * (.86 * (2 * sq - 1)) + .06])
    if t < 2.62 or N: O['cap'].location = top; O['cap'].rotation_euler = (math.radians(-10), math.radians(-14 + shake + 3 * br), 0)
    else: u = min((t - 2.62) / .70, 1); e_ = np.array(at(.185, .862, 7.3)); a = np.array([-.13, .9, 1.62]); O['cap'].location = a + (e_ - a) * u + np.array([0, 0, 1.15 * 4 * u * (1 - u)]); O['cap'].rotation_euler = (math.radians(-10 + 20 * u), math.radians(-14 - 346 * u + 0 * u), .2 * u); O['cap'].scale = (.60 - .16 * u,) * 3
    # balloons
    d = np.array([.05 * math.sin(.9 * t), 0, .05 * math.sin(1.2 * t)]); O['b1'][0].location = P0 + d; O['hare'].set(P0 + d + np.array([0, -.015, -.50 + .02]), -22 if t < 1 else 0, dict(earL=(0, 0, 8 * math.sin(9 * t)), earR=(0, 0, -8 * math.sin(9 * t + 1))), sing=1 if .42 < t < .7 else 0)
    a0, a1 = np.array([1.75, -.5, 3.4]), np.array([.66, -.5, 1.86]); q = a0 + (a1 - a0) * step(1.12, 1.60, t); q = q + (PB - q) * step(2.60, 3.55, t) + np.array([0, 0, .04 * math.sin(2.2 * t)]); ring = 1 if 1.60 < t < 2.02 else 0; O['b2'].location = q; O['b2'].rotation_euler = (0, math.radians(5 * math.sin(26 * t) * ring + 3 * math.sin(1.1 * t)), .3); O['bell'].set(q + np.array([0, 0, -.46 - .25 * 1.88]), 0, dict(head=(0, 0, 30 * math.sin(30 * t) * ring + 3 * math.sin(1.6 * t))), sing=ring, blink=A.blink(t, 1.7, .1))
    O['b3'].location = O['p3'] + np.array([.10 * math.sin(.5 * t), 0, .10 * math.sin(.8 * t)]); O['b4'].location = O['p4'] + np.array([0, 0, .14 * math.sin(.7 * t)])
    if N:
        for j, (o, z, a) in enumerate(O['stars']): s = A.spring(t - 2.62 - .05 * j, 7, 16) if t > 2.62 + .05 * j else .001; o.scale = (max(.001, z * s * (1 + .06 * math.sin(2.5 * t + j))),) * 3; o.rotation_euler = (0, math.radians(a + 5 * math.sin(1.1 * t + j)), 0)
    CAM.data.dof.aperture_fstop = 3.6 if t < 1 else 2.6; Z.fly(CAM, KEYS, t, .3)
