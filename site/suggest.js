// 2.1: offers the visitor's own language, once, in that language. It never jumps by itself: the page that people
// and search engines asked for is the page they get. Runs before the first paint, so nothing moves.
(function (L, here) {
  try {
    here = here.toLowerCase();
    // The addresses of the first version of this page (/?lang=pt) named a language: they still work.
    var asked = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
    if (asked !== here && Array.isArray(L[asked])) return location.replace(L[asked][0]);
    if (localStorage.getItem('fletch.site.lang')) return;
    var list = navigator.languages || [navigator.language || ''];
    var want = '';
    for (var i = 0; i < list.length && !want; i++) {
      var tag = String(list[i]).toLowerCase();
      // pt-br, then pt; a text instead of a list names the language that also serves this tag (zh: zh-cn).
      for (; tag && !want; tag = tag.slice(0, Math.max(0, tag.lastIndexOf('-')))) if (L[tag]) want = typeof L[tag] === 'string' ? L[tag] : tag;
    }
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
