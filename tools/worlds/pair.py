"""python3 pair.py NIGHT DAY [OUT.jpg] : the check of the edges. Do the shapes of the night stay on their place by day (the game fades between the two)? And is the picture sharp where it should be?
Overlay: red = edges that only the night has, blue = only the day, white = both. Numbers: share of the night's strong edges that the day has within 3 px of 1080; how far the parts of the picture have moved (median, worst tenth)."""
import sys, numpy as np, cv2
from PIL import Image
def edges(a):
    g=cv2.GaussianBlur(a.astype(np.float32),(0,0),1.6); lab=cv2.cvtColor((g/255).clip(0,1).astype(np.float32),cv2.COLOR_RGB2LAB); m=np.zeros(a.shape[:2],np.float32)
    for c in range(3):
        x=lab[...,c]; e=np.hypot(cv2.Sobel(x,cv2.CV_32F,1,0,ksize=3),cv2.Sobel(x,cv2.CV_32F,0,1,ksize=3))/8; lo=cv2.GaussianBlur(e,(0,0),40)+.35; m=np.maximum(m,e/lo)
    return m
def check(n,d,out=None):
    n=np.array(Image.fromarray(n).resize((1080,2160),Image.LANCZOS)); d=np.array(Image.fromarray(d).resize((1080,2160),Image.LANCZOS)); a,b=edges(n),edges(d); A,B=(a>1.9),(b>1.9); k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)); near=lambda x: cv2.dilate(x.astype(np.uint8),k)>0
    both=(A&near(B)).sum()/max(1,A.sum()); back=(B&near(A)).sum()/max(1,B.sum()); S=[]
    for y in range(60,2160-60,72):
        for x in range(60,1080-60,72):
            p=a[y-56:y+56,x-56:x+56]; q=b[y-56:y+56,x-56:x+56]
            if p.shape!=(112,112) or (p>1.9).mean()<.03 or (q>1.5).mean()<.02: continue
            w=cv2.createHanningWindow((112,112),cv2.CV_32F); (dx,dy),r=cv2.phaseCorrelate(np.minimum(p,6),np.minimum(q,6),w)
            if r>.06: S.append((np.hypot(dx,dy),x,y))
    s=np.array([v[0] for v in S]) if S else np.zeros(1); r=dict(kept=round(float(both),3),new=round(1-float(back),3),moved=round(float(np.median(s)),1),worst=round(float(np.percentile(s,90)),1),parts=len(S))
    if out:
        A2,B2=near(A),near(B); o=np.zeros((2160,1080,3),np.uint8)+18; o[A&~B2]=(255,60,40); o[B&~A2]=(60,120,255); o[A&B2]=(235,235,235); im=np.hstack([n,d,o]); Image.fromarray(im).resize((im.shape[1]//2,1080),Image.LANCZOS).save(out,quality=90)
    return r
def crisp(a):
    """how fine the finest tenth of the picture is: strength of the smallest details (1 px) against the next ones (2 px)"""
    g=cv2.cvtColor(a,cv2.COLOR_RGB2GRAY).astype(np.float32); f1=g-cv2.GaussianBlur(g,(0,0),.8); f2=cv2.GaussianBlur(g,(0,0),.8)-cv2.GaussianBlur(g,(0,0),1.6); e1=cv2.GaussianBlur(f1*f1,(0,0),12); e2=cv2.GaussianBlur(f2*f2,(0,0),12); m=e2>np.percentile(e2,85); return round(float(np.sqrt(e1[m].mean()/max(e2[m].mean(),1e-6))),3)
if __name__=='__main__':
    n,d=(np.array(Image.open(p).convert('RGB')) for p in sys.argv[1:3]); print(check(n,d,sys.argv[3] if len(sys.argv)>3 else None),'crisp',crisp(n),crisp(d))
