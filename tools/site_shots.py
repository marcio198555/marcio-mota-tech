"""2.1: the pictures of the game on the website, one set per language: site/static/img/shots/<language>-<n>.webp.

    python3 tools/site_shots.py FOLDER              every language of site/config.json that has none yet
    python3 tools/site_shots.py FOLDER ko zh-tw     these languages, again

FOLDER holds the pictures of the store, <language>/<n>.jpg with n from 1 to 9 (9:16, their words are in
site/captions.json). The site shows four of them, 540 x 960, about 45 kB each. Needs Pillow.
"""
import json
import sys
from io import BytesIO
from pathlib import Path

#: The pictures the site shows (tools/site.py reads this too).
SHOTS = (1, 2, 3, 6)

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'site/static/img/shots'


def srgb(image):
    """The pixels in sRGB, without the colour profile of the file."""
    from PIL import ImageCms
    profile = image.info.get('icc_profile')
    if not profile:
        return image.convert('RGB')
    source = ImageCms.ImageCmsProfile(BytesIO(profile))
    if ImageCms.getProfileDescription(source).strip().lower().startswith('srgb'):
        return image.convert('RGB')
    return ImageCms.profileToProfile(image, source, ImageCms.createProfile('sRGB'), outputMode='RGB')


def main():
    from PIL import Image
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    folder = Path(sys.argv[1])
    languages = json.loads((ROOT / 'site/config.json').read_text(encoding='utf-8'))['languages']
    wanted = sys.argv[2:] or [c for c in languages if not all((OUT / f'{c}-{n}.webp').exists() for n in SHOTS)]
    OUT.mkdir(parents=True, exist_ok=True)
    for code in wanted:
        sizes = []
        for n in SHOTS:
            with Image.open(folder / code / f'{n}.jpg') as image:
                if abs(image.width * 16 - image.height * 9) > 16:
                    sys.exit(f'{folder / code}/{n}.jpg is not 9:16')
                small = srgb(image).resize((540, 960), Image.LANCZOS)
            path = OUT / f'{code}-{n}.webp'
            small.save(path, 'WEBP', quality=82, method=6)
            sizes.append(path.stat().st_size)
        print(f'{code:<6} ' + ' '.join(f'{s / 1000:5.1f} kB' for s in sizes))


if __name__ == '__main__':
    main()
