"""Lands for the game: python3 tools/lands/export_land.py meadow [lagoon ...] [--out folder]   (FAST=1: rough and quick, for trying things)
Runs the scene l_<name>.py (made with land.py) and writes game/assets/lands/<name>.bin: ground, things, copies, sky, light by day and by night.
Needs gcc, numpy, node and `npm ci` in tools/toys. game/src/land3d.ts reads what land.py writes."""
import importlib, os, sys
import land
A = sys.argv[1:]; OUT = A.pop(A.index('--out') + 1) if '--out' in A else os.path.join(land.HERE, '../../game/assets/lands'); A = [a for a in A if a != '--out']
for n in A: importlib.import_module('l_' + n).make().export(OUT)
