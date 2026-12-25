"""compose.py worlds|end h|v [stills t,t,...] : the two scenes of the trailer that are put together from films and pictures of the farm.
worlds (beats 32-48): the lands in 3D, three side by side (h) or one after another (v); end (64-72 and the last sound): key art, name, store."""
import json, os, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); SCENE, WIDE = sys.argv[1], sys.argv[2] == 'h'; STILLS = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
LANG = os.environ.get('FILM_LANG', 'en'); T = json.load(open(f'{HERE}/words.json', encoding='utf-8'))[LANG]; OUT = os.environ.get('OUT', '/home/claude/trailer/v3/out'); LANDS = os.environ.get('LANDS', '/home/claude/trailer/v3/lands'); ART = os.environ.get('ART', '/home/claude/trailer/v3/art')
FPS = 30; B = 60 / 138; T0 = .5; K = float(os.environ.get('SCALE', 1)); W, H = (3840, 2160) if WIDE else (1440, 2560); W, H = round(W * K / 2) * 2, round(H * K / 2) * 2; U = H / 540 if WIDE else W / 360; TAG = f'{SCENE}-{LANG}-{"h" if WIDE else "v"}'
FROM, TO = dict(worlds=(32, 48), end=(64, 74.6))[SCENE]; first, last = round((T0 + FROM * B) * FPS), round((T0 + TO * B) * FPS)
cl = lambda x: max(0., min(1., x)); ease = lambda x: 1 - (1 - cl(x)) ** 3; back = lambda x: 1 + 2.7 * (cl(x) - 1) ** 3 + 1.7 * (cl(x) - 1) ** 2
def font(px, w=800):
    f = ImageFont.truetype(f'{HERE}/fonts/{T.get("file", "Baloo2.ttf")}', round(px))
    try: f.set_variation_by_axes([w])
    except Exception: pass
    return f
def word(text, px, fill='#ffffff', edge='#1b2160', deep='#12174a', thick=.095):
    """A word in the style of the game: thick dark edge, a step below it, a soft shadow. RGBA, premultiplied floats are not needed: straight alpha."""
    f = font(px); pad = round(px * .55); st = round(px * thick); x0, y0, x1, y1 = f.getbbox(text, stroke_width=st); im = Image.new('RGBA', (x1 - x0 + 2 * pad, y1 - y0 + 2 * pad)); p = (pad - x0, pad - y0)
    sh = Image.new('L', im.size); ImageDraw.Draw(sh).text((p[0], p[1] + px * .15), text, font=f, fill=150, stroke_width=st, stroke_fill=150); im.paste(Image.new('RGBA', im.size, '#06081c'), (0, 0), sh.filter(ImageFilter.GaussianBlur(px * .13)))
    d = ImageDraw.Draw(im); [d.text((p[0], p[1] + px * .075 * k / 4), text, font=f, fill=deep, stroke_width=st, stroke_fill=deep) for k in range(4, 0, -1)]; d.text(p, text, font=f, fill=fill, stroke_width=st, stroke_fill=edge); d.text(p, text, font=f, fill=fill); return im
def pill(text, px):
    f = font(px); x0, y0, x1, y1 = f.getbbox(text); w, h = round(x1 - x0 + px * 2.1), round(px * 1.75); pad = round(px * .8); im = Image.new('RGBA', (w + 2 * pad, h + 2 * pad)); s = Image.new('L', im.size); ImageDraw.Draw(s).rounded_rectangle((pad, pad + px * .28, pad + w, pad + h + px * .28), h // 2, fill=120); im.paste(Image.new('RGBA', im.size, '#06081c'), (0, 0), s.filter(ImageFilter.GaussianBlur(px * .22)))
    d = ImageDraw.Draw(im); d.rounded_rectangle((pad, pad + px * .1, pad + w, pad + h + px * .1), h // 2, fill='#c46a00'); m = Image.new('L', im.size); ImageDraw.Draw(m).rounded_rectangle((pad, pad, pad + w, pad + h), h // 2, fill=255); g = Image.fromarray(np.linspace([255, 224, 116], [255, 172, 34], im.size[1]).astype('u1')[:, None, :].repeat(im.size[0], 1)); im.paste(g, (0, 0), m)
    d = ImageDraw.Draw(im); d.text((im.size[0] / 2, pad + h / 2 + px * .04), text, font=f, fill='#3a2300', anchor='mm'); return im
def lay(frame, im, cx, cy, s=1., a=1., rot=0.):
    """im (RGBA, numpy) around cx, cy on the picture, scaled and turned."""
    if s <= .02 or a <= .004: return
    h, w = im.shape[:2]; r = np.hypot(w, h) / 2 * s + 3; x0, y0, x1, y1 = int(max(0, cx - r)), int(max(0, cy - r)), int(min(W, cx + r)), int(min(H, cy + r))
    if x1 <= x0 or y1 <= y0: return
    M = cv2.getRotationMatrix2D((w / 2, h / 2), -rot, s); M[0, 2] += cx - w / 2 - x0; M[1, 2] += cy - h / 2 - y0; q = cv2.warpAffine(im, M, (x1 - x0, y1 - y0), flags=cv2.INTER_AREA if s < .7 else cv2.INTER_LINEAR); al = (q[..., 3].astype('u2') * round(a * 256) >> 8).astype('u2')[..., None]
    z = frame[y0:y1, x0:x1]; z[:] = ((z.astype('u2') * (255 - al) + q[..., :3].astype('u2') * al) // 255).astype('u1')
A = lambda im: np.asarray(im.convert('RGBA')).copy()
ff = None if STILLS else subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '11', '-pix_fmt', 'yuv420p', f'{OUT}/{TAG}.mp4'], stdin=subprocess.PIPE)
def give(n, frame):
    if ff: ff.stdin.write(frame.tobytes())
    elif any(abs(s - n / FPS) < .5 / FPS for s in STILLS): Image.fromarray(frame).save(f'{OUT}/still-{TAG}-{n / FPS:05.2f}.jpg', quality=88)
if SCENE == 'worlds':
    ORDER = ['candy', 'ocean', 'volcano', 'glacier', 'desert', 'space', 'zen', 'rush', 'lagoon', 'newyear', 'blossom', 'neon', 'rainbow', 'forest', 'daily', 'picture'] if WIDE else ['candy', 'volcano', 'glacier', 'space', 'desert', 'rush', 'blossom', 'rainbow']
    files = {f.split('-')[0]: f for f in sorted(os.listdir(LANDS)) if f.endswith('-big.mp4')}; caps = {}; seen = {}
    GAP = round(4 * U) if WIDE else 0; PW = (W - 2 * GAP) // 3 if WIDE else W; X = [k * (PW + GAP) for k in range(3)] if WIDE else [0]; STEP = 1 if WIDE else 2
    def take(name, i, zoom):
        if name not in caps: caps[name] = cv2.VideoCapture(f'{LANDS}/{files[name]}'); seen[name] = (-1, None)
        k, im = seen[name]
        while k < i:
            ok, x = caps[name].read()
            if not ok: break
            k, im = k + 1, x
        seen[name] = (k, im); h, w = im.shape[:2]; s = max(PW / w, H / h) * zoom; cw, ch = PW / s, H / s; x0, y0 = (w - cw) / 2, (h - ch) * .62
        M = np.float32([[s, 0, -x0 * s], [0, s, -y0 * s]]); return cv2.cvtColor(cv2.warpAffine(im, M, (PW, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), cv2.COLOR_BGR2RGB)
    # The lands slide in over the last picture of the scene before.
    under = np.full((H, W, 3), (18, 166, 219), 'u1'); before = f'{OUT}/fox-{LANG}-{"h" if WIDE else "v"}.mp4'
    if os.path.exists(before):
        q = cv2.VideoCapture(before); q.set(cv2.CAP_PROP_POS_FRAMES, max(0, q.get(cv2.CAP_PROP_FRAME_COUNT) - 1)); ok, x = q.read()
        if ok: under = cv2.cvtColor(cv2.resize(x, (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
    w1, w2 = A(word(T['c'][0], 62 * U if WIDE else 60 * U)), A(word(T['c'][1], 62 * U if WIDE else 60 * U, '#ffd23f')); lim = W * (.9 if WIDE else .96); f1, f2 = min(1, lim / w1.shape[1]), min(1, lim / w2.shape[1])
    for n in range(first, last):
        t = n / FPS; z = (t - T0) / B - FROM; frame = under.copy()
        if WIDE and z >= 2:
            for x in X[1:]: frame[:, x - GAP:x] = 255
        for p in range(3 if WIDE else 1):
            turns = [k for k in range(len(ORDER)) if (k % 3 == p if WIDE else True) and k * STEP <= z + 1e-6]; now = turns[-1] if turns else None
            if now is None: continue
            u = ease((z - now * STEP) * B / .26); prev = turns[-2] if len(turns) > 1 else None; d = 1 if (now + p) % 2 else -1
            img = take(ORDER[now], int((z - now * STEP) * B * FPS + .01), 1.0 + .10 * (1 - u) + .012 * (z - now * STEP)); off = round((1 - u) * H) * d
            if u < .999 and prev is not None:
                old = take(ORDER[prev], int((z - prev * STEP) * B * FPS + .01), 1.02); oo = off - H * d
                if d > 0: frame[:off, X[p]:X[p] + PW] = old[H - off:] if off else old[:0]; frame[off:, X[p]:X[p] + PW] = img[:H - off]
                else: k = -off; frame[H - k:, X[p]:X[p] + PW] = old[:k] if k else old[:0]; frame[:H - k, X[p]:X[p] + PW] = img[k:]
            else:
                if off > 0: frame[off:, X[p]:X[p] + PW] = img[:H - off]
                elif off < 0: frame[:H + off, X[p]:X[p] + PW] = img[-off:]
                else: frame[:, X[p]:X[p] + PW] = img
        beat = 1 + .035 * np.exp(-((z % 1) * B) * 9); pad = round(.55 * 60 * U)
        if WIDE:  # one line over all three
            a, c = (w1.shape[1] - 2 * pad) * f1, (w2.shape[1] - 2 * pad) * f2; gap = 17 * U; full = a + c + gap; f = min(1, W * .9 / full); left = (W - full * f) / 2; place = ((w1, f1 * f, 3.0, left + a * f / 2, H * .125), (w2, f2 * f, 4.0, left + full * f - c * f / 2, H * .125))
        else: place = ((w1, f1, .15, W / 2, H * .875 - 29 * U), (w2, f2, 1.0, W / 2, H * .875 + 29 * U))
        for im, f, at, x, y in place:
            q = (z - at) * B
            if q > 0: lay(frame, im, x, y, f * (.6 + .4 * back(q / .3)) * beat, cl(q / .08))
        give(n, frame)
else:
    key = Image.open(f'{ART}/keyart-{"wide" if WIDE else "tall"}.png').convert('RGB'); key = np.asarray(key).copy()
    if WIDE:  # 16:9 needs more sky than the banner has
        more = round(key.shape[1] * 9 / 16 * 1.012) - key.shape[0]; row = cv2.GaussianBlur(key[:3].mean(0, keepdims=True).astype('f4'), (801, 1), 0, borderType=cv2.BORDER_REPLICATE); low = cv2.GaussianBlur(key[60:63].mean(0, keepdims=True).astype('f4'), (801, 1), 0, borderType=cv2.BORDER_REPLICATE); step = np.clip((row - low) / 62, -.2, .02); k = np.arange(more, 0, -1)[:, None, None]
        sky = row + step * k * .55 + np.random.default_rng(1).normal(0, .6, (more, key.shape[1], 1)); key = np.concatenate([np.clip(sky, 0, 255).astype('u1'), key])
    kh, kw = key.shape[:2]; logo = Image.open(f'{ART}/logo.png').convert('RGBA'); logo = logo.crop(logo.getbbox()); lw = round(W * (.365 if WIDE else .76)); logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
    pad = round(lw * .06); big = Image.new('RGBA', (logo.width + 2 * pad, logo.height + 2 * pad)); s = Image.new('L', big.size); s.paste(logo.getchannel('A'), (pad, pad + round(lw * .018))); big.paste(Image.new('RGBA', big.size, '#0b2a5e'), (0, 0), s.filter(ImageFilter.GaussianBlur(lw * .018)).point(lambda v: v * .45)); big.paste(logo, (pad, pad), logo); logo = A(big)
    sub, free = A(word(T['sub'], (25 if WIDE else 24) * U)), A(pill(T['free'], (24 if WIDE else 23) * U)); lim = W * (.40 if WIDE else .90); fs, fp = min(1, lim / sub.shape[1]), min(1, lim / free.shape[1])
    rng = np.random.default_rng(4); COL = [(255, 209, 102), (255, 127, 114), (121, 204, 255), (181, 227, 82), (255, 255, 255), (211, 189, 255)]; bits = [dict(x=rng.uniform(-.1, 1.1), y=rng.uniform(-.9, -.05), v=rng.uniform(.42, .95), s=rng.uniform(3, 7.5) * U, a=rng.uniform(0, 6.3), w=rng.uniform(4, 11), c=COL[k % 6]) for k in range(190)]
    for n in range(first, last):
        t = n / FPS; z = (t - T0) / B - FROM; u = (n - first) / (last - first)
        hit = max((np.exp(-(z - b) * B * 8) if z >= b else 0) for b in (0, 1, 2, 3, 4, 5.5, 6)) ; zoom = 1.075 - .06 * ease(z / 8) + .012 * hit
        s = max(W / kw, H / kh) * zoom; M = np.float32([[s, 0, W * (.985 if WIDE else .5) - kw * s * (.985 if WIDE else .5)], [0, s, H * .62 - kh * s * .62]]); frame = cv2.warpAffine(key, M, (W, H), flags=cv2.INTER_AREA if s < .9 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        cx, cy = (W * .212, H * .36) if WIDE else (W * .5, H * .103)
        lay(frame, logo, cx, cy, .5 * 0 + back(z * B / .36) * (1 + .02 * hit), cl(z * B / .06), -7 * (1 - ease(z * B / .4)))
        q = (z - 2) * B; q > 0 and lay(frame, sub, cx, cy + (98 * U if WIDE else 77 * U), fs * (.6 + .4 * back(q / .3)), cl(q / .08))
        q = (z - 4) * B; q > 0 and lay(frame, free, cx, cy + (146 * U if WIDE else 112 * U), fp * (.5 + .5 * back(q / .32)) * (1 + .03 * np.sin(max(0, q - .5) * 6.2)), cl(q / .08))
        q = (z - 6) * B
        if q > -.02:
            for b in bits:
                y = b['y'] + b['v'] * (q + .02) * 1.25 + .12 * (q + .02) ** 2; x = b['x'] + .02 * np.sin(b['a'] + q * 3)
                if -.05 < y < 1.05: c = cv2.boxPoints(((x * W, y * H), (b['s'] * 1.7, max(1.5, b['s'] * abs(np.cos(b['a'] + q * b['w'])))), np.degrees(b['a'] + q * 2.2))); cv2.fillConvexPoly(frame, np.round(c * 16).astype(np.int32), b['c'], cv2.LINE_AA, 4)
        fl = .85 * (1 - cl(z * B / .22))
        if fl > .01: frame = cv2.addWeighted(frame, 1 - fl, np.full_like(frame, 255), fl, 0)
        end = cl((TO - FROM - z) * B / .5)
        if end < 1: frame = cv2.convertScaleAbs(frame, alpha=end ** .8)
        give(n, frame)
if ff: ff.stdin.close(); ff.wait()
print(TAG, 'pictures', last - first)
