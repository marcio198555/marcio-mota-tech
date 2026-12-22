"""Writes the pictures of the game (game/assets) from the renders. usage: assets.py [game dir]"""
import sys, os, glob
import cv2, numpy as np
from PIL import Image
G = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/wt/final/game'
A = '/home/claude/art'
os.makedirs(G + '/assets/worlds/t', exist_ok=True); os.makedirs(G + '/assets/pics/t', exist_ok=True)
tot = 0
def save(im, path, q):
    global tot
    im.save(path, 'WEBP', quality=q, method=6, alpha_quality=90); tot += os.path.getsize(path)
for f in sorted(glob.glob(A + '/worlds/*.png')):
    k = os.path.basename(f)[:-4]
    if k.endswith('-t'): continue
    im = Image.open(f).convert('RGB'); W, H = im.size
    save(im, f'{G}/assets/worlds/{k}.webp', 80)
    save(im.crop((0, int(H * .74), W, H - int(H * .012))).resize((640, 316), Image.LANCZOS), f'{G}/assets/worlds/t/{k}.webp', 78)
for f in sorted(glob.glob(A + '/puffy/*.png')):
    k = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA')
    a = np.array(im); m = a[..., 3] == 0
    # colour of the edge under the transparent part: no dark line when the picture is made smaller
    bg = cv2.inpaint(a[..., :3], m.astype(np.uint8), 3, cv2.INPAINT_TELEA) if False else a[..., :3]
    im = Image.fromarray(np.dstack([bg, a[..., 3]]))
    save(im, f'{G}/assets/pics/{k}.webp', 86); save(im.resize((264, 264), Image.LANCZOS), f'{G}/assets/pics/t/{k}.webp', 84)
print(round(tot / 1e6, 2), 'MB', len(os.listdir(G + '/assets/worlds')) - 1, 'worlds', len(os.listdir(G + '/assets/pics')) - 1, 'pictures')
