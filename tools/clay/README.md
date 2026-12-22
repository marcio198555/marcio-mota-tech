# The clay pictures of Fletch 2.1

Everything here is original work made for this game: landscapes, hidden pictures, logo and icon are built from
code (shapes, a height map, soft light) and rendered by our own small renderer. No outside picture or model.

    gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC clay.c -o libclay.so -lm
    python3 pic.py all          # 68 pictures (needs pics.json, written by dump.mjs from the game's own pixel pictures)
    python3 world.py all        # 24 landscapes; DAY=1 python3 world.py all: the light theme
    python3 brand3d.py          # logo
    python3 icons.py <repo>     # app icon in every size
    python3 assets.py <repo>/game   # writes game/assets/

The scripts use /home/claude/art as their working folder: change the paths at the top for another machine.
The arrows and the painted tiles are not pictures: game/src/gl.ts lights them while the game runs.
