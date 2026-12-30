"""Things for the games on the island (5.0): python3 tools/lands/play.py [name ...] [--out folder]   ->  game/assets/lands/play.bin
The same light copies as folk.py, but of t_props_play.py."""
from folk import *
from t_props_play import PROPS as THINGS
TRIS = dict(hide=(1100, 340), **{f'key{i}': (420, 190) for i in range(8)}, **{f'float{i}': (420, 150) for i in range(6)}, dock=(420, 150), flagpole=(420, 120), marker=(420, 140), star=(420, 120), cork=(420, 120), crate=(560, 160), arch=(1300, 320), pile=(260, 90), bend=(420, 150), bend2=(420, 150), balloons=(620, 200), eye=(620, 620), **{f'lid{i}': (360, 360) for i in range(6)}, pad=(260, 110), meadow=(7000, 2200), **{f'kart{i}': (2400, 700) for i in range(4)}, **{f'{k}{i}': (380, 150) for k in ('way', 'gold') for i in range(4)})
FLOATS = ('marker', 'star', 'dock', 'cork', 'pile', 'balloons', 'eye', 'meadow', *[f'lid{i}' for i in range(6)], *[f'float{i}' for i in range(6)], *[f'{k}{i}' for k in ('way', 'gold') for i in range(4)])            # nothing under them
if __name__ == '__main__':
    A = sys.argv[1:]; OUT = A.pop(A.index('--out') + 1) if '--out' in A else os.path.join(HERE, '../../game/assets/lands'); A = [a for a in A if a != '--out']; body, parts = [], []; t0 = time.time()
    for n in A or THINGS:
        P = Prop(n, THINGS[n], tris=TRIS[n], h=.022, height=SUN, thin=0, grounded=n not in FLOATS)
        for i in (0, 1): b, h = pack(n, P.lod(i), SUN); body.append(b); parts.append(h)
        del P
    head = dict(id='play', body=[0, 0], day={}, night={}, parts=parts, sway=0); j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b''.join(body), 9, mtime=0); os.makedirs(OUT, exist_ok=True); open(OUT + '/play.bin', 'wb').write(data); print(f'{len(parts) // 2} things, {len(data) // 1024} KB, {time.time() - t0:.0f} s')
