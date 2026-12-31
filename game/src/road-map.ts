// 5.0: the map of the journey is a road. Twenty stones lie around the picture of every land, one for each of its levels: those that are
// done are of gold, the player's own toy stands on the next one. Drawn once when the map opens (and again when its width changes).

import { heroOf } from './mode-duel';
import type { Save } from './store';
import { WORLD_SIZE, firstLevel } from './worlds';

const NS = 'http://www.w3.org/2000/svg';

export function layRoad(map: HTMLElement, s: Save): void {
  let last = 0;
  const lay = (): void => {
    const w = map.clientWidth;
    if (!w || w === last) return;
    last = w;
    draw(map, s, w);
  };
  lay();
  if ('ResizeObserver' in window) {
    const eye = new ResizeObserver(() => (map.isConnected ? lay() : eye.disconnect()));
    eye.observe(map);
  }
}

function draw(map: HTMLElement, s: Save, w: number): void {
  map.querySelectorAll('.road, .road-hero').forEach((e) => e.remove());
  const h = map.scrollHeight;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'road');
  svg.setAttribute('width', `${w}`);
  svg.setAttribute('height', `${h}`);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(NS, 'path');
  svg.append(line);
  map.prepend(svg);
  let stones = '';
  let here = null as [number, number] | null;
  map.querySelectorAll<HTMLElement>('.wrow').forEach((row) => {
    const card = row.querySelector<HTMLElement>('.wcard');
    if (!card) return;
    const from = row.offsetTop;
    const to = from + row.offsetHeight;
    const top = from + card.offsetTop - (card.offsetParent === row ? 0 : from);
    const low = top + card.offsetHeight;
    const right = w - card.offsetLeft - card.offsetWidth > card.offsetLeft; // on this side of the picture is room for the road
    const x = right ? (card.offsetLeft + card.offsetWidth + w) / 2 : card.offsetLeft / 2;
    const q = right ? -1 : 1;
    const mid = w / 2;
    line.setAttribute(
      'd',
      `M${mid} ${from} C${mid - q * w * 0.2} ${from} ${x} ${from - 4} ${x} ${top + 34} S${x + q * 9} ${(top + low) / 2 - 20} ${x} ${(top + low) / 2} S${x} ${low - 60} ${x} ${low - 34} C${x} ${to + 4} ${mid - q * w * 0.2} ${to} ${mid} ${to}`,
    );
    const long = line.getTotalLength();
    const first = firstLevel(Number(card.dataset.w || card.dataset.lock));
    for (let k = 0; k < WORLD_SIZE; k++) {
      const p = line.getPointAtLength((long * (k + 0.5)) / WORLD_SIZE);
      const n = first + k;
      const kind = n < s.level ? 'did' : n === s.level ? 'now' : 'to';
      if (kind === 'now') here = [p.x, p.y];
      stones += `<circle class="${kind}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${kind === 'now' ? 9 : 5.6}"/>`;
    }
  });
  line.remove();
  svg.innerHTML = `<defs><radialGradient id="rd-g" cx=".36" cy=".28" r=".8"><stop offset="0" stop-color="#fff6cf"/><stop offset=".45" stop-color="#ffc638"/><stop offset="1" stop-color="#e98a08"/></radialGradient></defs>${stones}`;
  if (!here) return;
  const [x, y] = here;
  const at = Math.max(36, Math.min(w - 36, x));
  map.insertAdjacentHTML('beforeend', `<span class="road-hero" style="left:${at.toFixed(1)}px;top:${y.toFixed(1)}px"><img src="assets/pics/t/${heroOf(s)}.webp" alt="" draggable="false"></span>`);
}
