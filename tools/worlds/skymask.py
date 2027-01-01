"""python3 skymask.py [WORLD ...] : where the painter leaves the calm sky of the sketch as it is (the board lies there; without it he invents a second land in the empty middle) -> paint/ref/WORLD-sky.png, white = paint, black = keep.
BAND: upper and lower end of the kept sky (parts of the height). Everything within GAP pixels of a thing in the sketch stays free."""
import sys, numpy as np, cv2
from PIL import Image
R='/home/claude/team/worlds/paint/ref/'
BAND={'meadow':(.20,.57),'lagoon':(.215,.72),'autumn':(.22,.62),'ocean':(.20,.74),'space':(.20,.70),'blossom':(.27,.58),'daily':(.17,.68),'desert':(.215,.53),'glacier':(.27,.535),'neon':(.17,.55),'newyear':(.28,.58),'peaks':(.17,.62),'picture':(.18,.67),'rainbow':(.18,.54),'rush':(.20,.64),'storm':(.21,.37),'volcano':(.12,.47),'zen':(.10,.52),'candy':(.20,.60)}
GAP=62
def sky(w):
    y0,y1=BAND[w]; m=np.array(Image.open(R+w+'-k.jpg').convert('RGB')); b=cv2.cvtColor(cv2.resize(m,(540,1080),interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR); g=cv2.GaussianBlur(b,(0,0),1.5).astype(np.float32)
    e=np.zeros((1080,540),np.float32)
    for c in range(3): e=np.maximum(e,np.hypot(cv2.Sobel(g[...,c],cv2.CV_32F,1,0,ksize=3),cv2.Sobel(g[...,c],cv2.CV_32F,0,1,ksize=3))/8)
    thing=(e>1.7).astype(np.uint8); n,l,st,_=cv2.connectedComponentsWithStats(thing); small=np.isin(l,[i for i in range(1,n) if st[i,4]<60]); thing[small]=0
    near=cv2.dilate(thing,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(GAP+1,GAP+1))); free=(1-near).astype(np.uint8); free[:int(y0*1080)]=0; free[int(y1*1080):]=0
    n,l,st,_=cv2.connectedComponentsWithStats(free); k=1+np.argmax(st[1:,4]) if n>1 else 0; keep=(l==k).astype(np.float32) if k else np.zeros_like(e)
    keep=cv2.GaussianBlur(cv2.morphologyEx(keep,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41))),(0,0),9); keep=np.clip((keep-.12)/.76,0,1); Image.fromarray(((1-keep)*255).astype(np.uint8)).save(R+w+'-sky.png'); return keep,m
if __name__=='__main__':
    T=[]
    for w in sys.argv[1:] or BAND:
        k,m=sky(w); s=cv2.resize(m,(216,432),interpolation=cv2.INTER_AREA).astype(np.float32); q=cv2.resize(k,(216,432),interpolation=cv2.INTER_AREA)[...,None]; T.append((s*(1-q*.6)+np.array([255,40,40])*q*.6).astype(np.uint8)); print(w,round(float(k.mean()),2),end=' ')
    o=Image.new('RGB',(220*10,436*((len(T)+9)//10)),'white'); [o.paste(Image.fromarray(t),(i%10*220,i//10*436)) for i,t in enumerate(T)]; o.save('/tmp/w/sky.jpg',quality=88)
