"""Kit for the racing cars (5.0): shiny paint, chrome, glass, lamps, tyres; wheels are models of their own (they turn and steer in the game).
A car looks along +z, stands on y = -1, x is its left side as the player sees it from the front. Wheels: radius 1, half width .5, outer side +x."""
from toykit import *
PAINT, CHROME, GLASS, LAMP, DULL = 'gloss', 'metal', 'glass', 'light', 'clay'
CARBON, RUBBER, SEATC = '#232842', '#262B45', '#3B4266'
class Car(Toy):
    def __init__(s, name, seat=(.22, 0), size=1.0): super().__init__(name); s.seat, s.size, s.wheels, s.fire = seat, size, [], []
    def paint(s, c, *p, k=.10, rough=0, bands=(), **q): return s.lump(c, *p, k=k, rough=rough, mat=PAINT, paint=[(a, b, (e[0] if e else .010)) for a, b, *e in bands], **q)
    def dull(s, c, *p, k=.02, **q): return s.lump(c, *p, k=k, rough=0, mat=DULL, **q)
    def chrome(s, *p, c='#C9D3E6', k=.015, **q): return s.lump(c, *p, k=k, rough=0, mat=CHROME, **q)
    def glass(s, *p, c='#9FD4F2', k=.01): return s.lump(c, *p, k=k, rough=0, mat=GLASS, solid=False)
    def lamp(s, *p, c='#FFF1B8', k=.005): return s.lump(c, *p, k=k, rough=0, mat=LAMP, solid=False)
    def wheel(s, model, x, z, r, w, y=None, steer=False): s.wheels.append((model, x, -1 + r if y is None else y, z, r, w, steer))
    # ---- details that many cars have
    def cockpit(s, top, z, rx=.40, rz=.43, deep=.24, floor=CARBON, rim=SEATC, r=.042):
        """Goes into the paint lump as a cut (give the result to it); the lining, the floor, a wheel to steer with come here."""
        s.dull(floor, ell((0, top - deep + .02, z), (rx * .94, .03, rz * .94)), solid=False); s.dull(rim, tor((0, top - .015, z), 1.0, r, k=0) if False else None) if False else None
        ring = [(rx * 1.02 * math.sin(a), top - .02, z + rz * 1.02 * math.cos(a), r) for a in np.linspace(0, 2 * math.pi, 49)]; s.dull(rim, tube(ring, .004)); return cut(ell((0, top, z), (rx, deep, rz)), .02)
    def helm(s, y, z, tilt=58, r=.135, c=CARBON, hub='red'):
        """The steering wheel."""
        R = rotm((90 - tilt, 0, 0)); at = lambda a, b, h=0: tuple(np.array((0, y, z)) + R @ np.array((a, h, b)))
        s.dull(c, tube([(*at(r * math.sin(a), r * math.cos(a)), .022) for a in np.linspace(0, 2 * math.pi, 25)], .003), *[cap(at(0, 0), at(r * math.sin(a), r * math.cos(a)), .015) for a in (0, 2.09, -2.09)], solid=False); s.dull(hub, ell(at(0, 0, .012), (.036, .036, .036)), solid=False); s.dull(c, cap(at(0, 0, -.02), at(0, 0, -.28), .022), solid=False)
    def mirror(s, x, y, z, c, foot=(-.10, -.10, -.02), r=(.075, .045, .035)):
        for k in (1, -1): s.paint(c, ell((k * x, y, z), r), k=0, solid=False); s.chrome(ell((k * x, y, z - r[2] * .72), (r[0] * .82, r[1] * .78, .012)), solid=False); s.dull(CARBON, cap((k * x, y, z), (k * (x + foot[0]), y + foot[1], z + foot[2]), .012), solid=False)
    def spring(s, a, b, r=.045, turns=5, c='red', w=.014):
        a, b = np.array(a, float), np.array(b, float); d = b - a; l = np.linalg.norm(d); d /= l; u = np.cross(d, (0, 0, 1.0) if abs(d[2]) < .9 else (1.0, 0, 0)); u /= np.linalg.norm(u); q = np.cross(d, u)
        s.dull(c, tube([(*(a + d * l * i / (turns * 10) + r * (u * math.cos(i * .628) + q * math.sin(i * .628))), w) for i in range(turns * 10 + 1)], .002), solid=False); s.chrome(cap(tuple(a), tuple(b), r * .42), solid=False)
    def bolt(s, *P, r=.018, c='#C9D3E6'): s.chrome(*[ell(p, (r, r, r)) for p in P], c=c, solid=False)
    def pipe(s, pts, r=.05, open_=True, c='#C9D3E6', n=10):
        P = [(*p, r) for p in pts]; P = curve(P, n) if len(P) > 2 else P; s.chrome(tube(P, .004), c=c); d = np.array(P[-1][:3]) - np.array(P[-2][:3]); d /= np.linalg.norm(d); e = np.array(P[-1][:3]) + d * r * .92
        if open_: s.chrome(cap(tuple(e - d * r * .5), tuple(e), r * 1.18), c=c); s.dull('ink', cap(tuple(e + d * r * .9), tuple(e + d * r * 1.05), r * .78), solid=False); s.fire.append([round(float(v), 3) for v in e + d * r])
    def fins(s, c, n, a, b, h, w=.010, mat=DULL):
        """n thin plates between a and b (x from a[0] to b[0]), standing up along y."""
        s.lump(c, *[box((a[0] + (b[0] - a[0]) * i / max(1, n - 1), (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), (w, h, abs(b[2] - a[2]) / 2), w * .8) for i in range(n)], k=0, rough=0, mat=mat, solid=False)
    def word(s, text, p, size, c='white', side=0, tilt=0, flat=0, r=None, mat=PAINT, gap=.28, lift=.004, turn=0):
        """Letters of strokes. side 1/-1: on the left or right flank; flat: lies on top (read from the front if flat = 1, from behind if -1); else it looks forward (tilt) or, tilt = 180, back."""
        R = rotm((0, 90 * side, 0)) if side else rotm((-90, 0, 0)) if flat == 1 else rotm((-90, 180, 0)) if flat == -1 else rotm((0, 180, 0)) if tilt == 180 else rotm((tilt, 0, 0)); R = R @ rotm((0, 0, turn)); W = len(text) * (.62 + gap) - gap; r = r or size * .085; T = []
        for i, ch in enumerate(text):
            x0 = -W / 2 + .31 + i * (.62 + gap)
            for L_ in LETTER[ch]:
                for a, b in zip(L_, L_[1:]): T.append(cap(tuple(np.array(p) + R @ np.array(((x0 + a[0] * .31) * size, a[1] * .5 * size, lift))), tuple(np.array(p) + R @ np.array(((x0 + b[0] * .31) * size, b[1] * .5 * size, lift))), r))
        s.lump(c, *T, k=.002, rough=0, mat=mat, solid=False)
    def emblem(s, p, size, c='white', side=0, flat=0, turn=0, h=.012, tilt=0, mat=PAINT):
        """The arrow of the game."""
        R = rotm((0, 90 * side, 0)) if side else rotm((-90, 0, 0)) if flat == 1 else rotm((-90, 180, 0)) if flat == -1 else rotm((tilt, 0, 0)); R = R @ rotm((0, 0, turn)); q = size; s.lump(c, ext(p, [(-.17 * q, -.5 * q), (.17 * q, -.5 * q), (.17 * q, .02 * q), (.44 * q, .02 * q), (0, .52 * q), (-.44 * q, .02 * q), (-.17 * q, .02 * q)], h, .006, R), k=0, rough=0, mat=mat, solid=False)
LETTER = {'F': [[(-.8, -1), (-.8, 1), (.9, 1)], [(-.8, .1), (.5, .1)]], 'L': [[(-.8, 1), (-.8, -1), (.85, -1)]], 'E': [[(.85, 1), (-.8, 1), (-.8, -1), (.85, -1)], [(-.8, .05), (.55, .05)]], 'T': [[(-1, 1), (1, 1)], [(0, 1), (0, -1)]], 'C': [[(.85, .62), (.35, 1), (-.4, 1), (-.9, .45), (-.9, -.45), (-.4, -1), (.35, -1), (.85, -.62)]], 'H': [[(-.85, 1), (-.85, -1)], [(.85, 1), (.85, -1)], [(-.85, .05), (.85, .05)]],
  'G': [[(.85, .62), (.35, 1), (-.4, 1), (-.9, .45), (-.9, -.45), (-.4, -1), (.45, -1), (.9, -.55), (.9, -.05), (.2, -.05)]], 'O': [[(-.4, 1), (.4, 1), (.9, .45), (.9, -.45), (.4, -1), (-.4, -1), (-.9, -.45), (-.9, .45), (-.4, 1)]],
  '1': [[(-.5, .55), (.1, 1), (.1, -1)], [(-.5, -1), (.7, -1)]], '2': [[(-.8, .55), (-.4, 1), (.4, 1), (.8, .55), (.7, .1), (-.85, -1), (.9, -1)]], '3': [[(-.8, .7), (-.3, 1), (.4, 1), (.8, .6), (.6, .12), (0, .05)], [(0, .05), (.65, 0), (.9, -.45), (.4, -1), (-.35, -1), (-.85, -.65)]], '4': [[(.45, -1), (.45, 1), (-.9, -.35), (.95, -.35)]], '5': [[(.8, 1), (-.65, 1), (-.75, .1), (.2, .2), (.85, -.3), (.55, -.9), (-.2, -1), (-.85, -.7)]],
  '6': [[(.6, 1), (-.3, .7), (-.85, -.2), (-.55, -.85), (0, -1), (.6, -.85), (.85, -.35), (.5, .1), (-.1, .1), (-.75, -.25)]], '7': [[(-.85, 1), (.85, 1), (-.15, -1)]], '8': [[(0, .08), (-.65, .4), (-.5, .9), (0, 1), (.5, .9), (.65, .4), (0, .08), (-.8, -.35), (-.55, -.9), (0, -1), (.55, -.9), (.8, -.35), (0, .08)]], '9': [[(-.6, -1), (.3, -.7), (.85, .2), (.55, .85), (0, 1), (-.6, .85), (-.85, .35), (-.5, -.1), (.1, -.1), (.75, .25)]], '0': [[(0, 1), (.6, .8), (.8, 0), (.6, -.8), (0, -1), (-.6, -.8), (-.8, 0), (-.6, .8), (0, 1)]]}
AX = (0, 0, -90)                                        # an axis along x: what is up in the shape looks to +x (outside)
AR = lambda a, r: (r * math.cos(a), r * math.sin(a))
def ring(x, r, w, flat=1): return tor((x, 0, 0), r, w, AX, flat)
def disc_(x, r, w, e=.02): return cyl((x, 0, 0), r, w, e, AX)
def around(n, f, off=0): return [f(off + i * math.tau / n) for i in range(n)]
class Wheel(Car):
    def __init__(s, name): super().__init__(name)
    def tyre(s, prof=((.60, .40), (.78, .50), (.92, .475), (.985, .36)), grooves=(-.20, 0, .20), g=.022, bore=.63, c=RUBBER, cuts=(), extra=()):
        P = [(1.0 if a > .98 else a, b) for a, b in prof]; P = [(a, -b) for a, b in P] + [(a, b) for a, b in reversed(P)]; s.dull(c, lathe((0, 0, 0), P, .012, AX), *extra, cut(disc_(0, bore, 1), .02), *[cut(ring(x, 1.004, g), .008) for x in grooves], *cuts, k=.015)
    def stripe(s, r=.84, c='yellow', w=.022, x=.488): s.dull(c, ring(x, r, w, .95), solid=False)
    def lip(s, r=.625, x=.415, w=.034, c='#D7DFEE'): s.chrome(ring(x, r, w), c=c); s.chrome(lathe((0, 0, 0), [(r - .015, -.38), (r + .022, -.38), (r + .022, .40), (r - .015, .40)], .003, AX), cut(disc_(0, r - .03, 1), .004), c='#9AA6C0', k=0, solid=False)
    def brake(s, x=.06, r=.50): s.chrome(disc_(x, r, .018, .006), c='#AEB8CC', solid=False); s.dull('ink', *around(14, lambda a: ell((x + .02, *AR(a, r * .78)), (.004, .026, .026))), k=0, solid=False); s.dull('ink', disc_(x - .10, .62, .02), solid=False)
    def nut(s, x=.33, r=.075, c='red'): s.chrome(disc_(x, r, .05, .02), solid=False); s.paint(c, ell((x + .055, 0, 0), (.045, r * .72, r * .72)), k=0, solid=False)
    def lugs(s, n=5, r=.19, x=.33, e=.026, off=0): s.chrome(*around(n, lambda a: ell((x, *AR(a, r)), (.02, e, e)), off), k=0, solid=False)
