"""python farm.py <job> <shard> <of> <frames> <out> : renders every <of>-th frame of jobs/<job>.py (setup(), frame(i), optional size)."""
import importlib.util, os, sys, time
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, D + '/../jobs']
job, shard, of, n, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; os.makedirs(f'{out}/{job}', exist_ok=True); out = os.path.abspath(out)
sp = importlib.util.spec_from_file_location(job, f'{D}/../jobs/{job}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
import studio as S
t = time.time(); m.setup(); print('setup', round(time.time() - t), 's', flush=True)
for i in range(shard, n, of): t = time.time(); m.frame(i); S.shoot(f'{out}/{job}/{i:04d}.png'); print('frame', i, round(time.time() - t, 1), 's', flush=True)
