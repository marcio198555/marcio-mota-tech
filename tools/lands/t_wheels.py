"""The wheels of the racing cars (5.0). Radius 1, half width .5, the outer side looks to +x. See carkit.py."""
from carkit import *
RUB = '#26272B'; RAD = math.pi / 180
class Wheel(Car):
    def __init__(s, name): super().__init__(name)
    def tyre(s, bore=.62, side=.45, wide=.50, flat=.39, grooves=(), gw=.018, gd=.05, c=RUB, n=72, crown=.012, top=.988):
        R = [(side, bore), (wide * .975, bore + .045), (wide, bore + (1 - bore) * .42), (wide * .985, .885), (wide * .935, .950), (flat, top)]; T = []
        for g in sorted(grooves): r = top + crown * (1 - (g / flat) ** 2); T += [(g - gw, r), (g - gw * .55, r - gd), (g + gw * .55, r - gd), (g + gw, r)]
        s.rev([(-x, r) for x, r in R] + (T or [(0, top + crown)]) + R[::-1], n=n, close=True, c=c, m=TYRE, crease=34, lod=2); s.wide = wide
    def band(s, x, r0, r1, c, m=DULL, n=60, lod=1): s.rev([(x, r1), (x, r0)], n=n, c=c, m=m, lod=lod)                # a flat ring that looks outwards
    def words(s, text, r, size, a0=0, c='#B9BCC4', x=None, m=DULL, gap=.05, lod=0):
        """Letters around the flank; a0: where their middle is (0 = top)."""
        L, wide = letters(text, 900, steps=2, gap=gap); X = (s.wide if x is None else x) + .004
        for rings in L:
            for_ = np.vstack(rings); mid = (for_[:, 0].min() + for_[:, 0].max()) / 2; a = a0 * RAD - mid * size / r; right, up = V3((0, math.sin(a), -math.cos(a))), V3((0, math.cos(a), math.sin(a))); v2, t = m_flat([(np.asarray(q) - (mid, 0)) * size for q in rings]); v = v2[:, :1] * right + (v2[:, 1:] + r) * up + (X, 0, 0); n = np.tile((1., 0, 0), (len(v), 1)); s.parts.append((v, n, oriented(v, n, t), c, m, lod))
    def rim(s, bore=.62, side=.45, lip=.030, c=SILVER, deep=.10, m=CHROME, n=56):
        """The well of the rim: a rolled edge outside, then the barrel."""
        s.rev([(side - .02, bore + .035), (side + .020, bore + .034), (side + .034, bore + .018), (side + .030, bore + .002), (side + .006, bore - lip * .5), (side - .05, bore - lip), (deep, bore - lip - .025), (-side + .10, bore - lip - .02), (-side, bore + .02)], n=n, c=c, m=m, crease=40, lod=2)
    def disc(s, r=.50, r0=.13, x=0, h=.022, c='#A7ACB6', holes=18):
        """The brake disc behind the spokes, with its holes, its bell and the dark behind it."""
        s.rev([(x - h, r0), (x - h, r), (x + h, r), (x + h, r0)], n=60, c=c, m=DISC, lod=0); s.rev([(x + h, .27), (x + .085, .25), (x + .085, .10)], n=24, c=CARBON, m=DULL, lod=0); s.rev([(x - .14, .60), (x - .14, .0001)], n=32, c='#0B0C10', m=DULL, lod=2)
        for i in range(holes):
            for j, q in enumerate((.70, .84)): a = (i + .5 * j) * math.tau / holes; s.rev([(x + h + .002, .021), (x + h + .002, .0001)], (0, r * q * math.cos(a), r * q * math.sin(a)), n=6, c=INK, m=DULL, lod=0)
    def spoke(s, poly, a, x0, x1, r0, r1, h=.03, b=.010, c=SILVER, m=CHROME, twist=0, lod=1, **k):
        """A plate from the hub to the rim: outline (across, 0 at the hub to 1 at the rim), at the angle a (degrees)."""
        a = a * RAD; up, X = V3((0, math.cos(a), math.sin(a))), V3((1, 0, 0)); p = X * x0 + up * r0; d = X * (x1 - x0) + up * (r1 - r0); L = np.linalg.norm(d); v = d / L; u = nrm(np.cross(v, X)); w = np.cross(u, v)
        if twist: t = twist * RAD; u, w = u * math.cos(t) + w * math.sin(t), w * math.cos(t) - u * math.sin(t)
        s.plate([(x, y * L) for x, y in poly] if np.ndim(poly[0][0]) == 0 else [[(x, y * L) for x, y in q] for q in poly], h, p, np.stack([u, v, w], 1), b, c, m, lod=lod, **k)
    def lugs(s, n, r, x, size=.026, c=SILVER, off=0, lod=0):
        for i in range(n): a = (i + off) * math.tau / n; s.rev([(-.01, size * 1.25), (.004, size * 1.25), (.004, size), (.030, size), (.040, size * .72), (.040, .0001)], (x, r * math.cos(a), r * math.sin(a)), n=6, c=c, m=CHROME, crease=20, lod=lod)
    def nut(s, x, r, c='gold', m=CHROME, lod=1): s.rev([(-.04, r * 1.22), (.0, r * 1.22), (.012, r * 1.10), (.012, r * .98), (.055, r * .92), (.070, r * .74), (.070, r * .42), (.052, r * .36), (.052, .0001)], (x, 0, 0), n=18, c=c, m=m, crease=30, lod=lod)
    def hub(s, x, r, h=.05, c=SILVER, m=CHROME, lod=1): s.rev([(x - .10, r), (x + h - .018, r), (x + h, r - .018), (x + h, .0001)], n=30, c=c, m=m, crease=30, lod=lod)
def w_kart():
    """Small and wide: a plate with six holes, a gold nut."""
    t = Wheel('w_kart'); t.tyre(.54, .46, .50, .36, (-.20, 0, .20), .022, .055); t.words('FLETCH', .74, .125); t.words('KART', .74, .125, 180); t.rim(.54, .45, .035); H = [round_(48, .50)] + [[(p[0] + .315 * math.sin(i * math.tau / 6), p[1] + .315 * math.cos(i * math.tau / 6)) for p in round_(16, .098)] for i in range(6)]
    t.plate(H, .030, (.25, 0, 0), (0, 90, 0), .012, SILVER, CHROME, lod=2); t.rev([(.10, .53), (.10, .0001)], n=30, c='#0D0E12', m=DULL, lod=2); t.hub(.28, .150, .06); t.lugs(3, .100, .345, .024, 'red', .5); t.nut(.35, .046); return t
def w_slick():
    """Racing slick: a yellow ring on its flank, ten thin forked spokes of dark metal, one big red nut."""
    t = Wheel('w_slick'); t.tyre(.62, .45, .50, .41, (), n=64); t.band(.5035, .872, .902, 'yellow', lod=2); t.words('FLETCH', .765, .105, 0, 'yellow'); t.words('SPEED', .765, .105, 180, 'yellow'); t.rim(.62, .45, .028, '#5B616E'); t.disc(.50, holes=20)
    for i in range(10): t.spoke([(-.026, 0), (.026, 0), (.027, .40), (.118, 1), (.078, 1), (0, .50), (-.078, 1), (-.118, 1), (-.027, .40)], i * 36, .27, .40, .12, .612, .026, .010, '#5B616E')
    t.hub(.23, .165, .09, '#5B616E'); t.band(.3215, .120, .150, 'yellow', PAINT, 30, 0); t.nut(.33, .082, 'red'); return t
def w_sport():
    """Five double spokes of polished metal, a big brake behind them."""
    t = Wheel('w_sport'); t.tyre(.67, .44, .49, .40, (-.24, -.08, .08, .24), .014, .045, n=64)
    for i in range(30):
        for q in (1, -1): a = (i + .5 * (q > 0)) * math.tau / 30; t.box((q * .345, 1.001 * math.cos(a), 1.001 * math.sin(a)), (.070, .008, .070), .005, rotm((a / RAD, 0, 0)) @ rotm((0, q * 28, 0)), RUB, TYRE, lod=0)
    t.words('FLETCH', .805, .085); t.words('SPORT', .805, .085, 180); t.rim(.67, .44, .028); t.disc(.56, holes=22); P = [(.030, 0), (.080, 0), (.092, .5), (.138, 1), (.076, 1), (.046, .5)]
    for i in range(5): t.spoke([(-x, y) for x, y in P][::-1], i * 72, .27, .41, .13, .665, .034, .013); t.spoke(P, i * 72, .27, .41, .13, .665, .034, .013); t.spoke([(-.085, 0), (.085, 0), (.075, 1), (-.075, 1)], i * 72, .24, .26, .10, .30, .034, .010)
    t.hub(.22, .19, .10); t.lugs(5, .125, .325, .022, '#5B616E', .5); t.nut(.33, .058, 'orange', PAINT); return t
def knobs(t, n, rows):
    for x, r, h, tw, off in rows:
        for i in range(n): a = (i + off) * math.tau / n; t.box((x, r * math.cos(a), r * math.sin(a)), h, .016, rotm((a / RAD, 0, 0)) @ rotm((0, tw, 0)), RUB, TYRE, lod=1)
def w_knob():
    """For sand and mud: blocks of rubber, an orange ring with sixteen bolts."""
    t = Wheel('w_knob'); t.tyre(.58, .42, .47, .37, (), top=.90, crown=.01); knobs(t, 18, [(.12, .945, (.088, .058, .062), 0, 0), (-.12, .945, (.088, .058, .062), 0, .5), (.345, .935, (.090, .060, .088), -8, .5), (-.345, .935, (.090, .060, .088), 8, 0), (.462, .835, (.030, .088, .050), 0, .5)]); t.words('FLETCH', .700, .085); t.words('SAND', .700, .085, 180)
    t.rim(.58, .42, .03); t.plate([round_(48, .600), round_(48, .500)[::-1]], .024, (.455, 0, 0), (0, 90, 0), .010, 'orange', PAINT, lod=2); t.lugs(16, .550, .480, .020); H = [round_(44, .52)] + [rounded([(p[0], p[1]) for p in [(.20 * math.sin(a - .30), .20 * math.cos(a - .30)), (.42 * math.sin(a - .34), .42 * math.cos(a - .34)), (.42 * math.sin(a + .34), .42 * math.cos(a + .34)), (.20 * math.sin(a + .30), .20 * math.cos(a + .30))]], .05, 3) for a in [i * math.tau / 7 for i in range(7)]]
    t.plate(H, .030, (.24, 0, 0), (0, 90, 0), .012, '#E8EDF8', CHROME, lod=2); t.rev([(.06, .55), (.06, .0001)], n=30, c='#0D0E12', m=DULL, lod=2); t.hub(.26, .165, .07, 'orange', PAINT); t.lugs(6, .115, .345, .022); t.nut(.34, .056, SILVER); return t
def w_big():
    """The giant wheel: long slanting lugs, a deep yellow bowl."""
    t = Wheel('w_big'); t.tyre(.54, .42, .49, .38, (), top=.885, crown=.01); knobs(t, 15, [(.235, .935, (.245, .062, .062), -30, 0), (-.235, .935, (.245, .062, .062), 30, .5), (.478, .800, (.030, .100, .045), 0, .22)]); t.words('FLETCH', .660, .095, 0, 'white'); t.words('GIANT', .660, .095, 180, 'white')
    t.rim(.54, .42, .035, 'yellow', .02, PAINT); H = [round_(44, .52)] + [rounded([(.225 * math.sin(a - .20), .225 * math.cos(a - .20)), (.43 * math.sin(a - .27), .43 * math.cos(a - .27)), (.43 * math.sin(a + .27), .43 * math.cos(a + .27)), (.225 * math.sin(a + .20), .225 * math.cos(a + .20))], .05, 3) for a in [i * math.tau / 8 for i in range(8)]]
    t.plate(H, .030, (.12, 0, 0), (0, 90, 0), .012, 'yellow', PAINT, lod=2); t.rev([(-.04, .52), (-.04, .0001)], n=30, c='#0D0E12', m=DULL, lod=2); t.lugs(12, .490, .425, .020); t.rev([(.10, .195), (.24, .185), (.27, .165), (.27, .115), (.36, .105), (.385, .080), (.385, .0001)], n=28, c='grape', m=PAINT, crease=30, lod=1); t.lugs(8, .150, .265, .018); return t
def w_wire():
    """Wire spokes that cross, a white flank, a chrome wing nut."""
    t = Wheel('w_wire'); t.tyre(.71, .30, .46, .30, (-.15, 0, .15), .020, .035); t.band(.4635, .775, .895, 'cream', lod=2); t.rim(.71, .30, .030); t.rev([(-.42, .0001), (-.42, .30), (-.38, .43), (-.30, .46), (-.27, .44), (-.24, .46), (-.21, .44), (-.18, .46), (-.16, .42), (-.15, .0001)], n=36, c=STEEL, m=BRUSH, crease=30, lod=2); up = lambda a, r, x: (x, r * math.cos(a), r * math.sin(a))
    for i in range(20):
        a = i * math.tau / 20
        for d in (.62, -.62): t.rod(up(a, .095, .40), up(a + d, .700, .06), .0095, c=SILVER, n=5, lod=1)
        t.rod(up(a + .15, .11, -.12), up(a + .15, .700, -.06), .0095, c=SILVER, n=5, lod=1); t.ball(up(a + .62, .688, .064), .016, n=6, lod=0)
    t.rev([(-.20, .11), (.33, .115), (.43, .125), (.445, .100), (.445, .0001)], n=26, c=SILVER, m=CHROME, crease=30); t.rev([(.0, .10), (.05, .10), (.075, .075), (.090, .0001)], (.44, 0, 0), n=22, c='red', m=PAINT)
    for q in (1, -1): t.plate(rounded([(-.055, .02), (.055, .02), (.075, .20), (.060, .29), (-.060, .29), (-.075, .20)], .03, 3), .018, (.475, 0, 0), np.stack([V3((0, 0, -q)), V3((.22, q * .975, 0)), nrm(np.cross((0, 0, -q), (.22, q * .975, 0)))], 1), .008, SILVER, CHROME, lod=1)
    return t
def w_flower():
    """Soft and round, with a flower in its middle."""
    t = Wheel('w_flower'); t.tyre(.60, .38, .49, .28, (-.12, .12), .022, .05, c='#4A2C22'); t.band(.4925, .765, .815, 'orange', lod=2); t.rim(.60, .38, .04, 'white', .1, PAINT); t.rev([(.13, .60), (.17, .46), (.19, .20), (.19, .0001)], n=40, c='sky', m=PAINT, lod=2)
    for i in range(6): a = i * math.tau / 6; t.add(m_ball((.060, .172, .140), 20), (.222, .315 * math.cos(a), .315 * math.sin(a)), rotm((a / RAD, 0, 0)) @ rotm((0, 0, -7)), 'white', PAINT, lod=2); t.add(m_ball((.03, .100, .010), 8), (.262, .270 * math.cos(a), .270 * math.sin(a)), rotm((a / RAD, 0, 0)) @ rotm((0, 0, -7)), 'pink', PAINT, lod=0)
    t.add(m_ball((.10, .155, .155), 22), (.255, 0, 0), None, 'yellow', PAINT, lod=2); t.ring((.30, 0, 0), .115, .012, (1, 0, 0), 'orange', PAINT, 26, 6, lod=0); return t
def w_turbine():
    """The blades of an engine around a golden cone."""
    t = Wheel('w_turbine'); t.tyre(.62, .45, .50, .39, (-.20, 0, .20), .016, .045); t.band(.5035, .868, .900, 'red', lod=2); t.words('FLETCH', .765, .100); t.words('JET', .765, .100, 180); t.rim(.62, .45, .034, 'red', .05, PAINT); t.rev([(-.02, .62), (-.02, .0001)], n=32, c='#0D0E12', m=DULL, lod=2)
    for i in range(18): t.spoke([(-.075, 0), (.045, 0), (.095, 1), (-.105, 1)], i * 20, .20, .20, .13, .595, .009, .004, SILVER, twist=38)
    t.ring((.33, 0, 0), .600, .016, n=40, w=6, lod=0); t.rev([(.12, .150), (.30, .165), (.38, .150), (.48, .105), (.545, .045), (.560, .0001)], n=30, c='gold', m=CHROME, crease=50, lod=2); t.rev([(.0, .168), (.022, .172), (.030, .166)], (.29, 0, 0), n=30, c='red', m=PAINT, lod=0); return t
def w_fin():
    """Five fins that chase each other."""
    t = Wheel('w_fin'); t.tyre(.62, .45, .50, .39, (-.22, 0, .22), .016, .045); t.band(.5035, .868, .900, '#7DE0FF', lod=2); t.words('FLETCH', .765, .100); t.words('SHARK', .765, .100, 180); t.rim(.62, .45, .030); t.disc(.52); P = bow((.42, .20), .52, 176, 118, 9)[::-1]; F_ = [(-.075, 0), (.070, 0)] + [(.10, .30), (.17, .55), (.27, .80), (.31, 1.0), (.10, 1.0), (.00, .82), (-.05, .60), (-.085, .30)]
    for i in range(5): t.spoke(rounded(F_, .03, 3), i * 72, .27, .39, .12, .608, .034, .014, 'blue', PAINT, lod=2)
    t.hub(.22, .165, .11, 'white', PAINT); t.nut(.335, .070, SILVER); return t
def w_arrow():
    """Five golden arrows that point outwards, a ring of light."""
    t = Wheel('w_arrow'); t.tyre(.65, .45, .50, .40, (-.20, 0, .20), .014, .045); t.band(.5035, .868, .892, '#8CF4FF', LAMP, lod=2); t.words('FLETCH', .770, .095, 0, 'gold'); t.words('GOLD', .770, .095, 180, 'gold'); t.rim(.65, .45, .034, 'gold'); t.disc(.54, holes=20)
    for i in range(5): t.spoke([(-.062, 0), (.062, 0), (.050, .46), (.165, .46), (0, 1.0), (-.165, .46), (-.050, .46)], i * 72, .28, .40, .12, .625, .030, .012, GOLD, lod=2); t.spoke([(-.012, 0), (.012, 0), (.008, 1), (-.008, 1)], i * 72 + 36, .20, .34, .12, .62, .014, .005, '#5B616E', lod=0)
    t.hub(.23, .165, .09, GOLD); t.nut(.33, .066, 'white', PAINT); return t
WHEELS = dict(w_kart=w_kart, w_slick=w_slick, w_sport=w_sport, w_knob=w_knob, w_big=w_big, w_wire=w_wire, w_flower=w_flower, w_turbine=w_turbine, w_fin=w_fin, w_arrow=w_arrow)
