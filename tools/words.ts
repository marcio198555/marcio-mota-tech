// 5.0: the words of all languages as they lie in the built page: one text per language, read only when somebody plays in it (game/src/i18n.ts). Called by game/build.sh.
import { LANGS } from '../game/src/i18n';
import '../game/src/locales';

declare const process: { stdout: { write(s: string): void } };
process.stdout.write(Object.entries(LANGS).map(([code, l]) => `<script type="application/json" id="words-${code}" data-name="${l.name}">${JSON.stringify(l.dict).replace(/</g, '\\u003c')}</script>`).join('\n'));
