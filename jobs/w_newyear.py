"""New Year in the village: the clock on the tower holds its breath, the hand jumps to twelve. Somebody has hidden the rocket under the snowman's hat: the hat flies past us and becomes the biggest firework.
Last picture: fireworks stand over the square like flowers, the snowman has lost his hat and the dog has found it. The middle of the square stays free (a toy lands there)."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_newyear import PROPS
from t_props_forest import fir
EVENTS = [(0, 'wind', 0, 'soft winter night'), (.2, 'fire', -.4, 'fuse hisses under the hat, until 1.5'), (.7, 'whoosh', .2, 'up to the tower'), (1.08, 'glass', .2, 'tick'), (1.34, 'bell', .3, 'twelve: big deep stroke'), (1.36, 'sing', .3, 'clock, happy, long'), (1.5, 'whistle', -.3, 'the hat takes off, rising, .45 s'), (1.62, 'whoosh', 0, 'hat passes the lens'), (1.74, 'pop', -.5, 'firework'), (1.98, 'pop', .3, 'the biggest firework'), (2.0, 'twinkle', 0, 'long, sparks'), (2.05, 'bell', .3, 'second stroke'), (2.2, 'pop', .7, 'firework'), (2.36, 'pop', -.9, 'firework'), (2.52, 'pop', .9, 'firework'), (2.6, 'giggle', 0, 'the friends hop and cheer'), (2.8, 'bell', .3, 'third stroke'), (3.36, 'hop', .5, 'hat lands on the dog')]
DEPTH = (3.4, 34); N = S.NIGHT; CAST.update(PROPS); O = {}; rnd = random.Random(8); L = (3.6, (0, -8, 1.0), (0, 0, 2.94), 6.6); at = lambda u, v, d: Z.spot(L, u, v, d); QT, TW, SN, DG = 1.18, (1.78, 5.0), (-.86, -1.45), (.80, -1.5)
KEYS = [(0, (-1.75, -4.7, .60), (-.95, -1.3, .52), 2.6), (.42, (-1.02, -3.55, .66), (-.80, -1.3, .60), 2.1), (.98, (.95, 1.3, 1.75), (1.72, 5, 1.62), 3.4), (1.38, (1.40, 2.35, 1.72), (1.76, 5, 1.60), 2.5), (1.72, (.75, .1, 2.15), (.75, 9, 5.6), 9), (2.12, (.20, -1.8, 1.9), (.30, 10, 6.6), 14), (2.75, (.02, -5.6, 1.25), (.05, 4, 4.3), 9), L, (4.2, *L[1:])]
BU = [('burst2', .60, .128, 30, 1.95, 1.98), ('burst1', .185, .150, 28, 1.50, 1.74), ('burst3', .925, .195, 29, 1.35, 2.20), ('burst4', -.005, .335, 30, 1.45, 2.36), ('burst1', 1.01, .430, 30, 1.25, 2.52), ('burst3', .385, .205, 34, .75, 2.64), ('burst2', .02, .545, 34, .80, 2.76)]
HAT = [(1.46, (SN[0], SN[1], .84)), (1.62, Z.ahead(KEYS, 1.62, .34, .66, 1.9)), (1.76, Z.ahead(KEYS, 1.76, .52, .40, 5.5)), (1.98, at(.60, .128, 30))]
def setup():
    S.tall(); global CAM; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.0, 6); up = np.array([0, 9, 3])
    Z.sky(S.pick([(-.25, '#FFC2A6'), (0, '#FFC9A8'), (.05, '#D99CC4'), (.15, '#7F7FD6'), (.32, '#3F57BE'), (.6, '#27399C'), (1, '#1C2A7C')], [(-.25, '#B07AC0'), (0, '#D88FC0'), (.05, '#8F68C2'), (.15, '#4A48AE'), (.32, '#26307F'), (.6, '#161D58'), (1, '#10153F')]), 1, [(up, '#8FA4FF', 6, S.pick(.10, .07))], 50, S.pick(('#93A6FF', '#C7A6E8', .85), ('#7A8CF6', '#9A86D8', .62))); Z.sun(-128, 40, S.pick(1.9, 1.2), '#C6D2FF', .1)
    xs, ys = np.concatenate([np.linspace(-22, -4, 24), np.linspace(-3.9, 3.9, 130), np.linspace(4, 22, 24)]), np.concatenate([np.linspace(-9.5, 6, 200), np.linspace(6.2, 46, 60)]); X, Y = np.meshgrid(xs, ys); z = .05 * np.sin(X * 1.2 + .6) * np.sin(Y * .8) + .16 * step(1.6, 4, np.abs(X)) + .025 * np.sin(X * 3.1 + Y * 2.2); c = mix(lin('#C9D6FF'), lin('#FFFFFF'), .55 + 4 * (z - .02)); c = mix(c, lin('#FFE3BE'), np.exp(-(X / 1.5) ** 2 - ((Y + .8) / 2.4) ** 2) * .5); Z.matt(S.grid('snow', xs, ys, z, c, 'clay'), .55)
    CAST['firs'] = lambda: fir('#2A6A66', '#EAF4FF'); CAST['firf'] = lambda: fir(S.pick('#4F6CA8', '#38478F'), S.pick('#A9BCEB', '#7F8FD0'))
    for n, x, y, q, a in (('house1', -2.05, 2.6, 1.12, 24), ('house2', -2.35, 7.2, 1.10, 16), ('house3', 2.95, 3.0, 1.10, -24), ('house4', 3.6, 9.5, 1.15, -14), ('house3', -4.4, 13, 1.2, 10), ('house1', -3.1, 23, 1.25, 8), ('house4', -5.0, 27, 1.15, 0), ('house2', 3.1, 23.5, 1.25, -8), ('house1', 5.4, 21, 1.3, -12), ('house2', -5.8, 21, 1.3, 12)): put(n, (x, y, q * .99), q, (0, 0, a), .02)
    for x, y, q in ((-3.35, 5.0, .95), (-1.95, 11.5, .95), (4.3, 6.3, 1.1), (2.1, 14.5, 1.0), (-3.2, 9.8, 1.15)): put('firs', (x, y, q * .95), q, (0, 0, x * 40), .03)
    for i in range(26): x = rnd.uniform(-14, 14); y = rnd.uniform(28, 38); q = rnd.uniform(1.1, 1.8); put('firf', (x, y, q * .9), q, (0, 0, i * 40), .03)
    O['tower'] = Act('tower', QT, .014)
    for x, y in ((-1.28, 1.9), (1.16, 2.3)): O.setdefault('late', []).extend([put('post', (x, y, .82), .85), Z.lamp((x, y - .22, 1.42), 9, '#FFB766', .1), Z.halo((x, y - .12, 1.43), .62, '#FFC25E', .55)])
    for x, y, w in ((-1.95, 1.3, 9), (-2.1, 5.9, 8), (2.3, 1.9, 8), (.2, 21, 30)): Z.lamp((x, y, .75), w, '#FFB45E', .3)
    # strings of lights across the top
    CAST.update({f'bulb{k}': (lambda c=c: dotmesh(c, 'light', 1.25)) for k, c in enumerate(('#FF5B6E', '#FFD23A', '#4FD8A0', '#5BB8FF', '#FF9DE0'))}); nb = 0
    for a, b, sag, n in ((at(-.06, -.004, 4.7), at(1.06, .004, 4.7), .30, 19),):
        P = Z.swag(a, b, sag, 60); Z.cable(P, .006, '#24386E')
        for j in range(n): q = np.array(P[int((j + .5) * 59 / n)]) - np.array([0, 0, .055]); o = put(f'bulb{nb % 5}', tuple(q), .036, h=.12); nb += 1; j % 2 == 0 and Z.halo(tuple(q + np.array([0, -.02, 0])), .15, ('#FF7A88', '#FFD96A', '#7FE8B8', '#8FCBFF', '#FFB8E8')[(nb - 1) % 5], .55)
    [Z.shine(type('o', (), dict(data=ME[f'bulb{k}']))(), 1.2) for k in range(5)]
    O['bu'] = []
    for k, (n, u, v, d, q, t0) in enumerate(BU): p = at(u, v, d); o = put(n, p, .01, (k * 40, k * 25, 0), .02); O['bu'].append((o, Z.halo((p[0], p[1] - .3, p[2]), .01, ('#FFB45E', '#FF7AB0', '#7FE0F0', '#B79BFF', '#FF7AB0', '#7FE0F0', '#FFB45E')[k], S.pick(.30, .42)), q, t0, k))
    for n in ('burst1', 'burst2', 'burst3', 'burst4'): Z.shine(type('o', (), dict(data=ME[n]))(), 1.15)
    O['fl'] = [(Z.lamp(p, 0, c, .8), t0) for p, c, t0 in (((-2.2, -3.5, 5), '#FF7AB0', 1.74), ((1.5, -3, 5.5), '#FFC45E', 1.98), ((2.8, -2, 4.5), '#6FE0F0', 2.20), ((-2.8, -2.5, 4), '#A98BFF', 2.36))]
    O['man'], O['koala'], O['cat'], O['lion'], O['dog'] = Act('bald', .43), Act('koalah', .37), Act('cath', .33), Act('lionh', .38), Act('dogbare', .38); O['hat'], O['rocket'] = put('tophat', (0, 0, -9), .43, h=.014), put('rocket', (0, 0, -9), .43); CAST['spk'] = lambda: dotmesh('#FFE08A', 'light'); O['trail'] = [put('spk', (0, 0, -9), .04, h=.12) for _ in range(64)]; O['fuse'] = [put('spk', (0, 0, -9), .02) for _ in range(7)]; Z.shine(O['trail'][0], 1.3)
    CAST.update({f'cf{k}': (lambda c=c: dotmesh(c, 'clay', .25)) for k, c in enumerate(('#FF5B6E', '#FFD23A', '#4FC890', '#5BA8FF', '#FF8FD0'))}); O['conf'] = [(put(f'cf{i % 5}', (0, 0, -9), rnd.uniform(.020, .032), h=.15), rnd.uniform(-1.9, 1.9), rnd.uniform(-4.6, 2.5), rnd.uniform(1.75, 2.35), rnd.uniform(0, 6)) for i in range(70)]
    S.area((-1.8, -7.5, 3.6), (0, -1.3, .4), 2.4, S.pick(70, 56), '#FFE2C0')
def frame(i):
    t = i / FPS; bong = t > 1.34; ring = math.exp(-(t - 1.36) * .75) if bong else 0
    for o in O['late']: o.hide_render = t < 1.6
    # the clock holds its breath, jumps, sings
    j = A.spring(t - 1.34, 9, 30) if bong else 0; hold = step(1.02, 1.2, t) * (1 - step(1.33, 1.36, t)); O['tower'].set((*TW, -.02), -13, dict(minute=(0, 0, 15 * (1 - j) + .7 * math.sin(70 * t) * hold), hour=(0, 0, .6 * (1 - j)), bell=(0, 0, 34 * ring * math.sin(9 * (t - 1.34)))), sing=(1 if bong and t < 2.2 else 0), blink=max(A.blink(t, 1.4, .3), .55 * hold), squash=1 + .012 * hold - .03 * math.exp(-(t - 1.34) * 7) * math.sin(30 * (t - 1.34)) * bong)
    # the hat with the rocket
    o, r, gone = O['hat'], O['rocket'], t > 1.98; sh = .010 * math.sin(80 * t) * step(.9, 1.45, t) * (t < 1.46)
    if t < 1.46: q = np.array([SN[0] + sh, SN[1], .43]); a = 0; o.location = q; r.location = q; o.rotation_euler = r.rotation_euler = (0, 0, 0)
    elif not gone: q = track(HAT, t); w = track(HAT, t + .02) - q; o.location = q - np.array([0, 0, .25]); r.location = o.location; o.rotation_euler = r.rotation_euler = (-math.atan2(w[1], w[2]) * .8, math.atan2(w[0], w[2]), 0)
    else:
        v = min((t - 1.98) / 1.38, 1); a = np.array(at(.60, .14, 12)); b = np.array([DG[0] - .01, DG[1] - .035, .38 * 1.80 - .43 * .52]); q = a + (b - a) * (v ** 1.6); o.location = q + np.array([.35 * math.sin(v * 11) * (1 - v), 0, .05 * abs(math.sin((t - 3.36) * 14)) * math.exp(-(t - 3.36) * 8) if v >= 1 else 0]); o.rotation_euler = (math.radians(-4 - 380 * (1 - v)), math.radians(-9 + 240 * (1 - v)), 0)
    r.hide_render = gone
    for k, o in enumerate(O['trail']): tk = 1.47 + .0080 * k; e = t - tk; o.hide_render = not 0 < e < .55; q = track(HAT, tk); f = (1 + .16 * max(0, q[1])) * (.4 + 2 * e); o.location = (q[0] + .16 * f * math.sin(k * 5.1), q[1] + .1 * f * math.cos(k * 3.3), q[2] - .35 - .22 * f * abs(math.sin(k * 2.7)) - .6 * e * e); s_ = .017 * (1 + .07 * max(0, q[1])) * (.6 + .8 * abs(math.sin(k * 1.9))) * max(.01, 1 - e / .55); o.scale = (s_,) * 3
    for k, o in enumerate(O['fuse']): e = (t * 5 + k / 7) % 1; a = k * 2.4 + 9 * t; o.hide_render = t > 1.46; o.location = (SN[0] + .19 + .10 * e * math.cos(a), SN[1] - .16 + .06 * e * math.sin(a), .655 + .10 * e); o.scale = (.013 * (1 - e) + .002,) * 3
    # fireworks open like flowers and stay
    for o, h, q, t0, k in O['bu']: g = 1 - math.exp(-(t - t0) * 6.5) * (1 - 0) if t > t0 else 0; s_ = max(.001, q * g * (1 + .02 * math.sin(1.4 * t + k))); o.scale = (s_,) * 3; o.location.z = o.location.z if t < t0 else BUZ[k] - .10 * step(t0 + .4, 4.4, t); o.rotation_euler.z = .10 * t + k; h.scale = (max(.001, q * 1.9 * g),) * 3; o.hide_render = h.hide_render = t <= t0
    for l, t0 in O['fl']: l.data.energy = (560 * math.exp(-(t - t0) * 3.2) + S.pick(26, 34)) if t > t0 else 0
    # the friends
    ch = step(1.5, 1.7, t) * (1 - step(3.1, 3.4, t)); lk = step(1.45, 1.7, t)
    def friend(n, x, y, yaw, ph, al=0): z, s_ = A.hop((t * 2.1 + ph) % 1, .30) if ch > .5 else (0, 1); O[n].set((x, y, z * .40), yaw, dict(head=(-20 * lk + 2 * math.sin(1.3 * t + ph * 6), 0, 5 * math.sin(2 * t + ph * 6)), armL=(0, 0, 70 * lk * al), armR=(0, 0, -70 * lk * al)), sing=1 if ch > .5 and math.sin(9 * t + ph * 9) > -.3 else 0, blink=A.blink(t, 1.9, ph), squash=s_)
    friend('koala', -1.30, -.55, 14, .1); friend('cat', -.52, -.15, 8, .45); friend('lion', 1.32, -.60, -16, .7); hit = math.exp(-(t - 3.36) * 8) * math.cos((t - 3.36) * 24) if t > 3.36 else 0; O['dog'].set((*DG, 0), -10, dict(head=(-14 * lk * (1 - step(3.2, 3.4, t)) - 3, 0, 5 * math.sin(2 * t))), sing=1 if ch > .5 and math.sin(9 * t) > -.3 and t < 3.0 else 0, blink=A.blink(t, 1.7, .4), squash=1 - .15 * hit)
    ho = step(1.46, 1.54, t); O['man'].set((*SN, 0), 12, dict(head=(-22 * step(1.5, 1.75, t), 0, 6 * math.sin(2.2 * t) * (t < 1.4) - 5 * step(3.0, 3.5, t)), armL=(0, 0, 42 * ho), armR=(0, 0, -42 * ho)), sing=1 if 1.48 < t < 1.9 else 0, blink=A.blink(t, 1.6, .2), squash=1 - .12 * (math.exp(-(t - 1.46) * 7) * math.cos((t - 1.46) * 22) if t > 1.46 else 0))
    for o, x, y, t0, k in O['conf']: e = max(0, t - t0); z = 3.6 - 2.6 * e; o.hide_render = t < t0; o.location = (x + .12 * math.sin(5 * e + k) * (z > .05), y, max(z, .035)); o.rotation_euler = (4 * min(e, 1.35) + k, 5 * min(e, 1.35), k) if z > .035 else (0, 0, k)
    Z.fly(CAM, KEYS, t, .4); CAM.data.dof.aperture_fstop = 3.4 if t < 1.5 else 2.5
BUZ = [at(u, v, d)[2] for _, u, v, d, _, _ in BU]
