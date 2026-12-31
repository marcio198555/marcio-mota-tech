"""An egg in each of its places: python3 lands5.py OUT [places=beach:0,snow:1,…] [n=9] [taps=0] [theme=dark] [cols=8] [w= h= dsf=]"""
import sys, json, time, io, os
from PIL import Image, ImageDraw, ImageFont
ARG = sys.argv[1:]; sys.argv = sys.argv[:1]
OUT = ARG[0]; K = dict(a.split('=') for a in ARG[1:]); os.environ['DSF'] = K.get('dsf', '1.2')
import gallery as G
n = int(K.get('n', 9)); B = G.BASE; I = []; P = K.get('places', ','.join(f'{a}:{i}' for i in (0, 1) for a in ('beach', 'mill', 'snow', 'sweet', 'canyon', 'city', 'jungle', 'space'))).split(','); F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17); cols = int(K.get('cols', 8))
for p in P:
    G.BASE = B + '&eggland=' + p; t0 = time.time()
    g = G.G('lands', style='family', view='3d', theme=K.get('theme', 'dark'), w=int(K.get('w', 390)), h=int(K.get('h', 844)), save={'d3': {'family': {'level': n, 'stars': {}}, 'pure': {'level': n, 'stars': {}}}}); g.ev("__g.mode3.start()")
    for _ in range(900):
        if g.ev("(() => { const p = __g.mode3.page && __g.mode3.page.play; return !!(p && p.open); })()"): break
        g.wait(150)
    g.wait(500)
    for _ in range(int(K.get('taps', 0))): g.ev("(() => { const p = __g.mode3.page.play; const f = p.board.frees(); if (f.length) p.tap(f[0]); })()"); g.wait(350)
    if int(K.get('taps', 0)): g.wait(1500)
    g.ev('() => { window.requestAnimationFrame = () => 0; }'); g.wait(2500)      # (it stands still: a picture that is drawn all the time leaves no time to take one here)
    q = Image.open(io.BytesIO(g.p.screenshot(timeout=180000))).convert('RGB'); os.path.isdir('/home/claude/review/v5') and q.save(f"/home/claude/review/v5/egg-{p.replace(':', '')}{K.get('tag', '')}.jpg", quality=92); I.append(q); print(p, round(time.time() - t0, 1), g.errs[:2], flush=True); g.br.close(); g.pw.stop()
    W, H = I[0].size; S = Image.new('RGB', (min(cols, len(I)) * (W + 6), -(-len(I) // cols) * (H + 6)), '#777')
    for k, q in enumerate(I): S.paste(q, (k % cols * (W + 6), k // cols * (H + 6))); ImageDraw.Draw(S).text((k % cols * (W + 6) + 8, k // cols * (H + 6) + H - 26), P[k], font=F, fill='#fff', stroke_width=2, stroke_fill='#000')
    if S.width > 2700: S = S.resize((2700, round(S.height * 2700 / S.width)), Image.LANCZOS)
    S.save(OUT, quality=90)
print('done')
