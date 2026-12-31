"""Puts the pictures of props.py into the game: python3 tools/toys/props_in.py DIR ; DIR/<name>.png → game/assets/pics/i/<name>.webp, DIR/p-<name>.png → i/p/<name>.webp (288 x 288), then the marks of the boards (marks.py)."""
import sys, pathlib, subprocess
from PIL import Image, ImageFilter
D = pathlib.Path(sys.argv[1]); H = pathlib.Path(__file__).resolve(); I = H.parents[2] / 'game/assets/pics/i'; n = 0
for f in sorted(D.glob('*.png')):
    im = Image.open(f).convert('RGBA'); q = I / 'p' / (f.stem[2:] + '.webp') if f.stem.startswith('p-') else I / (f.stem + '.webp')
    a = im.getchannel('A'); b = Image.new('RGBA', im.size); b.paste(im, (0, 0))
    b = b.resize((288, 288), Image.LANCZOS); rgb = Image.merge('RGB', b.split()[:3]).filter(ImageFilter.UnsharpMask(.8, 40, 1)); b = Image.merge('RGBA', (*rgb.split(), b.getchannel('A'))); b.save(q, quality=88, alpha_quality=94, method=6); n += 1
print(n, 'props', sum(p.stat().st_size for p in I.glob('*.webp')) // 1024, '+', sum(p.stat().st_size for p in (I / 'p').glob('*.webp')) // 1024, 'kB'); subprocess.run([sys.executable, str(H.with_name('marks.py'))])
