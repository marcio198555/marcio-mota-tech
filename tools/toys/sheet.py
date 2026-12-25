"""python3 sheet.py name [name ...] [-o file.jpg] : every toy from the front, both sides and behind."""
import sys, time, glob, importlib, numpy as np, cv2
sys.path.insert(0, '/home/claude/toys'); from toykit import look
def all_toys():
    d = {}
    for f in sorted(glob.glob('/home/claude/toys/t_*.py')): d.update(importlib.import_module(f.split('/')[-1][:-3]).TOYS)
    return d
if __name__ == '__main__':
    a = sys.argv[1:]; out = '/tmp/sheet.jpg'
    if '-o' in a: i = a.index('-o'); out = a[i + 1]; del a[i:i + 2]
    T = all_toys(); names = a or list(T); rows = []; views = (0, 38, 90, 180, -38) if len(names) < 5 else (0, 40, 180)
    for n in names: t = time.time(); r = T[n]().mesh(h=.022, dirs=20); im = np.hstack([look(r, y, 8 if y != 180 else 12, 300 if len(names) < 5 else 200) for y in views]); cv2.putText(im, f'{n} {len(r["v"]) // 1000}k', (6, 16), 0, .45, (255, 255, 255), 1, cv2.LINE_AA); rows.append(im); print(n, round(time.time() - t, 1), 's')
    if len(names) >= 5:
        while len(rows) % 2: rows.append(np.zeros_like(rows[0]))
        rows = [np.hstack(rows[i:i + 2]) for i in range(0, len(rows), 2)]
    cv2.imwrite(out, np.vstack(rows), [1, 88])
