# The painted worlds of 5.0
Every world of the arrow game is a painted frame, night and day, made on free machines (GitHub Actions, no graphics chip) with free, open models.
1. `collage.py` sets the finished film characters into the old clay picture; `sketch.py` / `touch.py` turn that into a rough colour sketch (rough on purpose: what still looks like clay is painted as clay); `skymask.py` marks the calm sky behind the board, it is kept while the rest is painted.
2. `paint/` runs on the machines: `worker.sh` takes one task after the other from `todo.txt` (`tasks.sh`: night, day, big, eyes). Night: Mage-Flow edit turbo (MIT) from the sketch and `prompts.py`. Day: the same model from the painted night, so all shapes stay. Distances: Depth Anything V2 small (Apache 2.0). Enlarging: SeedVR2 3B (Apache 2.0).
3. `get.sh` fetches, `pair.py` checks that the edges of night and day lie on each other, `bring.py WORLD NIGHT DAY` writes all files of the game (4k, 1080, ground, curtain, distances, what moves) and `faces.py` places the portraits.
4. `film/film.py` flies through the layers of the picture and ends exactly on it: the opening film; `cam.py` holds the flights. `life.py` says what moves in every world (wind, water, lamps), also for `game/src/deep.ts`.
Nothing in the prompts names a studio, a film, a brand or a known character.
