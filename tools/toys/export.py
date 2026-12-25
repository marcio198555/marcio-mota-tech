"""Toys for the game: python3 tools/toys/export.py [name ...] [--kit folder] [--verts 15000] [--new = only what is missing]
Writes game/assets/toys/<name>.bin (gzip: mesh, paints, baked light, shadow on the ground) and game/assets/toys/toys.json (bones, bounds, colours).
Needs gcc, numpy and `npm ci` in this folder. --kit takes the toys (t_*.py, toykit.py) from another folder, e.g. where they are being sculpted.
The game (game/src/toy-data.ts) unpacks what write() packs; the lamps below are those of studio.py and of game/src/toy3d.ts."""
import ctypes, glob, gzip, importlib, json, os, subprocess, sys, tempfile, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); A = [a for a in sys.argv[1:] if a != '--new']
def opt(n, d):
    if n in A: i = A.index(n); v = A[i + 1]; del A[i:i + 2]; return type(d)(v)
    return d
KIT, VERTS, OUT = opt('--kit', HERE), opt('--verts', 15000), opt('--out', os.path.join(HERE, '../../game/assets/toys'))
def build(src, lib, folder):                          # C code, built again when it is newer than its library
    s, l = os.path.join(folder, src), os.path.join(folder, lib)
    if not os.path.exists(l) or os.path.getmtime(l) < max(os.path.getmtime(s), os.path.getmtime(os.path.join(folder, 'sdf.c'))): subprocess.check_call(['gcc', '-O3', '-march=native', '-ffast-math', '-fopenmp', '-shared', '-fPIC', s, '-o', l, '-lm'])
    return l
build('sdf.c', 'libsdf.so', KIT); sys.path.insert(0, KIT)
import toykit as K
B = ctypes.CDLL(build('bake.c', 'libbake.so', HERE)); PT, F = ctypes.c_void_p, ctypes.c_float; p = lambda a: None if a is None else a.ctypes.data_as(PT); f4 = lambda a: np.ascontiguousarray(a, 'f4')
LUMP = np.dtype([('st', 'i4'), ('en', 'i4'), ('pst', 'i4'), ('pen', 'i4'), ('c', 'f4', 3), ('b', 'f4', 4)]); PAINT = np.dtype([('st', 'i4'), ('en', 'i4'), ('c', 'f4', 3), ('sf', 'f4')])
MOVING = ('mouth', 'smile')                           # they come and go: they throw no shadow
# The lamps of the studio in the toy's axes: middle, side, what it is turned to, light (watts / pi x brightness of its colour)
LAMPS = [((-3.2, 4.0, 4.2), 3.2, (0, -.1, 0), 122.4), ((4.6, 1.6, 2.6), 3.5, (0, -.2, 0), 15.6), ((2.6, 3.2, -3.6), 2.2, (0, 0, 0), 105.0)]
TURNS = 12                                            # the light of the first and the last lamp is baked for so many turns of the toy
YAWS, GN, GS = 16, 56, 3.2                            # shadow on the ground: turns, points per side, half its side
REACH = .1                                            # paints: distances from their border are kept up to here
def fields(toy, balls, take):
    """Lumps in the flat form the C code takes; balls = a ball around each lump."""
    ops, P, L, Q, off, n = [], [], [], [], 0, 0
    def put(o, q):
        nonlocal off, n
        o = o.copy(); o['off'] += off; off += len(q); ops.append(o); P.append(q); s = n; n += len(o); return s, n
    for l, b in zip(toy.lumps, balls):
        if not take(l): continue
        s, e = put(l['ops'], l['P']); a = len(Q)
        for c, o, q, sf in l['paint']: x, y = put(o, q); Q.append((x, y, K.lin(c), sf))
        L.append((s, e, a, len(Q), K.lin(l['color']), b))
    return np.concatenate(ops), np.array(L, LUMP), np.array(Q or [(0, 0, (0, 0, 0), 0)], PAINT), f4(np.concatenate(P))
def parts(toy, h):
    """The mesh of every lump, with the number of the lump on every vertex, and a ball around each."""
    all_, out, balls, base = toy.lumps, [], [], 0
    for i, l in enumerate(all_): toy.lumps = [l]; r = toy.mesh(h=h); r['lump'] = np.full(len(r['v']), i, 'i4'); r['t'] = r['t'] + base; base += len(r['v']); out.append(r); c = (r['v'].min(0) + r['v'].max(0)) / 2; balls.append((*c, np.linalg.norm(r['v'] - c, axis=1).max() + .02))
    toy.lumps = all_; m = {k: np.concatenate([r[k] for r in out]) for k in ('v', 'n', 't', 'b', 'm', 'lump')}; m.update({k: out[0][k] for k in ('bones', 'pivots', 'up')}); return m, balls
def visible(toy, m, balls):
    """Drops the triangles that lie inside other lumps for good; more is kept where two bones meet, because they move."""
    o, L, _, P = fields(toy, balls, lambda l: True); bone = np.array([-1 if (not l['solid'] and l['mat'] != 'gloss') or l['bone'] in MOVING else m['bones'].index(l['bone']) for l in toy.lumps], 'i4'); d = np.empty((len(m['v']), 3), 'f4')
    B.depth(p(o), p(L), p(bone), len(L), p(P), p(f4(m['v'])), p(f4(m['n'])), p(m['lump']), len(m['v']), p(d)); m['seam'] = d[:, 2]; hid = (d[:, 0] < -.012) | (d[:, 1] < -.09); t = m['t'][~hid[m['t']].all(1)]
    keep = np.unique(t); to = np.zeros(len(m['v']), 'i4'); to[keep] = range(len(keep)); return {k: (to[t] if k == 't' else m[k][keep] if k in ('v', 'n', 'b', 'm', 'lump', 'seam') else m[k]) for k in m}
def paints(toy, m):
    """Colours of a lump: its clay, then the paints on it. Every vertex carries how far it is inside each paint, so that the border is drawn sharp at any size."""
    rows, where, d = [], [], np.zeros((len(m['v']), 4), 'f4'); hx = lambda c: K.PAL.get(c, c).upper()
    for i, l in enumerate(toy.lumps):
        q = l['paint'][:4]; row = [hx(l['color'])] + [[hx(c), round(float(max(sf, .006)), 4)] for c, _, _, sf in q]; where.append(rows.index(row) if row in rows else len(rows)); rows += [row] if row not in rows else []; k = m['lump'] == i
        for j, (c, ops, P, sf) in enumerate(q): d[k, j] = -K.ev(ops, P, m['v'][k])
        if len(q) < 4: d[k, 3] = m['seam'][k]           # the last place: how far the next lump is, for the thin shadow where two touch
        if len(l['paint']) > 4: print(f'  {toy.name}: only 4 of the {len(l["paint"])} paints of a lump are kept')
    if len(rows) > 32: raise ValueError(f'{toy.name}: more than 32 different colours of lumps')
    return rows, np.array(where)[m['lump']], np.clip(d, -REACH, REACH)
def simplify(v, t, att, verts):
    with tempfile.TemporaryDirectory() as d:
        a, b = d + '/a', d + '/b'
        with open(a, 'wb') as f: f.write(np.array([len(v), len(t), att.shape[1]], 'i4').tobytes() + f4(v).tobytes() + f4(att).tobytes() + t.astype('u4').tobytes())
        subprocess.check_call(['node', HERE + '/simplify.mjs', a, b, str(verts)]); r = open(b, 'rb').read()
    nv, nt = np.frombuffer(r, 'i4', 2); return np.frombuffer(r, 'u4', nv, 12), np.frombuffer(r, 'u4', nt * 3, 12 + 4 * nv).reshape(-1, 3), np.frombuffer(r, 'f4', 1, 8)[0]
def lamp(i, n):
    """Lamp i seen from the toy at n turns: middles, half sides."""
    q, s, aim, _ = LAMPS[i]; z = np.array(q) - np.array(aim); z /= np.linalg.norm(z); x = np.cross((0, 1, 0), z); x /= np.linalg.norm(x); y = np.cross(z, x); R = [K.rotm((0, 360 * k / n, 0)) for k in range(n)]; return [f4([a @ r for r in R]) for a in (np.array(q), x * s / 2, y * s / 2)]
def turns(v, n, i, k, side=5): q, x, y = lamp(i, k); o = np.empty((len(v), k), 'f4'); B.turns(p(v), p(n), len(v), p(q), p(x), p(y), k, side, p(o)); return o
def transfer(v, n, dirs, ground=-1, floor=None, hits=False):
    T, C = np.empty((len(v), 9), 'f4'), np.empty((len(v), 3), 'f4'); H, W = (np.empty((len(v), dirs), 'i4'), np.empty((len(v), dirs), 'f4')) if hits else (None, None); B.transfer(p(v), p(n), len(v), dirs, F(2.6), F(ground), p(floor), GN, F(GS), p(T), p(C), p(H), p(W)); return T, C, H, W
def sink(c, s): return np.where(c > s, c, np.where(c < -s, 0, (c + s) ** 2 / (4 * s)))
def bounce(v, n, T, C, V, H, W, dirs):
    """Light from clay to clay: how bright is what the blocked directions meet? From the lamps for every turn (kept as 5 waves), and from the room."""
    E = np.zeros((len(v), TURNS + 1), 'f4')
    for i, (_, s, aim, w) in enumerate(LAMPS):
        q = lamp(i, TURNS)[0]
        for k in range(TURNS): d = q[k] - v; r2 = (d * d).sum(1); E[:, k] += w * sink((n * d).sum(1) / np.sqrt(r2), .22) / r2 / np.pi * (V[i][:, k] if i in V else T[:, 0] / .282095)
    E[:, TURNS] = np.clip(T[:, 0] / .282095 * .85 + T[:, 1] * .5, 0, None)      # the room: a little more light from above
    k = E.shape[1]; H1 = np.empty_like(E); B.gather(len(v), dirs, p(H), p(W), p(E), k, p(H1)); E2 = f4(E + (C @ [.6, .3, .1])[:, None] * H1); B.gather(len(v), dirs, p(H), p(W), p(E2), k, p(H1)); a = 2 * np.pi * np.arange(TURNS) / TURNS; h = H1[:, :TURNS]
    return np.stack([h.mean(1), 2 * (h * np.cos(a)).mean(1), 2 * (h * np.sin(a)).mean(1), 2 * (h * np.cos(2 * a)).mean(1), 2 * (h * np.sin(2 * a)).mean(1), H1[:, TURNS]], 1)
def pack8(a): return np.clip(np.round(a), 0, 255).astype('u1')
def octa(n):
    n = n / np.abs(n).sum(1, keepdims=True); a = n[:, :2].copy(); k = n[:, 2] < 0; s = np.where(a >= 0, 1, -1); a[k] = ((1 - np.abs(a[:, ::-1])) * s)[k]; return a
def planes(a, bits=8):
    """Differences to the vertex before, zigzag, low and high bytes apart: small numbers that gzip well."""
    out = []
    for col in np.atleast_2d(a.T):
        d = np.diff(col.astype('i4'), prepend=0); d = (d + (1 << bits - 1)) % (1 << bits) - (1 << bits - 1); z = np.where(d < 0, -2 * d - 1, 2 * d).astype('u4'); out.append((z & 255).astype('u1'))
        if bits > 8: out.append((z >> 8).astype('u1'))
    return np.concatenate(out).tobytes()
def codes(t):
    """Indices as distance from the highest one so far (0 = a new vertex)."""
    out, top = np.empty(t.size, 'u4'), 0
    for i, x in enumerate(t.ravel()): out[i] = top - x; top += x == top
    return np.concatenate([(out & 255).astype('u1'), (out >> 8).astype('u1')]).tobytes()
def signed(a): return np.round(np.clip(a, -1, 1) * 127).astype('i4') + 128
def export(name, toy, h=.012):
    t0 = time.time(); full, balls = parts(toy, h); m = visible(toy, full, balls); solid = lambda l: l['solid'] and l['bone'] not in MOVING; eye = lambda l: l['bone'].startswith('eye') and l['mat'] == 'gloss'
    open_, closed = fields(toy, balls, solid), fields(toy, balls, lambda l: solid(l) or eye(l)); look = lambda f: B.prepare(p(f[0]), p(f[1]), len(f[1]), p(f[2]), p(f[3]))
    look(closed); v, n = f4(m['v']), f4(m['n']); ao = transfer(v, n, 24)[0][:, 0] / .282095; fine = np.array([np.clip(.55 / b[3], 1, 3) for b in balls])[m['lump']][:, None]; rows, row, dist = paints(toy, m); shiny = np.isin(m['m'], (1, 3))[:, None]
    att = np.hstack([n * np.where(shiny, .03, .018), dist * .5, ao[:, None] * .045, turns(v, n, 0, 1, 4) * .02]); order, t, err = simplify(v * fine, m['t'], att, VERTS)   # small parts count more, and normals on shiny ones: they mirror the room
    if err > .0034: order, t, err = simplify(v * fine, m['t'], att, int(VERTS * min(1.5, err / .0034)))   # toys with many parts get more
    v, n, b, mt, lump, row, dist = f4(v[order]), f4(n[order]), m['b'][order], m['m'][order], m['lump'][order], row[order], dist[order]; t1 = time.time()
    # the floor: what the toy hides of the lamps and of the room
    g = np.linspace(-GS, GS, GN); X, Z = np.meshgrid(g, g); fv = f4(np.stack([X.ravel(), np.full(X.size, -1.0), Z.ravel()], 1)); fn = f4(np.tile([[0, 1, 0]], (len(fv), 1))); vol = np.empty((YAWS, GN, GN, 4), 'f4'); ft, fc, _, _ = transfer(fv, fn, 128, -9); vol[..., 3] = (ft[:, 0] / .282095).reshape(GN, GN); glow = fc.sum(0) / np.maximum(1 - ft[:, 0] / .282095, 0).sum()
    for i in range(3): vol[..., i] = turns(fv, fn, i, YAWS, 4).T.reshape(YAWS, GN, GN)
    floor = f4(.35 + .65 * (vol[0, ..., 3] * .5 + vol[..., :3].mean((0, 3)) * .5)); D = 192; T, C, H, W = transfer(v, n, D, -1, floor, True); V = {i: turns(v, n, i, TURNS) for i in (0, 2)}
    # what lies under an eye sees the light as if the eye were not there: the eye closes now and then
    low = np.zeros(len(v), bool)
    for i, l in enumerate(toy.lumps):
        if eye(l): low |= (lump != i) & (K.ev(l['ops'], l['P'], v) < -.014) & (mt == 0)
    if low.any(): look(open_); a, q = f4(v[low]), f4(n[low]); T[low], C[low] = transfer(a, q, D, -1, floor)[:2]; [V[i].__setitem__(low, turns(a, q, i, TURNS)) for i in V]
    Hb = bounce(v, n, T, C, V, H, W, D); thin = np.empty(len(v), 'f4'); B.thick(p(v), p(n), len(v), p(thin)); thin = np.clip(np.round((1 - thin / .3) * 7), 0, 7).astype('i4')
    lo, hi = v.min(0), v.max(0); size = float((hi - lo).max()); band = [float(np.abs(T[:, a:b]).max()) for a, b in ((0, 1), (1, 4), (4, 9))]; hb = [float(np.abs(Hb[:, 0]).max()), float(np.abs(Hb[:, 1:5]).max()), float(Hb[:, 5].max())]
    body = [codes(t), planes(np.round((v - lo) / size * 16383).astype('i4'), 16), planes(np.round(octa(n) * 2047).astype('i4') + 2048, 16), planes(pack8(127.5 + dist / REACH * 127.5)), planes(pack8(np.sqrt(np.clip(C, 0, 1)) * 255)), planes(np.stack([b + 32 * mt, row + 32 * thin], 1)),
        planes(signed(np.hstack([T[:, :1] / band[0], T[:, 1:4] / band[1], T[:, 4:] / band[2], Hb[:, :1] / hb[0], Hb[:, 1:5] / hb[1], Hb[:, 5:] / hb[2]]))), planes(pack8(np.hstack([V[0], V[2]]) * 255)), planes(pack8(vol.reshape(-1, 4) * 255))]
    data = gzip.compress(b''.join(body), 9, mtime=0); open(f'{OUT}/{name}.bin', 'wb').write(data); r = lambda a, k=4: [round(float(x), k) for x in a]
    print(f'{name:10} {len(full["v"]) // 1000}k -> {len(v)} vertices, {len(t)} triangles, error {err:.4f}, {len(data) // 1024} KB ({" ".join(str(len(gzip.compress(x)) // 1024) for x in body)}), {t1 - t0:.0f} + {time.time() - t1:.0f} s', flush=True)
    return dict(v=len(v), t=len(t), lo=r(lo, 5), size=round(size, 5), hi=r(hi), band=r(band + hb, 5), ground=[YAWS, GN, GS], glow=r(glow), paint=rows, boxes=[r(np.hstack([v[b == i].min(0), v[b == i].max(0)]), 3) if (b == i).any() else [] for i in range(len(m['bones']))], bones=m['bones'], up=m['up'], pivots=[r(q) for q in m['pivots']])
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); T = {}
    for f in sorted(glob.glob(KIT + '/t_*.py')): T.update(importlib.import_module(os.path.basename(f)[:-3]).TOYS)
    J = OUT + '/toys.json'; info = json.load(open(J)) if os.path.exists(J) else {}
    for n in A or list(T):
        if '--new' in sys.argv and n in info and os.path.exists(f'{OUT}/{n}.bin'): continue
        info[n] = export(n, T[n]()); json.dump({k: info[k] for k in sorted(info)}, open(J, 'w'), separators=(',', ':'))
