"""Does every chip understand the programs of the races? python3 tools/view/shaders.py   (some seconds, no build needed)
Bundles game/src/course3d.ts and lens.ts, compiles every program in WebGL2 and says what the compiler says."""
import subprocess, tempfile, os, sys; from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); G = ROOT + '/game'
with tempfile.TemporaryDirectory() as d:
    open(d + '/a.ts', 'w').write(f"""import {{ SHADERS }} from '{G}/src/course3d'; import {{ LAND_LEAF_SHADERS }} from '{G}/src/land-leaves'; import {{ Lens }} from '{G}/src/lens';
const gl = document.createElement('canvas').getContext('webgl2') as WebGL2RenderingContext; const out: string[] = [];
for (const [n, [v, f]] of Object.entries({{ ...SHADERS(), ...LAND_LEAF_SHADERS() }})) {{
  const p = gl.createProgram() as WebGLProgram; const S = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([t, s]) => {{ const q = gl.createShader(t as number) as WebGLShader; gl.shaderSource(q, s as string); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) out.push(n + ': ' + gl.getShaderInfoLog(q)); gl.attachShader(p, q); return q; }});
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) out.push(n + ' link: ' + gl.getProgramInfoLog(p)); void S;
}}
try {{ const l = new Lens(gl) as unknown as {{ level: number; begin(w: number, h: number): boolean }}; l.level = 2; if (!l.begin(256, 256)) out.push('lens does not begin'); }} catch (e) {{ out.push('lens: ' + e); }}
(window as unknown as {{ done: string[] }}).done = out;""")
    subprocess.check_call([G + '/node_modules/.bin/esbuild', d + '/a.ts', '--bundle', '--format=iife', '--target=es2019', '--define:__PRIVACY_URL__=""', '--define:__SITE__=false', '--define:__PORTAL__=false', '--define:__BRIDGE__=false', '--define:__APP_READY__=true', '--define:__VERSION__="0"', '--outfile=' + d + '/a.js', '--log-level=error'])
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_page(); E = []; p.on('pageerror', lambda e: E.append(str(e)[:900])); p.on('console', lambda m: E.append(m.text[:900]) if m.type in ('error', 'warning') else None)
        p.set_content('<body></body>'); p.add_script_tag(path=d + '/a.js'); p.wait_for_function('() => window.done', timeout=120000) if not E else None; R = (p.evaluate('() => window.done') or []) + E; b.close()
print('\n'.join(R) if R else 'all programs are understood'); sys.exit(1 if R else 0)
