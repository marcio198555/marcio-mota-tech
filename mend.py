"""python3 mend.py PICTURE REPAINTED X0 Y0 SIDE : sets a repainted square back into the picture: only what has changed, in the colours of the picture, with soft edges (all in pixels of the picture)"""
import sys, numpy as np, cv2
from PIL import Image
p,r=sys.argv[1:3]; x,y,s=(int(round(float(v))) for v in sys.argv[3:6]); P=np.array(Image.open(p).convert('RGB')).astype(np.float32); C=P[y:y+s,x:x+s]; R=np.array(Image.open(r).convert('RGB').resize((s,s),Image.LANCZOS)).astype(np.float32); b=lambda a,k: cv2.GaussianBlur(a,(0,0),k)
for it in range(2):
    d=np.abs(b(R,2.2)-b(C,2.2)).max(2); u=d<(26 if it==0 else 16)
    if u.mean()>.12:
        for c in range(3): k,o=np.polyfit(R[...,c][u],C[...,c][u],1); R[...,c]=R[...,c]*np.clip(k,.75,1.33)+(o if .75<=k<=1.33 else C[...,c][u].mean()-R[...,c][u].mean()*np.clip(k,.75,1.33))
d=np.abs(b(R,1.6)-b(C,1.6)).max(2); m=(d>17).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)); n,l,st,_=cv2.connectedComponentsWithStats(m); m=np.isin(l,[i for i in range(1,n) if st[i,4]>s*s*.0009]).astype(np.uint8)
q=max(3,s//40); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*q+1,2*q+1))); m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*q+1,2*q+1))).astype(np.float32); m=b(m,q*.6)
H,W=P.shape[:2]; e=max(6,s*.06); g=np.arange(s,dtype=np.float32); L=np.minimum((g if x>0 else g+1e3)/e,((s-1-g) if x+s<W else g*0+1e3)/e).clip(0,1); T=np.minimum((g if y>0 else g+1e3)/e,((s-1-g) if y+s<H else g*0+1e3)/e).clip(0,1); m=(m*L[None]*T[:,None])[...,None].clip(0,1)
P[y:y+s,x:x+s]=C*(1-m)+R*m; Image.fromarray(P.clip(0,255).round().astype(np.uint8)).save(p); print('changed',round(float(m.mean()),3),'of the square',(x,y,s))
