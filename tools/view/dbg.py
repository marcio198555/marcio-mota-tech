import sys, io, http.server, threading, functools; from playwright.sync_api import sync_playwright; from PIL import Image
D='/tmp/distM'
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=D)); threading.Thread(target=srv.serve_forever, daemon=True).start(); I=[]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_context(viewport=dict(width=420, height=560), device_scale_factor=2).new_page()
    p.on('console', lambda m: print(m.text[:300]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?toys=fox')
    p.wait_for_function("!!(window.__toys && __toys.show && __toys.show.toys.length)", timeout=60000); p.wait_for_timeout(1500)
    print(p.evaluate("""() => { const s=__toys.show, d=s.toys[0].mesh.data, u8=new Uint8Array(d.vertices), i16=new Int16Array(d.vertices), u16=new Uint16Array(d.vertices), S=60, out={}; const n=d.info.v; const seen={};
      for (let i=0;i<n;i++){ const part=u8[i*S+6]; if ((part>>5)===6){ const b=part&31; (seen[b] ||= []).push(i); } }
      const res={}; for (const b in seen){ const L=seen[b]; res[b]={n:L.length, rows:[...new Set(L.map(i=>u8[i*S+19]&31))], uv:[0,1].map(k=>[Math.min(...L.map(i=>d.skin.at[i*4+k])),Math.max(...L.map(i=>d.skin.at[i*4+k]))]), z:[...new Set(L.map(i=>d.skin.at[i*4+2]))], fur:[...new Set(L.map(i=>d.skin.at[i*4+3]))], paint:[0,1,2,3].map(k=>[...new Set(L.map(i=>u8[i*S+12+k]))]), tri: 0}; }
      const set={}; for (const b in seen) set[b]=new Set(seen[b]); for (let t=0;t<d.indices.length;t+=3) for (const b in set) { const k=[0,1,2].filter(j=>set[b].has(d.indices[t+j])).length; if (k) { res[b].tri++; if (k<3) res[b].mixed=(res[b].mixed||0)+1; } }
      return JSON.stringify([d.info.v, S, res]); }"""))
    for m in range(0,8):
        p.evaluate(f"() => {{ __toys.show.stage.debug = [{m},0,0,0]; }}"); p.wait_for_timeout(900); i=Image.open(io.BytesIO(p.screenshot())).convert('RGB'); w,h=i.size; I.append(i.crop((int(w*.3),int(h*.3),int(w*.7),int(h*.55))))
    b.close()
S=Image.new('RGB',(I[0].width*4,I[0].height*2))
for k,i in enumerate(I): S.paste(i,(k%4*i.width,k//4*i.height))
S.save('/tmp/dbg.jpg'); print(S.size)
