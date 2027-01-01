"""A sculpture that has a second face on its back gets a plain back there: python3 tools/toys/plainback.py KEY x0 x1 y0 y1 (the box, in the numbers of grid.py)."""
import sys, numpy as np
f = f'/home/claude/art3d/work/{sys.argv[1]}.npz'; Z = dict(np.load(f)); x0, x1, y0, y1 = map(float, sys.argv[2:6]); p, n = Z['pos'], Z['nrm']
box = (p[:, 0] > x0) & (p[:, 0] < x1) & (p[:, 1] > y0) & (p[:, 1] < y1) & (p[:, 2] < 0) & (n[:, 2] < -.5)
for k in ('col', 'rough', 'metal'): Z[k] = Z[k].copy(); Z[k][box] = np.median(Z[k][box], axis=0)
np.savez(f, **Z); print(int(box.sum()), 'points painted plain')
