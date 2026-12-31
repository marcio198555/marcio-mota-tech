"""The toys with fewer triangles, for drivers further away (5.0): python3 tools/toys/few.py [toy ...]   ->  game/assets/toys/few/<toy>.bin
Only new lists of triangles over the points of the toy itself (assets/toys/<toy>.bin): in the middle (5200) and far away (1300)."""
import sys, os, json, gzip, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../lands')
from land import simplify
D = HERE + '/../../game/assets/toys'; T = json.load(open(D + '/toys.json')); os.makedirs(D + '/few', exist_ok=True)
lin = lambda h: np.array([((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)])
def read(key):
    I = T[key]; raw = np.frombuffer(gzip.decompress(open(f'{D}/{key}.bin', 'rb').read()), 'u1'); n, m = I['v'], I['t'] * 3; code = raw[:m].astype('i4') | raw[m:2 * m].astype('i4') << 8; idx = np.empty(m, 'i4'); top = 0
    for i, c in enumerate(code): idx[i] = top - c; top += c == 0
    at = 2 * m; out = []
    def col(wide):
        nonlocal at
        z = raw[at:at + n].astype('i8') | (raw[at + n:at + 2 * n].astype('i8') << 8 if wide else 0); at += 2 * n if wide else n; return np.cumsum(np.where(z & 1, -((z + 1) >> 1), z >> 1)) & (0xffff if wide else 0xff)
    p = np.stack([col(True) for _ in range(3)], 1) * 4 / 65532 * I['size'] + np.array(I['lo']); e = np.stack([(col(True) - 2048) / 2047 for _ in range(2)], 1); z = 1 - np.abs(e).sum(1); s = np.where(e >= 0, 1., -1.); xy = np.where(z[:, None] < 0, (1 - np.abs(e[:, ::-1])) * s, e); nn = np.column_stack([xy, z]); nn /= np.linalg.norm(nn, axis=1, keepdims=True)
    paint = np.stack([col(False) for _ in range(4)], 1) / 255; [col(False) for _ in range(3)]; part, row = col(False), col(False) & 31; return I, p, nn, paint, part.astype(int), row.astype(int), idx.reshape(-1, 3)
def codes(t):                                            # as in the toys: how far back, new points come one after another
    c = np.empty(t.size, 'i4'); top = 0
    for i, x in enumerate(t.ravel()): c[i] = x
    return c
if __name__ == '__main__':
    tot = 0
    for key in sys.argv[1:] or T:
        I, p, n, paint, part, row, t = read(key); col = np.array([lin(r[0] if isinstance(r[0], str) else r[0][0]) for r in I['paint']]); hot = np.zeros((len(p), 20)); hot[np.arange(len(p)), part & 31] = .5; att = np.hstack([n * .05, np.sqrt(col[row]) * .5, paint * .22, hot[:, :16]]); out = []
        for want in (5200, 1300):
            o, q, err = simplify(p, t.astype('u4'), att, want); out.append(o[q].astype('u2')); print(f'  {key}: {len(t)} -> {len(q)} (away {err:.4f})', end='')
        b = np.array([len(x) for x in out], '<u4').tobytes() + b''.join(x.tobytes() for x in out); z = gzip.compress(b, 9, mtime=0); open(f'{D}/few/{key}.bin', 'wb').write(z); tot += len(z); print(f'  {len(z) >> 10} KB', flush=True)
    print(f'{tot >> 10} KB')
