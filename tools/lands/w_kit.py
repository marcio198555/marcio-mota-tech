"""What the four new worlds share: a road that leaves the ground (walls, lamps at its rims, columns that never stand on the road below),
posts of light beside the road, the views of the flight before the race, a look from above for who draws a line."""
from c_kit import *
S__ = (1, -1)

def lift(T, up):
    """Where `up` is true the road is on its own (the land does not come with it): it gets walls, no verge."""
    T.on = 1 - gaussian_filter1d(up * 1.0, 1.0 / T.ds, mode='wrap'); T.on = np.where(up > 0, 0, np.where(T.on > .97, 1, T.on))

def walls(C, up, side, deck, lips, every=1.0):
    """Walls, a deck below and a strip of light on each rim, where `up` is true."""
    T, th = C.t, C.things
    for q in np.arange(0, T.L, every):
        if not up[T.i(q)]: continue
        p, F_ = T.pose(q); hw = float(T.hw[T.i(q)]); th.box(p - F_[:, 1] * .34, (hw + .42, .20, every * .53), .03, F_, deck, DULL)
        for i, d in enumerate(S__): o = p + F_[:, 0] * d * (hw + .24); th.box(o + F_[:, 1] * .14, (.19, .32, every * .53), .05, F_, side[int(q / every) % len(side)], DULL); th.box(o + F_[:, 1] * .50, (.07, .06, every * .50), .02, F_, lips[i], LAMP)

def columns(C, up, thing, every=9.0, high=2.6, foot=None):
    """Something that carries the road where it is high, never on the road below. thing(height) -> a model standing on y = 0."""
    T = C.t; low = np.where(~(up > 0))[0]
    for q in np.arange(3, T.L, every):
        for dq in (0, 1.5, -1.5, 3, -3):
            p, F_ = T.pose(q + dq)
            if not up[T.i(q + dq)] or p[1] < high or (len(low) and (np.hypot(T.p[low, 0] - p[0], T.p[low, 2] - p[2]) - T.hw[low]).min() < 2.0): continue
            g = C.gr(p[0], p[2]) if foot is None else foot; h = p[1] - .5 - g
            if h > 1: C.solid(thing(h), p[0], p[2], 1.0, y=g - 1.0); C.taken.append((p[0], p[2], 1.4)); break

def posts(C, thing, color, every=12.0, u=1.3, y=1.6, power=110, reach=10, skip=None):
    """Lamps beside the road, by turns left and right, each with its light."""
    T = C.t; look = looker(T)
    for i, q in enumerate(np.arange(4, T.L, every)):
        d = 1 if i % 2 else -1; k = T.i(q)
        if skip is not None and skip[k]: continue
        p, F_ = look(q, d * (float(T.hw[k]) + u), d)
        if thing is not None and C.free(p[0], p[2], .3, .7): C.solid(thing, p[0], p[2], 1.0, R=F_, y=p[1] - 1.0, take=.4)
        C.lamp(p[0], p[1] + y, p[2], power, color, reach=reach)

def spots(C, names, n, near=3.0, far=22.0, q=(1.0, 2.0), r=.5, ok=None):
    """n things near the road, on the ground."""
    C.scatter(names, n, (lambda x, z, h, e: S_(near - 1, near + 1, e) * S_(far + 3, far - 3, e) * (1 if ok is None else ok(x, z, h, e))), q, r, near - 1)

def tour(T):
    """Three views from above for the flight before the race."""
    out = []
    for k, (a, side, high) in enumerate(((.12, 1, 14), (.45, -1, 20), (.74, 1, 9))):
        p, F_ = T.pose(T.L * a); o, _ = T.pose(T.L * a + 26); e = p + F_[:, 0] * side * (22 if high > 10 else 10) + UPV * high; on, _ = T.pose(T.L * a + 7); out.append([round(float(v), 1) for v in (*e, *o, *(on - p))])
    return out

def view(eye, look, drift):
    """One view of the flight before the race: from where, to where, how it glides on (9 numbers)."""
    return [round(float(v), 1) for v in (*eye, *look, *drift)]

def along_(T, q, back=20, side=4.0, high=4.0, ahead=0.0):
    """A view from the way itself: from `back` before the place q, gliding towards it."""
    e = T.pose(q - back, side)[0] + UPV * high; o = T.pose(q + ahead)[0] + UPV * 1.5; on = T.pose(q - back + 9, side)[0] + UPV * high
    return view(e, o, on - e)

def marks(T, ramps=(), items=(), pads=()):
    return dict(ramps=[[round(float(a % T.L), 1), 4.6, 1.15, 2.2, 0] for a in ramps], items=[round(float(a % T.L), 1) for a in items], pads=[[round(float(a % T.L), 1), u] for a, u in pads])

def draw(PTS, path):
    """The line from above with the heights, and where it crosses itself how much room there is."""
    T = Track(PTS); W = 700; to = lambda p: (int(W / 2 + p[0] * 4.6), int(W / 2 + p[2] * 4.6)); im = np.full((W, W, 3), 30, 'u1'); lo, hi = T.p[:, 1].min(), T.p[:, 1].max()
    for i in range(T.n): c = int(80 + 175 * (T.p[i, 1] - lo) / max(1, hi - lo)); cv2.circle(im, to(T.p[i]), int(T.hw[i] * 4.6), (255 - c, c, c), -1)
    for i, k in enumerate(T.knots): cv2.putText(im, str(i), to(T.pose(k)[0]), 0, .5, (255, 255, 255), 1)
    cv2.imwrite(path, im); bad = []
    for i in range(0, T.n, 2):
        d = np.hypot(T.p[:, 0] - T.p[i, 0], T.p[:, 2] - T.p[i, 2]); far = np.abs((np.arange(T.n) - i + T.n / 2) % T.n - T.n / 2) * T.ds > 18; k = np.where(far & (d < T.hw + T.hw[i] + .6))[0]
        if len(k): j = k[np.argmin(d[k])]; bad.append((round(i * T.ds), round(j * T.ds), round(float(abs(T.p[j, 1] - T.p[i, 1])), 1)))
    r = np.abs(T.k).max(); print(f'long {T.L:.0f}, tightest radius {1 / r:.1f}, crossings', bad[::4][:14])

def straight(T, length, taken=(), high=3.0):
    """The middle of the straightest piece of road of that length, away from the places in `taken` and not up in the air."""
    n = int(length / T.ds / 2); k = np.abs(T.k); best = None
    for i in range(0, T.n, 3):
        q = i * T.ds
        if T.p[i, 1] > high or any(min((q - a) % T.L, (a - q) % T.L) < length * .5 + 6 for a in taken): continue
        v = k[np.arange(i - n, i + n + 1) % T.n].max()
        if best is None or v < best[0]: best = (v, q)
    return best[1]

CASTS.update(manor=('owl', 'catface', 'teddy', 'rabbit', 'dogface', 'mushroom', 'panda', 'donut'), castle=('teddy', 'robot', 'unicorn', 'rabbit', 'owl', 'strawberry', 'catface', 'panda'),
             reef=('crab', 'turtle', 'frog', 'penguin', 'heart', 'catface', 'teddy', 'koala'), clouds=('bee', 'ladybug', 'owl', 'penguin', 'unicorn', 'teddy', 'rabbit', 'heart'))
