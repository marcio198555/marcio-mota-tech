"""python3 collage.py [world ...] : the clay picture of a world with the film characters set on the places of the clay ones -> paint/ref/WORLD[-day].jpg (1080x2160)
RECIPE: world -> list of (cut-out, x of its left side, y of its feet, height, options) ; front = polygons of the old picture that stay in front of them."""
import sys, os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
W='/home/claude/wt/t-worlds/game/assets/worlds'; C='/home/claude/team/worlds/cut'; O='/home/claude/team/worlds/paint/ref'
NIGHT=(.60,.70,.80); DAY=(1.,.99,.96)
RECIPE={
 'forest': dict(put=[('fox',104,2052,345,{}),('teddy',826,2208,396,{}),('owl',806,362,152,{})],
   erase=[[(118,1712),(380,1712),(380,2052),(118,2052)],[(812,1800),(1006,1800),(1006,2160),(850,2160),(812,1990)],[(790,215),(935,215),(935,352),(790,352)]],
   front=[[(-9,1948),(60,1948),(110,1956),(170,1974),(215,1998),(255,2030),(285,2066),(302,2100),(312,2160),(-9,2160)],
          [(349,1996),(354,1965),(372,1938),(400,1919),(430,1910),(462,1914),(492,1929),(515,1953),(528,1985),(530,1997),(545,2010),(556,2040),(540,2050),(510,2055),(508,2130),(465,2140),(462,2058),(455,2125),(405,2125),(404,2052),(406,2030),(412,2004)],
          [(1000,1640),(1080,1640),(1080,2160),(884,2160),(890,2140),(915,2112),(950,2086),(990,2068),(987,2050),(994,1990),(1001,1800)]]),

 'blossom': dict(put=[('koala',640,2078,440,{})], erase=[[(690,1612),(1056,1612),(1056,1735),(992,1750),(992,2080),(700,2080)]]),
 'candy': dict(put=[('frog',28,2012,445,{})], erase=[[(40,1612),(378,1612),(378,2004),(20,2004)]]),
 'glacier': dict(put=[('penguin',465,2152,270,{})], erase=[[(500,1955),(650,1955),(650,2158),(500,2158)]]),
 'rainbow': dict(put=[('unicorn',31,2070,500,{})], erase=[[(48,1560),(325,1560),(325,2070),(48,2070)]]),
 'zen': dict(put=[('panda',83,2114,365,{})], erase=[[(165,1760),(415,1760),(415,2100),(165,2100)]]),
 'lagoon': dict(put=[('crab',508,2062,158,{})], erase=[]),
 'rush': dict(put=[('turtle',20,2062,345,{}),('rabbit',632,1905,236,{})], erase=[[(28,1738),(395,1738),(395,2066),(28,2066)],[(612,1668),(772,1668),(772,1905),(640,1905),(640,1760)],[(150,1716),(345,1716),(345,1795),(150,1795)]],
   patch=[([(158,1786),(162,1766),(204,1755),(204,1738),(218,1722),(246,1720),(266,1734),(284,1723),(310,1726),(326,1744),(324,1765),(338,1772),(338,1790),(250,1774)],-141,26,1.0)]),
 'newyear': dict(put=[('koala',-81,2112,285,{}),('lion',915,2132,310,{}),('catface',262,2102,255,{}),('dogface',735,2176,345,{})],
   erase=[[(0,1850),(110,1850),(110,2110),(0,2110)],[(284,1862),(432,1862),(432,2102),(258,2102),(258,1980),(284,1970)],[(736,1866),(1022,1866),(1022,2020),(968,2030),(968,2160),(806,2160),(806,2030),(736,2020)],[(965,1830),(1080,1830),(1080,2130),(975,2130)],[(785,1770),(945,1770),(945,1895),(785,1895)],[(340,1832),(392,1832),(392,1890),(340,1890)],[(38,1800),(96,1800),(96,1880),(38,1880)],[(985,1772),(1055,1772),(1055,1860),(985,1860)]],
   front=[[(172,1866),(215,1874),(248,1905),(252,1940),(262,1935),(270,1955),(285,1962),(270,1985),(262,2030),(272,2080),(262,2130),(240,2160),(95,2160),(72,2120),(68,2080),(80,2035),(72,1985),(60,1965),(72,1945),(92,1965),(100,1920),(125,1880)]],
   patch=[([(792,1880),(806,1872),(812,1868),(802,1790),(810,1783),(900,1776),(908,1842),(930,1845),(937,1853),(925,1864),(880,1877),(820,1887)],-2,8,1.0),([(352,1882),(366,1845),(370,1838),(378,1838),(384,1884)],-18,-10,1.0),([(44,1872),(60,1822),(64,1808),(78,1808),(80,1822),(88,1874)],-8,-12,1.0),([(994,1850),(1004,1800),(998,1785),(1012,1780),(1022,1795),(1044,1843)],22,-8,1.0)]),
}
# figures of the worlds that were painted large and alone (cutwho.py): they fall back on the square they were cut from (who.py); move = (dx, dy, larger) in the picture 1080 x 2160
WHO={'meadow':[('sheep',{}),('jumper',{})],'desert':[('camel',{})],'volcano':[('dino',{})],'ocean':[('duck',{})],'autumn':[('hedgehog',{})],'winter':[('giraffe',{})],'space':[('mouse',{})],'aurora':[('moose',{})],'crystal':[('mole',{})],
 'jungle':[('chameleon',{})],'peaks':[('yeti',{})],'storm':[('kitten',{})],'daily':[('moon',{})],'reef':[('teapot',{})],'rush':[('watch',{})]}
def square(name):
    import who; x0,y0,x1,y1=who.WHO[name][1]; s=max(x1-x0,y1-y0); return ((x0+x1)/2-s/2)*2,((y0+y1)/2-s/2)*2,s*2
def placed(name,o={}):
    """the painted figure on its place: (picture RGBA, x, y)"""
    x,y,s=square(name); dx,dy,k=o.get('move',(0,0,1)); c=Image.open(f'{C}/who-{name}.png'); t=max(1,round(s*k)); return c.resize((t,t),Image.LANCZOS),round(x+dx-(t-s)/2),round(y+dy-(t-s)/2)
def clay(im,name,grow=7):
    """where the old clay figure stands (cut out by colour): it goes before the new one comes"""
    import who; x0,y0,x1,y1=who.WHO[name][1]; b=cv2.cvtColor(np.array(im.resize((540,1080),Image.LANCZOS)),cv2.COLOR_RGB2BGR); p=26; X0,Y0,X1,Y1=max(0,x0-p),max(0,y0-p),min(540,x1+p),min(1080,y1+p); c=b[Y0:Y1,X0:X1]
    m=np.full(c.shape[:2],cv2.GC_BGD,np.uint8); m[y0-Y0:y1-Y0,x0-X0:x1-X0]=cv2.GC_PR_FGD; cv2.ellipse(m,(int((x0+x1)/2-X0),int((y0+y1)/2-Y0)),(int((x1-x0)*.16),int((y1-y0)*.22)),0,0,360,cv2.GC_FGD,-1); cv2.setRNGSeed(1)
    cv2.grabCut(c,m,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK); k=((m==1)|(m==3)).astype(np.uint8); k=cv2.dilate(cv2.morphologyEx(k,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(grow,grow))); o=np.zeros((1080,540),np.uint8); o[Y0:Y1,X0:X1]=k*255; return o
def poly(size,pts,blur=1.0):
    m=Image.new('L',size,0); d=ImageDraw.Draw(m)
    for p in pts: d.polygon([tuple(q) for q in p],fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur))
def make(world,day):
    n=world+('-day' if day else ''); old=Image.open(f'{W}/{n}.webp').convert('RGB'); im=old.copy(); r=RECIPE.get(world,{})
    if r.get('erase'):  # take the clay figure away first (soft fill from around it)
        m=np.array(poly(im.size,r['erase'],.1))>127; small=cv2.resize(np.array(im),(540,1080),interpolation=cv2.INTER_AREA); ms=cv2.resize(m.astype(np.uint8)*255,(540,1080))
        f=cv2.inpaint(small,cv2.dilate(ms,np.ones((5,5),np.uint8)),5,cv2.INPAINT_TELEA); f=Image.fromarray(cv2.resize(f,(1080,2160),interpolation=cv2.INTER_CUBIC)); im.paste(f,(0,0),poly(im.size,r['erase'],5))
    L=[(a,o) for a,o in WHO.get(world,[]) if os.path.exists(f'{C}/who-{a}.png')]
    if L:
        k=np.zeros((1080,540),np.uint8)
        for a,o in L: k=np.maximum(k,clay(old,a,o.get('grow',7)))
        small=cv2.resize(np.array(im),(540,1080),interpolation=cv2.INTER_AREA); f=cv2.inpaint(small,k,5,cv2.INPAINT_TELEA); f=cv2.GaussianBlur(f,(0,0),2.5); im.paste(Image.fromarray(cv2.resize(f,(1080,2160),interpolation=cv2.INTER_CUBIC)),(0,0),Image.fromarray(cv2.GaussianBlur(cv2.resize(k,(1080,2160)),(0,0),3)))
    for a,o in L:
        c,x,y=placed(a,o); t=o.get('tint',DAY if day else NIGHT); v=np.array(c).astype(np.float32); v[...,:3]*=np.array(t,np.float32); c=Image.fromarray(v.clip(0,255).astype(np.uint8),'RGBA'); im.paste(c,(x,y),c)
    for name,x,feet,h,o in r.get('put',[]):
        c=Image.open(f'{C}/{name}.png'); a=np.array(c)[...,3]; a=cv2.erode(a,np.ones((5,5),np.uint8)); c.putalpha(Image.fromarray(a))
        if o.get('flip'): c=c.transpose(Image.FLIP_LEFT_RIGHT)
        c=c.resize((max(1,round(c.width*h/c.height)),h),Image.LANCZOS)
        if o.get('turn'): c=c.rotate(o['turn'],resample=Image.BICUBIC,expand=True)
        t=o.get('tint',DAY if day else NIGHT); v=np.array(c).astype(np.float32); v[...,:3]*=np.array(t,np.float32); c=Image.fromarray(v.clip(0,255).astype(np.uint8),'RGBA'); im.paste(c,(x,feet-c.height),c)
    if r.get('front'): im.paste(old,(0,0),poly(im.size,r['front']))
    for pts,dx,dy,k in r.get('patch',[]):
        m=poly(im.size,[pts]); xs=[q[0] for q in pts]; ys=[q[1] for q in pts]; b=(min(xs)-4,min(ys)-4,max(xs)+4,max(ys)+4); c=old.crop(b); mm=m.crop(b)
        if k!=1: c=c.resize((round(c.width*k),round(c.height*k)),Image.LANCZOS); mm=mm.resize(c.size,Image.LANCZOS)
        im.paste(c,(b[0]+dx,b[1]+dy),mm)
    im.save(f'{O}/{n}.jpg',quality=95,subsampling=0); return im
def figures(world):
    """the outlines of the film characters in the collage: list of (name, mask 2160x1080 bool, y of the feet)"""
    r=RECIPE.get(world,{}); L=[]; f=np.array(poly((1080,2160),r['front']))>127 if r.get('front') else np.zeros((2160,1080),bool)
    for name,x,feet,h,o in r.get('put',[]):
        c=Image.open(f'{C}/{name}.png'); a=c.split()[3].resize((max(1,round(c.width*h/c.height)),h),Image.LANCZOS); m=Image.new('L',(1080,2160),0); m.paste(a,(x,feet-h)); L.append((name,(np.array(m)>127)&~f,feet))
    for a,o in WHO.get(world,[]):
        if os.path.exists(f'{C}/who-{a}.png'): c,x,y=placed(a,o); m=Image.new('L',(1080,2160),0); m.paste(c.split()[3],(x,y)); q=(np.array(m)>127)&~f; L.append((a,q,int(np.where(q.any(1))[0].max()) if q.any() else 2159))
    return L
if __name__=='__main__':
    for w in sys.argv[1:] or RECIPE: make(w,False); make(w,True); print(w)
