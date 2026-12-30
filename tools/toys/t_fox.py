from toykit import *
def arrow_tip(w=.34, h=.40, neck=.13, tail=.20):
    """The head of an arrow (points up): the sign of the game, and the tip of the fox's tail."""
    return [(0, h), (w * .55, h * .34), (w, -.05), (w * .86, -.13), (neck, -.09), (neck, -tail), (-neck, -tail), (-neck, -.09), (-w * .86, -.13), (-w, -.05), (-w * .55, h * .34)]
def fox():
    """Fletch, the hero of the game: sly, brave, with an arrow for the tip of his tail and a scarf in the gold of the arrows."""
    t = Toy('fox'); H = t.bone('head', (0, -.20, 0))
    snow = [ell((.40, .03, .30), (.36, .24, .40), (0, 0, 24)), ell((-.40, .03, .30), (.36, .24, .40), (0, 0, -24)), ell((0, .0, .52), (.27, .15, .34))]
    t.lump('orange', ell((0, .30, 0), (.64, .50, .49)), both(ell((.44, .12, .06), (.31, .23, .29), (0, 0, 22))), both(cone((.70, .02, .02), .12, .015, .13, .015, (0, 0, -112), k=.07)), ell((0, .10, .37), (.23, .165, .27)), both(cone((.42, .76, -.03), .27, .045, .29, .045, (-6, 0, -17), k=.09)), k=.15, bone=H, paint=[('white', snow, .05), ('cocoa', both(ball((.54, 1.10, -.03), .20)), .05)])
    t.lump('cocoa', both(cone((.42, .76, .115), .135, .02, .19, .02, (-14, 0, -17))), k=0, bone=H, rough=.003, solid=False)
    t.lump('orange', *[tube(curve([(x * .3, .72, .22, .05), (x, .86, .20, .045), (x * 1.6 + .03, .94, .12, .012)])) for x in (-.07, .03, .12)], k=.05, bone=H, rough=.002)
    t.lump('bead', ell((0, .175, .645), (.098, .072, .066)), bone=H, mat='gloss', rough=0)
    t.eye(.262, .36, .090, 1.26, lid=.13, mood=-9); t.brow(.285, .57, .08, -9, .022, 'cocoa', .4); t.cheeks(.46, .13, .075)
    t.line([(0, .105), (0, .05)], .014); t.mouth(0, .045, .10, .095); t.bone('smile', (0, .05, .6), H); t.line([(-.10, .062), (-.06, .028), (0, .046)], .016, bone='smile'); t.line([(0, .046), (.07, .018), (.14, .044), (.175, .095)], .016, bone='smile')
    t.lump('orange', ell((0, -.54, -.01), (.35, .40, .30)), both(cap((.15, -.55, .17), (.155, -.88, .27), .115, .105)), both(ell((.29, -.80, .02), (.20, .21, .25))), k=.08, paint=[('white', [ell((0, -.46, .30), (.21, .30, .20))], .04), ('cocoa', both(ball((.16, -1.0, .30), .185)), .04)])
    t.lump('yellow', tor((0, -.17, .02), .275, .088, (7, 0, 0)), rough=.009, k=.03); t.bone('scarf', (-.17, -.20, .27)); t.lump('yellow', ext((-.27, -.36, .335), [(-.075, .19), (.075, .19), (.115, -.19), (.058, -.135), (0, -.20), (-.058, -.135), (-.115, -.19)], .032, .03, (-16, -14, -22)), bone='scarf', rough=.006, paint=[('orange', [box((-.29, -.40, .33), (.3, .022, .3), .005, (0, 0, -22)), box((-.31, -.46, .33), (.3, .022, .3), .005, (0, 0, -22))], .012)]); t.lump('yellow', ball((-.17, -.18, .285), .082), rough=.006)
    t.bone('tail', (.18, -.80, -.24)); t.lump('orange', tube(curve([(.12, -.84, -.20, .10), (.54, -.84, -.26, .175), (.90, -.58, -.22, .195), (1.0, -.26, -.16, .155), (.99, -.04, -.14, .105)]), .05), bone='tail', paint=[('white', [ball((.99, .0, -.14), .19)], .04)])
    t.lump('white', pil((.985, .16, -.12), arrow_tip(.33, .40, .10, .16), .075, .12, (0, -14, -4)), k=.05, bone='tail', rough=.005)
    return t
TOYS = {'fox': fox}
