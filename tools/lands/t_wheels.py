"""The wheels of the racing cars (5.0). Radius 1, half width .5, the outer side looks to +x. See carkit.py."""
from carkit import *
def spokes(t, n, r0, r1, x0, x1, a, b, c='#D7DFEE', pair=0, off=0, mat=CHROME, k=.02):
    P = []
    for i in range(n):
        for d in ((-pair, pair) if pair else (0,)): w = off + i * math.tau / n; P.append(cap((x0, *AR(w + d * .55, r0)), (x1, *AR(w + d, r1)), a, b))
    t.lump(c, *P, k=k, rough=0, mat=mat, solid=False)
def w_kart():
    t = Wheel('w_kart'); t.tyre(((.52, .44), (.70, .50), (.90, .48), (.985, .38)), grooves=(-.15, .15), g=.018, bore=.52); t.stripe(.80, 'white', .020); t.lip(.52, .44, .030); t.lump('#C9D3E6', disc_(.16, .50, .03), rough=0, mat=CHROME); t.dull('ink', *around(6, lambda a: ell((.20, *AR(a, .33)), (.02, .085, .085))), k=0, solid=False)
    spokes(t, 6, .16, .50, .26, .30, .055, .040, off=math.pi / 6); t.lugs(3, .11, .33, .030); t.nut(.27, .055, 'gold'); return t
def w_slick():
    """Racing slick: a coloured ring on its flank, ten thin forked spokes, one big nut."""
    t = Wheel('w_slick'); t.tyre(((.60, .44), (.74, .50), (.90, .49), (.985, .40)), grooves=(-.13, .13), g=.014); t.stripe(.875, 'yellow', .024); t.dull('yellow', *around(6, lambda a: box((.492, *AR(a, .76)), (.010, .012, .070), .008, (math.degrees(a), 0, 0))), k=0, solid=False); t.lip(.62, .43, .026); t.brake(.02, .54)
    spokes(t, 10, .15, .60, .30, .36, .030, .017, '#4A5378', pair=.115); t.lump('#8E9ABA', disc_(.27, .17, .06, .02), rough=0, mat=CHROME); t.nut(.35, .085, 'red'); return t
def w_sport():
    """Five double spokes of polished metal, a big brake behind them."""
    t = Wheel('w_sport'); t.tyre(((.66, .42), (.78, .49), (.92, .48), (.985, .40)), grooves=(-.24, -.08, .08, .24), g=.016, bore=.68, cuts=[cut(box((s * .40, *AR(i * math.tau / 36 + s * .05, 1.0)), (.10, .035, .010), .006, (math.degrees(i * math.tau / 36 + s * .05), 0, 0)), .004) for i in range(36) for s in (1, -1)]); t.lip(.67, .42, .030); t.brake(.02, .56)
    spokes(t, 5, .13, .66, .30, .38, .052, .036, '#E2E8F4', pair=.17); t.lump('#E2E8F4', disc_(.27, .19, .07, .03), rough=0, mat=CHROME); t.lugs(5, .125, .345, .020, .3); t.nut(.33, .060, 'orange'); return t
def w_knob():
    """For sand and mud: blocks of rubber, a ring with twelve bolts."""
    t = Wheel('w_knob'); n = 20; B = [box((s * .235, *AR((i + .5 * (s > 0)) * math.tau / n, .945)), (.185, .060, .085), .022, (math.degrees((i + .5 * (s > 0)) * math.tau / n), 0, 0)) for i in range(n) for s in (1, -1)] + [box((s * .46, *AR((i + .5 * (s > 0)) * math.tau / n, .86)), (.050, .085, .055), .018, (math.degrees((i + .5 * (s > 0)) * math.tau / n), 0, 0)) for i in range(n) for s in (1, -1)]
    t.tyre(((.58, .40), (.74, .47), (.88, .44), (.935, .36)), grooves=(), extra=B); t.lip(.60, .40, .05, '#FF8A2B'); t.paint('orange', disc_(.24, .58, .05, .02), *[cut(cap((.0, *AR(a, .36)), (.6, *AR(a, .36)), .115), .012) for a in [i * math.tau / 6 for i in range(6)]], k=.02); t.dull('ink', disc_(.10, .57, .02), solid=False); t.lugs(12, .60, .445, .022); t.lugs(5, .15, .31, .028); t.nut(.30, .075, 'white'); return t
def w_big():
    """The giant wheel: long slanting lugs, a deep yellow bowl."""
    t = Wheel('w_big'); n = 15; B = []
    for i in range(n):
        for s in (1, -1): a = (i + .5 * (s > 0)) * math.tau / n; R = rotm((math.degrees(a), 0, 0)) @ rotm((0, s * 34, 0)); B.append(box((s * .27, *AR(a, .935)), (.285, .070, .062), .022, R)); B.append(box((s * .485, *AR(a + .09, .83)), (.030, .11, .055), .018, (math.degrees(a + .09), 0, 0)))
    t.tyre(((.50, .40), (.66, .49), (.84, .47), (.925, .38)), grooves=(), bore=.54, extra=B); t.lip(.54, .42, .045, '#FFD23A'); t.paint('yellow', lathe((0, 0, 0), [(.0, -.05), (.52, -.05), (.54, .30), (.44, .16), (.24, .10), (.20, .24), (0, .24)], .012, AX), *[cut(cap((-.1, *AR(a, .35)), (.6, *AR(a, .35)), .075), .012) for a in [i * math.tau / 8 for i in range(8)]], k=.02)
    t.dull('ink', disc_(.02, .50, .02), solid=False); t.lugs(8, .47, .30, .020, .39); t.lugs(6, .135, .25, .026); t.nut(.24, .075, 'grape'); t.word('FLETCH', (.488, .66, 0), .11, 'white', side=1, r=.011); return t
def w_wire():
    """Wire spokes that cross, a white flank, a chrome wing nut."""
    t = Wheel('w_wire'); t.tyre(((.70, .30), (.80, .48), (.92, .46), (.985, .30)), grooves=(-.16, .16), g=.022, bore=.72); t.dull('cream', ring(.40, .815, .072, 1.0), solid=False, k=0); t.lip(.72, .30, .032); S = []
    for i in range(16): a = i * math.tau / 16; S += [cap((.40, *AR(a, .09)), (.02, *AR(a + .55, .72)), .013), cap((.40, *AR(a, .09)), (.02, *AR(a - .55, .72)), .013), cap((-.30, *AR(a + .2, .10)), (.0, *AR(a + .2, .72)), .012)]
    t.lump('#E2E8F4', *S, k=0, rough=0, mat=CHROME, solid=False); t.chrome(cyl((.05, 0, 0), .10, .40, .03, AX)); t.chrome(cap((.50, .02, 0), (.56, .27, 0), .055, .035), cap((.50, -.02, 0), (.56, -.27, 0), .055, .035), ball((.50, 0, 0), .10), k=.04); t.paint('red', ell((.585, 0, 0), (.03, .055, .055)), k=0, solid=False); return t
def w_flower():
    """Soft and round, with a flower in its middle."""
    t = Wheel('w_flower'); t.tyre(((.56, .36), (.72, .49), (.88, .45), (.975, .28)), grooves=(-.10, .10), g=.024, bore=.60, c='#5A3A2C'); t.stripe(.80, 'orange', .036, .458); t.lip(.59, .38, .045, '#FFFFFF'); t.paint('sky', disc_(.20, .58, .04), k=0); t.paint('white', *around(6, lambda a: ell((.27, *AR(a, .30)), (.05, .17, .13), (math.degrees(a), 0, 0))), k=.03, solid=False); t.paint('yellow', ell((.32, 0, 0), (.08, .17, .17)), k=0, solid=False); return t
def w_turbine():
    """The blades of an engine."""
    t = Wheel('w_turbine'); t.tyre(((.60, .42), (.76, .50), (.91, .48), (.985, .38)), grooves=(-.18, 0, .18), g=.018); t.stripe(.86, 'red', .026); t.lip(.62, .42, .040, '#F25055'); t.dull('ink', disc_(.05, .60, .02), solid=False)
    B = [box((.24, *AR(a, .38)), (.10, .235, .018), .012, rotm((math.degrees(a), 0, 0)) @ rotm((0, 42, 0))) for a in [i * math.tau / 14 for i in range(14)]]; t.lump('#D7DFEE', *B, k=0, rough=0, mat=CHROME, solid=False); t.chrome(cone((.34, 0, 0), .17, .03, .14, .03, AX), c='#FFC93A'); return t
def w_fin():
    """Five fins that chase each other."""
    t = Wheel('w_fin'); t.tyre(((.60, .42), (.76, .50), (.91, .48), (.985, .38)), grooves=(-.22, 0, .22), g=.018); t.stripe(.86, '#7DE0FF', .024); t.lip(.62, .42, .034); t.brake(.02, .52); F_ = [(0, .10), (.03, .34), (-.10, .62), (.10, .60), (.24, .40), (.22, .12)]
    for i in range(5): a = i * 72; t.paint('blue', ext((.30, 0, 0), F_, .035, .025, rotm((a, 0, 0)) @ rotm((0, 90, 0))), k=0, solid=False)
    t.paint('white', disc_(.32, .17, .06, .03), k=0); t.nut(.36, .075, 'blue'); return t
def w_arrow():
    """Five golden arrows that point outwards, a ring of light."""
    t = Wheel('w_arrow'); t.tyre(((.64, .42), (.78, .50), (.92, .48), (.985, .38)), grooves=(-.20, 0, .20), g=.016, bore=.66); t.lamp(ring(.485, .84, .018, 1.2), c='#8CF4FF'); t.lip(.65, .42, .034, '#FFD766'); t.brake(.02, .54); A_ = [(-.050, .10), (.050, .10), (.050, .38), (.145, .38), (0, .61), (-.145, .38), (-.050, .38)]
    for i in range(5): t.lump('#FFC93A', ext((.32, 0, 0), A_, .032, .016, rotm((i * 72, 0, 0)) @ rotm((0, 90, 0))), k=0, rough=0, mat=CHROME, solid=False)
    t.lump('#FFC93A', disc_(.30, .16, .06, .03), rough=0, mat=CHROME); t.nut(.34, .07, 'white'); return t
WHEELS = dict(w_kart=w_kart, w_slick=w_slick, w_sport=w_sport, w_knob=w_knob, w_big=w_big, w_wire=w_wire, w_flower=w_flower, w_turbine=w_turbine, w_fin=w_fin, w_arrow=w_arrow)
