"""Ocean: from below we see two enormous orange feet that paddle like mad. We break through the surface: above it sits a giant rubber duck, calm as a queen.
She says quack, the wave lifts the small sailing boat onto her back. Last picture: open sea, the duck with her passenger, a buoy, gulls."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_ocean import PROPS
from t_sea import PROPS as P2
EVENTS = [(0, 'bubble', 0, 'under water, muffled, until 1.1'), (.1, 'drip', .3, 'fast paddling of two big feet, 6 per second, until 1.1'), (.45, 'whoosh', -.4, 'small fish pass the lens'), (1.12, 'splash', 0, 'through the surface'), (1.2, 'sea', 0, 'long, open sea until the end'), (1.3, 'birds', .4, 'two gulls'), (1.66, 'sing', .2, 'duck: one deep calm quack'), (2.12, 'boing', -.2, 'the wave throws the little boat up'), (2.2, 'sing', 0, 'boat: whee, .4 s'), (2.66, 'hop', .4, 'boat lands on her back'), (2.8, 'giggle', .4, 'boat'), (3.4, 'bell', -.5, 'buoy, soft')]
DEPTH = (3.2, 55); N = S.NIGHT; CAST.update(PROPS); CAST['cloud'] = P2['cloud']; O = {}; rnd = random.Random(3); QD = .80
KEYS = [(0, (-1.9, -4.9, -2.35), (.45, .7, -.62), 5.5), (.55, (-.75, -3.2, -1.75), (.62, 1.0, -.42), 4.2), (1.02, (-.75, -2.75, -.50), (.60, 1.0, .20), 3.9), (1.50, (-1.05, -2.45, .85), (.50, 1.0, .62), 3.7), (2.10, (-1.0, -2.9, 1.05), (.45, 1.0, .66), 4.0), (2.75, (-.30, -5.2, 1.20), (.40, .6, 1.25), 6), (3.6, (0, -8, 1.0), (0, 0, 2.94), 9), (4.2, (0, -8, 1.0), (0, 0, 2.94), 9)]
XS = np.concatenate([np.linspace(-34, -6, 36), np.linspace(-5.8, 5.8, 190), np.linspace(6, 34, 36)]); YS = np.concatenate([np.linspace(-9, 13, 400), np.linspace(13.2, 75, 150)]); XX, YY = np.meshgrid(XS, YS)
SEA = S.pick(('#1257C6', '#1C84EC', '#86DEFF', '#FFFFFF'), ('#12297A', '#2456BE', '#69B8EE', '#E4F2FF'))
def wave(x, y, t):
    far = np.clip((y - 4) / 40, 0, 1); ph = y * .92 + .60 * np.sin(x * .50 + .8) + .22 * np.sin(x * 1.15 - .6 * t) - 1.55 * t; roll = 1 - np.abs(np.sin(ph)) ** 1.15; return (.30 * (1 - .60 * far)) * roll + .055 * np.sin(x * 1.5 + 1.2 * t + y * .5) - .20, roll, far
def sea(t):
    z, roll, far = wave(XX, YY, t); c = mix(lin(SEA[1]), lin(SEA[0]), .25 + .75 * far); c = mix(c, lin(SEA[0]), np.clip(.55 - roll, 0, 1) * .9); c = mix(c, lin(SEA[2]), np.clip(roll - .45, 0, 1) * 1.1 * (1 - .8 * far)); foam = step(.80, .93, roll + .10 * np.sin(XX * 3.1 + 2 * np.sin(YY * .9) + .6 * t)) * step(-.35, .25, np.sin(XX * .9 + 1.3 * np.sin(YY * .55 + 1))) * (1 - step(0, .5, far)); c = mix(c, lin(SEA[3]), foam * .92)
    if N: lane = np.exp(-((XX + .6 + .19 * (YY + 8)) / (.35 + .055 * (YY + 9))) ** 2) * step(0, 8, YY + 6); c = mix(c, lin('#FFF3CF'), lane * np.clip((roll - .30) / .5, .10, 1) * .85)
    return z, c
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.0, 6); L = KEYS[-1]; at = lambda u, v, d: Z.spot(L, u, v, d); sun = at(.23, .125, 60); up = np.array(sun) - np.array(L[1])
    if N: Z.sky([(-.25, '#6FB6E0'), (0, '#E6F0E4'), (.06, '#9ED0EC'), (.20, '#4C86DC'), (.42, '#2546A6'), (1, '#111E5E')], 1, [(up, '#FFF4D2', 420, .55), (up, '#8FB6FF', 24, .30)], 54, ('#6C90FF', '#6F8FDC', .78)); Z.sun(-150, 38, 2.4, '#D6E2FF', .1)
    else: Z.sky([(-.25, '#D8EEFF'), (0, '#FFF7E2'), (.06, '#DDF1FF'), (.20, '#A2D8FF'), (.42, '#5AA9F8'), (1, '#1E62D8')], 1, [(up, '#FFF6CE', 300, .42), (up, '#FFFFFF', 18, .14)], 0, ('#A8D0FF', '#CFE6FF', .84)); Z.sun(-52, 42, 4.4, '#FFE6B8', .06)
    CAST['sunball'] = lambda: dotmesh(S.pick('#FFE88F', '#FFF9E2'), 'light'); Z.shine(put('sunball', sun, 2.6, h=.05), S.pick(.8, .95))
    O['sea'] = S.grid('sea', XS, YS, *sea(0)); Z.shine(O['sea'], S.pick(.10, .30))
    # under water: a bright skin below the waves, a deep blue behind, lamps, rays, bubbles, fish
    xs, ys = np.linspace(-9, 9, 150), np.linspace(-8, 13, 180); X, Y = np.meshgrid(xs, ys); O['skin'] = S.grid('skin', xs, ys, 0 * X, np.zeros((*X.shape, 3)), 'clay'); Z.shine(Z.matt(O['skin']), .85); xs, ys = np.linspace(-20, 20, 30), np.linspace(-14, .1, 60); X2, Y2 = np.meshgrid(xs, ys); c = mix(lin(S.pick('#0B3E9C', '#081D5C')), lin(S.pick('#1F9BE6', '#1F62B8')), step(-8, -1.5, Y2)); c = mix(c, lin(S.pick('#7FEDF0', '#5FB4E6')), step(-2.6, 0, Y2) * .85); d = S.grid('deep', xs, ys, 0 * X2, c, 'clay'); Z.shine(Z.matt(d), .9); d.rotation_euler = (math.radians(90), 0, 0); d.location = (0, 12, 0); O['under'] = [O['skin'], d]
    for p, w, q in (((-.6, -1.6, -.45), S.pick(230, 130), 3.2), ((2.6, 0, -.5), S.pick(120, 80), 2.5)): o = S.area(p, (p[0] + .4, p[1] + 1.6, -3), q, w, S.pick('#DFFFFB', '#A9D8FF')); o.visible_camera = o.visible_glossy = False; O['under'].append(o)
    o = S.area((-1.6, -4.6, -3.2), (.6, .9, -.4), 2, S.pick(120, 60), '#7FD8FF'); o.visible_camera = False; O['under'].append(o)
    for x, y, dx, w in ((-1.6, 3, -1.1, .5), (-.2, 4, -.7, .8), (1.6, 3.4, -.5, .45), (3.0, 5, -.9, .9)): O['under'].append(Z.beam((x, y, -.15), (x + dx, y, -6), w, w * 2.6, '#D8FFF6', S.pick(.42, .25)))
    CAST['bub'] = lambda: dotmesh('#D9FBFF', 'glass'); O['bub'] = [(put('bub', (0, 0, -30), 1, h=.12), rnd.uniform(-.7, 1.6), rnd.uniform(-2.2, 1.2), rnd.uniform(.02, .06), rnd.uniform(0, 1)) for _ in range(30)]; O['fish'] = [(put('fish', (0, 0, -30), q, h=.02), y, z, o_) for q, y, z, o_ in ((.17, -1.9, -1.35, 0), (.13, -1.3, -1.65, .55), (.15, -.7, -1.15, .95), (.12, -1.6, -1.05, 1.35), (.14, -.4, -1.75, 1.6))]
    O['duck'], O['boat'], O['buoy'] = Act('duck', QD), Act('boat', .30), put('buoy' + ('_lit' if N else ''), (0, 0, 0), .40); x, y, _ = Z.ground(L, .135, .945, -.05); O['bp'] = (x, y); O['splash'] = Z.Drops('bub', 34, (-.80, -1.5, .05), 1.08, .030, 2.6, 1.2, 6, 4, -.3); O['spl2'] = Z.Drops('bub', 30, (-.62, .35, .05), 2.12, .030, 2.2, .8, 6, 7, -.3)
    for u, v, d, q in ((.90, .115, 48, 3.5), (.62, .19, 56, 1.9), (.03, .215, 54, 2.2)): Z.shine(put('cloud', at(u, v, d), q, h=.02), S.pick(.20, .11))
    O['gull'] = [(Act('gull', q, .02), at(u, v, d), k) for u, v, d, q, k in ((.47, .115, 12, .50, 0), (.355, .185, 16, .46, 2), (.60, .085, 19, .46, 4))]
    if N: Z.shine(O['duck'].o, .16); Z.lamp((-.55, -1.1, 1.15), 15, '#FFDCA6', .2); O['lamp'] = [Z.lamp((x, y - .20, .75), 7, '#FFB45E', .08), Z.halo((x, y - .15, .72), .62, '#FFC25E', .75)]
    S.area((-4, -8, 4), (.4, .8, .5), 3, S.pick(150, 95), S.pick('#FFF6E4', '#C9DCFF'))
def frame(i):
    t = i / FPS; S.sheet(O['sea'], *sea(t)); p = Z.fly(CAM, KEYS, t, .5); zc = float(wave(p[0], p[1], t)[0]); wet = bool(p[2] < zc)
    for o in O['under']: o.hide_render = not wet
    O['sea'].hide_render = wet
    if wet:
        X, Y = S.GR['skin']; k = np.abs(np.sin(X * 2.3 + 1.4 * np.sin(Y * 1.7 + 1.3 * t) + t)) * np.abs(np.sin(Y * 2.6 + 1.2 * np.sin(X * 1.9 - t))); S.sheet(O['skin'], wave(X, Y, t)[0] - .02, mix(lin(S.pick('#36BDEB', '#2C74CC')), lin(S.pick('#EFFFFA', '#BFE8FF')), np.clip(1.25 - 2.6 * k, 0, 1) * .85))
    for o, x, y, q, s in O['bub']: a = (t * .55 + s) % 1; o.hide_render = not wet; o.location = (x + .06 * math.sin(9 * a + 6 * s), y, -3.1 + 3.0 * a); o.scale = (q * (.6 + .5 * a),) * 3
    for j, (o, y, z, s) in enumerate(O['fish']): o.hide_render = not wet; o.location = (-3.4 + 4.6 * t - .9 * s + .8, y - 1.0, z + .09 * math.sin(5 * t + j)); o.rotation_euler = (0, 0, math.radians(76 + 12 * math.sin(16 * t + j)))
    # the duck: calm above, busy below
    lg = (1.55, 1.15, 1.7) if wet else (.001,) * 3
    dx, dy = .70, 1.0; h = float(wave(dx, dy, t)[0]); q = 1 if 1.64 < t < 1.92 else 0; pad = 58 * math.sin(19 * t); lay = step(2.62, 2.72, t); sq = 1 - .10 * math.exp(-(t - 2.66) * 7) * math.cos((t - 2.66) * 20) if t > 2.66 else 1
    ya = -46 - 30 * step(2.3, 3.4, t); O['duck'].set((dx, dy, h + .07 - QD * .58), ya, dict(head=(-9 * q + 2.5 * math.sin(1.6 * t), 0, 3 * math.sin(1.3 * t)), jaw=(26 * q, 0, 0), wingL=(0, 0, 7 * q + 3 * math.sin(2 * t)), wingR=(0, 0, -7 * q - 3 * math.sin(2 * t)), legL=(pad, 0, 0, *lg), legR=(-pad, 0, 0, *lg)), blink=max(A.blink(t, 1.9, .5), .42), squash=sq, pitch=3 * math.sin(1.5 * t), roll=3.5 * math.sin(1.2 * t + 1))
    # the boat, first beside her, then on her back
    b0 = np.array([-.62, .35, float(wave(-.62, .35, t)[0]) - .07]); a = math.radians(ya); f = np.array([math.sin(a), -math.cos(a)]); b1 = np.array([dx - f[0] * .46 * QD, dy - f[1] * .46 * QD - .06, h + .07 + QD * .40]); u = min(max((t - 2.12) / .54, 0), 1); pos = b0 + (b1 - b0) * u + np.array([0, 0, 4 * .85 * u * (1 - u)]); fly_ = 0 < u < 1
    O['boat'].set(pos, 4 + 10 * u, dict(sail=(0, 6 * math.sin(3 * t), 0), flag=(0, 24 * math.sin(9 * t), 0)), sing=1 if fly_ or 1.28 < t < 1.6 else 0, blink=A.blink(t, 1.5, .2), roll=(10 * math.sin(2.4 * t) if t < 2.1 else 0) + (-26 * math.sin(math.pi * u * 2) if fly_ else 0) + 3 * math.sin(1.2 * t + 1) * (u >= 1), squash=1 - .22 * math.exp(-(t - 2.66) * 8) * math.cos((t - 2.66) * 22) if t > 2.66 else 1); O['boat'].o.hide_render = wet
    x, y = O['bp']; o = O['buoy']; o.location = (x, y, float(wave(x, y, t)[0]) + .27); o.rotation_euler = (math.radians(5 * math.sin(1.3 * t)), math.radians(8 * math.sin(1.1 * t + 1)), .3)
    for g, c, k in O['gull']: w = 26 * math.sin(2.6 * t + k); g.set((c[0] + .5 * math.sin(.35 * t + k), c[1], c[2] - g.q + .10 * math.sin(1.1 * t + k)), (-48, -40, 40)[k // 2], dict(wingL=(0, 0, w), wingR=(0, 0, -w)))
    O['splash'].set(t); O['spl2'].set(t); CAM.data.dof.aperture_fstop = 3.4 if t < 2.4 else 2.4
