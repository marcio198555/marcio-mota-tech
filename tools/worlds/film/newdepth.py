"""newdepth.py : distances for a repainted world. The old scene was a real 3D model, its distances are true; the new picture has the same composition
but new outlines. Every object of the old distance picture (a closed area of nearly one distance) looks for its outline in the new picture (GrabCut on colours),
becomes ONE flat layer, and is set into the ground, which stays continuous.
make(new RGB, old depth 0..1, extra=[(mask, value)]) -> depth 0..1 at 1080x2160, list of objects"""
import numpy as np, cv2
def objects(d, step=.030, small=.0004):
    """areas of the old distance picture that are cut out sharply from what lies around them"""
    h,w=d.shape; g=np.maximum(np.abs(cv2.Sobel(d,cv2.CV_32F,1,0,ksize=3)),np.abs(cv2.Sobel(d,cv2.CV_32F,0,1,ksize=3)))/4
    edge=(g>step*.5).astype(np.uint8); free=(1-edge); free=cv2.erode(free,np.ones((3,3),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(free,4); L=[]
    for i in range(1,n):
        x,y,ww,hh,a=st[i]
        if a<small*h*w: continue
        m=lab==i; v=d[m]; lo,hi=np.percentile(v,5),np.percentile(v,95); L.append(dict(mask=m,a=a/(h*w),lo=float(lo),hi=float(hi),box=(x,y,ww,hh),v=float(np.median(v))))
    return L
def cutout(img, m, grow=9, shrink=5, it=3):
    """the outline of the thing `m` (rough mask) in the new picture"""
    k=lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)); m=m.astype(np.uint8)
    sure=cv2.erode(m,k(shrink)); far=1-cv2.dilate(m,k(grow)); ys,xs=np.where(far==0)
    if len(ys)==0 or sure.sum()<40: return m>0
    p=22; y0,y1,x0,x1=max(0,ys.min()-p),min(m.shape[0],ys.max()+p),max(0,xs.min()-p),min(m.shape[1],xs.max()+p); s=(slice(y0,y1),slice(x0,x1))
    gc=np.full(m[s].shape,cv2.GC_PR_FGD,np.uint8); gc[m[s]==0]=cv2.GC_PR_BGD; gc[sure[s]>0]=cv2.GC_FGD; gc[far[s]>0]=cv2.GC_BGD
    try: cv2.grabCut(img[s].copy(),gc,None,np.zeros((1,65)),np.zeros((1,65)),it,cv2.GC_INIT_WITH_MASK)
    except cv2.error: return m>0
    r=np.zeros(m.shape,np.uint8); r[s]=((gc==1)|(gc==3)).astype(np.uint8); r=cv2.morphologyEx(r,cv2.MORPH_OPEN,k(1)); return r>0
def soften(d,r=2): return cv2.GaussianBlur(d.astype(np.float32),(0,0),r)
def make(img, old, figs=(), log=False, W=540, H=1080):
    """img: new picture (any size), old: old distances 0..1 (any size), figs: [(name, mask 2160x1080)] the new characters"""
    sys_path_fill(); from flight import fill
    a=cv2.resize(img,(W,H),interpolation=cv2.INTER_AREA); d=cv2.resize(old.astype(np.float32),(W,H),interpolation=cv2.INTER_NEAREST)
    L=objects(d); flat=[o for o in L if o['hi']-o['lo']<.075 and o['v']>.03 and o['a']<.30]
    # things that stand on the ground keep the distance of their foot: the largest value of their lower part
    known=np.ones((H,W),np.uint8)
    for o in flat: known[cv2.dilate(o['mask'].astype(np.uint8),np.ones((7,7),np.uint8))>0]=0
    F=[]
    for name,m,feet in figs:
        q=cv2.resize(m.astype(np.uint8),(W,H),interpolation=cv2.INTER_AREA)>0; F.append((name,q,feet))
        # what the clay figure left in the old distances goes: every flat thing that lies mostly under the new figure
        g=cv2.dilate(q.astype(np.uint8),np.ones((25,25),np.uint8))>0; keep=[]
        for o in flat:
            inside=(o['mask']&g).sum()/max(1,o['mask'].sum()); ys=np.where(o['mask'])[0]
            if inside>.62 and o['a']<.06: known[o['mask']]=0; continue
            keep.append(o)
        flat=keep; known[g]=0
    base=fill(d[...,None],known)[...,0]; base=np.where(known>0,d,base); out=base.copy(); out=soften(out,1.0)
    items=[]
    for o in sorted(flat,key=lambda o:o['v']):
        ys=np.where(o['mask'])[0]; foot=o['mask']&(np.arange(H)[:,None]>np.percentile(ys,85)); v=float(max(o['v'],np.percentile(d[foot],60) if foot.any() else o['v'])); items.append((v,cutout(a,o['mask']),'thing'))
    for name,q,feet in F:
        v=float(np.median(d[cv2.erode(q.astype(np.uint8),np.ones((9,9),np.uint8))>0])); items.append((max(.05,v),cutout(a,q,grow=7,shrink=4),name))
    for v,m,name in sorted(items,key=lambda i:i[0]): out[m]=v
    if log: print(len(L),'areas',len(flat),'flat',[(n,round(v,2)) for v,m,n in items if n!='thing'])
    return cv2.resize(out,(1080,2160),interpolation=cv2.INTER_LINEAR).clip(0,1),items
def sys_path_fill():
    import sys; p=__file__.rsplit('/',1)[0]
    if p not in sys.path: sys.path.insert(0,p)
def measured(dep, world, figs=(), tol=.085, img=None):
    """dep: distances measured in the new picture (depth.py, 0..255, white = near). The figure of the world (and the film characters) become one flat layer each, so that no layer cuts through a face."""
    import life
    W,H=1080,2160; d=cv2.resize(dep.astype(np.float32),(W,H),interpolation=cv2.INTER_AREA if dep.shape[1]>W else cv2.INTER_CUBIC)/255; d=np.where(d<.025,0,d).clip(0,1); out=d.copy(); L=[]
    r=life.L[world]; seeds=[]; global FIG; FIG=np.zeros((H,W),np.uint8)
    U=np.zeros((H,W),bool)
    for name,m,feet in figs:   # the film characters stand where the collage has set them: their outline is known
        c=cv2.erode(m.astype(np.uint8),np.ones((15,15),np.uint8))>0
        if not c.any(): continue
        v=float(np.median(d[c])); g=cv2.dilate(m.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))>0; g&=np.abs(d-v)<.30; out[g]=v; FIG[g]=1; U|=g; L.append((round(v,2),name))
    if r.get('head'):
        x,y,q=r['head']
        if not U[min(H-1,int(y*2)),min(W-1,int(x*2))]: seeds.append((x*2,y*2,q*2,(r.get('chest') or (x,y+q,q,q))))
    for x,y,q,c in seeds:
        yy,xx=np.mgrid[0:H,0:W]; core=((xx-x)**2+(yy-y)**2<(q*.7)**2); v=float(np.median(d[core])) if core.any() else 0
        if v<.05: continue
        near=(np.abs(d-v)<tol)&(np.abs(xx-x)<q*2.6)&(yy>y-q*2.4)&(yy<max(c[1]*2+c[3]*4.4,y+q*2.2)); near=cv2.morphologyEx(near.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); n,lab=cv2.connectedComponents(near,connectivity=4); ids=lab[core&(near>0)]
        if not len(ids): continue
        i=np.bincount(ids[ids>0]).argmax() if (ids>0).any() else 0
        if not i: continue
        m=(lab==i); foot=m&(yy>np.percentile(np.where(m)[0],82)); m2=cv2.morphologyEx(m.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))>0
        if img is not None:   # ears, tails, arms: the colours of the picture say what belongs to the figure
            a=cv2.resize(img,(540,1080),interpolation=cv2.INTER_AREA); k=cv2.resize(m2.astype(np.uint8),(540,1080),interpolation=cv2.INTER_AREA); dd=cv2.resize(d,(540,1080),interpolation=cv2.INTER_AREA); r=int(max(16,q*.55)); wide=(cv2.dilate(k,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1)))>0)&(np.abs(dd-v)<.24); ys,xs=np.where(wide)
            if len(ys):
                y0,y1,x0,x1=max(0,ys.min()-14),min(1080,ys.max()+14),max(0,xs.min()-14),min(540,xs.max()+14); gc=np.full((y1-y0,x1-x0),cv2.GC_BGD,np.uint8); w=wide[y0:y1,x0:x1]; kk=k[y0:y1,x0:x1]; gc[w]=cv2.GC_PR_BGD; gc[kk>0]=cv2.GC_PR_FGD; gc[cv2.erode(kk,np.ones((13,13),np.uint8))>0]=cv2.GC_FGD; cv2.setRNGSeed(1)
                try:
                    cv2.grabCut(a[y0:y1,x0:x1].copy(),gc,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); g=((gc==1)|(gc==3)).astype(np.uint8); g=cv2.morphologyEx(g,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(g); i=1+np.argmax(st[1:,4]) if n>1 else 0; g=(l==i) if i else g>0; f=np.zeros((1080,540),np.uint8); f[y0:y1,x0:x1]=g
                    if .6*k.sum()<f.sum()<2.6*k.sum(): m2=(cv2.resize(f*255,(1080,2160),interpolation=cv2.INTER_LINEAR)>127)|m2
                except cv2.error: pass
        out[m2]=v; FIG[m2]=1; L.append((round(v,2),round(float(m2.mean()),4)))
    return out,L
