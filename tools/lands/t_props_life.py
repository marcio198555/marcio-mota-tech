"""What lives beside the race roads (5.0): toys that watch and cheer, flags in the wind, a train, a plane with a banner, a carousel, small birds.
See carkit.py for the kit, circuit.py for how they move (`move`, Course.ride)."""
import functools, folk
from carkit import *
S = (1, -1); UP, FRONT, BACK = (0, 1, 0), (0, 0, 1), (0, 0, -1)
UPARM = dict(teddy=128, panda=122, crab=26, snowman=62, strawberry=95, cactus=24, ghost=70, robot=150, santa=120, heart=84, owl=64, penguin=78, bee=60)
FANS = tuple(UPARM)
@functools.lru_cache(None)
def everybody(): return folk.everybody()
def fan(name):
    """A toy of the game that cheers: arms up, mouth open."""
    toy = everybody()[name](); r = toy.mesh(h=.030); a = UPARM.get(name, 0); L_, R_ = ('wingL', 'wingR') if 'wingL' in r['bones'] and 'armL' not in r['bones'] else ('armL', 'armR'); v, n = pose(r, face(sing=.75, more={L_: (0, 0, a), R_: (0, 0, -a)})); return dict(v=v, n=n, c=r['c'], t=r['t'], m=r['m'])
def cloth(t, x0, x1, top, low, nx, ny, c, z=.004, edge=None):
    """A piece of cloth in the xy plane, fine enough to wave; top(x), low(x): its borders; edge: colour of the rows at the rims."""
    X = np.linspace(x0, x1, nx); Y = np.linspace(0, 1, ny); V = np.array([[(x, top(x) * (1 - y) + low(x) * y, 0) for x in X] for y in Y]); q = quads(ny, nx); row = q.min(1) // nx
    for side in S:
        n = np.tile((0., 0, side), (nx * ny, 1)); v = V.reshape(-1, 3) + (0, 0, side * z)
        for k, col in ((np.isin(row, (0, ny - 2)), edge or c), (~np.isin(row, (0, ny - 2)), c)):
            if k.any(): t.add((v, n, oriented(v, n, q[k])), c=col, m=DULL)
def patch(t, rings, p, size, c, e=.07, lift=.02, turn=0):
    """A flat sign on both sides of a cloth, its triangles small enough to follow the waves."""
    a = math.radians(turn); q = np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]])
    for side in S: v2, tr = m_flat([np.asarray(r, float) @ q.T * size * (side if False else 1) for r in rings]); v = np.column_stack([v2[:, 0] * side, v2[:, 1], 0 * v2[:, 0]]); v, tr = finer(v, tr, e); v = v + (p[0], p[1], side * lift); n = np.tile((0., 0, side), (len(v), 1)); t.add((v, n, oriented(v, n, tr)), c=c, m=DULL)
def flag(c='#EE3E42', d='white', h=2.2):
    """A tall banner on a bent pole; the cloth begins at x = 0 (move='flag')."""
    t = Racer('flag'); t.tube([(0, -1, 0), (0, h - .5, 0), (.10, h - .12, 0), (.36, h, 0), (.62, h - .10, 0)], (.035, .028, .022, .016, .010), 'white', PAINT, 6, 4); top = lambda x: h - .16 + .10 * math.sin(x * 2.6); cloth(t, .03, .66, top, lambda x: h - .16 - (h - .1) * .92 + .10 * x, 6, 9, c, edge=d); patch(t, [np.array(ARROW)], (.35, h - .92), .46, d, e=.20, lift=.03); [patch(t, [[(-.18, -.045), (.18, -.045), (.18, .045), (-.18, .045)]], (.34, h - 1.42 - .17 * i), 1, d, e=.20, lift=.03) for i in range(2)]; return t
def pennant(c='#EE3E42'):
    """A small flag with two tails on a straight pole."""
    t = Racer('pennant'); t.rod((0, -1, 0), (0, 1.02, 0), .030, c='white', m=PAINT, n=6); t.ball((0, 1.04, 0), .055, GOLD, CHROME, n=6); cloth(t, .02, .92, lambda x: .96 - .12 * x, lambda x: .30 + .12 * x, 7, 3, c); patch(t, [np.array(ARROW)], (.36, .63), .36, 'white', e=.20, lift=.03, turn=-90); return t
def wheelstand(c='#EE3E42'):
    """What carries the big wheel; its axle is at y = .30."""
    t = Racer('wheelstand'); [t.rod((q * .55, -1, z * .28), (0, .30, z * .20), .040, c='white', m=PAINT, n=8) for q in S for z in S]; [t.rod((-.36, -.55, z * .255), (.36, -.55, z * .255), .022, c='white', m=PAINT, n=6) for z in S]; t.rod((0, .30, -.24), (0, .30, .24), .075, c=c, m=PAINT); [t.emblem(None, (0, .30, z * .243), (0, 0, z), .10, c='white') for z in S]; t.box((0, -.96, 0), (.75, .04, .42), .02, None, '#C98B52', DULL); t.box((0, -.86, .38), (.16, .10, .05), .02, None, c, PAINT); return t
def bigwheel(c='#EE3E42', lamps=('#FFF3C4', '#FFC928'), glow=None):
    """The wheel itself, round its axle, radius 1 (move='wheel')."""
    t = Racer('bigwheel')
    for z in S:
        t.ring((0, 0, z * .13), 1.0, .022, FRONT, glow[z < 0] if glow else 'white', LAMP if glow else PAINT, 40, 5); t.ring((0, 0, z * .13), .55, .014, FRONT, '#FFC928', LAMP if glow else PAINT, 24, 4)
        for i, a in enumerate(np.arange(12) * math.tau / 12): t.rod((0, 0, z * .13), (math.cos(a), math.sin(a), z * .13), .011, c='white' if i % 2 else c, m=LAMP if glow and i % 2 else PAINT, n=4); t.ball((math.cos(a + .26), math.sin(a + .26), z * .16), .030, lamps[i % 2], LAMP, n=5)
    [t.rod((math.cos(a), math.sin(a), -.14), (math.cos(a), math.sin(a), .14), .014, c='white', m=PAINT, n=4) for a in np.arange(12) * math.tau / 12]; t.rev([(-.18, .001), (-.18, .16), (.18, .16), (.18, .001)], (0, 0, 0), FRONT, c, PAINT, 16); [t.sign(None, [star_(8, .15, .62)], (0, 0, z * .185), (0, 0, z), 1, c='#FFC928') for z in S]; return t
def gondola(c='#EE3E42', k=0):
    """A cabin of the big wheel, hanging from (0, 1, 0), somebody in it."""
    t = Racer('gondola'); [t.rod((q * .50, -.30, 0), (0, 1.0, 0), .035, c='white', m=PAINT, n=5) for q in S]; t.rev([(-1.0, .001), (-.98, .34), (-.80, .60), (-.36, .66), (-.30, .70), (-.24, .66), (-.30, .56), (-.70, .50), (-.72, .001)], (0, 0, 0), UP, c, PAINT, 14); t.rev([(-.62, .672), (-.50, .672)], (0, 0, 0), UP, 'white', PAINT, 14); t.rev([(.42, .80), (.50, .80), (.80, .20), (.92, .0001)], (0, 0, 0), UP, 'white', PAINT, 14); t.rev([(.40, .001), (.42, .79)], (0, 0, 0), UP, c, PAINT, 14)
    for q, h in ((-.26, '#FF8629'), (.26, '#79CCFF')) if k % 2 else ((-.24, '#62C746'), (.27, '#FF9DC2')): t.ball((q, -.02, .04), (.24, .25, .22), h, DULL, n=8); [t.ball((q + s * .085, .02, .245), (.035, .05, .02), '#141828', DULL, n=5) for s in S]; [t.ball((q + s * .15, .20, .02), .075, h, DULL, n=5) for s in S]
    return t
def plane(c='#EE3E42', d='white'):
    """A small aeroplane of old times, nose forward; the propeller is a thing of its own."""
    t = Racer('plane'); t.rev([(-1.25, .001), (-1.20, .06), (-.6, .17), (0, .29), (.45, .33), (.80, .32), (.98, .22), (1.02, .0001)], (0, 0, 0), FRONT, c, PAINT, 16); t.rev([(.62, .336), (.72, .334)], (0, 0, 0), FRONT, d, PAINT, 16)
    for y, x in ((-.16, 1.30), (.46, 1.42)): t.box((0, y, .30), (x, .035, .27), .03, None, d if y > 0 else c, PAINT); [t.box((q * (x - .16), y, .30), (.05, .038, .272), .004, None, c if y > 0 else d, PAINT) for q in S]; [t.sign(None, [np.array(ARROW)], (q * .72, y + .038, .30), UP, .40, up=(0, 0, 1), c=c if y > 0 else d) for q in S]
    [t.rod((q * .92, -.14, .30 + z * .16), (q * .98, .44, .30 + z * .16), .022, c='white', m=PAINT, n=5) for q in S for z in S]; [t.rod((q * .16, .24, .30 + z * .14), (q * .20, .44, .30 + z * .14), .020, c='white', m=PAINT, n=5) for q in S for z in S]; t.box((0, .06, -1.05), (.46, .025, .17), .02, None, d, PAINT); t.side(0, [(-1.26, .02), (-.84, .10), (-.98, .46), (-1.20, .50)], .025, .01, d, PAINT)
    t.ball((0, .40, -.14), (.17, .18, .17), '#FF8629', DULL, n=9); [t.ball((q * .06, .43, .01), (.035, .045, .02), '#141828', DULL, n=5) for q in S]; [t.rev([(-.07, .001), (-.07, .13), (.07, .13), (.07, .001)], (q * .34, -.62, .52), (1, 0, 0), '#2B2F4A', DULL, 10) for q in S]; [t.rod((q * .16, -.22, .50), (q * .34, -.60, .52), .022, c=SILVER, m=CHROME, n=5) for q in S]; return t
def propeller():
    """In front of the plane, turning round z (move='propeller')."""
    t = Racer('propeller'); [t.box((0, q * .34, 0), (.055, .32, .014), .012, (0, q * 24, 0), '#C98B52', PAINT) for q in S]; t.rev([(-.06, .001), (-.06, .08), (.03, .07), (.12, .0001)], (0, 0, 0), FRONT, SILVER, CHROME, 10); return t
def banner(text='FLETCH', c='white', ink='#1E2F78', edge='#EE3E42'):
    """Behind the plane: cloth from x = 0 backwards (move='flag'), to be read from both sides."""
    t = Racer('banner'); [t.rod((-1.05, 0, 0), (.02, q * .42, 0), .008, c='#5C6788', m=DULL, n=3) for q in S]; t.rod((.02, -.46, 0), (.02, .46, 0), .022, c='#5C6788', m=PAINT, n=5); cloth(t, .02, 3.5, lambda x: .42, lambda x: -.42, 26, 6, c, edge=edge)
    G, w = letters(text, 900, steps=1, gap=.03)[:2]; w = max(float(np.vstack(r)[:, 0].max()) for r in G) - min(float(np.vstack(r)[:, 0].min()) for r in G); m = (max(float(np.vstack(r)[:, 0].max()) for r in G) + min(float(np.vstack(r)[:, 0].min()) for r in G)) / 2
    for r in G: patch(t, [np.asarray(q, float) - (m, 0) for q in r], (1.80, 0), .62, ink, e=.24, lift=.035)
    return t
def carbox(t, c, d, z0, z1, y0, y1, w, win=True):
    t.box((0, (y0 + y1) / 2, (z0 + z1) / 2), (w, (y1 - y0) / 2, (z1 - z0) / 2), .04, None, c, PAINT); t.box((0, y0 + .10, (z0 + z1) / 2), (w + .012, .035, (z1 - z0) / 2 + .012), .01, None, d, PAINT)
def wheels(t, zs, r=.20, w=.36, c='#2B2F4A', hub=GOLD):
    for z in zs:
        for q in S: t.rev([(-.05, .001), (-.05, r), (.05, r), (.05, .001)], (q * w, -1 + r, z), (1, 0, 0), c, DULL, 12); t.rev([(.05, r * .62), (.062, r * .5), (.062, .001)], (q * w, -1 + r, z), (q, 0, 0), hub, PAINT, 10)
def loco(c='#D8402F', d='#2B3F8C', brass=GOLD, dark='#2B2F4A'):
    """A locomotive of the old west, 2.6 long, its chimney at z = .68."""
    t = Racer('loco'); t.box((0, -.60, -.02), (.33, .07, 1.12), .02, None, dark, DULL); wheels(t, (-.66, -.12, .42), .27, .36, c, brass); wheels(t, (.90,), .15, .33, c, brass); [t.box((q * .435, -.73, -.12), (.018, .03, .62), .008, None, SILVER, CHROME) for q in S]
    t.rev([(-.42, .37), (.92, .37), (.98, .33), (1.0, .0001)], (0, -.14, 0), FRONT, d, PAINT, 20); [t.rev([(z - .025, .380), (z + .025, .380)], (0, -.14, 0), FRONT, brass, CHROME, 20) for z in (-.20, .22, .64, .90)]; t.rev([(0, .30), (.03, .28), (.05, .0001)], (0, -.14, .985), FRONT, c, PAINT, 16); t.emblem(None, (0, -.14, 1.04), FRONT, .34, c=brass, lift=.004)
    t.rev([(.16, .11), (.50, .11), (.66, .21), (.82, .23), (.90, .17), (.90, .10), (.70, .001)], (0, 0, .68), UP, dark, PAINT, 14); t.rev([(.80, .235), (.85, .225)], (0, 0, .68), UP, brass, CHROME, 14); [(t.rev([(.16, .14), (.32, .14), (.40, .10), (.44, .0001)], (0, 0, z), UP, k, m, 12)) for z, k, m in ((.24, brass, CHROME), (-.14, c, PAINT))]
    t.box((0, .02, -.74), (.43, .50, .36), .03, None, c, PAINT); t.box((0, .60, -.76), (.54, .05, .50), .04, None, dark, PAINT); t.box((0, .70, -.76), (.34, .06, .40), .04, None, dark, PAINT); [t.box((q * .435, .20, -.72), (.008, .18, .20), .006, None, '#FFE9A8', LAMP) for q in S]; [t.box((q * .22, .24, -.375), (.12, .15, .008), .006, None, '#FFE9A8', LAMP) for q in S]; [t.box((q * .436, -.24, -.74), (.010, .10, .28), .006, None, brass, PAINT) for q in S]
    t.lamp((0, .34, .94), .12, FRONT, '#FFF3C4', .5, chrome=brass); t.box((0, .24, .90), (.05, .08, .06), .01, None, dark, PAINT)
    for i in range(7): x = (i - 3) * .115; t.rod((x, -.62, 1.08), (x * 1.05, -.96, 1.36 - abs(i - 3) * .075), .022, c=c, m=PAINT, n=5)
    t.tube([(-.36, -.97, 1.13), (0, -.97, 1.38), (.36, -.97, 1.13)], .026, c, PAINT, 5); t.box((0, -.62, 1.06), (.38, .05, .05), .015, None, brass, PAINT); return t
def wagon(kind='sit', c='#2F9A8C', d='#FFF3D9', dark='#2B2F4A', load=(GOLD, '#FFE27A', '#FFB400')):
    """Behind the locomotive, 2 long. kind: sit (people), open (a load), end (the last one, with a lantern)."""
    t = Racer('wagon'); t.box((0, -.60, 0), (.33, .06, 1.0), .02, None, dark, DULL); wheels(t, (-.62, .62), .19, .35, dark, GOLD); [t.rod((0, -.58, q * .98), (0, -.58, q * 1.20), .035, c=dark, m=DULL, n=5) for q in S]; r = np.random.RandomState(3)
    if kind == 'open':
        t.box((0, -.32, 0), (.42, .24, .92), .03, None, c, PAINT); [t.box((q * .43, -.32, z), (.012, .24, .035), .006, None, d, PAINT) for q in S for z in (-.80, -.40, 0, .40, .80)]; t.box((0, -.08, 0), (.44, .03, .94), .02, None, d, PAINT); t.box((0, -.09, 0), (.37, .035, .87), .01, None, dark, DULL)
        for i in range(26): a = r.uniform(0, 6.28); u = math.sqrt(r.uniform()); x, z = .30 * u * math.cos(a), .78 * u * math.sin(a); t.ball((x, -.02 + .24 * (1 - u * u) + r.uniform(0, .04), z), r.uniform(.10, .15), load[i % len(load)], CHROME if load[0] == GOLD else PAINT, n=6)
        return t
    t.box((0, -.10, 0), (.42, .44, .92 if kind == 'sit' else .74), .04, None, c, PAINT); L_ = .92 if kind == 'sit' else .74; t.box((0, -.40, 0), (.432, .05, L_ + .012), .01, None, d, PAINT); t.box((0, .40, 0), (.50, .05, 1.0), .04, None, d, PAINT); t.box((0, .48, 0), (.34, .06, .92), .045, None, dark if kind != 'sit' else c, PAINT); n = 4 if kind == 'sit' else 2
    for i in range(n):
        z = (i - (n - 1) / 2) * .42; [t.box((q * .425, .08, z), (.008, .17, .15), .006, None, '#FFE9A8', LAMP) for q in S]
    if kind == 'end': [t.box((0, -.52, q * .92), (.40, .04, .14), .01, None, dark, DULL) for q in S]; [t.rod((x * .36, -.5, q * 1.02), (x * .36, .38, q * 1.0), .018, c=d, m=PAINT, n=5) for x in S for q in S]; t.box((0, .64, 0), (.26, .14, .30), .03, None, c, PAINT); t.box((0, .80, 0), (.32, .035, .36), .03, None, d, PAINT); t.ball((0, .30, -1.0), .06, '#FF4A3C', LAMP, n=6)
    return t
def carouselfoot(c='#F0509A', d='white'):
    """The floor of a carousel (radius 1.45) and the column in its middle."""
    t = Racer('carouselfoot'); t.rev([(-1.0, 1.62), (-.94, 1.62), (-.92, 1.55), (-.86, 1.55), (-.84, 1.48), (-.80, 1.46), (-.80, .001)], (0, 0, 0), UP, d, PAINT, 32); t.rev([(-.985, 1.625), (-.955, 1.625)], (0, 0, 0), UP, c, PAINT, 32); t.rev([(-.80, .42), (-.70, .40), (.50, .34), (.60, .42), (.62, .001)], (0, 0, 0), UP, c, PAINT, 12); [t.sign(None, [star_(5, .16)], (.375 * math.sin(a), -.10, .375 * math.cos(a)), (math.sin(a), .05, math.cos(a)), 1, c='#FFC928', lift=.02) for a in np.arange(6) * math.tau / 6]; return t
def carouseltop(c='#F0509A', d='white'):
    """Its striped roof with lamps and little flags (move='turn')."""
    t = Racer('carouseltop'); n = 16
    for i in range(n):
        a, b = i * math.tau / n, (i + 1) * math.tau / n; k = c if i % 2 else d; m = (a + b) / 2; P = np.array([(0, 1.04, 0), (1.55 * math.sin(a), .56, 1.55 * math.cos(a)), (1.55 * math.sin(m) * 1.01, .55, 1.55 * math.cos(m) * 1.01), (1.55 * math.sin(b), .56, 1.55 * math.cos(b))]); N_ = nrm(np.array([(.25 * math.sin(m), 1, .25 * math.cos(m))] * 4)); t.add((P, N_, oriented(P, N_, np.array([(0, 1, 2), (0, 2, 3)]))), c=k, m=PAINT)
        Q = np.array([(1.56 * math.sin(x), y, 1.56 * math.cos(x)) for y in (.57, .40) for x in (a, m, b)]); Q[4] *= (1, .80, 1); N2 = nrm(Q * (1, 0, 1)); t.add((Q, N2, oriented(Q, N2, np.array([(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)]))), c=k, m=PAINT); t.add((Q * (.99, 1, .99), -N2, oriented(Q, -N2, np.array([(0, 1, 4), (0, 4, 3), (1, 2, 5), (1, 5, 4)]))), c=k, m=PAINT); t.ball((1.58 * math.sin(a), .56, 1.58 * math.cos(a)), .035, '#FFF3C4', LAMP, n=5)
    t.rev([(.545, 1.54), (.55, .001)], (0, 0, 0), (0, 1, 0), '#FFE7F1', DULL, 24); t.ball((0, 1.10, 0), .10, GOLD, CHROME, n=9); t.rod((0, 1.1, 0), (0, 1.42, 0), .018, c=GOLD, m=CHROME, n=5); t.plate([(0, 0), (.30, -.08), (0, -.18)], .006, (0, 1.42, 0), None, .002, '#29B7A8', PAINT); return t
def horse():
    """The unicorn of the game on the pole of a carousel."""
    r = everybody()['unicorn']().mesh(h=.034); v, n = pose(r, face(sing=.6)); a = np.arange(6) * math.tau / 6; ring = np.stack([.05 * np.cos(a), 0 * a, .05 * np.sin(a)], 1); P = np.vstack([ring + (0, y, -.10) for y in (-1.7, 3.7)]); N_ = np.vstack([nrm(ring)] * 2); q = quads(2, 6, True) if False else np.array([(i, (i + 1) % 6, 6 + (i + 1) % 6) for i in range(6)] + [(i, 6 + (i + 1) % 6, 6 + i) for i in range(6)]); q = oriented(P, N_, q); b = len(v)
    return dict(v=np.vstack([v, P]).astype('f4'), n=np.vstack([n, N_]).astype('f4'), c=np.vstack([r['c'], np.tile(lin('#FFC928'), (12, 1))]).astype('f4'), t=np.vstack([r['t'], q + b]).astype('i4'), m=np.concatenate([r['m'], np.ones(12, r['m'].dtype)]))
def bird(c='#E8343F', d='#2EA0F2', tip='#FFC928', tail=.62):
    """A parrot; its wings move by themselves (move='wings')."""
    t = Racer('bird'); t.add(m_ball((.13, .13, .32), 9), (0, 0, 0), None, c, DULL); t.add(m_ball((.115, .115, .12), 9), (0, .09, .30), None, c, DULL); t.add(m_ball((.045, .055, .075), 6), (0, .06, .43), None, '#2B2F4A', DULL); [t.add(m_ball((.020, .028, .020), 5), (q * .095, .12, .35), None, 'white', DULL) for q in S]
    for q in S: V = [(q * .06, .03, .17), (q * .06, .03, -.16), (q * .46, .07, .15), (q * .46, .07, -.14), (q * .90, .03, -.02), (q * .84, .03, -.20)]; T_ = [(0, 1, 2), (1, 3, 2), (2, 3, 4), (3, 5, 4)]; [t.add((np.array(V, float) + (0, s * .012, 0), np.tile((0., s, 0), (6, 1)), np.array(T_)), c=d, m=DULL) for s in S]; [t.add((np.array([(q * .30, .066 + s * .014, .08), (q * .30, .066 + s * .014, -.10), (q * .60, .058 + s * .014, .06), (q * .60, .058 + s * .014, -.12)]), np.tile((0., s, 0), (4, 1)), np.array([(0, 1, 2), (1, 3, 2)])), c=tip, m=DULL) for s in S]
    t.plate([(-.06, 0), (.06, 0), (.045, tail), (-.045, tail)], .012, (0, .0, -.26), (-90, 0, 0), .004, d, DULL); return t
def bfly(c='#FF8629', d='#FFC928'):
    """A butterfly, seen from above; its wings move by themselves (move='flutter')."""
    t = Racer('bfly'); t.add(m_ball((.05, .05, .30), 5), (0, 0, 0), None, '#2B2F4A', DULL)
    for q in S:
        for P, k, y in (([(.05, .06), (.35, .46), (.86, .50), (.92, .22), (.50, -.02), (.05, -.04)], c, 0), ([(.05, -.04), (.50, -.04), (.66, -.30), (.46, -.52), (.20, -.40)], d, -.004), ([(.50, .24), (.74, .38), (.78, .24), (.62, .12)], 'white', .012)): V = np.array([(q * x, y, z) for x, z in P], float); T_ = np.array([(0, i, i + 1) for i in range(1, len(P) - 1)]); [t.add((V + (0, s * .006, 0), np.tile((0., s, 0), (len(P), 1)), oriented(V, np.tile((0., s, 0), (len(P), 1)), T_)), c=k, m=DULL) for s in S]
    return t
def blimp(c='#7A3FE0', d='#FF4FA8', text='FLETCH'):
    """An airship with a sign of light on both sides, 2.7 long."""
    t = Racer('blimp'); prof = [(1.35 * math.cos(a), max(.0001, .46 * math.sin(a) ** .82)) for a in np.linspace(math.pi, 0, 19)]; t.rev(prof, (0, 0, 0), FRONT, c, PAINT, 24)
    for i in range(6): a = i * math.tau / 6; P = [(z, r) for z, r in prof[2:-2]]; t.tube([((r + .004) * math.sin(a), (r + .004) * math.cos(a), z) for z, r in P], .012, d, LAMP, 4)
    for a in (0, 90, 180, 270): R_ = rotm((0, 0, a)); t.plate([(-1.32, .10), (-.86, .30), (-.98, .66), (-1.34, .62)], .02, (0, 0, 0), R_ @ np.array([[0, 0, 1], [0, 1, 0], [1, 0, 0]], float) * (1, 1, 1), .008, d, PAINT)
    t.box((0, -.56, .10), (.13, .10, .34), .05, None, '#20253C', PAINT); [t.box((q * .132, -.55, .10), (.006, .045, .27), .004, None, '#FFE9A8', LAMP) for q in S]; t.box((0, -.47, .10), (.05, .06, .20), .02, None, '#20253C', PAINT); [t.word(None, text, (q * .468, .02, .02), (q, 0, 0), .30, c='#FFF3C4', m=LAMP, lift=.012) for q in S]; return t
def mono(c='#F4F6FF', d='#FF4FA8', front=True):
    """A car of the monorail, 2.1 long; the beam runs below y = -.62."""
    t = Racer('mono'); t.box((0, -.10, 0), (.42, .46, 1.0), .14, None, c, PAINT); t.box((0, -.42, 0), (.428, .06, 1.005), .03, None, d, PAINT); [t.box((q * .30, -.68, 0), (.10, .20, .84), .04, None, '#20253C', DULL) for q in S]; [t.box((q * .418, .06, 0), (.012, .15, .86), .01, None, '#FFEFB8', LAMP) for q in S]; [t.box((q * .428, .06, z), (.008, .16, .025), .004, None, '#20253C', PAINT) for q in S for z in (-.55, -.18, .18, .55)]; t.box((0, .37, 0), (.30, .03, .84), .02, None, d, LAMP)
    if front: t.box((0, .06, .995), (.30, .15, .02), .02, None, '#BFE9FF', LAMP); [t.ball((q * .26, -.28, .99), .06, '#FFF6D8', LAMP, n=6) for q in S]
    [t.box((0, .0, q * 1.03), (.26, .30, .05), .02, None, '#20253C', DULL) for q in S]; return t
def trailer(c='#EE7A2E'):
    """Behind the tractor: hay."""
    t = Racer('trailer'); t.box((0, -.56, 0), (.50, .07, .80), .02, None, c, PAINT); wheels(t, (-.05,), .30, .56, '#2B2F4A', c); [t.box((q * .50, -.38, 0), (.03, .14, .80), .01, None, c, PAINT) for q in S]; t.rod((0, -.58, .78), (0, -.58, 1.25), .035, c='#5C6788', m=DULL, n=5); [t.rev([(-.42, .001), (-.42, .29), (.42, .29), (.42, .001)], (0, -.20 + .02 * i, z), (1, 0, 0), k, DULL, 12) for i, (z, k) in enumerate(((-.42, '#F0C552'), (.22, '#E5B53E')))]; t.rev([(-.40, .001), (-.40, .27), (.40, .27), (.40, .001)], (0, .24, -.10), (1, 0, 0), '#F7D36A', DULL, 12); return t
if __name__ == '__main__':
    import sys, cv2; from land import Prop, f4
    if sys.argv[1:2] == ['kit']:
        from circuit import plain, lamp_m; W = []
        for f in (flag, pennant, wheelstand, bigwheel, gondola, plane, propeller, banner, loco, lambda: wagon('sit'), lambda: wagon('open'), lambda: wagon('end', '#D8402F'), carouselfoot, carouseltop, bird, bfly, blimp, mono, trailer): m = plain(f()); m['m'] = lamp_m(m['m']); q = 1 / max(1, np.abs(m['v']).max() * .72); m['b'] = np.zeros(len(m['v']), 'i4'); W.append(np.hstack([look(m, a, b, 300, v=f4(m['v'] * q), n=f4(m['n'])) for a, b in ((-38, 14), (60, 40))])); print(len(W), len(m['t']), flush=True)
        k = 5; R = [np.hstack(W[i:i + k] + [np.zeros_like(W[0])] * (k - len(W[i:i + k]))) for i in range(0, len(W), k)]; cv2.imwrite('/tmp/life.png', np.vstack(R)); sys.exit()
    P = []
    for n in (sys.argv[1:] or [*FANS, 'catface', 'dogface', 'rabbit', 'koala', 'turtle', 'frog', 'mushroom', 'cupcake', 'ladybug', 'donut', 'unicorn']):
        q = Prop(n, fan(n), tris=(640, 340, 200), thin=0); w = [look(dict(v=l['v'], n=l['n'], c=l['c'], t=l['t'], m=l['m'], b=np.zeros(len(l['v']), 'i4')), 18, 6, 230, v=l['v'], n=l['n']) for l in (dict(v=q.v, n=q.n, c=q.c, t=q.t, m=q.m), q.lod(1), q.lod(2))]; P.append(np.vstack(w))
    k = 12; R = [np.hstack(P[i:i + k] + [np.zeros_like(P[0])] * (k - len(P[i:i + k]))) for i in range(0, len(P), k)]; cv2.imwrite('/tmp/fans.png', np.vstack(R))
