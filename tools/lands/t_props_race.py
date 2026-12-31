"""What stands beside the race roads (5.0): gantry, stand with its crowd, boards, tyres, huts, boats, balloons. Feet on y = -1. See carkit.py."""
from carkit import *
S = (1, -1); UP, FRONT, BACK = (0, 1, 0), (0, 0, 1), (0, 0, -1)
WOOD, DWOOD = '#C98B52', '#9A6236'
def truss(t, a, b, w=.16, r=.022, c='#DCE4F2', m=CHROME, up=(0, 1, 0)):
    """Four tubes with crossing bars from a to b."""
    a, b = V3(a), V3(b); F_ = turnto(b - a, up); L = np.linalg.norm(b - a); n = max(1, int(round(L / (w * 2.4)))); C_ = [F_ @ V3((x * w, y * w, 0)) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; [t.rod(a + q, b + q, r, c=c, m=m, n=7) for q in C_]
    for i in range(n):
        p, q = a + (b - a) * i / n, a + (b - a) * (i + 1) / n
        for j in range(4): k = (j + 1) % 4; s = (i + j) % 2; t.rod(p + C_[j if s else k], q + C_[k if s else j], r * .6, c=c, m=m, n=5)
def gantry(w=4.0, title='FLETCH', c='#EE3E42'):
    """Over the start: two towers, a beam with the name, five lamps, flags. w: half the width of the road and a bit."""
    t = Racer('gantry'); H = 3.9
    for q in S:
        t.box((q * (w + .35), -1.09, 0), (.42, .25, .42), .04, None, '#4A5378', DULL); truss(t, (q * (w + .35), -.86, 0), (q * (w + .35), H, 0), .17, .026); t.box((q * (w + .35), H + .06, 0), (.24, .05, .24), .03, None, c, PAINT)
        for i, k in enumerate(('#FFC928', '#2EA0F2')): t.rod((q * (w + .35 + .16 * (1 - 2 * i)), H + .1, .1), (q * (w + .35 + .30 * (1 - 2 * i)), H + 1.15, .1), .018, c='white', m=PAINT); x = q * (w + .35 + .30 * (1 - 2 * i)); t.plate([(0, 0), (.52, .10), (.50, -.12), (.52, -.34), (0, -.42)], .008, (x, H + 1.12, .1), (0, -18, 0), .003, k, PAINT)
        t.box((q * (w + .35), .35, .20), (.22, .95, .02), .012, None, 'white', PAINT); [t.plate(np.array(ARROW) * .42, .012, (q * (w + .35), -.22 + .55 * i, .235), None, .004, (c, '#FFC928', '#2EA0F2')[i], PAINT) for i in range(3)]
    truss(t, (-w - .1, H - .75, 0), (w + .1, H - .75, 0), .20, .026, up=(0, 0, 1)); t.box((0, H - .10, .02), (w + .30, .46, .10), .05, None, c, PAINT); t.box((0, H - .10, .02), (w + .22, .38, .115), .04, None, '#1E2F78', PAINT); n = int(w * 2 / .27)
    for f, z in ((FRONT, .14), (BACK, -.10)): t.word(None, title, (0, H - .10, z), f, .50, lift=.004, weight=900); [t.emblem(None, (q * (w - .55), H - .10, z), f, .52, c='#FFC928', turn=-90 if (q > 0) == (f == FRONT) else 90, lift=.004) for q in S]
    for i in range(n):
        for j in (0, 1): t.box((-w + .135 + .27 * i, H - .70 + .135 * j, .245), (.0675 * 2, .0675, .008), .003, None, 'white' if (i + j) % 2 else '#141828', PAINT)
    t.box((0, H - 1.16, .18), (1.02, .20, .09), .06, None, '#20253C', PAINT); [t.lamp(((i - 2) * .38, H - 1.16, .27), .13, FRONT, '#FF4A3C', .3, chrome='#59638A') for i in range(5)]; return t
FACES = ['#FF8629', '#FFCD38', '#62C746', '#79CCFF', '#FF9DC2', '#C08350', '#FFFFFF', '#9C6EF3', '#7EF0DC', '#EE3E42', '#8E9ABA', '#F4D3A0']
def crowd(t, x, y, z, i, q=.20, look=0):
    """One who watches: a round head with eyes, ears or a cap, arms up now and then."""
    c = FACES[(i * 5) % 12]; R = rotm((0, look + (i * 37 % 40) - 20, 0)); p = V3((x, y, z)); at = lambda a, b, d: p + R @ (V3((a, b, d)) * q); t.add(m_ball((q * .78, q * .80, q * .62), 10), at(0, .1, 0), R, FACES[(i * 7 + 3) % 12], DULL); t.add(m_ball((q * .92, q * .84, q * .80), 12), at(0, 1.25, 0), R, c, DULL)
    for s in S: t.add(m_ball((q * .13, q * .19, q * .07), 6), at(s * .34, 1.32, .72), R, '#141828', DULL)
    k = i % 5
    if k == 0: [t.add(m_ball((q * .30, q * .30, q * .18), 8), at(s * .62, 1.95, 0), R, c, DULL) for s in S]
    elif k == 1: [t.add(m_ball((q * .18, q * .50, q * .12), 8), at(s * .40, 2.25, 0), R, c, DULL) for s in S]
    elif k == 2: t.add(m_ball((q * .95, q * .45, q * .84), 10), at(0, 1.72, 0), R, ('#EE3E42', '#2EA0F2', '#FFC928')[i % 3], DULL); t.add(m_ball((q * .5, q * .08, q * .5), 8), at(0, 1.62, .9), R, ('#EE3E42', '#2EA0F2', '#FFC928')[i % 3], DULL)
    if i % 3 == 0: [t.rod(at(s * .7, .4, 0), at(s * 1.05, 1.5, .1), q * .20, c=c, m=DULL, n=6) for s in S]
    elif i % 7 == 1: t.rod(at(.7, .4, .1), at(1.0, 1.9, .2), q * .20, c=c, m=DULL, n=6); t.rod(at(1.0, 1.7, .25), at(1.0, 3.1, .25), q * .06, c='white', m=PAINT, n=5); t.plate(np.array([(0, 0), (.9, .1), (.9, -.6), (0, -.6)]) * q, .006, at(1.0, 3.0, .25), R, .002, ('#EE3E42', '#2EA0F2', '#FFC928')[i % 3], PAINT)
def stand(c='#2263C8', n=9, rows=4, seed=0, full=False):
    """A stand of wood and tubes with a striped roof. Those who cheer on it are copies that hop (c_kit.seats)."""
    t = Racer('stand'); w = n * .27
    for r in range(rows): y, z = -.62 + .42 * r, .85 - .62 * r; t.box((0, (y - 1.20) / 2, z), (w, (y + 1.20) / 2, .31), .02, None, WOOD if r % 2 else '#D9A066', DULL); t.box((0, y + .012, z + .20), (w, .018, .10), .008, None, 'white', PAINT); [crowd(t, (i - (n - 1) / 2) * .54 + (.1 if r % 2 else -.1), y + .17, z - .02, seed + i * 3 + r * 11) for i in range(n) if full]
    t.box((0, .0, -1.32), (w, 1.0, .05), .02, None, c, PAINT); [t.rod((q * (w - .08), -1.2, z), (q * (w - .08), 2.05 if z < 0 else 2.35, z), .045, c='white', m=PAINT, n=9) for q in S for z in (-1.25, 1.05)]; m = max(3, n)
    for i in range(m): x0, x1 = -w - .1 + (2 * w + .2) * i / m, -w - .1 + (2 * w + .2) * (i + 1) / m; t.box(((x0 + x1) / 2, 2.24, -.08), ((x1 - x0) / 2, .035, 1.42), .01, (-7.5, 0, 0), 'white' if i % 2 else c, PAINT); a = np.linspace(0, math.pi, 7); mid = (x0 + x1) / 2; t.plate([(mid + (x1 - x0) / 2 * math.cos(x), -.20 * math.sin(x)) for x in a], .012, (0, 2.42, 1.33), None, .004, 'white' if i % 2 else c, PAINT)
    t.box((0, -.86, 1.20), (w, .14, .03), .015, None, c, PAINT); t.word(None, 'FLETCH', (0, -.86, 1.235), FRONT, .15, lift=.004)
    # from behind: the name and arrows, a white edge, beams; at the sides rails
    t.most = 6000; t.word(None, 'FLETCH', (0, .12, -1.375), BACK, .54, lift=.012); [t.emblem(None, (q * w * .84, .12, -1.375), BACK, .56, c='#FFC928', turn=q * 90, lift=.012) for q in S]; t.box((0, .985, -1.32), (w + .02, .03, .065), .01, None, 'white', PAINT); t.box((0, -.72, -1.385), (w, .05, .02), .01, None, 'white', PAINT)
    [t.box((x, -.20, -1.40), (.05, 1.0, .03), .01, None, '#D9A066', DULL) for x in np.linspace(-w + .05, w - .05, 5) if abs(x) > w * .9]; Z_ = [(1.05, -.42 + .42 * 0 + .35), (-1.15, -.62 + .42 * (rows - 1) + .55)]
    [t.tube([(q * (w + .03), Z_[0][1], Z_[0][0]), (q * (w + .03), Z_[1][1], Z_[1][0])], .028, 'white', PAINT, 6) for q in S]; return t
def board(k=1, c='#EE3E42'):
    """The board outside a bend: three arrow heads that point to the right (1) or left (-1) of who drives towards it."""
    t = Racer('board'); [t.rod((q * .95, -1.4, 0), (q * .95, .55, 0), .045, c='#8E9ABA', m=CHROME, n=9) for q in S]; t.box((0, .10, .03), (1.32, .46, .045), .035, None, 'white', PAINT); t.box((0, .10, .045), (1.25, .39, .045), .03, None, c, PAINT)
    for i in (-1, 0, 1): P = [(-.26, -.30), (.0, -.30), (.26, 0), (.0, .30), (-.26, .30), (0, 0)]; t.plate([(x * k + i * .78, y) for x, y in P], .012, (0, .10, .098), None, .004, 'white', PAINT)
    return t
def tyres(a='#EE3E42', b='white', n=4):
    """A wall of old tyres, painted by turns."""
    t = Racer('tyres')
    for i in range(n):
        for j in range(3): t.rev([(-.095, .13), (-.105, .20), (-.085, .27), (.0, .29), (.085, .27), (.105, .20), (.095, .13)], ((i - (n - 1) / 2) * .57 + .02 * ((i + j) % 2), -.89 + .205 * j, .02 * ((i * 3 + j) % 3 - 1)), UP, a if (i + j) % 2 else b, DULL, 14)
    return t
def rail(c='#EE3E42', wood=False):
    """Two units of guard rail."""
    t = Racer('rail')
    if wood:
        [t.rev([(-.45, .085), (1.02, .080), (1.10, .05), (1.10, .0001)], (q * .95, -1, 0), UP, WOOD, DULL, 9) for q in S]; [t.tube([(-1, y, 0), (-.5, y - .10, 0), (0, y - .13, 0), (.5, y - .10, 0), (1, y, 0)], .030, '#F3E3C0', DULL, 6) for y in (-.12, -.48)]; return t
    [t.box((q * .5, -.80, -.05), (.05, .56, .05), .01, None, '#8E9ABA', CHROME) for q in S]; P = [(.0, -.17), (.05, -.13), (.0, -.05), (.0, .05), (.05, .13), (.0, .17), (-.02, .17), (.03, .13), (-.02, .05), (-.02, -.05), (.03, -.13), (-.02, -.17)]
    for i in range(4): t.side(-.75 + .5 * i, [(a, -.42 + b * 1.15) for a, b in P], .25, .002, 'white' if i % 2 else c, PAINT)
    return t
def flag(c='#EE3E42', arrow=True, h=2.2):
    """A tall banner that the wind bends."""
    t = Racer('flag'); t.tube([(0, -1, 0), (0, h - .5, 0), (.10, h - .12, 0), (.36, h, 0), (.60, h - .10, 0)], (.035, .028, .022, .016, .010), 'white', PAINT, 8, 6); L_ = np.linspace(0, 1, 9); w = lambda y: .055 * math.sin(y * 7); V = np.array([[(.03 + (.62 if y > .02 else .55) * x, h - .16 - y * (h - .1) * .92 + .10 * math.sin(x * 2.6) * (1 - y), w(y) * x) for x in (0, .5, 1)] for y in L_]); g = np.gradient(V, axis=0); n = nrm(np.cross(g, V3((1, 0, 0))));
    for q in S: t.add((V.reshape(-1, 3) + (0, 0, q * .003), (n * -q).reshape(-1, 3), quads(9, 3)), c=c, m=DULL)
    if arrow: [t.emblem(None, (.34, h - .95, q * .035 + .02), (0, 0, q), .42, lift=.008) for q in S]; [t.box((.34, h - 1.55 - .22 * i, 0), (.18, .04, .035), .01, None, 'white', DULL) for i in range(2)]
    return t
def hut(a='#2EA0F2', b='white'):
    """A striped cabin on the beach."""
    t = Racer('hut'); n = 7
    for z, f in ((.55, 1), (-.55, -1)): [t.plate([(-.60 + 1.2 * i / n, -.86), (-.60 + 1.2 * (i + 1) / n, -.86), (-.60 + 1.2 * (i + 1) / n, .30 + .62 * (1 - abs(-1 + 2 * (i + 1) / n))), (-.60 + 1.2 * i / n, .30 + .62 * (1 - abs(-1 + 2 * i / n)))] if i != n // 2 else [(-.0857, -.86), (.0857, -.86), (.0857, .83), (0, .92), (-.0857, .83)], .03, (0, 0, z), None, .006, a if i % 2 else b, PAINT) for i in range(n)]
    [t.side(q * .60, [(-.55, -.86), (.55, -.86), (.55, .30), (-.55, .30)], .03, .006, a, PAINT) for q in S]; t.box((0, -.92, .06), (.78, .07, .78), .02, None, WOOD, DULL); [t.box((q * .37, .64, 0), (.46, .035, .74), .015, (0, 0, q * -46), '#EE3E42' if a != '#EE3E42' else '#FFC928', PAINT) for q in S]; t.box((0, -.30, .60), (.24, .56, .03), .02, None, '#1E2F78', PAINT); t.ball((.15, -.30, .645), .03, GOLD, CHROME, n=8); t.emblem(None, (0, .05, .632), FRONT, .24); t.add(m_rev([(.02, .13), (.02, .0001)], 18), (0, .58, .56), turnto(FRONT)[:, [2, 0, 1]], 'white', PAINT); return t
def surf(c='#FF8629', d='white'):
    """A surfboard in the sand."""
    t = Racer('surf'); P = [(.27 * math.sin(a) ** .8 * (1 if a <= math.pi else -1) if 0 <= a <= math.pi else 0, 0) for a in ()]; a = np.linspace(0, math.pi, 15); O = [(.27 * math.sin(x) ** .75, -.95 * math.cos(x) + .05) for x in a] + [(-.27 * math.sin(x) ** .75, -.95 * math.cos(x) + .05) for x in a[-2:0:-1]]; t.plate(O, .030, (0, 0, 0), (-9, 0, 5), .022, c, PAINT); R = rotm((-9, 0, 5)); z = R @ V3((0, 0, .032)); t.plate([(-.05, -.85), (.05, -.85), (.05, .97), (-.05, .97)], .003, z, R, .001, d, PAINT); t.plate(np.array(ARROW) * .36 + (0, .42), .004, z * 1.12, R, .001, d, PAINT); return t
def tower():
    """Who watches the sea sits up there."""
    t = Racer('tower'); [t.rod((q * .62, -1, z * .62), (q * .42, .30, z * .42), .055, c='white', m=PAINT, n=8) for q in S for z in S]; [t.rod((-.56, -.45, z * .53), (.44, .22, z * .43), .025, c='white', m=PAINT, n=6) for z in S]; t.box((0, .32, 0), (.62, .05, .62), .02, None, WOOD, DULL); t.box((0, .68, -.12), (.44, .34, .38), .03, None, '#EE3E42', PAINT); t.box((0, .74, .27), (.32, .17, .02), .01, None, '#BFE9FF', PAINT); t.box((0, 1.10, 0), (.62, .05, .60), .03, (6, 0, 0), 'white', PAINT); t.box((0, .52, .275), (.445, .05, .01), .004, None, 'white', PAINT); [t.rod((-.40 + .11 * i, -.98 + .19 * i, .98 - .055 * i), (.0 + .0 * i, -.98 + .19 * i, .98 - .055 * i), .025, c=WOOD, m=DULL, n=6) for i in range(7)]; [t.rod((x, -1, 1.02), (x + (.62 if x < -.2 else .1) * .4, .34, .60), .03, c=WOOD, m=DULL, n=6) for x in (-.42, .02)]; t.rod((.50, 1.1, -.3), (.50, 1.9, -.3), .02, c='white', m=PAINT); t.plate([(0, 0), (.42, -.12), (0, -.26)], .006, (.50, 1.88, -.3), (0, 12, 0), .002, '#FFC928', PAINT); return t
def boat(c='#EE3E42', sail='white'):
    """A small sailing boat; the water stands at y = -.72."""
    t = Racer('boat'); t.shell(c, ell((0, -.72, 0), (.34, .30, 1.0)), cut(box((0, -.30, 0), (1, .22, 2), .01), .01), cut(ell((0, -.56, 0), (.27, .22, .86)), .02), k=.05, bands=[('white', [box((0, -.55, 0), (1, .035, 2), .001)])], share=.8); t.box((0, -.60, 0), (.24, .02, .60), .01, None, WOOD, DULL); t.rod((0, -.6, .12), (0, 1.35, .05), .026, c=WOOD, m=DULL)
    for P, k in (([(.0, -.30), (.0, 1.28), (-.78, -.26)], sail), ([(.12, -.30), (.10, 1.10), (.80, -.36)], '#FFC928' if sail == 'white' else 'white')):
        P = np.array(P); n = 7; V = np.array([[(.10 * math.sin(math.pi * v) * (1 - u * .8), *( (P[0] * (1 - v) + P[2] * v) * (1 - u) + P[1] * u)[::-1]) for v in np.linspace(0, 1, n)] for u in np.linspace(0, .97, n)]); g = nrm(np.cross(np.gradient(V, axis=0), np.gradient(V, axis=1)) + 1e-9)
        for q in S: t.add((V.reshape(-1, 3) + g.reshape(-1, 3) * q * .004, g.reshape(-1, 3) * q, quads(n, n)), c=k, m=DULL)
    t.plate([(0, 0), (.24, -.06), (0, -.14)], .004, (0, 1.36, .05), (0, -90, 0), .001, '#EE3E42', PAINT); return t
def balloon(a='#EE3E42', b='#FFC928', c='white'):
    """A hot-air balloon."""
    t = Racer('balloon'); n = 12; a_ = np.linspace(.02, math.pi - .42, 13); prof = [(.98 * math.sin(x) * (1 if x < 1.7 else 1 - .10 * (x - 1.7)), .34 + .98 * math.cos(x) * (1 if x < 1.57 else 1.12)) for x in a_]
    for i in range(n):
        q = np.linspace(i, i + 1, 4) * math.tau / n; bul = lambda u: 1 + .035 * math.sin((u - i * math.tau / n) * n / 2); V = np.array([[(r * bul(u) * math.sin(u), y, r * bul(u) * math.cos(u)) for u in q] for r, y in prof]); N = nrm(np.stack([V[..., 0], (V[..., 1] - .2) * .9, V[..., 2]], -1)); t.add((V.reshape(-1, 3), N.reshape(-1, 3), quads(13, 4)), c=(a, b, a, c)[i % 4], m=PAINT)
    [t.rod((q * .34, -.45, z * .34), (q * .14, -.74, z * .14), .010, c='#7E4526', m=DULL, n=5) for q in S for z in S]; t.box((0, -.87, 0), (.17, .13, .17), .03, None, '#C08350', DULL); t.box((0, -.745, 0), (.185, .022, .185), .015, None, '#7E4526', DULL); crowd(t, -.06, -.70, .02, 3, .07); crowd(t, .08, -.70, -.02, 6, .07); return t
def cone_(c='#FF7A1A'):
    t = Racer('cone'); t.box((0, -.94, 0), (.62, .06, .62), .05, None, c, DULL); t.rev([(-.9, .46), (.2, .26), (.85, .13), (.90, .10), (.90, .0001)], (0, 0, 0), UP, c, DULL, 18); t.rev([(-.25, .345), (.18, .268)], (0, 0, 0), UP, 'white', DULL, 18); return t
def gull():
    """A sea bird; its wings move by themselves."""
    t = Racer('gull'); t.add(m_ball((.13, .11, .34), 10), (0, 0, 0), None, 'white', DULL); t.add(m_ball((.10, .10, .11), 9), (0, .07, .32), None, 'white', DULL); t.add(m_ball((.03, .025, .08), 6), (0, .05, .44), None, '#FF9A2E', DULL); [t.add(m_ball((.014, .02, .014), 5), (q * .075, .10, .38), None, '#141828', DULL) for q in S]
    for q in S: V = [(q * .06, .03, .16), (q * .06, .03, -.14), (q * .50, .07, .12), (q * .50, .07, -.10), (q * .98, .03, -.04), (q * .94, .03, -.16)]; T_ = [(0, 1, 2), (1, 3, 2), (2, 3, 4), (3, 5, 4)]; [t.add((np.array(V, float) + (0, s * .012, 0), np.tile((0., s, 0), (6, 1)), np.array(T_)), c='white' if s < 0 else '#C9D3E6', m=DULL) for s in S]; t.add((np.array([(q * .74, .066, .04), (q * .72, .066, -.13), (q * .98, .046, -.04), (q * .94, .046, -.16)]), np.tile((0., 1, 0), (4, 1)), np.array([(0, 1, 2), (1, 3, 2)])), c='#2A304E', m=DULL)
    t.plate([(-.09, 0), (.09, 0), (.13, .18), (-.13, .18)], .012, (0, .0, -.28), (-90, 0, 0), .004, 'white', DULL); return t
def rockarch(w=1.02, h=1.02, d=.62, c='#C9A27A', dark='#A67F5C', top='#7CBF4A'):
    """A gate of rock over the road; w: half its opening (to be shown four times as large)."""
    t = Toy('arch'); r = np.random.RandomState(4); P = []
    for i in range(13):
        a = math.pi * i / 12; q = r.uniform(.30, .42) * (1.25 if i in (0, 1, 11, 12) else 1); P.append(ell(((w + .27) * math.cos(a), -1 + (h + .20) * math.sin(a), r.uniform(-.06, .06)), (q, q * r.uniform(.85, 1.1), d * r.uniform(.75, 1.05)), (r.uniform(-14, 14), r.uniform(-20, 20), r.uniform(-14, 14))))
    t.lump(c, *P, cut(ell((0, -1.02, 0), (w, h, d * 5)), .05), k=.10, rough=.012, freq=4, paint=[(dark, [box((0, y, 0), (4, .035, 4), .01, (4, 3, 5)) for y in (-.75, -.42, -.10, .16)], .06), (top, [ell((0, .42, 0), (w + .5, .30, d * 1.4))], .09)]); return t
def wheelhouse(c='#EE3E42'):
    """A big wheel at the end of the pier."""
    t = Racer('bigwheel'); [t.rod((q * .55, -1, z * .28), (0, .30, z * .16), .040, c='white', m=PAINT, n=8) for q in S for z in S]; t.rod((0, .30, -.22), (0, .30, .22), .07, c=c, m=PAINT)
    for z in S: t.ring((0, .30, z * .13), 1.02, .022, FRONT, 'white', PAINT, 48, 6); t.ring((0, .30, z * .13), .55, .014, FRONT, '#FFC928', PAINT, 32, 5); [t.rod((0, .30, z * .13), (1.02 * math.cos(a), .30 + 1.02 * math.sin(a), z * .13), .012, c='white', m=PAINT, n=5) for a in np.arange(12) * math.tau / 12]
    for i, a in enumerate(np.arange(12) * math.tau / 12): x, y = 1.02 * math.cos(a), .30 + 1.02 * math.sin(a); k = ('#EE3E42', '#FFC928', '#2EA0F2', '#62C746')[i % 4]; t.rod((x, y, -.14), (x, y, .14), .014, c='white', m=PAINT, n=5); t.box((x, y - .15, 0), (.085, .055, .09), .02, None, k, PAINT); t.add(m_ball((.12, .035, .12), 10), (x, y - .02, 0), None, 'white', PAINT); t.ball((x, y - .085, 0), .038, FACES[i], DULL, n=7)
    t.box((0, -.96, 0), (.75, .04, .42), .02, None, WOOD, DULL); return t
def stall(c='#FF9DC2'):
    """Ice cream."""
    t = Racer('stall'); t.box((0, -.55, 0), (.62, .34, .38), .05, None, 'white', PAINT); t.box((0, -.55, .02), (.625, .10, .385), .02, None, c, PAINT); [t.rev([(-.05, .20), (.05, .20), (.05, .04), (.07, .04), (.07, .0001)], (q * .66, -.80, .08), (q, 0, 0), DARK_, PAINT, 16) for q in S]; [t.rod((x, -.25, z), (x, .62, z), .022, c='white', m=PAINT) for x in (-.55, .55) for z in (-.30, .30)]
    for i in range(8): x0 = -.70 + .175 * i; t.box((x0 + .0875, .70, 0), (.0875, .025, .50), .01, None, c if i % 2 else 'white', PAINT); a = np.linspace(0, math.pi, 6); [t.plate([(x0 + .0875 + .0875 * math.cos(q), -.10 * math.sin(q)) for q in a], .008, (0, .69, s * .50), None, .003, c if i % 2 else 'white', PAINT) for s in S]
    t.rev([(-.42, .001), (.02, .17), (.05, .17), (.05, .0001)], (0, 1.18, 0), UP, '#E0A860', DULL, 16); [t.ball((x, y, 0), .155, k, DULL, n=14) for x, y, k in ((-.085, 1.30, '#FFD0DC'), (.085, 1.31, '#CDEFFF'), (0, 1.46, '#FFF3D9'))]; t.ball((0, 1.63, 0), .045, '#EE3E42', PAINT, n=9); return t
DARK_ = '#2B2F4A'
