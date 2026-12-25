"""Key art of version 3.0: the fox with the arrow and his band. SHAPE=wide (2048 x 1000, the left 42 % stay calm for the logo) or tall (2160 x 3840, the upper 30 % stay calm). One picture: frame 0."""
import os, sys, math, numpy as np, bpy; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio as S, sets as Z
from sets import *
from iconkit import arrow
from t_props_ocean import duck
from t_props_volcano import PROPS as PV
from t_props_meadow import sheep
from t_sea import PROPS as P2
WIDE = os.environ.get('SHAPE', 'wide') == 'wide'; W, H = (2048, 1000) if WIDE else (2160, 3840); GAME = dict(blue='#2C7DF2', green='#4FDC92', pink='#FF6088', yellow='#FFC93A'); CAST.update(PV, duck=duck, sheep=sheep, cloud=P2['cloud'])
CW, CZ, CL, D0 = (7.0, 2.0, 1.46, 12) if WIDE else (4.05, 2.7, 2.55, 12)                 # width of the picture at the fox, height of the camera and of the point it looks at
CH = CW * H / W
def sp(u, v, d): f = np.array([0, D0, CL - CZ]); f /= np.linalg.norm(f); up = np.array([0, -f[2], f[1]]); k = d / D0; return np.array([0, -D0, CZ]) + d * f + np.array([1, 0, 0]) * (u - .5) * CW * k + up * (.5 - v) * CH * k
def hill(x, y): return -.10 * np.maximum(0, np.abs(x - HX) - (1.6 if WIDE else 1.4)) ** 1.35 - .05 * np.maximum(0, y - 2.0) ** 1.7 + .03 * np.sin(x * 1.3 + y)
HX = 1.75 if WIDE else 0
#   name       u     y     size  yaw  roll  sing  bones                                             (feet stand on the hill; u = place from left to right)
SING = dict(armL=(-30, 0, 30), armR=(-20, 0, -40), head=(-6, 0, 5)); UP = dict(wingL=(0, 0, 70), wingR=(0, 0, -70), head=(-8, 0, -6)); BUZZ = dict(wingL=(0, 24, 0), wingR=(0, -24, 0))
BAND = [('heart', .468, -1.15, .60, 14, 7, 1, {}), ('duck', .551, 1.05, .84, 10, 0, 0, dict(head=(0, 0, 5))), ('unicorn', .934, 1.35, .90, -2, 0, 0, dict(head=(0, 0, 6))), ('dino', .950, -1.15, .56, -16, 0, 1, SING), ('penguin', .772, -1.35, .38, -8, 0, 1, UP)] if WIDE else \
       [('heart', .142, -1.75, .57, 14, 6, 1, {}), ('duck', .132, 1.3, .86, 14, 0, 0, dict(head=(0, 0, 5))), ('unicorn', .890, 1.4, .94, -2, 0, 0, dict(head=(0, 0, 6))), ('dino', .850, -1.5, .64, -16, 0, 1, SING), ('penguin', .520, -2.2, .44, -4, 0, 1, UP), ('frog', .215, -3.4, .48, 14, 0, 0, dict(head=(-4, 0, 4))), ('sheep', .800, -3.3, .46, -20, 0, 1, dict(head=(-4, 0, -5)))]
AIR = [('bee', .470, .215, 11, .42, 22, -8, BUZZ), ('rocket', .950, .140, 13, .52, -18, 24, {})] if WIDE else [('bee', .150, .425, 11, .42, 22, -8, BUZZ), ('rocket', .870, .405, 13, .58, -18, 20, {})]
FOX = (.706, 0, 1.40) if WIDE else (.515, 0, 1.46)
NOTES = [('note', .490, .490, .19, -12, 'pink'), ('note2', .560, .115, .19, 10, 'yellow'), ('arr', .440, .420, .24, 150, 'blue'), ('arr', .690, .072, .22, 118, 'green'), ('arr', .772, .072, .22, 58, 'pink')] if WIDE else \
        [('note', .305, .395, .22, -12, 'pink'), ('note2', .690, .345, .22, 12, 'yellow'), ('arr', .485, .365, .25, 96, 'blue'), ('arr', .300, .335, .22, 122, 'green'), ('arr', .805, .318, .22, 62, 'pink')]
def note(c, two=False):
    t = Toy('note'); X = (-.42, .42) if two else (-.10,); t.lump(c, *[ell((x - .16, -.62, 0), (.30, .22, .20), (0, 0, 20)) for x in X], *[cap((x + .08, -.55, 0), (x + .08, .62 + .10 * (x > 0), 0), .075) for x in X], *([cap((-.34, .62, 0), (.50, .72, 0), .13)] if two else [tube(curve([(-.02, .62, 0, .10), (.22, .42, 0, .10), (.40, .10, 0, .06)]))]), k=.05, rough=.004, mat='gloss'); return t
def setup():
    q = float(os.environ.get('Q', 1)); S.reset(int(W * q), int(H * q), int(os.environ.get('SPP', 64))); c = S.camera((0, -D0, CZ), (0, 0, CL), 50, 0); c.data.sensor_fit = 'HORIZONTAL'; c.data.sensor_width = 50 * CW / D0; c.data.dof.use_dof = True; c.data.dof.focus_distance = D0 - .6; c.data.dof.aperture_fstop = .9
    warm = np.array([.9, 1, .55]) if WIDE else np.array([.5, 1, .5]); Z.sky([(-.25, '#BDF3EE'), (-.10, '#A6ECF0'), (.02, '#5FD2EA'), (.12, '#22B4DE'), (.30, '#1597D2'), (1, '#0E78BE')], 1, [(warm, '#FFF3C8', 7, .22), (sp(FOX[0], .42, 14) - np.array([0, -D0, CZ]), '#D8FFFF', 60 if WIDE else 45, .22)], 0, ('#BFE4FF', '#D9F3EC', .70)); Z.sun(50, 42, 4.6, '#FFDFA8', .08)
    xs, ys = np.linspace(-14, 14, 240), np.linspace(-6, 14, 150); X, Y = np.meshgrid(xs, ys); z = hill(X, Y); Z.matt(S.grid('hill', xs, ys, z, mix(lin('#2FA46C'), lin('#8CDC58'), np.clip(.72 + .22 * np.sin(X * .9 + .8 * np.sin(Y * .8)) + .28 * z, 0, 1)), 'clay'), .6)
    for u, v, d, k in (((.045, .93, 34, 2.6), (.235, .965, 30, 2.0), (.375, .90, 40, 1.8), (.80, .30, 44, 3.2), (1.0, .50, 38, 3.4), (.60, .28, 50, 1.7)) if WIDE else ((.04, .56, 34, 3.0), (.99, .54, 36, 3.2), (.20, .350, 46, 1.8), (.63, .43, 50, 2.6))): Z.shine(put('cloud', tuple(sp(u, v, d)), k, h=.02), .20)
    # the star
    u, y, k = FOX; p = sp(u, .5, D0 + y); o = Act('fox', k, .012); x0, z0 = p[0], float(hill(p[0], y)); o.set((x0, y, z0), 0, dict(head=(-3, 0, -7), tail=(0, 0, 4)), sing=.85); g = np.array([x0, y, z0 + k]); r = k / 1.62; CAST['big'] = lambda: arrow('#FFC21E', 1.14, .215); a = put('big', tuple(g + r * np.array([.10, -1.50, -.72])), r * 1.06, (0, -13, 0), h=.012)
    w = Toy('p'); w.lump('orange', ell((0, 0, 0), (.20, .21, .20)), ell((0, -.16, -.22), (.17, .15, .19)), k=.12, rough=.004, paint=[('cocoa', [ball((0, -.24, -.26), .26)], .05)]); CAST['paw'] = lambda: w
    for x in (-.60, .46): put('paw', tuple(g + r * np.array([x, -1.70, -.42 + math.tan(math.radians(13)) * x])), r * .95, h=.016)
    for n, u, y, k, yaw, roll, sing, b in BAND:
        x = sp(u, .5, D0 + y)[0]; z = float(hill(x, y)); hop = dict(heart=.16, unicorn=.28).get(n, 0) if WIDE else dict(heart=.22, unicorn=.48, duck=.36).get(n, 0); t = Act(n, k, .014); t.set((x, y, z + hop), yaw, b, sing=sing, roll=roll)
        if n == 'dino':
            q = (x - (.54 if WIDE else .60), y - .40, z); put('bucket', (q[0], q[1], q[2] + .30), .30, (0, -4, 0), h=.014)
            for i in range(10): e = i * 2.4; f = .15 * (i > 0) * (1 if i < 7 else .5); put(('popcorn', 'popcorn2', 'popcorn3')[i % 3], (q[0] + f * math.cos(e), q[1] + f * math.sin(e), q[2] + .49 + .08 * (i >= 7) + .05 * (i == 0)), .095, (i * 50, i * 80, 0), h=.03)
    for n, u, v, d, k, yaw, roll, b in AIR: p = sp(u, v, d); t = Act(n, k, .014); t.set((p[0], p[1], p[2] - k), yaw, b, sing=0, roll=roll)
    for n, u, v, s, rot, c in NOTES:
        key = n + c; CAST[key] = (lambda c=c, n=n: arrow(GAME[c], .62, .20)) if n == 'arr' else (lambda c=c, n=n: note(GAME[c], n == 'note2')); o = Z.shine(put(key, tuple(sp(u, v, 10.6)), s * (1 if WIDE else 1.05), (0, -rot, 0), h=.02), .16); o.visible_shadow = False
    f = sp(FOX[0], .5, D0); S.area((f[0] - 2.4, -8.5, 3.6), (f[0], 0, 1.4), 3.0, 110, '#FFF4E2'); S.area((f[0] - 4.5, 2.5, 4.0), (f[0], 0, 1.6), 2.5, 260, '#9FE6FF'); S.area((f[0] + 3.4, 3.2, 4.4), (f[0], 0, 1.8), 2.2, 420, '#FFD9A6')
def frame(i): pass
