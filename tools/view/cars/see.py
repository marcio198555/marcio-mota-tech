"""Looks at the cars with their wheels: python3 see.py [name ...] [d=fox] [h=.016] → /tmp/cars.png (front with a driver, front, back with a driver, side)"""
import sys, time; sys.path[:0] = ['/home/claude/wt/v5/tools/toys', '/home/claude/wt/v5/tools/lands']
import numpy as np, importlib, glob, os, pickle, hashlib; from PIL import Image
import toykit as K, t_props_cars as C, t_wheels as W
A = [a for a in sys.argv[1:] if '=' not in a]; O = dict(a.split('=') for a in sys.argv[1:] if '=' in a); names = A or list(C.CARS); drv = O.get('d', 'fox'); H = float(O.get('h', .016)); S = int(O.get('s', 480)); CS = float(O.get('cs', .60))
T = {}
for f in sorted(glob.glob('/home/claude/wt/v5/tools/toys/t_*.py')): T.update(getattr(importlib.import_module(os.path.basename(f)[:-3]), 'TOYS', {}))
D = T[drv]().mesh(h=.03, dirs=12); dv, dn = K.pose(D); k = .4 / CS
def wheel(n):
    f = '/tmp/wheelcache-' + n + '-' + hashlib.md5(open('/home/claude/wt/v5/tools/lands/t_wheels.py', 'rb').read() + open('/home/claude/wt/v5/tools/lands/carkit.py', 'rb').read()).hexdigest()[:8]
    if not os.path.exists(f): pickle.dump(W.WHEELS[n]().mesh(h=.030, dirs=16), open(f, 'wb'))
    return pickle.load(open(f, 'rb'))
def whole(t, r, driver=True):
    v, q = K.pose(r); P = dict(v=[v], n=[q], c=[r['c']], ao=[r['ao']], m=[r['m']], t=[r['t']]); b = len(v)
    for model, x, y, z, R, w, steer in t.wheels:
        m = wheel(model); a = np.radians(14 if steer else 0)
        for s in (1, -1):
            u = m['v'] * np.array([w * 2, R, R]); n = m['n'] / np.array([w * 2, R, R]); n /= np.linalg.norm(n, axis=1, keepdims=True); u, n = u * (s, 1, 1), n * (s, 1, 1); ca, sa = np.cos(a), np.sin(a); rot = lambda p: np.stack([p[:, 0] * ca + p[:, 2] * sa, p[:, 1], p[:, 2] * ca - p[:, 0] * sa], 1)
            P['v'].append(rot(u) + (s * x, y, z)); P['n'].append(rot(n)); P['c'].append(m['c']); P['ao'].append(m['ao']); P['m'].append(m['m']); P['t'].append((m['t'] if s > 0 else m['t'][:, ::-1]) + b); b += len(u)
    if driver: y, z = t.seat; P['v'].append(dv * k + (0, -1 + y + k, z)); P['n'].append(dn); P['c'].append(D['c']); P['ao'].append(D['ao']); P['m'].append(D['m']); P['t'].append(D['t'] + b)
    return {a: np.concatenate(b).astype('f4' if a in 'vncao' else 'i4') for a, b in P.items()}
rows = []
for n in names:
    t0 = time.time(); t = C.CARS[n](); r = t.mesh(h=H, dirs=24); full, bare = whole(t, r), whole(t, r, False)
    row = [K.portrait(m, y, p, S, v=m['v'], n=m['n']) for m, y, p in ((full, -36, 14), (bare, -36, 24), (full, 152, 20), (bare, -90, 6))]
    im = Image.new('RGB', (4 * S, S), (110, 150, 190))
    for i, a in enumerate(row):
        a = a.reshape(S, 2, S, 2, 4).mean((1, 3)); al = np.clip(a[..., 3:], 0, 1); b = np.asarray(im.crop((i * S, 0, (i + 1) * S, S))) / 255; im.paste(Image.fromarray((np.clip(a[..., :3] + b * (1 - al), 0, 1) * 255).astype('u1')), (i * S, 0))
    rows.append(im); print(n, len(r['v']), 'lo', r['v'].min(0).round(2), 'hi', r['v'].max(0).round(2), f'{time.time() - t0:.0f}s', flush=True)
Z = Image.new('RGB', (rows[0].width, sum(i.height + 6 for i in rows)), (40, 40, 40)); y = 0
for i in rows: Z.paste(i, (0, y)); y += i.height + 6
Z.save('/tmp/cars.png'); print(Z.size)
