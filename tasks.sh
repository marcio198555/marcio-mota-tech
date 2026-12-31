# the tasks of the staying machines (read again before every task)
night() { # WORLD SEED HOLD [r] : the night from the colour sketch
  local p=$1 k=-; [ "$4" = r ] && p=$1-r; [ -s ref/$1-sky.png ] && [ "$SKY" != no ] && k=ref/$1-sky.png; mage $ID ${W:-768} ${H_:-1536} $2 prompts/$p.txt ref/$1-k.jpg ${3:-1} ${ROW:-own} $k; dist $ID; }
day() { # WORLD NIGHT SEED : the day from the painted night
  raw $2 && mage $ID ${W:-768} ${H_:-1536} $3 prompts/$1-day.txt keepraw/$2.png 1; dist $ID; }
big() { # PICTURE [W H] : enlarged
  need seedvr2; raw $1 && seed2 keepraw/$1.png $ID ${2:-1536} ${3:-3072}; }
eyes() { # PICTURE PROMPT x y side SEED : a face close up with other eyes
  raw $1 && close $ID keepraw/$1.png $3 $4 $5 512 $6 prompts/who/$2.txt; }
