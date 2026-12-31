"""python3 flight.py PICTURE DEPTH OUT.mp4 [w=720 h=1440 fps=30 secs=4.2 still=3.6 slices=14 key=... every=N sheet=OUT.jpg]
A flight through ONE picture: it is cut into many thin layers by its distances (white = near); what lies behind a nearer layer is filled from
around it; a camera moves through the layers (true perspective of planes), ends exactly on the picture and stands still there.
key: camera "t,x,y,zoom,near;t,x,y,zoom,near;...": t seconds, x y = the point of the picture in the middle of the screen (0..1), zoom, near = how far the camera has moved into the depth (0 = place of the picture)."""
import sys, subprocess, numpy as np, cv2
from PIL import Image
cv2.setNumThreads(2)
def fill(img, mask):
    """img float32 HxWxC, mask HxW (1 = known): fills the unknown softly from its surroundings (push-pull)."""
    pyr=[(img*mask[...,None], mask.astype(np.float32))]
    while min(pyr[-1][1].shape)>2:
        a,m=pyr[-1]; a2=cv2.resize(a,(max(1,a.shape[1]//2),max(1,a.shape[0]//2)),interpolation=cv2.INTER_AREA); m2=cv2.resize(m,(a2.shape[1],a2.shape[0]),interpolation=cv2.INTER_AREA)
        if a2.ndim==2: a2=a2[...,None]
        pyr.append((a2,m2))
    a,m=pyr[-1]; cur=a/np.maximum(m,1e-4)[...,None]
    for a,m in reversed(pyr[:-1]):
        up=cv2.resize(cur,(m.shape[1],m.shape[0]),interpolation=cv2.INTER_LINEAR)
        if up.ndim==2: up=up[...,None]
        k=np.clip(m*1.0,0,1)[...,None]; own=a/np.maximum(m,1e-4)[...,None]; cur=up*(1-k)+own*k
    return cur
class Stage:
    def __init__(s, picture, depth, slices=14):
        im=picture if isinstance(picture,np.ndarray) else np.array(Image.open(picture).convert('RGB')); s.im=im.astype(np.float32); s.h,s.w=im.shape[:2]
        d=depth if isinstance(depth,np.ndarray) else np.array(Image.open(depth).convert('L')).astype(np.float32)/255
        d=cv2.resize(d.astype(np.float32),(s.w,s.h),interpolation=cv2.INTER_CUBIC).clip(0,1); s.d=d
        v=np.sort(d[::4,::4].ravel()); v=v[v>.02]
        cut=[0.0]+[float(np.quantile(v,q)) for q in np.linspace(0,1,slices)[1:-1]]; c=[0.0]
        for x in cut[1:]:
            if x-c[-1]>.022: c.append(x)
        s.cut=c; s.layers=[]
        for i,lo in enumerate(c):
            hi=c[i+1] if i+1<len(c) else 2.0
            known=(d<=hi+.004)
            if i==0 or not known.all():
                sm=cv2.erode(known.astype(np.uint8),np.ones((3,3),np.uint8)); f=fill(s.im,sm); dd=fill(d[...,None],sm)[...,0]
                k=cv2.GaussianBlur(sm.astype(np.float32),(0,0),1.0)[...,None]; col=f*(1-k)+s.im*k
            else: col,dd=s.im,d
            a=np.ones_like(d) if i==0 else np.clip((dd-lo)/max(.012,min(.03,(hi-lo)*.5))+.5,0,1)
            if i: a=cv2.GaussianBlur(a,(0,0),.7)
            z=float(np.median(d[(d>=lo)&(d<hi)])) if ((d>=lo)&(d<hi)).any() else lo
            ys,xs=np.where(a>.004); 
            if len(ys)==0: continue
            b=(0,s.w,0,s.h) if i==0 else (xs.min(),xs.max()+1,ys.min(),ys.max()+1)
            rgba=np.dstack([col*a[...,None],a*255]).clip(0,255).astype(np.uint8)[b[2]:b[3],b[0]:b[1]]
            s.layers.append((z,b,rgba))
        s.cuts=len(s.layers)
    def look(s, W, H, x, y, zoom, near, push=.55, extra=None):
        """one picture. depth value v -> distance z = 1/(v+.12): near things pass faster"""
        out=np.zeros((H,W,4),np.float32); base=W/s.w*zoom
        res=None
        for z,b,rgba in s.layers:
            dist=1/(z+.10); k=dist/max(.12*dist,dist-near)      # size of this layer when the camera has moved forward by `near`
            f=base*k
            # the point (x,y) of the picture stays in the middle; layers slide against each other while the camera is off the middle
            ox=(x-.5)*s.w; oy=(y-.5)*s.h; sl=1+push*(z-.25)*(zoom-1)/max(zoom,1)*0
            M=np.array([[f,0,W/2-(s.w/2+ox)*f+b[0]*f],[0,f,H/2-(s.h/2+oy)*f+b[2]*f]],np.float32)
            if extra is not None: M=extra(M,z,f)
            lay=cv2.warpAffine(rgba,M,(W,H),flags=cv2.INTER_LINEAR if f>.55 else cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE if res is None else cv2.BORDER_CONSTANT)
            if res is None: res=lay.astype(np.uint16); 
            else:
                bb=cv2.boundingRect((lay[...,3]>0).astype(np.uint8)); 
                if bb[2]==0: continue
                X,Y,ww,hh=bb; q=lay[Y:Y+hh,X:X+ww].astype(np.uint16); r=res[Y:Y+hh,X:X+ww]; r[:]=q+(r*(255-q[...,3:4])+127)//255
        return res[...,:3].clip(0,255).astype(np.uint8)
def ease(a): a=min(1,max(0,a)); return a*a*a*(a*(a*6-15)+10)
def path(keys):
    """keys "t,x,y,zoom,near;..." : with two keys one soft flight, with more a curve without stops (Hermite), still at both ends"""
    K=[tuple(float(v) for v in k.split(',')) for k in keys.split(';')]; T=[k[0] for k in K]
    P=np.array([[k[1],k[2],np.log(k[3]),k[4]] for k in K])
    # the middle of the picture moves with the size of what is seen, so that the flight feels straight: x and y are led by 1/zoom
    def at(t):
        if t<=T[0]: return K[0][1:]
        if t>=T[-1]: return K[-1][1:]
        if len(K)==2:
            e=ease((t-T[0])/(T[1]-T[0])); a,b=K; z=float(np.exp(P[0,2]*(1-e)+P[1,2]*e)); w=(1/a[3]-1/z)/(1/a[3]-1/b[3]) if abs(a[3]-b[3])>1e-3 else e
            return (a[1]+(b[1]-a[1])*w,a[2]+(b[2]-a[2])*w,z,a[4]+(b[4]-a[4])*e)
        i=max(j for j in range(len(T)-1) if T[j]<=t); h=T[i+1]-T[i]; u=(t-T[i])/h
        def tan(j): return np.zeros(4) if j in(0,len(T)-1) else (P[j+1]-P[j-1])/(T[j+1]-T[j-1])
        m0,m1=tan(i)*h,tan(i+1)*h; q=(2*u**3-3*u**2+1)*P[i]+(u**3-2*u**2+u)*m0+(-2*u**3+3*u**2)*P[i+1]+(u**3-u**2)*m1
        z=float(np.exp(q[2])); g=.5/z; return (float(np.clip(q[0],min(g,.5),max(1-g,.5))),float(np.clip(q[1],min(g,.5),max(1-g,.5))),z,float(q[3]))
    return at
if __name__=='__main__':
    O=dict(a.split('=',1) for a in sys.argv[4:]); W,H=int(O.get('w',720)),int(O.get('h',1440)); fps=int(O.get('fps',30)); secs=float(O.get('secs',4.2))
    import time; t0=time.time(); st=Stage(sys.argv[1],sys.argv[2],int(O.get('slices',14))); print('layers',st.cuts,round(time.time()-t0,1),'s')
    at=path(O.get('key','0,.3,.82,2.3,.5;3.6,.5,.5,1,0')); n=int(round(secs*fps)); every=int(O.get('every',1)); sheet=[]
    ff=None
    if every==1: ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','slow','-crf',O.get('crf','20'),'-pix_fmt','yuv420p','-movflags','+faststart',sys.argv[3]],stdin=subprocess.PIPE)
    for i in range(0,n,every):
        x,y,z,near=at(i/fps); f=st.look(W,H,x,y,z,near)
        if ff: ff.stdin.write(f.tobytes())
        if i%int(O.get('pick',12))==0 or every>1: sheet.append(Image.fromarray(f).resize((W//4,H//4),Image.LANCZOS))
    if ff: ff.stdin.close(); ff.wait()
    if O.get('sheet'):
        o=Image.new('RGB',(len(sheet)*(W//4+4),H//4)); [o.paste(q,(k*(W//4+4),0)) for k,q in enumerate(sheet)]; o.save(O['sheet'],quality=88)
    print('done',round(time.time()-t0,1),'s')
