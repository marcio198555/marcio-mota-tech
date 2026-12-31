"""The face of a toy, large, in several states: python3 face.py KEY OUT [x0 y0 x1 y1 as shares of the picture]"""
import subprocess, sys; from PIL import Image
key, out = sys.argv[1:3]; c = [float(x) for x in sys.argv[3:7]] or [.22, .18, .78, .62]; W = sys.argv[7:] or [f'{key}:0', f'{key}:0:0:sing', f'{key}:0:0:shut', f'{key}:35']
print(subprocess.run(['python3', '/home/claude/v5/toyview.py', '/tmp/face_.jpg', *W, 'ms=2500', 'dsf=3', 'w=420', 'h=560', 'dist=/tmp/distM'], capture_output=True, text=True).stdout[-600:])
im = Image.open('/tmp/face_.jpg'); w, h = im.size; n = len(W); S = w // n; tw = 480; th = round(tw * (h * (c[3] - c[1])) / (S * (c[2] - c[0]))); o = Image.new('RGB', (n * (tw + 6), th))
for i in range(n): o.paste(im.crop((i * S + int(S * c[0]), int(h * c[1]), i * S + int(S * c[2]), int(h * c[3]))).resize((tw, th), Image.LANCZOS), (i * (tw + 6), 0))
o.save(out, quality=92); print(o.size)
