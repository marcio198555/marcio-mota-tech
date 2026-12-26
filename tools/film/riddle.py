"""riddle.py <id> [stills t,t,...] : a Short with three riddles of tools/film/riddles.json, filmed picture by picture from the real
game, with the game's own sound (fakeaudio.js). "Guess the picture": arrow after arrow it appears, then its toy wakes up and sings.
OUT: folder; SHARP: pixels for one of the page (3 = 1080 x 1920). Writes riddle-<id>.mp4.
SHAPE=h: lying (960 x 540; SHARP 8/3 = 2560 x 1440), one part of a longer quiz: START = pictures before it, TOTAL = pictures of the quiz."""
import sys, os, re, json, base64, subprocess, time, threading, http.server, functools, wave
import numpy as np
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); R = next(x for x in json.load(open(f'{HERE}/riddles.json', encoding='utf-8'))['videos'] if x['id'] == sys.argv[1])
STILLS = [float(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else None; GAME = os.path.normpath(HERE + '/../../game'); DIST = GAME + '/dist'; OUT = os.environ.get('OUT', '/tmp/riddle'); os.makedirs(OUT, exist_ok=True)
WIDE = os.environ.get('SHAPE') == 'h'; START = int(os.environ.get('START', '0')); TOTAL = int(os.environ.get('TOTAL', len(R['pictures']))); LAST = START + len(R['pictures']) >= TOTAL
FPS = 30; W, H = (960, 540) if WIDE else (360, 640); D = eval(os.environ.get('SHARP', '3'), {'__builtins__': {}}); PLAY = 6.3; SING = 5.6; END = 2.8
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?')[0]
        return f'{HERE}/fonts/{p[7:]}' if p.startswith('/fonts/') else f'{HERE}/{p[6:]}' if p.startswith('/film/') else super().translate_path(path)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); BASE = f'http://127.0.0.1:{srv.server_address[1]}'; threading.Thread(target=srv.serve_forever, daemon=True).start()
AT = """()=>{const g=__g,p=g.play,r=document.getElementById('board').getBoundingClientRect(),w=p.level.w,id=p.board.bestHint();if(id<0)return null;const a=p.board.get(id),c=a.cells[Math.floor(a.cells.length/2)];return[id,r.left+g.view.sx(c%w+.5),r.top+g.view.sy(Math.floor(c/w)+.5)]}"""
CSS = """#ov .cap{top:30px !important}#ov .cap span{white-space:nowrap}#ov .cap .no{font-size:.82em}#ov .rbar{position:absolute;left:62px;right:62px;top:116px;height:9px;border-radius:9px;background:rgba(18,23,74,.45);overflow:hidden;z-index:1}#ov .rbar i{display:block;height:100%;border-radius:9px;background:#ffd23f;transform-origin:0 50%}
#ov .last{position:absolute;inset:0;background:#8fd8ee center/cover}#modal,.sheet,#strip,.strip,.burst{display:none !important}"""
if WIDE: CSS = CSS.replace('#ov .cap{top:30px !important}', '#ov .cap{padding-bottom:26px}#board,#under,#clay{transform:translateX(96px)}#ov .cap span:nth-child(2):not(:last-child){color:#fff}').replace('left:62px;right:62px;top:116px', 'left:32px;width:232px;top:calc(50% + 62px)')
ease = lambda u: u * u * (3 - 2 * u)
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('CHANNEL') or None, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-color-profile=srgb', '--hide-scrollbars'])
    c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, locale='en-US', has_touch=True); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e))); ev = pg.evaluate
    cdp = c.new_cdp_session(pg); shot = lambda q=92: base64.b64decode(cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': q, 'optimizeForSpeed': True, 'clip': dict(x=0, y=0, width=W, height=H, scale=D)})['data'])
    ff = None if STILLS else subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', os.environ.get('CRF', '17'), '-pix_fmt', 'yuv420p', f'{OUT}/v-{R["id"]}.mp4'], stdin=subprocess.PIPE)
    st = dict(n=0, dot=None); cuts = []; t0 = time.time(); now = lambda: st['n'] / FPS
    def frame(**f):
        if ff or any(abs(s - now()) < .5 / FPS for s in STILLS):
            ev('([t,f])=>{__over(t,f);const b=document.querySelector("#ov .rbar");b.style.display=f.left==null?"none":"";if(f.left!=null)b.firstChild.style.transform=`scaleX(${f.left})`}', [now(), f]); ev('()=>window.__films&&__films()')
            if ff: ff.stdin.write(shot())
            else: open(f'{OUT}/{R["id"]}-{now():05.2f}.jpg', 'wb').write(shot(86))
        ev('(d)=>__step(d)', 1000 / FPS); st['n'] += 1
    words = lambda lines: ev('([l,t])=>__words(l,t)', [lines, now()])
    def quiet(ms, real=350):
        for _ in range(int(ms // 40)): ev('()=>__step(40)')
        pg.wait_for_timeout(real); ev('()=>__step(1)')
    pg.add_init_script(path=f'{HERE}/clock30.js'); pg.add_init_script(path=f'{HERE}/fakeaudio.js'); pg.goto(BASE + '/index.html?ads=off&debug'); quiet(1200, 900)
    pg.add_script_tag(path=f'{HERE}/overlay30.js'); ev('()=>__overlay('+str(WIDE).lower()+',"Baloo")'); ev('(css)=>{const s=document.createElement("style");s.textContent=css;document.head.appendChild(s);const o=document.getElementById("ov"),b=document.createElement("div");b.className="rbar";b.innerHTML="<i></i>";o.insertBefore(b,o.firstChild)}', CSS)
    for k, n in enumerate(R['pictures']):
        # the board, with the arrows gone that do not fit into the time
        ev("([n,light])=>{__g.setSave({level:399,born:21,wins:398,pics:Object.fromEntries([...Array(60)].map((_,i)=>[i+1,3])),picRun:null,settings:{sound:true,melody:true,music:false,haptics:false,praise:false,clock:false,lang:'en',theme:light?'light':'dark'},seen:{pic:true,picAsk:true,lock:true,bomb:true,fog:true,zoom:true,peek:true,double:true,turn:true,gate:true,special:true,blocked:true}});__g.layout=()=>{__g.view.setInsets(" + ('26,26' if WIDE else '168,70') + ",0);__g.view.resize();__g.backdropFx.resize();__g.snowFx&&__g.snowFx.resize()};__g.begin('picture',n,0)}", [n, (START + k) % 2 == 0]); quiet(200, 200)
        at = ev("()=>{const s=__g.play.tune;return s.from.slice(0,-1).map(i=>s.notes[i].at*s.beat)}"); total = len(at); left = min(total, max(13, sum(1 for x in at if x <= PLAY))); at = at[:left]; f = min(1, PLAY / at[-1]); at = [x * f for x in at]
        gone = ev("(left)=>{const b=__g.play.board,o=[];while(b.remaining>left){const id=b.bestHint();if(id<0)break;o.push(id);b.remove(id)}return o}", left)
        ev("([n,gone])=>{__g.store.data.picRun={id:n,gone,hearts:3,mistakes:0,secs:5,helped:false};const P=Object.getPrototypeOf(__g.view.paint),fill=P.fill;P.fill=()=>{};__g.begin('picture',n,0);P.fill=fill}", [n, gone]); quiet(2400, 1600)
        ev("(gone)=>{const b=__g.sfx.box;if(!b.__tap)b.__tap=b.tap;const t=b.__tap;b.tap=function(k){return t.call(this,k-gone)};__g.unlock();b.start(__g.play.tune,0);__g.view.pointer=false;__g.view.setHint&&__g.view.setHint(-1)}", len(gone)); quiet(1100, 300)
        for _ in range(120):  # the instruments of this song
            if ev('()=>__g.sfx.box.samples.complete'): break
            quiet(40, 250)
        ev('()=>__g.sfx.box.start(__g.play.tune,0)'); quiet(1000, 200)
        words(None); words((['Guess the', 'picture!'] if WIDE else [R.get('ask', 'Guess the picture!')]) + [f'{START + k + 1} / {TOTAL}']); a = ev('()=>__now()'); z = now(); st['dot'] = None; st['shown'] = 0; lead = .45; assert ev('()=>__g.play.board.remaining') == left, (ev('()=>__g.play.board.remaining'), left)
        flash = lambda: max(0, .85 - (now() - z) * 3.2) if START + k else 0
        for i, x in enumerate(at):
            nxt = ev(AT)
            if not nxt: break
            d0 = st['dot'] or [nxt[1] + 60, nxt[2] + 90]; z1 = now(); due = z + lead + x
            while now() < due - .5 / FPS:
                u = ease(min(1, (now() + 1.4 / FPS - z1) / max(.02, due - z1))); frame(dot=[d0[0] + (nxt[1] - d0[0]) * u, d0[1] + (nxt[2] - d0[1]) * u, (due - now()) * FPS < 1.6], flash=flash(), left=1 - (now() - z) / (lead + at[-1]))
            upto = len(gone) if i == len(at) - 1 else round(len(gone) * .8 * (i + 1) / len(at)); ev("(ids)=>{for(const id of ids)__g.view.paint.fill(__g.play.level.arrows[id].cells)}", gone[st.get('shown', 0):upto]); st['shown'] = upto  # what those arrows hide comes bit by bit
            ev('(id)=>__g.tap(id)', nxt[0]); st['dot'] = [nxt[1], nxt[2]]
        done = now(); name = R['names'][k]; told = False; words(None)
        while now() < done + SING:
            if not told and now() > done + 1.5: told = True; words(re.match(r"(It's an?|It's) (.*)", name).groups() if WIDE and name.startswith('It') else [name]); ev("()=>{const c=document.querySelector('#ov .cap');c.lastChild.style.color='#ffd23f'}")
            frame()
        cuts.append([a, ev('()=>__now()')])
        print(n, name, 'arrows', left, 'of', total, 'song', round(at[-1], 1), 's, clock', round(time.time() - t0), flush=True)
    # the end: the last toy still sings, over it the name of the game
    if LAST:
        pic = 'riddle-end-h' if WIDE else 'riddle-end'; ev("(pic)=>{const l=document.createElement('div');l.className='last';l.style.backgroundImage=`url(/film/${pic}.jpg)`;document.getElementById('ov').insertBefore(l,document.getElementById('ov').firstChild);const s=document.createElement('style');s.textContent='#ov .cap{top:auto !important;bottom:'+(pic.endsWith('h')?'34px;transform:none !important;padding:0':'44px')+'}';document.head.appendChild(s);const i=new Image();i.src=`/film/${pic}.jpg`;return i.decode()}", pic)
        words(None); z = now(); words(['How many did', 'you guess?'])
        if WIDE: ev("()=>{document.querySelector('#ov .cap').lastChild.style.color='#ffd23f'}")
        while now() < z + END: frame(flash=max(0, .85 - (now() - z) * 3.2))
        cuts[-1][1] = ev('()=>__now()')
    if ff: ff.stdin.close(); ff.wait()
    if ff or os.environ.get('SOUND'):
        raw = np.frombuffer(base64.b64decode(ev('()=>__sound()')), np.int16).reshape(-1, 2).astype(np.float32); out = []
        for i, (a, z) in enumerate(cuts):
            s = raw[round(a * 48):round(z * 48)].copy(); r = 960; s[:r] *= np.linspace(0, 1, r)[:, None]; r = 4800 if i + 1 < len(cuts) else 24000; s[-r:] *= np.linspace(1, 0, r)[:, None]; out.append(s)
        s = np.concatenate(out); w = wave.open(f'{OUT}/a-{R["id"]}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(np.clip(s, -32767, 32767).astype(np.int16).tobytes()); w.close()
        if ff: subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{OUT}/v-{R["id"]}.mp4', '-i', f'{OUT}/a-{R["id"]}.wav', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', f'{OUT}/riddle-{R["id"]}.mp4'], check=True)
    print(R['id'], 'pictures', st['n'], round(st['n'] / FPS, 1), 's film,', round(time.time() - t0), 's work', er[:3]); b.close()
