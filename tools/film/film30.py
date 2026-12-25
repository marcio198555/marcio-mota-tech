"""film30.py <scene> h|v [stills t,t,...] : one scene of the 3.0 trailer, filmed picture by picture from the real game.
Scenes: heart (beats 0-16) fox (16-32) choir (48-56) card (56-64). Times are seconds of the film; the music starts at T0.
SHARP: pixels for one of the page (4 or 6 = 4K); OUT: folder; PART=k/n: only this part of the scene (many machines side by side)."""
import sys, os, json, base64, subprocess, time, threading, http.server, functools
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); SCENE, WIDE = sys.argv[1], sys.argv[2] == 'h'; STILLS = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
LANG = os.environ.get('FILM_LANG', 'en'); T = json.load(open(f'{HERE}/words.json', encoding='utf-8'))[LANG]; GAME = os.path.normpath(HERE + '/../../game'); DIST = GAME + '/dist'; FONTS = HERE + '/fonts'; OUT = os.environ.get('OUT', '/home/claude/trailer/v3/out')
FPS = 30; B = 60 / 138; T0 = .5; D = float(os.environ.get('SHARP', '4' if WIDE else '6')); W, H = (960, 540) if WIDE else (360, 640); TAG = f'{SCENE}-{LANG}-{"h" if WIDE else "v"}'; os.makedirs(OUT, exist_ok=True)
for f in ('choir', 'mouths'): subprocess.run([f'{GAME}/node_modules/.bin/esbuild', f'{HERE}/{f}.ts', '--bundle', '--format=iife', '--target=es2020', '--loader:.json=json', f'--outfile={OUT}/{f}.js', '--log-level=warning'], check=True)
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?')[0]
        return f'{FONTS}/{p[7:]}' if p.startswith('/fonts/') else super().translate_path(path)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); BASE = f'http://127.0.0.1:{srv.server_address[1]}'; threading.Thread(target=srv.serve_forever, daemon=True).start()
FROM, TO = dict(heart=(0, 16), fox=(16, 32), choir=(48, 56), card=(56, 64))[SCENE]
first = 0 if SCENE == 'heart' else round((T0 + FROM * B) * FPS); last = round((T0 + TO * B) * FPS)
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('CHANNEL') or None, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-color-profile=srgb', '--hide-scrollbars'])
    c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, locale=T['locale'], has_touch=True); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e))); ev = pg.evaluate
    cdp = c.new_cdp_session(pg); shot = lambda q=95: base64.b64decode(cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': q, 'optimizeForSpeed': True, 'clip': dict(x=0, y=0, width=W, height=H, scale=D)})['data'])  # without the clip it would be as small as the page
    ff = None if STILLS else subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '11', '-pix_fmt', 'yuv420p', f'{OUT}/{TAG}{"-" + os.environ["PART"].split("/")[0] if "PART" in os.environ else ""}.mp4'], stdin=subprocess.PIPE)
    st = dict(n=first, dot=None); t0 = time.time(); taps = []
    now = lambda: st['n'] / FPS; beat = lambda: (now() - T0) / B; music = lambda: now() - T0
    def frame(speed=1., **f):
        ev('([t,f])=>__over(t,f)', [now(), f]); ev('()=>window.__films&&__films()')
        if ff: ff.stdin.write(shot())
        elif any(abs(s - now()) < .5 / FPS for s in STILLS): open(f'{OUT}/still-{TAG}-{now():05.2f}.jpg', 'wb').write(shot(88))
        ev('(d)=>__step(d)', speed * 1000 / FPS); st['n'] += 1
    words = lambda lines: ev('([l,t])=>__words(l,t)', [lines, now()])
    def quiet(ms, real=350):
        for _ in range(int(ms // 40)): ev('()=>__step(40)')
        pg.wait_for_timeout(real); ev('()=>__step(1)')
    def until(z, speed=1., **f):
        while beat() < z - .5 / FPS / B: frame(speed, **{k: (v() if callable(v) else v) for k, v in f.items()})
    if SCENE in ('heart', 'fox', 'card'):
        pg.add_init_script(path=f'{HERE}/clock30.js'); extra = ''
        if SCENE == 'card': extra = '&card=' + T['card']
        pg.goto(BASE + '/index.html?ads=off&debug' + extra); quiet(1200, 900)
        pg.add_script_tag(path=f'{OUT}/mouths.js'); pg.add_script_tag(path=f'{HERE}/overlay30.js'); ev('([w,f])=>__overlay(w,f)', [WIDE, T.get('font', 'Baloo')]); ev('()=>__step(1)')
        # the finger, and where the next arrow lies
        AT = """()=>{const g=__g,p=g.play,r=document.getElementById('board').getBoundingClientRect(),w=p.level.w,id=p.board.bestHint();if(id<0)return null;const a=p.board.get(id),c=a.cells[Math.floor(a.cells.length/2)];return[id,r.left+g.view.sx(c%w+.5),r.top+g.view.sy(Math.floor(c/w)+.5)]}"""
        CARD = """()=>{const g=__g,run=g.cards.run,r=document.getElementById('board').getBoundingClientRect(),w=run.level.w,id=run.board.bestHint();if(id<0)return null;const a=run.board.get(id),c=a.cells[Math.floor(a.cells.length/2)];return[id,r.left+g.view.sx(c%w+.5),r.top+g.view.sy(Math.floor(c/w)+.5)]}"""
        ease = lambda u: u * u * (3 - 2 * u)
        def play(beats, where=AT, tap='(id)=>__g.tap(id)', finger=True, **f):
            """one arrow on each of these beats; the finger glides from one to the next"""
            for z in beats:
                nxt = ev(where)
                if not nxt: break
                a = st['dot'] or [nxt[1] + 60, nxt[2] + 90]; z1 = beat()
                while beat() < z - .5 / FPS / B:
                    u = min(1, (beat() + 1.4 / FPS / B - z1) / max(.02, z - z1)); u = ease(u); xy = [a[0] + (nxt[1] - a[0]) * u, a[1] + (nxt[2] - a[1]) * u]
                    frame(dot=xy + [(z - beat()) * B * FPS < 1.6] if finger else None, **{k: (v() if callable(v) else v) for k, v in f.items()})
                ev(tap, nxt[0]); taps.append([z, round(nxt[1] / W, 3)]); st['dot'] = [nxt[1], nxt[2]]
    if SCENE in ('heart', 'fox'):
        top, bot = (18, 18) if WIDE else (196, 64); n = 1 if SCENE == 'heart' else 2
        ev("([l,n])=>{__g.setSave({level:n>1?9:1,born:21,wins:20,pics:n>1?{1:3}:{},settings:{sound:false,music:false,haptics:false,praise:false,clock:false,lang:l},seen:{pic:true,picAsk:true,lock:true,bomb:true,fog:true,zoom:true,peek:true,tap:true,blocked:true,review:2}});__g.change({theme:n>1?'light':'dark',clock:false});}", [T['code'], n]); quiet(300)
        if WIDE: ev("()=>{const s=document.createElement('style');s.textContent='#board,#under,#clay{transform:translateX(66px)}';document.head.appendChild(s)}")
        ev("([t,b])=>{__g.layout=()=>{__g.view.setInsets(t,b,0);__g.view.resize();__g.backdropFx.resize();__g.snowFx&&__g.snowFx.resize()}}", [top, bot]); ev('(n)=>{__g.picture(n)}', n); quiet(2600, 1500); quiet(400, 300)
        ev("()=>{__g.view.pointer=false;__g.view.setHint&&__g.view.setHint(-1);const s=document.createElement('style');s.textContent='#modal,.sheet{display:none!important}';document.head.appendChild(s)}")
        key = 'heart' if SCENE == 'heart' else 'fox'; many = ev('()=>__g.play.board.remaining'); z0 = beat()
        zoom = lambda: 1 + .05 * max(0, min(1, (beat() - FROM) / 11))
        words(T['a'][:1] if SCENE == 'heart' else T['b'][:1])
        ev("([k,from])=>{const f=()=>__mouth(k,from,window.__music||0);const box=__g.sfx.box;box.mouth=f;}", [key, FROM])
        tick = lambda: ev('(t)=>{window.__music=t}', music())
        if SCENE == 'heart':
            grid = [0, 1, 2, 3, 4, 5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10]; grid = grid[-many:]
            play([z for z in grid if z < 3.9], zoom=zoom); words(T['a']); play([z for z in grid if z >= 3.9], zoom=zoom); sing = 14
        else:
            rest = many - 8; grid = [16 + i * .5 for i in range(8)] + [20 + i * 4 / rest for i in range(rest)]
            play(grid[:14], zoom=zoom); play(grid[14:], zoom=zoom); sing = 28
        st['dot'] = None; z = beat()
        # The game goes from the last arrow to the first sung note in its own time; here it has to be there on the beat: the clock runs a little faster.
        need = ev("""()=>new Promise((ok)=>{ok(1)})"""); own = float(os.environ.get('WAKE', '2.62')); speed = own / ((sing - z) * B)
        while beat() < sing - .5 / FPS / B:
            if SCENE == 'heart' and beat() > 11.4 and not st.get('gone'): st['gone'] = 1; words(None)
            tick(); frame(speed, zoom=zoom())
        if SCENE == 'fox': words(T['b'])
        while st['n'] < last: tick(); frame(1., zoom=zoom())
        print('arrows', many, 'clock x', round(speed, 2))
    if SCENE == 'card':
        pg.tap('#c-open'); quiet(2600, 900); left = 8
        while ev('()=>__g.cards.run.board.remaining') > left: ev('()=>__g.cards.tap(__g.cards.run.board.bestHint(),-1)'); quiet(200, 0)
        quiet(900, 300); ev("()=>{__g.view.pointer=false}")
        if not WIDE: ev("()=>{const s=document.createElement('style');s.textContent='#ov .cap{top:auto !important;bottom:26px}';document.head.appendChild(s)}")
        words(T['d'])
        play([56, 56.5, 57, 57.5, 58, 58.25, 58.5, 58.75][-left:], CARD, '(id)=>__g.cards.tap(id,-1)'); st['dot'] = None; until(60 - .001)
        for _ in range(400):
            ev('()=>__step(40)')
            if ev("()=>document.querySelector('#scr-card')?.classList.contains('says')"): break
        pg.wait_for_timeout(600); quiet(500, 300); ev("()=>{__g.sfx.box.mouth=()=>__mouth('unicorn',48,window.__music||0)}")
        while st['n'] < last: ev('(t)=>{window.__music=t}', music()); frame(flash=max(0, .7 - (beat() - 60) * 2.4))
    if SCENE == 'choir':
        k, many = [int(x) for x in os.environ.get('PART', '1/1').split('/')]; a, z = first + (last - first) * (k - 1) // many, first + (last - first) * k // many
        pg.goto(BASE + '/empty'); pg.set_content('<body style="margin:0;background:#3a2fc4;overflow:hidden"><style>.toy-canvas{position:absolute;inset:0;width:100%;height:100%}</style><div id="h" style="position:absolute;inset:0"></div></body>')
        pg.add_script_tag(path=f'{OUT}/choir.js'); pg.add_script_tag(path=f'{HERE}/overlay30.js'); ev('([w,f])=>__overlay(w,f)', [WIDE, T.get('font', 'Baloo')]); ev("(t)=>__beginChoir(document.getElementById('h'),t)", not WIDE); pg.wait_for_timeout(500)
        if WIDE: ev("()=>{const s=document.createElement('style');s.textContent='#ov .cap{top:17% !important;width:auto !important;left:36px !important}#ov .cap span{white-space:nowrap}';document.head.appendChild(s)}")
        else: ev("()=>{const s=document.createElement('style');s.textContent='#ov .cap{top:30px !important}';document.head.appendChild(s)}")
        words(T['c2'])
        ev('()=>{window.__step=()=>{}}'); ev('([a,s])=>{for(let x=a;x<s;x+=1/60)__choir.to(x,0)}', [(FROM - 3) * B, FROM * B])
        ev('()=>__choir.blind(true)')
        while st['n'] < z:
            if st['n'] == a: ev('()=>__choir.blind(false)')
            ev('([s,u])=>__choir.to(s,u)', [music(), (st['n'] - first) / (last - first)])
            if st['n'] < a: st['n'] += 1
            else: frame(flash=max(0, .8 - (beat() - FROM) * 2.4))
    if ff: ff.stdin.close(); ff.wait()
    json.dump(taps, open(f'{OUT}/taps-{TAG}.json', 'w')); print(TAG, 'pictures', st['n'] - first, 'in', round(time.time() - t0), 's', er[:3]); b.close()
