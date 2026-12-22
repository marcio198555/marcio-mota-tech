import random
from math import sin, cos, pi
import __main__ as W_
class _L:  # late access to world.py's helpers
    def __getattr__(s, k): return getattr(W_, k)
w = _L()
def meadow(W):
    R = random.Random(4); S = w.Scene(W, '#123A34', '#2F6B52', mood=(1.0, 1.02, .92), power=.78, amb=(.62, .80, .88), glow=[(.18, 1.52, .55, '#BFE8A0', .20)])
    w.moon(S, .80, .24, .085, .01, em=.35); w.stars(S, R, 16, .9, em=.45); w.cloud(S, .20, .36, .22, .012, '#3E7C70')
    f, h = w.ridge(1.60, .035, 2); S.add(h, '#2C6B4C', .015, .8, .05, .35); w.tree(S, .14, f(.14) + .01, .20, .02, '#3E8A58'); w.tree(S, .86, f(.86) + .01, .16, .02, '#357C52')
    f, h = w.ridge(1.70, .03, 9); S.add(h, '#3A8A50', .05, .9, .05, .35)
    f, h = w.ridge(1.82, .022, 5); S.add(h, '#4FA653', .09, 1, .05, .4)
    for x, s, c in ((.10, .045, '#FFFFFF'), (.24, .034, '#C9A5FF'), (.79, .038, '#FFFFFF'), (.92, .046, '#FF9CC2'), (.66, .030, '#FFD25E')): w.flower(S, x, f(x) + .05, s, .11, c, mid='#FFC24A' if c != '#FFD25E' else '#E98A3A')
    for i in range(16): x = R.uniform(-.02, 1.02); w.tuft(S, x, f(x) + R.uniform(.03, .17), R.uniform(.05, .085), .12, R.choice(['#5DBB57', '#4AA050', '#74CB62']), R)
    for i in range(9): S.add(w.circle(R.uniform(.06, .94), R.uniform(1.25, 1.72), .0045), '#FFF2A0', .10, 1, .004, .4, emit=1.6)
    return S
def desert(W):
    R = random.Random(7); S = w.Scene(W, '#2A1836', '#7A4030', mood=(1.12, .96, .82), power=.80, amb=(.80, .70, .86), glow=[(.62, 1.60, .50, '#FFB060', .30)])
    w.crescent(S, .20, .26, .085, .012); w.stars(S, R, 26, 1.1, em=.6)
    f, h = w.ridge(1.62, .03, 12, .7); S.add(h, '#A85E3E', .015, .9, .06, .3); f, h = w.ridge(1.72, .035, 3, .8); S.add(h, '#C67A48', .05, 1, .06, .3)
    w.cactus(S, .84, f(.84) + .04, .17, .06); w.cactus(S, .13, f(.13) + .03, .12, .055, '#5CAD6E', '#FFC04D')
    f, h = w.ridge(1.85, .025, 21, .8); S.add(h, '#E09A58', .095, 1, .06, .35)
    for x, rx, ry in ((.30, .05, .030), (.38, .03, .018), (.70, .04, .024)): w.rock(S, x, f(x) + .005, rx, ry, .11, '#8C6A62')
    w.cactus(S, .56, f(.56) + .03, .10, .11, '#4E9E68'); return S
def forest(W):
    R = random.Random(3); S = w.Scene(W, '#0C2B25', '#1F5442', mood=(.95, 1.05, .95), power=.72, amb=(.60, .82, .80), glow=[(.5, 1.45, .42, '#9FE0B8', .13)])
    w.moon(S, .76, .26, .075, .008, em=.35); w.stars(S, R, 14, .8, em=.45)
    f, h = w.ridge(1.62, .02, 8); [w.fir(S, x, f(x) + .03, s, .004, '#1F5A46') for x, s in ((.05, .34), (.20, .26), (.36, .18), (.66, .19), (.82, .28), (.96, .36))]; S.add(h, '#276848', .03, .9, .05, .3)
    f, h = w.ridge(1.74, .022, 15); [w.fir(S, x, f(x) + .04, s, .05, '#2F8058') for x, s in ((-.01, .34), (.15, .22), (.87, .24), (1.0, .36))]; S.add(h, '#33804F', .08, 1, .05, .35)
    f, h = w.ridge(1.86, .018, 6); S.add(h, '#439A58', .11, 1, .05, .35)
    for x, s, c in ((.12, .085, '#E8504A'), (.21, .055, '#F08A4A'), (.80, .075, '#E8504A'), (.90, .05, '#F2B24A')): w.mushroom(S, x, f(x) + .035, s, .13, c)
    for i in range(12): x = R.uniform(0, 1); w.tuft(S, x, f(x) + R.uniform(.03, .13), R.uniform(.045, .07), .135, R.choice(['#57B062', '#3F9455']), R)
    return S
def lagoon(W):
    R = random.Random(5); S = w.Scene(W, '#0B2C3E', '#1F7F86', mood=(.95, 1.03, 1.0), power=.76, amb=(.60, .82, .92), glow=[(.4, 1.42, .5, '#8FF0E0', .16)])
    w.moon(S, .52, .22, .075, .006, em=.35); w.stars(S, R, 12, .8, em=.45)
    f, h = w.ridge(1.52, .006, 3, 2); S.add(h, '#1B7F8C', .012, .6, .03, .75); f, h = w.ridge(1.60, .008, 5, 2.2); S.add(h, '#239AA0', .03, .8, .03, .75)
    S.add(w.blobs([(.80, 1.60, .10), (.90, 1.62, .11), (1.02, 1.62, .12)]), '#D9B27A', .034, .9, .05)
    f, h = w.ridge(1.66, .010, 9, 2.2); S.add(h, '#35B4B2', .055, .9, .03, .75)
    S.add(w.snake([(.87, 1.60), (.85, 1.46), (.80, 1.34)], .018, .011), '#8A6246', .05, 1, .02)
    for a in (-2.9, -2.3, -1.5, -.8, -.2, .5): w.palm_leaf(S, .80, 1.34, a, .15, .06, '#3FA364', R, .9)
    for x, y in ((.785, 1.355), (.815, 1.36)): S.add(w.circle(x, y, .014), '#7A4E32', .10, 1, .012)
    f, h = w.ridge(1.76, .012, 2, 1.6); S.add(h, '#F3FBF6', .07, 1, .012, .5); f, h = w.ridge(1.785, .012, 2, 1.6); S.add(h, '#E9C48E', .085, 1, .05, .35)
    S.add(w.star5(.20, 1.87, .058, .3, .48, .3), '#F2775A', .10, 1.1, .02)
    for x, y, r, c in ((.72, 1.86, .044, '#FFD9E0'), (.84, 1.90, .032, '#FFF0D6')):
        S.add(w.poly([(x + cos(pi + pi * i / 8) * r, y + sin(pi + pi * i / 8) * r) for i in range(9)] + [(x + r * .2, y + r * .45), (x - r * .2, y + r * .45)], r * .1), c, .10, 1.2, r * .5)
        for k in (-.5, 0, .5): S.paint(w.snake([(x + k * r * .3, y + r * .3), (x + k * r * 1.4, y - r * .75)], r * .035), '#E9A9B5', on=[S.n])
    for x, rx, ry in ((.42, .045, .024), (.50, .026, .016), (.95, .05, .03)): w.rock(S, x, 1.90, rx, ry, .10, '#9A8F98')
    for i, (x, y, a) in enumerate(((-.03, .02, .55), (-.03, .10, 1.0), (.10, -.03, 1.25), (1.03, .02, 2.6), (1.03, .10, 2.15), (.90, -.03, 1.9))): w.palm_leaf(S, x, y, a, .34, .05 + .01 * i, '#2C8757', R, .5 if x < .5 else -.5)
    return S
def glacier(W):
    R = random.Random(6); S = w.Scene(W, '#0C1F42', '#2E6A94', mood=(.88, 1.0, 1.18), power=.78, amb=(.62, .80, 1.05), glow=[(.5, 1.5, .5, '#BDEBFF', .16)])
    w.crescent(S, .74, .30, .075, .008, '#EAF6FF', .5); w.stars(S, R, 20, 1.0, em=.5)
    ICE = ('#8CCBE8', '#C8ECF8', '#5FA6CF')
    for x, ww, hh, t in ((.03, .11, .40, -.16), (.13, .12, .30, .10), (.24, .08, .20, .26), (.31, .05, .11, .34), (.97, .12, .44, .15), (.86, .12, .31, -.10), (.76, .08, .20, -.24), (.69, .05, .11, -.34)): w.crystal(S, x, 1.70, ww, hh, .012, *ICE, tilt=t, em=.02)
    f, h = w.ridge(1.62, .025, 8); S.add(h, '#A9D4EA', .045, 1, .05, .45)
    for x, ww, hh, t in ((.96, .07, .16, .2), (.89, .05, .10, -.2), (.04, .06, .15, -.2), (.11, .045, .09, .25)): w.crystal(S, x, 1.76, ww, hh, .05, *ICE, tilt=t, em=.03)
    f, h = w.ridge(1.75, .02, 14); S.add(h, '#CFE9F5', .08, 1, .05, .45); f, h = w.ridge(1.87, .018, 4); S.add(h, '#F1FAFF', .11, 1, .05, .45)
    x, y = .30, 1.90
    S.add(w.oval(x, y - .075, .062, .080), '#33466F', .13, 1.2, .04); S.add(w.oval(x, y - .062, .044, .060), '#FFFFFF', .155, 1, .03)
    for d in (-1, 1): S.add(w.oval(x + d * .024, y - .108, .009, .011), '#1B2240', .19, 1, .008, .9); S.add(w.oval(x + d * .026, y + .008, .022, .010), '#FFB23E', .17, 1, .01); S.add(w.oval(x + d * .064, y - .070, .013, .042, d * -.35), '#33466F', .15, 1, .015)
    S.add(w.poly([(x - .013, y - .096), (x + .013, y - .096), (x, y - .080)], .003), '#FFB23E', .195, 1, .01)
    for i in range(11):
        x = (.01, .06, .11, .17, .22, .78, .83, .88, .93, .97, 1.0)[i]; l = R.uniform(.09, .26) * (1.25 if x < .08 or x > .92 else .75); S.add(w.poly([(x - .022, -.02), (x + .022, -.02), (x, l)], .006), '#BFE6F7', .03 + .004 * (i % 3), 1.1, .02, .8, emit=.03)
    return S
def volcano(W):
    R = random.Random(8); S = w.Scene(W, '#210C1E', '#7A2A22', mood=(1.15, .86, .78), power=.74, amb=(.82, .60, .66), glow=[(.5, 1.36, .40, '#FF7A3A', .17)])
    w.stars(S, R, 14, .8, em=.4); w.cloud(S, .18, .30, .24, .012, '#4A2436'); w.cloud(S, .84, .46, .20, .012, '#54283A')
    for x, y, s in ((.50, 1.10, .20), (.58, 1.00, .15), (.52, .91, .11)): w.cloud(S, x, y, s, .006, '#6E3440')
    S.add(w.poly([(.16, 1.72), (.40, 1.24), (.60, 1.24), (.86, 1.72)], .02), '#5A2C34', .014, 1, .07, .3)
    S.add(w.oval(.50, 1.235, .115, .020), '#FF9A3C', .05, 1, .012, .5, emit=1.0)
    for p in ([(.44, 1.24), (.42, 1.34), (.45, 1.42), (.42, 1.52)], [(.52, 1.24), (.54, 1.36), (.51, 1.46), (.56, 1.60), (.54, 1.70)], [(.59, 1.25), (.63, 1.36), (.66, 1.42)]): S.add(w.snake(p, .016, .010), '#FF8A32', .066, 1, .010, .5, emit=.8)
    f, h = w.ridge(1.66, .03, 3); S.add(h, '#4A2230', .05, 1, .05, .35)
    S.add(w.snake([(-.05, 1.80), (.2, 1.765), (.5, 1.80), (.8, 1.76), (1.05, 1.79)], .030), '#FF7A2A', .056, .9, .02, .55, emit=.75)
    f, h = w.ridge(1.84, .03, 11); S.add(h, '#3A1A28', .095, 1, .05, .4)
    for x, rx, ry in ((.08, .08, .055), (.24, .045, .03), (.80, .06, .04), (.95, .09, .062)): w.rock(S, x, f(x) + .015, rx, ry, .11, '#5E3340')
    for x in (.34, .62): S.add(w.snake([(x, 1.91), (x + .03, 1.94), (x + .02, 1.98), (x + .06, 2.02)], .008, .006), '#FFA040', .125, 1, .006, .5, emit=.8)
    for i in range(22): S.add(w.circle(R.uniform(.05, .95), R.uniform(.85, 1.75), R.uniform(.003, .007)), R.choice(['#FFB050', '#FF7A3A']), .10, 1, .005, .4, emit=1.3)
    return S
def ocean(W):
    R = random.Random(9); S = w.Scene(W, '#0A1838', '#27548F', mood=(.90, .98, 1.15), power=.78, amb=(.62, .74, 1.02), glow=[(.5, 1.45, .45, '#9CC6FF', .16)])
    w.moon(S, .24, .27, .09, .008, em=.4); w.stars(S, R, 22, 1.0, em=.5); w.cloud(S, .78, .34, .26, .012, '#3A5C94'); w.cloud(S, .12, .62, .18, .012, '#33538A')
    def wave(y, col, z, sh, foam='#EAF6FF'):
        n = 7; p = [(-.12 + sh, y)]
        def d(c, off=0.0):
            c.move_to(-.2, 2.1); c.line_to(-.2, y + off); x = -.2 + sh
            while x < 1.2: c.curve_to(x + .05, y + off + .012, x + .10, y + off - .040, x + .17, y + off); x += .17
            c.line_to(1.3, 2.1); c.close_path(); c.fill()
        S.add(lambda c: d(c), foam, z, 1, .012, .5); S.add(lambda c: d(c, .020), col, z + .006, 1, .035, .72)
    wave(1.55, '#2E67B5', .012, 0)
    x, y = .66, 1.60; S.add(w.poly([(x, y - .06), (x, y - .30), (x + .13, y - .07)], .008), '#FFFFFF', .035, 1, .03); S.add(w.poly([(x - .018, y - .07), (x - .018, y - .25), (x - .10, y - .08)], .008), '#FF8A70', .035, 1, .03); S.add(w.snake([(x - .008, y - .04), (x - .008, y - .32)], .006), '#8A6246', .04, 1, .006)
    S.add(w.poly([(x - .13, y - .045), (x + .14, y - .045), (x + .09, y + .03), (x - .09, y + .03)], .012), '#D9623E', .038, 1.2, .03, .6); S.paint(w.poly([(x - .16, y - .045), (x + .17, y - .045), (x + .17, y - .028), (x - .16, y - .028)]), '#FFFFFF', on=[S.n])
    wave(1.65, '#347BCB', .055, .07); wave(1.76, '#3F8FDD', .085, .02); wave(1.87, '#58A6EC', .115, .10); return S
def neon(W):
    R = random.Random(10); S = w.Scene(W, '#1B0B38', '#5A2380', mood=(1.0, .84, 1.12), power=.66, amb=(.78, .62, 1.05), glow=[(.5, 1.5, .5, '#FF5CC8', .22)])
    S.add(w.circle(.5, 1.36, .17), '#FF8FB8', .004, 1, .06, .5, col2='#FF4FA0', emit=.10); w.stars(S, R, 26, 1.0, em=.6)
    def tower(x, ww, top, z, col, win, k=.035):
        S.add(w.poly([(x, 2.05), (x, top), (x + ww, top), (x + ww, 2.05)], .010), col, z, .8, .03, .55); n = S.n; yy = top + .035
        while yy < 1.98:
            xx = x + .018
            while xx < x + ww - .02:
                if R.random() < .62: S.paint(w.poly([(xx, yy), (xx + k * .5, yy), (xx + k * .5, yy + k * .62), (xx, yy + k * .62)], .002), R.choice(win), emit=.9, on=[n])
                xx += k
            yy += k * 1.45
    A = ['#FFD27A', '#7AE8FF', '#FF8AD8']
    for x, ww, t in ((-.02, .15, 1.38), (.14, .11, 1.52), (.27, .09, 1.60), (.64, .10, 1.58), (.75, .12, 1.46), (.88, .15, 1.34)): tower(x, ww, t, .014, '#3E2370', A)
    for x, ww, t in ((-.03, .13, 1.60), (.11, .13, 1.72), (.25, .12, 1.80), (.40, .13, 1.76), (.55, .12, 1.82), (.68, .13, 1.70), (.82, .20, 1.62)): tower(x, ww, t, .05, '#542E92', A, .042)
    for (p, c) in (([(.13, 1.70), (.13, 1.66), (.22, 1.66), (.22, 1.70)], '#4FF0FF'), ([(.42, 1.75), (.42, 1.69), (.51, 1.69), (.51, 1.75)], '#FF5CE1'), ([(.84, 1.61), (.84, 1.55), (.96, 1.55), (.96, 1.61)], '#4FF0FF')):
        S.add(lambda c2, p=p: (c2.move_to(*p[0]), [c2.line_to(*q) for q in p[1:]], c2.set_line_width(.010), c2.stroke()), c, .075, 1, .006, .6, emit=1.0)
    return S
def zen(W):
    R = random.Random(11); S = w.Scene(W, '#1C2A1E', '#5E6B3E', mood=(1.05, 1.0, .85), power=.76, amb=(.74, .80, .70), glow=[(.5, 1.45, .5, '#F0E6A8', .16)])
    S.add(w.circle(.5, 1.33, .15), '#F2B9A0', .005, .9, .06, .4, emit=.12); w.cloud(S, .20, .40, .22, .010, '#46563A')
    f, h = w.ridge(1.56, .03, 4); S.add(h, '#4C6440', .02, .9, .05); f, h = w.ridge(1.66, .02, 9); S.add(h, '#66804A', .045, .9, .05)
    S.add(w.poly([(-.1, 1.75), (1.1, 1.75), (1.1, 2.1), (-.1, 2.1)]), '#E4D9BC', .06, .6, .03, .3); sand = S.n
    for r in [.10 + .022 * i for i in range(9)]: S.add(lambda c, r=r: (c.save(), c.translate(.30, 1.88), c.scale(1, .42), c.arc(0, 0, r, 0, 2 * pi), c.restore(), c.set_line_width(.006), c.stroke()), '#D3C6A4', .062, 1, .006, .3, clip=[sand] + list(range(sand + 1, S.n + 1)))
    for x, y, rx, ry, c in ((.30, 1.865, .085, .045, '#7E8578'), (.31, 1.80, .058, .032, '#949B8C'), (.295, 1.755, .038, .022, '#AEB4A4')): S.add(w.oval(x, y, rx, ry), c, .09, 1.2, .03, .45)
    x, y = .78, 1.90
    for (a, b, c, d2, col) in ((-.055, .055, 0, -.03, '#8C8F86'), (-.02, .02, -.03, -.12, '#9A9D94')): S.add(w.poly([(x + a, y + c), (x + b, y + c), (x + b * .9, y + d2), (x + a * .9, y + d2)], .008), col, .09, 1, .02)
    S.add(w.poly([(x - .06, y - .12), (x + .06, y - .12), (x + .05, y - .15), (x - .05, y - .15)], .006), '#8C8F86', .10, 1, .02); S.add(w.poly([(x - .040, y - .15), (x + .040, y - .15), (x + .040, y - .22), (x - .040, y - .22)], .006), '#A6A99F', .10, 1, .02)
    S.add(w.poly([(x - .022, y - .163), (x + .022, y - .163), (x + .022, y - .207), (x - .022, y - .207)], .004), '#FFD27A', .125, 1, .006, .4, emit=1.0); S.add(w.poly([(x - .085, y - .225), (x + .085, y - .225), (x + .02, y - .28), (x - .02, y - .28)], .010), '#7C8076', .11, 1.1, .025)
    for bx, top, z in ((-.01, .0, .07), (.055, .5, .05), (.985, .0, .07), (.925, .62, .05)):
        yy = 2.05
        while yy > top: S.add(w.poly([(bx - .017, yy), (bx + .017, yy), (bx + .016, yy - .135), (bx - .016, yy - .135)], .005), '#7FA650', z, 1.2, .018, .55); yy -= .148
        for i in range(4): ly = top + .12 + i * .30; sg = 1 if bx < .5 else -1; [S.add(w.leaf(bx, ly, .13, .016, (0.35 + k * .45) if sg > 0 else pi - (.35 + k * .45)), '#94BF5C', z + .03 + .004 * k, 1, .010) for k in range(3)]
    return S
def space(W):
    R = random.Random(12); S = w.Scene(W, '#0C0A2A', '#33246E', mood=(.98, .92, 1.15), power=.76, amb=(.70, .66, 1.05), glow=[(.5, 1.6, .5, '#A98CFF', .20), (.15, .9, .3, '#5C7CFF', .07)])
    w.stars(S, R, 60, 1.6, em=.7, rr=(.002, .006))
    n = S.add(w.circle(.5, 2.42, .86), '#7C62D8', .05, 1, .16, .5)
    for x, y, r in ((.28, 1.76, .065), (.62, 1.70, .045), (.80, 1.86, .075), (.46, 1.88, .05), (.12, 1.92, .045)): S.add(w.circle(x, y, r), '#6A50C2', .05 + .150, -.6, r * .5, .4)
    S.add(w.circle(.82, .30, .085), '#FFB36B', .02, 1, .05, .55); p = S.n; [S.paint(w.poly([(.7, y), (.95, y - .02), (.95, y - .02 + d), (.7, y + d)]), c, on=[p]) for y, d, c in ((.265, .018, '#E88A50'), (.305, .026, '#FFD39A'), (.352, .014, '#E88A50'))]
    def ring(c): c.save(); c.translate(.82, .30); c.rotate(-.32); c.scale(1, .27); c.arc(0, 0, .135, 0, pi); c.restore(); c.set_line_width(.018); c.stroke()
    S.add(ring, '#FFE0B0', .075, 1, .008, .6); w.moon(S, .15, .52, .042, .012, '#C9CDE8', em=.05)
    x, y = .20, 1.52
    def T(px, py, a=.42): return (x + cos(a) * px - sin(a) * py, y + sin(a) * px + cos(a) * py)
    S.add(w.poly([T(-.030, .07), T(.030, .07), T(0, .155)], .010), '#FFB23E', .03, 1, .012, .5, emit=.9)
    for d in (-1, 1): S.add(w.poly([T(d * .030, .02), T(d * .072, .085), T(d * .028, .075)], .008), '#F0524E', .035, 1.1, .02)
    S.add(w.poly([T(-.036, .075), T(-.042, -.01), T(-.026, -.085), T(0, -.125), T(.026, -.085), T(.042, -.01), T(.036, .075)], .010), '#F4F2FF', .045, 1.3, .035, .7); b = S.n; S.paint(w.poly([T(-.06, -.075), T(0, -.16), T(.06, -.075)]), '#F0524E', on=[b])
    S.add(w.circle(*T(0, -.022), .018), '#58B8F0', .085, 1, .01, .85); return S
def autumn(W):
    R = random.Random(13); S = w.Scene(W, '#2A1A2C', '#8A4A2C', mood=(1.12, .95, .80), power=.76, amb=(.82, .72, .74), glow=[(.42, 1.5, .5, '#FFB868', .24)])
    w.moon(S, .78, .26, .08, .008, '#FFE2B0', em=.35); w.stars(S, R, 12, .8, em=.4); w.cloud(S, .20, .42, .22, .012, '#6A3E44')
    f, h = w.ridge(1.58, .03, 6); S.add(h, '#8A4A34', .014, .9, .05)
    for x, s, c in ((.07, .26, '#E8823A'), (.27, .18, '#F2B04A'), (.72, .19, '#D9583A'), (.93, .28, '#F09A3E')): w.tree(S, x, f(x) + .03, s, .022, c)
    f, h = w.ridge(1.72, .025, 16); S.add(h, '#B5623A', .055, .9, .05); f, h = w.ridge(1.85, .02, 2); S.add(h, '#D98544', .09, 1, .05, .35)
    def pumpkin(x, y, s, z):
        for dx, r in ((-.42, .36), (.42, .36), (-.2, .42), (.2, .42), (0, .42)): S.add(w.oval(x + dx * s, y, r * s * .8, r * s), '#F07F2E' if abs(dx) > .1 else '#FF9440', z + .012 * (1 - abs(dx)), 1.2, s * .3, .55)
        S.add(w.snake([(x, y - s * .38), (x + s * .05, y - s * .55), (x + s * .16, y - s * .60)], s * .06), '#5E8A46', z + .04, 1, s * .05)
    pumpkin(.16, 1.86, .095, .11); pumpkin(.29, 1.895, .062, .115); pumpkin(.85, 1.875, .080, .11)
    for i in range(26):
        x, y = R.uniform(0, 1), R.uniform(1.86, 1.99) if i < 16 else R.uniform(.9, 1.7); a = R.uniform(0, 6.3); S.add(w.leaf(x, y, .045, .016, a), R.choice(['#F2B04A', '#D9583A', '#E8823A', '#C24A36']), .115 if i < 16 else .04, 1, .008)
    return S
def aurora(W):
    R = random.Random(14); S = w.Scene(W, '#081C30', '#1C5A62', mood=(.85, 1.05, 1.08), power=.70, amb=(.60, .82, 1.0), glow=[(.5, 1.5, .45, '#9CF0DC', .14)])
    w.stars(S, R, 34, 1.2, em=.6)
    for pts, r, c, e in (([(-.05, .34), (.22, .22), (.48, .36), (.74, .22), (1.05, .30)], .050, '#58F0C0', .16), ([(-.05, .48), (.25, .38), (.5, .50), (.78, .38), (1.05, .46)], .034, '#7CC8FF', .13), ([(-.05, .60), (.25, .52), (.52, .62), (.78, .52), (1.05, .60)], .022, '#B890FF', .13)): S.add(w.snake(pts, r), c, .006, .8, .02, .4, emit=e)
    f, h = w.ridge(1.58, .03, 5); [w.fir(S, x, f(x) + .03, s, .006, '#1F5A5E', snow='#CDEDF0') for x, s in ((.04, .28), (.17, .20), (.80, .22), (.94, .30))]; S.add(h, '#A8D4DC', .03, .9, .05, .4)
    x, y = .50, 1.72; S.add(w.poly([(x - .10, y), (x + .10, y), (x + .10, y - .10), (x - .10, y - .10)], .006), '#8A5A40', .045, .9, .03); [S.paint(w.poly([(x - .12, y - .02 - i * .025), (x + .12, y - .02 - i * .025), (x + .12, y - .024 - i * .025), (x - .12, y - .024 - i * .025)]), '#6B4430', on=[S.n]) for i in range(4)]
    S.add(w.poly([(x - .14, y - .095), (x + .14, y - .095), (x, y - .215)], .014), '#F2FBFF', .062, 1.1, .03, .45); S.add(w.poly([(x + .025, y - .035), (x + .065, y - .035), (x + .065, y - .075), (x + .025, y - .075)], .003), '#FFD27A', .062, .8, .005, .4, emit=1.1); S.add(w.poly([(x - .060, y), (x - .020, y), (x - .020, y - .070), (x - .060, y - .070)], .003), '#5A3826', .060, .8, .008)
    f, h = w.ridge(1.72, .02, 10); S.add(h, '#CDE9EF', .075, 1, .05, .4); [w.fir(S, x, f(x) + .06, s, .085, '#2A7A74', snow='#EAFBFF') for x, s in ((.10, .20), (.90, .22))]; f, h = w.ridge(1.86, .018, 3); S.add(h, '#F0FBFF', .11, 1, .05, .4); return S
def reef(W):
    R = random.Random(15); S = w.Scene(W, '#2A1240', '#7E2F5C', mood=(1.05, .90, 1.0), power=.76, amb=(.85, .66, .92), glow=[(.5, -.05, .55, '#FF9CC8', .22)])
    for x, a in ((.22, .10), (.48, -.02), (.74, -.12)): S.halo.append((x + a, .35, .16, '#FFB8D8', .05))
    def coral(x, y, s, z, c, a=-pi / 2, d=0):
        L = s * (.42 if d == 0 else .30); x2, y2 = x + cos(a) * L, y + sin(a) * L; S.add(w.snake([(x, y), ((x + x2) / 2 + s * .02, (y + y2) / 2), (x2, y2)], s * (.07 - d * .012), s * (.058 - d * .012)), c, z + d * .004, 1.1, s * .06, .5)
        if d < 3: [coral(x2, y2, s * .86, z, c, a + k + R.uniform(-.1, .1), d + 1) for k in ((-.55, .5) if d else (-.7, .05, .7))]
    def weed(x, y, s, z, c): S.add(w.snake([(x + sin(i * 1.3) * s * .07, y - s * i / 6) for i in range(7)], s * .05, s * .014), c, z, 1, s * .05)
    f, h = w.ridge(1.62, .03, 5); [weed(x, f(x) + .03, s, .006, '#7A3A78') for x, s in ((.05, .42), (.13, .30), (.90, .36), (.97, .46))]; S.add(h, '#8A3A66', .02, .9, .05)
    coral(.22, f(.22) + .02, .22, .035, '#FF7A8A'); coral(.80, f(.80) + .02, .24, .035, '#FFA05C'); f, h = w.ridge(1.74, .025, 12); S.add(h, '#B0507A', .06, 1, .05)
    for x, s, c in ((.40, .055, '#FFC24A'), (.47, .042, '#FFD98A'), (.55, .05, '#FF9CC2'), (.62, .034, '#FFC24A')): S.add(w.blobs([(x, f(x) - s * .6, s), (x, f(x) + .01, s * .55)]), c, .07, 1.25, s * .7); S.add(w.oval(x, f(x) - s * 1.0, s * .42, s * .24), '#8A3A56', .07 + s * .8, -.5, s * .2)
    f, h = w.ridge(1.86, .02, 7); S.add(h, '#E08A8E', .10, 1, .05, .35); coral(.08, 1.95, .15, .115, '#FF5C7A'); coral(.93, 1.95, .14, .115, '#C77DFF'); S.add(w.star5(.34, 1.93, .045, .2, .48, .3), '#FFC24A', .115, 1.1, .02)
    def fish(x, y, s, z, c, c2, d=1):
        S.add(w.poly([(x - d * s * .45, y), (x - d * s * .85, y - s * .30), (x - d * s * .85, y + s * .30)], s * .06), c2, z, 1.1, s * .1); S.add(w.oval(x, y, s * .56, s * .36), c, z + .01, 1.2, s * .25, .6); b = S.n
        S.paint(w.oval(x + d * s * .10, y, s * .07, s * .4), '#FFFFFF', on=[b]); S.paint(w.oval(x - d * s * .22, y, s * .06, s * .4), '#FFFFFF', on=[b]); S.add(w.circle(x + d * s * .32, y - s * .06, s * .07), '#1E2342', z + s * .28, 1, s * .05, .9)
    fish(.78, 1.42, .10, .05, '#FF9440', '#F2703A', -1); fish(.24, 1.30, .075, .04, '#5CC8F0', '#3A9AD0', 1)
    for i in range(16): S.add(w.circle(R.choice([R.uniform(.03, .25), R.uniform(.75, .97)]), R.uniform(.15, 1.5), R.uniform(.004, .013)), '#FFC8E0', .012, 1.1, .010, .85, emit=.10)
    return S
def peaks(W):
    R = random.Random(16); S = w.Scene(W, '#101C38', '#4A6C96', mood=(.95, 1.0, 1.08), power=.78, amb=(.68, .78, .98), glow=[(.5, 1.4, .5, '#C8E0FF', .16)])
    w.moon(S, .76, .28, .085, .006, em=.35); w.stars(S, R, 24, 1.0, em=.5)
    def mount(x, y, ww, hh, z, c, cs='#F4FAFF'):
        S.add(w.poly([(x - ww, y), (x - ww * .42, y - hh * .52), (x - ww * .28, y - hh * .50), (x, y - hh), (x + ww * .30, y - hh * .58), (x + ww * .45, y - hh * .60), (x + ww, y)], .008), c, z, 1.2, ww * .30, .4)
        S.add(w.poly([(x, y - hh), (x + ww * .20, y - hh * .72), (x + ww * .10, y - hh * .66), (x + ww * .02, y - hh * .73), (x - ww * .08, y - hh * .62), (x - ww * .20, y - hh * .66)], .008), cs, z + .022, 1, ww * .10, .45)
    mount(.18, 1.72, .30, .50, .008, '#5A7AA6'); mount(.86, 1.72, .32, .58, .010, '#5A7AA6'); mount(.55, 1.74, .30, .34, .030, '#6E90BC')
    for x, y, s, z, c in ((.10, 1.66, .26, .055, '#C6DAF0'), (.45, 1.70, .28, .060, '#D3E4F5'), (.84, 1.67, .30, .058, '#C6DAF0'), (.26, 1.78, .30, .085, '#E3EFFA'), (.68, 1.79, .32, .088, '#E3EFFA'), (.02, 1.86, .30, .11, '#F6FBFF'), (.48, 1.88, .34, .115, '#F6FBFF'), (.95, 1.87, .32, .112, '#F6FBFF')): w.cloud(S, x, y, s, z, c)
    S.add(w.poly([(-.1, 1.92), (1.1, 1.92), (1.1, 2.1), (-.1, 2.1)]), '#FFFFFF', .118, 1, .05); return S
def jungle(W):
    R = random.Random(17); S = w.Scene(W, '#0A2A1C', '#23683A', mood=(1.0, 1.06, .85), power=.72, amb=(.64, .84, .70), glow=[(.55, 1.2, .45, '#C8F09A', .12)])
    def big(x, y, a, l, ww, z, c, rib='#8FD07A'):
        S.add(w.leaf(x, y, l, ww, a), c, z, 1.15, ww * .35, .6); b = S.n; tip = (x + cos(a) * l * .94, y + sin(a) * l * .94); S.paint(w.snake([(x, y), tip], .006, .002), rib, on=[b])
        for i in range(1, 7): t = i / 7.5; px, py = x + cos(a) * l * t, y + sin(a) * l * t; [S.paint(w.snake([(px, py), (px + cos(a + k * .8) * ww * .9, py + sin(a + k * .8) * ww * .9)], .0028, .0015), rib, on=[b]) for k in (-1, 1)]
    for i, (x, y, a, l, ww) in enumerate(((-.04, .02, .35, .42, .085), (-.05, .12, .85, .38, .08), (.12, -.05, 1.15, .32, .07), (1.04, .02, pi - .35, .42, .085), (1.05, .12, pi - .85, .38, .08), (.88, -.05, pi - 1.15, .32, .07))): big(x, y, a, l, ww, .03 + .012 * (i % 3), ('#2C7A44', '#358C4C', '#2A6E40')[i % 3])
    f, h = w.ridge(1.68, .03, 6); [big(x, f(x) + .1, a, l, ww, .012, '#1F6038') for x, a, l, ww in ((.02, -1.1, .42, .09), (.16, -1.6, .36, .08), (.98, -2.05, .44, .09), (.84, -1.5, .34, .08))]; S.add(h, '#2C7A40', .03, .9, .05)
    f, h = w.ridge(1.84, .025, 12); [big(x, f(x) + .08, a, l, ww, .06 + .006 * i, c) for i, (x, a, l, ww, c) in enumerate(((.00, -.85, .30, .075, '#3FA050'), (.10, -1.45, .28, .07, '#4DB25C'), (1.0, -2.3, .32, .075, '#3FA050'), (.90, -1.7, .28, .07, '#4DB25C'), (.22, -1.2, .20, .05, '#3A9650'), (.78, -1.95, .20, .05, '#3A9650')))]; S.add(h, '#48A84E', .10, 1, .05)
    for x, y, s, c in ((.17, 1.88, .055, '#FF6FA0'), (.83, 1.90, .06, '#FFB03E'), (.60, 1.93, .04, '#FF8A6A')): w.flower(S, x, y + .06, s, .12, c, h=s * 1.6)
    for i in range(10): w.tuft(S, R.uniform(.02, .98), f(.5) + R.uniform(.06, .15), R.uniform(.045, .07), .125, R.choice(['#6CCB62', '#58BA56']), R)
    for i in range(8): S.add(w.circle(R.uniform(.12, .88), R.uniform(1.1, 1.65), .0045), '#E8FF9A', .08, 1, .004, .4, emit=1.4)
    return S
def blossom(W):
    R = random.Random(18); S = w.Scene(W, '#2C1636', '#8A4A72', mood=(1.05, .95, 1.02), power=.78, amb=(.84, .72, .90), glow=[(.5, 1.45, .5, '#FFC0DC', .18)])
    w.moon(S, .52, .30, .085, .006, '#FFEFD8', em=.35); w.stars(S, R, 14, .8, em=.4)
    f, h = w.ridge(1.56, .03, 4); S.add(h, '#8E5280', .014, .9, .05); f, h = w.ridge(1.66, .02, 8); [w.tree(S, x, f(x) + .02, s, .02, c, '#6A4450') for x, s, c in ((.12, .22, '#FF9CC2'), (.88, .24, '#FFB4D2'))]; S.add(h, '#A8628E', .035, .9, .05)
    S.add(w.poly([(-.1, 1.76), (1.1, 1.76), (1.1, 2.1), (-.1, 2.1)]), '#6A78C0', .045, .6, .02, .8); water = S.n
    def bridge(c, o=0.0, wd=.030): c.move_to(.20, 1.80 + o); c.curve_to(.34, 1.66 + o, .66, 1.66 + o, .80, 1.80 + o); c.set_line_width(wd); c.stroke()
    S.add(lambda c: bridge(c), '#D9484E', .07, 1.1, .015, .55); S.add(lambda c: bridge(c, -.055, .012), '#F06060', .085, 1, .007, .55); [S.add(w.snake([(x, y), (x, y - .070)], .0085), '#F06060', .09, 1, .008) for x, y in ((.22, 1.785), (.34, 1.715), (.50, 1.69), (.66, 1.715), (.78, 1.785))]
    S.add(w.blobs([(.02, 1.96, .16), (.20, 2.0, .12)]), '#7FA060', .09, 1, .05); S.add(w.blobs([(.98, 1.96, .16), (.80, 2.0, .12)]), '#7FA060', .09, 1, .05); [S.add(w.oval(x, y, .040, .014), '#6FA868', .055, 1, .008) for x, y in ((.42, 1.86), (.58, 1.90), (.50, 1.95))]
    def bl(x, y, s, z, c='#FFC2DA'):
        a0 = R.uniform(0, 1.2); [S.add(w.oval(x + cos(a0 + k * 2 * pi / 5) * s * .5, y + sin(a0 + k * 2 * pi / 5) * s * .5, s * .46, s * .36, a0 + k * 2 * pi / 5), c, z + .001 * k, 1, s * .2, .5) for k in range(5)]; S.add(w.circle(x, y, s * .2), '#F06A8E', z + s * .22, 1, s * .1)
    for sg, x0 in ((1, -.03), (-1, 1.03)):
        P = [(x0, .10), (x0 + sg * .14, .15), (x0 + sg * .26, .12), (x0 + sg * .36, .18)]; Q = [(x0 + sg * .14, .15), (x0 + sg * .18, .26), (x0 + sg * .27, .33)]; S.add(w.snake(P, .018, .006), '#6A4450', .02, 1, .015); S.add(w.snake(Q, .010, .004), '#6A4450', .022, 1, .010)
        for (x, y) in w.spline(P, 4)[2::2] + w.spline(Q, 3)[1:]: bl(x + R.uniform(-.02, .02), y + R.uniform(-.03, .03), R.uniform(.030, .046), .035, R.choice(['#FFC2DA', '#FFD9E8', '#FF9CC2']))
    for i in range(18): S.add(w.oval(R.uniform(.05, .95), R.uniform(.5, 1.9), .010, .006, R.uniform(0, 3)), '#FFC2DA', .06, 1, .005)
    return S
def storm(W):
    R = random.Random(19); S = w.Scene(W, '#10162C', '#3C4E74', mood=(.95, 1.0, 1.12), power=.72, amb=(.68, .76, .98), glow=[(.30, 1.05, .35, '#C8D8FF', .14)])
    S.add(w.poly([(.30, .52), (.20, .86), (.29, .84), (.22, 1.18), (.42, .76), (.32, .78), (.40, .52)], .006), '#D9C06A', .012, 1, .012, .5, emit=.22)
    for x, y, s, z, c in ((.10, .40, .44, .025, '#39456A'), (.62, .30, .50, .022, '#333F62'), (.98, .44, .40, .028, '#39456A'), (.34, .24, .48, .045, '#475680'), (.86, .16, .46, .050, '#4F5F8C'), (.02, .12, .46, .055, '#55669A')): w.cloud(S, x, y, s, z, c)
    for i in range(46): x, y = R.uniform(0, 1), R.uniform(.6, 1.7); S.add(w.snake([(x, y), (x - .012, y + .045)], .0022), '#9FB4E0', .008, 1, .002, .7, emit=.05)
    x, y = .80, 1.66; S.add(w.poly([(x - .055, y), (x + .055, y), (x + .036, y - .34), (x - .036, y - .34)], .006), '#F4F2EC', .03, 1.2, .035); b = S.n; [S.paint(w.poly([(x - .1, y - .06 - i * .11), (x + .1, y - .06 - i * .11), (x + .1, y - .115 - i * .11), (x - .1, y - .115 - i * .11)]), '#E0524E', on=[b]) for i in range(3)]
    S.add(w.poly([(x - .048, y - .345), (x + .048, y - .345), (x + .048, y - .36), (x - .048, y - .36)], .005), '#3A4468', .055, 1, .01); S.add(w.poly([(x - .028, y - .365), (x + .028, y - .365), (x + .028, y - .415), (x - .028, y - .415)], .004), '#FFE28A', .045, 1, .012, .5, emit=1.4); S.add(w.poly([(x - .044, y - .42), (x + .044, y - .42), (x, y - .47)], .006), '#E0524E', .055, 1.1, .015)
    w.rock(S, .82, 1.70, .17, .10, .045, '#4A5474'); w.rock(S, .98, 1.72, .12, .10, .05, '#56617F')
    def wave(y, c, z, sh):
        def d(cc, off=0.0):
            cc.move_to(-.3, 2.1); cc.line_to(-.3, y + off); xx = -.3 + sh
            while xx < 1.25: cc.curve_to(xx + .10, y + off + .02, xx + .15, y + off - .085, xx + .25, y + off); xx += .25
            cc.line_to(1.35, 2.1); cc.close_path(); cc.fill()
        S.add(lambda cc: d(cc), '#E4EEFF', z, 1, .012, .5); S.add(lambda cc: d(cc, .022), c, z + .008, 1, .045, .7)
    wave(1.70, '#3C5C94', .07, .05); wave(1.80, '#4A70AE', .095, .16); wave(1.90, '#5C86C6', .12, .02); return S
def candy(W):
    R = random.Random(20); S = w.Scene(W, '#2E1444', '#A8508E', mood=(1.06, .94, 1.03), power=.80, amb=(.88, .72, .94), glow=[(.5, 1.45, .5, '#FFC0E8', .20)])
    w.stars(S, R, 22, 1.0, '#FFE0F2', em=.5); w.cloud(S, .18, .32, .26, .014, '#C878B8'); w.cloud(S, .84, .44, .24, .014, '#A868B8')
    def lolly(x, y, s, z, c1, c2, h):
        S.add(w.snake([(x, y), (x, y - h)], s * .10), '#FFFFFF', z, 1, s * .08); S.add(w.circle(x, y - h, s), c1, z + .014, 1.0, s * .35, .75); b = S.n
        S.paint(w.snake([(x + cos(t * .55) * s * t / 26, y - h + sin(t * .55) * s * t / 26) for t in range(0, 27)], s * .075), c2, on=[b])
    def cane(x, y, s, z, d=1):
        P = [(x, y), (x, y - s * .5), (x, y - s * .85), (x + d * s * .10, y - s * 1.05), (x + d * s * .27, y - s * 1.05), (x + d * s * .35, y - s * .88)]; S.add(w.snake(P, s * .085), '#FFFFFF', z, 1.1, s * .07, .7); b = S.n; q = w.spline(P, 14)
        for i in range(3, len(q) - 2, 7): (xa, ya), (xb, yb) = q[i], q[min(len(q) - 1, i + 3)]; S.paint(w.snake([(xa - s * .11, ya + s * .05), (xb + s * .11, yb - s * .05)], s * .032), '#F0486A', on=[b])
    def drop(x, y, s, z, c): S.add(w.poly([(x - s, y), (x + s, y), (x + s * .75, y - s * 1.0), (x, y - s * 1.45), (x - s * .75, y - s * 1.0)], s * .22), c, z, 1.25, s * .6, .7)
    f, h = w.ridge(1.58, .03, 5); lolly(.10, f(.1) + .04, .070, .008, '#FF7AB0', '#FFFFFF', .26); lolly(.88, f(.88) + .04, .080, .008, '#7AD8F0', '#FFFFFF', .30); cane(.30, f(.3) + .04, .20, .008); S.add(h, '#D880C0', .03, .95, .05)
    f, h = w.ridge(1.72, .025, 11); drop(.20, f(.2) + .03, .050, .05, '#8CE0A0'); drop(.74, f(.74) + .03, .058, .05, '#FFC24A'); cane(.95, f(.95) + .04, .18, .05, -1); S.add(h, '#F0A0D0', .07, 1, .05)
    f, h = w.ridge(1.85, .02, 3); S.add(h, '#FFE4F2', .10, 1, .05, .45)
    for x, c in ((.12, '#FFB4D2'), (.86, '#B8E8C8')): y = f(x) + .05; S.add(w.oval(x, y - .010, .062, .024), c, .115, 1.2, .025); S.add(w.oval(x, y - .034, .058, .012), '#FFF6E8', .125, 1, .01); S.add(w.oval(x, y - .058, .062, .026), c, .13, 1.2, .025)
    drop(.46, f(.46) + .06, .036, .12, '#C79CFF'); drop(.55, f(.55) + .07, .028, .12, '#FF8AA8')
    for i in range(40): x, y = R.uniform(0, 1), R.uniform(1.90, 1.99); a = R.uniform(0, 3); S.add(w.snake([(x, y), (x + cos(a) * .016, y + sin(a) * .016)], .0042), R.choice(['#FF7AB0', '#7AD8F0', '#FFC24A', '#8CE0A0', '#C79CFF']), .125, 1, .004)
    return S
def crystal(W):
    R = random.Random(21); S = w.Scene(W, '#160A30', '#4A2A86', mood=(.98, .90, 1.15), power=.70, amb=(.74, .64, 1.08), glow=[(.5, 1.6, .5, '#B08CFF', .24)])
    V, B, P = ('#8A5CF0', '#C4A6FF', '#5E38B8'), ('#5CA0F0', '#B0DCFF', '#3A6CC0'), ('#E070D8', '#FFC0F2', '#A844A8')
    S.add(w.blobs([(-.02, -.06, .24), (.20, -.10, .18), (.42, -.14, .18), (.62, -.14, .18), (.82, -.10, .18), (1.02, -.06, .24)]), '#33206A', .02, 1, .06)
    for x, ww, hh, t, c in ((.05, .055, .20, pi - .10, V), (.14, .045, .15, pi + .06, P), (.95, .055, .21, pi + .10, V), (.86, .045, .15, pi - .06, B)): w.crystal(S, x, .10 if .1 < x < .9 else .14, ww, hh, .05, *c, tilt=t, em=.10)
    f, h = w.ridge(1.64, .03, 5)
    for x, ww, hh, t, c in ((.06, .12, .40, -.14, V), (.17, .10, .30, .08, B), (.29, .07, .18, .22, P), (.94, .12, .42, .14, V), (.83, .10, .30, -.08, P), (.71, .07, .19, -.22, B)): w.crystal(S, x, f(x) + .04, ww, hh, .012, *c, tilt=t, em=.10)
    S.add(h, '#46307E', .05, 1, .05, .5); f, h = w.ridge(1.82, .025, 13)
    for x, ww, hh, t, c in ((.02, .10, .24, -.2, B), (.14, .075, .17, .12, P), (.98, .10, .25, .2, P), (.87, .075, .18, -.12, V), (.48, .05, .11, .05, V), (.55, .04, .08, .25, B)): w.crystal(S, x, f(x) + .04, ww, hh, .065, *c, tilt=t, em=.12)
    S.add(h, '#5A3E9C', .10, 1, .05, .5); [w.rock(S, x, 1.94, rx, ry, .115, '#6E52B0') for x, rx, ry in ((.30, .05, .03), (.70, .06, .035))]
    for i in range(24): S.add(w.star5(R.uniform(.04, .96), R.uniform(.35, 1.6), R.uniform(.005, .011), -pi / 2, .35, .1), '#E0CCFF', .01, 1, .004, .5, emit=.7)
    return S
def rainbow(W):
    R = random.Random(22); S = w.Scene(W, '#101E48', '#4A7CC0', mood=(1.0, 1.0, 1.06), power=.80, amb=(.72, .80, 1.0), glow=[(.5, 1.5, .5, '#FFE8C0', .16)])
    w.stars(S, R, 34, 1.1, em=.6)
    for i, c in enumerate(('#FF6B7A', '#FFA050', '#FFD95C', '#6FD98A', '#5CB8FF', '#A98CFF')): r = .47 - i * .040; S.add(lambda cc, r=r: (cc.arc(.5, 1.80, r, pi, 2 * pi), cc.set_line_width(.041), cc.set_line_cap(cairo_butt()), cc.stroke()), c, .010 + .0016 * i, 1.1, .018, .6, emit=.03)
    for x, y, s, z, c in ((.03, 1.74, .34, .045, '#D3E2FA'), (.97, 1.74, .34, .045, '#D3E2FA'), (.32, 1.82, .30, .065, '#E6EFFC'), (.70, 1.82, .30, .065, '#E6EFFC'), (.10, 1.88, .34, .09, '#F6FAFF'), (.52, 1.90, .36, .095, '#F6FAFF'), (.92, 1.88, .34, .09, '#F6FAFF')): w.cloud(S, x, y, s, z, c)
    S.add(w.poly([(-.1, 1.94), (1.1, 1.94), (1.1, 2.1), (-.1, 2.1)]), '#FFFFFF', .10, 1, .05); w.cloud(S, .18, .34, .24, .012, '#4A6CAE'); w.cloud(S, .84, .24, .22, .012, '#4A6CAE')
    for x, y, r, a in ((.50, .42, .032, -.1), (.30, .60, .022, .2), (.72, .56, .024, -.3)): S.add(w.star5(x, y, r, -pi / 2 + a, .52, .28), '#FFE07A', .014, 1.1, .012, .6, emit=.35)
    return S
def cairo_butt():
    import cairocffi; return cairocffi.LINE_CAP_BUTT
def winter(W):
    R = random.Random(23); S = w.Scene(W, '#0C1738', '#34548E', mood=(.95, 1.0, 1.10), power=.78, amb=(.70, .78, 1.02), glow=[(.5, 1.55, .5, '#FFD9A0', .16)])
    w.moon(S, .22, .26, .085, .006, em=.4); w.cloud(S, .82, .34, .24, .012, '#4A6296')
    f, h = w.ridge(1.56, .03, 5); [w.fir(S, x, f(x) + .03, s, .006, '#2A5E66', snow='#DCEBFA') for x, s in ((.03, .26), (.15, .18), (.86, .20), (.98, .28))]; S.add(h, '#A9C2E6', .025, .9, .05)
    def house(x, y, s, z, c, roof='#FFFFFF'):
        S.add(w.poly([(x - s * .5, y), (x + s * .5, y), (x + s * .5, y - s * .55), (x, y - s * .95), (x - s * .5, y - s * .55)], s * .02), c, z, .9, s * .12); S.add(w.poly([(x + s * .20, y - s * .75), (x + s * .34, y - s * .75), (x + s * .34, y - s * 1.10), (x + s * .20, y - s * 1.10)], s * .015), '#B5563E', z + .002, 1, s * .05); S.add(w.oval(x + s * .27, y - s * 1.12, s * .10, s * .045), '#FFFFFF', z + .018, 1, s * .04)
        S.add(lambda cc: (cc.move_to(x - s * .62, y - s * .50), cc.line_to(x, y - s * 1.00), cc.line_to(x + s * .62, y - s * .50), cc.set_line_width(s * .15), cc.stroke()), roof, z + .016, 1.15, s * .07, .45)
        for dx, dy in ((-.24, .30), (.24, .30)): S.add(w.poly([(x + s * (dx - .09), y - s * dy), (x + s * (dx + .09), y - s * dy), (x + s * (dx + .09), y - s * (dy + .19)), (x + s * (dx - .09), y - s * (dy + .19))], s * .012), '#FFD27A', z + .012, .8, s * .02, .4, emit=1.1); b = S.n; S.paint(w.many([w.poly([(x + s * (dx - .008), y - s * dy), (x + s * (dx + .008), y - s * dy), (x + s * (dx + .008), y - s * (dy + .19)), (x + s * (dx - .008), y - s * (dy + .19))]), w.poly([(x + s * (dx - .09), y - s * (dy + .087)), (x + s * (dx + .09), y - s * (dy + .087)), (x + s * (dx + .09), y - s * (dy + .103)), (x + s * (dx - .09), y - s * (dy + .103))])]), '#8A5A40', on=[b])
        S.add(w.poly([(x - s * .08, y), (x + s * .08, y), (x + s * .08, y - s * .24), (x - s * .08, y - s * .24)], s * .015), '#6E4030', z + .010, .9, s * .03)
    house(.36, 1.70, .20, .035, '#D9775A'); house(.66, 1.68, .17, .033, '#6FA0C8'); f, h = w.ridge(1.69, .015, 9); S.add(h, '#D3E2F6', .06, 1, .05)
    w.fir(S, .84, 1.86, .30, .075, '#2F8A5A', snow=None); t = S.n
    for i in range(17): yy = R.uniform(.08, .92); xx = R.uniform(-1, 1) * (.105 * (1 - yy) + .012); S.add(w.circle(.84 + xx, 1.80 - yy * .32, .0085), R.choice(['#FF6B6B', '#FFD95C', '#6FC8FF', '#FF9CE0']), .125, 1, .007, .8, emit=.7)
    S.add(w.star5(.84, 1.478, .034, -pi / 2, .5, .25), '#FFD95C', .125, 1.1, .015, .6, emit=.7)
    f, h = w.ridge(1.84, .018, 3); S.add(h, '#F6FAFF', .10, 1, .05, .45); x, y = .15, 1.90
    S.add(w.circle(x, y - .035, .060), '#FFFFFF', .115, 1.2, .045); S.add(w.circle(x, y - .125, .044), '#FFFFFF', .125, 1.2, .035); S.add(w.poly([(x - .038, y - .092), (x + .038, y - .092), (x + .034, y - .078), (x - .034, y - .078)], .006), '#F0524E', .150, 1, .01); [S.add(w.circle(x + dx, y - dy, r), '#232B4A', .165, 1, .006, .9) for dx, dy, r in ((-.015, .135, .0055), (.015, .135, .0055), (0, .045, .005), (0, .022, .005))]
    S.add(w.poly([(x - .004, y - .124), (x - .004, y - .114), (x + .034, y - .117)], .003), '#FF9440', .170, 1, .006); S.add(w.poly([(x - .046, y - .160), (x + .046, y - .160), (x + .046, y - .169), (x - .046, y - .169)], .004), '#38446E', .150, 1, .01); S.add(w.poly([(x - .028, y - .168), (x + .028, y - .168), (x + .026, y - .215), (x - .026, y - .215)], .005), '#38446E', .155, 1.1, .015)
    for gx, gs, c, r in ((.66, .058, '#F0525E', '#FFE07A'), (.735, .044, '#5CB0F0', '#FFFFFF')): gy = 1.915; S.add(w.poly([(gx - gs * .6, gy), (gx + gs * .6, gy), (gx + gs * .6, gy - gs), (gx - gs * .6, gy - gs)], .004), c, .115, 1, .02, .6); S.add(w.poly([(gx - gs * .10, gy), (gx + gs * .10, gy), (gx + gs * .10, gy - gs), (gx - gs * .10, gy - gs)], .002), r, .128, 1, .008); S.add(w.blobs([(gx - gs * .24, gy - gs * 1.14, gs * .20), (gx + gs * .24, gy - gs * 1.14, gs * .20)]), r, .13, 1.1, gs * .14)
    for i in range(70): S.add(w.circle(R.uniform(0, 1), R.uniform(0, 1.75), R.uniform(.0025, .0075)), '#FFFFFF', .02, 1, .005, .4, emit=.25)
    return S
def daily(W):
    R = random.Random(24); S = w.Scene(W, '#17163E', '#B0683E', mood=(1.12, .97, .84), power=.80, amb=(.82, .76, .86), sky=[(0, '#17163E'), (.55, '#5A3A6A'), (.80, '#C0704A'), (1, '#E8A060')], glow=[(.5, 1.62, .45, '#FFD080', .40)])
    w.stars(S, R, 26, .9, em=.6); S.add(w.circle(.5, 1.66, .16), '#FFD98A', .006, 1, .07, .5, emit=.55)
    def balloon(x, y, s, z, c1, c2):
        S.add(w.poly([(x - s * .13, y + s * 1.02), (x + s * .13, y + s * 1.02), (x + s * .11, y + s * .86), (x - s * .11, y + s * .86)], s * .02), '#A8703E', z, 1, s * .06); [S.add(w.snake([(x + d * s * .10, y + s * .87), (x + d * s * .24, y + s * .58)], s * .012), '#E8D0A8', z, 1, s * .01) for d in (-1, 1)]
        S.add(lambda c: (c.arc(x, y, s * .56, pi * .86, pi * .14), c.curve_to(x + s * .44, y + s * .42, x + s * .22, y + s * .62, x + s * .16, y + s * .66), c.line_to(x - s * .16, y + s * .66), c.curve_to(x - s * .22, y + s * .62, x - s * .44, y + s * .42, x + cos(pi * .86) * s * .56, y + sin(pi * .86) * s * .56), c.fill()), c1, z + .012, 1.2, s * .32, .6); b = S.n
        S.paint(w.oval(x, y + s * .03, s * .17, s * .66), c2, on=[b]); [S.paint(lambda c, d=d: (c.save(), c.translate(x + d * s * .40, y + s * .02), c.scale(s * .085, s * .62), c.arc(0, 0, 1, 0, 2 * pi), c.restore(), c.fill()), c2, on=[b]) for d in (-1, 1)]
    balloon(.20, .44, .17, .03, '#F0626A', '#FFE0A0'); balloon(.83, .60, .12, .025, '#5CB0E0', '#FFFFFF'); balloon(.60, .24, .075, .02, '#FFB84A', '#FF7A5A')
    for x, y, s, z, c in ((.05, 1.66, .32, .03, '#E8A080'), (.95, 1.68, .34, .03, '#E8A080'), (.28, 1.76, .32, .055, '#F6C09A'), (.74, 1.77, .34, .055, '#F6C09A'), (.02, 1.86, .34, .08, '#FFDDBB'), (.50, 1.88, .38, .085, '#FFDDBB'), (.97, 1.87, .34, .08, '#FFDDBB')): w.cloud(S, x, y, s, z, c)
    S.add(w.poly([(-.1, 1.93), (1.1, 1.93), (1.1, 2.1), (-.1, 2.1)]), '#FFE8CC', .09, 1, .05); return S
def picture(W):
    R = random.Random(25); S = w.Scene(W, '#12152E', '#2E3666', mood=(1.04, 1.0, .98), power=.80, amb=(.76, .78, .94), glow=[(.5, 1.55, .5, '#FFD9B0', .10)])
    C = ['#FF5C7A', '#FFB23E', '#FFE05C', '#5CD68A', '#4FB4FF', '#A98CFF']
    def splash(x, y, s, c, z=.006): S.add(w.blobs([(x, y, s)] + [(x + cos(a) * s * k, y + sin(a) * s * k, s * r) for a, k, r in [(R.uniform(0, 6.3), R.uniform(.8, 1.5), R.uniform(.18, .42)) for _ in range(9)]]), c, z, 1.1, s * .5, .8)
    splash(.06, .20, .075, C[4]); splash(.93, .16, .085, C[0]); splash(.985, .34, .045, C[2]); splash(.02, .40, .04, C[3]); splash(.24, .07, .035, C[1]); splash(.76, .05, .035, C[5])
    for i, (x, c, a, hh) in enumerate(((.10, C[4], -.18, .40), (.18, C[1], -.05, .46), (.26, C[0], .10, .40), (.78, C[3], -.10, .42), (.87, C[5], .06, .48), (.95, C[2], .20, .40))):
        y = 1.86; tx, ty = x + sin(a) * hh, y - cos(a) * hh; nx, ny = cos(a), sin(a)
        S.add(w.snake([(x, y), (x + (tx - x) * .72, y + (ty - y) * .72)], .013, .016), ['#D98A4A', '#6A4AB0', '#3A8AC0'][i % 3], .03 + .004 * i, 1.1, .015, .6); S.add(w.snake([(x + (tx - x) * .72, y + (ty - y) * .72), (x + (tx - x) * .82, y + (ty - y) * .82)], .017), '#D8DCE8', .034 + .004 * i, 1.1, .015, .85)
        S.add(w.poly([(x + (tx - x) * .82 - nx * .020, y + (ty - y) * .82 - ny * .020), (x + (tx - x) * .92 - nx * .024, y + (ty - y) * .92 - ny * .024), (tx + sin(a) * .03, ty - cos(a) * .03), (x + (tx - x) * .92 + nx * .024, y + (ty - y) * .92 + ny * .024), (x + (tx - x) * .82 + nx * .020, y + (ty - y) * .82 + ny * .020)], .004), c, .036 + .004 * i, 1.2, .02, .6)
    def pot(x, y, s, z, c, body='#E8ECF6'):
        S.add(w.poly([(x - s * .48, y), (x + s * .48, y), (x + s * .52, y - s * .92), (x - s * .52, y - s * .92)], s * .05), body, z, 1.1, s * .3, .7); b = S.n; S.paint(w.poly([(x - s * .6, y - s * .30), (x + s * .6, y - s * .30), (x + s * .6, y - s * .62), (x - s * .6, y - s * .62)]), c, on=[b])
        S.add(w.oval(x, y - s * .95, s * .54, s * .15), body, z + .02, 1, s * .08, .7); S.add(w.oval(x, y - s * .95, s * .44, s * .10), c, z + .02 + s * .05, .8, s * .06, .85); S.add(w.many([w.poly([(x + s * .10, y - s * .92), (x + s * .30, y - s * .92), (x + s * .30, y - s * .55), (x + s * .10, y - s * .55)]), w.circle(x + s * .20, y - s * .55, s * .10)]), c, z + .022, 1, s * .06, .85)
    S.add(w.poly([(-.1, 1.80), (1.1, 1.80), (1.1, 2.1), (-.1, 2.1)]), '#8A5E48', .05, .9, .03, .5); [S.paint(w.poly([(-.1, y), (1.1, y + .004), (1.1, y + .007), (-.1, y + .003)]), '#744C3A', on=[S.n]) for y in (1.845, 1.90, 1.95)]
    pot(.14, 1.93, .13, .075, C[0]); pot(.29, 1.95, .11, .08, C[1]); pot(.70, 1.95, .11, .08, C[3]); pot(.86, 1.93, .13, .075, C[4])
    def pal(c): c.save(); c.translate(.495, 1.91); c.scale(1, .52); c.arc(0, 0, .115, .55, 2 * pi + .10); c.curve_to(.09, .02, .06, .05, .098, .062); c.restore(); c.fill()
    S.add(pal, '#E8C08A', .075, 1.1, .02, .55); [S.add(w.oval(.495 + cos(a) * .072, 1.91 + sin(a) * .038, .018, .011), C[i], .098, 1.1, .010, .85) for i, a in enumerate((2.6, 3.3, 4.0, 4.7, 5.4, 1.7))]; return S
def rush(W):
    R = random.Random(26); S = w.Scene(W, '#1A0A3A', '#5A2A9A', mood=(1.0, .92, 1.12), power=.74, amb=(.78, .66, 1.05), glow=[(.5, 1.6, .5, '#FFD04A', .18)])
    for i in range(9): x = -.6 + i * .2; S.add(w.poly([(x, 2.1), (x + .085, 2.1), (x + .085 + .9, -.1), (x + .9, -.1)]), '#2E1660' if i % 2 else '#3A1C78', .002, .5, .012, .4)
    def bolt(x, y, s, z, c='#FFD04A', e=.35): S.add(w.poly([(x + s * .10, y - s), (x - s * .42, y + s * .12), (x - s * .06, y + s * .10), (x - s * .16, y + s), (x + s * .42, y - s * .20), (x + s * .06, y - s * .16), (x + s * .30, y - s)], s * .05), c, z, 1.15, s * .2, .7, emit=e)
    bolt(.12, .30, .12, .02); bolt(.90, .42, .09, .02, '#FF7AB8'); bolt(.95, .13, .06, .02, '#6AD8FF')
    f, h = w.ridge(1.68, .03, 5); S.add(h, '#6A34B0', .03, 1, .05); bolt(.09, 1.60, .20, .05); bolt(.93, 1.62, .18, .05, '#6AD8FF'); f, h = w.ridge(1.83, .025, 11); S.add(h, '#8A48D0', .08, 1, .05)
    x, y, r = .50, 1.80, .115; S.add(w.poly([(x - .022, y - r - .045), (x + .022, y - r - .045), (x + .022, y - r + .01), (x - .022, y - r + .01)], .006), '#F0F2FF', .085, 1, .012, .7); S.add(w.circle(x, y, r), '#FFB23E', .095, 1.1, .035, .7); S.add(w.circle(x, y, r * .78), '#FFFFFF', .125, .7, .02, .6)
    for i in range(12): a = i * pi / 6; S.paint(w.snake([(x + cos(a) * r * .62, y + sin(a) * r * .62), (x + cos(a) * r * .72, y + sin(a) * r * .72)], .0036), '#5A2A9A', on=[S.n])
    S.add(w.snake([(x, y), (x + r * .02, y - r * .50)], .0075), '#F0486A', .150, 1, .006); S.add(w.snake([(x, y), (x + r * .34, y + r * .20)], .0075), '#F0486A', .150, 1, .006); S.add(w.circle(x, y, .014), '#3A1C78', .155, 1, .01)
    bolt(.24, 1.92, .085, .11, '#FF7AB8'); bolt(.78, 1.93, .08, .11); [S.add(w.circle(R.uniform(.04, .96), R.uniform(.3, 1.6), R.uniform(.003, .007)), R.choice(['#FFD04A', '#6AD8FF', '#FF7AB8']), .02, 1, .005, .5, emit=.8) for _ in range(22)]; return S
NAMES = 'meadow lagoon desert forest glacier volcano ocean neon zen space autumn aurora reef peaks jungle blossom storm candy crystal rainbow winter daily picture rush'.split()
SCENES = {k: globals()[k] for k in NAMES}
