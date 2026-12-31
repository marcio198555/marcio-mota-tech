# python3 -I sheet.py boards.json outdir: one picture of 100 small boards per difficulty step
import json, sys
from PIL import Image, ImageDraw
data = json.load(open(sys.argv[1]))
COL = [(255,110,140),(90,200,255),(255,200,80),(110,230,160)]
for step in range(4):
    bs = [b for b in data if b['step'] == step]
    T = 180
    im = Image.new('RGB', (T * 10, (T * 3 // 2 + 16) * 10), (22, 27, 54))
    d = ImageDraw.Draw(im)
    for k, b in enumerate(bs[:100]):
        ox, oy = (k % 10) * T, (k // 10) * (T * 3 // 2 + 16)
        c = min((T - 8) / b['w'], (T * 3 // 2 - 8) / b['h'])
        x0, y0 = ox + (T - c * b['w']) / 2, oy + (T * 3 // 2 - c * b['h']) / 2
        for cells, dr, sp in b['arrows']:
            pts = [(x0 + (q % b['w'] + .5) * c, y0 + (q // b['w'] + .5) * c) for q in cells]
            col = COL[dr] if not sp else [(255,255,255),(255,255,0),(130,130,150),(255,60,60)][sp - 1]
            d.line(pts, fill=col, width=max(2, int(c * .34)), joint='curve')
            hx, hy = pts[-1]
            dx, dy = [(0,-1),(1,0),(0,1),(-1,0)][dr]
            s = c * .46
            d.polygon([(hx + dx * s, hy + dy * s), (hx - dy * s * .8, hy + dx * s * .8), (hx + dy * s * .8, hy - dx * s * .8)], fill=col)
        d.text((ox + 4, oy + T * 3 // 2), b['label'], fill=(200, 205, 235))
    im.save(f"{sys.argv[2]}/boards-step{step}.png")
