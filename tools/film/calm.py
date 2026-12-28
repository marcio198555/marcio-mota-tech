"""calm.py in.mp4 out.mp4 : the white flash at each cut of a dark film becomes a soft fade up from black (the still first instants of the new scene)."""
import sys, subprocess, numpy as np, cv2
a, b = sys.argv[1:3]; W, H = 1080, 1920; n = W * H * 3
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', a, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=n)
small = []
while True:
    f = rd.stdout.read(n)
    if len(f) < n: break
    small.append(float(cv2.resize(np.frombuffer(f, np.uint8).reshape(H, W, 3), (54, 96), interpolation=cv2.INTER_AREA).mean()))
cuts = [i for i in range(1, len(small)) if small[i] - small[i - 1] > 90]; print('pictures', len(small), 'cuts', cuts, [round(small[i]) for i in cuts])
FL = 9  # the flash is gone after 0.27 s
rd = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', a, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=n)
wr = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-i', a, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709', '-c:a', 'copy', '-movflags', '+faststart', b], stdin=subprocess.PIPE)
wait = 0; i = 0
while True:
    f = rd.stdout.read(n)
    if len(f) < n: break
    if i in cuts: wait = FL
    if wait > 1: wait -= 1
    elif wait == 1:
        pic = np.frombuffer(f, np.uint8).reshape(H, W, 3)
        for k in range(FL): u = (k + 1) / FL; wr.stdin.write(cv2.convertScaleAbs(pic, alpha=u * u * (3 - 2 * u)).tobytes())
        wait = 0
    else: wr.stdin.write(f)
    i += 1
wr.stdin.close(); wr.wait(); print('written', i)
