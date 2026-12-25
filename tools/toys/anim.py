"""Moves shared by films and (later) the game. Time in seconds, beats per minute per film."""
import math
from toykit import face
def ease(x): x = min(max(x, 0), 1); return x * x * (3 - 2 * x)
def spring(x, k=9, w=17): return 1 - math.exp(-k * x) * math.cos(w * x) if x > 0 else 0
def hop(ph, h=.35, s=.17):
    """One hop per phase 0..1: press down, fly, land. Gives height and squash."""
    if ph < .28: return 0, 1 - s * math.sin(math.pi * ph / .28)
    u = (ph - .28) / .72; return 4 * h * u * (1 - u), 1 + s * .6 * math.sin(math.pi * u) ** 2
def sing(t, notes):
    """notes = [(start, length)] in the same unit as t: how far the mouth is open."""
    for a, l in notes:
        if a <= t < a + l: u = (t - a) / l; return min(1, u * 9) * (1 - .55 * u) * (1 if u < .86 else max(0, (1 - u) / .14))
    return 0
def blink(t, every=2.7, off=0): u = (t + off) % every; return math.sin(math.pi * u / .16) if u < .16 else 0
