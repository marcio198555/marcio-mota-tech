// 5.0: the signs of the game: small things of clay, made with the same kit and the same light as the toys (tools/toys/icons.py).
// The plain style has the same ones in ivory and gold. Nothing here comes from the emoji of a phone.

export type Sign =
  | 'again' | 'album' | 'arrow' | 'blitz' | 'board' | 'bomb' | 'chest' | 'clap' | 'clock' | 'cup' | 'daily' | 'day' | 'dial'
  | 'dice' | 'duel' | 'egg' | 'flag' | 'flame' | 'gift' | 'gold' | 'hanger' | 'heart' | 'hint' | 'ice' | 'images' | 'island' | 'key' | 'laugh' | 'little'
  | 'lock' | 'medal' | 'missions' | 'open' | 'music' | 'mystery' | 'one' | 'online' | 'party' | 'perfect' | 'repair' | 'ribbon' | 'send' | 'shield' | 'snow'
  | 'sound' | 'star' | 'stats' | 'thread' | 'tower' | 'trophy' | 'two' | 'unlock' | 'vane' | 'wave' | 'wind' | 'worlds' | 'wow';

let sober = false;
/** The signs of the plain style from now on (main.ts, with the settings). */
export function signStyle(pure: boolean): void {
  sober = pure;
}

export function sign(name: Sign, cls = '', pure = sober): string {
  return `<img class="cs${cls ? ' ' + cls : ''}" src="assets/pics/i/${pure ? 'p/' : ''}${name}.webp" alt="" draggable="false" decoding="async">`;
}

/** 5.0: the page of a calendar with the number of this day on it. */
export function daySign(day = new Date().getDate()): string {
  return `<span class="cs-day">${sign('day')}<em>${day}</em></span>`;
}
