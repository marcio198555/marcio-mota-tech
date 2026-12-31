"""All cars with their drivers, as a picture for Marcio: python3 lineup.py → /home/claude/v5/les-voitures.jpg"""
import sys, time; sys.path[:0] = ['/home/claude/wt/v5/tools/toys', '/home/claude/wt/v5/tools/lands']
import numpy as np, importlib, glob, os, base64, io; from PIL import Image
import toykit as K, t_props_cars as C, t_props_play as P
T = {}
for f in sorted(glob.glob('/home/claude/wt/v5/tools/toys/t_*.py')): T.update(getattr(importlib.import_module(os.path.basename(f)[:-3]), 'TOYS', {}))
CARS = dict(C.CARS, kart=lambda: P.kart('red', 'white')); C.SEATS['kart'] = (.25, 0); k = .4 / .52
LIST = [('formula', 'fox', 'La Formule'), ('kart', 'frog', 'Le Kart'), ('duck', 'penguin', 'Le Canard'), ('buggy', 'rabbit', 'Le Buggy'), ('gt', 'panda', 'La GT'), ('retro', 'owl', 'La Rétro'), ('shark', 'crab', 'Le Requin'), ('monster', 'robot', 'Le Géant'), ('rocketcar', 'unicorn', 'La Fusée'), ('golden', 'lion', 'La Flèche d’or')]
os.makedirs('/home/claude/v5/cars/out', exist_ok=True); W = 720
for n, d, _ in LIST:
    f = f'/home/claude/v5/cars/out/{n}.png'
    if os.path.exists(f) and '--again' not in sys.argv: continue
    r = CARS[n]().mesh(h=.013, dirs=48); v, q = K.pose(r); D = T[d]().mesh(h=.016, dirs=32); dv, dn = K.pose(D); y, z = C.SEATS.get(n, (.25, 0)); s = len(v)
    v2 = np.vstack([v, dv * k + np.array([0, -1 + y + k, z])]).astype('f4'); n2 = np.vstack([q, dn]).astype('f4'); m = dict(v=v2, n=n2, c=np.vstack([r['c'], D['c']]), ao=np.concatenate([r['ao'], D['ao']]), m=np.concatenate([r['m'], D['m']]), t=np.vstack([r['t'], D['t'] + s]))
    a = K.portrait(m, -36, 15, W, v=v2, n=n2); a = a.reshape(W, 2, W, 2, 4).mean((1, 3)); al = np.clip(a[..., 3:], 0, 1); rgb = np.where(al > .002, a[..., :3] / np.maximum(al, .002), 0); Image.fromarray((np.clip(np.dstack([rgb, al]), 0, 1) * 255 + .5).astype('u1')).save(f); print(n, flush=True)
def uri(p): return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
font = base64.b64encode(open(glob.glob('/home/claude/wt/v5/game/assets/fonts/*unito*')[0], 'rb').read()).decode()
cards = ''.join(f'<div class="c"><i></i><img src="{uri(f"/home/claude/v5/cars/out/{n}.png")}"><b>{t}</b></div>' for n, _, t in LIST)
html = f'''<meta charset="utf-8"><style>@font-face{{font-family:N;src:url(data:font/woff2;base64,{font});font-weight:200 1000}}*{{box-sizing:border-box;margin:0}}body{{width:1080px;background:linear-gradient(#2b3fa0,#1a2468 55%,#151c56);font-family:N;color:#fff;padding:44px 36px 40px}}
h1{{font-size:68px;font-weight:900;text-align:center;margin-bottom:28px;letter-spacing:-.5px}}.g{{display:grid;grid-template-columns:1fr 1fr;gap:22px}}.c{{position:relative;height:420px;border-radius:38px;background:linear-gradient(#5cb8ff,#2f86ea);overflow:hidden;box-shadow:inset 0 3px 0 #ffffff66,0 9px 0 #0e1340}}
.c i{{position:absolute;left:10%;right:10%;bottom:58px;height:92px;border-radius:50%;background:radial-gradient(closest-side,#0b225fa8,#0b225f00)}}.c img{{position:absolute;left:50%;top:6px;width:390px;height:390px;transform:translateX(-50%)}}.c b{{position:absolute;left:18px;bottom:16px;font-size:35px;font-weight:900;background:#141c5c;border-radius:20px;padding:6px 20px 8px;box-shadow:0 5px 0 #0a0f3a}}</style><h1>Le garage de la course</h1><div class="g">{cards}</div>'''
open('/tmp/lineup.html', 'w').write(html)
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox']); p = b.new_page(viewport={'width': 1080, 'height': 800}); p.goto('file:///tmp/lineup.html'); p.wait_for_timeout(500); p.screenshot(path='/tmp/lineup.png', full_page=True); b.close()
Image.open('/tmp/lineup.png').convert('RGB').save('/home/claude/v5/les-voitures.jpg', quality=88); print(Image.open('/tmp/lineup.png').size)
