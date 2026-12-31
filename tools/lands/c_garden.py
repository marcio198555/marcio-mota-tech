"""Not a race: a small garden to look at the plants of t_foliage.py from near (python3 circuit.py garden --out folder)."""
from c_kit import *
import t_foliage as G
PTS = [(20 * math.sin(a), 20 * math.cos(a), 1.2, 2.6) for a in np.arange(12) * math.tau / 12]
SETS = dict(mill=dict(oak=G.oak(1), oak2=G.oak(4, '#35642E', '#B4C250', wide=1.10, high=.92), poplar=G.poplar(1), birch=G.birch(1), birch3=G.birch(2, stems=3), fir=G.fir(1), fir2=G.fir(2, slim=.8, rows=13), cherry=G.cherry(1), bush=G.bush(1), rose=G.bush(2, bloom='#FF7FB0'), berry=G.bush(3, berry='#E8323C'), fern=G.fernery(1)))
def make(sheet='mill'):
    T = Track(PTS); sky = [(-1, '#DDEFF7'), (0, '#E2F0F5'), (.035, '#FFF0D4'), (.10, '#C9E7F7'), (.24, '#7DC1F0'), (.55, '#3B8FE0'), (1, '#1F66C4')]
    L = Light((62, 33, 5.3, '#FFE3B4'), ('#B9D6FF', '#F2EAD2', .95), sky, [('#FFE9A8', 18, .42), ('#FFD38A', 3.2, .16)], '#DCEBEA', 1.0); C = Course('garden', T, L, (-40, -40, 40, 40), sea=None, fog=(120, 1.5), seed=8); C.green(sheet)
    C.natural = lambda x, z: 1.2 + .5 * (noise(x, z, 1 / 17, 2) - .5) + 2.4 * S_(27, 40, np.hypot(x, z))
    def colour(x, z, h, slope, e, f):
        a, b, d = noise(x, z, 1 / 17, 5), noise(x, z, 1 / 5, 6), noise(x, z, 1 / 1.6, 7); g = mix(mix(lin('#6A963C'), lin('#96B24E'), .10 + .75 * a), lin('#4C7A38'), .45 * S_(.55, .88, b)); g = mix(g, lin('#B4C262'), .30 * S_(.6, .9, d)); edge = S_(.7, .1, e); return mix(g, lin('#B49A6A'), edge * .8), 1 - edge, 0 * x
    C.colour = colour; C.meadow = lambda x, z, h, slope, e, kind: (kind, .25 + .65 * S_(.40, .75, noise(x, z, 1 / 11, 77)), .30 * S_(.50, .72, noise(x, z, 1 / 7, 71)) + .02, noise(x, z, 1 / 14, 78))
    P = SETS[sheet]; [C.plant(n, f, **(dict(move='sway') if n in ('fern',) else {})) for n, f in P.items()]; q = dict(bush=.8, rose=.8, berry=.8, fern=.8)
    for i, n in enumerate(P):                            # one of each in a row beside the road, a wood behind them
        a = i * math.tau / len(P); [C.put(n, r * math.sin(a + o), r * math.cos(a + o), s * q.get(n, 2.2) / 2.2 * 2.2 if n not in q else q[n] * s, take=.6) for r, o, s in ((24.0, 0, 1.0), (14.6, .13, .9), (25.2, .2, .8))]
    big = [n for n in P if n not in q]; C.scatter(big, 90, lambda x, z, h, e: (np.hypot(x, z) > 27) * 1.0, (1.6, 2.8), .5, 1.2); C.scatter(big, 9, lambda x, z, h, e: (np.hypot(x, z) < 11) * 1.0, (1.8, 2.6), .8, 1.2); C.scatter([n for n in P if n in q], 60, lambda x, z, h, e: 1.0 * (e < 9), (.5, 1.0), .8, .8)
    C.info.update(start=2.0, ramps=[], items=[], pads=[], laps=3, podium=[9, -1.2, 138], tour=[]); return C
