"""The logo and the icon in the clay of the game. -> /home/claude/art/brand/*.png"""
import os
from claylib import *
from PIL import Image, ImageDraw, ImageFont
import cairocffi as cairo
from math import pi
OUT = '/home/claude/art/brand/'; os.makedirs(OUT, exist_ok=True)
def relief(parts, W, H, L=None, bg=None, sss=0, bevel=1.2):
    """parts, back to front: (mask, colour or (top, bottom), z, puff, cap, gloss) in pixels -> linear RGB, alpha"""
    who = np.zeros((H, W), np.int32); base = np.zeros((H, W), np.float32); alb = np.zeros((H, W, 3), np.float32); gl = np.full((H, W), .5, np.float32); puff, cap = [0], [1]
    if bg is not None: who[:] = 1; alb[:] = bg; puff.append(0); cap.append(1); gl[:] = .35
    for m, c, z, pf, cp, g in parts:
        n = len(puff); who[m] = n; base[m] = z; gl[m] = g; puff.append(pf); cap.append(cp)
        if isinstance(c, tuple):
            ys = np.where(m.any(1))[0]; t = np.clip((np.arange(H) - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1)[:, None]; q = (hexlin(c[0]) * (1 - t) + hexlin(c[1]) * t).astype(np.float32); alb[m] = np.repeat(q[:, None], W, 1)[m]
        else: alb[m] = hexlin(c)
    lump = inflate(who, size=1000); cap = np.array(cap, np.float32)[who]; pf = np.array(puff, np.float32)[who]
    h = blur(base, bevel * 2.2) + blur(pf * cap * np.tanh(lump / cap), bevel); solid = who > 0
    D, S = shine(h, alb, gl, solid, L or light(maxdist=W * .3, nkey=14, nsky=22, nspec=10))
    return finish(alb, D, S, solid, sss=sss or W * .002), solid.astype(np.float32)
def save(rgb, a, w, h, path, noise=False):
    f = cv2.resize(np.dstack([rgb * a[..., None], a]), (w, h), interpolation=cv2.INTER_AREA); al = f[..., 3:]; c = lin2srgb(f[..., :3] / np.maximum(al, 1e-3))
    if noise: c = c + (np.random.default_rng(1).random(c.shape) - .5) * 1.4
    cv2.imwrite(path, np.dstack([c[..., ::-1], al * 255]).clip(0, 255).astype(np.uint8) if al.min() < .999 else c[..., ::-1].clip(0, 255).astype(np.uint8))
def text(W, H, s, size, x, y, font='/tmp/Fredoka.ttf', wght=700):
    im = Image.new('L', (W, H)); f = ImageFont.truetype(font, size)
    try: f.set_variation_by_axes([wght, 100] if 'Fredoka' in font else [wght])
    except Exception as e: print(e)
    ImageDraw.Draw(im).text((x, y), s, font=f, fill=255, anchor='mm'); return np.array(im) > 127
def draw(W, H, fn):
    s = cairo.ImageSurface(cairo.FORMAT_A8, W, H); c = cairo.Context(s); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); fn(c); s.flush()
    return np.frombuffer(bytes(s.get_data()), np.uint8).reshape(H, s.get_stride())[:, :W] > 127
def grow(m, r): return cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))) > 0
def arrow(pts, d, cs, lw=.30):
    """An arrow of the game: bead, body, head."""
    (hx, hy), (dx, dy) = pts[-1], d
    def f(c):
        c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.set_line_width(cs * lw); c.stroke(); c.arc(pts[0][0], pts[0][1], cs * lw * .82, 0, 2 * pi); c.fill()
        tip = (hx + dx * cs * .46, hy + dy * cs * .46); b = (hx - dx * cs * .12, hy - dy * cs * .12); k = cs * .35
        c.move_to(*tip); c.line_to(b[0] - dy * k, b[1] + dx * k); c.line_to(b[0] + dy * k, b[1] - dx * k); c.close_path(); c.set_line_width(cs * .10); c.fill_preserve(); c.stroke()
    return f
KNOT = [([(0, 0), (1, 0), (2, 0), (3, 0)], (1, 0), '#FFC83D'), ([(0, 3), (0, 2), (0, 1)], (0, -1), '#3FB4FF'), ([(1, 1), (2, 1), (3, 1), (3, 2), (3, 3)], (0, 1), '#FF5A80'), ([(1, 3), (2, 3), (2, 2), (1, 2)], (-1, 0), '#45D995')]
def knot(W, H, cx, cy, span, z, fat=.40):
    cs = span / 4; o = []
    for cells, d, col in KNOT:
        m = draw(W, H, arrow([(cx - span / 2 + (x + .5) * cs, cy - span / 2 + (y + .5) * cs) for x, y in cells], d, cs, fat)); o.append((m, col, z, 1.25, cs * .24, .72))
    return o
if __name__ == '__main__':
    # logo
    W, H = 3200, 1560; t = text(W, H, 'Fletch', 1010, W // 2, 600); a = draw(W, H, arrow([(330, 1240), (2700, 1240)], (1, 0), 330, .40)); both = grow(t | a, 58)
    parts = [(both, ('#2B3480', '#1A2052'), 0, 1.0, 46, .5), (t, ('#FFFDF6', '#FFE9C4'), 60, 1.25, 70, .66), (a, ('#FFD25A', '#FFB02E'), 60, 1.25, 60, .72)]
    rgb, al = relief(parts, W, H, light(maxdist=700, nkey=14, nsky=22, nspec=10), bevel=3); save(rgb, al, 1200, 585, OUT + 'logo.png')
    # icon: full square, and the two layers of the adaptive icon
    W = 2048; yy = np.linspace(0, 1, W, dtype=np.float32)[:, None, None]; bg = hexlin('#3B46B8') * (1 - yy) + hexlin('#1C1F5E') * yy; bg = np.repeat(bg, W, 1)
    rgb, al = relief(knot(W, W, W / 2, W / 2, W * .70, 70), W, W, light(maxdist=700, nkey=16, nsky=24, nspec=12), bg=bg, bevel=2.4); save(rgb, al, 1024, 1024, OUT + 'icon-1024.png', True)
    rgb, al = relief(knot(W, W, W / 2, W / 2, W * .50, 0), W, W, light(maxdist=700, nkey=16, nsky=24, nspec=12), bevel=2.4); save(rgb, al, 432, 432, OUT + 'icon-foreground.png')
    print('ok')
