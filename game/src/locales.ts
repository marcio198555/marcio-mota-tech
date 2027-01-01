// The languages of 2.1, besides the six of i18n.ts. One file each: src/lang/<code>.json.

import { addLanguage } from './i18n';
import ja from './lang/ja.json';
import ko from './lang/ko.json';
import zhcn from './lang/zh-cn.json';
import zhtw from './lang/zh-tw.json';
import ru from './lang/ru.json';
import uk from './lang/uk.json';
import pl from './lang/pl.json';
import tr from './lang/tr.json';
import nl from './lang/nl.json';
import hi from './lang/hi.json';
import id from './lang/id.json';
import vi from './lang/vi.json';
import th from './lang/th.json';
import ar from './lang/ar.json';

declare const __WORDS__: boolean | undefined;

// (5.0: in the built page all of them are already there: see i18n.ts)
if (typeof __WORDS__ === 'undefined') {
  addLanguage('ja', '日本語', ja);
  addLanguage('ko', '한국어', ko);
  addLanguage('zh-cn', '简体中文', zhcn);
  addLanguage('zh-tw', '繁體中文', zhtw);
  addLanguage('ru', 'Русский', ru);
  addLanguage('uk', 'Українська', uk);
  addLanguage('pl', 'Polski', pl);
  addLanguage('tr', 'Türkçe', tr);
  addLanguage('nl', 'Nederlands', nl);
  addLanguage('hi', 'हिन्दी', hi);
  addLanguage('id', 'Bahasa Indonesia', id);
  addLanguage('vi', 'Tiếng Việt', vi);
  addLanguage('th', 'ไทย', th);
  addLanguage('ar', 'العربية', ar);
}
