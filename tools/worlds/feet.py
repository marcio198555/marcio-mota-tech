"""takes the white floor (neutral, bright, reachable from the rim) out of the cut-outs"""
import cv2, numpy as np
from PIL import Image, ImageDraw
POLY={'unicorn':[[(470,690),(560,640),(560,690),(515,760),(520,800),(560,815),(600,830),(620,890),(420,925),(300,925),(470,890)]],'catface':[[(560,815),(640,815),(640,929),(500,929),(540,895)],[(250,905),(330,929),(100,929),(140,915)]],'dogface':[[(640,870),(760,870),(760,959),(560,959),(620,925)],[(200,940),(360,925),(360,959),(200,959)]]}
for n in ['fox','teddy','owl','penguin','koala','frog','turtle','panda','crab','unicorn','catface','dogface','lion','bee','ladybug','rabbit','whale','dolphin']:
    c=np.array(Image.open(f'cut/{n}.png')); rgb=c[...,:3].astype(int); a=c[...,3]; h,w=a.shape
    neutral=(rgb.max(2)-rgb.min(2)<20)&(rgb.min(2)>120)&(a>0)
    yy=np.arange(h)[:,None]
    lim={'fox':.55,'crab':.72,'turtle':.70,'owl':.85,'whale':.9,'panda':.91}.get(n,.86)
    if n in ('unicorn','catface','dogface','rabbit','lion','dolphin'):
        kill=np.zeros((h,w),bool)
        if n in POLY:
            m=Image.new('L',(w,h),0); d=ImageDraw.Draw(m)
            for p in POLY[n]: d.polygon(p,fill=255)
            kill=(np.array(m)>0)&(rgb.max(2)-rgb.min(2)<26)&(rgb.min(2)>110)
    else:
        z=(neutral&(yy>h*lim)).astype(np.uint8)
        out=((a==0)|(z>0)).astype(np.uint8); p=np.pad(out,1,constant_values=1); m=np.zeros((h+4,w+4),np.uint8); cv2.floodFill(p,m,(0,0),2); kill=(p[1:-1,1:-1]==2)&(z>0)
        if n in ('turtle','crab','teddy','fox','owl','frog'): kill=z>0   # also between the legs
    k=cv2.dilate(kill.astype(np.uint8),np.ones((3,3),np.uint8))>0
    a2=a.copy(); a2[k]=0; a2=cv2.GaussianBlur(a2,(0,0),.8); a2=np.minimum(a2,a)
    # crumbs away
    kk,lab,st,_=cv2.connectedComponentsWithStats((a2>60).astype(np.uint8),8); big=1+np.argmax(st[1:,4]); a2[(lab!=big)&(lab>0)]=0; a2[cv2.dilate((lab==big).astype(np.uint8),np.ones((5,5),np.uint8))==0]=0
    c[...,3]=a2; Image.fromarray(c,'RGBA').save(f'cut/{n}.png')
names=['fox','teddy','owl','penguin','koala','frog','turtle','panda','crab','unicorn','catface','dogface']
T=380; o=Image.new('RGB',(4*T,3*T),(200,60,200))
for i,n in enumerate(names):
    c=Image.open(f'cut/{n}.png'); c.thumbnail((T-10,T-10),Image.LANCZOS); o.paste(c,(i%4*T+5,i//4*T+5),c)
o.save('/tmp/w/feet2.jpg',quality=90)
