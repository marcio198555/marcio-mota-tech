mkdir -p keepraw
need depth; time python3 depth.py ref/test-forest.png out/depth.png; keep depth
need seedvr2
python3 -c "
from PIL import Image; Image.open('ref/test-forest.png').convert('RGB').crop((0,1100,372,1472)).save('m/crop.png')"
seed2 m/crop.png seed-crop3 1120 1120
need esrgan
esr m/crop.png esr-crop
seed2 ref/test-forest.png seed-2x 1472 2944
esr ref/test-forest.png esr-4x
