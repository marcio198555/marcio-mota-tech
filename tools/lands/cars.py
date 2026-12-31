"""The racing cars for the game (5.0): python3 tools/lands/cars.py [name ...] [--out folder]   ->  game/assets/cars/<name>.bin (cars and wheels)
Every model in three sizes (garage and the player's own; rivals nearby; far away). Per point: place, direction, colour, how much of the sky it sees,
what it is made of. What nobody can see (parts inside others) is left out. game/src/cars3d.ts reads this."""
from carkit import *
import t_props_cars as CC, t_wheels as WW, t_kart_items as IT
def write(name, car, out, **k):
    L = build(car, **k); body, parts = [], []
    for q in L:
        if len(q['v']) > 65500: raise ValueError(f'{name}: too many points')
        lo, hi = q['v'].min(0), q['v'].max(0); size = float((hi - lo).max()); body.append(b''.join([codes(q['t']), planes(np.round((q['v'] - lo) / size * 65535).astype('i4'), 16), planes(np.round(octa(q['n']) * 2047).astype('i4') + 2048, 16), planes(np.round(np.sqrt(np.clip(q['c'], 0, 1)) * 255).astype('i4')), planes(np.round(np.clip(q['ao'], 0, 1) * 255).astype('i4')), planes(q['m'])])); parts.append(dict(v=len(q['v']), t=len(q['t']), glass=q['glass'], lo=r5(lo), size=round(size, 5)))
    more = dict(seat=r5(car.seat), wheels=[[w[0], *r5(w[1:6]), int(w[6])] for w in car.wheels], fire=[r5(f) for f in car.fire]) if car.wheels else {}
    j = json.dumps(dict(name=name, parts=parts, **more), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b''.join(body), 9, mtime=0); os.makedirs(out, exist_ok=True); open(f'{out}/{name}.bin', 'wb').write(data); print(f'{name}: {len(data) // 1024} KB', flush=True)
if __name__ == '__main__':
    A = sys.argv[1:]; OUT = A.pop(A.index('--out') + 1) if '--out' in A else os.path.join(HERE, '../../game/assets/cars'); A = [a for a in A if a != '--out']
    for n in A or [*WW.WHEELS, *CC.CARS, *IT.ITEMS]:
        t0 = time.time()
        if n in WW.WHEELS: write(n, WW.WHEELS[n](), OUT, sizes=(1200, 300, 60), hard=(1e9, 2200, 260), ground=False, h=.03)
        elif n in IT.ITEMS: write(n, IT.ITEMS[n](), OUT, sizes=(3600, 1000, 260), hard=(2600, 700, 180), ground=False, h=.018)
        else: write(n, CC.CARS[n](), OUT, h=.018 if FAST else .0105, sizes=(16000, 5200, 1100), hard=(1e9, 7000, 700))
        print(f'  {time.time() - t0:.0f} s', flush=True)
