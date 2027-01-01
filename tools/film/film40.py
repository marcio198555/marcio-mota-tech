"""film40.py egg|ball|flat|hard|choir|end h|v [stills t,t,...] : one scene of the 4.0 trailer, filmed picture by picture from the real game, without words
(compose40.py lays them over, in any language). Times are seconds of the scene; the music: 108 beats a minute (egg, flat), 84 (ball).
SHARP: pixels for one of the page (4 = 3840 x 2160 lying, 1440 x 2560 standing); OUT: folder; DIST: a built game. Writes <scene>-<shape>.mp4 and .wav (sounds without music)."""
import sys, os, json, base64, subprocess, time, threading, http.server, functools, wave
import numpy as np
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); SCENE, WIDE = sys.argv[1], sys.argv[2] == 'h'; STILLS = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else None
GAME = os.path.normpath(HERE + '/../../game'); DIST = os.environ.get('DIST', GAME + '/dist'); OUT = os.environ.get('OUT', '/tmp/film40'); os.makedirs(OUT, exist_ok=True)
FPS = 30; W, H = (960, 540) if WIDE else (360, 640)
if SCENE == 'hard': W, H = W // (4 if WIDE else 2), H // (1 if WIDE else 2)  # four eggs side by side (standing: two and two), one film each: easy, medium, hard, expert
PICK = int(os.environ.get('PICK', '0')); D = eval(os.environ.get('SHARP', '4'), {'__builtins__': {}}); TAG = f'{SCENE}{PICK if SCENE == "hard" else ""}-{"h" if WIDE else "v"}'
B = 60 / (84 if SCENE == 'ball' else 108); LENGTH = dict(egg=16, ball=12, flat=12, hard=8, choir=8, end=10)[SCENE] * B + .5  # half a second more: the next scene slides over it
CHIP = open(f'{HERE}/../e2e_back.py').read().split('CHIP = """')[1].split('"""')[0]
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?')[0]
        return f'{HERE}/fonts/{p[7:]}' if p.startswith('/fonts/') else super().translate_path(path)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); BASE = f'http://127.0.0.1:{srv.server_address[1]}'; threading.Thread(target=srv.serve_forever, daemon=True).start()
CSS = """.ws-word,.box-top,.box-count,.box-bulb,.box-back,.box-gems,.box-names{display:none !important}#ov .cap{display:none}#modal,.sheet,#strip,.strip,.burst{display:none !important}"""
P = '__g.mode3.page.play'; ease = lambda u: u * u * (3 - 2 * u)
PLAN = """(n) => { const p = """ + P + """, b = p.board, mid = p.box.mid, r = Math.max(...mid.map((m) => Math.hypot(m[0], m[2]))), order = [];
  const clear = (i, seen) => { if (b.gone[i] || seen.has(i)) return false; seen.add(i); let k, c = 0; while ((k = b.blocker(i)) >= 0 && c++ < 60) if (!clear(k, seen)) return false; order.push(i); b.take(i); return true; };
  const want = mid.map((m, i) => ({ i, x: m[0], y: m[1], z: m[2] })).filter((q) => q.z > .55 * r).sort((a, c) => Math.hypot(a.x, a.y * .9) - Math.hypot(c.x, c.y * .9));
  for (const q of want) { if (order.length >= n) break; if (!b.gone[q.i]) clear(q.i, new Set()); }
  return order; }"""
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('CHANNEL') or None, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--hide-scrollbars'])
    c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, locale='en-US', has_touch=True); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e))); ev = pg.evaluate
    cdp = c.new_cdp_session(pg); shot = lambda q=95: base64.b64decode(cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': q, 'optimizeForSpeed': True, 'clip': dict(x=0, y=0, width=W, height=H, scale=D)})['data'])
    ff = None if STILLS else subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '11', '-pix_fmt', 'yuv420p', f'{OUT}/{TAG}.mp4'], stdin=subprocess.PIPE)
    st = dict(n=0, dot=None, warm=False); t0 = time.time(); now = lambda: st['n'] / FPS
    def frame(**f):
        near = ff or any(-.5 / FPS <= s - now() < .5 for s in STILLS)
        if not st['warm']:
            st['warm'] = True
            for _ in range(4): ev('()=>{const q=__g.mode3.page?.play;if(q)delete q.stage.ready;__step(.25)}')
        if ff or any(abs(s - now()) < .5 / FPS for s in STILLS):
            ev('([t,f])=>__over(t,f)', [now(), f]); ev('()=>window.__films&&__films()')
            if ff: ff.stdin.write(shot())
            else: open(f'{OUT}/{TAG}-{now():05.2f}.jpg', 'wb').write(shot(88))
        ev('([d,draw])=>{const q=__g.mode3.page?.play;if(q){if(draw)delete q.stage.ready;else q.stage.ready=()=>false}__step(d)}', [1000 / FPS, bool(near)]); st['n'] += 1
    def quiet(ms, real=350):
        for _ in range(int(ms // 40)): ev('()=>__step(40)')
        pg.wait_for_timeout(real); ev('()=>__step(1)')
    def board(style, level, hard, day):
        ev("([l,s,h,day])=>{__g.setSave({level:60,born:30,wins:59,pics:{1:3,2:3},settings:{sound:true,melody:true,music:false,haptics:false,lang:'en'}});__g.store.data.d3[s].level=l;__g.change({theme:day?'light':'dark',clock:false,style:s,view:'3d',hard:h});__g.showHome()}", [level, style, hard, day]); quiet(700, 400)
        ev("()=>{__g.unlock&&__g.unlock();document.querySelector('#a-play').click()}"); quiet(400, 200); ev("()=>{const b=document.querySelector('#modal:not(.hidden) #sheet .mbtn.primary');if(b)b.click()}"); t = time.time()  # 5.0: the first play asks for the difficulty
        while not ev('()=>!!(__g.mode3.page&&' + P + ')'):
            ev('()=>__step(1)'); pg.wait_for_timeout(40); assert time.time() - t < 90, ('no 3D', er[:3])
    def shut(): ev('()=>{const q=__g.mode3.page?.play;if(q)delete q.stage.ready;__g.mode3.leave()}'); quiet(300, 100)
    pg.add_init_script(CHIP); pg.add_init_script('window.__soundLength=90'); pg.add_init_script(path=f'{HERE}/clock30.js'); pg.add_init_script(path=f'{HERE}/fakeaudio.js'); pg.goto(BASE + '/index.html?ads=off&debug'); quiet(1200, 900)
    pg.add_script_tag(path=f'{HERE}/overlay30.js'); ev('(w)=>__overlay(w,"Baloo")', WIDE); ev('(css)=>{const s=document.createElement("style");s.textContent=css;document.head.appendChild(s)}', CSS)
    TURN = '([i,free])=>{const p=' + P + ',m=p.box.mid[i];if(Math.hypot(m[0],m[2])<.12)return p.yaw;const w=(a)=>Math.atan2(Math.sin(a),Math.cos(a)),d=w(Math.atan2(-m[0],m[2])-p.yaw),k=Math.abs(d)<free?0:d-Math.sign(d)*free;p.spin=0;if(k)p.turnTo=p.yaw+k;return p.yaw+k}'
    SPOT = '(i)=>{const s=' + P + '.spotOfPiece(i);return[s.x,s.y]}'
    def glide(due, where, first=None):
        if st['dot'] is None:  # the first time the finger comes just before it taps
            while now() < due - .55: frame()
        z1 = now(); a = st['dot'] or first or [W * .9, H * .85]
        while now() < due - .5 / FPS:
            s = where(); u = ease(min(1, (now() + 1.4 / FPS - z1) / max(.02, due - z1))); frame(dot=[a[0] + (s[0] - a[0]) * u, a[1] + (s[1] - a[1]) * u, (due - now()) * FPS < 1.6])
        st['dot'] = where()
    # where the egg stands on the page: lying, right of the middle (the words are on the left); standing, below the words
    X = float(os.environ.get('X', ('.675' if SCENE == 'ball' else '.64') if WIDE else '.5')); SPACE = ([30, 470] if WIDE else [170, 400]); NEAR = float(os.environ.get('NEAR', '1'))
    PLACE = '([d,x,y,h,near])=>{const p=' + P + ';p.measure=()=>{};p.sharp=d;const s0=p.shot.bind(p);p.shot=()=>{const s=s0();s.x=p.w*x;return s};p.space(y,h);p.near=p.nearTo=near;p.resize()}'
    FALL = '(z)=>{const p=' + P + ';return!p.landed&&(p.intro>.52?1:p.drop>z)}'
    def settle(n):  # rings and sparks go on only while the page is drawn: n tenths of a second, drawn
        for _ in range(n): ev('()=>{const q=__g.mode3.page?.play;if(q)delete q.stage.ready;__step(100)}')
    if SCENE == 'egg':
        board('family', 9, 1, True)
        while not ev('()=>' + P + '.open'): ev('()=>__step(40)')
        order = ev(PLAN, 6); shut(); board('family', 9, 1, True); ev(PLACE, [D, X, *SPACE, NEAR]); quiet(0, 2500)
        ev('()=>{const s=__g.sfx.box;s.close=()=>{}}')  # the lion does not sing its own song: the music of the trailer plays
        # the egg has to land on the third beat: how long does it still fall?
        ev('()=>{' + P + '.stage.ready=()=>false}'); probe = 0
        lands = ev("""()=>{const p=__g.mode3.page.play;let i=p.intro,d=p.drop,f=p.fall,t=0;while(d>0&&t<9){t+=1/30;i=Math.max(0,i-1/60);if(i>.52)continue;f+=13/30;d-=f/30}return t}""")
        while lands > 2 * B + .5 / FPS: ev('()=>__step(33.3333)'); lands -= 1 / FPS
        a = ev('()=>__now()'); beats = [3, 4, 5, 6, 7, 7.5][:len(order)]; free = float(os.environ.get('FREE', '11.6')) * B
        sing = "()=>{const p=" + P + ";p.o.mouth=()=>{const t=(__now()-window.__a)/1000-" + str(12 * B) + ";if(t<0)return 0;const u=(t/" + str(B / 2) + ")%1;return Math.max(0,Math.sin(Math.PI*Math.min(1,u*1.25)))*.8}}"
        ev('(a)=>{window.__a=a}', a); ev(sing)
        for z, i in zip(beats, order):
            ev(TURN, [i, .5]); glide(z * B, lambda: ev(SPOT, i)); ev('(i)=>' + P + '.tap(i)', i)
        ev('()=>{' + P + '.turnTo=0}'); n = ev('()=>' + P + '.board.left'); gaps = [max(.045, .15 * .93 ** (k + 1)) for k in range(n)]; rush = .12 + sum(gaps) + .28; go = free - rush
        print('arrows', len(order) + n, 'left', n, 'rush', round(rush, 2), 'from', round(go, 2), flush=True)
        while now() < go - .5 / FPS: frame()
        ev('()=>__g.mode3.page.win(true)'); told = None
        while now() < LENGTH - .5 / FPS:
            if told is None and ev('()=>' + P + '.freed'): told = now(); print('free at', round(told / B, 2), 'beats', flush=True)
            frame()
    if SCENE == 'ball':
        board('pure', int(os.environ.get('LEVEL', '3')), 1, False); ev(PLACE, [D, X, *SPACE, NEAR]); quiet(0, 2500); ev('()=>{' + P + '.stage.ready=()=>false}')
        while ev(FALL, .9): ev('()=>__step(33.3333)')
        a = ev('()=>__now()'); total = ev('()=>' + P + '.board.left'); last = 8 * B - .40
        NEXT = '()=>{const p=' + P + ',c=Math.cos(p.yaw),s=Math.sin(p.yaw);let b=-1,m=-9;for(const i of p.board.frees()){const q=p.box.mid[i],x=q[0]*c+q[2]*s,z=-q[0]*s+q[2]*c,v=z-.25*Math.abs(x)-.15*Math.abs(q[1]);if(v>m){m=v;b=i}}return b}'
        slow = min(6, total); at = [B + k * B / 2 for k in range(slow)]; rest = total - slow; at += [at[-1] + (last - at[-1]) * (k + 1) / rest for k in range(rest)]
        for due in at:
            i = ev(NEXT); ev(TURN, [i, .5]); glide(due, lambda: ev(SPOT, i)); ev('(i)=>{const p=' + P + ';p.tap(i);if(p.turnTo===null)p.spin=.5}', i)
        st['dot'] = None; told = None
        while now() < LENGTH - .5 / FPS:
            if told is None and ev('()=>' + P + '.freed'): told = now(); print('arrows', total, 'free at', round(told / B, 2), 'beats', flush=True)
            frame()
    if SCENE == 'hard':  # one egg of each difficulty, standing in the meadow, turning
        board('family', 16, PICK, True); ev(PLACE, [D, .5, *([120, 372] if WIDE else [62, 246]), 1]); quiet(0, 2500); ev('()=>{' + P + '.stage.ready=()=>false}')
        while ev(FALL, .001): ev('()=>__step(33.3333)')
        settle(14); a = ev('()=>__now()'); print('arrows', ev('()=>' + P + '.board.left'), flush=True)
        while now() < LENGTH - .5 / FPS: ev('(v)=>{' + P + '.spin=v}', .6); frame()
    if SCENE == 'end':  # the toy is out, dances and sings: the last picture, beside the name of the game
        board('family', int(os.environ.get('LEVEL', '16')), 1, True); ev(PLACE, [D, float(os.environ.get('X', '.73' if WIDE else '.5')), *([40, 460] if WIDE else [300, 300]), NEAR]); quiet(0, 2500); ev('()=>{' + P + '.stage.ready=()=>false;__g.sfx.box.close=()=>{}}')
        while ev(FALL, .001): ev('()=>__step(33.3333)')
        ev('()=>__g.mode3.page.win(true)'); k = 0
        while not ev('()=>' + P + '.freed') and k < 400: ev('()=>__step(33.3333)'); k += 1
        settle(round(float(os.environ.get('AFTER', '2.4')) * 10)); a = ev('()=>__now()'); ev('(a)=>{window.__a=a}', a)
        ev("()=>{const p=" + P + ";p.o.mouth=()=>{const u=((__now()-window.__a)/1000/" + str(B / 2) + ")%1;return Math.max(0,Math.sin(Math.PI*Math.min(1,u*1.25)))*.8}}")
        while now() < LENGTH - .5 / FPS: frame()
    if SCENE == 'choir':
        subprocess.run([f'{GAME}/node_modules/.bin/esbuild', f'{HERE}/choir40.ts', '--bundle', '--format=iife', '--target=es2020', '--loader:.json=json', f'--outfile={OUT}/choir40.js', '--log-level=warning'], check=True)
        pg.close(); pg = c.new_page(); pg.on('pageerror', lambda e: er.append(str(e))); ev = pg.evaluate; cdp = c.new_cdp_session(pg); a = 0
        pg.goto(BASE + '/empty'); pg.set_content('<body style="margin:0;background:#3a2fc4;overflow:hidden"><style>.toy-canvas{position:absolute;inset:0;width:100%;height:100%}</style><div id="h" style="position:absolute;inset:0"></div></body>')
        pg.add_script_tag(path=f'{OUT}/choir40.js'); ev("(t)=>__beginChoir(document.getElementById('h'),t)", not WIDE); pg.wait_for_timeout(500)
        ev('([a,s])=>{for(let x=a;x<s;x+=1/60)__choir.to(x,0)}', [-3 * B, 0]); ev('()=>__choir.blind(true)')
        while now() < LENGTH - .5 / FPS:
            near = ff or any(-1.5 / FPS <= s - now() < .5 / FPS for s in STILLS)
            ev('(b)=>__choir.blind(b)', not near); ev('([s,u])=>__choir.to(s,u)', [now(), min(1, now() / (8 * B))])
            if ff: ff.stdin.write(shot())
            elif any(abs(s - now()) < .5 / FPS for s in STILLS): open(f'{OUT}/{TAG}-{now():05.2f}.jpg', 'wb').write(shot(88))
            st['n'] += 1
    if SCENE == 'flat':
        ev("()=>{__g.setSave({level:60,born:30,wins:59,pics:{1:3,2:3},settings:{sound:true,melody:true,music:false,haptics:false,praise:false,lang:'en'},seen:{pic:true,picAsk:true,lock:true,bomb:true,fog:true,zoom:true,peek:true,double:true,turn:true,gate:true,special:true,blocked:true}});__g.change({theme:'light',clock:false,style:'family',view:'2d',hard:1})}")
        top, bot = (16, 40) if WIDE else (190, 70); n = int(os.environ.get('LEVEL', '11'))
        ev("([t,b])=>{__g.layout=()=>{__g.view.setInsets(t,b,0);__g.view.resize();__g.backdropFx.resize();__g.snowFx&&__g.snowFx.resize()}}", [top, bot]); ev('(n)=>__g.begin("level",n,0)', n); quiet(2600, 1500)
        ev("(m)=>{const s=document.createElement('style');s.textContent=`#board,#under,#clay{transform:${m}}`+(m.includes('scale')?'#board,#under,#clay{-webkit-mask-image:linear-gradient(transparent 1%,#000 10%,#000 90%,transparent 99%);mask-image:linear-gradient(transparent 1%,#000 10%,#000 90%,transparent 99%)}':'');document.head.appendChild(s)}", f'translateX({(X - .5) * W}px)' if WIDE else 'translateY(64px) scale(.8)')
        ev("()=>{__g.view.pointer=false;__g.view.setHint&&__g.view.setHint(-1)}"); quiet(300, 300)
        AT = """()=>{const g=__g,p=g.play,e=document.getElementById('board'),r=e.getBoundingClientRect(),k=r.width/e.offsetWidth,w=p.level.w,id=p.board.bestHint();if(id<0)return null;const a=p.board.get(id),c=a.cells[Math.floor(a.cells.length/2)];return[id,r.left+k*g.view.sx(c%w+.5),r.top+k*g.view.sy(Math.floor(c/w)+.5)]}"""
        many = ev('()=>__g.play.board.remaining'); left = 15
        while ev('()=>__g.play.board.remaining') > left: ev('()=>{const b=__g.play.board;b.remove(b.bestHint())}')
        quiet(700, 200); a = ev('()=>__now()'); print('arrows', many, flush=True)
        for k in range(left):
            q = ev(AT)
            if not q: break
            glide((1 + k / 2) * B, lambda: q[1:], [W * X + 90, H * .8]); ev('(id)=>__g.tap(id)', q[0])
        st['dot'] = None
        while now() < LENGTH - .5 / FPS: frame()
    if ff: ff.stdin.close(); ff.wait()
    if SCENE != 'choir' and (ff or os.environ.get('SOUND')):
        raw = np.frombuffer(base64.b64decode(ev('()=>__sound()')), np.int16).reshape(-1, 2); s = raw[round(a * 48):round((a + LENGTH * 1000) * 48)]
        w = wave.open(f'{OUT}/{TAG}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(s.tobytes()); w.close()
    print(TAG, 'pictures', st['n'], round(now(), 2), 's film,', round(time.time() - t0), 's work', er[:3]); b.close()
