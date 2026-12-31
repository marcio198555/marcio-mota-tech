"""Movement of the menus as film strips: every animation is stopped and set to a moment, so a slow machine shows it exactly as a phone does.
python3 motion.py OUTDIR [scenes=page,back,dialog,chest,win] [w=412 h=860] [theme=dark] [style=family] [calm=0]   → OUTDIR/_motion-<scene>.jpg"""
import sys, io, os
A = list(sys.argv); sys.argv = [A[0], A[1], *[a for a in A[2:] if not a.startswith(('scenes=', 'calm='))], 'tag=m', 'dsf=1']; K2 = dict(a.split('=', 1) for a in A[2:] if '=' in a)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import screens as S
from PIL import Image, ImageDraw
HOLD = "window.__st = window.setTimeout; window.setTimeout = () => 0; "
STOP = "window.setTimeout = window.__st; window.__A = document.getAnimations(); __A.forEach((a) => a.pause()); "
def strip(g, name, go, T, before=None, wait=0):
    if before: g.ev(before); g.wait(900)
    g.ev("(() => { " + HOLD + go + "; void document.body.offsetHeight; " + STOP + " })()"); I = []
    for t in T:
        g.ev("(t) => { for (const a of document.getAnimations()) if (!__A.includes(a)) { a.pause(); __A.push(a); } __A.forEach((a) => { try { a.currentTime = t; } catch {} }); }", t); g.wait(60); I.append(Image.open(io.BytesIO(g.p.screenshot(timeout=120000))).convert('RGB'))
    g.ev("() => { __A.forEach((a) => { try { a.finish(); } catch { a.cancel(); } }); }"); w = 250; h = round(I[0].height * w / I[0].width); Z = Image.new('RGB', (len(I) * (w + 4), h + 20), '#222'); d = ImageDraw.Draw(Z)
    for k, (i, t) in enumerate(zip(I, T)): Z.paste(i.resize((w, h), Image.LANCZOS), (k * (w + 4), 20)); d.text((k * (w + 4) + 4, 4), f'{t} ms', fill='#ffd257')
    Z.save(S.OUT / f'_motion-{name}.jpg', quality=86); print(name, len(I), flush=True)
g = S.G('motion', **({'effects': False} if K2.get('calm') == '1' else {})); T = (0, 60, 120, 180, 260, 380, 520, 760)
for s in K2.get('scenes', 'page,back,dialog,chest,win').split(','):
    try:
        if s == 'page': strip(g, s, "__g.openLevels()", T, "__g.showHome()")
        elif s == 'back': strip(g, s, "__g.showHome()", T, "__g.openLevels()")
        elif s == 'dialog': strip(g, s, "__g.openMissions()", (0, 50, 100, 160, 230, 320, 450, 650), "__g.showHome()")
        elif s == 'chest': strip(g, s, "__g.progress.chestMoment({ w: 3, hints: 3 }, () => {})", (0, 150, 300, 420, 540, 660, 800, 1000, 1300), "__g.ui.closeModal(false); __g.showHome()")
        elif s == 'win': strip(g, s, "__g.winStars.show(3, 'Sans faute', 'fox')", (0, 80, 160, 260, 360, 460, 600, 800, 1100), "__g.ui.closeModal(false); __g.begin('level', 24, 0)")
    except Exception as e: print('!!', s, str(e).split('\n')[0][:200], flush=True)
print(g.errs[:3]); g.br.close(); g.pw.stop()
