"""Puts the frames of all shards together. A film: <name>.mp4 and a sheet of 8 pictures. A still ("frames": "=125"): <name>.webp, <name>-depth.webp."""
import glob, json, os, subprocess, sys
from PIL import Image
got, res = sys.argv[1], sys.argv[2]; jobs = json.load(open('jobs.json')); rep = []
for j in jobs:
    n = j.get('name', j['job']); one = str(j['frames']).startswith('='); fs = sorted((f for f in glob.glob(f'{got}/*/{n}/[0-9]*.png')), key=lambda f: f[-8:]); rep.append(f'{n}: {len(fs)} of {1 if one else j["frames"] if ":" not in str(j["frames"]) else int(str(j["frames"]).split(":")[1]) - int(str(j["frames"]).split(":")[0])}')
    if not fs: continue
    if one:
        im = Image.open(fs[0]); im.save(f'{res}/{n}.png') if (im.mode == 'RGBA' and im.getchannel('A').getextrema()[0] < 255) or j.get('q') == 100 else im.convert('RGB').save(f'{res}/{n}.webp', quality=j.get('q', 92), method=6)
        for d in glob.glob(f'{got}/*/{n}/depth.png'): Image.open(d).convert('L').save(f'{res}/{n}-depth.webp', quality=90, method=6)
        continue
    d = f'/tmp/{n}'; os.makedirs(d, exist_ok=True); [os.replace(f, f'{d}/{i:04d}.png') for i, f in enumerate(fs)]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(j.get('fps', 30)), '-i', f'{d}/%04d.png', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', str(j.get('crf', 20)), '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{res}/{n}.mp4'])
    k = max(1, len(fs) // 8); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{d}/%04d.png', '-vf', f"select='not(mod(n\\,{k}))',scale=240:-2,tile=8x1", '-frames:v', '1', '-q:v', '4', f'{res}/{n}-sheet.jpg'])
open(f'{res}/REPORT.txt', 'w').write('\n'.join(rep) + '\n'); print('\n'.join(rep))
