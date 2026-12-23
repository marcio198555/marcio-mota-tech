"""Puts the frames of all shards together: <job>.mp4 (30 fps, or jobs.json fps), a sheet of 8 pictures, first and last frame."""
import glob, json, os, subprocess, sys
got, res = sys.argv[1], sys.argv[2]; jobs = json.load(open('jobs.json')); rep = []
for j in jobs:
    n = j['job']; fs = sorted(glob.glob(f'{got}/*/{n}/*.png'), key=lambda f: f[-8:]); d = f'/tmp/{n}'; os.makedirs(d, exist_ok=True); rep.append(f'{n}: {len(fs)} of {j["frames"]}')
    if not fs: continue
    for i, f in enumerate(fs): os.replace(f, f'{d}/{i:04d}.png')
    fps = str(j.get('fps', 30)); q = str(j.get('crf', 14))
    if j.get('stills'): os.makedirs(f'{res}/{n}', exist_ok=True); subprocess.run(f'cp {d}/*.png {res}/{n}/', shell=True)
    else: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', fps, '-i', f'{d}/%04d.png', '-c:v', 'libx264', '-preset', 'slow', '-crf', q, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{res}/{n}.mp4'])
    k = max(1, len(fs) // 8); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{d}/%04d.png', '-vf', f"select='not(mod(n\\,{k}))',scale=270:-2,tile=8x1", '-frames:v', '1', '-q:v', '3', f'{res}/{n}-sheet.jpg'])
open(f'{res}/REPORT.txt', 'w').write('\n'.join(rep) + '\n'); print('\n'.join(rep))
