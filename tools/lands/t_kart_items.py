"""What lies on the road and flies about in the kart races (5.0): golden arrows to collect, balloons with surprises, arrows that seek, honey, a magnet, a spring,
a storm cloud, the big golden arrow that carries a kart, the lamps of the start. Same shiny stuff as the cars (carkit.py); front = +z, up = +y."""
from carkit import *
S = (1, -1); UPV = (0, 1, 0); FRONT = (0, 0, 1)
sc = lambda P, k, l=None: [(x * k, y * (l or k)) for x, y in P]
def grow(P, d):                                          # the outline, moved out by d
    P = np.array(P, float); a = area(P); e = nrm(np.roll(P, -1, 0) - P); n = np.stack([e[:, 1], -e[:, 0]], 1) * np.sign(a); q = nrm(np.roll(n, 1, 0) + n); k = 1 / np.maximum(.35, (q * n).sum(1)); return P + q * (d * k)[:, None]
def coin():
    """A golden arrow, thick, with a polished rim: seen from both sides."""
    t = Car('i_coin'); P = rounded(sc(ARROW, 1.72), .10, 4); t.plate(P, .185, b=.075, c='#FFB91E', m=CHROME, lod=2)
    I = rounded(grow(sc(ARROW, 1.72), -.115), .05, 3); t.plate(I, .225, b=.030, c='#FFE28A', m=CHROME, lod=1); return t
def ball(c='#FF3D4E', d='white', name='i_ball'):
    """A balloon with an arrow on it: what is inside, nobody knows."""
    t = Car(name); b = t.shell(c, ell((0, .14, 0), (.70, .80, .70)), cap((0, -.40, 0), (0, -.70, 0), .34, .075), k=.26, share=3); t.rev([(-.86, .115), (-.80, .125), (-.755, .06), (-.70, .075)], (0, 0, 0), UPV, c, PAINT, 18, lod=1); t.ring((0, -.765, 0), .062, .020, UPV, 'white', PAINT, 16, 6, lod=1)
    for out in ((0, 0, 1), (0, 0, -1), (1, 0, 0), (-1, 0, 0)): p = V3(out) * .3 + (0, .16, 0); t.sign(b, [round_(36, .5)], p, out, .86, c=d, lift=.012, lod=2, reach=1.2, e=.14); t.sign(b, [np.array(rounded(ARROW, .04, 3))], p, out, .58, c=c, lift=.040, lod=2, reach=1.2, e=.10)
    t.tube([(0, -.85, 0), (.05, -.98, .02), (-.05, -1.12, -.02), (.04, -1.28, .02)], .016, 'white', DULL, 6, 5, lod=1); return t
def seeker(c='#F5263B', d='white', name='i_arrow', eyes=True):
    """An arrow that flies: feathers behind, a chrome tip, eyes that have found somebody."""
    t = Car(name); A = [(0, 1.0), (-.60, .36), (-.56, .24), (-.235, .34), (-.215, -.62), (.215, -.62), (.235, .34), (.56, .24), (.60, .36)]
    b = t.shell(c, ext((0, 0, 0), A, .10, .085, (90, 0, 0)), ell((0, .03, .30), (.30, .22, .42)), ell((0, 0, -.30), (.23, .17, .42)), k=.09, share=3, bands=[(d, [box((0, 0, -.13), (1, 1, .055), .001)]), (d, [box((0, 0, -.30), (1, 1, .055), .001)])])
    for q, r_ in ((0, 90), (1, -28), (-1, 208)):         # three feathers
        R = rotm((0, 0, r_)); E = rounded([(.10, -.30), (.52, -.52), (.56, -.92), (.40, -.96), (.10, -.74)], .05, 3); a = R @ np.stack([(1, 0, 0), (0, 0, 1), (0, -1, 0)], 1); t.plate(E, .034, (0, 0, 0), a, .016, d, PAINT, lod=2); t.plate(rounded([(.40, -.505), (.53, -.535), (.565, -.90), (.45, -.93)], .03, 3), .040, (0, 0, 0), a, .016, c, PAINT, lod=1)
    t.rev([(-.05, .165), (.02, .155), (.05, .10), (.03, .0001)], (0, 0, -.63), (0, 0, -1), SILVER, CHROME, 20, lod=2); t.rev([(-.005, .10), (.055, .0001)], (0, 0, -.64), (0, 0, -1), '#FFB23A', LAMP, 16, lod=1)
    if eyes:
        for q in S: p, n = V3((q * .135, .185, .46)), nrm(V3((q * .22, .62, .76))); F_ = turnto(n); t.add(m_ball((.115, .125, .060), 18), p, F_, 'white', PAINT, 2); t.add(m_ball((.055, .066, .034), 14), p + n * .042 + V3((-q * .018, .0, .012)), F_, INK, PAINT, 2); t.add(m_ball((.018, .018, .012), 8), p + n * .078 + V3((-q * .002, .024, .012)), F_, 'white', PAINT, 1); t.tube([p + n * .035 + F_ @ V3((-.12, .115 - .05 * q, 0)), p + n * .06 + F_ @ V3((0, .135, 0)), p + n * .035 + F_ @ V3((.12, .115 + .05 * q, 0))], .024, INK, DULL, 8, 4, lod=1)
    else: t.sign(b, [np.array(rounded(ARROW, .04, 3))], (0, .3, .32), UPV, .52, up=FRONT, c=d, lift=.005, lod=1, reach=1)
    return t
def honey():
    """A puddle of honey: thick, shiny, a few drops around it."""
    t = Car('i_honey'); r = np.random.default_rng(4); P = [ell((0, -.97, 0), (.62, .075, .58))]
    for i in range(9): a = i * .698 + .2; d = .50 + .10 * math.sin(i * 2.3); P.append(ell((d * math.cos(a), -.985, d * math.sin(a)), (.24 + .06 * math.sin(i * 1.7), .060, .22 + .05 * math.cos(i * 2.9))))
    t.shell('#F39A12', *P, ell((.10, -.93, -.05), (.30, .055, .26)), k=.10, share=3, bands=[('#FFC238', [ell((.05, -.93, -.05), (.44, .3, .40))])])
    for a, d, q in ((.4, .98, .085), (2.2, 1.0, .065), (3.6, .96, .10), (5.1, 1.0, .06)): t.ball((d * math.cos(a), -.985, d * math.sin(a)), (q, q * .38, q), '#F7A81E', PAINT, n=12, lod=1)
    [t.ball((x, y, z), q, '#FFE08A', PAINT, n=9, lod=1) for x, y, z, q in ((.22, -.885, .12, .030), (-.20, -.90, .20, .022), (.02, -.875, -.20, .026), (-.30, -.905, -.10, .018))]; return t
def pot():
    """The pot it comes from."""
    t = Car('i_pot'); t.rev([(-.86, .0001), (-.86, .46), (-.78, .56), (-.30, .68), (.10, .66), (.34, .54), (.40, .50), (.42, .55), (.56, .55), (.58, .50), (.56, .44)], (0, 0, 0), UPV, '#F6A21B', PAINT, 72, lod=2); t.rev([(.50, .47), (.52, .30), (.53, .0001)], (0, 0, 0), UPV, '#FFC23A', PAINT, 28, lod=1); b = t.shell('#F6A21B', ell((0, -.18, 0), (.66, .62, .66)), k=.05, share=.6); [t.sign(b, [round_()], (0, -.2, 0), o, .78, c='#FFF6DC', lift=.03, lod=1, reach=1.2, e=.16) for o in ((0, 0, 1), (0, 0, -1))]; [t.emblem(b, (0, -.2, 0), o, .50, c='#C96A10', lift=.042, reach=1.2, e=.14) for o in ((0, 0, 1), (0, 0, -1))]
    t.tube([(.40, .56, .22), (.46, .40, .28), (.50, .16, .32), (.49, .05, .32)], (.075, .07, .065, .085), '#FFB526', PAINT, 10, 5, lod=1); return t
def magnet():
    """A horseshoe, white tips to the front."""
    t = Car('i_magnet'); a = np.radians(np.linspace(180, 360, 25)); P = [(.46 * math.cos(x), 0, .46 * math.sin(x)) for x in a]; P = [(-.46, 0, .26)] + P + [(.46, 0, .26)]
    Q = rounded([(-.20, -.17), (.20, -.17), (.20, .17), (-.20, .17)], .07, 3); t.shell('#EE2A3C', *[box((q * .46, 0, .16), (.20, .17, .30), .06) for q in S], cut(box((0, 0, .6), (.262, 1, .60), .01), .02), tor((0, 0, 0), .46, .20, (0, 0, 0), .88), cut(box((0, 0, .5), (.262, 1, .5), .02), .02), k=.05, share=3)
    for q in S: t.box((q * .46, 0, .60), (.198, .172, .17), .055, None, 'white', PAINT, lod=2)
    return t
def spring():
    t = Car('i_spring'); q = np.linspace(0, 1, 241); t.tube(np.stack([.52 * np.cos(q * 5 * math.tau), -.80 + 1.5 * q, .52 * np.sin(q * 5 * math.tau)], 1), .085, '#FF7A2E', PAINT, 22, lod=2); [t.rev([(-.07, .0001), (-.07, .66), (-.02, .72), (.04, .70), (.07, .60), (.07, .0001)], (0, y, 0), UPV, c, m, 36, lod=2) for y, c, m in ((-.90, SILVER, CHROME), (.80, 'red', PAINT))]; return t
def cloud():
    """A little storm: dark puffs and a bolt."""
    t = Car('i_cloud'); t.shell('#5E6D94', ell((0, .12, 0), (.62, .42, .46)), ell((-.52, .02, .05), (.36, .30, .34)), ell((.54, .03, -.04), (.38, .31, .34)), ell((-.22, .36, -.05), (.38, .34, .34)), ell((.26, .42, .04), (.36, .34, .32)), ell((.02, .02, .30), (.40, .28, .26)), k=.07, m=DULL, share=3, bands=[('#8FA0C8', [box((0, 1.10, 0), (2, .60, 2), .1)])])
    Z = rounded([(.02, -.10), (.24, -.10), (.10, -.42), (.27, -.42), (-.13, -.98), (-.02, -.56), (-.18, -.56)], .02, 2); t.plate(Z, .055, (0, 0, .05), None, .022, '#FFD52E', LAMP, lod=2); return t
def ride():
    """The big golden arrow: a kart stands on it and nothing can stop it."""
    t = Car('i_gold'); A = [(0, 1.52), (-.98, .62), (-.92, .48), (-.44, .62), (-.44, -1.12), (.44, -1.12), (.44, .62), (.92, .48), (.98, .62)]
    b = t.shell('#FFBC24', ext((0, -.86, 0), A, .075, .070, (90, 0, 0)), k=.03, m=CHROME, share=3, bands=[('#FFF0B4', [ext((0, 0, 0), grow(A, -.13), 3, .0005, (90, 0, 0))])])
    LT = '#9FF6FF'; C_ = grow(A, -.07); C3 = [(x, -.772, z) for x, z in rounded(C_, .05, 3)]; t.tube(C3, .020, LT, LAMP, 7, close=True, lod=2)
    [t.sign(b, [np.array([(-.26, z - .10), (0, z + .10), (.26, z - .10), (.26, z + .02), (0, z + .22), (-.26, z + .02)])], (0, -.6, 0), UPV, 1, up=FRONT, c='#FF8A1E', lift=.006, lod=1, reach=.6) for z in (-.80, -.40, 0, .40)]
    [t.rev([(-.10, .10), (0, .12), (.03, .10), (.0, .085)], (x, -.86, -1.10), (0, 0, -1), GOLD, CHROME, 18, lod=1) for x in (-.24, .24)]; [t.rev([(0, .085), (.02, .0001)], (x, -.86, -1.12), (0, 0, -1), LT, LAMP, 14, lod=1) for x in (-.24, .24)]; return t
def turbo():
    """A bottle of speed: red, a white band with an arrow, a chrome valve, fire below."""
    t = Car('i_turbo'); b = t.shell('#F0263A', cap((0, .34, 0), (0, -.34, 0), .40, .40), k=.05, share=3, bands=[('white', [box((0, -.02, 0), (1, .24, 1), .01)])]); t.rev([(.70, .17), (.78, .19), (.86, .17), (.88, .12), (1.0, .12), (1.02, .0001)], (0, 0, 0), UPV, SILVER, CHROME, 26, lod=2); t.ring((0, .93, 0), .15, .035, UPV, GOLD, CHROME, 24, 8, lod=1); t.box((.16, .98, 0), (.13, .035, .05), .02, None, SILVER, CHROME)
    t.rev([(-.70, .17), (-.80, .22), (-.92, .26), (-.92, .22), (-.82, .16)], (0, 0, 0), UPV, SILVER, CHROME, 26, lod=2); [t.ring((0, y, 0), .402, .022, UPV, GOLD, CHROME, 36, 7, lod=1) for y in (.235, -.275)]
    for o in ((0, 0, 1), (0, 0, -1)): t.sign(b, [np.array(rounded(ARROW, .04, 3))], (0, -.02, 0), o, .40, c='#F0263A', lift=.006, lod=2, reach=1, e=.08)
    t.rev([(-.92, .20), (-1.05, .23), (-1.22, .15), (-1.42, .0001)], (0, 0, 0), UPV, '#FF9A1E', LAMP, 20, lod=2); t.rev([(-.92, .13), (-1.02, .14), (-1.14, .08), (-1.24, .0001)], (0, 0, .0), UPV, '#FFF0A8', LAMP, 16, lod=1); return t
def bubble():
    t = Car('i_bubble'); b = t.shell('#8ADCFF', ell((0, 0, 0), (.92, .92, .92)), share=3); t.sign(b, [np.array(rounded(ARROW, .04, 3))], (0, 0, 0), FRONT, .90, c='white', lift=.008, lod=2, reach=1.2, e=.14); t.sign(b, [np.array(rounded(ARROW, .04, 3))], (0, 0, 0), (0, 0, -1), .90, c='white', lift=.008, lod=2, reach=1.2, e=.14); return t
def podium():
    """Three steps for the three best: number, stripe and a red cloth on every one."""
    t = Car('i_podium')
    for x, top, c, d, n in ((0, .02, '#FFC01F', '#FFE28A', '1'), (-.68, -.30, '#C9D3EA', 'white', '2'), (.68, -.50, '#E8935A', '#FFC79E', '3')):
        h = (top + 1) / 2; w = .335 if x else .345; z = .36 if x else .40
        t.box((x, top - h, 0), (w, h, z), .035, None, c, PAINT, lod=2); t.box((x, top - .035, 0), (w + .018, .035, z + .018), .02, None, 'white', PAINT, lod=2); t.box((x, top + .006, 0), (w - .05, .012, z - .05), .008, None, '#D9213A', DULL, lod=2); t.box((x, -.965, 0), (w + .012, .035, z + .012), .018, None, INK, DULL, lod=1)
        t.sign(None, [round_(48)], (x, top - .28 if x == 0 else top - .24, z + .002), FRONT, .40 if x == 0 else .32, c='white', m=PAINT, lift=.003, lod=2); t.word(None, n, (x, top - .28 if x == 0 else top - .24, z + .002), FRONT, .27 if x == 0 else .21, c=INK, m=DULL, lift=.006, lod=2)
        for q in S: t.box((x + q * (w - .07), top - h, z + .001), (.012, h - .11, .004), .003, None, d, PAINT, lod=1)
    return t
def cup():
    """The golden cup with an arrow."""
    t = Car('i_cup'); G_ = '#FFB91E'
    t.rev([(-1.0, .0001), (-1.0, .46), (-.93, .47), (-.90, .44), (-.74, .40), (-.70, .37)], (0, 0, 0), UPV, '#1B2350', PAINT, 40, lod=2); t.rev([(-.70, .36), (-.67, .30), (-.62, .14), (-.44, .085), (-.36, .13), (-.32, .13), (-.29, .10), (-.22, .20), (-.08, .38), (.16, .50), (.50, .555), (.70, .565), (.745, .585), (.765, .56), (.75, .53), (.50, .50), (.16, .44), (-.05, .30), (-.14, .0001)], (0, 0, 0), UPV, G_, CHROME, 48, lod=2)
    for q in S: t.tube([(q * .54, .58, 0), (q * .80, .60, 0), (q * .94, .40, 0), (q * .84, .10, 0), (q * .58, -.06, 0), (q * .40, -.04, 0)], .045, G_, CHROME, 10, 6, lod=2)
    t.plate(rounded(sc(ARROW, .62), .035, 4), .10, (0, .30, .50), rotm((-7, 0, 0)), .03, '#FFF1B8', CHROME, lod=2); t.box((0, -.85, .43), (.20, .065, .012), .008, None, G_, CHROME, lod=1); return t
def glove():
    """A racing glove that holds the steering wheel, a right one: the rim of the wheel runs along y through the middle, x points out of the wheel, z to the driver. It ends in a soft roll, closed."""
    t = Car('i_glove'); W = nrm(V3((.12, -.84, .52))); w0 = V3((.052, -.030, .026)); at = lambda d: w0 + W * d; F_ = turnto(W); R = np.stack([F_[:, 2], F_[:, 0], F_[:, 1]], 1)
    g = t.shell('white', ell((.047, .000, .008), (.050, .074, .046)), ell((.052, -.028, .024), (.042, .046, .042)), cap(tuple(at(.0)), tuple(at(.055)), .044, .041, k=.03),
      *[q for y, r, a in ((.050, .0255, .06), (.002, .0270, 0), (-.045, .0245, -.05)) for q in (cap((.056, y * 1.02, -.014), (.018, y + a * .10, -.052), r, r * .98, k=.020), cap((.018, y + a * .10, -.052), (-.034, y + a * .16, -.037), r * .98, r * .92, k=.012), cap((-.034, y + a * .16, -.037), (-.042, y + a * .16, .004), r * .92, r * .80, k=.012))],
      cap((.050, -.004, .040), (.022, .042, .050), .0275, .0255, k=.022), cap((.022, .042, .050), (.002, .084, .044), .0255, .0215, k=.010), k=.018, m=CLOTH, share=3)
    # the end: a strap with a golden arrow, a thick soft roll with its seam, closed
    t.add(m_rev([(.040, .040), (.042, .0465), (.050, .0500), (.058, .0490), (.060, .044)], 34, 50), w0, R, INK, HIDE, 1); t.add(m_rev([(.056, .040), (.058, .050), (.064, .0585), (.074, .0640), (.086, .0650), (.097, .0605), (.106, .0510), (.111, .0370), (.113, .0200), (.1135, .0001)], 34, 60), w0, R, 'cream', HIDE, 2)
    a = np.arange(26) * math.tau / 26; [t.tube([w0 + R @ V3((x, r * math.cos(b), r * math.sin(b))) for x, r in ((.1005, .0585), (.1055, .0525))], .0017, '#B9A88A', CLOTH, 4, ends=False, lod=0) for b in a]
    o = turnto(nrm(V3((.86, .10, -.50)) - W * (nrm(V3((.86, .10, -.50))) @ W)), W); t.add(m_box((.015, .0095, .004), .003), at(.050) + o[:, 2] * .0500, o, GOLD, CHROME, 0)
    for y, a in ((.050, .06), (.002, 0), (-.045, -.05)): n = nrm(V3((.55, .12 * y / .05, -.83))); t.add(m_ball((.0195, .0200, .0085), 14), V3((.0445, y + a * .06, -.0405)) + n * .0195, turnto(n), INK, HIDE, 0)
    p = V3((.094, .004, .000)); [t.sign(g, [np.array(ARROW)], p, (1, .05, -.15), .046, c='cream', m=HIDE, lod=1, lift=.0022, e=.02, reach=.06)]
    t.line(g, [(-.030, .040), (-.012, .052), (.006, .046), (.018, .024)], (.05, -.006, .02), (.35, .0, 1), .0032, reach=.10, e=.008, up=UPV); return t
ITEMS = dict(i_glove=glove, i_turbo=turbo, i_bubble=bubble, i_coin=coin, i_ball=ball, i_ball2=lambda: ball('#1E8CF0', 'white', 'i_ball2'), i_ball3=lambda: ball('#FFB400', 'white', 'i_ball3'), i_ball4=lambda: ball('#22B45A', 'white', 'i_ball4'), i_arrow=seeker, i_blue=lambda: seeker('#1E78F0', 'white', 'i_blue', False), i_honey=honey, i_pot=pot, i_magnet=magnet, i_spring=spring, i_cloud=cloud, i_gold=ride, i_podium=podium, i_cup=cup)
# ---- four more surprises: the arrow that comes back, the paint balloon, the whirlwind, the snowball -----------------------------
def boomer():
    """An arrow bent in the middle, a head at both ends: thrown, it comes back."""
    t = Car('i_boomer')
    A = [(0, .46), (.46, .10), (.50, -.20), (.66, -.14), (.96, -.62), (.42, -.70), (.46, -.52), (.30, -.44), (0, -.06), (-.30, -.44), (-.46, -.52), (-.42, -.70), (-.96, -.62), (-.66, -.14), (-.50, -.20), (-.46, .10)]
    b = t.shell('#8B3DF0', ext((0, 0, 0), A, .10, .09, (90, 0, 0)), k=.06, share=3, bands=[('#FFD23A', [ext((0, 0, 0), grow(A, -.15), 2, .0005, (90, 0, 0))])])
    for o, up in ((UPV, FRONT), ((0, -1, 0), FRONT)): t.sign(b, [round_(36, .5)], (0, 0, .16), o, .30, up=up, c='white', lift=.012, lod=2, reach=.5, e=.05)
    for q in S:
        p = V3((q * .11, .125, .20)); n = V3((0, 1, 0)); F_ = turnto(n); t.add(m_ball((.085, .095, .045), 16), p, F_, 'white', PAINT, 2); t.add(m_ball((.042, .050, .028), 12), p + V3((-q * .012, .034, .014)), F_, INK, PAINT, 2); t.add(m_ball((.014, .014, .010), 8), p + V3((-q * .002, .060, .030)), F_, 'white', PAINT, 1)
    return t
def paint():
    """A balloon full of paint, fat and wobbly: where it bursts, everything is colourful."""
    t = Car('i_paint'); c = '#FF3FA4'
    b = t.shell(c, ell((0, -.08, 0), (.74, .68, .74)), ell((0, -.30, 0), (.70, .46, .70)), cap((0, .40, 0), (0, .74, 0), .30, .09), k=.22, share=3, bands=[('#27C8FF', [ell((.55, .30, .35), (.42, .34, .42)), ell((-.62, -.30, .10), (.36, .40, .36)), ell((.05, -.55, -.62), (.40, .36, .40))]), ('#FFD21E', [ell((-.40, .34, .45), (.30, .26, .30)), ell((.52, -.40, .40), (.28, .32, .28)), ell((-.15, .15, -.72), (.34, .30, .30))])])
    t.ring((0, .77, 0), .085, .030, UPV, c, PAINT, 18, 8, lod=1); t.rev([(.77, .06), (.90, .14), (.93, .11), (.86, .03), (.84, .0001)], (0, 0, 0), UPV, c, PAINT, 16, lod=1)
    for q in S:
        p, n = V3((q * .19, .06, .70)), nrm(V3((q * .25, .08, .96))); F_ = turnto(n); t.add(m_ball((.13, .15, .065), 18), p, F_, 'white', PAINT, 2); t.add(m_ball((.066, .080, .036), 14), p + n * .048 + V3((-q * .02, -.008, 0)), F_, INK, PAINT, 2); t.add(m_ball((.022, .022, .013), 8), p + n * .090 + V3((-q * .004, .028, 0)), F_, 'white', PAINT, 1)
    t.tube([(-.16, -.24, .70), (-.07, -.30, .72), (.07, -.30, .72), (.16, -.24, .70)], .024, INK, DULL, 8, 6, lod=2)
    return t
def whirl():
    """A little whirlwind: it spins round itself and lifts whoever stands in its way."""
    t = Car('i_whirl'); q = np.linspace(0, 1, 161)
    for k, (c, ph, r) in enumerate((('#BDEBFF', 0, .115), ('#FFFFFF', 2.1, .085), ('#6FC3F5', 4.2, .095))):
        rad = .10 + .74 * q ** 1.25; a = q * 3.1 * math.tau + ph
        t.tube(np.stack([rad * np.cos(a) + .10 * np.sin(q * 7) * (1 - q), -.95 + 1.68 * q, rad * np.sin(a)], 1), list(r * (.25 + .9 * np.sin(np.pi * np.clip(q * .9 + .06, 0, 1)) ** .5)) if False else r * .8, c, PAINT, 9, lod=2)
    t.shell('#9AD8FA', cap((0, -.80, 0), (0, .30, 0), .05, .22), k=.05, share=1.4)
    for s in S:
        p, n = V3((s * .15, .30, .46)), nrm(V3((s * .2, .1, 1))); F_ = turnto(n); t.add(m_ball((.105, .125, .06), 16), p, F_, 'white', PAINT, 2); t.add(m_ball((.052, .065, .034), 12), p + n * .044, F_, INK, PAINT, 2); t.add(m_ball((.018, .018, .012), 8), p + n * .080 + V3((0, .024, 0)), F_, 'white', PAINT, 1)
    for i, (c, a, y, rr) in enumerate((('#FFB400', 1.0, .55, .80), ('#FF5A6E', 3.3, .15, .66), ('#3DD06A', 5.0, -.30, .52))): t.plate(rounded(sc(ARROW, .32), .03, 3), .035, (rr * math.cos(a), y, rr * math.sin(a)), rotm((25 * (i - 1), -a * 57.3, 18)), .016, c, PAINT, lod=1)
    return t
def snow():
    """A snowball: it rolls and grows. Arrows are stuck in it from all it has met."""
    t = Car('i_snow'); r = np.random.default_rng(9); P = [ell((0, 0, 0), (.80, .80, .80))]
    for i in range(26): v = nrm(V3(r.normal(0, 1, 3))) * .68; q = .17 + .10 * r.random(); P.append(ell(tuple(v), (q, q, q)))
    t.shell('#EAF6FF', *P, k=.09, share=3, bands=[('#B9DCFF', [ell((0, -.75, 0), (.9, .42, .9))])])
    for v, c in (((.6, .7, .3), '#F5263B'), ((-.75, .25, -.55), '#1E8CF0'), ((-.2, -.5, .85), '#FFB400')):
        n = nrm(V3(v)); F_ = turnto(n); t.tube([n * .7, n * 1.12], .045, '#C98A4A', PAINT, 8, lod=2)
        for a in (0, 90): t.plate(rounded([(-.15, -.10), (0, .06), (.15, -.10), (.15, .06), (0, .22), (-.15, .06)], .02, 2), .022, tuple(n * 1.06), F_ @ np.stack([(math.cos(a / 57.3), math.sin(a / 57.3), 0), (0, 0, 1), (math.sin(a / 57.3), -math.cos(a / 57.3), 0)], 1), .010, c, PAINT, lod=1)
    for x, y, z, q in ((.30, .48, .70, .032), (-.52, .50, .52, .024), (.70, -.05, .52, .022), (.05, .86, -.20, .028)): t.ball((x, y, z), q, '#9FE8FF', LAMP, n=8, lod=1)
    return t
ITEMS.update(i_boomer=boomer, i_paint=paint, i_whirl=whirl, i_snow=snow)
