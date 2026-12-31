// 5.0: a board that clears itself, on a card over the page: the demo of a set of the collections, and the film of a
// victory, with its time, that the player can send. The film is recorded while he watches it. A phone that cannot
// record sends a picture.

import type { Sfx } from './audio';
import { t } from './i18n';
import { ICON } from './icons';
import { lite } from './lite';
import type { Native } from './native';
import { calm } from './motion';
import { ready, scene, strike } from './stage';
import type { Scene } from './stage';
import type { Level } from './types';
import type { Theme } from './view';

export interface ShowButton {
  label: string;
  primary?: boolean;
  icon?: string;
  run(close: () => void): void;
}

export interface ShowOptions {
  root: HTMLElement;
  sfx: Sfx;
  native: Native;
  level: Level;
  theme: Theme;
  mono: boolean;
  /** The arrows in the order in which they leave. */
  order: readonly number[];
  /** Above the board: what it is. */
  title: string;
  /** Below the board when it is empty: the time and the stars (a film only). */
  foot?: string;
  /** Records it, and offers it for sending with this text. */
  film?: { text: string };
  buttons: readonly ShowButton[];
  /** A line under the board (how to earn a set). */
  note?: string;
  closed?(): void;
}

export interface Show {
  close(): void;
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

/** The kind of film this phone can make ('' : none). MP4 first: every app takes it. */
function filmType(): string {
  if (typeof MediaRecorder === 'undefined' || !('captureStream' in HTMLCanvasElement.prototype)) return '';
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => MediaRecorder.isTypeSupported(m)) ?? '';
}

let current: Show | null = null;

/** Closes the card if one is open (the way back of the phone). */
export function closeShow(): boolean {
  if (!current) return false;
  current.close();
  return true;
}

/** Is a board on the card just now? (The stage is taken.) */
export const showing = (): boolean => !!current;

export function openShow(o: ShowOptions): Show {
  closeShow();
  const small = lite();
  const W = small ? 540 : 720;
  // a film is tall like a phone (title, board, time); a demo is the board alone
  const H = o.film ? Math.round((W * 16) / 9) : Math.round(W * 1.12);
  const top = o.film ? Math.round(W * 0.24) : 0;
  const bh = o.film ? Math.round(W * 1.3) : H;
  const type = o.film && !calm() ? filmType() : '';
  const el = document.createElement('div');
  el.className = 'show';
  el.innerHTML = `<div class="show-card${o.film ? ' film' : ''}" role="dialog" aria-modal="true" aria-label="${esc(o.title)}">
<button type="button" class="ibtn show-x" aria-label="×">✕</button>
${o.film ? '' : `<h2>${esc(o.title)}</h2>`}
<div class="show-screen"><canvas width="${W}" height="${H}"></canvas>${type ? `<span class="show-rec">${esc(t('film.making'))}</span>` : ''}</div>
${o.note ? `<p class="show-note">${esc(o.note)}</p>` : ''}
<div class="show-btns">${o.buttons.map((b, i) => `<button type="button" class="${b.primary ? 'cta slim' : 'mbtn'}" data-b="${i}">${b.icon ?? ''}${b.primary ? `<b>${esc(b.label)}</b>` : `<span>${esc(b.label)}</span>`}</button>`).join('')}${o.film ? `<button type="button" class="cta slim" data-send disabled>${ICON.share}<b>${esc(type ? t('film.send') : t('win.share'))}</b></button>` : ''}</div>
</div>`;
  o.root.append(el);
  const out = el.querySelector('canvas') as HTMLCanvasElement;
  const g = out.getContext('2d') as CanvasRenderingContext2D;
  let closed = false;
  let raf = 0;
  let timer = 0;
  let recorder: MediaRecorder | null = null;
  let file: Blob | null = null;
  let sc: Scene | null = null;
  const later = (ms: number, run: () => void) => (timer = window.setTimeout(() => !closed && run(), ms));
  const close = () => {
    if (closed) return;
    closed = true;
    current = null;
    window.clearTimeout(timer);
    cancelAnimationFrame(raf);
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    el.remove();
    strike();
    o.closed?.();
  };
  el.addEventListener('click', (e) => e.target === el && close());
  (el.querySelector('.show-x') as HTMLElement).addEventListener('click', close);
  el.querySelectorAll<HTMLElement>('[data-b]').forEach((b) => b.addEventListener('click', () => o.buttons[Number(b.dataset.b)].run(close)));
  const send = el.querySelector<HTMLButtonElement>('[data-send]');
  send?.addEventListener('click', () => {
    const text = o.film?.text ?? '';
    if (file) o.native.shareVideo(file, text);
    else o.native.shareImage(out.toDataURL('image/png'), text);
  });

  const font = getComputedStyle(document.body).fontFamily;
  let footAt = 0;
  const frame = () => {
    if (closed || !sc) return;
    const T = o.theme;
    const back = g.createLinearGradient(0, 0, 0, H);
    back.addColorStop(0, T.plate[0]);
    back.addColorStop(1, T.lip);
    g.fillStyle = back;
    g.fillRect(0, 0, W, H);
    sc.into(g, 0, top);
    if (o.film) {
      const light = !!T.set?.pale || T.lip === T.stuff?.light?.lip;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = light ? '#1B2250' : '#FFFFFF';
      g.font = `900 ${W * 0.085}px ${font}`;
      g.fillText('Fletch', W / 2, W * 0.1);
      g.font = `700 ${W * 0.043}px ${font}`;
      g.globalAlpha = 0.8;
      g.fillText(o.title, W / 2, W * 0.185, W * 0.9);
      if (footAt && o.foot) {
        const u = Math.min(1, (performance.now() - footAt) / 500);
        g.globalAlpha = u;
        g.font = `900 ${W * 0.1}px ${font}`;
        g.fillText(o.foot, W / 2, H - W * 0.12 + (1 - u) * (1 - u) * W * 0.05, W * 0.9);
      }
      g.globalAlpha = 1;
    }
    raf = requestAnimationFrame(frame);
  };

  /** The arrows leave one after the other; a big board several at a time, so that no film gets long. */
  const play = (i: number, per: number, gap: number) => {
    const s = sc as Scene;
    for (let k = 0; k < per && i < o.order.length; k++, i++) {
      const a = s.board.get(o.order[i]);
      if (!a) continue;
      const pr = s.board.probe(a.id);
      const flying = a.vane ? { ...a, dir: s.board.dirOf(a.id) } : a;
      s.board.remove(a.id);
      const last = s.board.remaining === 0;
      s.view.exit(flying, pr.steps, undefined, last);
      if (k === 0) {
        o.sfx.touch(o.theme.set?.voice ?? 'wood');
        o.sfx.note(Math.floor((i / Math.max(1, o.order.length - 1)) * 12));
      }
      if (last) o.sfx.finale();
    }
    if (i < o.order.length) later(gap, () => play(i, per, gap));
    else
      later(1100, () => {
        footAt = performance.now();
        later(1500, done);
      });
  };

  const done = () => {
    if (recorder) {
      recorder.stop();
      return;
    }
    if (send) send.disabled = false;
    if (!o.film) later(900, begin); // a demo begins again
  };

  const begin = () => {
    footAt = 0;
    sc = scene(o.level, o.theme, o.mono, W, bh);
    cancelAnimationFrame(raf);
    frame();
    const n = o.order.length;
    const gap = Math.max(90, Math.min(o.film ? 430 : 520, 5200 / Math.max(1, n)));
    later(700, () => play(0, Math.max(1, Math.ceil((n * gap) / 6500)), gap));
  };

  void ready(o.theme).then(() => {
    if (closed) return;
    o.sfx.unlock();
    begin();
    if (!type) {
      if (o.film && send) send.disabled = false; // a picture of the full board can be sent at once
      return;
    }
    try {
      const stream = out.captureStream(30);
      const sound = o.sfx.record();
      if (sound) for (const tr of sound.getAudioTracks()) stream.addTrack(tr);
      const parts: Blob[] = [];
      recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: small ? 2_500_000 : 4_000_000 });
      recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
      recorder.onstop = () => {
        o.sfx.recorded();
        recorder = null;
        if (closed) return;
        const blob = new Blob(parts, { type: type.split(';')[0] });
        file = blob.size > 1000 ? blob : null;
        el.querySelector('.show-rec')?.remove();
        if (send) send.disabled = false;
      };
      recorder.start(250);
    } catch {
      recorder = null;
      el.querySelector('.show-rec')?.remove();
      if (send) send.disabled = false;
    }
  });
  current = { close };
  return current;
}
