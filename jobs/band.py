"""Six toys on a clay staircase sing the first line of the Ode to Joy (120 beats per minute, 30 pictures per second)."""
import math, random, numpy as np, bpy, os
import studio as S, anim as A
from toykit import *
from t_fox import TOYS as T1
from t_one import TOYS as T2
T = {**T1, **T2}; Q = float(os.environ.get('Q', 1)); FPS, BPS = 30, 2
NOTES = [(i, 1) for i in range(12)] + [(12, 1.5), (13.5, .5), (14, 2)]
CAST = dict(fox=(-.98, -1.5, .055, 14), catface=(.98, -1.5, .055, -14), penguin=(-1.12, .5, 1.42, 10), heart=(1.08, .5, 1.42, -10), bee=(-1.12, 2.5, 2.84, 8), whale=(1.05, 2.5, 2.9, -16))
O, R = {}, {}
def prop(name, toy, p, s=1, h=.03): r = toy.mesh(h=h); o = S.add(r, name, .2); o.location = (p[0], p[1], p[2]); o.scale = (s,) * 3; return o
def setup():
    s = S.reset(int(1080 * Q), int(1920 * Q), int(os.environ.get('SPP', 24))); S.world('#5A63C8', '#2A2466', .55); S.floor('#3B2F8F', wall=5.2, size=40)
    for n, (x, y, z, yaw) in CAST.items(): R[n] = T[n]().mesh(h=.014 if Q > .6 else .024); O[n] = S.add(R[n], n); O[n].rotation_euler.z = math.radians(yaw)
    st = Toy('steps'); st.lump('violet', box((0, -.90, -.55), (1.0, .10, .42), .05), rough=.004); st.lump('lilac', box((0, -.70, .0), (.96, .30, .22), .05), rough=.004); st.lump('violet', box((0, -.50, .45), (.92, .50, .22), .05), rough=.004)
    # game z is towards the player: the staircase climbs backwards
    for i, (c, y, zz, hh, w) in enumerate((('grape', -1.5, -.06, .12, 2.6), ('violet', .5, .65, .77, 2.4), ('lilac', 2.5, 1.36, 1.48, 2.4))):
        t = Toy(f's{i}'); t.lump(c, box((0, 0, 0), (1, hh / w, .98 / w), .05), rough=.004); prop(f's{i}', t, (0, y, zz), w)
    m = Toy('moon'); m.lump('lemon', ball((0, 0, 0), .9), *[cut(ball((x, y, .95), q), .06) for x, y, q in ((-.35, .3, .22), (.3, -.1, .30), (-.1, -.45, .18), (.38, .45, .14))]); prop('moon', m, (-1.75, 5.0, 7.1), .62)
    star = [(math.sin(a) * q, math.cos(a) * q) for i in range(10) for a, q in ((i * math.pi / 5, 1 if i % 2 == 0 else .52),)]
    rnd = random.Random(4); st = Toy('star'); st.lump('yellow', pil((0, 0, 0), star, .3, .5), rough=0); r = st.mesh(h=.03)
    for i in range(16): o = S.add(r, 'star'); o.location = (rnd.uniform(-3.4, 3.4), 5.0, rnd.uniform(4.6, 10.2)); o.scale = (rnd.uniform(.06, .15),) * 3; o.rotation_euler.y = rnd.uniform(-.4, .4)
    for x, z, w, c in ((-3.2, .2, 2.6, 'grape'), (3.0, -.2, 3.0, 'grape'), (0, -1.0, 3.4, 'violet')): t = Toy('hill'); t.lump(c, ell((0, 0, 0), (1, .8, .35))); prop('hill', t, (x, 4.7, z), w, .05)
    global CONF; CONF = []; cols = ['red', 'yellow', 'green', 'sky', 'pink', 'white', 'orange']; base = []
    for c in cols: t = Toy('c'); t.lump(c, ell((0, 0, 0), (1, 1, .35)), rough=0); base.append(t.mesh(h=.09))
    for i in range(90): o = S.add(base[i % 7], 'conf'); q = rnd.uniform(.045, .075); o.scale = (q, q, q); CONF.append((o, rnd.uniform(-2.6, 2.6), rnd.uniform(-2.6, 2.4), rnd.uniform(0, 2.4), rnd.uniform(1.5, 2.4), rnd.uniform(0, 6)))
    S.area((-3.6, -7.0, 7.5), (0, 0, 2.0), 3.4, 1500, '#FFE9CF'); S.area((-5.0, 3.4, 4.6), (0, 0, 2), 2.4, 900, '#FF7AC0'); S.area((5.2, 3.0, 5.0), (0, 0, 2), 2.4, 900, '#6FD8FF'); S.area((4.6, -6.5, 2.4), (0, 0, 1.6), 4, 330, '#A9BCFF')
    global CAM; CAM = S.camera((0, -10, 2), (0, 0, 2), 58, 4.0, 8)
def frame(i):
    t = i / FPS; b = t * BPS; m = A.sing(b, NOTES); bl = lambda k: A.blink(t, 2.3 + k * .31, k * .77); fl = 38 * math.sin(2 * math.pi * 9 * t)
    def put(n, dz=0, squash=1, lean=0, twist=0, **bones):
        k = list(CAST).index(n); x, y, z, yaw = CAST[n]; v, _ = pose(R[n], face(m, bl(k), bones), squash, lean, twist); S.move(O[n], v); O[n].location = (x, y, z + 1 + dz)
    z, q = A.hop((b / 2) % 1, .42); put('fox', z, q, .10 * math.sin(math.pi * b), head=(0, 0, 7 * math.sin(math.pi * b)), tail=(0, 10 * math.sin(2 * math.pi * b), 10 * math.sin(math.pi * b)))
    z, q = A.hop((b / 2 + .5) % 1, .42); put('catface', z, q, -.10 * math.sin(math.pi * b), head=(0, 0, -7 * math.sin(math.pi * b)), tail=(0, 14 * math.sin(math.pi * b), 12 * math.sin(math.pi * b)))
    w = abs(math.sin(math.pi * b)); put('penguin', 0, 1 - .05 * w, .16 * math.sin(math.pi * b), head=(0, 12 * math.sin(math.pi * b), 0), wingL=(0, 0, 55 * w), wingR=(0, 0, -55 * w))
    be = math.exp(-5 * (b % 1)); put('heart', 0, 1 + .10 * be - .04, -.13 * math.sin(math.pi * b), armL=(0, 0, 38 * math.sin(math.pi * b)), armR=(0, 0, 38 * math.sin(math.pi * b)))
    put('bee', .34 + .13 * math.sin(math.pi * b), 1, .10 * math.sin(math.pi * b / 2), wingL=(0, fl, 0), wingR=(0, -fl, 0), antL=(0, 0, 8 * math.sin(2 * math.pi * b)), antR=(0, 0, 8 * math.sin(2 * math.pi * b)))
    put('whale', .10 + .09 * math.sin(math.pi * b + 1), 1 + .03 * math.sin(2 * math.pi * b), 0, tail=(16 * math.sin(math.pi * b), 0, 0), finL=(0, 0, 24 * math.sin(math.pi * b)), finR=(0, 0, -24 * math.sin(math.pi * b)), spray=(0, 0, 0, 1, .82 + .28 * be, 1))
    for o, x, y, d, sp, ph in CONF: u = t - 5.2 - d * .6; o.location = (x + .25 * math.sin(3 * u + ph), y, 9.4 - sp * u if u > 0 else 30); o.rotation_euler = (3 * u + ph, 2 * u, ph)
    e = A.ease((t - 1.5) / 2.3); o = math.radians(-16 + 22 * A.ease(t / 8)); d = 5.0 + 8.6 * e; look = np.array([-.75 * (1 - e), -1.3 + 1.9 * e, 1.05 + 2.05 * e]); CAM.location = look + np.array([math.sin(o) * d, -math.cos(o) * d, .25 + 1.5 * e]); S.aim(CAM, look); CAM.data.dof.focus_distance = d - .4 * (1 - e)
