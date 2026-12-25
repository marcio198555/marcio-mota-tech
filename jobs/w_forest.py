"""Forest: hide and seek. Under the mushrooms and past the old trunks to the fox who counts on a stump, then to the bear behind a birch that is much too thin for him. He breathes in, is gone,
and cannot hold it. Last picture: the clearing in the morning mist, the bear sticks out on both sides, ears in the bush, and the fox peeps with one eye."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_forest import PROPS, fir
EVENTS = [(0, 'birds', -.3, 'long, soft forest; by night an owl and crickets'), (.12, 'leaves', .5, 'ferns brush the lens'), (.3, 'whoosh', -.6, 'mushroom passes'), (.62, 'whoosh', .7, 'old trunk passes'), (.85, 'sing', -.3, 'fox counts: three short notes, .85 1.05 1.25'), (1.2, 'pop', 0, 'rabbit ducks into the bush'), (1.55, 'sing', .3, 'bear sees us: oh!'), (1.98, 'whistle', .3, 'bear breathes in, gets thin, .2 s, rising'), (2.62, 'boing', .3, 'and is round again'), (2.75, 'giggle', .3, 'bear'), (3.3, 'pop', -.4, 'very soft: the fox opens one eye')]
DEPTH = (3.0, 40); N = S.NIGHT; CAST.update(PROPS); O = {}; rnd = random.Random(9)
KEYS = [(0, (-2.45, -8.3, .27), (-1.75, -5.6, .40), 1.2), (.5, (-1.50, -6.0, .34), (-.85, -2.5, .46), 1.6), (.95, (-.62, -4.45, .60), (-.70, -1.8, .56), 2.6), (1.22, (-.10, -4.55, .72), (.25, -1.2, .58), 3), (1.55, (.80, -4.50, .72), (1.12, -1.6, .55), 2.9), (2.75, (1.0, -4.20, .64), (1.14, -1.6, .47), 2.6), (3.6, (0, -8, 1.0), (0, 0, 2.94), 6.3), (4.2, (0, -8, 1.0), (0, 0, 2.94), 6.3)]
MIST = S.pick('#E6F7BE', '#5FBFA6')
def G(x, y): return .05 * np.sin(x * 1.1 + .4) * np.sin(y * .8) + .16 * step(1.2, 3.5, np.abs(x)) + .03 * np.sin(x * 2.3 + y * 1.7) - .05
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.2, 6); L = KEYS[-1]; at = lambda u, v, d: Z.spot(L, u, v, d); sun = at(.24, .03, 60); up = np.array(sun) - np.array(L[1])
    if N: moon = at(.60, .135, 60); up = np.array(moon) - np.array(L[1]); Z.sky([(-.25, '#3F9C8C'), (0, '#9FE8B4'), (.08, '#5CBFA2'), (.22, '#2A8180'), (.42, '#17546A'), (1, '#0E2B4A')], 1, [(up, '#F2FFD2', 420, .5), (up, '#8FFFD0', 22, .22)], 50, ('#4FA8B8', '#3F8F86', .62)); Z.sun(-155, 46, 2.0, '#BFF3E4', .1); CAST['moonball'] = lambda: dotmesh('#F6FFE4', 'light'); Z.shine(put('moonball', moon, 2.2, h=.05), .95)
    else: Z.sky([(-.25, '#D9F2A6'), (0, '#FFF9C9'), (.08, '#F1F8C2'), (.22, '#BFEBC0'), (.42, '#74CFA6'), (1, '#2F9E84')], 1, [(up, '#FFFBD0', 9, .42)], 0, ('#BDEFD6', '#DDEFB0', .72)); Z.sun(-148, 48, 5.2, '#FFE39A', .07)
    xs, ys = np.concatenate([np.linspace(-14, -3, 30), np.linspace(-2.9, 2.9, 150), np.linspace(3, 14, 30)]), np.concatenate([np.linspace(-10, 3, 260), np.linspace(3.2, 40, 60)]); X, Y = np.meshgrid(xs, ys); z = G(X, Y); pat = .5 + .5 * np.sin(X * 1.6 + 1.3 * np.sin(Y * 1.1)) * np.sin(Y * 1.3 + X * .4); c = mix(lin('#2A8246'), lin('#66BC4E'), .2 + .7 * pat); c = mix(c, lin('#D3E46E'), np.exp(-((X - .1) / 1.1) ** 2 - ((Y + .6) / 2.2) ** 2) * .75); c = mix(c, lin(MIST), step(3, 24, Y) * .9); Z.matt(S.grid('moss', xs, ys, z, c, 'clay'), .75)
    # four rows of firs that fade into the mist
    for k, (y0, y1, xa, xb, n, q0, q1, f) in enumerate(((2.8, 4.6, 1.95, 4.2, 9, 1.35, 1.85, .05), (8, 11, 2.0, 6.5, 14, 1.7, 2.3, .38), (16, 20, .8, 10, 18, 1.8, 2.6, .64), (27, 32, 0, 14, 20, 2.0, 3.2, .82))):
        CAST[f'fir{k}'] = lambda f=f: fir(Z.blend('#1F7A4D', MIST, f), Z.blend('#46B869', MIST, f))
        for i in range(n): x = (xa + (xb - xa) * ((i // 2 + rnd.uniform(.1, .9)) / (n / 2))) * (1 if i % 2 else -1); y = rnd.uniform(y0, y1); q = rnd.uniform(q0, q1) * (1 if k < 2 else .75 + .25 * min(1, abs(x) / 5)); put(f'fir{k}', (x, y, float(G(x, y)) * .5 + q * .93), (q * .92, q * .92, q), (0, 0, rnd.uniform(0, 360)), .03)
    # near trunks: they frame the picture; two more stand beside the way
    for x, y, s_, h, a in ((-1.06, -3.5, .62, 1.95, 40), (-2.62, -6.9, .60, 1.4, 90), (-.92, -7.0, .50, 1.4, 10)): o = put('bigtrunk', (x, y, float(G(x, y)) + h * 1.02), (s_, s_, h), (0, 0, a), .022); O.setdefault('gone' if y < -5 else 'late', []).append(o)
    global OW; OW = at(.80, .168, 6.35); Z.bar((OW[0] + .10, OW[1], OW[2] - .045), (.98, .075, .075), '#F3E9DA', (0, 7, 0), .036)
    for u, v, d, q in ((-.03, .05, 4.6, .46), (.10, -.01, 4.9, .40), (.23, -.02, 5.2, .32), (1.03, .06, 4.6, .46), (.90, -.01, 4.8, .42), (.76, -.025, 5.1, .32), (.03, .13, 5.3, .22), (.985, .15, 5.3, .22)): put('bush', at(u, v, d), q, (180 * (v < .1), rnd.uniform(-20, 20), rnd.uniform(0, 360)), .025)
    sh = lambda n, x, y, q, tw=0, k=0: Z.shine(put(n, (x, y, float(G(x, y)) + q * .97), q, (rnd.uniform(-6, 6), rnd.uniform(-6, 6), tw), .02), k) if N else put(n, (x, y, float(G(x, y)) + q * .97), q, (rnd.uniform(-6, 6), rnd.uniform(-6, 6), tw), .02); a, b, c_ = S.pick(('shroom', 'shroom', 'shroom2'), ('shroomblue', 'shroompink', 'shroomblue')); G_ = .85
    for n, x, y, q in ((a, -2.10, -7.1, .40), (b, -1.40, -6.75, .27), (c_, -2.02, -5.7, .44), (a, -1.0, -5.55, .20)): O['gone'].append(sh(n, x, y, q, 30 * x, G_))
    for n, u, v, d, late in ((a, .02, .905, 3.5, 1), (c_, .13, .985, 3.3, 1), (b, 1.0, .955, 3.4, 1), (a, .885, .99, 3.2, 1), (a, .40, .885, 7.6, 0), (c_, .445, .915, 7.3, 0), (b, .605, .90, 8.4, 0)): x, y, z = at(u, v, d); q = (z - float(G(x, y))) / 1.72; o = sh(n, x, y, q, 40 * u, G_); late and O.setdefault('late', []).append(o)
    for x, y, q in ((-2.55, -7.4, .42), (-1.62, -7.35, .34), (-1.12, -6.1, .30), (-.40, -3.9, .20), (.98, -4.6, .46), (-1.02, -4.5, .44), (1.25, -1.0, .40), (-1.25, -.4, .42), (.42, -1.1, .22), (-1.6, .8, .5), (1.75, .9, .5), (-.28, -2.6, .16)): put('fern', (x, y, float(G(x, y)) + q * .97), q, (0, 0, rnd.uniform(0, 360)), .025)
    for i in range(46): x, y = rnd.uniform(-1.9, 1.9), rnd.uniform(-5.2, 2.6); CAST['fl0'] = lambda: dotmesh('#FFFFFF', flat=.7); CAST['fl1'] = lambda: dotmesh('#FFD84A', flat=.7); CAST['fl2'] = lambda: dotmesh('#FF8FB4', flat=.7); put(f'fl{i % 3}', (x, y, float(G(x, y)) + .012), rnd.uniform(.016, .030), h=.1)
    BX, BY = 1.16, -1.6; put('birch', (BX, BY, 1.62 * 2.3 - .04), (.84, .84, 2.3), h=.018); put('stump', (-.70, -1.8, float(G(-.7, -1.8)) + .42), .42, (0, 0, 20), .02); put('bush', (.05, 1.0, .36), .44, (0, 0, 30), .02)
    O['bear'], O['fox'], O['hare'], O['owl'] = Act('teddy', .42), Act('fox', .33), Act('rabbit', .36), Act('owl', .19, .02)
    for a_, b_, wa, wb, k in (((-.10, -.02, 15), (.52, .80, 13), .8, 2.5, .15), ((.10, -.04, 14), (.72, .84, 12), .5, 1.7, .12), ((-.30, .10, 16), (.26, .86, 13), .7, 2.2, .13), ((.34, -.04, 16), (.93, .76, 14), .5, 1.5, .08)): Z.beam(at(*a_), at(*b_), wa, wb, S.pick('#FFF2A8', '#A8FFE0'), k * S.pick(1.5, .8))
    Z.plain('fir0', 'fir1', 'fir2', 'fir3', 'bush', 'fern', 'bigtrunk', 'stump')
    S.area((.6, -7, 3.2), (0, -1.6, .4), 2.5, S.pick(46, 34), S.pick('#FFF0CC', '#C8FFF0'))
    if N:
        for x, y, z, w, c in ((-.75, -4.4, .62, 3.5, '#6FE8FF'), (.80, -4.3, .60, 3.5, '#FF9FE4'), (-.15, -1.1, .45, 4, '#7FF0FF'), (-1.9, -6.2, .5, 5, '#8FE8FF')): Z.lamp((x, y, z), w, c, .15)
        CAST['spark'] = lambda: dotmesh('#FFF3A0', 'light'); global FF; FF = []
        for i in range(18): d = 3.4 + 6 * ((i * .27) % 1); p = at((i * .381 + .12) % 1, .77 + .19 * ((i * .618) % 1), d); FF.append((Z.shine(put('spark', p, .007 + .0016 * d, own=i == 0), 3), Z.halo(p, .09 + .02 * d, '#F7F08A', .55), p, i * 1.3))
def frame(i):
    t = i / FPS
    for o in O['gone']: o.hide_render = t > 1.5
    # the fox counts, later one eye peeps
    n = 1 if any(a < t < a + .12 for a in (.85, 1.05, 1.25)) else 0; pe = step(3.28, 3.40, t); O['fox'].set((-.70, -1.8, .335), 14, dict(head=(8 - 6 * n - 4 * pe, 0, 6 * math.sin(5 * t) * (1 - pe) - 5 * pe), tail=(0, 0, 9 * math.sin(3 * t)), eyeL=(0, 0, 0, 1, max(.08, pe), 1)), sing=n, blink=1)
    # the hare
    q = step(.95, 1.08, t) * (1 - step(1.18, 1.27, t)); e = 9 * math.sin(7 * t) * (math.sin(2.1 * t) > .2); O['hare'].set((.06, 1.28, .02 + .24 * q), 0, dict(earL=(0, 0, -e), earR=(0, 0, e * .6)), blink=0)
    # the bear behind the birch
    peek = step(1.36, 1.50, t) * (1 - step(1.74, 1.88, t)); th = step(1.96, 2.14, t) if t < 2.62 else 1 - A.spring(t - 2.62, 7, 24); wd, ht = 1 - .86 * th, 1 + .42 * th; b = math.sin(2.2 * t) * .018 * (t > 3.2); g = 1 if t > 2.72 and t < 3.3 and math.sin(26 * t) > -.2 else 0
    side = .20 * step(3.25, 3.55, t) * (1 + .12 * math.sin(1.1 * t)); O['bear'].set((1.16 - .17 * peek - side, -1.34, .0), 4 - 10 * peek - 40 * side, dict(head=(0, 0, 13 * peek + 60 * side + 5 * math.sin(13 * t) * (2.66 < t < 3.3)), armL=(0, 0, 0), armR=(0, 0, 0)), sing=max(g, 1 if 1.53 < t < 1.76 else 0), blink=max(A.blink(t, 1.45, .1), 1 if 1.94 < t < 2.2 or 2.72 < t < 3.05 else 0), squash=1 + b, roll=-9 * peek - 22 * side); o = O['bear'].o; o.scale = (.42 * wd, .42 * wd, .42 * ht); o.location.z = .42 * ht
    O['owl'].set((OW[0], OW[1] - .02, OW[2]), -10, dict(head=(0, 0, 5 * math.sin(1.3 * t)), wingL=(0, 0, 0)), blink=max(A.blink(t, 2.3, .5), 0 if N else 1))
    if N:
        for o, h, c, k in FF: q = (c[0] + .10 * math.sin(.9 * t + k), c[1], c[2] + .07 * math.sin(1.3 * t + 2 * k)); o.location = h.location = q
    p = Z.fly(CAM, KEYS, t, .7)
    for o in O['late']: o.hide_render = bool(t < 1.5 or p[1] > o.location.y - .5)
    CAM.data.dof.aperture_fstop = 5 if t < .8 else 3.2
