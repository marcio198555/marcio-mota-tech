import sys, os; A=sys.argv[1:]; sys.argv=['x']; sys.path.insert(0,'/home/claude/v5'); os.environ['DSF']='1.5'
src=open('/home/claude/v5/gallery.py').read().split("if __name__ == '__main__'")[0]; ns={'__name__':'g'}; exec(compile(src,'g','exec'),ns); G=ns['G']
from PIL import Image
P=[]
for w,h,theme,lang in ((390,844,'dark','fr-CH'),(390,844,'light','en'),(320,568,'dark','fr-CH'),(844,390,'dark','fr-CH')):
    g=G('ch', w=w, h=h, theme=theme, lang=lang, save={'level':2,'isle':{'told':3,'here':['fox','rabbit','teddy']}})
    g.ev("() => { __g.askStyle(() => {}); }"); g.p.wait_for_timeout(900); f=f'/tmp/ch-{w}-{theme}.png'; g.p.screenshot(path=f); P.append(f); print(w,h, g.ev("() => { const p=document.querySelector('.mode-page'); return [p.className, p.scrollHeight, p.clientHeight]; }"), g.errs[:3])
    if w==390 and theme=='dark':
        g.ev("() => { document.querySelector('.mode-page')?.remove(); __g.showHome(); __g.openScreen('isle'); }"); g.p.wait_for_function("() => __g.isle.life && document.querySelector('.is-page.on')", timeout=90000); g.p.click('[data-do=play]'); g.p.wait_for_timeout(900); f='/tmp/ch-sheet.png'; g.p.screenshot(path=f); P.append(f)
    g.br.close(); g.pw.stop()
I=[Image.open(f).convert('RGB') for f in P]; H=844; Z=Image.new('RGB',(sum(round(i.width/1.5)+8 for i in I),H),'#888'); x=0
for i in I: j=i.resize((round(i.width/1.5),round(i.height/1.5)),Image.LANCZOS); Z.paste(j,(x,0)); x+=j.width+8
Z.save('/tmp/choose5.png'); print(Z.size)
