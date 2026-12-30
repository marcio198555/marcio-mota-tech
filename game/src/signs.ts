// 5.0: the signs of the game: small things of clay, made with the same kit and the same light as the toys (tools/toys/icons.py).
// The plain style has the same ones in ivory and gold. Nothing here comes from the emoji of a phone.

export type Sign =
  | 'arrow' | 'blitz' | 'board' | 'bomb' | 'chest' | 'clock' | 'cup' | 'daily' | 'dial' | 'duel' | 'egg' | 'flame' | 'gift' | 'hanger' | 'heart' | 'hint' | 'images' | 'island'
  | 'key' | 'lock' | 'missions' | 'music' | 'mystery' | 'online' | 'send' | 'shield' | 'snow' | 'star' | 'stats' | 'trophy' | 'two' | 'worlds';

let sober = false;
/** The signs of the plain style from now on (main.ts, with the settings). */
export function signStyle(pure: boolean): void {
  sober = pure;
}

export function sign(name: Sign, cls = '', pure = sober): string {
  return `<img class="cs${cls ? ' ' + cls : ''}" src="assets/pics/i/${pure ? 'p/' : ''}${name}.webp" alt="" draggable="false" decoding="async">`;
}
