#!/usr/bin/env python3
"""Repères sonores du style « ardoise » (recette 4) : un trait de craie au début de chaque phrase (sauf la 1re),
un « tap » aux phrases choisies (résultats) ; génère les bruits s'ils manquent.
Usage : make_cues_craie.py <timeline.json> [s07 s11 ...]"""
import json, os, subprocess, sys
SFX = '/home/claude/studio/sfx/'
if not os.path.exists(SFX + 'chalk1.wav'):
    subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sfx_craie.py'), SFX], check=True)
path = sys.argv[1]; hits = sys.argv[2:]
segs = json.load(open(path, encoding='utf-8'))['segments']
cues = [{'file': SFX + 'chalk1.wav', 't': 1.15, 'db': -22}]   # la question qui s'écrit vers 1,15 s
for i, s in enumerate(segs):
    d = s['end'] - s['start']
    if i: cues.append({'file': f"{SFX}chalk{1 + i % 3}.wav", 't': round(s['start'] + 0.02, 3), 'db': -22})
    if s['id'] in hits: cues.append({'file': SFX + 'tap.wav', 't': round(s['start'] + 0.45 * d, 3), 'db': -16})
cues.sort(key=lambda c: c['t'])
out = os.path.join(os.path.dirname(os.path.abspath(path)), 'cues.json')
json.dump(cues, open(out, 'w', encoding='utf-8'), indent=1); print(out, len(cues))
