"""End cards of the Shorts with the new store name, in the language of the film: tools/film/{riddle,pure}-end[-xx].jpg"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
F='/home/claude/wt/film/tools/film'
W={'':('Arrow Puzzle 3D','Free on Google Play'),'-fr':('Jeu de flèches 3D','Gratuit sur Google Play'),'-pt':('Jogo de Setas 3D','Grátis no Google Play'),'-ja':('矢印パズル 3D','Google Playで無料')}
import sys
if len(sys.argv)>1: W={k:v for k,v in W.items() if k in sys.argv[1:]}  # only these: python3 ends.py -ja
JA=False  # Baloo has no Japanese signs
def font(px,w=800):
    if JA: return ImageFont.truetype(f'{F}/fonts/MPLUSRounded1c-Black.ttf',round(px*.86))
    f=ImageFont.truetype(f'{F}/fonts/Baloo2.ttf',round(px)); f.set_variation_by_axes([w]); return f
def fit(d,text,px,w,room):
    while d.textlength(text,font=font(px,w))>room: px-=1
    return font(px,w)
S=2
def button(im,box,top,low,edge,text,color,px,lift):
    """a pill with an edge below, drawn twice as large and made small"""
    x0,y0,x1,y1=box; w,h=x1-x0,y1-y0; lay=Image.new('RGBA',((w+40)*S,(h+40)*S),(0,0,0,0)); d=ImageDraw.Draw(lay)
    d.rounded_rectangle((20*S,(20+lift)*S,(20+w)*S,(20+h+lift)*S),h*S//2,fill=edge)
    g=np.zeros((h*S,w*S,3),'f4'); y=np.linspace(0,1,h*S)[:,None,None]; g[:]=np.array(top)*(1-y)+np.array(low)*y
    m=Image.new('L',(w*S,h*S),0); ImageDraw.Draw(m).rounded_rectangle((0,0,w*S-1,h*S-1),h*S//2,fill=255); lay.paste(Image.fromarray(g.astype('u1')),(20*S,20*S),m)
    d=ImageDraw.Draw(lay); f=fit(d,text,px*S,800,(w-90)*S); d.text(((20+w/2)*S,(20+h/2+4)*S),text,font=f,fill=color,anchor='mm')
    im.alpha_composite(lay.resize((w+40,h+40),Image.LANCZOS),(x0-20,y0-20))
base=Image.open('riddle-end-old.jpg').convert('RGB'); a=np.asarray(base).astype('f4')
# the old line of words goes: the sky is a smooth fade, taken from both sides row by row
y0,y1,x0,x1=376,474,172,906; L=np.median(a[y0:y1,140:172],axis=1); R=np.median(a[y0:y1,906:938],axis=1)
from numpy import linspace
u=linspace(0,1,x1-x0)[None,:,None]; k=np.ones(9)/9
L=np.stack([np.convolve(np.pad(L[:,c],4,'edge'),k,'valid') for c in range(3)],1); R=np.stack([np.convolve(np.pad(R[:,c],4,'edge'),k,'valid') for c in range(3)],1)
sky=L[:,None]*(1-u)+R[:,None]*u; sky+=np.random.default_rng(3).normal(0,1.1,sky.shape); m=np.zeros((1920,1080),'f4'); m[y0+8:y1,x0+10:x1-10]=1; m=np.asarray(Image.fromarray((m*255).astype('u1')).filter(ImageFilter.GaussianBlur(5))).astype('f4')/255
b=a.copy(); b[y0:y1,x0:x1]=sky; a=a*(1-m[...,None])+b*m[...,None]
for lang,(name,free) in W.items():
    JA=lang=='-ja'
    im=Image.fromarray(a.clip(0,255).astype('u1')).convert('RGBA'); lay=Image.new('RGBA',(1080*S,130*S),(0,0,0,0)); d=ImageDraw.Draw(lay); f=fit(d,name,76*S,800,700*S)
    d.text((540*S,69*S),name,font=f,fill='#12174a',anchor='mm',stroke_width=9*S,stroke_fill='#12174a'); d.text((540*S,63*S),name,font=f,fill='#ffffff',anchor='mm',stroke_width=8*S,stroke_fill='#1b2160')
    im.alpha_composite(lay.resize((1080,130),Image.LANCZOS),(0,358)); button(im,(172,478,908,590),(249,210,104),(236,184,74),(185,134,42,255),free,'#2a2140',62,8)
    im.convert('RGB').save(f'{F}/riddle-end{lang}.jpg',quality=94)
    p=Image.open('pure-end-old.jpg').convert('RGB'); q=np.asarray(p).astype('f4').copy(); z=q[480:760].copy(); fill=(q[470:478].mean((0,1))[None,None]*(1-np.linspace(0,1,280)[:,None,None])+q[752:760,:200].mean((0,1))[None,None]*np.linspace(0,1,280)[:,None,None])
    mm=np.zeros((280,1080),'f4'); mm[14:270,150:930]=1; mm=np.asarray(Image.fromarray((mm*255).astype('u1')).filter(ImageFilter.GaussianBlur(6))).astype('f4')/255; q[480:760]=z*(1-mm[...,None])+fill*mm[...,None]; im=Image.fromarray(q.clip(0,255).astype('u1')).convert('RGBA')
    d=ImageDraw.Draw(im); d.text((540,560),name,font=fit(d,name,72,700,760),fill='#ffffff',anchor='mm'); f=font(56,800); w=round(d.textlength(free,font=f)+130); button(im,((1080-w)//2,630,(1080+w)//2,742),(249,212,128),(240,196,96),(150,108,34,255),free,'#2a1d00',56,5)
    im.convert('RGB').save(f'{F}/pure-end{lang}.jpg',quality=94)
sh=Image.new('RGB',(6*360,640)); i=0
for n in ('riddle-end','pure-end'):
    for l in W: sh.paste(Image.open(f'{F}/{n}{l}.jpg').resize((360,640),Image.LANCZOS),(i*360,0)); i+=1
sh.save('/tmp/ends-new.jpg',quality=92)
