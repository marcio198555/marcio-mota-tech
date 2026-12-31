"""python3 cut.py [names] : cuts the film characters out of their white background -> cut/NAME.png (RGBA, cropped). Edges are a wall (closed over small gaps), the background is what the border can reach."""
import cv2, numpy as np, glob, os, sys
from PIL import Image
OPT={'rabbit':(1.6,6),'unicorn':(1.5,6),'dogface':(1.8,6),'panda':(1.8,6),'fox':(1.8,5)}
names=sys.argv[1:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob('/home/claude/art3d/in/*.png')) if 'shot' not in f and 'forest' not in f]
sheet=[]
for n in names:
    im=np.array(Image.open(f'/home/claude/art3d/in/{n}.png').convert('RGB')); h,w=im.shape[:2]
    g0,r=OPT.get(n,(2.4,4))
    f=cv2.GaussianBlur(im.astype(np.float32),(0,0),1.3)
    gx=cv2.Sobel(f,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(f,cv2.CV_32F,0,1,ksize=3)/8
    g=np.sqrt(gx**2+gy**2).max(2)
    dark=(im.min(2)<150)|((im.max(2).astype(int)-im.min(2))>45)
    wall=((g>g0)|dark).astype(np.uint8)
    k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
    wall=cv2.dilate(wall,k)
    free=np.pad(1-wall,1,constant_values=1).astype(np.uint8)
    m=np.zeros((h+4,w+4),np.uint8); cv2.floodFill(free,m,(0,0),2); bg=(free==2)[1:-1,1:-1]
    fg=cv2.erode((~bg).astype(np.uint8),k)
    fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    c,lab,st,_=cv2.connectedComponentsWithStats(fg,8); big=1+np.argmax(st[1:,4]); fg=(lab==big).astype(np.uint8)
    # contact shadow at the feet: neutral, bright, without colour -> away, when it reaches the rim
    a=cv2.GaussianBlur(cv2.erode(fg,np.ones((3,3),np.uint8)).astype(np.float32),(0,0),1.2); a=np.clip((a-.15)/.7,0,1)
    ys,xs=np.where(a>.02); y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    out=np.dstack([im,(a*255).astype(np.uint8)])[y0:y1,x0:x1]
    Image.fromarray(out,'RGBA').save(f'/home/claude/team/worlds/cut/{n}.png'); sheet.append((n,out.shape)); print(n,out.shape,round(float(a.mean()),3))
names=[os.path.basename(f)[:-4] for f in sorted(glob.glob('/home/claude/team/worlds/cut/*.png')) if '_' not in f]
W=6; T=300; rows=(len(names)+W-1)//W
o=Image.new('RGB',(W*T,rows*T),(40,90,110))
for i,n in enumerate(names):
    c=Image.open(f'/home/claude/team/worlds/cut/{n}.png'); c.thumbnail((T-10,T-10),Image.LANCZOS); o.paste(c,(i%W*T+5,i//W*T+5),c)
o.save('/home/claude/team/worlds/cut/_sheet.jpg',quality=90)
