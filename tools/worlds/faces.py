"""python3 faces.py [WORLD=x,y,f ...] : the portraits of the worlds (table FACE in game/src/scenery.ts; x, y = middle of the face in the ground picture t/, f = shown part of its width). Sets new numbers, then shows all portraits: /tmp/w/faces.jpg"""
import re, sys, numpy as np
from PIL import Image, ImageDraw
S='/home/claude/wt/t-worlds/game/src/scenery.ts'; T='/home/claude/wt/t-worlds/game/assets/worlds/t'
s=open(S).read()
for a in sys.argv[1:]:
    w,v=a.split('='); x,y,f=v.split(','); s,n=re.subn(rf"(  {w}: )\[[^\]]*\]",rf"\g<1>[{x}, {y}, {f}]",s,count=1); assert n,w
if len(sys.argv)>1: open(S,'w').write(s)
i=s.index('const FACE'); F={m[0]:tuple(float(v) for v in m[1].split(',')) for m in re.findall(r"  (\w+): \[([^\]]*)\]",s[i:s.index('};',i)])}
def portrait(w,day,n=130):
    x,y,f=F[w]; im=Image.open(f'{T}/{w}{"-day" if day else ""}.webp').convert('RGB'); W,H=im.size; z=1/f; bw=n*z; bh=bw*H/W; im=im.resize((round(bw),round(bh)),Image.LANCZOS)
    px=(0.5-x*z)/(1-z); py=(0.5-(y*z)/2)/(1-z/2) if z!=2 else .5; px,py=max(0,min(1,px)),max(0,min(1,py)); ox,oy=(n-bw)*px,(n-bh)*py; o=Image.new('RGB',(n,n)); o.paste(im,(round(ox),round(oy))); return o
if __name__=='__main__':
    o=Image.new('RGB',(9*134,(len(F)+8)//9*(268+16)),'white'); d=ImageDraw.Draw(o)
    for k,w in enumerate(F): x,y=k%9*134,k//9*284; o.paste(portrait(w,False),(x,y+14)); o.paste(portrait(w,True),(x,y+146)); d.text((x+2,y),w,fill='black')
    o.save('/tmp/w/faces.jpg',quality=88); print(F)
