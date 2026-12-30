"""card40.py <id> [stills t,t,...] : a Short of a musical card (New Year, or "occ": birthday), filmed picture by picture from the real game, with the game's own sound.
cards40.json says who it is for and what is written over it. OUT: folder; SHARP: pixels for one of the page (3 = 1080 x 1920); DIST: a built game.
FAST=1: a quick look (every third picture, the sound left out). SOUND=1: only the sound, put under the pictures filmed before (v-<id>.mp4)."""
import sys, os, json, base64, subprocess, time, threading, http.server, functools, wave
import numpy as np
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); V = next(x for x in json.load(open(f'{HERE}/cards40.json', encoding='utf-8'))['videos'] if x['id'] == sys.argv[1])
SOUND = os.environ.get('SOUND') == '1'; STILLS = [float(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else [] if SOUND else None; GAME = os.path.normpath(HERE + '/../../game'); DIST = os.environ.get('DIST', GAME + '/dist'); OUT = os.environ.get('OUT', '/tmp/card40'); os.makedirs(OUT, exist_ok=True)
FPS = 30; W, H = 360, 640; D = float(os.environ.get('SHARP', '3')); FAST = os.environ.get('FAST') == '1'; URL = 'marcio198555.github.io/card'; OCC = V.get('occ', 'newyear')
CHIP = open(f'{HERE}/../e2e_back.py').read().split('CHIP = """')[1].split('"""')[0]
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?')[0]
        return f'{HERE}/fonts/{p[7:]}' if p.startswith('/fonts/') else super().translate_path(path)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); BASE = f'http://127.0.0.1:{srv.server_address[1]}'; threading.Thread(target=srv.serve_forever, daemon=True).start()
# The words stand above, the lowest part stays free: there the app that shows the film writes its own things.
CSS = """#ov .cap{top:30px !important}#ov .cap span{white-space:nowrap}
.c-bar{visibility:hidden !important;height:104px !important}#c-occ{display:none !important}.c-panel{padding-bottom:78px !important}
.c-gift .cta{margin-bottom:64px !important}.c-gift header{padding-top:26px}
.c-top h2{visibility:hidden !important;height:62px !important}.c-tip{visibility:hidden !important;height:112px !important}
.c-end footer{visibility:hidden !important}.c-end{padding-bottom:0 !important}
#ov .url{position:absolute;left:0;right:0;bottom:92px;text-align:center;font:700 19px Baloo;color:#fff;opacity:0}#ov .url b{display:inline-block;padding:9px 18px 6px;border-radius:30px;background:#1b2160;border:2px solid #ffd23f}
#ov .dim{position:absolute;inset:0;background:linear-gradient(rgba(10,14,50,.62),rgba(10,14,50,0) 34%,rgba(10,14,50,0) 62%,rgba(10,14,50,.7));opacity:0}
.toast,.sheet{display:none !important}
html.hook .c-gift header,html.hook .c-gift .cta{visibility:hidden}"""
ease = lambda u: u * u * (3 - 2 * u)
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('CHANNEL') or None, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--hide-scrollbars'])
    c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, locale=V['locale'], has_touch=True, color_scheme='dark'); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e))); ev = pg.evaluate
    cdp = c.new_cdp_session(pg); shot = lambda q=93: base64.b64decode(cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': q, 'optimizeForSpeed': True, 'clip': dict(x=0, y=0, width=W, height=H, scale=D)})['data'])
    ff = None if STILLS is not None else subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', os.environ.get('CRF', '17'), '-pix_fmt', 'yuv420p', '-vf', 'scale=1080:1920:flags=lanczos', f'{OUT}/v-{V["id"]}.mp4'], stdin=subprocess.PIPE)
    st = dict(n=0, dot=None, pic=b''); t0 = time.time(); now = lambda: st['n'] / FPS; T = lambda: ev('()=>__now()')
    def frame(url=0, dim=0, **f):
        if ff and (not FAST or st['n'] % 3 == 0) or STILLS and any(abs(s - now()) < .5 / FPS for s in STILLS):
            ev('([t,f,u,d])=>{__over(t,f);document.querySelector("#ov .url").style.opacity=u;document.querySelector("#ov .dim").style.opacity=d}', [now(), f, url, dim]); ev('()=>window.__films&&__films()'); st['pic'] = shot()
            if STILLS: open(f'{OUT}/{V["id"]}-{now():05.2f}.jpg', 'wb').write(st['pic'])
        if ff: ff.stdin.write(st['pic'])
        ev('(d)=>__step(d)', 1000 / FPS); st['n'] += 1
    words = lambda lines: ev('([l,t])=>__words(l,t)', [lines, now()])
    def quiet(ms, real=350):
        for _ in range(int(ms // 40)): ev('()=>__step(40)')
        pg.wait_for_timeout(real); ev('()=>__step(1)')
    def glide(due, to, press=True, **f):
        z1 = now(); a = st['dot'] or [W * .78, H * .8]
        while now() < due - .5 / FPS:
            u = ease(min(1, (now() + 1.4 / FPS - z1) / max(.02, due - z1))); frame(dot=[a[0] + (to[0] - a[0]) * u, a[1] + (to[1] - a[1]) * u, press and (due - now()) * FPS < 1.6], **{k: (v() if callable(v) else v) for k, v in f.items()})
        st['dot'] = list(to)
    mid = lambda sel: ev('(s)=>{const r=document.querySelector(s).getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}', sel)
    pg.add_init_script('window.__base=new Date(' + ('2027,1,20' if OCC == 'birthday' else '2026,11,30') + ',11,0,0).getTime();window.__soundLength=120;window.__sent=[];navigator.share=(d)=>{window.__sent.push(d);return Promise.resolve()};navigator.canShare=()=>true')
    pg.add_init_script(CHIP); pg.add_init_script(path=f'{HERE}/clock30.js'); pg.add_init_script(path=f'{HERE}/fakeaudio.js'); pg.goto(BASE + '/index.html?ads=off&debug'); quiet(1200, 900)
    ev("(l)=>{__g.setSave({level:12,born:30,wins:11,settings:{sound:true,melody:true,music:true,haptics:false,lang:l}});__g.change({theme:'dark',clock:false,lang:l})}", V['lang']); quiet(300)
    pg.add_script_tag(path=f'{HERE}/overlay30.js'); ev('()=>__overlay(false,"Baloo")'); ev('()=>document.fonts.load("800 20px Baloo")')
    ev('([css,u])=>{const s=document.createElement("style");s.textContent=css;document.head.appendChild(s);const o=document.getElementById("ov"),d=document.createElement("div"),e=document.createElement("div");d.className="dim";e.className="url";e.innerHTML="<b></b>";e.firstChild.textContent=u;o.insertBefore(d,o.firstChild);o.appendChild(e)}', [CSS, URL])
    # 0. what it is: the gift
    sys.path.insert(0, HERE); code0 = ev("(v)=>{document.documentElement.classList.add('hook');__g.unlock&&__g.unlock();const c=__g.cards;const o=v.occ||'newyear';c.draft={occasion:o,to:v.to,from:v.from,toy:v.toy,toys:[v.toy]};return c.message({occasion:o,to:v.to,from:v.from,toy:v.toy,year:o==='newyear'?2027:0}).match(/#([\\w-]+)/)[1]}", V)
    ev('(c)=>__g.cards.open(c)', code0); quiet(400, 1200); a0 = T(); words(V['hook'])
    while now() < 1.7: frame()
    cut0 = T(); ev("()=>{document.documentElement.classList.remove('hook');window.__sent=[]}")
    # 1. the name is typed
    words(None); ev("()=>{__g.cards.turn++;__g.cards.open('new')}"); quiet(200, 900)
    ev("(k)=>{document.querySelector(`#c-toys button[data-k=${k}]`)?.click();const i=document.querySelector('#c-from');i.value='';}", V['toy']); ev("()=>{const c=__g.cards;c.turn++;c.h.sfx.box.start(null);c.h.view.setDim(0)}"); quiet(200, 200)
    b0 = T(); z0 = now(); words(V['type']); put = "([s,v])=>{const i=document.querySelector(s);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))}"
    glide(z0 + .6, mid('#c-to'), flash=lambda: max(0, .8 - (now() - z0) * 3)); ev("()=>document.querySelector('#c-to').focus()"); st['dot'] = None; due = z0 + .8
    for k in range(len(V['to'])):
        while now() < due - .5 / FPS: frame()
        ev(put, ['#c-to', V['to'][:k + 1]]); due += .2
    while now() < due + 1.7: frame()
    for k in range(len(V['from'])):
        ev(put, ['#c-from', V['from'][:k + 1]]); z = now() + .11
        while now() < z - .5 / FPS: frame()
    words(V['send']); st['dot'] = [W * .8, H * .45]; glide(now() + .85, mid('#c-send')); ev("()=>document.querySelector('#c-send').click()"); z = now()
    while now() < z + .45: frame(flash=max(0, (now() - z - .2) * 3.4))
    code = ev("()=>((__sent[0]||{}).text||(__sent[0]||{}).url||'').match(/#([\\w-]+)/)?.[1]"); assert code, 'nothing was sent'
    # 2. the friend gets it
    a1 = T(); words(None); st['dot'] = None; ev("(c)=>{window.__cut=__now();__g.cards.turn++;__g.cards.open(c)}", code); z = now(); quiet(60, 900)
    while now() < z + 1.35: frame(flash=max(0, .85 - (now() - z) * 3))
    glide(z + 2.1, mid('#c-open')); ev("()=>document.querySelector('#c-open').click()"); st['dot'] = None
    for _ in range(140):
        if ev('()=>!__g.sfx.box.samples||__g.sfx.box.samples.complete!==false'): break
        pg.wait_for_timeout(150)
    while not ev("()=>!!document.querySelector('#scr-card .c-top')"): frame()
    ev("()=>{__g.view.pointer=false}"); words(V['play']); z = tb = now()
    SPOT = """()=>{const g=__g,run=g.cards.run,r=document.getElementById('board').getBoundingClientRect(),w=run.level.w,id=run.board.bestHint();if(id<0)return null;const a=run.board.get(id),c=a.cells[Math.floor(a.cells.length/2)];return[id,r.left+g.view.sx(c%w+.5),r.top+g.view.sy(Math.floor(c/w)+.5)]}"""
    total = ev('()=>__g.cards.run.board.remaining'); due = z + .95
    for j in range(total):
        q = ev(SPOT)
        if not q: break
        glide(due, q[1:]); ev('(id)=>__g.cards.tap(id,-1)', q[0]); u = min(1, j / (total * .55)); due = max(due, now()) + (.36 + (.155 - .36) * u)
    st['dot'] = None; words(None); z = now(); told = None
    # 3. the toy says the wish
    while told is None or now() < told + 4.4:
        if told is None and ev("()=>!!document.querySelector('#scr-card')?.classList.contains('says')"): told = now()
        assert now() < z + 14, 'the toy does not wake'
        frame()
    # 4. make your own
    words(V['bye']); z = tc = now()
    while now() < z + 2.9: u = min(1, (now() - z) / .35); ev('(u)=>{document.querySelector("#scr-card .c-name").style.opacity=1-u}', u); frame(url=u, dim=u)
    a2 = T(); print(V['id'], 'arrows', total, 'pictures', st['n'], round(now(), 1), 's film,', round(time.time() - t0), 's work', code, 'board', round(tb, 1), 'end', round(tc, 1), er[:3], flush=True)
    if ff: ff.stdin.close(); ff.wait()
    if SOUND or ff and not FAST:
        # the song itself, as the page of the maker plays it: under the first pictures and under the last ones
        ev("()=>{__g.cards.turn++;__g.cards.open('new')}"); quiet(200, 300); ev(put, ['#c-to', V['to']]); quiet(900, 100); ev("()=>{__g.cards.preview(true)}"); m0 = T() + 640; quiet(15000, 50)
        raw = np.frombuffer(base64.b64decode(ev('()=>__sound()')), np.int16).reshape(-1, 2).astype(np.float32); s = np.concatenate([raw[round(a0 * 48):round(cut0 * 48)], raw[round(b0 * 48):round(a2 * 48)]])
        def under(at, long, loud, up=.05, down=.7):
            k = raw[round(m0 * 48):round(m0 * 48) + round(long * 48000)].copy() * loud; a, z = round(up * 48000), round(down * 48000); k[:a] *= np.linspace(0, 1, a)[:, None]; k[-z:] *= np.linspace(1, 0, z)[:, None]; i = round(at * 48000); k = k[:len(s) - i]; s[i:i + len(k)] += k
        under(.12, tb + .3, .8); under(tc + .25, 3, .5, .3, .5)
        s[:960] *= np.linspace(0, 1, 960)[:, None]; s[-24000:] *= np.linspace(1, 0, 24000)[:, None]
        w = wave.open(f'{OUT}/a-{V["id"]}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(np.clip(s, -32767, 32767).astype(np.int16).tobytes()); w.close()
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{OUT}/v-{V["id"]}.mp4', '-i', f'{OUT}/a-{V["id"]}.wav', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', f'{OUT}/card-{V["id"]}.mp4'], check=True)
    b.close()
