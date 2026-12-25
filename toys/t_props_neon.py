from toykit import *
def toaster():
    t = Toy('toaster'); t.lump('#FF7FB6', box((0, -.42, 0), (.82, .50, .46), .22), rough=0, mat='gloss'); t.lump('#5B2A56', box((0, .06, .15), (.56, .05, .075), .03), box((0, .06, -.15), (.56, .05, .075), .03), k=0, rough=0); t.lump('pale', cyl((.84, -.42, 0), .11, .05, .02, (0, 0, 90)), box((-.86, -.30, 0), (.06, .05, .13), .03), *[cap((x, -.94, z), (x, -.99, z), .09) for x in (.55, -.55) for z in (.28, -.28)], k=.01, rough=0, mat='metal')
    b = t.bone('toast', (0, 0, 0)); [t.lump('#E9A95A', box((0, -.12, z), (.40, .30, .055), .05), ell((-.20, .17, z), (.24, .17, .06)), ell((.20, .17, z), (.24, .17, .06)), k=.04, bone=b, rough=.012, paint=[('#FFE3B0', [ell((0, .0, z), (.36, .33, .2))], .04)]) for z in (.15, -.15)]; return t
def plugbox():
    t = Toy('plugbox'); t.lump('#4B3A9E', box((0, -.36, 0), (.62, .62, .50), .12), rough=.004); t.lump('#FFD23A', box((0, -.42, .50), (.40, .34, .025), .05), rough=0); t.lump('#2A1B5E', ext((0, -.42, .54), [(-.02, .26), (.16, .26), (.05, .04), (.17, .04), (-.09, -.28), (-.01, -.03), (-.14, -.03)], .012, .01), rough=0); t.lump('#EDE6FF', cyl((0, .27, 0), .36, .05, .03), rough=0); return t
def plug():
    t = Toy('plug'); t.lump('#FF8A2B', cyl((0, .10, 0), .34, .26, .08), cone((0, .52, 0), .24, .12, .16, .04), k=.05, rough=0, mat='gloss'); t.lump('pale', *[cap((s * .14, -.16, 0), (s * .14, -.46, 0), .055) for s in (1, -1)], k=0, rough=0, mat='metal'); return t
PROPS = dict(toaster=toaster, plugbox=plugbox, plug=plug)
