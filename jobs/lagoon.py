"""A world opens: out of the clouds, round the palm island, past the jumping whale, down to the beach; the last picture is the background of the level."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from toykit import *
from t_one import TOYS as T1
from t_sea import TOYS as T2, PROPS as P2
from t_props_lagoon import PROPS as P3
EVENTS = [(0, 'wind', 0, 'long, soft, up between the clouds'), (.3, 'whoosh', -.5, 'cloud passes the lens'), (.8, 'splash', -.4, 'whale leaps out'), (1.0, 'sing', -.2, 'whale, low, .75 s'), (1.4, 'sea', 0, 'long, small waves until the end'), (1.87, 'splash', .3, 'whale dives in'), (1.95, 'sing', -.5, 'crab, high'), (2.05, 'sing', .5, 'turtle'),
  (2.0, 'hop', -.5, 'crab'), (2.25, 'hop', .5, 'turtle'), (2.5, 'hop', -.6, 'crab'), (2.75, 'hop', .6, 'turtle, off to the right'), (3.0, 'hop', -.9, 'crab, off to the left'), (3.1, 'leaves', .7, 'palm leaves come into the picture')]
DEPTH = (3.2, 60); T = {**T1, **T2, **P3}; N = S.NIGHT; Q = float(os.environ.get('Q', 1)); FPS = 30; O, R = {}, {}; rnd = random.Random(7)
XS = np.concatenate([np.linspace(-26, -7, 40), np.linspace(-6.8, 6.8, 200), np.linspace(7, 26, 40)]); YS = np.concatenate([np.linspace(3.2, 16, 300), np.linspace(16.1, 60, 150)])
def mix(a, b, t): t = np.clip(t, 0, 1)[..., None]; return np.asarray(a) * (1 - t) + np.asarray(b) * t
SEA = S.pick(('#27C9C0', '#1A7FB8', '#7EF0DC', '#FFFFFF'), ('#1C86A8', '#2A3F9C', '#58D3E2', '#E4F6FF'))
def sea(t):
    X, Y = np.meshgrid(XS, YS); far = np.clip((Y - 5) / 30, 0, 1); ph = Y * 1.35 + .55 * np.sin(X * .55 + 1.0) + .25 * np.sin(X * 1.3 - .7 * t) - 1.5 * t
    roll = 1 - np.abs(np.sin(ph)) ** 1.25; amp = .30 * (1 - .75 * far) * np.clip((Y - 3.6) / 2.2, .12, 1); z = amp * roll + .05 * np.sin(X * 1.7 + 1.1 * t + Y * .3) - .10
    isl = np.exp(-(((X - 3.1) / 1.9) ** 2 + ((Y - 13.5) / 1.7) ** 2) ** 2)
    c = mix(lin(SEA[0]), lin(SEA[1]), far * 1.15); c = mix(c, lin(SEA[2]), roll * .55 * (1 - far) + .55 * np.clip((5.8 - Y) / 2, 0, 1)); lane = np.exp(-((X + .55 + .085 * (Y - 5)) / (.40 + .05 * Y)) ** 2) * np.clip((Y - 6) / 4, 0, 1); c = mix(c, lin('#FFEFC2'), lane * np.clip((roll - .35) / .5, .12, 1) * S.pick(.18, .85)); foam = np.clip((roll - .93) / .05, 0, 1) * np.clip(1 - far * 2.2, 0, 1); c = mix(c, lin(SEA[3]), np.maximum(foam * .85, np.clip((isl - .22) / .1, 0, 1) * np.clip((.62 - isl) / .1, 0, 1) * .9)); return z, c
KEYS = [(0, (-2.4, -3.0, 16.2), (.2, 11, 10.8)), (.9, (.2, 1.0, 9.8), (2.0, 13.5, 3.4)), (1.75, (1.5, 3.2, 4.2), (.7, 13, 2.0)), (2.6, (.35, -2.9, 1.75), (0, 5, 1.55)), (3.6, (0, -6.2, 1.36), (-.35, 3.6, 3.42)), (4.2, (0, -6.2, 1.36), (-.35, 3.6, 3.42))]
def shore(x, t): return 4.75 + .30 * math.sin(x * .8 + .6) + .16 * math.sin(x * 2.1 + 1) + .22 * math.sin(1.4 * t)
def prop(name, src, p, s=1, rot=(0, 0, 0), h=.02):
    if src not in R: R[src] = (T.get(src) or P2[src])().mesh(h=h)
    o = S.add(R[src], name, .3); o.location = p; o.scale = (s, s, s) if np.isscalar(s) else s; o.rotation_euler = [math.radians(a) for a in rot]; return o
def setup():
    s = S.tall(); MOON = Z.spot(KEYS[-1], .37, .125, 60); up = np.array(MOON) - np.array(KEYS[-1][1])
    if N: Z.sky([(-.25, '#8E6FC9'), (0, '#F3A6B4'), (.07, '#B98AD6'), (.22, '#5F66C6'), (.50, '#2E3C97'), (1, '#1B2468')], 1, [(up, '#FFF2CC', 420, .55), (up, '#8FA0FF', 26, .35)], 52, ('#7F97FF', '#6B5FC4', .95))
    else: Z.sky([(-.25, '#FFD9B0'), (0, '#FFDDBB'), (.07, '#FBEBD8'), (.20, '#A9E0F1'), (.46, '#4FB2E8'), (1, '#2F8FD6')], .95, [(up, '#FFF3C4', 300, .35)])
    O['sea'] = S.grid('sea', XS, YS, *sea(0)); N and Z.shine(O['sea'], .30)
    xs, ys = np.linspace(-9, 9, 220), np.linspace(-6, 6.4, 160); X, Y = np.meshgrid(xs, ys); z = .62 - .62 * np.clip((Y - 1.0) / 4.0, 0, 1.4) ** 1.6 + .05 * np.sin(X * 1.3 + .4 * Y) + .035 * np.sin(2.3 * Y + X) ; wet = np.clip((Y - 4.0) / .7, 0, 1); S.grid('sand', xs, ys, z, mix(lin(S.pick('#F8DDA8', '#E9C7A6')), lin(S.pick('#D9AE72', '#A98AA0')), wet), 'clay')
    peb = Toy('pebble'); peb.lump('steel', ell((0, 0, 0), (1, .62, .8)), rough=.03); R['pebble'] = peb.mesh(h=.06)
    isl = Toy('isle'); isl.lump('sand', ell((0, -.25, 0), (1, .42, .85)), ell((.35, -.10, .2), (.5, .30, .5)), k=.2, rough=.015); o = S.add(isl.mesh(h=.03), 'isle', .3); o.location = (3.1, 13.5, .05); o.scale = (2.0,) * 3
    prop('trunk', 'trunk', (2.75, 13.5, 2.55), 2.05)
    global FR; FR = []; top = np.array([2.75 + .30 * 2.05, 13.5, 2.55 + .86 * 2.05])
    for i in range(9): a = 2 * math.pi * i / 9 + .3; FR.append((leaf(1.55 + .25 * (i % 2)), top, a, 38 + 14 * (i % 3)))
    for x, y, q, r in ((-.86, 1.05, .23, (66, 0, 24)), (1.28, 1.9, .13, (66, 0, -30))): prop('star', 'starfish', (x, y, .66 - .03 * y), q, r)
    for x, y, q, r in ((.80, 1.15, .20, (52, 0, -18)), (-.20, .75, .11, (56, 0, 30)), (-1.25, 1.75, .11, (52, 0, 10))): prop('shell', 'shell', (x, y, .68), q, r)
    for x, y, q in ((-.45, .95, .075), (-.33, 1.05, .05), (1.25, 1.6, .08), (.45, .8, .05), (-1.2, 2.3, .08)): prop('peb', 'pebble', (x, y, .63), q, (0, 0, rnd.uniform(0, 180)))
    m = Toy('sun'); m.lump(S.pick('#FFE9A8', '#FFF6DC'), ball((0, 0, 0), .95), rough=0, mat='light', paint=[('#E9DDC6', [ell((x, y, .8), (q, q, .5)) for x, y, q in ((-.35, .30, .24), (.30, -.10, .30), (-.22, -.42, .17), (.34, .48, .13))], .10)] if N else ()); o = S.add(m.mesh(h=.04), 'sun'); o.location = MOON; o.scale = (2.7,) * 3; Z.shine(o, S.pick(.75, .95))
    for u, v, d, q in ((.86, .105, 50, 3.6), (.07, .205, 52, 2.6), (.60, .185, 60, 1.7), (.10, .742, 58, 2.0), (.24, .752, 58, 1.2), (.66, .752, 58, 1.0)): Z.shine(prop('cloud', 'cloud', Z.spot(KEYS[-1], u, v, d), q), S.pick(.16, .10))
    lit = 'sandcastle' + ('_lit' if N else ''); x, y, _ = Z.ground(KEYS[-1], .215, .965, .60); global CX, CY; CX, CY = x, y; prop('castle', lit, (x, y, .60 + .40), .40, (0, 0, 14), .012)
    for n, u, v, q, a in (('starfish', .80, .958, .125, 20), ('shell', .60, .975, .085, -25), ('shell', .93, .925, .10, 30), ('pebble', .70, .985, .05, 0), ('pebble', .88, .985, .035, 40), ('pebble', .52, .945, .03, 0)): x, y, z = Z.ground(KEYS[-1], u, v, .62); prop('deco', n, (x, y, z + (.02 if n != 'shell' else .05)), q, (70, 0, a))
    if N:
        for q, w in (((CX + .02, CY - .50, .92), 11), ((CX + .75, CY - .35, 1.25), 12)): Z.lamp(q, w, '#FFA94F', .12)
        for a, b, c, q in ((-.224, -.12, .92, .13), (.232, -.128, .86, .13), (.008, -.05, 1.09, .15), (0, -.11, .70, .22)): Z.halo((CX + a, CY + b - .06, c), q, '#FFB84D', .55)
    global NC; NC = []
    for x, y, z, q in ((-2.6, 3.2, 14.6, 1.5), (2.4, 6.0, 15.0, 1.7), (-.4, 9.5, 12.4, 1.9), (4.6, 10, 12.0, 1.5), (-4.4, 8, 11.4, 1.5)): NC.append((prop('nc', 'cloud', (x, y, z), q), (x, y, z)))
    global NEAR; NEAR = [(leaf(.62, .8), np.array([sx * .90, -3.5 + .10 * k, 3.03 - .09 * k]), sx, k) for sx in (1, -1) for k in range(3)]
    for n, q in (('whale', 1.35), ('crab', .52), ('turtle', .60), ('bee', .30)): R[n] = T[n]().mesh(h=.016 if Q > .6 else .024); O[n] = S.add(R[n], n); O[n].scale = (q,) * 3
    d = Toy('drop'); d.lump('ice', ball((0, 0, 0), 1), rough=0, mat='glass'); dm = d.mesh(h=.09); global DR; DR = [(S.add(dm, 'drop'), rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(.7, 1.3), k) for k in (0, 1) for _ in range(26)]
    S.area((-9, -9, 13), (0, 8, 0), 5, S.pick(5200, 700), S.pick('#FFDDB0', '#93A8FF')); S.area((9, 3, 10), (2, 12, 1), 5, S.pick(1500, 700), S.pick('#FFC2C8', '#C79BFF')); S.area((0, -10, 5), (0, 3, 1), 5, S.pick(420, 90), S.pick('#CFE6FF', '#A9BCFF')); N and Z.sun(-155, 34, 2.2, '#CFDCFF')
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy, sun.angle, sun.color = S.pick(2.6, .5), .12, S.lin(S.pick('#FFE3BC', '#AFC0FF')); o = bpy.data.objects.new('s', sun); bpy.context.collection.objects.link(o); o.rotation_euler = (math.radians(48), 0, math.radians(-38)); global CAM; CAM = S.camera((0, -9, 2.4), (0, 0, 3.84), 50, 5.6, 9)
def leaf(length, wide=1):
    if 'frond' not in R: R['frond'] = P2['frond']().mesh(h=.02)
    o = S.add(dict(R['frond'], v=R['frond']['v'].copy()), 'leaf', .3); o['len'] = length; o['wide'] = wide; return o
def bend(o, base, az, droop, roll=0):
    """Lays a leaf from base outwards along az (radians) and bends it down."""
    v = R['frond']['v']; L_, w = o['len'], o['wide']; u = (v[:, 1] + 1) / 2 * L_; a = np.radians(-22 + droop * 2.1 * (u / L_)); du = np.cos(a); r = u * np.sinc(0) * np.cos(np.radians(-22 + droop * 1.05 * u / L_)); z = -u * np.sin(np.radians(-22 + droop * 1.05 * u / L_)); x = v[:, 0] * L_ * .55 * w; h = v[:, 2] * .5 * L_ * .55
    X = base[0] + r * math.cos(az) - x * math.sin(az); Y = base[1] + r * math.sin(az) + x * math.cos(az); Z = base[2] + z + h - np.abs(x) * .35; o.data.vertices.foreach_set('co', np.stack([X, Y, Z], 1).astype('f4').ravel()); o.data.update()
def path(t):
    k = [q[0] for q in KEYS]; i = max(1, min(len(k) - 1, next((j for j, a in enumerate(k) if a > t), len(k) - 1))); P = [np.array(q[1] + q[2], float) for q in KEYS]; a, b = P[i - 1], P[i]; h = k[i] - k[i - 1]; u = min(max((t - k[i - 1]) / h, 0), 1)
    tan = lambda j: np.zeros(6) if j in (0, len(P) - 1, len(P) - 2) else (P[j + 1] - P[j - 1]) / (k[j + 1] - k[j - 1]); return (2 * u ** 3 - 3 * u * u + 1) * a + (u ** 3 - 2 * u * u + u) * h * tan(i - 1) + (3 * u * u - 2 * u ** 3) * b + (u ** 3 - u * u) * h * tan(i)
def frame(i):
    t = i / FPS; S.sheet(O['sea'], *sea(t)); p = path(t); CAM.location = p[:3]; S.aim(CAM, p[3:]); CAM.data.dof.focus_distance = 11 if t > 2.6 else 10; CAM.data.dof.aperture_fstop = 5.6
    for o, top, a, dr in FR: bend(o, top, a + .04 * math.sin(2 * t + a), dr + 5 * math.sin(2.2 * t + 2 * a))
    for o, b, sx, k in NEAR: bend(o, b, math.radians((180 if sx > 0 else 0) + sx * (-18 + 26 * k)), 58 + 4 * math.sin(1.7 * t + k + sx), 0)
    u = (t - .75) / 1.25; x, z = -.55 + 2.5 * u, -2.2 + 4 * 5.4 * u * (1 - u); v, _ = pose(R['whale'], face(.8 if .2 < u < .8 else 0, 0, dict(tail=(24 * math.sin(6 * t), 0, 0), finL=(0, 0, 30 * math.sin(9 * t)), finR=(0, 0, -30 * math.sin(9 * t))))); S.move(O['whale'], v); O['whale'].location = (x - .3, 11.2, z if 0 <= u <= 1 else -6); O['whale'].rotation_euler = (math.radians(-6), math.radians(-44 + 88 * u), math.radians(28))
    for o, a, b, q, k in DR: s0 = .75 + (.10 if k == 0 else 1.12); w = t - s0; ok = 0 < w < 1.1; o.location = ((-.7 if k == 0 else 1.6) + a * 1.6 * w, 11.2 + b * 1.2 * w, .1 + (4.4 * q) * w - 5.2 * w * w) if ok else (0, 0, -9); o.scale = (.10 * q * max(0, 1 - w * .7),) * 3 if ok else (.01,) * 3
    w = max(0, t - 2.75); z, q = A.hop((t * 2) % 1, .30); v, _ = pose(R['crab'], face(1 if t > 1.9 else 0, A.blink(t, 1.9), dict(armL=(0, 0, 26 * math.sin(13 * t)), armR=(0, 0, -26 * math.sin(13 * t + 1)))), q); S.move(O['crab'], v); O['crab'].location = (-.62 - 2.3 * w, 1.55 - .3 * w, 1.10 + z * .5); O['crab'].rotation_euler.z = math.radians(16)
    z, q = A.hop((t * 2 + .5) % 1, .22); sw = 24 * math.sin(12 * t); v, _ = pose(R['turtle'], face(1 if t > 2.0 else 0, A.blink(t, 2.1, .5), dict(head=(0, 0, 8 * math.sin(6 * t)), leg0=(sw, 0, 0), leg3=(sw, 0, 0), leg1=(-sw, 0, 0), leg2=(-sw, 0, 0))), q); S.move(O['turtle'], v); O['turtle'].location = (.66 + 2.4 * w, 1.75 - .3 * w, 1.17 + z * .5); O['turtle'].rotation_euler.z = math.radians(-18 + 40 * min(1, w * 3))
    for o, q in NC: o.location = q if t < 1.5 else (0, 0, -30)
    f = 40 * math.sin(2 * math.pi * 9 * t); v, _ = pose(R['bee'], face(0, 0, dict(wingL=(0, f, 0), wingR=(0, -f, 0)))); S.move(O['bee'], v); g = t / 2.2; O['bee'].location = (p[0] + 1.6 - 2.6 * g + .15 * math.sin(7 * t), p[1] + 4.6 + 1.5 * g, p[2] - .9 + 1.0 * g + .15 * math.sin(9 * t)) if t < 2.4 else (0, 0, -20); O['bee'].rotation_euler.z = math.radians(-50)
