"""finish.py : from a painted picture (and its enlarged version) to what the game needs.
clean(img): takes the fine grid of the picture model out of skies and other smooth places (they become truly smooth, with a trace of film grain against steps);
tone(img, old, day): keeps the middle, where the board lies, as dark (night) or as light (day) as the old picture had it."""
import numpy as np, cv2
def lum(a): return a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
def smooth_mask(a, k=1.0, fine=1.0):
    """1 where the picture is a soft gradient (sky, walls, water far away), 0 where there is detail. k = scale of the picture against 1024 wide"""
    g=lum(a).astype(np.float32); hp=g-cv2.GaussianBlur(g,(0,0),3.2*k)
    e=np.sqrt(cv2.GaussianBlur(hp*hp,(0,0),5*k)); 
    lo=np.abs(cv2.GaussianBlur(g,(0,0),3*k)-cv2.GaussianBlur(g,(0,0),11*k))
    m=np.clip((2.3*fine-e)/(1.1*fine),0,1)*np.clip((2.6-lo)/1.3,0,1)
    m=cv2.erode(m,np.ones((int(5*k)|1,int(5*k)|1),np.uint8)); b=(m>.5).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(b,8); keep=np.zeros(n,np.float32); 
    for i in range(1,n): keep[i]=1.0 if st[i,4]>a.shape[0]*a.shape[1]*.0016 else 0
    m*=cv2.dilate(keep[lab],np.ones((3,3),np.uint8)); return cv2.GaussianBlur(m,(0,0),2.2*k)
def clean(a, k=1.0, grain=.55, mask=None, seed=1):
    a=a.astype(np.float32); m=smooth_mask(a,k) if mask is None else mask; w=m[...,None]
    # a blur that only knows the smooth places, so that no colour of a neighbour runs in
    def soft(s): return cv2.GaussianBlur(a*w,(0,0),s)/np.maximum(cv2.GaussianBlur(m,(0,0),s),1e-3)[...,None]
    s=soft(9*k); r=np.random.default_rng(seed); n=cv2.GaussianBlur(r.normal(0,1,m.shape).astype(np.float32),(0,0),.6*max(1,k*.8)); n*=grain/n.std()
    return a*(1-w)+(s+n[...,None])*w, m
def tone(a, old, day, k=1.0):
    """gentle: only when the middle (15 to 82 % of the height) went away from the old picture by more than a little"""
    h,w=a.shape[:2]; o=cv2.resize(old,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)
    box=(slice(int(h*.17),int(h*.80)),slice(int(w*.06),int(w*.94))); la=float(np.median(lum(a)[box])); lo=float(np.median(lum(o)[box]))
    lim=6; want=max(la,min(lo-12,la+22)) if day else min(la,lo+lim)
    if abs(want-la)<1: return a,la,lo,la
    g=np.log(max(want,4)/255)/np.log(max(la,4)/255); y=np.linspace(0,1,h,dtype=np.float32)[:,None]; v=np.clip((y-.02)/.16,0,1)*np.clip((.90-y)/.12,0,1); v=(v*v*(3-2*v))[...,None]
    b=255*np.power(np.clip(a,0,255)/255,g); return a*(1-v)+b*v,la,lo,want
if __name__=='__main__':
    import sys; from PIL import Image
    a=np.array(Image.open(sys.argv[1]).convert('RGB')); k=a.shape[1]/1024; b,m=clean(a,k); Image.fromarray(b.clip(0,255).astype(np.uint8)).save(sys.argv[2]); Image.fromarray((m*255).astype(np.uint8)).save(sys.argv[2].replace('.png','-m.png')); print(m.mean())
def grade(a, ref, chroma=.75, light=.45, soft=34, k=1.0, vivid=1.06):
    """the large soft colour areas of the old world on the new painting (both have the same composition): chroma and light of the low frequencies are led towards the reference"""
    h,w=a.shape[:2]; lab=lambda x: cv2.cvtColor((np.clip(x,0,255)/255).astype(np.float32),cv2.COLOR_RGB2LAB)
    A=lab(a.astype(np.float32)); R=lab(cv2.resize(ref,(w,h),interpolation=cv2.INTER_AREA).astype(np.float32)); s=soft*k; q=4
    lp=lambda x: cv2.resize(cv2.GaussianBlur(cv2.resize(x,(w//q,h//q),interpolation=cv2.INTER_AREA),(0,0),s/q),(w,h),interpolation=cv2.INTER_CUBIC)
    la,lr=lp(A),lp(R); d=lr-la; A[...,0]+=light*d[...,0]; A[...,1:]+=chroma*d[...,1:]; A[...,1:]*=vivid
    return cv2.cvtColor(A,cv2.COLOR_LAB2RGB).clip(0,1)*255
STARS={'forest':34,'meadow':46,'lagoon':46,'autumn':34,'ocean':44,'space':90,'aurora':50,'blossom':40,'daily':44,'desert':40,'glacier':50,'neon':22,'newyear':26,'peaks':56,'rainbow':44,'volcano':36,'zen':48,'candy':30,'rush':22}
def stars(a, m, world, low=.60):
    """fine stars in the smooth part of a night sky (a: float RGB of any size, m: smooth_mask of the same size): small, few, thinner towards the horizon, none in the light of the moon"""
    n=STARS.get(world,0); h,w=a.shape[:2]; k=w/1080
    if not n: return a,[]
    import zlib; r=np.random.default_rng(zlib.crc32(world.encode())); g=cv2.GaussianBlur(lum(a.astype(np.float32)),(0,0),6*k); P=[]; tries=0
    while len(P)<n and tries<9000:
        tries+=1; x,y=r.uniform(.01,.99),r.uniform(.012,low)
        if r.random()<(y/low)**1.6: continue
        X,Y=int(x*w),int(y*h)
        if m[Y,X]<.97 or g[Y,X]>118 or any((x-p[0])**2+((y-p[1])*2)**2<.055**2 for p in P): continue
        P.append((x,y,r.random()**2.6,r.random()))
    out=a.astype(np.float32).copy()
    for x,y,b,c in P:
        s=(.55+1.25*b)*k; R=int(max(4,9*s))+2; X,Y=x*w,y*h; x0,y0=int(X)-R,int(Y)-R; x1,y1=x0+2*R+1,y0+2*R+1
        if x0<0 or y0<0 or x1>w or y1>h: continue
        yy,xx=np.mgrid[y0:y1,x0:x1]; d2=(xx-X)**2+(yy-Y)**2; v=np.exp(-d2/(2*(.62*s)**2))*(.45+.55*b)+np.exp(-d2/(2*(2.6*s)**2))*.16*b; col=np.array([255,250-12*c,236+16*(1-c)*1.0]) if c>.4 else np.array([226,236,255]); t=out[y0:y1,x0:x1]; t+=(col-t)*np.clip(v,0,1)[...,None]
    return out,P
