"""python3 touch.py WORLD ... : the rough colour sketch (sketch.py) with corrections by hand: a moon with craters, clean toadstools, holes healed -> paint/ref/WORLD-k.jpg
All coordinates in the picture 1080 x 2160."""
import sys, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0,'/home/claude/team/worlds'); import sketch, collage
R='/home/claude/team/worlds/paint/ref/'
MOON={'meadow':(290,216,116),'lagoon':(398,267,116),'desert':(355,1405,133),'forest':(647,289,101),'glacier':(786,390,98),'ocean':(248,268,117),'autumn':(710,420,112),'blossom':(385,505,85),'crystal':(670,180,80),'peaks':(395,265,67),'rainbow':(860,375,92),'zen':(690,1405,150)}
SPOTS=[(-.42,-.30,.30,.22,.16),(-.10,-.48,.22,.15,.14),(.30,-.20,.26,.30,.18),(.05,.18,.34,.20,.13),(-.48,.28,.20,.24,.12),(.42,.42,.16,.13,.13),(-.12,.62,.17,.10,.11),(.62,.02,.10,.14,.10),(-.70,-.02,.09,.12,.12)]
RINGS=[(.12,-.12,.10),(-.30,.10,.075),(.48,.20,.065),(-.18,-.72,.06),(.22,.66,.07),(-.62,.48,.05),(.66,-.40,.055)]
def moon(m,x,y,r,tone=(250,247,232),dark=(196,196,204)):
    """a moon with soft seas and a few craters; what lies in front of it (darker than the disc) stays"""
    H,W=m.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); u=(xx-x)/r; v=(yy-y)/r; d=np.sqrt(u*u+v*v); disc=np.clip((1-d)*r/2.5+.5,0,1); g=m.max(2).astype(np.float32); inside=d<.9; ref=np.percentile(g[inside],70) if inside.any() else 235
    front=cv2.GaussianBlur(((g<ref-26)&(d<1.08)).astype(np.float32),(0,0),1.6)
    s=np.zeros((H,W),np.float32)
    for a,b,p,q,k in SPOTS: s=np.maximum(s,k*2.6*np.exp(-(((u-a)/p)**2+((v-b)/q)**2)**1.3))
    for a,b,p in RINGS: e=np.sqrt((u-a)**2+(v-b)**2)/p; s=s+.22*np.exp(-((e-.55)/.45)**2)-.16*np.exp(-((e-1.15)/.22)**2)
    s=cv2.GaussianBlur(s,(0,0),r*.02); shade=np.clip(1-.16*np.clip(d,0,1)**3,0,1)[...,None]
    c=(np.array(tone,np.float32)*(1-np.clip(s,0,1)[...,None])+np.array(dark,np.float32)*np.clip(s,0,1)[...,None])*shade
    k=(disc*(1-front))[...,None]; return (m*(1-k)+c*k).clip(0,255).astype(np.uint8)
def fit(m,x,y,r):
    """where the disc of the moon really is"""
    g=cv2.GaussianBlur(m,(0,0),2).min(2).astype(np.float32); c=np.median(g[y-r//4:y+r//4,x-r//4:x+r//4]); x0,y0=max(0,x-int(1.5*r)),max(0,y-int(1.5*r)); q=(g[y0:y+int(1.5*r),x0:x+int(1.5*r)]>c-9).astype(np.uint8)
    n,l,st,ce=cv2.connectedComponentsWithStats(q); k=l[y-y0,x-x0]; (a,b),rr=cv2.minEnclosingCircle(np.argwhere(l==k)[:,::-1].astype(np.float32))
    ok=.85*r<rr<1.2*r; print('moon',(x,y,r),'->',(round(a+x0),round(b+y0),round(rr,1)),'' if ok else 'NOT USED'); return (a+x0,b+y0,rr+1.5) if ok else (x,y,r)
def heal(m,boxes,rad=7):
    small=cv2.resize(m,(540,1080),interpolation=cv2.INTER_AREA); k=np.zeros((1080,540),np.uint8)
    for x0,y0,x1,y1 in boxes: cv2.ellipse(k,((x0+x1)//4,(y0+y1)//4),((x1-x0)//4,(y1-y0)//4),0,0,360,255,-1)
    f=cv2.resize(cv2.GaussianBlur(cv2.inpaint(small,k,rad,cv2.INPAINT_TELEA),(0,0),2),(1080,2160),interpolation=cv2.INTER_CUBIC); a=cv2.GaussianBlur(cv2.resize(k,(1080,2160)),(0,0),6).astype(np.float32)[...,None]/255
    return (m*(1-a)+f*a).astype(np.uint8)
class Draw:
    """shapes with soft edges, drawn twice as large, only where they are"""
    def __init__(s,m): s.a=np.asarray(m).astype(np.float32).copy(); s.H,s.W=s.a.shape[:2]
    def put(s,draw,x0,y0,x1,y1,col,blur):
        p=int(blur*3)+3; x0,y0,x1,y1=max(0,int(x0)-p),max(0,int(y0)-p),min(s.W,int(x1)+p+1),min(s.H,int(y1)+p+1)
        if x1<=x0 or y1<=y0: return
        k=Image.new('L',((x1-x0)*2,(y1-y0)*2),0); draw(ImageDraw.Draw(k),lambda q: ((q[0]-x0)*2,(q[1]-y0)*2)); k=np.asarray(k.resize((x1-x0,y1-y0),Image.BOX)).astype(np.float32)/255
        if blur>0: k=cv2.GaussianBlur(k,(0,0),blur)
        t=s.a[y0:y1,x0:x1]; t+=(np.array(col,np.float32)-t)*k[...,None]
    def blob(s,pts,col,blur=2): X=[p[0] for p in pts]; Y=[p[1] for p in pts]; s.put(lambda d,f: d.polygon([f(p) for p in pts],fill=255),min(X),min(Y),max(X),max(Y),col,blur)
    def oval(s,x,y,a,b,col,blur=1.5,turn=0):
        t=np.linspace(0,2*math.pi,60); c,q=math.cos(turn),math.sin(turn); s.blob([(x+a*math.cos(v)*c-b*math.sin(v)*q,y+a*math.cos(v)*q+b*math.sin(v)*c) for v in t],col,blur)
    def curve(s,pts,w,col,blur=1):
        X=[p[0] for p in pts]; Y=[p[1] for p in pts]
        def f(d,g): q=[g(p) for p in pts]; d.line(q,fill=255,width=max(1,round(w*2)),joint='curve'); [d.ellipse((a-w,b-w,a+w,b+w),fill=255) for a,b in q]
        s.put(f,min(X)-w,min(Y)-w,max(X)+w,max(Y)+w,col,blur)
    def toadstool(s,x,base,w,h,col,low,stem=(176,178,160),tilt=0,dots=False,moss=(58,112,52)):
        """x, y of the foot; w = width of the cap, h = whole height; col = cap, low = its underside with gills"""
        cy=base-h*.62; ch=h*.42; sw=w*.13; X=lambda dx,dy: (x+dx*math.cos(tilt)-dy*math.sin(tilt)+ (base-(cy+dy))*math.sin(tilt)*.4, cy+dy*math.cos(tilt)+dx*math.sin(tilt))
        s.blob([(x-sw*1.35,base),(x-sw*1.05,base-h*.25),(x-sw*.8,cy+4),(x+sw*.8,cy+4),(x+sw*1.05,base-h*.25),(x+sw*1.35,base)],stem,3)
        s.blob([X(w/2*math.cos(t),w*.085*math.sin(t)+2) for t in np.linspace(0,2*math.pi,50)],[int(c*.8) for c in low],2.5)
        for i in (range(-6,7) if dots else ()): a=i/6.6; s.curve([X(sw*.8*a,3),X(w*.47*a,w*.075*math.sqrt(max(0,1-a*a))+2)],1.6,[int(c*.80) for c in low],.4)
        s.blob([X(w/2*math.cos(t),-ch*abs(math.sin(t))**.85) for t in np.linspace(math.pi,2*math.pi,50)]+[X(w/2*math.cos(t),w*.045*math.sin(t)) for t in np.linspace(0,math.pi,30)],col,3)
        s.blob([X(w*(.30*math.cos(t)-.10),-ch*(.62+.22*math.sin(t))) for t in np.linspace(0,2*math.pi,40)],[min(255,int(c*1.16+10)) for c in col],w*.035)
        if dots:
            for a,b,q in ((-.27,.42,.060),(.02,.68,.066),(.24,.40,.056),(-.06,.22,.040),(-.40,.14,.030),(.40,.15,.030),(.14,.14,.026)): s.blob([X(w*(a+q*math.cos(t)),-ch*b+w*q*.72*math.sin(t)) for t in np.linspace(0,2*math.pi,30)],(236,240,232),.8)
        if moss: s.blob([(x-sw*3,base+14),(x-sw*2.2,base-6),(x-sw*.8,base-13),(x+sw*.8,base-12),(x+sw*2.3,base-5),(x+sw*3.1,base+14)],moss,4)
    def done(s): return s.a.clip(0,255).astype(np.uint8)
def forest(m,c):
    m=heal(m,[(700,1600,770,1720),(800,1640,880,1740),(690,1720,780,1800),(590,1780,700,1856),(300,1880,600,2150),(905,1500,960,1560),(660,1900,730,1960),(480,1760,560,1830),(350,1775,435,1855),(505,1775,615,1850),(650,1905,720,1968)],9); d=Draw(m)
    G=(46,104,48); H=(64,128,58); B=(44,104,168); P=(190,92,146)
    d.blob([(-20,2180),(-20,1996),(60,1992),(140,2004),(200,2022),(250,2052),(290,2092),(316,2130),(326,2180)],G,5); d.blob([(-20,2100),(-20,1938),(60,1938),(120,1946),(185,1970),(230,1998),(266,2030),(296,2066),(312,2100),(322,2180),(200,2180)],G,3); d.blob([(-20,2180),(-10,2070),(60,2050),(130,2078),(190,2130),(210,2180)],H,10)
    d.blob([(850,2180),(878,2132),(912,2104),(950,2080),(990,2060),(1040,2050),(1100,2046),(1100,2180)],G,4)
    d.toadstool(92,2120,206,180,B,(116,176,200)); d.toadstool(214,2146,92,82,(58,122,184),(130,186,210)); d.toadstool(30,2152,66,58,(66,132,190),(130,186,210))
    d.toadstool(452,2112,176,190,(48,112,176),(120,180,206)); d.toadstool(556,2130,80,84,P,(216,160,190)); d.toadstool(657,2056,88,96,(196,98,152),(220,166,196))
    d.toadstool(1022,2148,106,92,P,(216,160,190))
    m=d.done(); m=cv2.medianBlur(cv2.GaussianBlur(m,(0,0),1.6),5); return back(m,c,'forest')
def lagoon(m,c):
    d=Draw(m); Y=(255,214,122)
    for x,y,w,h in ((246,1792,27,48),(112,1897,27,46),(375,1932,28,48),(240,2010,60,100)): d.blob([(x-w/2,y+h/2),(x-w/2,y-h*.1)]+[(x+w/2*math.cos(t),y-h*.1-w/2*math.sin(t)*1.1) for t in np.linspace(math.pi,0,20)]+[(x+w/2,y+h/2)],Y,1.2)
    s=[(177+ (30 if i%2==0 else 13)*math.sin(i*math.pi/5),1977-(30 if i%2==0 else 13)*math.cos(i*math.pi/5)) for i in range(10)]; d.blob(s,(214,74,66),1.2)
    return back(d.done(),c,'lagoon')
def back(m,c,w):
    """the film characters stay sharp in front"""
    im=np.array(Image.open(R+w+'.jpg').convert('RGB'))
    for n,q,f in collage.figures(w): k=cv2.GaussianBlur(q.astype(np.float32),(0,0),1.2)[...,None]; m=(m*(1-k)+im*k).astype(np.uint8)
    return m
def make(w,fine=False):
    """rough on purpose: a sketch that shows the clay too well is painted as clay again (seen on the lagoon)"""
    m=sketch.sketch(w,8,12,540,7) if fine else sketch.sketch(w)
    if w=='winter': m=heal(m,[(10,30,270,310)],9)
    f=globals().get(w); m=f(m,None) if callable(f) and w in ('forest','lagoon') else m
    Image.fromarray(m).save(R+w+'-k.jpg',quality=95,subsampling=0); return m
if __name__=='__main__':
    for w in sys.argv[1:]: make(w); print(w)
