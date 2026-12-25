"""The painter's table: between paint pots and brushes to the master himself, an octopus with a beret and eight brushes. He leaps over the canvas, his jump paints a rainbow,
he dives into the pot with the blue paint and waves from there. Last picture: the empty canvas under the rainbow, waiting for the player."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_atelier import PROPS, WET, lift
EVENTS = [(.1, 'whoosh', -.7, 'brushes and pencils pass the lens'), (.42, 'whoosh', .7, 'paint pot passes'), (.75, 'sing', -.1, 'octopus sees us, short hm?'), (1.05, 'bubble', -.1, 'crouches down'), (1.32, 'boing', -.5, 'leaps'), (1.4, 'whistle', 0, 'the jump paints a rainbow, left to right, .8 s, rising then falling'), (1.45, 'twinkle', 0, 'six colours, six notes, until 2.2'), (2.43, 'splash', .4, 'dives into the blue paint'), (2.55, 'drip', .4, 'drops of paint fall on the table'), (2.95, 'pop', .5, 'an arm with a brush comes out'), (3.1, 'giggle', .5, 'octopus in the pot'), (3.22, 'hop', .2, 'beret lands on the green pot'), (3.7, 'bubble', .5, 'soft')]
DEPTH = (4.6, 12); N = S.NIGHT; CAST.update(PROPS); O = {}; rnd = random.Random(4); TILT = math.radians(6)
KEYS = [(0, (-3.55, -5.6, 1.25), (-2.6, -1.6, .72), 1.3), (.38, (-2.92, -3.75, .74), (-2.1, -.6, .66), 1.7), (.80, (-2.13, -2.50, .66), (-1.95, -.5, .62), 1.9), (1.25, (-1.70, -2.75, .74), (-1.80, -.5, .74), 2.2), (1.85, (-.20, -3.9, 2.95), (.02, 0, 3.55), 3.6), (2.42, (.70, -3.5, 2.35), (.95, -.6, 1.05), 3.0), (2.85, (.40, -4.6, 2.55), (.45, -.4, 1.55), 4.4), (3.6, (0, -7, 2.92), (0, -.04, 2.19), 6.6), (4.2, (0, -7, 2.92), (0, -.04, 2.19), 6.6)]
LEAP = [(1.28, (-1.95, -.55, 0, 0)), (1.56, (-1.28, -.66, 2.55, 38)), (1.86, (.05, -.62, 3.38, 92)), (2.14, (1.18, -.66, 2.60, 150)), (2.44, (1.02, -.66, .24, 182))]
def on(X, Y, off=0): return (X, Y * math.sin(TILT) - off * math.cos(TILT), .30 + Y * math.cos(TILT) + off * math.sin(TILT))     # place on the canvas: X from the middle, Y from its lower edge
def band(X): return 3.86 - .40 * (X / 1.335) ** 2
def strokes(front):
    """Six wet strokes along the jump; front = how far (X) they are painted. Vertices only."""
    V = []; n = 130; X = np.linspace(-1.38, 1.38, n); prof = np.linspace(-1, 1, 11)
    for k in range(6):
        f = front - .10 * abs(k - 2.4) + .05 * math.sin(k * 2.3); x = np.minimum(X, max(f, -1.38)); r = np.clip((f - X) / .085, 0, 1); w = .049 * np.sqrt(r * (2 - r)) * (1 + .07 * np.sin(X * 9 + k * 2) + .04 * np.sin(X * 23 + k)); y = band(x) + (2.5 - k) * .089 * (1 + .03 * np.sin(X * 5 + k)); sl = -.80 * x / 1.335 ** 2; q = 1 / np.sqrt(1 + sl * sl)
        hgt = (.020 + .005 * np.sin(X * 14 + k)) * np.sqrt(np.clip(r * 3, 0, 1)); P = np.sqrt(np.clip(1 - prof ** 2, 0, 1)) * (1 + .22 * np.cos(prof * 11 + k)); V.append(np.stack([np.clip(x[:, None] - prof * w[:, None] * (sl * q)[:, None], -1.336, 1.336), y[:, None] + prof * w[:, None] * q[:, None], .005 + hgt[:, None] * P[None] - .012 * (w[:, None] < 1e-4)], -1).reshape(-1, 3))
    return np.vstack(V)
def setup():
    S.tall(20); global CAM; CAM = S.camera((0, -7, 3), (0, 0, 2), 50, 2.6, 6); L = KEYS[-1]; at = lambda u, v, d: Z.spot(L, u, v, d)
    if N: Z.sky([(-.25, '#3B3A8C'), (0, '#3B3A8C'), (1, '#232A66')], 1, light=('#6C7BFF', '#7A5FC8', .62)); Z.sun(128, 40, .9, '#A9BEFF', .1)
    else: Z.sky([(-.25, '#E9DDFF'), (0, '#E9DDFF'), (1, '#D8ECFF')], 1, light=('#E2EEFF', '#EFEAF4', .66)); Z.sun(-40, 38, 4.5, '#FFF0D6', .09)
    # room: planks run towards the canvas, a lilac wall, two small pictures
    for i in range(-10, 11): Z.wood(Z.bar((i * .56 + .1, -1.6, -.05), (.548, 9.4, .10), ('#F0B87C', '#E7A768', '#F4C48C', '#EBB073')[i % 4], bevel=.018), (7, .5, 7), .20)
    ys = np.linspace(-1.5, 13, 70); xs = np.linspace(-11, 11, 40); X, Y = np.meshgrid(xs, ys); W = S.grid('wall', xs, ys, 0 * X, mix(lin(S.pick('#E3C4FF', '#D9CDF5')), lin(S.pick('#9A78F2', '#8F8BE0')), step(0, 6.2, Y)), 'clay'); Z.matt(W, .8); W.rotation_euler = (math.radians(90), 0, 0); W.location = (0, 3.2, 0); Z.bar((0, 3.1, .12), (22, .10, .34), '#F7ECFF')
    n0 = set(bpy.context.scene.objects)
    for x, z, w, h, c, m in ((-3.35, 2.35, 1.25, 1.55, '#FF9A8B', 'heart'), (-1.95, 3.0, .95, 1.15, '#7FD8C8', 'fish'), (3.1, 2.6, 1.3, 1.6, '#FFD36B', 'whale')): Z.bar((x, 3.12, z), (w, .10, h), '#FFF7EA', bevel=.03); Z.bar((x, 3.05, z), (w * .80, .04, h * .82), c, bevel=.01); put(m, (x, 2.98, z), (w * .30, .10, w * .30), h=.03).hide_render = N and x == -1.95
    if N: Z.shine(Z.bar((-1.95, 3.03, 3.0), (.76, .03, .94), '#3E63C8', bevel=.005), .75); CAST['moon'] = lambda: _ball('#FFF4CF'); Z.shine(put('moon', (-1.84, 3.0, 3.16), (.16, .03, .16), h=.05), .95); [put('moon', (-1.95 + a, 3.0, 3.0 + b), (.022, .02, .022)) for a, b in ((-.22, .26), (-.10, -.08), (.20, -.20), (-.26, -.28), (.02, .34))]; Z.bar((-1.95, 3.0, 3.0), (.035, .05, .94), '#FFF7EA', bevel=.008); Z.bar((-1.95, 3.0, 2.98), (.76, .05, .035), '#FFF7EA', bevel=.008)
    global WALL; WALL = [o for o in bpy.context.scene.objects if o not in n0 and not o.hide_render]
    # canvas on its easel
    a = (-6, 0, 0); cv = Z.bar(on(0, 2.125, -.05), (2.67, .10, 4.25), '#FFFCF3', a, .025, name='canvas'); Z.matt(cv, .8); X, Y = np.meshgrid(np.linspace(-1.315, 1.315, 90), np.linspace(.02, 4.23, 140)); d = X * .55 + (Y - 2.1) * .5; ray = .5 * (step(-.95, -.60, d) - step(-.12, .22, d)) + .5 * (step(.34, .68, d) - step(1.05, 1.42, d)); e = np.maximum(np.abs(X) / 1.335, np.abs(Y - 2.12) / 2.12)
    c = mix(lin(S.pick('#EFE9EE', '#F6EEF0')), lin('#FFFFFF'), ray * S.pick(1, .4)); c = mix(c, lin(S.pick('#E6DCEF', '#DCC9EA')), step(.62, 1.05, e) * .7); sh = Z.matt(S.grid('paper', X[0], Y[:, 0], 0 * X, c, 'clay'), .8); sh.rotation_euler = (math.radians(90 - 6), 0, 0); sh.location = on(0, 0, .004)
    for p, s in ((on(0, 2.4, -.17), (.20, .12, 5.6)), (on(0, -.045, .03), (2.95, .30, .09)), (on(0, 4.29, -.02), (.42, .24, .10)), (on(-1.15, -.2, -.16), (.13, .10, 1.2)), (on(1.15, -.2, -.16), (.13, .10, 1.2)), (on(0, .02, .17), (2.95, .035, .11))): Z.wood(Z.bar(p, s, '#D9965A', a, .025), (6, 6, .7) if s[2] > 1 else (.7, 6, 6), .2)
    v = strokes(1.6); n, m = 130, 11; g = (np.arange(n - 1)[:, None] * m + np.arange(m - 1)[None]).ravel(); one = np.vstack([np.stack([g, g + m, g + m + 1], 1), np.stack([g, g + m + 1, g + 1], 1)]); T = np.vstack([one[:, ::-1] + k * n * m for k in range(6)]); C = np.repeat([lin(c) for c in WET], n * m, 0).astype('f4'); o = S.add(dict(v=v, t=T, c=C, m=np.ones(len(v), int)), 'strokes'); o.location = on(0, 0, 0); o.rotation_euler = [math.radians(q) for q in a]; O['strokes'] = o
    CAST['bead'] = lambda: _ball(WET[4]); CAST['dripv'] = lambda: _ball(WET[5]); O['drips'] = [(put('dripv', (0, 0, -9), .02), x, l) for x, l in ((-1.02, .17), (-.93, .09), (.62, .11), (1.13, .19))]
    # the table: everything has its place
    pots = [(2, -.55, -.50, .30, 10), (0, -.06, -.36, .27, -25), (3, .42, -.50, .30, 15), (4, 1.00, -.66, .375, 0), (6, -2.36, -2.62, .24, 20), (1, -3.35, -1.75, .27, 0), (2, -3.02, -4.15, .24, 0), (5, -2.75, -1.15, .25, 40), (3, -1.20, -1.55, .20, 30)]
    for i, x, y, q, r in pots: o = put(f'pot{i}', (x, y, q), q, (0, 0, r), .02); o.name in ME or Z.shine(o, S.pick(.17, .10)) if '+' not in o.data.materials[0].name else 0
    def cup(x, y, q, items):
        put('mugful', (x, y, q), q, (0, 0, 10), .02)
        for n_, l, tilt, az, tw in items: a_ = math.radians(az); k = math.radians(tilt); d = np.array([math.sin(k) * math.cos(a_), math.sin(k) * math.sin(a_), math.cos(k)]); b = np.array([x, y, q * .35]) - d * q * .1; c = b + d * l; put(n_, tuple(c), l, (-tilt * math.sin(a_), tilt * math.cos(a_), tw), .02)
    cup(-1.08, -.44, .29, (('brush4', .46, 15, 165, 0), ('brush0', .50, 9, 95, 0), ('pencil3', .40, 14, 20, 30), ('brush3', .43, 16, 250, 0), ('pencil', .42, 10, 205, 10))); cup(-3.42, -3.95, .23, (('brush4', .47, 16, 330, 0), ('pencil2', .42, 13, 20, 0), ('brush1', .46, 12, 100, 0), ('pencil', .42, 14, 200, 0), ('brush5', .44, 10, 300, 0)))
    Z.shine(put('palette', (-.24, -1.06, .035), .42, (-90, 0, 12), .02), S.pick(.14, .08)); lay = lambda n_, x, y, q, r: put(n_, (x, y, .125 * q + .005), q, (90, 0, r), .02); lay('pencil2', .93, -1.30, .30, -62); lay('brush5', .50, -1.16, .40, 62); lay('pencil', -1.02, -1.22, .28, 38); lay('pencil3', -2.05, -1.65, .32, 70)
    for i, x, y, q in ((1, .33, -.86, .15), (6, -.86, -.93, .13), (4, 1.22, -.98, .14), (3, -2.42, -1.85, .20), (0, -1.75, -1.75, .13), (2, -2.9, -.6, .22)): put(f'splat{i}', (x, y, .012), q, (-90, 0, i * 50), .025)
    O['oct'] = Act('painter', .50); O['beret'] = put('beret', (0, 0, -9), .50, h=.02); O['arm'] = put('arm', (0, 0, -9), .33, h=.02); O['drops'] = Z.Drops('bead', 44, (1.0, -.66, .60), 2.42, .040, 3.3, 1.5, 7.5, 3)
    p = at(.085, .070, 5.7); O['lamp'] = put('desklamp' + ('_lit' if N else ''), p, .40, (0, -34, 0), .016); O['lamp'].visible_shadow = False
    if N:
        S.area((p[0] + .16, p[1] - .05, p[2] - .16), on(.15, 1.5), .34, 46, '#FFC877'); Z.halo((p[0] + .10, p[1] - .20, p[2] - .12), .95, '#FFC25E', .55); S.area((1.5, -5.5, 4.6), (0, 0, 1.4), 3, 46, '#FFD9A8'); S.area((-3.5, -3.5, 3.2), (-2, -.5, .5), 1.5, 42, '#FFC98C')
    else: S.area((-2.5, -6, 6), (0, 0, 1.5), 4, 120, '#FFF3E0'); S.area((3.5, -3, 3.5), (.3, -.4, .6), 2.5, 42, '#CFDcFF'.upper())
def _ball(c): t = Toy('ball'); t.lump(c, ball((0, 0, 0), 1), rough=0, mat='gloss'); return t
def frame(i):
    t = i / FPS; q = track(LEAP, min(t, 2.44)); Z.fly(CAM, KEYS, t, .5, ((q[0] - .10, q[1], q[2] + .50), .9 * step(1.24, 1.50, t) * (1 - step(2.28, 2.75, t)))); CAM.data.dof.aperture_fstop = 3.4 if t < 1.3 else 2.4
    for o in WALL: o.hide_render = t > 2.3
    # the painter
    if t < 1.28:
        see = step(.55, .72, t); c = step(.98, 1.2, t); up = [8, 58 + 14 * math.sin(7 * t), 84 + 8 * math.sin(6 * t + 1), 60, 60, 84 + 8 * math.sin(6 * t + 2), 58 + 14 * math.sin(7 * t + 2.5), 8]; arms = {f'arm{j}': lift(j, u * (1 - .8 * c)) for j, u in enumerate(up)}; tilt_ = 10 * math.sin(3.2 * t) * (1 - see)
        O['oct'].set((-1.95, -.55, 0), 12 - 34 * (1 - see), dict(head=(0, 0, tilt_), hat=(0, 0, 4 * math.sin(6 * t)), **arms), sing=1 if .74 < t < .98 else 0, blink=A.blink(t, .52, .06), squash=1 - .30 * c + .03 * math.sin(6 * t))
    elif t < 2.47:
        q = track(LEAP, t); w = step(1.28, 1.42, t); d = step(2.24, 2.44, t); arms = {f'arm{j}': lift(j, 22 - 62 * w + 14 * math.sin(16 * t + j)) for j in range(8)}; O['oct'].set(q[:3], 8, dict(hat=(0, 0, 0, *((.001,) * 3 if t > 2.30 else (1, 1, 1))), **arms), sing=1 if t < 2.3 else 0, squash=1 + .24 * w * (1 - d) , roll=float(q[3])); O['oct'].o.scale = (.5 * (1 - .45 * d),) * 3
    else: O['oct'].hide()
    X = track(LEAP, min(t, 2.14))[0] - .12 if t > 1.28 else -2; X = X if t < 2.08 else 1.2 + (t - 2.08) * 4; S.move(O['strokes'], strokes(min(X, 1.65)))
    for o, x, l in O['drips']: g = step(2.2, 3.5, t) * .75 + .25 * step(3.3, 4.6, t); y = band(x) - 2.5 * .089 - .045; o.location = on(x, y - l * g / 2, .012); o.scale = (.017, .014, .02 + l * g / 2); o.rotation_euler = (-TILT, 0, 0); o.hide_render = t < 2.1
    O['drops'].set(t); u = A.spring(t - 2.95, 6, 13) if t > 2.95 else 0; O['arm'].location = (1.03, -.64, .775 - .72 * (1 - u)); O['arm'].rotation_euler = (math.radians(4), math.radians(5 * math.sin(2.1 * t)), math.radians(-14)); O['arm'].hide_render = t < 2.9
    v = min(max((t - 2.30) / .92, 0), 1); g = 1 - (1 - v) ** 1.6; b = np.array([1.05, -.62, 1.95]) * (1 - g) + np.array([.42, -.50, .575]) * g + np.array([.20 * math.sin(v * 9) * (1 - v), 0, 0]); O['beret'].location = b; O['beret'].rotation_euler = (math.radians(6), math.radians(-10 + 22 * math.sin(v * 9) * (1 - v)), 0); O['beret'].hide_render = t <= 2.30
