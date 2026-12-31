"""The circuits from above with a grid, the road (its height), the things: maps5.py OUT id …"""
import sys, json, gzip, cv2, numpy as np
R = '/home/claude/wt/v5/game/assets/race'; K = 7
def one(id):
    raw = gzip.decompress(open(f'{R}/{id}.bin', 'rb').read()); n = int(np.frombuffer(raw, '<u4', 1)[0]); h = json.loads(raw[4:4 + n]); body = raw[4 + n:]
    get = lambda k: np.frombuffer(body, h['parts'][k][2], h['parts'][k][1], h['parts'][k][0]); x0, z0, x1, z1 = h['box']; W, H = int((x1 - x0) * K), int((z1 - z0) * K)
    g = cv2.imread(f'{R}/{id}-ground.webp'); I = cv2.resize(g, (W, H)) if g is not None and g.shape[0] > 40 else np.full((H, W, 3), 40, 'u1'); P = lambda x, z: (int((x - x0) * K), int((z - z0) * K))
    s = get('soloPos').reshape(-1, 3) / 65535 * h['solo'][3] + np.array(h['solo'][:3]) if 'solo' in h else np.zeros((0, 3))
    for p in s[::3]: cv2.circle(I, P(p[0], p[2]), 1, (60, 60, 200) if p[1] > 3 else (200, 120, 60), -1)
    at = get('copyAt').reshape(-1, 4)
    for p in h['props']:
        c = {'palm': (0, 120, 0), 'pine': (0, 90, 0), 'roundtree': (0, 140, 0)}.get(p['name'].rstrip('0123456789'))
        for a in at[p['from_']:p['from_'] + p['n']]:
            if c or p['high'] * a[3] > 1.2 and p['move'] not in ('wings', 'hover'): cv2.circle(I, P(a[0], a[2]), max(2, int(p['wide'] * a[3] * K * .6)), c or (160, 60, 160), 1)
    t = get('track').reshape(-1, 11)
    for a in t: cv2.circle(I, P(a[0], a[2]), int(a[3] * K), (90, 90, 90), -1)
    for i in range(0, len(t), 40): cv2.putText(I, f'{t[i][1]:.0f}', (P(t[i][0], t[i][2])[0] - 6, P(t[i][0], t[i][2])[1] + 4), 0, .42, (0, 255, 255), 1, cv2.LINE_AA)
    for x in range(int(np.ceil(x0 / 20)) * 20, int(x1), 20): cv2.line(I, P(x, z0), P(x, z1), (255, 255, 255) if x == 0 else (190, 190, 190), 1); cv2.putText(I, str(x), (P(x, z0)[0] + 2, 12), 0, .45, (0, 0, 0), 1, cv2.LINE_AA)
    for z in range(int(np.ceil(z0 / 20)) * 20, int(z1), 20): cv2.line(I, P(x0, z), P(x1, z), (255, 255, 255) if z == 0 else (190, 190, 190), 1); cv2.putText(I, str(z), (2, P(x0, z)[1] - 2), 0, .45, (0, 0, 0), 1, cv2.LINE_AA)
    cv2.putText(I, id, (40, 40), 0, 1.0, (0, 0, 0), 2, cv2.LINE_AA); return I
A = [one(q) for q in sys.argv[2:]]; w = max(a.shape[1] for a in A); h = max(a.shape[0] for a in A); c = 2; O = np.zeros((h * -(-len(A) // c), w * min(c, len(A)), 3), 'u1')
for i, a in enumerate(A): O[(i // c) * h:(i // c) * h + a.shape[0], (i % c) * w:(i % c) * w + a.shape[1]] = a
cv2.imwrite(sys.argv[1], O); print(O.shape)
