"""python3 who.py : the figures of the worlds that have no film picture yet, cut large out of the old 4K pictures (square) -> paint/ref/who/NAME.jpg ; boxes in a picture 540 x 1080"""
from PIL import Image
G='/home/claude/wt/t-worlds/game/assets/worlds/4k'
WHO={'sheep':('meadow-day',(24,845,238,1078)),'jumper':('meadow-day',(368,46,498,214)),'hedgehog':('autumn-day',(0,722,250,1040)),'giraffe':('winter-day',(338,775,455,1050)),'duck':('ocean-day',(268,838,514,1044)),
'mouse':('space-day',(80,845,205,1008)),'moose':('aurora-day',(268,742,522,1048)),'mole':('crystal-day',(66,800,262,1042)),'camel':('desert-day',(28,856,392,1080)),'chameleon':('jungle-day',(10,745,242,1040)),'yeti':('peaks-day',(286,785,536,1024)),
'kitten':('storm-day',(292,628,540,1036)),'dino':('volcano-day',(56,842,262,1080)),'moon':('daily',(148,760,398,1080)),'sun':('daily-day',(100,790,476,1080)),'teapot':('reef-day',(0,778,242,1042)),'watch':('rush-day',(366,822,536,1030)),'castle':('lagoon-day',(8,790,240,1060)),'bat':('crystal-day',(30,0,145,178))}
if __name__=='__main__':
    T=[]
    for n,(w,(x0,y0,x1,y1)) in WHO.items():
        im=Image.open(f'{G}/{w}.webp').convert('RGB'); k=im.width/540; s=max(x1-x0,y1-y0); cx,cy=(x0+x1)/2,(y0+y1)/2; a=[cx-s/2,cy-s/2]; o=Image.new('RGB',(round(s*k),)*2,'white')
        b=[max(0,a[0]),max(0,a[1]),min(540,a[0]+s),min(1080,a[1]+s)]; o.paste(im.crop([round(v*k) for v in b]),(round((b[0]-a[0])*k),round((b[1]-a[1])*k))); o.resize((1024,1024),Image.LANCZOS).save(f'paint/ref/who/{n}.jpg',quality=93); T.append(o.resize((250,250),Image.LANCZOS))
    s=Image.new('RGB',(7*254,3*254),'white'); [s.paste(t,(i%7*254,i//7*254)) for i,t in enumerate(T)]; s.save('/tmp/w/who.jpg',quality=88); print(len(T))
