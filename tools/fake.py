"""Runs a browser test with a graphics chip that only pretends (tools/online/pretend_gpu.js): no 3D picture is drawn,
the flows run many times faster. Not for tests that look at pictures.

Usage: python3 tools/fake.py tools/e2e_flow.py [arguments of that test]
"""
import os, runpy, sys
from playwright.sync_api import Browser

HERE = os.path.dirname(os.path.abspath(__file__))
GPU = os.path.join(HERE, 'online', 'pretend_gpu.js')
_new = Browser.new_context


def new_context(self, *a, **k):
    ctx = _new(self, *a, **k)
    ctx.add_init_script(path=GPU)
    return ctx


Browser.new_context = new_context
sys.argv = sys.argv[1:]
sys.path.insert(0, os.path.dirname(os.path.abspath(sys.argv[0])))
runpy.run_path(sys.argv[0], run_name='__main__')
