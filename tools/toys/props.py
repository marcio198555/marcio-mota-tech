"""The signs of the menus as props of an animated film: blender/venv/bin/python props.py OUTDIR [name …] [size=384] [spp=96] [sober=0|1] (see film.py for the stuffs and the light)
Then: python3 tools/toys/props_in.py OUTDIR puts them into game/assets/pics/i (family) and i/p (the sober style: ivory, slate and brushed gold)."""
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film
from film import *
RED, DRED, BLUE, DBLUE, SKY, DSKY, MINT, DMINT, VIO, DVIO, HON, DHON, CREAM, OAK, DOAK, NIGHT = '#F2364F', '#C51A3E', '#2F8CF4', '#1C5FD6', '#6CCBFF', '#3BA3EE', '#42D79C', '#1FA97A', '#9462F5', '#6538CE', '#FFC02A', '#FB9410', '#FFF2D8', '#BE7A3E', '#7A431C', '#2B3168'
SOBER = False
def warm(c): r, g, b = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]; mx, mn = max(r, g, b), min(r, g, b); return mx, 0 if mx == 0 else (mx - mn) / mx, r >= g and r > b
def S(kind, color=None, **k):
    """A stuff; in the sober style the same thing in ivory, slate and gold."""
    if not SOBER: return stuff(kind, color, **k)
    if kind in ('gold',): return stuff('gold', '#E9C57A', rough=.30)
    if kind in ('steel', 'glass', 'ice'): return stuff('steel', '#B9BFD0') if kind != 'glass' else stuff('glass', color)
    if kind == 'wood': return stuff('enamel', '#474C5E', deep='#353949', rough=.4)
    if kind == 'glow': return stuff('glow', '#FFE2A0', **k)
    if kind in ('vane', 'paper'): return stuff(kind, '#F6EFDF')
    v, s, w = warm(color) if color else (1, 0, True)
    if v < .5: return stuff('enamel', '#3C4152', deep='#2E3242', rough=.4)
    if s < .3: return stuff('enamel', '#F6EFDF', deep='#E8DDC6', rough=.3)
    return stuff('gold', '#E9C57A', rough=.30) if w else stuff('enamel', '#9FA8C2', deep='#828BA8', rough=.35)
en = lambda c, d=None, **k: S('enamel', c, deep=d or c, **k)
def star5(r, z=.0, at=(0, 0), m=None, t=.3, turn=0): return puff(fillet(star(r, .54), r * .12), r * t, m or S('gold'), (at[0], at[1], z), (0, 0, turn), ridge=.3, res=r * .03)
def spark(r, at, m): return puff(fillet(star(r, .30, 4), r * .05), r * .26, m, at, res=r * .035, ridge=.3)
def heart(k=1): return [(16 * math.sin(t) ** 3 / 17.5 * k, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t) + 2) / 17.5 * k) for t in np.linspace(0, 2 * math.pi, 90)[:-1]]
def blob(r, seed, n=9, w=.28, sx=1, sy=1): q = random.Random(seed); return fillet([(r * sx * (1 + w * (q.random() - .5) * 2) * math.cos(a), r * sy * (1 + w * (q.random() - .5) * 2) * math.sin(a)) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1]], r * .5, 6)
def sheet(w, h, fn, m, nx=48, ny=30, t=.03, mats=None):
    """A piece of cloth: fn(u, v) → (x, y, z); mats(u, v) → which stuff."""
    def f(b):
        V = [[b.verts.new(P(*fn(i / nx, j / ny))) for i in range(nx + 1)] for j in range(ny + 1)]
        for j in range(ny):
            for i in range(nx): q = b.faces.new([V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]]); q.material_index = mats((i + .5) / nx, (j + .5) / ny) if mats else 0
    o = obj(bm_mesh(f), m); o.modifiers.clear(); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = t; q.offset = 0; q = o.modifiers.new('u', 'SUBSURF'); q.levels = q.render_levels = 1; return o


# ---------------------------------------------------------------- places of the game
def p_worlds():
    sea, land, sand, back = S('paper', '#8ED4F7'), S('paper', '#6FCB74'), S('paper', '#FFE2A2'), S('paper', '#FFF4DC')
    for i, x in enumerate((-.605, 0, .605)):
        with put((x, -.10, -.02), (0, (24, -24, 24)[i], 0)):
            plate(rounded(.335, .76, .03), .045, back, r=.012); plate(rounded(.30, .70, .03), .02, sea, (0, 0, .034), r=.006)
            [plate(blob(r, sd, sx=sx, sy=sy), .03, m, (dx, dy, .055), r=.01) for r, sd, sx, sy, dx, dy, m in (((.27, 3, .85, 1.3, -.02, .24, land), (.15, 5, 1., .7, .06, -.42, sand)), ((.26, 7, .95, 1.15, .0, -.34, land), (.12, 8, 1, .8, -.10, .40, land)), ((.27, 11, .9, 1.35, .02, .20, land), (.15, 12, 1., .8, -.05, -.42, land)))[i]]
            if i < 2: stitches([(-.24, -.10 if i == 0 else -.20, .085), (-.05, -.20 if i == 0 else -.12, .085), (.10, -.14 if i == 0 else .0, .085), (.27, -.20 if i == 0 else .06, .085)], en(RED), step=.115, r=.024, closed=False)
    with put((.36, .06, .30), (0, 0, -8), 1.02): lathe(soft([(0, -.06), (.03, -.05), (.13, .22), (.30, .46), (.34, .66), (.26, .86), (.10, .95), (0, .96)], 2), en(RED, DRED)); ball((.155, .155, .09), en(CREAM), (0, .64, .285))
def frond(l, w, m, loc, yaw, drop=.55, lift=.25):
    def fn(u, v): e = (1 - (2 * v - 1) ** 2); s = u * l; h = lift * math.sin(u * math.pi * .55) - drop * u ** 2.2; k = w * (math.sin(math.pi * min(1, u * 1.02) ** .62) ** .8 + .02) * (1 + .10 * math.sin(u * 46)); return (s, h - abs(2 * v - 1) * .10 * w / .2 * u, (2 * v - 1) * k)
    with put(loc, (0, yaw, 0)): sheet(1, 1, fn, m, 60, 8, .03)
def p_island():
    lathe(soft([(0, -.92), (.80, -.92), (.97, -.84), (.97, -.76), (.80, -.70), (0, -.70)], 2), S('jelly', '#4CC3F4') if not SOBER else S('enamel', '#9FA8C2')); torus(.74, .035, S('clay', '#FFFFFF'), (0, -.70, 0)); ball((.68, .22, .60), S('clay', '#FFDFA0', bump=.25), (0, -.68, 0)); ball((.40, .20, .34), S('leaf', '#66C04C', dark='#3C8E3A'), (-.24, -.52, -.04)); ball((.22, .12, .2), S('leaf', '#7CD05C', dark='#4AA244'), (.40, -.56, -.08))
    T = [(.02, -.56, .06), (.10, -.25, .06), (.12, .08, .05), (.04, .40, .04)]; tube(T, .10, S('wood', '#C68C52', dark='#8A5426', along='y'), taper=[1.25, 1., .85, .72])
    for c, d in along([tuple(p) for p in T], .115): torus(.088, .022, S('wood', '#A86C36', dark='#6C3E1A'), tuple(c), (0, 0, -math.degrees(math.atan2(d.x, d.y))))
    lf = S('leaf', '#4FB843', dark='#1F7A34')
    for a, l, dr in ((-20, .86, .62), (38, .80, .50), (96, .74, .55), (150, .84, .60), (205, .88, .55), (268, .80, .72), (318, .84, .75)): frond(l, .155, lf, (.03, .44, .04), a, dr, .30)
    [ball(.095, S('wood', '#8A5426', dark='#4E2A10'), q) for q in ((.12, .35, .14), (-.05, .33, .13))]
def p_missions():
    with put((-.10, -.08, 0), (0, 0, 0)):
        for r, h, z, m in ((.90, .24, -.10, en(RED, DRED)), (.68, .06, .04, en(CREAM)), (.46, .06, .07, en(RED, DRED)), (.22, .06, .10, S('gold'))): cyl(r, h, m, (0, 0, z), (90, 0, 0), e=.03)
        torus(.90, .045, S('wood', OAK, dark=DOAK), (0, 0, .02), (90, 0, 0))
    d = Vector((-.60, -.60, -.62)).normalized(); 
    with put(M=Matrix.Translation(P(.36, .40, .62)) @ to(tuple(d))): arrow(S('wood', '#D59A5C', dark='#9A5E2C', along='y'), S('steel'), S('vane', '#FFE9C2') if not SOBER else S('vane'), l=.86, s=.86, band=S('gold'))
def p_trophy():
    g = S('gold'); lathe(soft([(0, -.66), (.30, -.66), (.32, -.60), (.15, -.50), (.09, -.36), (.16, -.28), (.10, -.21), (.20, -.14), (.44, .06), (.57, .36), (.61, .66), (.68, .74), (.66, .80), (.58, .78), (.53, .40), (.38, .12), (0, .02)], 2), g)
    cyl(.40, .24, S('wood', '#8A4B24', dark='#4C230D'), (0, -.83, 0), r2=.35, e=.035); plate(rounded(.20, .062, .03), .03, g, (0, -.83, .385), (-10, 0, 0), r=.012); [tube([(s * .56, .62, 0), (s * .86, .70, 0), (s * .98, .44, 0), (s * .84, .14, 0), (s * .46, .04, 0)], .058, g) for s in (-1, 1)]
    with put((0, .40, .53), (-14, 0, 0)): star5(.25, 0, m=en('#FFF6E0'), t=.32)
def p_stats():
    box((1.96, .15, .74), S('wood', OAK, dark=DOAK), (0, -.88, 0), r=.05)
    for x, h, c, d in ((-.60, .62, SKY, DSKY), (0, 1.06, MINT, DMINT), (.60, 1.58, RED, DRED)): box((.44, h, .44), en(c, d), (x, -.80 + h / 2, 0), r=.13, seg=8); torus(.0, .0, en(c)) if False else None; box((.46, .06, .46), S('gold'), (x, -.775, 0), r=.028)
def p_duel():
    w = S('wood', '#D59A5C', dark='#9A5E2C', along='y')
    with put((0, 0, -.16)): arrow(w, S('steel'), S('vane', '#58AEFF') if not SOBER else S('vane'), rot=(0, 0, -45), l=1.24, s=1.02, band=en(BLUE, DBLUE))
    with put((0, 0, .16)): arrow(w, S('gold'), S('vane', '#FF6A7E') if not SOBER else S('vane'), rot=(0, 0, 45), l=1.24, s=1.02, band=en(RED, DRED))
def p_daily(blank=False):
    for i in range(4): box((1.62, 1.40, .05), S('paper', '#FFFBF0'), (0, -.14 - i * .012, .08 - i * .07), r=.022)
    box((1.70, .42, .34), S('leather', RED, dark=DRED), (0, .56, -.02), r=.10); stitches([(-.74, .40, .155), (.74, .40, .155)], S('paper', '#FFF0D0'), step=.105, r=.014, closed=False)
    for x in (-.42, .42): tube([(x, .60, .16), (x, .84, .20), (x, .98, .02), (x, .86, -.18), (x, .64, -.16)], .05, S('gold')); cyl(.085, .04, S('gold'), (x, .60, .15), (90, 0, 0), e=.015)
    if not blank: star5(.46, .115, (0, -.26), t=.34)
def p_day(): p_daily(True)
def p_images():
    g = S('gold'); plate(rounded(.98, .80, .12), .20, g, (0, .04, 0), r=.07, holes=[rounded(.74, .56, .06)[::-1]]); plate(rounded(.80, .62, .07), .10, S('wood', '#8A4B24', dark='#4C230D'), (0, .04, .0), r=.03, holes=[rounded(.70, .52, .05)[::-1]]); [ball(.06, g, (x, y + .04, .10)) for x in (-.86, .86) for y in (-.68, .68)]
    box((1.5, 1.14, .04), S('clay', '#8FD6FF'), (0, .04, -.04), r=.01); ball((.15, .15, .06), en(HON, DHON), (-.38, .32, .0)); ball((.46, .34, .07), S('leaf', '#7CD05C', dark='#48A244'), (.34, -.42, -.01)); ball((.52, .30, .07), S('leaf', '#4FB843', dark='#2A8038'), (-.30, -.48, .01)); [ball((r, r * .72, .05), S('clay', '#FFFFFF'), (x, y, .0)) for r, x, y in ((.12, .28, .34), (.09, .16, .31), (.09, .41, .31))]
    with put((.66, -.52, .34), (0, 0, 38), .92): brush(en(RED, DRED), en(MINT, DMINT))
def brush(tip, handle):
    lathe(soft([(0, -.70), (.035, -.70), (.075, -.30), (.055, .10), (.07, .22), (0, .22)], 2), handle, n=48); lathe(soft([(0, .20), (.082, .20), (.095, .34), (.09, .46), (0, .46)], 2), S('steel'), n=48); lathe(soft([(0, .44), (.10, .46), (.135, .62), (.10, .82), (.02, .98), (0, .99)], 2), tip, n=48)
def p_tower():
    ok = S('wood', '#E2AE70', dark='#A86C36'); box((1.42, .12, 1.10), ok, (0, -.98, 0), r=.05)
    for i, (c, d) in enumerate(((RED, DRED), (HON, DHON), (MINT, DMINT), (SKY, DSKY))):
        w, y = 1.02 - i * .06, -.735 + i * .38; box((w, .33, w * .84), en(c, d, rough=.3), (0, y, 0), r=.06); box((w + .16, .06, w * .84 + .16), ok, (0, y + .19, 0), r=.028)
        for x in ((-.26, .26) if i % 2 else (0,)): plate([(-.095, -.11), (.095, -.11), (.095, .03), (.067, .09), (0, .125), (-.067, .09), (-.095, .03)], .04, S('glow', '#FFD98A', power=2.2), (x, y - .01, w * .42 + .005), r=.01); torus(.0, .0, ok) if False else None
    lathe([(.0, .0), (.62, .0), (.64, .03), (.60, .06), (.30, .30), (.06, .47), (0, .50)], en(RED, DRED), (0, .62, 0), n=8 if False else 64); ball(.075, S('gold'), (0, 1.12, 0)); tube([(0, 1.10, 0), (0, 1.48, 0)], .022, S('gold'), smooth=False)
    sheet(1, 1, lambda u, v: (.02 + .36 * u, 1.46 - .13 * (1 - (1 - u) * .0) + (.115 - .115 * u) * (2 * v - 1), .03 * math.sin(u * 6)), S('satin', HON, dark=DHON), 14, 6, .015)
def p_trail(): pass
# ---------------------------------------------------------------- rewards
def p_star(): star5(1.04, 0, (0, -.05), S('gold', '#FFE48A') if not SOBER else None, t=.40)
def p_heart(): puff(heart(), .46, en(RED, DRED), (0, .02, 0), (0, -8, 0))
def p_one():
    p_heart(); text('1', 1.05, .16, S('gold'), (.02, .0, .47), (-4, -8, 0), r=.035)
def p_gift():
    c, r = S('paper', '#FF6F7E') if not SOBER else S('enamel', '#F6EFDF'), S('satin', HON, dark=DHON) if not SOBER else S('gold')
    with put((0, -.06, 0), (10, -26, 0)):
        box((1.22, 1.0, 1.10), c, (0, -.36, 0), r=.05); box((1.38, .30, 1.26), en(RED, DRED, rough=.35), (0, .22, 0), r=.06); box((.28, 1.02, 1.14), r, (0, -.36, 0), r=.02); box((.29, .32, 1.29), r, (0, .22, 0), r=.03); box((1.41, .32, .28), r, (0, .22, 0), r=.03); box((1.25, 1.02, .28), r, (0, -.36, 0), r=.02)
        [ball(.052, S('paper', '#FFE3DD'), (x, y, .545), s=1) for x in (-.44, .44) for y in (-.62, -.16)]; [ball((.052, .052, .02), S('paper', '#FFE3DD'), (x, -.39, .55)) for x in (-.30, .30)]
        for s in (-1, 1): sheet(1, 1, lambda u, v, s=s: (s * (.05 + .46 * math.sin(math.pi * u) ** .9 * (.72 + .28 * u)), .42 + .46 * math.sin(2 * math.pi * u * .5 + .0) * (1 - .25 * u) * (1.0 if u < .5 else .86) + (.0 if u < .5 else -.05), (v - .5) * .30 + (.10 if u < .5 else .20) * math.sin(math.pi * u)), r, 40, 8, .03)
        ball((.13, .13, .15), r, (0, .46, .06))
def coins(P_, n=3):
    for x, y, z, a, b in P_: 
        with put((x, y, z), (a, 0, b)): cyl(.17, .05, S('gold'), e=.02); torus(.12, .014, S('gold'), (0, .025, 0))
def chest(open_=0.):
    w, dw, g = S('wood', '#B8712F', dark='#74401A'), S('wood', '#8A4B20', dark='#4A2410'), S('gold')
    with put((0, -.10, 0), (13, -26, 0)):
        for i in range(3): y = -.70 + i * .235; box((1.66, .225, .07), w, (0, y, .52), r=.03); [box((.07, .225, .98), w, (s * .80, y, 0), r=.03) for s in (-1, 1)]; box((1.66, .225, .07), w, (0, y, -.52), r=.03)
        box((1.56, .10, .98), dw, (0, -.80, 0), r=.03)
        for x in (-.58, .58): box((.17, .72, .09), g, (x, -.46, .545), r=.035); [ball(.036, g, (x, y, .60)) for y in (-.72, -.46, -.22)]
        box((1.76, .09, 1.16), g, (0, -.115, 0), r=.035) if not open_ else [box(q, g, l, r=.035) for q, l in (((1.76, .09, .10), (0, -.115, .53)), ((1.76, .09, .10), (0, -.115, -.53)), ((.10, .09, 1.14), (.83, -.115, 0)), ((.10, .09, 1.14), (-.83, -.115, 0)))]
        with put((0, -.06, -.53), (-open_, 0, 0)):
            with put((0, 0, .53)):
                n = 9; R0 = .54
                for i in range(n): a = math.radians(3 + 174 * (i + .5) / n); box((1.66, .205, .07), w, (0, R0 * math.sin(a) * .94, R0 * math.cos(a)), (-math.degrees(a), 0, 0), r=.026)
                for s in (-1, 1): plate([(R0 * math.cos(a), R0 * .94 * math.sin(a)) for a in np.linspace(0, math.pi, 25)], .07, dw, (s * .775, 0, 0), (0, 90, 0), r=.02)
                for x in (-.58, .58):
                    for a in np.linspace(.10, math.pi - .10, 17): box((.17, .125, .08), g, (x, (R0 + .035) * .94 * math.sin(a), (R0 + .035) * math.cos(a)), (-math.degrees(a), 0, 0), r=.03)
                    [ball(.034, g, (x, (R0 + .085) * .94 * math.sin(a), (R0 + .085) * math.cos(a))) for a in (.5, 1.2, 1.94, 2.64)]
                plate(rounded(.17, .19, .06), .10, g, (0, -.02, .575), r=.03); cyl(.052, .03, en('#3A1B10'), (0, .0, .635), (90, 0, 0), e=.01); box((.045, .12, .02), en('#3A1B10'), (0, -.07, .635), r=.01)
        if open_:
            ball((.72, .30, .42), S('gold'), (0, -.24, 0)); coins([(-.42, .02, .16, 28, 18), (.34, .04, .20, 58, -16), (.02, .10, .18, 72, 6), (-.18, .12, -.10, 24, -24), (.52, .0, -.04, 34, 34), (-.58, -.04, -.02, 40, 40), (.16, .14, -.16, 12, 10)])
            lamp((0, .28, .0), 14 * min(1, open_ / 40), '#FFC65A', .2)
            star5(.36, .0, (0, -.18 + .70 * min(1, max(0, (open_ - 5) / 50)) ** .8), t=.3); ball((.13, .16, .13), S('jelly', '#FF4D68') if not SOBER else en('#F6EFDF'), (-.44, .20, .06), (20, 10, 20)); ball((.12, .14, .12), S('jelly', '#48B4FF') if not SOBER else en('#9FA8C2'), (.50, .20, .10), (10, 0, -20))
def p_chest(): chest()
def p_open(): chest(74)
def p_key():
    g = S('gold')
    with put((-.02, .02, 0), (0, 0, 45), 1.02):
        [torus(.20, .075, g, (x, y, 0), (90, 0, 0)) for x, y in ((-.21, .66), (.21, .66), (0, .98))]; ball(.12, en(RED, DRED), (0, .76, .02)); lathe(soft([(0, .50), (.10, .50), (.17, .44), (.10, .38), (.085, .30), (.13, .25), (.085, .20), (.085, -.98), (.11, -1.02), (.06, -1.08), (0, -1.08)], 2), g)
        box((.40, .13, .13), g, (.20, -.62, 0), r=.03); box((.40, .13, .13), g, (.20, -.90, 0), r=.03); box((.13, .40, .13), g, (.36, -.76, 0), r=.03)
def lock(a=0, lift=0, turn=0):
    g = S('gold'); st = S('steel')
    with put((0, lift, 0), (0, turn, a)): tube([(-.40, -.12, 0), (-.40, .30, 0), (-.40, .76, 0), (0, .98, 0) if False else (-.18, 1.02, 0), (.18, 1.02, 0), (.40, .76, 0), (.40, .30, 0), (.40, -.12 if not lift else .22, 0)], .125, st)
    with put((0, -.40, 0)): plate(rounded(.70, .56, .20), .52, g, r=.10, seg=8); plate(rounded(.56, .42, .14), .06, S('leather', '#8E4A2A', dark='#6A3018'), (0, 0, .255), r=.02); plate(rounded(.60, .46, .16), .05, g, (0, 0, .262), r=.02, holes=[rounded(.53, .39, .12)[::-1]]); [ball(.045, g, (x, y, .285)) for x in (-.44, .44) for y in (-.30, .30)]; cyl(.17, .06, g, (0, .06, .285), (90, 0, 0), e=.02); cyl(.085, .05, en('#2A120A'), (0, .08, .31), (90, 0, 0), e=.01); plate([(-.035, .06), (.035, .06), (.065, -.20), (-.065, -.20)], .05, en('#2A120A'), (0, .0, .312), r=.01)
def p_lock(): lock()
def p_unlock():
    with put((-.08, -.06, 0), (0, 0, 0), .93): lock(0, .22, 38)
def p_medal():
    for s, c, d in ((-1, BLUE, DBLUE), (1, RED, DRED)): sheet(1, 1, lambda u, v, s=s: (s * (.06 + .46 * u) + (v - .5) * .40 * .92, .02 + .98 * u + s * (v - .5) * -.40 * .42, -.05 * s - .04 + .03 * math.sin(u * 5)), S('satin', c, dark=d) if not SOBER else en('#F6EFDF' if s > 0 else '#474C5E'), 20, 8, .035)
    g = S('gold'); cyl(.62, .16, g, (0, -.34, .08), (90, 0, 0), e=.05); torus(.54, .045, g, (0, -.34, .17), (90, 0, 0)); star5(.40, .16, (0, -.33), en('#FFF6E0'), t=.26); torus(.10, .035, g, (0, .30, .06), (90, 0, 0))
def p_shield():
    Q = fillet([(0, .98), (.40, .80), (.84, .74), (.82, .06), (.54, -.52), (0, -.98), (-.54, -.52), (-.82, .06), (-.84, .74), (-.40, .80)], .16); plate(Q, .22, S('gold'), r=.09, seg=8); puff([(x * .80, y * .80 + .01) for x, y in Q], .16, en(BLUE, DBLUE), (0, 0, .10), res=.03); star5(.40, .24, (0, .06), t=.26, m=en('#FFF6E0'))
def p_cup():
    g = S('gold'); n, k = 240, 14
    def f(b):
        top = lambda a: .34 + .50 * (1 - math.sqrt((1 - 2 * abs(((a / (2 * math.pi) * 6 + .5) % 1) - .5)) ** 2 * .9 + .004)) ** .8; V = []
        for sg in (1, -1):
            rows = []
            for j in range(k + 1): v = j / k; rows.append([b.verts.new(P((.66 + .17 * v * top(a) + sg * .035) * math.sin(a), -.42 + v * top(a), (.66 + .17 * v * top(a) + sg * .035) * math.cos(a))) for a in np.linspace(0, 2 * math.pi, n + 1)[:-1]])
            V.append(rows)
        for i in range(n):
            q = (i + 1) % n
            for j in range(k): b.faces.new([V[0][j][i], V[0][j][q], V[0][j + 1][q], V[0][j + 1][i]]); b.faces.new([V[1][j][i], V[1][j + 1][i], V[1][j + 1][q], V[1][j][q]])
            b.faces.new([V[0][k][i], V[0][k][q], V[1][k][q], V[1][k][i]]); b.faces.new([V[0][0][i], V[1][0][i], V[1][0][q], V[0][0][q]])
    with put((0, -.12, 0), (12, 14, 0), 1.04):
        obj(bm_mesh(f), g); torus(.68, .075, g, (0, -.40, 0)); torus(.695, .05, g, (0, -.10, 0)); lathe([(.64, -.42), (.63, -.10), (.58, .10), (.46, .26), (.26, .36), (0, .39)], S('felt', '#D22A48') if not SOBER else S('felt', '#474C5E'))
        for i in range(6): a = 2 * math.pi * (i + .5) / 6; ball(.135, en(('#FFF6E0')), (.81 * math.sin(a), .46, .81 * math.cos(a)))
        for i, c in enumerate((RED, SKY, MINT) * 4): a = 2 * math.pi * (i + .5) / 12; ball((.085, .085, .06), S('jelly', c) if not SOBER else en('#F6EFDF' if i % 2 else '#474C5E'), (.70 * math.sin(a), -.25, .70 * math.cos(a)), (0, math.degrees(a), 0))
def p_gold():
    cyl(.96, .12, S('felt', '#5B35C8') if not SOBER else en('#3C4152'), (0, 0, -.22), (90, 0, 0), e=.04); torus(.94, .06, S('gold'), (0, 0, -.18), (90, 0, 0)); [spark(r, (x, y, -.08), en('#FFF6E0')) for x, y, r in ((-.52, .44, .23), (.50, -.52, .19), (-.16, .74, .12), (.70, -.16, .10))]
    arrow(S('gold'), S('gold'), S('gold'), (0, 0, .16), (0, 0, -45), l=1.12, s=1.30)
def p_flame():
    Q = [(0, 1.0), (.16, .66), (.44, .36), (.62, -.08), (.62, -.46), (.40, -.82), (0, -.96), (-.40, -.82), (-.62, -.46), (-.60, -.02), (-.46, .30), (-.34, .10), (-.18, .40), (-.12, .76)]; o = N('fire').set(Base_Color='#FF6A1A', Emission_Color='#FF5A10', Emission_Strength=.55, Subsurface_Weight=.6, Subsurface_Radius=(.4, .15, .05), Coat_Weight=1., Coat_Roughness=.08, Roughness=.3) if not SOBER else None
    if o: g = o.new('TexCoord'); s = o.new('SeparateXYZ'); o.link(g.outputs['Object'], s.inputs[0]); r = o.ramp(o.math('ADD', o.math('MULTIPLY', s.outputs[2], .5), .5), [(.0, '#E8321E'), (.45, '#FF6F1A'), (.95, '#FFB21F')]); o.link(r, o.b.inputs['Base Color']); o.link(r, o.b.inputs['Emission Color'])
    puff(fillet(Q, .10), .40, o.m if o else S('gold'), res=.03); puff(fillet([(.02, .22), (.22, -.12), (.34, -.44), (.20, -.76), (0, -.84), (-.22, -.76), (-.34, -.46), (-.20, -.16)], .10), .20, S('glow', '#FFE066', power=1.5) if not SOBER else en('#F6EFDF'), (0, -.02, .30), res=.025)
def p_perfect(): spark(.92, (-.14, -.12, 0), S('gold')); spark(.42, (.62, .62, .1), S('ice') if not SOBER else en('#F6EFDF')); spark(.28, (.72, -.62, .08), en(RED, DRED))
def p_blitz():
    m = N('bolt').set(Base_Color='#FFC21F', Emission_Color='#FFC400', Emission_Strength=.42, Coat_Weight=1., Coat_Roughness=.05, Roughness=.3, Subsurface_Weight=.4, Subsurface_Radius=(.4, .2, .05)) if not SOBER else None
    if m: g = m.new('TexCoord'); s = m.new('SeparateXYZ'); m.link(g.outputs['Object'], s.inputs[0]); r = m.ramp(m.math('ADD', m.math('MULTIPLY', s.outputs[2], .5), .5), [(.02, '#FFA012'), (.42, '#FFD21C'), (.9, '#FFF59A')]); m.link(r, m.b.inputs['Base Color']); m.link(r, m.b.inputs['Emission Color'])
    puff(fillet([(.20, 1.02), (-.60, -.10), (-.10, -.08), (-.26, -1.02), (.62, .24), (.12, .22), (.50, 1.02)], .10), .26, m.m if m else S('gold'), (0, 0, 0), (0, -10, 0), res=.026, ridge=.35)
# ---------------------------------------------------------------- things
def p_arrow(): arrow(S('wood', '#D59A5C', dark='#9A5E2C', along='y'), S('gold'), S('vane', '#FFF1D6'), rot=(0, 0, -45), l=1.18, s=1.28)
def p_hint():
    m = N('bulb').set(Base_Color='#FFC94A', Transmission_Weight=.92, Roughness=.06, IOR=1.18, Coat_Weight=1., Coat_Roughness=.02, Emission_Strength=.62); f = m.new('LayerWeight', Blend=.42); m.link(m.ramp(f.outputs['Facing'], [(.0, '#FFE27A'), (.5, '#FFB31F'), (1., '#F07C08')]), m.b.inputs['Emission Color']); m = m.m
    lathe(soft([(0, -.42), (.20, -.42), (.25, -.28), (.36, -.08), (.56, .16), (.64, .44), (.56, .74), (.34, .94), (0, 1.02)], 3), m); s = S('steel') if not SOBER else S('gold'); lathe(soft([(0, -1.0), (.10, -1.0), (.14, -.92), (.25, -.86), (.25, -.46), (.28, -.42), (0, -.42)], 2), s); [torus(.262, .042, s, (0, y, 0), (0, 0, 7)) for y in (-.52, -.64, -.76)]
    tube([(-.11, -.40, .0), (-.14, .02, 0), (-.27, .30, .0), (-.20, .52, 0), (-.08, .34, 0), (.0, .56, 0), (.08, .34, 0), (.20, .52, 0), (.27, .30, 0), (.14, .02, 0), (.11, -.40, 0)], .034, stuff('glow', '#FFF3C4', power=16.)); ball(.30, stuff('glow', '#FFE08A', power=1.15), (0, .42, -.12))
def p_clock():
    c = en(RED, DRED); g = S('gold'); k = en(NIGHT)
    with put((0, -.08, 0), (0, -12, 0)):
        cyl(.82, .44, c, (0, 0, -.06), (90, 0, 0), e=.14); torus(.71, .085, c, (0, 0, .16), (90, 0, 0)); torus(.655, .030, g, (0, 0, .215), (90, 0, 0)); cyl(.66, .06, S('paper', '#FFFBF0'), (0, 0, .180), (90, 0, 0), e=.01)
        for i in range(12): a = math.pi / 6 * i; ball(.052 if i % 3 == 0 else .030, k, (.52 * math.sin(a), .52 * math.cos(a), .212))
        for a, l, r in ((0, .40, .058), (112, .30, .064)): x, y = math.sin(math.radians(a)), math.cos(math.radians(a)); tube([(-x * .06, -y * .06, .255), (x * l, y * l, .255)], r, k, smooth=False)
        ball(.08, g, (0, 0, .29)); [(ball((.27, .20, .22), g, (s * .54, .80, -.04), (0, 0, -s * 38)), tube([(s * .44, .62, -.04), (s * .52, .74, -.04)], .05, g, smooth=False), lathe(soft([(0, -.16), (.05, -.16), (.09, .16), (0, .16)], 2), g, (s * .50, -.80, 0), (0, 0, s * 32))) for s in (-1, 1)]; tube([(0, .78, -.04), (0, .98, -.04)], .04, g, smooth=False); ball(.075, g, (0, 1.0, -.04))
def p_snow():
    m = S('ice')
    for i in range(6):
        with put((0, 0, 0), (0, 0, 60 * i)): tube([(0, 0, 0), (0, .90, 0)], .082, m, smooth=False); ball(.105, m, (0, .92, 0)); [tube([(0, y, 0), (s * l, y + l * .72, 0)], .058, m, smooth=False) for s in (-1, 1) for y, l in ((.34, .27), (.60, .20))]
    puff([(.26 * math.sin(math.pi / 3 * i), .26 * math.cos(math.pi / 3 * i)) for i in range(6)], .15, m, (0, 0, .02), res=.03)
def p_music():
    c = en(VIO, DVIO)
    with put((-.04, 0, 0), (0, -8, 0)): [ball((.34, .25, .24), c, (x, y, 0), (0, 0, 22)) for x, y in ((-.50, -.66), (.50, -.46))]; [tube([(x, y, 0), (x, y2, 0)], .078, c, smooth=False) for x, y, y2 in ((-.22, -.60, .62), (.78, -.40, .84))]; plate(fillet([(-.31, .40), (.87, .64), (.87, .98), (-.31, .74)], .08), .24, c, r=.07)
def p_sound():
    with put((-.10, 0, 0), (0, 20, 0)): box((.46, .62, .52), en(BLUE, DBLUE), (-.62, 0, 0), r=.12); lathe(soft([(0, -.30), (.14, -.30), (.17, -.10), (.28, .16), (.56, .40), (.66, .44), (.64, .50), (.52, .44), (.24, .18), (0, .08)], 2), S('gold'), (-.28, 0, 0), (0, 0, -90)); ball(.12, en(RED, DRED), (.0, 0, 0))
    [tube([(.34 + r * math.cos(math.radians(d)) - .10, r * math.sin(math.radians(d)), .05) for d in (-40, -20, 0, 20, 40)], .068, en(HON, DHON)) for r in (.42, .72)]
def p_album():
    l = S('leather', '#7E4DE0', dark='#5A2FB4'); g = S('gold')
    with put((0, 0, 0), (0, -24, 0)):
        for z in (.18, -.18): plate(rounded(.76, .96, .08), .07, l, (0, 0, z), r=.03)
        cyl(.215, 1.92, l, (-.76, 0, 0), e=.04); [box((1.38, .012, .30), S('paper', '#EAD9B4'), (.04, -.80 + i * .10, 0), r=.004) for i in range(0)]; box((1.42, 1.80, .29), S('paper', '#FFF6E0'), (.02, 0, 0), r=.02); [torus(.225, .022, g, (-.76, y, 0)) for y in (-.62, -.50, .50, .62)]
        stitches([(x, y, .222) for x, y in rounded(.64, .84, .08)], S('paper', '#F3D9FF'), step=.10, r=.012); [plate(fillet([(0, 0), (.24, 0), (0, -.24)] if q == 0 else [(0, 0), (.0, .24), (.24, 0)][::-1] if False else [(0, 0), (.24, 0), (0, .24)], .03), .10, g, (.74 if True else 0, (.94 if q == 0 else -.94), .18), (0, 180, 0) if q != 0 else (0, 180, 0), r=.02) for q in (0, 1)] if False else None
        for sx, sy in ((1, 1), (1, -1)): plate(fillet([(.0, .0), (-sx * .26, .0), (.0, -sy * .26)][::(1 if sx * sy < 0 else -1)], .04), .10, g, (.77, sy * .97, .185), r=.02)
        star5(.42, .215, (.02, .10), t=.26); sheet(1, 1, lambda u, v: (.34 + (v - .5) * .16, -.92 - .24 * u, .02 + .04 * math.sin(u * 4)), S('satin', RED, dark=DRED), 10, 4, .02)
def p_hanger():
    pts = [(math.cos(a) * (.98 + .06 * math.sin(3 * a)), math.sin(a) * .76) for a in np.linspace(0, 2 * math.pi, 61)[:-1]]; Q = [(x, y) for x, y in pts if not (x > .36 and y < -.40)] ; Q = pts
    with put((0, .02, 0), (0, 0, 14)):
        plate(Q, .15, S('wood', '#E0A968', dark='#A8692F'), r=.06, holes=[[(.46 + .17 * math.cos(a), -.36 + .14 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 33)[:-1]][::-1]])
        for x, y, c, d, i in ((-.60, .16, RED, DRED, 1), (-.22, .42, HON, DHON, 2), (.26, .42, MINT, DMINT, 3), (.66, .14, SKY, DSKY, 4), (-.52, -.28, VIO, DVIO, 5)): puff(blob(.19, i, w=.16), .12, en(c, d, rough=.08), (x, y, .07), res=.024)
    with put((.10, -.16, .30), (0, 0, -52), .98): brush(en(RED, DRED), en(BLUE, DBLUE))
def p_board():
    box((1.94, 1.94, .26), S('leather', '#33408F', dark='#232C68'), (0, 0, -.18), r=.12); stitches([(x, y, -.045) for x, y in rounded(.88, .88, .10)], S('paper', '#B9C6FF'), step=.12, r=.014)
    for x, y, a, l, c, d in ((-.52, -.02, 0, .72, SKY, DSKY), (.22, .52, -90, .52, HON, DHON), (.56, -.30, 180, .48, RED, DRED), (-.02, -.50, 90, .30, MINT, DMINT)): flat(x, y, a, l, c, d)
def flat(x, y, a, l, c, d, z=.02, s=.72):
    """An arrow as it lies on a board."""
    m = en(c, d); L = l / s
    with put((x, y, z), (0, 0, a), s): tube([(0, -L + .26, 0), (0, L - .34, 0)], .125, m, smooth=False); puff(fillet([(p, q * 1.05) for p, q in HEAD], .07), .20, m, (0, L - .50, 0), res=.028, ridge=.1); puff(fillet([(0, .30), (.30, .06), (.30, -.28), (0, -.04), (-.30, -.28), (-.30, .06)], .05), .10, S('clay', '#FFFFFF') if c else m, (0, -L + .26, .01), res=.028)
def p_again():
    m = en(MINT, DMINT); a = np.radians(np.linspace(118, -170, 40)); tube([(.70 * math.cos(x), .70 * math.sin(x), 0) for x in a], .155, m); puff(fillet([(0, .52), (.50, -.14), (-.50, -.14)], .10), .24, m, (-.44, .62, .02), (0, 0, 112), res=.028)
    with put((-.70, -.16, .02), (0, 0, 172), .9): puff(fillet([(0, .34), (.32, .06), (.32, -.30), (0, -.06), (-.32, -.30), (-.32, .06)], .05), .11, S('clay', '#EFFFF6'), res=.028)
def p_mystery(): puff([(.94 * math.cos(a), .94 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 65)[:-1]], .46, en(VIO, DVIO), res=.034); torus(.90, .05, S('gold'), (0, 0, 0), (90, 0, 0)); text('?', 1.55, .16, S('gold'), (0, -.02, .45), r=.045)
def p_bomb():
    ball(.80, en('#3A4070', '#262B54', rough=.12), (-.08, -.20, 0)); lathe(soft([(0, -.10), (.24, -.10), (.25, .10), (.21, .14), (0, .14)], 2), S('steel'), (.40, .44, 0), (0, 0, -37)); F = [(.46, .52, 0), (.60, .76, .02), (.82, .78, .03), (.90, .62, .03)]; tube(F, .055, S('cloth', '#E8C48A'))
    puff(fillet(star(.26, .5, 7), .03), .09, S('glow', '#FF9A2A', power=3.) if not SOBER else S('gold'), (.92, .58, .06), res=.02); ball(.085, S('glow', '#FFF0B0', power=6.), (.92, .58, .13)); lamp((.95, .58, .4), 5, '#FF9A3A', .06); torus(.60, .045, S('gold'), (-.08, -.20, 0), (0, 0, 0)) if False else None
def p_egg():
    f = lambda y: .74 * math.sqrt(max(0, 1 - ((y + .06) / (1.02 if y > -.06 else .84)) ** 2)) * (1 - .10 * (y + .06)); lathe([(f(y), y) for y in np.concatenate([[-.90], np.linspace(-.895, .955, 60), [.96]])], en('#FFF4DE', '#FFE9C4'))
    for y, c, d in ((.40, RED, DRED), (.26, HON, DHON), (-.38, MINT, DMINT), (-.52, SKY, DSKY)): torus(f(y) - .012, .042, en(c, d), (0, y, 0))
    for i in range(12): a = 2 * math.pi * i / 12; ball((.055, .055, .03), en(HON, DHON), (f(-.45) * math.sin(a), -.45, f(-.45) * math.cos(a)), (0, math.degrees(a), 0))
    with put((0, -.06, .68), (0, 0, -90), .62): puff(fillet(HEAD, .05), .15, S('gold'), (0, .30, 0), res=.03); tube([(0, -.6, 0), (0, .24, 0)], .11, S('gold'), smooth=False); puff(fillet([(0, .30), (.28, .06), (.28, -.28), (0, -.04), (-.28, -.28), (-.28, .06)], .05), .09, S('clay', '#FFFFFF'), (0, -.62, .01), res=.03)
def p_little():
    c = S('felt', '#FF5F7E') if not SOBER else en('#E9C57A'); 
    with put((-.04, -.04, 0), (0, 0, -45)):
        tube([(0, -.92, 0), (0, .30, 0)], .22, c, smooth=False); puff(fillet([(0, 1.02), (.80, .10), (.74, -.10), (-.74, -.10), (-.80, .10)], .16), .34, c, (0, .06, 0), res=.034); [torus(.225, .02, S('felt', '#E8385C') if not SOBER else c, (0, y, 0)) for y in (-.34, -.12)]; [feather(q, .62, .34, S('vane', '#FFD9E0'), mat4((0, -.72, .04))) for q in (1, -1)]
    for x, y in ((.02, .50), (.52, .0)): ball(.27, en('#FFFFFF', rough=.05), (x, y, .30)); ball((.15, .15, .06), en('#5A3218', rough=.05), (x + .05, y + .03, .53), (0, 10, 0)); ball((.085, .085, .05), en('#160A08', rough=.03), (x + .06, y + .035, .575)); ball(.034, S('glow', '#FFFFFF', power=2.), (x + .10, y + .10, .60))
def p_dial():
    b = en(NIGHT, '#1C2150'); plate([(.98 * math.cos(a), .98 * math.sin(a)) for a in np.linspace(math.radians(-16), math.radians(196), 50)], .20, b, (0, -.36, -.06), r=.08); 
    for i, (c, d) in enumerate(((MINT, DMINT), (HON, DHON), ('#FF8A2A', '#F06A14'), (RED, DRED))): a0 = 180 - 46 * i; tube([(.70 * math.cos(math.radians(a0 - q)), -.36 + .70 * math.sin(math.radians(a0 - q)), .08) for q in (4, 14, 23, 32, 42)], .125, en(c, d))
    g = S('gold'); 
    with put((0, -.36, .20), (0, 0, -34)): lathe(soft([(0, -.12), (.085, -.12), (.07, .20), (.02, .80), (0, .82)], 2), g)
    cyl(.17, .14, g, (0, -.36, .20), (90, 0, 0), e=.04)
def p_repair():
    with put((0, 0, 0), (0, 0, 38)): box((2.04, .74, .16), S('cloth', '#F2B98A') if not SOBER else S('cloth', '#F6EFDF'), r=.075); box((.68, .72, .10), S('paper', '#FFF4DF'), (0, 0, .07), r=.045); [ball((.038, .038, .02), en('#C98A5C'), (x, y, .085)) for x in (-.80, -.62, .62, .80) for y in (-.18, 0, .18)]; stitches([(x, y, .115) for x, y in rounded(.26, .28, .06)], S('paper', '#E8C9A0'), step=.09, r=.012); puff(heart(.17), .07, en(RED, DRED), (0, 0, .11), res=.014)
def p_party():
    d = 41
    with put((-.70, -.78, 0), (0, 0, -d)): lathe(soft([(0, 0), (.04, .0), (.52, 1.06), (.50, 1.10), (.42, 1.02), (0, .30)], 1), S('paper', '#8E5CF0') if not SOBER else en('#474C5E')); [lathe([(r0, y0), (r0 + .034, y0), (r0 + .034 + .085, y0 + .16), (r0 + .085, y0 + .16)], en(HON, DHON), close=True) for y0, r0 in ((.22, .125), (.54, .272), (.86, .418))]
    for x, y, z, c, r, k in ((.26, .84, .0, RED, .11, 0), (.70, .64, .1, SKY, .12, 1), (.90, .10, 0, HON, .11, 0), (.46, .30, .22, MINT, .11, 1), (-.08, .56, .1, HON, .10, 1), (.60, 1.0, 0, MINT, .09, 0), (.98, .44, .05, RED, .09, 1)): (star5(r * 1.4, z, (x, y), en(c), t=.3) if k else ball(r, en(c), (x, y, z)))
    for c, q in ((RED, [(.02, .16, .1), (-.06, .42, .14), (.16, .56, .1), (.02, .84, .12)]), (SKY, [(.26, .0, .1), (.52, -.04, .14), (.62, -.28, .1), (.92, -.28, .12)])): tube(q, .06, en(c))
def p_flag():
    tube([(-.66, -1.04, 0), (-.66, .92, 0)], .062, S('wood', '#D59A5C', dark='#9A5E2C', along='y'), smooth=False); ball(.12, S('gold'), (-.66, .98, 0)); [torus(.07, .022, S('gold'), (-.66, y, 0)) for y in (.80, -.20)]
    k, w = en('#FFF9EC', rough=.4), en('#2E3260', '#22264E', rough=.4); sheet(1, 1, lambda u, v: (-.62 + 1.60 * u, .80 - .98 * (1 - v) - .10 * math.sin(u * 3.0), .17 * math.sin(u * 6.4 + .6) * (u ** .5)), [k, w], 60, 36, .035, lambda u, v: (int(u * 5) + int(v * 3)) % 2)
def p_online():
    with put((0, .06, 0), (0, 0, 0)): ball(.72, S('globe') if not SOBER else S('globe', '#7F8AA8', land='#F0E8D6'), (0, .04, 0), (0, 40, -23)); torus(.86, .05, S('gold'), (0, .04, 0), (90, 0, 0)); [ball(.075, S('gold'), (s * .86 * math.sin(math.radians(23)), .04 + s * .86 * math.cos(math.radians(23)), 0)) for s in (-1, 1)]
    lathe(soft([(0, -1.04), (.46, -1.04), (.48, -.96), (.22, -.90), (.10, -.80), (0, -.80)], 2), S('gold'))
def p_two():
    for x, z, c, d in ((-.42, -.14, BLUE, DBLUE), (.42, .14, RED, DRED)): lathe(soft([(0, -.96), (.50, -.96), (.53, -.86), (.44, -.76), (.34, -.62), (.24, -.20), (.20, .06), (.32, .14), (.30, .22), (.12, .26), (0, .26)], 2), en(c, d), (x, 0, z)); ball(.37, en(c, d), (x, .56, z)); torus(.47, .035, S('gold'), (x, -.84, z)); torus(.25, .035, S('gold'), (x, .15, z))
def p_send():
    p, q = S('paper', '#F4FAFF'), S('paper', '#8ED0FF'); V = dict(N=(0, 1.08, 0), L=(-.86, -.72, .10), R=(.86, -.72, .10), K=(0, -.62, -.44), A=(-.13, -.66, .12), B=(.13, -.66, .12))
    with put((.02, .02, 0), (-34, -30, -42), 1.12):
        for F, m in (('NLA', p), ('NBR', p), ('NAK', q), ('NKB', q)):
            me = bm_mesh(lambda b: b.faces.new([b.verts.new(P(*V[c])) for c in F])); o = obj(me, m, smooth=False); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .035; s.offset = 0; s = o.modifiers.new('b', 'BEVEL'); s.width = .012; s.segments = 2
        tube([V['N'], (-.42, -.68, .115)], .012, en(RED), smooth=False); tube([V['N'], (.42, -.68, .115)], .012, en(RED), smooth=False)
def p_dice():
    with put((0, 0, 0), (26, -36, 0), 1.0):
        box((1.24, 1.24, 1.24), en(BLUE, DBLUE), r=.24, seg=10); a, e, m = .30, .625, en('#FFFFFF')
        for q, r in [((x * a, y * a, e), 0) for x, y in ((-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1))] + [((e, y * a, z * a), 1) for y, z in ((-1, 1), (0, 0), (1, -1))] + [((x * a, e, z * a), 2) for x, z in ((-1, 1), (1, -1))]: ball([(.125, .125, .05), (.05, .125, .125), (.125, .05, .125)][r], m, q)
def paw(m, pad, loc, rot, k=1):
    """The paw of the fox: a round palm, four toes, dark pads."""
    with put(loc, rot, k):
        ball((.56, .50, .34), m, (0, -.06, 0)); [ball((.215, .275, .235), m, (x, y, .02), (0, 0, a)) for x, y, a in ((-.47, .33, 26), (-.17, .56, 8), (.17, .56, -8), (.47, .33, -26))]
        lathe(soft([(0, -1.10), (.36, -1.10), (.40, -1.0), (.37, -.70), (.40, -.40), (.30, -.10), (0, -.05)], 2), m); torus(.385, .045, pad, (0, -.72, 0))
        puff(fillet([(0, .20), (.20, .10), (.32, -.12), (.24, -.30), (0, -.24), (-.24, -.30), (-.32, -.12), (-.20, .10)], .09), .10, pad, (0, -.06, .27), res=.02); [ball((.10, .135, .075), pad, (x, y, .20), (0, 0, a)) for x, y, a in ((-.48, .36, 26), (-.17, .60, 8), (.17, .60, -8), (.48, .36, -26))]
def p_wave():
    f = S('felt', '#F07A2C') if not SOBER else en('#F6EFDF'); paw(f, en('#5B2E2A', '#43201E', rough=.4), (.10, .10, 0), (0, -10, -13), 1.04); [tube(q, .05, en(SKY, DSKY)) for q in ([(-.72, .16, .1), (-.86, .38, .1), (-.82, .62, .1)], [(-.94, .26, .1), (-1.04, .44, .1), (-1.02, .62, .1)])]
def p_clap():
    f, g = S('felt', '#F07A2C') if not SOBER else en('#F6EFDF'), S('felt', '#FFA04A') if not SOBER else en('#E9C57A'); p = en('#5B2E2A', '#43201E', rough=.4); paw(g, p, (-.32, -.10, -.26), (0, 26, 17), .84); paw(f, p, (.26, -.12, .18), (0, -14, -15), .84); [tube([(x, y, .1), (x * 1.26, y * 1.16, .1)], .06, en(HON, DHON), smooth=False) for x, y in ((-.66, .66), (0, .84), (.66, .66))]
def face():
    ball(.94, en('#FFC93A', '#FFAE1E')); [ball((.18, .13, .06), en('#FF8A5A'), (s * .60, -.16, .70), (0, s * 40, 0)) for s in (-1, 1)]
def p_laugh():
    face(); k = en('#4A2214', rough=.1); [tube([(s * .33 - .17, .16, .90), (s * .33, .34, .92), (s * .33 + .17, .16, .90)], .058, k) for s in (-1, 1)]
    with put((0, -.10, .90), (9, 0, 0)): M = [(.44 * math.cos(a), .46 * math.sin(a)) for a in np.linspace(math.pi, 2 * math.pi, 30)]; plate(fillet(M, .05), .10, en('#6A1430', '#4A0C22'), (0, 0, .07), r=.04); plate(fillet([(-.36, 0), (-.33, -.10), (.33, -.10), (.36, 0)], .03), .06, en('#FFFFFF'), (0, -.012, .115), r=.02); ball((.21, .12, .05), en('#FF6F86'), (0, -.33, .12))
def p_wow():
    face(); k = en('#4A2214', rough=.1); [(ball((.17, .20, .08), en('#FFFFFF', rough=.05), (s * .32, .16, .84)), ball((.085, .10, .05), k, (s * .31, .15, .91)), ball(.026, S('glow', '#FFFFFF', power=2.), (s * .31 + .03, .20, .955)), tube([(s * .32 - .15, .50, .80), (s * .32, .58, .77), (s * .32 + .15, .50, .80)], .042, k)) for s in (-1, 1)]; ball((.16, .21, .08), en('#6A1430', '#4A0C22'), (0, -.38, .84)); ball((.10, .08, .05), en('#FF6F86'), (0, -.49, .885))
def p_wind():
    a, b = en(RED, DRED), en('#FFF6E4', '#EAD9B8'); g = S('gold'); tube([(-.74, -1.04, 0), (-.74, .80, 0)], .062, S('wood', '#D59A5C', dark='#9A5E2C', along='y'), smooth=False); ball(.115, g, (-.74, .88, 0))
    with put((-.72, .46, 0), (0, -26, 0)):                                         # the sock: wide and open where the wind comes in, narrow and light where it leaves
        r = lambda u: .37 - .20 * u; ax = lambda u: (.14 + 1.70 * u, -.34 * u ** 1.8 + .06 * math.sin(u * 7.) * u)
        sheet(1, 1, lambda u, v: (ax(u)[0], ax(u)[1] + r(u) * math.cos(2 * math.pi * v), r(u) * math.sin(2 * math.pi * v)), [a, b], 60, 44, .03, lambda u, v: int(u * 5) % 2)
        torus(.38, .042, g, (.14, 0, 0), (0, 0, 90)); [tube([(0, .02, 0), (.14, .37 * math.cos(t), .37 * math.sin(t))], .014, g, smooth=False) for t in (0, 2.1, 4.2)]
    air = en(SKY, DSKY); tube([(-.46, -.80, .1), (-.10, -.76, .1), (.34, -.79, .1), (.74, -.76, .1), (.90, -.56, .1), (.76, -.38, .1), (.56, -.44, .1), (.58, -.58, .1)], .052, air, taper=[.25, .8, 1, 1, 1, 1, .8, .5]); tube([(-.44, -.50, .1), (-.16, -.47, .1), (.20, -.50, .1)], .042, air, taper=[.3, 1, .3])
def p_thread():
    w, c, g = S('wood', '#D59A5C', dark='#9A5E2C', along='y'), en('#22C7B4', '#109A92'), S('gold')
    with put((-.32, -.08, -.10), (8, 0, 13)):
        for y in (-.66, .66): lathe(soft([(0, -.11), (.52, -.11), (.57, 0), (.52, .11), (0, .11)], 2), w, (0, y, 0))
        cyl(.36, 1.16, c); [torus(.385, .058, c, (0, -.50 + i * .1, 0), (2.2 * (1 if i % 2 else -1), 0, 0)) for i in range(11)]
    with put((.40, .0, .44), (0, 0, -31)):                                         # the needle, its eye above
        tube([(0, -1.02, 0), (0, -.62, 0), (0, .30, 0), (0, .70, 0)], .062, g, smooth=False, taper=[.06, .72, 1, 1.05]); tube([(.088 * math.cos(t), .85 + .185 * math.sin(t), 0) for t in np.linspace(0, 2 * math.pi, 25)[:-1]], .038, g, closed=True)
    tube([(.05, .30, .30), (.20, .62, .44), (.46, .98, .44), (.78, 1.04, .30), (.86, .80, .36), (.84, .66, .62), (1.00, .40, .58), (.90, .10, .50), (1.02, -.18, .46), (.90, -.44, .44)], .036, c)
# ---------------------------------------------------------------- the later kinds of arrow (game/src/kinds.ts): a wide picture for the card that explains each of them (kind-*) and a mark for the tiles of the map
def dye(c):
    """Shaft and feathers of an arrow of the boards (the four colours of stills.py)."""
    if SOBER: return (S('gold') if c == 'honey' else en('#9FA8C2', '#828BA8', rough=.3)), S('paper', '#F6EFDF')
    a, b, v = dict(honey=('#FFC23E', '#E68A0E', '#FFF0C2'), mint=('#45C98D', '#1C8F5E', '#D3F7E4'))[c]; return stuff('enamel', a, deep=b, rough=.24), stuff('clay', v)
def worm(x0, x1, y, m, z=0.):
    """A straight arrow of a board from x0 to x1."""
    d = 1 if x1 > x0 else -1; tube([(x0, y, 0), (x1, y, 0)], .185, m[0], (0, 0, z), smooth=False); puff(fillet([(0, .54), (.42, -.02), (.44, -.21), (.18, -.16), (-.18, -.16), (-.44, -.21), (-.42, -.02)], .10), .25, m[0], (x1, y, z), (0, 0, -90 * d), res=.024, ridge=.12)
    puff(fillet([(0, .30), (.25, .06), (.38, -.48), (.10, -.24), (0, -.06), (-.10, -.24), (-.38, -.48), (-.25, .06)], .045), .16, m[1], (x0, y, z + .06), (0, 0, -90 * d), res=.022, ridge=.35)
def winter():
    """What ice mirrors: a clear sky over snow."""
    r = next(n for n in bpy.context.scene.world.node_tree.nodes if n.type == 'VALTORGB').color_ramp
    for e, c in zip(r.elements, ('#2B66AE', '#5C9CDB', '#9BCCF2', '#CDE9FC', '#EAF7FF', '#FFFFFF')): e.color = lin(c, 1)
def iceblock():
    """Clear ice. For the light it is hardly there: what is frozen in it is lit like everything else."""
    m = N('iceblock').set(Base_Color='#C9EBFF' if not SOBER else '#D9E0EE', Transmission_Weight=1., Roughness=.03, IOR=1.17, Coat_Weight=1., Coat_Roughness=.02, Coat_IOR=1.6).m; t = m.node_tree; n = t.nodes; o = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); a = o.inputs['Surface'].links[0].from_socket
    lp, q, tr, mx = n.new('ShaderNodeLightPath'), n.new('ShaderNodeMath'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'); q.operation = 'MAXIMUM'; tr.inputs[0].default_value = lin('#E2F5FF', 1)
    for u, v in ((lp.outputs['Is Shadow Ray'], q.inputs[0]), (lp.outputs['Is Diffuse Ray'], q.inputs[1]), (q.outputs[0], mx.inputs[0]), (a, mx.inputs[1]), (tr.outputs[0], mx.inputs[2]), (mx.outputs[0], o.inputs['Surface'])): t.links.new(u, v)
    return m
def crack(x, y, z, k=1.):
    w = stuff('glow', '#FFFFFF', power=1.25); q = random.Random(5)
    for a in (12, 78, 150, 214, 292): t = math.radians(a); l = k * (.34 + .22 * q.random()); b = t + (q.random() - .5); m = (x + .55 * l * math.cos(t), y + .55 * l * math.sin(t)); tube([(x, y, z), (*m, z), (m[0] + .5 * l * math.cos(b), m[1] + .5 * l * math.sin(b), z)], .017 * k, w, smooth=False, taper=[1, .8, .15])
def bubbles(P_):
    m = N('bubble').set(Base_Color='#FFFFFF', Roughness=.06, Coat_Weight=1., Coat_Roughness=.02, Alpha=.62, Emission_Color='#FFFFFF', Emission_Strength=.35).m; [ball(r, m, (x, y, z)) for x, y, z, r in P_]
def crumbs(P_):
    i = S('ice', '#D6F1FF')
    for x, y, z, r, a in P_: box((r, r * .8, r * .9), i, (x, y, z), (a, a * 1.7, a * .6), r=r * .16)
def k_ice():
    winter(); worm(-1.42, 1.32, -.02, dye('honey')); box((4.30, 1.58, 1.20), iceblock(), (0, 0, 0), r=.20, seg=8); g = stuff('glow', '#FFFFFF', power=1.5)
    tube([(-2.05, -.46, .54), (-2.05, .44, .54), (-2.01, .60, .54), (-1.86, .69, .54), (-.4, .70, .54), (1.75, .69, .54)], .030, g, taper=[.1, 1, 1.1, 1.1, .9, .1]); tube([(-1.80, .30, .60), (-1.80, .46, .60), (-1.62, .48, .60)], .034, g, taper=[.2, 1, .2]); crack(.46, .12, .605, 1.25)
    bubbles([(-1.02, -.50, .44, .060), (-.84, -.40, .46, .036), (-.92, -.28, .46, .024), (1.58, .42, .44, .050), (1.72, .28, .46, .030), (1.46, .54, .46, .022), (-.30, .46, .44, .034), (-.18, .56, .44, .020), (1.86, -.40, .44, .042)]); crumbs([(-2.20, -.92, .62, .34, 20), (-1.78, -1.02, .74, .20, 50), (1.96, -.98, .70, .28, 35), (2.30, -.90, .40, .20, 10)])
def lobe(s, m, wide=1., lift=.12, z=0., fold=.14):
    """One loop of a bow: narrow at the knot, full and round at its end, soft folds that run out of the knot and are lost."""
    def w(u): q = min(1, u / .58); return .085 + .375 * (3 * q * q - 2 * q ** 3) if u < .58 else .46 * math.sqrt(max(0., 1 - ((u - .58) / .42) ** 2))
    def f(b):
        nu, nv = 44, 36; G = {}
        for side in (1, -1):
            for i in range(nu + 1):
                u = math.sin(math.pi / 2 * i / nu); W = w(u) * wide
                for j in range(nv + 1): v = -math.cos(math.pi * j / nv); h = .33 * (W / .46) ** .65 * math.sqrt(max(0., 1 - v * v)) * (1 + fold * math.cos(v * 9.4 + .4) * (1 - u) ** 1.15); G[side, i, j] = b.verts.new(P(s * (.05 + .98 * u), lift * math.sin(u * 1.7) + v * W, z + (h if side > 0 else -.6 * h)))
            for i in range(nu):
                for j in range(nv): b.faces.new([G[side, i, j], G[side, i + 1, j], G[side, i + 1, j + 1], G[side, i, j + 1]])
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4)
    o = obj(bm_mesh(f), m); o.modifiers.clear(); q = o.modifiers.new('u', 'SUBSURF'); q.levels = q.render_levels = 1; return o
def silk(dark=False):
    if SOBER: return S('gold') if not dark else stuff('gold', '#A67C34', rough=.34)
    return stuff('satin', '#F5324E', dark='#D81D42') if not dark else stuff('satin', '#A80F30', dark='#7E0722')
def bow(k=1., at=(0, 0, 0)):
    """A bow of red silk: two full loops (the inside of each looks out above them), a knot, two ends that fall in a wave."""
    r, d = silk(), silk(True)
    def tail(s):
        def fn(u, v): c = 2 * v - 1; q = min(1, u * 1.7); hw = (.085 + .135 * (3 * q * q - 2 * q ** 3)) * (1 if u < .84 else math.sqrt(max(0., 1 - ((u - .84) / .16) ** 2))); return (s * (.05 + .40 * u ** 1.25 + .075 * math.sin(u * 6.2)) + c * hw, -.08 - 1.02 * u, -.02 + .07 * math.sin(u * 6.5 + s) + .06 * (1 - c * c))
        return sheet(1, 1, fn, r, 60, 16, .05)
    with put(at, (0, 0, 0), k):
        for s in (-1, 1): tail(s); lobe(s, d, .96, .20, -.10, .05); lobe(s, r, .94, .10, .08)
        ball((.185, .215, .20), r, (0, .03, .20)); [tube([(x * 1.2, -.15, .335), (x, .03, .405), (x * 1.2, .21, .335)], .034, r, taper=[.2, 1, .2]) for x in (-.085, 0, .085)]
def k_ribbon():
    worm(-1.72, 1.56, .54, dye('honey')); worm(1.72, -1.56, -.54, dye('mint')); w = lambda c: math.copysign(abs(c) ** .5, c)
    sheet(1, 1, lambda u, v: ((v - .5) * .36, (.79 + .035 * math.sin(math.pi * v)) * w(math.cos(2 * math.pi * u)), (.24 + .035 * math.sin(math.pi * v)) * w(math.sin(2 * math.pi * u))), silk(), 90, 12, .05); bow(.98, (0, .02, .30))
def vane(k=1., at=(0, 0, 0), tail=1., arc=1.46):
    """A short arrow with the tail of a cock on a pivot of brass; an arc beside it says that it turns."""
    g, n = S('gold', '#E8B04A') if not SOBER else S('gold'), en(NIGHT, '#1B2050'); c = [('#F2485E', '#A81C3C'), ('#FF9A2E', '#D86A0C'), ('#36C08A', '#167A54'), ('#3F9BEE', '#1A5FC0'), ('#8B62F0', '#5A34C2')] if not SOBER else [('#F6EFDF', '#E0D3B8'), ('#9FA8C2', '#828BA8')] * 2 + [('#F6EFDF', '#E0D3B8')]
    with put(at, (0, 0, 0), k):
        tube([(0, -1.18, -.16), (0, .10, -.16)], .072, g, smooth=False); lathe(soft([(0, -.14), (.44, -.14), (.46, -.04), (.20, .06), (.10, .16), (0, .16)], 2), g, (0, -1.10, -.16)); cyl(.40, .15, n, (0, .10, -.10), (90, 0, 0), e=.04); torus(.40, .045, g, (0, .10, -.06), (90, 0, 0))
        for i, (a, l) in enumerate(((98, .86), (122, 1.02), (146, 1.08), (170, .98), (194, .80))):    # the sickles of the tail fall over
            l *= tail
            t = math.radians(a); x, y, z = -.72 + l * .62 * math.cos(t), .10 + l * .62 * math.sin(t), .04 * i - .1; tube([(-.62, .10, z), (-.68 + .3 * l * math.cos(t), .10 + .34 * l * math.sin(t), z), (x, y, z), (x - .34 * l, y + .02 - .10 * i * l, z), (x - .46 * l, y - .26 * l, z)], .150, en(*c[i]), flat=.55, taper=[.55, .95, 1.05, .75, .08])
        worm(-.62, .62, .10, dye('honey'), .16); ball((.135, .135, .10), g, (0, .10, .37))
        A = [(arc * math.cos(math.radians(a)), .10 + arc * math.sin(math.radians(a)), 0) for a in range(40, -47, -6)]; w = S('gold') if SOBER else en('#FFF6E4', '#E9D9B6'); tube(A, .062, w, taper=[.15] + [min(1, .3 + i * .16) for i in range(1, len(A))]); puff(fillet([(0, .26), (.23, -.12), (-.23, -.12)], .06), .13, w, (A[-1][0] - .05, A[-1][1] - .08, 0), (0, 0, -137), res=.02, ridge=.2)
def k_vane(): vane(1.06, (.18, .06, 0))
def p_ice():
    winter()
    with put((0, .04, 0), (17, -30, 0)):
        with put((0, 0, 0), (0, 0, 45), .82): worm(-.44, .40, 0, dye('honey'))
        box((1.46, 1.46, 1.46), iceblock(), r=.20, seg=8); g = stuff('glow', '#FFFFFF', power=1.5); tube([(-.66, -.52, .70), (-.66, .48, .70), (-.63, .60, .70), (-.50, .65, .70), (.50, .65, .70)], .036, g, taper=[.1, 1, 1.1, 1.1, .1]); crack(.26, -.18, .735, 1.15); bubbles([(-.44, -.40, .60, .062), (-.28, -.50, .60, .036), (.48, .42, .60, .044)])
    crumbs([(-.86, -.92, .70, .26, 20), (.84, -.96, .62, .22, 40)])
def p_ribbon(): bow(.98, (0, .24, 0))
def p_vane(): vane(.70, (.10, .08, 0), .74, 1.32)
def x_slim(): arrow(S('wood', '#C98B4C', dark='#8A5226', along='y'), S('gold'), S('vane', '#FFF1D6'), rot=(0, 0, -45), l=1.42, s=.74)      # long and slim: the arrow on the fox's back (start_fox.py)
PROPS = {k[2:]: v for k, v in list(globals().items()) if k.startswith('p_') and k != 'p_trail'}; EXTRA = dict(slim=x_slim, **{'kind-ice': k_ice, 'kind-ribbon': k_ribbon, 'kind-vane': k_vane}); WIDE = {'kind-ice': dict(h=.5625, span=3.0, eye=(0, 1.1, 8.6), look=(0, -.08, 0)), 'kind-ribbon': dict(h=.5625, span=2.76, look=(0, -.02, 0)), 'kind-vane': dict(h=.5625, span=2.86, look=(0, -.02, 0))}
VIEW = dict(slim=dict(span=2.9), ice=dict(span=2.5, look=(0, -.06, 0)), worlds=dict(eye=(0, 1.6, 8.6)), island=dict(eye=(0, 2.4, 8.3)), stats=dict(eye=(-2.4, 1.9, 8.0)), tower=dict(eye=(-2.6, 1.7, 8.0), span=2.95, look=(0, .20, 0)), two=dict(eye=(0, 1.4, 8.6)), online=dict(eye=(0, .9, 8.6)), trophy=dict(eye=(0, 1.0, 8.6)), cup=dict(eye=(0, 1.6, 8.6)), hanger=dict(eye=(0, .6, 8.6)), dial=dict(look=(0, .10, 0)), party=dict(look=(.08, .06, 0)), open=dict(look=(0, .10, 0), span=2.55), chest=dict(look=(0, -.08, 0)), gift=dict(look=(0, .02, 0)), key=dict(span=2.4), unlock=dict(look=(0, .04, 0), span=2.45), lock=dict(look=(0, .06, 0)), day=dict(look=(0, .06, 0)), daily=dict(look=(0, .06, 0)), wave=dict(look=(-.04, .0, 0), span=2.4), clap=dict(look=(0, .04, 0), span=2.35), medal=dict(look=(0, .02, 0)), album=dict(span=2.35), clock=dict(look=(0, .04, 0), span=2.35), bomb=dict(look=(.02, .02, 0), span=2.35))
def film(out, size, spp, n=14):
    """The chest opens: n pictures side by side (chest-film.webp): it jumps a little, the lid flies up, swings past its place and settles."""
    from PIL import Image
    A = [0, 5, 16, 32, 50, 66, 77, 83, 84, 81, 77, 74.5, 73.5, 74][:n]; F = []; only = [int(x) for x in K['frames'].split(',')] if 'frames' in K else None   # frames=1,2 strip=FILE: only these pictures of a strip that exists
    for i, a in enumerate(A):
        if only and i not in only: continue
        studio(size, spp=spp, span=2.86, look=(0, .20, 0), eye=(0, .95, 8.6)); chest(a); f = os.path.join(out, f'film-{i:02d}.png'); shoot(f); F.append(f); print('film', i, flush=True)
    if only: Z = Image.open(K['strip']).convert('RGBA'); [Z.paste(Image.open(f).convert('RGBA').resize((320, 320), Image.LANCZOS), (i * 320, 0)) for i, f in zip(only, F)]; Z.save(os.path.join(out, 'chest-film.webp'), quality=86, alpha_quality=92, method=6); return
    Z = Image.new('RGBA', (320 * len(F), 320)); [Z.paste(Image.open(f).convert('RGBA').resize((320, 320), Image.LANCZOS), (i * 320, 0)) for i, f in enumerate(F)]; Z.save(os.path.join(out, 'chest-film.webp'), quality=86, alpha_quality=92, method=6); [os.remove(f) for f in F]
if __name__ == '__main__':
    A = sys.argv[1:]; OUT = A[0]; K = dict(a.split('=') for a in A[1:] if '=' in a); names = [a for a in A[1:] if '=' not in a] or list(PROPS); SOBER = K.get('sober') == '1'
    for n in names:
        if n == 'film': film(OUT, int(K.get('size', 384)), int(K.get('spp', 96))); continue
        t = time.time(); v = dict(span=2.3, eye=(0, .8, 8.6)); v.update(VIEW.get(n, {})); v.update(WIDE.get(n, {})); z = int(K.get('size', 384))
        if 'h' in v: v['h'] = round(z * v['h'])
        studio(z, spp=int(K.get('spp', 96)), **v)
        try: (PROPS.get(n) or EXTRA[n])()
        except Exception as e: import traceback; traceback.print_exc(); print('!!', n, e, flush=True); continue
        shoot(os.path.join(OUT, ('p-' if SOBER else '') + n + '.png')); print(n, round(time.time() - t, 1), 's', flush=True)
