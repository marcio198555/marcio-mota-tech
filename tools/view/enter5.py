"""The way to the littlest ones with real touches: bubble on the home page, a board, the lock, the way back of the phone, opening again."""
import sys, os, json; sys.argv=['x']; sys.path.insert(0,'/home/claude/v5'); os.environ['DSF']='1.5'
src=open('/home/claude/v5/gallery.py').read().split("if __name__ == '__main__'")[0]; ns={'__name__':'g'}; exec(compile(src,'g','exec'),ns); G=ns['G']
g=G('en', w=390, h=844, save={'level':24}); p=g.p; ev=g.ev; P=[]
def shot(n): f=f'/tmp/en-{n}.png'; p.screenshot(path=f); P.append(f)
ev("__g.showHome()"); p.wait_for_timeout(1200); shot('home')
p.click('#a-little'); p.wait_for_timeout(250); shot('wait'); p.wait_for_function("() => __g.isle.game && __g.isle.game.game", timeout=60000); p.wait_for_timeout(2500); shot('in')
print('on', ev("() => [__g.store.data.isle.little.on, __g.isle.straight, !!document.querySelector('.is-page.straight')]"))
ev("() => __g.back()"); p.wait_for_timeout(400); shot('back'); print('after back', ev("() => [!!__g.isle.game, document.querySelector('.ip-lock').className]"))
b=p.query_selector('.ip-lock').bounding_box(); p.mouse.move(b['x']+20,b['y']+20); p.mouse.down(); p.wait_for_timeout(1500); shot('hold')
for _ in range(60):
    if ev("() => !__g.isle.active"): break
    p.wait_for_timeout(150)
p.mouse.up(); p.wait_for_timeout(900); shot('out'); print('after the lock', ev("() => [__g.isle.active, __g.store.data.isle.little.on, __g.ui.current, __g.isle.straight]"))
print('errors', g.errs[:4]); g.br.close(); g.pw.stop()
from PIL import Image
I=[Image.open(f).convert('RGB') for f in P]; H=844; Z=Image.new('RGB',(sum(round(i.width/1.5)+8 for i in I),H),'#888'); x=0
for i in I: j=i.resize((round(i.width/1.5),round(i.height/1.5)),Image.LANCZOS); Z.paste(j,(x,0)); x+=j.width+8
Z.save('/tmp/enter5.png'); print(Z.size)
