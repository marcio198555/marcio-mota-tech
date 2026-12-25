"""mix.py : drums, pops and whooshes around the parts of the band -> out/music.wav (48 kHz, stereo)"""
import json, subprocess, sys, wave
import numpy as np
SR = 48000; B = 60 / 138; D = __import__('os').environ.get('OUT', '/home/claude/trailer/v3/out') + '/'; rng = np.random.default_rng(5)
lead, band, choir = (np.load(D + n + '.npy').astype('f8') for n in ('lead', 'band', 'choir')); N = len(lead)
dry = np.zeros((N, 2)); wet = np.zeros((N, 2))
tt = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def lowpass(x, f):
    X = np.fft.rfft(x, len(x) * 2); q = np.fft.rfftfreq(len(x) * 2, 1 / SR); return np.fft.irfft(X / np.sqrt(1 + (q / f) ** 6))[:len(x)]
def highpass(x, f):
    X = np.fft.rfft(x, len(x) * 2); q = np.fft.rfftfreq(len(x) * 2, 1 / SR); r = (q / f) ** 3; return np.fft.irfft(X * r / np.sqrt(1 + r * r))[:len(x)]
noise = lambda d: rng.standard_normal(int(d * SR))
def add(beat, s, v=1., pan=0., rev=.12, off=0.):
    i = int((beat * B + off) * SR); s = np.asarray(s)
    if i < 0: s, i = s[-i:], 0
    n = min(len(s), N - i)
    if n <= 0: return
    a = (np.clip(pan, -1, 1) + 1) * np.pi / 4; st = np.stack([s[:n] * np.cos(a), s[:n] * np.sin(a)], 1) * 1.414 * v; dry[i:i + n] += st; wet[i:i + n] += st * rev
t = tt(.36); KICK = np.sin(2 * np.pi * (47 * t + 88 * (1 - np.exp(-t * 34)) / 34)) * np.exp(-t * 9.5) * np.minimum(1, t / .001) + .2 * np.exp(-t * 500)
t = tt(.34); c = highpass(noise(.34), 900); c = lowpass(c, 7500); CLAP = c * (.62 * np.exp(-t * 21) + .7 * np.exp(-((t - .010) / .0035) ** 2) + .6 * np.exp(-((t - .022) / .0035) ** 2)); CLAP /= np.abs(CLAP).max()
t = tt(.06); HAT = highpass(noise(.06), 7000) * np.exp(-t * 85); HAT /= np.abs(HAT).max()
t = tt(.22); OPEN = highpass(noise(.22), 6500) * np.exp(-t * 17) * np.minimum(1, t / .002); OPEN /= np.abs(OPEN).max()
t = tt(.09); SHAKE = highpass(noise(.09), 5000) * np.sin(np.pi * np.minimum(1, t / .075)) ** 2; SHAKE /= np.abs(SHAKE).max()
t = tt(2.4); CRASH = highpass(noise(2.4), 3200) * (np.exp(-t * 2.4) * .8 + np.exp(-t * 14)) * np.minimum(1, t / .002); CRASH /= np.abs(CRASH).max()
t = tt(.5); TOM = lambda m: np.sin(2 * np.pi * (hz(m) * t + hz(m) * .5 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * 8) * np.minimum(1, t / .001)
t0 = tt(.16); SNARE = (lowpass(highpass(noise(.16), 700), 9000) * np.exp(-t0 * 26)); SNARE = SNARE / np.abs(SNARE).max() + .4 * np.sin(2 * np.pi * 190 * t0) * np.exp(-t0 * 30)
def bell(m, d=1.7):
    t = tt(d); f = hz(m); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * q) for k, a, q in ((1, .5, 3), (2, .22, 4.6), (3.01, .11, 7), (5.43, .06, 14))) * np.minimum(1, t / .002)
def whoosh(d=.42, up=True):
    t = tt(d); z = noise(d); lo = lowpass(z, 900); hi = highpass(z, 2600); u = t / d; e = np.sin(np.pi * np.minimum(1, u / .72)) ** 2 * (u < .72) + 0; e = np.where(u < .62, (u / .62) ** 2, np.exp(-(u - .62) * 11)); x = (lo * (1 - u) * 1.6 + hi * u * .5) * e; return x / np.abs(x).max()
def reverse(d): x = CRASH[:int(d * SR)][::-1].copy(); return x * np.linspace(0, 1, len(x)) ** 1.4
def pop():  # something soft jumps out: a quick rise of a round tone, and air
    t = tt(.16); f = 240 + 900 * (t / .16) ** .7; x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 20) * np.minimum(1, t / .003); return x + .25 * highpass(noise(.16), 3000) * np.exp(-t * 60)
def tick(): t = tt(.03); return np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 220) + .35 * highpass(noise(.03), 4000) * np.exp(-t * 400)
def shimmer(beat, v, root=74, n=16):
    sc = [0, 4, 7, 12, 16, 19, 24, 28, 31, 36]
    for i in range(n): add(beat, bell(root + sc[min(i, 9)] if i < 10 else root + sc[4 + (i * 3) % 6], .9), v * (1 - i / n * .55), np.sin(i * 2.4) * .7, .5, .03 + i * .034)
# ---- the question: only the arrows; a breath of rhythm from the third bar on
TAPS = [0, 1, 2, 3, 4, 5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10]
for b in TAPS: add(b, tick(), .10, (b / 14 - .5) * .5, .05)
for i in range(8, 28): add(i / 2 + 4, SHAKE, .05 + .05 * (i - 8) / 20, .3 if i % 2 else -.2, .1) if i / 2 + 4 < 14 else None
for b in (8, 10, 12): add(b, KICK, .42, rev=.05)
add(11.85, pop(), .5, 0, .3); add(11.4, whoosh(.5), .12, 0, .3); add(13.4, KICK, .6, rev=.12); shimmer(13.4, .07, 76); add(13.4, CRASH, .10, 0, .3)
for k in range(8): add(15 + k / 8, SNARE, .06 + .16 * (k / 8) ** 1.5, 0, .12)
add(16, reverse(1.0), .22, 0, .2, -1.0)
# ---- the answer
add(16, CRASH, .24, .1, .25)
for b in range(16, 28):
    if b % 2 == 0: add(b, KICK, .74, rev=.04)
    else: add(b, CLAP, .30, .06, .22)
    if b % 4 == 3: add(b + .5, KICK, .46, rev=.04)
    for k in (0, .5): add(b + k, HAT, .15 if k else .08, .28, .06)
for k in range(8): add(16 + k / 2, tick(), .085, np.sin(k * 2.1) * .35, .05)
for k in range(16): add(20 + k / 4, tick(), .07, np.sin(k * 1.7) * .35, .05)
add(25.55, pop(), .6, 0, .35); add(25.0, whoosh(.5), .14, 0, .3); shimmer(27.05, .10, 74, 18); add(27.05, CRASH, .22, 0, .3); add(27.05, TOM(41), .4, 0, .2); add(28, KICK, .8, rev=.1)
for b in (29.5, 30): add(b, KICK, .7, rev=.08)
add(30, CRASH, .16, -.2, .3)
for k in range(16): add(30.5 + k * 1.5 / 16, SNARE, .05 + .26 * (k / 16) ** 1.6, (k % 2 - .5) * .3, .14)
add(32, reverse(1.6), .34, 0, .2, -1.6)
# ---- the worlds, the choir
for b in range(32, 62):
    if b in (32, 40, 48, 56): add(b, CRASH, .34 if b in (32, 48) else .24, -.15, .25)
    add(b, KICK, .86, rev=.03)
    if b % 2: add(b, CLAP, .38, .06, .25)
    add(b + .5, OPEN, .17, .3, .08)
    for k in range(4): add(b + k / 4, SHAKE, (.085, .05, .10, .05)[k], -.35, .06)
    if b % 8 == 7:
        for k, m in enumerate((50, 48, 45, 41)): add(b + k / 4, TOM(m), .34, .4 - k * .27, .15)
for b in range(32, 48): add(b, whoosh(), .13, (-.75, 0, .75)[b % 3], .2, -.27)
for b in (56, 56.5, 57, 57.5, 58, 58.25, 58.5, 58.75): add(b, tick(), .10, .1, .05)
add(59.9, pop(), .45, 0, .3); shimmer(60, .06, 74, 12)
add(62, KICK, .9, rev=.08); add(62, CRASH, .26, 0, .3)
for k in range(12): add(62.5 + k * 1.5 / 12, SNARE, .06 + .24 * (k / 12) ** 1.5, (k % 2 - .5) * .3, .14)
for k, m in enumerate((53, 50, 48, 45, 43, 41)): add(63.25 + k / 8, TOM(m), .32, .5 - k * .2, .15)
add(64, reverse(1.2), .34, 0, .2, -1.2)
# ---- the last line with the name of the game
add(64, CRASH, .40, 0, .3); add(64, pop(), .5, 0, .3)
for b in (64, 65, 66, 67, 68, 69.5): add(b, KICK, .88, rev=.05)
for b in (65, 67, 69): add(b, CLAP, .42, .06, .3)
for b in np.arange(64, 70, .5): add(b, OPEN if b % 1 else HAT, .16, .3, .08)
for b, v in ((65, .28), (66, .30), (67, .32), (68, .36)): add(b, pop(), v, (b - 66.5) * .3, .25)
add(70, KICK, 1., rev=.2); add(70, CRASH, .46, 0, .4); shimmer(70, .10, 74, 20); add(70, TOM(38), .5, 0, .3)
# ---- a hall around everything
n = int(1.9 * SR); ir = np.stack([lowpass(highpass(noise(1.9), 180), 6200) * np.exp(-np.arange(n) / SR * 3.6) * np.minimum(1, np.arange(n) / SR / .018) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
G = dict(lead=1.25, band=1.0, choir=1.15); src = lead * G['lead'] * .22 + band * G['band'] * .13 + choir * G['choir'] * .24 + wet
F = 1 << int(np.ceil(np.log2(N + n))); hall = np.stack([np.fft.irfft(np.fft.rfft(src[:, c], F) * np.fft.rfft(ir[:, c], F), F)[:N] for c in (0, 1)], 1)
# the band makes room for the kick
duck = np.ones(N)
for b in [*range(32, 62), 62, 64, 65, 66, 67, 68]:
    i = int(b * B * SR); m = int(.2 * SR); u = np.arange(min(m, N - i)) / m; duck[i:i + m] = np.minimum(duck[i:i + m], .72 + .28 * u ** .7)
x = lead * G['lead'] + band * G['band'] * duck[:, None] + choir * G['choir'] + dry * .62 + hall * .95
x = np.stack([highpass(x[:, c], 32) for c in (0, 1)], 1)
e = np.ones(N); f = int(.9 * SR); e[-f:] = np.linspace(1, 0, f) ** 1.6; x *= e[:, None]
x = np.tanh(x * 1.15) / np.tanh(1.15); x *= .89 / np.abs(x).max()
w = wave.open(D + 'raw.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
for name, a, b in (('question', 0, 16), ('answer', 16, 32), ('worlds', 32, 48), ('choir', 48, 64), ('end', 64, 72)):
    s = slice(int(a * B * SR), int(b * B * SR)); r = lambda y: 20 * np.log10(np.sqrt((y[s] ** 2).mean()) + 1e-9); print(f'{name:9} all {r(x):6.1f}  lead {r(lead * G["lead"]):6.1f}  band {r(band):6.1f}  choir {r(choir * G["choir"]):6.1f}  drums {r(dry * .62):6.1f} dB')
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', D + 'raw.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11', '-ar', '48000', D + 'music.wav'], check=True)
print(subprocess.run(['ffmpeg', '-hide_banner', '-i', D + 'music.wav', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr[-420:])
