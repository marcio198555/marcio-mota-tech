"""python farm.py <job> <name> <shard> <of> <frames> <out> : renders jobs/<job>.py (setup(), frame(i), optional DEPTH = (near, far)).
<frames> is a number (0..n-1, every <of>-th one), a part of the film as "48:93", or one frame as "=125" (a still: with its depth picture, if the job says how near and far things are)."""
import importlib.util, os, sys, time
D = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [D, D + '/../jobs']
job, name, shard, of, n, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5], sys.argv[6]; os.makedirs(f'{out}/{name}', exist_ok=True); out = os.path.abspath(out)
sp = importlib.util.spec_from_file_location(job, f'{D}/../jobs/{job}.py'); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
import studio as S
a, z = (0, 0) if n.startswith('=') else [int(x) for x in n.split(':')] if ':' in n else (0, int(n)); t = time.time(); m.setup(); print('setup', round(time.time() - t), 's', flush=True); one = n.startswith('=')
for i in ([int(n[1:])] if one else range(a + shard, z, of)): t = time.time(); m.frame(i); S.shoot(f'{out}/{name}/{i:04d}.png'); print('frame', i, round(time.time() - t, 1), 's', flush=True)
if one and hasattr(m, 'DEPTH'): S.depth(f'{out}/{name}/depth.png', *m.DEPTH)
