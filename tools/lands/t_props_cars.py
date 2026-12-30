"""The garage of the race on the island (5.0): racing cars of clay, all invented here. A car looks at the player (+z), stands on y = -1 and is open
on top: the driver, any of the toys, sits down in the middle. His feet are at SEATS[name] = (height, way back) over the ground, in the units of the car."""
from toykit import *
SEATS = {}
def seat(name, y=.25, z=0): SEATS[name] = (y, z)
DIGIT = {1: [[(-.17, .22), (.04, .42), (.04, -.42)]], 3: [[(-.24, .32), (0, .42), (.22, .30), (.20, .10), (-.02, .02), (.24, -.12), (.22, -.32), (0, -.42), (-.25, -.32)]], 5: [[(.24, .40), (-.18, .40), (-.20, .05), (.06, .10), (.24, -.08), (.20, -.32), (-.02, -.42), (-.24, -.32)]],
  7: [[(-.25, .40), (.26, .40), (-.06, -.42)]], 8: [[(0, .03), (-.20, .20), (-.12, .40), (.12, .40), (.20, .20), (0, .03), (-.24, -.18), (-.14, -.41), (.14, -.41), (.24, -.18), (0, .03)]]}
def number(t, n, p, s=.3, tilt=0, side=0, c='ink', disc='white', r=.034):
    """A start number on a white disc: on top of the nose (read from the front; tilt: degrees by which the nose falls), or on the flank (side = 1, -1)."""
    R = rotm((0, 90 * side, 0)) if side else rotm((-90 + tilt, 0, 0)); at = lambda x, y, z: tuple(np.array(p) + R @ np.array((x * s, y * s, z)))
    if disc: t.lump(disc, cyl(p, s * .66, .028, .02, R @ rotm((90, 0, 0))), rough=0, solid=False, k=.01)
    for L_ in DIGIT[n]: t.lump(c, *[cap(at(*a, .03), at(*b, .03), r) for a, b in zip(L_, L_[1:])], k=.02, rough=0, solid=False)
def wheels(t, *W, tyre='ink', rim='gold', ring=None, spokes=0, knobs=0, hub='white', mat='clay'):
    """W: (x of the middle, z, radius, half width). On both sides."""
    for x, z, r, w in W:
        for s in (1, -1):
            y = -1 + r; T = [cyl((s * x, y, z), r - (.028 if knobs else 0), w, .07, (0, 0, 90))]
            if knobs: T += [box((s * x + s * w * .3 * (1 if i % 2 else -1), y + (r - .040) * math.sin(i * math.tau / knobs), z + (r - .040) * math.cos(i * math.tau / knobs)), (w * .62, .032, .040), .016, (-math.degrees(i * math.tau / knobs), 0, 0)) for i in range(knobs)]
            t.lump(tyre, *T, k=.02, rough=.002); o = s * (x + w * .80)
            t.lump(rim, cyl((o, y, z), r * .56, w * .34, .03, (0, 0, 90)), rough=0, mat=mat)
            if ring: t.lump(ring, tor((s * (x + w * .93), y, z), r * .76, .026, (0, 0, 90)), rough=0, solid=False)
            if spokes: t.lump('ink', *[cap((s * (x + w * 1.16), y + r * .16 * math.sin(a), z + r * .16 * math.cos(a)), (s * (x + w * 1.16), y + r * .44 * math.sin(a), z + r * .44 * math.cos(a)), .022) for a in [i * math.tau / spokes + .3 for i in range(spokes)]], k=.01, rough=0, solid=False)
            t.lump(hub, ell((s * (x + w * 1.14), y, z), (.035, r * .17, r * .17)), rough=0, solid=False)
def hole(top, z, rx=.40, rz=.42, deep=.20): return cut(ell((0, top, z), (rx, deep, rz)), .03)
def inside(t, top, z, rx=.40, rz=.42, deep=.20, c='ink'): t.lump(c, ell((0, top - deep + .015, z), (rx * .93, .035, rz * .93)), rough=0, solid=False)
def lamps(t, *P, c='lemon', r=(.085, .075, .04)): t.lump(c, *[ell(p, r) for p in P], mat='light', rough=0, solid=False)
def pipes(t, *P, r=.075, l=.12): t.lump('steel', *[cyl(p, r, l, .025, (90, 0, 0)) for p in P], mat='metal', rough=0); t.lump('ink', *[cyl((p[0], p[1], p[2] - l * .82), r * .66, l * .25, .01, (90, 0, 0)) for p in P], rough=0, solid=False)

def formula():
    """Open wheels, a needle of a nose, wings in front and behind, an air box over the engine."""
    t = Toy('formula'); seat('formula', .25, .02); c, d = 'royal', 'orange'
    t.lump(c, cap((0, -.74, 1.20), (0, -.60, .42), .095, .25), box((0, -.62, -.10), (.36, .17, .62), .12), both(ell((.45, -.62, -.22), (.26, .20, .54))), cap((0, -.55, -.62), (0, -.62, -1.02), .27, .12), hole(-.41, .02), k=.12, rough=.003,
      paint=[('white', [box((0, -.4, .75), (.045, .5, .62), .02)], .015), (d, [box((0, -.8, 1.30), (.3, .4, .13), .03)], .015), ('white', [box((s * .70, -.62, -.2), (.09, .035, .5), .02) for s in (1, -1)], .015)])
    t.lump('ink', tor((0, -.43, .02), .42, .055, flat=1.0), rough=0, k=.02); inside(t, -.41, .02)
    t.lump(c, ell((0, -.18, -.74), (.17, .33, .30)), cap((0, -.12, -.80), (0, -.42, -1.08), .13, .06), k=.08, rough=.003, paint=[(d, [box((0, .10, -.74), (.3, .07, .4), .02)], .015)]); t.lump('ink', ell((0, .02, -.49), (.105, .085, .05)), rough=0, solid=False)
    t.lump(d, box((0, -.875, 1.22), (.80, .022, .155), .02), rough=0); t.lump('white', box((0, -.80, 1.12), (.78, .018, .085), .016), rough=0); t.lump(c, both(box((.80, -.80, 1.18), (.028, .115, .22), .025)), rough=0)
    t.lump(d, box((0, .10, -1.10), (.60, .028, .17), .025, (12, 0, 0)), rough=0); t.lump('white', box((0, -.04, -1.13), (.58, .020, .11), .018, (12, 0, 0)), rough=0); t.lump(c, both(box((.61, -.06, -1.10), (.030, .25, .24), .03)), rough=0); t.lump('ink', both(cap((.10, -.55, -.98), (.10, -.06, -1.10), .032)), rough=0)
    t.lump('slate', both(cap((.10, -.66, .90), (.62, -.70, .80), .028), cap((.14, -.56, .74), (.62, -.66, .80), .024), cap((.20, -.60, -.76), (.60, -.64, -.70), .034)), rough=0, solid=False, k=.02)
    wheels(t, (.71, .80, .295, .125), (.74, -.70, .355, .185), rim='steel', ring='yellow', hub='red', spokes=5); lamps(t, (0, -.56, -1.17), c='red', r=(.07, .05, .03)); number(t, 7, (0, -.385, .52), .34, tilt=10); return t
def duck():
    """A rubber duck on wheels."""
    t = Toy('duck'); seat('duck', .27, -.06); c = 'yellow'
    t.lump(c, ell((0, -.58, -.10), (.62, .32, .84)), cap((0, -.48, -.70), (0, -.14, -1.08), .22, .07), cap((0, -.50, .58), (0, -.16, .84), .26, .27), ball((0, -.09, .86), .315), both(ell((.60, -.50, -.22), (.11, .20, .42), (0, 0, 14))), both(cap((.62, -.46, -.42), (.60, -.28, -.74), .10, .035)), hole(-.30, -.08, .42, .44, .24), k=.13, rough=.005,
      paint=[('lemon', [ell((0, -.80, .1), (.7, .16, .9))], .12)])
    inside(t, -.30, -.08, .42, .44, .24); t.lump('white', tor((0, -.325, -.08), .44, .05), rough=0)
    t.lump('orange', ell((0, -.15, 1.17), (.185, .055, .16)), ell((0, -.215, 1.13), (.14, .04, .13)), k=.02, rough=.002); t.lump('rust', box((0, -.183, 1.20), (.15, .008, .12), .008), rough=0, solid=False)
    t.lump('bead', both(ell((.155, .025, 1.125), (.050, .066, .036), (0, 24, 0))), mat='gloss', rough=0, solid=False); t.lump('white', both(ball((.150, .052, 1.158), .018)), mat='light', rough=0, solid=False); t.lump('coral', both(ell((.235, -.09, 1.07), (.045, .030, .02), (0, 42, 0))), rough=0, solid=False)
    t.lump(c, cap((-.02, .20, .84), (.03, .36, .74), .045, .02), cap((.01, .20, .82), (.10, .32, .72), .035, .016), k=.04, rough=0)
    wheels(t, (.68, .60, .265, .125), (.70, -.62, .305, .145), tyre='cocoa', rim='orange', hub='white', spokes=0); return t
def buggy():
    """Big knobbly tyres, a cage of tubes, four lamps on its roof."""
    t = Toy('buggy'); seat('buggy', .36, -.02); c = 'lime'
    t.lump(c, box((0, -.52, .02), (.40, .15, .74), .12), ell((0, -.46, .82), (.36, .17, .30)), both(box((.46, -.50, -.05), (.12, .13, .40), .09)), hole(-.36, -.04, .38, .42), k=.10, rough=.005, paint=[('leaf', [box((s * .17, -.3, .75), (.045, .4, .6), .02) for s in (1, -1)], .015), ('leaf', [box((0, -.70, 0), (.8, .07, 1), .02)], .03)])
    inside(t, -.36, -.04, .38, .42); t.lump('ink', tor((0, -.375, -.04), .39, .04), rough=0); bar = 'white'
    A = lambda s: curve([(s * .50, -.42, .62, .040), (s * .47, .22, .46, .040), (s * .42, .80, .10, .040), (s * .42, .84, -.36, .040), (s * .46, .30, -.72, .040), (s * .48, -.36, -.84, .040)], 12)
    t.lump(bar, tube(A(1), .004), tube(A(-1), .004), cap((-.42, .82, .06), (.42, .82, .06), .036), cap((-.42, .84, -.36), (.42, .84, -.36), .036), cap((-.47, .28, -.72), (.47, .28, -.72), .034), k=.012, rough=0)
    for x in (-.36, -.12, .12, .36): t.lump('ink', cyl((x, .93, .08), .098, .055, .03, (90, 0, 0)), rough=0)
    lamps(t, *[(x, .93, .135) for x in (-.36, -.12, .12, .36)], r=(.076, .076, .03)); lamps(t, (.21, -.44, 1.08), (-.21, -.44, 1.08))
    t.lump('ink', cyl((0, -.18, -.98), .24, .085, .05, (90, 0, 0)), rough=.002); t.lump('orange', cyl((0, -.18, -1.05), .12, .04, .02, (90, 0, 0)), rough=0); t.lump('slate', box((0, -.52, -.86), (.24, .14, .16), .05), rough=.003); pipes(t, (.20, -.42, -1.06), (-.20, -.42, -1.06), r=.055)
    t.lump('orange', both(cap((.30, -.52, .72), (.60, -.60, .74), .035), cap((.30, -.50, -.68), (.60, -.58, -.68), .040)), rough=0, solid=False)
    wheels(t, (.70, .74, .365, .165), (.72, -.68, .415, .195), rim='orange', knobs=13, hub='white'); return t
def gt():
    """A wide, low sports car without a roof: round wings over the wheels, two white stripes, a wing at the back."""
    t = Toy('gt'); seat('gt', .25, -.10); c = 'orange'
    t.lump(c, box((0, -.70, .02), (.66, .13, 1.08), .13), ell((0, -.60, .62), (.60, .21, .62)), ell((0, -.56, -.66), (.62, .24, .50)), both(ell((.57, -.60, .70), (.21, .27, .37))), both(ell((.59, -.56, -.66), (.23, .32, .41))), hole(-.36, -.10, .42, .46), k=.13, rough=.004,
      paint=[('white', [box((s * .115, -.4, 0), (.055, .7, 1.5), .02) for s in (1, -1)], .012), ('ink', [box((0, -.88, 0), (1, .055, 1.5), .02)], .012)])
    inside(t, -.36, -.10, .42, .46); t.lump('ink', tor((0, -.385, -.10), .44, .045), rough=0)
    t.lump('ice', cyl((0, -.25, -.02), .50, .15, .02), keep(box((0, -.2, .42), (.44, .3, .22), .02), .02), cut(cyl((0, -.2, -.02), .465, .4, .01), .01), mat='glass', rough=0, solid=False, k=.01)
    t.lump('ink', box((0, -.70, 1.12), (.30, .055, .05), .03), both(ell((.44, -.70, 1.05), (.09, .045, .05))), rough=0, solid=False); lamps(t, *[(s * .47, -.535, 1.045) for s in (1, -1)], r=(.115, .062, .055)); lamps(t, *[(s * .42, -.55, -1.105) for s in (1, -1)], c='red', r=(.14, .042, .03))
    t.lump(c, box((0, -.10, -1.04), (.64, .030, .155), .03, (8, 0, 0)), rough=0, paint=[('white', [box((s * .115, 0, -1), (.055, .3, .5), .02) for s in (1, -1)], .012)]); t.lump('ink', both(box((.40, -.24, -1.00), (.030, .13, .07), .02)), rough=0); pipes(t, (.16, -.80, -1.08), (-.16, -.80, -1.08), r=.065)
    wheels(t, (.68, .70, .275, .115), (.70, -.66, .300, .130), rim='steel', hub='orange', spokes=5, mat='metal'); return t
def retro():
    """A cigar with a tail, wire wheels, a belt over the bonnet, a long pipe at the side: as they raced a hundred years ago."""
    t = Toy('retro'); seat('retro', .27, -.22); c = 'teal'
    t.lump(c, cap((0, -.56, -.45), (0, -.56, .86), .37, .295), cap((0, -.56, -.50), (0, -.42, -1.22), .355, .05), box((0, -.62, -.12), (.42, .16, .42), .14), hole(-.28, -.20, .37, .39, .22), k=.14, rough=.004, paint=[('cream', [box((0, -.52, .2), (1, .040, 1.6), .015)], .012)])
    inside(t, -.28, -.20, .37, .39, .22); t.lump('tan', tor((0, -.30, -.20), .39, .055), rough=.002)
    t.lump('steel', cyl((0, -.56, 1.10), .275, .05, .04, (90, 0, 0)), mat='metal', rough=0); t.lump('ink', cyl((0, -.56, 1.135), .215, .035, .02, (90, 0, 0)), rough=0, solid=False); t.lump('steel', *[box((x, -.56, 1.165), (.014, math.sqrt(max(.001, .043 - x * x)), .014), .01) for x in (-.14, -.07, 0, .07, .14)], mat='metal', rough=0, solid=False)
    t.lump('tan', cyl((0, -.56, .34), .345, .040, .012, (90, 0, 0)), rough=0, solid=False); t.lump('gold', ell((.12, -.235, .34), (.05, .03, .045)), mat='gloss', rough=0, solid=False)
    t.lump('steel', tube(curve([(.34, -.50, .62, .035), (.46, -.52, .50, .045), (.50, -.58, .05, .050), (.50, -.62, -.60, .050), (.50, -.60, -1.02, .055)], 12), .004), *[cap((.30, -.48, z), (.44, -.53, z - .10), .030) for z in (.52, .38, .24)], mat='metal', rough=0, k=.03)
    t.lump('ice', ell((0, -.10, .23), (.22, .155, .018), (-16, 0, 0)), mat='glass', rough=0, solid=False); t.lump('gold', tor((0, -.10, .23), .19, .016, (74, 0, 0)), rough=0, solid=False)
    t.lump('slate', both(cap((.10, -.66, .80), (.66, -.60, .80), .030), cap((.10, -.66, -.66), (.66, -.58, -.66), .030)), rough=0, solid=False); lamps(t, (.27, -.36, 1.02), (-.27, -.36, 1.02), r=(.075, .075, .06)); t.lump('gold', both(tor((.27, -.36, 1.02), .085, .020, (90, 0, 0))), rough=0, solid=False)
    for x, z, r, w in ((.72, .80, .375, .070), (.74, -.66, .410, .080)):
        for s in (1, -1):
            y = -1 + r; t.lump('ink', tor((s * x, y, z), r - w, w, (0, 0, 90)), rough=.001); t.lump('cream', cyl((s * x, y, z), r - w * 1.6, .016, .01, (0, 0, 90)), rough=0); t.lump('gold', *[cap((s * (x + .028), y, z), (s * (x + .028), y + (r - w * 1.7) * math.sin(a), z + (r - w * 1.7) * math.cos(a)), .015) for a in [i * math.tau / 9 for i in range(9)]], k=.005, rough=0, solid=False); t.lump('red', ell((s * (x + .05), y, z), (.045, .065, .065)), rough=0, solid=False, mat='gloss')
    number(t, 3, (0, -.262, .66), .34, r=.024); return t
def shark():
    """A shark on wheels, with all its teeth."""
    t = Toy('shark'); seat('shark', .27, -.10); c = 'blue'
    t.lump(c, ell((0, -.55, -.02), (.60, .33, .98)), cap((0, -.52, .60), (0, -.50, 1.12), .36, .17), cap((0, -.52, -.75), (0, -.40, -1.18), .24, .10), hole(-.28, -.12, .41, .44, .24), k=.14, rough=.004, paint=[('white', [ell((0, -.92, .15), (.72, .30, 1.25))], .03)])
    inside(t, -.28, -.12, .41, .44, .24); t.lump('ice', tor((0, -.30, -.12), .43, .045), rough=0)
    t.lump('wine', ell((0, -.67, 1.04), (.29, .11, .25)), rough=0, solid=False); t.lump('white', *[cone((.235 * math.sin(a), -.605, 1.045 + .24 * math.cos(a)), .045, .006, .045, .008, (180, 0, 0)) for a in [math.radians(x) for x in (-72, -48, -24, 0, 24, 48, 72)]], rough=0, solid=False, k=.004); t.lump('white', *[cone((.20 * math.sin(a), -.745, 1.045 + .205 * math.cos(a)), .038, .006, .036, .008) for a in [math.radians(x) for x in (-60, -36, -12, 12, 36, 60)]], rough=0, solid=False, k=.004)
    t.lump('white', both(ell((.255, -.385, .86), (.058, .075, .070), (0, 48, 0))), mat='gloss', rough=0, solid=False); t.lump('bead', both(ball((.290, -.382, .895), .042)), mat='gloss', rough=0, solid=False); t.lump(c, both(cap((.20, -.30, .93), (.33, -.285, .78), .026)), rough=0, k=.01)
    t.lump(c, ext((0, 0, 0), [(-.62, -.34), (-1.10, -.34), (-1.12, .30), (-1.02, .34), (-.80, .10)], .045, .04, (0, -90, 0)), rough=.002); t.lump(c, ext((0, 0, 0), [(-1.10, -.46), (-1.24, -.40), (-1.42, .08), (-1.32, .10), (-1.12, -.24)], .035, .03, (0, -90, 0)), ext((0, 0, 0), [(-1.10, -.36), (-1.24, -.44), (-1.38, -.78), (-1.28, -.76), (-1.10, -.56)], .030, .03, (0, -90, 0)), k=.05, rough=.002)
    t.lump(c, both(ext((.60, -.60, .06), [(-.10, .22), (-.10, -.22), (.34, -.34), (.30, -.22)], .030, .03, (90, 0, 0))), k=.04, rough=.002); t.lump('navy', both(*[cap((.555 - .012 * i, -.46, .42 - .11 * i), (.575 - .008 * i, -.62, .40 - .11 * i), .015) for i in range(3)]), rough=0, solid=False, k=.005)
    wheels(t, (.70, .66, .280, .125), (.72, -.62, .315, .145), rim='ice', hub='blue', spokes=5); return t
def monster():
    """A little truck on four giant wheels, with flames on its bonnet."""
    t = Toy('monster'); seat('monster', .62, -.12); c = 'grape'
    F_ = lambda s: [ell((s * x, y, z), (rx, .10, rz), (0, s * a, 0)) for x, y, z, rx, rz, a in ((.16, -.02, .92, .11, .20, 0), (.20, -.02, .62, .055, .22, -10), (.40, -.02, .86, .08, .24, 14), (.05, -.02, .60, .045, .20, 0))]
    t.lump(c, box((0, -.24, .02), (.50, .17, .88), .10), ell((0, -.16, .62), (.47, .15, .42)), box((0, -.12, -.66), (.48, .14, .30), .07), hole(.03, -.10, .41, .42, .22), k=.08, rough=.004, paint=[('yellow', F_(1) + F_(-1), .02), ('lilac', [box((0, -.37, 0), (.8, .045, 1.2), .02)], .012)])
    inside(t, .03, -.10, .41, .42, .22); t.lump('ink', tor((0, -.005, -.10), .42, .045), rough=0)
    t.lump('steel', both(cap((.36, .02, -.62), (.36, .98, -.56), .042)), cap((-.36, .98, -.56), (.36, .98, -.56), .042), cap((-.36, .52, -.58), (.36, .52, -.58), .030), mat='metal', rough=0, k=.02)
    for x in (-.27, 0, .27): t.lump('ink', cyl((x, 1.08, -.54), .092, .05, .03, (90, 0, 0)), rough=0)
    lamps(t, *[(x, 1.08, -.485) for x in (-.27, 0, .27)], r=(.070, .070, .03)); lamps(t, (.30, -.20, .93), (-.30, -.20, .93), r=(.095, .080, .04)); lamps(t, (.36, -.14, -.98), (-.36, -.14, -.98), c='red', r=(.06, .06, .03))
    t.lump('steel', cap((-.30, -.36, 1.00), (.30, -.36, 1.00), .045), both(cap((.18, -.36, 1.00), (.18, -.06, .98), .034)), cap((-.18, -.06, .98), (.18, -.06, .98), .034), mat='metal', rough=0, k=.02)
    t.lump('yellow', *[tor((s * .36, -.50 - .055 * i, z), .062, .020) for s in (1, -1) for z in (.60, -.62) for i in range(4)], rough=0, solid=False, k=.01); t.lump('slate', cap((-.62, -.50, .62), (.62, -.50, .62), .060), cap((-.62, -.50, -.62), (.62, -.50, -.62), .060), box((0, -.50, 0), (.16, .07, .70), .05), rough=.002, k=.04); pipes(t, (.22, -.36, -1.00), (-.22, -.36, -1.00), r=.060)
    wheels(t, (.74, .62, .490, .215), (.74, -.62, .490, .215), rim='yellow', knobs=15, hub='grape'); return t
def rocket():
    """A rocket that lies down and has wheels: fins, portholes, fire at the back."""
    t = Toy('rocketcar'); seat('rocketcar', .27, -.04); c = 'white'
    t.lump(c, cap((0, -.56, -.62), (0, -.56, .62), .385, .36), box((0, -.62, -.08), (.44, .14, .42), .13), hole(-.26, -.04, .39, .41, .22), k=.10, rough=.003, paint=[('red', [box((0, -.5, -.74), (1, 1, .085), .01), box((0, -.5, .50), (1, 1, .045), .01)], .012)])
    t.lump('red', cone((0, -.56, .92), .345, .03, .36, .08, (90, 0, 0)), rough=.003, k=.05); t.lump('gold', ball((0, -.56, 1.30), .070), rough=0, mat='gloss')
    inside(t, -.26, -.04, .39, .41, .22); t.lump('red', tor((0, -.285, -.04), .41, .050), rough=0)
    fin = [(-.52, .30), (-.98, .30), (-1.16, .74), (-1.02, .80), (-.74, .58)]
    for a in (0, 118, -118): R = rotm((0, 0, a)) @ rotm((0, -90, 0)); t.lump('red', ext((0, -.56, 0), fin, .040, .035, R), rough=.002)
    t.lump('slate', cone((0, -.56, -1.02), .33, .22, .10, .03, (90, 0, 0)), rough=0); t.lump('ink', cyl((0, -.56, -1.12), .245, .03, .01, (90, 0, 0)), rough=0, solid=False); t.lump('orange', cone((0, -.56, -1.26), .19, .02, .19, .04, (-90, 0, 0)), mat='light', rough=.01, solid=False); t.lump('lemon', cone((0, -.56, -1.20), .11, .01, .13, .03, (-90, 0, 0)), mat='light', rough=0, solid=False)
    for z in (.26, .0): t.lump('sky', both(ell((.435, -.47, z + .02), (.03, .085, .085))), mat='gloss', rough=0, solid=False); t.lump('gold', both(tor((.440, -.47, z + .02), .090, .022, (0, 0, 90))), rough=0, solid=False)
    t.lump('slate', both(cap((.25, -.72, .64), (.60, -.74, .64), .040), cap((.25, -.72, -.58), (.60, -.72, -.58), .040)), rough=0, solid=False); wheels(t, (.68, .64, .255, .115), (.70, -.58, .290, .130), rim='red', hub='gold', spokes=0); return t
def golden():
    """The golden arrow itself, on wheels: its head in front, its feathers behind."""
    t = Toy('golden'); seat('golden', .27, -.16); c = '#FFC21A'
    t.lump(c, ext((0, -.60, 0), [(0, 1.46), (-.98, .60), (-.90, .47), (-.40, .52), (-.38, -.92), (.38, -.92), (.40, .52), (.90, .47), (.98, .60)], .105, .10, (90, 0, 0)), ell((0, -.56, -.02), (.42, .20, .78)), both(ell((.42, -.62, -.30), (.16, .16, .36))), hole(-.33, -.16, .38, .42, .20), k=.10, rough=.002, mat='gloss', paint=[('#FFE58A', [ell((0, -.40, .80), (.40, .10, .52))], .18)])
    for i in range(2): t.lump('white', *[cap((0, -.452 - .010 * i, 1.10 - .25 * i), (sx * .25, -.462 - .010 * i, .90 - .25 * i), .036) for sx in (1, -1)], k=.01, rough=0, solid=False)
    t.lump('white', *[ext((s * .38, -.50, -.94), [(0, .24), (.42, .02), (.50, -.20), (.42, -.24), (0, -.06)] if s > 0 else [(0, .24), (0, -.06), (-.42, -.24), (-.50, -.20), (-.42, .02)], .030, .03, (90, 0, s * 20)) for s in (1, -1)], rough=.002, k=.03); t.lump('white', ext((0, -.46, -.80), [(.26, 0), (-.30, 0), (-.54, .44), (-.38, .52), (.00, .30)], .034, .03, (0, 90, 0)), rough=.002)
    inside(t, -.33, -.16, .38, .42, .20); t.lump('white', tor((0, -.355, -.16), .40, .050), rough=0)
    lamps(t, *[(s * .46, -.56, 1.02) for s in (1, -1)], r=(.10, .045, .07)); lamps(t, (.18, -.60, -1.03), (-.18, -.60, -1.03), c='red', r=(.09, .045, .03))
    wheels(t, (.68, .22, .270, .125), (.72, -.70, .330, .155), rim='gold', ring='lemon', hub='white', spokes=5, mat='gloss'); return t
CARS = dict(formula=formula, duck=duck, buggy=buggy, gt=gt, retro=retro, shark=shark, monster=monster, rocketcar=rocket, golden=golden)
