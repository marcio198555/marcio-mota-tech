// 2.0.1 PROGRESS: the progress features, wired to the screens without
// rewriting them: streak shield and repair, friend codes, statistics, world
// chests, save backup, Frost palette lines, sharing a past day.
// ui.ts draws the screens as before; this module adds its parts to them each
// time they are drawn (MutationObserver on the screen roots) and main.ts calls
// it at a few marked places.

import { FILM_ART } from './kinds';
import { chestAfterWin, chestState, openChest, CHEST_HINTS } from './chests';
import { sign } from './signs'; // 5.0
import type { Sign } from './signs';
import { clock, compare, makeCode } from './challenge';
import type { BoardKind, FriendCode } from './challenge';
import { language, t } from './i18n';
import { ICON } from './icons';
import { readCode } from './links'; // 2.1
import { worldName } from './journey-ui';
import { makeLevel } from './levels';
import { calm } from './motion';
import type { Native } from './native';
import type { Sfx } from './audio';
import { totalStars } from './palettes';
import { painted, pagesComplete } from './album'; // 2.1
import { CUP } from './duel'; // 5.0
import { PAGE_COUNT, PICTURE_COUNT } from './pictures'; // 2.1
import { winterDay, winterWins } from './season';
import { answerText, dailyShareText, levelShareText } from './share'; // 2.1: answerText
import { statsView, trackStats, weekOf } from './stats';
import { SIZES } from './fans';
import { mergeSave } from './store';
import type { Save, Store } from './store';
import { recordDaily, streakInfo } from './streak';
import type { SpecialKind } from './types';
import type { ModalAction, ModalOptions, UI } from './ui';

export interface Host {
  store: Store;
  ui: UI;
  native: Native;
  sfx: Sfx;
  today(): number;
  /** Starts a board for a friend's code. */
  playFriend(f: FriendCode): void;
  /** Starts a daily board (today, yesterday or the archive). */
  playDay(day: number): void;
  restart(): void;
  home(): void;
  /** 2.1: goes on with the player's own current level. */
  play(): void;
  /** Settings changed underneath (backup import): apply them and go home. */
  reload(): void;
  /** Draws the world map again. */
  map(): void;
}

/** What the current board needs to know about a friend challenge. */
export interface FriendPlay {
  kind: BoardKind;
  n: number;
  day: number;
  friend?: FriendCode | null;
  trial?: boolean;
  /** 2.1: first board of someone who came through a friend's link. */
  newcomer?: boolean;
}

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

const score = (stars: number, secs: number): string => `${'★'.repeat(Math.max(1, Math.min(3, stars)))}${secs > 0 ? ' · ' + clock(secs) : ''}`;

/** Small marks for the level tiles: padlock, mystery, bomb (drawn for this game). */
/** 5.0: the same clay pictures as on the boards (play-draw.ts). */
const KIND_ICON: Partial<Record<SpecialKind, string>> = { lock: 'lock-0', fog: 'mystery', bomb: 'bomb', ...Object.fromEntries(FILM_ART.map((k) => [k, k])) };
/** The marks on the tiles; the plain style has them in slate and gold, like its other signs. */
const kindIcon = (k: SpecialKind): string => (document.documentElement.dataset.style === 'pure' ? `p/${({ lock: 'lock', fog: 'mystery', bomb: 'bomb' } as Partial<Record<SpecialKind, string>>)[k] ?? k}` : `m/${KIND_ICON[k]}`);


/** Bar chart icon for the statistics button (same stroke style as icons.ts). */
export const STATS_ICON =
  '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16"/><path d="M7 16.5v-5"/><path d="M12 16.5V6"/><path d="M17 16.5v-8"/></svg>';

// ---- backup code -----------------------------------------------------------

const PREFIX = 'FLETCH1:';

export function encodeBackup(s: Save): string {
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return PREFIX + btoa(bin);
}

/** Reads a backup code (spaces and line breaks allowed, text around it ignored). Null when it is not one. */
export function decodeBackup(text: string): Save | null {
  if (typeof text !== 'string') return null;
  const at = text.toUpperCase().indexOf(PREFIX);
  if (at < 0) return null;
  const body = text.slice(at + PREFIX.length).replace(/\s+/g, '');
  const m = /^[A-Za-z0-9+/]+={0,2}/.exec(body);
  if (!m) return null;
  try {
    const bin = atob(m[0]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const raw = JSON.parse(new TextDecoder().decode(bytes)) as Partial<Save>;
    if (!raw || typeof raw !== 'object' || raw.v !== 1 || typeof raw.level !== 'number' || !raw.stars || typeof raw.stars !== 'object') return null;
    return mergeSave(raw);
  } catch {
    return null;
  }
}

// ---- the module ------------------------------------------------------------

export class Progress {
  private readonly h: Host;
  private readonly kinds = new Map<number, SpecialKind[]>();
  private tileJob = 0;

  constructor(host: Host) {
    this.h = host;
    trackStats(
      () => this.h.store.data,
      () => this.h.store.save(),
    );
    const watch = (id: string, fn: (el: HTMLElement) => void) => {
      const el = document.getElementById(id);
      if (!el) return;
      new MutationObserver(() => {
        try {
          fn(el);
        } catch (err) {
          console.warn('progress: decoration failed', err);
        }
      }).observe(el, { childList: true });
    };
    watch('scr-daily', (el) => this.decorateDaily(el));
    watch('scr-settings', (el) => this.decorateSettings(el));
    watch('scr-levels', (el) => this.decorateLevels(el));
    const lv = document.getElementById('scr-levels');
    // A ready chest on the map opens on tap (before the world card under it).
    lv?.addEventListener(
      'click',
      (e) => {
        const c = (e.target as HTMLElement).closest('[data-chest]') as HTMLElement | null;
        if (!c) return;
        e.preventDefault();
        e.stopPropagation();
        const w = Number(c.dataset.chest);
        const hints = openChest(this.save, w);
        if (!hints) return;
        this.h.store.save();
        this.h.sfx.click();
        this.chestMoment({ w, hints }, () => this.h.map());
      },
      true,
    );
  }

  private get save(): Save {
    return this.h.store.data;
  }

  // ---- daily screen ---------------------------------------------------------

  private decorateDaily(el: HTMLElement): void {
    const box = el.querySelector('.daily');
    if (!box || box.querySelector('.s-streak')) return;
    const d = this.save.daily;
    const today = this.h.today();
    const info = streakInfo(d, today);
    let card = '';
    if (info.state === 'repair') {
      const back = d.last === today;
      card = `<div class="s-streak s-repair"><span class="s-ic">${sign('repair')}</span><span class="s-txt"><b>${esc(
        back ? t('social.repair.back') : t('social.repair.title', { n: info.value }),
      )}</b><small>${esc(back ? t('social.repair.back.sub', { n: info.repairTo }) : t('social.repair.sub'))}</small></span><button class="mbtn primary s-fix" id="d-repair"><span>${esc(
        t('social.repair.btn'),
      )}</span></button></div>`;
    } else if (info.state === 'shield') {
      card = `<div class="s-streak s-shield saving"><span class="s-ic">${sign('shield')}</span><span class="s-txt"><b>${esc(t('social.shield.saving'))}</b><small>${esc(
        t('social.shield.saving.sub', { n: info.value }),
      )}</small></span></div>`;
    } else {
      card = `<div class="s-streak s-shield${info.shieldFree ? '' : ' used'}"><span class="s-ic">${sign('shield')}</span><span class="s-txt"><b>${esc(
        info.shieldFree ? t('social.shield.ready') : t('social.shield.used'),
      )}</b><small>${esc(info.shieldFree ? t('social.shield.ready.sub') : t('social.shield.used.sub'))}</small></span></div>`;
    }
    const stats = box.querySelector('.stats3');
    if (stats) stats.insertAdjacentHTML('afterend', card);
    else box.insertAdjacentHTML('afterbegin', card);
    const rep = box.querySelector('#d-repair');
    if (rep) rep.addEventListener('click', () => this.go(() => this.h.playDay(today - 1)));

    // Calendar: days kept by the shield, repaired days, yesterday to repair, today to share.
    const kept = new Set(d.kept);
    const fixed = new Set(d.fixed);
    box.querySelectorAll('#d-cal [data-day]').forEach((b) => {
      const day = Number((b as HTMLElement).dataset.day);
      if (fixed.has(day)) b.classList.add('fixed');
      if (day === today - 1 && info.state === 'repair') b.classList.add('fix');
    });
    const base = Number((box.querySelector('#d-cal') as HTMLElement | null)?.dataset.base ?? -1);
    box.querySelectorAll('#d-cal > i:not(.pad), #d-cal > button').forEach((c) => {
      const day = base >= 0 ? base + Number(c.textContent) - 1 : -1;
      if (kept.has(day)) {
        c.classList.add('kept');
        c.setAttribute('title', '🛡');
      }
      if (c.classList.contains('today') && c.classList.contains('on')) {
        const cell = c as HTMLElement;
        cell.dataset.day = String(today);
        cell.setAttribute('role', 'button');
        cell.tabIndex = 0;
        cell.classList.add('tap');
      }
    });

    // Friend's code.
    const cal = box.querySelector('.cal');
    const friend = `<div class="s-friend"><h3>🎯 ${esc(t('social.friend.title'))}</h3><p>${esc(t('social.friend.sub'))}</p>
<form class="s-code" id="d-code-form" autocomplete="off"><input id="d-code" type="text" inputmode="text" autocapitalize="characters" spellcheck="false" maxlength="400" placeholder="L37-3-83" aria-label="${esc(
      t('social.friend.title'),
    )}"><button class="mbtn primary" type="submit"><span>${esc(t('social.friend.go'))}</span></button></form><p class="s-err" id="d-code-err" role="alert"></p></div>`;
    if (cal) cal.insertAdjacentHTML('afterend', friend);
    else box.insertAdjacentHTML('beforeend', friend);
    const form = box.querySelector('#d-code-form') as HTMLFormElement;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = box.querySelector('#d-code') as HTMLInputElement;
      const err = box.querySelector('#d-code-err') as HTMLElement;
      const f = readCode(input.value); // 2.1: a play link, a whole message, or a code
      let msg = '';
      if (!f) msg = t('social.friend.bad');
      else if (f.kind === 'daily' && f.n > today + 1) msg = t('social.friend.future'); // 2.1: tomorrow is already today further east
      if (msg || !f) {
        err.textContent = msg;
        input.classList.remove('bad');
        void input.offsetWidth;
        input.classList.add('bad');
        this.h.native.haptic('bump');
        return;
      }
      err.textContent = '';
      input.blur();
      this.go(() => this.h.playFriend(f));
    });
  }

  private go(run: () => void): void {
    this.h.sfx.unlock();
    this.h.sfx.click();
    run();
  }

  /** A day of the calendar was tapped: share or play again a finished day, play the others. */
  dayTapped(day: number): void {
    const d = this.save.daily;
    const stars = d.done[String(day)] ?? 0;
    if (!(stars > 0)) {
      this.h.playDay(day);
      return;
    }
    const sc = d.score[String(day)];
    const hearts = sc && sc.length === 2 ? sc[0] : undefined;
    const secs = sc && sc.length === 2 ? sc[1] : 0;
    let title: string;
    try {
      const dt = new Date(Date.UTC(2026, 0, 1 + day));
      title = dt.toLocaleDateString(language(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
      title = title.charAt(0).toUpperCase() + title.slice(1);
    } catch {
      title = t('social.share.title', { n: day + 1 });
    }
    const lines: string[] = [];
    if (typeof hearts === 'number') lines.push(`${'❤️'.repeat(Math.max(0, Math.min(3, hearts)))}${'🖤'.repeat(3 - Math.max(0, Math.min(3, hearts)))}${secs ? '  ⏱ ' + clock(secs) : ''}`);
    lines.push(`${t('daily.title')} #${day + 1}`);
    this.h.ui.modal({
      title,
      stars,
      lines,
      actions: [
        {
          label: t('social.day.share'),
          kind: 'primary',
          icon: ICON.share,
          keepOpen: true,
          run: () => this.h.native.share(dailyShareText({ day, stars, hearts, secs, streak: 0 })),
        },
        { label: t('win.replay'), run: () => this.h.playDay(day) },
        { label: t('common.close'), run: () => {} },
      ],
      onDismiss: () => {},
    });
  }

  /**
   * The first or a new best win of a daily board: score kept for the share card,
   * streak (today, or yesterday as a repair). Returns the lines for the win dialog.
   */
  dailyWon(day: number, stars: number, prevStars: number, hearts: number, secs: number, first: boolean, live = false): string[] {
    const s = this.save;
    const d = s.daily;
    const key = String(day);
    const old = d.score[key];
    if (!old || old.length !== 2 || stars > prevStars || (stars === prevStars && secs < old[1])) d.score[key] = [hearts, secs];
    const lines: string[] = [];
    if (!first) return lines;
    const keptBefore = d.kept.length;
    const res = recordDaily(d, day, live ? day : this.h.today()); // begun on its own day: no repair, whatever the clock says now
    if (res === 'repaired') lines.push(t('social.repair.done', { n: d.streak }));
    else if (d.kept.length > keptBefore) lines.push(t('social.shield.kept'));
    if (winterDay(day) && winterWins(d.done) === 1) lines.push(t('social.frost.got'));
    return lines;
  }

  // ---- friend challenges ------------------------------------------------------

  /** One line shown above the board while a friend challenge is played. 2.1: a newcomer reads how to play under it. */
  friendBanner(f: FriendCode, trial: boolean, newcomer = false): string {
    const head = f.stars ? t('social.friend.banner', { score: score(f.stars, f.secs) }) : t('social.friend.banner0');
    if (newcomer) return `${head}\n${t('tut.1')}`;
    return trial ? `${head}\n${t('social.friend.trial')}` : head;
  }

  /**
   * Win dialog of a friend challenge (level, daily or picture). 2.1: `share` replaces the answer
   * text, e.g. to send a picture card with it.
   */
  friendModal(p: FriendPlay, stars: number, secs: number, extra: string[], share?: () => void): ModalOptions {
    const f = p.friend as FriendCode;
    const r = compare(f, stars, secs);
    const title = !f.stars ? t('social.friend.won.title') : r > 0 ? t('social.friend.won.title') : r === 0 ? t('social.friend.tie.title') : t('social.friend.lost.title');
    const lines = [!f.stars ? t('social.friend.done') : r > 0 ? t('social.friend.won') : r === 0 ? t('social.friend.tie') : t('social.friend.lost')];
    lines.push(t('social.friend.you', { score: score(stars, secs) }));
    if (f.stars) lines.push(t('social.friend.them', { score: score(f.stars, f.secs) }));
    lines.push(...extra);
    const answer = share ?? (() => this.h.native.share(answerText(p.kind, p.kind === 'daily' ? p.day : p.n, stars, secs, !!f.stars && r > 0, f.grown)));
    const actions: ModalAction[] = [
      { label: t('social.friend.back'), kind: 'primary', icon: ICON.share, keepOpen: true, run: answer },
      { label: t('win.replay'), run: () => this.h.restart() },
      // 2.1: someone who came through a friend's link and has not played yet goes straight on, without a menu.
      p.newcomer || (this.save.level === 1 && !this.save.wins) ? { label: t('links.go'), run: () => this.h.play() } : { label: t('win.home'), run: () => this.h.home() },
    ];
    return { title, stars, lines, actions, onDismiss: () => this.h.home() };
  }

  // ---- chests -------------------------------------------------------------------

  /** After the win of level `n`: opens the chest of a world just completed. */
  chestAfterWin(n: number): { w: number; hints: number } | null {
    return chestAfterWin(this.save, n);
  }

  /** 3.0: the chest of a finished world opens in the dialog of its last level: one dialog says everything. */
  withChest(o: ModalOptions, chest: { w: number; hints: number } | null): ModalOptions {
    if (!chest) return o;
    this.chestSounds();
    return { ...o, art: o.art ? `<div class="arts">${this.chestArt(chest)}${o.art}</div>` : this.chestArt(chest), body: this.chestText(chest) };
  }

  private chestArt(c: { hints: number }): string {
    // 5.0: the family's chest really opens: fourteen pictures of it, one beside the other (tools/toys/props.py film)
    const pure = this.save.settings.style === 'pure';
    const chest = pure ? sign('chest', 'ch-a') + sign('open', 'ch-b') : '<span class="ch-film"><img src="assets/ui/chest-film.webp" alt="" draggable="false"></span>';
    const sparks = pure ? '' : [[-96, -92], [-58, -132], [4, -148], [62, -128], [98, -86], [-122, -40], [124, -34]].map(([x, y], i) => `<i class="ch-spark" style="--x:${x}px;--y:${y}px;--d:${i % 3}">${sign('star')}</i>`).join('');
    return `<div class="chest-stage${calm() ? ' still' : ''}"><i class="ch-rays"></i>${chest}${sparks}<span class="chest-gain" dir="ltr">${sign('hint')}+${c.hints}</span></div>`;
  }

  private chestText(c: { w: number; hints: number }): string {
    return t('social.chest.body', { world: worldName(c.w), n: c.hints || CHEST_HINTS });
  }

  private chestSounds(): void {
    const still = calm();
    this.h.sfx.unlock();
    this.h.native.haptic('win');
    if (!still && this.h.sfx.bank.has('small')) window.setTimeout(() => this.h.sfx.chest(), 560); // 5.0: the lid, the hinge, the light
    else {
      if (!still) window.setTimeout(() => this.h.sfx.opened(), 620);
      window.setTimeout(() => this.h.sfx.win(), still ? 0 : 900);
    }
  }

  /** The chest of world `w` opens (a touch on the map): a short moment of its own. */
  chestMoment(c: { w: number; hints: number }, then: () => void): void {
    this.chestSounds();
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      then();
    };
    this.h.ui.modal({
      title: t('social.chest.title'),
      art: this.chestArt(c),
      body: this.chestText(c),
      actions: [{ label: t('social.chest.btn'), kind: 'primary', run: go }],
      onDismiss: go,
    });
  }

  // ---- world map and level tiles ----------------------------------------------

  private decorateLevels(el: HTMLElement): void {
    const s = this.save;
    el.querySelectorAll('.wcard').forEach((card) => {
      const c = card as HTMLElement;
      const w = Number(c.dataset.w || c.dataset.lock);
      if (!w || c.querySelector('.wchest')) return;
      const st = chestState(s, w);
      const label = st === 'ready' ? ` role="button" tabindex="0" aria-label="${esc(t('social.chest.tap'))}" data-chest="${w}"` : ' aria-hidden="true"';
      c.insertAdjacentHTML('beforeend', `<span class="wchest ${st}"${label}>${sign(st === 'open' ? 'open' : 'chest')}</span>`);
    });
    const tiles = el.querySelectorAll('.tiles [data-n]');
    if (!tiles.length || s.settings.special === false) return;
    // Marks of the special arrows, worked out one level at a time so the screen never stalls.
    const job = ++this.tileJob;
    const list = Array.from(tiles) as HTMLElement[];
    const step = (i: number) => {
      if (job !== this.tileJob || i >= list.length || !list[i].isConnected) return;
      const b = list[i];
      const n = Number(b.dataset.n);
      let k = this.kinds.get(n);
      const cached = !!k;
      if (!k) {
        k = makeLevel(n, true).special ?? [];
        this.kinds.set(n, k);
      }
      if (k.length && !b.querySelector('.tkind')) {
        b.insertAdjacentHTML('beforeend', `<span class="tkind">${k.filter((x) => KIND_ICON[x]).map((x) => `<img src="assets/pics/i/${kindIcon(x)}.webp" alt="" draggable="false">`).join('')}</span>`);
      }
      if (cached) step(i + 1);
      else window.setTimeout(() => step(i + 1), 0);
    };
    step(0);
  }

  // ---- settings: backup ---------------------------------------------------------

  private decorateSettings(el: HTMLElement): void {
    const box = el.querySelector('.settings');
    if (!box || box.querySelector('.s-backup')) return;
    const group = `<div class="group s-backup">
<button class="rowi link" id="s-export"><span>${esc(t('social.backup.export'))}<small class="hint">${esc(t('social.backup.hint'))}</small></span><i class="s-chev">›</i></button>
<button class="rowi link" id="s-import"><span>${esc(t('social.backup.import'))}</span><i class="s-chev">›</i></button>
</div>`;
    const fb = box.querySelector('#s-feedback');
    const anchor = fb ? fb.closest('.group') : null;
    if (anchor) anchor.insertAdjacentHTML('beforebegin', group);
    else box.insertAdjacentHTML('beforeend', group);
    box.querySelector('#s-export')?.addEventListener('click', () => this.go(() => this.exportSave()));
    box.querySelector('#s-import')?.addEventListener('click', () => this.go(() => this.importSave()));
  }

  exportSave(): void {
    this.h.store.flush();
    const code = encodeBackup(this.save);
    this.h.ui.modal({
      title: t('social.backup.code.title'), sign: 'key',
      body: t('social.backup.code.body'),
      html: `<textarea class="s-codebox" id="s-codebox" readonly rows="4" spellcheck="false">${esc(code)}</textarea>`,
      actions: [
        { label: t('social.backup.share'), kind: 'primary', icon: ICON.share, keepOpen: true, run: () => this.h.native.share(code) },
        { label: t('social.backup.copy'), keepOpen: true, run: () => this.copy(code) },
        { label: t('common.close'), run: () => {} },
      ],
      onDismiss: () => {},
    });
  }

  private copy(code: string): void {
    const done = () => this.h.ui.toast(t('social.backup.copied'));
    const fallback = () => {
      const box = document.getElementById('s-codebox') as HTMLTextAreaElement | null;
      if (!box) return;
      box.focus();
      box.select();
      box.setSelectionRange(0, code.length);
      try {
        if (document.execCommand('copy')) done();
      } catch {
        /* the code stays selected: the player can copy it by hand */
      }
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(code).then(done, fallback);
        return;
      }
    } catch {
      /* fall back below */
    }
    fallback();
  }

  importSave(): void {
    this.h.ui.modal({
      title: t('social.backup.import'), sign: 'key',
      body: t('social.backup.paste'),
      html: `<textarea class="s-codebox" id="s-paste" rows="4" spellcheck="false" autocapitalize="off" placeholder="FLETCH1:…"></textarea><p class="s-err" id="s-paste-err" role="alert"></p>`,
      actions: [
        {
          label: t('social.backup.go'),
          kind: 'primary',
          keepOpen: true,
          run: () => {
            const box = document.getElementById('s-paste') as HTMLTextAreaElement | null;
            const data = decodeBackup(box ? box.value : '');
            if (!data) {
              const err = document.getElementById('s-paste-err');
              if (err) err.textContent = t('social.backup.bad');
              this.h.native.haptic('bump');
              return;
            }
            this.confirmImport(data);
          },
        },
        { label: t('common.cancel'), run: () => {} },
      ],
      onDismiss: () => {},
    });
  }

  private confirmImport(data: Save): void {
    const s = this.save;
    this.h.ui.modal({
      title: t('social.backup.ask'), sign: 'key',
      body: t('social.backup.ask.body', {
        a: s.level,
        s: totalStars(s.stars, s.daily.done, s.pics), // 2.1
        b: data.level,
        t: totalStars(data.stars, data.daily.done, data.pics),
      }),
      actions: [
        {
          label: t('social.backup.replace'),
          kind: 'danger',
          run: () => {
            this.h.store.replace(data);
            this.kinds.clear();
            this.h.reload();
            this.h.ui.toast(t('social.backup.done'));
          },
        },
        { label: t('common.cancel'), run: () => {} },
      ],
      onDismiss: () => {},
    });
  }

  // ---- statistics -----------------------------------------------------------------

  statsHtml(streakNow: number): string {
    const v = statsView(this.save, streakNow);
    const nf = (n: number) => {
      try {
        return n.toLocaleString(language());
      } catch {
        return String(n);
      }
    };
    const mins = Math.floor(v.playMs / 60000);
    const time = mins >= 60 ? t('social.time.hm', { h: Math.floor(mins / 60), m: mins % 60 }) : t('social.time.m', { m: mins });
    const tile = (ic: Sign, val: string, label: string, cls = '') =>
      `<div class="st-tile${cls}"><span class="st-ic">${sign(ic)}</span><b>${esc(val)}</b><span>${esc(label)}</span></div>`;
    // 5.0: four big numbers on tiles, everything else as calm rows: sign, words, number
    const row = (ic: Sign, val: string, label: string, cls = '') => `<div class="st-row${cls}"><span class="st-ic">${sign(ic)}</span><span>${esc(label)}</span><b>${esc(val)}</b></div>`;
    const section = (title: string, body: string) => `<section class="st-sec"><h3>${esc(title)}</h3><div class="group">${body}</div></section>`;
    const lvl = this.save.level;
    const sp = (need: number, ic: Sign, val: number, label: string) =>
      lvl > need || val > 0 ? row(ic, nf(val), label) : row(ic, '—', t('social.stats.from', { n: need }), ' off');
    return `<div class="stats-page">
<div class="st-hero">
  ${tile('flag', nf(v.levels), t('social.stats.levels'), ' big')}
  ${tile('star', nf(v.stars), t('social.stats.stars'), ' big')}
  ${tile('perfect', nf(v.perfect), t('social.stats.perfect'), ' big')}
  ${tile('clock', time, t('social.stats.time'), ' big')}
</div>
${this.fanStats(nf, row, section)}
${section(
  t('social.stats.play'),
  row('arrow', nf(v.arrows), t('social.stats.arrows')) +
    row('blitz', v.bestCombo > 1 ? '×' + nf(v.bestCombo) : '—', t('social.stats.combo')) +
    row('hint', nf(v.hints), t('social.stats.hints')) +
    row('worlds', nf(v.worlds), t('social.stats.worlds')) +
    row('chest', nf(v.chests), t('social.stats.chests')) +
    row('trophy', `${v.trophies}/${v.trophiesTotal}`, t('social.stats.trophies')),
)}
${section(
  // 2.1: hidden pictures
  t('pic.home'),
  row('images', `${painted(this.save)}/${PICTURE_COUNT}`, t('pic.stats.painted')) +
    row('perfect', nf(Object.keys(this.save.pics).filter((k) => this.save.pics[k] >= 3).length), t('pic.stats.perfect')) +
    row('album', `${pagesComplete(this.save)}/${PAGE_COUNT}`, t('pic.stats.pages')),
)}
${section(t('rush.name'), row('blitz', v.rushBest > 0 ? nf(v.rushBest) : '—', t('social.stats.rushbest')) + row('again', nf(v.rushRuns), t('social.stats.rushruns')))}
${section(
  t('social.stats.daily'),
  row('daily', nf(v.dailies), t('social.stats.dailies')) +
    row('flame', nf(v.streak), t('social.stats.streak')) +
    row('medal', nf(v.best), t('social.stats.best')) +
    row('shield', nf(v.shields), t('social.stats.shields')) +
    row('repair', nf(v.repairs), t('social.stats.repairs')),
)}
${this.newGames(nf, row, section)}
${section(
  t('social.stats.special'),
  sp(21, 'unlock', v.unlocks, t('social.stats.unlocks')) + sp(41, 'mystery', v.reveals, t('social.stats.reveals')) + sp(61, 'bomb', v.defuses, t('social.stats.defuses')),
)}
</div>`;
  }

  /** 5.0: what somebody who loves the puzzle wants to see: this week beside the one before, each step of difficulty, the best times. */
  private fanStats(nf: (n: number) => string, row: (ic: Sign, val: string, label: string) => string, section: (title: string, body: string) => string): string {
    const st = this.save.stats;
    const week = weekOf(Date.now());
    const of = (w: number) => st.weeks?.find((r) => r[0] === w) ?? [w, 0, 0, 0, 0, 0];
    const rate = (out: number, slips: number) => (out + slips ? Math.round((100 * out) / (out + slips)) + ' %' : '—');
    const mins = (ms: number) => {
      const m = Math.round(ms / 60000);
      return m >= 60 ? t('social.time.hm', { h: Math.floor(m / 60), m: m % 60 }) : t('social.time.m', { m });
    };
    const table = (head: string[], lines: [string, ...string[]][]) =>
      `<table class="st-table"><thead><tr><th></th>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${lines
        .map(([name, ...v]) => `<tr><th>${esc(name)}</th>${v.map((x) => `<td>${esc(x)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>`;
    let out = '';
    const [a, b] = [of(week), of(week - 1)];
    if (st.weeks?.length) {
      const both = (name: string, f: (r: number[]) => string): [string, string, string] => [name, f(a), f(b)];
      out += section(
        t('st5.week'),
        table([t('st5.this'), t('st5.last')], [
          both(t('social.stats.arrows'), (r) => nf(r[1])),
          both(t('st5.boards'), (r) => nf(r[3])),
          both(t('st5.accuracy'), (r) => rate(r[1], r[2])),
          both(t('social.stats.combo'), (r) => (r[5] > 1 ? '×' + nf(r[5]) : '—')),
          both(t('social.stats.time'), (r) => mins(r[4])),
        ]),
      );
    }
    const played = (st.steps ?? []).map((v, i) => [i, ...v]).filter((v) => v[1] + v[2] + v[3] > 0);
    if (played.length) {
      out += section(
        t('st5.steps'),
        table(
          played.map((v) => t('hard.' + v[0])),
          [
            [t('st5.boards'), ...played.map((v) => nf(v[1]))],
            [t('st5.accuracy'), ...played.map((v) => rate(v[2], v[3]))],
            [t('social.stats.combo'), ...played.map((v) => (v[4] > 1 ? '×' + nf(v[4]) : '—'))],
          ],
        ),
      );
    }
    const best = this.save.fan.free.best;
    const sizes = SIZES.map((s, i) => [s.id, i] as const).filter(([, i]) => [0, 1, 2, 3].some((g) => best[`${i}-${g}`]));
    if (sizes.length) {
      const time = (s: number) => (s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : '—');
      const steps = [0, 1, 2, 3].filter((g) => sizes.some(([, i]) => best[`${i}-${g}`]));
      out += section(t('st5.best'), table(steps.map((g) => t('hard.' + g)), sizes.map(([id, i]) => [id, ...steps.map((g) => time(best[`${i}-${g}`] ?? 0))])));
    }
    return out;
  }

  /** 5.0: the challenges, the Grand Prix, the duels, the island: each only when it has been played. */
  private newGames(nf: (n: number) => string, row: (ic: Sign, val: string, label: string) => string, section: (title: string, body: string) => string): string {
    const { fan: f, kart: k, duel: d, isle: i } = this.save;
    const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
    const some = (n: number) => (n > 0 ? nf(n) : '—');
    // « Victory! » as a label: without its exclamation mark
    const wins = t('kart.place.1').replace(/^[¡!\s]+|[\s!！]+$/g, '');
    let out = '';
    const free = sum(f.free.done);
    if (f.tower.best || f.clean.best || free || Object.keys(f.gold.stars).length)
      out += section(
        t('fan.name'),
        row('tower', some(f.tower.best), t('fan.tower')) +
          row('gold', some(Object.keys(f.gold.stars).length), t('fan.gold')) +
          row('one', some(f.clean.best), t('fan.clean')) +
          row('board', some(free), t('fan.free')),
      );
    if (k.races) {
      const medals = [1, 2, 3].map((m) => Object.values(k.medal).filter((v) => v === m).length);
      out += section(
        t('kart.title'),
        row('flag', `${nf(k.wins)} / ${nf(k.races)}`, wins) +
          row('cup', some(Object.values(k.cups).filter((p) => p === 1).length), t('kart.cup')) +
          row('medal', some(medals[0] + medals[1] + medals[2]), t('kart.trial')) +
          row('arrow', nf(k.all), t('kart.item.gold')),
      );
    }
    if (d.played || d.net.played)
      out += section(
        t('duel.name'),
        row('duel', `${nf(d.won)} / ${nf(d.played)}`, wins) +
          row('cup', `${Object.values(d.cup).filter((v) => v > 0).length} / ${CUP.length}`, t('duel.cup')) +
          (d.net.played ? row('online', `${nf(d.net.won)} / ${nf(d.net.played)}`, t('net.name')) : ''),
      );
    if (i.here.length)
      out += section(
        t('isle.name'),
        row('island', nf(i.here.length), t('isle.toys')) +
          row('star', some(i.raft.stars.reduce((a, b) => a + b, 0)), t('raft.title')) +
          row('mystery', some(i.seek.wins), t('seek.name')),
      );
    return out;
  }

  /** Text shared from the win dialog of a level. */
  levelShare(n: number, stars: number, secs: number, usual = true): string {
    return levelShareText({ n, stars, secs }, usual, n >= this.save.newFrom); // the code says which board of this number
  }

  /** The friend code of a board with a score (shown in tests and share texts). */
  code(kind: BoardKind, n: number, stars: number, secs: number): string {
    return makeCode(kind, n, stars, secs);
  }
}
