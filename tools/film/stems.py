"""stems.py : the parts of the trailer's music, rendered by the game's own instruments and voices -> out/<part>.npy"""
import base64, functools, os, http.server, subprocess, sys, threading
import numpy as np
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.normpath(HERE + '/../../game'); D = os.environ.get('OUT', '/home/claude/trailer/v3/out')
subprocess.run([f'{GAME}/node_modules/.bin/esbuild', f'{HERE}/music.ts', '--bundle', '--format=iife', '--target=es2020', f'--outfile={D}/music.js', '--log-level=warning'], check=True)
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(S, directory=GAME + '/dist')); threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(channel=os.environ.get('CHANNEL') or None, args=['--no-sandbox']); pg = b.new_page(); pg.on('pageerror', lambda e: print('ERROR', e)); pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/empty'); pg.add_script_tag(path=f'{D}/music.js')
    for n in sys.argv[1:] or ('lead', 'band', 'choir'):
        x = np.frombuffer(base64.b64decode(pg.evaluate('(n)=>stem(n)', n)), '<f4').reshape(2, -1).T; np.save(f'{D}/{n}.npy', x); print(n, x.shape, 'peak %.2f' % np.abs(x).max(), 'rms %.3f' % np.sqrt((x ** 2).mean()))
    b.close()
