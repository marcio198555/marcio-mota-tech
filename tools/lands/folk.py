"""The toys as light copies for the island (5.0): python3 tools/lands/folk.py [name ...] [--out folder]
Writes game/assets/lands/folk.bin: every toy twice (near, far away), in the format of the copies of a land (land.py), its mouth closed and its
eyes open. game/src/island3d.ts moves them. What every point sees of a sun from any side is baked, as for flowers and trees."""
import glob, importlib
from land import *
SUN = 40                                               # height of sun and moon over the island (l_island.py)
AIR = ('whale', 'dolphin', 'fish', 'octopus', 'ship', 'sailboat', 'plane', 'rocket', 'ufo', 'bee', 'ladybug', 'ghost')      # nothing under them
def everybody():
    d = {}
    for f in sorted(glob.glob(TOYS + '/t_*.py')): d.update(getattr(importlib.import_module(os.path.basename(f)[:-3]), 'TOYS', {}))
    return d
def pack(name, m, height):
    lo, hi = m['v'].min(0), m['v'].max(0); size = float((hi - lo).max()); band = [float(np.abs(m['co'][:, :1]).max()), float(np.abs(m['co'][:, 1:]).max())]; sg = lambda a: np.round(np.clip(a, -1, 1) * 127).astype('i4') + 128; un = lambda a: np.round(np.clip(a, 0, 1) * 255).astype('i4'); gl = np.where(m['m'] == 1, 1.0, np.where(m['m'] == 2, .0, .35))
    b = b''.join([codes(m['t']), planes(np.round((m['v'] - lo) / size * 4095).astype('i4'), 16), planes(np.round(octa(m['n']) * 127).astype('i4') + 128, 16), planes(un(np.hstack([np.sqrt(np.clip(m['c'], 0, 1)), (m['m'] == 2)[:, None] * 1.0]))), planes(sg(np.hstack([m['co'][:, :1] / band[0], m['co'][:, 1:] / band[1]]))), planes(un(np.stack([m['sky'], m['high'], m['floor'], gl], 1))),
        f4([0, 0, 0, 1]).tobytes(), np.zeros(4, '<i2').tobytes(), np.zeros(16, 'u1').tobytes()])
    return b, dict(kind='copies', name=name, move='still', v=len(m['v']), t=len(m['t']), n=1, lo=r5(lo), size=round(size, 5), band=r5(band), sun=height)
if __name__ == '__main__':
    A = sys.argv[1:]; OUT = A.pop(A.index('--out') + 1) if '--out' in A else os.path.join(HERE, '../../game/assets/lands'); A = [a for a in A if a != '--out']; T = everybody(); names = A or sorted(k for k in T if os.path.exists(f'{HERE}/../../game/assets/toys/{k}.bin')); body, parts = [], []; t0 = time.time()
    for n in names:
        P = Prop(n, T[n], tris=(1700, 380), h=.026, height=SUN, thin=0, grounded=n not in AIR, pose_=dict(face=dict()))
        for i in (0, 1): b, h = pack(n, P.lod(i), SUN); body.append(b); parts.append(h)
        del P
    head = dict(id='folk', body=[0, 0], day={}, night={}, parts=parts, sway=0); j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + b''.join(body), 9, mtime=0); os.makedirs(OUT, exist_ok=True); open(OUT + '/folk.bin', 'wb').write(data); print(f'{len(names)} toys, {len(data) // 1024} KB, {time.time() - t0:.0f} s')
