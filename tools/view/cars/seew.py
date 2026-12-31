"""Looks at the wheels: python3 seew.py [name …] → /tmp/wheels.png"""
import sys, time; sys.path[:0] = ['/home/claude/wt/v5/tools/toys', '/home/claude/wt/v5/tools/lands']
import numpy as np; from PIL import Image
import toykit as K, t_wheels as W
N = sys.argv[1:] or list(W.WHEELS); S = 400; Z = Image.new('RGB', (S * min(5, len(N)), S * ((len(N) + 4) // 5)), (110, 150, 190))
for i, n in enumerate(N):
    t0 = time.time(); r = W.WHEELS[n]().mesh(h=.018, dirs=24); v, q = K.pose(r); a = K.portrait(r, -58, 12, S, v=v, n=q).reshape(S, 2, S, 2, 4).mean((1, 3)); al = np.clip(a[..., 3:], 0, 1); x, y = i % 5 * S, i // 5 * S; b = np.asarray(Z.crop((x, y, x + S, y + S))) / 255; Z.paste(Image.fromarray((np.clip(a[..., :3] + b * (1 - al), 0, 1) * 255).astype('u1')), (x, y)); print(n, len(v), f'{time.time() - t0:.0f}s', flush=True)
Z.save('/tmp/wheels.png')
