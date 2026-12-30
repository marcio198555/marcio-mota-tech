"""Things of clay that belong to the island (5.0). Same kit as the toys: x right, y up, z towards the player, standing on y = -1."""
from toykit import *
def pine():
    t = Toy('pine'); t.lump('brown', cap((0, -1, 0), (0, -.55, 0), .10, .09), rough=.01)
    t.lump('forest', cone((0, -.38, 0), .60, .16, .24, .10), cone((0, .04, 0), .48, .12, .22, .09), cone((0, .44, 0), .35, .03, .24, .07), k=.05, rough=.02, freq=6, paint=[('leaf', [cone((0, -.52, 0), .75, .5, .07, .05), cone((0, -.10, 0), .62, .4, .07, .05), cone((0, .28, 0), .5, .3, .07, .05)], .12)]); return t
def palm():
    t = Toy('palm'); P = curve([(-.26, -1, 0, .13), (-.16, -.55, 0, .105), (.02, -.02, 0, .09), (.16, .46, 0, .082)], 7); t.lump('tan', tube(P, .02), *[ball((x, y, z), r * 1.17, k=.03) for x, y, z, r in P[::3]], k=.03, rough=.008)
    for i in range(7):
        a = i * 2 * math.pi / 7 + .2; c, s = math.cos(a), math.sin(a); L_ = .74 if i % 2 else .82; B = lambda u: (.16 + c * L_ * u, .50 + .26 * math.sin(u * 2.5) - .34 * u * u, s * L_ * u)
        t.lump('green' if i % 2 else 'leaf', tube([(*B(u), .035 + .085 * math.sin(math.pi * min(1, u * .9 + .08))) for u in np.linspace(.04, 1, 9)], .02), k=.02, rough=.004, paint=[('lime', [ball((.16 + c * .45, .84, s * .45), .24)], .22)])
    for a in (.4, 2.6, 4.6): t.lump('brown', ball((.16 + .10 * math.cos(a), .42, .10 * math.sin(a)), .072), rough=.004)
    return t
def bush(c='green', d='lime', berry=None):
    t = Toy('bush'); t.lump(c, ball((0, -.62, 0), .46), ball((-.42, -.74, .08), .30), ball((.40, -.70, .04), .34), ball((.10, -.72, .36), .30), ball((-.12, -.70, -.32), .32), k=.10, rough=.02, freq=6, paint=[(d, [ball((-.10, -.26, .10), .36), ball((.45, -.42, .1), .18)], .24)])
    if berry:
        for i in range(9): a = i * 2.4; y = -.52 + .20 * math.sin(i * 1.7); r = .44 - .12 * abs(y + .55); t.lump(berry, ball((r * math.cos(a), y, r * math.sin(a)), .055), rough=0, mat='gloss')
    return t
def rock(seed=0, c='#A79B90', d='#C9BDAE'):
    t = Toy('rock'); r = np.random.RandomState(seed); t.lump(c, *[ell((r.uniform(-.34, .34), -.78 + r.uniform(-.06, .16), r.uniform(-.30, .30)), (r.uniform(.30, .50), r.uniform(.22, .42), r.uniform(.28, .46)), (r.uniform(-20, 20), r.uniform(0, 90), r.uniform(-20, 20))) for _ in range(4)], k=.07, rough=.03, freq=4, paint=[(d, [box((0, -.30, 0), (2, .16, 2))], .3), ('leaf', [ball((.30, -.98, .30), .20)], .12)]); return t
def reeds():
    t = Toy('reeds'); r = np.random.RandomState(3)
    for i in range(7): a, u = i * 2.4, .10 + .05 * i; x, z = u * math.cos(a), u * math.sin(a); h = r.uniform(.2, .75); t.lump('leaf' if i % 2 else 'green', tube(curve([(x, -1, z, .035), (x * 1.3, -.4, z * 1.3, .028), (x * 1.9, h - .15, z * 1.9, .012)], 6)), rough=0)
    for x, z, h in ((.10, .02, .62), (-.14, .10, .40)): t.lump('green', cap((x, -1, z), (x, h - .1, z), .018, .016), rough=0); t.lump('brown', cap((x, h - .12, z), (x, h + .16, z), .052), rough=.004)
    return t
def lamp(lit=True):
    """A street lamp: its glass shines by night (material light)."""
    t = Toy('lamp'); t.lump('navy', cone((0, -.94, 0), .17, .10, .06, .02), cap((0, -.95, 0), (0, .42, 0), .042, .034), tor((0, -.60, 0), .055, .022), k=.02, rough=0); t.lump('navy', cone((0, .86, 0), .22, .05, .07, .02), ball((0, .97, 0), .035), cone((0, .47, 0), .09, .14, .035, .015), k=.01, rough=0); t.lump('#FFD98A', cone((0, .66, 0), .125, .17, .16, .03), rough=0, mat='light', solid=False); return t
def bridge():
    """An arched bridge along x."""
    t = Toy('bridge'); arch = lambda x: -.80 + .34 * (1 - (x / 1.05) ** 2)
    for i in range(11): x = -1.0 + i * .2; s = -math.degrees(math.atan(-.68 * x / 1.1)); t.lump('tan' if i % 2 else 'dune', box((x, arch(x), 0), (.088, .035, .42), .022, (0, 0, -s)), rough=.004)
    for z in (.40, -.40):
        t.lump('brown', tube([(x, arch(x) + .34, z, .036) for x in np.linspace(-1.02, 1.02, 13)]), rough=.003); [t.lump('brown', cap((x, arch(x) - .05, z), (x, arch(x) + .36, z), .04), rough=.003) for x in (-1.0, -.5, 0, .5, 1.0)]
    return t
def jetty():
    """A landing stage along z, away from the shore."""
    t = Toy('jetty')
    for i in range(13): z = -1.25 + i * .21; t.lump('tan' if i % 3 else 'dune', box((.012 * math.sin(i * 5.1), -.56, z), (.33, .032, .088), .018, (0, 2.2 * math.sin(i * 3.3), 0)), rough=.004)
    for z in (-1.15, -.35, .45, 1.2):
        for x in (.31, -.31): t.lump('brown', cap((x, -1.35, z), (x, -.40 if z < 1 else -.28, z), .052, .048), rough=.006)
    for x in (.31, -.31): t.lump('cream', tor((x, -.33, 1.2), .058, .018), rough=0)
    return t
def garland(n=9, w=1.0):
    """Two poles with coloured lights between them, along x."""
    t = Toy('garland')
    for x in (-w, w): t.lump('cream', cap((x, -1, 0), (x, .42, 0), .034, .028), rough=0, paint=[('coral', [box((x, y, 0), (.1, .07, .1), .01) for y in (-.7, -.35, 0, .35)], .02)]); t.lump('yellow', ball((x, .46, 0), .055), rough=0)
    S = lambda x: .40 - .26 * (1 - (x / w) ** 2); t.lump('navy', tube([(x, S(x), 0, .017) for x in np.linspace(-w, w, 11)]), rough=0)
    for i in range(n): x = -w + (i + 1) * 2 * w / (n + 1); t.lump(('#FF7F72', '#FFD166', '#7EF0DC', '#D3BDFF', '#FF9DC2')[i % 5], ell((x, S(x) - .085, 0), (.052, .070, .052)), rough=0, mat='light', solid=False)
    return t
def bench():
    t = Toy('bench'); [t.lump('dune', box((0, -.66, z), (.50, .028, .055), .02), rough=.003) for z in (-.09, .04, .17)]; [t.lump('dune', box((0, y, -.20), (.50, .05, .024), .02, (-10, 0, 0)), rough=.003) for y in (-.46, -.31)]
    for x in (-.40, .40): t.lump('navy', cap((x, -1, .17), (x, -.68, .16), .032), cap((x, -1, -.13), (x, -.26, -.23), .032), k=.02, rough=0)
    return t
def fence():
    t = Toy('fence'); [t.lump('cream', box((x, -.70, 0), (.060, .30, .026), .022), cone((x, -.37, 0), .062, .006, .035, .008), k=.02, rough=0) for x in (-.72, -.36, 0, .36, .72)]; [t.lump('cream', box((0, y, -.03), (.92, .034, .018), .012), rough=0) for y in (-.82, -.55)]; return t
def parasol():
    t = Toy('parasol'); R = rotm((0, 0, -13)); at = lambda x, y, z: tuple(np.array([0, -1, 0]) + R @ np.array([x, y, z])); t.lump('cream', cap(at(0, 0, 0), at(0, 1.72, 0), .026), rough=0)
    t.lump('coral', *[ell(at(0, 1.42, 0), (.78, .44, .78), R)], keep(half(at(0, 1.46, 0), tuple(R @ np.array([0, -1, 0]))), .02), k=.02, rough=0, paint=[('white', [box(at(.5 * math.cos(a), 1.6, .5 * math.sin(a)), (.62, .6, .16), .01, R @ rotm((0, -math.degrees(a), 0))) for a in (0, math.pi / 3, 2 * math.pi / 3)], .015)]); t.lump('yellow', ball(at(0, 1.90, 0), .05), rough=0); return t
def towel():
    t = Toy('towel'); t.lump('sky', box((0, -.975, 0), (.44, .018, .82), .015), rough=.004, paint=[('white', [box((0, -.96, z), (.6, .1, .055), .01) for z in (-.6, -.3, 0, .3, .6)], .012)]); t.lump('yellow', cap((-.28, -.93, -.62), (.28, -.93, -.62), .075), rough=.004); return t
def sign():
    t = Toy('sign'); t.lump('brown', cap((0, -1, 0), (0, .06, 0), .05, .045), rough=.006); t.lump('dune', ext((.10, -.10, .055), [(-.42, -.15), (.36, -.15), (.56, 0), (.36, .15), (-.42, .15)], .035, .02), rough=.004, paint=[('coral', [box((.02, -.10, .1), (.26, .022, .06), .01), ext((.32, -.10, .1), [(-.02, -.085), (.12, 0), (-.02, .085)], .06, .005)], .01)]); return t
def lily():
    t = Toy('lily'); t.lump('green', cyl((0, -.97, 0), .36, .018, .015), cut(box((.28, -.97, .05), (.18, .1, .035), .01, (0, 14, 0)), .01), k=.01, rough=.003, paint=[('lime', [cyl((0, -.96, 0), .12, .05)], .12)]); [t.lump('pink', ell((.10 * math.cos(a) - .05, -.88, .10 * math.sin(a)), (.085, .065, .045), (0, -math.degrees(a), 26)), rough=0) for a in np.arange(6) * 1.047]; t.lump('yellow', ball((-.05, -.86, 0), .045), rough=0); return t
def drum():
    """The round stage in the middle of the village: two steps of wood with a coloured rim."""
    t = Toy('drum'); t.lump('dune', cyl((0, -.90, 0), .98, .10, .03), rough=.004, paint=[('tan', [box((x, -.80, 0), (.022, .1, 1.2), .005) for x in np.linspace(-.8, .8, 6)], .008), ('coral', [tor((0, -.80, 0), .93, .05)], .012)]); [t.lump('yellow', ball((.985 * math.cos(a), -.90, .985 * math.sin(a)), .045), rough=0, mat='light', solid=False) for a in np.arange(18) * 2 * math.pi / 18]; return t
def cottage(wall='cream', roof='coral', door='teal'):
    """A little house of the village: its windows shine by night."""
    t = Toy('cottage'); t.lump(wall, box((0, -.55, 0), (.60, .46, .48), .07), ext((0, 0, 0), [(-.60, -.14), (.60, -.14), (0, .46)], .47, .05), k=.03, rough=.008)
    for s in (1, -1): t.lump(roof, box((s * .37, .20, 0), (.52, .055, .64), .05, (0, 0, s * -43)), rough=.012, freq=9)
    t.lump(roof, cap((0, .55, -.62), (0, .55, .62), .062), rough=.006); t.lump('dune', box((.34, .48, -.24), (.085, .24, .085), .03), rough=.01); t.lump('tan', box((.34, .72, -.24), (.115, .035, .115), .03), rough=.004)
    t.lump(door, box((0, -.70, .49), (.145, .28, .035), .05), rough=.004); t.lump('yellow', ball((.085, -.72, .535), .024), rough=0); t.lump('tan', box((0, -.985, .60), (.22, .02, .12), .02), rough=.004)
    for x, z, w, d in ((.37, .485, .11, .03), (-.37, .485, .11, .03), (.605, .06, .03, .12), (-.605, .06, .03, .12)): t.lump('#FFD27A', box((x, -.50, z), (w, .125, d), .025), rough=0, mat='light', solid=False); q = 1.0 if w > d else 0; t.lump('white', box((x + (0 if q else math.copysign(.022, x)), -.50, z + .022 * q), (.012 if q else .014, .13, .014 if q else .012), .008), box((x + (0 if q else math.copysign(.022, x)), -.50, z + .022 * q), (w if q else .014, .012, .014 if q else d), .008), k=0, rough=0)
    t.lump('#FFD27A', ball((0, .10, .50), .085), rough=0, mat='light', solid=False); return t
def lighthouse():
    t = Toy('lighthouse'); t.lump('#B7ADA0', ell((0, -.98, 0), (.50, .14, .48)), ell((.26, -.96, .20), (.26, .12, .24)), ell((-.28, -.96, -.12), (.26, .12, .26)), k=.06, rough=.025)
    t.lump('white', cone((0, -.28, 0), .27, .165, .60, .03), rough=.006, paint=[('red', [box((0, y, 0), (.5, .115, .5), .01) for y in (-.62, -.16)], .012)]); t.lump('navy', cyl((0, .345, 0), .235, .022, .015), tor((0, .455, 0), .225, .013), *[cap((.225 * math.cos(a), .35, .225 * math.sin(a)), (.225 * math.cos(a), .455, .225 * math.sin(a)), .011) for a in np.arange(10) * .6283], k=.005, rough=0)
    t.lump('#FFE9A8', cyl((0, .50, 0), .115, .115, .03), rough=0, mat='light', solid=False); t.lump('red', cone((0, .72, 0), .185, .02, .10, .03), ball((0, .84, 0), .035), k=.02, rough=0); t.lump('brown', box((0, -.76, .265), (.075, .12, .03), .04), rough=0); [t.lump('#FFD27A', box((0, y, z), (.036, .055, .02), .02), rough=0, mat='light', solid=False) for y, z in ((-.36, .232), (.06, .195))]; return t
def portal():
    """The mouth of the tunnel, looking along z."""
    t = Toy('portal'); B = []
    for i in range(9): a = math.pi * i / 8; B.append(box((.60 * math.cos(a), -.30 + .60 * math.sin(a), 0), (.135, .115, .15), .045, (0, 0, math.degrees(a))))
    t.lump('#B7ADA0', *B, k=.012, rough=.012); t.lump('#A79B90', *[box((s * .60, y, 0), (.14, .105, .15), .045) for s in (1, -1) for y in (-.92, -.71, -.50)], k=.012, rough=.012)
    t.lump('#8E8279', box((0, .10, -.11), (1.0, .42, .05), .05), cut(cyl((0, -.30, -.1), .52, .4, .01, (90, 0, 0)), .02), rough=.02); t.lump('bead', cyl((0, -.30, -.10), .56, .02, .005, (90, 0, 0)), box((0, -.68, -.10), (.56, .38, .02), .005), k=0, rough=0); return t
def rail():
    """A piece of track along z: 2 long, 1 = half the distance of its ends."""
    t = Toy('rail'); [t.lump('brown', box((0, -.955, z), (.46, .040, .085), .03), rough=.004) for z in (-.75, -.25, .25, .75)]; [t.lump('steel', cap((s * .27, -.885, -1.02), (s * .27, -.885, 1.02), .034), rough=0, mat='metal') for s in (1, -1)]; return t
def farisle(seed=1):
    t = Toy('farisle'); r = np.random.RandomState(seed); t.lump('sand', ell((0, -1.0, 0), (1.0, .05, .62)), rough=.01); t.lump('green', *[ell((r.uniform(-.55, .55), -1.0, r.uniform(-.25, .25)), (r.uniform(.24, .46), r.uniform(.18, .42), r.uniform(.22, .36))) for _ in range(5)], k=.10, rough=.02, paint=[('leaf', [box((0, -1.0, 0), (2, .08, 2))], .2)]); return t
def sandcastle():
    t = Toy('sandcastle'); P = ((0, 0, .26, .55), (.42, .20, .17, .34), (-.42, .16, .17, .38), (.24, -.38, .16, .30), (-.26, -.36, .16, .32)); t.lump('sand', ell((0, -1.0, 0), (.85, .10, .75)), *[cone((x, -1 + h, z), r * 1.1, r * .86, h, .04) for x, z, r, h in P], k=.04, rough=.012, freq=9); [t.lump('sand', *[box((x + r * .72 * math.cos(a), -1 + 2 * h + .02, z + r * .72 * math.sin(a)), (.036, .05, .036), .012) for a in np.arange(5) * 1.2566], k=0, rough=0) for x, z, r, h in P]
    t.lump('cream', cap((0, .1, 0), (0, .52, 0), .014), rough=0); t.lump('coral', ext((.13, .42, 0), [(-.12, -.09), (.13, 0), (-.12, .09)], .012, .01), rough=0); t.lump('brown', box((0, -.72, .27), (.07, .10, .03), .05), rough=0); return t
def buoy(): t = Toy('buoy'); t.lump('red', cone((0, -.62, 0), .34, .16, .32, .06), rough=0, paint=[('white', [box((0, -.62, 0), (1, .10, 1), .01)], .012)]); t.lump('#FFD27A', ball((0, -.20, 0), .085), rough=0, mat='light', solid=False); return t
def plaza():
    """The paving of the village: three rings of stones around the stage; 1 = its radius."""
    t = Toy('plaza'); C = ('#FFE3BF', '#F9C9A6', '#FFD9AE', '#F3B99A', '#FFEBD0')
    for i, (a, b, n) in enumerate(((.40, .575, 14), (.595, .775, 20), (.795, .985, 26))):
        for k in range(n):
            u, v = 2 * math.pi * (k + .035 + .5 * (i % 2)) / n, 2 * math.pi * (k + .965 + .5 * (i % 2)) / n; P = [(b * math.sin(q), b * math.cos(q)) for q in np.linspace(u, v, 5)] + [(a * math.sin(q), a * math.cos(q)) for q in np.linspace(v, u, 4)]; t.lump(C[(k * 3 + i * 2) % 5], ext((0, -.985, 0), P, .022, .012, (-90, 0, 0)), rough=.002)
    t.lump('#E2A889', cyl((0, -.996, 0), 1.0, .012, .006), rough=0); return t
PROPS = dict(plaza=plaza, pine=pine, palm=palm, bush=bush, berry=lambda: bush('leaf', 'green', 'red'), rock=rock, rock2=lambda: rock(5, '#9A8F8B', '#BDB3A8'), reeds=reeds, lamp=lamp, bridge=bridge, jetty=jetty, garland=garland, bench=bench, fence=fence, parasol=parasol, towel=towel, sign=sign, lily=lily, drum=drum, cottage=cottage, cottage2=lambda: cottage('ice', 'royal', 'coral'), cottage3=lambda: cottage('lemon', 'violet', 'red'), lighthouse=lighthouse, portal=portal, rail=rail, farisle=farisle, farisle2=lambda: farisle(4), sandcastle=sandcastle, buoy=buoy)
