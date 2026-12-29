// At build time (tools/site.py): the words of the musical cards in the languages asked for, taken from the game itself, so that
// the page and the game send the same message. Reads ["fr", ...], writes { fr: { you, share: {...}, toys: {...} } }.
import { readFileSync } from 'node:fs';
import { INFO, OCCASIONS } from '../game/src/cards';
import { language, setLanguage, t } from '../game/src/i18n';

const out: Record<string, unknown> = {};
for (const code of JSON.parse(readFileSync(0, 'utf8')) as string[]) {
  setLanguage(code);
  if (language() !== code) throw new Error(`the game does not speak ${code}`);
  const toys: Record<string, string> = {};
  for (const o of OCCASIONS) for (const k of INFO[o].toys) toys[k] = t('pic.name.' + k).replace(/\u00ad/g, '');
  out[code] = { you: t('card.you'), share: Object.fromEntries(OCCASIONS.map((o) => [o, t('card.share.' + o, { name: '{name}', url: '{url}' })])), toys };
}
process.stdout.write(JSON.stringify(out));
