"""Portraits of all toys from the same models as in the game: python3 tools/toys/portraits.py [name ...]
game/assets/pics/<key>.webp (900 px) and game/assets/pics/t/<key>.webp (264 px), cut out; and the signs: --icons (icons.py)."""
import sys, os, glob, importlib, time, numpy as np, multiprocessing as mp
from concurrent.futures import ProcessPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); PICS = os.path.join(HERE, '../../game/assets/pics')
def down(a, n):
    """Mean over blocks (colours are times alpha), then straight alpha."""
    from PIL import Image
    k = a.shape[0] // n
    if k > 1 and a.shape[0] == n * k: a = a.reshape(n, k, n, k, 4).mean((1, 3))
    else: a = np.dstack([np.asarray(Image.fromarray(a[..., i].astype('f4')).resize((n, n), Image.LANCZOS)) for i in range(4)])
    al = np.clip(a[..., 3:], 0, 1); rgb = np.where(al > .002, a[..., :3] / np.maximum(al, .002), 0); return Image.fromarray((np.clip(np.dstack([rgb, al]), 0, 1) * 255 + .5).astype('u1'))
def toy(n):
    import toykit as K; T = {}
    for f in sorted(glob.glob(HERE + '/t_*.py')): T.update(importlib.import_module(os.path.basename(f)[:-3]).TOYS)
    t = T[n](); r = t.turned().mesh(h=.012, dirs=48); a = K.portrait(r, -14 if not t.turn else 0, 8, 900); down(a, 900).save(f'{PICS}/{n}.webp', quality=88, method=6); down(a, 264).save(f'{PICS}/t/{n}.webp', quality=88, method=6); return n
def icon(n):
    import toykit as K, icons as I
    for sub in ('', 'p/'):
        old = K.lin
        if sub: K.lin = lambda c: old(I.sober(c))
        t = I.ICONS[n](); r = t.mesh(h=.012, dirs=40); K.lin = old; a = K.portrait(r, getattr(t, 'yaw', -18), 10, 384, .05); os.makedirs(f'{PICS}/i/{sub}', exist_ok=True); down(a, 192).save(f'{PICS}/i/{sub}{n}.webp', quality=90, method=6)
    return n
if __name__ == '__main__':
    A = [a for a in sys.argv[1:] if not a.startswith('--')]; t = time.time()
    if '--icons' in sys.argv: import icons; f, names = icon, A or list(icons.ICONS)
    else:
        T = {}
        for g in sorted(glob.glob(HERE + '/t_*.py')): T.update(importlib.import_module(os.path.basename(g)[:-3]).TOYS)
        f, names = toy, A or list(T)
    with ProcessPoolExecutor(2, mp_context=mp.get_context('spawn')) as ex:
        for n in ex.map(f, names): print(n, end=' ', flush=True)
    print(round(time.time() - t), 's')
