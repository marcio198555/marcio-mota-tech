#!/usr/bin/env python3
import subprocess, sys
subprocess.run([sys.executable, "/home/claude/marcio-mota-tech/autopilot/tools/make_cues_craie.py", sys.argv[1]] + ["s05", "s06", "s07"], check=True)
