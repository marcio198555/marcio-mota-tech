"""2.1: makes the pictures and the font of the website, into site/static/ (kept in the repository).

    python3 tools/site_art.py

Only needed when a drawing changes. Uses game/node_modules/.bin/tsx, rsvg-convert, Pillow and fontTools.
The font is Poppins Bold (SIL Open Font License 1.1), cut down to the Latin letters.
"""
import subprocess
import sys
import tempfile
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
STATIC = ROOT / 'site/static'
FONTS = Path('/usr/share/fonts/truetype/google-fonts')

LATIN = [
    *range(0x20, 0x7F), *range(0xA0, 0x180), 0x218, 0x219, 0x21A, 0x21B,
    0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2022, 0x2026, 0x2039, 0x203A, 0x20AC,
]


def brotli_from_node(folder):
    """fontTools needs the brotli module for woff2. Where it is missing, Node's own brotli does the work."""
    try:
        import brotli  # noqa: F401
        return
    except ImportError:
        pass
    (folder / 'brotli.py').write_text(
        'import subprocess\n'
        'MODE_GENERIC, MODE_TEXT, MODE_FONT = 0, 1, 2\n'
        'JS = ("const z=require(\'zlib\');const b=[];process.stdin.on(\'data\',d=>b.push(d)).on(\'end\',()=>{"\n'
        '      "const c=z.constants;process.stdout.write(z.brotliCompressSync(Buffer.concat(b),{params:{"\n'
        '      "[c.BROTLI_PARAM_MODE]:c.BROTLI_MODE_FONT,[c.BROTLI_PARAM_QUALITY]:11}}))})")\n'
        'def compress(data, mode=MODE_FONT, **_):\n'
        '    return subprocess.run(["node", "-e", JS], input=bytes(data), stdout=subprocess.PIPE, check=True).stdout\n'
    )
    sys.path.insert(0, str(folder))


def font(folder):
    brotli_from_node(folder)
    from fontTools import subset
    from fontTools.ttLib import TTFont

    source = TTFont(FONTS / 'Poppins-Bold.ttf')
    have = source.getBestCmap()
    keep = [c for c in LATIN if c in have]
    options = subset.Options()
    options.flavor = 'woff2'
    options.layout_features = ['kern', 'liga', 'ccmp', 'locl', 'mark']
    options.name_IDs = [0, 1, 2, 13, 14]
    options.hinting = False
    cut = subset.Subsetter(options)
    cut.populate(unicodes=keep)
    cut.subset(source)
    out = STATIC / 'fonts/poppins-700.woff2'
    out.parent.mkdir(parents=True, exist_ok=True)
    subset.save_font(source, str(out), options)
    # tools/site.py looks here to know whether a language can use the font for its headings.
    (ROOT / 'site/font-chars.txt').write_text(''.join(chr(c) for c in keep if c > 0x20 and c != 0xAD), encoding='utf-8')
    licence = (FONTS / 'ofl/montserrat/OFL.txt').read_text(encoding='utf-8').split('\n', 1)[1]
    (out.parent / 'OFL.txt').write_text(
        'Copyright 2020 The Poppins Project Authors (https://github.com/itfoundry/Poppins)\n' + licence, encoding='utf-8')


def png(svg, width):
    data = subprocess.run(['rsvg-convert', '-w', str(width), str(svg)], stdout=subprocess.PIPE, check=True).stdout
    return Image.open(BytesIO(data))


def main():
    img = STATIC / 'img'
    img.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        subprocess.run([str(ROOT / 'game/node_modules/.bin/tsx'), str(ROOT / 'site/make-art.ts'), str(tmp / 'svg')], check=True)
        art = tmp / 'svg'
        for name in ('icon.svg', 'board.svg', 'poster.svg'):
            (img / name).write_bytes((art / name).read_bytes())
        (ROOT / 'site/emblem.svg').write_bytes((art / 'emblem.svg').read_bytes())
        png(art / 'icon-square.svg', 180).convert('RGB').save(img / 'apple-touch-icon.png', optimize=True)
        for size in (192, 512):
            png(art / 'icon.svg', size).save(img / f'icon-{size}.png', optimize=True)
        png(art / 'icon-maskable.svg', 512).convert('RGB').save(img / 'icon-maskable-512.png', optimize=True)
        # Flat colours: a palette keeps the preview small, so that messengers show it at once.
        og = png(art / 'og.svg', 1200).convert('RGB')
        og.quantize(128, dither=Image.Dither.NONE).save(img / 'og.png', optimize=True)
        ico = [png(art / 'icon.svg', s).convert('RGBA') for s in (16, 32, 48)]
        ico[2].save(STATIC / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])
        font(tmp)
    for path in sorted(STATIC.rglob('*')):
        if path.is_file():
            print(f'{path.stat().st_size:8d}  {path.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
