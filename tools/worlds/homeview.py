"""python3 homeview.py OUT.jpg WORLD [theme=dark] [w=412 h=860 dsf=2] [times=1.5,3,4.5] [level=N] [crop=1] : the home screen in one world, several moments; DIST5 = folder of the built game"""
import sys, json, threading, http.server, socketserver, io, os, re
from playwright.sync_api import sync_playwright
from PIL import Image
D=os.environ.get('DIST5','/home/claude/wt/t-worlds/game/dist'); K=dict(a.split('=',1) for a in sys.argv[3:]); w,h=int(K.get('w',412)),int(K.get('h',860)); dsf=float(K.get('dsf',2))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=D,**k)
    def log_message(s,*a): pass
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),H); port=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
ids=re.findall(r"\{ id: '(\w+)', emoji",open('/home/claude/wt/t-worlds/game/src/worlds.ts').read()); lvl=int(K.get('level',ids.index(sys.argv[2])*20+4 if sys.argv[2] in ids else 4))
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); c=b.new_context(viewport=dict(width=w,height=h),device_scale_factor=dsf,locale='fr',has_touch=True,is_mobile=True); p=c.new_page(); E=[]
    p.on('console',lambda m: E.append(m.text[:300]) if m.type in('error','warning') else None); p.on('pageerror',lambda e: E.append(str(e)[:300]))
    save=dict(v=1,level=lvl,wins=lvl-1,born=lvl,seen=dict(lock=True,fog=True,bomb=True,peek=True,zoom=True,blocked=True),settings=dict(style='family',view='2d',hard=1,theme=K.get('theme','dark')))
    p.add_init_script("if (!localStorage['fletch.save.v1']) localStorage['fletch.save.v1'] = "+json.dumps(json.dumps(save))); p.goto(f'http://127.0.0.1:{port}/index.html?debug&ads=off&nolite'); p.wait_for_function('() => window.__g'); I=[]; t=0
    if K.get('hide'): p.add_style_tag(content='#scr-home *{visibility:hidden!important}')
    for s in [float(v) for v in K.get('times','2,4,6').split(',')]: p.wait_for_timeout((s-t)*1000); t=s; I.append(Image.open(io.BytesIO(p.screenshot())).convert('RGB'))
    print(E[:6],p.evaluate("()=>{const k=document.querySelector('.bd-deep');return k?k.className+' '+k.width:'none'}")); W,Hh=I[0].size; S=Image.new('RGB',(len(I)*(W+6),Hh),'#777'); [S.paste(q,(k*(W+6),0)) for k,q in enumerate(I)]; m=int(K.get('max',2400))
    if S.width>m: S=S.resize((m,round(S.height*m/S.width)),Image.LANCZOS)
    S.save(sys.argv[1],quality=90)
