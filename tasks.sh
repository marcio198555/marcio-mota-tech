# the tasks of the staying machines (read again before every task)
night() { # WORLD SEED HOLD [r] : the night from the colour sketch
  local p=$1 k=-; [ "$4" = r ] && p=$1-r; [ -s ref/$1-sky.png ] && [ "$SKY" != no ] && k=ref/$1-sky.png; mage $ID ${W:-768} ${H_:-1536} $2 prompts/$p.txt ref/$1-k.jpg ${3:-1} ${ROW:-own} $k; dist $ID; }
day() { # WORLD NIGHT SEED : the day from the painted night
  raw $2 && mage $ID ${W:-768} ${H_:-1536} $3 prompts/$1-day.txt keepraw/$2.png 1; dist $ID; }
big() { # PICTURE [W H] : enlarged
  need seedvr2; raw $1 && seed2 keepraw/$1.png $ID ${2:-1536} ${3:-3072}; }
eyes() { # PICTURE PROMPT x y side SEED : a face close up with other eyes
  raw $1 && close $ID keepraw/$1.png $3 $4 $5 512 $6 prompts/who/$2.txt; }
mend() { # PICTURE "x y side|SEED|what to change" ... : repairs small places one after the other (x, y = middle, side: parts of the width / height / width), result = whole picture
  local base=$1 i=0 box seed text f; shift; raw $base || return 1; cp keepraw/$base.png m/$ID.png
  for r in "$@"; do i=$((i+1)); IFS='|' read -r box seed text <<< "$r"; f=$ID-m$i; echo "$text" > m/$f.txt
    set -- $box; python3 -c "
from PIL import Image; im=Image.open('m/$ID.png').convert('RGB'); W,H=im.size; s=round($3*W); x=round(max(0,min(W-s,$1*W-s/2))); y=round(max(0,min(H-s,$2*H-s/2))); im.crop((x,y,x+s,y+s)).resize((768,768),Image.LANCZOS).save('m/$f-ref.png'); open('m/$f.box','w').write(f'{x} {y} {s}')"
    mage $f 768 768 $seed m/$f.txt m/$f-ref.png 1 old; [ -s keepraw/$f.png ] && python3 mend.py m/$ID.png keepraw/$f.png $(cat m/$f.box); rm -f out/$f.jpg out/$f-prompt.txt; done
  cp m/$ID.png keepraw/$ID.png; python3 -c "
from PIL import Image; Image.open('m/$ID.png').save('out/$ID.webp',lossless=True,method=4)"; dist $ID; }
