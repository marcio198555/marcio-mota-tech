"""2.1: builds the website (https://marcio198555.github.io) into site-dist/, ready to be copied into its repository.

    python3 tools/site.py               everything (about 10 s)
    python3 tools/site.py --keep-game   without building the game again (uses game/dist/site/index.html)

What goes in: site/ (page, styles, scripts, texts.json, config.json, static files) and the web version of
the game (game/build.sh site). What comes out:

    index.html, fr/index.html, ...     the landing page, one static page per language of site/config.json
    play/index.html + manifest         the game in the browser: play/?c=L37-3-83 opens a friend's board
    .well-known/assetlinks.json        lets the Android app open the play links
    404.html robots.txt sitemap.xml .nojekyll app-ads.txt favicon.ico img/ fonts/

3.0: headings and long texts come from the store and the game (tools/site_words.py -> site/words30.json), the font of the
headings is one small file per language (tools/site_fonts.py), pictures and loops come from tools/site_media.py.
A new language: its texts in site/texts.json and words30.json, its font, one line in
site/config.json ("also" lists other tags it serves, "dir" says rtl; the order there is the order of the menu). All
that lists languages follows. The build stops when a text or a picture is missing. Two signs in texts.json say where
a line may end: "|" allows it (headings in Japanese and Chinese have no spaces), "~" is a space that keeps two words
together (mũi~tên is one word). Needs only Python 3 and game/node_modules.
"""
import argparse
import gzip
import html
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
GAME = ROOT / 'game'
OUT = ROOT / 'site-dist'
ESBUILD = GAME / 'node_modules/.bin/esbuild'
#: Most a landing page may weigh before anybody scrolls (page, font, great picture on a phone).
PAGE_LIMIT = 420_000
#: 3.0: the worlds in their order, and those that look best by night (site/static/media/lands, tools/site_media.py).
WORLDS = ('meadow', 'lagoon', 'desert', 'forest', 'glacier', 'volcano', 'ocean', 'neon', 'zen', 'space', 'autumn', 'aurora', 'reef', 'peaks', 'jungle', 'blossom', 'storm', 'candy', 'crystal', 'rainbow')
#: Thai has no spaces between words. Browsers look for the words in a dictionary, which cuts these ones in two.
WHOLE = {'th': re.compile('ลูกศร|กระดาน|ออนไลน์|ออฟไลน์|ติดตั้ง|มือถือ|คำตอบ|ข้างหน้า|ถูกต้อง|ความคืบหน้า|หน้าจอโฮม|ต่อเมื่อ|ภาพซ่อน|เด็ดขาด|ทีละส่วน|สวิตเซอร์แลนด์')}


def fail(message):
    sys.exit('site.py: ' + message)


def fill(template, values):
    """Puts values in place of %%name%%. A name without a value, or a value without a place in any page, is an error."""
    def put(m):
        if m[1] not in values:
            fail(f'no value for %%{m[1]}%%')
        return values[m[1]]
    return re.sub(r'%%([\w.]+)%%', put, template)


def script(data):
    """JSON inside a <script>: nothing in it can close the element."""
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')


def esbuild(path, *options):
    run = subprocess.run([str(ESBUILD), str(path), '--minify', '--target=es2019', *options], stdout=subprocess.PIPE, check=True)
    return run.stdout.decode().strip()


def write(name, content):
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content if isinstance(content, bytes) else content.encode())


def flat(value, may='', keep=' '):
    """A text without its two signs for line breaks, or with something else in their place."""
    return value.replace('|', may).replace('~', keep)


def markup(value, code):
    """A text as it stands in the page, with the places where a line may end and those where it may not."""
    text = flat(html.escape(value), '<wbr>', '&nbsp;')
    return WHOLE[code].sub(r'<wbr><span class="w">\g<0></span><wbr>', text) if code in WHOLE else text


def check_texts(texts, languages):
    keys = set(texts['en'])
    for code in languages:
        if code not in texts:
            fail(f'no texts for {code} in site/texts.json')
        wrong = keys ^ set(texts[code])
        if wrong:
            fail(f'{code}: missing or unknown texts: {", ".join(sorted(wrong))}')
        empty = [k for k, v in texts[code].items() if not v.strip()]
        if empty:
            fail(f'{code}: empty texts: {", ".join(empty)}')
        if not (SITE / f'static/fonts/h-{code}.woff2').exists():
            fail(f'site/static/fonts/h-{code}.woff2 is missing: tools/site_fonts.py makes it')


def last_change():
    """Day of the last change of the site or the game (sitemap)."""
    run = subprocess.run(['git', '-C', str(ROOT), 'log', '-1', '--format=%cs', '--', 'site', 'game/src'], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL)
    day = run.stdout.decode().strip()
    return day if re.fullmatch(r'\d{4}-\d\d-\d\d', day) else ''


def jsonld(cfg, text, url, code):
    """What search engines may show. Only facts: no rating, no review, no number of players."""
    base = cfg['base']
    maker = {'@type': 'Person', 'name': 'Marcio Mota'}
    free = {'@type': 'Offer', 'price': '0', 'priceCurrency': 'CHF'}
    game = {
        '@type': ['VideoGame', 'WebApplication'],
        '@id': base + '/play/#game',
        'name': 'Fletch',
        'alternateName': ['Fletch: Arrow Puzzle 3D', 'Fletch: Arrow Escape Puzzle'],
        'sameAs': cfg['store'],
        'url': base + '/play/',
        'description': text['description'],
        'image': base + '/img/og4.jpg',
        'genre': 'Puzzle',
        'applicationCategory': 'GameApplication',
        'gamePlatform': ['Web browser', 'Android'],
        'operatingSystem': 'Any',
        'browserRequirements': 'Requires JavaScript',
        'playMode': 'https://schema.org/SinglePlayer',
        'inLanguage': [l['hreflang'] for l in cfg['languages'].values()],
        'isAccessibleForFree': True,
        'offers': free,
        'author': maker,
    }
    app = {
        '@type': 'MobileApplication',
        '@id': base + '/#android',
        'name': 'Fletch: Arrow Puzzle 3D',
        'operatingSystem': 'Android 7.0 or later',
        'applicationCategory': 'GameApplication',
        'installUrl': cfg['store'],
        'url': cfg['store'],
        'image': base + '/img/icon-512.png',
        'offers': free,
        'author': maker,
    }
    page = {'@type': 'WebPage', '@id': url, 'url': url, 'name': text['title'], 'inLanguage': cfg['languages'][code]['hreflang'], 'about': {'@id': game['@id']}}
    site = {'@type': 'WebSite', '@id': base + '/#site', 'url': base + '/', 'name': 'Fletch'}
    graph, video = [site, page, game, app], cfg['video']
    if video.get('date') and url != game['url']:  # the film that stands on the page
        graph.append({'@type': 'VideoObject', '@id': url + '#film', 'name': video['title'], 'description': text['description'], 'thumbnailUrl': base + video['poster'], 'uploadDate': video['date'], 'duration': video['duration'],
                      'embedUrl': f'https://www.youtube.com/embed/{video["id"]}', 'url': f'https://www.youtube.com/watch?v={video["id"]}'})
        page['video'] = {'@id': url + '#film'}
    return {'@context': 'https://schema.org', '@graph': graph}


def landing(cfg, texts, css, js):
    base = cfg['base']
    languages = cfg['languages']
    page = (SITE / 'page.html').read_text(encoding='utf-8')
    suggest = esbuild(SITE / 'suggest.js')
    words30 = json.loads((SITE / 'words30.json').read_text(encoding='utf-8'))
    for world in WORLDS:
        if not (SITE / f'static/media/lands/{world}.webp').exists():
            fail(f'site/static/media/lands/{world}.webp is missing: tools/site_media.py makes it')

    alternates = [f'<link rel="alternate" hreflang="{l["hreflang"]}" href="{base}{l["path"]}">' for l in languages.values()]
    alternates.append(f'<link rel="alternate" hreflang="x-default" href="{base}/">')

    # Offer of another language (suggest.js) and the words of the 404 page, by language tag.
    offers = {c.lower(): [l['path'], texts[c]['suggest'], texts[c]['suggest_go'], texts[c]['close']] for c, l in languages.items()}
    words = {c.lower(): [l['path'], *(flat(texts[c][k], '\u200b', '\u00a0') for k in ('lost_title', 'lost_text', 'play', 'lost_home')),
                         l.get('dir', 'ltr'), ''] for c, l in languages.items()}
    for c, l in languages.items():
        for tag in l.get('also', []):
            offers[tag.lower()] = words[tag.lower()] = c.lower()

    for code, lang in languages.items():
        text = {k: html.escape(flat(v)) for k, v in texts[code].items()}
        url = base + lang['path']
        w = words30[code]
        # 3.0: a heading has two lines, where the store pictures end them too
        lines = lambda v: '<br>'.join(html.escape(x) for x in v.split('\n'))
        flat30 = lambda v: html.escape(v.replace('\n', '' if code in ('ja', 'zh-cn', 'zh-tw') else ' '), quote=True)

        def links(tag):
            out = []
            for c, l in languages.items():
                here = ' aria-current="page"' if c == code else ''
                out.append(f'{tag[0]}<a href="{l["path"]}" hreflang="{l["hreflang"]}" lang="{c}"{here}>{html.escape(texts[c]["name"])}</a>{tag[1]}')
            return ''.join(out)

        values = {
            **{'t.' + k: v for k, v in text.items()},
            # The same texts for the elements of the page: in attributes and in the head there is no markup.
            **{'h.' + k: markup(v, code) for k, v in texts[code].items()},
            'lang': code,
            'dir': lang.get('dir', 'ltr'),
            'og': lang['og'],
            'base': base,
            'path': lang['path'],
            'url': url,
            'alternates': '\n'.join(alternates),
            'store': html.escape(cfg['store']),
            'privacy': html.escape(cfg['privacy']),
            'contact': html.escape(cfg['contact']),
            'video': html.escape(cfg['video']['id']),
            'poster': html.escape(cfg['video']['poster']),
            'film': ' tall' if cfg['video'].get('vertical') else '',
            'menu': links(('<li>', '</li>')),
            'rows': str((len(languages) + 1) // 2),
            'footlangs': links(('', '')),
            'jsonld': script(jsonld(cfg, {**texts[code], 'description': texts[code]['description']}, url, code)),
            'w.h1': lines(w['h1']), 'w.h1flat': flat30(w['h1']), 'w.lead': html.escape(w['lead']), 'w.lead_flat': html.escape(w['lead'], quote=True), 'w.make': html.escape(w['make']),
            **{f'w.{k}': lines(w[k][0]) for k in ('music', 'toys', 'worlds', 'card')}, **{f'w.{k}_text': html.escape(w[k][1]) for k in ('music', 'toys', 'worlds', 'card')}, 'w.worlds_flat': flat30(w['worlds'][0]),
            # 4.0: the egg and the stone ball
            'w.egg': lines(w['egg'][0]), 'w.egg_flat': flat30(w['egg'][0]), 'w.egg_text': html.escape(w['egg'][1]), 'w.pure': lines(w['pure'][0]), 'w.pure_flat': flat30(w['pure'][0]), 'w.pure_text': html.escape(w['pure'][1]), 'w.gems': html.escape(w['gems']),
            'w.hard': flat30(w['hard'][0]), 'hard': ''.join(f'<li>{html.escape(x)}</li>' for x in w['hard'][1]),
            'lands': ''.join(f'<li><img src="/media/lands/{k}.webp" width="480" height="800" loading="lazy" decoding="async" alt=""><p class="names">{html.escape(name)}</p></li>' for k, name in zip(WORLDS, w['names'])),
            'figs': ''.join(f'<img src="/img/toys/{k}.webp" width="150" height="150" loading="lazy" alt="">' for k in ('penguin', 'unicorn', 'fox', 'heart', 'panda', 'whale', 'rocket')),
            'css': css,
            'js': js,
            'font': '',
            'preload': f'\n<link rel="preload" href="/fonts/h-{code}.woff2" as="font" type="font/woff2" crossorigin>\n<style>@font-face{{font-family:Head;font-weight:800;font-display:swap;src:url(/fonts/h-{code}.woff2) format("woff2")}}</style>',
        }
        values['suggest'] = fill(suggest.replace('"%%languages%%"', '%%languages%%'), {**values, 'languages': script(offers)})
        write(lang['path'].strip('/') + '/index.html' if lang['path'] != '/' else 'index.html', fill(page, values))

    lost = (SITE / '404.html').read_text(encoding='utf-8')
    write('404.html', fill(lost, {
        **{'t.' + k: html.escape(flat(v)) for k, v in texts['en'].items()},
        'css': css, 'words': script(words),
    }))


def play_page(cfg, texts, build):
    if build:
        env = {**os.environ, 'PRIVACY_URL': cfg['privacy'], 'APP_READY': 'true' if cfg['app_has_pictures'] else 'false'}
        subprocess.run(['bash', str(GAME / 'build.sh'), 'site'], check=True, env=env)
    built = GAME / 'dist/site/index.html'
    if not built.exists():
        fail('game/dist/site/index.html is missing: run without --keep-game')
    page = built.read_text(encoding='utf-8')
    head, body = page.split('<style>', 1)
    # Only the head and the <noscript> hold places to fill; the game itself is left alone.
    noscript = ''.join(
        f'<p lang="{c}" dir="{l.get("dir", "ltr")}"><a style="color:#ffd166" href="{l["path"]}">Fletch</a> · {html.escape(texts[c]["description"])}</p>' for c, l in cfg['languages'].items())
    values = {
        'base': cfg['base'],
        **{'play.' + k: html.escape(v) for k, v in cfg['play'].items()},
        'play.jsonld': script(jsonld(cfg, texts['en'], cfg['base'] + '/play/', 'en')),
    }
    body = body.replace('%%play.noscript%%', '<h1>Fletch</h1><p>The game needs JavaScript.</p>' + noscript)
    write('play/index.html', fill(head, values) + '<style>' + body)
    # 2.1: the landscapes, the pictures and the logo are files next to the page.
    shutil.copytree(GAME / 'assets', OUT / 'play/assets', dirs_exist_ok=True)
    # No start_url on purpose: an icon added to an iPhone's home screen then opens the address of that moment,
    # which carries the level reached (see iosHome in game/src/web.ts).
    write('play/manifest.webmanifest', json.dumps({
        'id': '/play/',
        'name': 'Fletch',
        'short_name': 'Fletch',
        'description': cfg['play']['description'],
        'scope': '/play/',
        'display': 'standalone',
        'background_color': '#0B1026',
        'theme_color': '#0C1022',
        'categories': ['games'],
        'icons': [
            {'src': '/img/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
            {'src': '/img/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
            {'src': '/img/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
        ],
    }, ensure_ascii=False, indent=1) + '\n')


#: Occasions of the musical cards, as in game/src/cards.ts.
CARD_OCCASIONS = ('birthday', 'newyear', 'thinking', 'thanks', 'luck')


def card_pages(cfg):
    """3.0: /card/<occasion>/<language>/: what a messenger shows of a musical card (its own title, text and picture). The
    page hands over to the game at once; the code of the card stands behind the #, so it is never sent to the server.
    There is no og:url on purpose: some networks would open that address, without the code, instead of the card."""
    template = (SITE / 'card.html').read_text(encoding='utf-8')
    texts = json.loads((SITE / 'cards.json').read_text(encoding='utf-8'))
    if sorted(texts) != sorted(cfg['languages']):
        fail(f'site/cards.json has {sorted(texts)}, the game speaks {sorted(cfg["languages"])}: a card would lead nowhere')
    for occasion in CARD_OCCASIONS:
        if not (SITE / f'static/img/cards/{occasion}.jpg').exists():
            fail(f'img/cards/{occasion}.jpg is missing: python3 tools/card_art.py')
        for code, text in texts.items():
            lang = cfg['languages'][code]
            page = fill(template, {
                'lang': lang['hreflang'], 'dir': f' dir="{lang["dir"]}"' if 'dir' in lang else '', 'og': lang['og'], 'base': cfg['base'], 'occasion': occasion, 'empty': '',
                **{k: html.escape(v) for k, v in {**text[occasion], 'alt': text['alt'], 'open': text['open']}.items()},
            })
            write(f'card/{occasion}/{code}/index.html', page)
            if code == 'en':
                write(f'card/{occasion}/index.html', page)
    # The game that opens a card, at an address of its own: Android hands every address under /play/ to the app, and a version
    # that does not know the cards yet (2.1) would only show its home screen. It takes its files from /play/.
    first = texts['en']
    game = (OUT / 'play/index.html').read_text(encoding='utf-8')
    head, body = game.split('<style>', 1)
    body, files = re.subn(r'(?<![\w/])assets/', '/play/assets/', body)
    for prop, value in (('og:title', first['title']), ('og:description', first['description']), ('og:image', f'{cfg["base"]}/img/cards/thinking.jpg'), ('og:image:alt', first['alt']),
                        ('twitter:title', first['title']), ('twitter:description', first['description']), ('twitter:image', f'{cfg["base"]}/img/cards/thinking.jpg')):
        head, n = re.subn(rf'(<meta (?:property|name)="{prop}" content=")[^"]*', lambda m: m[1] + html.escape(value), head)
        if n != 1:
            fail(f'play.template.html has no {prop}')
    head = re.sub(r'<meta property="og:url"[^>]*>\n', '', head).replace('<link rel="canonical"', '<meta name="robots" content="noindex">\n<link rel="canonical"')
    head = head.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n<link rel="preload" as="image" href="/play/assets/pics/gift.webp">\n', 1)
    if files < 8:
        fail('the page of the game names its files in another way now: see card_pages')
    write('card/play/index.html', head + '<style>' + body)
    # /card/ alone: somebody wants to make one.
    write('card/index.html', fill(template, {
        'lang': 'en', 'dir': '', 'og': 'en_US', 'base': cfg['base'], 'occasion': 'birthday', 'empty': 'new', 'title': 'Fletch: send a musical card',
        'description': 'A name in arrows, a song, a clay toy: make a card for a friend, free and without an account.', 'alt': html.escape(first['alt']), 'open': 'Make a card',
    }))


def small_files(cfg):
    base = cfg['base']
    prints = cfg['fingerprints']
    if not prints or any(not re.fullmatch(r'([0-9A-F]{2}:){31}[0-9A-F]{2}', p) for p in prints):
        fail('fingerprints in site/config.json must be SHA-256 values like 61:5A:...')
    write('.well-known/assetlinks.json', json.dumps([{
        'relation': ['delegate_permission/common.handle_all_urls'],
        'target': {'namespace': 'android_app', 'package_name': cfg['package'], 'sha256_cert_fingerprints': prints},
    }], indent=2) + '\n')
    # GitHub Pages would otherwise leave out .well-known.
    write('.nojekyll', '')
    write('robots.txt', f'User-agent: *\nDisallow:\n\nSitemap: {base}/sitemap.xml\nSitemap: {base}/sitemap.txt\n')
    day = last_change()
    changed = f'<lastmod>{day}</lastmod>' if day else ''
    same = ''.join(f'<xhtml:link rel="alternate" hreflang="{l["hreflang"]}" href="{base}{l["path"]}"/>' for l in cfg['languages'].values())
    same += f'<xhtml:link rel="alternate" hreflang="x-default" href="{base}/"/>'
    urls = [f'<url><loc>{base}{l["path"]}</loc>{changed}{same}</url>' for l in cfg['languages'].values()]
    urls += [f'<url><loc>{base}/{n}/</loc>{changed}</url>' for n in ('play', 'press', 'made')]
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + '\n'.join(urls) + '\n</urlset>\n')
    # Search Console could not fetch the XML on github.io (Dec 2026): the same addresses as plain text, one per line
    write('sitemap.txt', ''.join(re.search(r'<loc>(.*?)</loc>', u)[1] + '\n' for u in urls))


def report(cfg):
    """Sizes as a visitor downloads them, and a last look for places left empty."""
    packed = lambda p: len(gzip.compress(p.read_bytes(), 9)) if p.suffix in ('.html', '.svg', '.xml', '.txt', '.json', '.webmanifest') else p.stat().st_size
    for path in sorted(OUT.rglob('*')):
        if path.is_file() and path.suffix in ('.html', '.webmanifest', '.xml', '.json') and re.search(r'%%[\w.]+%%', path.read_text(encoding='utf-8')):
            fail(f'{path.relative_to(ROOT)} still has a place to fill')
    for code, lang in cfg['languages'].items():
        page = OUT / lang['path'].strip('/') / 'index.html'
        size = packed(page) + packed(OUT / f'fonts/h-{code}.woff2') + packed(OUT / 'img/hero/tall-1080.webp') + packed(OUT / 'play/assets/ui/logo.webp')
        print(f'{lang["path"]:<8} {page.stat().st_size / 1000:6.1f} kB, {size / 1000:5.1f} kB before anybody scrolls')
        if size > PAGE_LIMIT:
            fail(f'{lang["path"]} is heavier than {PAGE_LIMIT / 1000:.0f} kB')
    play = OUT / 'play/index.html'
    print(f'/play/   {play.stat().st_size / 1000:6.1f} kB, {packed(play) / 1000:5.1f} kB to download')
    cards = sorted(OUT.glob('card/*/*/index.html'))
    print(f'/card/   {len(cards)} pages of {max(packed(p) for p in cards) / 1000:.1f} kB, pictures up to {max(p.stat().st_size for p in (OUT / "img/cards").glob("*.jpg")) / 1000:.0f} kB')
    print(f'{sum(1 for p in OUT.rglob("*") if p.is_file())} files in {OUT}')


def main():
    args = argparse.ArgumentParser(description='Builds the website into site-dist/.')
    args.add_argument('--keep-game', action='store_true', help='use the web version of the game built last time')
    opts = args.parse_args()
    if not ESBUILD.exists():
        fail("build tools missing: run 'npm ci' in the game folder first")
    cfg = json.loads((SITE / 'config.json').read_text(encoding='utf-8'))
    texts = json.loads((SITE / 'texts.json').read_text(encoding='utf-8'))
    check_texts(texts, cfg['languages'])
    # Until the version with the hidden pictures is on Google Play, the page says so ("app_has_pictures" in config.json).
    # 4.0: title, genre and description with the words people really type (Google Play's own suggestions, 28 Dec 2026)
    seo = json.loads((SITE / 'seo40.json').read_text(encoding='utf-8'))
    for code, t in texts.items():
        if code not in seo:
            fail(f'site/seo40.json: no texts for {code}')
        t.update(seo[code])
        soon = t.pop('app_note_soon')
        if not cfg['app_has_pictures']:
            t['app_note'] = soon
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SITE / 'static', OUT)
    css = esbuild(SITE / 'style.css')
    js = esbuild(SITE / 'page.ts', '--bundle', '--format=iife')
    if '</script' in js:
        fail('the page script would close early')
    landing(cfg, texts, css, js)
    play_page(cfg, texts, not opts.keep_game)
    card_pages(cfg)
    small_files(cfg)
    report(cfg)


if __name__ == '__main__':
    main()
