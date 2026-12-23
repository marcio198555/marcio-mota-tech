// 2.1: offers the visitor's own language, once, in that language. It never jumps by itself: the page that people
// and search engines asked for is the page they get. Runs before the first paint, so nothing moves.
(function (L, here) {
  // The language of the site for a tag of the browser: pt-br, then pt. A text instead of a list names the language
  // that also serves this tag: zh-hant-hk, then zh-hant, which is zh-tw; zh-sg, then zh, which is zh-cn.
  function page(tag) {
    for (tag = String(tag).toLowerCase().replace(/_/g, '-'); tag; tag = tag.slice(0, Math.max(0, tag.lastIndexOf('-')))) {
      if (L[tag]) return typeof L[tag] === 'string' ? L[tag] : tag;
    }
    return '';
  }
  try {
    here = here.toLowerCase();
    // The addresses of the first version of this page (/?lang=pt) named a language: they still work.
    var asked = page(new URLSearchParams(location.search).get('lang') || '');
    if (asked && asked !== here) return location.replace(L[asked][0]);
    if (localStorage.getItem('fletch.site.lang')) return;
    var list = navigator.languages || [navigator.language || ''];
    var want = '';
    for (var i = 0; i < list.length && !want; i++) want = page(list[i]);
    if (!want || want === here) return;
    var box = document.getElementById('suggest');
    var a = box.querySelector('a');
    var x = box.querySelector('button');
    var done = function () {
      try { localStorage.setItem('fletch.site.lang', want); } catch (e) {}
    };
    box.lang = want;
    box.querySelector('p').textContent = L[want][1];
    a.textContent = L[want][2];
    a.href = L[want][0];
    a.hreflang = want;
    x.setAttribute('aria-label', L[want][3]);
    a.addEventListener('click', done);
    x.addEventListener('click', function () { done(); box.hidden = true; });
    box.hidden = false;
  } catch (e) {}
})('%%languages%%', '%%lang%%');
