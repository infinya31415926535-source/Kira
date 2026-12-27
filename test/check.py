#!/usr/bin/env python3
"""Проверка Киры в браузере на выдуманных данных. Настоящую базу не трогает.

  python3 test/check.py          синтаксис, все вкладки, снимки экранов
  python3 test/check.py --click  то же и нажать каждую кнопку на вкладках (несколько минут)

Снимки лежат в test/out. Нужны node и playwright:
  pip install playwright && playwright install chromium
"""
import pathlib, re, shutil, subprocess, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test' / 'out'
TABS = ['day', 'proj', 'health', 'money', 'money-ops', 'money-plan', 'money-buy']

def build():
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True)
    for d in ('js', 'css'):
        shutil.copytree(ROOT / d, OUT / d)
    for f in ('data.js', 'fake-shim.js'):
        shutil.copy(ROOT / 'test' / f, OUT / f)
    s = (ROOT / 'index.html').read_text(encoding='utf-8')
    s, a = re.subn(r'<script src="https://cdn[^"]*supabase[^"]*"></script>\n?', '', s)
    s, b = re.subn(r'<script src="shim\.js[^"]*"></script>',
                   '<script src="data.js"></script><script src="fake-shim.js"></script>', s)
    if (a, b) != (1, 1):
        sys.exit('index.html изменился: не нашёл подключение supabase или shim.js, поправь test/check.py')
    (OUT / 'index.html').write_text(s, encoding='utf-8')

def main():
    bad = 0
    for f in [ROOT / 'shim.js', ROOT / 'sw.js', *sorted((ROOT / 'js').glob('*.js'))]:
        r = subprocess.run(['node', '--check', str(f)], capture_output=True, text=True)
        if r.returncode:
            bad += 1
            print('СИНТАКСИС', f.name, r.stderr[:400])
    if bad:
        sys.exit(1)
    build()
    url = (OUT / 'index.html').as_uri()
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={'width': 390, 'height': 844})
        ctx.route(re.compile(r'^https?://'), lambda r: r.abort())  # тест не выходит в сеть
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('dialog', lambda d: d.dismiss())

        def go(tab, theme='dark'):
            pg.goto('about:blank')
            pg.goto(url)
            pg.evaluate("t=>{localStorage.clear();localStorage.setItem('kira_theme',t)}", theme)
            pg.goto('about:blank')
            pg.goto(f'{url}#{tab}')
            pg.wait_for_function("document.querySelector('#app')&&document.querySelector('#app').children.length>0", timeout=8000)
            pg.wait_for_timeout(250)

        def flush(where):
            nonlocal bad
            if errs:
                bad += 1
                print('ОШИБКА', where, errs[0][:300])
                errs.clear()

        for theme in ('dark', 'light'):
            for tab in TABS:
                go(tab, theme)
                pg.screenshot(path=str(OUT / f'{theme}-{tab}.png'), full_page=True)
                flush(f'{theme} {tab}')
        print('вкладки открыты:', len(TABS) * 2)

        if '--click' in sys.argv:
            clicked = missed = 0
            for tab in TABS:
                go(tab)
                n = pg.locator('#app button, header button').count()
                for i in range(n):
                    go(tab)
                    try:
                        pg.locator('#app button, header button').nth(i).click(timeout=1500)
                    except Exception:
                        missed += 1
                        continue
                    clicked += 1
                    pg.wait_for_timeout(200)
                    flush(f'{tab}, кнопка {i}')
            print('нажато кнопок:', clicked, '· не нажались:', missed)
        b.close()
    print('ошибок:', bad)
    sys.exit(1 if bad else 0)

main()
