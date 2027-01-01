"""python3 accept2.py WORLD night=RAW day=RAW [nbig=BIG] [dbig=BIG] dep=DEPTH[,DEPTH] [grade=.45,.25] [dgrade=..] [parts=pics,depth,life,film] [dst=FOLDER] [look=OUT.jpg]
An accepted pair of paintings (night and day of one place) becomes all files of the game. Distances are measured in the new pictures and shared by both, so that they fade without a jump."""
import sys, os, numpy as np, cv2, time
sys.path[:0]=['/home/claude/team/worlds','/home/claude/team/worlds/film']
import finish, build, life, cam, collage, newdepth, pair
from PIL import Image
def depths(world,files,img=None):
    L=[]
    for f in files:
        d=np.array(Image.open(f).convert('L')).astype(np.float32); L.append(cv2.resize(d,(1080,2160),interpolation=cv2.INTER_AREA if d.shape[1]>1080 else cv2.INTER_CUBIC))
    if len(L)==2:   # the same place twice: the second is brought to the scale of the first
        a,b=L; m=(a>12)&(b>12); k=np.polyfit(b[m],a[m],1) if m.sum()>1000 else (1,0); L[1]=np.where(b>6,b*k[0]+k[1],0).clip(0,255)
    d=np.mean(L,0); k=f'/home/claude/team/worlds/paint/ref/{world}-sky.png'
    if os.path.exists(k):   # the calm sky is the end of the world: distance nought
        m=np.array(Image.open(k).convert('L').resize((1080,2160)))<40; z=float(np.percentile(d[m],90)) if m.any() else 0; d=((d-z-4).clip(0)*255/max(1,255-z-4)).clip(0,255)
    return newdepth.measured(d,world,collage.figures(world),img=img)[0]
def daylight(a,k=.30):
    """by day the dark places of the painted night open up: shadows become lighter and a little warmer, lights stay"""
    lab=cv2.cvtColor((a.clip(0,255)/255).astype(np.float32),cv2.COLOR_RGB2LAB); L=lab[...,0]; near=cv2.GaussianBlur(L,(0,0),a.shape[1]/60); w=np.clip((58-near)/58,0,1)**1.1; g=1+k*w*1.25; lab[...,0]=np.where(L>0,100*(L/100)**(1/g),0); lab[...,1:]*=(1+.10*k*w[...,None]*3); lab[...,2]+=3*k*w; return cv2.cvtColor(lab,cv2.COLOR_LAB2RGB).clip(0,1)*255
HEAL={'lagoon':[(606,823,16,30),(728,1163,16,12)],'meadow':[(200,1340,11,10),(479,403,10,10)],'candy':[(186,805,10,10)],'crystal':[(245,1050,32,30)]}   # specks in the sky (middle, half width, half height in a picture 768 wide)
def heal(a,world):
    k=np.zeros(a.shape[:2],np.uint8); q=a.shape[1]/768
    for x,y,w,h in HEAL.get(world,[]): cv2.ellipse(k,(int(x*q),int(y*q)),(int(w*q),int(h*q)),0,0,360,255,-1)
    if not k.any(): return a
    f=cv2.inpaint(a,k,5,cv2.INPAINT_TELEA); m=cv2.GaussianBlur(k,(0,0),2*q).astype(np.float32)[...,None]/255; return (a*(1-m)+f*m).round().astype(np.uint8)
SPECK={'ocean-day':(560,790)}   # rows (of 1536) of empty sky where small specks are taken out
def despeckle(a,name):
    if name not in SPECK: return a
    q=a.shape[0]/1536; y0,y1=(int(v*q) for v in SPECK[name]); g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY).astype(np.float32); k=int(15*q)|1; m=(np.abs(g-cv2.medianBlur(a,min(k,255) if a.dtype==np.uint8 else 5).astype(np.float32)[...,1])>4).astype(np.uint8); m[:y0]=0; m[y1:]=0; m=cv2.dilate(m,np.ones((int(3*q)|1,)*2,np.uint8)); f=cv2.inpaint(a,m*255,int(4*q),cv2.INPAINT_TELEA); return f
def one(world,day,raw,big,depth,P,grade,dst,film_size,lift=0):
    name=world+('-day' if day else ''); out={}; a=despeckle(heal(build.rgb(raw),world),name); k=a.shape[1]/1024; old=build.rgb(f'{build.OLD}/{name}.webp'); g=finish.grade(a,old,grade[0],grade[1],k=k) if grade else a.astype(np.float32); g=daylight(g,lift) if day and lift else g; g,la,lo,want=finish.tone(g,old,day); out['middle']=(round(la),round(lo),round(want)); g8=g.clip(0,255).round().astype(np.uint8); B=None
    if big is not None:
        b=despeckle(heal(build.rgb(big),world),name); d=cv2.GaussianBlur(cv2.resize(g,(540,1080),interpolation=cv2.INTER_AREA)-cv2.resize(b,(540,1080),interpolation=cv2.INTER_AREA).astype(np.float32),(0,0),2.5); B=(b.astype(np.float32)+cv2.resize(d,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_CUBIC)).clip(0,255).astype(np.uint8)
    a4=build.big4(g8,B); im1=np.array(Image.fromarray(a4.clip(0,255).astype(np.uint8)).resize((1080,2160),Image.LANCZOS))
    if not day and world in finish.STARS:
        m=finish.smooth_mask(im1,1080/1024)*((cv2.GaussianBlur(depth,(0,0),2)<.02) if depth is not None else 1); a4,pts=finish.stars(a4,cv2.resize(m.astype(np.float32),(2160,4320),interpolation=cv2.INTER_LINEAR),world); out['stars']=len(pts)
    if 'pics' in P: out['kB'],im1=build.pictures(name,a4,dst)
    if 'depth' in P and depth is not None: out['d']=build.save(depth*255,f'{dst}/d/{name}.webp',90,(360,720))
    if 'life' in P: build.movement(world,im1,day,dst,still=getattr(newdepth,'FIG',None))
    if 'film' in P:
        import film; keys,blink=cam.CAM[world]; w,h=film_size; pic=np.array(Image.fromarray(a4.clip(0,255).astype(np.uint8)).resize((1620,3240),Image.LANCZOS)); film.render(f'{dst}/{name}.mp4',pic,cv2.resize(depth,(1620,3240),interpolation=cv2.INTER_LINEAR),world,day,keys,w=w,h=h,blink=blink); out['film']=os.path.getsize(f'{dst}/{name}.mp4')//1024
    print(name,out,flush=True); return im1
def main(world,night=None,day=None,nbig=None,dbig=None,dep='',parts='pics,depth,life',grade=None,dgrade=None,lift=.4,dst=build.G,look=None,film_size=(720,1440)):
    t0=time.time(); P=parts.split(','); depth=depths(world,dep.split(','),build.rgb(night) if night else None) if dep else None; R={}
    if night: R['n']=one(world,False,night,nbig,depth,P,grade,dst,film_size)
    if day: R['d']=one(world,True,day,dbig,depth,P,dgrade,dst,film_size,float(lift))
    if len(R)==2: print('edges',pair.check(R['n'],R['d'],(look or '/tmp/w/look.jpg').replace('.jpg','-edges.jpg')))
    if look:
        T=[]; [T.extend([cv2.resize(build.rgb(f'{build.OLD}/{world}{s}.webp'),(540,1080),interpolation=cv2.INTER_AREA),cv2.resize(R[q],(540,1080),interpolation=cv2.INTER_AREA),np.full((1080,8,3),255,np.uint8)]) for q,s in (('n',''),('d','-day')) if q in R]; Image.fromarray(np.hstack(T)).save(look,quality=92)
    print(round(time.time()-t0,1),'s'); return R
if __name__=='__main__':
    K=dict(a.split('=',1) for a in sys.argv[2:])
    for q in ('grade','dgrade'):
        if q in K: K[q]=tuple(float(v) for v in K[q].split(',')) if K[q]!='0' else None
    main(sys.argv[1],**K)
