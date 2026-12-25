"""Neon city: a fast flight down the glowing street, and suddenly everything is dark: a small robot has pulled the plug of the whole city, because he wanted to make toast.
Toast is ready, plug back, the lights come back in a wave. Last picture: skyline, great soft sun, signs above, the robot who has done nothing at all."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A, sets as Z
from sets import *
from t_props_neon import PROPS
EVENTS = [(0, 'engine', 0, 'city hum with a beat, until 1.5'), (.2, 'whoosh', -.6, 'neon sign passes'), (.42, 'whoosh', .6, 'neon sign passes'), (.62, 'engine', .5, 'small car comes towards us and passes'), (.85, 'whoosh', -.5, 'neon sign passes'), (1.52, 'pop', -.2, 'plug out: clack, all sound stops at once'), (1.62, 'thunder', 0, 'humming dies away, falling, .3 s'), (1.9, 'fire', -.4, 'toaster glows, tiny crackle in the silence'), (2.16, 'bell', -.4, 'ding'), (2.18, 'boing', -.4, 'toast jumps out'), (2.24, 'sing', -.3, 'robot, happy, two notes'), (2.42, 'pop', -.2, 'plug in: clack'), (2.46, 'whoosh', 0, 'the lights come back in a wave, rising, .5 s'), (2.5, 'twinkle', 0, 'long, sparkling'), (3.3, 'whistle', -.3, 'robot whistles as if nothing had happened')]
DEPTH = (3.6, 45); N = S.NIGHT; CAST.update(PROPS); O = {}; rnd = random.Random(21); L = (3.6, (0, -8, 1.0), (0, 0, 2.94), 6.5); at = lambda u, v, d: Z.spot(L, u, v, d); R = (-.70, -1.35)
KEYS = [(0, (.15, -25.5, 2.3), (-.10, -14, 1.5), 5), (.5, (-.22, -16.8, 1.35), (.10, -6, 1.1), 4), (.95, (.10, -8.6, 1.0), (-.45, -1.3, .75), 4), (1.35, (-.42, -4.85, .78), (-.66, -1.3, .50), 3.4), (2.30, (-.52, -4.50, .70), (-.68, -1.3, .46), 3.1), (2.72, (-.40, -5.1, .82), (-.40, 0, 1.05), 4), L, (4.2, *L[1:])]
INK = S.pick('#6B4FC0', '#3A2A86'); C3 = ('#FFD879', '#FF8FCB', '#7FE8F0'); PK, AQ, YE, GR, OR = '#FF4FA8', '#35E0F0', '#FFD02E', '#5BF08A', '#FF8A3C'
def setup():
    S.tall(); global CAM, SKY, RING, M_; CAM = S.camera((0, -7, 1), (0, 0, 1), 50, 3.2, 6); sun = at(.5, .735, 60); up = np.array(sun) - np.array(L[1])
    if N: SKY = Z.sky([(-.25, '#D8439A'), (0, '#F060A8'), (.05, '#B0389F'), (.15, '#6A2A9E'), (.32, '#37207C'), (.6, '#1E1456'), (1, '#120C3A')], 1, [(up, '#FF7AC0', 60, .34)], 50, ('#7A5CF0', '#B050C0', .62)); O['key'] = Z.sun(-60, 45, .9, '#A9A0FF', .1)
    else: SKY = Z.sky([(-.25, '#FFB4A6'), (0, '#FFCDB0'), (.05, '#FFACC4'), (.15, '#E38FE0'), (.32, '#A97BEF'), (.6, '#7A5FE4'), (1, '#5444C8')], 1, [(up, '#FFE0C0', 60, .30)], 0, ('#B9A4FF', '#F0A8D0', .80)); O['key'] = Z.sun(-60, 42, 2.4, '#FFD9C0', .1)
    # the great sun: stripes only near the roofs, soft enough to stand behind the board
    n = 40; V, F, C = [], [], []; r = 6.6
    for i in range(n): y = r * math.sin(-math.pi / 2 + math.pi * (i + .5) / n); w = math.sqrt(max(0, r * r - y * y)); V.append((w, y))
    P = Toy('disc'); P.lump(S.pick('#FFF0C0', '#FF9FD0'), ell((0, 0, 0), (1, 1, .06)), rough=0, mat='light', paint=[(S.pick('#FF9CC0', '#FF5FB0'), [ell((0, -1.15, 0), (1.6, .85, 1))], .9)] + [(S.pick('#F6A0CE', '#B0389F'), [box((0, y, 0), (2, h, 1), .001)], .012) for y, h in ((-.12, .022), (-.30, .034), (-.50, .046), (-.72, .06))]); CAST['disc'] = lambda: P; Z.shine(put('disc', sun, r, h=.018), S.pick(.50, .42))
    # houses in five rings; the light comes back ring by ring
    walls = [S.pick(a, b) for a, b in (('#7A5AD8', '#40308F'), ('#9A5FD0', '#55308A'), ('#5F6BE0', '#2F3A94'))]; M_ = [[Z.tower_mat(f'tw{k}{j}', w, C3, 2.4 - .25 * k, 1.9 - .22 * k, S.pick(1.25, 1.75), .55) for j, w in enumerate(walls)] for k in range(5)]; RING = [[] for _ in range(5)]
    def house(x, y, w, d, h, k, j): o = Z.bar((x, y, h / 2), (w, d, h), INK, bevel=.07); o.data.materials[0] = M_[k][j % 3]; q = rnd.random(); (Z.matt(Z.bar((x + .1 * w, y, h + .10), (w * .45, d * .5, .20), walls[(j + 1) % 3], bevel=.03)) if q < .5 else Z.cable([(x, y, h), (x, y, h + .55)], .018, '#8E7BE0')); return o
    for i in range(13): y = -24.5 + 2.35 * (i // 2); s = 1 if i % 2 else -1; y < -9.3 and house(s * rnd.uniform(1.75, 1.95), y, 1.5, 2.1, rnd.uniform(3.4, 7), 0, i)
    f = lambda u, edge, mid: mid + (edge - mid) * min(1, abs(2 * u - 1) ** 1.6)
    for k, (d, n, e, m_) in enumerate(((13.5, 7, .665, .775), (20, 9, .645, .745), (28, 12, .640, .725), (38, 14, .650, .715))):
        for i in range(n): u = (i + .5 + rnd.uniform(-.15, .15)) / n * 1.24 - .12; w = 1.02 * d * .405 * 1.24 / n; h = 1 + (.80 - f(u, e, m_) - rnd.uniform(-.018, .022)) * .81 * d; k == 0 and .30 < u < .70 or house((u - .5) * d * .405, -8 + d + rnd.uniform(-.6, .6), w * rnd.uniform(.80, .98), 1.8, h, k + 1, i + k)
    # street: dark, smooth, with glowing lines
    g = Z.bar((0, 0, -.05), (120, 130, .10), S.pick('#5A3FB0', '#241660'), bevel=.01, kind='sea'); m = g.data.materials[0].copy(); g.data.materials[0] = m; t = m.node_tree; Nn, K = t.nodes.new, t.links.new; b = t.nodes['Principled BSDF']; tc, sp = Nn('ShaderNodeTexCoord'), Nn('ShaderNodeSeparateXYZ'); K(tc.outputs['Object'], sp.inputs[0]); Z.cheap(m, .22)
    def F_(op, *a):
        n = Nn('ShaderNodeMath'); n.operation = op; [K(x, n.inputs[i]) if hasattr(x, 'node') else setattr(n.inputs[i], 'default_value', x) for i, x in enumerate(a)]; return n.outputs[0]
    line = lambda c, w: F_('LESS_THAN', F_('ABSOLUTE', F_('SUBTRACT', F_('FRACT', F_('ADD', c, 50.5)), .5)), w); pw = Nn('ShaderNodeValue'); pw.name = 'power'; m['k'] = S.pick(.75, 1.1); far = F_('DIVIDE', 1, F_('ADD', 1, F_('MULTIPLY', F_('ABSOLUTE', F_('ADD', sp.outputs[1], 6)), .16))); K(F_('MULTIPLY', F_('MULTIPLY', F_('MAXIMUM', line(sp.outputs[0], .014), line(sp.outputs[1], .020)), far), pw.outputs[0]), b.inputs['Emission Strength']); b.inputs['Emission Color'].default_value = (*S.lin('#FF6AD0'), 1); O['road'] = m; Z.power(m, 1)
    # signs along the street (they pass close to the lens) and the four of the last picture
    for i, (kd, x, y, z, q, c) in enumerate((('donut', -.86, -22.2, 1.95, .42, PK), ('cat', .84, -20.4, 1.75, .44, YE), ('cup', -.80, -18.0, 1.35, .40, AQ), ('bolt', .74, -15.9, 1.55, .44, OR), ('heart', -.66, -13.6, 1.30, .38, PK), ('note', .80, -11.4, 1.35, .42, GR), ('star', -.90, -9.9, 1.75, .40, YE), ('donut', 1.0, -13.0, 2.6, .5, AQ), ('moon', -1.0, -16, 2.9, .5, YE))): RING[0] += Z.neon(kd, (x, y, z), q, c, 0, tag='a'); Z.matt(Z.bar((x + (.55 if x > 0 else -.55), y + .03, z), (.9, .05, .05), '#8E7BE0', bevel=.01))
    for kd, u, v, d, q, c, a in (('heart', .115, .120, 4.9, .215, PK, 14), ('arrow', .375, .105, 5.6, .19, AQ, 0), ('star', .625, .118, 5.6, .185, YE, 0), ('cup', .885, .125, 4.9, .215, GR if N else OR, -14)):
        p = at(u, v, d); RING[4] += Z.neon(kd, p, q, c, a, tag='z', r=.036, halo_=S.pick(.30, .42)); [Z.cable([(p[0] + sx * q * .5, p[1] + .02, p[2] + q * .72), (p[0] + sx * q * .5, p[1] + .02, p[2] + 1.6)], .006, '#5A4AA8') for sx in (1, -1)]
    for kd, x, y, z, q, c in (('donut', -2.05, 4.45, 1.55, .40, PK), ('bolt', 2.15, 4.45, 1.75, .42, YE), ('cat', 2.6, 4.45, .85, .34, AQ), ('note', -2.75, 4.45, .95, .34, GR)): RING[1] += Z.neon(kd, (x, y, z), q, c, 0, tag='b', halo_=.4)
    for k in range(5): RING[k] += M_[k]
    # robot, plug, toaster
    O['bot'], O['toast'] = Act('robot', .45), Act('toaster', .215); put('plugbox', (-.27, -1.60, .235), .235, (0, 0, -10), .014); O['plug'] = put('plug', (0, 0, -9), .20, h=.014); O['wire'] = None; X0 = np.array([-.27, -1.60, .345]); Z.cable(Z.swag((-.02, -1.52, .06), (1.05, -.7, .02), .05, 14) + Z.swag((1.05, -.7, .02), (2.2, 4.0, .02), 0, 14)[1:], .022, '#FF8A2B'); Z.cable(Z.swag((-.95, -1.60, .10), (-.42, -1.66, .08), .07, 14), .012, '#EDE6FF'); O['X0'] = X0
    O['car'] = Act('car', .42, .02); O['lights'] = [Z.halo((0, 0, -9), .34, '#FFF2C0', .8) for _ in (0, 1)]; O['coil'] = Z.lamp((-1.09, -1.62, .56), 0, '#FF7A2B', .06); O['ch'] = Z.halo((-1.09, -1.70, .46), .42, '#FF7A2B', .9); O['eyes'] = Z.lamp((-.70, -1.85, .82), 0, '#6FF0FF', .06)
    O['pinks'] = [(Z.lamp(p, w, c, .5), w) for p, w, c in (((-2.2, -3.6, 1.9), 26, PK), ((2.1, -2.8, 1.8), 22, AQ), ((0, 3.4, 1.6), 24, '#C070FF'))]; O['front'] = S.area((-.6, -7.4, 3.0), (-.7, -1.3, .4), 2.0, 40, '#F2E4FF'); O['fp'] = 40
def frame(i):
    t = i / FPS; off = 1.52; back = 2.42; flick = .35 * (abs(math.sin(61 * t)) > .6)
    lv = lambda k: 1 if t < off else 0 if t < back + .07 * k else min(1, (t - back - .07 * k) * 7 + (flick if t < back + .07 * k + .12 else 0))
    for k in range(5):
        for m in RING[k]: Z.power(m, lv(k))
    a = lv(1); Z.power(O['road'], a); dark = 1 - a
    for n in SKY.node_tree.nodes:
        if n.type == 'BACKGROUND': b = n.get('k', None); n['k'] = b = n.inputs[1].default_value if b is None else b; n.inputs[1].default_value = b * (1 - .80 * dark)
    e = O['key'].data; e['k'] = e.get('k', e.energy); e.energy = e['k'] * (1 - .92 * dark); O['front'].data.energy = O['fp'] * (1 - .86 * dark)
    for l, w in O['pinks']: l.data.energy = w * a * S.pick(.8, 1.2)
    # the car comes towards us
    u = (t - .25) / .75; y = -4.5 - 13.5 * u; O['car'].set((.52, y, .02 + .012 * math.sin(30 * t)), 3 * math.sin(9 * t)); O['car'].o.hide_render = not 0 < u < 1
    for h, sx in zip(O['lights'], (1, -1)): h.location = (.52 + sx * .15, y - .40, .25); h.hide_render = not 0 < u < 1
    # robot: pulls, waits in the dark, is happy, puts it back, whistles
    pull = step(1.44, 1.54, t) * (1 - step(2.34, 2.42, t)); jerk = math.exp(-(t - 1.52) * 9) * math.sin((t - 1.52) * 40) if t > 1.52 else 0; look_ = step(1.58, 1.70, t) * (1 - step(2.28, 2.36, t)); joy = step(2.18, 2.24, t) * (1 - step(2.32, 2.40, t)); inn = step(2.75, 3.1, t); hop, sq = A.hop((t - 2.18) / .22, .18) if 2.18 < t < 2.40 else (0, 1)
    O['bot'].set((*R, hop * .3), 6 + 10 * pull - 22 * look_ + 8 * inn, dict(head=(-4 * inn, 26 * look_ - 26 * inn * (1 + .25 * math.sin(1.1 * t)), 8 * inn + 3 * jerk), armL=(0, 0, 46 - 30 * inn + 26 * pull), armR=(-30 * joy, 0, -14 - 60 * joy)), sing=1 if joy > .5 else .55 * (inn > .9 and math.sin(7 * t) > 0 and t < 4.0), blink=A.blink(t, 1.13, .28), squash=sq)
    O['plug'].location = O['X0'] + np.array([-.07 * pull, -.02 * pull, .17 * pull]); O['plug'].rotation_euler = (0, math.radians(-24 * pull + 3 * jerk), 0)
    g = step(1.5, 1.75, t) * (1 - step(2.15, 2.30, t)); O['coil'].data.energy = 5.5 * g; Z.power(O['ch'].data.materials[0], g); O['eyes'].data.energy = 2.2 * dark; w = t - 2.17; up = 0 if w < 0 else 1; pop_ = max(0, 2.6 * w - 6.5 * w * w) if w > 0 else 0
    O['toast'].set((-1.09, -1.55, 0), 16, dict(toast=(0, 0, 0, 1, 1, 1, 0, -.42 + .42 * min(1, max(0, w) * 12) + pop_ * 3.2, 0)), squash=1 - .16 * math.exp(-w * 9) * math.cos(w * 30) if w > 0 else 1 + .02 * math.sin(40 * t) * g)
    CAM.data.dof.aperture_fstop = 4 if t < 1.1 else 3.0; Z.fly(CAM, KEYS, t, .3)
