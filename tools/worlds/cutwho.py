"""python3 cutwho.py NAME=PICTURE ... : cuts the painted figures of the worlds (square, on white) out -> cut/who-NAME.png (RGBA, still the whole square, so it falls back on its place in the world)"""
import cv2, numpy as np, sys
from PIL import Image
OPT={}   # name: (threshold of the edges, radius that closes gaps, keep the largest N parts)
def cut(im,g0=2.2,r=4,parts=1):
    h,w=im.shape[:2]; f=cv2.GaussianBlur(im.astype(np.float32),(0,0),1.2); gx=cv2.Sobel(f,cv2.CV_32F,1,0,ksize=3)/8; gy=cv2.Sobel(f,cv2.CV_32F,0,1,ksize=3)/8; g=np.sqrt(gx**2+gy**2).max(2)
    border=np.concatenate([im[:6].reshape(-1,3),im[-6:].reshape(-1,3),im[:,:6].reshape(-1,3),im[:,-6:].reshape(-1,3)]); base=np.median(border,0); far=np.abs(im.astype(int)-base.astype(int)).max(2)
    wall=((g>g0)|(far>34)).astype(np.uint8); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); wall=cv2.dilate(wall,k); free=np.pad(1-wall,1,constant_values=1).astype(np.uint8); m=np.zeros((h+4,w+4),np.uint8); cv2.floodFill(free,m,(0,0),2); bg=(free==2)[1:-1,1:-1]
    fg=cv2.erode((~bg).astype(np.uint8),k,borderValue=1); fg=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); c,lab,st,_=cv2.connectedComponentsWithStats(fg,8); order=1+np.argsort(-st[1:,4]); fg=np.isin(lab,order[:parts]).astype(np.uint8)
    a=cv2.GaussianBlur(cv2.erode(fg,np.ones((3,3),np.uint8),borderValue=1).astype(np.float32),(0,0),1.1); a=np.clip((a-.15)/.7,0,1)
    # white of the paper that shines through at the rim goes: the colour of the rim comes from inside
    solid=(a>.98).astype(np.uint8); core=cv2.erode(solid,np.ones((5,5),np.uint8)); v=im.astype(np.float32); w0=cv2.GaussianBlur(core.astype(np.float32),(0,0),3)[...,None]; near=cv2.GaussianBlur(v*core[...,None],(0,0),3)/np.maximum(w0,1e-3); rim=((core==0)&(w0[...,0]>.02))[...,None]; light=(v.min(2)>near.min(2)+18)[...,None]
    v=np.where(rim&light,near*.75+v*.25,v); return np.dstack([v.clip(0,255).astype(np.uint8),(a*255).astype(np.uint8)])
if __name__=='__main__':
    T=[]
    for s in sys.argv[1:]:
        n,p=s.split('='); q=cut(np.array(Image.open(p).convert('RGB')),*OPT.get(n,())); Image.fromarray(q,'RGBA').save(f'cut/who-{n}.png'); T.append((n,Image.fromarray(q,'RGBA').resize((380,380),Image.LANCZOS))); print(n,round(float((q[...,3]>127).mean()),3))
    o=Image.new('RGB',(4*384,384*((len(T)+3)//4)),(40,90,110)); [o.paste(t,(i%4*384,i//4*384),t) for i,(n,t) in enumerate(T)]; o.save('/tmp/w/cutwho.jpg',quality=90)
