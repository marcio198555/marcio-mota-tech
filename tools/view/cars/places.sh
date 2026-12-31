# places.sh OUT course s1 s2 …: the race seen at these places of a circuit
OUT=$1; C=$2; shift 2; A=()
for s in "$@"; do A+=("ff=3.6;view=race;do=R.race.karts.forEach((k,i)=>{k.s~$s-(i?i*2.6-9:0)|k.u~(i%2?1:-1)*(i?1.2:.3)|k.v~11|k.psi~0|k.air~false|k.h~0|k.vh~0})" "ff=0.55"); done
timeout 290 python3 race.py $OUT "course=$C&race=1&me=0" "${A[@]}" w=300 h=640 dpr=1 cols=20 keep=1 2>&1 | tail -2 | cut -c1-400
python3 - "$OUT" $# <<'PY'
import sys; from PIL import Image
o,n=sys.argv[1],int(sys.argv[2]); P=[Image.open(f'{o[:-4]}-{i}.png') for i in range(1,2*n,2)]; w,h=P[0].size; I=Image.new('RGB',(w*n,h)); [I.paste(p,(w*i,0)) for i,p in enumerate(P)]; I.save(o,quality=90)
PY
