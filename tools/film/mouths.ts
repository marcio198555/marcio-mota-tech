// The mouth of a toy in the real game follows the song of the trailer: __mouth(key, seconds of the music).
import { mouthAt } from '../../game/src/clayvoice';
import { B, singers } from './score';
const all = singers();
(window as unknown as { __mouth: unknown }).__mouth = (key: string, from: number, t: number): number => {
  const s = all.find((x) => x.key === key && x.sung[0].at > from * B - 0.2);
  return s ? mouthAt(s.throat, s.sung, t) : 0;
};
