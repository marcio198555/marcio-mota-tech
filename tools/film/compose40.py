"""compose40.py h|v <language> <out.mp4> [stills t,t,...] : the 4.0 trailer: the scenes filmed by film40.py one after the other, the words of the
language, the wipes, the music of the game. SHARP: pixels for one of the page (as the scenes were filmed); OUT: folder with the scenes."""
import json, math, os, subprocess, sys, wave
import cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); S, LANG, DEST = sys.argv[1:4]; STILLS = [float(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
WIDE = S == 'h'; OUT = os.path.abspath(os.environ.get('OUT', '/tmp/film40')); D = float(os.environ.get('SHARP', '4')); FPS = 30; PW, PH = (960, 540) if WIDE else (360, 640); W, H = round(PW * D), round(PH * D); T = json.load(open(f'{HERE}/words40.json', encoding='utf-8'))[LANG]
MUSIC = os.environ.get('MUSIC', HERE + '/../../game/assets/sound/music'); B, P = 60 / 108, 60 / 84
AT = {}; t = 0
for k, n in (('egg', 16 * B), ('ball', 12 * P), ('flat', 8 * B), ('hard', 8 * B), ('choir', 8 * B), ('end', 8 * B)): AT[k] = t; t += n
END = t; N = round(END * FPS); cl = lambda x: max(0., min(1., x)); back = lambda x: 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; out3 = lambda x: 1 - (1 - x) ** 3
# ---------------------------------------------------------------- words, as small pictures with a clear ground
from playwright.sync_api import sync_playwright
FONT = {'ja': 'Rounded'}.get(LANG, 'Baloo'); SPR = {}
CSS = """@font-face{font-family:Baloo;src:url(file://%s/fonts/Baloo2.ttf);font-weight:400 800}@font-face{font-family:Rounded;src:url(file://%s/fonts/MPLUSRounded1c-Black.ttf)}
*{margin:0}body{background:transparent;font-family:%s,Baloo,'Noto Sans CJK JP','Noto Sans Thai','Noto Sans Devanagari','Noto Sans Arabic',sans-serif}#x{display:inline-block;padding:26px;white-space:nowrap;font-weight:800;line-height:1}
.c{color:#fff;letter-spacing:-.3px}.c.y{color:#ffd23f}.c span{-webkit-text-stroke:.19em #1b2160;paint-order:stroke fill;filter:drop-shadow(0 3.5px 0 #12174a) drop-shadow(0 7px 9px rgba(6,8,34,.42))}
.p b{display:inline-block;padding:.32em .8em .22em;border-radius:99px;color:#fff;border:.1em solid #fff;box-shadow:0 5px 12px rgba(6,8,34,.35);font-weight:800}
.b b{display:inline-block;padding:.42em .95em .32em;border-radius:99px;color:#1b2140;background:linear-gradient(#ffe07a,#ffc02e);box-shadow:0 .16em 0 #c98a0c,0 .4em .7em rgba(6,8,34,.35)}
.t i{position:relative;display:flex;width:132px;height:44px;border-radius:22px;background:rgba(12,18,52,.78);border:2.5px solid #fff;box-shadow:0 6px 14px rgba(6,8,34,.35);font-style:normal;font-size:24px;color:#fff;align-items:center}
.t u{position:absolute;top:3px;bottom:3px;width:64px;border-radius:19px;background:linear-gradient(#ffe07a,#ffc02e)}.t s{position:relative;flex:1;text-align:center;text-decoration:none;padding-top:.12em}""" % (HERE, HERE, FONT)
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('CHANNEL') or None, args=['--no-sandbox', '--force-color-profile=srgb']); pg = b.new_page(viewport={'width': 1000, 'height': 400}, device_scale_factor=D); tmp = f'{OUT}/words.html'
    def sprite(name, body, size, lim=0):
        """name -> picture (premultiplied) and the size it got; it gets smaller until it is no wider than lim"""
        open(tmp, 'w', encoding='utf-8').write(f'<!DOCTYPE html><html lang="{LANG[:2]}"><meta charset="utf-8"><style>{CSS}</style><div id=x dir="{"rtl" if LANG == "ar" else "ltr"}" style="font-size:{size}px">{body}</div>'); pg.goto('file://' + tmp); pg.evaluate('()=>document.fonts.ready')
        width = lambda: pg.evaluate('()=>document.getElementById("x").getBoundingClientRect().width-52')
        while lim and width() > lim and size > 14: size -= 1; pg.evaluate('(s)=>{document.getElementById("x").style.fontSize=s+"px"}', size)
        raw = pg.locator('#x').screenshot(omit_background=True); im = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_UNCHANGED); im = cv2.cvtColor(im, cv2.COLOR_BGRA2RGBA); a = im[:, :, 3:]
        SPR[name] = (cv2.multiply(im[:, :, :3], cv2.merge([a, a, a]), scale=1 / 255), im[:, :, 3], size); return size
    def lines(key, size, lim):
        for tries in range(2):  # both lines in the size of the smaller one
            got = [sprite(f'{key}{i}', f'<div class="c{" y" if i else ""}"><span>{l}</span></div>', size, lim) for i, l in enumerate(T[key])]
            if len(set(got)) == 1: break
            size = min(got)
    for k in ('egg', 'ball', 'flat'): lines(k, 56 if WIDE else 50, (340 if k == 'ball' else 366 if k == 'flat' else 380) if WIDE else 330)
    lines('hard', 48 if WIDE else 44, 420 if WIDE else 330); lines('choir', 48 if WIDE else 50, 340 if WIDE else 330)
    for i, (n, c) in enumerate(zip(T['pills'], ('#35b56a', '#f0a51e', '#f0672e', '#e63e6d'))): sprite(f'pill{i}', f'<div class=p><b style="background:{c}">{n}</b></div>', 27 if WIDE else 22, 190 if WIDE else 150)
    for i in range(11): sprite(f'tog{i}', f'<div class=t><i><u style="right:{3 + 63 * i / 10}px"></u><s style="color:{"#1b2140" if i > 5 else "#fff"}">2D</s><s style="color:{"#1b2140" if i < 5 else "#fff"}">3D</s></i></div>', 24)
    sprite('sub', f'<div class=c><span>{T["sub"]}</span></div>', 34 if WIDE else 30, 380 if WIDE else 320); sprite('free', f'<div class=b><b>{T["free"]}</b></div>', 31 if WIDE else 28, 400 if WIDE else 320); b.close()
lg = cv2.cvtColor(cv2.imread(HERE + '/logo.png', cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA); w = round((392 if WIDE else 300) * D); lg = cv2.resize(lg, (w, round(lg.shape[0] * w / lg.shape[1])), interpolation=cv2.INTER_AREA if w < lg.shape[1] else cv2.INTER_CUBIC); a = lg[:, :, 3:]
SPR['logo'] = (cv2.multiply(lg[:, :, :3], cv2.merge([a, a, a]), scale=1 / 255), lg[:, :, 3], 0)
def put(im, name, x, y, scale=1., alpha=1., ox=.5):
    """a small picture on the page: its middle at (x, y) of the page; ox 0: its left edge at x"""
    if alpha <= 0 or scale <= .02: return
    c, a, _ = SPR[name]
    if abs(scale - 1) > .002: s = (max(1, round(c.shape[1] * scale)), max(1, round(c.shape[0] * scale))); c, a = cv2.resize(c, s, interpolation=cv2.INTER_LINEAR), cv2.resize(a, s, interpolation=cv2.INTER_LINEAR)
    if alpha < 1: c, a = cv2.convertScaleAbs(c, alpha=alpha), cv2.convertScaleAbs(a, alpha=alpha)
    h, w = a.shape; pad = 0 if name == 'logo' else 26 * D
    x0 = round(x * D - w / 2) if ox == .5 else round(x * D - pad * scale); y0 = round(y * D - h / 2); u0, v0, u1, v1 = max(0, -x0), max(0, -y0), min(w, im.shape[1] - x0), min(h, im.shape[0] - y0)
    if u1 <= u0 or v1 <= v0: return
    part = im[y0 + v0:y0 + v1, x0 + u0:x0 + u1]; m = 255 - a[v0:v1, u0:u1]; part[:] = cv2.add(cv2.multiply(part, cv2.merge([m, m, m]), scale=1 / 255), c[v0:v1, u0:u1])
def pop(im, name, x, y, u, ox=.5, gone=0.):
    """u: seconds since it came; it jumps into its place"""
    if u >= 0: k = cl(u / .32); put(im, name, x, y + (1 - cl(u / .3)) * 14 - gone * 20, .7 + .3 * back(k), cl(u / .1) * (1 - gone), ox)
def words(im, key, u, x, y, ox, step, second=.0, gone=0.):
    s = SPR[f'{key}0'][2]; n = len(T[key])
    for i in range(n): pop(im, f'{key}{i}', x, y + (i - (n - 1) / 2) * s * step, u - i * second, ox, gone)
# ---------------------------------------------------------------- the scenes
class Clip:
    def __init__(self, name, wh=(W, H)):
        self.wh = wh; self.k = -1; self.last = None; self.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', f'{OUT}/{name}-{S}.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=1 << 24)
    def at(self, k):
        while self.k < k:
            raw = self.p.stdout.read(self.wh[0] * self.wh[1] * 3); self.k += 1
            if len(raw) == self.wh[0] * self.wh[1] * 3: self.last = np.frombuffer(raw, np.uint8).reshape(self.wh[1], self.wh[0], 3)
        return self.last
C = {k: Clip(k) for k in ('egg', 'ball', 'flat', 'choir', 'end')}; QW, QH = (PW // 4, PH) if WIDE else (PW // 2, PH // 2); Q = [Clip(f'hard{i}', (round(QW * D), round(QH * D))) for i in range(4)]
GOLD = ((255, 236, 160), (255, 196, 46), (176, 112, 10))
def wipe(a, b, u, turn):
    """b comes over a behind a slanting line of gold"""
    if u >= 1: return b.copy()
    im = a.copy(); lean = H * .32; edge = (-lean - 40 * D) + (W + 2 * lean + 80 * D) * (u * u * (3 - 2 * u)); f = (lambda x: W - x) if turn else (lambda x: x)
    poly = lambda x0, x1: np.array([[f(x0 + lean / 2), 0], [f(x1 + lean / 2), 0], [f(x1 - lean / 2), H], [f(x0 - lean / 2), H]], np.float32); m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.round(poly(-4 * W, edge) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); cv2.copyTo(b, cv2.threshold(m, 127, 255, cv2.THRESH_BINARY)[1], im)
    for (x0, x1), c in zip(((-7, -4.5), (-4.5, 2), (2, 4.5)), GOLD): cv2.fillPoly(im, [np.round(poly(edge + x0 * D, edge + x1 * D) * 16).astype(np.int32)], c, cv2.LINE_AA, 4)
    return im
def flash(im, v): return cv2.addWeighted(im, 1 - v, np.full_like(im, 255), v, 0) if v > .004 else im
def picture(n):
    t = n / FPS; k = [x for x in AT if AT[x] <= t + 1e-6][-1]; u = t - AT[k]; f = round(u * FPS); cx, cy, ox = (34, 292, 0) if WIDE else (PW / 2, 88, .5); tx, ty = (34, 178) if WIDE else (PW / 2, 164); st = 1.04
    if k == 'egg':
        im = C['egg'].at(f).copy(); words(im, 'egg', u - .12, cx, cy, ox, st, .28); pop(im, 'tog0', tx, ty, u - B, ox)
    elif k == 'ball':
        im = C['ball'].at(f); im = wipe(C['egg'].at(round((t - AT['egg']) * FPS)), im, u / .36, False) if u < .36 else im.copy(); words(im, 'ball', u - .25, cx, cy, ox, st, .28); pop(im, 'tog0', tx, ty, u - .2, ox)
    elif k in ('flat', 'hard'):
        a = t - AT['flat']; im = C['flat'].at(round(min(a, 5.0) * FPS)); im = wipe(C['ball'].at(round((t - AT['ball']) * FPS)), im, a / .36, True) if a < .36 else im.copy(); away = cl((a - 8 * B + .12) / .2) if a > 8 * B - .12 else 0.
        words(im, 'flat', a - .25, cx, cy, ox, st, .28, away); g = cl((a - .5 * B) / .26); pop(im, f'tog{round(10 * (g * g * (3 - 2 * g)))}', tx, ty, a - .2, ox, away)
        if k == 'hard':
            for i in range(4):
                v = u - i * B + .1
                if v <= 0: continue
                e = out3(cl(v / .3)); col, row = (i, 0) if WIDE else (i % 2, i // 2); q = Q[i].at(max(0, round((u - i * B) * FPS))); x0, y0, w, h = round(col * QW * D), round(row * QH * D), round(QW * D), round(QH * D)
                if WIDE: y = round(y0 + (-1 if i % 2 == 0 else 1) * (1 - e) * H); a0, a1 = max(0, y), min(H, y + h); im[a0:max(a0, a1), x0:x0 + w] = q[a0 - y:max(a0, a1) - y]
                else: x = round(x0 + (-1 if col == 0 else 1) * (1 - e) * W); a0, a1 = max(0, x), min(W, x + w); im[y0:y0 + h, a0:max(a0, a1)] = q[:, a0 - x:max(a0, a1) - x]
            for i in range(4):  # lines of gold between them, and what they are called
                v = u - i * B + .1; e = out3(cl(v / .3)) if v > 0 else 0; col, row = (i, 0) if WIDE else (i % 2, i // 2)
                if e >= .98:
                    for (x0, x1), c in zip(((-2.4, -1.2), (-1.2, 1.2), (1.2, 2.4)), GOLD):
                        if col: im[round(row * QH * D):round((row + 1) * QH * D), round((col * QW + x0) * D):round((col * QW + x1) * D)] = c
                        if row: im[round((row * QH + x0) * D):round((row * QH + x1) * D), round(col * QW * D):round((col + 1) * QW * D)] = c
                pop(im, f'pill{i}', (col + .5) * QW, (row + 1) * QH - (52 if WIDE else 34), v - .2)
            words(im, 'hard', u - 4 * B, PW / 2, 74 if WIDE else 62, .5, 1.02, .2)
    elif k == 'choir': im = C['choir'].at(f).copy(); words(im, 'choir', u - .06, *((PW * .512, 92) if WIDE else (PW / 2, 84)), .5, 1.02, .28); im = flash(im, max(0, .75 - u * 4.5))
    else:
        im = C['end'].at(f).copy(); lx, ly, sy, fy = (262, 190, 330, 412) if WIDE else (PW / 2, 128, 232, 290); beat = u / B; hop = lambda z: 1 + .045 * max(0, 1 - ((beat - z) % 1) * 3.2) if beat > z else 1
        if u >= 0: q = cl(u / .36); put(im, 'logo', lx, ly, (.5 + .5 * back(q)) * hop(2), cl(u / .08))
        pop(im, 'sub', lx, sy, u - B); v = u - 2 * B; put(im, 'free', lx, fy, (.7 + .3 * back(cl(v / .32))) * hop(4), cl(v / .1)) if v >= 0 else None; im = flash(im, max(0, .75 - u * 4.5))
    return im
# ---------------------------------------------------------------- the sound
def load(path): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', '48000', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
def sound(path):
    n = round((END + .6) * 48000); mix = np.zeros((n, 2)); R = 48000
    def add(x, at, gain=1., a=0., z=None, fi=.004, fo=.05):
        x = x[round(a * R):None if z is None else round(z * R)].copy(); i, o = min(len(x), round(fi * R)), min(len(x), round(fo * R)); x[:i] *= np.linspace(0, 1, i)[:, None]; x[len(x) - o:] *= np.linspace(1, 0, o)[:, None]; s = round(at * R); e = min(n, s + len(x))
        if s < 0: x = x[-s:]; s = 0
        mix[s:e] += x[:e - s] * gain
    theme, pure, win, clear = (load(f'{MUSIC}/{f}.mp3') for f in ('prairie-theme', 'pur-theme', 'prairie-win', 'pur-win'))
    add(theme, 0, 1, 4 * B, 20 * B + .12, .02, .16)                                    # three bars of groove, then the tune: the toy comes with it
    add(pure, AT['ball'], 1.05, 48 * P, 56 * P + .25, .01, .5); add(clear, AT['ball'] + 8 * P - .02, 1.0, 0, 4 * P + .1, .002, .3)
    add(theme, AT['flat'], 1, 16 * B, 40 * B + .1, .01, .14); add(win, AT['end'], 1.12); add(theme, AT['end'] + 4 * B, .85, 0, 4 * B, .01, .02)  # the groove again under its last ring: bar 1, and the film starts with bar 2, so it goes round
    fx = {k: load(f'{OUT}/{k}-{S}.wav') for k in ('egg', 'ball', 'flat', 'end')}; db = lambda x: 10 ** (x / 20)
    add(fx['egg'], 0, db(-5), 0, 16 * B + .1); add(fx['ball'], AT['ball'], db(-4), 0, 8 * P - .1, .004, .2); add(fx['flat'], AT['flat'], db(-7), 0, 8 * B + .3, .004, .3)
    thud = fx['egg'][round((2 * B - .02) * R):round((2 * B + .5) * R)]
    for i in range(4): add(thud, AT['hard'] + i * B + .12, db(-2), fo=.25)
    rng = np.random.default_rng(4)
    for at, up in ((AT['ball'], 1), (AT['flat'], 1), (AT['hard'] - .06, 0), (AT['hard'] + B - .06, 0), (AT['hard'] + 2 * B - .06, 0), (AT['hard'] + 3 * B - .06, 0)):  # air: noise through a filter that opens and closes
        m = round((.5 if up else .32) * R); x = rng.standard_normal((m, 2)); y = np.zeros_like(x); s1 = s2 = np.zeros(2)
        for j in range(m):
            q = j / m; f = 2 * math.sin(math.pi * (500 + 4200 * math.sin(math.pi * q) ** 2) / R); s1 = s1 + f * s2; hi = x[j] - s1 - .9 * s2; s2 = s2 + f * hi; y[j] = s2
        y *= (np.sin(np.pi * np.linspace(0, 1, m)) ** 2)[:, None]; add(y / np.abs(y).max(), at - (.12 if up else .1), .16 if up else .09)
    np.clip(mix, -4, 4, out=mix); raw = path + '.f32'; mix.astype(np.float32).tofile(raw); src = ['-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', raw]
    said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *src, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; loud = float(said.rsplit('I:', 1)[1].split('LUFS')[0])
    for _ in range(3):  # -14 LUFS, no peak over -1.3 dB
        gain = -14 - loud if _ == 0 else gain + (-14 - got); subprocess.run(['ffmpeg', '-v', 'error', '-y', *src, '-af', f'volume={gain:.2f}dB,aresample=192000,alimiter=limit=0.86:attack=3:release=60:level=disabled,aresample=48000,atrim=0:{END:.4f},afade=t=out:st={END - .3:.3f}:d=0.3', '-c:a', 'pcm_s24le', path], check=True)
        said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; got = float(said.rsplit('I:', 1)[1].split('LUFS')[0])
        if abs(got + 14) < .25: break
    print('sound', got, 'LUFS, peak', said.rsplit('Peak:', 1)[1].split('dBFS')[0].strip(), 'dB'); os.remove(raw)
if STILLS:
    for n in range(N):
        if any(abs(n - round(s * FPS)) == 0 for s in STILLS): cv2.imwrite(f'{DEST}-{n / FPS:05.2f}.jpg', cv2.cvtColor(picture(n), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 90])
    sys.exit()
sound(f'{OUT}/sound-{S}.wav')
enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', f'{OUT}/sound-{S}.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', os.environ.get('PRESET', 'medium'), '-crf', os.environ.get('CRF', '17'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', DEST], stdin=subprocess.PIPE)
for n in range(N): enc.stdin.write(picture(n).tobytes())
enc.stdin.close(); enc.wait(); print(DEST, N, 'pictures', round(END, 2), 's', os.path.getsize(DEST) // 1024, 'kB')
