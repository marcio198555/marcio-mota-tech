"""python3 tools/worlds3d.py <folder with the results of the render farm> : takes the worlds in 3D into the game.
Expected files: <id>-day.mp4, <id>-night.mp4 (films), <id>-day-still.webp, <id>-night-still.webp (last pictures, 1080 x 2160),
<id>-...-still-depth.webp (distances). Writes game/assets/worlds/<id>[-day].webp, .mp4, d/<id>[-day].webp, t/ (thumbnails) and game/src/films-list.ts.
Films are made small enough for a phone: 720 x 1440, about .5 to 1.2 MB; f/<id>[-day].webp is their first picture, very small, for the moment until the film runs."""
import glob, os, re, subprocess, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = f'{ROOT}/game/assets/worlds'; src = sys.argv[1] if len(sys.argv) > 1 else None
os.makedirs(f'{W}/d', exist_ok=True)
if src:
    for f in sorted(glob.glob(f'{src}/*-still.webp')):
        world, light = re.match(r'(.+)-(day|night)-still', os.path.basename(f)).groups(); name = world + ('-day' if light == 'day' else ''); im = Image.open(f).convert('RGB')
        im.resize((1080, 2160), Image.LANCZOS).save(f'{W}/{name}.webp', quality=88, method=6)
        if im.width >= 2160: os.makedirs(f'{W}/4k', exist_ok=True); im.save(f'{W}/4k/{name}.webp', quality=84, method=6)  # for screens with more than 1200 pixels across
        d = f.replace('-still.webp', '-still-depth.webp')
        if os.path.exists(d): Image.open(d).convert('L').resize((360, 720), Image.LANCZOS).save(f'{W}/d/{name}.webp', quality=88, method=6)
    for f in sorted(glob.glob(f'{src}/*.mp4')):
        world, light = re.match(r'(.+)-(day|night)\.mp4', os.path.basename(f)).groups(); name = world + ('-day' if light == 'day' else '')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-an', '-vf', 'scale=720:1440:flags=lanczos', '-c:v', 'libx264', '-preset', 'slower', '-tune', 'animation', '-crf', '25', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p', '-g', '126', '-movflags', '+faststart', f'{W}/{name}.mp4'], check=True)
# small pictures for the map: the ground of every world with its figure, twice as wide as high (scenery.ts knows where the faces are)
for f in sorted(glob.glob(f'{W}/*.webp')):
    im = Image.open(f).convert('RGB'); low = int(im.height * .985)
    im.crop((0, low - im.width // 2, im.width, low)).resize((720, 360), Image.LANCZOS).save(f'{W}/t/{os.path.basename(f)}', quality=82, method=6)
# the first picture of every film, tiny and soft: it is there at once
os.makedirs(f'{W}/f', exist_ok=True)
for f in sorted(glob.glob(f'{W}/*.mp4')):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-frames:v', '1', '-vf', 'scale=54:108:flags=area', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    Image.frombytes('RGB', (54, 108), raw).save(f'{W}/f/{os.path.basename(f)[:-4]}.webp', quality=72, method=6)
films = sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{W}/*.mp4')); fine = sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{W}/4k/*.webp')); deep = sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{W}/d/*.webp'))
q = lambda a: '[' + ', '.join(f"'{x}'" for x in a) + ']'
open(f'{ROOT}/game/src/films-list.ts', 'w').write(f'''// Written by tools/worlds3d.py: the films of the worlds that are in assets/worlds.
export const FILMS: readonly string[] = {q(films)};
/** Worlds whose picture has a distance picture next to it (assets/worlds/d/<name>.webp): they have depth on the home screen. */
export const DEEP: readonly string[] = {q(deep)};
/** Worlds with a picture in 4K (assets/worlds/4k/<name>.webp, 2160 x 4320) for screens that can show it. */
export const FINE: readonly string[] = {q(fine)};
''')
print(len(films), 'films', len(deep), 'with depth', round(sum(os.path.getsize(f) for f in glob.glob(f'{W}/**/*', recursive=True) if os.path.isfile(f)) / 1e6, 1), 'MB in assets/worlds')
