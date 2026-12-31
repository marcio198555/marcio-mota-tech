"""The island itself: python3 isle5.py [w=412 h=892] [lens=0|1] → /tmp/isle5.png (home by day, by night, one toy, seen from the other side)"""
import sys, json, os; A=dict(a.split('=') for a in sys.argv[1:]); sys.argv=['x']; sys.path.insert(0,'/home/claude/v5'); os.environ.setdefault('DSF','1.5')
src=open('/home/claude/v5/gallery.py').read().split("if __name__ == '__main__'")[0]; ns={'__name__':'g'}; exec(compile(src,'g','exec'),ns); G=ns['G']
from PIL import Image
HERE=list(json.load(open('/home/claude/wt/v5/game/assets/toys/toys.json')))
g=G('isle5', w=int(A.get('w',412)), h=int(A.get('h',892)), lang='fr-CH', save={'level':60,'pics':{str(i):3 for i in range(1,30)},'isle':{'told':3,'here':HERE}}); ev=g.ev; p=g.p; P=[]
ev('() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; }'); ev("__g.openScreen('isle')"); p.wait_for_function("() => __g.isle.life && document.querySelector('.is-page.on')", timeout=90000)
ev("""() => { const I=__g.isle; I.hour='day'; I.dark=0; I.show.stop(); window.ff=(secs,dt=1/30)=>{const s=I.show.stage,d=s.draw;s.draw=()=>{};for(let i=0;i<Math.round(secs/dt);i++)I.show.step(dt);s.draw=d;I.show.stop();}; window.snap=()=>{I.show.step(.0001);I.show.stop();}; }""")
def shot(n):
    ev('snap()'); p.wait_for_timeout(120); f=f'/tmp/isle5-{n}.png'; p.screenshot(path=f); P.append(f); print(n, ev("() => { const I=__g.isle, s=I.show.stage; return {tri:Math.round((s.land3.stats.triangles||0)/1000), far:+I.cam.far.toFixed(1), pitch:+(I.cam.pitch||0).toFixed(2), sharp:I.show.sharp}; }"))
parts=A.get('parts','home,turn,star,night').split(',')
if 'home' in parts: ev('ff(5)'); shot('home')
if 'turn' in parts: ev("() => { const o=__g.isle.orbit||__g.isle.look; }"); ev("() => { const I=__g.isle; const c=I.cam; }"); 
if 'star' in parts: ev("() => { __g.isle.visit('teddy'); ff(2.5); }"); shot('star'); ev("() => { __g.isle.release && __g.isle.release(); ff(3); }")
if 'night' in parts: ev("() => { __g.isle.hour='night'; __g.isle.dark=1; ff(2); }"); shot('night'); ev("() => { __g.isle.visit('fox'); ff(2.5); }"); shot('nightstar')
print(g.errs[:3]); g.br.close(); g.pw.stop()
I=[Image.open(f).convert('RGB') for f in P]; h=900; I=[i.resize((round(i.width*h/i.height),h),Image.LANCZOS) for i in I]; Z=Image.new('RGB',(sum(i.width+6 for i in I),h),'#888'); x=0
for i in I: Z.paste(i,(x,0)); x+=i.width+6
Z.save('/tmp/isle5.png'); print(Z.size)
