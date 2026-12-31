"""python3 film/run.py NAME ... : the opening films from the finished pictures ref/fin/NAME.webp (4K) and their distances ref/fin/NAME-z.png -> out/NAME.mp4, out/NAME-film.jpg (pictures of the flight)"""
import sys, os, time, numpy as np, cv2
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import film, cam
from PIL import Image
for n in sys.argv[1:]:
    t=time.time(); w=n.replace('-day',''); keys,blink=cam.CAM[w]; pic=np.array(Image.open(f'ref/fin/{n}.webp').convert('RGB').resize((1620,3240),Image.LANCZOS)); d=np.array(Image.open(f'ref/fin/{n}-z.png').convert('L')).astype(np.float32)/255; d=cv2.resize(d,(1620,3240),interpolation=cv2.INTER_CUBIC).clip(0,1)
    film.render(f'out/{n}.mp4',pic,d,w,n.endswith('-day'),keys,w=720,h=1440,blink=blink,sheet=f'out/{n}-film.jpg'); print(n,os.path.getsize(f'out/{n}.mp4')//1024,'kB',round(time.time()-t),'s',flush=True)
