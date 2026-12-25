"""3.0: pictures of the press page: python3 tools/press30.py STORE_EN_FOLDER KEYART_FOLDER BANNER.jpg ICON_1024.png OUT_FOLDER   (OUT_FOLDER = press/ of the website)"""
import shutil, sys, zipfile
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parent.parent; STORE, ART, BANNER, ICON, OUT = (Path(x) for x in sys.argv[1:6]); D = OUT / 'art'
if D.exists():
    for f in D.iterdir(): f.unlink()
D.mkdir(parents=True, exist_ok=True); K = Image.LANCZOS
def small(im, w, f, q=82): im.resize((w, round(im.height * w / im.width)), K).save(D / f, quality=q, **({'method': 6} if f.endswith('webp') else {}))
for n in range(1, 9): shutil.copy(STORE / f'{n}.jpg', D / f'store-{n}.jpg'); small(Image.open(STORE / f'{n}.jpg').convert('RGB'), 360, f's-{n}.webp')
for w, f in (('autumn', 'autumn-day'), ('reef', 'reef-day'), ('peaks', 'peaks-day'), ('aurora', 'aurora'), ('space', 'space'), ('neon', 'neon')):
    im = Image.open(ROOT / f'game/assets/worlds/4k/{f}.webp').convert('RGB'); im.save(D / f'world-{w}.jpg', quality=90); small(im, 360, f'w-{w}.webp')
wide = Image.open(ART / 'keyart-wide.png').convert('RGB'); wide.save(D / 'fletch-key-art-4096x2000.jpg', quality=92); small(wide, 1920, 'fletch-key-art-1920x938.jpg', 88); small(wide, 1280, 'trailer.jpg', 84)
Image.open(ART / 'keyart-tall.png').convert('RGB').save(D / 'fletch-key-art-2160x3840.jpg', quality=92)
b = Image.open(BANNER).convert('RGB'); b.save(D / 'fletch-banner-4096x2000.jpg', quality=92); small(b, 1600, 'fletch-banner-1600.jpg', 86)
i = Image.open(ICON).convert('RGB'); i.resize((1024, 1024), K).save(D / 'fletch-icon-1024.png'); i.resize((512, 512), K).save(D / 'fletch-icon-512.png')
with zipfile.ZipFile(OUT / 'fletch-press-pictures.zip', 'w', zipfile.ZIP_STORED) as z:
    for f in sorted(D.iterdir()):
        if f.name.startswith(('store-', 'world-', 'fletch-key', 'fletch-banner-4', 'fletch-icon-1')): z.write(f, f'fletch/{f.name}')
print(sum(f.stat().st_size for f in OUT.rglob('*') if f.is_file()) // 1000, 'kB', (OUT / 'fletch-press-pictures.zip').stat().st_size // 1000, 'kB zip')
