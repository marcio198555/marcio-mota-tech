// 4.0: the boards in the guide, on the sheets and on the page « hard » are playable (play-board.ts).
import { playBoard } from './play-board';

for (const fig of document.querySelectorAll<HTMLElement>('.bd')) playBoard(fig);
