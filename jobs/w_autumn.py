"""Autumn: we race downhill behind a prickly ball that gets bigger and bigger, because every leaf on the way sticks to it. Bump, against the big pumpkin: the leaves fly, and out comes a dizzy hedgehog
with an apple, a mushroom and half the forest on his back. Last picture: he wears it proudly. Pumpkins (lanterns by night), red and golden trees, leaves in the upper corners."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_autumn import PROPS
from t_props_forest import shroom
EVENTS = [(0, 'wind', 0, 'autumn wind, until the end, soft'), (0, 'leaves', 0, 'the ball rolls through dry leaves, faster and faster, until 1.9'), (.28, 'whoosh', -.7, 'tree passes'), (.62, 'whoosh', .7, 'tree passes'), (.72, 'boing', 0, 'ball jumps over a bump'), (1.02, 'whoosh', -.7, 'tree passes'), (1.92, 'boing', -.3, 'bump against the pumpkin, big and round'), (1.95, 'leaves', -.2, 'leaves fly in all directions, .8 s'), (2.08, 'pop', -.3, 'hedgehog comes out'), (2.2, 'twinkle', -.3, 'dizzy'), (2.62, 'sing', -.3, 'hedgehog: oh!'), (3.1, 'giggle', -.3, 'hedgehog'), (3.45, 'hop', .2, 'one last leaf lands')]
DEPTH = (3.6, 45); N = S.NIGHT; CAST.update(PROPS); CAST['mush'] = shroom; O = {}; rnd = random.Random(71); L = (3.6, (0, -8, .75), (0, 0, 2.694), 6.5); at = lambda u, v, d: Z.spot(L, u, v, d); P, QH = (-.74, -1.35), .66
slope = lambda y: .27 * np.maximum(0, -(np.asarray(y, float) + 9.2)) ** 1.02
def G(x, y): w = step(1.2, 2.6, np.abs(x)); return slope(y) + .05 * np.sin(x * 1.2 + .5) * np.sin(y * .9) + .22 * w + .06 * np.sin(y * 1.7 + x) * w + .25 * step(5, 9, y)
ROLL = [(0, (.10, -25.6, .30)), (.45, (.42, -20.2, .36)), (.90, (-.34, -13.6, .43)), (1.35, (.16, -7.2, .53)), (1.72, (-.42, -2.6, .59)), (1.92, (P[0], -.98, .62))]
KEYS = [(0, (-.25, -29.4, 6.9), (.15, -25, 5.0), 4.4), (.45, (.05, -24.0, 5.25), (.25, -19.5, 3.35), 4.4), (.90, (.12, -17.6, 3.25), (-.15, -13, 1.55), 4.4), (1.35, (.05, -11.9, 1.62), (-.05, -6.5, .60), 4.9), (1.92, (-.30, -6.6, .98), (-.62, -1.2, .62), 5.2), (2.40, (-.44, -5.7, .94), (-.68, -1.3, .70), 4.4), (2.75, (-.40, -5.8, .94), (-.66, -1.3, .72), 4.5), L, (4.2, *L[1:])]
SPOTS = [('maple2', -.50, .44, -.02, .21, -30, 30), ('maple3', .44, .50, -.04, .20, 26, -26), ('maple', -.70, .08, -.02, .19, -62, 50), ('maple2', .70, .10, -.06, .20, 64, -50), ('maple', .02, .66, -.16, .22, 4, 0), ('maple3', -.62, -.34, .06, .16, -90, 40)]
def hill(name, xs, ys, f, lo, hi, haze=0): X, Y = np.meshgrid(xs, ys); z = f(X, Y); c = mix(lin(lo), lin(hi), np.clip(step(z.min(), z.max(), z) * .6 + .25 + .25 * np.sin(X * .9 + np.sin(Y)) * np.sin(Y * .8), 0, 1)); c = mix(c, lin(S.pick('#FFF0D2', '#A2689C')), haze); return Z.matt(S.grid('hill_' + name, xs, ys, z, c, 'clay'), .7)
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.0, 6)
    if N: moon = at(.66, .195, 60); up = np.array(moon) - np.array(L[1]); Z.sky([(-.25, '#E0785A'), (0, '#FFB46E'), (.05, '#E88468'), (.14, '#A4528C'), (.30, '#54358E'), (.55, '#282468'), (1, '#17184A')], 1, [(up, '#FFDDA0', 420, .55), (up, '#FFA870', 18, .20)], 50, ('#8478E8', '#D0806E', .66)); Z.sun(150, 38, 2.0, '#FFDCC0', .1); CAST['moonball'] = lambda: dotmesh('#FFE9BE', 'light'); Z.shine(put('moonball', moon, 2.5, h=.05), .9)
    else: Z.sky([(-.25, '#FFE2A6'), (0, '#FFF3CE'), (.05, '#FFEBC6'), (.14, '#E4EED8'), (.30, '#A4DBE8'), (.55, '#62B9E4'), (1, '#3E97D4')], 1, [(np.array([5, 9, 4]), '#FFE9B0', 9, .20)], 0, ('#C6E4F4', '#FFE6C2', .80)); Z.sun(54, 34, 4.9, '#FFD592', .06)
    hill('d', np.linspace(-60, 60, 90), np.linspace(50, 80, 22), lambda x, y: -2 + (7.0 + 1.8 * np.sin(x * .09 + 2)) * np.exp(-((y - 76) / 15) ** 2), '#E08A4A', '#F7B45E', .62); hill('c', np.linspace(-36, 36, 120), np.linspace(20, 40, 36), lambda x, y: -1 + (3.0 + .8 * np.sin(x * .19 + .6)) * np.exp(-((y - 37) / 9) ** 2), '#C9682F', '#F2A23E', .30); hill('b', np.linspace(-16, 16, 150), np.linspace(7.4, 17, 60), lambda x, y: -.6 + (1.75 + .30 * np.sin(x * .36 + 2.2)) * np.exp(-((y - 15) / 5.2) ** 2), '#B8782E', '#EDB84A', .08)
    xs, ys = np.concatenate([np.linspace(-9, -3.1, 30), np.linspace(-3, 3, 130), np.linspace(3.1, 9, 30)]), np.concatenate([np.linspace(-33, -9, 190), np.linspace(-8.9, 9, 200)]); X, Y = np.meshgrid(xs, ys); z = G(X, Y); c = mix(lin('#9FB043'), lin('#E3B94C'), .5 + .5 * np.sin(X * 1.5 + 1.2 * np.sin(Y * .8)) * np.sin(Y * 1.2 + .5)); way = 1 - step(.5, 1.15, np.abs(X - .25 * np.sin(Y * .5)) + .8 * step(-7, -3, Y)); c = mix(c, lin('#E9C58A'), way * .85); Z.matt(S.grid('ground', xs, ys, z, c, 'clay'), .7)
    T = ('atree', 'atree2', 'atree3'); k = 0
    for i in range(20): y = -31 + 2.25 * (i // 2) + rnd.uniform(-.3, .3); s = 1 if i % 2 else -1; q = rnd.uniform(1.0, 1.5); x = s * rnd.uniform(1.75, 2.5); y < -9.3 and put(T[i % 3], (x, y, float(G(x, y)) + q * .95), q, (0, 0, i * 50), .03)
    for n, x, y, q in (('atree2', -2.7, 2.6, 1.05), ('atree', 2.75, 2.9, 1.10), ('atree3', -1.75, 5.6, .85), ('atree2', 1.9, 6.0, .85), ('atree3', 4.2, 5.0, 1.2), ('atree', -4.4, 5.2, 1.25), ('atree', .2, 13.6, .75), ('atree3', -3.0, 14.2, .95), ('atree2', 2.5, 13.8, .9), ('atree', 5.2, 14.5, 1.1), ('atree2', -5.8, 14, 1.1)): put(n, (x, y, (float(G(x, y)) if y < 9 else -.6 + 1.75 * math.exp(-((y - 15) / 5.2) ** 2)) + q * .93), q, (0, 0, x * 50), .03)
    Z.plain(*T)
    for i, x in enumerate((-2.1, -1.28, .95, 1.77, 2.59)): put('picket', (x, 1.7 + .05 * i, float(G(x, 1.7)) + .36), .42, (0, 0, (4, -3, 3, -4, 5)[i]), .02)
    pk = 'kuerbis' + ('_lit' if N else ''); O['big'] = Act('kuerbis', .56, .02)
    for x, y, q, a in ((1.05, -.95, .46, -16), (1.42, -1.62, .27, -26), (.72, -1.62, .19, 12)): put(pk, (x, y, q * .86), q, (0, 0, a), .02); N and (Z.halo((x - .05, y - q * 1.0, q * .55), q * 1.3, '#FF9A2E', .16), Z.lamp((x - .05, y - q * 1.6, q * .35), 13 * q, '#FF9A2E', .1))
    M = ('maple', 'maple2', 'maple3')
    for i in range(420):
        x, y = (rnd.uniform(-2.6, 2.6), rnd.uniform(-31, -8.5)) if i < 230 else (rnd.uniform(-2.8, 2.8), rnd.uniform(-5.4, 3.5)); put(M[i % 3], (x, y, float(G(x, y)) + .018), rnd.uniform(.055, .095), (-90 + rnd.uniform(-16, 16) + math.degrees(math.atan(float(slope(y - .1) - slope(y + .1)) / .2)), rnd.uniform(-14, 14), rnd.uniform(0, 360)), .06)
    q_ = lambda *a: [at(*k) for k in a]
    for pts, r0, n in ((q_((-.06, .06, 5.9), (.10, .070, 5.7), (.25, .10, 5.5), (.36, .155, 5.4)), .050, 24), (q_((-.05, .165, 5.8), (.04, .18, 5.6), (.11, .22, 5.5)), .030, 9), (q_((1.06, .045, 5.9), (.92, .06, 5.7), (.77, .085, 5.5), (.67, .13, 5.4)), .050, 24), (q_((1.05, .165, 5.8), (.96, .18, 5.6), (.89, .225, 5.5)), .030, 9)):
        B = Z.limb(pts, r0, .010, '#6E4632'); [put(M[(j * 7) % 3], tuple(B[int(rnd.uniform(.05, 1) * (len(B) - 1))] + np.array([rnd.uniform(-.13, .13), rnd.uniform(-.16, .04), rnd.uniform(-.14, .10)])), rnd.uniform(.12, .18), (rnd.uniform(-25, 15), 180 + rnd.uniform(-60, 60), rnd.uniform(-25, 25)), .05) for j in range(n)]
    O['hog'], O['ball'] = Act('hedgehog', QH, .014), put('hogball', (0, 0, -9), .4, h=.018); O['stick'] = []
    for i in range(54): y = 1 - 2 * (i + .5) / 54; s = math.sqrt(1 - y * y); a = i * 2.39996; O['stick'].append((put(M[i % 3], (0, 0, -9), .15, h=.05), np.array([s * math.cos(a), s * math.sin(a), y]), .10 + 1.55 * ((i * .618) % 1), rnd.uniform(0, 6.28), np.array([rnd.uniform(-2.2, 2.2), rnd.uniform(-3.6, .6), rnd.uniform(.8, 3.6)])))
    O['on'] = [(put(n, (0, 0, -9), q), x, y, z, a, b) for n, x, y, z, q, a, b in SPOTS]; O['ap'], O['mu'], O['last'] = put('apfel', (0, 0, -9), .125, h=.03), put('mush', (0, 0, -9), .125, h=.03), put('maple', (0, 0, -9), .12)
    O['rain'] = [(put(M[i % 3], (0, 0, -9), rnd.uniform(.065, .095)), (rnd.uniform(.02, .22) if i % 2 else rnd.uniform(.78, .98)), rnd.uniform(4.6, 7.5), rnd.random(), rnd.uniform(0, 6)) for i in range(12)]
    S.area((-.6, -7.6, 3.2), (-.5, -1.4, .6), 2.2, S.pick(40, 44), S.pick('#FFF4E2', '#FFD2A4'))
def frame(i):
    from mathutils import Matrix, Vector
    t = i / FPS; hitw = t - 1.92; hit = math.exp(-hitw * 6) * math.cos(hitw * 20) if hitw > 0 else 0; b = track(ROLL, min(t, 1.92)); r = float(b[2]); hop = .42 * 4 * (lambda u: u * (1 - u))(min(max((t - .72) / .26, 0), 1)); c = np.array([b[0], b[1], float(G(b[0], b[1])) + r * .98 + hop]); th = sum(abs(track(ROLL, min(j * .02, 1.92))[1] - track(ROLL, max(0, j * .02 - .02))[1]) / float(track(ROLL, min(j * .02, 1.92))[2]) for j in range(1, int(t / .02) + 1)); R = Matrix.Rotation(-th, 3, 'X') @ Matrix.Rotation(.35 * math.sin(3 * t), 3, 'Y')
    o = O['ball']; o.hide_render = t >= 1.97; o.location = c; o.scale = (r / .80,) * 3; o.rotation_euler = R.to_euler()
    for o, d, t0, k, v in O['stick']:
        if t < 1.95: o.hide_render = t < t0; n = R @ Vector(d); o.location = c + np.array(n) * r * .98; o.rotation_euler = (n.to_track_quat('Y', 'Z').to_matrix() @ Matrix.Rotation(k, 3, 'Y')).to_euler(); o.scale = (.15 + .06 * r,) * 3
        else: e = t - 1.95; g = (1 - math.exp(-2.4 * e)) / 2.4; n = R @ Vector(d); o.location = c + np.array(n) * r + v * g * 1.5 + np.array([.10 * math.sin(6 * e + k), 0, -.55 * e * e]); o.rotation_euler = (6 * e + k, 4 * e + k, 2 * e); o.hide_render = bool(e > 1.15 or o.location.z < .02)
    # the pumpkin takes the bump
    x, y = P[0] - .06, -.10; O['big'].set((x, y, -.02), 8, squash=1 - .13 * hit, pitch=-9 * hit); O['big'].o.location.z -= .06
    # the hedgehog
    h = O['hog']; g = A.spring(t - 1.97, 8, 20) if t > 1.97 else .1; w = t - 2.0; dz = math.exp(-1.5 * max(w, 0)) * math.sin(9 * w) if t < 3.0 else 0; idle = step(2.9, 3.3, t); br = .012 * math.sin(2.1 * t)
    h.set((P[0], P[1], .01), 10 + 24 * dz, dict(head=(-3 * idle, 0, 15 * dz + 3 * math.sin(1.2 * t) * idle), earL=(0, 0, 8 * dz), earR=(0, 0, 8 * dz), armL=(0, 0, 34 * step(3.0, 3.3, t) + 20 * abs(dz)), armR=(0, 0, -34 * step(3.0, 3.3, t) - 20 * abs(dz))), sing=1 if 2.60 < t < 2.85 or 3.08 < t < 3.2 else 0, blink=max(1 if 2.02 < t < 2.36 else 0, A.blink(t, 1.6, .5)), squash=(.62 + .38 * g) * (1 + br), roll=5 * dz); h.o.hide_render = t < 1.97
    for o, x, y, z, a, k in O['on']: o.hide_render = t < 1.99; o.location = h.at(x, y, z); o.rotation_euler = (math.radians(-24), math.radians(a), math.radians(k * .5))
    for o, x, y, z, a in ((O['ap'], .27, .70, -.10, -12), (O['mu'], -.26, .76, -.12, -20)): o.hide_render = t < 1.99; o.location = h.at(x, y, z); o.rotation_euler = (math.radians(-6), math.radians(a), 0)
    u = min(max((t - 2.75) / .72, 0), 1); o = O['last']; o.hide_render = t < 2.75; e_ = np.array([.42, -1.95, .025]); o.location = e_ + np.array([.30 * math.sin(6 * u) * (1 - u), .1 * (1 - u), 2.1 * (1 - u)]); o.rotation_euler = (math.radians(-90) + 1.8 * (1 - u), 1.2 * (1 - u), .6 + 2 * (1 - u))
    for o, uu, d, ph, k in O['rain']: a = (t / 6.0 + ph) % 1; p = at(uu + .03 * math.sin(6 * a + k), .10 + .88 * a, d); o.location = p; o.rotation_euler = (2.0 * math.sin(7 * a + k), 1.4 * math.sin(5 * a), 6 * a + k); o.hide_render = bool(t < 2.6 or p[2] < .03)
    CAM.data.dof.aperture_fstop = 3.2 if t < 2.6 else 2.8; Z.fly(CAM, KEYS, t, .3)
