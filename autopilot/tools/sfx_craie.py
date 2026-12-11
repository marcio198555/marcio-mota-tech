#!/usr/bin/env python3
"""Bruits « craie » libres (générés, aucun enregistrement d'autrui) pour le style « Le tableau de Marcio » (recette 4).
Usage : sfx_craie.py [dossier]  -> chalk1.wav, chalk2.wav, chalk3.wav (traits), tap.wav (craie posée sur l'ardoise)."""
import sys, wave, pathlib
import numpy as np
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/studio/sfx'); out.mkdir(parents=True, exist_ok=True)
SR = 48000
def save(name, x):
    x = np.clip(x / (np.abs(x).max() + 1e-9) * 0.7, -1, 1)
    with wave.open(str(out / name), 'w') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
def bandnoise(n, lo, hi, rng):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, n)
for i, (dur, seed) in enumerate(((0.32, 1), (0.45, 2), (0.26, 3)), 1):
    rng = np.random.default_rng(seed); n = int(SR * dur); t = np.arange(n) / SR
    x = bandnoise(n, 1800, 7500, rng)
    grit = 0.55 + 0.45 * np.sign(np.sin(2 * np.pi * (38 + 14 * seed) * t + rng.uniform(0, 6)))  # frottement saccadé de la craie
    env = np.minimum(1, t / 0.02) * np.minimum(1, (dur - t) / 0.06)
    save(f'chalk{i}.wav', x * grit * env)
rng = np.random.default_rng(9); n = int(SR * 0.09); t = np.arange(n) / SR
tap = bandnoise(n, 600, 4000, rng) * np.exp(-t / 0.012) + 0.6 * np.sin(2 * np.pi * 180 * t) * np.exp(-t / 0.02)
save('tap.wav', tap)
print('sfx craie ->', out)
