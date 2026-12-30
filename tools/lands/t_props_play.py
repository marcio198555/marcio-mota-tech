"""Things of clay for the games on the island (5.0): the raft, its flags, the race. Same kit as the toys: x right, y up, z towards the player."""
from toykit import *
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
def arch():
    """The gate over the start: two pillars and a beam with arrows on it."""
    t = Toy('arch'); [t.lump('white', box((s * .92, -.30, 0), (.075, .70, .075), .05), rough=.004, paint=[('coral', [box((s * .92, y, 0), (.2, .09, .2), .01) for y in (-.86, -.5, -.14, .22)], .02)]) for s in (1, -1)]
    t.lump('royal', box((0, .52, 0), (1.04, .19, .10), .09), rough=.005); [t.lump('yellow', ext((x, .52, s * .10), [(-.17, .055), (.02, .055), (.02, .125), (.19, 0), (.02, -.125), (.02, -.055), (-.17, -.055)], .02, .012), rough=0) for x in (-.62, 0, .62) for s in (1, -1)]; [t.lump('gold', ball((s * .92, .80, 0), .10), rough=0, mat='gloss') for s in (1, -1)]; return t
PROPS = dict(dock=dock, flagpole=flagpole, marker=marker, star=star, cork=cork, crate=crate, arch=arch, pile=pile, bend=bend, bend2=lambda: bend(-1), balloons=balloons,
    kart0=lambda: kart('red', 'white'), kart1=lambda: kart('blue', 'white'), kart2=lambda: kart('green', 'yellow'), kart3=lambda: kart('yellow', 'orange'),
    way0=lambda: sign_('#22C55E', 0), way1=lambda: sign_('#2E9BFF', 1), way2=lambda: sign_('#F43F5E', 2), way3=lambda: sign_('#2E9BFF', 3), gold0=lambda: sign_('#FFB800', 0), gold1=lambda: sign_('#FFB800', 1), gold2=lambda: sign_('#FFB800', 2), gold3=lambda: sign_('#FFB800', 3))
