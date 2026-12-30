# every heading letter on every page of the site must be in that page's heading font
import threading, http.server, functools, re, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from playwright.sync_api import sync_playwright
D=str(Path(__file__).resolve().parent.parent/'site-dist')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=D)); B=f'http://127.0.0.1:{srv.server_address[1]}'; threading.Thread(target=srv.serve_forever,daemon=True).start()
pages=sorted('/'+str(p.relative_to(D).parent)+'/' for p in Path(D).rglob('index.html') if '/card/' not in str(p) and '/play/' not in str(p)); pages=[p.replace('/./','/') for p in pages]
cm={}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-sandbox']); pg=b.new_page(viewport={'width':390,'height':844}); pg.route('**/*.{mp4,webp,jpg,png}',lambda r:r.abort()); bad=0
    for u in pages:
        pg.goto(B+u,wait_until='domcontentloaded')
        r=pg.evaluate("""()=>{const s=new Set();const w=document.createTreeWalker(document.body,4);let n;while(n=w.nextNode()){const e=n.parentElement;if(!e||['SCRIPT','STYLE'].includes(e.tagName))continue;if(getComputedStyle(e).fontFamily.startsWith('Head'))for(const c of n.textContent)s.add(c)}return[[...s].join(''),(document.documentElement.innerHTML.match(/fonts\\/h-[a-z-]+\\.woff2/)||[''])[0]]}""")
        if not r[1]: print(u,'no heading font'); continue
        if r[1] not in cm: cm[r[1]]=set(TTFont(f'{D}/{r[1]}').getBestCmap())
        lost=[c for c in r[0] if ord(c) not in cm[r[1]] and c not in '\n\t\u200b\u00a0\u202f\u2060 ']
        if lost: bad+=1; print(u,r[1],'missing:',''.join(sorted(lost)))
    b.close()
print(len(pages),'pages,',bad,'with missing letters')
