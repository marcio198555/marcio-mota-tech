"""python3 bring.py WORLD NIGHT DAY [grade=.45,.25] [dgrade=.35,.3] [look=OUT.jpg] : an accepted pair becomes the world of the game (worktree t-worlds).
NIGHT, DAY: names of the tasks (out/NIGHT/NIGHT.webp). Enlarged ones: out/NIGHT-big, distances: out/NIGHT/NIGHT-z-b.png. The finished 4K pictures and distances also go to paint/ref/fin, where the films are made from."""
import sys, os, shutil, glob
sys.path[:0]=['/home/claude/team/worlds','/home/claude/team/worlds/film']
import accept2, build
O='/home/claude/team/worlds/out'; F='/home/claude/team/worlds/paint/ref/fin'
def find(n,ext='.webp'):
    a=f'/home/claude/team/worlds/paint/ref/acc/{n}.webp'
    if ext=='.webp' and os.path.exists(a): return a
    for p in (f'{O}/{n}/{n}{ext}',*glob.glob(f'{O}/*/{n}{ext}')):
        if os.path.exists(p): return p
def main(world,n,d,**K):
    big=lambda i: find(i+'-big'); z=[p for p in (find(n,'-z-b.png'),find(d,'-z-b.png')) if p]; assert z,'no distances'
    print('raw',find(n),find(d),'big',big(n),big(d),'distances',len(z)); R=accept2.main(world,night=find(n),day=find(d),nbig=big(n),dbig=big(d),dep=','.join(z),**K); os.makedirs(F,exist_ok=True)
    for s in ('','-day'): shutil.copy(f'{build.G}/4k/{world}{s}.webp',f'{F}/{world}{s}.webp'); import numpy as np; from PIL import Image; Image.fromarray((accept2.depths(world,z,build.rgb(find(n)))*255).astype(np.uint8)).resize((540,1080),Image.LANCZOS).save(f'{F}/{world}{s}-z.png')
    face(world); build.lists(); return R
FACE={'forest':(.193,.50,.27),'lagoon':(.57,.66,.17),'meadow':(.305,.385,.20),'winter':(.30,.50,.36)}   # by hand; all others from the place of the head (life.py)
def face(world):
    import subprocess, life
    h=life.L[world].get('head'); f=FACE.get(world) or (h and (round(h[0]/540,3),round(min(.82,max(.2,(2*h[1]-1587.6)/540)),3),round(max(.17,h[2]*2.7/540),3)))
    if f: subprocess.run(['python3','/home/claude/team/worlds/faces.py',f'{world}={f[0]},{f[1]},{f[2]}'],stdout=subprocess.DEVNULL)
def lids(world,ids):
    """the closed eyes: only what the lids change, for the blink (e/NAME.webp, tools/worlds/eyes.json). ids: tasks of night and day"""
    import json, numpy as np, cv2
    from PIL import Image
    J='/home/claude/wt/t-worlds/tools/worlds/eyes.json'; os.makedirs(os.path.dirname(J),exist_ok=True); E=json.load(open(J)) if os.path.exists(J) else {}; os.makedirs(f'{build.G}/e',exist_ok=True)
    M=None
    for s,i in zip(('','-day'),ids):
        p=find(i+'-eyes'); name=world+s
        if not p: print('no eyes yet for',name); continue
        x,y,w,h=(float(v) for v in open(p.replace('.webp','.txt')).read().split()); a=np.array(Image.open(f'{build.G}/{name}.webp').convert('RGB')); H,W=a.shape[:2]; o=a[round(y*H):round((y+h)*H),round(x*W):round((x+w)*W)]; q=build.eyelids(o,np.array(Image.open(p).convert('RGB')),None,*LID.get(world,()),mask=M)
        if q is None: print('no lids found for',name); continue
        M=q[...,3] if s=='' else M; k=np.dstack([q[...,:3].clip(0,255),q[...,3]*255]).round().astype(np.uint8); Image.fromarray(k,'RGBA').resize((256,256),Image.LANCZOS).save(f'{build.G}/e/{name}.webp',quality=86,method=6); E[name]=[round(v,4) for v in (x,y,w,h)]; print('lids',name,round(float(q[...,3].mean()),3))
    json.dump(E,open(J,'w'),indent=0,sort_keys=True); build.lists()
LID={'lagoon':((.5,.30),.30)}
def films(world):
    """the films came back: into the game, with their first picture and their sound"""
    import subprocess
    for s in ('','-day'):
        p=find(world+s,'.mp4'); assert p,world+s; shutil.copy(p,f'{build.G}/{world}{s}.mp4'); subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-frames:v','1','/tmp/w/first.png'],check=True); from PIL import Image; os.makedirs(f'{build.G}/f',exist_ok=True); Image.open('/tmp/w/first.png').convert('RGB').resize((54,108),Image.LANCZOS).save(f'{build.G}/f/{world}{s}.webp',quality=80,method=6)
    build.lists()
if __name__=='__main__':
    if sys.argv[1]=='films': [films(w) for w in sys.argv[2:]]
    elif sys.argv[1]=='lids': lids(sys.argv[2],sys.argv[3:5])
    else:
        K=dict(a.split('=',1) for a in sys.argv[4:]); [K.__setitem__(q,tuple(float(v) for v in K[q].split(',')) if K[q]!='0' else None) for q in ('grade','dgrade') if q in K]; main(sys.argv[1],sys.argv[2],sys.argv[3],**K)
