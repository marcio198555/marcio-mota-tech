"""3.0: pictures and loops of the home page (site/static/img/hero, site/static/media).
    python3 tools/site_media.py KEYART_FOLDER LOOPS_FOLDER
KEYART_FOLDER: keyart-tall.png, keyart-wide.png. LOOPS_FOLDER: heart-none-v.mp4 choir-none-v.mp4 choir-none-h.mp4 (tools/film/film30.py
with FILM_LANG=none). The lands come from game/assets/worlds/4k."""
import subprocess, sys
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent; OUT = ROOT / 'site/static'; ART, LOOPS = Path(sys.argv[1]), Path(sys.argv[2]); NIGHT = {'neon', 'space', 'aurora', 'volcano', 'forest', 'storm'}
for d in ('img/hero', 'media/lands'): (OUT / d).mkdir(parents=True, exist_ok=True)
tall, wide = Image.open(ART / 'keyart-tall.png').convert('RGB'), Image.open(ART / 'keyart-wide.png').convert('RGB')
for w, q in ((720, 80), (1080, 78), (1440, 74)): tall.resize((w, round(tall.height * w / tall.width)), Image.LANCZOS).save(OUT / f'img/hero/tall-{w}.webp', quality=q, method=6)
for w, q in ((1600, 80), (2560, 76)): wide.resize((w, round(wide.height * w / wide.width)), Image.LANCZOS).save(OUT / f'img/hero/wide-{w}.webp', quality=q, method=6)
for f in sorted((ROOT / 'game/assets/worlds/4k').glob('*-day.webp')):
    k = f.name[:-9]; src = f.with_name(k + '.webp') if k in NIGHT else f; im = Image.open(src).convert('RGB'); h = round(im.width * 15 / 9)
    im.crop((0, im.height - h, im.width, im.height)).resize((480, 800), Image.LANCZOS).save(OUT / f'media/lands/{k}.webp', quality=80, method=6)
def loop(src, name, size, crop='', crf=27, cut=''):
    vf = ','.join(x for x in (crop, f'scale={size}:flags=lanczos') if x)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *cut.split(), '-i', str(LOOPS / src), '-vf', vf, '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', str(OUT / f'media/{name}.mp4')], check=True)
loop('heart-none-v.mp4', 'music', '540:960'); loop('choir-none-v.mp4', 'toys-v', '720:1044', 'crop=iw:trunc(iw*1.45/2)*2:0:ih-trunc(iw*1.45/2)*2'); loop('choir-none-h.mp4', 'toys-h', '1280:720')
def still(name, t, q=76):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', str(OUT / f'media/{name}.mp4'), '-frames:v', '1', '/tmp/still.png'], check=True); Image.open('/tmp/still.png').convert('RGB').save(OUT / f'media/{name}.webp', quality=q, method=6)
still('music', 2.2); still('toys-v', 2.0); still('toys-h', 2.0)
for f in sorted([*(OUT / 'img/hero').iterdir(), *(OUT / 'media').glob('*.*')]): print(f.relative_to(OUT), f.stat().st_size // 1000, 'kB')
print('lands', len(list((OUT / 'media/lands').iterdir())), sum(f.stat().st_size for f in (OUT / 'media/lands').iterdir()) // 1000, 'kB')
