"""Changes numbers in the head of a finished circuit (places of ramps, balloons, the podium …) without baking it again:
python3 tools/lands/info.py beach podium='[9,-1.2,138]' laps=3 ; without anything: prints them"""
import sys, gzip, json, os, numpy as np
P = os.path.dirname(os.path.abspath(__file__)) + f'/../../game/assets/race/{sys.argv[1]}.bin'; raw = gzip.decompress(open(P, 'rb').read()); n = int(np.frombuffer(raw, '<u4', 1)[0]); head = json.loads(raw[4:4 + n]); keys = ('start', 'laps', 'ramps', 'items', 'pads', 'coins', 'podium', 'tour', 'knots')
if len(sys.argv) == 2: [print(k, head.get(k)) for k in keys]; sys.exit()
for a in sys.argv[2:]: k, v = a.split('=', 1); head.update({k: json.loads(v)}) if v else head.pop(k, None)
j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-(len(j) + 4) % 4); data = gzip.compress(np.array([len(j)], '<u4').tobytes() + j + raw[4 + n:], 9, mtime=0); open(P, 'wb').write(data); print(sys.argv[1], len(data) // 1024, 'KB', {k: head.get(k) for k in ('podium', 'laps')})
