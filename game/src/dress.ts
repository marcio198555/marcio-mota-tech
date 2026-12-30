// 5.0: no emoji of the phone anywhere in the game: they look different on every device, and like none of our things. Where a
// text (in any language) has one, a sign of clay stands in its place (signs.ts), or a toy of the game. The texts keep their
// emoji for the messages that players send to each other.

import { sign } from './signs';
import type { Sign } from './signs';

const WHO: Readonly<Record<string, Sign | `toy:${string}`>> = {
  '🏆': 'trophy', '🎨': 'hanger', '🖼': 'images', '🎁': 'gift', '🔒': 'lock', '❄': 'snow', '🩹': 'repair', '🛡': 'shield', '🎯': 'missions',
  '❤': 'heart', '🖤': 'heart', '⏱': 'clock', '⏰': 'clock', '🏁': 'flag', '⭐': 'star', '★': 'star', '✨': 'perfect', '🏹': 'arrow', '⚡': 'blitz',
  '💡': 'hint', '🗺': 'worlds', '📚': 'album', '🔁': 'again', '📅': 'daily', '🔥': 'flame', '🏅': 'medal', '🔓': 'unlock', '❔': 'mystery',
  '💣': 'bomb', '🤝': 'two', '🎉': 'party', '🎆': 'party', '👉': 'arrow', '♪': 'music', '👋': 'wave', '👏': 'clap', '😄': 'laugh', '😮': 'wow',
  '🎂': 'toy:cake', '🍀': 'toy:clover', '🙏': 'toy:sunflower',
};
const ANY = new RegExp(`(?:${Object.keys(WHO).join('|')})\\uFE0F?`, 'gu');

/** The picture for an emoji of our texts, or '' when there is none. */
export function pictureOf(emoji: string, cls = ''): string {
  const w = WHO[emoji.replace('\uFE0F', '')];
  if (!w) return '';
  if (w.startsWith('toy:')) return `<img class="cs${cls ? ' ' + cls : ''}" src="assets/pics/t/${w.slice(4)}.webp" alt="" draggable="false" decoding="async">`;
  return sign(w as Sign, cls);
}

function dress(node: Node): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.nodeValue ?? '';
    ANY.lastIndex = 0;
    if (!text || !ANY.test(text)) return;
    const parent = node.parentElement;
    if (!parent || /^(TEXTAREA|SCRIPT|STYLE|TITLE|OPTION)$/.test(parent.tagName) || parent.closest('svg')) return;
    const box = document.createElement('template');
    let from = 0;
    ANY.lastIndex = 0;
    for (let m = ANY.exec(text); m; m = ANY.exec(text)) {
      if (m.index > from) box.content.append(text.slice(from, m.index));
      const pic = document.createElement('template');
      pic.innerHTML = pictureOf(m[0], m[0].startsWith('🖤') ? 'in off' : 'in');
      box.content.append(pic.content);
      from = m.index + m[0].length;
    }
    if (from < text.length) box.content.append(text.slice(from));
    parent.replaceChild(box.content, node);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  const found: Node[] = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    ANY.lastIndex = 0;
    if (ANY.test(n.nodeValue ?? '')) found.push(n);
  }
  found.forEach(dress);
}

/** From now on, whatever text comes onto the page. */
export function dressAll(): void {
  dress(document.body);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') dress(m.target);
      else m.addedNodes.forEach(dress);
    }
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
