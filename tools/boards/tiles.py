"""The stuff of the boards (5.0): python3 tools/boards/tiles.py [name ...]  ->  game/assets/boards/<name>.webp, a sheet /tmp/tiles.jpg
Every picture repeats without a seam. It is grey: 128 leaves the colour of the board as it is, lighter and darker is relief in the light of the
game's lamp (from the upper left). <name>-l.webp: what shines by itself (seams of lava, lines of light), white on black. All of it is worked out
here, nothing is a photograph. game/src/stuffs.ts says which world has which."""
import os, sys, numpy as np, cv2
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game/assets/boards'); N = 512; TAU = np.pi * 2
Y, X = np.mgrid[0:N, 0:N].astype(float) / N
L = np.array([-.389, -.574, .722])
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def noise(lo, hi, seed=0, ax=1.0, ay=1.0):
    """Unrest without a seam: waves between lo and hi per picture; ax, ay > 1: that much longer along x, y. From -1 to 1 or so."""
    r = np.random.RandomState(seed); f = np.fft.fftfreq(N, 1 / N); u, v = np.meshgrid(f * ax, f * ay); q = np.hypot(u, v); m = step(lo * .7, lo, q) * (1 - step(hi, hi * 1.4, q)) / np.maximum(q, 1) ** .6
    a = np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) * m).real; return a / (a.std() * 2.2 + 1e-9)
def blur(a, s): k = int(s * 3) | 1; p = np.pad(a, 3 * k, mode='wrap'); return cv2.GaussianBlur(p, (0, 0), s)[3 * k:-3 * k, 3 * k:-3 * k]
def light(H, deep=1.0, ao=.35, s=.7):
    """The relief H (in pixels) in the light: around 0."""
    H = blur(H, s) if s else H; gx = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) / 2 * deep; gy = (np.roll(H, -1, 0) - np.roll(H, 1, 0)) / 2 * deep; n = np.stack([-gx, -gy, np.ones_like(H)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); d = n @ L - L[2]; return d * .62 + ao * np.clip((H - blur(H, 5)) * .06, -.35, .20)
def cells(k, seed=0, keep=.85, sx=1.0):
    """k x k cells: distance to the nearest middle, to the border between two, a number per cell, the way to the middle."""
    r = np.random.RandomState(seed); jx, jy = r.uniform(.5 - keep / 2, .5 + keep / 2, (2, k, k)); idn = r.uniform(size=(k, k)); F1 = np.full((N, N), 9.); F2 = F1.copy(); I = np.zeros((N, N)); DX, DY = np.zeros((N, N)), np.zeros((N, N)); px, py = X * k, Y * k; ix, iy = np.floor(px).astype(int), np.floor(py).astype(int)
    for a in (-2, -1, 0, 1, 2):
        for b in (-2, -1, 0, 1, 2):
            cx, cy = ix + a, iy + b; mx, my = cx + jx[cy % k, cx % k], cy + jy[cy % k, cx % k]; dx, dy = (px - mx) * sx, py - my; d = np.hypot(dx, dy); n = d < F1; F2 = np.where(n, F1, np.minimum(F2, d)); I = np.where(n, idn[cy % k, cx % k], I); DX, DY = np.where(n, dx, DX), np.where(n, dy, DY); F1 = np.minimum(F1, d)
    return F1, F2 - F1, I, (DX, DY)
def spots(k, f, seed=0, size=(.7, 1.1), chance=1.0, turn=True):
    """One thing per cell of k x k: f(u, v, id) with u, v from its middle in cells / size; the highest wins."""
    r = np.random.RandomState(seed); J = r.uniform(-.22, .22, (2, k, k)); S = r.uniform(*size, (k, k)); A = r.uniform(0, TAU, (k, k)) if turn else np.zeros((k, k)); C = r.uniform(size=(k, k)) < chance; D = r.uniform(size=(k, k)); out = np.zeros((N, N)); px, py = X * k, Y * k; ix, iy = np.floor(px).astype(int), np.floor(py).astype(int)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cx, cy = (ix + a), (iy + b); q = (cy % k, cx % k); u, v = (px - cx - .5 - J[0][q]) / S[q], (py - cy - .5 - J[1][q]) / S[q]; c, s = np.cos(A[q]), np.sin(A[q]); out = np.maximum(out, f(u * c + v * s, v * c - u * s, D[q]) * C[q])
    return out
T = {}
def tile(f): T[f.__name__] = f; return f
@tile
def felt():                                             # the meadow: felt with clover leaves pressed into it
    def clover(u, v, i): a = np.arctan2(v, u); r = np.hypot(u, v); n = np.where(i < .3, 4, 3); l = .20 + .19 * np.abs(np.cos(a * n / 2)) ** .6; e = step(0, .07, l - r); vein = step(.018, .004, np.abs(np.sin(a * n / 2)) * r) * (r < .33); stalk = step(.02, .008, np.abs(v + .03 * np.sin(u * 6))) * (u > 0) * (u < .52); return np.maximum(e * (.65 + .8 * r) - vein * .25, stalk * .6)
    return light(spots(5, clover, 3, (.85, 1.15), .82) * 5 + noise(60, 200, 1) * .9 + noise(20, 60, 5, 1, 1) * .5, 1.0)
@tile
def water():                                            # the lagoon: light on the ground of shallow water
    wx, wy = noise(2, 5, 1) * .022, noise(2, 5, 2) * .022; g = np.zeros((N, N))
    for k, s, w in ((5, 4, 1.0), (8, 9, .7)):
        _, e, _, _ = cells(k, s, .8); m = np.exp(-e * 11) * w; ix, iy = ((X + wx) * N) % N, ((Y + wy) * N) % N; m = np.pad(m, 2, mode='wrap'); g = np.maximum(g, cv2.remap(m.astype('f4'), (ix + 2).astype('f4'), (iy + 2).astype('f4'), cv2.INTER_LINEAR))
    return blur(g, 1.4) * .62 - .16 + noise(2, 9, 6) * .06
@tile
def star():                                             # the desert: stars of eight points, cut into the stone
    k = 4; u, v = (X * k) % 1 - .5, (Y * k) % 1 - .5; sq = lambda a, b: np.maximum(np.abs(a), np.abs(b)); d1, d2 = sq(u, v), (np.abs(u) + np.abs(v)) / np.sqrt(2); d = np.minimum(d1, d2); g = lambda x, w=.013: step(w, w * .35, np.abs(x)); H = -g(d - .345) * 3.2 - g(d - .255) * 2.0 - g(np.maximum(d1, d2) - .125) * 2.2 + step(.345, .335, d) * 1.4
    uu, vv = (X * k + .5) % 1 - .5, (Y * k + .5) % 1 - .5; H += -g(sq(uu, vv) - .075) * 2.0 - g((np.abs(uu) + np.abs(vv)) / np.sqrt(2) - .150) * 2.0; return light(H * 1.25 + noise(50, 190, 2) * 1.0 + noise(3, 12, 4) * 1.6, 1.0) + noise(2, 7, 9) * .05
@tile
def plank():                                            # the forest: boards of wood
    k = 4; i = np.floor(Y * k); e = (Y * k) % 1; out = np.zeros((N, N)); r = np.random.RandomState(4); g = np.zeros((N, N))
    for b in range(k):
        q = i == b; w = noise(1.2, 5, 20 + b, 3.0, .7) * .9 + noise(3, 12, 40 + b, 5.0, .9) * .5; kx, ky = r.uniform(.15, .85), (b + r.uniform(.35, .65)) / k; dx = np.abs(X - kx); dx = np.minimum(dx, 1 - dx); kn = np.exp(-((dx * 7) ** 2 + ((Y - ky) * 20) ** 2)); ring = np.sin((Y * 34 + w * 2.2 + kn * 7) * TAU / 2); g = np.where(q, ring * .5 + .5, g); out = np.where(q, r.uniform(-.045, .045) - kn * .16, out)
    gap = step(.030, .008, np.minimum(e, 1 - e)); H = g * 1.3 + noise(24, 170, 7, 12.0, 1.0) * 1.1 - gap * 5; return light(H, .9) + out - gap * .16 + (g - .5) * .07
@tile
def frost():                                            # the glacier: ice, cracks in it, frost
    _, e, i, _ = cells(4, 11, .95); wx = noise(6, 26, 3) * .012; e2 = cells(9, 7, .9)[1]; c = step(.055, .0, e + wx) ; c2 = step(.028, 0, e2 + wx) * step(.45, .62, noise(2, 4, 8) + .5); fr = np.clip(noise(18, 130, 5), 0, 9) * step(.10, .6, noise(2, 6, 6)); return light((i - .5) * 2 + noise(3, 10, 2) * 2.2 - c * 1.5, .8) + c * .30 + c2 * .15 + fr * .12 + (i - .5) * .05
@tile
def basalt():                                           # the volcano: plates of rock
    _, e, i, _ = cells(5, 2, .95); w = noise(8, 40, 3) * .03; p = step(.02, .16, e + w); return light(p * 6 + noise(10, 120, 4) * 1.8 * p + (i - .5) * 2, .9) - (1 - p) * .20
@tile
def basalt_l():
    _, e, i, _ = cells(5, 2, .95); w = noise(8, 40, 3) * .03; return np.clip(step(.085, .0, e + w) * (.45 + .55 * step(-.4, .8, noise(2, 5, 9))) + step(.22, .0, e + w) * .18, 0, 1)
@tile
def scale():                                            # the ocean: scales of a fish
    k = 8; H = np.zeros((N, N)); done = np.zeros((N, N), bool)
    for row in range(k * 2, -3, -1):
        off = .5 * (row % 2); u = (X * k + off) % 1 - .5; v = Y * k - row * .5; r = np.hypot(u, v); q = (r < .5) & (v > -.02) & ~done; q |= (np.abs(u) < .5) & (v <= 0) & (v > -.5) & ~done & (r < 9) & False; H = np.where(q, (r ** 2) * 9 - 1.2 * step(.47, .5, r), H); done |= q
    return light(blur(H, .8), 1.35, .5) + noise(2, 6, 3) * .05
@tile
def grid():                                             # the city of neon: dark glass
    return light(noise(2, 6, 3) * 1.4, .8) + noise(1, 4, 2) * .05
@tile
def grid_l():
    k = 4; g = lambda a: np.minimum(a % 1, 1 - a % 1); a, b = g(X * k), g(Y * k); l = np.maximum(step(.018, .004, a), step(.018, .004, b)); dot = step(.07, .02, np.hypot(np.minimum(a, .5), np.minimum(b, .5))); return np.clip(l * .55 + np.maximum(np.exp(-a * 24), np.exp(-b * 24)) * .20 + dot * .6, 0, 1)
@tile
def waves():                                            # the garden: waves of a kimono
    k = 4; H = np.zeros((N, N)); done = np.zeros((N, N), bool)
    for row in range(k * 4 + 2, -6, -1):
        u = (X * k + .5 * (row % 2)) % 1 - .5; v = Y * k - row * .25; r = np.hypot(u, v); q = (r < .5) & (v < .02) & ~done; ring = sum(step(.022, .008, np.abs(r - z)) for z in (.48, .37, .26, .15)); H = np.where(q, -ring * 2.6 - r * 1.5, H); done |= q
    return light(H + noise(60, 200, 5) * .5, 1.0, .4)
@tile
def hull():                                             # space: the skin of a ship
    r = np.random.RandomState(8); H = np.zeros((N, N)); R = [(0, 0, N, N)]
    for _ in range(26):
        j = max(range(len(R)), key=lambda i: R[i][2] * R[i][3] * r.uniform(.5, 1)); x, y, w, h = R.pop(j)
        if w > h: c = int(w * r.choice((.33, .5, .66))); R += [(x, y, c, h), (x + c, y, w - c, h)]
        else: c = int(h * r.choice((.33, .5, .66))); R += [(x, y, w, c), (x, y + c, w, h - c)]
    G = np.zeros((N, N)); out = np.zeros((N, N))
    for x, y, w, h in R:
        s = np.s_[y:y + h, x:x + w]; yy, xx = np.mgrid[0:h, 0:w]; d = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)); G[s] = step(1, 4, d) * 2.6; out[s] = r.uniform(-.04, .04)
        if min(w, h) > 44: G[s] += sum(step(3.2, 1.6, np.hypot(xx - a, yy - b)) * 1.6 for a in (9, w - 10) for b in (9, h - 10))
        if r.uniform() < .35 and w > 60 and h > 40: q = (np.abs(xx - w / 2) < w * .3) & (np.abs(yy - h / 2) < h * .28); G[s] += q * ((yy // 5) % 2) * -1.4
    return light(G, .85, .4) + out
@tile
def hull_l():
    r = np.random.RandomState(3); g = np.zeros((N, N))
    for _ in range(26): x, y = r.randint(12, N - 12, 2); g = np.maximum(g, np.exp(-(((X * N - x) ** 2 + (Y * N - y) ** 2) / r.choice((3, 5, 9)))) * r.uniform(.4, 1))
    return g
@tile
def plaid():                                            # autumn: a warm blanket
    k = 2; f = lambda a: step(.02, .03, np.abs((a * k) % 1 - .5) - .20) * -.10 + (np.abs((a * k) % 1 - .5) < .055) * .12 + (np.abs((a * k + .5) % 1 - .5) < .02) * -.13 + (np.abs(np.abs((a * k) % 1 - .5) - .36) < .012) * .13; th = ((X * 128 + Y * 128) % 2 < 1); t = np.where(th, f(X), f(Y)); tw = np.sin((X * 128 - Y * 128) * TAU / 2); return blur(t, .9) + light(np.sin(X * 128 * TAU / 1) * .5 + np.sin(Y * 128 * TAU) * .5 + tw * .4 + noise(80, 220, 3) * .8, .7, 0) * .8
@tile
def veil():                                             # the northern lights: soft folds
    a = (Y * 3 + noise(1, 3, 2, 1, 1) * .32); g = np.zeros((N, N))
    for j, (p, w) in enumerate(((0, .10), (.36, .07), (.68, .13))): d = (a - p) % 1; g += np.exp(-d / w * 1.1) * step(0, .03, d) * (.6 + .4 * np.sin(X * TAU * (3 + j) + noise(1, 4, 6 + j) * 2))
    return blur(g, 1.2) * .34 - .10 + noise(60, 190, 4) * .025
@tile
def maze():                                             # the reef: a brain coral
    a = noise(13, 17, 5) * 2.4; return light(step(-.45, .45, a) * 6 + noise(60, 190, 3) * .7, .95, .5)
@tile
def slate():                                            # the peaks: flat stones, laid by hand
    F, e, i, (dx, dy) = cells(5, 21, .75, 1.0); p = step(.015, .12, e + noise(10, 50, 2) * .018); a = i * TAU * 5; return light(p * 5.5 + noise(6, 120, 7) * 1.5 * p + p * (dx * np.cos(a) + dy * np.sin(a)) * 5, .85) - (1 - p) * .17 + (i - .5) * .09
@tile
def basket():                                           # the jungle: plaited leaves
    k = 8; i, j = np.floor(X * k).astype(int), np.floor(Y * k).astype(int); u, v = (X * k) % 1 - .5, (Y * k) % 1 - .5; o = (i + j) % 2 == 0; a, b = np.where(o, u, v), np.where(o, v, u); H = (1 - (np.abs(a) * 2) ** 2.4) * 4.2 - step(.40, .5, np.abs(b)) * 3.2 + np.sin(b * TAU * 5) * .42; return light(H + noise(40, 180, 3) * .5, .95, .5)
@tile
def petals():                                           # blossoms, pressed into lacquer
    def flower(u, v, i): a = np.arctan2(v, u); r = np.hypot(u, v); q = np.cos(a * 5); l = .27 + .13 * np.abs(np.cos(a * 2.5)) ** .7 - .05 * step(.94, 1., np.abs(np.cos(a * 2.5))); e = step(0, .06, l - r); return np.maximum(e * (.45 + 1.2 * r) - step(.016, .004, np.abs(np.sin(a * 2.5)) * r) * .25 * (r < .3), step(.075, .05, r) * 1.1)
    H = spots(4, flower, 9, (.85, 1.25), .9) * 5; H = np.maximum(H, spots(7, lambda u, v, i: step(0, .05, .24 - np.hypot(u * .75, v * 1.5 + u * u * .5)) * .55, 4, (.6, .9), .4) * 5); return light(H, .95) + noise(2, 6, 2) * .03
@tile
def treads():                                           # the storm: a sheet of steel
    k = 8; i, j = np.floor(X * k).astype(int), np.floor(Y * k).astype(int); u, v = (X * k) % 1 - .5, (Y * k) % 1 - .5; o = (i + j) % 2 == 0; a, b = np.where(o, u + v, u - v) / np.sqrt(2), np.where(o, u - v, u + v) / np.sqrt(2); d = np.hypot(np.maximum(np.abs(a) - .26, 0), b * 1.0) - .085 * (1 - np.clip(np.abs(a) / .5, 0, 1) ** 2 * .7); return light(step(.03, -.04, d) * 5, 1.0, .4) + noise(6, 200, 5, 30, 1) * .05
@tile
def chocolate():                                        # the land of sweets: a bar of chocolate
    k = 4; u, v = np.abs((X * k) % 1 - .5), np.abs((Y * k) % 1 - .5); m = np.maximum(u, v); H = step(.49, .39, m) * 9 - step(.33, .315, m) * 2.4 + step(.27, .19, m) * 2.0; r = np.hypot((X * k) % 1 - .5, (Y * k) % 1 - .5); return light(H, 1.0, .5) + noise(2, 9, 3) * .03
@tile
def facets():                                           # crystals: cut faces
    _, e, i, (dx, dy) = cells(6, 14, .9); a, t = i * TAU * 7, .30 + .5 * ((i * 53) % 1); n = np.stack([np.cos(a) * t, np.sin(a) * t, np.ones_like(a)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); d = n @ L - L[2]; return blur(d * .60 + step(.035, 0, e) * .24, .7) + (dx * np.cos(a) + dy * np.sin(a)) * .16
@tile
def quilt():                                            # the rainbow: a cushion with buttons
    k = 4; a, b = (X + Y) * k, (X - Y) * k; H = (np.abs(np.sin(a * np.pi)) ** .55 * np.abs(np.sin(b * np.pi)) ** .55) * 13; u, v = np.abs(((X * k * 2) % 2) - 1), np.abs(((Y * k * 2) % 2) - 1); bt = np.zeros((N, N))
    for ox, oy in ((0, 0), (.5, .5)): p, q = (X * k + ox + .5) % 1 - .5, (Y * k + oy + .5) % 1 - .5; bt = np.maximum(bt, step(.055, .035, np.hypot(p, q)))
    return light(H * (1 - bt) + bt * 4, .80, .5)
@tile
def nordic():                                           # winter: a knitted pullover with snowflakes
    k = 48; ro = Y * k * .8; co = X * k; u = np.abs((co % 1) - .5); st = (ro - u * 1.1) % 1; H = np.sin(st * np.pi) ** .7 * 2.6 * step(.5, .36, u); M = 24; m = np.zeros((M, M)); c = 11
    for t in range(-9, 10): m[c, c + t] = m[c + t, c] = 1; m[c + t, c + t] = m[c + t, c - t] = (abs(t) < 7)
    for s in (1, -1):
        for t in (5, 7): m[c + s * t, c - 2:c + 3] = m[c - 2:c + 3, c + s * t] = 1
    ii, jj = (np.floor(ro - u * 1.1 + .02).astype(int)) % M, np.floor(co).astype(int) % M; tone = m[np.clip(ii, 0, M - 1), jj]; kk = round(k * .8 / M) ; return light(H, .9, .3, .5) + blur(tone, .8) * .17 - .05
@tile
def party():                                            # the last night of the year: velvet and stars
    def star5(u, v, i): a = np.arctan2(v, u); r = np.hypot(u, v); w = TAU / 5; q = np.abs((a / w) % 1 - .5) * w; q = w / 2 - q; R1, R2, c, s_ = .42, .18, np.cos(w / 2), np.sin(w / 2); l = R1 * R2 * s_ / ((R1 - R2 * c) * np.sin(q) + R2 * s_ * np.cos(q)); return step(0, .035, l - r) * (1.10 - r * 1.1) * (.86 + .28 * step(0, .12, np.abs(np.sin(a * 2.5))))
    H = np.maximum(spots(4, star5, 6, (.75, 1.25), .85) * 6, spots(9, lambda u, v, i: step(0, .10, .20 - np.hypot(u, v)), 2, (.5, 1), .5) * 3); return light(H, .9) + noise(70, 220, 5) * .03
@tile
def comb():                                             # the board of the day: a honeycomb
    k = 8; q = np.array([1, 7 / 8 * 2 / np.sqrt(3) * np.sqrt(3) / 1.0]); s = np.array([1.0, 1.75]); px, py = X * k, Y * k; ry = 7 * 1.0
    a = np.stack([(px % 1) - .5, ((py * 1.0) % 2) / 2 * 1.75 - .875], -1); b = np.stack([((px + .5) % 1) - .5, ((py + 1) % 2) / 2 * 1.75 - .875], -1); h = lambda p: np.maximum(np.abs(p[..., 0]), np.abs(p[..., 0]) * .5 + np.abs(p[..., 1]) * .866); d = np.minimum(h(a), h(b)); return light(step(.50, .43, d) * 3.6 - step(.36, .30, d) * 1.0, .9) + noise(2, 7, 4) * .03
@tile
def carbon():                                           # the blitz: carbon
    k = 32; i, j = np.floor(X * k).astype(int), np.floor(Y * k).astype(int); o = ((i + j) % 4) < 2; u, v = (X * k) % 1, (Y * k) % 1; a = np.where(o, v, u); return np.where(o, .11, -.11) * (1 - (np.abs(a - .5) * 2) ** 3) + light(noise(90, 240, 3) * .4, .7) + np.sin((np.where(o, u, v)) * TAU * 3) * .018
@tile
def leather():                                          # the plain style: fine leather
    _, e, i, _ = cells(30, 5, .95); return light(step(.0, .30, e) * 1.7 + (i - .5) * .8, .70, .25) + noise(2, 7, 3) * .025
@tile
def linen():                                            # the hidden pictures: a painter's canvas
    k = 64; a, b = np.sin(X * k * TAU), np.sin(Y * k * TAU); o = (np.floor(X * k * 2) + np.floor(Y * k * 2)) % 2 == 0; H = np.where(o, np.abs(np.sin(X * k * TAU)) * 1.0, np.abs(np.sin(Y * k * TAU)) * 1.0) * (1 + noise(3, 60, 5, 1, 10) * .3) + noise(3, 90, 6, 16, 1.0) * .35 + noise(3, 90, 8, 1.0, 16) * .35; return light(H * 1.5, .8, .1, .5)
@tile
def veins():                                            # the set of marble: polished, with fine veins
    w = noise(2, 7, 31) * .55 + noise(9, 26, 32) * .16
    v = lambda a, k, p: np.clip(1 - np.abs(np.sin((a + w) * np.pi * k)), 0, 1) ** p
    big = v(X + Y, 2, 14) * step(-.4, .5, noise(1, 4, 33)); small = v(2 * X - Y, 2, 26) * step(-.2, .6, noise(2, 5, 34))
    return -big * .34 - small * .22 + noise(1, 6, 35) * .07 + blur(noise(60, 200, 36), 1.0) * .012
@tile
def paper():                                            # the set of ink: hand-made paper with its fibres
    H = noise(30, 120, 41) * .8 + noise(80, 230, 42) * .5 + noise(6, 120, 43, 9, 1) * .35 + noise(6, 120, 44, 1, 9) * .35
    return light(H * 1.2, .8, .1, .6) + noise(1, 7, 45) * .06 - step(.75, 1.25, noise(40, 160, 46, 6, 1)) * .10
@tile
def shale():                                            # the set of slate: one cleft stone, wiped
    F = noise(3, 14, 51, 3, 1); H = np.floor(F * 3) * .9 + noise(20, 110, 52) * 1.1 + noise(90, 220, 53) * .5
    return light(blur(H, 1.2) * 2.2, .7, .25) + noise(2, 8, 54, 4, 1) * .08
@tile
def sky():                                              # the set of the night: clouds of stars in deep velvet
    return noise(1, 6, 61) * .13 + noise(5, 20, 62) * .05 + noise(100, 240, 63) * .02
@tile
def sky_l():
    r = np.random.RandomState(64); g = np.zeros((N, N)); px, py = X * N, Y * N
    for n, a, b in ((150, .5, .9), (26, 1.6, 2.6), (6, 2.6, 3.6)):
        for _ in range(n):
            x, y, s = r.uniform(8, N - 8), r.uniform(8, N - 8), r.uniform(a, b); d = np.hypot(px - x, py - y); g = np.maximum(g, np.exp(-(d / s) ** 2) * r.uniform(.35, .95))
            if s > 2.6: g = np.maximum(g, np.exp(-np.minimum(np.abs(px - x), np.abs(py - y)) ** 2 / .5) * np.exp(-d / 6) * .8)
    return g
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); A = sys.argv[1:] or list(T); S = []; tot = 0
    for n in A:
        g = T[n](); lit = n.endswith('_l'); g = np.clip(g, 0, 1) if lit else np.clip(.5 + g - g.mean(), .04, .96); p = f'{OUT}/{n.replace("_l", "-l")}.webp'; im = (g * 255).round().astype('u1'); cv2.imwrite(p, cv2.merge([im] * 3), [cv2.IMWRITE_WEBP_QUALITY, 70]); tot += os.path.getsize(p); print(f'{n}: {os.path.getsize(p) // 1024} KB, {g.std():.3f}', flush=True); q = cv2.resize(np.tile(im, (1, 1)), (384, 384), interpolation=cv2.INTER_AREA); cv2.putText(q, n, (8, 24), cv2.FONT_HERSHEY_SIMPLEX, .8, 255, 2, cv2.LINE_AA); S.append(q)
    C = 7; S += [np.zeros_like(S[0])] * (-len(S) % C); cv2.imwrite('/tmp/tiles.jpg', np.vstack([np.hstack(S[i:i + C]) for i in range(0, len(S), C)]), [cv2.IMWRITE_JPEG_QUALITY, 88]); print('all', tot // 1024, 'KB')
