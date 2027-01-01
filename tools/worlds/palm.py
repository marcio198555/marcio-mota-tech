"""palm(d, foot, top, k) : a rough palm with long hanging leaves for a repair (d: touch.Draw on a picture 768 wide)"""
import math, numpy as np
def leaf(d,x,y,ang,L,g,wd,col,k=1):
    n=34; P=[(x+L*t*math.cos(ang),y-L*t*math.sin(ang)+g*t*t) for t in np.linspace(0,1,n)]
    for i in range(3,n):
        q=math.atan2(P[i][1]-P[i-1][1],P[i][0]-P[i-1][0]); l=wd*math.sin(math.pi*min(1,.15+.85*i/n))**.6
        for s in (1,-1): e=q+s*.95; d.curve([P[i],(P[i][0]+l*math.cos(e),P[i][1]+l*math.sin(e)+l*.35)],2.4*k,[int(c*(1.1 if s*math.cos(q)<0 else .82)) for c in col],.7)
    d.curve(P,2.4*k,[min(255,int(c*1.25)) for c in col],.6)
def palm(d,foot,top,k=1,trunk=(140,106,76),G=(36,108,84),D=(24,80,66)):
    (x0,y0),(x1,y1)=foot,top; mx,my=(x0+x1)/2+(x0-x1)*.12,(y0+y1)/2; w=26*k; d.blob([(x0-w*1.3,y0),(mx-w*.8,my),(x1-w*.45,y1),(x1+w*.45,y1),(mx+w*.8,my),(x0+w*1.2,y0)],trunk,2); d.blob([(x0+w*.6,y0),(mx+w*.35,my),(x1+w*.15,y1),(x1+w*.45,y1),(mx+w*.8,my),(x0+w*1.2,y0)],[int(c*.72) for c in trunk],3*k)
    for ang,L,g,wd,c in ((3.15,140,200,32,D),(2.85,190,190,32,D),(.3,170,170,32,D),(1.0,150,70,32,D),(1.8,160,36,32,D),(0,150,190,32,D),(2.65,205,150,34,G),(2.35,195,96,34,G),(2.05,170,50,34,G),(1.45,140,30,30,G),(.7,180,110,32,G),(3.3,110,190,28,G),(.45,190,140,32,G)): leaf(d,x1,y1,ang,L*k,g*k,wd*k,c,k)
