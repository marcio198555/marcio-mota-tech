// "Calm" display: fewer moving effects. True when the phone asks for reduced
// motion, or when the player turned effects off in Settings. Every animation,
// particle and moving background checks this before running.

let inApp = false;

export function setCalm(on: boolean): void {
  inApp = on;
  if (typeof document !== 'undefined') document.documentElement.dataset.calm = on ? '1' : '0';
}

export function calm(): boolean {
  if (inApp) return true;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
