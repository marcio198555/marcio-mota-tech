"""A sculpted beak that opens (hd.py, field `beak` of hd_toys.py): the closed beak is cut along its line, the lower half hangs on the jaw,
and both halves get an inside of their own (palate, floor, tongue). beak=(x, y, half width, how deep from its tip to the joint, degrees, how much
higher the corners of its line stand [, how high the box is that holds it])."""
import numpy as np
f4 = lambda a: np.asarray(a, 'f4')
def step(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def cut(v, n, uv, t, tip, spec, mine):
    """v, n, uv, t: the skin; tip: z of the foremost point; mine: per point, 1 where the skin has the colour of the beak.
    -> v, n, uv, t, extra (old number of every new point), w (how much every point goes with the jaw), joint, inside [(points, normals, triangles, goes with the jaw, which colour)]"""
    cx, cy, hw, deep, deg, rise = spec[:6]; high = spec[6] if len(spec) > 6 else hw * 1.25; joint = tip - deep
    X = np.clip((v[:, 0] - cx) / hw, -1.4, 1.4); f = v[:, 1] - cy - rise * X * X
    box = (np.abs(v[:, 0] - cx) < hw * 1.2) & (np.abs(v[:, 1] - cy) < high) & (v[:, 2] > joint)
    on = box & (mine > .5); f = np.where(np.abs(f) < 1e-6, 1e-6, f)
    T = on[t].all(1); S = f[t]; cross = T & (S.min(1) < 0) & (S.max(1) > 0)
    V, N, U, old, side, new, keep = [v], [n], [uv], [np.arange(len(v))], [], {}, [t[~cross]]; m = len(v); P = []; out = []
    def at(a, b, up):
        nonlocal m
        k = (min(a, b), max(a, b), up)
        if k not in new:
            u = f[a] / (f[a] - f[b]); q = v[a] + (v[b] - v[a]) * u; V.append(q[None]); g = n[a] + (n[b] - n[a]) * u; N.append((g / max(np.linalg.norm(g), 1e-9))[None]); U.append((uv[a] + (uv[b] - uv[a]) * u)[None]); old.append([a if abs(f[a]) < abs(f[b]) else b]); side.append(up); new[k] = m; m += 1
            if up: P.append(q)
        return new[k]
    for a, b, c in t[cross]:
        # turned so that `a` is alone on its side
        while (f[a] > 0) == (f[b] > 0) or (f[a] > 0) == (f[c] > 0): a, b, c = b, c, a
        up = bool(f[a] > 0); ab, ac = at(a, b, up), at(a, c, up); out.append((a, ab, ac)); ba, ca = at(a, b, not up), at(a, c, not up); out += [(ba, b, c), (ba, c, ca)]
    v2, n2, uv2, old = f4(np.concatenate(V)), f4(np.concatenate(N)), f4(np.concatenate(U)), np.concatenate(old).astype(int); t2 = np.concatenate(keep + ([np.array(out, t.dtype)] if out else [])).astype(t.dtype)
    low = np.concatenate([on & (f < 0), ~np.array(side, bool)]) if side else on & (f < 0)
    w = np.where(low, step(joint, joint + .4 * deep, v2[:, 2]), 0)
    # the chin goes a little with it
    from scipy.spatial import cKDTree
    d = cKDTree(v2[low]).query(v2, workers=-1)[0] if low.any() else np.full(len(v2), 9.); chin = ~low & (v2[:, 1] < cy) & ~np.concatenate([on, np.ones(len(v2) - len(v), bool)]); w = np.where(chin, .35 * np.exp(-(d / (.45 * hw)) ** 2) * step(joint - deep, joint, v2[:, 2]), w)
    # the inside: from the joint to the edge of the cut, pressed in a little
    inside = []
    if len(P) > 3:
        P = np.array(P); a = np.arctan2(P[:, 2] - joint, P[:, 0] - cx); P = P[np.argsort(a)]; far = np.hypot(P[:, 0] - cx, P[:, 2] - joint); ok = far > .3 * np.median(far); P = P[ok]; k = len(P); mid = np.array([cx, cy, joint + .02 * deep]); r = np.array([0, .45, .82, .985])
        for low_, dy in ((0, .10 * hw), (1, -.16 * hw)):
            pts = np.concatenate([mid[None]] + [mid + (P - mid) * q + np.array([0, dy * (1 - q ** 4), 0]) for q in r[1:]]); tr = [(0, 1 + i, 2 + i) for i in range(k - 1)]
            for g in range(len(r) - 2): A, B = 1 + g * k, 1 + (g + 1) * k; tr += [q for i in range(k - 1) for q in ((A + i, B + i, B + i + 1), (A + i, B + i + 1, A + i + 1))]
            tr = np.array(tr, 'i4'); e = np.cross(pts[tr[:, 1]] - pts[tr[:, 0]], pts[tr[:, 2]] - pts[tr[:, 0]]); want = 1 if low_ else -1
            if np.sign(e[:, 1].sum()) != want: tr = tr[:, ::-1]; e = -e
            nn = np.zeros_like(pts); [np.add.at(nn, tr[:, j], e) for j in range(3)]; nn /= np.maximum(np.linalg.norm(nn, axis=1), 1e-9)[:, None]; inside.append((f4(pts), f4(nn), tr, low_, 0))
        # the tongue lies on the floor
        rx, rz, ry = .42 * hw, .42 * deep, .13 * hw; c = np.array([cx, cy - .15 * hw, joint + .44 * deep]); la, lo = np.meshgrid(np.linspace(0, np.pi / 2, 5), np.linspace(0, 2 * np.pi, 17)[:-1], indexing='ij'); q = np.stack([np.cos(la) * np.cos(lo), np.sin(la), np.cos(la) * np.sin(lo)], -1).reshape(-1, 3); pts = c + q * [rx, ry, rz]; nn = q / [rx, ry, rz]; nn /= np.linalg.norm(nn, axis=1)[:, None]
        tr = np.array([q_ for g in range(4) for i in range(16) for q_ in ((g * 16 + i, (g + 1) * 16 + i, (g + 1) * 16 + (i + 1) % 16), (g * 16 + i, (g + 1) * 16 + (i + 1) % 16, g * 16 + (i + 1) % 16))], 'i4'); e = np.cross(pts[tr[:, 1]] - pts[tr[:, 0]], pts[tr[:, 2]] - pts[tr[:, 0]]); tr = tr[np.linalg.norm(e, axis=1) > 1e-9]; e = np.cross(pts[tr[:, 1]] - pts[tr[:, 0]], pts[tr[:, 2]] - pts[tr[:, 0]])
        if (e * nn[tr[:, 0]]).sum() < 0: tr = tr[:, ::-1]
        inside.append((f4(pts), f4(nn), tr, 1, 1))
    return v2, n2, uv2, t2, old, f4(w), (cx, cy, joint), inside
if __name__ == '__main__':
    # a ball with a pointed beak, to look at the numbers
    la, lo = np.meshgrid(np.linspace(-np.pi / 2, np.pi / 2, 61), np.linspace(0, 2 * np.pi, 121)[:-1], indexing='ij'); q = np.stack([np.cos(la) * np.cos(lo), np.sin(la), np.cos(la) * np.sin(lo)], -1).reshape(-1, 3); v = q * .5; g = np.exp(-((v[:, 0] / .12) ** 2 + ((v[:, 1] + .02) / .07) ** 2)) * (v[:, 2] > 0); v[:, 2] += .22 * g; n = q; uv = np.stack([lo.ravel(), la.ravel()], 1)
    t = np.array([z for a in range(60) for b in range(120) for z in ((a * 120 + b, (a + 1) * 120 + b, (a + 1) * 120 + (b + 1) % 120), (a * 120 + b, (a + 1) * 120 + (b + 1) % 120, a * 120 + (b + 1) % 120))], 'i4'); r = cut(f4(v), f4(n), f4(uv), t, float(v[:, 2].max()), (0, -.02, .13, .2, 26, .01), (g > .12).astype('f4')); v2, n2, uv2, t2, old, w, j, inside = r
    print(len(v), '->', len(v2), 'points;', len(t), '->', len(t2), 'triangles; goes with the jaw:', int((w > .5).sum()), '; joint', j, '; inside', [(len(a), len(c)) for a, _, c, _, _ in inside])
    e = np.concatenate([t2[:, [0, 1]], t2[:, [1, 2]], t2[:, [2, 0]]]); e.sort(1); _, k = np.unique(e, axis=0, return_counts=True); print('open edges (the cut, twice):', int((k == 1).sum()), 'edges of more than two:', int((k > 2).sum()))
