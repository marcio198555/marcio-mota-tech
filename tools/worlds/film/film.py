"""film.py : the opening film of a world from its painted picture.
A flight through the layers of the picture (flight.Stage) that ends exactly on it, with wind, water, lamps, a blink, and small things that float in the depth.
render(OUT, picture RGB, depth 0..1, world, day, keys, eyes=None, w=720, h=1440, crf=22)"""
import sys, subprocess, numpy as np, cv2, math
from PIL import Image
sys.path.insert(0,'/home/claude/team/worlds'); sys.path.insert(0,__file__.rsplit('/',1)[0])
import life
from flight import Stage, path
cv2.setNumThreads(4)
# ---------------------------------------------------------------- small things
def soft(n=48,p=2.0,core=0): # a glow
    y,x=np.mgrid[0:n,0:n]; r=np.hypot(x-(n-1)/2,y-(n-1)/2)/(n/2); a=np.clip(1-r,0,1)**p; return np.maximum(a,(r<core).astype(float)) if core else a
def sprite(kind,col,seed=0):
    n=64; y,x=np.mgrid[0:n,0:n]; u=(x-(n-1)/2)/(n/2); v=(y-(n-1)/2)/(n/2); c=np.array(col,np.float32); out=np.zeros((n,n,4),np.float32)
    sm=lambda e0,e1,t: np.clip((t-e0)/(e1-e0),0,1)
    if kind in('leaf','bamboo'):
        w=.42 if kind=='leaf' else .15; s=np.clip(1-u**2/.72,0,1); edge=w*s*(1-.25*u); a=sm(0,.09,edge-np.abs(v)); shade=.86+.30*(v<0)*1.0-.25*np.abs(v)/np.maximum(edge,.05)*.5; vein=np.exp(-(v/.03)**2)*.35+np.exp(-((np.abs(v)-(.35*np.abs((u*4)%1-.5)))/.03)**2)*.08; rgb=c*shade[...,None]+vein[...,None]*70
    elif kind=='petal':
        r=np.hypot(u*1.05,v*1.35); notch=np.hypot(u-.80,v)*1.0; a=sm(0,.10,.72-r)*sm(0,.12,notch-.24); shade=.93+.16*(-u)+.08*v; rgb=c*shade[...,None]+12*(1-r)[...,None]
    elif kind=='confetti':
        a=sm(0,.06,.55-np.abs(u))*sm(0,.06,.32-np.abs(v)); rgb=c*(1+.18*u)[...,None]
    elif kind=='sprinkle':
        q=np.hypot(np.maximum(np.abs(u)-.42,0),v); a=sm(0,.07,.2-q); rgb=c*(1.0-.55*v)[...,None]+np.exp(-((v+.09)/.05)**2)[...,None]*60
    elif kind=='bubble':
        r=np.hypot(u,v); a=np.clip(np.exp(-((r-.80)/.07)**2)*.75+.07*(r<.8)+np.exp(-(np.hypot(u+.33,v+.36)/.13)**2)*.95+np.exp(-(np.hypot(u-.36,v-.38)/.10)**2)*.4,0,1); rgb=np.broadcast_to(c,(n,n,3)).copy()
    else: # snow, dust, glow
        a=soft(n,1.5); rgb=np.broadcast_to(c,(n,n,3)).copy()
    out[...,:3]=np.clip(rgb,0,255); out[...,3]=np.clip(a,0,1); return out
# kind: (sprite, colours, how many, size in thousandths of the height, movement, glow?, strength)
F=lambda *c:[tuple(int(h[i:i+2],16) for i in (1,3,5)) for h in c]
SMALL={
 'firefly':('glow',F('#FFE88A','#E9FF9C'),26,9,'wander',1,.95),'pollen':('glow',F('#FFF6D0','#FFFFFF'),46,3.4,'float',1,.55),'dust':('glow',F('#FFE2B0','#FFFFFF'),44,3.0,'float',1,.5),
 'snow':('snow',F('#FFFFFF','#EAF4FF'),90,5.2,'snow',0,.9),'maple':('leaf',F('#E8742C','#F0A02E','#D8482C'),18,15,'fall',0,1),'green':('leaf',F('#8CCB5A','#B7D95A'),9,12,'fall',0,1),'bamboo':('bamboo',F('#9FD06A','#7DBB55'),11,15,'fall',0,1),
 'petal':('petal',F('#FFC4DC','#FFE1EE','#FFAFCF'),34,10,'fall',0,1),'bubble':('bubble',F('#E8FBFF'),22,11,'rise',0,.9),'ember':('glow',F('#FF9A3C','#FFD06A','#FF6A2C'),40,4.6,'rise',1,1),
 'spark':('glow',F('#FFFFFF','#FFE9A8','#BFE6FF'),34,4.6,'twinkle',1,.95),'rain':('rain',F('#CFE2FF'),90,0,'rain',0,.55),'confetti':('confetti',F('#FF6A8A','#FFD24A','#5AD0FF','#8AE07A','#C08AFF'),40,8,'fall',0,1),'sprinkle':('sprinkle',F('#FF7EB6','#FFD86A','#7ED6FF','#9BEA9B','#FFFFFF'),16,10,'fall',0,1),
 'sand':('glow',F('#FFD9A0','#FFF0D0'),60,2.8,'blow',1,.5),'star':('glow',F('#FFFFFF','#FFEFC0'),40,3.6,'twinkle',1,.9)}
AIR={'forest':('firefly','pollen'),'meadow':('firefly','pollen'),'lagoon':('spark','pollen'),'autumn':('maple','maple'),'winter':('snow','snow'),'candy':('sprinkle','sprinkle'),'ocean':('spark','spark'),'space':('star','star'),'aurora':('snow','snow'),'blossom':('petal','petal'),'crystal':('spark','dust'),'daily':('star','pollen'),'desert':('sand','sand'),'glacier':('snow','snow'),'jungle':('firefly','pollen'),'neon':('spark','spark'),'newyear':('snow','confetti'),'peaks':('snow','pollen'),'picture':('dust','dust'),'rainbow':('spark','spark'),'reef':('bubble','bubble'),'rush':('confetti','confetti'),'storm':('rain','rain'),'volcano':('ember','ember'),'zen':('bamboo','bamboo')}
class Air:
    def __init__(s,kind,seed=3):
        s.kind=kind; sp,cols,n,size,s.move,s.glow,s.k=SMALL[kind]; r=np.random.default_rng(seed); s.n=n; s.size=size/1000*(.55+.9*r.random(n)); s.p=np.stack([r.uniform(-.15,1.15,n),r.uniform(-.15,1.15,n)],1)
        s.z=np.where(r.random(n)<.16,r.uniform(.85,1.15,n),r.uniform(.04,.72,n)); s.ph=r.uniform(0,6.28,(n,4)); s.sp=r.uniform(.6,1.4,n); s.col=[cols[i%len(cols)] for i in range(n)]; s.spr=[sprite(sp,c) for c in cols] if sp!='rain' else None; s.ci=[i%len(cols) for i in range(n)]
        if s.move in('wander',): s.p[:,1]=r.uniform(.55,1.0,n)
        if s.move=='twinkle': s.z=r.uniform(.02,.5,n)
    def at(s,i,t):
        x,y=s.p[i]; a,b,c,d=s.ph[i]; q=s.sp[i]; rot=0; flat=1; al=1
        if s.move=='wander': x+=.035*math.sin(t*.7*q+a)+.018*math.sin(t*1.7*q+b); y+=.018*math.sin(t*.9*q+c)-.01*t*q+.006*math.sin(t*2.3+d); al=.25+.75*max(0,math.sin(t*1.5*q+a*2))**1.4
        elif s.move=='float': x+=.012*t*q+.012*math.sin(t*.6+a); y+=-.006*t*q+.008*math.sin(t*.8+b); al=.5+.5*math.sin(t*1.1*q+c)
        elif s.move=='snow': y=(y+.045*t*q*(.6+s.z[i])+.15)%1.3-.15; x+=.014*math.sin(t*1.0*q+a)+.006*math.sin(t*2.1+b)+.006*t
        elif s.move=='fall': y=(y+.075*t*q*(.7+.5*s.z[i])+.012*math.sin(t*2.2*q+a)+.15)%1.3-.15; x+=.035*math.sin(t*1.25*q+b)+.012*t; rot=a+1.1*math.sin(t*1.25*q+b+.6)+.5*t*q*(1 if d>3 else -1); flat=.28+.72*abs(math.cos(t*1.5*q+c))
        elif s.move=='rise': y=(y-.07*t*q*(.7+.5*s.z[i])+.15)%1.3-.15; x+=.012*math.sin(t*2.0*q+a)+.006*math.sin(t*3.3+b); al=.65+.35*math.sin(t*4*q+c) if s.glow else 1
        elif s.move=='blow': x=(x+.11*t*q+.2)%1.4-.2; y+=.010*math.sin(t*1.4*q+a); al=.5+.5*math.sin(t*1.7+b)
        elif s.move=='twinkle': al=max(0,math.sin(t*1.9*q+a))**2.2
        return x,y,rot,flat,al
    def draw(s,f,t,mat,fade=1.0):
        """f float32 HxWx3; mat(z) -> (scale of the picture height in px, offset x, offset y)"""
        H,W=f.shape[:2]
        if s.kind=='rain':
            lay=np.zeros((H,W),np.float32)
            for i in range(s.n):
                k,ox,oy=mat(min(.8,s.z[i])); q=.55+.7*s.z[i]; y=(s.p[i,1]+1.55*t*(.8+.4*s.z[i])*s.sp[i])%1.4-.2; x=s.p[i,0]+.10*(y-.5); L=.055*q; X,Y=ox+x*k*.5,oy+y*k
                if .18<x<.86 and s.z[i]>.3: continue
                cv2.line(lay,(int(X*8),int(Y*8)),(int((X+.10*L*k*.5)*8),int((Y+L*k)*8)),float(.35+.5*s.z[i]),max(1,int(k*.0011*q)),cv2.LINE_AA,3)
            f+= (np.array(s.col[0],np.float32)-f)*(cv2.GaussianBlur(lay,(0,0),.7)*s.k*fade)[...,None]; return
        for i in np.argsort(s.z):
            x,y,rot,flat,al=s.at(i,t); k,ox,oy=mat(float(min(.92,s.z[i]))); X,Y=ox+x*k*.5,oy+y*k; near=s.z[i]>.8; r=s.size[i]*k*(.55+.9*min(1,s.z[i]))*(1.9 if near else 1)
            if r<.6 or X<-r*2 or Y<-r*2 or X>W+r*2 or Y>H+r*2: continue
            sp=s.spr[s.ci[i]]; n=sp.shape[0]; d=int(math.ceil(r*1.5))+2; x0,y0=int(X)-d,int(Y)-d; m=2*d+1; co,si=math.cos(rot)*r/(n/2),math.sin(rot)*r/(n/2); c=(n-1)/2
            M=np.array([[co,-si*flat,0],[si,co*flat,0]],np.float64); M[0,2]=X-x0-(M[0,0]*c+M[0,1]*c); M[1,2]=Y-y0-(M[1,0]*c+M[1,1]*c)
            q=cv2.warpAffine(sp,M,(m,m),flags=cv2.INTER_LINEAR if r>n/4 else cv2.INTER_AREA)
            if near: q=cv2.GaussianBlur(q,(0,0),max(.8,r*.22)); al*=.5
            a0,b0,a1,b1=max(0,y0),max(0,x0),min(H,y0+m),min(W,x0+m)
            if a0>=a1 or b0>=b1: continue
            q=q[a0-y0:a1-y0,b0-x0:b1-x0]; w=q[...,3:4]*al*s.k*fade; t_=f[a0:a1,b0:b1]
            if s.glow: t_+=q[...,:3]*w*(1-t_/330)
            else: t_+=(q[...,:3]-t_)*w
# ---------------------------------------------------------------- the film
class Living(Stage):
    """the layers, with the wind in them"""
    def frame(s,W,H,x,y,zoom,near,t,life_k,mask,flick):
        res=None; base=W/s.w*zoom; hx,hy=s.w/2,s.h/2
        m=mask; gh,gw=m.shape[:2]; vv,uu=np.mgrid[0:gh,0:gw].astype(np.float32); uu/=gw; vv/=gh; S=np.sin
        def st(e0,e1,a): a=np.clip((a-e0)/(e1-e0),0,1); return a*a*(3-2*a)
        q=.32+.68*st(-.35,1.1,S(uu*2.3-t*.62+math.sin(t*.23)*1.7)+.55*S(vv*3.1+t*.37)); r=m[...,0]*q*life_k; g=m[...,1]*life_k
        dx=(r*(.0052*S(vv*9+t*1.35+S(uu*7-t*.5)*1.4)+.0011*S(uu*61+vv*47+t*4.1))+g*.0026*S(vv*118+t*1.7+S(uu*17+t*.4)*1.5))*s.w
        dy=(r*(.0016*S(uu*13-t*1.1)+.0006*S(uu*53-vv*71+t*3.7))+g*.0011*S(uu*43+vv*60-t*1.2))*s.h
        d=np.dstack([dx,dy]).astype(np.float32); still=np.abs(d).max()<.02
        X,Y=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
        for z,b,rgba in s.layers:
            dist=1/(z+.10); f=base*dist/max(.12*dist,dist-near); ox=W/2-(hx+(x-.5)*s.w)*f; oy=H/2-(hy+(y-.5)*s.h)*f
            if still: lay=cv2.warpAffine(rgba,np.array([[f,0,ox+b[0]*f],[0,f,oy+b[2]*f]],np.float32),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE if res is None else cv2.BORDER_CONSTANT)
            else:
                u,v=(X-ox)/f,(Y-oy)/f; e=cv2.remap(d,(u*(gw/s.w)).astype(np.float32),(v*(gh/s.h)).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
                lay=cv2.remap(rgba,(u+e[...,0]-b[0]).astype(np.float32),(v+e[...,1]-b[2]).astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE if res is None else cv2.BORDER_CONSTANT)
            if res is None: res=lay.astype(np.uint16)
            else:
                bb=cv2.boundingRect((lay[...,3]>0).astype(np.uint8))
                if bb[2]==0: continue
                a,c,ww,hh=bb; qq=lay[c:c+hh,a:a+ww].astype(np.uint16); rr=res[c:c+hh,a:a+ww]; rr[:]=qq+(rr*(255-qq[...,3:4])+127)//255
        out=res[...,:3].astype(np.float32)
        if flick>0 and m[...,2].max()>0:
            f=base; k=.10*S(t*1.9+uu*21+vv*9)+.07*S(t*5.3+uu*33)+.05*S(t*11.7-vv*27); L=(m[...,2]*k*flick).astype(np.float32); ox=W/2-(hx+(x-.5)*s.w)*f; oy=H/2-(hy+(y-.5)*s.h)*f
            out*=1+cv2.warpAffine(L,np.array([[f*s.w/gw,0,ox],[0,f*s.h/gh,oy]],np.float32),(W,H),flags=cv2.INTER_LINEAR)[...,None]
        return out
def render(out,img,depth,world,day,keys,eyes=None,w=720,h=1440,fps=30,secs=4.2,still=3.6,crf=22,slices=16,every=1,sheet=None,blink=(1.0,2.75),air=None,mask=None):
    st=Living(img,depth,slices); mask=(life.masks(world,img,day) if mask is None else mask).astype(np.float32)/255; at=path(keys); A=Air(air or AIR[world][1 if day else 0]); n=int(round(secs*fps)); th=[]
    ff=None
    if every==1: ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{h}','-r',str(fps),'-i','-','-an','-c:v','libx264','-preset','slower','-crf',str(crf),'-profile:v','high','-level','4.1','-pix_fmt','yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-g',str(n),'-movflags','+faststart',out],stdin=subprocess.PIPE)
    shut=None
    if eyes is not None: # (patch RGBA 0..1 alpha, x, y, w, h in the picture): a second stage with the eyes shut
        sh=img.copy().astype(np.float32); P,ex,ey,ew,eh=eyes; X0,Y0,X1,Y1=int(ex*st.w),int(ey*st.h),int((ex+ew)*st.w),int((ey+eh)*st.h); q=cv2.resize(P,(X1-X0,Y1-Y0),interpolation=cv2.INTER_AREA); sh[Y0:Y1,X0:X1]=sh[Y0:Y1,X0:X1]*(1-q[...,3:4])+q[...,:3]*q[...,3:4]; shut=Living(sh.clip(0,255).astype(np.uint8),depth,slices)
    def lid(t):
        for b in blink:
            q=t-b
            if 0<=q<.27: return q/.07 if q<.07 else 1 if q<.12 else max(0,1-(q-.12)/.13)
        return 0
    for i in range(0,n,every):
        t=i/fps; x,y,z,near=at(t); end=min(1,max(0,(still-t)/.9)); k=end*end*(3-2*end)   # the wind lies down, so that the last picture is the picture itself
        f=st.frame(w,h,x,y,z,near,t,k,mask,k); L=lid(t) if shut else 0
        if L>0: f+=(shut.frame(w,h,x,y,z,near,t,k,mask,k)-f)*L
        def mat(v):
            dist=1/(v+.10); s=w/st.w*z*dist/max(.12*dist,dist-near); return s*st.h, w/2-(st.w/2+(x-.5)*st.w)*s, h/2-(st.h/2+(y-.5)*st.h)*s
        A.draw(f,t+2,mat,min(1,max(0,(secs-t)/.5)) if A.kind!='rain' else 1)
        f=f.clip(0,255).astype(np.uint8)
        if ff: ff.stdin.write(f.tobytes())
        if sheet and (i%12==0 or every>1): th.append(Image.fromarray(f).resize((w//4,h//4),Image.LANCZOS))
    if ff: ff.stdin.close(); ff.wait()
    if sheet:
        o=Image.new('RGB',(len(th)*(w//4+4),h//4)); [o.paste(q,(k*(w//4+4),0)) for k,q in enumerate(th)]; o.save(sheet,quality=88)
