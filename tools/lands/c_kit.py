"""What every circuit needs (5.0): start with gantry, stands and flags, boards and tyres outside the bends, rails, bridges of wood and stone, flowers, balloons."""
from circuit import *
import t_props_race as R
from t_props_island import PROPS as ISLE
from t_props_meadow import PROPS as MEADOW
FLAGS = ('#EE3E42', '#FFC928', '#2EA0F2', '#2FB45C')
import t_props_life as Z
UPV_ = V3((0, 1, 0))
CASTS = dict(beach=('crab', 'turtle', 'teddy', 'penguin', 'panda', 'catface', 'strawberry', 'heart'), mill=('teddy', 'rabbit', 'dogface', 'owl', 'mushroom', 'ladybug', 'bee', 'frog'), snow=('penguin', 'snowman', 'santa', 'panda', 'owl', 'teddy', 'koala', 'rabbit'), city=('robot', 'ghost', 'catface', 'panda', 'donut', 'heart', 'dogface', 'teddy'),
             canyon=('cactus', 'turtle', 'owl', 'teddy', 'koala', 'crab', 'dogface', 'heart'), sweet=('cupcake', 'strawberry', 'donut', 'unicorn', 'heart', 'rabbit', 'catface', 'bee'), jungle=('frog', 'turtle', 'panda', 'koala', 'ladybug', 'owl', 'mushroom', 'teddy'), space=('robot', 'ghost', 'unicorn', 'heart', 'owl', 'penguin', 'teddy', 'donut'))
class own:
    """A random sequence of its own: what was there before stays where it is."""
    def __init__(s, C, seed): s.C, s.seed = C, seed
    def __enter__(s): s.old, s.C.rnd = s.C.rnd, np.random.RandomState(s.seed); return s.C.rnd
    def __exit__(s, *_): s.C.rnd = s.old
yaw_of = lambda F_: math.degrees(math.atan2(F_[0, 2], F_[2, 2]))
def cast(C):
    """The toys that cheer on this circuit."""
    for n in CASTS[C.id]:
        if 'fan_' + n not in C.props: C.prop('fan_' + n, Z.fan(n), tris=(760, 440, 250), thin=0, move='cheer', lit=.85)
    return ['fan_' + n for n in CASTS[C.id]]
def seats(C, p, F_, q, n=9, rows=4, seed=0, y=None):
    """Toys on a stand that stands at p with the frame F_ (as given to C.solid), and two flags on its roof."""
    F = cast(C); g = float(C.height(np.array([p[0]]), np.array([p[2]]))[0]) if y is None else y; P = V3((p[0], g + q, p[2])); yaw = yaw_of(F_)
    with own(C, seed + 71) as r:
        for k in range(rows):
            for i in range(n):
                if r.uniform() < .05: continue
                w = P + F_ @ (V3(((i - (n - 1) / 2) * .54 + (.1 if k % 2 else -.1), -.62 + .42 * k + .035, .85 - .62 * k - .02)) * q); C.put(F[(i * 5 + k * 3 + seed + r.randint(2)) % 8], w[0], w[2], .25 * q * r.uniform(.92, 1.10), yaw + r.uniform(-15, 15), y=w[1], sink=0)
        flags(C, small=True); [C.put(f'pennant{(j + seed) % 4}', *(P + F_ @ (V3((x * (n * .27 - .1), 0, -.9)) * q))[[0, 2]], .62, yaw, y=P[1] + 2.32 * q, sink=0) for j, x in enumerate((1, -1))]
def flags(C, small=False):
    for i, c in enumerate(FLAGS):
        if small and f'pennant{i}' not in C.props: C.prop(f'pennant{i}', Z.pennant(c), tris=(900,), thin=0, grounded=False, move='flag', lit=.95)
        if not small and f'flag{i}' not in C.props: C.prop(f'flag{i}', Z.flag(c, 'white' if c != '#FFC928' else '#1E2F78'), tris=(1600,), thin=0, move='flag', lit=.95)
def flagline(C, places, q=.95, seed=5):
    """Tall flags: (place, frame that looks at the road)."""
    flags(C)
    with own(C, seed): [C.put(f'flag{i % 4}', p[0], p[2], q, yaw_of(F_ @ rotm((0, 90, 0))), take=.5) for i, (p, F_) in enumerate(places)]
def watchers(C, spots, seed=0):
    """Small groups beside the road: (along it, side, how many)."""
    F = cast(C); T = C.t; look = looker(T); done = 0
    with own(C, seed + 17) as r:
        for q0, side, n in spots:
            for i in range(n):
                q = q0 + (i - (n - 1) / 2) * r.uniform(.95, 1.2); k = T.i(q % T.L); room = float((T.right if side > 0 else T.left)[k]); u = float(T.hw[k]) + 1.9 + r.uniform(0, .7) * (i % 2)
                if room < 1.7: continue
                p, F_ = look(q, side * u, side); h = r.uniform(.30, .40)
                if C.free(p[0], p[2], .34, 1.3): C.put(F[(i * 3 + int(q0)) % 8], p[0], p[2], h, yaw_of(F_) + r.uniform(-20, 20), take=.36); done += 1
    print('  beside the road:', done, 'toys')
def weed(C, way, r=1.2, closed=True):
    """Plants and stones that stand in the way go."""
    W = np.array(way, float)[:, [0, -1]]; W = np.vstack([W, W[:1]]) if closed else W; D = np.vstack([a + (b - a) * np.linspace(0, 1, max(2, int(np.linalg.norm(b - a) / .4)))[:, None] for a, b in zip(W, W[1:])]); t = cKDTree(D); n = len(C.copies)
    C.copies = [k for k in C.copies if k.get('ride') or C.props[k['name']].move in ('wings', 'hover', 'cheer', 'flag', 'flutter', 'spin') or t.query(k['p'][[0, 2]])[0] > r + min(1.2, C.props[k['name']].wide * k['q'] * .5)]; print('  cleared:', n - len(C.copies))
def ferris(C, p, F_, q, y, c='#EE3E42', cabins=FLAGS, glow=None):
    """The big wheel turns, its cabins hang upright. p, F_, q, y: as given to C.solid for what carries it (Z.wheelstand)."""
    hub = V3((p[0], y + q * 1.30, p[2])); r = 1.02 * q; yaw = yaw_of(F_); g = .112 * q; C.prop('bigwheel', Z.bigwheel(c, glow=glow), tris=(9000,), thin=0, grounded=False, move='wheel'); C.put('bigwheel', hub[0], hub[2], r, yaw, y=hub[1] - r, sink=0)
    for i, k in enumerate(cabins):
        C.prop(f'gondola{i}', Z.gondola(k, i), tris=(1100, 420, 150), thin=0, grounded=False); a = i * math.tau / 12 + np.arange(48) * math.tau / 48; C.ride(f'gondola{i}', [hub + F_[:, 0] * r * math.cos(x) + UPV_ * (r * math.sin(x) - 2 * g) for x in a], 3, .22 * r, q=g, yaw=None, face=yaw, smooth=False, every=math.tau * r / 48)
def flight(C, way, c='#EE3E42', d='white', q=1.5, speed=8.0, text='FLETCH', edge=None):
    """A small plane that pulls a banner."""
    C.prop('plane', Z.plane(c, d), tris=(1500, 700, 260), thin=0, grounded=False); C.prop('propeller', Z.propeller(), tris=(150, 60), thin=0, grounded=False, move='propeller'); C.prop('banner', Z.banner(text, edge=edge or c), tris=(9000,), thin=0, grounded=False, move='flag', lit=.95)
    C.ride('plane', way, 1, speed, q=q); C.ride('propeller', way, 1, speed, q=q, at=1.06 * q); C.ride('banner', way, 1, speed, q=q * .9, yaw=90, at=-2.3 * q)
def train(C, way, q=1.5, speed=8.0, cars=('sit', 'open', 'sit', 'end'), colours=('#D8402F', '#2B3F8C'), cs=('#2F9A8C', '#C98B52', '#E0A030', '#D8402F'), closed=True, rest=0, smooth=True, load=(GOLD, '#FFE27A', '#FFB400'), smoke=1.0, name=''):
    """A locomotive and its wagons on their way."""
    C.prop('loco' + name, Z.loco(*colours), tris=(3000, 1100, 380), thin=0, grounded=False); C.ride('loco' + name, way, 1, speed, q=q, closed=closed, rest=rest, smooth=smooth, smoke=(.68, .98, smoke))
    for i, k in enumerate(cars): n = f'wagon{name}{i}'; C.prop(n, Z.wagon(k, cs[i % len(cs)], load=load), tris=(2200, 700, 240), thin=0, grounded=False); C.ride(n, way, 1, speed, q=q, closed=closed, rest=rest, smooth=smooth, at=-(2.45 + 2.42 * i) * q)
def rails_(C, way, w=.52, closed=True, every=.92, wood='#7C4A2A', steel='#B9BED0', bed=None):
    """Sleepers and two rails. way: points on the ground."""
    P = np.array(way, float); P = np.vstack([P, P[:1]]) if closed else P; l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); x = np.arange(0, l[-1], every); Q_ = np.stack([np.interp(x, l, P[:, i]) for i in range(3)], 1); d = np.gradient(np.stack([np.interp(x, l, P[:, i]) for i in range(3)], 1), axis=0); d = nrm(d * (1, 0, 1)); s = np.stack([d[:, 2], 0 * d[:, 0], -d[:, 0]], 1); th = C.things
    for p, a, b in zip(Q_, d, s): th.box(p + (0, .03, 0), (w * 1.55, .06, .14), .02, np.stack([b, UPV_, a], 1), wood, DULL)
    for q in (1, -1): R_ = Q_ + s * w * q + (0, .14, 0); th.tube(np.vstack([R_, R_[:1]]) if closed else R_, .052, steel, PAINT, 5)
def bunting(C, spots, cs=FLAGS, h=5.3, lamps=False):
    """Strings of little flags (or lamps) over the road, from pole to pole."""
    T, th = C.t, C.things
    for j, q in enumerate(spots):
        E_ = []
        for d in (1, -1):
            hw = float(T.hw[T.i(q)]); p, F_ = T.pose(q, d * (hw + 1.0)); g = float(C.height(np.array([p[0]]), np.array([p[2]]))[0]); top = V3((p[0], T.pose(q)[0][1] + h, p[2])); th.rod((p[0], g - .3, p[2]), tuple(top + (0, .12, 0)), .055, c='white', m=PAINT, n=7); th.ball(top + (0, .20, 0), .11, GOLD, CHROME, n=7); E_.append(top)
        a, b = E_; L_ = [a * (1 - t) + b * t - (0, .62 * math.sin(math.pi * t), 0) for t in np.linspace(0, 1, 23)]; th.tube(L_, .016, 'white', DULL, 4); z = nrm(np.cross(b - a, UPV_)); x = nrm(b - a)
        for i in range(1, 22):
            o = L_[i]; c = cs[(i + j) % len(cs)]
            if lamps: th.ball(o - (0, .09, 0), .085, c, LAMP, n=6); continue
            V = np.array([o - x * .15, o + x * .15, o - (0, .40, 0)]); [th.add((V + z * s * .004, np.tile(z * s, (3, 1)), oriented(V, np.tile(z * s, (3, 1)), np.array([(0, 1, 2)]))), c=c, m=DULL) for s in (1, -1)]
def butterflies(C, n=40, near=9, seed=3, cs=(('#FF8629', '#FFC928'), ('#6FA8FF', '#C8E0FF'), ('#FF7FC0', '#FFD0E8'))):
    """Butterflies over the flowers."""
    for i, c in enumerate(cs): C.prop(f'bfly{i}', Z.bfly(*c), tris=(80, 40), thin=0, grounded=False, move='flutter', lit=.9)
    F = [k for k in C.copies if C.props[k['name']].move == 'sway' and k['name'] not in ('tuft', 'reeds')]
    if not F: return
    with own(C, seed) as r:
        P = np.array([k['p'] for k in F]); u, f = C.t.near(P[:, 0], P[:, 2], False); ok = np.where(np.abs(u) - C.t.lin_(C.t.hw, f) < near)[0]
        for i in r.choice(ok, min(n, len(ok)), replace=False): C.put(f'bfly{r.randint(len(cs))}', P[i, 0], P[i, 2], r.uniform(.15, .21), y=P[i, 1] + r.uniform(.5, 1.2), sink=0)
def looker(T):
    def look(q, u, side):
        """A place beside the road, and a frame that looks at the road from there."""
        p, F_ = T.pose(q, u); r_ = F_[:, 0]; r_ = nrm(r_ - UPV * (r_ @ UPV)); z = r_ * -side; return p, np.stack([np.cross(UPV, z), UPV, z], 1)
    return look
def start(C, q, stands=(), flags=None, w=4.1, title='FLETCH', c='#EE3E42', board=None):
    """q: where the line is. stands: (how far from it, colour, seats, rows, side, how far beside). flags: from, to, beside, side, every."""
    T = C.t; look = looker(T); p, F_ = T.pose(q); C.solid((board or R.gantry)(w, title, c), p[0], p[2], 1, R=F_, y=p[1] - .02); C.info['start'] = round(q % T.L, 2)
    for i, (d, k, n, rows, side, u) in enumerate(stands): p, F_ = look(q + d, side * u, side); C.solid(R.stand(k, n, rows, i * 40), p[0], p[2], 1.05, R=F_, take=n * .52); seats(C, p, F_, 1.05, n, rows, i * 40)
    if flags:
        a, b, u, side, every = flags; flagline(C, [look(x, side * u, side) for x in np.arange(q + a, q + b, every)])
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
    r = thing or R.rail(); C.along(a, b, every, lambda p, F_, x, d: C.solid(r, p[0], p[2], q, R=np.stack([F_[:, 2] * -1, F_[:, 1], F_[:, 0] * -1], 1) if side > 0 else np.stack([F_[:, 2], F_[:, 1], F_[:, 0]], 1), y=p[1] - .02 if u < 1.2 else None), side=side, u=u)
def spots(C, places): C.taken += [(x, z, 2.6 * q / 1.9) for _, x, z, q, _ in places]
def homes(C, places, y=None, glow=False, green=('rosebush', 'bush', 'snowbush')):
    """Cottages (t_props_home.py): (look, x, z, size, yaw). Their boxes at the windows are full of real flowers. (To keep their place free before the plants are there: spots(C, places).)"""
    import t_props_home as H
    for i, (n, x, z, q, yaw) in enumerate(places):
        t = H.home(**H.LOOKS[n], seed=i, glow=glow); g = C.solid(t, x, z, q, yaw, y=y, sink=.02); R = turn(yaw); names = [k for k in green if k in C.props]
        for j, (_, p) in enumerate(t.green): o = R @ p * q; names and C.put(names[(i + j // 3) % len(names)], x + o[0], z + o[2], .062 * q, y=g + q + o[1])
def pier(C, a, b, foot=-4.6, every=3.0, posts=('#C98B52', '#9A6236'), rope='#F3E3C0', head='white'):
    """A road of boards on posts, ropes at its sides."""
    T, th = C.t, C.things; W_, D_ = posts
    def post(p, F_, q, d):
        f = V3((p[0], 0, p[2])); g = foot(p[0], p[2]) if callable(foot) else foot; th.rev([(g, .17), (p[1] + .52, .15), (p[1] + .56, .17), (p[1] + .72, .17), (p[1] + .80, .10), (p[1] + .80, .0001)], f + F_[:, 0] * d * .16, UPV, D_, DULL, 14); th.rev([(p[1] + .50, .175), (p[1] + .70, .178)], f + F_[:, 0] * d * .16, UPV, head, PAINT, 14)
        o, _ = T.pose(q + every, d * (float(T.hw[T.i(q + every)]) + .16)); a_ = p + F_[:, 0] * d * .16; [th.tube([a_ + (0, y, 0), a_ * .75 + o * .25 + (0, y - .09, 0), (a_ + o) / 2 + (0, y - .12, 0), a_ * .25 + o * .75 + (0, y - .09, 0), o + (0, y, 0)], .032, rope, DULL, 6) for y in (.60, .30)]
    C.along(a, b, every, post, both=True); [th.box(p - F_[:, 1] * .20, (float(T.hw[T.i(q)]) + .22, .07, .11), .02, F_, D_, DULL) for q in np.arange(a - 1.5, b + 1, 1.5) for p, F_ in [T.pose(q, 0)]]
def stonebridge(C, a, b, piers, stone='#C9BFAF', dark='#A89C8B', ground=-1.6, rail=.62):
    """The road goes over something: walls of stone with arches, a parapet. piers: where its feet stand (along the road), from a to b."""
    import stuffs; stuffs.COLOURS.update({stone.upper(): 'masonry', dark.upper(): 'masonry'}); T, th = C.t, C.things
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
            for i in range(1, n - 1):                    # the ring of stones round the arch
                e0, e1 = V[m + i], V[m + i + 1]; along = nrm(e1 - e0); o_ = N_[i]; r_ = nrm(np.cross(along, o_)); r_ = r_ if r_[1] > 0 else -r_; k_ = max(1, int(round(np.linalg.norm(e1 - e0) / .62)))
                for j in range(k_): c0 = e0 + (e1 - e0) * (j + .5) / k_; th.box(c0 + r_ * .17 + o_ * .03, (np.linalg.norm(e1 - e0) / k_ / 2 - .012, .19 if (i + j) % 2 else .16, .06), .025, np.stack([along, np.cross(o_, along), o_], 1), '#D6CCBC' if (i + j) % 2 else '#BDB2A1', DULL)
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
