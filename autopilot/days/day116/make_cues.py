#!/usr/bin/env python3
import subprocess, sys
subprocess.run([sys.executable, "/home/claude/marcio-mota-tech/autopilot/tools/make_cues_auto.py", sys.argv[1], "s01", "s03", "s05", "s07", "s09", "s10"], check=True)
