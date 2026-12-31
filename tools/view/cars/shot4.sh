# shot4.sh OUT course:s course:s … : large pictures of the race, two beside each other
OUT=$1; shift; i=0
for q in "$@"; do c=${q%%:*}; s=${q#*:}; timeout 290 python3 race.py /tmp/s4-$i.jpg "course=$c&race=1&me=0" "ff=3.6;view=race;do=R.race.karts.forEach((k,i)=>{k.s~$s-(i?i*2.6-9:0)|k.u~(i%2?1:-1)*(i?1.2:.3)|k.v~11|k.psi~0|k.air~false|k.h~0|k.vh~0})" "ff=${FF:-0.55}" w=412 h=${HH:-690} dpr=1.6 cols=2 keep=1 2>&1 | tail -1; i=$((i+1)); done
python3 - "$OUT" $i <<'PY'
import sys; from PIL import Image
o,n=sys.argv[1],int(sys.argv[2]); P=[Image.open(f'/tmp/s4-{i}-1.png') for i in range(n)]; w,h=P[0].size; g=10; c=2; I=Image.new('RGB',(w*c+g*(c-1),(h+g)*-(-n//c)-g),'#101a4a'); [I.paste(p,((w+g)*(i%c),(h+g)*(i//c))) for i,p in enumerate(P)]; I.save(o,quality=90); print(I.size)
PY
