"""5.0: the fine strokes of a character's film picture (every hair, the knit of a scarf) on its sculpted skin.
The sculpture was made from that picture, so the picture fits on it: `camera` finds from where it was taken (outline and colours), `sharpen` lays what is finer
than a few pixels of it on the skin wherever the picture shows it, and the same mirrored on the other side. Colours and light stay those of the sculpture."""
import time, numpy as np, cv2; from scipy.optimize import minimize; from scipy import ndimage
f4 = lambda a: np.ascontiguousarray(a, 'f4'); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055); linear = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def outline(pic):
    """Where the character is on its white picture: not what is white, or grey and quite smooth (its shadow), and reaches the border."""
    f = f4(pic); a = f.min(2); chroma = f.max(2) - a; g = f.mean(2); rough = np.sqrt(np.maximum(cv2.GaussianBlur(g * g, (0, 0), 2.) - cv2.GaussianBlur(g, (0, 0), 2.) ** 2, 0)); back = ((a > 248) & (rough < 1.6)) | ((chroma < 7) & (a > 150) & (rough < 1.1)); n, l = cv2.connectedComponents(back.astype('u1'), connectivity=4); rim = np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]]); on = (~(np.isin(l, rim[rim > 0]) & back)).astype('u1')
    on = cv2.morphologyEx(on, cv2.MORPH_OPEN, np.ones((5, 5), 'u1')); n, l, s, _ = cv2.connectedComponentsWithStats(on); return ndimage.binary_fill_holes(l == 1 + np.argmax(s[1:, 4])).astype('u1')
def rays(c, W, S):
    """Rays through every pixel of a picture W wide that was S wide when it was fitted. c: turn, height (degrees), distance, size, shift x, y."""
    th, ph = np.radians(c[0]), np.radians(c[1]); back = np.array([np.sin(th) * np.cos(ph), np.sin(ph), np.cos(th) * np.cos(ph)]); right = np.array([np.cos(th), 0, -np.sin(th)]); up = np.cross(back, right); D = max(c[2], 1.6); e = back * D
    g = (np.arange(W) + .5) / W - .5; X, Y = np.meshgrid(g - c[4], -g - c[5]); d = X.ravel()[:, None] * right + Y.ravel()[:, None] * up - back * c[3] * D / 2; d /= np.linalg.norm(d, axis=1, keepdims=True); return f4(np.tile(e, (W * W, 1))), f4(d), (e, right, up, back, D)
def place(c, p):
    """Where a point of the character is on the picture (0 to 1, 0 to 1), and the direction to the eye."""
    _, _, (e, right, up, back, D) = rays(c, 1, 1); q = p - e; z = -(q @ back); k = c[3] * D / 2 / z; return (q @ right) * k + c[4] + .5, .5 - (q @ up) * k - c[5], -q / np.linalg.norm(q, axis=1, keepdims=True)
def pick(I, x, y, how=cv2.INTER_LINEAR):
    """The picture at many places at once."""
    n = len(x); w = 8192; h = -(-n // w); X, Y = np.zeros(w * h, 'f4'), np.zeros(w * h, 'f4'); X[:n], Y[:n] = x, y; r = np.concatenate([cv2.remap(I, X[i * w:(i + 4096) * w].reshape(-1, w), Y[i * w:(i + 4096) * w].reshape(-1, w), how, borderMode=cv2.BORDER_REPLICATE) for i in range(0, h, 4096)]); return r.reshape(w * h, *r.shape[2:])[:n]
LIMIT = None   # (widest angle to the side, farthest distance), for figures that look alike from every side
def camera(R, cloud, pic, log=print):
    """R: rays through the skin; cloud: (places, colours, tree). From where the picture shows the character."""
    pos, col, T = cloud; m = outline(pic); W = 112; P = cv2.resize(cv2.GaussianBlur(np.where(m[..., None], pic, 255).astype('f4'), (0, 0), pic.shape[0] / W * .8), (W, W), interpolation=cv2.INTER_AREA); M = cv2.resize(m.astype('f4'), (W, W), interpolation=cv2.INTER_AREA); L = cv2.cvtColor(f4(P / 255), cv2.COLOR_RGB2LAB); ys, xs = np.nonzero(M > .5); box = [xs.min(), xs.max() + 1, ys.min(), ys.max() + 1]
    def view(c, w=W):
        o, d, _ = rays(c, w, W); r = R.hit(o, d, 30.); h = r['primID'] >= 0; im = np.ones((w * w, 3), 'f4'); im[h] = srgb(col[T.query(o[h] + d[h] * r['tfar'][h][:, None])[1]]); return im.reshape(w, w, 3), h.reshape(w, w)
    def score(c, w=W):
        im, h = view(c, w); a = cv2.cvtColor(f4(cv2.GaussianBlur(im, (0, 0), .8)), cv2.COLOR_RGB2LAB); both = h & (M > .5); iou = np.minimum(h, M).sum() / max(np.maximum(h, M).sum(), 1); q = (a - L)[both]; q = q - np.median(q, 0) * [1, .6, .6] if len(q) else np.array([[99., 99, 99]]); out = .02 * max(0, abs(c[0]) - LIMIT[0]) + .02 * max(0, c[2] - LIMIT[1]) if LIMIT else 0; return out + 1 - iou + .012 * np.minimum(np.linalg.norm(q * [.45, 1, 1], axis=1), 60).mean()
    def seat(c):
        for _ in range(3):
            _, h = view(c); y, x = np.nonzero(h)
            if len(x) < 40: return c
            k = np.sqrt((box[1] - box[0]) / (x.max() + 1 - x.min()) * (box[3] - box[2]) / (y.max() + 1 - y.min())); c = [c[0], c[1], c[2], c[3] * k, c[4] + ((box[0] + box[1]) / 2 - (x.min() + x.max() + 1) / 2) / W, c[5] - ((box[2] + box[3]) / 2 - (y.min() + y.max() + 1) / 2) / W]
        return c
    best = []
    for th in range(-60, 61, 15):
        for ph in (-4, 10, 24): c = seat([th, ph, 5., .4, 0, 0]); best.append((score(c), c))
    best.sort(key=lambda x: x[0]); out = None
    for s, c in best[:3]:
        r = minimize(score, c, method='Nelder-Mead', options=dict(maxfev=260, initial_simplex=np.array([c] + [np.array(c) + np.eye(6)[i] * [7, 6, 1.4, .025, .02, .02][i] for i in range(6)]), xatol=1e-3, fatol=1e-4))
        if out is None or r.fun < out[0]: out = (r.fun, list(r.x))
    log(f'  picture taken from {out[1][0]:.0f} deg, {out[1][1]:.0f} deg up, {out[1][2]:.1f} away; fits to {out[0]:.3f} (first guess {best[0][0]:.3f})'); return out[1], view, m
def lum(a): return a @ np.array([.2126, .7152, .0722], a.dtype)
def soft(a, w, sig):
    """Blurred, but only with what is there."""
    b = cv2.GaussianBlur(f4(a * (w[..., None] if a.ndim == 3 else w)), (0, 0), sig); k = cv2.GaussianBlur(f4(w), (0, 0), sig); return b / np.maximum(k, 1e-3)[..., None] if a.ndim == 3 else b / np.maximum(k, 1e-3)
def film(R, cloud, pic, im, on, P, N, mid=0., flat=.25, bare=(), log=print, show=None, lips=None):
    """The skin gets the colours of the film picture itself: where it shows the character, mirrored on the other side, and what nobody sees on it gets the colours
    that its like has on the picture, and its strokes. im: the baked colours (linear); P, N: place and direction of every point of the picture on the skin.
    bare: (x, y, radius) of what must not be mirrored to the back (eyes, nose). flat: how much of the light of the picture is taken out."""
    t0 = time.time(); c, view, m = camera(R, cloud, pic, log); S = pic.shape[0]; log(f'  camera {time.time() - t0:.0f} s'); rend, hit = view(c, S); k = f4(hit & (m > 0))
    # the picture slides over the sculpture until they fit
    def plain(a, q): g = cv2.cvtColor(f4(cv2.GaussianBlur(f4(a), (0, 0), 3.)), cv2.COLOR_RGB2GRAY); w = f4(q); b = soft(g, w, 24); v = np.sqrt(soft((g - b) ** 2, w, 36)); return (np.clip((g - b) / (v + .03) * w, -3, 3) * 42 + 128).astype('u1')
    F = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); F.setFinestScale(3); F.setPatchSize(12); F.setPatchStride(5); fl = np.clip(F.calc(plain(rend, hit), plain(pic / 255, m), None), -22, 22); sure = k * np.exp(-(np.linalg.norm(fl, axis=2) / 14) ** 2) + 1e-3 * k; fl = soft(fl, sure, 13)
    y, x = np.mgrid[0:S, 0:S].astype('f4'); W = cv2.remap(pic, x + fl[..., 0], y + fl[..., 1], cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); inner = np.minimum(cv2.remap(f4(cv2.distanceTransform(m, cv2.DIST_L2, 5)), x + fl[..., 0], y + fl[..., 1], cv2.INTER_LINEAR), cv2.distanceTransform(hit.astype('u1'), cv2.DIST_L2, 5)); wd = f4(step(4., 15, inner) * hit); log(f'  moved by {np.linalg.norm(fl[k > 0], axis=1).mean():.1f} pixels')
    for lips in lips or []: # the painted smiles go: the game draws mouths that move
        cx, cy, mw = lips[:3]; dip, rise = (tuple(lips[4:]) + (.03, .045)[len(lips) - 4:])[:2]; u = np.linspace(-1.12, 1.12, 60); X = cx + u * mw; Y0 = cy + rise * u * u - dip * np.sin(np.pi * np.minimum(np.abs(u), 1)); g = np.zeros((S, S), 'u1')
        for dy in np.linspace(-.02, .017, 9): o = np.stack([X, Y0 + dy, np.full(60, 3.)], 1); q = o + np.array([0, 0, -1.]) * R.hit(o, np.tile([0, 0, -1.], (60, 1)), 9.)['tfar'][:, None]; a_, b_, _ = place(c, q); g[np.clip((b_ * S).astype(int), 0, S - 1), np.clip((a_ * S).astype(int), 0, S - 1)] = 1
        g = cv2.dilate(cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((9, 9), 'u1')), np.ones((3, 3), 'u1')); W = cv2.inpaint(np.ascontiguousarray(W), g, 7, cv2.INPAINT_TELEA)
    # the light in the picture: what is brighter or darker over a wide area than the colours of the sculpture
    A = f4(linear(W / 255.)); B = f4(linear(rend)); q = f4(wd > .5); r = np.log((soft(lum(A), q, 26) + .01) / (soft(lum(B), q, 26) + .01)); g0 = np.median(r[q > 0]); A = A * np.exp(-flat * np.clip(r - g0, -.7, .7))[..., None] * .94
    fine = np.clip((A + .012) / (soft(A, q, 7) + .012), .35, 2.2); low = soft(A, q, 5)
    log(f'  light {time.time() - t0:.0f} s'); p, n = P[on], N[on]; n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); e = rays(c, 1, 1)[2][0]; t = im[on, :3]
    def look(a, b, *I, near=.015):
        u, v, d = place(c, a); far = np.linalg.norm(a - e, axis=1); r = R.hit(np.tile(e, (len(a), 1)), -d, 30.); seen = 1 - step(near * .6, near, np.abs(r['tfar'] - far)); g = step(.08, .5, (b * d).sum(1)) * seen; ok = np.flatnonzero(g > 0); X, Y = f4(u[ok] * S - .5), f4(v[ok] * S - .5); g[ok] *= pick(wd, X, Y); out = []
        for J in I: z = np.ones((len(a), 3), 'f4'); z[ok] = pick(f4(J), X, Y, cv2.INTER_CUBIC); out.append(z)
        return g[:, None], out
    turn = lambda a: f4(a * [-1, 1, 1] + [2 * mid, 0, 0]); W1, (C1,) = look(p, n, A); W2, (C2,) = look(turn(p), f4(n * [-1, 1, 1]), A, near=.07); log(f'  seen {time.time() - t0:.0f} s')
    # how much each colour of the sculpture changes on the picture: known where one sees it; from there it spreads over the skin like warmth, slowly over the borders of colours
    from scipy.sparse import coo_matrix, diags; from scipy.sparse.linalg import spsolve; from scipy.spatial import cKDTree; V, F3 = R.v, R.t; fn = np.cross(V[F3[:, 1]] - V[F3[:, 0]], V[F3[:, 2]] - V[F3[:, 0]]); vn = np.zeros_like(V); [np.add.at(vn, F3[:, i], fn) for i in range(3)]; vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-9)
    lab = lambda a: cv2.cvtColor(f4(srgb(np.clip(a, 0, 1)))[None], cv2.COLOR_RGB2LAB)[0]; tv = f4(cloud[1][cloud[2].query(V, k=48, workers=-1)[1]].mean(1)); G1, (K1,) = look(V, f4(vn), low); G2, (K2,) = look(turn(V), f4(vn * [-1, 1, 1]), low, near=.07); G2 = G2 * (1 - G1); know = (G1 + .8 * G2)[:, 0]; val = np.clip(np.log((np.clip((K1 * G1 + K2 * G2) / np.maximum(G1 + G2, 1e-6), 0, 1.2) + .008) / (tv + .008)), -1.6, 1.6) * (know > 0)[:, None]
    e2 = np.concatenate([F3[:, [0, 1]], F3[:, [1, 2]], F3[:, [2, 0]]]); L = lab(tv); w = np.exp(-(np.linalg.norm((L[e2[:, 0]] - L[e2[:, 1]]) * [.7, 1, 1], axis=1) / 9) ** 2) + .01; M = coo_matrix((np.r_[w, w], (np.r_[e2[:, 0], e2[:, 1]], np.r_[e2[:, 1], e2[:, 0]])), (len(V),) * 2).tocsr(); K = know * 6; Q = (diags(np.asarray(M.sum(1)).ravel() + K + 1e-5) - M).tocsc(); g0_ = (val * know[:, None]).sum(0) / max(know.sum(), 1e-6); X_ = np.stack([spsolve(Q, K * val[:, i] + 1e-5 * g0_[i]) for i in range(3)], 1)
    few = on.copy(); g3 = np.zeros_like(on); g3[1::3, 1::3] = True; few &= g3; idx = np.full(on.shape, -1); idx[on] = np.arange(len(p)); i = idx[few]; d, j = cKDTree(V).query(p[i], k=7, workers=-1); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True)
    sm = few[1::3, 1::3]; g = np.zeros((*sm.shape, 3), 'f4'); g[sm] = (X_[j] * w[..., None]).sum(1); I = ndimage.distance_transform_edt(~sm, return_distances=False, return_indices=True); g = cv2.GaussianBlur(g[I[0], I[1]], (0, 0), 1.2); g = cv2.resize(g, (on.shape[1], on.shape[0]), interpolation=cv2.INTER_LINEAR); C0 = (t + .008) * np.exp(g[on]) - .008
    log(f'  like {time.time() - t0:.0f} s')
    # ... and strokes: those of the front, seen from behind
    zm = float(np.median(p[:, 2])); q3 = f4(p * [1, 1, -1] + [0, 0, 2 * zm]); u, v, d3 = place(c, q3); X, Y = f4(u * S - .5), f4(v * S - .5); H = np.clip(pick(f4(fine), X, Y, cv2.INTER_LINEAR), .6, 1.5); ok = pick(wd, X, Y); ok = ok * np.exp(-(np.linalg.norm((lab(pick(f4(low), X, Y)) - lab(C0)) * [.5, 1, 1], axis=1) / 13) ** 2)
    for bx, by, br in bare: ok = ok * step(br, br * 1.4, np.hypot(q3[:, 0] - bx, q3[:, 1] - by))
    C0 = C0 * np.exp(np.log(H) * (ok * .8)[:, None]); W2 = W2 * (1 - W1); mix = C1 * W1 + C2 * W2 + C0 * (1 - W1 - W2); out = im.copy(); out[on, :3] = np.clip(mix, .002, 1.05); log(f'  its own colours on {100 * W1.mean():.0f} % of the skin, mirrored on {100 * W2.mean():.0f} %')
    if show: cv2.imwrite(show, np.hstack([pic, (np.clip(rend, 0, 1) * 255).astype('u1'), (np.clip(srgb(A), 0, 1) * wd[..., None] * 255).astype('u1')])[:, :, ::-1])
    return out
