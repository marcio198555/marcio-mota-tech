"""What does not touch the ground? python3 tools/lands/afloat.py snow [more] — for every single thing and every copy of a circuit: how far its feet hang over the land (positive) at the worst corner."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, importlib
from circuit import *
key = id
def feet(v, h=.10):
    y = v[:, 1]; low = np.percentile(y, .2); return v[y < low + h]
if __name__ == '__main__':
    MOST = float(os.environ.get('MOST', '.12'))
    for id in sys.argv[1:]:
        C = __import__('eggs').clear(importlib.import_module('c_' + id).make()); cache = {}; rows = []
        if C.void: print(id, 'in space'); continue
        for r, p, w, R in C.solids:
            if key(r) not in cache: cache[key(r)] = plain(r) if isinstance(r, Car) else r if isinstance(r, dict) else r.mesh(h=.06)
            m = cache[key(r)]
            v = m['v'].astype(float) @ R.T * w + p; f = feet(v, .10 * w); g = f[:, 1] - C.height(f[:, 0], f[:, 2]); rows.append((float(g.max()), float(g.min()), getattr(r, 'name', '?'), p[0], p[2], w))
        out = sorted((a for a in rows if a[0] > MOST and a[1] < 1.2), reverse=True); print(f'{id}: {len(rows)} single things, {len(out)} hang')
        for a in out[:40]: print('   %-12s  +%.2f … %+.2f   at (%.1f, %.1f) size %.2f' % (a[2], a[0], a[1], a[3], a[4], a[5]))
        rows = []
        for k in C.copies:
            if k.get('ride'): continue
            m = C.props[k['name']].lod(0); v, _ = place(m, k['p'], k['q'], k['yaw'], k['tilt']); f = feet(v, .10 * k['q']); g = f[:, 1] - C.height(f[:, 0], f[:, 2]); rows.append((float(g.max()), float(g.min()), k['name'], k['p'][0], k['p'][2], k['q']))
        bad = {}
        for a in rows:
            if a[0] > MOST and a[1] < 1.2: bad.setdefault(a[2], []).append(a)
        print('   copies:', {n: (len(b), 'worst +%.2f at (%.0f, %.0f)' % (max(b)[0], max(b)[3], max(b)[4])) for n, b in bad.items()})
