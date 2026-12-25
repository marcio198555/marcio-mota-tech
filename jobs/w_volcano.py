"""Volcano: low over the lava, past a small dino with an empty bucket, up the slope and over the rim: corn swims in the crater. The volcano hiccups once, then it erupts: popcorn!
We are thrown back with it. Last picture: popcorn everywhere, the dino has a full bucket and one piece on his head."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_volcano import PROPS
from t_props_desert import datepalm
from t_sea import PROPS as P2
EVENTS = [(0, 'fire', 0, 'long, lava bubbles deep and soft, until the end'), (.15, 'whoosh', .6, 'rock passes'), (.5, 'sing', -.3, 'dino with the empty bucket, hopeful'), (.85, 'wind', 0, 'up the slope'), (1.2, 'bubble', 0, 'corn in the lava'), (1.32, 'pop', .1, 'one single popcorn: hiccup'), (1.5, 'thunder', 0, 'rumble, .2 s'), (1.64, 'pop', 0, 'the great popping, 20 quick pops until 2.4, loud to soft'), (1.7, 'whoosh', 0, 'we are thrown back'), (2.7, 'hop', .2, 'popcorn rains on the ground, light, until 3.3'), (3.02, 'boing', -.3, 'one lands on his head'), (3.15, 'giggle', -.3, 'dino'), (3.5, 'crunch', -.3, 'dino eats')]
DEPTH = (3.4, 40); N = S.NIGHT; CAST.update(PROPS); CAST['datepalm'] = datepalm; O = {}; rnd = random.Random(12); VX, VY, H = 0, 16, 4.1
KEYS = [(0, (1.55, -6.6, .50), (.45, -1.9, .42), 2.5), (.46, (.36, -3.30, .58), (-.54, -.95, .50), 2.4), (.95, (.45, .8, 1.35), (.15, 11, 3.2), 9), (1.36, (.05, 12.75, 5.45), (0, 16.1, 3.45), 3.6), (1.62, (0, 12.55, 5.6), (0, 16.1, 3.6), 3.6), (2.28, (.25, 1.8, 5.0), (0, 13, 4.7), 6), (2.88, (-.05, -5.4, 1.9), (-.30, 0, 1.55), 4), (3.6, (0, -8, 1.0), (0, 0, 2.94), 5.8), (4.2, (0, -8, 1.0), (0, 0, 2.94), 5.8)]
def lx(y): return .62 * np.sin(y * .42 + 2.2) * step(14.5, 6, y) + .22
def lw(y): return .30 + .10 * np.sin(y * 1.3) - .10 * step(5, 13, y)
def G(x, y):
    r = np.hypot(x - VX, y - VY) * (1 + .04 * np.sin(5 * np.arctan2(y - VY, x - VX))); cone_ = np.minimum(H * np.clip(1 - (r - 1.0) / 5.6, 0, 1.3) ** 1.7, H + .10 * np.exp(-((r - 1.12) / .16) ** 2))
    return cone_ - 1.2 * (1 - step(.62, 1.10, r)) + (.07 * np.sin(x * 1.4 + 1) * np.sin(y * 1.1) + .035 * np.sin(x * 3.1 + y * 2.3) + .16 * step(1.4, 3.4, np.abs(x))) * step(1.2, 3.5, r) - .13 * (1 - step(.7, 1.5, np.abs(x - lx(y)) / lw(y))) * step(1.2, 2, r)
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.2, 6); L = KEYS[-1]; at = lambda u, v, d: Z.spot(L, u, v, d); up = np.array(at(.5, .70, 30)) - np.array(L[1])
    if N: Z.sky([(-.25, '#D8483C'), (0, '#FF8A4C'), (.05, '#E4565A'), (.16, '#9A2F6B'), (.34, '#4E1F63'), (1, '#1C1242')], 1, [(up, '#FFB25E', 40, .34)], 52, ('#7A5AD0', '#C8506A', .62)); Z.sun(-150, 40, 1.7, '#C9BEFF', .1)
    else: Z.sky([(-.25, '#FFC98A'), (0, '#FFE6A6'), (.06, '#FFC890'), (.17, '#FF9C8A'), (.34, '#F07C98'), (.54, '#B95FA6'), (1, '#6E479C')], 1, [(up, '#FFF0B8', 40, .30)], 0, ('#D9A8E8', '#FFB79A', .74)); Z.sun(-62, 36, 4.6, '#FFDDB0', .06)
    def sheet(name, xs, ys): X, Y = np.meshgrid(xs, ys); z = G(X, Y); r = np.hypot(X - VX, Y - VY); c = mix(lin('#5A3350'), lin('#9A5B6E'), .45 + .55 * np.sin(X * 1.9 + 1.2 * np.sin(Y * 1.3)) * np.sin(Y * 1.7) * .6 + .25 * (z > .25)); c = mix(c, lin('#E8794E'), .55 * (1 - step(.9, 2.6, np.abs(X - lx(Y)) / lw(Y))) * step(1.3, 2, r)); c = mix(c, lin('#C96A5C'), step(2.6, 1.2, r) * .7); return Z.matt(S.grid('land_' + name, xs, ys, z, c, 'clay'), .7)
    sheet('a', np.concatenate([np.linspace(-9, -2.2, 40), np.linspace(-2.1, 2.3, 150), np.linspace(2.4, 9, 40)]), np.linspace(-9.5, 8, 330)); sheet('b', np.linspace(-9, 9, 260), np.linspace(7.9, 25, 250))
    xs, ys = np.linspace(-1.15, 1.15, 40), np.linspace(-9.5, 15.05, 700); X, Y = np.meshgrid(xs, ys); O['lava'] = S.grid('lava', xs, ys, 0 * X, np.zeros((*X.shape, 3)), 'sea'); S.GR['lava'] = (X * lw(Y) + lx(Y), Y); O['LZ'] = G(X * 0 + lx(Y), Y) + .055 - .05 * np.abs(X) ** 4; Z.shine(O['lava'], S.pick(.42, .85))
    pool = Toy('pool'); pool.lump('#F75A14', ell((0, 0, 0), (1, .10, 1)), rough=.05, freq=5, mat='gloss', paint=[('#FFB01E', [ball((x, 0, z), r) for x, z, r in ((.3, .2, .32), (-.35, -.1, .28), (.05, -.5, .3), (-.1, .55, .22))], .22)]); CAST['pool'] = lambda: pool; Z.shine(put('pool', (VX, VY, H - .66), .98, h=.04), S.pick(.45, .8)); CAST['corn'] = lambda: dotmesh('#FFD03C', 'gloss', .8); O['corn'] = [(put('corn', (0, 0, -9), .085, h=.12), .82 * math.sqrt(rnd.random()), rnd.uniform(0, 6.28), rnd.uniform(0, 6)) for _ in range(34)]
    for x, y, q, a in ((1.95, -5.1, .34, 0), (.98, -4.75, .16, 50), (-.35, -5.35, .20, 90), (1.30, -2.5, .30, 20), (-1.60, -1.5, .36, 200), (1.75, -.9, .42, 120), (.95, .6, .17, 40), (-1.05, 1.6, .26, 0), (2.4, 2.4, .5, 70), (-2.6, 2.0, .55, 130), (1.5, 5.5, .4, 0), (-1.5, 7, .42, 100), (.72, -3.35, .12, 10), (3.4, 6, .7, 30), (-3.7, 6, .75, 80)): put('rock', (x, y, float(G(x, y)) + q * .45), q, (0, 0, a), .03)
    for x, y, q, a in ((-2.3, 3.2, 1.0, 30), (-3.1, 4.4, 1.25, 150), (2.75, 4.0, 1.1, 80), (3.5, 5.6, 1.3, 0)): put('datepalm', (x, y, float(G(x, y)) + q * .95), q, (0, 0, a), .025)
    CAST['ash'] = lambda: _ash(P2['cloud'](), S.pick('#A9669F', '#6E3F86'))
    for u, v, d, q in ((.02, .075, 30, 3.0), (.26, .035, 34, 2.2), (.96, .095, 30, 3.0), (.74, .03, 34, 2.0)): Z.shine(put('ash', at(u, v, d), q, (0, 0, 0), .03), S.pick(.12, .08))
    CAST['puff'] = PROPS['popcorn2']; O['smoke'] = [put('puff', (0, 0, -9), 1, h=.03) for _ in range(4)]; Z.shine(O['smoke'][0], S.pick(.25, .12))
    # popcorn: everyone knows where to land
    O['pop'] = []; k = ('popcorn', 'popcorn2', 'popcorn3')
    for i in range(96):
        near = i < 58; u, v = rnd.uniform(-.05, 1.05), rnd.uniform(.86, 1.02); x, y, _ = Z.ground(L, u, v, 0) if near else (rnd.uniform(-4, 4), rnd.uniform(0, 9), 0); q = rnd.uniform(.070, .115) * (1 if near else 1.35)
        if near and (math.hypot(x + .76, y + 1.1) < .46 or math.hypot(x + .25, y + 1.3) < .30): x += .95
        T = rnd.uniform(1.0, 1.65) if near else rnd.uniform(.7, 1.4); O['pop'].append((put(k[i % 3], (0, 0, -9), q, h=.035), np.array([x, y, float(G(x, y)) + q * .55]), 1.60 + .34 * rnd.random() ** 1.5, T, rnd.uniform(2.2, 4.4), rnd.uniform(0, 6), rnd.uniform(-7, 7)))
    O['dino'], BK = Act('dino', .46), (-.25, -1.17, .235); O['bucket'] = put('bucket', BK, .235, (0, 0, 0), .016); O['full'] = [put(k[i % 3], (BK[0] + .115 * math.cos(i * 2.4) * (i > 0) * (1 if i < 6 else .5), BK[1] + .115 * math.sin(i * 2.4) * (i > 0) * (1 if i < 6 else .5), BK[2] + .135 + .07 * (i >= 6) + .045 * (i == 0)), .072, (i * 50, i * 80, 0)) for i in range(9)]; O['hat'] = put('popcorn3', (0, 0, -9), .125)
    for x, y, z, w in ((.5, -4.2, .55, 5), (.1, -1.0, .6, 7), (.6, 2.5, .8, 10), (0, 7, 1.4, 22), (VX, VY - .1, H + .5, 34)): Z.lamp((x, y, z), w * S.pick(.7, 1.3), '#FF8A3C', .25)
    Z.halo((VX, VY - .6, H + .2), 2.4, '#FF9A3E', S.pick(.20, .50)); S.area((-2.5, -8, 4), (-.3, -2, .4), 2.5, S.pick(75, 52), S.pick('#FFF0E0', '#FFC2A6'))
def _ash(t, c): t.lumps[0]['color'] = c; return t
def frame(i):
    t = i / FPS; X, Y = S.GR['lava']; s = (X - lx(Y)) / lw(Y); f = np.sin(Y * 2.6 + 5.2 * t + 1.6 * np.sin(s * 2.2 + Y * .7)) * .5 + .5; c = mix(lin('#FA4A10'), lin('#FFB21F'), f * (1 - .6 * np.abs(s))); c = mix(c, lin('#7A2E3A'), step(.80, 1.0, np.abs(s) + .10 * np.sin(Y * 7))); S.sheet(O['lava'], O['LZ'] + .012 * np.sin(Y * 5 + 4 * t + s * 3), c)
    boom = step(1.46, 1.62, t) * (t < 1.75)
    for o, r, a, k in O['corn']: a2 = a + .5 * t; o.location = (VX + r * math.cos(a2) + .02 * boom * math.sin(90 * t + k), VY + r * math.sin(a2), H - .52 + .035 * math.sin(6 * t + k) + .10 * boom * abs(math.sin(50 * t + k))); o.hide_render = t > 1.72
    for o, e, t0, T, h, k, w in O['pop']:
        u = (t - t0) / T; o.hide_render = u < 0
        if u < 1: p = np.array([VX + .5 * math.cos(k), VY - .3 + .5 * math.sin(k), H - .4]); q = p + (e - p) * max(u, 0) + np.array([0, 0, 4 * h * max(u, 0) * (1 - u)])
        else: q = e + np.array([0, 0, .10 * abs(math.sin((u - 1) * T * 11)) * math.exp(-(u - 1) * T * 7)])
        r = k + w * min(max(u, 0), 1) * T; o.location = q; o.rotation_euler = (r, .7 * r, k)
    if 1.32 < t < 1.62: o = O['hat']; w = t - 1.32; o.location = (.12 + .6 * w, 15.7, H - .4 + 5.6 * w - 15 * w * w); o.rotation_euler = (9 * w, 5 * w, 0); o.scale = (.13,) * 3; o.hide_render = False
    elif t > 2.5: u = min((t - 2.5) / .52, 1); b = .07 * abs(math.sin((t - 3.02) * 13)) * math.exp(-(t - 3.02) * 7) if t > 3.02 else 0; O['hat'].hide_render = False; O['hat'].scale = (.115,) * 3; O['hat'].location = (-.755, -.92 + .9 * (1 - u), .985 + 2.6 * (1 - u * u) + b); O['hat'].rotation_euler = (5 * (1 - u), 3 * (1 - u), .4)
    else: O['hat'].hide_render = True
    for j, o in enumerate(O['full']): o.hide_render = t < 2.62 + .035 * j
    k = 1 - .16 * math.exp(-(t - 3.02) * 8) * math.cos((t - 3.02) * 24) if t > 3.02 else 1; ch = math.sin(11 * t) * (t > 3.35); joy = step(2.5, 2.7, t) * (1 - step(3.3, 3.5, t))
    O['dino'].set((-.76, -.92, .0), 16 if t > 1.5 else 22, dict(head=(-10 * (t < 1.4) - 16 * joy * (t < 3.0) + 1.5 * ch, 0, 6 * math.sin(3 * t) * (t < 1.4)), armL=(-46 - 40 * joy * abs(math.sin(9 * t)), 0, 0), armR=(-20 - 60 * joy * abs(math.sin(9 * t + 1)), 0, 0)), sing=1 if .46 < t < .72 or 2.6 < t < 3.0 else .45 * (ch > .3), blink=max(A.blink(t, 1.8, .3), 1 if 3.02 < t < 3.22 else 0), squash=k)
    for j, o in enumerate(O['smoke']): a = (t / 5.2 + j / 4) % 1; q = (.32 + .62 * a) * min(1, a * 6) * max(.01, min(1, (1 - a) * 3)); o.location = (VX + .5 * math.sin(a * 5 + j) + .9 * a, VY, H + .1 + 2.4 * a); o.scale = (q * 1.15, q, q * .85); o.rotation_euler = (j, 2 * j + .3 * a, 0); o.hide_render = t < 2.6
    CAM.data.dof.aperture_fstop = 3.2 if t < 2.3 else 2.4; Z.fly(CAM, KEYS, t, .4)
