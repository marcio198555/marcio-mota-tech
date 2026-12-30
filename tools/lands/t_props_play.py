"""Things of clay for the games on the island (5.0): the raft, its flags, the race. Same kit as the toys: x right, y up, z towards the player."""
from toykit import *
import random
def dock():
    """A tile of the raft: three planks on a white float. The wood is at y = 0, the tile reaches from -1 to 1 in x and z."""
    t = Toy('dock'); t.lump('white', box((0, -.52, 0), (.955, .36, .955), .16), rough=.004, paint=[('ice', [box((0, -.86, 0), (1.2, .16, 1.2), .05)], .08)])
    for i, x in enumerate((-.645, 0, .645)): t.lump(('#F3DDB0', '#EFD4A0', '#F6E3BC')[i], box((x, -.095, 0), (.300, .095, .965), .055), rough=.006, freq=4, paint=[('#DDB67C', [box((x + .11 * (i - 1), 0, .1), (.010, .2, .55), .008), box((x - .12, 0, -.3), (.008, .2, .38), .006)], .012)])
    for x in (-.645, 0, .645): [t.lump('#B98A55', ell((x, .002, z), (.042, .016, .042)), rough=0, solid=False) for z in (-.80, .80)]
    return t
def flagpole():
    """A striped pole with a little flag that stands at the corners of the raft."""
    t = Toy('flagpole'); t.lump('white', cap((0, -1, 0), (0, .62, 0), .050, .042), rough=0, paint=[('coral', [box((0, y, 0), (.2, .085, .2), .01) for y in (-.82, -.48, -.14, .20, .54)], .02)]); t.lump('gold', ball((0, .70, 0), .085), rough=0, mat='gloss')
    t.lump('yellow', pil((.33, .38, 0), [(-.30, -.20), (.30, -.02), (.30, .02), (-.30, .20)], .020, .035), rough=.002); return t
def marker():
    """A big clay arrow that hangs over a place and points down at it."""
    t = Toy('marker'); t.lump('#FFC22E', ext((0, 0, 0), [(-.30, .92), (.30, .92), (.30, .10), (.74, .10), (0, -.92), (-.74, .10), (-.30, .10)], .16, .13), rough=.006, k=.05, paint=[('#FFE28A', [box((0, .9, 0), (.5, .16, .5), .05)], .2)]); return t
def star():
    t = Toy('star'); P = [((.92 if i % 2 == 0 else .44) * math.sin(i * math.pi / 5), (.92 if i % 2 == 0 else .44) * math.cos(i * math.pi / 5)) for i in range(10)]; t.lump('#FFC62F', pil((0, 0, 0), P, .10, .20), rough=.004, mat='gloss', paint=[('#FFE58A', [ball((-.2, .4, .2), .3)], .25)]); return t
def cork():
    """A round float with a rope, for the edge of the track and as an obstacle."""
    t = Toy('cork'); t.lump('coral', ell((0, -.35, 0), (.62, .62, .62)), k=.05, rough=.004, paint=[('white', [box((0, -.35, 0), (1, .20, 1), .02)], .02)]); t.lump('white', cap((0, .1, 0), (0, .55, 0), .07), ball((0, .62, 0), .11), rough=0); return t
def crate():
    t = Toy('crate'); t.lump('dune', box((0, -.42, 0), (.56, .56, .56), .07), rough=.006); [t.lump('tan', box((sx * .47, -.42, .57), (.085, .55, .03), .025), box((sx * .47, -.42, -.57), (.085, .55, .03), .025), rough=.004) for sx in (1, -1)]; [t.lump('tan', box((0, -.42 + sy * .47, s * .57), (.55, .085, .03), .025), rough=.004) for sy in (1, -1) for s in (1, -1)]
    [t.lump('tan', box((s * .57, -.42 + sy * .47, 0), (.03, .085, .55), .025), rough=.004) for sy in (1, -1) for s in (1, -1)]; return t
def kart(c='red', d='white'):
    """A little racing car without a driver: whoever wants sits down in the middle. It looks at the player."""
    t = Toy('kart'); t.lump(c, box((0, -.60, .10), (.44, .15, .86), .13), ell((0, -.52, .86), (.36, .20, .34)), k=.12, rough=.005, paint=[(d, [box((0, -.4, .7), (.10, .4, .8), .02)], .02)]); t.lump(c, both(box((.52, -.60, -.05), (.13, .16, .46), .10)), k=.08, rough=.005); t.lump('ink', ell((0, -.44, -.18), (.40, .20, .42)), rough=.003, solid=False)
    for x, z, r, w in ((.66, .62, .25, .13), (.70, -.62, .32, .16)):
        for s in (1, -1): t.lump('ink', cyl((s * x, -1 + r, z), r, w, .07, (0, 0, 90)), rough=.003); t.lump('gold', cyl((s * (x + w * .72), -1 + r, z), r * .5, w * .45, .03, (0, 0, 90)), rough=.002)
    t.lump(d, box((0, -.02, -.98), (.66, .035, .17), .03), rough=0); t.lump(c, both(box((.62, -.10, -.98), (.035, .15, .20), .03), cap((.30, -.45, -.86), (.30, -.05, -.98), .045)), rough=0); t.lump('steel', both(cyl((.24, -.56, -.92), .085, .14, .03, (90, 0, 0))), mat='metal', rough=0); t.lump('lemon', both(ell((.22, -.50, 1.14), (.085, .075, .04))), mat='light', rough=0); return t
def sign_(c, turn):
    """A big arrow that stands across the road, seen by the one who drives towards it. Its middle is at y = -1: there it turns. turn: quarter turns to the right (0: up)."""
    t = Toy('way'); a = math.radians(-90 * turn); R = lambda P: [(x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for x, y in P]; A = [(-.30, -.88), (.30, -.88), (.30, -.02), (.80, -.02), (0, .92), (-.80, -.02), (-.30, -.02)]; W = [(-.43, -1.02), (.43, -1.02), (.43, -.16), (1.08, -.16), (0, 1.13), (-1.08, -.16), (-.43, -.16)]
    t.lump('white', ext((0, -1, 0), R(W), .085, .075), rough=.003); t.lump(c, ext((0, -1, 0), R(A), .20, .11), mat='light', rough=.004, k=.04); return t
def pile():
    """A striped pole that carries the road."""
    t = Toy('pile'); t.lump('white', cap((0, -1, 0), (0, .96, 0), .085, .075), rough=0, paint=[('coral', [box((0, y, 0), (.3, .09, .3), .01) for y in (-.72, -.32, .08, .48, .88)], .02)]); t.lump('white', cyl((0, .95, 0), .15, .05, .03), rough=0); return t
def bend(k=1):
    """A board at a bend: two arrow heads that point to the right (k = 1) or to the left, for the one who drives towards it."""
    t = Toy('bend'); t.lump('white', box((0, -.18, 0), (.98, .42, .07), .10), rough=.003, paint=[('#FFE9C0', [box((0, -.62, 0), (1.2, .12, .3), .04)], .05)]); [t.lump('royal', cap((s * .62, -1, 0), (s * .62, -.4, 0), .055), rough=0) for s in (1, -1)]
    C = [(-.17, .33), (.02, .33), (.22, 0), (.02, -.33), (-.17, -.33), (.03, 0)]
    for x in (-.58, 0, .58): t.lump('coral', ext((x, -.18, 0), [(k * a, b) for a, b in (C if k > 0 else C[::-1])], .11, .02), rough=0, k=.02)
    return t
def balloons():
    """Three balloons on their strings; they hang at a pole or over the start."""
    t = Toy('balloons')
    for x, y, z, c in ((-.42, .28, .05, 'coral'), (.40, .34, -.05, 'sky'), (0, .60, .12, 'yellow')): t.lump(c, ell((x, y, z), (.30, .36, .30)), ball((x, y - .37, z), .05), k=.03, rough=.002, mat='gloss'); t.lump('white', cap((x, y - .4, z), (0, -.9, 0), .014), rough=0, solid=False)
    return t
def eye():
    """An eye of the crawling arrows of the littlest ones: it looks up at the one who holds the phone."""
    t = Toy('eye'); d = (0, .62, .785); at = lambda r, x=0, y=0: (d[0] * r + x, d[1] * r + y * .785, d[2] * r - y * .62)
    t.lump('white', ball((0, 0, 0), .92), rough=0, mat='gloss'); t.lump('ink', ball(at(.47), .56), rough=0, mat='gloss', solid=False); t.lump('white', ball(at(.90, .21, .21), .165), rough=0, mat='light', solid=False); return t
def lid(c):
    """The same eye, closed: clay in the colour of the arrow with a dark line."""
    t = Toy('lid'); d = (0, .62, .785); P = []
    for i in range(7):
        a = math.radians(-54 + 18 * i); x = .66 * math.sin(a); y = -.30 - .20 * math.cos(a); r = math.sqrt(max(.01, .90 - x * x - y * y)); P.append((x, d[1] * r + y * .785, d[2] * r - y * .62))
    t.lump(c, ball((0, 0, 0), .94), rough=0); t.lump('ink', *[cap(P[i], P[i + 1], .085) for i in range(6)], k=.02, rough=0, solid=False); return t
def pad():
    """A stone on which an arrow of the littlest ones lies: its top is at y = 0, it reaches from -1 to 1."""
    t = Toy('pad'); t.lump('#FFF3D2', box((0, -.16, 0), (.93, .16, .93), .15), rough=.006, freq=3, paint=[('#FBE4B4', [box((0, -.02, 0), (.62, .10, .62), .12)], .10)]); return t
def float_(c):
    """One balloon on its string: a toy hangs on it."""
    t = Toy('float'); t.lump(c, ell((0, .42, 0), (.43, .52, .43)), k=.02, rough=.002, mat='gloss', paint=[('white', [ell((-.17, .68, .32), (.07, .12, .12), (0, 0, 24))], .06)]); t.lump(c, ball((0, -.12, 0), .055), k=0, rough=0)
    t.lump('white', tube(curve([(0, -.16, 0, .015), (.04, -.44, 0, .015), (-.04, -.72, 0, .015), (0, -.98, 0, .015)])), rough=0, solid=False); return t
def key_(c):
    """A stone that sounds: a white note on it. Its top is at y = 0."""
    t = Toy('key'); t.lump(c, box((0, -.16, 0), (.93, .17, .93), .22), rough=.005, freq=3)
    t.lump('white', ell((-.16, .01, .32), (.25, .045, .18), (0, 24, 0)), box((.055, .01, -.08), (.045, .040, .42), .02), box((.20, .01, -.42), (.18, .040, .08), .03, (0, -28, 0)), k=.02, rough=0, solid=False); return t
def hide():
    """A bush with flowers: somebody sits behind it."""
    t = Toy('hide'); t.lump('#3FA94B', ell((-.46, -.48, 0), (.50, .52, .42)), ell((.46, -.46, .02), (.50, .54, .42)), ell((0, -.22, -.02), (.58, .62, .44)), k=.10, rough=.022, freq=6, paint=[('#63C45A', [ell((-.40, -.18, .20), (.34, .22, .3)), ell((.10, .16, .22), (.40, .24, .3)), ell((.52, -.12, .20), (.28, .22, .3))], .16)])
    for i, (x, y, z, c) in enumerate(((-.52, -.40, .42, 'pink'), (.02, -.08, .47, 'white'), (.50, -.30, .45, 'yellow'), (-.20, -.66, .46, 'coral'), (.30, -.70, .46, 'lilac'))): t.lump(c, *[ell((x + .085 * math.sin(q), y + .085 * math.cos(q), z), (.060, .060, .032)) for q in (0, 1.2566, 2.513, 3.77, 5.03)], k=.012, rough=0, solid=False); t.lump('gold' if c != 'yellow' else 'orange', ball((x, y, z + .02), .045), rough=0, solid=False)
    return t
def meadow():
    """The little round meadow of the littlest ones: its grass is at y = 0, it reaches from -1 to 1; the front looks at the player."""
    rnd = random.Random(5); t = Toy('meadow')
    t.lump('#F4D79C', cyl((0, -.175, 0), .985, .085, .075), k=.05, rough=.005, freq=4)
    t.lump('#58A944', cyl((0, -.075, 0), .915, .075, .055), k=.05, rough=.005, freq=5, paint=[('#6CBB50', [ell((x, 0, z), (r, .2, r * .8)) for x, z, r in ((-.45, .35, .30), (.42, -.40, .34), (.30, .62, .22), (-.55, -.45, .24))], .16), ('#4B9A3C', [ell((x, 0, z), (r, .2, r * .7)) for x, z, r in ((.62, .20, .20), (-.20, -.62, .22), (-.66, .02, .16), (.05, .80, .16))], .14)])
    for i in range(30):
        a = i * 2.39996; r = .80 + .075 * rnd.random(); x, z = r * math.sin(a), r * math.cos(a)
        if z > .52 and abs(x) < .62: continue
        c = ('white', 'yellow', 'pink', 'coral', 'lilac')[i % 5]; y = .030
        t.lump(c, *[ell((x + .019 * math.sin(q), y, z + .019 * math.cos(q)), (.014, .008, .014)) for q in (0, 1.2566, 2.513, 3.77, 5.03)], k=.004, rough=0, solid=False); t.lump('gold' if c != 'yellow' else 'orange', ball((x, y + .006, z), .010), rough=0, solid=False); t.lump('#4FAE3A', cap((x, -.01, z), (x, y, z), .004), rough=0, solid=False)
    for i in range(26):
        a = rnd.random() * 6.283; r = .50 + .36 * rnd.random(); x, z = r * math.sin(a), r * math.cos(a)
        if abs(x) < .50 and -.62 < z < .66: continue
        t.lump('#479A36', *[cap((x, -.01, z), (x + .022 * math.sin(q + i), .042 + .014 * rnd.random(), z + .022 * math.cos(q + i)), .006, .002) for q in (0, 2.1, 4.2)], k=.004, rough=0, solid=False)
    # in front of the dancers: a flower bed
    for i in range(22):
        x = -.60 + 1.20 * ((i * .618034) % 1) + .03 * rnd.random(); z = .70 + .17 * rnd.random()
        if math.hypot(x, z) > .885 or math.hypot(x, z) < .70: continue
        c = ('white', 'pink', 'yellow', 'coral', 'lilac', 'white')[i % 6]; y = .050 + .016 * rnd.random(); q0 = rnd.random() * 6
        t.lump(c, *[ell((x + .027 * math.sin(q + q0), y, z + .027 * math.cos(q + q0)), (.019, .010, .019)) for q in (0, 1.2566, 2.513, 3.77, 5.03)], k=.005, rough=0, solid=False); t.lump('gold' if c != 'yellow' else 'orange', ball((x, y + .009, z), .014), rough=0, solid=False); t.lump('#4FAE3A', cap((x, -.01, z), (x, y, z), .005), rough=0, solid=False)
    for i in range(16):
        x = -.62 + 1.24 * ((i * .7548777) % 1); z = .69 + .19 * rnd.random()
        if math.hypot(x, z) > .885: continue
        t.lump('#479A36', *[cap((x, -.01, z), (x + .026 * math.sin(q + i), .058 + .02 * rnd.random(), z + .026 * math.cos(q + i)), .008, .003) for q in (0, 2.1, 4.2)], k=.004, rough=0, solid=False)
    for x, z, h in ((.40, .74, .07), (.47, .78, .05), (-.44, .77, .06)): t.lump('cream', cap((x, -.01, z), (x, h * .7, z), .016, .013), k=0, rough=0, solid=False); t.lump('red', ell((x, h * .8, z), (.040, .028, .040)), keep(half((x, h * .72, z), (0, 1, 0)), .006), k=0, rough=0, solid=False, paint=[('white', [ball((x + .018 * math.sin(a), h * .8 + .022, z + .020 * math.cos(a)), .008) for a in (0, 2.1, 4.2)], .002)])
    for x, z, r in ((-.86, .30, .060), (-.80, .40, .042), (.88, -.10, .055), (.82, .36, .048), (.10, -.90, .050), (-.62, -.70, .05)): t.lump('steel', ell((x, .0, z), (r, r * .62, r * .9)), rough=.006)
    for x, z, r in ((-.74, -.50, .115), (.70, -.56, .13), (.56, -.70, .085)): t.lump('#4DB83F', ell((x, .055, z), (r, r * .85, r)), ell((x + r * .6, .03, z + r * .3), (r * .7, r * .6, r * .7)), k=.05, rough=.006)
    return t
def arch():
    """The gate over the start: two pillars and a beam with arrows on it."""
    t = Toy('arch'); [t.lump('white', box((s * .92, -.30, 0), (.075, .70, .075), .05), rough=.004, paint=[('coral', [box((s * .92, y, 0), (.2, .09, .2), .01) for y in (-.86, -.5, -.14, .22)], .02)]) for s in (1, -1)]
    t.lump('royal', box((0, .52, 0), (1.04, .19, .10), .09), rough=.005); [t.lump('yellow', ext((x, .52, s * .10), [(-.17, .055), (.02, .055), (.02, .125), (.19, 0), (.02, -.125), (.02, -.055), (-.17, -.055)], .02, .012), rough=0) for x in (-.62, 0, .62) for s in (1, -1)]; [t.lump('gold', ball((s * .92, .80, 0), .10), rough=0, mat='gloss') for s in (1, -1)]; return t
TONES = ('#FF4B5C', '#FF9330', '#FFCB1F', '#2FC96B', '#38B6F5', '#4668F0', '#9A5BFF', '#FF6FB5')
PROPS = dict(hide=hide, **{f'key{i}': (lambda c=c: key_(c)) for i, c in enumerate(TONES)}, **{f'float{i}': (lambda c=c: float_(c)) for i, c in enumerate(('#FF4568', '#1C98FF', '#12BE76', '#FFC400', '#9A5BFF', '#FF8630'))}, dock=dock, flagpole=flagpole, marker=marker, star=star, cork=cork, crate=crate, arch=arch, pile=pile, bend=bend, bend2=lambda: bend(-1), balloons=balloons, eye=eye, pad=pad, meadow=meadow, **{f'lid{i}': (lambda c=c: lid(c)) for i, c in enumerate(('#FF4568', '#1C98FF', '#12BE76', '#FFC400', '#9A5BFF', '#FF8630'))},
    kart0=lambda: kart('red', 'white'), kart1=lambda: kart('blue', 'white'), kart2=lambda: kart('green', 'yellow'), kart3=lambda: kart('yellow', 'orange'),
    way0=lambda: sign_('#22C55E', 0), way1=lambda: sign_('#2E9BFF', 1), way2=lambda: sign_('#F43F5E', 2), way3=lambda: sign_('#2E9BFF', 3), gold0=lambda: sign_('#FFB800', 0), gold1=lambda: sign_('#FFB800', 1), gold2=lambda: sign_('#FFB800', 2), gold3=lambda: sign_('#FFB800', 3))
