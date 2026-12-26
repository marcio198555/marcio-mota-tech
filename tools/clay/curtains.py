"""3.0.1: the curtain between the game and an ad: every landscape out of focus, small (180 x 360) and as smooth as silk.

Usage: python3 tools/clay/curtains.py    reads game/assets/worlds/*.webp, writes game/assets/worlds/c/*.webp
"""
import glob, os
import cv2
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(HERE, 'game', 'assets', 'worlds')
os.makedirs(os.path.join(SRC, 'c'), exist_ok=True)
total = 0
for f in sorted(glob.glob(os.path.join(SRC, '*.webp'))):
    im = cv2.imread(f)
    h, w = im.shape[:2]
    # the middle of the picture as a phone shows it (cover, held at the lower edge)
    im = cv2.resize(im, (180, round(180 * h / w)), interpolation=cv2.INTER_AREA).astype(np.float32)
    im = cv2.GaussianBlur(im, (0, 0), 7, borderType=cv2.BORDER_REPLICATE)
    im = im * 0.88 + np.random.default_rng(5).normal(0, 0.5, im.shape)  # a breath of grain: no steps in the sky
    out = os.path.join(SRC, 'c', os.path.basename(f))
    cv2.imwrite(out, np.clip(im, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
    total += os.path.getsize(out)
print('%d KB' % (total // 1024))
