"""join.py h|v <out.mp4> : all scenes of the 3.0 trailer in their order, with the music."""
import glob, os, subprocess, sys
OUT = os.environ.get('OUT', '/home/claude/trailer/v3/out'); LANG = os.environ.get('FILM_LANG', 'en'); S = sys.argv[1]; parts = []
for scene in ('heart', 'fox', 'worlds', 'choir', 'card', 'end'):
    f = sorted(glob.glob(f'{OUT}/{scene}-{LANG}-{S}.mp4')) or sorted(glob.glob(f'{OUT}/{scene}-{LANG}-{S}-[0-9].mp4'))
    if not f: sys.exit('missing: ' + scene)
    parts += f
open(f'{OUT}/list-{S}.txt', 'w').write(''.join(f"file '{os.path.abspath(f)}'\n" for f in parts)); big = S == 'h'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', f'{OUT}/list-{S}.txt', '-i', f'{OUT}/music.wav', '-filter_complex', '[1:a]adelay=500|500,apad[a]', '-map', '0:v', '-map', '[a]', '-shortest', '-r', '30', '-c:v', 'libx264', '-preset', 'slow', '-crf', os.environ.get('CRF', '18'), '-maxrate', '21M' if big else '20M', '-bufsize', '32M', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', sys.argv[2]], check=True)
print(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,duration,bit_rate', '-of', 'csv=p=0', sys.argv[2]], capture_output=True, text=True).stdout, os.path.getsize(sys.argv[2]) // 1024, 'kB')
