"""quiz.py <folder> <out> : joins the lying parts of the quizzes of riddles.json (riddle.py with SHAPE=h) to whole films.
Each part is <folder>/<quiz>-<nr>/v.mp4 and a.wav; the sound of a part is made exactly as long as its pictures."""
import sys, os, json, subprocess, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); D, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
for q in json.load(open(f'{HERE}/riddles.json', encoding='utf-8'))['quizzes']:
    parts = [f'{D}/{q["id"]}-{i}' for i in range(len(q['parts']))]
    if not all(os.path.exists(x + '/v.mp4') for x in parts): print(q['id'], 'not complete', [x for x in parts if not os.path.exists(x + '/v.mp4')]); continue
    sound = []
    for x in parts:
        n = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', x + '/v.mp4'], capture_output=True, text=True, check=True).stdout.strip().strip(',')) * 1600
        w = wave.open(x + '/a.wav'); s = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2); print(x, n / 48000, 's pictures', len(s) / 48000, 's sound'); sound.append(np.concatenate([s, np.zeros((max(0, n - len(s)), 2), np.int16)])[:n])
    w = wave.open('all.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(48000); w.writeframes(np.concatenate(sound).tobytes()); w.close()
    open('all.txt', 'w').write(''.join(f"file '{os.path.abspath(x)}/v.mp4'\n" for x in parts))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', 'all.txt', '-i', 'all.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', f'{OUT}/{q["id"]}.mp4'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{OUT}/{q["id"]}.mp4', '-vf', 'fps=1/6.2,scale=320:-2,tile=6x4', '-frames:v', '1', '-q:v', '4', f'{OUT}/{q["id"]}.jpg'], check=True)
    print(q['id'], os.path.getsize(f'{OUT}/{q["id"]}.mp4'))
