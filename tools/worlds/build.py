"""python3 build.py WORLD [night|day|both] raw=PATH big=PATH [parts=pics,depth,life,film] [dst=game/assets/worlds]
From one painted picture everything the game needs: 4k/ (2160x4320), 1080x2160, t/ (ground, for cards and portraits), c/ (curtain), d/ (distances), l/ (what moves), e/ (eyes shut), f/ (first picture of the film), NAME.mp4"""
import os, sys, numpy as np, cv2, subprocess
from PIL import Image
sys.path.insert(0,'/home/claude/team/worlds'); sys.path.insert(0,'/home/claude/team/worlds/film')
import finish, life
OLD='/home/claude/team/worlds/old'       # the clay pictures and their distances, kept
G='/home/claude/wt/t-worlds/game/assets/worlds'
rgb=lambda p: np.array(Image.open(p).convert('RGB'))
def big4(raw,big):
    """2160 x 4320 from the enlarged picture, skies from the painted one (truly smooth)"""
    W,H=2160,4320; m=finish.smooth_mask(raw,raw.shape[1]/1024); M=cv2.resize(m,(W,H),interpolation=cv2.INTER_CUBIC).clip(0,1)
    a=np.array(Image.fromarray(big if big is not None else raw).resize((W,H),Image.LANCZOS)).astype(np.float32)
    k=raw.shape[1]/1024; w=m[...,None]; r=raw.astype(np.float32); s=cv2.GaussianBlur(r*w,(0,0),9*k)/np.maximum(cv2.GaussianBlur(m,(0,0),9*k),1e-3)[...,None]
    s=cv2.resize(s,(W,H),interpolation=cv2.INTER_CUBIC); g=np.random.default_rng(1).normal(0,1,(H,W)).astype(np.float32); g=cv2.GaussianBlur(g,(0,0),1.1); g*=.62/g.std(); return a*(1-M[...,None])+(s+g[...,None])*M[...,None]
def save(a,p,q,size=None):
    im=Image.fromarray(a.clip(0,255).round().astype(np.uint8)) if isinstance(a,np.ndarray) else a
    if size: im=im.resize(size,Image.LANCZOS)
    os.makedirs(os.path.dirname(p),exist_ok=True); im.save(p,quality=q,method=6); return os.path.getsize(p)//1024
def pictures(name,a4,dst=G):
    """a4: float 4320x2160"""
    kb={}; im4=Image.fromarray(a4.clip(0,255).round().astype(np.uint8)); im=im4.resize((1080,2160),Image.LANCZOS)
    kb['4k']=save(im4,f'{dst}/4k/{name}.webp',80); kb['1080']=save(im,f'{dst}/{name}.webp',84)
    low=int(2160*.985); kb['t']=save(im.crop((0,low-540,1080,low)),f'{dst}/t/{name}.webp',82,(720,360))
    s=cv2.resize(np.array(im),(180,360),interpolation=cv2.INTER_AREA).astype(np.float32); s=cv2.GaussianBlur(s,(0,0),7,borderType=cv2.BORDER_REPLICATE)*.88+np.random.default_rng(5).normal(0,.5,(360,180,3)); kb['c']=save(s,f'{dst}/c/{name}.webp',82); return kb,np.array(im)
def distances(world, img1080, day, dst=G, collage_figs=True):
    import newdepth, collage
    name=world+('-day' if day else ''); old=np.array(Image.open(f'{OLD}/d/{name}.webp').convert('L')).astype(np.float32)/255
    d,items=newdepth.make(img1080,old,collage.figures(world) if collage_figs else ()); save(d*255,f'{dst}/d/{name}.webp',90,(360,720)); return d,items
def movement(world, img1080, day, dst=G, still=None):
    name=world+('-day' if day else ''); m=life.masks(world,img1080,day,still=still); im=Image.fromarray(m); os.makedirs(f'{dst}/l',exist_ok=True); im.save(f'{dst}/l/{name}.webp',quality=80,method=6); return m
def eyelids(open_, shut, place, r=(.5,.46), keep=.62, mask=None):
    """open_ / shut: the same square of the picture, eyes open and shut (RGB, same size). -> RGBA 0..1 patch (only what the lids change), or None"""
    n=384; a=cv2.resize(open_,(n,n),interpolation=cv2.INTER_AREA).astype(np.float32); b=cv2.resize(shut,(n,n),interpolation=cv2.INTER_AREA).astype(np.float32)
    # the second painting may have moved by a hair and may be a little lighter: both are taken back
    ga,gb=finish.lum(a),finish.lum(b); W=np.eye(2,3,dtype=np.float32)
    try: _,W=cv2.findTransformECC(ga/255,gb/255,W,cv2.MOTION_EUCLIDEAN,(cv2.TERM_CRITERIA_EPS|cv2.TERM_CRITERIA_COUNT,60,1e-5),None,5); b=cv2.warpAffine(b,W,(n,n),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
    except cv2.error: pass
    lo=lambda x: cv2.GaussianBlur(x,(0,0),26); y,x=np.mgrid[0:n,0:n]/n; e=np.hypot((x-r[0])/keep,(y-r[1])/keep*1.15)
    df=cv2.GaussianBlur(np.abs(b-a).max(2),(0,0),2.5); far=(df<16).astype(np.float32); k=(lo(a*far[...,None])/np.maximum(lo(far),.05)[...,None]+4)/(lo(b*far[...,None])/np.maximum(lo(far),.05)[...,None]+4); b=b*np.clip(k,.8,1.25)
    df=cv2.GaussianBlur(np.abs(b-a).max(2),(0,0),2.0)*(e<1); hot=(df>30).astype(np.uint8); hot=cv2.morphologyEx(hot,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(23,23)))
    c,lab,st,_=cv2.connectedComponentsWithStats(hot,8); m=np.zeros((n,n),np.uint8)
    for i in sorted(range(1,c),key=lambda i:-st[i,4])[:4]:
        if st[i,4]>n*n*.004: m[lab==i]=1
    if mask is not None: return np.dstack([b,cv2.resize(mask,(n,n))])   # the lids of the night picture show where the lids are
    if m.sum()<n*n*.006: return None
    m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))).astype(np.float32); m=cv2.GaussianBlur(m,(0,0),3.2); return np.dstack([b,m])
def lists(dst=G,src='/home/claude/wt/t-worlds/game/src'):
    """films-list.ts from what lies in the folders"""
    import glob, json
    b=lambda p: sorted(os.path.splitext(os.path.basename(f))[0] for f in glob.glob(f'{dst}/{p}')); q=lambda a: '['+', '.join(f"'{x}'" for x in a)+']'; eyes=json.load(open(f'{dst}/../../../tools/worlds/eyes.json')) if os.path.exists(f'{dst}/../../../tools/worlds/eyes.json') else {}
    L=[]
    for n in b('l/*.webp'):
        w=n.replace('-day',''); r=life.L[w]; it=[]
        if n in eyes and os.path.exists(f'{dst}/e/{n}.webp'): it.append('eyes: ['+', '.join(f'{v:.4f}'.rstrip('0') for v in eyes[n])+']')
        if r.get('chest'): x,y,a,c=r['chest']; it.append(f'chest: [{x/540:.4f}, {y/1080:.4f}, {a/540:.4f}, {c/1080:.4f}]')
        L.append(f"  '{n}': {{ {', '.join(it)} }}," if it else f"  '{n}': {{}},")
    open(f'{src}/films-list.ts','w').write(f"""// Written by tools/worlds/build.py: the films of the worlds that are in assets/worlds.
export const FILMS: readonly string[] = {q(b('*.mp4'))};
/** Worlds whose picture has a distance picture next to it (assets/worlds/d/<name>.webp): they have depth on the home screen. */
export const DEEP: readonly string[] = {q(b('d/*.webp'))};
/** Worlds with a picture in 4K (assets/worlds/4k/<name>.webp, 2160 x 4320) for screens that can show it. */
export const FINE: readonly string[] = {q(b('4k/*.webp'))};
/** 5.0: worlds that live (assets/worlds/l/<name>.webp: what wind, water and light move): the place of the eyes of their figure (assets/worlds/e/<name>.webp, shut) and of its chest: x, y, width, height of the picture; x, y, half width, half height. */
export const LIVES: Readonly<Record<string, {{ eyes?: readonly [number, number, number, number]; chest?: readonly [number, number, number, number] }}>> = {{
{chr(10).join(L)}
}};
""")
