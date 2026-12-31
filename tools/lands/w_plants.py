"""Plants of the four new worlds that no other land has: the weeping willow, the bare gnarled tree, ivy that lies on a wall."""
from t_foliage import *

def weep(seed=1, dark='#2E5A52', light='#8FC0A0', bark='#6E5C66'):
    """A willow: a bent trunk, a round head, and long green hair that hangs all round it to near the ground."""
    def f(b, k):
        r = np.random.RandomState(seed); b.thick = 3.0; b.lump((0, .50, 0), (.55, .30, .55))
        for i in range(5): a = i * 1.257 + seed; b.lump((.34 * math.cos(a), .46 + r.uniform(-.06, .10), .34 * math.sin(a)), np.array((.30, .22, .30)) * r.uniform(.9, 1.15))
        at = trunk(b, .34, .10, .055, 'bark_oak', L_(bark), (r.uniform(-.14, .14), r.uniform(-.14, .14)), 1.9, 9, .08, seed)
        if k < 2: [limb(b, at(.8), (.40 * math.cos(i * 1.257), .58, .40 * math.sin(i * 1.257)), .035, .01, 'bark_oak', L_(bark) * .85, .08, 4, i, 4) for i in range(5)]
        s_, g = ((.34, .17), (.42, .25), (.60, .40))[k]; cover(b, r, s_, g, 'broad' if k == 0 else 'clump', L_(dark), L_(light), fill=.2, stand=.3)
        n = (30, 18, 9)[k]
        for i in range(n):
            a = i * 2.399963 + seed; o = np.array((math.cos(a), 0, math.sin(a))); q = r.uniform(.42, .68); top = np.array((0, .58 + r.uniform(-.10, .10), 0)) + o * q * .8; H = r.uniform(.70, 1.25); u = np.linspace(0, 1, (4, 3, 2)[k]); P = top + o * (.20 * np.sin(u[::-1] * 1.6))[:, None] - UP * (H * (1 - u))[:, None]; t = r.uniform(.3, 1); b.strip(P, np.cross(UP, o), (.085, .12, .19)[k], 'vine', lerp(L_(dark), L_(light), t), (.9, .05), .8, 0., nrm(o + UP * .4), 1, lerp(L_(dark), L_(light), t) * .75)
    return f

def gnarl(seed=1, bark='#5A4668'):
    """A bare old tree with crooked arms, like fingers against the moon."""
    def f(b, k):
        r = np.random.RandomState(seed); b.lump((0, .3, 0), (.6, .6, .6), .4); b.thick = 2.0
        at = trunk(b, .30, .11, .060, 'bark_oak', L_(bark), (r.uniform(-.18, .18), r.uniform(-.18, .18)), 2.1, 9 if k == 0 else 6, .12, seed)
        for i in range((6, 5, 4)[k]):
            a = i * 2.399963 + seed; o = np.array((math.cos(a), 0, math.sin(a))); p = at(.55 + .45 * i / 6); m = p + o * r.uniform(.24, .36) + UP * r.uniform(.12, .30); e = m + o * r.uniform(.08, .30) + UP * r.uniform(.14, .42)
            limb(b, p, m, .045, .024, 'bark_oak', L_(bark), .10, 5 if k == 0 else 3, i + seed, 4); limb(b, m, e, .024, .006, 'bark_oak', L_(bark), .09, 4 if k == 0 else 3, i + 7, 4)
            if k < 2: limb(b, m, m + np.cross(UP, o) * r.uniform(-.3, .3) + UP * r.uniform(.05, .3), .016, .004, 'bark_oak', L_(bark), .07, 3, i + 3, 3)
    return f

def ivy(C, name, at, q, look, seed=0):
    """Ivy lies on a wall: at = (x, height of its lower end, z), q: half its height, look: (x, z) out of the wall."""
    C.put(name, at[0], at[2], q, yaw=math.degrees(math.atan2(look[0], look[1])), y=float(at[1]), sink=0)
