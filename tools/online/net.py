"""Two players meet (stand-in server): python3 net.py [style] [w h] ; pictures /tmp/net-*.png"""
import sys, json, subprocess, threading, http.server, functools, time
from playwright.sync_api import sync_playwright
DIST='/home/claude/wt/v5/game/dist'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def copyfile(self, s, o):
        try: super().copyfile(s, o)
        except (BrokenPipeError, ConnectionResetError): pass
SAVE = {'v': 1, 'level': 24, 'wins': 23, 'born': 40, 'age': {'g': 3, 'at': 4e12}, 'pics': {'1': 3, '2': 3, '3': 2, '4': 3, '8': 3}, 'settings': {'style': 'family', 'view': '2d', 'clock': False, 'theme': 'dark'}, 'seen': {'lock': True, 'fog': True, 'bomb': True, 'zoom': True, 'blocked': True, 'peek': True, 'review': 9, 'offer3d': True}}
class Net:
    def __init__(s, w=390, h=844, style='family', theme='dark', lang='fr-CH', lag=70, players=2, toys=('fox', 'penguin'), saves=None):
        s.srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=DIST)); threading.Thread(target=s.srv.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{s.srv.server_address[1]}/index.html'
        s.child = subprocess.Popen(['node', '/home/claude/wt/v5/tools/online/server.mjs', '0', str(lag)], stdout=subprocess.PIPE, text=True)
        s.port = json.loads(s.child.stdout.readline())['port']
        s.pw = sync_playwright().start(); s.br = s.pw.chromium.launch(args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        s.p = []; s.errs = []
        for i in range(players):
            c = s.br.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, locale=lang, timezone_id='Europe/Zurich'); p = c.new_page(); p.set_default_timeout(180000); s.p.append(p)
            p.on('pageerror', lambda e, i=i: s.errs.append(f'PAGE{i} ' + str(e)[:600])); p.on('console', lambda m, i=i: s.errs.append(f'{i} ' + m.text[:300]) if m.type == 'error' and 'vibrate' not in m.text and '401' not in m.text else None)
            sv = json.loads(json.dumps(SAVE)); sv['settings'].update(style=style, theme=theme); sv['duel'] = {'toy': toys[i], 'net': {}}; sv.update((saves or [{}] * players)[i])
            q = f'?debug&ads=off&net={s.port}&as={i+1}'
            p.goto(base + q); p.wait_for_timeout(200)
            p.evaluate("s => { __g.store.flush = () => {}; __g.store.save = () => {}; localStorage.setItem('fletch.save.v1', s); }", json.dumps(sv))
            p.goto(base + q); p.wait_for_timeout(700)
    def shot(s, i, name): s.p[i].screenshot(path=f'/tmp/{name}.png')
    def do(s, i, what): s.p[i].evaluate("w => (document.querySelector(`.du-hub [data-do='${w}'], .du-sheet [data-do='${w}']`)).click()", what)
    def state(s, i): return s.p[i].evaluate("() => { const a = __g.duel.arena; return a ? a.state : (document.querySelector('.du-net') ? 'page ' + document.querySelector('.du-net').className : 'none'); }")
    def end(s):
        s.br.close(); s.pw.stop(); s.child.kill(); s.srv.shutdown()
        print('ERRORS' if s.errs else 'no errors', s.errs[:8])
def sheet(names, out, h=844):
    from PIL import Image
    I = [Image.open(f'/tmp/{n}.png').convert('RGB') for n in names]; I = [i.resize((round(i.width * h / i.height), h)) for i in I]
    S = Image.new('RGB', (sum(i.width + 6 for i in I), h), '#888'); x = 0
    for i in I: S.paste(i, (x, 0)); x += i.width + 6
    S.save(f'/tmp/{out}.png'); print(out, S.size)
if __name__ == '__main__':
    style = sys.argv[1] if len(sys.argv) > 1 else 'family'
    w, h = (int(sys.argv[2]), int(sys.argv[3])) if len(sys.argv) > 3 else (390, 844)
    n = Net(w, h, style, theme=sys.argv[4] if len(sys.argv) > 4 else 'dark')
    for i in (0, 1): n.p[i].evaluate("__g.openScreen('duel')")
    n.p[0].wait_for_timeout(700); n.shot(0, 'net-hub')
    n.do(0, 'net'); n.p[0].wait_for_timeout(500); n.shot(0, 'net-ask')
    n.do(0, 'yes'); n.p[0].wait_for_timeout(900); n.shot(0, 'net-page')
    n.do(1, 'net'); n.p[1].wait_for_timeout(300); n.do(1, 'yes'); n.p[1].wait_for_timeout(500)
    n.do(0, 'play'); n.p[0].wait_for_timeout(900); n.shot(0, 'net-seek')
    n.do(1, 'play')
    t = time.time()
    while time.time() - t < 9 and not all('page' not in n.state(i) for i in (0, 1)): n.p[0].wait_for_timeout(100)
    print('met after', round(time.time() - t, 1), n.state(0), n.state(1))
    n.p[0].wait_for_timeout(1900); n.shot(0, 'net-hello')
    while time.time() - t < 14 and n.state(0) != 'play': n.p[0].wait_for_timeout(50)
    print('play', n.state(0), n.state(1))
    k = 0
    while time.time() - t < 150 and not (n.state(0) == 'over' and n.state(1) == 'over'):
        k += 1
        if k % 3 == 0: n.p[0].evaluate('__g.duel.arena && __g.duel.arena.auto()')
        if k % 4 == 0: n.p[1].evaluate('__g.duel.arena && __g.duel.arena.auto()')
        if k == 45: n.shot(0, 'net-race'); n.shot(1, 'net-race1')
        n.p[0].wait_for_timeout(45)
    print('over', n.state(0), n.state(1), round(time.time() - t, 1))
    n.p[0].wait_for_timeout(2300); n.shot(0, 'net-end'); n.shot(1, 'net-end1')
    n.p[1].evaluate("document.querySelectorAll('.du-moods button')[1].click()"); n.p[0].wait_for_timeout(700); n.shot(0, 'net-mood')
    n.p[1].evaluate("document.querySelector('.du-acts .du-btn').click()"); n.p[0].wait_for_timeout(1200); n.shot(0, 'net-wants'); n.shot(1, 'net-asked')
    n.p[0].evaluate("document.querySelector('.du-acts .du-btn').click()")
    t = time.time()
    while time.time() - t < 9 and n.state(0) != 'play': n.p[0].wait_for_timeout(50)
    print('rematch', n.state(0), n.state(1), round(time.time() - t, 1))
    for _ in range(12): n.p[0].evaluate('__g.duel.arena.auto()'); n.p[0].wait_for_timeout(120)
    n.p[1].evaluate('__g.duel.back()'); n.p[1].wait_for_timeout(300); n.shot(1, 'net-stop'); n.p[1].evaluate('__g.duel.back()')
    n.p[0].wait_for_timeout(3200); print('he left:', n.state(0), n.state(1)); n.shot(0, 'net-left')
    n.p[1].wait_for_timeout(500); n.shot(1, 'net-page1')
    n.end()
    sheet(['net-hub', 'net-ask', 'net-page', 'net-seek', 'net-hello'], 'net-A'); sheet(['net-race', 'net-end', 'net-mood', 'net-wants', 'net-asked'], 'net-B'); sheet(['net-end1', 'net-stop', 'net-left', 'net-page1'], 'net-C')
