import sys, colorsys, time
from claylib import *
P = {p['key']: p for p in json.load(open('/home/claude/art/pics.json'))}
def lab_of(h):
    c = np.uint8([[[int(h[i:i + 2], 16) for i in (5, 3, 1)]]]); return cv2.cvtColor(c.astype(np.float32) / 255, cv2.COLOR_BGR2Lab)[0, 0]
def kin(a, b):
    """Two shades of the same material: one lump of clay, painted in two tones."""
    A, B = lab_of(a), lab_of(b); ca, cb = np.hypot(A[1], A[2]), np.hypot(B[1], B[2]); dl = abs(A[0] - B[0])
    if ca < 14 and cb < 14: return dl < 26
    if min(ca, cb) < 14: return False
    dh = abs((np.degrees(np.arctan2(A[2], A[1]) - np.arctan2(B[2], B[1])) + 180) % 360 - 180)
    return dh < 17 and dl < 27
T, R = (0.95, 1.32), (1.0, 1.05)      # tall eye, round eye (radii in cells)
EYES = {'fox': [(3, 7, *R), (10, 7, *R)], 'bee': [(3, 8, *R)], 'whale': [(4, 9, *R)], 'catface': [(4, 7.5, *T), (11, 7.5, *T)], 'fish': [(3, 5.5, *T)], 'turtle': [(1.5, 7, .62, 1.0), (4.5, 7, .62, 1.0)],
        'frog': [(3, 3.5, *T), (12, 3.5, *T)], 'koala': [(4, 7, *R), (11, 7, *R)], 'octopus': [(4, 6, *R), (11, 6, *R)], 'teddy': [(3.5, 5, .66, 1.0), (11.5, 5, .66, 1.0)], 'rabbit': [(3, 11.5, *T), (10, 11.5, *T)],
        'penguin': [(5, 6, *R), (10, 6, *R)], 'dogface': [(5, 6.5, *T), (10, 6.5, *T)], 'santa': [(4, 9, *R), (11, 9, *R)], 'unicorn': [(6, 8, *R)], 'dolphin': [(4, 6, *R)], 'lion': [(4, 8.5, *T), (11, 8.5, *T)],
        'owl': [(4, 7, *R), (11, 7, *R)], 'ghost': [(4, 5.5, *T), (11, 5.5, *T)], 'ufo': [(5.5, 4, .6, 1.0), (9.5, 4, .6, 1.0)], 'panda': [(4, 7, *R), (11, 7, *R)], 'crab': [(6, 4, 1.0, 1.0), (10, 4, 1.0, 1.0)]}
FILL = {'panda': 1}
def render(p, S=900, ss=2, L=None):
    S *= ss; w, h = p['w'], p['h']; lab = np.array(p['cells'], np.int32).reshape(h, w); cell = S * 0.88 / max(w, h)
    eyes = EYES.get(p['key'], []); lab = lab.copy()
    for (ex, ey, rx, ry) in eyes:       # the eye is drawn as a bead: its cells go back to the colour around them
        y0, y1, x0, x1 = int(round(ey - ry)), int(round(ey + ry)), int(round(ex - rx)), int(round(ex + rx))
        y0, x0 = max(0, y0), max(0, x0); ring = [int(lab[y, x]) for y in range(max(0, y0 - 1), min(h, y1 + 1)) for x in range(max(0, x0 - 1), min(w, x1 + 1)) if not (y0 <= y < y1 and x0 <= x < x1) and lab[y, x]]
        lab[y0:y1, x0:x1] = FILL.get(p['key']) or max(set(ring), key=ring.count)
    ox, oy = (S - w * cell) / 2, (S - h * cell) / 2
    pad = np.zeros((h + 4, w + 4), np.int32); pad[2:-2, 2:-2] = lab
    n, ids, parts = 0, np.zeros(pad.shape, np.int32), [None]
    # a lone cell inside another colour (light in an eye, button, seed) stays a dot of its own
    lone = np.zeros(pad.shape, bool)
    for y in range(1, pad.shape[0] - 1):
        for x in range(1, pad.shape[1] - 1):
            v = pad[y, x]; nb = [pad[y - 1, x], pad[y + 1, x], pad[y, x - 1], pad[y, x + 1]]
            if v and nb.count(nb[0]) == 4 and nb[0] and nb[0] != v: lone[y, x] = True
    for y, x in np.argwhere(lone): n += 1; ids[y, x] = n; parts.append((int(pad[y, x]), 1))
    for v in range(1, lab.max() + 1):
        k, cc = cv2.connectedComponents(((pad == v) & ~lone).astype(np.uint8), connectivity=8)
        for i in range(1, k): n += 1; ids[cc == i] = n; parts.append((v, int((cc == i).sum())))
    # same material, side by side: one lump
    root = list(range(n + 1))
    def find(a):
        while root[a] != a: a = root[a]
        return a
    for dy, dx in ((0, 1), (1, 0)):
        a = ids[:ids.shape[0] - dy, :ids.shape[1] - dx].ravel(); b = ids[dy:, dx:].ravel()
        for i, j in set(zip(a.tolist(), b.tolist())):
            if i and j and i != j and parts[i][1] > 1 and parts[j][1] > 1 and kin(p['colors'][parts[i][0] - 1], p['colors'][parts[j][0] - 1]): root[find(i)] = find(j)
    q = 16; big = np.kron(ids, np.ones((q, q), np.int32)); small = 1024
    M = np.float32([[small / S * cell / q, 0, (ox - 2 * cell) * small / S], [0, small / S * cell / q, (oy - 2 * cell) * small / S]])
    best = None; who = None
    for i in range(n + 1):
        m = blur((big == i).astype(np.float32), 0.55 * q); t = float(m.max())
        if i and t < 0.84: m = m * min(1.9, 0.84 / max(t, 1e-3))
        m = cv2.warpAffine(m, M, (small, small), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=1.0 if i == 0 else 0.0)
        m = cv2.resize(m, (S, S), interpolation=cv2.INTER_CUBIC)
        if best is None: best, who = m, np.zeros((S, S), np.int32)
        else: t2 = m > best; best = np.where(t2, m, best); who[t2] = i
    geo = np.array([find(i) for i in range(n + 1)])[who]; glint = np.zeros((S, S), np.float32)
    for (ex, ey, rx, ry) in eyes:
        n += 1; parts.append((-1, 9)); c = (int((ox + ex * cell) * 16), int((oy + ey * cell) * 16)); m = np.zeros((S, S), np.uint8)
        cv2.ellipse(m, c, (int(rx * cell * 16), int(ry * cell * 16)), 0, 0, 360, 255, -1, cv2.LINE_8, 4); who[m > 0] = n; geo[m > 0] = 100000 + n
        g = np.zeros((S, S), np.uint8); r = min(rx, 1)
        cv2.ellipse(g, (int((ox + (ex - 0.30 * r) * cell) * 16), int((oy + (ey - 0.40 * ry) * cell) * 16)), (int(0.33 * r * cell * 16), int(0.36 * r * cell * 16)), 0, 0, 360, 255, -1, cv2.LINE_8, 4)
        cv2.circle(g, (int((ox + (ex + 0.36 * r) * cell) * 16), int((oy + (ey + 0.42 * ry) * cell) * 16)), int(0.15 * r * cell * 16), 150, -1, cv2.LINE_8, 4); glint = np.maximum(glint, g / 255.)
    solid = who > 0
    body = inflate(solid.astype(np.int32)); lump = inflate(geo)
    cap = cell * 3.6; body = cap * np.tanh(body / cap)              # a big figure stays a relief, not a ball
    c2 = cell * 1.25; lump = c2 * np.tanh(lump / c2)
    hgt = blur(body * 1.05 + lump * 0.80, cell * 0.03)
    pal = np.array([[0, 0, 0]] + [hexlin(c) for c in p['colors']], np.float32); pal = np.vstack([pal, hexlin('#1E2342')[None]]); alb = pal[np.array([0] + [x[0] for x in parts[1:]])[who]]
    # paint: two tones of one lump melt into each other
    out = alb.copy()
    for g in np.unique(geo[solid]):
        m = (geo == g).astype(np.float32); k = np.maximum(blur(m, cell * 0.42), 1e-3)
        if len(np.unique(who[geo == g])) > 1:
            for c in range(3): out[..., c] = np.where(m > 0, blur(alb[..., c] * m, cell * 0.42) / k, out[..., c])
    alb = out * 0.90 + 0.004; dark = alb.max(-1) < 0.12
    gloss = np.where(dark, 0.80, 0.66).astype(np.float32)
    D, Sp = shine(hgt, alb, gloss, solid, L or light(maxdist=cell * 14, nsky=20, nkey=12, nspec=9))
    rgb = finish(alb, D, Sp, solid, sss=cell * 0.10); g = blur(glint, cell * 0.03)[..., None]; rgb = rgb * (1 - g) + g * 1.0
    a = solid.astype(np.float32); f = np.dstack([rgb * a[..., None], a]); f = cv2.resize(f, (S // ss, S // ss), interpolation=cv2.INTER_AREA)
    al = f[..., 3:]; rgb = lin2srgb(f[..., :3] / np.maximum(al, 1e-3))
    return np.dstack([rgb[..., ::-1], al * 255]).clip(0, 255).astype(np.uint8)
if __name__ == '__main__':
    out = '/home/claude/art/puffy/'; os.makedirs(out, exist_ok=True); ks = list(P) if sys.argv[1] == 'all' else sys.argv[1:]
    for k in ks:
        t = time.time(); cv2.imwrite(out + k + '.png', render(P[k]), [cv2.IMWRITE_PNG_COMPRESSION, 3]); print(k, round(time.time() - t, 1), flush=True)
