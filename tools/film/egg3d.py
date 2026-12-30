"""egg3d.py <id> [stills t,t,...] : a Short of the 3D game (4.0), filmed picture by picture from the real game, with the game's own sound.
eggs.json says what: "guess" = three eggs in the meadow, who is inside? ; "crystal" = balls of stone with arrows of gold, a crystal comes free.
OUT: folder; SHARP: pixels for one of the page (3 = 1080 x 1920); DIST: a built game (default: game/dist). Writes egg-<id>.mp4.
FAST=1: a quick look (every third picture, the sound left out)."""
import sys, os, re, json, base64, subprocess, time, threading, http.server, functools, wave
import numpy as np
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); V = next(x for x in json.load(open(f'{HERE}/eggs.json', encoding='utf-8'))['videos'] if x['id'] == sys.argv[1])
STILLS = [float(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else None; GAME = os.path.normpath(HERE + '/../../game'); DIST = os.environ.get('DIST', GAME + '/dist'); OUT = os.environ.get('OUT', '/tmp/egg'); os.makedirs(OUT, exist_ok=True)
FPS = 30; W, H = 360, 640; D = eval(os.environ.get('SHARP', '3'), {'__builtins__': {}}); FAST = os.environ.get('FAST') == '1'; GUESS = V['kind'] == 'guess'; END = 2.8; LANG = V.get('lang', 'en'); FONT = 'Rounded' if LANG == 'ja' else 'Baloo'
CHIP = open(f'{HERE}/../e2e_back.py').read().split('CHIP = """')[1].split('"""')[0]  # the game shows 3D only where a graphics chip is: here it is told that there is one
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        p = path.split('?')[0]
        return f'{HERE}/fonts/{p[7:]}' if p.startswith('/fonts/') else f'{HERE}/{p[6:]}' if p.startswith('/film/') else super().translate_path(path)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=DIST)); BASE = f'http://127.0.0.1:{srv.server_address[1]}'; threading.Thread(target=srv.serve_forever, daemon=True).start()
CSS = """.box-top,.box-count,.box-bulb,.box-back,.box-gems,.box-name.next,.box-name.back{display:none !important}
.box-names{bottom:106px !important}.box-names .box-name{transition:none !important;min-height:66px !important;padding-left:6px !important;padding-right:6px !important;font-family:Baloo !important;font-weight:800 !important;line-height:1.02 !important}
#ov .cap{top:26px !important}#ov .cap span{white-space:nowrap}#ov .cap .no{font-size:.82em}
#ov .rbar{position:absolute;left:62px;right:62px;top:118px;height:9px;border-radius:9px;background:rgba(18,23,74,.45);overflow:hidden;z-index:1}#ov .rbar i{display:block;height:100%;border-radius:9px;background:#ffd23f;transform-origin:0 50%}
#ov .last{position:absolute;inset:0;background:#8fd8ee center/cover}"""
if not GUESS: CSS += """#ov .cap{top:44px !important;font-weight:700}#ov .cap span{-webkit-text-stroke:0;filter:drop-shadow(0 2px 10px rgba(0,0,0,.8)) drop-shadow(0 0 18px rgba(120,190,255,.45));letter-spacing:0}#ov .cap span+span{color:#f6ce74}#ov .dot,#ov .ring{border-color:#f6ce74}#ov .dot{background:rgba(246,206,116,.28)}#ov .flash{background:#000}"""
if LANG == 'ja': CSS = CSS.replace('font-family:Baloo !important', 'font-family:Rounded !important') + '#ov .cap,.box-name{font-synthesis:none}#ov .rbar{top:127px}'  # Baloo has no Japanese signs
P = '__g.mode3.page.play'
# what a player would take off to look inside: the arrows in front of the window he opens, and before them those in their way
PLAN = """(n) => { const p = """ + P + """, b = p.board, mid = p.box.mid, r = Math.max(...mid.map((m) => Math.hypot(m[0], m[2]))), order = [];
  const clear = (i, seen) => { if (b.gone[i] || seen.has(i)) return false; seen.add(i); let k, c = 0; while ((k = b.blocker(i)) >= 0 && c++ < 60) if (!clear(k, seen)) return false; order.push(i); b.take(i); return true; };
  const want = mid.map((m, i) => ({ i, x: m[0], y: m[1], z: m[2] })).filter((q) => q.z > .55 * r).sort((a, c) => Math.hypot(a.x, a.y * .9) - Math.hypot(c.x, c.y * .9));
  for (const q of want) { if (order.length >= n) break; if (!b.gone[q.i]) clear(q.i, new Set()); }
  return order; }"""
ease = lambda u: u * u * (3 - 2 * u)
veil = lambda s: max(0, .85 - s * 3.2) if GUESS else 1 - ease(min(1, s / .45))  # a new scene: a flash in the meadow, up from the dark for the stones
# the names on the cards: as large as the card allows, never over its edge
FIT = """()=>{const fit=()=>{for(const b of document.querySelectorAll('.box-name:not(.next):not(.back)')){const t=b.textContent;if(b.dataset.fit===t||!b.offsetWidth)continue;b.dataset.fit=t;const one=t.replace(/\u00ad/g,'').length<13,r=document.createRange();r.selectNodeContents(b);b.style.whiteSpace=one?'nowrap':'normal';let s=one?23:20;
  for(;;){b.style.setProperty('font-size',s+'px','important');const k=b.offsetWidth/b.getBoundingClientRect().width,q=r.getBoundingClientRect();if(s<=11||q.width*k<=b.offsetWidth-14&&q.height*k<=b.offsetHeight-6)break;s-=.5}}};
  new MutationObserver(fit).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class','hidden']});window.__fit=fit}"""
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('CHANNEL') or None, args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--force-color-profile=srgb', '--hide-scrollbars'])
    c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=D, locale={'fr': 'fr-FR', 'pt': 'pt-PT', 'ja': 'ja-JP'}.get(LANG, 'en-US'), has_touch=True); pg = c.new_page(); er = []; pg.on('pageerror', lambda e: er.append(str(e))); ev = pg.evaluate
    cdp = c.new_cdp_session(pg); shot = lambda q=93: base64.b64decode(cdp.send('Page.captureScreenshot', {'format': 'jpeg', 'quality': q, 'optimizeForSpeed': True, 'clip': dict(x=0, y=0, width=W, height=H, scale=D)})['data'])
    ff = None if STILLS else subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', os.environ.get('CRF', '17'), '-pix_fmt', 'yuv420p', f'{OUT}/v-{V["id"]}.mp4'], stdin=subprocess.PIPE)
    st = dict(n=0, dot=None, pic=b''); cuts = []; t0 = time.time(); now = lambda: st['n'] / FPS; T = lambda: ev('()=>__now()')
    def frame(**f):
        """one picture of the film, then a thirtieth of a second passes"""
        want = ff and (not FAST or st['n'] % 3 == 0) or STILLS and any(abs(s - now()) < .5 / FPS for s in STILLS)
        if want:
            ev('([t,f])=>{__over(t,f);const b=document.querySelector("#ov .rbar");b.style.display=f.left==null?"none":"";if(f.left!=null)b.firstChild.style.transform=`scaleX(${f.left})`}', [now(), f]); st['pic'] = shot(93 if ff else 86)
            if STILLS: open(f'{OUT}/{V["id"]}-{now():05.2f}.jpg', 'wb').write(st['pic'])
        if ff: ff.stdin.write(st['pic'])
        ev('([d,draw])=>{const q=' + P.replace('.page.play', '.page?.play') + ';if(q)q.stage.ready=draw?undefined:()=>false;if(q&&draw)delete q.stage.ready;__step(d)}', [1000 / FPS, bool(ff and not FAST or not ff and STILLS and any(-.5 / FPS <= s - now() < .4 for s in STILLS) or FAST and st['n'] % 3 >= 1)]); st['n'] += 1
    words = lambda lines, color=None: (ev('([l,t])=>__words(l,t)', [lines, now()]), color and ev("(c)=>{const e=document.querySelector('#ov .cap').lastChild;if(e)e.style.color=c}", color))
    def quiet(ms, real=350):
        for _ in range(int(ms // 40)): ev('()=>__step(40)')
        pg.wait_for_timeout(real); ev('()=>__step(1)')
    def board(e, film=True):
        """opens this level of the journey; the film begins while the egg falls"""
        ev("([l,s,h,day])=>{__g.setSave({level:60,born:30,wins:59,pics:{1:3,2:3},settings:{sound:true,melody:true,music:true,haptics:false,lang:'" + LANG + "'}});__g.store.data.d3[s].level=l;__g.change({theme:day?'light':'dark',clock:false,style:s,view:'3d',hard:h});__g.showHome()}", [e['level'], V['style'], e.get('hard', 1), e.get('day', True)]); quiet(700, 400)
        ev("()=>{__g.unlock&&__g.unlock();document.querySelector('#a-play').click()}"); t = time.time()
        while not ev('()=>!!(__g.mode3.page&&' + P + ')'):
            ev('()=>__step(1)'); pg.wait_for_timeout(40)
            if time.time() - t > 40: open(f'{OUT}/no3d.jpg', 'wb').write(shot(80)); raise SystemExit(f'no 3D: {er[:3]} ' + str(ev('()=>[__g.mode3.page?__g.mode3.page.why:"no page",__g.ui.current,(window.__trail||[]).slice(-6)]')))
        ev('([d,y,h])=>{const p=' + P + ';p.measure=()=>{};p.sharp=d;p.space(y,h);p.resize()}', [D if film else .2, *(V.get('space') or [138, 352])])
        for _ in range(140):  # the instruments of this song
            if ev('()=>!__g.sfx.box.samples||__g.sfx.box.samples.complete!==false'): break
            pg.wait_for_timeout(150)
        ev('()=>{const s=' + P + '.stage;s.ready=()=>false}')
        while ev('()=>{const p=' + P + ';return p.intro>0.52||p.drop>' + str(e.get('from', 3.2)) + '}'): ev('()=>__step(33.3333)')
        ev('()=>{delete ' + P + '.stage.ready}')
    def shut(): ev('()=>{const q=' + P.replace('.page.play', '.page?.play') + ';if(q)delete q.stage.ready;__g.mode3.leave()}'); quiet(300, 100)
    pg.add_init_script(CHIP); pg.add_init_script('window.__soundLength=240'); pg.add_init_script(path=f'{HERE}/clock30.js'); pg.add_init_script(path=f'{HERE}/fakeaudio.js'); pg.goto(BASE + '/index.html?ads=off&debug'); quiet(1200, 900)
    pg.add_script_tag(path=f'{HERE}/overlay30.js'); ev('(f)=>__overlay(false,f)', FONT); ev('(css)=>{const s=document.createElement("style");s.textContent=css;document.head.appendChild(s);const o=document.getElementById("ov"),b=document.createElement("div");b.className="rbar";b.innerHTML="<i></i>";o.insertBefore(b,o.firstChild)}', CSS); ev(FIT); ev('(f)=>document.fonts.load(`800 20px ${f}`)', FONT)
    TURN = '([i,free])=>{const p=' + P + ',m=p.box.mid[i];if(Math.hypot(m[0],m[2])<.12)return p.yaw;const w=(a)=>Math.atan2(Math.sin(a),Math.cos(a)),d=w(Math.atan2(-m[0],m[2])-p.yaw),k=Math.abs(d)<free?0:d-Math.sign(d)*free;p.spin=0;if(k)p.turnTo=p.yaw+k;return p.yaw+k}'
    SPOT = '(i)=>{const s=' + P + '.spotOfPiece(i);return[s.x,s.y]}'
    def glide(due, where, press=True, **f):
        """the finger goes from where it is to a place (which may move while the egg turns) and is there at `due`"""
        z1 = now(); a = st['dot'] or [W * .8, H * .8]
        while now() < due - .5 / FPS:
            s = where(); u = ease(min(1, (now() + 1.4 / FPS - z1) / max(.02, due - z1))); x = [a[0] + (s[0] - a[0]) * u, a[1] + (s[1] - a[1]) * u]
            frame(dot=x + [press and (due - now()) * FPS < 1.6], **{k: (v() if callable(v) else v) for k, v in f.items()})
        st['dot'] = where()
    for k, e in enumerate(V['eggs']):
        many = len(V['eggs']); more = {}
        if GUESS:
            board(e, False)
            while not ev('()=>' + P + '.open'): ev('()=>__step(40)')
            order = ev(PLAN, e['taps']); shut()
        board(e); a = T(); z = now(); st['dot'] = None; flash = lambda: veil(now() - z) if k else 0
        if GUESS:
            words([V.get('ask', "Who's inside?"), e['label']], e['color']); gap = e.get('gap', .6); lead = 1.15; end = z + lead + gap * (len(order) - 1) + e.get('wait', 1.9)
            left = lambda: max(0, min(1, (end - now()) / (end - z - lead + .3)))
            for j, i in enumerate(order):
                ev(TURN, [i, e.get('see', .62)]); glide(z + lead + j * gap, lambda: ev(SPOT, i), flash=flash, left=left); ev('(i)=>' + P + '.tap(i)', i)
            ev('()=>{const p=' + P + ';p.turnTo=0}')
            right = "(n)=>{const b=[...document.querySelectorAll('.box-name')].find((b)=>b.textContent.replace(/\\u00ad/g,'')===n);if(!b)return null;const r=b.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2,b.textContent]}"
            wait = end - .55
            while now() < wait - .5 / FPS: frame(left=left(), flash=flash())
            to = ev(right, e['name']); assert to, 'no right name'
            glide(end, lambda: to[:2], left=left); ev("(n)=>{[...document.querySelectorAll('.box-name')].find((b)=>b.textContent===n).click()}", to[2]); st['dot'] = None; words(None)
            done = now(); name = e.get('told') or {'fr': "C'est %s !", 'pt': 'É %s!', 'ja': '正解は%s！'}.get(LANG, "It's %s!") % (e['name'] if LANG == 'ja' else e['name'][0].lower() + e['name'][1:]); told = None
            while told is None or now() < told + e.get('sing', 4.3):
                if told is None and ev('()=>' + P + '.freed'): told = now(); words([name], '#ffd23f')
                assert now() < done + 9, 'it does not come out'
                frame()
            print(e['level'], name, 'arrows', len(order), 'of', ev('()=>' + P + '.board.pieces.length'), 'film', round(now(), 1), 'work', round(time.time() - t0), 's', flush=True)
        else:
            words([V['ask'][0], e.get('label', V['ask'][1])], '#f6ce74'); total = ev('()=>' + P + '.board.left'); lead = 1.0; g0, g1 = e.get('gaps', [.42, .2]); due = z + lead; speed = e.get('turn', .55)
            NEXT = '()=>{const p=' + P + ',c=Math.cos(p.yaw),s=Math.sin(p.yaw);let b=-1,m=-9;for(const i of p.board.frees()){const q=p.box.mid[i],x=q[0]*c+q[2]*s,z=-q[0]*s+q[2]*c,v=z-.25*Math.abs(x)-.15*Math.abs(q[1]);if(v>m){m=v;b=i}}return b}'
            for j in range(total):
                i = ev(NEXT); ev(TURN, [i, .5]); glide(due, lambda: ev(SPOT, i), flash=flash); ev('([i,s])=>{const p=' + P + ';p.tap(i);if(p.turnTo===null)p.spin=s}', [i, speed]); due += g0 + (g1 - g0) * min(1, j / (total * .7))
            st['dot'] = None; done = now(); told = None
            while told is None or now() < told + e.get('sing', 4.6):
                if told is None and ev('()=>' + P + '.freed'): told = now(); words(e.get('done') or V.get('done') or None, '#f6ce74')
                assert now() < done + 9, 'the crystal does not come free'
                frame()
            print(e['level'], 'ball, arrows', total, 'film', round(now(), 1), 'work', round(time.time() - t0), 's', flush=True)
        cuts.append([a, T()]); k + 1 < many and shut()
    ev("(pic)=>{const l=document.createElement('div');l.className='last';l.style.backgroundImage=`url(/film/${pic}.jpg)`;document.getElementById('ov').insertBefore(l,document.getElementById('ov').firstChild);const s=document.createElement('style');s.textContent='#ov .cap{top:auto !important;bottom:44px}';document.head.appendChild(s);const i=new Image();i.src=`/film/${pic}.jpg`;return i.decode()}", ('riddle-end' if GUESS else 'pure-end') + ('-' + LANG if LANG in ('fr', 'pt', 'ja') else ''))
    words(None); z = now(); words(V['bye'], '#ffd23f' if GUESS else '#f6ce74')
    while now() < z + END: frame(flash=veil(now() - z))
    cuts[-1][1] = T()
    if ff: ff.stdin.close(); ff.wait()
    if (ff and not FAST) or os.environ.get('SOUND'):
        raw = np.frombuffer(base64.b64decode(ev('()=>__sound()')), np.int16).reshape(-1, 2).astype(np.float32); out = []
        for i, (a, z) in enumerate(cuts):
            s = raw[round(a * 48):round(z * 48)].copy(); r = 960; s[:r] *= np.linspace(0, 1, r)[:, None]; r = 4800 if i + 1 < len(cuts) else 24000; s[-r:] *= np.linspace(1, 0, r)[:, None]; out.append(s)
        s = np.concatenate(out); w = wave.open(f'{OUT}/a-{V["id"]}.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(np.clip(s, -32767, 32767).astype(np.int16).tobytes()); w.close()
        if ff: subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{OUT}/v-{V["id"]}.mp4', '-i', f'{OUT}/a-{V["id"]}.wav', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', f'{OUT}/egg-{V["id"]}.mp4'], check=True)
    print(V['id'], 'pictures', st['n'], round(st['n'] / FPS, 1), 's film,', round(time.time() - t0), 's work', er[:3]); b.close()
