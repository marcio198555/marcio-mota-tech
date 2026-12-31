"""compose50.py [fr|en|pt] SEGMENTS OUT.mp4 : cuts the scenes of race50.py to the beat, lays words, music and the end over them (race50.json says how).
SEGMENTS: the folder with <scene>-v.mp4 / .wav"""
import sys, os, json, subprocess, tempfile, wave, io
import numpy as np
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); LANG, SEG, OUT = sys.argv[1:4]; G = os.path.normpath(HERE + '/../../game/assets'); J = json.load(open(HERE + '/race50.json')); W, H = J['size']; FPS = 30; BAR = 240 / J['bpm']; T = tempfile.mkdtemp()
tag = lambda s: s.replace(':', '-').replace('=', '').replace('@', '_').replace('+', '_') + '-v'
SAY = dict(fr=('Bientôt dans Fletch', 'Gratuit · Android · sans compte'), en=('Coming soon in Fletch', 'Free · Android · no account'), pt=('Em breve no Fletch', 'Grátis · Android · sem conta'))[LANG]
CSS = """@font-face{font-family:N;src:url(file://%s/fonts/nunito-latin.woff2);font-weight:200 1000}*{margin:0;box-sizing:border-box}body{width:%dpx;height:%dpx;background:transparent;font-family:N;font-weight:900;color:#fff;overflow:hidden;position:relative}
.gp{position:absolute;left:0;right:0;text-align:center;line-height:.9;transform:rotate(-3deg);filter:drop-shadow(0 12px 0 rgba(16,22,63,.85)) drop-shadow(0 22px 26px rgba(0,0,0,.3))}.gp small{display:block;font-size:62px;letter-spacing:.42em;margin-right:-.42em}.gp b{font-size:210px;font-style:italic;letter-spacing:-.02em;background:linear-gradient(180deg,#fff3b8,#ffc531 52%%,#ff8a1e);-webkit-background-clip:text;-webkit-text-fill-color:transparent;padding:0 .12em}
.w{position:absolute;left:0;right:0;text-align:center;font-size:128px;font-style:italic;letter-spacing:-.02em;line-height:1;text-shadow:0 8px 0 rgba(16,22,63,.9),0 16px 30px rgba(0,0,0,.35)}.s{position:absolute;left:0;right:0;text-align:center;font-size:52px;font-weight:800;text-shadow:0 4px 14px rgba(0,0,0,.45)}""" % (G, W, H)
pics = {}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport=dict(width=W, height=H)); f = T + '/x.html'
    def png(name, body): open(f, 'w').write(f'<!doctype html><meta charset=utf-8><style>{CSS}</style>{body}'); pg.goto('file://' + f); pg.wait_for_timeout(250); pg.screenshot(path=f'{T}/{name}.png', omit_background=True); pics[name] = f'{T}/{name}.png'
    png('logo', '<div class=gp style="top:430px"><small>FLETCH</small><b>Grand Prix</b></div>')
    png('end', f'<div class=gp style="top:300px"><small>FLETCH</small><b>Grand Prix</b></div><div class=w style="top:1440px;font-size:84px;font-style:normal">{SAY[0]}</div><div class=s style="top:1560px">{SAY[1]}</div>')
    for i, s in enumerate(J['shots']):
        if s.get('words'): png(f'w{i}', f'<div class=w style="top:1330px">{s["words"][LANG]}</div>')
    b.close()
run = lambda *a: subprocess.check_call(['ffmpeg', '-y', '-v', 'error', *a]); sound = []; parts = []; at = 0.0
length = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def pcm(f):
    w = wave.open(f); return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype('f4') / 32768
for i, s in enumerate(J['shots']):
    n = round((at + s['bars'] * BAR) * FPS) - round(at * FPS); d = n / FPS; g = tag(s['scene'])
    if s['scene'] == 'end': src = ['-loop', '1', '-framerate', str(FPS), '-i', J.get('back') or f'{SEG}/end.png']; a = 0
    else:
        go = json.load(open(f'{SEG}/{g}.json'))['go'] if os.path.exists(f'{SEG}/{g}.json') else 0; a = s['from'] if not isinstance(s['from'], str) else go + eval(s['from'][2:]); a = max(0, min(a, length(f'{SEG}/{g}.mp4') - d - .02)); src = ['-ss', f'{a:.3f}', '-i', f'{SEG}/{g}.mp4']
        if os.path.exists(f'{SEG}/{g}.wav'): q = pcm(f'{SEG}/{g}.wav')[round(a * 48000):round((a + d) * 48000)].copy(); k = min(600, len(q)); q[:k] *= np.linspace(0, 1, k)[:, None]; q[-k:] *= np.linspace(1, 0, k)[:, None]; sound.append((at, q))
    lay = pics.get(f'w{i}') or (pics['logo'] if i == 0 else pics['end'] if s['scene'] == 'end' else None); base = f'[0:v]fps={FPS},scale={W}:{H}:flags=lanczos,setsar=1'
    if s['scene'] == 'end': base += f",zoompan=z='1.0+0.0009*on':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={W}x{H}:fps={FPS}"
    if lay:
        t1 = d if s['scene'] == 'end' else min(d, 1.9 if i == 0 else d); fade = '' if s['scene'] == 'end' else f',fade=t=out:st={t1 - .22:.2f}:d=.22:alpha=1'; run(*src, '-loop', '1', '-framerate', str(FPS), '-i', lay, '-filter_complex', f"{base}[a];[1:v]format=rgba,fade=t=in:st=0:d=.18:alpha=1{fade}[b];[a][b]overlay=x=0:y='-90*exp(-t*14)':enable='lte(t,{t1:.2f})'[v]", '-map', '[v]', '-frames:v', str(n), '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', f'{T}/{i}.mp4')
    else: run(*src, '-filter_complex', base + '[v]', '-map', '[v]', '-frames:v', str(n), '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', f'{T}/{i}.mp4')
    parts.append(f'{T}/{i}.mp4'); at += s['bars'] * BAR
open(T + '/l.txt', 'w').write(''.join(f"file '{q}'\n" for q in parts)); run('-f', 'concat', '-safe', '0', '-i', T + '/l.txt', '-c', 'copy', T + '/v.mp4'); L = length(T + '/v.mp4'); n = int(L * 48000)
run('-i', f'{G}/sound/music/{J["music"]}.mp3', '-ar', '48000', '-ac', '2', T + '/m.wav'); m = pcm(T + '/m.wav'); m = np.vstack([m] * (n // len(m) + 1))[:n] * .80; e = np.zeros((n, 2), 'f4')
for t, q in sound: o = round(t * 48000); q = q[:max(0, n - o)]; e[o:o + len(q)] += q
k = int(.9 * 48000); mix = m + e * 1.0; mix[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5; mix = np.tanh(mix * 1.05) * .94; w = wave.open(T + '/a.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes((mix * 32767).astype('<i2').tobytes()); w.close()
run('-i', T + '/v.mp4', '-i', T + '/a.wav', '-c:v', 'libx264', '-preset', 'slow', '-crf', os.environ.get('CRF', '19'), '-maxrate', '14M', '-bufsize', '20M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', OUT); print(OUT, f'{L:.1f} s', os.path.getsize(OUT) // 1000, 'kB')
