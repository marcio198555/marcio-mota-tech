"""python3 depth.py IN OUT : distances of a picture (white = near) with Depth Anything V2 small (Apache 2.0), in tiles for fine edges"""
import sys, numpy as np, cv2, onnxruntime as ort
from PIL import Image
s=ort.InferenceSession('m/depth.onnx',providers=['CPUExecutionProvider']); inp=s.get_inputs()[0].name
im=np.array(Image.open(sys.argv[1]).convert('RGB')); M=np.array([.485,.456,.406],np.float32); S=np.array([.229,.224,.225],np.float32)
def run(a,w,h):
    x=cv2.resize(a,(w,h),interpolation=cv2.INTER_CUBIC).astype(np.float32)/255; x=((x-M)/S).transpose(2,0,1)[None]
    d=s.run(None,{inp:x})[0]; d=np.squeeze(d); return cv2.resize(d,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC)
H,W=im.shape[:2]; r=H/W; w=14*37; h=int(round(w*r/14))*14; a=run(im,w,h); b=run(im,w*2,h*2)
lo,hi=np.percentile(a,.5),np.percentile(a,99.5); print('time ok',a.shape,lo,hi)
for n,d in (('a',a),('b',b)):
    lo,hi=np.percentile(d,.2),np.percentile(d,99.8); Image.fromarray((np.clip((d-lo)/(hi-lo),0,1)*255).astype(np.uint8)).save(sys.argv[2].replace('.png',f'-{n}.png'))
