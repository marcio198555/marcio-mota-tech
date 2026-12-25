"""Rainbow: the unicorn unrolls it like a carpet. One push, the roll runs from cloud to cloud, a sheep watches it go by; at the end it stops, trembles, and shoots back like a tape measure and winds itself
round the unicorn. Last picture: wrapped up like a parcel, quite comfortable, and a real rainbow grows in the sky. Pot of gold, four-leaved clover; the middle of the cloud is free for a guest."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_rainbow import PROPS, RB
from t_props_meadow import sheep
from t_sea import PROPS as P2
EVENTS = [(0, 'wind', 0, 'light, high above the clouds'), (.10, 'whoosh', -.5, 'small cloud passes the lens'), (.36, 'boing', -.2, 'one push with the nose, soft'), (.42, 'engine', 0, 'the roll runs, soft rumble, rising until 1.35'), (.45, 'twinkle', 0, 'six notes upwards while the rainbow unrolls, until 1.3'), (.88, 'sing', .1, 'sheep: oh'), (1.38, 'boing', .4, 'bumps into the last cloud'), (1.42, 'glass', .4, 'trembles, .15 s'), (1.58, 'whistle', 0, 'shoots back, falling, .38 s'), (1.75, 'whoosh', 0, 'roll races past the sheep'), (1.96, 'pop', -.3, 'winds itself round the unicorn'), (2.0, 'whoosh', -.3, 'unicorn spins, until 2.4'), (2.5, 'giggle', -.3, 'unicorn'), (2.55, 'twinkle', 0, 'the real rainbow grows, long'), (3.3, 'bell', .4, 'pot of gold, one tiny coin')]
DEPTH = (3.8, 45); N = S.NIGHT; CAST.update(PROPS); CAST.update(cloud=P2['cloud'], sheep=sheep); O = {}; rnd = random.Random(51); L = (3.6, (0, -8, .75), (0, 0, 2.694), 6.5); at = lambda u, v, d: Z.spot(L, u, v, d); P, QU, X0, X1, R0 = (-.84, -1.45), .52, .16, 8.9, .60
Zr = lambda x: .16 + 2.25 * np.sin(np.pi * np.clip((x - X0) / (X1 - X0), 0, 1)) ** 1.15
def front(t):
    """How far (x) the rainbow is unrolled."""
    if t < .36: return X0
    if t < 1.38: u = (t - .36) / 1.02; return X0 + (X1 - X0) * (u ** 1.35)
    if t < 1.58: return X1
    return X0 + (X1 - X0) * max(0, 1 - ((t - 1.58) / .38) ** 1.7)
def side(t): f = front(t); return f, float(Zr(f))
K0 = [(0, (-3.6, -9.6, 3.6), (-.2, -1, .7), 5), (.34, (-.55, -5.1, 1.35), (-.25, -1.4, .62), 3.6)]
def cam_keys():
    k = list(K0)
    for t in (.62, .88, 1.12, 1.36, 1.56): x, z = side(t); k.append((t, (x - .75, -5.1 + .35 * math.sin(3 * t), z + 1.25), (x - .35, -1.4, z + .34), 3.8))
    x, z = side(1.78); return k + [(1.78, (x - .3, -6.0, z + 1.2), (x + .3, -1.4, z + .4), 4.6), (2.02, (-.40, -5.7, 1.12), (-.55, -1.45, .70), 4.2), (2.55, (-.62, -5.0, .95), (-.80, -1.45, .62), 3.6), L, (4.2, *L[1:])]
KEYS = cam_keys()
def ribbon(f):
    """Six soft stripes along the way, from the unicorn to x = f."""
    n, m = 150, 8; X = X0 + (f - X0) * np.linspace(0, 1, n); z = Zr(X); dx = np.gradient(X) + 1e-9; dz = np.gradient(z); q = np.hypot(dx, dz) + 1e-9; nx, nz = -dz / q, dx / q; a = np.arange(m) * 2 * math.pi / m; V = []
    for k in range(6): y = -1.95 + k * .20; V.append(np.stack([X[:, None] + nx[:, None] * .035 * np.sin(a), np.broadcast_to(y + .098 * np.cos(a), (n, m)), z[:, None] + nz[:, None] * .035 * np.sin(a)], -1).reshape(-1, 3))
    return np.vstack(V)
def arc_(f, r0=6.9, w=.30):
    """The real rainbow: six bands from the left foot to the right one, f = 0..1."""
    n, m = 90, 6; V = []; a = np.pi * (1.02 - 1.04 * f * np.linspace(0, 1, n)); b = np.arange(m) * 2 * math.pi / m
    for k in range(6): r = r0 - k * w; rr = r + w * .56 * np.cos(b)[None]; V.append(np.stack([rr * np.cos(a)[:, None], np.broadcast_to(w * .5 * np.sin(b), (n, m)), rr * np.sin(a)[:, None] * .80], -1).reshape(-1, 3))
    return np.vstack(V)
def strips(n, m, cols, V): g = (np.arange(n - 1)[:, None] * m + np.arange(m)[None]).ravel(); j = (np.arange(n - 1)[:, None] * m + (np.arange(m)[None] + 1) % m).ravel(); T = np.vstack([np.stack([g, j, j + m], 1), np.stack([g, j + m, g + m], 1)]); return dict(v=V[:, [0, 2, 1]] * [1, 1, -1], t=np.vstack([T + k * n * m for k in range(6)]), c=np.repeat([lin(c) for c in cols], n * m, 0).astype('f4'), m=np.zeros(len(V), int))
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.0, 6); sky_ = S.pick('#BFE8FF', '#4E68C8')
    if N: moon = at(.80, .175, 60); up = np.array(moon) - np.array(L[1]); Z.sky([(-.25, '#A9A8E8'), (0, '#F6DDF0'), (.05, '#C6BEF2'), (.15, '#7C93E6'), (.32, '#3B5CC4'), (.6, '#1F348C'), (1, '#141F62')], 1, [(up, '#FFF6DC', 420, .5), (up, '#A8C4FF', 20, .22)], 52, ('#8FA0FF', '#C8B4F0', .74)); Z.sun(148, 38, 1.9, '#DCE2FF', .1); CAST['moonball'] = lambda: dotmesh('#FFFBEA', 'light'); Z.shine(put('moonball', moon, 2.0, h=.05), .9)
    else: Z.sky([(-.25, '#FFFFFF'), (0, '#FFFFFF'), (.05, '#EDF9FF'), (.15, '#BCE8FF'), (.32, '#74C6FA'), (.6, '#3F9FF0'), (1, '#2A7BDC')], 1, [(np.array([-3, 9, 5]), '#FFFFFF', 12, .16)], 0, ('#C4E2FF', '#F6F6FF', .88)); Z.sun(-58, 42, 4.0, '#FFF4E2', .07)
    # the floor is a cloud: small bumps in the middle, big ones outside
    xs, ys = np.concatenate([np.linspace(-9, -2.3, 60), np.linspace(-2.2, 2.2, 190), np.linspace(2.3, 14, 100)]), np.concatenate([np.linspace(-7.5, 3, 330), np.linspace(3.1, 16, 90)]); X, Y = np.meshgrid(xs, ys); z = np.full(X.shape, -.9); B_ = random.Random(3)
    for i in range(520): x, y = B_.uniform(-7, 13), B_.uniform(-7.4, 15); e = min(1, (max(0, abs(x) - .75) / 1.3) if y < 1 else 1); r = .34 + .62 * e * B_.random(); h = r * (.30 + .40 * e); m = (X - x) ** 2 + (Y - y) ** 2 < r * r; z[m] = np.maximum(z[m], -.03 - .5 * h + h * np.sqrt(1 - ((X[m] - x) ** 2 + (Y[m] - y) ** 2) / r ** 2) * 1.5 - .05 * (1 - e))
    z = np.maximum(z, -.10 + .02 * np.sin(X * 2) * np.sin(Y * 1.7)); z = np.where(np.abs(X) < 6.4, z, z); Z.matt(S.grid('floor', xs, ys, z, mix(lin(S.pick('#D9EAFF', '#C9CCF6')), lin('#FFFFFF'), step(-.10, .16, z)), 'clay'), .7)
    for x, y, q, zz in ((-2.7, 1.4, 1.0, .25), (2.8, 1.0, 1.0, .25), (-3.6, 4.5, 1.6, .3), (3.9, 4.8, 1.7, .3), (.3, 9.5, 1.7, -.25), (-2.6, 10, 1.9, 0), (3.0, 10.5, 1.9, 0), (-6.5, 12, 2.7, .4), (7.0, 13, 2.8, .4), (9.55, -1.35, .85, .45), (10.4, -.6, 1.2, .6), (4.05, .75, .62, 2.12), (2.2, 2.6, .9, .6), (6.4, 2.4, 1.0, .8), (6.9, -.2, .5, .4)): put('cloud', (x, y, zz), (q, q, q), (0, 0, rnd.uniform(-25, 25)), .02)
    Z.shine(type('o', (), dict(data=ME['cloud']))(), S.pick(.14, .10)); O['nc'] = [put('cloud', p, q) for p, q in (((-2.35, -6.9, 2.35), .42), ((-1.0, -5.9, .95), .22), ((3.1, -3.1, 1.35), .30), ((6.5, -3.0, 3.6), .34))]
    for u, v, d, q in ((.10, .125, 46, 3.2), (.47, .075, 54, 2.2), (.93, .10, 50, 2.6) if not N else (.98, .235, 52, 2.0)): Z.shine(put('cloud', at(u, v, d), q, h=.02, own=True), S.pick(.18, .12))
    O['ri'] = S.add(strips(150, 8, RB, ribbon(X0 + .01)), 'ribbon'); C_ = [Z.blend(c, sky_, S.pick(.30, .34)) for c in RB]; O['arc'] = S.add(strips(90, 6, C_, arc_(.01)), 'arc'); Z.shine(Z.matt(O['arc'], .9), S.pick(.34, .45)); q = at(.5, .806, 32); O['arc'].location = (q[0], q[1], q[2] - .4)
    O['uni'], O['ship'] = Act('unicorn', QU), Act('sheep', .36, .02); O['roll'], O['wrap'] = put('roll', (0, 0, -9), 1, own=True, h=.018), put('wrap', (0, 0, -9), QU, h=.014)
    G_ = (1.04, -1.0); put('goldpot', (*G_, .36), .37, (0, 0, 20), .016); CAST['coin'] = PROPS['coin']; [put('coin', (x, y, .05), .085, (a, b, 0), .06) for x, y, a, b in ((.74, -1.45, 8, 10), (.90, -1.62, -6, 4), (1.34, -1.55, 70, 20))]
    for x, y, q, a in ((1.40, -1.35, .25, -14), (1.52, -.75, .30, 10), (.66, -.72, .20, 18), (-1.42, -.85, .27, 12), (-1.32, -2.0, .19, -10)): put('clover4', (x, y, q * .95 - .03), q, (0, a * .6, a), .02)
    CAST['st'] = lambda: _star(); O['st'] = [(put('st', at(u, v, 22), q, (0, a, 0), .05), q, a) for u, v, q, a in ((.27, .165, .20, 10), (.66, .150, .17, -12), (.80 if not N else .56, .205, .15, 14), (.03, .235, .13, -8), (.40, .035, .14, 6))]; Z.shine(O['st'][0][0], .7)
    O['hop'] = Z.Drops('st', 22, (P[0], P[1], .8), 1.97, .05, 1.8, 1.5, 4, 2, .1); S.area((-.6, -7.6, 3.2), (-.5, -1.4, .6), 2.2, S.pick(40, 40), S.pick('#FFF8EE', '#FFE2F0'))
def _star():
    from t_sea import star5
    t = Toy('st'); t.lump('#FFD84A', pil((0, 0, 0), star5(.95, .52), .14, .16), rough=0, k=.05); return t
def frame(i):
    t = i / FPS; f, z = side(t); run = t < 1.96
    o = O['ri']; o.hide_render = not (.36 < t < 1.96)
    if .36 < t < 1.96: V = ribbon(max(f, X0 + .02)); V[:, 2] += .035 * np.sin(V[:, 0] * 6 + 60 * t) * (1.42 < t < 1.58); S.move(o, V[:, [0, 2, 1]] * [1, 1, -1])
    part = (f - X0) / (X1 - X0); R = math.sqrt(R0 ** 2 * (1 - part) + .17 ** 2 * part); O['spin'] = 0; r = O['roll']; s = (Zr(f + .02) - Zr(f)) / .02; n = np.array([-s, 1]) / math.hypot(s, 1); wob = .02 * math.sin(70 * t) * (1.40 < t < 1.58); push = .06 * step(.24, .36, t)
    # the roll turns as fast as it runs: way divided by radius
    a = sum(.02 * (X1 - X0) / math.sqrt(R0 ** 2 * (1 - (j + .5) * .02) + .17 ** 2 * (j + .5) * .02) for j in range(int(part / .02))) + (part % .02) * (X1 - X0) / R; r.location = (f + n[0] * R + push + wob, -1.45, z + n[1] * R - .02); r.scale = (R, .60, R); r.rotation_euler = (0, a, 0); r.hide_render = not run
    # the unicorn: a push, looks after it, sees it come back, is wound up
    ps = step(.18, .30, t) * (1 - step(.36, .50, t)); sp = step(1.94, 2.46, t); sp = 1 - (1 - sp) ** 1.6; w = t - 2.46; dz = 9 * math.sin(11 * w) * math.exp(-2.6 * w) if w > 0 else 0; scare = step(1.62, 1.72, t) * (t < 1.95); wr = t > 1.99; hit = math.exp(-(t - 1.97) * 7) * math.cos((t - 1.97) * 24) if t > 1.97 else 0; yaw = 58 * (1 - step(2.0, 2.4, t)) + 1080 * sp - 1080 * (sp >= 1) + 12 * step(2.5, 3.0, t); hp = .20 * 4 * (lambda u: u * (1 - u))(min(max((t - 1.97) / .42, 0), 1)); br = .010 * math.sin(2.1 * t)
    u = O['uni']; u.set((P[0] + .16 * ps, P[1], .0 + hp), yaw, dict(head=(24 * ps - 12 * scare + 2 * math.sin(1.5 * t), 0, dz + 3 * math.sin(1.2 * t)), mane=(0, 0, 5 * math.sin(3 * t)), tail=(0, 0, 10 * math.sin(3.4 * t))), sing=1 if 1.64 < t < 1.96 or 2.0 < t < 2.3 else 0, blink=max(1 if 2.02 < t < 2.36 else 0, A.blink(t, 1.7, .35), .0), squash=1 - .12 * hit + br, roll=6 * ps)
    k = O['wrap']; k.hide_render = not wr; g = 1 + .35 * math.exp(-(t - 1.99) * 12) if wr else 1; k.location = u.o.location; k.rotation_euler = (0, 0, math.radians(yaw * 1.0 - 20)); k.scale = (QU * .92 * g, QU * .92 * g, QU * (1 + br))
    sx = 4.05; look_ = max(-70, min(70, math.degrees(math.atan2(f - sx, 1.6)))); O['ship'].set((sx, .55, 2.42 + .02 * math.sin(3 * t)), look_ * .35, dict(head=(4, look_ * .65, 0)), sing=1 if .84 < t < 1.02 else 0, blink=1 if 1.70 < t < 1.80 else 0); O['ship'].o.hide_render = t > 2.2
    for c in O['nc']: c.hide_render = t > 2.4
    g = step(2.45, 3.25, t); O['arc'].hide_render = g < .01
    if 0 < g: V = arc_(max(g, .01)); S.move(O['arc'], V[:, [0, 2, 1]] * [1, 1, -1])
    for j, (o, q, a) in enumerate(O['st']): o.rotation_euler.y = math.radians(a + 7 * math.sin(.9 * t + j)); o.scale = (q * (1 + .07 * math.sin(2 * t + 2 * j)),) * 3
    O['hop'].set(t); CAM.data.dof.aperture_fstop = 3.2 if t < 2.0 else 2.8; Z.fly(CAM, KEYS, t, .10, ((P[0] + .06, P[1], .62 + hp), .9 * step(1.84, 1.98, t) * (1 - step(2.45, 2.9, t))))
