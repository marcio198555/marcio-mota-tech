#!/usr/bin/env python3
import subprocess, sys
subprocess.run([sys.executable, "/home/claude/marcio-mota-tech/autopilot/tools/make_cues_auto.py", sys.argv[1], "s03", "s04", "s07", "s10"], check=True)
