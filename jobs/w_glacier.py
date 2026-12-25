"""Glacier: down the ice run, the camera flies backwards in front of a penguin who has been given a push. Through the ice gates, over the ramp, he believes for a moment that he can fly,
then head first into the snow. Last picture: two feet stick out of the snow, a chick looks at them and wonders."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_ice import PROPS
EVENTS = [(0, 'wind', 0, 'long, cold, high'), (.22, 'giggle', .3, 'second penguin'), (.38, 'pop', .2, 'gives him a push'), (.46, 'sing', 0, 'penguin: aaah, long, 1.3 s, rising'), (.5, 'whoosh', 0, 'long slide over ice until 1.8'), (.98, 'glass', .5, 'first ice gate'), (1.32, 'glass', -.5, 'second ice gate'), (1.82, 'boing', 0, 'over the ramp'), (1.95, 'twinkle', 0, 'he flies! .4 s'), (2.32, 'whistle', -.2, 'he falls'), (2.56, 'crunch', -.4, 'head first into the snow, soft and deep'), (3.05, 'sing', 0, 'chick: hm?'), (3.4, 'pop', -.4, 'one foot twitches')]
DEPTH = (3.0, 45); N = S.NIGHT; CAST.update(PROPS); O = {}; rnd = random.Random(6); L = (3.6, (0, -8, 1.0), (0, 0, 2.94), 5.8)
def xc(y): return 1.05 * np.sin((y - 1.2) * .56) * step(1.2, 4.0, y)
def zc(y): return .30 + .215 * np.maximum(y - 2.9, 0) + .52 * np.exp(-((y - 1.15) / .75) ** 2)
def wall(s): return .62 * step(.18, .92, np.abs(s)) + .05 * np.abs(s)
def ground_(x, y): return .06 * np.sin(x * 1.3 + .5) * np.sin(y * .9) + .05 * np.sin(y * 1.7 + x) + .22 * step(1.3, 3.4, np.abs(x))
def mount(x, y): d = np.abs(x - xc(y)); hill = (zc(y) + .62 * step(1.0, 3.2, y)) * step(-.2, 1.5, y); side = 1 - .75 * step(1.6, 6.5, np.abs(x)); z = hill * side + .10 * np.sin(x * .9 + y * .7) * step(2, 5, y); return np.where((d < .90) & (y > 1.0), np.minimum(z, zc(y) - .20), np.where((d < 1.25) & (y <= 1.0), -.2, z))
SLIDE = lambda t: 11.6 - 10.4 * np.clip((t - .42) / 1.42, 0, 1) ** 1.55
HEAP = (-.62, -1.75)
def hero(t):
    """Where the penguin is: on the run, then in the air."""
    if t < 1.84: y = float(SLIDE(t)); return np.array([float(xc(y)), y, float(zc(y))])
    u = min((t - 1.84) / .72, 1); a, b = np.array([0, 1.2, .84]), np.array([*HEAP, .55]); return a + (b - a) * u + np.array([0, 0, 1.75 * 4 * u * (1 - u) * (1 - .18 * u)])
def eye_(t):
    """Camera: backwards in front of him, then away to the last view."""
    lead = 2.3 + .5 * step(0, .5, t); q = hero(min(t, 2.0)); y = q[1] - lead; ride = np.array([float(xc(max(y, 1.2))) * .85 + .15 * q[0], y, float(zc(max(y, .4))) + .62 + .35 * step(1.5, 1.9, t)]); k = step(1.72, 3.6, t); k = 1 - (1 - k) ** 1.15; return ride * (1 - k) + np.array(L[1], float) * k
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.2, 6); at = lambda u, v, d: Z.spot(L, u, v, d); sun = at(.76, .60, 90) if not N else at(.72, .185, 60); up = np.array(sun) - np.array(L[1])
    if N: Z.sky([(-.25, '#7FC4E8'), (0, '#CDEBFA'), (.07, '#8CC3F2'), (.22, '#4377D6'), (.42, '#22409F'), (1, '#101C5E')], 1, [(up, '#F4FAFF', 420, .55), (up, '#8FC4FF', 24, .28)], 56, ('#6E96FF', '#7FA8F0', .80)); Z.sun(152, 36, 2.4, '#D3E4FF', .1); CAST['moonball'] = lambda: dotmesh('#F8FBFF', 'light'); Z.shine(put('moonball', sun, 2.3, h=.05), .95)
    else: Z.sky([(-.25, '#E8F4FF'), (0, '#FFF4E6'), (.06, '#EAF6FF'), (.20, '#B5E1FF'), (.42, '#6CBBF7'), (1, '#2F86E0')], 1, [(up, '#FFF3CF', 60, .34), (up, '#FFFBEA', 700, .55)], 0, ('#A9D2FF', '#E6EEFF', .80)); Z.sun(112, 26, 4.8, '#FFD9A6', .06)
    gx = lambda z, xs: np.gradient(z, axis=1) / np.gradient(xs)[None]
    xs, ys = np.concatenate([np.linspace(-13, -3, 30), np.linspace(-2.9, 2.9, 200), np.linspace(3, 13, 30)]), np.linspace(-.3, 15, 280); X, Y = np.meshgrid(xs, ys); z = mount(X, Y); Z.matt(S.grid('mount', xs, ys, z, mix(lin('#D5ECFF'), lin('#FFFFFF'), np.clip(.7 + .8 * gx(z, xs), 0, 1)), 'clay'), .55)
    xs, ys = np.linspace(-10, 10, 150), np.linspace(-9.5, 4, 220); X, Y = np.meshgrid(xs, ys); z = ground_(X, Y); Z.matt(S.grid('snow', xs, ys, z, mix(lin('#CFE8FF'), lin('#FFFFFF'), .55 + 3 * (z - .02)), 'clay'), .55)
    xs, ys = np.linspace(-.95, .95, 70), np.linspace(1.12, 14.2, 420); X, Y = np.meshgrid(xs, ys); z = zc(Y) + wall(X) * step(1.0, 3.2, Y) + .012 * np.sin(Y * 9 + X * 3); c = mix(lin('#3FA9EE'), lin('#C9F1FF'), step(.1, .95, np.abs(X)) * .85 + .22 * np.sin(X * 22 + np.sin(Y * 1.3)) * (np.abs(X) < .7)); run = S.grid('run', xs, ys, z, c, 'sea'); S.GR['run'] = (X + xc(Y), Y); S.sheet(run, z, c); Z.shine(run, S.pick(.06, .42))
    for u, d, q, k in ((.02, 24, 3.4, 1), (.17, 34, 4.3, 2), (.36, 48, 4.6, 3), (.62, 50, 4.4, 1), (.80, 38, 4.9, 2), (1.0, 26, 4.2, 3)): p = at(u, .80, d); Z.matt(put(f'iceberg{k if k > 1 else ""}', (p[0], p[1], q * .72), (q, q, q * .95), (0, 0, k * 70 + d), .022), .4)
    for u, v, s_, k in ((.10, .035, .36, ''), (.52, .005, .34, '2'), (.92, .045, .37, '')): put(f'icicles{k}', tuple(np.array(at(u, v, 3.2)) + np.array([0, 0, -.30])), s_, (0, 0, 180 if k else 0), .018)
    Z.shine(Z.matt(Z.bar((0, 1.02, .36), (1.94, .34, .90), '#8FD8FF', bevel=.09), .3), S.pick(.05, .30)); [put('icicles', (x_, .82, .46), (.34, .3, .30), h=.018) for x_ in (-.62, 0, .62)]
    ring = Toy('gate'); ring.lump('#BFEBFF', tor((0, 0, 0), .98, .13, (90, 0, 0)), keep(half((0, -.42, 0), (0, -1, 0)), .05), *[cone((1.0 * math.sin(a), 1.0 * math.cos(a) - .16, 0), .01, .07, .18, .01, k=.03) for a in np.linspace(-1.0, 1.0, 6)], *[ell((1.02 * math.sin(a), 1.02 * math.cos(a) + .06, 0), (.22, .13, .18)) for a in np.linspace(-1.1, 1.1, 7)], k=.05, rough=.012, paint=[('white', [ell((0, 1.35, 0), (1.2, .40, 1))], .2)]); CAST['gate'] = lambda: ring; O['gates'] = [put('gate', (float(xc(y)), y, float(zc(y)) + .52), 1.0, (0, 0, a), .025) for y, a in ((8.9, -14), (5.3, 16))]
    x, y, _ = Z.ground(L, .80, .945, .04); put('igloo' + ('_lit' if N else ''), (x, y, .52), .53, (0, 0, -24), .016); N and (Z.lamp((x - .16, y - .62, .22), 7, '#FFB45E', .08), Z.halo((x - .22, y - .60, .16), .42, '#FFC25E', .5))
    heap = Toy('heap'); heap.lump('white', ell((0, -.45, 0), (.95, .55, .80)), ell((.55, -.62, .2), (.5, .36, .5)), ell((-.55, -.60, .1), (.5, .40, .5)), k=.22, rough=.03, freq=4); CAST['heap'] = lambda: heap; put('heap', (*HEAP, .36), .46, h=.03); put('heap', (2.4, -1.3, .20), .5, (0, 0, 60)); O['scarf'] = put('scarf', (HEAP[0] + .20, HEAP[1] - .36, .42), .22, (-38, 24, 10), .02); put('heap', (-1.7, .3, .28), .6, (0, 0, 120))
    O['hero'], O['push'], O['chick'], O['feet'] = Act('penguin', .40), Act('penguin', .40), Act('penguin', .235, .02), Act('feet', .27)
    CAST['flake'] = lambda: dotmesh('#FFFFFF'); O['puff'] = Z.Drops('flake', 52, (*HEAP, .50), 2.55, .045, 2.5, 1.5, 6, 2); S.area((-3, -8, 4), (0, -2, .5), 3, S.pick(95, 60), S.pick('#EAF4FF', '#BBD2FF'))
    if N: Z.lamp((-.3, -3.4, .9), 4, '#FFCB8A', .12)
def frame(i):
    t = i / FPS; q = hero(t); y = q[1]
    for o in O['gates']: o.hide_render = t > 2.2
    # at the top: a look down, a push
    if t < .42: O['hero'].set(q + np.array([0, 0, .0]), 0, dict(head=(16 + 4 * math.sin(20 * t), 0, 0), wingL=(0, 0, 14 + 12 * math.sin(26 * t)), wingR=(0, 0, -14 - 12 * math.sin(26 * t))), blink=A.blink(t, .5, .32), pitch=6 * step(.34, .42, t))
    elif t < 1.84: k = step(.42, .62, t); w = 14 * math.sin(30 * t); dx = float(xc(y) - xc(y - .3)) / .3; O['hero'].set((q[0], q[1], q[2] - .40 * .46 * k), math.degrees(math.atan(dx)) * .8, dict(head=(-44 * k, 0, 5 * math.sin(11 * t)), wingL=(0, 0, 118 * k + w), wingR=(0, 0, -118 * k - w)), sing=1 if t > .46 else 0, pitch=62 * k, roll=-dx * 22)
    elif t < 2.56: u = (t - 1.84) / .72; f = 48 * math.sin(38 * t); O['hero'].set((q[0], q[1], q[2] - .15), 0, dict(head=(-40 * (1 - u), 0, 0), wingL=(0, 0, 88 + f), wingR=(0, 0, -88 - f)), sing=0 if .12 < u < .52 else 1, pitch=62 - 26 * math.sin(math.pi * min(1, u * 1.6)) + 118 * step(.55, 1, u))
    else: O['hero'].hide()
    j = step(.26, .38, t) * (1 - step(.44, .66, t)); O['push'].set((float(xc(12.3)) + .10, 12.35 - .30 * j, float(zc(12.3)) + .03 + .05 * abs(math.sin(16 * t)) * (t > .5)), 0, dict(wingL=(-70 * j, 0, 20 * (t > .5)), wingR=(-70 * j, 0, -20 * (t > .5))), sing=1 if t > .55 and math.sin(24 * t) > 0 else 0, pitch=16 * j); O['push'].o.hide_render = t > 2.2
    # what is left of him
    g = A.spring(t - 2.56, 7, 26) if t > 2.56 else 0; kick = 1 if t > 3.38 and t < 3.52 else 0; O['feet'].set((*HEAP, .30), 14, dict(legL=(8 * math.sin(9 * t) * (t < 3.2), 0, -10 + 12 * math.sin(14 * t) * (t < 3.2) + 5 * math.sin(1.9 * t)), legR=(-8 * math.sin(9 * t) * (t < 3.2), 0, 12 + 12 * math.sin(14 * t + 2) * (t < 3.2) - 14 * kick - 5 * math.sin(1.4 * t + 1))), squash=max(.3, g)); O['feet'].o.hide_render = O['scarf'].hide_render = t < 2.56; O['puff'].set(t)
    w = step(2.75, 3.05, t); O['chick'].set((.10 - .02 * w, -1.45, .05), 30 * w, dict(head=(12 * w, -10 * w, 15 * math.sin(1.7 * t) * w)), sing=1 if 3.05 < t < 3.18 else 0, blink=A.blink(t, 1.6, .5)); O['chick'].o.hide_render = t < 1.9
    p = eye_(t); k = step(2.62, 3.6, t); a = q + np.array([0, 0, .22]) if t < 2.56 else np.array([*HEAP, .7]); a = a + (np.array(L[2], float) - a) * k; CAM.location = p; S.aim(CAM, a); CAM.data.dof.focus_distance = float(np.linalg.norm(a - p)) if t < 2.56 else 5.7; CAM.data.dof.aperture_fstop = 3.2 if t < 2.4 else 2.6
