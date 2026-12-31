"""What every circuit needs (5.0): start with gantry, stands and flags, boards and tyres outside the bends, rails, bridges of wood and stone, flowers, balloons."""
from circuit import *
import t_props_race as R
from t_props_island import PROPS as ISLE
from t_props_meadow import PROPS as MEADOW
FLAGS = ('#EE3E42', '#FFC928', '#2EA0F2', '#2FB45C')
def looker(T):
    def look(q, u, side):
        """A place beside the road, and a frame that looks at the road from there."""
        p, F_ = T.pose(q, u); r_ = F_[:, 0]; r_ = nrm(r_ - UPV * (r_ @ UPV)); z = r_ * -side; return p, np.stack([np.cross(UPV, z), UPV, z], 1)
    return look
def start(C, q, stands=(), flags=None, w=4.1, title='FLETCH', c='#EE3E42', board=None):
    """q: where the line is. stands: (how far from it, colour, seats, rows, side, how far beside). flags: from, to, beside, side, every."""
    T = C.t; look = looker(T); p, F_ = T.pose(q); C.solid((board or R.gantry)(w, title, c), p[0], p[2], 1, R=F_, y=p[1] - .02); C.info['start'] = round(q % T.L, 2)
    for i, (d, k, n, rows, side, u) in enumerate(stands): p, F_ = look(q + d, side * u, side); C.solid(R.stand(k, n, rows, i * 40), p[0], p[2], 1.05, R=F_, take=n * .52)
    if flags:
        a, b, u, side, every = flags; fl = [R.flag(k) for k in FLAGS]
        for i, x in enumerate(np.arange(q + a, q + b, every)): p, F_ = look(x, side * u, side); C.solid(fl[i % 4], p[0], p[2], .95, R=F_ @ rotm((0, 90, 0)), take=.5)
def bends(C, colours=('#EE3E42', '#2263C8'), tyres=('#EE3E42', 'white'), skip=None, tight=21):
    """Boards and tyres outside every bend. skip(sample) true: none there."""
    T = C.t; k = np.abs(T.k); peaks = [i for i in range(T.n) if k[i] > 1 / tight and k[i] == k[np.arange(i - 16, i + 17) % T.n].max()]; tb = {(q, c): R.board(q, c) for q in (1, -1) for c in colours}; ty = R.tyres(*tyres, n=4)
    for j, i in enumerate(peaks):
        s_ = -np.sign(T.k[i])
        for d in (-7, 0, 7):
            q = (i * T.ds + d) % T.L; hw = float(T.hw[T.i(q)]); side = float(T.right[T.i(q)] if s_ > 0 else T.left[T.i(q)]); u = s_ * (hw + (1.9 if side > 1.5 else .55)); p, F_ = T.pose(q, u); o = T.pose(q - 9)[0]; z = o - p; z[1] = 0; z = nrm(z); y = p[1] if side < 1.5 else None
            if skip and skip(T.i(q)) and side > 1.5: continue
            C.solid(tb[(int(-s_), colours[j % 2])], p[0], p[2], .80 if side > 1.5 else .62, R=np.stack([np.cross(UPV, z), UPV, z], 1), y=y, take=1.0)
        for d in np.arange(-10, 11, 2.35):
            q = (i * T.ds + d) % T.L
            if T.kind[T.i(q)] > .5 or (T.right if s_ > 0 else T.left)[T.i(q)] < 1.6 or skip and skip(T.i(q)): continue
            p, F_ = T.pose(q, s_ * (float(T.hw[T.i(q)]) + 3.0)); C.solid(ty, p[0], p[2], .95, R=np.stack([F_[:, 2] * -s_, UPV, F_[:, 0] * -s_], 1))
    return peaks
def rails(C, a, b, side, thing=None, u=.85, every=1.84, q=.92):
    """A rail (or a fence) along the road."""
    r = thing or R.rail(); C.along(a, b, every, lambda p, F_, x, d: C.solid(r, p[0], p[2], q, R=np.stack([F_[:, 2] * -1, F_[:, 1], F_[:, 0] * -1], 1) if side > 0 else np.stack([F_[:, 2], F_[:, 1], F_[:, 0]], 1), y=p[1] - .02), side=side, u=u)
def pier(C, a, b, foot=-4.6, every=3.0, posts=('#C98B52', '#9A6236'), rope='#F3E3C0', head='white'):
    """A road of boards on posts, ropes at its sides."""
    T, th = C.t, C.things; W_, D_ = posts
    def post(p, F_, q, d):
        f = V3((p[0], 0, p[2])); g = foot(p[0], p[2]) if callable(foot) else foot; th.rev([(g, .17), (p[1] + .52, .15), (p[1] + .56, .17), (p[1] + .72, .17), (p[1] + .80, .10), (p[1] + .80, .0001)], f + F_[:, 0] * d * .16, UPV, D_, DULL, 9); th.rev([(p[1] + .50, .175), (p[1] + .70, .178)], f + F_[:, 0] * d * .16, UPV, head, PAINT, 9)
        o, _ = T.pose(q + every, d * (float(T.hw[T.i(q + every)]) + .16)); a_ = p + F_[:, 0] * d * .16; [th.tube([a_ + (0, y, 0), a_ * .75 + o * .25 + (0, y - .09, 0), (a_ + o) / 2 + (0, y - .12, 0), a_ * .25 + o * .75 + (0, y - .09, 0), o + (0, y, 0)], .032, rope, DULL, 6) for y in (.60, .30)]
    C.along(a, b, every, post, both=True); [th.box(p - F_[:, 1] * .20, (float(T.hw[T.i(q)]) + .22, .07, .11), .02, F_, D_, DULL) for q in np.arange(a - 1.5, b + 1, 1.5) for p, F_ in [T.pose(q, 0)]]
def stonebridge(C, a, b, piers, stone='#C9BFAF', dark='#A89C8B', ground=-1.6, rail=.62):
    """The road goes over something: walls of stone with arches, a parapet. piers: where its feet stand (along the road), from a to b."""
    T, th = C.t, C.things
    for q in np.arange(a, b, .98):                       # parapet, stone by stone
        for d in (1, -1): p, F_ = T.pose(q, d * (float(T.hw[T.i(q)]) + .20)); i = int(round((q - a) / .98)); th.box(p + F_[:, 1] * (rail / 2 - .20), (.20, rail / 2 + .20, .475), .04, F_, stone if i % 2 else '#D6CCBC', DULL); th.box(p + F_[:, 1] * (rail + .04), (.27, .07, .49), .03, F_, dark, DULL)
    for q in np.arange(a, b, 1.0): p, F_ = T.pose(q); th.box(p - F_[:, 1] * .36, (float(T.hw[T.i(q)]) + .30, .20, .53), .02, F_, dark, DULL)
    ends = [a, *piers, b]
    for x0, x1 in zip(ends, ends[1:]):                   # one arch: walls at both sides, bent like the road, and the vault between them
        n = max(8, int((x1 - x0) / .45)); h = np.linspace(0, 1, n + 1); L_ = {}
        for d in (1, -1):
            low, up, N_ = [], [], []
            for t in h: p, F_ = T.pose(x0 + (x1 - x0) * t, d * (float(T.hw[T.i(x0 + (x1 - x0) * t)]) + .24)); rise = max(0.0, 1 - (2 * abs(t - .5)) ** 2.4) ** .5; top = p[1] - .18; g = ground(p[0], p[2]) if callable(ground) else ground; bot = g + (top - .62 - g) * rise if 0 < t < 1 else g; up.append((p[0], top, p[2])); low.append((p[0], bot, p[2])); N_.append(F_[:, 0] * d)
            V = np.array(up + low, float); N_ = np.array(N_ * 2); m = n + 1; t_ = np.vstack([[(i, i + 1, m + i + 1), (i, m + i + 1, m + i)] for i in range(n)]); th.add((V, N_, oriented(V, N_, t_)), c=stone, m=DULL); L_[d] = V[m:]
        A, B = L_[1], L_[-1]; E = np.vstack([A, (A + B) / 2, B]); m = n + 1; along_ = np.gradient(A, axis=0); en = np.cross(along_, B - A); en = nrm(np.where((en[:, 1] > 0)[:, None], -en, en)); t_ = np.vstack([[(k * m + i, k * m + i + 1, (k + 1) * m + i + 1), (k * m + i, (k + 1) * m + i + 1, (k + 1) * m + i)] for i in range(n) for k in (0, 1)]); en = np.vstack([en] * 3); th.add((E, en, oriented(E, en, t_)), c=dark, m=DULL)
    for q in (a + .35, *piers, b - .35):                 # feet, and where it leaves the hill
        p, F_ = T.pose(q); hw = float(T.hw[T.i(q)]); g = ground(p[0], p[2]) if callable(ground) else ground; h = p[1] - .4 - g; th.box((p[0], g + h / 2, p[2]), (hw + .46, h / 2, .55), .05, F_, stone, DULL); th.box((p[0], g + .3, p[2]), (hw + .62, .5, .75), .06, F_, dark, DULL); th.box((p[0], p[1] - .95, p[2]), (hw + .56, .09, .66), .03, F_, '#D6CCBC', DULL)
def balloons(C, at, n=26, birds=True):
    for i, (a, b) in enumerate((('#EE3E42', '#FFC928'), ('#2EA0F2', 'white'), ('#62C746', '#FFC928'))): C.prop(f'balloon{i}', lambda a=a, b=b, c=('white', '#FFC928', '#FF7F72')[i]: R.balloon(a, b, c), tris=(2800, 900, 260), thin=0, grounded=False, move='hover')
    for i, (x, y, z, q) in enumerate(at): C.put(f'balloon{i % 3}', x, z, q, y=y)
    if birds:
        C.prop('gull', R.gull, tris=(150, 70), thin=0, grounded=False, move='wings')
        for i in range(n): a = C.rnd.uniform(0, 6.28); r_ = C.rnd.uniform(20, 62); C.put('gull', r_ * math.sin(a), r_ * .8 * math.cos(a) - 6, .34, y=C.rnd.uniform(7, 14))
def flowers(C, ok, near, n=230, m=90, kinds=('daisy', 'poppy', 'buttercup', 'pinkdaisy'), q=(.30, .46)):
    """Flowers in patches; `near`: at the edge of the road."""
    t = dict(daisy=(300, 110, 40), poppy=(280, 100, 36), buttercup=(260, 96, 36), pinkdaisy=(290, 108, 40), bluebell=(300, 110, 40))
    for i, k in enumerate(kinds): C.prop(k, MEADOW[k], tris=t[k], move='sway', stalk=k != 'bluebell'); C.scatter(k, n, (lambda s_: lambda x, z, h, e: ok(x, z, h, e) * S_(.52, .72, noise(x, z, 1 / 8, 20 + s_)))(i), q, .2, .35, take=False); C.scatter(k, m, near, (.24, .38), .15, .15, take=False)
def grass(C, ok, near, n=900, m=1500):
    C.prop('tuft', MEADOW['tuft'], tris=(72, 30), move='sway'); C.scatter('tuft', n, ok, (.24, .42), .2, .25, take=False); C.scatter('tuft', m, near, (.17, .34), .1, .12, take=False)
