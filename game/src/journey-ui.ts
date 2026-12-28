// 2.0: Markup of the journey screens (world map, world levels, home hero card,
// missions panel). Pure functions: they return HTML text, ui.ts puts it on screen.

import { eggRowHtml, gemRowHtml, level3 } from './journey3';
import { ltr, t } from './i18n';
import { ICON, SIGN } from './icons';
import { claimable, done, finished, MISSION_EMOJI } from './missions';
import type { Save } from './store';
import { cardColors, progressOf, themeOf, WORLD_SIZE, worldCount, worldOf } from './worlds';
import type { WorldProgress } from './worlds';
import { sceneryFace, sceneryThumb } from './scenery'; // 2.1

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

export function worldName(w: number): string {
  const name = t('journey.world.' + themeOf(w).id);
  return w <= 20 ? name : `${name} ${Math.ceil(w / 20)}`; // 3.0: the second time round: Meadow 2
}

function colorsStyle(p: WorldProgress, s: Save): string {
  const [c1, c2] = cardColors(p.theme, s.settings.theme);
  return `--c1:${c1};--c2:${c2};--wa:${p.theme.accent}`;
}

function bar(done_: number, total: number): string {
  return `<span class="wbar"><i style="width:${Math.round((100 * done_) / total)}%"></i></span>`;
}

/** The world map: one card per world, down a gently winding path. */
export function mapHtml(s: Save): string {
  let out = '';
  const n = worldCount(s);
  for (let w = 1; w <= n; w++) {
    const p = progressOf(w, s);
    // 3.0: the land itself is the card; a world that is still closed shows what waits there, and at which level
    const next = !p.open && w > 1 && progressOf(w - 1, s).open;
    const body = `<span class="w-land">${sceneryThumb(p.theme.id, s.settings.theme)}${p.open ? '' : `<i class="w-lock">${ICON.lock}</i>`}</span>
<span class="w-txt"><small>${esc(t('journey.world.num', { n: w }))}</small><b>${esc(worldName(w))}</b>${
      p.open
        ? `<span class="w-meta">${esc(t('journey.done', { n: p.done, t: WORLD_SIZE }))} · <i class="w-star">${ICON.star}</i>${p.stars}/${WORLD_SIZE * 3}</span>${bar(p.done, WORLD_SIZE)}`
        : `<span class="w-meta" aria-label="${esc(t('journey.locked'))}">${esc(t('home.level', { n: p.first }))}</span>${next ? bar(progressOf(w - 1, s).done, WORLD_SIZE) : ''}`
    }</span>`;
    out += `<div class="wrow">${
      p.open
        ? `<button class="wcard${p.current ? ' cur' : ''}${p.complete ? ' full' : ''}" data-w="${w}" style="${colorsStyle(p, s)}">${body}</button>`
        : `<div class="wcard locked${next ? ' next' : ''}" data-lock="${w}" style="${colorsStyle(p, s)}">${body}</div>`
    }</div>`;
  }
  return `<div class="wmap">${out}</div>`;
}

/** The 20 level tiles of a world, under a small header. */
export function worldHtml(s: Save, w: number): string {
  const p = progressOf(w, s);
  let tiles = '';
  for (let n = p.first; n <= p.last; n++) {
    const k = s.stars[String(n)] ?? 0;
    const open = n <= s.level;
    const cur = n === s.level;
    tiles += `<button class="tile${cur ? ' cur' : ''}${open ? '' : ' lock'}" data-n="${n}" ${open ? '' : 'disabled'}><b>${n}</b><span class="st">${[1, 2, 3]
      .map((q) => `<i class="${q <= k ? 'on' : ''}">${ICON.star}</i>`)
      .join('')}</span></button>`;
  }
  return `<div class="whead" style="${colorsStyle(p, s)}"><span class="w-land">${sceneryThumb(p.theme.id, s.settings.theme)}</span><span class="w-txt"><small>${esc(
    t('journey.world.num', { n: w }),
  )}</small><b>${esc(worldName(w))}</b><span class="w-meta">${esc(t('journey.done', { n: p.done, t: WORLD_SIZE }))} · <i class="w-star">${ICON.star}</i>${p.stars}/${WORLD_SIZE * 3}</span>${bar(p.done, WORLD_SIZE)}</span></div><div class="tiles">${tiles}</div>`;
}

/** Card of the home screen under the land of the world: progress, the world that waits behind it (3.0), and the Play button. */
export function heroHtml(s: Save): string {
  if (s.settings.view === '3d') {
    // 4.0: the journey in 3D of the chosen style: its level, how hard it is, the stars won there
    const style = s.settings.style === 'pure' ? 'pure' : 'family';
    const way = s.d3[style];
    const l = level3(style, way.level, s.settings.hard);
    const stars = Object.values(way.stars).reduce((a, b) => a + b, 0);
    return `<div class="hero hero3 ${style}">
  <div class="hero-top"><span class="w-txt"><small>${esc(t('mode.3d'))}</small><b>${esc(t('mode.' + style))}</b></span><span class="hero-count">★ ${stars}</span></div>
  <div class="hero-gems">${style === 'pure' ? gemRowHtml(way.level - 1) : eggRowHtml(way.level - 1)}</div>
  <button id="a-play" class="cta">${ICON.play}<span><b>${esc(t('home.play'))}</b><small>${esc(t('home.level', { n: l.n }))} · ${esc(t('hard.' + l.hard))}</small></span></button>
</div>`;
  }
  if (s.settings.style === 'pure') {
    // 4.0: the flat game in the plain style: no land, no next world to look forward to; the level and the stars
    const stars = Object.values(s.stars).reduce((a, b) => a + b, 0);
    return `<div class="hero hero3 pure">
  <div class="hero-top"><span class="w-txt"><small>${esc(t('mode.2d'))}</small><b>${esc(t('mode.pure'))}</b></span><span class="hero-count">★ ${stars}</span></div>
  <button id="a-play" class="cta">${ICON.play}<span><b>${esc(t('home.play'))}</b><small>${esc(t('home.level', { n: s.level }))}${s.settings.hard === 0 || s.settings.hard === 2 || s.settings.hard === 3 ? ' · ' + esc(t('hard.' + s.settings.hard)) : ''}</small></span></button>
</div>`;
  }
  const w = worldOf(s.level);
  const p = progressOf(w, s);
  const after = progressOf(w + 1, s).theme;
  return `<div class="hero" style="${colorsStyle(p, s)}">
  <div class="hero-top"><span class="w-txt"><small>${esc(t('journey.world.num', { n: w }))}</small><b>${esc(worldName(w))}</b></span><span class="hero-count">${p.done}/${WORLD_SIZE}</span>
  <span class="hero-next">${sceneryFace(after.id, s.settings.theme) ?? `<span class="w-emoji">${after.emoji}</span>`}<i>${ICON.lock}</i></span></div>
  ${bar(p.done, WORLD_SIZE)}
  <button id="a-play" class="cta">${ICON.play}<span><b>${esc(t('home.play'))}</b><small>${esc(t('home.level', { n: s.level }))}${s.settings.hard === 0 || s.settings.hard === 2 || s.settings.hard === 3 ? ' · ' + esc(t('hard.' + s.settings.hard)) : ''}</small></span></button>
</div>`;
}

/** Missions card of the home screen. */
export function missionsCardHtml(s: Save): string {
  const dot = claimable(s) > 0 ? '<i class="dot"></i>' : '';
  return `<button id="a-missions" class="card-btn slimcard"><span class="m-ic">${SIGN.target}</span><span><b>${esc(t('journey.missions'))}</b><small>${esc(
    t('journey.missions.sub', { n: finished(s) }),
  )}</small></span>${dot}</button>`;
}

/** Body of the missions panel (inside the dialog). */
export function missionsPanelHtml(s: Save): string {
  const rows = s.missions.list
    .map((m, i) => {
      const ok = done(m);
      const pct = Math.round((100 * Math.min(m.have, m.goal)) / m.goal);
      const act = m.claimed
        ? `<span class="m-done">${ICON.check}</span>`
        : ok
          ? `<button class="mbtn primary m-claim" data-claim="${i}"><span>${esc(t('journey.claim'))} ${ltr('💡+1')}</span></button>`
          : `<span class="m-n">${Math.min(m.have, m.goal)}/${m.goal}</span>`;
      return `<div class="mrow${m.claimed ? ' got' : ''}"><span class="m-ic">${MISSION_EMOJI[m.kind] ?? '🎯'}</span><span class="m-txt"><b>${esc(
        t('journey.mission.' + m.kind + (m.goal === 1 && (m.kind === 'perfect' || m.kind === 'defuse') ? '.one' : ''), { n: m.goal }), // 2.0.1: singular
      )}</b><span class="wbar"><i style="width:${pct}%"></i></span></span>${act}</div>`;
    })
    .join('');
  return `<div class="mlist">${rows}</div><p class="m-bonus">${esc(t('journey.missions.bonus'))}${s.missions.bonus ? ' ✓' : ''}</p>`;
}
