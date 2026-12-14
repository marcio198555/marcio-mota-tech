#!/usr/bin/env python3
import subprocess, sys
subprocess.run([sys.executable, "/home/claude/marcio-mota-tech/autopilot/tools/make_cues_craie.py", sys.argv[1]] + ["s07", "s08", "s10", "s11"], check=True)
