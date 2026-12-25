from toykit import *
def sit(t, c, belly='white', paw=None, tail=None, arms=False, w=1.0):
    """The little sitting body most animals share."""
    P = [(belly, [ell((0, -.46, .30), (.20 * w, .29, .20))], .04)] + ([(paw, both(ball((.17, -1.0, .25), .16)), .04)] if paw else [])
    t.lump(c, ell((0, -.56, 0), (.33 * w, .40, .29)), both(cap((.17, -.60, .16), (.17, -.90, .22), .125, .115)), both(ell((.27 * w, -.80, .04), (.19, .22, .25))), k=.09, paint=P)
    if tail: t.lump(tail, ball((0, -.74, -.32), .15), k=0, bone=t.bone('tail', (0, -.74, -.24)), rough=.012)
def stand(t, c, belly='white', foot=None, w=1.0):
    """Upright body with arms (bones armL, armR) and two feet."""
    t.lump(c, ell((0, -.50, 0), (.36 * w, .40, .30)), k=.1, paint=[(belly, [ell((0, -.50, .30), (.23 * w, .27, .20))], .03)]); t.lump(foot or c, both(ell((.18, -.90, .10), (.15, .11, .21))), k=.05)
    for s, b in ((1, 'armL'), (-1, 'armR')): t.bone(b, (s * .28 * w, -.32, .02)); t.lump(c, cap((s * .27 * w, -.33, .02), (s * .50 * w, -.58, .12), .10, .105), bone=b)
def nose(t, y, z, r=(.075, .055, .05), c='bead', x=0): t.lump(c, ell((x, y, z), r), bone='head', mat='gloss', rough=0)
def dogface():
    t = Toy('dogface'); H = t.bone('head', (0, -.18, 0)); t.lump('cream', ell((0, .30, 0), (.56, .52, .48)), ell((0, .08, .32), (.27, .20, .26)), k=.16, bone=H, paint=[('tan', [ell((.30, .46, .34), (.24, .27, .3))], .04)])
    for s, b, c in ((1, 'earL', 'brown'), (-1, 'earR', 'brown')): t.bone(b, (s * .44, .62, 0), H); t.lump(c, tube(curve([(s * .40, .66, 0, .12), (s * .64, .56, .02, .15), (s * .70, .24, .06, .17), (s * .66, .02, .08, .12)])), bone=b)
    nose(t, .20, .575, (.10, .07, .06)); t.eye(.23, .40, .088); t.line([(0, .13), (0, .06)], .013); t.smile(0, .035, .10, .035, .015); t.cheeks(.40, .16, .065); sit(t, 'cream', 'white', 'tan'); t.bone('tail', (0, -.80, -.26)); t.lump('tan', tube(curve([(0, -.80, -.24, .08), (.10, -.66, -.44, .075), (.14, -.44, -.48, .05)])), bone='tail'); t.lump('red', tor((0, -.17, .02), .25, .055, (6, 0, 0)), rough=.003); t.lump('gold', ball((0, -.27, .27), .07), mat='metal', rough=0); return t
def koala():
    t = Toy('koala'); H = t.bone('head', (0, -.18, 0)); t.lump('steel', ell((0, .26, 0), (.56, .48, .46)), k=.14, bone=H)
    for s, b in ((1, 'earL'), (-1, 'earR')): t.bone(b, (s * .44, .54, 0), H); t.lump('steel', ell((s * .58, .60, -.02), (.25, .26, .13), (0, 0, s * -20)), bone=b, rough=.014, paint=[('pink', [ell((s * .58, .59, .12), (.15, .16, .12))], .04)])
    t.lump('ink', ell((0, .24, .46), (.105, .17, .085)), bone=H, mat='gloss', rough=0); t.eye(.27, .30, .08); t.smile(0, .0, .075, .03, .014); t.cheeks(.40, .10, .07, 'pink'); sit(t, 'steel', 'pale', 'slate', 'pale'); return t
def panda():
    t = Toy('panda'); H = t.bone('head', (0, -.18, 0)); t.lump('white', ell((0, .28, 0), (.62, .52, .48)), k=.14, bone=H, paint=[('ink', both(ell((.26, .30, .42), (.155, .19, .2), (0, 0, 34))), .04)]); t.lump('ink', both(ell((.47, .72, -.02), (.20, .20, .13))), bone=H)
    t.eye(.245, .325, .078); nose(t, .16, .475, (.075, .052, .05)); t.smile(0, .055, .08, .03, .014); t.cheeks(.44, .10, .07, 'pink'); stand(t, 'white', 'white', 'ink'); t.lumps[-2]['ops']['k'] = .1
    for l in t.lumps[-2:]: l['color'] = 'ink'
    return t
def rabbit():
    t = Toy('rabbit'); H = t.bone('head', (0, -.18, 0)); t.lump('white', ell((0, .18, 0), (.52, .45, .44)), both(ell((.24, .05, .22), (.24, .19, .22))), k=.14, bone=H)
    for s, b in ((1, 'earL'), (-1, 'earR')): t.bone(b, (s * .20, .54, 0), H); t.lump('white', ell((s * .27, .80, -.02), (.135, .36, .10), (0, 0, s * -8)), bone=b, paint=[('pink', [ell((s * .27, .80, .10), (.075, .26, .10), (0, 0, s * -8))], .03)])
    t.eye(.23, .24, .085); nose(t, .13, .455, (.05, .036, .035), 'hot'); t.smile(0, .02, .075, .035, .014); t.lump('white', box((0, -.045, .45), (.05, .045, .02), .012), bone=H, rough=0, mat='gloss'); t.cheeks(.37, .06, .07, 'pink'); sit(t, 'white', 'blush', None, 'white'); return t
def lion():
    t = Toy('lion'); H = t.bone('head', (0, -.18, 0)); t.bone('mane', (0, .26, 0), H); t.lump('brown', *[ell((.55 * math.sin(a), .27 + .52 * math.cos(a), -.06), (.20, .23, .24), (0, 0, -math.degrees(a))) for a in np.arange(12) * math.pi / 6], ell((0, .28, -.14), (.60, .56, .34)), k=.10, bone='mane', rough=.014)
    t.lump('yellow', ell((0, .24, .12), (.45, .41, .38)), k=.1, bone=H); t.lump('yellow', both(ball((.36, .60, .16), .12)), bone=H, paint=[('coral', both(ball((.36, .60, .28), .09)), .03)]); t.lump('cream', both(ell((.085, .10, .47), (.115, .09, .085))), k=.04, bone=H, rough=.003); nose(t, .19, .53, (.075, .05, .045)); t.eye(.20, .32, .08); t.mouth(0, .06, .08, .085); t.cheeks(.33, .13, .06); sit(t, 'yellow', 'cream', 'amber'); t.bone('tail', (.2, -.84, -.2)); t.lump('yellow', tube(curve([(.12, -.86, -.18, .06), (.52, -.86, -.26, .055), (.72, -.60, -.24, .05)])), bone='tail'); t.lump('brown', ell((.74, -.46, -.24), (.12, .17, .12), (0, 0, -10)), bone='tail', rough=.012); return t
def frog():
    t = Toy('frog'); H = t.bone('head', (0, -.30, 0)); t.lump('green', ell((0, .10, 0), (.66, .44, .48)), both(ball((.36, .46, .10), .24)), k=.14, bone=H, paint=[('lime', [ell((0, -.18, .34), (.60, .22, .34))], .06)])
    for s, b in ((1, 'eyeL'), (-1, 'eyeR')): t.bone(b, (s * .37, .50, .28), H); t.lump('white', ell((s * .37, .50, .25), (.165, .165, .11)), bone=b, mat='gloss', rough=0); t.lump('bead', ell((s * .355, .50, .335), (.085, .105, .045)), bone=b, mat='gloss', rough=0, solid=False); t.lump('white', ball((s * .355 - .03, .545, .372), .03), bone=b, mat='light', rough=0, solid=False)
    t.smile(0, -.02, .30, .085, .018, sing=.15); t.cheeks(.50, .06, .075, 'coral'); t.lump('green', ell((0, -.56, -.02), (.40, .38, .32)), both(ell((.42, -.72, .0), (.20, .25, .30), (0, 0, 14))), k=.08, paint=[('lime', [ell((0, -.54, .30), (.26, .28, .2))], .04)])
    t.lump('green', both(cap((.24, -.52, .20), (.27, -.86, .30), .085, .08)), both(*[cap((.27, -.93, .32), (.27 + .11 * d, -.95, .47 - .03 * abs(d)), .055, .06) for d in (-1, 0, 1)]), both(ell((.52, -.93, .14), (.20, .07, .24), (0, 24, 0))), k=.04); return t
def owl():
    t = Toy('owl'); t.lump('brown', ell((0, -.14, 0), (.60, .80, .50)), both(cone((.36, .62, .0), .17, .03, .18, .03, (0, 0, -22), k=.12)), k=.1, paint=[('sand', [ell((0, -.40, .42), (.40, .46, .30))], .04)]); H = t.bone('head', (0, .1, 0))
    t.lump('white', both(ell((.225, .25, .44), (.235, .245, .09), (0, 22, 0))), k=0, bone='body', rough=.002); t.lump('amber', both(tor((.225, .25, .47), .225, .035, (84, 22, 0))), k=0, rough=0); t.eye(.215, .25, .115, 1.05, face=.7); t.lump('orange', cone((0, .10, .56), .075, .015, .10, .02, (150, 0, 0)), rough=0, bone=t.bone('jaw', (0, .14, .5)))
    for i, y in enumerate((-.26, -.42, -.58)): t.lump('tan', *[ell((x, y, t.onto(x, y)[0][2]), (.055, .045, .025)) for x in ((-.14, 0, .14), (-.22, -.075, .075, .22), (-.14, 0, .14))[i]], k=0, rough=0)
    for s, b in ((1, 'wingL'), (-1, 'wingR')): t.bone(b, (s * .50, .10, -.02)); t.lump('cocoa', ell((s * .60, -.24, -.02), (.12, .42, .28), (0, 0, s * 10)), bone=b)
    t.lump('orange', both(*[cap((.20, -.93, .16), (.20 + .09 * d, -.94, .36), .05, .05) for d in (-1, 0, 1)]), k=.03, rough=0); return t
def teddy():
    t = Toy('teddy'); H = t.bone('head', (0, -.14, 0)); t.lump('brown', ell((0, .30, 0), (.50, .45, .42)), k=.1, bone=H, rough=.012); t.lump('brown', both(ell((.38, .66, 0), (.18, .18, .12))), bone=H, rough=.012, paint=[('sand', both(ell((.38, .66, .10), (.10, .10, .10))), .03)]); t.lump('sand', ell((0, .15, .36), (.21, .16, .14)), bone=H, rough=.01); nose(t, .215, .49, (.075, .052, .045)); t.eye(.19, .36, .066, 1.1); t.smile(0, .10, .07, .03, .013, sing=.08); t.cheeks(.33, .18, .06)
    stand(t, 'brown', 'sand', 'brown', 1.05); t.lump('sand', both(ell((.18, -.90, .29), (.09, .075, .04))), k=0, rough=.004); t.lump('hot', both(ell((.15, -.13, .30), (.15, .095, .07), (0, 0, 16))), ball((0, -.13, .33), .065), k=.02, rough=.004); return t
def unicorn():
    t = Toy('unicorn'); H = t.bone('head', (0, -.16, 0)); t.lump('white', ell((0, .30, -.02), (.48, .46, .44)), ell((0, .06, .32), (.30, .22, .26)), both(cone((.32, .74, -.02), .11, .02, .14, .02, (0, 0, -16), k=.05)), k=.16, bone=H, paint=[('blush', [ell((0, .02, .50), (.34, .19, .22))], .06)])
    t.lump('gold', *[tor((0, .74 + .085 * i, .20 + .03 * i), .085 - .015 * i, .055 - .007 * i, (18, 0, 0)) for i in range(5)], cone((0, .92, .26), .09, .015, .24, .015, (18, 0, 0)), k=.02, bone=H, mat='metal', rough=0); t.eye(.25, .34, .092); t.line([(.09, .10), (.10, .07)], .018, 'plum'); t.line([(-.09, .10), (-.10, .07)], .018, 'plum'); t.smile(0, -.06, .09, .035, .014); t.cheeks(.40, .15, .065, 'pink')
    t.bone('mane', (0, .5, -.2), H); [t.lump(c, tube(curve([(x0, .74, .10, .10), (x0 * .5 + s * .26, .62 - .1 * i, -.18, .13), (s * (.42 + .05 * i), .22 - .22 * i, -.22, .13), (s * (.50 + .05 * i), -.02 - .26 * i, -.16, .06)])), k=.04, bone='mane') for i, (c, x0, s) in enumerate((('hot', 0, 1), ('violet', -.02, 1), ('sky', -.04, 1)))]; t.lump('pink', ell((-.04, .72, .20), (.22, .13, .14), (0, 0, 20)), bone='mane')
    sit(t, 'white', 'white', 'violet'); t.bone('tail', (0, -.78, -.26)); [t.lump(c, tube(curve([(0, -.80, -.24, .08), (.30 + .06 * i, -.72 + .1 * i, -.40, .12), (.56 + .04 * i, -.50 + .14 * i, -.36, .10), (.62, -.24 + .1 * i, -.30, .03)])), bone='tail') for i, c in enumerate(('hot', 'violet', 'sky'))]; return t
def octopus():
    t = Toy('octopus'); H = t.bone('head', (0, -.4, 0)); t.lump('violet', ell((0, .24, 0), (.62, .60, .54)), ell((0, -.30, 0), (.42, .30, .38)), k=.2, bone=H, paint=[('lilac', [ell((-.30, .62, .30), (.14, .10, .2)), ball((.34, .60, .30), .07), ball((.18, .74, .24), .05)], .04)]); t.eye(.24, .16, .095); t.smile(0, -.06, .09, .04, .016); t.cheeks(.42, -.02, .075, 'pink')
    for i in range(8): a = i * math.pi / 4 + math.pi / 8; c, s = math.cos(a), math.sin(a); b = t.bone(f'arm{i}', (.26 * s, -.44, .26 * c)); t.lump('violet', tube(curve([(.26 * s, -.44, .26 * c, .16), (.52 * s, -.78, .50 * c, .13), (.76 * s, -.90, .72 * c, .095), (.92 * s, -.74, .86 * c, .055)])), k=.05, bone=b, paint=[('lilac', [ell((.70 * s, -1.0, .66 * c), (.3, .09, .3))], .04)])
    return t
TOYS = dict(dogface=dogface, koala=koala, panda=panda, rabbit=rabbit, lion=lion, frog=frog, owl=owl, teddy=teddy, unicorn=unicorn, octopus=octopus)
