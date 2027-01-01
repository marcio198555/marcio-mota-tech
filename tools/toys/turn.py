"""A sculpture whose face looks to the side is turned to face +z, as hd.py expects: python3 tools/toys/turn.py KEY DEGREES (about the upright axis; -90 brings +x to the front)."""
import sys, numpy as np
f = f'/home/claude/art3d/work/{sys.argv[1]}.npz'; Z = dict(np.load(f)); a = np.radians(float(sys.argv[2])); c, s = np.cos(a), np.sin(a)
R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
for k in ('hv', 'pos', 'nrm'): Z[k] = (Z[k] @ R.T).astype(Z[k].dtype)
np.savez(f, **Z)
