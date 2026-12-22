// 2.1: the picture a player sends to a friend: the hidden picture painted halfway, the other half
// still under its arrows. What is it? The game's name, the stars and the time, one line of text.

import { Board } from './board';
import { clock } from './challenge';
import { BRAND } from './i18n';
import { makePicture, picture } from './pictures';

export interface CardInfo {
  stars: number;
  /** 0 when unknown. */
  secs: number;
  /** Translated question under the picture. */
  line: string;
}

export function pictureCard(id: number, info: CardInfo): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1350;
  void Board;
  void clock;
  void BRAND;
  void makePicture(id);
  void picture(id);
  void info;
  return c;
}
