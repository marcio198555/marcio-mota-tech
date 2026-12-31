"""A film of a living toy, picture by picture: python3 toyfilm.py OUT.mp4 KEY secs=10 [fps=25] [w=480] [h=640] [dsf=1] [yaw=0] [fur=8] [do='3:l.poke(.2,.1);6:l.hop(.35)'] [sheet=OUT.jpg every=.4] [seed=] [port=]"""
import sys, os, base64, json, subprocess, http.server, threading, functools, time, io; from playwright.sync_api import sync_playwright; from PIL import Image
K = dict(a.split('=', 1) for a in sys.argv[3:]); OUT, KEY = sys.argv[1:3]; w, h, fps, secs = int(K.get('w', 480)), int(K.get('h', 640)), int(K.get('fps', 25)), float(K.get('secs', 10)); D = K.get('dist', '/home/claude/wt/v5/game/dist')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=D)); threading.Thread(target=srv.serve_forever, daemon=True).start(); T = f'/tmp/toyfilm-{os.getpid()}'; os.makedirs(T); E = []; t0 = time.time(); shots = []
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport=dict(width=w, height=h + 60), device_scale_factor=float(K.get('dsf', 1))); p = c.new_page()
    p.on('pageerror', lambda e: E.append(str(e)[:500])); p.on('console', lambda m: E.append(m.text[:300]) if m.type == 'error' else None)
    p.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html?toys={KEY}&level={K.get("level", 0)}')
    for _ in range(300):
        if p.evaluate("!!(window.__toys && __toys.show && __toys.show.toys.length && __toys.show.seen > 0)"): break
        p.wait_for_timeout(200)
    plan = [(float(x.split(':', 1)[0]), x.split(':', 1)[1]) for x in K.get('do', '').split(';;') if x]
    p.evaluate("""([yaw, fur, plan, zoom, drop]) => { const s = __toys.show, l = s.toys[0].life; cancelAnimationFrame(s.raf); s.raf = 1; l.home = yaw * Math.PI / 180; l.face(l.home); if (fur) s.stage.fur = fur; let voice = 0, t = 0; window.sing_ = (v) => (voice = v);
        s.onFrame = (dt) => { l.sing(voice ? Math.max(0, Math.sin(t * 7)) ** .6 * (Math.sin(t * .9) > -.6 ? 1 : 0) : 0); };
        const todo = plan.map(([at, code]) => [at, new Function('l', 's', code)]); window.next_ = (dt) => { while (todo.length && todo[0][0] <= t) todo.shift()[1](l, s); s.step(dt); t += dt; return s.stage.canvas.toDataURL('image/jpeg', .92); }; for (let i = 0; i < 30; i++) l.step(1 / 60); s.shot.px *= zoom; s.shot.y += drop; }""", [float(K.get('yaw', 0)), int(K.get('fur', 8)), plan, float(K.get('zoom', 1)), float(K.get('drop', 0))])
    n = round(secs * fps)
    for i in range(n):
        d = base64.b64decode(p.evaluate(f"next_({1 / fps})").split(',', 1)[1]); open(f'{T}/{i:05}.jpg', 'wb').write(d)
        if i == 5: print(f'{(time.time() - t0):.0f} s so far, about {(time.time() - t0) / 6 * n:.0f} s at most', flush=True)
    b.close()
if E: print('ERRORS', E[:4])
if OUT != '-': subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', f'{T}/%05d.jpg', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT])
if 'sheet' in K:
    q = max(1, round(float(K.get('every', .4)) * fps)); I = [Image.open(f'{T}/{i:05}.jpg') for i in range(0, n, q)]; W = int(K.get('tw', 200)); Hh = round(W * I[0].height / I[0].width); cols = int(K.get('cols', 10)); S = Image.new('RGB', (cols * W, -(-len(I) // cols) * Hh))
    for i, m in enumerate(I): S.paste(m.resize((W, Hh)), (i % cols * W, i // cols * Hh))
    S.save(K['sheet'], quality=88); print(S.size)
subprocess.call(['rm', '-rf', T]); print(f'{time.time() - t0:.0f} s')
