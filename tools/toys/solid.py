"""For a sculpt that came as a thin double wall (skin area far above its size): python3 tools/toys/solid.py /home/claude/art3d/work/KEY.npz
Fills it to one solid, takes a new skin from that and drops the cloud points of the inner wall. Rewrites the npz."""
import sys, numpy as np
from scipy import ndimage
from skimage import measure
F = sys.argv[1]; Z = dict(np.load(F)); p = Z['pos']; h = .008; pad = 8
lo = p.min(0) - pad * h; dim = np.ceil((p.max(0) - lo) / h).astype(int) + pad
g = np.zeros(dim, bool); i = ((p - lo) / h).astype(int); g[i[:, 0], i[:, 1], i[:, 2]] = True
ball = ndimage.generate_binary_structure(3, 1)
for r in (2, 3, 5, 7):                                   # close the holes, as little as it takes
    s = ndimage.binary_erosion(ndimage.binary_fill_holes(ndimage.binary_dilation(g, ball, r)), ball, r)
    vol = s.sum() * h ** 3; print('closing', r, 'volume', round(float(vol), 3))
    if vol > .6: break
s |= g
lab, n = ndimage.label(s)
if n > 1: s = lab == 1 + np.argmax(np.bincount(lab.ravel())[1:])
d = (ndimage.gaussian_filter(s.astype('f4'), .9))
v, t, _, _ = measure.marching_cubes(d, .5); v = v * h + lo + .5 * h
a = v[t[:, 0]]; vol = np.einsum('ij,ij->i', a, np.cross(v[t[:, 1]] - a, v[t[:, 2]] - a)).sum() / 6
if vol < 0: t = t[:, ::-1]
depth = ndimage.distance_transform_edt(s) * h
keep = depth[i[:, 0], i[:, 1], i[:, 2]] <= 2.01 * h
for k in ('pos', 'nrm', 'col', 'rough', 'metal'): Z[k] = Z[k][keep]
Z['hv'] = v.astype('f4'); Z['ht'] = t.astype('i4'); np.savez(F, **Z); print('skin', len(v), len(t), 'cloud kept', int(keep.sum()))
