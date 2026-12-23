"""The painted heart becomes a toy: it swells out of the board, grows arms and legs, jumps onto the beach, sings the closing phrase, spins, is turned by the finger. Starts at 9.037 s of the game."""
import math, random, os, sys, numpy as np, bpy
import studio as S, anim as A, lagoon as W
from toykit import *
from t_one import heart
FPS = 30; LEAD = [(0, .3), (.3, .3), (.6, .3), (.9, .3), (1.2, .3), (1.5, .3), (1.8, .55), (2.4, 1.5)]; rnd = random.Random(3)
def setup():
    W.setup(); global R, O, PUFF, CONF; R = heart().mesh(h=.012 if W.Q > .6 else .022); R['c'] = R['c'] * .74; O = S.add(R, 'hero'); O.scale = (1.07,) * 3
    s = Toy('s'); s.lump('sand', ball((0, 0, 0), 1), rough=.05); m = s.mesh(h=.09); PUFF = [(S.add(m, 'puff'), a, rnd.uniform(.7, 1.3)) for a in np.linspace(0, 2 * math.pi, 18, endpoint=False)]; base = []
    for c in ('red', 'yellow', 'white', 'pink', 'sky', 'orange'): t = Toy('c'); t.lump(c, ell((0, 0, 0), (1, 1, .35)), rough=0); base.append(t.mesh(h=.09))
    CONF = [(S.add(base[i % 6], 'conf'), rnd.uniform(-1.5, 1.5), rnd.uniform(.6, 4.5), rnd.uniform(0, 1), rnd.uniform(1.0, 1.7), rnd.uniform(0, 6), rnd.uniform(.035, .055)) for i in range(70)]
    S.area((-2.6, -4.6, 4.2), (0, 1.5, 1.4), 1.6, 60, '#FFF0DC'); S.area((3.4, 5.5, 4.0), (0, 2.2, 1.4), 1.6, 150, '#FFFFFF')
def frame(i):
    W.frame(122 + i); t = i / FPS; W.CAM.data.dof.focus_distance = 5 + 3 * A.ease((t - .55) / .5); pop = lambda a, k=9, w=16: max(.001, A.spring(t - a, k, w))
    p0, p1 = np.array([0, -.4, 2.40]), np.array([0, 2.6, .50 + 1.07]); u = min(max((t - .62) / .48, 0), 1); p = p0 + (p1 - p0) * u; p[2] += 1.0 * 4 * u * (1 - u) * .55; sq, tw, yaw, lean = 1, 0, 0, 0
    if t < .62: sq = 1 + .10 * math.sin(26 * t) * math.exp(-5 * t) + (.10 * A.ease((t - .45) / .17) * -1); 
    elif u < 1: sq = 1.12
    else: sq = 1 - .30 * math.exp(-9 * (t - 1.10)) * math.cos(19 * (t - 1.10))
    g = 1.07 * (.95 + .13 * math.exp(-6 * t) * math.sin(20 * t) + .05 * min(1, t * 6)); sg = A.sing(t, LEAD) if t > .42 else 0
    if 1.35 < t < 2.4: lean = .15 * math.sin(math.pi * (t - 1.35) / .6 * 1.0) ; sq *= 1 + .035 * math.sin(2 * math.pi * t / .3)
    if 2.4 <= t < 3.15: w = (t - 2.4) / .75; p[2] += 3.4 * w * (1 - w); yaw = 360 * A.ease(w); sq = 1.10 if w > .08 else .9
    if 3.15 <= t < 3.7: sq = 1 - .22 * math.exp(-9 * (t - 3.15)) * math.cos(19 * (t - 3.15))
    if t >= 3.9: yaw = -360 * A.ease((t - 3.9) / 1.35); lean = .10 * math.sin(math.pi * min(1, max(0, (t - 3.9) / 1.35)))
    arm = 34 * math.sin(2 * math.pi * t / .6) if t < 2.4 else 70 * A.ease((t - 2.4) / .2) if t < 3.9 else 70 - 45 * A.ease((t - 3.9) / .4); wave = 26 * math.sin(15 * t) if t > 5.2 else 0; al, l = pop(.24), pop(.34)
    b = dict(armL=(0, 0, arm + wave, al, al, al), armR=(0, 0, -arm if t >= 2.4 else arm, al, al, al), legs=(0, 0, 0, l, l, l)); bl = 1 if t < .40 else max(0, 1 - (t - .40) / .10) if t < .5 else A.blink(t, 1.7, .35); f = face(sg, bl, b)
    if t > 5.25: f['eyeR'] = (0, 0, 0, 1, max(.08, 1 - A.ease((t - 5.25) / .08) + A.ease((t - 5.65) / .1)), 1)
    v, _ = pose(R, f, sq, lean, tw); S.move(O, v); O.location = p; O.scale = (g,) * 3; O.rotation_euler.z = math.radians(yaw)
    for o, a, q in PUFF: w = t - 1.10; ok = 0 < w < .6; o.location = (math.cos(a) * (.35 + 1.5 * q * w), 2.6 + math.sin(a) * (.3 + 1.1 * q * w), .52 + 1.7 * q * w - 4.4 * w * w) if ok else (0, 0, -9); o.scale = (.065 * q * (1 - w / .7),) * 3 if ok else (.001,) * 3
    for o, x, y, d, sp, ph, q in CONF: w = t - 2.45 - d * .5; o.location = (x + .2 * math.sin(3 * w + ph), y, 4.9 - sp * w) if w > 0 else (0, 0, -9); o.scale = (q, q, q); o.rotation_euler = (3 * w + ph, 2 * w, ph)
