"""python3 sketch.py [world ...] : the reference for the painter: the old picture as a rough colour sketch (forms, light and composition stay, the clay surface goes), the film characters sharp in it -> paint/ref/WORLD-k.jpg"""
import cv2, numpy as np, sys, os
from PIL import Image
sys.path.insert(0,'/home/claude/team/worlds'); import collage
R='/home/claude/team/worlds/paint/ref/'
def sketch(name, sp=14, sr=34, W=540, last=11):
    im=np.array(Image.open(R+name+'.jpg').convert('RGB')); b=cv2.cvtColor(cv2.resize(im,(W,2*W),interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR)
    m=cv2.pyrMeanShiftFiltering(b,sp,sr,maxLevel=2); m=cv2.cvtColor(cv2.medianBlur(m,9),cv2.COLOR_BGR2RGB); m=cv2.medianBlur(cv2.resize(m,(1080,2160),interpolation=cv2.INTER_CUBIC),last)
    for n,q,f in collage.figures(name): k=cv2.GaussianBlur(q.astype(np.float32),(0,0),1.5)[...,None]; m=(m*(1-k)+im*k).astype(np.uint8)
    return m
if __name__=='__main__':
    for w in sys.argv[1:]: Image.fromarray(sketch(w)).save(R+w+'-k.jpg',quality=94,subsampling=0); print(w)
