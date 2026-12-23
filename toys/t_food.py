from toykit import *
from t_sea import leaf_pts
def leafy(s, w=.36): return [(x * s, y * s) for x, y in leaf_pts(w, 9, 0)]
def feet(t, c, x=.18, y=-.93, z=.12, top=-.70, r=.06):
    """Little legs for toys that are things."""
    t.lump(c, both(cap((x, top, 0), (x * 1.08, y + .05, z * .5), r)), both(ell((x * 1.1, y, z), (r * 1.7, r * 1.05, r * 2.4))), k=.05, rough=.003)
def arms(t, c, x, y, r=.055, up=.22, out=.26, z=.1):
    for s, b in ((1, 'armL'), (-1, 'armR')): t.bone(b, (s * x, y, z)); t.lump(c, tube(curve([(s * (x - .06), y, z, r), (s * (x + out * .6), y + up * .15, z + .08, r * .92), (s * (x + out), y + up, z + .12, r * 1.25)])), bone=b, rough=.003)
def happy(t, x, y, r=.085, m=-.16, c=None, w=.10): t.eye(x, y, r); t.smile(0, y + m, w, w * .4, .016); t.cheeks(x + r * 2.1, y - r * 1.5, r * .8, c or 'coral')
def sprinkle(t, spots, cols, r=.028, l=.05, bone='body'):
    for i, (x, y) in enumerate(spots):
        q, g = t.onto(x, y); a = i * 2.4; u = np.cross(g, (math.sin(a), math.cos(a), .3)); u /= np.linalg.norm(u) + 1e-9; t.lump(cols[i % len(cols)], cap(tuple(q - u * l), tuple(q + u * l), r), bone=bone, rough=0, solid=False)
def apple():
    t = Toy('apple'); H = t.bone('head', (0, -.8, 0)); t.lump('red', *[ell((.24 * math.sin(a), .02, .24 * math.cos(a)), (.50, .62, .50)) for a in np.arange(5) * 2 * math.pi / 5], cut(cone((0, .74, 0), .05, .30, .20, .04), .22), k=.16, bone=H, paint=[('coral', [ell((-.42, .30, .42), (.10, .17, .2), (0, 0, -16))], .06)])
    t.lump('cocoa', tube(curve([(0, .46, 0, .05), (.03, .68, 0, .045), (.10, .86, 0, .055)])), bone=H, rough=.002); t.bone('leaf', (.06, .70, 0), H); t.lump('green', pil((.36, .82, .02), leafy(.32, .42), .055, .10, (0, -14, -66)), k=0, bone='leaf', rough=.003); happy(t, .22, .08); feet(t, 'wine', .20, top=-.55); arms(t, 'red', .66, -.02); return t
def avocado():
    t = Toy('avocado'); H = t.bone('head', (0, -.8, 0)); S_ = [ell((0, -.22, 0), (.60, .58, .42)), ell((0, .36, 0), (.36, .46, .32))]; t.lump('forest', *S_, keep(half((0, 0, .14), (0, 0, 1)), .05), k=.30, bone=H, rough=.014); t.lump('lemon', *[ell(o, r) for o, r in (((0, -.22, 0), (.54, .52, .40)), ((0, .36, 0), (.31, .41, .30)))], keep(half((0, 0, .17), (0, 0, 1)), .03), k=.30, bone=H, paint=[('lime', [ell((0, -.22, 0), (.62, .60, .5)), cut(ell((0, -.20, 0), (.46, .44, .6)), .06), ], .05)])
    t.lump('brown', ell((0, -.30, .15), (.26, .27, .20)), bone=H, mat='gloss', rough=0); happy(t, .15, .34, .072, -.14, 'coral', .08); feet(t, 'forest', .18, top=-.62); arms(t, 'forest', .52, -.10); return t
def burger():
    t = Toy('burger'); H = t.bone('head', (0, -.05, 0)); t.lump('amber', ell((0, -.62, 0), (.74, .30, .66)), keep(half((0, -.55, 0), (0, 1, 0)), .08), k=.05, rough=.01); t.bone('meat', (0, -.5, 0)); t.lump('cocoa', cyl((0, -.40, 0), .74, .12, .09), bone='meat', rough=.022); t.lump('yellow', box((0, -.27, 0), (.60, .028, .60), .02, (0, 45, 0)), bone='meat', rough=.004)
    t.lump('red', cyl((0, -.19, 0), .70, .065, .05), bone='meat', rough=.005); t.lump('lime', cyl((0, -.09, 0), .76, .06, .045, ripple=(.055, 11)), bone='meat', rough=.01); t.lump('orange', ell((0, -.02, 0), (.78, .72, .70)), keep(half((0, -.02, 0), (0, -1, 0)), .10), k=.05, bone=H, rough=.006, paint=[('amber', [ell((0, -.02, 0), (.95, .10, .95))], .10)])
    for x, y in ((-.34, .52), (-.02, .62), (.32, .54), (.52, .36), (-.54, .36), (.14, .48), (-.18, .46)): q, g = t.onto(x, y); t.lump('cream', ell(tuple(q), (.035, .055, .03), (0, 0, x * 60)), bone=H, rough=0, solid=False)
    happy(t, .24, .24, .085, -.13); return t
def cake():
    t = Toy('cake'); t.lump('cream', cyl((0, -.90, 0), .86, .05, .04), rough=.003); t.lump('pink', cyl((0, -.48, 0), .70, .38, .07), rough=.006, paint=[('cream', [cyl((0, -.50, 0), .8, .05, .02)], .03)]); H = t.bone('head', (0, -.1, 0)); dr = [cap((.66 * math.sin(a), .02, .66 * math.cos(a)), (.67 * math.sin(a), -.10 - .10 * ((i * 7) % 3), .67 * math.cos(a)), .10, .085) for i, a in enumerate(np.arange(12) * math.pi / 6)]
    t.lump('white', cyl((0, .0, 0), .73, .12, .09), *dr, k=.07, rough=.004); t.lump('hot', *[ball((.52 * math.sin(a), .15, .52 * math.cos(a)), .095) for a in np.arange(9) * 2 * math.pi / 9], k=0, rough=.004); happy(t, .24, -.40, .085, -.14)
    for i, (x, c) in enumerate(((-.26, 'sky'), (0, 'yellow'), (.26, 'green'))): t.lump(c, cyl((x, .38, 0), .055, .26, .02), k=0, rough=0, paint=[('white', [box((x, .20 + .16 * j, 0), (.2, .025, .2), .01, (0, 0, 24)) for j in range(4)], .01)]); b = t.bone(f'flame{i}', (x, .66, 0)); t.lump('orange', ell((x, .76, 0), (.055, .085, .055)), cap((x, .78, 0), (x, .90, 0), .045, .006), k=.05, bone=b, mat='light', rough=0); t.lump('yellow', ell((x, .745, .03), (.03, .05, .035)), bone=b, mat='light', rough=0)
    return t
def cherries():
    t = Toy('cherries')
    for s, b, x, y in ((1, 'cherryL', .42, -.42), (-1, 'cherryR', -.42, -.50)): t.bone(b, (0, .72, 0)); t.lump('red', ell((x, y, 0), (.40, .39, .38)), cut(ball((x, y + .44, 0), .10), .12), k=.05, bone=b, rough=.004, paint=[('coral', [ell((x - .18, y + .16, .28), (.07, .09, .1), (0, 0, -30))], .04)]); t.lump('brown', tube(curve([(x, y + .34, 0, .035), (x * .62, y + .80, .02, .032), (0, .74, 0, .045)])), bone=b, rough=.002)
    t.lump('brown', ell((0, .76, 0), (.10, .06, .07)), rough=.002); t.bone('leaf', (0, .76, 0)); t.lump('green', pil((.40, .82, .02), leafy(.42, .40), .06, .12, (0, -10, -74)), k=0, bone='leaf', rough=.003)
    for s, b, x, y in ((1, 'cherryL', .42, -.42), (-1, 'cherryR', -.42, -.50)):
        for d in (-.13, .13): q, g = t.onto(x + d, y + .04); t.lump('bead', ell(tuple(q), (.052, .068, .03)), bone=b, mat='gloss', rough=0, solid=False); t.lump('white', ball((q[0] - .016, q[1] + .03, q[2] + .024), .019), bone=b, mat='light', rough=0, solid=False)
        t.line([(x - .055, y - .06), (x, y - .085), (x + .055, y - .06)], .013, bone=b)
    return t
def cupcake():
    t = Toy('cupcake'); t.lump('sky', cone((0, -.62, 0), .44, .62, .36, .03, ripple=(.028, 18)), rough=.002, paint=[('blue', [cone((0, -.62, 0), .40, .58, .5, .02)], .02)]); H = t.bone('head', (0, -.3, 0)); t.lump('pink', tor((0, -.18, 0), .44, .24), tor((0, .10, 0), .30, .21), tor((0, .34, 0), .16, .17), cone((.0, .56, 0), .15, .02, .14, .02), ell((0, 0, 0), (.42, .4, .42)), k=.09, bone=H, rough=.006)
    t.bone('cherry', (0, .62, 0), H); t.lump('red', ball((0, .74, 0), .15), bone='cherry', mat='gloss', rough=0); t.lump('leaf', tube(curve([(0, .84, 0, .02), (.05, .95, 0, .018), (.15, .99, 0, .022)])), bone='cherry', rough=0); happy(t, .20, -.10, .08, -.12); sprinkle(t, [(-.46, .02), (.44, .06), (-.30, .28), (.26, .30), (-.05, .36), (.12, .52), (-.14, .50), (.56, -.16), (-.58, -.18), (0, .22)], ['yellow', 'sky', 'green', 'white', 'violet'], bone=H); return t
def donut():
    t = Toy('donut'); H = t.bone('head', (0, -.8, 0)); R = (90, 0, 0); t.lump('amber', tor((0, 0, 0), .52, .34, R), bone=H, rough=.01); t.lump('pink', tor((0, 0, .07), .52, .335, R), *[cap((.70 * math.sin(a), .70 * math.cos(a), .20), ((.80 + .05 * (i % 3)) * math.sin(a), (.80 + .05 * (i % 3)) * math.cos(a), .10), .14, .10) for i, a in enumerate(np.arange(11) * 2 * math.pi / 11)], keep(half((0, 0, .03), (0, 0, -1)), .08), k=.06, bone=H, rough=.004)
    t.eye(.20, -.42, .078); t.smile(0, -.60, .09, .035, .015, sing=.085); t.cheeks(.38, -.50, .065); sprinkle(t, [(-.52, .22), (-.34, .48), (-.02, .56), (.32, .50), (.54, .22), (.62, -.10), (-.62, -.10), (-.16, .40), (.16, .66), (.44, .36), (-.48, .0), (.46, .02)], ['yellow', 'sky', 'white', 'green', 'red', 'violet'], bone=H); feet(t, 'amber', .20, top=-.72); return t
def icecream():
    t = Toy('icecream'); t.lump('amber', cone((0, -.52, 0), .05, .40, .47, .04), rough=.003, paint=[('tan', [box((0, -.5, 0), (.012, .8, 1), .005, (0, 0, a)) for a in (-32, 32)] + [box((x, -.5, 0), (.012, .8, 1), .005, (0, 0, a)) for a in (-32, 32) for x in (-.26, .26, -.52, .52)], .02)]); H = t.bone('head', (0, -.1, 0)); t.lump('pink', ell((0, .20, 0), (.50, .46, .48)), *[ball((.44 * math.sin(a), -.06, .42 * math.cos(a)), .14) for a in np.arange(9) * 2 * math.pi / 9], k=.10, bone=H, rough=.012)
    t.lump('cream', ell((0, .56, 0), (.38, .28, .36)), *[cap((.30 * math.sin(a), .52, .30 * math.cos(a)), (.38 * math.sin(a), .34 - .06 * (i % 2), .38 * math.cos(a)), .09, .07) for i, a in enumerate(np.arange(7) * 2 * math.pi / 7)], k=.08, bone=H, rough=.004); t.lump('red', ball((0, .90, 0), .12), bone=H, mat='gloss', rough=0); t.lump('dune', cyl((.30, .86, -.05), .055, .28, .02, (0, 0, -24)), bone=H, rough=.002, paint=[('cocoa', [box((.30, .86, -.05), (.1, .018, .2), .01, (0, 0, 20)), box((.36, 1.0, -.05), (.1, .018, .2), .01, (0, 0, 20))], .01)]); happy(t, .19, .16, .08, -.13); return t
def mushroom():
    t = Toy('mushroom'); t.lump('cream', ell((0, -.56, 0), (.36, .44, .34)), ell((0, -.86, 0), (.34, .14, .32)), k=.1, rough=.006); H = t.bone('head', (0, -.1, 0)); t.lump('red', ell((0, .06, 0), (.82, .72, .78)), keep(half((0, .02, 0), (0, -1, 0)), .16), k=.05, bone=H, rough=.006); t.lump('sand', ell((0, .05, 0), (.62, .12, .60)), bone=H, rough=.003)
    for x, y, r in ((0, .60, .17), (-.42, .42, .13), (.44, .40, .14), (-.62, .16, .085), (.66, .15, .08), (.02, .24, .12)): t.dot(x, y, r, 'white', H, flat=.30)
    t.eye(.15, -.38, .072, bone='body'); t.smile(0, -.53, .075, .03, .014, 'body', sing=.075); t.cheeks(.25, -.48, .055, 'coral', 'body'); return t
def pineapple():
    t = Toy('pineapple'); H = t.bone('head', (0, -.9, 0)); g = [(a, y) for j, y in enumerate(np.linspace(-.84, .20, 7)) for a in (np.arange(11) + .5 * (j % 2)) * 2 * math.pi / 11]; prof = lambda y: .56 * math.sqrt(max(0, 1 - ((y + .32) / .72) ** 2)); t.lump('gold', ell((0, -.32, 0), (.53, .69, .53)), k=.06, bone=H, rough=.003); t.lump('yellow', *[ell((prof(y) * .97 * math.sin(a), y, prof(y) * .97 * math.cos(a)), (.115, .085, .07), (0, math.degrees(a), 0)) for a, y in g], k=.02, bone=H, rough=.002)
    for i in range(14): a = i * 2.4; q = .10 + .012 * i; l = .62 - .025 * i; b = t.bone('leaf', (0, .34, 0), H); t.lump('green' if i % 2 else 'leaf', tube(curve([(q * .5 * math.sin(a), .30, q * .5 * math.cos(a), .075), (q * 1.4 * math.sin(a), .30 + l * .55, q * 1.4 * math.cos(a), .07), ((q * 2.3 + .02 * i) * math.sin(a), .30 + l, (q * 2.3 + .02 * i) * math.cos(a), .012)], 6)), bone=b, rough=0)
    t.lump('yellow', ell((0, -.24, .42), (.36, .25, .16)), bone=H, rough=.002); happy(t, .17, -.18, .078, -.12, None, .085); feet(t, 'gold', .18, top=-.85); return t
def strawberry():
    t = Toy('strawberry'); H = t.bone('head', (0, -.9, 0)); t.lump('red', ell((0, .06, 0), (.62, .54, .56)), cap((0, -.05, 0), (0, -.64, 0), .50, .17), k=.24, bone=H, rough=.004); t.lump('green', *[ell((.30 * math.sin(a), .56, .30 * math.cos(a)), (.13, .055, .28), (18, math.degrees(a), 0)) for a in np.arange(6) * math.pi / 3], tube([(0, .56, 0, .05), (.03, .80, 0, .045)]), k=.07, bone=H, rough=.003)
    for x, y in ((-.34, .34), (.34, .34), (0, .38), (-.52, .10), (.52, .10), (-.30, -.42), (.30, -.42), (0, -.52), (-.44, -.18), (.44, -.18), (-.14, -.66), (.14, -.66)): t.dot(x, y, .030, 'lemon', H, tall=1.5, flat=.5)
    happy(t, .21, .08, .085, -.17); feet(t, 'wine', .15, top=-.62); arms(t, 'red', .56, -.06); return t
def watermelon():
    t = Toy('watermelon'); H = t.bone('head', (0, -.8, 0)); c = (0, .52, 0); sl = lambda R, z: [cyl(c, R, z, .05, (90, 0, 0)), keep(half((0, .44, 0), (0, 1, 0)), .05)]; t.lump('leaf', *sl(1.12, .30), k=.04, bone=H, rough=.006, paint=[('green', [box((.62 * math.sin(a), .52 - .8 * math.cos(a), 0), (.05, .5, .5), .03, (0, 0, math.degrees(a))) for a in np.radians((-66, -40, -14, 14, 40, 66))], .04)]); t.lump('cream', *sl(1.03, .315), k=.04, bone=H, rough=.002); t.lump('red', *sl(.95, .335), k=.04, bone=H, rough=.005)
    for x, y in ((-.62, .22), (.62, .22), (-.44, -.02), (.44, -.02), (0, .30), (-.22, -.24), (.22, -.24)): t.dot(x, y, .034, 'bead', H, 'gloss', tall=1.5, flat=.5)
    happy(t, .22, .10, .085, -.15); feet(t, 'leaf', .20, top=-.60); return t
TOYS = dict(apple=apple, avocado=avocado, burger=burger, cake=cake, cherries=cherries, cupcake=cupcake, donut=donut, icecream=icecream, mushroom=mushroom, pineapple=pineapple, strawberry=strawberry, watermelon=watermelon)
