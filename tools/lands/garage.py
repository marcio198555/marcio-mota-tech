"""The garage of the races as a film set (5.0): an old workshop with a bench, tools, shelves, tyres, lamps, a window with evening sun, a gate behind the camera.
python3 garage.py [--out folder] [--see picture.jpg] [FAST=1]   ->  game/assets/cars/garage.bin (the set in finished light, the light on its floor) and
garage.sky.bin (what a car on the turntable mirrors: a cube of pictures from sharp to soft, and the soft light from all sides). game/src/showroom.ts draws it.
x right, y up (floor -1), z towards the gate; the camera of the game looks from (-3.5, 1, 5.2) (phone upright) or (2.1, .7, 2.9) (lying) past the car at the back wall."""
import sys; from carkit import *; from t_props_cars import Racer; import t_wheels as WW
SELF = os.path.abspath(__file__); C2 = ctypes.CDLL(build_ := (lambda s, l: (subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', s, '-o', l, '-lm']) if not os.path.exists(l) or os.path.getmtime(l) < max(os.path.getmtime(s), os.path.getmtime(HERE + '/rays.c')) else 0, l)[1])(HERE + '/glow.c', HERE + '/libglow.so'))
TYRE, HIDE, BRUSH, DISC, CLOTH, WOOD, BRICK, STONE, VIEW = 6, 7, 8, 9, 10, 11, 12, 13, 14
X0, X1, Z0, Z1, Y0, Y1 = -6., 6., -5.2, 6.6, -1., 2.9
OAK, PINE, DARKW, CREAM, BLUE, REDP, YEL, MINT, STL = '#A8703C', '#C99556', '#6B4526', '#F1E3C6', '#23508F', '#C8302B', '#F2B02C', '#7FB9A6', '#9AA6BA'
UP, DOWN, LEFT, RIGHT, FRONT, BACK = (0, 1, 0), (0, -1, 0), (1, 0, 0), (-1, 0, 0), (0, 0, 1), (0, 0, -1); S2 = (1, -1)
rng = np.random.default_rng(7)
class Set(Racer):
    def __init__(s): super().__init__('garage'); s.fine = []; s.edge = .16; s.glows = {}
    def add(s, M, *a, **k): n = len(s.parts); super().add(M, *a, **k); s.fine += [s.edge] * (len(s.parts) - n)
    def lay(s, *a, **k): n = len(s.parts); super().lay(*a, **k); s.fine += [s.edge] * (len(s.parts) - n)
    def lamp_(s, M, p, R=None, c='white', power=1., both=False): s.add(M, p, R, c, LAMP, both=both); [s.glows.__setitem__(len(s.parts) - 1 - i, power) for i in range(2 if both else 1)]
    def soft(s, at, c, *prims, k=.05, m=PAINT, tris=1400, bands=(), h=.012, R=None):
        """A shape of clay (made around the middle of the world, then put where it belongs)."""
        b = Car('x'); q = b.shell(c, *prims, k=k, bands=bands, m=m); v, n, t, col, _ = shell_mesh(q, h); o, t2, _ = simplify(v, t.astype('u4'), np.hstack([n * .045, srgb(col) * .3]), min(tris, len(t))); v, n, col = v[o], n[o], col[o]; R = rot3(R)
        for i in np.unique(np.round(col, 4), axis=0): s.parts.append((v @ R.T + V3(at), n @ R.T, t2[(np.abs(col[t2] - i).max(2) < 1e-3).all(1)].astype(int), i, m, 1)); s.fine.append(9)
    # ---- small things
    def wall(s, a, b, m=BRICK, c=CREAM, e=.16):
        """A flat piece from corner a to corner b (one axis has no width); it looks into the room."""
        a, b = V3(a), V3(b); k = int(np.argmin(np.abs(b - a))); i, j = [q for q in range(3) if q != k]; nx, ny = (max(1, int(math.ceil(abs(b[q] - a[q]) / e))) for q in (i, j)); u, w = np.meshgrid(np.linspace(0, 1, nx + 1), np.linspace(0, 1, ny + 1), indexing='ij'); v = np.zeros((u.size, 3)); v[:, k] = a[k]; v[:, i] = a[i] + (b[i] - a[i]) * u.ravel(); v[:, j] = a[j] + (b[j] - a[j]) * w.ravel(); mid = V3((0, .9, .7)); n = np.zeros(3); n[k] = np.sign(mid[k] - a[k]); s.parts.append((v, np.tile(n, (len(v), 1)), oriented(v, np.tile(n, (len(v), 1)), quads(nx + 1, ny + 1)), c, m, 2)); s.fine.append(9)
    def board(s, a, b, h, c=OAK, m=WOOD, r=.018, lod=1): a, b = V3(a), V3(b); d = b - a; F_ = turnto(d, (0, 1, 0) if abs(nrm(d)[1]) < .9 else (0, 0, 1)); s.add(m_box((h[0], h[1], np.linalg.norm(d) / 2), min(r, .9 * min(h))), (a + b) / 2, F_, c, m, lod)
    def tyre_(s, p, r, axis=UP, turn=0, rim=None):
        """A tyre that lies about or leans somewhere."""
        w = WW.Wheel('x'); w.tyre(.60, .45, .50, .39, (-.2, 0, .2), .02, .05, n=44); w.words('FLETCH', .765, .11, c='#8C93A6'); F_ = turnto(axis); R = np.stack([F_[:, 2], F_[:, 0], F_[:, 1]], 1); q = rotm((turn, 0, 0)); k = V3((r * .74, r, r)); L = [(w.parts, TYRE)]
        if rim:                                              # a rim with five double spokes, a hub, nuts; dark behind them
            x = WW.Wheel('y'); x.rim(.60, .45, .036, rim, -.12, BRUSH, 48); x.rev([(-.26, .59), (-.30, .0001)], n=30, c=INK, m=DULL); x.rev([(-.05, .17), (.17, .165), (.22, .12), (.235, .070), (.235, .0001)], n=26, c=rim, m=BRUSH); x.rev([(.235, .062), (.262, .056), (.270, .0001)], n=20, c=GOLD, m=CHROME); L.append((x.parts, None))
            for i in range(5):
                a = i * math.tau / 5; e, f = V3((0, math.cos(a), math.sin(a))), V3((0, math.sin(a), -math.cos(a))); R5 = np.stack([f, e, V3((1, 0, 0))], 1); [x.plate(rounded([(o * .030 - .026, .12), (o * .030 + .026, .12), (o * .105 + .034, .575), (o * .105 - .034, .575)], .012, 2), .045, (.165, 0, 0), R5, .016, rim, BRUSH, lod=2) for o in (1, -1)]; b = a + math.tau / 10; x.ball((.225, .105 * math.cos(b), .105 * math.sin(b)), (.018, .020, .020), STEEL, CHROME, n=8)
        for P, m in L:
            for v, n, t, c, m_, l in P: s.add((v * k, nrm(n / k), t), p, R @ q, c, m_ if m is None else m if c != '#8C93A6' else DULL, l)
    def cup(s, p, k=1., c=GOLD):
        s.rev([(0, .075 * k), (.012 * k, .078 * k), (.022 * k, .060 * k), (.050 * k, .022 * k), (.085 * k, .018 * k), (.100 * k, .030 * k), (.125 * k, .062 * k), (.190 * k, .088 * k), (.262 * k, .098 * k), (.270 * k, .092 * k), (.200 * k, .078 * k), (.130 * k, .040 * k), (.120 * k, .0001)], p, UP, c, CHROME, 32); s.box(V3(p) - (0, .02 * k, 0), (.07 * k, .022 * k, .07 * k), .008, None, '#3A2417', WOOD)
        for q in S2: a = np.linspace(-1.15, 1.35, 11); s.tube([V3(p) + (q * k * (.088 + .058 * math.cos(x)), k * (.190 + .062 * math.sin(x)), 0) for x in a], .009 * k, c, CHROME, 7)
    def helmet(s, p, c, stripe, yaw=0, k=1.):
        R = rotm((0, yaw, 0)); s.soft(p, c, ell((0, .10, 0), (.150, .148, .172)), box((0, .02, .02), (.128, .06, .135), .05), cut(box((0, .108, .20), (.20, .044, .125), .03), .012), cut(box((0, -.09, 0), (.3, .05, .3), .02), .01), cut(ell((0, .0, 0), (.115, .15, .13)), .01), k=.05, bands=[(stripe, [top([(-.030, 1), (.030, 1), (.030, -1), (-.030, -1)])])], tris=2600, R=R * k)
        a = np.linspace(-1.15, 1.15, 15); V = np.array([[(.153 * math.sin(x), y, .165 * math.cos(x)) for x in a] for y in (.066, .108, .150)]); N = np.array([[(math.sin(x), .1, math.cos(x)) for x in a]] * 3); s.add((V.reshape(-1, 3) * k, N.reshape(-1, 3), quads(3, 15)), p, R, '#1B2338', PAINT)
    def tin(s, p, r, h, c, top_='#D8DEE8', label='white', yaw=0):
        s.rev([(0, .0001), (0, r * .96), (.006, r), (h - .006, r), (h, r * .96), (h, r * .88), (h - .008, r * .86), (h - .008, .0001)], p, UP, c, PAINT, 26); s.ring(V3(p) + (0, h, 0), r * .97, .006, UP, top_, CHROME, 26, 6); s.ring(V3(p) + (0, .006, 0), r * .98, .005, UP, top_, CHROME, 26, 6); a = np.linspace(-.9, .9, 9) + math.radians(yaw); V = np.array([[(r * 1.012 * math.sin(x), h * y, r * 1.012 * math.cos(x)) for x in a] for y in (.24, .74)]); N = np.array([[(math.sin(x), 0, math.cos(x)) for x in a]] * 2); s.add((V.reshape(-1, 3), N.reshape(-1, 3), quads(2, 9)), p, None, label, DULL); q = turnto((math.sin(math.radians(yaw)), 0, math.cos(math.radians(yaw)))); s.sign(None, [np.array(ARROW)], V3(p) + q[:, 2] * r * 1.03 + (0, h * .49, 0), q[:, 2], h * .32, c=c)
    def pendant(s, p, c, r=.21, power=380., warm='#FFB765', cord=None):
        """A lamp of enamelled tin that hangs from the ceiling."""
        P = V3(p); s.rev([(.175, .030), (.165, .045), (.135, .050), (.115, .075), (.060, r * .82), (.0, r), (-.008, r * 1.02), (-.004, r * .97), (.055, r * .77), (.105, .070), (.125, .0001)], P, UP, c, PAINT, 34, crease=60); s.rev([(-.003, r * .965), (.056, r * .765), (.106, .066)], P, UP, 'white', PAINT, 34); s.rod(P + (0, .17, 0), (P[0], cord or Y1, P[2]), .008, c=INK, m=DULL); s.lamp_(m_ball((.052, .060, .052), 14), P + (0, .035, 0), c=warm, power=power); s.ball(P + (0, .10, 0), (.028, .035, .028), GOLD, CHROME, n=10)
    def wrench(s, p, l, out=FRONT, up=UP, c=STL, turn=0):
        a = np.linspace(.62, math.tau - .62, 15); r = .034 + .10 * l; J = [(r * math.sin(x), -l / 2 - r * .8 - r * math.cos(x)) for x in a]; J += [(-r * .42, -l / 2 - r * 1.1), (r * .42, -l / 2 - r * 1.1)][::-1]; K_ = [(r * .86 * math.sin(x), l / 2 + r * .7 + r * .86 * math.cos(x)) for x in np.linspace(2.75, -2.75, 14)]; O = J[:8] + J[8:]; q = rotm((0, 0, turn)); F_ = turnto(out, up) @ q; s.plate(rounded([(-.030 - .02 * l, -l / 2), (.030 + .02 * l, -l / 2), (.024 + .02 * l, l / 2), (-.024 - .02 * l, l / 2)], .012, 3), .010, p, F_, .005, c, CHROME); H = round_(18, r * .50)[::-1]; s.plate([np.array(K_), H + (0, l / 2 + r * .7)], .012, p, F_, .005, c, CHROME); s.plate(np.array([(r * math.sin(x), r * math.cos(x)) for x in np.linspace(.55, math.tau - .55, 16)] + [(-r * .30, r * .15), (r * .30, r * .15)]), .012, V3(p) + F_ @ V3((0, -l / 2 - r * .75, 0)), F_ @ rotm((0, 0, 180)), .005, c, CHROME)
    def hammer(s, p, l=.34, c=REDP, turn=0): F_ = rotm((0, 0, turn)); f = lambda q: V3(p) + F_ @ V3(q); s.tube([f((0, -l * .5, 0)), f((0, -l * .1, 0)), f((0, l * .42, 0))], (.020, .017, .014), PINE, WOOD, 9); s.tube([f((0, -l * .5, 0)), f((0, -l * .18, 0))], .023, c, DULL, 9); s.add(m_box((.075, .026, .026), .010), f((0, l * .46, 0)), F_, '#6F7A8E', CHROME); s.rev([(-.02, .030), (.020, .034), (.026, .028), (.026, .0001)], f((.085, l * .46, 0)), F_ @ V3((1, 0, 0)), '#8B96A8', CHROME, 16); s.plate([(-.075, .024), (-.15, -.010), (-.15, -.018), (-.075, -.024)], .022, f((0, l * .46, 0)), F_, .004, '#6F7A8E', CHROME)
    def driver(s, p, l, c, turn=0): F_ = rotm((0, 0, turn)); f = lambda q: V3(p) + F_ @ V3(q); s.tube([f((0, l * .50, 0)), f((0, l * .44, 0)), f((0, l * .18, 0)), f((0, l * .08, 0)), f((0, l * .02, 0))], (.012, .026, .022, .024, .014), c, PAINT, 12); s.rod(f((0, l * .05, 0)), f((0, -l * .48, 0)), .0075, c='#C9D2E0', n=7)
    def chest(s, p, w=.42, h=.50, d=.26, c=REDP, rows=(.10, .10, .14, .20, .26), yaw=0):
        """A tool chest on castors with drawers."""
        R = rotm((0, yaw, 0)); f = lambda q: V3(p) + R @ V3(q); s.add(m_box((w, h, d), .030), f((0, h + .09, 0)), R, c, PAINT, 2); y = 2 * h + .09 - .045
        for q in rows: g = q * 2 * h * 1.05; s.add(m_box((w * .93, g / 2 - .008, .012), .010), f((0, y - g / 2, d + .004)), R, c, PAINT, 1); s.tube([f((-w * .78, y - .030, d + .018)), f((-w * .76, y - .034, d + .045)), f((w * .76, y - .034, d + .045)), f((w * .78, y - .030, d + .018))], .010, SILVER, CHROME, 8, 3); y -= g + .004
        s.add(m_box((w * 1.01, .012, d * 1.02), .008), f((0, 2 * h + .10, 0)), R, '#20242E', TYRE, 1); [(s.rev([(-.022, .045), (-.022, .055), (.022, .055), (.022, .045)], f((q * w * .80, .055, r * d * .72)), R @ V3((1, 0, 0)), INK, TYRE, 18), s.rev([(-.026, .0001), (-.026, .030), (.026, .030), (.026, .0001)], f((q * w * .80, .055, r * d * .72)), R @ V3((1, 0, 0)), SILVER, CHROME, 12)) for q in S2 for r in S2]
    def drum(s, p, r=.20, h=.60, c=BLUE, yaw=0):
        P = [(0, .0001), (0, r * .93), (.012, r)]; [P.extend([(y - .018, r), (y - .008, r * 1.035), (y + .008, r * 1.035), (y + .018, r)]) for y in (h * .33, h * .66)]; s.rev(P + [(h - .012, r), (h, r * .975), (h, r * .90), (h - .016, r * .88), (h - .016, .0001)], p, UP, c, PAINT, 40, crease=50); s.rev([(0, .030), (.014, .030), (.014, .0001)], V3(p) + (r * .5, h - .016, r * .2), UP, STL, CHROME, 12); q = turnto((math.sin(math.radians(yaw)), 0, math.cos(math.radians(yaw)))); a = np.linspace(-.62, .62, 9)
        L, t = m_flat([np.array(ARROW) * r * 1.15]); L, t = finer(np.column_stack([L, 0 * L[:, 0]]), t, .05); x = L[:, 0] / r + math.radians(yaw); v = np.stack([r * 1.040 * np.sin(x), h * .5 + L[:, 1], r * 1.040 * np.cos(x)], 1); n = np.stack([np.sin(x), 0 * x, np.cos(x)], 1); s.add((v, n, t), p, None, 'white', PAINT)
    def cone(s, p, h=.34, turn=0): s.add(m_box((.115, .012, .115), .010), V3(p) + (0, .012, 0), rotm((0, turn, 0)), '#E8551C', DULL); s.rev([(.02, .085), (.30 * h, .066), (.301 * h, .067)], p, UP, '#E8551C', DULL, 24); s.rev([(.30 * h, .067), (.55 * h, .047)], p, UP, 'white', DULL, 24); s.rev([(.55 * h, .047), (.93 * h, .020), (h, .014), (h, .0001)], p, UP, '#E8551C', DULL, 24)
    def can(s, p, c=REDP, yaw=0, k=1.):
        """A jerry can."""
        R = rotm((0, yaw, 0)); f = lambda q: V3(p) + R @ V3(q) * k; s.plate(rounded([(-.13, 0), (.13, 0), (.13, .26), (.05, .335), (-.13, .335)], .035, 5), .062 * k, f((0, 0, 0)), R @ np.diag([1., 1, 1]), .025 * k, c, PAINT); [s.tube([f((q * .10, .05, z * .066)), f((-q * .10, .24, z * .066))], .010 * k, c, PAINT, 7) for q in S2 for z in S2]; s.tube([f((-.10, .33, 0)), f((-.09, .375, 0)), f((.0, .375, 0)), f((.01, .33, 0))], .013 * k, c, PAINT, 8, 4); s.rod(f((.085, .29, 0)), f((.135, .345, 0)), .030 * k, c=INK, m=DULL)
    def crate(s, p, h, c=PINE, yaw=0):
        R = rotm((0, yaw, 0)); f = lambda q: V3(p) + R @ V3(q); w, y, d = h; n = max(2, int(y / .055))
        for i in range(n): z = y * 2 * (i + .5) / n; [s.add(m_box((w, y / n * .88, .012), .006), f((0, z, q * d)), R, c, WOOD) for q in S2]; [s.add(m_box((.012, y / n * .88, d), .006), f((q * w, z, 0)), R, c, WOOD) for q in S2]
        s.add(m_box((w, .012, d), .006), f((0, .014, 0)), R, c, WOOD); [s.add(m_box((.022, y, .022), .006), f((q * (w - .03), y, r * (d - .03))), R, DARKW, WOOD) for q in S2 for r in S2]
    def bulbs(s, a, b, sag, n, c='#FFC978', power=70.):
        """A string of bulbs from a to b."""
        a, b = V3(a), V3(b); f = lambda t: a + (b - a) * t - V3((0, sag * 4 * t * (1 - t), 0)); s.tube([f(t) for t in np.linspace(0, 1, 26)], .006, INK, DULL, 5)
        for i in range(n): p = f((i + .5) / n); s.rod(p, p - V3((0, .030, 0)), .012, c=INK, m=DULL, n=7); s.lamp_(m_ball((.024, .032, .024), 9), p - V3((0, .058, 0)), c=c, power=power)
    def flags(s, a, b, sag, n, cols):
        a, b = V3(a), V3(b); f = lambda t: a + (b - a) * t - V3((0, sag * 4 * t * (1 - t), 0)); s.tube([f(t) for t in np.linspace(0, 1, 30)], .005, CREAM, CLOTH, 5); d = nrm(b - a); o = nrm(np.cross(d, UP))
        for i in range(n):
            p, q = f((i + .12) / n), f((i + .88) / n); m = (p + q) / 2 - V3((0, .17, 0)) + o * .012 * math.sin(i * 1.7); g = [p, q, m]; mid = (p + q + m) / 3 + o * .012; v = np.array([p, q, m, mid]); s.add((v, np.tile(o, (4, 1)), np.array([(0, 1, 3), (1, 2, 3), (2, 0, 3)])), c=cols[i % len(cols)], m=CLOTH); s.add((v - o * .002, np.tile(-o, (4, 1)), np.array([(0, 1, 3), (1, 2, 3), (2, 0, 3)])), c=cols[i % len(cols)], m=CLOTH)
# ---- the room --------------------------------------------------------------------------------------------------------------------
WIN = (-4.35, -1.75, -.06, 1.72); GATE = (-2.9, 2.9, 2.05)
def room(s):
    # brick above, boards below, a rail between them; holes for the window and for the gate
    y = -.12
    for a, b in (((X0, y, Z0), (WIN[0], Y1, Z0)), ((WIN[1], y, Z0), (X1, Y1, Z0)), ((WIN[0], WIN[3], Z0), (WIN[1], Y1, Z0)), ((WIN[0], y, Z0), (WIN[1], WIN[2], Z0)), ((X1, y, Z0), (X1, Y1, Z1)), ((X0, y, Z0), (X0, Y1, -2.2)), ((X0, y, .6), (X0, Y1, Z1)), ((X0, 1.7, -2.2), (X0, Y1, .6)), ((X0, y, -2.2), (X0, .0, .6)), ((X0, Y0, Z1), (GATE[0], Y1, Z1)), ((GATE[1], Y0, Z1), (X1, Y1, Z1)), ((GATE[0], GATE[2], Z1), (GATE[1], Y1, Z1))): s.wall(a, b)
    s.wall((X0, Y1, Z0), (X1, Y1, Z1), WOOD, '#8A5C36', .3); s.edge = .2
    q = .205
    for x in np.arange(X0 + q / 2, X1, q): s.add(m_box((q / 2 - .004, .425, .020), .010), (x, -.555, Z0 + .020), None, srgb(lin(BLUE) * (.88 + .24 * rng.random())), WOOD)
    for z in np.arange(Z0 + q / 2, Z1, q): [s.add(m_box((.020, .425, q / 2 - .004), .010), (sx * (X1 - .020), -.555, z), None, srgb(lin(BLUE) * (.88 + .24 * rng.random())), WOOD, 0) for sx in S2]
    s.box((0, -.115, Z0 + .045), (6, .030, .045), .014, None, CREAM, PAINT); [s.box((q * (X1 - .045), -.115, .7), (.045, .030, 5.9), .014, None, CREAM, PAINT) for q in S2]; s.box((0, -.955, Z0 + .035), (6, .050, .035), .014, None, CREAM, PAINT); [s.box((q * (X1 - .035), -.955, .7), (.035, .050, 5.9), .014, None, CREAM, PAINT) for q in S2]
    # posts and beams of old oak
    for x in (-5.86, -1.52, 1.50, 5.86): s.board((x, Y0, Z0 + .12), (x, Y1, Z0 + .12), (.125, .115), OAK, r=.035); s.box((x, -.94, Z0 + .12), (.150, .06, .140), .02, None, '#4A4F5C', BRUSH)
    s.board((X0, 2.16, Z0 + .13), (X1, 2.16, Z0 + .13), (.105, .125), OAK, r=.035)
    for x in (-1.52, 1.50): [s.board((x + q * .10, 1.55, Z0 + .13), (x + q * .66, 2.10, Z0 + .13), (.060, .060), OAK, r=.02) for q in S2]
    for z in (-3.6, 3.6, 5.6): s.board((X0, 2.66, z), (X1, 2.66, z), (.13, .12), OAK, r=.035)
    for x in (-3.4, 0, 3.4): s.board((x, 2.80, Z0), (x, 2.80, Z1), (.09, .10), OAK, r=.03)
    # two long lamps with a frame of steel, over the car
    for q in S2:
        s.box((q * 1.45, 2.60, 0), (.46, .045, 2.52), .02, None, '#D5DBE6', BRUSH); s.edge = .5; s.lamp_(m_box((.385, .006, 2.42), .004), (q * 1.45, 2.553, 0), c='#FFF6EA', power=13.); s.edge = .2; [s.rod((q * 1.45, 2.64, z), (q * 1.45, 2.9, z), .012, c=STL) for z in (-1.9, 1.9)]
    # the window: a frame of steel, panes, a sill, and evening outside
    x0, x1, y0, y1 = WIN; s.edge = .16; f = '#33424E'
    for a, b, h in (((x0, y0, 0), (x1, y0, 0), .036), ((x0, y1, 0), (x1, y1, 0), .036), ((x0, y0, 0), (x0, y1, 0), .036), ((x1, y0, 0), (x1, y1, 0), .036), *(((x0 + (x1 - x0) * i / 4, y0, 0), (x0 + (x1 - x0) * i / 4, y1, 0), .016) for i in (1, 2, 3)), *(((x0, y0 + (y1 - y0) * i / 3, 0), (x1, y0 + (y1 - y0) * i / 3, 0), .016) for i in (1, 2))): s.board(V3(a) + (0, 0, Z0 - .02), V3(b) + (0, 0, Z0 - .02), (h, h * 1.1), f, PAINT, .010)
    s.board((x0 - .12, y0 - .035, Z0 + .10), (x1 + .12, y0 - .035, Z0 + .10), (.11, .028), CREAM, PAINT, .014); x0, x1, y0, y1 = -2.2, .6, .0, 1.7
    for a, b, h in (((0, y0, x0), (0, y0, x1), .036), ((0, y1, x0), (0, y1, x1), .036), *(((0, y0, x0 + (x1 - x0) * i / 4), (0, y1, x0 + (x1 - x0) * i / 4), .02 if i % 4 else .036) for i in range(5)), *(((0, y0 + (y1 - y0) * i / 3, x0), (0, y0 + (y1 - y0) * i / 3, x1), .016) for i in (1, 2))): s.board(V3(a) + (X0 - .02, 0, 0), V3(b) + (X0 - .02, 0, 0), (h, h * 1.1), f, PAINT, .010, 0)
    # the frame of the gate, its wings folded back
    s.board((GATE[0] - .1, Y0, Z1 - .06), (GATE[0] - .1, GATE[2] + .1, Z1 - .06), (.12, .12), OAK, r=.03); s.board((GATE[1] + .1, Y0, Z1 - .06), (GATE[1] + .1, GATE[2] + .1, Z1 - .06), (.12, .12), OAK, r=.03); s.board((GATE[0] - .2, GATE[2] + .1, Z1 - .06), (GATE[1] + .2, GATE[2] + .1, Z1 - .06), (.12, .12), OAK, r=.03)
    for q in S2:
        for i in range(6): s.board((q * (3.12 + .26 * i), Y0 + .05, Z1 - .24), (q * (3.12 + .26 * i), GATE[2], Z1 - .24), (.125, .022), MINT, WOOD, .01, 0)
        s.board((q * 3.05, -.5, Z1 - .27), (q * 4.55, 1.5, Z1 - .27), (.06, .02), CREAM, PAINT, .01, 0)
def bench(s):
    s.edge = .10
    for i in range(3): s.board((1.92, -.295, -5.02 + .215 * i), (4.62, -.295, -5.02 + .215 * i), (.105, .040), srgb(lin('#B98148') * (.9 + .1 * i)), r=.016)
    s.board((1.95, -.40, -4.50), (4.59, -.40, -4.50), (.022, .070), '#8E5C30', r=.012)
    for x in (2.02, 3.27, 4.52): [s.board((x, Y0, z), (x, -.335, z), (.050, .050), '#8E5C30', r=.014) for z in (-4.98, -4.53)]
    s.board((1.98, -.80, -4.76), (4.56, -.80, -4.76), (.26, .016), PINE, r=.010)
    # below: a crate, tins, a box
    s.crate((2.42, -.785, -4.76), (.26, .135, .19), yaw=4); s.crate((3.72, -.785, -4.76), (.24, .115, .19), '#A97B45', -3); [s.tin((3.02 + .15 * i, -.785, -4.68 - .03 * (i % 2)), .062, .19, c) for i, c in enumerate((MINT, YEL))]; [s.tin((4.20 + .14 * i, -.785, -4.70), .058, .16 + .04 * i, c) for i, c in enumerate(('#D9572B', BLUE))]
    # a vice
    o = V3((2.22, -.255, -4.56)); s.add(m_box((.085, .022, .10), .010), o + (0, .02, -.02), None, '#2F6FA8', PAINT); s.add(m_box((.050, .060, .10), .022), o + (0, .10, -.05), None, '#2F6FA8', PAINT); s.add(m_box((.075, .045, .026), .012), o + (0, .165, -.005), None, '#2F6FA8', PAINT); s.add(m_box((.075, .045, .026), .012), o + (0, .165, .080), None, '#2F6FA8', PAINT); s.add(m_box((.070, .018, .010), .004), o + (0, .190, .022), None, SILVER, BRUSH); s.add(m_box((.070, .018, .010), .004), o + (0, .190, .052), None, SILVER, BRUSH); s.rod(o + (0, .135, .08), o + (0, .135, .20), .017, c=SILVER); s.rod(o + (-.085, .135, .195), o + (.085, .135, .195), .0085, c=SILVER); [s.ball(o + (q * .088, .135, .195), .014, SILVER, n=8) for q in S2]
    # on it: a red box with a handle, tins of paint, a jar with brushes, a mug, a helmet on a cloth, a lamp with joints
    o = V3((3.96, -.255, -4.72)); s.add(m_box((.21, .075, .095), .018), o + (0, .075, 0), rotm((0, 8, 0)), REDP, PAINT); s.add(m_box((.212, .035, .097), .020), o + (0, .178, 0), rotm((0, 8, 0)), '#B02823', PAINT); s.tube([o + (-.09, .205, .012), o + (-.085, .258, .012), o + (.085, .258, -.012), o + (.09, .205, -.012)], .011, INK, DULL, 8, 3); [s.box(o + (q * .11, .142, .100 - q * .015), (.018, .026, .008), .004, rotm((0, 8, 0)), SILVER, CHROME) for q in S2]
    [s.tin((2.56 + dx, -.255, -4.86 + dz), r, h, c, yaw=yw) for dx, dz, r, h, c, yw in ((0, 0, .066, .15, YEL, -20), (.155, -.02, .066, .15, MINT, 10), (.07, .13, .050, .10, '#D9572B', -30))]
    o = V3((4.42, -.255, -4.80)); s.rev([(0, .0001), (0, .046), (.012, .050), (.12, .050), (.125, .046), (.12, .043), (.02, .043)], o, UP, '#BFD9E6', PAINT, 20); [s.tube([o + (.015 * math.cos(a), .03, .015 * math.sin(a)), o + (.05 * math.cos(a), .20 + .02 * i, .05 * math.sin(a)), o + (.058 * math.cos(a), .235 + .02 * i, .058 * math.sin(a))], (.006, .007, .010), (REDP, YEL, BLUE, PINE)[i % 4], PAINT, 7) for i, a in enumerate((.3, 1.7, 2.9, 4.4))]
    o = V3((2.98, -.255, -4.62)); s.rev([(0, .0001), (0, .036), (.012, .042), (.090, .044), (.094, .041), (.088, .038), (.075, .037), (.075, .0001)], o, UP, 'white', PAINT, 24); s.tube([o + (.040, .075, 0), o + (.072, .070, 0), o + (.070, .030, 0), o + (.040, .022, 0)], .0075, 'white', PAINT, 7, 5)
    s.plate(rounded([(-.24, -.15), (.24, -.17), (.22, .16), (-.23, .14)], .03), .005, (3.42, -.250, -4.72), (90, 0, 0), .003, '#E7DDC8', CLOTH); s.helmet((3.42, -.245, -4.74), YEL, BLUE, 28)
    o = V3((3.05, -.255, -4.95)); s.rev([(0, .0001), (0, .075), (.010, .080), (.022, .070), (.030, .020), (.030, .0001)], o, UP, REDP, PAINT, 26); j = [o + (0, .03, 0), o + (-.10, .30, .02), o + (.10, .52, .10)]; s.rod(j[0], j[1], .009, c=SILVER); s.rod(j[1], j[2], .009, c=SILVER); [s.ball(x, .020, REDP, PAINT, n=10) for x in j[1:]]; d = nrm(V3((.45, -.75, .30))); s.rev([(-.05, .024), (-.02, .032), (.03, .050), (.085, .088), (.090, .090), (.083, .080), (.03, .042), (.0, .0001)], j[2], d, REDP, PAINT, 28, crease=60); s.lamp_(m_ball((.030, .030, .034), 10), j[2] + d * .045, turnto(d), c='#FFC272', power=240.)
    # the board with the tools
    x0, x1, y0, y1 = 1.98, 4.56, .16, 1.16; z = Z0 + .035; s.edge = .12; s.add(m_box(((x1 - x0) / 2, (y1 - y0) / 2, .012), .006), ((x0 + x1) / 2, (y0 + y1) / 2, z), None, '#D2A066', WOOD); [s.board(a, b, (.026, .030), OAK, r=.012) for a, b in (((x0, y0, z), (x1, y0, z)), ((x0, y1, z), (x1, y1, z)), ((x0, y0, z), (x0, y1, z)), ((x1, y0, z), (x1, y1, z)))]
    s.edge = 9; [s.rev([(.0, .008), (.0, .0001)], (x, y, z + .0135), FRONT, '#3B2514', DULL, 6) for x in np.arange(x0 + .08, x1 - .04, .086) for y in np.arange(y0 + .08, y1 - .04, .086)]; s.edge = .10; z += .036
    for i in range(6): l = .20 + .045 * i; s.wrench((2.12 + .115 * i, .98 - l * .5 - .05, z), l)
    s.hammer((2.94, .74, z), .40, REDP, 0); s.hammer((3.13, .76, z), .33, BLUE, 0); [s.driver((3.30 + .092 * i, .80, z), .32 - .012 * i, c) for i, c in enumerate((REDP, YEL, BLUE, MINT, '#D9572B'))]
    # a saw, two rolls of tape, pliers, a disc
    s.plate([(-.26, -.045), (.24, -.10), (.24, .085), (-.26, .035)], .004, (4.12, .90, z), None, .002, '#CCD5E2', BRUSH); s.plate([rounded([(-.075, -.11), (.055, -.12), (.075, .09), (-.045, .11)], .035, 4), rounded([(-.030, -.055), (.025, -.060), (.035, .045), (-.015, .055)], .02, 3)], .018, (4.40, .89, z), None, .008, PINE, WOOD)
    for i, (x, y, c) in enumerate(((3.90, .55, YEL), (4.08, .57, '#D9572B'), (4.26, .54, MINT))): s.rev([(-.026, .055), (-.026, .075), (.026, .075), (.026, .055)], (x, y, z + .01), FRONT, c, DULL, 28, close=True)
    for q in S2: s.tube([(3.42 + q * .012, .36, z), (3.42 - q * .010, .30, z), (3.42 + q * .040, .22, z)] if False else [(3.42 + q * .018, .54, z), (3.42 + q * .022, .48, z), (3.42 - q * .008, .45, z), (3.42 - q * .038, .36, z), (3.42 - q * .030, .27, z)], (.009, .012, .015, .012, .011), REDP, PAINT, 8, 5)
    s.rev([(-.006, .115), (.006, .115), (.006, .020), (.012, .020), (.012, .0001)], (2.42, .40, z), FRONT, '#C4CEDC', DISC, 36); s.rev([(-.012, .075), (.012, .075), (.012, .055), (-.012, .055)], (2.72, .36, z), FRONT, '#8794A8', DISC, 28, close=True); [s.box((2.72 + .083 * math.cos(a), .36 + .083 * math.sin(a), z), (.011, .011, .012), .003, (0, 0, math.degrees(a)), '#8794A8', BRUSH) for a in np.arange(12) * math.tau / 12]
    # lamps over it
    s.pendant((2.55, 1.10, -4.30), YEL); s.pendant((4.05, 1.10, -4.30), YEL)
def wallthings(s):
    s.edge = .10
    # shelves with cups and helmets
    for y in (.30, .92):
        s.board((-1.28, y, Z0 + .19), (1.28, y, Z0 + .19), (.165, .022), OAK, r=.012); [(s.tube([(x, y - .19, Z0 + .03), (x, y - .03, Z0 + .03), (x, y - .03, Z0 + .28)], .011, INK, DULL, 7), s.tube([(x, y - .17, Z0 + .03), (x, y - .10, Z0 + .12), (x, y - .035, Z0 + .22)], .008, INK, DULL, 7, 4)) for x in (-1.0, 0, 1.0)]
    z = Z0 + .19; s.cup((-.98, .39, z), 1.15); s.helmet((-.58, .325, z), REDP, 'white', 20); s.cup((-.18, .39, z), 1.5); s.helmet((.24, .325, z), '#2A6FD0', 'white', -10); s.cup((.62, .39, z), 1.05, '#D9DEE8'); [s.tin((.88 + .135 * i, .325, z), .056, h, c, yaw=-8) for i, (h, c) in enumerate(((.17, MINT), (.22, '#D9572B'), (.14, YEL)))]
    s.helmet((-.94, .945, z), MINT, 'white', 28); [s.tin((-.62 + .15 * i, .945, z), .062, h, c, yaw=12) for i, (h, c) in enumerate(((.21, BLUE), (.16, REDP)))]; s.cup((-.10, 1.01, z), 1.2, '#D98C4A'); s.helmet((.34, .945, z), '#F4F1E8', REDP, -24); s.crate((.86, .945, z), (.20, .075, .11), yaw=-4)
    # a round sign of enamel with an arrow of gold and bulbs
    o = V3((-.02, 1.60, Z0 + .06)); s.rev([(-.05, .0001), (-.05, .475), (.0, .495), (.020, .480), (.024, .455), (.012, .435), (.010, .0001)], o, FRONT, BLUE, PAINT, 64); s.rev([(.0, .500), (.026, .488), (.030, .470), (.024, .455)], o, FRONT, GOLD, CHROME, 64); s.plate(np.array(ARROW) * .66, .022, o + (0, 0, .040), (0, 0, -90), .012, GOLD, CHROME); [s.lamp_(m_ball((.024, .024, .022), 9), o + (.395 * math.sin(a), .395 * math.cos(a), .030), c='#FFCF85', power=70.) for a in np.arange(16) * math.tau / 16]
    # flags along the beam, bulbs from post to post
    s.flags((-5.75, 2.02, Z0 + .34), (-1.6, 2.02, Z0 + .34), .20, 13, (REDP, CREAM, BLUE, YEL)); s.flags((1.6, 2.02, Z0 + .34), (5.75, 2.02, Z0 + .34), .20, 13, (REDP, CREAM, BLUE, YEL)); s.bulbs((-1.45, 2.0, Z0 + .30), (1.45, 2.0, Z0 + .30), .12, 11); s.bulbs((1.6, 2.35, -3.5), (5.9, 2.35, -3.5), .30, 13); s.bulbs((-5.9, 2.35, -3.5), (-1.6, 2.35, -3.5), .30, 13)
    # posters and a clock beside the bench
    for x, y, w, h, c, k, a in ((5.22, .82, .27, .36, CREAM, REDP, 2.0),): s.add(m_box((w, h, .006), .003), (x, y, Z0 + .012), rotm((0, 0, a)), c, DULL); s.plate(np.array(ARROW) * .40, .002, (x, y + .06, Z0 + .021), (0, 0, a + 45), .001, k, DULL); s.box((x, y - .25, Z0 + .020), (.20, .030, .002), .001, (0, 0, a), k, DULL); s.box((x, y - .32, Z0 + .020), (.14, .012, .002), .001, (0, 0, a), '#3A3F4E', DULL)
    o = V3((1.72, 1.36, Z0 + .05)); s.rev([(-.04, .0001), (-.04, .165), (.02, .175), (.034, .160), (.020, .145), (.006, .143)], o, FRONT, REDP, PAINT, 40); s.rev([(.008, .146), (.008, .0001)], o, FRONT, '#F7F1E2', DULL, 32); [s.box(o + (.118 * math.sin(a), .118 * math.cos(a), .011), (.005, .014, .002), .001, (0, 0, -math.degrees(a)), INK, DULL) for a in np.arange(12) * math.tau / 12]; s.box(o + (.030, .022, .014), (.007, .042, .002), .001, (0, 0, -54), INK, DULL); s.box(o + (-.022, .040, .016), (.005, .058, .002), .001, (0, 0, 28), INK, DULL)
def left(s):
    s.edge = .11
    # a seat under the window, with cushions of red leather
    s.box((-3.05, -.80, Z0 + .37), (1.42, .19, .30), .02, None, MINT, WOOD); [s.box((-4.02 + .97 * i, -.80, Z0 + .675), (.44, .145, .012), .010, None, MINT, WOOD) for i in range(3)]; [s.rod((-4.02 + .97 * i - .10, -.73, Z0 + .70), (-4.02 + .97 * i + .10, -.73, Z0 + .70), .011, c=GOLD) for i in range(3)]; s.board((-4.50, -.60, Z0 + .37), (-1.60, -.60, Z0 + .37), (.33, .022), OAK, r=.012)
    for i in range(3): s.soft((-4.00 + .95 * i, -.52, Z0 + .39), '#B5372C', box((0, 0, 0), (.44, .040, .275), .04), ell((0, .02, 0), (.40, .062, .24)), m=HIDE)
    for x, y, r, c, k in ((-4.18, -.27, 14, YEL, (.19, .17, .055)), (-3.86, -.29, -8, '#3C6FB5', (.17, .155, .050))): s.soft((x, y, Z0 + .15), c, box((0, 0, 0), k, .05, (-14, 0, r)), k=.04, m=CLOTH)
    s.helmet((-2.30, -.455, Z0 + .40), '#1E2F78', YEL, 35)
    # an old pump with a lamp of glass on its head
    o = V3((-5.10, Y0, -4.42)); s.rev([(0, .0001), (0, .24), (.03, .25), (.06, .23), (.07, .0001)], o, UP, '#3A3F4E', PAINT, 36); s.soft(o + (0, .55, 0), REDP, box((0, 0, 0), (.185, .46, .145), .07), k=.02); s.soft(o + (0, 1.10, 0), CREAM, box((0, 0, 0), (.150, .11, .115), .06), k=.02); s.box(o + (0, .80, .140), (.125, .135, .014), .012, None, CREAM, PAINT); s.rev([(.0, .095), (.018, .100), (.022, .088), (.012, .082), (.012, .0001)], o + (0, .82, .150), FRONT, SILVER, CHROME, 30); s.rev([(.014, .080), (.014, .0001)], o + (0, .82, .150), FRONT, 'white', DULL, 24); s.box(o + (.018, .838, .168), (.005, .036, .002), .001, (0, 0, -30), REDP, DULL); s.box(o + (0, .50, .146), (.11, .09, .008), .008, None, CREAM, PAINT); s.plate(np.array(ARROW) * .15, .006, o + (0, .50, .160), None, .003, REDP, PAINT)
    s.rev([(-.03, .09), (.0, .095), (.02, .075)], o + (0, 1.215, 0), UP, SILVER, CHROME, 26); s.lamp_(m_ball((.150, .150, .080), 26), o + (0, 1.375, 0), c='#FFE9C2', power=12.); s.edge = 9; s.plate(np.array(ARROW) * .19, .004, o + (0, 1.375, .080), None, .002, REDP, DULL); s.edge = .11
    s.tube([o + (.19, .92, .02), o + (.34, .86, .06), o + (.36, .40, .10), o + (.30, .16, .10), o + (.24, .34, .06), o + (.215, .66, .03)], .020, INK, TYRE, 10, 9); s.tube([o + (.215, .64, .03), o + (.215, .76, .04), o + (.235, .84, .09)], (.026, .024, .012), SILVER, CHROME, 10, 5); s.box(o + (.20, .70, .03), (.02, .05, .03), .01, None, INK, DULL)
    # beside it: a fire extinguisher, a coat rack with a racing suit is left out; tyres that lean
    s.tyre_((-4.42, Y0 + .30, -4.62), .30, nrm(V3((.30, .16, 1))), 20, YEL); s.tyre_((-1.55, Y0 + .27, -4.72), .27, nrm(V3((-.25, .20, 1))), 70)
def right(s):
    s.edge = .11
    s.chest((5.12, Y0, -4.62), yaw=-14); f = lambda q: V3((5.12, Y0 + 1.115, -4.62)) + rotm((0, -14, 0)) @ V3(q)
    # a radio on it
    s.add(m_box((.17, .095, .065), .035), f((.05, .095, 0)), rotm((0, -14, 0)), CREAM, PAINT); s.add(m_box((.09, .060, .006), .004), f((.105, .095, .064)), rotm((0, -14, 0)), '#6B4526', CLOTH); [s.rev([(0, .020), (.016, .018), (.016, .0001)], f((-.075, .125 - .055 * i, .064)), rotm((0, -14, 0)) @ V3((0, 0, 1)), GOLD, CHROME, 14) for i in range(2)]; s.rod(f((-.09, .18, -.03)), f((-.16, .44, -.03)), .004, c=SILVER); s.tin(f((-.24, 0, .02)), .055, .15, '#D9572B', yaw=-20)
    # a rack of steel on the right wall
    for z in (-3.95, -3.05, -2.15): [s.box((x, .02, z), (.020, 1.02, .020), .006, None, '#4B5670', PAINT) for x in (5.52, 5.92)]
    for y in (-.86, -.42, .06, .54, 1.0): s.box((5.72, y, -3.05), (.215, .012, .915), .006, None, '#5A6786', PAINT)
    for z, y, c, h in ((-3.78, -.848, REDP, .26), (-3.60, -.848, BLUE, .22), (-3.40, -.848, YEL, .24), (-3.80, .072, MINT, .20), (-3.62, .072, '#D9572B', .24), (-2.40, .072, BLUE, .20), (-2.60, .072, YEL, .17), (-3.45, .552, REDP, .18), (-3.28, .552, MINT, .22), (-2.34, .552, CREAM, .20)): s.tin((5.70, y, z), .075, h, c, yaw=-80)
    s.crate((5.70, -.848, -2.72), (.17, .12, .28), yaw=0); s.crate((5.70, -.408, -3.55), (.17, .11, .30), '#A97B45'); s.crate((5.70, -.408, -2.62), (.17, .13, .26)); s.helmet((5.68, .072, -3.15), 'white', BLUE, -70); s.helmet((5.68, .552, -2.80), '#F07C1E', 'white', -60); [s.tyre_((5.70, 1.13, z), .20, LEFT, 0) for z in (-3.7, -3.5, -3.3, -2.6)]
    # a door that rolls up, a hose on a reel
    for i in range(17): s.box((X1 - .05, -.93 + .150 * i, .9), (.030, .070, 1.45), .026, None, '#C9D3DF' if i % 6 else YEL, PAINT, lod=0)
    [s.box((X1 - .07, .2, .9 + q * 1.52), (.06, 1.25, .06), .02, None, '#3A3F4E', PAINT, lod=0) for q in S2]
def about(s):
    """What stands about on the floor."""
    s.edge = .10
    def pile(x, z, r, n, rims=(None,), lean=0):
        h = r * .74
        for i in range(n): s.tyre_((x + .02 * math.sin(i * 2.4 + x), Y0 + h * (i + .5), z + .02 * math.cos(i * 2.4)), r, UP, i * 71 + x * 40, rims[i % len(rims)])
    pile(1.12, -4.05, .31, 4); pile(.58, -4.42, .29, 3, (YEL,)); s.tyre_((1.55, Y0 + .30, -3.62), .30, nrm(V3((-.55, .22, .85))), 30, '#E9EEF6')
    s.drum((.02, Y0, -4.50), .21, .62, REDP, 25); s.drum((-.46, Y0, -4.62), .21, .62, BLUE, 0); s.tin((.04, Y0 + .62, -4.52), .07, .16, YEL)
    s.can((3.72, Y0, -3.30), REDP, -30, .95); s.can((4.04, Y0, -3.42), '#3F7F5B', -12, .95); s.cone((2.98, Y0, -3.55), .36, 12); s.cone((3.18, Y0, -3.84), .36, 40)
    pile(4.72, -3.38, .29, 2, ('#E9EEF6',)); s.crate((4.75, Y0 + .44, -3.40), (.17, .10, .15), yaw=20)
    # a trolley jack
    o = V3((2.35, Y0, -3.45)); R = rotm((0, 62, 0)); f = lambda q: o + R @ V3(q); s.add(m_box((.10, .028, .24), .016), f((0, .075, 0)), R, REDP, PAINT); [s.add(m_box((.018, .045, .26), .012), f((q * .085, .080, 0)), R, REDP, PAINT) for q in S2]; s.tube([f((0, .10, -.10)), f((0, .20, .14))], (.030, .026), REDP, PAINT, 10); s.rev([(0, .042), (.018, .048), (.024, .040), (.018, .0001)], f((0, .205, .15)), UP, STL, CHROME, 18); [s.rev([(-.016, .0001), (-.016, .036), (.016, .036), (.016, .0001)], f((q * .105, .036, z)), R @ V3((1, 0, 0)), INK, TYRE, 18) for q in S2 for z in (-.17, .19)]; s.rod(f((0, .10, -.20)), f((0, .62, -.52)), .012, c=SILVER); s.rod(f((0, .52, -.46)), f((0, .62, -.52)), .019, c=INK, m=TYRE)
    # a stool
    o = V3((-1.02, Y0, -3.72)); s.rev([(-.05, .0001), (-.05, .16), (-.01, .175), (.025, .165), (.040, .12), (.044, .0001)], o + (0, .52, 0), UP, '#B5372C', HIDE, 36); s.rev([(-.058, .172), (-.044, .178), (-.030, .176)], o + (0, .52, 0), UP, SILVER, CHROME, 36); [s.rod(o + (.10 * math.cos(a), .48, .10 * math.sin(a)), o + (.19 * math.cos(a), .0, .19 * math.sin(a)), .013, c=SILVER) for a in np.arange(4) * math.tau / 4 + .5]; s.ring(o + (0, .18, 0), .155, .010, UP, SILVER, CHROME, 30, 7)
    # a compressor with a hose
    o = V3((-2.62, Y0, -3.62)); R = rotm((0, 24, 0)); f = lambda q: o + R @ V3(q); s.add(m_rev([(-.30, .0001), (-.29, .05), (-.26, .115), (-.21, .145), (.21, .145), (.26, .115), (.29, .05), (.30, .0001)], 34, 60), f((0, .22, 0)), R, YEL, PAINT); s.add(m_box((.11, .055, .09), .03), f((-.07, .43, 0)), R, '#3A3F4E', PAINT); [s.add(m_box((.012, .05, .07), .004), f((.09 + .024 * i, .43, 0)), R, STL, BRUSH) for i in range(5)]; [s.rev([(-.018, .0001), (-.018, .060), (.018, .060), (.018, .0001)], f((.20, .06, q * .15)), R @ V3((0, 0, 1)), INK, TYRE, 22) for q in S2]; s.rod(f((-.20, .10, 0)), f((-.20, .0, 0)), .018, c=INK, m=DULL); s.tube([f((.30, .26, 0)), f((.40, .26, 0)), f((.40, .42, 0)), f((.28, .46, 0))], .010, SILVER, CHROME, 7, 4); a = np.linspace(0, 3.2 * math.tau, 90); s.tube([f((.05 + (.19 + .004 * x) * math.cos(x), .012 + .008 * (x / math.tau), .52 + (.19 + .004 * x) * math.sin(x))) for x in a], .011, '#D9572B', TYRE, 7)
    # a broom, brushes, a plant in a tin: somebody lives here
    s.rod((1.80, Y0 + .10, -4.92), (1.86, .52, -5.02), .013, c=PINE, m=WOOD); s.add(m_box((.13, .025, .03), .010), (1.80, Y0 + .10, -4.91), rotm((0, 0, 3)), REDP, PAINT); s.add(m_box((.125, .038, .024), .006), (1.795, Y0 + .040, -4.905), None, '#C9A25E', CLOTH)
    s.rev([(0, .0001), (0, .10), (.20, .135), (.205, .145), (.215, .142), (.205, .125), (.17, .0001)], (-5.45, Y0, -3.62), UP, '#D9572B', DULL, 30)
    for i in range(15): a = i * 2.4; l = .34 + .10 * math.sin(i * 1.3); d = V3((math.cos(a), 0, math.sin(a))); P = [V3((-5.45, Y0 + .18, -3.62)) + d * l * x * (.35 + .5 * x) + V3((0, l * 1.35 * x * (1.25 - .55 * x), 0)) for x in np.linspace(0, 1, 7)]; w = [.012, .034, .046, .048, .040, .024, .002]; q = nrm(np.cross(d, UP)); V = np.array([[p - q * k, p + V3((0, -.010, 0)), p + q * k] for p, k in zip(P, w)]).reshape(-1, 3); N = np.tile(nrm(V3((0, 1, 0)) - d * .5), (len(V), 1)); T = quads(7, 3); s.add((V, N, T), c='#3E8E4A' if i % 3 else '#5BAA55', m=CLOTH); s.add((V - N * .003, -N, T), c='#2F7440', m=CLOTH)
def outside(s):
    """What one sees through the windows and the gate: a sky in the evening, hills, trees, the road. In finished light."""
    s.edge = 9; mixc = lambda a, b, t: lin(a) * (1 - t) + lin(b) * t
    def sky(P, cols):                                       # a wide strip, from the horizon to above
        P = np.array(P, float); k = len(cols); v = np.vstack([P + (0, 34. * (i / (k - 1)) ** 1.5 - 3, 0) for i in range(k)]); m = len(P); s.parts.append((v, np.tile((0., 0, 1), (len(v), 1)), quads(k, m), np.repeat(np.stack([lin(c) if isinstance(c, str) else c for c in cols]), m, 0), VIEW, 2)); s.fine.append(9)
    sky([(-34, 0, -27), (12, 0, -27)], ('#FFD9A0', '#FFE3B4', '#FBD7B8', '#C9CFE6', '#86B4EA', '#5C95E0')); sky([(-24, 0, -20), (-24, 0, 24)], ('#FFE6BE', '#EBE6DC', '#C2DAF2', '#8FBFF2', '#68A3EA', '#4A86DC')); sky([(-30, 0, 34), (30, 0, 34)], ('#F4F2E6', '#DCEAF6', '#B4D6F8', '#86BCF6', '#5E9FF0', '#3F82E2'))
    def card(pts, z, c): v2, t = m_flat([np.array(pts, float)]); v = np.column_stack([v2, np.full(len(v2), z)]); y = np.clip((v[:, 1] + 1) / 3.5, 0, 1)[:, None]; s.parts.append((v, np.tile((0., 0, 1), (len(v), 1)), t, lin(c) * (.72 + .5 * y), VIEW, 2)); s.fine.append(9)
    x = np.linspace(-19, 9, 60); hill = lambda y0, a, f, p: [(q, y0 + a * math.sin(q * f + p) + a * .4 * math.sin(q * f * 2.7 + p * 2)) for q in x]
    for z, y0, a, f, p, c in ((-23, 2.6, .8, .33, .4, '#E9B48C'), (-20, 1.6, .7, .42, 2.0, '#CF9A72'), (-16, .5, .5, .55, 1.0, '#A3A05C'), (-12, -.6, .3, .7, .2, '#7FA148')): card([(-19, -3), (9, -3), *hill(y0, a, f, p)[::-1]], z, c)
    def tree(p, h, c):                                      # heaps of leaves, lit from the side of the sun
        for i, (dx, dy, dz, r) in enumerate(((0, 0, 0, .62), (-.46, -.18, .1, .46), (.44, -.12, .15, .48), (.10, .42, .0, .46), (-.2, -.38, .2, .50), (.26, -.40, .22, .44))):
            v, n, t = m_ball((r * h, r * h * .92, r * h * .9), 18); k = np.clip(.62 + .42 * n[:, 1] - .22 * n[:, 0], .18, 1.2)[:, None]; s.parts.append((v + V3(p) + V3((dx, dy, dz)) * h, n, t, lin(c) * k * (1, 1, 1 - .25 * k.min()), VIEW, 1)); s.fine.append(9)
        s.tube([V3(p) + (0, -h * 1.5, 0), V3(p) + (0, -h * .4, 0)], .10 * h, '#6B4A30', VIEW, 8)
    for i in range(9): q = -13.5 + 1.75 * i + .4 * math.sin(i * 3.1); h = .95 + .3 * math.sin(i * 1.7); tree((q, .25 + .55 * h, -10.6 + .7 * math.sin(i)), h, ('#7E9E45', '#9AAE4C', '#C09A3E')[i % 3])
    s.lamp_(m_ball((1.1, 1.1, .1), 24), (-7.6, 4.0, -24), c='#FFE2A0', power=9.)
    g = 34.; v = np.array([(-g, -1.02, Z1), (g, -1.02, Z1), (g, -1.02, g), (-g, -1.02, g)], float); s.parts.append((v, np.tile((0., 1, 0), (4, 1)), np.array([(0, 1, 2), (0, 2, 3)]), np.stack([lin(c) for c in ('#A6A49E', '#A6A49E', '#C9CBC4', '#C9CBC4')]), VIEW, 2)); s.fine.append(9)
    v = np.array([(-g, -1.0, 15), (g, -1.0, 15), (g, -.4, g), (-g, -.4, g)], float); s.parts.append((v, np.tile((0., 1, 0), (4, 1)), np.array([(0, 1, 2), (0, 2, 3)]), np.stack([lin(c) for c in ('#7DB452', '#7DB452', '#A4CC74', '#A4CC74')]), VIEW, 2)); s.fine.append(9)
    for i in range(13): q = -19 + 3.1 * i + .7 * math.sin(i * 2.1); h = 1.9 + .6 * math.sin(i * 1.3); tree((q, .9 + .55 * h, 21 + 2.4 * math.sin(i * 1.9)), h, ('#4E9446', '#6CAA4E', '#3E8450')[i % 3])
    for i in range(9): q = -12 + 3. * i; tree((-15 - 1.5 * math.sin(i * 2.), .8, -14 + 3.1 * i), 1.5, ('#4E9446', '#6CAA4E')[i % 2])
def scene():
    s = Set(); [f(s) for f in (room, bench, wallthings, left, right, about, outside)]; return s
# ---- light -----------------------------------------------------------------------------------------------------------------------
SUN = nrm(V3((-.40, .47, -.80))); SUNL = V3((1., .66, .36)) * 13.; SKYC = [(.20, .19, .18), (.95, .86, .78), (.62, .74, .98), (.34, .50, .92)]; SKYK = 2.6
def floorcolor(x, z):
    """Colour of the floor (linear) for the light it throws back; the shader paints it finer."""
    return np.tile(lin('#7C8596') * .62, (len(x), 1))
def collect(s):
    V, N, C_, M, T, E, L_, X_, b = [], [], [], [], [], [], [], [], 0
    def put(v, n, c, m, t, e, l, fine):
        nonlocal b
        k = len(v); att = np.hstack([v, n, np.broadcast_to(c, (k, 3))]); w, t = finer(att, np.asarray(t), fine * 1.75) if fine < 5 and m != VIEW else (att, np.asarray(t)); V.append(w[:, :3]); N.append(nrm(w[:, 3:6])); C_.append(w[:, 6:9]); M.append(np.full(len(w), m)); T.append(t + b); E.append(np.tile(e, (len(t), 1))); L_.append(np.full(len(t), l)); X_.append(np.tile((float(np.ptp(v, 0).argmax()), max(e) / max(1e-6, float(np.max(c)))), (len(w), 1))); b += len(w)
    for i, (v, n, t, c, m, l) in enumerate(s.parts): col = lin(c) if isinstance(c, str) else np.asarray(c, float); put(np.asarray(v, float), np.asarray(n, float), col, m, t, col * s.glows[i] if i in s.glows else (0, 0, 0), l, s.fine[i])
    return dict(v=np.vstack(V).astype('f4'), n=np.vstack(N).astype('f4'), c=np.vstack(C_).astype('f4'), m=np.concatenate(M), t=np.vstack(T).astype('i4'), e=np.vstack(E).astype('f4'), l=np.concatenate(L_), x=np.vstack(X_))
def finer(att, t, e):                                       # like carkit.finer, for points that carry more than their place: the longest side is cut in halves
    for _ in range(14):
        P = att[:, :3]; L = np.linalg.norm(P[t[:, [1, 2, 0]]] - P[t], axis=2); j = L.argmax(1); k = L.max(1) > e
        if not k.any(): break
        a, j = t[k], j[k]; r = np.arange(len(a)); A, B, C_ = a[r, j], a[r, (j + 1) % 3], a[r, (j + 2) % 3]; ed = np.sort(np.stack([A, B], 1), 1); u, i = np.unique(ed, axis=0, return_inverse=True); m = len(att) + i.ravel(); att = np.vstack([att, att[u].mean(1)]); t = np.vstack([t[~k], np.stack([A, m, C_], 1), np.stack([m, B, C_], 1)])
    return att, t
FL = 384                                                    # points of the light on the floor, per side
class Lit:
    """The set with its light: per point, and on the floor."""
    def __init__(s, G, spp=64, bounce=4):
        s.G = G; k = len(G['v']); g = np.linspace(0, 1, 61); u, w = np.meshgrid(g, g, indexing='ij'); fv = np.stack([X0 + (X1 - X0) * u.ravel(), np.full(u.size, Y0), Z0 + (Z1 - Z0) * w.ravel()], 1); ft = quads(61, 61) + k; ft = oriented(np.vstack([np.zeros((k, 3)), fv]), np.vstack([np.zeros((k, 3)), np.tile((0., 1, 0), (len(fv), 1))]), ft)
        table = m_rev([(-.02, .0001), (-.02, 2.08), (.06, 2.08), (.06, .0001)], 60); tv = table[0][:, [1, 0, 2]] * (1, 1, 1) + (0, Y0, 0); tt = table[2] + k + len(fv); s.v = np.vstack([G['v'], fv, tv]).astype('f4'); s.t = np.vstack([G['t'], ft, tt]).astype('i4'); s.n = np.vstack([G['n'], np.tile((0., 1, 0), (len(fv), 1)), table[1][:, [1, 0, 2]]]).astype('f4')
        view = G['m'] == VIEW; alb = np.where(view[:, None], 0, G['c']); s.alb = np.vstack([alb, floorcolor(fv[:, 0], fv[:, 2]), np.tile(lin('#8C94A4') * .6, (len(tv), 1))]).astype('f4'); e = G['e'].copy(); vt = view[G['t'][:, 0]]; e[vt] += G['c'][G['t'][vt, 0]] * np.where(e[vt].sum(1) > 0, 0, 1.15)[:, None]
        s.show = np.vstack([e, np.zeros((len(ft) + len(tt), 3))]).astype('f4'); lamp = np.where(vt[:, None], 0, s.show[:len(e)]); s.emit = np.vstack([lamp, np.zeros((len(ft) + len(tt), 3))]).astype('f4'); C.rays_build; s.set(s.emit); rnd = np.arange(len(s.v)); t0 = time.time()
        s.light = np.empty((len(s.v), 3), 'f4'); C2.glow_bake(ptr(f4(s.v)), ptr(f4(s.n)), len(s.v), spp, bounce, F(.004), 1, ptr(s.light)); s.mend(); print(f'light of {len(s.v)} points: {time.time() - t0:.0f} s', flush=True)
    def set(s, emit): C2.rays_build(ptr(s.v), ptr(s.t), len(s.t)); C2.glow_set(ptr(s.v), ptr(s.alb), len(s.v), ptr(f4(emit)), ptr(f4(np.array(SKYC) * SKYK)), ptr(f4(SUN)), ptr(f4(SUNL)), F(.035))
    def mend(s):                                            # points inside other things take the light of their neighbours; a little smoother
        lum = s.light.sum(1); ed = np.vstack([s.t[:, [0, 1]], s.t[:, [1, 2]], s.t[:, [2, 0]]]); ed = np.vstack([ed, ed[:, ::-1]]); ok = (s.n[ed[:, 0]] * s.n[ed[:, 1]]).sum(1) > .8; ed = ed[ok]
        for _ in range(3): bad = lum < .012; e = ed[bad[ed[:, 0]] & ~bad[ed[:, 1]]]; a, c = np.zeros((len(lum), 3)), np.zeros(len(lum)); np.add.at(a, e[:, 0], s.light[e[:, 1]]); np.add.at(c, e[:, 0], 1); q = c > 0; s.light[q] = (.8 * a[q] / c[q][:, None]).astype('f4'); lum = s.light.sum(1)
        a, c = s.light * 1.5, np.full(len(lum), 1.5); np.add.at(a, ed[:, 0], s.light[ed[:, 1]]); np.add.at(c, ed[:, 0], 1); s.light = (a / c[:, None]).astype('f4')
    def floor(s, spp=128, n=FL):
        g = (np.arange(n) + .5) / n; u, w = np.meshgrid(g, g); p = np.stack([X0 + (X1 - X0) * u.ravel(), np.full(u.size, Y0), Z0 + (Z1 - Z0) * w.ravel()], 1); q = np.empty((len(p), 3), 'f4'); tb = np.hypot(p[:, 0], p[:, 2]) < 2.10; p[tb, 1] = Y0 + .061; C2.glow_bake(ptr(f4(p)), ptr(f4(np.tile((0., 1, 0), (len(p), 1)))), len(p), spp, 4, F(.004), 5, ptr(q)); return q.reshape(n, n, 3)
    def see(s, o, d): r = np.empty((len(d), 4), 'f4'); s.set(s.show); C2.glow_see(ptr(f4(np.broadcast_to(o, d.shape))), ptr(f4(d)), len(d), ptr(s.light), ptr(r)); return r
def octb(n): return np.round((octa(n) * .5 + .5) * 255).astype('i4')
CUBE = [lambda u, v: (1 + 0 * u, -v, -u), lambda u, v: (-1 + 0 * u, -v, u), lambda u, v: (u, 1 + 0 * u, v), lambda u, v: (u, -1 + 0 * u, -v), lambda u, v: (u, -v, 1 + 0 * u), lambda u, v: (-u, -v, -1 + 0 * u)]
def cubedirs(n, jx=.5, jy=.5): g = lambda j: (np.arange(n) + j) / n * 2 - 1; u, v = np.meshgrid(g(jx), g(jy)); return nrm(np.stack([np.stack(f(u, v), -1) for f in CUBE])).reshape(-1, 3)
def cubeask(cube, d):
    """Colours of a cube (6, n, n, 3) in the directions d, between its points."""
    n = cube.shape[1]; a = np.abs(d); k = a.argmax(1); r = np.arange(len(d)); s = d[r, k] >= 0; f = k * 2 + ~s; m = a[r, k]; x, y, z = d.T; u = np.choose(f, [-z, z, x, x, x, -x]) / m; v = np.choose(f, [-y, -y, z, -z, -y, -y]) / m; U, W = np.clip((u * .5 + .5) * n - .5, 0, n - 1), np.clip((v * .5 + .5) * n - .5, 0, n - 1); i, j = np.minimum(U.astype(int), n - 2), np.minimum(W.astype(int), n - 2); p, q = (U - i)[:, None], (W - j)[:, None]; return (cube[f, j, i] * (1 - p) + cube[f, j, i + 1] * p) * (1 - q) + (cube[f, j + 1, i] * (1 - p) + cube[f, j + 1, i + 1] * p) * q
ROUGH = [0, .10, .22, .40, .65, 1.]
def soften(cube, n, rough, k):
    """The same surroundings as something less smooth mirrors them (GGX, seen from straight ahead)."""
    d = cubedirs(n); i = np.arange(k) + .5; a2 = max(rough, .02) ** 4; u = i / k; ct = np.sqrt((1 - u) / (1 + (a2 - 1) * u)); st = np.sqrt(np.maximum(0, 1 - ct * ct)); x = np.where(np.abs(d[:, 1:2]) < .9, V3((0, 1, 0)), V3((1, 0, 0))); x = nrm(np.cross(x, d)); y = np.cross(d, x); S, W = np.zeros((len(d), 3)), np.zeros(len(d)); turn = np.random.default_rng(3).random(len(d)) * math.tau
    for c, s_, j in zip(ct, st, range(k)): ph = j * 2.399963 + turn; h = d * c + x * (s_ * np.cos(ph))[:, None] + y * (s_ * np.sin(ph))[:, None]; l = 2 * (h * d).sum(1)[:, None] * h - d; w = np.maximum((l * d).sum(1), 0); S += cubeask(cube, l) * w[:, None]; W += w
    return (S / np.maximum(W, 1e-6)[:, None]).reshape(6, n, n, 3)
def harmonics(cube):
    """Soft light from all sides: nine colours, already folded with the cosine and divided by pi."""
    n = cube.shape[1]; d = cubedirs(n); g = (np.arange(n) + .5) / n * 2 - 1; u, v = np.meshgrid(g, g); w = np.tile((1 / (1 + u * u + v * v) ** 1.5).ravel(), 6); w *= 4 * math.pi / w.sum(); x, y, z = d.T; Y = [.282095 + 0 * x, .488603 * y, .488603 * z, .488603 * x, 1.092548 * x * y, 1.092548 * y * z, .315392 * (3 * z * z - 1), 1.092548 * x * z, .546274 * (x * x - y * y)]; A = [1, 2 / 3, 2 / 3, 2 / 3, .25, .25, .25, .25, .25]; c = cube.reshape(-1, 3); return [[float(q) for q in np.round((c * (y_ * w)[:, None]).sum(0) * a * k, 5)] for y_, a, k in zip(Y, A, (.282095, .488603, .488603, .488603, 1.092548, 1.092548, .315392, 1.092548, .546274))]
def shared(c):
    """Three colours that share one exponent (RGB9_E5): bright lamps and dark corners in 32 bits."""
    c = np.clip(c, 0, 60000.); m = np.maximum(c.max(-1), 1e-9); e = np.clip(np.floor(np.log2(m)) + 16, 0, 31); k = 2.0 ** (e - 24); over = np.round(m / k) >= 512; e = np.where(over, e + 1, e); k = 2.0 ** (e - 24); q = np.minimum(np.round(c / k[..., None]), 511).astype('u4'); return q[..., 0] | q[..., 1] << 9 | q[..., 2] << 18 | e.astype('u4') << 27
def sky_file(L, out, at=(0, -.52, 0), n=256):
    """What a car on the turntable sees all round, from sharp to soft."""
    S = np.zeros((6 * n * n, 3)); J = [(.125 + .25 * i, .125 + .25 * j) for i in range(4) for j in range(4)]
    for a, b in J: S += L.see(V3(at), cubedirs(n, a, b))[:, :3] / len(J)
    S = np.minimum(S, 40.).reshape(6, n, n, 3); half = lambda c: c.reshape(6, c.shape[1] // 2, 2, c.shape[2] // 2, 2, 3).mean((2, 4)); H = half(S); levels = [S, soften(S, n // 2, ROUGH[1], 24), soften(H, n // 4, ROUGH[2], 48), soften(H, n // 8, ROUGH[3], 160), soften(half(H), n // 16, ROUGH[4], 400), soften(half(H), n // 32, ROUGH[5], 700)]
    j = json.dumps(dict(n=n, levels=len(levels), sh=harmonics(H)), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); raw = np.concatenate([shared(c).reshape(6, -1).ravel() for c in levels]).astype('<u4'); b = np.frombuffer(raw.tobytes(), 'u1').reshape(-1, 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b.T.tobytes(), 9, mtime=0); open(f'{out}/garage.sky.bin', 'wb').write(data); print('sky:', len(data) // 1024, 'KB', flush=True); return levels
LK = 6.                                                     # brightest light that the points can keep
def calm_(f):
    """The light on the floor without the grain of single rays: wide where the floor is free, narrow at the foot of things (their shade stays)."""
    from scipy.ndimage import gaussian_filter as G, distance_transform_edt as D
    open_ = (f.sum(-1) > .004).astype(float); open_[G(open_, 1.5) < .35] = 0; far = np.clip((D(open_) - 2) / 12, 0, 1); soft = lambda s: np.stack([G(np.minimum(f[..., k], 12 * np.median(f[..., k]) + .5) * open_, s) for k in range(3)], -1) / np.maximum(G(open_, s), 1e-3)[..., None]; a, b, c = soft(1.3), soft(3.), soft(7.); w = np.clip(far * 2, 0, 1)[..., None]; x = np.clip(far * 2 - 1, 0, 1)[..., None]; o = (a * (1 - w) + b * w) * (1 - x) + c * x; return np.where(open_[..., None] > 0, o, f)
def less_(v, t, A, m, share):
    """Fewer triangles over the same points, stuff by stuff: none may lose its area (flat walls and thin cushions would vanish)."""
    t = np.asarray(t); area = lambda t: np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1).sum(); near = np.linalg.norm(v[t].mean(1) - (1.55, Y0 + .30, -3.62), axis=1) < .34; out = [t[near]] if near.any() else []; t = t[~near]; stuff = m[t[:, 0]]      # (the spare wheel stands right behind the car: it stays as it is)
    for k in np.unique(stuff):
        g = t[stuff == k]; k_ = share
        while True:
            if k_ >= .97: out.append(g); break
            flat = k == BRICK; u, i = np.unique(g, return_inverse=True); q, f, _ = simplify(v[u], i.reshape(-1, 3).astype('u4'), A[u] * (.25 if flat else 1), max(8, len(g) * (min(k_, .06) if flat else k_)), 0, lock=flat); f = u[q[f]]      # (a flat wall keeps its edge)
            if len(f) and area(f) > (.965 if area(g) > .5 else .85 if k == BRUSH else .55) * area(g): out.append(f); break
            k_ *= 1.35
    return np.vstack(out)
def set_file(s, L, out, spp=128, near=.5):
    """The set for the game: pieces by place, each in two finenesses."""
    G = L.G; n = len(G['v']); light = L.light[:n]; T = G['t']; mid = G['v'][T].mean(1); view = G['m'][T[:, 0]] == VIEW; x, y, z = mid.T; cell = np.select([view, y > 2.2, (z < -2.6) & (x < -1.75), (z < -2.6) & (x < 1.35), z < -2.6, x > 4.8, x < -4.8], [0, 1, 2, 3, 4, 5, 6], 7); parts, body, info = [], [], []
    col = G['c'].copy(); lamp = G['m'] == LAMP; light = light.copy(); light[lamp] = np.minimum(G['x'][lamp, 1:2] * .12 + 1.6, LK)
    for c in range(8):
        F = T[cell == c]
        while len(F):
            u = np.unique(F); k = len(F)
            if len(u) > 60000: k = len(F) * 55000 // len(u)
            t, F = F[:k], F[k:]; A = lambda o: np.hstack([G['n'][o] * .02, srgb(col[o]) * .12, np.sqrt(light[o]) * .10, np.eye(16)[G['m'][o]] * .2]); u, i = np.unique(t.ravel(), return_index=True); to = np.zeros(n, 'i4'); to[u] = np.arange(len(u)); t0 = to[t]; m0 = G['m'][u]; V0 = G['v'][u]; ar = lambda v, t, m: np.bincount(m[t[:, 0]], np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1), 16); was = ar(V0, t0, m0); sh = near * (1, .32, .9, .9, 1, .6, .6, .5)[c]
            while True:                                      # (as few as possible, but nothing may lose its area)
                q, t, er = simplify(V0, t0.astype('u4'), A(u), len(t0) * sh, 0); now = ar(V0[q], t, m0[q]); sh *= 1.3
                if sh >= 1.3 or (now >= was * np.where(was > .5, .97, .70)).all(): break
            o = u[q]; t = t.astype('i4'); v = G['v'][o]; few = less_(v, t, A(o), G['m'][o], .30).astype('i4'); print('piece', c, len(to[to > 0]), 'points', k, '->', len(t), '->', len(few), 'error', round(float(er), 4)); lo, hi = v.min(0), v.max(0); size = float((hi - lo).max())
            body.append(b''.join([codes(t), planes(np.round((v - lo) / size * 65535).astype('i4'), 16), planes(np.round(octa(G['n'][o]) * 2047).astype('i4') + 2048, 16), planes(np.round(np.sqrt(np.clip(col[o], 0, 1)) * 255).astype('i4')), planes(np.round(np.clip(G['m'][o] * 0 + 255, 0, 255)).astype('i4')), planes(G['m'][o]), planes(np.round(np.sqrt(np.clip(light[o] / LK, 0, 1)) * 255).astype('i4')), planes(G['x'][o, 0].astype('i4')), few.astype('<u2').tobytes()])); info.append(dict(v=len(o), t=len(t), glass=0, few=len(few), cell=c, lo=r5(lo), hi=r5(hi), size=round(size, 5)))
    f = calm_(L.floor(spp)); fb = np.round(np.sqrt(np.clip(f / LK, 0, 1)) * 255).astype('u1'); j = json.dumps(dict(name='garage', parts=info, floor=[FL, X0, X1, Z0, Z1], lk=LK), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b''.join(body) + b''.join(planes(fb[..., k].ravel().astype('i4')) for k in range(3)), 9, mtime=0); open(f'{out}/garage.bin', 'wb').write(data); print('set:', len(data) // 1024, 'KB', sum(p['t'] for p in info), 'triangles', sum(p['few'] for p in info), 'few', len(info), 'pieces', flush=True)
def slim(src, out, share=.62):
    """A set that is there already, with fewer triangles (nothing is baked again)."""
    r = gzip.open(src).read(); n = int(np.frombuffer(r, '<u4', 1)[0]); I = json.loads(r[4:4 + n]); at = 4 + n; b = np.frombuffer(r, 'u1'); body, info = [], []
    def col(c, wide):
        nonlocal at
        z = b[at:at + c].astype(int) + (b[at + c:at + 2 * c].astype(int) << 8) if wide else b[at:at + c].astype(int); at += c * (2 if wide else 1); return np.cumsum(np.where(z & 1, -((z + 1) >> 1), z >> 1)) & (0xffff if wide else 0xff)
    for p in I['parts']:
        m = p['t'] * 3; c = b[at:at + m].astype(int) + (b[at + m:at + 2 * m].astype(int) << 8); top = np.cumsum(c == 0) - (c == 0); t = (top - c).reshape(-1, 3); at += 2 * m; P, N = np.stack([col(p['v'], True) for _ in range(3)], 1), np.stack([col(p['v'], True) for _ in range(2)], 1); C_ = np.stack([col(p['v'], False) for _ in range(4)], 1); M = col(p['v'], False); E = np.stack([col(p['v'], False) for _ in range(4)], 1); at += p['few'] * 6
        v = np.array(p['lo']) + P / 65535 * p['size']; M[(M == PAINT) & (np.linalg.norm(v - (1.55, Y0 + .30, -3.62), axis=1) < .31) & (C_[:, :3].min(1) > 200)] = BRUSH      # (the spare wheel was baked with a painted rim)
        A = np.hstack([(N - 2048) / 2047 * .02, C_[:, :3] / 255 * .12, E[:, :3] / 255 * .10 * math.sqrt(LK), np.eye(16)[M] * .2]); ar = lambda t: np.bincount(M[t[:, 0]], np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1) / 2, 16); was = ar(t); sh = share
        while True:
            q, f, er = simplify(v, t.astype('u4'), A, len(t) * sh, 0); f = q[f].astype(int); sh *= 1.12
            if sh > 1.12 or (ar(f) >= was * np.where(was > .25, .97, .70)).all(): break
        f = t if sh > 1.12 else f; u, i = np.unique(f.ravel(), return_index=True); o = u[np.argsort(i)]; to = np.zeros(p['v'], int); to[o] = np.arange(len(o)); f = to[f]; few = less_(v[o], f.astype('i4'), A[o], M[o], .28); lo, hi = v[o].min(0), v[o].max(0); size = float((hi - lo).max())
        body.append(b''.join([codes(f.astype('i4')), planes(np.round((v[o] - lo) / size * 65535).astype('i4'), 16), planes(N[o].astype('i4'), 16), planes(C_[o].astype('i4')), planes(M[o].astype('i4')), planes(E[o].astype('i4')), few.astype('<u2').tobytes()])); info.append(dict(p, v=len(o), t=len(f), few=len(few), lo=r5(lo), hi=r5(hi), size=round(size, 5))); print('piece', p['cell'], p['t'], '->', len(f), '->', len(few), 'error', round(float(er), 4), flush=True)
    j = json.dumps(dict(I, parts=info), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b''.join(body) + r[at:], 9, mtime=0); open(out, 'wb').write(data); print('set:', len(data) // 1024, 'KB', sum(p['t'] for p in info), 'triangles', sum(p['few'] for p in info), 'few')
def tone(c): c = np.maximum(c, 0); x = c.min(-1, keepdims=True); c = c - np.where(x < .08, x - 6.25 * x * x, .04); p = c.max(-1, keepdims=True); q = 1 - .0576 / np.maximum(p - .52, 1e-6); hi = c * (q / np.maximum(p, 1e-6)); g = 1 - 1 / (.15 * (p - q) + 1); return srgb(np.where(p > .76, hi * (1 - g) + q * g, c))
def picture(L, eye, look, focal, w, h, shift=(0, 0), ss=2):
    eye, look = V3(eye), V3(look); f = nrm(look - eye); r = nrm(np.cross(f, UP)); u = np.cross(r, f); W, H = w * ss, h * ss; x, y = np.meshgrid((np.arange(W) + .5) / W * 2 - 1, 1 - (np.arange(H) + .5) / H * 2); d = nrm(f + r * ((x - shift[0]) * w / h / 2 / focal)[..., None] + u * ((y - shift[1]) / 2 / focal)[..., None]).reshape(-1, 3); c = L.see(eye, d)[:, :3].reshape(H, W, 3); c = tone(c).reshape(h, ss, w, ss, 3).mean((1, 3)); return (np.clip(c, 0, 1) * 255 + .5).astype('u1')
def orbit(yaw, pitch, far, y): a, b = math.radians(yaw), math.radians(pitch); return V3((math.sin(a) * math.cos(b) * far, y + math.sin(b) * far, math.cos(a) * math.cos(b) * far)), V3((0, y, 0))
if __name__ == '__main__':
    from PIL import Image
    A = sys.argv[1:]; O = {a.split('=')[0]: a.split('=')[1] for a in A if '=' in a}
    if 'slim' in O: slim(O['slim'], O['out'], float(O.get('share', .62))); sys.exit()
    t0 = time.time(); G = collect(scene()); print(len(G['v']), 'points', len(G['t']), 'triangles', f'{time.time() - t0:.0f} s', flush=True); L = Lit(G, int(O.get('spp', 24)))
    if 'out' in O: os.makedirs(O['out'], exist_ok=True); sky_file(L, O['out']); set_file(None, L, O['out'], int(O.get('fspp', 96))); print('files', f'{time.time() - t0:.0f} s', flush=True)
    if 'see' in O:
        e, l = orbit(-34, 13, 6.4, -.48); e2, l2 = orbit(36, 17, 3.75, -.36); P = [picture(L, e, l, 1.25, 412, 860, (0, .30)), picture(L, e2, l2, 1.25, 1000, 480, (-.46, -.03)), picture(L, (0, .6, 5.6), (0, .1, -5), .8, 1000, 560), picture(L, (0, .6, -4.6), (0, .1, 5), .8, 1000, 560)]; [Image.fromarray(p).save(f'{O["see"][:-4]}-{i}.jpg', quality=90) for i, p in enumerate(P)]; print('seen', f'{time.time() - t0:.0f} s')
