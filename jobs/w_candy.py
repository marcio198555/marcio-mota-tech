"""Candy land: through three flying donuts down to a frog with chewing gum. The bubble grows and grows, lifts him off the ground, he looks worried, pop! Gum on his head like a wig, and he starts again.
Last picture: ice cream hills, lollipop trees, icing runs over the upper edge; the middle of the ground is free for the birthday guest."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_candy import PROPS, SP
from t_sea import PROPS as P2
EVENTS = [(0, 'wind', 0, 'light, sweet, with a music box far away'), (.28, 'whoosh', 0, 'through the first donut'), (.56, 'whoosh', 0, 'second donut'), (.80, 'whoosh', 0, 'third donut'), (1.0, 'crunch', -.2, 'frog chews, two soft smacks until 1.3'), (1.3, 'whistle', -.1, 'bubble grows, rising slowly until 2.4'), (1.8, 'boing', -.1, 'he leaves the ground, soft'), (2.12, 'sing', -.2, 'frog, worried: uh'), (2.42, 'pop', -.1, 'the bubble bursts, big and round'), (2.5, 'drip', 0, 'bits of gum fall, until 2.9'), (2.72, 'boing', -.4, 'he lands on the marshmallow'), (3.0, 'giggle', .5, 'far away'), (3.45, 'pop', -.4, 'tiny: a new small bubble')]
DEPTH = (3.6, 40); N = S.NIGHT; CAST.update(PROPS); CAST['cloud'] = P2['cloud']; O = {}; rnd = random.Random(31); L = (3.6, (0, -8, .75), (0, 0, 2.694), 6.5); at = lambda u, v, d: Z.spot(L, u, v, d); P, QF, BASE = (-.80, -1.55), .56, .15
RINGS = [(1.15, -14.4, 2.75), (.25, -11.6, 1.95), (-.32, -9.1, 1.30)]
KEYS = [(0, (2.0, -17.4, 3.65), (1.0, -12.5, 2.35), 3), (.28, RINGS[0], (-.10, -9.5, 1.45), 3.5), (.56, RINGS[1], (-.75, -5, .80), 4), (.80, RINGS[2], (-.80, -1.6, .72), 5), (1.20, (-.45, -5.0, .82), (-.66, -1.5, .66), 3.5), (2.30, (-.18, -4.75, 1.05), (-.55, -1.5, 1.35), 3.3), (2.72, (-.30, -5.0, .95), (-.72, -1.5, .75), 3.5), L, (4.2, *L[1:])]
def G(x, y): return .035 * np.sin(x * 1.4 + .7) * np.sin(y * 1.1 + .3) + .20 * step(1.5, 3.4, np.abs(x)) + .30 * step(3, 8, y)
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.0, 6); up = np.array([-3, 9, 5.0])
    if N: Z.sky([(-.25, '#E07AB8'), (0, '#FFA6C4'), (.05, '#D87ACB'), (.15, '#8F5AC8'), (.32, '#54409F'), (.6, '#332A78'), (1, '#231F58')], 1, [(up, '#FF9AD8', 8, .10)], 48, ('#8F86FF', '#D88AD0', .66)); Z.sun(-135, 42, 1.5, '#D8D0FF', .1)
    else: Z.sky([(-.25, '#FFE3EE'), (0, '#FFF6EC'), (.05, '#FFE4EF'), (.15, '#FFC8E2'), (.32, '#DDB6FA'), (.6, '#A9B4FF'), (1, '#8FA0FF')], 1, [(up, '#FFFFFF', 8, .12)], 0, ('#DCD8FF', '#FFE0EC', .80)); Z.sun(-56, 40, 4.2, '#FFE8C6', .07)
    xs, ys = np.concatenate([np.linspace(-20, -3.6, 24), np.linspace(-3.5, 3.5, 150), np.linspace(3.6, 20, 24)]), np.concatenate([np.linspace(-19, -8.2, 60), np.linspace(-8, 5, 200), np.linspace(5.2, 30, 40)]); X, Y = np.meshgrid(xs, ys); z = G(X, Y); w = np.sin(X * 1.1 + 1.6 * np.sin(Y * .75 + .4) + .5 * Y); c = mix(lin(S.pick('#FFC2DC', '#F2A2CC')), lin('#FFF6F4'), step(-.35, .35, w)); Z.matt(S.grid('icing', xs, ys, z + .018 * step(-.35, .35, w), c, 'clay'), .42)
    for k, q in enumerate(SP): CAST[f'sp{k}'] = lambda q=q: _sprinkle(q)
    for i in range(170): x, y = rnd.uniform(-3, 3), rnd.uniform(-5.4, 4); (abs(x) > .45 or y > .8 or y < -3.6 or i % 5 == 0) and math.hypot(x - P[0], y - P[1]) > .45 and put(f'sp{i % 5}', (x, y, float(G(x, y)) + .030), rnd.uniform(.055, .085), (90, 0, rnd.uniform(0, 180)), h=.05)
    # ice cream hills, lollipop trees, canes
    for n, x, y, q in (('scoop2', -3.6, 7.5, 2.0), ('scoop', 3.5, 8.0, 2.1), ('scoop3', .2, 14, 2.3), ('scoop4', -6.6, 13, 2.8), ('scoop2', 6.8, 14, 3.0), ('scoop', -3.4, 19, 3.0), ('scoop3', 4.4, 21, 3.3), ('scoop4', 1.2, 26, 3.2), ('scoop2', -9, 24, 4.2), ('scoop', 10, 25, 4.2)): Z.matt(put(n, (x, y, q * .22), (q, q, q * .86), (0, 0, x * 40), .03), .55)
    ME.get('scoop') and [Z.plain(n) for n in ('scoop', 'scoop2', 'scoop3', 'scoop4')]
    for n, x, y, q, a in (('lolly', -1.72, 1.3, .92, 16), ('lolly2', 1.95, 1.9, 1.0, -14), ('lolly3', -2.75, 3.6, 1.15, 10), ('lolly', 2.95, 4.2, 1.2, -8), ('lolly2', -1.55, 5.6, .95, 6), ('lolly3', 1.5, 6.8, .9, -6), ('lolly2', -2.1, -9.3, .9, 20), ('lolly', 1.5, -8.8, .85, -30)): put(n, (x, y, float(G(x, y)) + q * .97), q, (0, 0, a), .02)
    for n, x, y, q, a in (('cane', -2.35, .35, .72, 0), ('cane2', 2.5, .2, .74, 180), ('cane', 1.0, 4.6, .6, 180), ('cane2', -.9, 4.4, .55, 0), ('cane', 1.7, -12.5, .9, 160), ('cane2', -1.3, -11.2, .8, 0)): put(n, (x, y, float(G(x, y)) + q * .97), q, (0, 6 if a else -6, a), .02)
    put('machine' , (1.12, -.62, .60), .62, (0, 0, -16), .016); put('macaron2', (.86, -1.85, .085), .165, (0, 0, 0), .02); put('macaron3', (1.02, -1.80, .24), .155, (6, 8, 0), .02); put('gumdrop2', (1.42, -1.75, .13), .16); put('gumdrop', (-1.36, -2.05, .13), .16); put('gumdrop3', (-1.24, -.75, .15), .19); put('gumdrop', (1.62, .5, .2), .24)
    m = Toy('mallow'); m.lump('#FFFFFF', cyl((0, 0, 0), .95, .42, .30), rough=.012, paint=[('#FFC6DC', [box((0, -.1, 0), (2, .12, 2))], .03)]); CAST['mallow'] = lambda: m; O['mallow'] = put('mallow', (*P, .075), (.42, .42, .19), h=.03)
    for n, p, k, yaw, pit in zip(('ringdonut', 'ringdonut2', 'ringdonut3'), RINGS, (1.12, 1.0, .92), (20, 16, 6), (-14, -14, -12)): O.setdefault('ring', []).append((put(n, p, k, (pit, 0, yaw), .016), k))
    q = at(.5, .092, 4.3); O['ice'] = put('icing', (q[0], q[1], q[2] + .02), (.72, .60, .60), (0, 0, 0), .014); CAST['cc'] = lambda: _tint(P2['cloud'](), S.pick('#FFD3E8', '#D79AE0')); CAST['cb'] = lambda: _tint(P2['cloud'](), S.pick('#CFE2FF', '#8F8FE6'))
    for n, u, v, d, k in (('cc', .10, .205, 40, 2.6), ('cb', .93, .195, 42, 2.8), ('cb', .30, .175, 50, 1.6)): Z.shine(put(n, at(u, v, d), k, h=.025), S.pick(.22, .14))
    O['frog'], O['cap'] = Act('frog', QF), put('gumcap', (0, 0, -9), QF * .92, h=.016); CAST['bub'] = lambda: _ball('#FF6FB2'); O['bub'] = put('bub', (0, 0, -9), .1, h=.03); Z.shine(O['bub'], .10); O['bits'] = Z.Drops('bub', 46, (0, 0, 0), 2.42, .050, 1.9, 1.9, 6, 4)
    if N:
        for n in ('lolly', 'lolly2', 'lolly3', 'gumdrop', 'gumdrop2', 'gumdrop3', 'machine'): n in ME and Z.shine(type('o', (), dict(data=ME[n]))(), .34)
        for x, y, z, w, c in ((-1.72, .9, 1.25, 10, '#FF8FC0'), (1.95, 1.4, 1.35, 10, '#7FE0FF'), (1.0, -1.4, .8, 8, '#FFC48A'), (-1.3, -2.3, .7, 6, '#FFB0D8')): Z.lamp((x, y, z), w, c, .3)
        for x, y, z, k, c in ((-1.72, 1.2, 1.18, .95, '#FF7FB8'), (1.95, 1.8, 1.27, 1.0, '#6FD8F8')): Z.halo((x, y, z), k, c, .30)
    S.area((-.6, -7.6, 3.2), (-.5, -1.4, .6), 2.2, S.pick(44, 38), S.pick('#FFF4EC', '#FFD8EE'))
def _sprinkle(c): t = Toy('sprinkle'); t.lump(c, cap((0, -.62, 0), (0, .62, 0), .32), rough=0); return t
def _ball(c): t = Toy('ball'); t.lump(c, ball((0, 0, 0), 1), rough=0, mat='gloss'); return t
def _tint(t, c): t.lumps[0]['color'] = c; return t
def frame(i):
    t = i / FPS
    for o, k in O['ring']: o.hide_render = t > 1.3
    # the bubble decides
    grow = step(1.28, 2.40, t); r = .045 + .415 * grow ** 1.25 if t < 2.42 else 0; lift = step(1.75, 2.40, t) * .82; tp = t - 2.42; h0 = BASE + .82; z = BASE + lift if t < 2.42 else max(BASE, h0 + 1.2 * tp - 9.5 * tp * tp); w = t - 2.72; hit = math.exp(-w * 6) * math.cos(w * 20) if w > 0 else 0; air = step(1.75, 1.95, t) * (t < 2.72); chew = math.sin(20 * t) * (.95 < t < 1.28); yaw = 34 + 16 * step(1.3, 1.9, t) - 40 * step(2.6, 3.1, t); z = z if t < 2.72 else BASE + .045 * abs(math.sin(9 * w)) * math.exp(-4 * w)
    O['mallow'].scale = (.42 * (1 + .10 * hit), .42 * (1 + .10 * hit), .19 * (1 - .30 * hit)); O['mallow'].location.z = .075 * (1 - .30 * hit)
    O['frog'].set((P[0] + .05 * math.sin(3 * t) * air, P[1], z), yaw, dict(head=(-7 * grow * (t < 2.42) + 2 * chew, 0, 3 * chew + 4 * math.sin(5 * t) * air)), sing=1 if 2.42 < t < 2.62 else 0, blink=max(A.blink(t, 1.15, .35) if t < 2.4 else A.blink(t, 1.3, .1), 1 if 2.70 < t < 2.86 else 0), squash=1 + .02 * chew + .07 * air - .24 * hit, roll=7 * math.sin(4.2 * t) * air * (t < 2.42))
    f = O['frog']; mp = f.r['pivots'][f.r['bones'].index('smile')]; m = f.at(float(mp[0]), float(mp[1]) - .02, float(mp[2]) + .02); ya = math.radians(yaw); fw = np.array([math.sin(ya), -math.cos(ya), 0]); wob = 1 + .03 * math.sin(17 * t) * grow
    if t < 2.42: O['bub'].location = m + fw * r * .93 + np.array([.16 * r, 0, -.06 * r]); O['bub'].scale = (r * wob, r * wob, r * (2 - wob)); O['bub'].hide_render = t < 1.0
    else: q = .070 * step(3.38, 3.60, t) * (1 + .16 * math.sin(2.4 * t)); O['bub'].location = m + fw * q * .9; O['bub'].scale = (max(q, .001),) * 3; O['bub'].hide_render = t < 3.38
    O['bits'].p = P[0] + .42, P[1] - .25, BASE + 1.35; O['bits'].set(t); c = O['cap']; c.hide_render = t < 2.42; hd = f.at(0, .68, -.04); c.location = hd + np.array([0, 0, .02 * hit]); c.rotation_euler = (math.radians(-4), math.radians(5), ya); e = A.spring(t - 2.42, 9, 20) if t > 2.42 else .01; c.scale = (QF * .80 * e, QF * .80 * e, QF * .72 * e)
    CAM.data.dof.aperture_fstop = 3.4 if t < 1.1 else 2.8; Z.fly(CAM, KEYS, t, .35)
