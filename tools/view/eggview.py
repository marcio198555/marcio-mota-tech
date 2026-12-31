"""Views of places for eggs as the egg's camera has them: python3 eggview.py OUT id 'x,y,z,yaw,size' … (y '?' = the ground)"""
import sys, os, math, subprocess
OUT, id = sys.argv[1:3]; V = []; C = None
for a in sys.argv[3:]:
    x, y, z, yaw, S = a.split(','); x, z, yaw, S = map(float, (x, z, yaw, S))
    if y == '?':
        if C is None:
            sys.path.insert(0, '/home/claude/wt/v5/tools/lands'); os.chdir('/home/claude/wt/v5/tools/lands'); import importlib; C = importlib.import_module('c_' + id).make()
        y = C.gr(x, z)
    y = float(y); A = math.radians(yaw); d = (math.sin(A), -math.cos(A)); k = 7.25 * S; V.append('%.2f,%.2f,%.2f>%.2f,%.2f,%.2f@.83' % (x - d[0] * k, y + 2.9 * S, z - d[1] * k, x, y + 1.5 * S, z)); print(a, 'y %.2f' % y)
subprocess.run(['python3', '/home/claude/v5/look5.py', OUT, id, *V, 'w=234', 'h=506', 'dpr=1', 'cols=10'])
