"""The signs of the game in clay: python3 tools/toys/icons.py [name ...] [--quick] ; writes game/assets/pics/i/<name>.webp (family) and i/p/<name>.webp (the sober style: ivory and gold).
Every sign is a small toy without a face, made with the same kit and the same light as the toys. Fletch's own drawings, no emoji."""
import sys, os, math, glob, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from toykit import *
R9 = (90, 0, 0)
def star5(r=1, q=.5, n=5): return [(math.sin(i * math.pi / n) * (r if i % 2 == 0 else r * q), math.cos(i * math.pi / n) * (r if i % 2 == 0 else r * q)) for i in range(2 * n)]
def at(pts, x=0, y=0, a=0, s=1): c, d = math.cos(math.radians(a)), math.sin(math.radians(a)); return [(x + s * (px * c - py * d), y + s * (px * d + py * c)) for px, py in pts]
HEAD = [(0, .42), (.40, -.02), (.40, -.10), (.13, -.10), (-.13, -.10), (-.40, -.10), (-.40, -.02)]
VANE = [(.0, .34), (.27, .06), (.27, -.30), (.0, -.06), (-.27, -.30), (-.27, .06)]          # two swept feathers: the end of every arrow in the game
def arrow(t, a=0, x=0, y=0, z=0, l=1.0, c='gold', v='cream', s=1.0, k='body'):
    """An arrow of the game: head, shaft and two feathers. a: degrees, l: half its length."""
    d = np.array([-math.sin(math.radians(a)), math.cos(math.radians(a))]); o = np.array([x, y]); A, B = o - d * (l - .20) * 1, o + d * (l - .30)
    t.lump(c, cap((*A, z), (*B, z), .115 * s), k=0, bone=k, rough=.004); t.lump(c, pil((*(o + d * (l - .42 * s)), z), [(px * s, py * s) for px, py in HEAD], .07, .10, (0, 0, a)), k=.0, bone=k, rough=.004)
    t.lump(v, pil((*(o - d * (l - .22 * s)), z), [(px * s, py * s) for px, py in VANE], .05, .07, (0, 0, a)), k=0, bone=k, rough=.004)
def i_arrow(): t = Toy('arrow'); arrow(t, -45, l=1.05, s=1.05); return t
def i_duel():
    t = Toy('duel'); arrow(t, -45, 0, 0, -.12, 1.08, 'blue', 'ice', 1.02); arrow(t, 45, 0, 0, .14, 1.08, 'red', 'blush', 1.02); return t
def i_daily():
    t = Toy('daily'); t.lump('white', box((0, -.10, 0), (.76, .72, .13), .13), rough=.004); t.lump('red', box((0, .47, .0), (.785, .24, .16), .13), rough=.004); t.lump('steel', both(cap((.38, .56, .10), (.38, .86, .10), .075)), k=0, rough=0)
    t.lump('gold', pil((0, -.26, .14), star5(.42, .52), .06, .10), rough=.003); return t
def i_images():
    t = Toy('images'); t.lump('gold', box((0, 0, 0), (.90, .74, .12), .12), rough=.004); t.lump('sky', box((0, 0, .06), (.72, .56, .10), .05), rough=0); t.lump('yellow', ball((-.34, .24, .17), .15), rough=0); t.lump('green', keep(ell((.20, -.62, .14), (.62, .62, .09)), .01) if False else ell((.24, -.52, .13), (.46, .50, .08)), ell((-.36, -.54, .13), (.38, .34, .08)), keep(box((0, 0, .1), (.72, .56, .3), .05), .01), k=.04, rough=.003); return t
def i_blitz():
    t = Toy('blitz'); t.lump('yellow', pil((0, 0, 0), [(.14, .98), (-.56, -.02), (-.10, -.04), (-.22, -.98), (.58, .20), (.10, .20), (.44, .98)], .12, .16), rough=.004, paint=[('gold', [box((0, -.9, 0), (1, .42, 1), .1)], .6)]); return t
def i_missions():
    t = Toy('missions'); f = lambda r, z, c: t.lump(c, cyl((-.08, -.08, z), r, .09, .05, R9), k=0, rough=.003); f(.86, -.10, 'red'); f(.62, .0, 'white'); f(.38, .08, 'red')
    d = np.array([.62, .62, .62]); d /= np.linalg.norm(d); o = np.array([-.08, -.08, .18]); t.lump('gold', cap(tuple(o), tuple(o + d * 1.02), .075), k=0, rough=.003); e = o + d * .98; t.lump('cream', pil(tuple(e), at(VANE, 0, 0, 180, .85), .05, .07, (-18, 22, -45)), k=0, rough=.003); return t
def i_worlds():
    t = Toy('worlds')
    for i, (x, r) in enumerate(((-.58, 22), (0, -22), (.58, 22))): t.lump(('mint', 'cream', 'mint')[i] if False else ('#6FE0B0', '#FFF3D9', '#6FE0B0')[i], box((x, -.08, 0), (.31, .66, .05), .04, (0, r, 0)), k=0, rough=.004, paint=[('sky', [ell((-.62, -.34, 0), (.24, .20, 1)), ell((.62, .30, 0), (.22, .18, 1))], .03), ('tan', [tube([(-.70, .30, 0, .035), (-.40, .10, 0, .035), (-.10, .24, 0, .035), (.14, -.06, 0, .035), (.30, -.30, 0, .035)], .01)], .02)] if i != 9 else ())
    t.lump('red', ball((.16, .42, .30), .30), cone((.16, .06, .28), .02, .22, .24, .02), k=.08, rough=.003); t.lump('white', ball((.16, .44, .55), .12), rough=0); return t
def i_trophy():
    t = Toy('trophy'); t.lump('yellow', lathe((0, .16, 0), [(0, .70), (.60, .70), (.61, .58), (.52, .14), (.32, -.20), (.12, -.36), (.10, -.56), (.34, -.74), (0, -.76)], .04), cut(ell((0, .92, 0), (.48, .34, .48)), .05), k=.05, mat='gloss', rough=0, paint=[('gold', [box((0, -.55, 0), (1, .24, 1), .02)], .2)]); [t.lump('gold', tor((s * .66, .46, 0), .22, .075, R9), mat='gloss', rough=0) for s in (1, -1)]; t.lump('brown', box((0, -.80, 0), (.46, .16, .36), .07), rough=.004); t.lump('white', pil((0, .42, .60), star5(.24, .5), .03, .06), rough=0); return t
def i_stats():
    t = Toy('stats'); [t.lump(c, box((x, -.90 + h, 0), (.24, h, .22), .14), rough=.004) for x, h, c in ((-.62, .42, 'sky'), (0, .66, '#5FD6A2'), (.62, .92, 'coral'))]; return t
def i_online():
    t = Toy('online'); t.lump('blue', ball((0, 0, 0), .74), rough=.004, paint=[('green', [ell((-.24, .30, .60), (.38, .24, .3), (0, 0, 24)), ell((.34, -.20, .60), (.24, .34, .3), (0, 0, -16)), ell((-.36, -.42, .5), (.20, .16, .3))], .03)])
    c = curve([(.98 * math.cos(a), .16 + .34 * math.sin(a) * .4 + .30 * math.cos(a), .98 * math.sin(a), .075) for a in np.radians((200, 160, 130, 100, 70, 40, 12))]); t.lump('gold', tube(c), k=0, rough=.003); e = c[0]; t.lump('gold', cone((e[0] - .02, e[1] - .02, e[2] - .12), .02, .20, .19, .02, (76, -20, 0)), k=0, rough=.003); return t
def i_two():
    t = Toy('two')
    for x, z, c in ((-.40, -.10, 'blue'), (.40, .12, 'red')): t.lump(c, ball((x, .42, z), .36), ell((x, -.46, z), (.46, .52, .36)), keep(half((0, -.86, 0), (0, -1, 0)), .06), k=.10, rough=.004)
    return t
def i_send():
    t = Toy('send'); t.lump('sky', ext((0, 0, 0), [(-.95, .10), (.95, .72), (.18, -.90), (-.06, -.22)], .05, .05, (0, 0, 0)), rough=.003); t.lump('blue', ext((0, 0, .08), [(-.06, -.22), (.95, .72), (-.30, .0), (-.24, -.60)], .05, .04), rough=.003); return t
def i_gift():
    t = Toy('gift'); t.lump('coral', box((0, -.30, 0), (.66, .54, .56), .09), rough=.004); t.lump('red', box((0, .24, 0), (.76, .17, .66), .08), rough=.004); t.lump('yellow', box((0, -.30, 0), (.14, .56, .59), .03), box((0, .24, 0), (.15, .185, .685), .03), k=0, rough=.002); t.lump('yellow', *both(tor((.30, .62, 0), .20, .10, (90, 0, 28))), ball((0, .46, 0), .16), k=.05, rough=.003); return t
def i_hint():
    t = Toy('hint'); t.lump('yellow', ball((0, .30, 0), .62), cone((0, -.24, 0), .30, .46, .20, .04), k=.12, mat='gloss', rough=0, paint=[('lemon', [ell((-.22, .50, .40), (.17, .22, .3), (0, 0, 24))], .10)]); t.lump('steel', *[tor((0, y, 0), .24, .09) for y in (-.52, -.68)], cyl((0, -.60, 0), .24, .14, .05), ball((0, -.80, 0), .15), k=.02, rough=0); return t
def i_heart():
    t = Toy('heart'); t.lump('red', both(ell((.40, .22, 0), (.50, .54, .36), (0, 0, -28))), both(cap((.38, .10, 0), (0, -.68, 0), .40, .12)), k=.26, mat='gloss', rough=0, paint=[('coral', [ell((-.46, .42, .26), (.13, .20, .3), (0, 0, -30))], .08)]); return t
def i_star(): t = Toy('star'); t.lump('yellow', pil((0, -.04, 0), star5(1.0, .56), .16, .26), k=.05, mat='gloss', rough=0, paint=[('gold', [box((0, -.85, 0), (1, .30, 1), .1)], .6)]); return t
def i_lock():
    t = Toy('lock'); t.lump('steel', tube(curve([(-.38, -.05, 0, .13), (-.38, .40, 0, .13), (-.22, .72, 0, .13), (.22, .72, 0, .13), (.38, .40, 0, .13), (.38, -.05, 0, .13)])), rough=0, mat='gloss'); t.lump('gold', box((0, -.36, 0), (.66, .52, .28), .18), rough=.003); t.lump('cocoa', ball((0, -.26, .30), .13), cap((0, -.30, .29), (0, -.54, .29), .06, .09), k=.02, rough=0); return t
def i_key():
    t = Toy('key'); t.lump('gold', tor((-.42, .42, 0), .32, .135, R9), tube([(-.18, .18, 0, .12), (.72, -.72, 0, .12)]), cap((.42, -.42, 0), (.66, -.18, 0), .10), cap((.66, -.66, 0), (.88, -.44, 0), .10), k=.04, rough=.003); return t
def i_mystery():
    t = Toy('mystery'); t.lump('violet', ell((0, 0, 0), (.86, .84, .42)), rough=.01); q = curve([(-.26, .26, .40, .10), (-.12, .48, .40, .10), (.18, .46, .40, .10), (.26, .22, .41, .10), (.04, .0, .43, .10), (.02, -.20, .43, .10)]); t.lump('white', tube(q), k=0, rough=0); t.lump('white', ball((.02, -.46, .40), .12), k=0, rough=0); return t
def i_bomb():
    t = Toy('bomb'); t.lump('slate', ball((-.06, -.18, 0), .74), cyl((.36, .40, 0), .22, .10, .04, (0, 0, -34)), k=.05, mat='gloss', rough=0); t.lump('sand', tube(curve([(.42, .48, 0, .06), (.58, .66, 0, .055), (.76, .62, 0, .055)])), rough=.003); t.lump('orange', pil((.84, .66, 0), star5(.24, .5, 6), .05, .06), mat='light', rough=0); return t
def i_chest():
    t = Toy('chest'); t.lump('brown', box((0, -.42, 0), (.84, .38, .52), .08), rough=.008); t.lump('tan', cyl((0, .02, 0), .52, .84, .08, (0, 0, 90)), keep(half((0, .04, 0), (0, -1, 0)), .03), k=.02, rough=.008); t.lump('gold', *[box((x, -.42, 0), (.09, .40, .55), .03) for x in (-.52, .52)], k=0, rough=0, mat='gloss'); t.lump('gold', *[keep_ for keep_ in (box((0, .02, .50), (.17, .19, .09), .05),)], box((0, .0, 0), (.87, .055, .55), .03), k=.01, rough=0, mat='gloss'); t.lump('gold', *[tor((x, .02, 0), .515, .07, (0, 0, 90)) for x in (-.52, .52)], keep(half((0, .04, 0), (0, -1, 0)), .02), k=.0, rough=0, mat='gloss'); t.lump('cocoa', ball((0, .0, .60), .06), k=0, rough=0); return t
def i_island():
    t = Toy('island'); t.lump('sky', cyl((0, -.76, 0), .98, .10, .07), mat='gloss', rough=0); t.lump('sand', ell((0, -.66, 0), (.80, .26, .70)), rough=.01); t.lump('green', ell((-.24, -.50, -.08), (.46, .30, .44)), rough=.012); P = curve([(.10, -.52, .06, .115), (.20, -.10, .06, .10), (.16, .34, .06, .09)], 5); t.lump('tan', tube(P, .02), *[ball((x, y, z), r * 1.18, k=.03) for x, y, z, r in P[::2]], k=.02, rough=.006)
    t.lump('leaf', *[tube(curve([(.16, .42, .06, .11), (.16 + .34 * math.sin(a), .60, .06 + .30 * math.cos(a), .13), (.16 + .66 * math.sin(a), .44, .06 + .52 * math.cos(a), .11), (.16 + .84 * math.sin(a), .12, .06 + .66 * math.cos(a), .03)])) for a in (.45, 1.6, 2.9, 4.2, 5.6)], k=.05, rough=.004); return t
def i_flame():
    t = Toy('flame'); t.lump('orange', ell((0, -.34, 0), (.60, .58, .36)), cone((.02, .34, 0), .40, .02, .62, .02, (0, 0, -6)), cone((-.38, .06, 0), .24, .02, .36, .02, (0, 0, 16)), k=.16, rough=.003, paint=[('red', [box((0, -.90, 0), (1, .22, 1), .1)], .5)]); t.lump('yellow', ell((.03, -.46, .24), (.33, .36, .20)), cone((.05, -.02, .20), .18, .02, .30, .02), k=.12, rough=0, mat='light'); return t
def i_shield():
    t = Toy('shield'); S = [(0, .92), (.42, .74), (.80, .68), (.78, .02), (.50, -.54), (0, -.95), (-.50, -.54), (-.78, .02), (-.80, .68), (-.42, .74)]; t.lump('gold', pil((0, 0, 0), S, .10, .10), rough=.003); t.lump('blue', pil((0, .01, .07), [(x * .80, y * .80) for x, y in S], .09, .10), rough=.002); t.lump('white', pil((0, .06, .24), star5(.36, .52), .03, .06), rough=0); return t
def i_snow():
    t = Toy('snow'); L = []
    for i in range(6):
        a = math.radians(60 * i); d = np.array([math.sin(a), math.cos(a)]); L.append(cap((0, 0, 0), (*(d * .86), 0), .10))
        for s in (1, -1): b = a + s * math.radians(48); e = d * .50; L.append(cap((*e, 0), (*(e + np.array([math.sin(b), math.cos(b)]) * .32), 0), .075))
    t.lump('ice', *L, k=.04, rough=0, mat='gloss', paint=[('sky', [ball((0, 0, 0), .34)], .3)]); return t
def i_egg():
    t = Toy('egg'); t.lump('cream', ell((0, -.08, 0), (.70, .88, .66)), k=.1, rough=.006, paint=[('coral', [box((0, .10 + .06 * math.sin(i * 1.9), 0), (.0, .0, 0), .0) for i in range(0)] or [box((0, .22, 0), (1, .075, 1), .01, (0, 0, 8))], .02), ('#5FD6A2', [box((0, -.36, 0), (1, .075, 1), .01, (0, 0, -7))], .02)]); arrow(t, -90, 0, -.07, .66, .50, 'gold', 'white', .62); return t
def i_board():
    t = Toy('board'); t.lump('navy', box((0, 0, -.10), (.92, .92, .10), .16), rough=.003); arrow(t, 0, -.48, 0, .10, .70, 'sky', 'ice', .72); arrow(t, -90, .26, .42, .10, .50, 'yellow', 'cream', .72); arrow(t, 180, .56, -.32, .10, .46, 'coral', 'blush', .72); arrow(t, 90, .06, -.34, .10, .30, '#5FD6A2', 'white', .60) if False else None; return t
def i_music():
    t = Toy('music'); t.lump('violet', ell((-.46, -.58, 0), (.32, .24, .20), (0, 0, 20)), ell((.44, -.40, 0), (.32, .24, .20), (0, 0, 20)), cap((-.20, -.54, 0), (-.20, .56, 0), .085), cap((.70, -.36, 0), (.70, .74, 0), .085), cap((-.20, .54, 0), (.70, .72, 0), .15), k=.05, rough=.003); return t
def i_clock():
    t = Toy('clock'); t.lump('coral', cyl((0, -.04, 0), .82, .18, .10, R9), both(ell((.54, .72, 0), (.24, .17, .16), (0, 0, -38))), both(cap((.44, -.70, 0), (.58, -.92, 0), .10)), k=.03, rough=.003); t.lump('white', cyl((0, -.04, .14), .62, .08, .05, R9), rough=0); t.lump('navy', cap((0, -.04, .24), (0, .34, .24), .06), cap((0, -.04, .24), (.26, -.18, .24), .06), k=.02, rough=0); return t
def i_cup():
    t = Toy('cup'); t.lump('yellow', *[cone((x * .60, .20, z * .60), .28, .03, .44, .03, (12 * z, 0, -12 * x), k=.12) for x, z in [(math.sin(a), math.cos(a)) for a in np.arange(5) * 2 * math.pi / 5 + math.pi / 5]], cyl((0, -.36, 0), .74, .30, .06), cut(cyl((0, .22, 0), .56, .66, .05), .05), k=.10, mat='gloss', rough=0); t.lump('gold', tor((0, -.62, 0), .72, .09), k=0, mat='gloss', rough=0); [t.lump(('red', 'sky', '#5FD6A2')[i % 3], ball((.70 * math.sin(a), .68, .70 * math.cos(a)), .11), mat='gloss', rough=0) for i, a in enumerate(np.arange(5) * 2 * math.pi / 5 + math.pi / 5)]; t.lump('red', ball((0, -.30, .72), .13), mat='gloss', rough=0); return t
def i_hanger():
    """Dress up: paint pot and brush (style)."""
    t = Toy('hanger'); t.lump('cream', ell((0, -.05, 0), (.92, .74, .12)), cut(ell((.52, -.52, 0), (.30, .26, .4)), .06), k=.04, rough=.006); [t.lump(c, ell((x, y, .13), (.17, .16, .08)), k=0, rough=0) for x, y, c in ((-.52, .18, 'red'), (-.12, .36, 'yellow'), (.36, .28, 'sky'), (-.46, -.28, '#5FD6A2'), (-.02, -.36, 'violet'))]; return t
def i_dial():
    """How hard: a dial with a needle."""
    t = Toy('dial'); t.lump('slate', cyl((0, -.18, 0), .92, .12, .08, R9), keep(half((0, -.44, 0), (0, -1, 0)), .06), k=.02, rough=.003)
    for i, c in enumerate(('#5FD6A2', 'yellow', 'orange', 'red')): a0 = math.radians(-81 + 54 * i - 0); t.lump(c, tube([(.66 * math.sin(a0 + math.radians(d)), -.26 + .66 * math.cos(a0 + math.radians(d)), .12, .135) for d in (-19, -10, 0, 10, 19)], .01), k=0, rough=0)
    t.lump('white', cap((0, -.26, .24), (.30, .22, .24), .10, .035), ball((0, -.26, .22), .16), k=.03, rough=0); return t
def i_flag():
    """The end of the way: a chequered flag."""
    t = Toy('flag'); t.lump('gold', cap((-.62, -.98, 0), (-.62, .92, 0), .085), ball((-.62, .96, 0), .13), k=.02, rough=.003); wave = lambda x: .07 * math.sin(x * 4.2)
    for i in range(4):
        for j in range(3): x = -.40 + i * .34; t.lump('white' if (i + j) % 2 else 'slate', box((x, .68 - j * .34, wave(x)), (.175, .175, .06), .02, (0, -math.degrees(math.atan(.29 * math.cos(x * 4.2))), 0)), k=0, rough=.002)
    return t
def i_repair():
    """A plaster: the streak is mended."""
    t = Toy('repair'); t.lump('amber', box((0, 0, 0), (.98, .34, .12), .30, (0, 0, 38)), rough=.004); t.lump('cream', box((0, 0, .10), (.30, .30, .07), .06, (0, 0, 38)), rough=.003); t.lump('tan', *[ball((x * math.cos(math.radians(38)) - y * math.sin(math.radians(38)), x * math.sin(math.radians(38)) + y * math.cos(math.radians(38)), .16), .045) for x, y in ((-.12, -.12), (.12, -.12), (-.12, .12), (.12, .12), (0, 0))], k=0, rough=0); return t
def i_perfect():
    """Without a mistake: sparkles."""
    t = Toy('perfect'); t.lump('yellow', pil((-.12, -.10, 0), star5(.92, .34, 4), .12, .22), k=.04, mat='gloss', rough=0); t.lump('ice', pil((.62, .62, .06), star5(.40, .36, 4), .06, .12), k=.02, mat='gloss', rough=0); t.lump('coral', pil((.70, -.62, .04), star5(.27, .36, 4), .05, .10), k=.02, mat='gloss', rough=0); return t
def i_album():
    t = Toy('album'); t.lump('violet', box((0, 0, .17), (.72, .90, .05), .07), box((0, 0, -.17), (.72, .90, .05), .07), box((-.68, 0, 0), (.09, .90, .21), .07), k=.02, rough=.004); t.lump('cream', box((.02, 0, 0), (.66, .83, .13), .02), k=0, rough=.004); t.lump('yellow', pil((.06, .10, .23), star5(.42, .54), .05, .09), rough=0, mat='gloss'); t.lump('coral', box((.36, -.72, .02), (.09, .34, .03), .01), k=0, rough=.003); return t
def i_again():
    """Once more: an arrow of the game that runs in a circle."""
    t = Toy('again'); a = np.radians(np.linspace(112, -176, 44)); t.lump('#5FD6A2', tube([(.66 * math.cos(x), .66 * math.sin(x), 0, .15) for x in a], .02), pil((-.40, .60, 0), [(0, .46), (.43, -.13), (-.43, -.13)], .09, .13, (0, 0, 120)), k=0, rough=.003); return t
def i_medal():
    t = Toy('medal'); t.lump('blue', box((-.26, .56, -.06), (.19, .52, .06), .02, (0, 0, 24)), k=0, rough=.003); t.lump('red', box((.26, .56, .0), (.19, .52, .06), .02, (0, 0, -24)), k=0, rough=.003); t.lump('yellow', cyl((0, -.34, .08), .60, .12, .07, R9), rough=0, mat='gloss'); t.lump('gold', tor((0, -.34, .18), .50, .06, R9), rough=0, mat='gloss'); t.lump('white', pil((0, -.35, .22), star5(.34, .52), .04, .06), rough=0); return t
def i_unlock():
    t = Toy('unlock'); t.lump('steel', tube(curve([(-.38, -.05, 0, .13), (-.38, .52, 0, .13), (-.30, .86, 0, .13), (.04, 1.02, 0, .13), (.36, .84, 0, .13), (.44, .56, 0, .13)])), rough=0, mat='gloss'); t.lump('gold', box((0, -.40, 0), (.66, .52, .28), .18), rough=.003); t.lump('cocoa', ball((0, -.30, .30), .13), cap((0, -.34, .29), (0, -.58, .29), .06, .09), k=.02, rough=0); return t
def i_party():
    t = Toy('party'); d = np.array([.62, .72, 0]) / np.linalg.norm([.62, .72, 0]); o = np.array([-.72, -.78, 0]); t.lump('violet', cone(tuple(o + d * .50), .05, .42, .52, .05, (0, 0, -40.7)), rough=.004, paint=[('yellow', [box(tuple(o + d * .38), (.6, .07, .6), .01, (0, 0, -40.7)), box(tuple(o + d * .74), (.6, .07, .6), .01, (0, 0, -40.7))], .02)])
    for x, y, z, c, r in ((.28, .86, .0, 'coral', .10), (.70, .62, .1, 'sky', .11), (.86, .12, 0, 'yellow', .10), (.50, .30, .22, '#5FD6A2', .10), (-.08, .56, .1, 'yellow', .09), (.62, 1.0, 0, '#5FD6A2', .08), (1.0, .46, .05, 'coral', .08)): t.lump(c, ball((x, y, z), r), k=0, rough=0, mat='gloss')
    t.lump('red', tube(curve([(.10, .16, .1, .055), (.02, .44, .1, .055), (.22, .58, .1, .055), (.10, .84, .1, .045)])), k=0, rough=0); t.lump('sky', tube(curve([(.30, .02, .1, .055), (.56, -.02, .1, .055), (.66, -.24, .1, .055), (.94, -.24, .1, .045)])), k=0, rough=0); return t
def hand(t, x=0, y=0, a=0, c='yellow', m=1, z=0, s=1):
    """A mitten hand seen from the palm: four fingers up, the thumb at the side m."""
    A = math.radians(a); P = lambda u, v, w=0: (x + s * (u * math.cos(A) - v * math.sin(A)), y + s * (u * math.sin(A) + v * math.cos(A)), z + w * s)
    t.lump(c, ell(P(0, -.18), (.38 * s, .40 * s, .20 * s), (0, 0, a)), *[cap(P(u * .9, .04), P(u * 1.18, v), .115 * s) for u, v in ((-.28, .50), (-.10, .68), (.10, .66), (.28, .46))], cap(P(m * .26, -.26), P(m * .60, .10), .12 * s), k=.045, rough=.004)
def i_wave():
    t = Toy('wave'); hand(t, .02, .04, -14, 'yellow', 1, 0, 1.12); t.lump('blue', cyl((-.13, -.72, 0), .34, .13, .08, (0, 0, -14)), k=0, rough=.004); t.lump('sky', *[tube(curve([(s * .74 - .02, .30, 0, .05), (s * .88 - .02, .50, 0, .05), (s * .86 - .02, .72, 0, .05)])) for s in (-1,)], *[tube(curve([(-.62, .74, 0, .045), (-.70, .90, 0, .045), (-.62, 1.04, 0, .045)]))], k=0, rough=0); return t
def i_clap():
    t = Toy('clap'); hand(t, -.20, -.16, 16, 'gold', 1, -.16, .98); hand(t, .18, -.22, -14, 'yellow', -1, .16, .98); t.lump('coral', *[cap((x, y, .1), (x * 1.24, y * 1.16, .1), .055) for x, y in ((-.62, .66), (0, .82), (.62, .66))], k=0, rough=0); return t
def i_laugh():
    t = Toy('laugh'); t.yaw = -6; t.lump('yellow', ball((0, 0, 0), .90), rough=.003, paint=[('orange', [ell((-.64, -.12, .60), (.17, .13, .3)), ell((.64, -.12, .60), (.17, .13, .3))], .10)])
    t.lump('cocoa', *[tube(curve([(s * .33 - .17, .20, .80, .06), (s * .33, .37, .80, .065), (s * .33 + .17, .20, .80, .06)])) for s in (-1, 1)], k=0, rough=0)
    t.lump('#6A1430', ell((0, -.10, .60), (.47, .50, .36)), keep(half((0, -.10, 0), (0, 1, 0)), .05), k=.01, rough=0); t.lump('coral', ell((0, -.42, .72), (.24, .15, .20)), k=0, rough=0); t.lump('white', ell((0, -.125, .70), (.38, .075, .235)), k=0, rough=0); return t
def i_wow():
    t = Toy('wow'); t.yaw = -6; t.lump('yellow', ball((0, 0, 0), .90), rough=.003, paint=[('orange', [ell((-.64, -.16, .58), (.16, .12, .3)), ell((.64, -.16, .58), (.16, .12, .3))], .10)])
    t.lump('white', *[ell((s * .32, .20, .76), (.19, .23, .12)) for s in (-1, 1)], k=0, rough=0, mat='gloss'); t.lump('cocoa', *[ball((s * .31, .19, .86), .10) for s in (-1, 1)], k=0, rough=0, mat='gloss'); t.lump('#6A1430', ell((0, -.36, .80), (.18, .23, .08)), k=0, rough=0); t.lump('cocoa', *[tube(curve([(s * .32 - .14, .58, .66, .04), (s * .32, .66, .64, .045), (s * .32 + .14, .58, .66, .04)])) for s in (-1, 1)], k=0, rough=0); return t
def i_little():
    """For the littlest ones: an arrow with eyes."""
    t = Toy('little'); t.yaw = -8; c = '#FF5F7E'; d = np.array([.70, .714]); f = lambda q: (*(d * q), 0.)
    t.lump(c, cap(f(-.86), f(.42), .175), pil(f(.40), [(x * 2.15, y * 1.75) for x, y in HEAD], .10, .15, (0, 0, -44.4)), k=.06, rough=.004); t.lump('blush', pil(f(-.80), [(x * 1.5, y * 1.5) for x, y in VANE], .06, .09, (0, 0, -44.4)), k=0, rough=.004)
    E = ((-.03, .56), (.50, .04)); t.lump('white', *[ball((x, y, .26), .27) for x, y in E], k=0, rough=0, mat='gloss'); t.lump('cocoa', *[ball((x + .07, y + .06, .42), .145) for x, y in E], k=0, rough=0, mat='gloss'); t.lump('white', *[ball((x + .11, y + .14, .545), .05) for x, y in E], k=0, rough=0, mat='gloss'); return t
def i_sound():
    """A loudspeaker."""
    t = Toy('sound'); t.lump('sky', box((-.62, 0, 0), (.24, .30, .26), .08), k=0, rough=.004); t.lump('blue', cone((-.14, 0, 0), .26, .66, .30, .05, (0, 0, -90)), k=.02, rough=.004); t.lump('navy', cyl((.17, 0, 0), .52, .04, .03, (0, 0, 90)), k=0, rough=.002)
    t.lump('yellow', *[tube(curve([(x + r * math.cos(math.radians(d)), r * math.sin(math.radians(d)), 0, .085) for d in (-42, -20, 0, 20, 42)])) for x, r in ((.10, .50), (.10, .84))], k=0, rough=.002); return t
def i_open():
    """The chest when it opens: the lid falls back, gold and a star shine out."""
    t = Toy('open'); t.lump('brown', box((0, -.52, 0), (.84, .36, .52), .08), cut(box((0, -.16, 0), (.70, .16, .38), .05), .03), k=.02, rough=.008); t.lump('gold', *[box((x, -.52, 0), (.09, .38, .55), .03) for x in (-.52, .52)], cut(box((0, -.16, 0), (.74, .18, .42), .05), .02), k=0, rough=0, mat='gloss')
    b = math.radians(78); c = (0, -.10 + .52 * math.sin(b), -.52 + .52 * math.cos(b)); u = np.array([0, math.cos(b), -math.sin(b)]); q = tuple(np.array(c) + u * .02); t.lump('tan', cyl(c, .52, .84, .08, (0, 0, 90)), keep(half(q, tuple(-u)), .03), k=.02, rough=.008); t.lump('gold', *[tor((x, c[1], c[2]), .515, .07, (0, 0, 90)) for x in (-.52, .52)], keep(half(q, tuple(-u)), .02), k=0, rough=0, mat='gloss'); t.lump('brown', box(tuple(np.array(c) - u * .02), (.70, .40, .02), .015, (12, 0, 0)), k=0, rough=.006)
    t.lump('yellow', ell((0, -.24, 0), (.66, .24, .36)), *[cyl((x, y, z), .15, .035, .03, r) for x, y, z, r in ((-.36, .0, .10, (30, 0, 24)), (.30, .03, .14, (60, 0, -20)), (.02, .03, .24, (70, 0, 5)), (-.14, .06, -.08, (20, 0, -30)), (.46, -.06, -.04, (30, 0, 40)))], k=.02, mat='gloss', rough=0); t.lump('white', pil((.02, .34, .06), star5(.40, .54), .07, .13, (0, 0, 10)), k=.03, mat='light', rough=0); return t
def i_tower():
    """The tower with its hundred floors."""
    t = Toy('tower')
    for i, c in enumerate(('coral', 'yellow', '#6FE0B0', 'sky')):
        w, y = .50, -.80 + i * .40; t.lump(c, box((0, y, 0), (w, .19, w * .86), .07), k=0, rough=.004); t.lump('cream', box((0, y + .19, 0), (w + .055, .036, w * .86 + .055), .034), k=0, rough=.002)
        t.lump('navy', *[box((x, y - .01, w * .86), (.085, .105, .02), .075) for x in ((-.25, .25) if i % 2 else (0,))], k=0, rough=0)
    t.lump('sand', box((0, -.98, 0), (.74, .05, .66), .05), k=0, rough=.004); t.lump('red', cone((0, .80, 0), .54, .03, .24, .04), k=0, rough=.004); t.lump('cream', cap((0, 1.0, 0), (0, 1.40, 0), .035), k=0, rough=0); t.lump('gold', pil((.21, 1.28, 0), [(-.19, .13), (.22, .01), (-.19, -.13)], .03, .04), k=0, rough=0); return t
def i_gold():
    """The arrow of gold: it shines."""
    t = Toy('gold'); t.lump('violet', cyl((0, 0, -.22), .92, .07, .06, R9), k=0, rough=.004); t.lump('#5B3FD0', cyl((0, 0, -.13), .76, .03, .03, R9), k=0, rough=.004); arrow(t, -45, -.02, -.02, .14, 1.06, 'yellow', 'gold', 1.22)
    for x, y, r in ((-.52, .46, .24), (.56, -.46, .19), (-.10, .80, .13)): t.lump('white', pil((x, y, .16), star5(r, .34, 4), .03, .07), k=0, rough=0, mat='gloss')
    return t
def i_one():
    """One single heart."""
    t = i_heart(); t.name = 'one'; t.lump('white', pil((0, .02, .36), [(-.24, .24), (.06, .48), (.17, .48), (.17, -.46), (-.06, -.46), (-.06, .17), (-.17, .09)], .07, .06), k=0, rough=0, mat='gloss'); return t
def i_dice():
    """A die: any board, as often as one likes."""
    t = Toy('dice'); R = rotm((24, -34, 0)); q = lambda p: tuple(R @ np.array(p, 'f4')); d = .56
    t.lump('blue', box((0, 0, 0), (d + .04, d + .04, d + .04), .16, (24, -34, 0)), k=0, rough=.003, mat='gloss'); e = d + .035; a = .28
    P = [(x * a, y * a, e) for x, y in ((-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1))] + [(e, y * a, z * a) for y, z in ((-1, 1), (0, 0), (1, -1))] + [(x * a, e, z * a) for x, z in ((-1, 1), (1, -1))]
    t.lump('white', *[ball(q(p), .115) for p in P], k=0, rough=0, mat='gloss'); return t
ICONS = {k[2:]: v for k, v in list(globals().items()) if k.startswith('i_')}
def sober(c):
    """The same sign for the sober style: ivory, the warm and strong colours in gold."""
    r, g, b = [int(PAL.get(c, c)[i:i + 2], 16) / 255 for i in (1, 3, 5)]; mx, mn = max(r, g, b), min(r, g, b); s = 0 if mx == 0 else (mx - mn) / mx; warm = r >= g and r > b
    if mx < .45: return '#3A3D4A'
    if s < .28: return '#F4EDDC'
    return '#DDB35C' if warm else '#AEB4C6'
