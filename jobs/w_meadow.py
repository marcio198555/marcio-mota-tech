"""Meadow: through grass and poppies like a bee, up into the air, where one of the clouds is a sheep: it notices that it cannot fly, falls, bounces after us and eats a daisy.
Last picture: hill with windmill, flower bed below, sheep in the corner, and one more sheep still asleep among the clouds."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_sea import PROPS as P2
from t_props_meadow import PROPS
EVENTS = [(0, 'leaves', 0, 'long, grass brushes past the lens until 1.1'), (0, 'birds', .3, 'long, soft, until the end'), (.25, 'whoosh', -.6, 'big poppy passes'), (.45, 'sing', .4, 'ladybug, tiny oh'), (.7, 'whoosh', .6, 'daisy passes'), (1.1, 'wind', 0, 'out into the open air'), (1.62, 'pop', .1, 'head comes out of the cloud'), (1.74, 'pop', 0, 'legs come out'), (1.95, 'sing', .1, 'sheep: uh-oh'), (2.05, 'whistle', .1, 'falls, .35 s'),
  (2.4, 'boing', .1, 'first bounce, big'), (2.88, 'boing', -.1, 'second bounce'), (3.26, 'hop', -.4, 'lands and stays'), (3.45, 'crunch', -.4, 'bites off a daisy'), (3.9, 'crunch', -.4, 'chews')]
DEPTH = (2.4, 60); N = S.NIGHT; CAST.update(PROPS); CAST['cloud'] = P2['cloud']; rnd = random.Random(11); O = {}
def G(x, y): return .42 + .07 * np.sin(x * .9 + .5) + .06 * np.sin(y * .7 + x * .4) + .10 * step(1.0, 2.6, np.abs(x)) - .9 * step(1.8, 6.5, y)
def B(x, y): return -.5 + (1.40 + .30 * np.sin(x * .33 + 1.0)) * np.exp(-((y - 13) / 5.0) ** 2)
def C(x, y): return -1 + (3.3 + .9 * np.sin(x * .17 + 2.6)) * np.exp(-((y - 36) / 9) ** 2)
def D(x, y): return -2 + (8.4 + 2.0 * np.sin(x * .085 + 1.2) + .7 * np.sin(x * .21)) * np.exp(-((y - 78) / 16) ** 2)
def way(y): return .10 + .42 * np.sin(y * .62 + 2.5) * (1 + .04 * y) + .135 * np.maximum(y + 1, 0)
KEYS = [(0, (-1.15, -3.9, .62), (-.35, -1.0, .86), .75), (.6, (-.62, -2.55, .74), (.1, 1.5, 1.05), .9), (1.10, (-.15, -1.1, 1.45), (.26, 4.0, 2.75), 4.5), (1.86, (.12, 1.35, 2.70), (.28, 4.0, 2.90), 2.6), (2.42, (-.02, -1.5, 1.95), (.05, 2.4, 1.05), 4.2), (3.6, (0, -7, 1.22), (0, 3, 3.33), 6), (4.2, (0, -7, 1.22), (0, 3, 3.33), 6)]
def hill(name, xs, ys, f, lo, hi, path=0):
    X, Y = np.meshgrid(xs, ys); z = f(X, Y); c = mix(lin(lo), lin(hi), step(z.min(), z.max(), z) * .75 + .25 * np.sin(X * 1.1 + .8 * np.sin(Y * .9)) * np.sin(Y * .8 + 1))
    if path: d = np.abs(X - way(Y)) / (path * (1 + .12 * np.sin(Y * 2.1))); m = 1 - step(.70, 1.10, d); c = mix(c, lin('#F2D7A0'), m); z = z - .035 * m
    return S.grid('hill_' + name, xs, ys, z, c, 'clay')
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.6, 6); L = KEYS[-1]; at = lambda u, v, d: Z.spot(L, u, v, d); sun = at(.27, .10, 60); up = np.array(sun) - np.array(L[1])
    if N: Z.sky([(-.25, '#4E8FB0'), (0, '#F9E3AE'), (.06, '#BFE0BC'), (.19, '#57A9C6'), (.42, '#28579F'), (1, '#152460')], 1, [(up, '#FFF2CC', 420, .55), (up, '#8FE0FF', 24, .30)], 52, ('#6FA8FF', '#5A86C8', .85)); Z.sun(-150, 34, 2.6, '#CFE4FF')
    else: Z.sky([(-.25, '#F6F6CF'), (0, '#FDF9D4'), (.07, '#E4F8DC'), (.22, '#A3EBE2'), (.46, '#55C8EE'), (1, '#2C9CE0')], 1, [(up, '#FFF6C8', 300, .4)], 0, ('#B4DCFF', '#EEF0E2', .84)); Z.sun(-70, 34, 5.2, '#FFD798', .05)
    hill('d', np.linspace(-60, 60, 90), np.linspace(52, 80, 24), D, '#86CFC0', '#B9E9CF'); hill('c', np.linspace(-34, 34, 120), np.linspace(20, 38, 40), C, '#4FB98A', '#8EDD92'); hill('b', np.concatenate([np.linspace(-14, -2, 40), np.linspace(-1.9, 3.6, 190), np.linspace(3.8, 14, 34)]), np.linspace(4.4, 15, 200), B, '#46B152', '#98DB58', .50); hill('a', np.concatenate([np.linspace(-6, -1.6, 50), np.linspace(-1.55, 1.6, 170), np.linspace(1.7, 6, 48)]), np.linspace(-9, 7.6, 350), G, '#3FA94D', '#92D951', .30)
    m = Toy('sun'); m.lump(S.pick('#FFE88F', '#FFF9E2'), ball((0, 0, 0), .95), rough=0, mat='light', paint=[('#E6DFC8', [ell((x, y, .8), (q, q, .5)) for x, y, q in ((-.35, .30, .24), (.30, -.10, .30), (-.22, -.42, .17), (.34, .48, .13))], .10)] if N else ()); CAST['sunball'] = lambda: m; Z.shine(put('sunball', sun, 2.7, h=.04), S.pick(.8, .95))
    for u, v, d, q in ((.09, .165, 46, 3.2), (.50, .175, 58, 1.7), (.985, .205, 56, 1.8)): Z.shine(put('cloud', at(u, v, d), q, h=.02, own=True), S.pick(.16, .10))
    # mill, trees, specks of flowers on the hills
    x = 2.35; O['mill'] = put('windmill' + ('_lit' if N else ''), (x, 13, B(x, 13) + .82), .88, (0, 0, -16), .014, own=True); O['sails'] = Act('windmill' + ('_lit' if N else ''), .88); O['mill'].hide_render = True
    for x, y, q in ((-2.9, 13.0, .80), (-3.9, 12.2, 1.0), (4.4, 12.4, .85), (-1.9, 14, .55)): put('roundtree', (x, y, B(x, y) + q * .95), q, (0, 0, x * 50), .03)
    for x, y, q in ((-9.5, 34, 1.5), (-7.4, 35, 1.1), (8.5, 34, 1.4), (1.8, 35, 1.0), (10.8, 33, 1.0)): put('roundtree', (x, y, C(x, y) + q * .9), q, (0, 0, x * 50), .03)
    for c in ('white', '#FFD84A', '#FF8FB4', '#FF6A5E'): CAST['dot' + c] = lambda c=c: _dot(c)
    for i in range(260): y = rnd.uniform(9.2, 13.2); x = rnd.uniform(-5.5, 5.5); abs(x - way(y)) > .8 and put('dot' + rnd.choice(('white', 'white', '#FFD84A', '#FF8FB4', '#FF6A5E')), (x, y, B(x, y) + .02), rnd.uniform(.035, .06))
    # flower bed: thick in the corners, thin in the middle; nothing in the way of the camera
    fly_ = np.array([Z.flight(KEYS, t)[:3] for t in np.linspace(0, 1.4, 40)]); kinds = ['daisy', 'poppy', 'bluebell', 'buttercup', 'pinkdaisy', 'daisy', 'poppy']; n = 0; got = []; PL, PO = [], []
    def plant(kind, x, y, q, tilt=0): PL.append((x, y, float(G(x, y)) + 1.35 * q)); PO.append(put(kind, (x, y, float(G(x, y)) + q * .97), q, (rnd.uniform(-7, 7), rnd.uniform(-9, 9), rnd.uniform(-28, 28) + tilt), .02)); got.append((x, y))
    def head(P, kind, lean=0): z = float(G(P[0], P[1])); q = (P[2] - z) / 1.32; PL.append(P); PO.append(put(kind, (P[0], P[1] + .05 * q, z + q * .97), q, (0, 0, lean), .02)); got.append((P[0], P[1]))
    for u, v, k, q in ((.045, .985, 'poppy', .40), (.13, 1.03, 'daisy', .36), (.965, .975, 'daisy', .42), (.87, 1.02, 'poppy', .37), (.79, .99, 'bluebell', .33), (.99, .93, 'pinkdaisy', .36), (.70, 1.02, 'pinkdaisy', .28), (.30, 1.05, 'buttercup', .22)): x, y, _ = Z.ground(L, u, v, .46); plant(k, x, y, q)
    for k, x, y, q in (('poppy', -1.42, -2.75, .43), ('daisy', -.62, -3.05, .36), ('bluebell', -1.16, -2.5, .36), ('pinkdaisy', -.98, -1.6, .45), ('buttercup', -.38, -2.55, .33), ('poppy', .32, -1.2, .46)): plant(k, x, y, q)
    LP = Z.ahead(KEYS, .52, .70, .53, .80); head(LP, 'daisy', -12); O['LP'] = LP; BP = Z.spot(L, .885, .865, 3.5); head(BP, 'poppy', 10); O['BP'] = BP
    while n < 230:
        x, y = rnd.uniform(-2.6, 2.6), rnd.uniform(-4.8, 3.2); n += 1; d = np.abs(np.hypot(fly_[:, 0] - x, fly_[:, 1] - y)).min(); w = abs(x) / (.5 + .2 * (y + 7))
        if d < .22 or abs(x - way(y)) < .42 or rnd.random() > .25 + .75 * min(1, w) or min([9] + [math.hypot(x - a, y - b) for a, b in got]) < .16 or math.hypot(x + .54, y + 1.9) < .60: continue
        q = rnd.uniform(.20, .33); u, v, _ = Z.project(L, (x, y, float(G(x, y)) + 1.35 * q))
        if (.05 < u < .43 and .70 < v < .945 and y < -1.0) or (.40 < u < .66 and v < .93 and y < 0): continue
        plant(rnd.choice(kinds), x, y, q)
    for i in range(420):
        x, y = (rnd.uniform(-1.7, .6), rnd.uniform(-4.4, -.9)) if i < 170 else (rnd.uniform(-3.2, 3.2), rnd.uniform(-4.9, 3.6)); d = np.hypot(fly_[:, 0] - x, fly_[:, 1] - y).min()
        if d < .10 or abs(x - way(y)) < .36: continue
        q = rnd.uniform(.12, .24) * (.7 if y > -1 else 1); u, v, _ = Z.project(L, (x, y, float(G(x, y)) + 1.4 * q)); q *= .55 if (.06 < u < .42 and v < .93 and i >= 170) else 1; PL.append((x, y, float(G(x, y)) + 1.4 * q)); PO.append(put('tuft', (x, y, float(G(x, y)) + q * .96), (q, q, q), (0, 0, rnd.uniform(0, 360)), .03))
    global GONE; GONE = []                             # what would hide the sheep or the way in the last picture leaves while nobody looks
    for q, o in zip(PL, PO):
        u, v, d = Z.project(L, q)
        if d < 5.6 and ((.05 < u < .44 and v < .955) or (.42 < u < .64 and v < .965)): GONE.append(o)
    O['sheep'] = Act('sheep', .43); O['doze'] = Act('sheep', 2.4); Z.shine(O['sheep'].o, .07); O['lady'] = Act('ladybug', .085, .02); O['fly'] = Act('butterfly', .13, .02); O['fly2'] = Act('butterfly', .10, .02); O['food'] = put('daisy', (0, 0, -9), .13)
    v, _ = pose(O['doze'].r, face(0, 1, dict(head=(16, 0, 0), leg0=(-8, 0, 0), leg1=(6, 0, 0)))); p = at(.80, .118, 46); O['doze'].set((p[0], p[1], p[2] - 2.4), -20, dict(head=(20, 0, 6), leg0=(-12, 0, 0), leg1=(8, 0, 0), leg2=(6, 0, 0), leg3=(-8, 0, 0)), blink=1); Z.shine(O['doze'].o, S.pick(.34, .16))
    S.area((-6, -8, 7), (0, 2, 1), 5, S.pick(420, 120), S.pick('#CDEBFF', '#9FC4FF'))
    if N:
        x, y = 2.2, 12.2; Z.lamp((x, y, B(x, y) + .5), 40, '#FFB45E', .1); Z.halo((2.30, 12.3, B(2.35, 13) + .45), 1.1, '#FFB44E', .75); Z.lamp((-.2, -3.2, 1.25), 7, '#FFD27A', .1); Z.lamp((1.2, -2.6, 1.1), 6, '#FFD27A', .1); CAST['spark'] = lambda: _dot('#FFF3A0', 'light'); global FF; FF = []
        for i in range(22): u, v, d = (i * .381 + .07) % 1, .79 + .17 * ((i * .618) % 1), 3.2 + 6 * ((i * .27) % 1); p = at(u, v, d); FF.append((Z.shine(put('spark', p, .008 + .0016 * d, own=i == 0), 3), Z.halo(p, .10 + .022 * d, '#F7F08A', .6), p, rnd.uniform(0, 6)))
def _dot(c, mat='clay'): t = Toy('dot'); t.lump(c, ell((0, 0, 0), (1, .8, 1)), rough=0, mat=mat); return t
def frame(i):
    t = i / FPS
    for o in GONE: o.hide_render = t > 1.6
    CAM.data.dof.aperture_fstop = 5.5 if t < 1 else 3.4
    O['sails'].set((2.35, 13, B(2.35, 13) - .06), -16, dict(sails=(0, 0, -34 * t - 12)))
    w = 1 if .42 < t < .72 else 0; O['lady'].set((O['LP'][0] - .01, O['LP'][1] - .03, O['LP'][2] + .035), 14, dict(antL=(10 * math.sin(9 * t), 0, 0), antR=(10 * math.sin(9 * t + 1), 0, 0)), sing=w, blink=A.blink(t, 1.1, .2))
    f = 62 * math.sin(2 * math.pi * 4.2 * t); O['fly'].set((-.75 + 1.05 * t + .1 * math.sin(6 * t), -1.6 + 1.5 * t, 1.0 + .75 * t + .09 * math.sin(8 * t)), 25, dict(wingL=(0, f, 0), wingR=(0, -f, 0)), pitch=-38)
    if t > 2.2: q = Z.ground(KEYS[-1], .865, .955, .9); O['fly'].set((O['BP'][0], O['BP'][1] - .06, O['BP'][2] + .02), -28, dict(wingL=(0, 38 + 24 * math.sin(2.2 * t), 0), wingR=(0, -38 - 24 * math.sin(2.2 * t), 0)), pitch=-46)
    # the cloud that is a sheep
    a, b = A.spring((t - 1.62) * 1.0, 8, 20) if t > 1.62 else 0, A.spring(t - 1.74, 8, 20) if t > 1.74 else 0; a, b = max(a, .001), max(b, .001); start = np.array([.30, 4.0, 2.52]); hits = [(2.05, start), (2.40, np.array([.22, 2.7, G(.22, 2.7) + .02])), (2.88, np.array([-.18, .5, G(-.18, .5)])), (3.26, np.array([-.54, -1.75, G(-.54, -1.75)]))]; sq, pi = 1, 0
    if t < 2.05: q = start + np.array([.25 * math.sin(t * 1.3) * (t < 1.6), 0, .05 * math.sin(3 * t)]); run = 30 * math.sin(26 * t) * step(1.80, 1.9, t)
    elif t < 2.40: u = (t - 2.05) / .35; q = start + (hits[1][1] - start) * np.array([u, u, u * u]); sq = 1 + .12 * u; run = 40 * math.sin(30 * t)
    elif t < 3.26:
        k = 1 if t < 2.88 else 2; (t0, a0), (t1, a1) = hits[k], hits[k + 1]; u = (t - t0) / (t1 - t0); q = a0 + (a1 - a0) * u + np.array([0, 0, (1.15 if k == 1 else .55) * 4 * u * (1 - u)]); sq = 1 - (.38 if k == 1 else .28) * math.exp(-u * 9) * math.cos(u * 22); run = 25 * math.sin(20 * t); pi = 0
    else: q = hits[3][1]; w = t - 3.26; sq = 1 - .22 * math.exp(-w * 8) * math.cos(w * 24); run = 0
    z = 1 if N and t > 3.35 else 0; chew = math.sin(9 * t) if t > 3.45 else 0; nod = 22 * step(3.3, 3.42, t) * (1 - step(3.44, 3.6, t)); wob = 14 * math.sin(16 * t) * (1 if 1.8 < t < 2.05 else 0)
    legs = {f'leg{j}': (run * (1 if j in (0, 3) else -1), 0, 0, b, b, b) for j in range(4)}; O['sheep'].set(q, 24 * step(2.4, 3.3, t) + wob, dict(head=(nod + 3 * chew, 0, 2.5 * chew + 10 * z, a, a, a, 0, -.25 * (1 - min(a, 1)), -.30 * (1 - min(a, 1))), earL=(0, 0, -14 * math.sin(11 * t) * (t < 3.3)), earR=(0, 0, 14 * math.sin(11 * t) * (t < 3.3)), **legs), sing=1 if 1.93 < t < 3.0 else 0, blink=max(z, A.blink(t, .42, .02) if 1.7 < t < 1.95 else A.blink(t, 1.9, .3)), squash=sq)
    Z.fly(CAM, KEYS, t, .6, ((q[0] + .02, q[1], q[2] + .40), .55 * step(1.95, 2.12, t) * (1 - step(2.5, 3.1, t))))
    if t > 3.45: ya = math.radians(24); O['food'].location = (q[0] + .43 * .97 * math.sin(ya) + .10, q[1] - .43 * .97 * math.cos(ya) - .02, q[2] + .43 * .97 + .008 * chew); O['food'].rotation_euler = (math.radians(8), math.radians(74 + 5 * chew), math.radians(24))
    if N:
        for o, h, c, k in FF: q = (c[0] + .10 * math.sin(.9 * t + k), c[1], c[2] + .07 * math.sin(1.3 * t + 2 * k)); o.location = h.location = q
