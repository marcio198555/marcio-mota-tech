"""python3 mends.py OUT.jpg NAME ... : before and after of the repaired places (reads the boxes from paint/todo-all.txt or todo.txt)"""
import sys, re, os
from PIL import Image, ImageDraw
A='/home/claude/team/worlds/'; T=''.join(open(A+'paint/'+f).read() for f in ('todo-all.txt','todo.txt') if os.path.exists(A+'paint/'+f)); S=[]
for n in sys.argv[2:]:
    m=[l for l in T.split('\n') if l.startswith(n+' ')][-1]; base=re.search(r'mend (\S+)',m)[1]; b=Image.open(f'{A}out/{base}/{base}.webp').convert('RGB'); a=Image.open(f'{A}out/{n}/{n}.webp').convert('RGB'); W,H=a.size
    for q in re.findall(r'"([\d.]+) ([\d.]+) ([\d.]+)\|',m):
        x,y,s=(float(v) for v in q); s=round(s*W); x=round(max(0,min(W-s,x*W-s/2))); y=round(max(0,min(H-s,y*H-s/2))); S.append((n,b.crop((x,y,x+s,y+s)),a.crop((x,y,x+s,y+s))))
t=316; c=3; o=Image.new('RGB',(c*(2*t+10),((len(S)+c-1)//c)*(t+4)),'white'); d=ImageDraw.Draw(o)
for i,(n,p,q) in enumerate(S): X,Y=i%c*(2*t+10),i//c*(t+4); o.paste(p.resize((t,t),Image.LANCZOS),(X,Y)); o.paste(q.resize((t,t),Image.LANCZOS),(X+t+2,Y)); d.rectangle((X,Y,X+70,Y+12),fill='black'); d.text((X+3,Y+1),n,fill='white')
o.save(sys.argv[1],quality=88); print(len(S))
