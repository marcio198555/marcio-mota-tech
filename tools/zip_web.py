"""4.0: packs the web version for itch.io and Game Jolt: one zip with index.html at its root (game/build.sh zip).

    python3 tools/zip_web.py OUT.zip
    python3 tools/zip_web.py OUT.zip playgama     the version with Playgama's kit (game/build.sh playgama), at most 300 MB

itch.io: at most 1,000 files, 500 MB in all, 200 MB a file, names under 240 characters, all in UTF-8."""
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GAME, OUT = ROOT / 'game', Path(sys.argv[1])
KIND = sys.argv[2] if len(sys.argv) > 2 else 'zip'
subprocess.run(['bash', str(GAME / 'build.sh'), KIND], check=True)
src = GAME / 'dist' / KIND
# app.js is inside index.html already (with a kit it is a file of its own: it waits for the kit)
files = sorted(p for p in src.rglob('*') if p.is_file() and (KIND == 'playgama' or p.name != 'app.js'))
assert (src / 'index.html') in files and len(files) < 1000, len(files)
assert all(str(p.relative_to(src)).isascii() for p in files)
with zipfile.ZipFile(OUT, 'w') as z:
    for p in files:
        name = str(p.relative_to(src))
        z.write(p, name, zipfile.ZIP_DEFLATED if p.suffix in ('.html', '.js', '.json', '.svg', '.bin') else zipfile.ZIP_STORED)
print(OUT.name, len(files), 'files', f'{OUT.stat().st_size / 1e6:.1f} MB')
