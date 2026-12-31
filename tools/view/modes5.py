"""Boards of the other modes: python3 modes5.py OUT [theme=dark] [style=family] [cols=6] [only=daily,blitz,...]"""
import sys, json, threading, http.server, socketserver, io
from playwright.sync_api import sync_playwright
from PIL import Image
D = '/home/claude/wt/v5/game/dist'
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=D, **k)
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
K = dict(a.split('=', 1) for a in sys.argv[2:]); w, h = int(K.get('w', 390)), int(K.get('h', 844)); dsf = float(K.get('dsf', 1.3)); cols = int(K.get('cols', 6))
M = {'daily': "__g.openScreen('daily')", 'dailyplay': "document.querySelector('.cta, .primary, button.big')?.click()", 'pic': "__g.begin('picture', 3, 0)", 'heart': "__g.begin('picture', 1, 0)", 'day': "__g.begin('daily', 20260914, 0)", 'blitz': "__g.openScreen('blitz')", 'free': "__g.openScreen('free')", 'gold': "__g.openScreen('gold')", 'clean': "__g.openScreen('clean')", 'tower': "__g.openScreen('tower')", 'fans': "__g.openScreen('fans')"}
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    c = b.new_context(viewport=dict(width=w, height=h), device_scale_factor=dsf, locale='fr', has_touch=True, is_mobile=True); p = c.new_page(); E = []; p.on('console', lambda m: E.append(m.text[:300]) if m.type == 'error' else None); p.on('pageerror', lambda e: E.append(str(e)[:300])); I = []
    save = dict(v=1, level=120, wins=119, born=30, seen=dict(lock=True, fog=True, bomb=True, peek=True, zoom=True, blocked=True, duel=True, pic=True, isle=True), settings=dict(style=K.get('style', 'family'), view='2d', hard=1, theme=K.get('theme', 'dark')))
    p.add_init_script("if (!localStorage['fletch.save.v1']) localStorage['fletch.save.v1'] = " + json.dumps(json.dumps(save)))
    M.update({k + 'go': v + "; setTimeout(() => [...document.querySelectorAll('button')].filter(b => /^(Jouer|Étage 1)$/.test(b.textContent.trim()) && b.offsetParent)[0]?.click(), 700)" for k, v in list(M.items()) if k in ('free', 'gold', 'clean', 'tower')})
    for n in K.get('only', 'daily,pic,blitz,free,gold,clean,tower').split(','):
        p.goto(f'http://127.0.0.1:{port}/index.html?debug&ads=off&nolite'); p.wait_for_function('() => window.__g'); p.wait_for_timeout(900)
        p.evaluate('() => { ' + M[n] + ' }'); p.wait_for_timeout(float(K.get('wait', 2600))); I.append(Image.open(io.BytesIO(p.screenshot())).convert('RGB')); print(n, end=' ', flush=True)
    print(E[:4]); W, Hh = I[0].size; rows = -(-len(I) // cols); S = Image.new('RGB', (min(cols, len(I)) * (W + 6), rows * (Hh + 6)), '#777')
    for k, q in enumerate(I): S.paste(q, (k % cols * (W + 6), k // cols * (Hh + 6)))
    if S.width > 2600: S = S.resize((2600, round(S.height * 2600 / S.width)), Image.LANCZOS)
    S.save(sys.argv[1], quality=90); print(S.size)
