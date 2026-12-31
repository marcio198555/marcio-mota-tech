"""What stands in the valley of the mills (5.0): tall mills and their sails, a barn, straw, tulips, sunflowers, a wooden fence. Feet on y = -1. See carkit.py, toykit.py."""
from carkit import *
import toykit as K
S = (1, -1); UP, FRONT = (0, 1, 0), (0, 0, 1)
WOOD, DWOOD, STONE = '#C98B52', '#8C5A32', '#B4AA9C'
def mill(cap='#E8483F', wall='#FFF3DC'):
    """A tall mill without its sails: they are a thing of their own that turns (`sails`), their middle is at (0, .60, .46)."""
    t = Racer('mill'); t.rev([(-1.0, .500), (-.80, .478), (-.79, .455)], (0, 0, 0), UP, STONE, DULL, 28); t.rev([(-.80, .458), (.44, .300)], (0, 0, 0), UP, wall, DULL, 28)
    for y in (-.72, -.02, .34): r = .458 - (y + .80) / 1.24 * .158; t.rev([(y - .022, r + .004), (y - .018, r + .020), (y + .018, r + .018), (y + .022, r)], (0, 0, 0), UP, DWOOD, DULL, 28)
    t.rev([(-.36, .40), (-.33, .60), (-.29, .62), (-.27, .60), (-.27, .38)], (0, 0, 0), UP, WOOD, DULL, 28)       # a gallery all round
    for i in range(14): a = i * math.tau / 14; t.rod((.575 * math.sin(a), -.27, .575 * math.cos(a)), (.575 * math.sin(a), -.08, .575 * math.cos(a)), .013, c='white', m=DULL, n=5)
    t.ring((0, -.08, 0), .575, .015, UP, 'white', DULL, 28, 5); [t.rod((.42 * math.sin(a), -.58, .42 * math.cos(a)), (.56 * math.sin(a), -.35, .56 * math.cos(a)), .018, c=DWOOD, m=DULL, n=5) for a in np.arange(7) * math.tau / 7 + .2]
    t.rev([(.43, .345), (.47, .365), (.52, .355), (.66, .30), (.80, .19), (.90, .06), (.97, .035), (1.0, .0001)], (0, 0, 0), UP, cap, PAINT, 28); t.rod((0, .60, .10), (0, .60, .50), .050, c=DWOOD, m=DULL, n=9); t.ball((0, .60, .52), .062, '#FFC928', PAINT, n=9)
    for a, y in ((0, -.05), (0, .24), (2.3, .10), (-2.2, -.12), (3.6, .28)):
        r = .458 - (y + .80) / 1.24 * .158; F_ = rotm((0, math.degrees(a), 0)); p = F_ @ V3((0, y, r - .004)); t.box(p, (.062, .085, .012), .006, F_, 'white', DULL); t.box(p + F_ @ V3((0, 0, .010)), (.044, .066, .010), .004, F_, '#FFE08A', LAMP); t.box(p + F_ @ V3((0, 0, .021)), (.004, .066, .003), .001, F_, 'white', DULL); t.box(p + F_ @ V3((0, 0, .021)), (.044, .004, .003), .001, F_, 'white', DULL)
    t.box((0, -.70, .452), (.115, .20, .02), .008, None, 'white', DULL); t.plate([(-.088, -.20), (.088, -.20), (.088, .08), (.05, .145), (-.05, .145), (-.088, .08)], .022, (0, -.70, .468), None, .004, cap, PAINT); t.ball((.05, -.74, .496), .012, '#FFC928', CHROME, n=6); t.box((0, -.965, .53), (.16, .035, .07), .01, None, STONE, DULL); return t
def sails(c='#FFFFFF', edge='#E8483F'):
    """Four sails round (0, 0, 0), as long as 1."""
    t = Racer('sails')
    for i in range(4):
        F_ = rotm((0, 0, i * 90)); at = lambda x, y, z=0: tuple(F_ @ V3((x, y, z))); t.box(at(0, .49), (.020, .49, .016), .004, F_, DWOOD, DULL)
        [t.box(at(.105, .22 + .085 * j), (.105, .0075, .006), .002, F_, DWOOD, DULL) for j in range(10)]; t.box(at(.115, .605, -.006), (.088, .385, .004), .001, F_, c, DULL); t.box(at(.213, .605), (.010, .395, .010), .002, F_, DWOOD, DULL); t.box(at(.115, .965, -.004), (.090, .022, .006), .001, F_, edge, DULL)
    return t
def barn():
    """A red barn of boards: white edges, a grey roof in rows, doors with crosses on both sides, straw behind the hatch, a foot of stones."""
    t = Racer('barn'); t.most = 8500; W_ = '#FFF6E6'; REDS = ('#D23B34', '#C4342E', '#DB4A41'); P = [(-.77, -1.3), (.77, -1.3), (.77, -.16), (.50, .32), (0, .59), (-.50, .32), (-.77, -.16)]; t.plate(P, .93, (0, 0, 0), None, .004, '#9C2A25', DULL)
    top = lambda x: np.interp(abs(x), [0, .50, .77, .80], [.60, .33, -.15, -.17]); r = np.random.RandomState(5)
    for q in S:
        for i in range(20): x = -.76 + .08 * i; h = top(x) - .02; t.box((x, (h - 1.0) / 2, q * .935), (.0385, (h + 1.0) / 2, .014), .006, None, REDS[r.randint(3)], DULL)
        for i in range(23): t.box((q * .775, -.59, -.88 + .08 * i), (.014, .42, .0385), .006, None, REDS[r.randint(3)], DULL)
        t.box((0, -1.14, q * .955), (.80, .20, .02), .015, None, '#B9B2A8', DULL); t.box((q * .795, -1.14, 0), (.02, .20, .96), .015, None, '#B9B2A8', DULL)
    for a, b in ((( -.88, -.20), (-.55, .38)), ((-.57, .36), (.0, .685)), ((.0, .685), (.57, .36)), ((.55, .38), (.88, -.20))):
        a, b = V3((*a, 0)), V3((*b, 0)); d = b - a; F_ = turnto(FRONT, np.cross(FRONT, d)); L_ = np.linalg.norm(d) / 2; n = F_[:, 1] if F_[1, 1] > 0 else -F_[:, 1]; t.box((a + b) / 2, (L_ + .01, .030, 1.03), .012, F_, '#6D7690', DULL)
        [t.box((a + b) / 2 + n * .036 + V3((0, 0, z)), (L_ + .012, .012, .020), .008, F_, '#8892AE', DULL) for z in np.linspace(-.98, .98, 11)]; [t.box((a + b) / 2 + V3((0, 0, z * 1.035)), (L_ + .012, .042, .016), .008, F_, W_, DULL) for z in S]
    for q in S:
        z = q * .955; t.box((0, -.60, z), (.38, .42, .014), .006, None, W_, DULL); [t.box((s * .18, -.61, z + q * .010), (.165, .385, .014), .005, None, '#B52F29', DULL) for s in S]; [t.box((s * .18, -.61, z + q * .024), (.205, .020, .008), .002, rotm((0, 0, s * d * 66)), W_, DULL) for s in S for d in (1, -1)]
        [t.box((s * .18, -.61 + e * .375, z + q * .024), (.165, .020, .008), .002, None, W_, DULL) for s in S for e in S]; [t.box((s * .18 + e * .150, -.61, z + q * .024), (.018, .385, .008), .002, None, W_, DULL) for s in S for e in S]
        t.box((0, .17, z), (.17, .17, .014), .006, None, W_, DULL); t.box((0, .17, z + q * .010), (.130, .130, .012), .004, None, '#5A2320', DULL); t.box((0, .10, z + q * .020), (.125, .060, .03), .03, None, '#E9B84A', DULL); t.rod((0, .44, z - q * .1), (0, .44, z + q * .20), .018, c='#5B4B52', m=DULL, n=6); t.tube([(0, .44, z + q * .18), (0, .20, z + q * .18)], .008, '#F6E3C2', DULL, 5)
        [t.box((s * .765, -.60, z), (.030, .42, .024), .006, None, W_, DULL) for s in S]
    for s in S:
        for z in (-.52, 0, .52): t.box((s * .792, -.50, z), (.012, .155, .145), .004, None, W_, DULL); t.box((s * .800, -.50, z), (.010, .125, .115), .003, None, '#BFE6FF', PAINT); t.box((s * .808, -.50, z), (.006, .125, .010), .002, None, W_, DULL); t.box((s * .808, -.50, z), (.006, .010, .115), .002, None, W_, DULL)
    t.box((0, .74, .55), (.10, .10, .10), .012, None, W_, DULL); t.rev([(.83, .17), (.86, .16), (1.0, .0001)], (0, 0, .55), UP, '#6D7690', DULL, 4, crease=20); t.rod((0, .98, .55), (0, 1.26, .55), .012, c='#4A5378', m=DULL, n=5); t.plate(np.array(ARROW) * .30, .014, (0, 1.22, .55), (0, 90, -90), .003, '#FFC928', PAINT); return t
def bale():
    """Straw, rolled."""
    t = Racer('bale'); t.rev([(-.72, .0001), (-.72, .90), (-.66, .985), (-.36, 1.0), (-.33, .985), (-.30, 1.0), (.30, 1.0), (.33, .985), (.36, 1.0), (.66, .985), (.72, .90), (.72, .0001)], (0, 0, 0), (1, 0, 0), '#E6BE5C', DULL, 22, crease=50)
    for q in S: a = np.linspace(0, 5 * math.pi, 34); r = np.linspace(.10, .84, 34); t.tube([(q * .722, r_ * math.sin(b), r_ * math.cos(b)) for r_, b in zip(r, a)], .022, '#C4923A', DULL, 4)
    [t.rev([(x - .020, 1.0), (x, 1.015), (x + .020, 1.0)], (0, 0, 0), (1, 0, 0), '#F6E3A0', DULL, 22) for x in (-.33, .33)]; return t
def tulip(c='red', d='pink'):
    t = K.Toy('tulip'); t.lump('leaf', K.tube(K.curve([(.0, -1, 0, .052), (.03, -.4, .02, .045), (0, .22, 0, .042)])), k=.02, rough=0)
    for a, l in ((.6, .95), (2.7, .8), (4.7, .88)): t.lump('green', K.tube(K.curve([(.02 * math.sin(a), -1, .02 * math.cos(a), .06), (.16 * math.sin(a), -1 + l * .5, .16 * math.cos(a), .075), (.34 * math.sin(a), -1 + l, .34 * math.cos(a), .012)])), rough=0)
    t.lump(c, K.ell((0, .46, 0), (.21, .27, .21)), *[K.ell((.10 * math.sin(a), .56, .10 * math.cos(a)), (.13, .26, .13), (10 * math.cos(a), 0, -10 * math.sin(a))) for a in np.arange(3) * 2.094], k=.05, rough=.004, paint=[(d, [K.box((0, .86, 0), (.5, .10, .5))], .10)]); return t
def sunflower():
    t = K.Toy('sunflower'); t.lump('leaf', K.tube(K.curve([(.02, -1, 0, .050), (-.02, -.3, .0, .045), (0, .40, .02, .040), (0, .56, .10, .036)])), k=.02, rough=0)
    for a, y in ((.5, -.45), (3.4, -.25), (5.0, -.05)): t.lump('green', K.ell((.18 * math.sin(a), y, .18 * math.cos(a)), (.20, .035, .11), (0, math.degrees(a) - 90, 22)), rough=0)
    R_ = rotm((-20, 0, 0)); at = lambda x, y, z: tuple(np.array([0, .62, .14]) + R_ @ np.array([x, y, z])); t.lump('yellow', *[K.ell(at(math.sin(a) * .27, math.cos(a) * .27, 0), (.075, .155, .022), R_ @ rotm((0, 0, -math.degrees(a)))) for a in np.arange(14) * math.tau / 14], k=.012, rough=0, paint=[('orange', [K.ball(at(0, 0, 0), .20)], .08)]); t.lump('cocoa', K.ell(at(0, 0, .02), (.185, .185, .065), R_), rough=.015, freq=20); return t
def fence():
    """Two units of a wooden fence, white."""
    t = Racer('fence'); [t.box((q * .5, -.52, 0), (.055, .50, .055), .015, None, '#FFFDF4', DULL) for q in S]; [t.box((0, y, .035), (1.0, .055, .022), .01, None, '#FFFDF4', DULL) for y in (-.62, -.24)]; return t
def signpost():
    """Two arrows of wood on a post."""
    t = Racer('signpost'); t.rod((0, -1, 0), (0, .9, 0), .06, c=DWOOD, m=DULL, n=8); A = [(-.62, -.15), (.42, -.15), (.68, 0), (.42, .15), (-.62, .15)]
    for y, a, c in ((.62, 8, '#F2C079'), (.24, 190, '#E5A95F')): t.plate(A, .06, (0, y, .06), (0, a, 0), .012, c, DULL); t.plate(np.array(ARROW) * .24, .07, tuple(V3((0, y, .06)) + rotm((0, a, 0)) @ V3((.22, 0, .006))), rotm((0, a, 0)) @ rotm((0, 0, -90)), .004, '#7A4A28', DULL)
    return t
