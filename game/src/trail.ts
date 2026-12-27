// 3.0.2: the trail of the page. Short lines about what happens around an ad, a pause or a lost canvas; the Android shell
// keeps them on the phone (Trail.java) and the player can send them as a report (settings: hold the version line).
// Nothing is sent by itself, and nothing in it says who the player is.

let sink: ((line: string) => void) | null = null;
let wake: (() => void) | null = null;

/** Where the lines go (the Android shell), and how the page asks the shell to start its timers again. */
export function trailTo(to: ((line: string) => void) | null, again: (() => void) | null = null): void {
  sink = to;
  wake = again;
}

export function trail(line: string): void {
  try {
    sink?.(line.slice(0, 240));
  } catch {
    /* a shell without a trail */
  }
}

/** A canvas by a name a person can read: its id, else its class, and its size. */
export function nameOf(c: HTMLCanvasElement): string {
  return `${c.id || c.className.split(' ')[0] || 'canvas'} ${c.width}x${c.height}`;
}

const lostGl = new Set<HTMLCanvasElement>();
/** 3D canvases tell here when the phone takes their memory and when it is back. */
export function glLost(c: HTMLCanvasElement, lost: boolean): void {
  if (lost) lostGl.add(c);
  else lostGl.delete(c);
  trail(`${lost ? 'lost' : 'back'} 3d ${nameOf(c)}`);
}

/** What the page says about itself at the top of a report. */
export function about(): string {
  const all = Array.from(document.querySelectorAll('canvas'));
  let chip = '';
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    if (gl && info) chip = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    /* no 3D here */
  }
  const lost = all.filter((c) => c.style.visibility === 'hidden' || lostGl.has(c)).map(nameOf);
  return [
    `screen ${screen.width}x${screen.height} x${window.devicePixelRatio}, page ${innerWidth}x${innerHeight}, ${navigator.language}`,
    `chip ${chip || '?'}`,
    `canvases ${all.length}${lost.length ? ', lost or hidden: ' + lost.join('; ') : ''}`,
    navigator.userAgent.replace(/^.*?(Chrome\/[\d.]+).*$/, '$1'),
  ].join('\n');
}

/**
 * Watches what the eye would call a hang: the page shown but no picture for a long moment, or pictures coming while the
 * timers stand still (a web view can be told to stop all timers of an app, and an ad's own web view may do that to ours).
 */
let tick = 0;
/** A timer of the page has fired within the last second and a half (true before watch() runs). */
export function timersRun(): boolean {
  return !tick || performance.now() - tick < 1500;
}

export function watch(): void {
  let frame = performance.now();
  tick = performance.now();
  let told = 0;
  document.addEventListener('visibilitychange', () => {
    trail(document.hidden ? 'hidden' : 'shown');
    frame = tick = performance.now(); // a page that was not shown drew nothing: that is no hang
  });
  window.addEventListener('error', (e) => trail(`error ${e.message} ${String(e.filename).split('/').pop()}:${e.lineno}`));
  window.addEventListener('unhandledrejection', (e) => trail(`rejected ${String((e as PromiseRejectionEvent).reason).slice(0, 160)}`));
  window.addEventListener('pageshow', (e) => (e as PageTransitionEvent).persisted && trail('page shown again from memory'));
  window.setInterval(() => (tick = performance.now()), 500);
  const step = (now: number) => {
    if (!document.hidden) {
      // (a page that is still starting has not drawn its first landscape: that wait is no hang)
      if (now - frame > 1500 && document.documentElement.dataset.ready === '1') trail(`no picture for ${Math.round(now - frame)} ms`);
      // pictures come, the timers do not: nothing that waits for a timer will ever go on
      if (now - tick > 4000 && now - told > 4000) {
        told = now;
        trail(`timers stand still for ${Math.round(now - tick)} ms: asking the shell`);
        try {
          wake?.();
        } catch {
          /* an older shell */
        }
      }
    } else tick = now;
    frame = now;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
