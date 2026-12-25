from toykit import *
def sandcastle(lit=False):
    """Built by the crab: three towers, a gate, a flag. lit: candles behind the windows."""
    t = Toy('sandcastle'); w = dict(mat='light' if lit else 'clay', rough=0, solid=False); c = 'yellow' if lit else 'cocoa'
    def tower(x, z, r, y): return [cone((x, (y - 1) / 2, z), r * 1.16, r, (y + 1) / 2, .03, k=.05), cyl((x, y + .04, z), r * 1.14, .09, .03, k=.02)] + [cut(box((x + r * 1.12 * math.sin(a), y + .13, z + r * 1.12 * math.cos(a)), (r * .20, .08, r * .5), .02, (0, math.degrees(a), 0)), .02) for a in np.arange(6) * math.pi / 3 + .3]
    t.lump('sand', *tower(-.56, .02, .27, .10), *tower(.58, .0, .29, -.10), *tower(.02, -.22, .33, .52), box((0, -.62, .10), (.60, .36, .16), .05, k=.06), ell((0, -1.0, .1), (1.0, .16, .62), k=.12), k=.04, rough=.016, freq=7)
    t.lump(c, box((0, -.74, .27), (.13, .16, .05), .04), ell((0, -.58, .27), (.13, .13, .05)), k=.03, **w)
    for x, y, z in ((-.56, -.18, .30), (.58, -.34, .32), (.02, .24, .13)): t.lump(c, box((x, y - .03, z), (.055, .07, .04), .02), ell((x, y + .04, z), (.055, .06, .04)), k=.02, **w)
    t.bone('flag', (.02, .60, -.22)); t.lump('tan', cap((.02, .55, -.22), (.02, 1.06, -.22), .022), rough=0); t.lump('red', pil((.19, .95, -.22), [(-.16, .12), (.18, .0), (-.16, -.12)], .02, .03), rough=0, bone='flag')
    t.lump('coral', *[cap((-.27, -.52, .28), (-.27 + .10 * math.sin(a), -.52 + .10 * math.cos(a), .27), .04, .02) for a in np.arange(5) * 2 * math.pi / 5], k=.02, rough=0); return t
PROPS = dict(sandcastle=sandcastle, sandcastle_lit=lambda: sandcastle(True))
