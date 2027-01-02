"""compose51.py LANG SEGMENTS OUT.mp4 [small] : the 5.0 trailer, lying: cuts the scenes of race50.py and film40.py to the beat of the race music,
lays the words, the name and the end over them (trailer50.json says how). SEGMENTS: folder with <LANG>/<file>-h.mp4 or any/<file>-h.mp4 (+ .wav, .json).
small: a quick proof, a quarter of the size."""
import sys, os, json, subprocess, tempfile, wave
import numpy as np
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); LANG, SEG, OUT = sys.argv[1:4]; SMALL = len(sys.argv) > 4; G = os.path.normpath(HERE + '/../../game/assets'); J = json.load(open(HERE + '/trailer50.json', encoding='utf8'))
W, H = J['size']; FPS = 30; BAR = 240 / J['bpm']; T = tempfile.mkdtemp()
if SMALL: W, H = W // 4, H // 4
say = lambda k: J['words'][k].get(LANG) or J['words'][k]['en']
def find(name, ext='.mp4'):
    for d in (LANG, 'any', 'en'):
        f = f'{SEG}/{d}/{name}-h{ext}'
        if os.path.exists(f): return f
    return None
CSS = """@font-face{font-family:N;src:url(file://%s/fonts/nunito-latin.woff2);font-weight:200 1000}*{margin:0;box-sizing:border-box}body{width:1920px;height:1080px;background:transparent;font-family:N;font-weight:900;color:#fff;overflow:hidden;position:relative}
.w{position:absolute;font-size:104px;font-style:italic;letter-spacing:-.02em;line-height:1.04;text-shadow:0 7px 0 rgba(16,22,63,.92),0 14px 28px rgba(0,0,0,.4);-webkit-text-stroke:3px rgba(16,22,63,.55);paint-order:stroke fill}
.top{left:0;right:0;top:118px;text-align:center}.low{left:0;right:0;top:860px;text-align:center}.left{left:120px;top:330px;width:900px;font-size:112px}.lefttop{left:96px;top:56px;width:1100px;font-size:100px}.mid{left:0;right:0;top:716px;text-align:center}
.logo{position:absolute;left:50%%;transform:translateX(-50%%);filter:drop-shadow(0 18px 26px rgba(0,0,0,.4))}
.tag{position:absolute;left:0;right:0;text-align:center;font-size:58px;font-weight:900;letter-spacing:.02em;text-shadow:0 5px 0 rgba(16,22,63,.9),0 10px 22px rgba(0,0,0,.4)}
.veil{position:absolute;inset:0;background:radial-gradient(ellipse at 50%% 42%%,rgba(22,30,84,.80),rgba(10,12,40,.93))}
.pill{position:absolute;left:50%%;transform:translateX(-50%%);white-space:nowrap;padding:26px 64px 30px;border-radius:99px;font-size:70px;color:#3a2300;background:linear-gradient(180deg,#ffe07a,#ffb81f);box-shadow:0 10px 0 #c97f00,0 24px 40px rgba(0,0,0,.45)}
.sub{position:absolute;left:0;right:0;text-align:center;font-size:46px;font-weight:800;opacity:.96}""" % G
pics = {}
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport=dict(width=1920, height=1080), device_scale_factor=W / 1920); f = T + '/x.html'
    def png(name, body): open(f, 'w', encoding='utf8').write(f'<!doctype html><meta charset=utf-8><style>{CSS}</style>{body}'); pg.goto('file://' + f); pg.wait_for_timeout(350); pg.screenshot(path=f'{T}/{name}.png', omit_background=True); pics[name] = f'{T}/{name}.png'
    logo = f'file://{HERE}/logo.png'
    png('title', f'<img class=logo src="{logo}" style="top:70px;width:760px"><div class=tag style="top:455px">{say("new")}</div>')
    png('end', f'<div class=veil></div><img class=logo src="{logo}" style="top:150px;width:940px"><div class=sub style="top:640px">{say("sub")}</div><div class=pill style="top:770px">{say("free")}</div>')
    for i, s in enumerate(J['shots']):
        if s.get('words'): png(f'w{i}', f'<div class="w {s.get("box", "top")}">{say(s["words"])}</div>')
    b.close()
run = lambda *a: subprocess.check_call(['ffmpeg', '-y', '-v', 'error', *a]); sound = []; parts = []; at = 0.0
length = lambda f: float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))
def pcm(f):
    w = wave.open(f); return np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype('f4') / 32768
ENC = ['-c:v', 'libx264', '-preset', 'veryfast' if SMALL else 'medium', '-crf', '12', '-pix_fmt', 'yuv420p']
for i, s in enumerate(J['shots']):
    n = round((at + s['bars'] * BAR) * FPS) - round(at * FPS); d = n / FPS; v = find(s['file']); assert v, ('no scene', s['file'])
    go = json.load(open(find(s['file'], '.json')))['go'] if find(s['file'], '.json') else 0; a = s['from'] if not isinstance(s['from'], str) else go + eval(s['from'][2:]); a = max(0, min(a, length(v) - d - .02)); src = ['-ss', f'{a:.3f}', '-i', v]
    q = find(s['file'], '.wav'); gain = s.get('gain', 1)
    if q and gain: q = pcm(q)[round(a * 48000):round((a + d) * 48000)].copy() * gain; k = min(600, len(q)); q[:k] *= np.linspace(0, 1, k)[:, None]; q[-k:] *= np.linspace(1, 0, k)[:, None]; sound.append((at, q))
    base = f'[0:v]fps={FPS},scale={W}:{H}:flags=lanczos,setsar=1'
    if s.get('end'):  # the end lies over the last scene, which goes on under it
        run(*src, '-loop', '1', '-framerate', str(FPS), '-i', pics['end'], '-filter_complex', f"{base}[a];[1:v]format=rgba,fade=t=in:st=1.6:d=0.45:alpha=1[b];[a][b]overlay=x=0:y=0:enable='gte(t,1.6)'[v]", '-map', '[v]', '-frames:v', str(n), *ENC, f'{T}/{i}.mp4')
    elif s.get('title') or s.get('words'):
        lay = pics['title'] if s.get('title') else pics[f'w{i}']; t0 = .25 if s.get('title') else .12; t1 = min(d, 2.5) if s.get('title') else d
        run(*src, '-loop', '1', '-framerate', str(FPS), '-i', lay, '-filter_complex', f"{base}[a];[1:v]format=rgba,fade=t=in:st={t0}:d=0.18:alpha=1,fade=t=out:st={t1 - .24:.2f}:d=0.22:alpha=1[b];[a][b]overlay=x=0:y='-{H // 24}*exp(-max(t-{t0},0)*14)':enable='between(t,{t0},{t1:.2f})'[v]", '-map', '[v]', '-frames:v', str(n), *ENC, f'{T}/{i}.mp4')
    else: run(*src, '-filter_complex', base + '[v]', '-map', '[v]', '-frames:v', str(n), *ENC, f'{T}/{i}.mp4')
    parts.append(f'{T}/{i}.mp4'); at += s['bars'] * BAR; print(i, s['file'], f'from {a:.2f} for {d:.2f}', flush=True)
open(T + '/l.txt', 'w').write(''.join(f"file '{q}'\n" for q in parts)); run('-f', 'concat', '-safe', '0', '-i', T + '/l.txt', '-c', 'copy', T + '/v.mp4'); L = length(T + '/v.mp4'); n = int(L * 48000)
run('-i', f'{G}/sound/music/{J["music"]}.mp3', '-ar', '48000', '-ac', '2', T + '/m.wav'); m = pcm(T + '/m.wav'); m = np.vstack([m] * (n // len(m) + 1))[:n] * .80; e = np.zeros((n, 2), 'f4')
for t, q in sound: o = round(t * 48000); q = q[:max(0, n - o)]; e[o:o + len(q)] += q
k = int(1.1 * 48000); mix = m + e * .9; mix[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5; mix = np.tanh(mix * 1.05) * .94; w = wave.open(T + '/a.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes((mix * 32767).astype('<i2').tobytes()); w.close()
run('-i', T + '/v.mp4', '-i', T + '/a.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11', '-ar', '48000', '-c:v', 'libx264', '-preset', 'veryfast' if SMALL else 'slow', '-crf', os.environ.get('CRF', '18'), '-maxrate', os.environ.get('RATE', '19M'), '-bufsize', '30M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', OUT); print(OUT, f'{L:.1f} s', os.path.getsize(OUT) // 1000, 'kB')
