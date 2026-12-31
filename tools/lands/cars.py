"""The racing cars for the game (5.0): python3 tools/lands/cars.py [name ...] [--out folder]   ->  game/assets/cars/<name>.bin (cars, wheels, things of the races)
Every model in three sizes (garage and the player's own; rivals nearby; far away). Per point: place, direction, colour, how much of the world it sees and to
which side, what it is made of, whether it goes up and down with its wheel. What nobody can see (parts inside others) is left out. The steering wheel is a
model in the model; a small picture holds the light that is left on the ground under the car. game/src/cars3d.ts reads this."""
from carkit import *
import carkit as KIT, t_props_cars as CC, t_wheels as WW, t_kart_items as IT
b8 = lambda a: planes(np.round(np.clip(a, 0, 1) * 255).astype('i4'))
def pack(L, body, parts, **k):
    for q in L:
        if len(q['v']) > 65500: raise ValueError('too many points')
        lo, hi = q['v'].min(0), q['v'].max(0); size = float((hi - lo).max()); body.append(b''.join([codes(q['t']), planes(np.round((q['v'] - lo) / size * 65535).astype('i4'), 16), planes(np.round(octa(q['n']) * 2047).astype('i4') + 2048, 16), b8(np.sqrt(np.clip(q['c'], 0, 1))), b8(q['ao']), planes(q['m']), b8(octa(q['way']) * .5 + .5), b8(np.zeros(len(q['v']))), b8(q['go'].astype(float))])); parts.append(dict(v=len(q['v']), t=len(q['t']), glass=q['glass'], lo=r5(lo), size=round(size, 5), **k))
rolled = {}
def coarse(name):                                        # a wheel as it is far away: it keeps light from the car
    if name not in rolled: q = build(WW.WHEELS[name](), h=.05, sizes=(400, 300, 60), hard=(1e9, 1500, 260), ground=False, say=False, nd=32)[1]; rolled[name] = (q['v'], q['t'])
    return rolled[name]
def standing(car, but=None):
    V, T, b = [], [], 0
    for i, (model, x, y, z, r, w, *_) in enumerate(car.wheels):
        v, t = coarse(model)
        for s in (1, -1):
            if (i, s) != but: V.append(v * (w * 2 * s, r, r) + (s * x, y, z)); T.append(t + b); b += len(v)
    return (np.vstack(V), np.vstack(T)) if V else (np.zeros((0, 3)), np.zeros((0, 3), int))
def lit_below(L, W, n=(56, 88), dirs=600):
    """The light that is left on the ground under a car: a small picture from above."""
    q = L[1]; v = np.vstack([q['v'], W[0]]); t = np.vstack([q['t'][:len(q['t']) - q['glass']], W[1] + len(q['v'])]); rays = Rays(v, t); lo, hi = v.min(0) - .42, v.max(0) + .42; x, z = np.meshgrid(lo[0] + (hi[0] - lo[0]) * (np.arange(n[0]) + .5) / n[0], lo[2] + (hi[2] - lo[2]) * (np.arange(n[1]) + .5) / n[1]); p = np.stack([x.ravel(), np.full(x.size, -.998), z.ravel()], 1); D = ball_dirs(dirs * 2); o = np.empty((len(p), 5), 'f4'); GL_.glow_open(ptr(f4(p)), ptr(f4(np.tile((0., 1, 0), (len(p), 1)))), len(p), ptr(D), len(D), F(.002), len(t), ptr(o)); a = o[:, 0].reshape(n[1], n[0]); e = np.minimum.outer(np.minimum(np.arange(n[1]), np.arange(n[1])[::-1]), np.minimum(np.arange(n[0]), np.arange(n[0])[::-1])) / 5.; a = 1 - (1 - a) * step(0, 1, e); return a, [n[0], n[1], *r5((lo[0], lo[2], hi[0] - lo[0], hi[2] - lo[2]))]
def arch(L, W, x, y, z, r, w):
    """How much light the car leaves for a wheel in its place: share = a + b . direction (what looks up under a mud guard is dark)."""
    q = L[1]; v = np.vstack([q['v'], W[0]]); t = np.vstack([q['t'][:len(q['t']) - q['glass']], W[1] + len(q['v'])]); rays = Rays(v, t); N = np.vstack([ball_dirs(60), np.eye(3), -np.eye(3)]); D = ball_dirs(400); p = V3((x, y, z)) + N * (w * 1.02, r * .99, r * .99) * np.where(np.abs(N[:, :1]) > .8, (1, .75, .75), (1, 1, 1)); o = np.empty((len(p), 5), 'f4'); GL_.glow_open(ptr(f4(p)), ptr(f4(N)), len(p), ptr(D), len(D), F(.012), len(t), ptr(o)); M = np.hstack([np.ones((len(N), 1)), N]); k = np.linalg.lstsq(M, o[:, 0], rcond=None)[0]; return r5(k)
def write(name, car, out, **k):
    wheels = standing(car); L = build(car, near=wheels, **k); body, parts, more = [], [], {}; pack(L, body, parts)
    if car.helm_: h = Car(name + '.helm'); h.parts = car.held; pack(build(h, h=.02, sizes=(10, 10, 10), hard=(1e9, 420), ground=False, levels=2), body, parts, helm=1); more['helm'] = r5(car.helm_)
    if car.wheels: a, more['foot'] = lit_below(L, wheels); body.append(b8(a.ravel())); more.update(seat=r5(car.seat), wheels=[[w[0], *r5(w[1:6]), int(w[6]), *arch(L, standing(car, (i, 1)), *w[1:6])] for i, w in enumerate(car.wheels)], fire=[r5(f) for f in car.fire])
    j = json.dumps(dict(name=name, parts=parts, **more), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b''.join(body), 9, mtime=0); os.makedirs(out, exist_ok=True); open(f'{out}/{name}.bin', 'wb').write(data); print(f'{name}: {len(data) // 1024} KB', flush=True)
if __name__ == '__main__':
    A = sys.argv[1:]; OUT = A.pop(A.index('--out') + 1) if '--out' in A else os.path.join(HERE, '../../game/assets/cars'); A = [a for a in A if a != '--out']
    bad = []
    for n in A or [*WW.WHEELS, *CC.CARS, *IT.ITEMS]:
        t0 = time.time()
        try:
            if n in WW.WHEELS: write(n, WW.WHEELS[n](), OUT, sizes=(1200, 300, 60), hard=(1e9, 2600, 300), ground=False, h=.03)
            elif n == 'i_glove': write(n, IT.ITEMS[n](), OUT, sizes=(5200, 1100, 300), hard=(3000, 700, 180), ground=False, h=.0042)
            elif n in IT.ITEMS: write(n, IT.ITEMS[n](), OUT, sizes=(8000, 2200, 420), hard=(6000, 1500, 320), ground=False, h=.018)
            else: write(n, CC.CARS[n](), OUT, h=.018 if FAST else .0105, sizes=(24000, 5200, 1300), hard=(26000, 7000, 900))
            print(f'  {time.time() - t0:.0f} s', flush=True)
        except Exception: import traceback; traceback.print_exc(); bad.append(n)      # the others go on
    if bad: print('NOT MADE:', *bad); sys.exit(1)
