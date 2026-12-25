"""Desert: low over the sand past cacti and a tumbleweed to a small cactus between two dunes. The dunes get up: they are the humps of a camel that slept so long that a cactus moved in.
Last picture: seen through a rock arch, the camel dozing in the sand, sun (or moon) behind the dunes, a small oasis, lanterns."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_desert import PROPS
from t_sea import PROPS as P2
EVENTS = [(0, 'wind', 0, 'long, warm, soft, until the end'), (.2, 'whoosh', .7, 'big cactus passes'), (.45, 'crunch', .3, 'tumbleweed bounces past, 3 light hits until 1.0'), (.75, 'whoosh', -.7, 'second cactus'), (1.12, 'sing', 0, 'small cactus: hello'), (1.42, 'thunder', 0, 'very soft rumble, the dunes shake, .4 s'), (1.62, 'whoosh', 0, 'camel rises, sand runs off'), (1.72, 'sing', 0, 'cactus: wheee, .7 s'), (1.86, 'pop', -.5, 'head comes out of the sand'), (2.3, 'sing', -.4, 'camel, deep, sleepy'), (2.62, 'crunch', -.4, 'chews'), (3.02, 'hop', 0, 'camel drops back into the sand, soft and heavy'), (3.1, 'giggle', .1, 'cactus'), (3.2, 'whoosh', 0, 'backwards through the rock arch')]
DEPTH = (3.4, 60); N = S.NIGHT; CAST.update(PROPS); O = {}; rnd = random.Random(5); K_ = 1.25
KEYS = [(0, (1.75, -10.4, .95), (.35, -4, .72), 3), (.55, (.85, -6.3, .60), (.05, 0, .62), 3), (1.12, (.10, -2.35, .92), (.0, 0, .62), 2.3), (1.45, (.06, -2.6, .98), (0, 0, .72), 2.6), (2.05, (-.75, -5.7, 1.75), (-.30, 0, 1.55), 5.6), (2.60, (-1.05, -5.0, 1.85), (-.72, 0, 1.78), 5), (3.6, (0, -12.5, 1.85), (0, 0, 4.72), 11.5), (4.2, (0, -12.5, 1.85), (0, 0, 4.72), 11.5)]
DUNES = [(7.5, 21, 9, 8, 3.7, 1.4, .3), (-10.5, 18, 8, 6, 2.9, 1.2, 1.5), (-1.0, 28, 10, 6, 6.3, .6, .5), (17, 34, 13, 9, 7.2, 2.0, .9), (-20, 36, 14, 9, 7.6, 1.5, 0), (1.5, 15, 6, 4, 1.5, .8, .8)]
def near(x, y): return .10 * np.sin(x * .55 + 1.1) * np.sin(y * .42 + .4) + .06 * np.sin(y * .9 + x * .3) + .55 * step(2.2, 5.5, np.abs(x)) - .10 + .011 * np.sin(13 * (y + .22 * np.sin(x * 1.7 + .5 * y) + .08 * np.sin(x * 5))) * (1 - step(4, 9, y))
def far(x, y):
    z = -.25 + .10 * np.sin(x * .5) * np.sin(y * .3)
    for cx, cy, w, L, h, a, f in DUNES: c = cx + a * np.sin((y - cy) / L * 2.6 + f); s = (x - c) / w; g = np.where(s < 0, np.clip(1 + s * .85, 0, 1) ** 1.25, np.clip(1 - s * 1.7, 0, 1) ** 1.05); z = np.maximum(z, -.3 + h * np.exp(-((y - cy) / L) ** 2) * g)
    return z
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.2, 6); L = KEYS[-1]; at = lambda u, v, d: Z.spot(L, u, v, d); sun = at(.33, .655, 95); up = np.array(sun) - np.array(L[1])
    if N: Z.sky([(-.25, '#E8785F'), (0, '#FFA873'), (.06, '#E87F86'), (.17, '#9C4C97'), (.36, '#4E2F8C'), (1, '#1F1A56')], 1, [(up, '#FFE9B8', 160, .55), (up, '#FF9FB8', 14, .22)], 54, ('#7C74F0', '#A4588F', .80)); Z.sun(-148, 24, 2.4, '#CFD2FF', .08)
    else: Z.sky([(-.25, '#FFE3A8'), (0, '#FFEDB8'), (.07, '#FFDDA6'), (.19, '#FFBFA0'), (.33, '#F5A3B4'), (.50, '#C594E0'), (1, '#7F7BE6')], 1, [(up, '#FFFBE0', 420, .40), (up, '#FFE9A0', 22, .22)], 0, ('#C3B2FF', '#FFC7B0', .70)); Z.sun(-128, 27, 5.6, '#FFD592', .05)
    def sheet(name, xs, ys, f, lo, hi): X, Y = np.meshgrid(xs, ys); z = f(X, Y); gx = np.gradient(z, axis=1) / np.gradient(xs)[None]; return S.grid('sand_' + name, xs, ys, z, mix(lin(lo), lin(hi), np.clip((.62 + .9 * gx if name == 'near' else step(-.30, .16, gx)) + .07 * np.sin(Y * 2 + X), 0, 1)), 'clay')
    sheet('near', np.concatenate([np.linspace(-9, -2.6, 50), np.linspace(-2.5, 2.5, 130), np.linspace(2.6, 9, 50)]), np.concatenate([np.linspace(-14, 1, 520), np.linspace(1.1, 9, 60)]), near, '#E8915F', '#FFD48C'); Z.matt(sheet('far', np.linspace(-34, 34, 460), np.linspace(7, 46, 260), far, S.pick('#DD8290', '#C9688E'), '#FFCB88'), .7)
    m = Toy('sun'); m.lump(S.pick('#FFF6C9', '#FFF3D2'), ball((0, 0, 0), .95), rough=0, mat='light', paint=[('#F0D9B4', [ell((x, y, .8), (q, q, .5)) for x, y, q in ((-.35, .30, .24), (.30, -.10, .30), (-.22, -.42, .17), (.34, .48, .13))], .10)] if N else ()); CAST['sunball'] = lambda: m; Z.shine(put('sunball', sun, 5.0, h=.04), .95)
    for u, v, d, q in ((.78, .585, 90, 5.5), (.62, .612, 92, 3.2), (.08, .60, 90, 3.6)): CAST['cloud'] = P2['cloud']; Z.shine(put('cloud', at(u, v, d), (q * 1.6, q, q * .42), h=.03), S.pick(.30, .10))
    O['van'] = [(put('camel', (0, 0, -30), .47, (0, 0, 8), .03), -6.3 + .92 * k) for k in range(4)]
    # oasis
    x, y = 2.75, 6.2; w = Toy('pool'); w.lump('#2CC7C0', ell((0, 0, 0), (1.3, .10, .62)), rough=0, mat='gloss', paint=[('#8CF0E0', [cut(box((0, 0, 0), (2, 1, 2)), .01), cut(ell((0, 0, 0), (1.1, 1, .46)), .1)], .12)]); CAST['pool'] = lambda: w; Z.shine(put('pool', (x, y - .7, near(x, y - .7) - .02), (1, 1, 1), h=.05), S.pick(.10, .22))
    for dx, dy, q, a in ((.55, .5, 1.25, 10), (-.55, .75, .95, 150), (1.35, .9, 1.0, 80)): put('datepalm', (x + dx, y + dy, near(x + dx, y + dy) + q * .97), q, (0, 0, a), .025)
    # cacti: the first ones stand close to the way
    for x, y, q, a in ((1.95, -8.1, .85, 20), (-.10, -5.0, .62, 170), (1.62, -4.4, .74, -20), (-2.16, -2.3, .84, 25), (1.80, -3.3, .60, -30), (-3.4, 3.2, .95, 160), (3.3, 1.5, .8, 40), (-1.95, 6.5, .7, 0)): o = put('saguaro', (x, y, near(x, y) + q * .96), q, (0, 0, a), .02); y < -4 and O.setdefault('gone', []).append(o)
    for i in range(30): x, y = rnd.uniform(-2.6, 2.6), rnd.uniform(-9, 5); CAST['peb'] = _peb; abs(x) > .5 and put('peb', (x, y, float(near(x, y))), rnd.uniform(.03, .10), (0, 0, rnd.uniform(0, 180)), .05)
    O['camel'] = Act('camel', K_); O['cac'] = Act('cactus', .30); O['weed'] = put('weed', (0, 0, -9), .25); CAST['grain'] = lambda: _ball('#F6B96F'); O['s1'] = [Z.Drops('grain', 34, (-.62 + .87 * k, -.42, .55), 1.60 + .05 * k, .035, 1.5, .8, 5.5, 3 + k) for k in (0, 1)]; O['s2'] = Z.Drops('grain', 40, (-.25, -.7, .02), 3.02, .035, 1.3, 1.9, 5.5, 9)
    # arch and lanterns: they come into the picture when the camera flies backwards through them
    c = at(.5, .5, 3.9); O['arch'] = [put('arch', (c[0], c[1], 2.80), (1.10, 1.0, 1.14), (0, 0, 0), .02)]
    for u, v, n in ((.235, .168, 'lantern'), (.775, .180, 'lantern2')): p = at(u, v, 3.62); o = put(n + ('_lit' if N else ''), p, .15, (0, 0, 20), .016); O['arch'].append(o); N and (O['arch'].append(Z.halo((p[0], p[1] - .15, p[2]), .44, '#FFC25E', .60)), O['arch'].append(Z.lamp((p[0], p[1] - .20, p[2] - .02), 7, '#FFB45E', .08)))
    S.area((-5, -9, 5), (-.2, 0, .8), 4, S.pick(330, 150), S.pick('#FFE6C8', '#FFC79A')); N and Z.lamp((1.1, -1.5, 1.0), 16, '#FFB060', .15)
def _ball(c): t = Toy('ball'); t.lump(c, ball((0, 0, 0), 1), rough=0); return t
def _peb(): t = Toy('peb'); t.lump('#C9704A', ell((0, 0, 0), (1, .55, .8)), rough=.05); return t
def frame(i):
    t = i / FPS
    for o in O['arch']: o.hide_render = t < 1.2
    for o in O['gone']: o.hide_render = t > 1.2
    for k, (o, x) in enumerate(O['van']): x += .10 * t; o.location = (x, 28, float(far(x, 28)) + .44 + .03 * abs(math.sin(4 * t + k)))
    # buried 0 .. standing 1 .. half in the sand .42
    up = A.spring((t - 1.60) * .72, 7, 11) if t > 1.60 else 0; dn = step(2.84, 3.04, t); h = up * (1 - dn) + .40 * dn; shake = .014 * math.sin(75 * t) * (1 if 1.40 < t < 1.68 else 0); sq = 1 - .20 * math.exp(-(t - 3.04) * 8) * math.cos((t - 3.04) * 20) if t > 3.04 else 1; base = -1.40 + 1.36 * h
    nk = A.spring(t - 1.84, 6, 12) if t > 1.84 else 0; near_ = step(2.12, 2.40, t) * (1 - step(2.70, 2.9, t)); doze = step(3.1, 3.5, t); chew = math.sin(10 * t) * (1 if t > 2.45 else 0); br = .012 * math.sin(2.4 * t) * doze
    O['camel'].set((-.25 + shake, 0, base), 0, dict(neck=(20 * near_, 0, 100 * (1 - nk) - 6 * near_ + 13 * doze), head=(-6 * near_ + 7 * doze + 1.5 * chew, 6 * near_, -72 * (1 - nk) + 7 * math.sin(3 * t) * near_ - 7 * doze + 2 * chew * (1 - doze)), tufts=(0, 0, 0, *((max(.001, min(1, (t - 1.62) * 8)),) * 3)), earL=(0, 0, 16 * math.sin(14 * t) * (t < 2.4)), earR=(0, 0, -16 * math.sin(14 * t) * (t < 2.4)), tail=(0, 0, 14 * math.sin(5 * t))), sing=1 if 2.26 < t < 2.50 else 0, blink=max(doze * (1 if N else .55), step(2.0, 2.03, t) * 0, 1 - step(1.98, 2.08, t), A.blink(t, 1.3, .1)), squash=sq + br)
    # the lodger between the humps
    z = base + K_ * (1.02 + br); w = 1 if t > 1.6 else 0; hop = .10 * abs(math.sin((t - 3.04) * 9)) * math.exp(-(t - 3.04) * 5) if t > 3.04 else 0; wave = 24 * math.sin(16 * t); yell = 1.70 < t < 2.4
    O['cac'].set((-.19 + shake, -.06, z + hop), 6 * math.sin(2 * t), dict(armL=(0, 0, (34 + wave) if yell else 12 * math.sin(9 * t) if t < 1.4 else 5 * math.sin(2 * t)), armR=(0, 0, -(34 + wave) if yell else -5 * math.sin(2 * t))), sing=1 if yell or 1.10 < t < 1.34 else 0, blink=A.blink(t, 1.7, .4) if t < 3.3 or not N else 1, squash=1 + .10 * math.sin(18 * t) * yell, lean=.10 * math.sin(4 * t) * (t > 1.6))
    for d in O['s1']: d.set(t)
    O['s2'].set(t)
    u = (t - .22) / .95
    if t < 1.3: x, y, g = 1.75 - 3.3 * u, -5.4 + 1.6 * u, abs(math.sin(math.pi * (u * 3 + .2))); O['weed'].location = (x, y, float(near(x, y)) + .21 + .42 * g * (1 - .4 * u)); O['weed'].rotation_euler = (math.radians(40), math.radians(-760 * u), .3)
    else: u = min(max((t - 2.5) / 1.1, 0), 1); u = 1 - (1 - u) ** 2; x, y = 3.0 - 1.9 * u, -1.9; O['weed'].location = (x, y, float(near(x, y)) + .20); O['weed'].rotation_euler = (math.radians(40), math.radians(-430 * u), .3)
    Z.fly(CAM, KEYS, t, .6); CAM.data.dof.aperture_fstop = 3.2 if t < 2.2 else 2.2
