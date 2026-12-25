"""Zen garden: through the bamboo and low over the raked sand to a panda who meditates so well that he floats, and the pebbles with him. Then his nose smells fresh bamboo. One eye opens, one bite,
and down he comes, and the pebbles too. Last picture: morning haze over the garden, the panda sits and chews, very content."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_zen import PROPS
from t_props_forest import bush
EVENTS = [(0, 'leaves', 0, 'long, bamboo rustles until 1.0'), (.15, 'whoosh', -.5, 'bamboo passes'), (.38, 'whoosh', .6, 'bamboo passes'), (.62, 'whoosh', -.4, 'bamboo passes'), (.8, 'birds', .5, 'one single bird, far away'), (1.1, 'twinkle', 0, 'very soft hum of the floating panda, until 2.2'), (1.1, 'bell', -.2, 'one deep soft gong'), (1.94, 'sing', -.2, 'tiny sniff, sniff'), (2.08, 'pop', -.2, 'one eye opens, soft'), (2.28, 'crunch', -.2, 'big bite'), (2.44, 'hop', -.2, 'panda drops on the stone'), (2.5, 'drip', -.3, 'pebbles fall, five light knocks until 2.7'), (2.66, 'boing', -.2, 'last pebble on his head, small'), (3.0, 'crunch', -.2, 'chews, slowly, until the end'), (3.4, 'drip', .5, 'one drop of water')]
DEPTH = (3.4, 45); N = S.NIGHT; CAST.update(PROPS); O = {}; rnd = random.Random(14); L = (3.6, (0, -8, 1.0), (0, 0, 2.94), 6.7); at = lambda u, v, d: Z.spot(L, u, v, d); P = (-.60, -1.30); TOP = .115
KEYS = [(0, (-.95, -18.6, 1.15), (.25, -12, .95), 2.5), (.48, (.38, -12.4, .86), (-.15, -6, .80), 3), (.95, (.22, -6.6, .52), (-.48, -1.3, .72), 5.2), (1.38, (.36, -3.85, .58), (-.56, -1.3, .82), 2.7), (1.95, (-1.12, -4.0, .80), (-.58, -1.3, .84), 2.8), (2.36, (-.90, -4.15, .74), (-.58, -1.3, .62), 2.85), (2.80, (-.62, -4.9, .82), (-.48, -.9, .80), 3.7), L, (4.2, *L[1:])]
RING = [(P[0], P[1], .46, .62), (1.02, -.55, .28, .52), (.50, -1.95, .16, .36), (1.62, 1.1, .50, .55), (-1.75, 1.2, .46, .60)]
def rake(X, Y):
    ph = Y + .16 * np.sin(X * .9 + .4)
    for cx, cy, r, w in RING: d = np.hypot(X - cx, (Y - cy) * 1.05) - r; ph = np.where(d < w, d, ph)
    g = .5 + .5 * np.cos(2 * np.pi * ph / .13)
    for cx, cy, r, w in RING: d = np.hypot(X - cx, (Y - cy) * 1.05) - r; g = g * step(.0, .025, np.abs(d - w)) + .1 * (1 - step(.0, .025, np.abs(d - w)))
    return g
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.2, 6); sun = at(.64, .655, 90); up = np.array(sun) - np.array(L[1])
    MI = S.pick('#F4EED6', '#7F9DB8')
    if N: Z.sky([(-.25, '#8FA6B8'), (0, '#EBD9B8'), (.05, '#A9BDC4'), (.16, '#5B7FAA'), (.34, '#2C4A86'), (.6, '#182B62'), (1, '#0F1A44')], 1, [(up, '#FFF0C8', 260, .45), (up, '#A8C8FF', 16, .22)], 52, ('#6E8FE8', '#6F93A8', .72)); Z.sun(150, 34, 1.9, '#D3E2FF', .1)
    else: Z.sky([(-.25, '#FBE9CC'), (0, '#FFF3D9'), (.05, '#FCE8CB'), (.16, '#EAE9D0'), (.34, '#BFDDCF'), (.6, '#8CC3C3'), (1, '#5FA3B4')], 1, [(up, '#FFF1D2', 160, .30), (up, '#FFE0B0', 14, .12)], 0, ('#CDE6E4', '#F2E6CC', .80)); Z.sun(-58, 38, 4.0, '#FFE2B0', .08)
    CAST['sunball'] = lambda: dotmesh(S.pick('#FFD2B0', '#FFF6DE'), 'light'); Z.shine(put('sunball', sun, 5.0, h=.05), S.pick(.55, .85))
    # mountains like brush strokes, one behind the other
    for k, (y, w, h, f, c) in enumerate(((58, 60, 7.4, .085, .74), (42, 44, 5.0, .12, .54), (28, 32, 3.2, .17, .30))):
        xs, ys = np.linspace(-w, w, 200), np.linspace(y - 9, y + 2, 26); X, Y = np.meshgrid(xs, ys); q = np.abs(np.sin(X * f + k * 1.7)) ** 1.6 * .62 + .38 * np.abs(np.sin(X * f * 2.3 + k)) ** 2; z = -1 + (h * (.42 + .58 * q) + 1) * np.exp(-((Y - y) / 4.5) ** 2); col = mix(lin(Z.blend(S.pick('#6FA88A', '#39607E'), MI, c)), lin(MI), step(.62, .0, (z + 1) / (h + 1)) * .85); Z.matt(S.grid(f'mount{k}', xs, ys, z, col, 'clay'), .8)
    xs, ys = np.concatenate([np.linspace(-26, -3.4, 24), np.linspace(-3.3, 3.3, 60), np.linspace(3.4, 26, 24)]), np.linspace(-22, 24, 160); X, Y = np.meshgrid(xs, ys); z = -.06 + .16 * step(2.7, 5, np.abs(X)) + .06 * np.sin(X * 1.3 + Y) * step(2.4, 3.4, np.abs(X)) + .10 * step(3.6, 7, Y); c = mix(lin('#5E9E4C'), lin('#9CCB64'), .5 + .5 * np.sin(X * 1.7 + np.sin(Y)) * np.sin(Y * 1.4)); c = mix(c, lin(MI), step(5, 22, Y) * .85); Z.matt(S.grid('moss', xs, ys, z, c, 'clay'), .8)
    xs, ys = np.linspace(-2.5, 2.5, 330), np.linspace(-7.2, 3.2, 640); X, Y = np.meshgrid(xs, ys); g = rake(X, Y); Z.matt(S.grid('sand', xs, ys, .020 * g, mix(lin('#D6BF97'), lin('#FFF4DA'), g), 'clay'), .8)
    for x, y, w, d in ((-2.56, -2, .12, 10.6), (2.56, -2, .12, 10.6), (0, 3.26, 5.24, .12)): Z.wood(Z.bar((x, y, .03), (w, d, .12), '#A9744A', bevel=.02), (7, .7, 7) if d > 1 else (.7, 7, 7))
    put('flatstone', (P[0], P[1], .02), (.44, .40, .34), h=.02)
    for x, y, q, a in ((1.62, 1.1, .50, 20), (1.15, 1.45, .26, 90), (-1.75, 1.2, .46, 150), (-1.3, 1.55, .24, 40), (2.9, -.6, .4, 60), (-3.0, 3.0, .7, 0)): put('stone', (x, y, q * .62), q, (0, 0, a), .025)
    put('cairn', (.50, -1.95, .27), .27, (0, 0, 20), .02); put('lantern' + ('_lit' if N else ''), (1.02, -.55, .53), .54, (0, 0, 24), .018)
    if N: Z.lamp((.86, -1.0, .70), 11, '#FFB45E', .1); Z.halo((.96, -.70, .64), .62, '#FFC25E', .7); Z.lamp((-1.7, -2.4, 1.2), 9, '#FFCF96', .3)
    CAST['bush'] = bush; [put('bush', (x, y, q * .75), q, (0, 0, x * 60), .03) for x, y, q in ((-3.1, 4.6, .62), (-2.2, 5.3, .5), (3.2, 4.4, .7), (2.4, 5.4, .46), (-4.2, 5.6, .8), (4.4, 5.8, .8), (1.7, 6.2, .36), (-1.5, 6.4, .38))]
    # bamboo: the grove we come through, the grove behind, the frame of the last picture
    way_ = np.array([Z.flight(KEYS, t)[:3] for t in np.linspace(0, 1, 60)]); n = 0
    def cane(x, y, q, h, a=0, tl=0): o = put('bamboo', (x, y, 1.6 * h - .1), (q, q, h), (rnd.uniform(-1.5, 1.5), tl, a), .02); return o
    while n < 74:
        x, y = rnd.uniform(-3.6, 3.6), rnd.uniform(-18.4, -9.1)
        if np.hypot(way_[:, 0] - x, way_[:, 1] - y).min() < .30: continue
        n += 1; cane(x, y, rnd.uniform(.8, 1.35), rnd.uniform(1.1, 1.5), rnd.uniform(0, 360)); put('bamleaf', (x, y, rnd.uniform(1.0, 2.4)), rnd.uniform(.22, .34), (0, 0, rnd.uniform(0, 360)), .03)
    for i in range(34): s = 1 if i % 2 else -1; x, y = s * rnd.uniform(2.2, 5.2), rnd.uniform(4.2, 7.6); h = rnd.uniform(.72, 1.05); cane(x, y, rnd.uniform(.8, 1.2), h, rnd.uniform(0, 360), rnd.uniform(-3, 3)); [put('bamleaf', (x, y, 3.2 * h * v - .1), rnd.uniform(.34, .5), (0, 0, rnd.uniform(0, 360)), .03) for v in (rnd.uniform(.5, .8), .97, 1.0)]
    for u, d, q, tl in ((.015, 4.6, 1.25, 1), (.058, 5.6, 1.1, 2), (-.035, 4.2, 1.2, 0), (.985, 4.5, 1.3, -1), (.935, 5.9, 1.05, -2.5), (1.03, 4.9, 1.2, 0)): x, y, _ = at(u, .8, d); O.setdefault('edge', []).append(cane(x, y, q, 1.55, u * 300, tl))
    O['fr'] = [(put('bamleaf', at(u, v, d), q, (0, r, a), .02), r, k) for k, (u, v, d, q, r, a) in enumerate(((.05, .045, 4.2, .27, 8, 0), (.17, .012, 4.5, .24, 14, 10), (.02, .135, 4.4, .22, 0, -14), (.27, -.01, 4.8, .20, 4, 0), (.95, .040, 4.2, .27, 172, 180), (.84, .010, 4.5, .24, 166, 190), (.985, .130, 4.4, .22, 180, 170), (.74, -.01, 4.8, .19, 176, 180), (.075, .215, 5.4, .16, 10, 0), (.94, .235, 5.6, .16, 170, 180)))]
    CAST['one'] = lambda: _one(); O['fall'] = [(put('one', (0, 0, -9), .055, h=.1), rnd.uniform(-.5, .5), rnd.uniform(-1, 1), rnd.uniform(0, .9), rnd.uniform(.12, .75)) for _ in range(12)]
    O['panda'], O['snack'] = Act('panda', .42), put('snack', (0, 0, -9), .40, h=.02); O['peb'] = [(put('stone', (0, 0, -9), q), a, r, h, q) for q, a, r, h in ((.060, .2, .0, 1.42), (.075, 1.0, .60, .62), (.055, 2.3, .66, 1.02), (.080, 3.4, .58, .40), (.060, 4.5, .64, .86), (.050, 5.5, .56, 1.20))]
    S.area((-.8, -7.2, 3.4), (-.5, -1.3, .5), 2.2, S.pick(40, 34), S.pick('#FFF2DA', '#CFE0FF'))
def _one(): t = Toy('one'); t.lump('#8CCB58', pil((0, 0, 0), [(0, -1), (.24, -.4), (.26, .2), (0, 1), (-.26, .2), (-.24, -.4)], .01, .06), rough=0); return t
def frame(i):
    t = i / FPS; fall = step(2.33, 2.45, t); f = (.44 + .035 * math.sin(2.6 * t)) * (1 - fall); z = TOP + f; w = t - 2.45; hit = math.exp(-w * 8) * math.cos(w * 24) if w > 0 else 0; bonk = math.exp(-(t - 2.66) * 9) * math.cos((t - 2.66) * 26) if t > 2.66 else 0
    sniff = math.sin(40 * t) * (1.90 < t < 2.08); one = step(2.08, 2.13, t) * (1 - step(2.62, 2.66, t)); lean = step(2.12, 2.24, t) * (1 - step(2.36, 2.5, t)); eat = step(2.5, 2.7, t); chew = math.sin(8.5 * t) * (t > 2.8); two = step(2.24, 2.28, t) * (1 - step(2.62, 2.66, t)); bl = 1 if t < 2.08 or t > 2.66 else 0
    O['panda'].set((P[0], P[1], z), -4 + 6 * lean, dict(head=(-2 + 2.2 * sniff + 1.6 * chew, 16 * lean, 4 * math.sin(1.3 * t) * (t < 1.9) - 12 * lean + 1.6 * chew), armL=(-62 * eat - 40 * lean, 0, 46 * (1 - lean) * (1 - eat)), armR=(-62 * eat, 0, -46 * (1 - eat)), eyeL=(0, 0, 0, 1, max(.08, one), 1), eyeR=(0, 0, 0, 1, max(.08, two), 1)), sing=1 if 2.24 < t < 2.30 else 0, blink=1, squash=1 - .20 * hit - .07 * bonk + .012 * math.sin(2.6 * t))
    s0 = np.array([P[0] + .40, P[1] - .10, .30]); m = np.array([P[0] + .015, P[1] - .235, z + .42 * 1.02]); g = step(2.22, 2.31, t); q = s0 + (m - s0) * g; o = O['snack']; o.location = q + np.array([.010 * chew, 0, .004 * chew]); o.rotation_euler = (math.radians(8 * g), math.radians(4 * math.sin(2 * t) * (1 - g) + 78 * g + 3 * chew), 0); o.scale = (.40 - .06 * g,) * 3
    for o in O['edge']: o.hide_render = 1.45 < t < 2.62
    # pebbles float round him, later they do not
    for k, (o, a, r, h, q) in enumerate(O['peb']):
        b = a + .75 * min(t, 2.36); x, y, z0 = P[0] + r * math.cos(b), P[1] + r * math.sin(b) * .8, TOP + h + .03 * math.sin(2.2 * t + k); e = t - 2.36 - .02 * k
        if e <= 0: o.location = (x, y, z0); o.rotation_euler = (.5 * t + k, .3 * t, k); continue
        if k: fl = q * .55 + .02; te = math.sqrt(max(0, 2 * (z0 - fl) / 9)); zz = z0 - 4.5 * e * e if e < te else fl + .05 * abs(math.sin((e - te) * 14)) * math.exp(-(e - te) * 9); o.location = (x + .10 * math.cos(b) * min(e, .4), y + .10 * math.sin(b) * min(e, .4), zz)
        else:                                          # the last one lands on his head and rolls into the sand
            hz = TOP + .42 * 1.86; e2 = t - 2.66
            if e2 < 0: v = e / .30; o.location = (P[0], P[1] - .02, z0 + (hz - z0) * v * v)
            else: v = min(e2 / .42, 1); o.location = (P[0] + .56 * v, P[1] - .02 - .30 * v, hz + (.05 - hz) * v + 4 * .16 * v * (1 - v))
            o.rotation_euler = (0, 6 * min(max(e2, 0), .5), 0)
    for o, r, k in O['fr']: o.rotation_euler.y = math.radians(r + 2.2 * math.sin(1.1 * t + k))
    for k, (o, x, y, t0, d) in enumerate(O['fall']): p = Z.flight(KEYS, min(t0 + .1, 1.0)); e = t - t0; o.hide_render = not 0 <= e < 1.3 or t > 1.6; o.location = (p[0] + x * .9 + .12 * math.sin(3 * e + k), p[1] + 2.0 + d, p[2] + .7 - .75 * e); o.rotation_euler = (2.2 * e + k, 1.4 * math.sin(3 * e + k), k)
    Z.fly(CAM, KEYS, t, .55); CAM.data.dof.aperture_fstop = 3.4 if t < 1.2 else 2.8
