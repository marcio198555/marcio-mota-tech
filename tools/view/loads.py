"""The loading picture and the small picture of a circuit: python3 loads.py snow 'eye=..;look=..;focal=..' [cam=…]   (needs a built dist with its files)
It works in the worktree it lies in; with OUT set (tools/work.todo) both pictures go there too: load-<id>.webp, card-<id>.webp"""
import sys, os, shutil, subprocess; from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.environ.get('OUT')
c, view = sys.argv[1], sys.argv[2]; cam = sys.argv[3] if len(sys.argv) > 3 else '27.2,0.55,1.55,19.4,-0.12,0.52,0.98'
P = 'R.race.karts.forEach((k,i)=>{k.s~[21.4,19.4,19.0,16.9,12.6,14.6,13.4,12.8][i]|k.u~[-0.25,1.35,-1.75,0.62,-0.05,-0.95,1.6,-2.5][i]|k.v~9|k.psi~0|k.steer~[0.25,0.1,-0.2,0,0,0.1,0,0][i]})'
R = ['python3', ROOT + '/tools/view/cars/race.py']; G = ROOT + '/game/assets'; DIST = 'dist=' + ROOT + '/game/dist'
subprocess.check_call([*R, '/tmp/ld.jpg', f'course={c}&race=1&me=0', f'ff=.1;view=end;do={P};cam={cam}', 'w=720', 'h=1280', 'dpr=1.5', 'cols=1', 'keep=1', DIST], timeout=290)
I = Image.open('/tmp/ld-0.png').convert('RGB'); I.resize((720, 1280), Image.LANCZOS).save(f'{G}/race/{c}.webp', quality=82, method=6); OUT and shutil.copy(f'{G}/race/{c}.webp', f'{OUT}/load-{c}.webp')
if view in ('', '-'): sys.exit()
subprocess.check_call([*R, '/tmp/ls.jpg', f'course={c}&race=1&me=0', f'ff=.1;view=end;do={P};{view}', 'w=960', 'h=600', 'dpr=1', 'cols=1', 'keep=1', DIST], timeout=290)
J = Image.open('/tmp/ls-0.png').convert('RGB'); J.resize((480, 300), Image.LANCZOS).save(f'{G}/pics/k/c-{c}.webp', quality=84, method=6); OUT and shutil.copy(f'{G}/pics/k/c-{c}.webp', f'{OUT}/card-{c}.webp')
S = Image.new('RGB', (360 + 1024, 640)); S.paste(I.resize((360, 640), Image.LANCZOS), (0, 0)); S.paste(J.resize((1024, 640), Image.LANCZOS), (360, 0)); S.save(f'{OUT or "/tmp"}/load-{c}.jpg', quality=88)
